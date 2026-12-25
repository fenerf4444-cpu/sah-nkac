package com.example.viewmodel

import android.app.Application
import android.util.Log
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.ai.AiSoundDesigner
import com.example.ai.AiSoundUiState
import com.example.audio.RadioStreamPlayer
import com.example.data.CloudRunRecord
import com.example.data.CloudSaveSnapshot
import com.example.data.CloudSyncBackend
import com.example.data.DailyChallenges
import com.example.data.ProgressRepository
import com.example.data.UiState
import com.example.model.*
import com.google.firebase.firestore.FirebaseFirestoreException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.json.JSONObject

data class GameUiState(
    val route: ScreenRoute = ScreenRoute.Menu,
    val returnRouteAfterSubScreen: ScreenRoute = ScreenRoute.Menu,
    val progress: UserProgress = UserProgress(),
    val telemetry: GameTelemetry = GameTelemetry(),
    val lastEarnedCoins: Int = 0,
    val lastEarnedStars: Int = 0,
    val webReady: Boolean = false,
    val liveRadioActive: Boolean = false,
    val driverDisplayName: String = "Şahin Pilotu",
    val cloudSyncState: UiState<String> = UiState.Loading
)

class GameViewModel @JvmOverloads constructor(
    application: Application,
    private val cloudBackend: CloudSyncBackend? = null,
    private val currentUserId: String? = null,
    private val accountDisplayName: String = "Şahin Pilotu"
) : AndroidViewModel(application) {
    private val repo = ProgressRepository(application)
    private val radioPlayer = RadioStreamPlayer(application)
    private val aiSoundDesigner = AiSoundDesigner()
    private val stationCycle = listOf("arabesk", "turkpop", "turku")

    private val _uiState = MutableStateFlow(
        GameUiState(
            progress = repo.load(),
            driverDisplayName = accountDisplayName.ifBlank { "Şahin Pilotu" },
            cloudSyncState = if (cloudBackend != null && !currentUserId.isNullOrBlank()) UiState.Loading else UiState.Success("local")
        )
    )
    val uiState: StateFlow<GameUiState> = _uiState.asStateFlow()

    private val _aiSoundState = MutableStateFlow<AiSoundUiState>(
        _uiState.value.progress.aiAcousticProfile?.let { AiSoundUiState.Success(it) } ?: AiSoundUiState.Idle
    )
    val aiSoundState: StateFlow<AiSoundUiState> = _aiSoundState.asStateFlow()

    val runHistoryState: StateFlow<UiState<List<CloudRunRecord>>> =
        if (cloudBackend != null && !currentUserId.isNullOrBlank()) {
            cloudBackend.observeRunHistory(currentUserId)
                .map<List<CloudRunRecord>, UiState<List<CloudRunRecord>>> { UiState.Success(it) }
                .catch { error ->
                    val firestoreError = generateSequence(error) { it.cause }
                        .filterIsInstance<FirebaseFirestoreException>()
                        .firstOrNull()
                    if (firestoreError == null && error is CancellationException) throw error
                    val rootError = firestoreError ?: error
                    Log.w(TAG, "Error observing run history", rootError)
                    emit(UiState.Error(rootError.message ?: "Failed to load run history"))
                }
                .stateIn(
                    scope = viewModelScope,
                    started = SharingStarted.WhileSubscribed(5000L),
                    initialValue = UiState.Loading
                )
        } else {
            flowOf<UiState<List<CloudRunRecord>>>(UiState.Success(emptyList()))
                .stateIn(
                    scope = viewModelScope,
                    started = SharingStarted.WhileSubscribed(5000L),
                    initialValue = UiState.Success(emptyList())
                )
        }

    private val _jsCommands = Channel<String>(Channel.UNLIMITED)
    val jsCommands = _jsCommands.receiveAsFlow()

    private var runFinalized = false
    private var awaitingRunStart = false
    private var runStartTimestampMs = 0L
    private var cloudInitialized = false
    private var lastNonOffStation = _uiState.value.progress.audio.radioStation.takeIf { it in stationCycle } ?: "arabesk"
    private var lastRadioMixKey: Int = Int.MIN_VALUE
    private var lastHybridMask: Int = -1
    private var lastClassicMask: Int = -1

    private fun resetInputCaches() {
        lastHybridMask = -1
        lastClassicMask = -1
        lastRearView = null
    }

    init {
        viewModelScope.launch {
            radioPlayer.isLiveStreamPlaying.collect { live ->
                _uiState.update { it.copy(liveRadioActive = live) }
                if (_uiState.value.webReady) {
                    _jsCommands.trySend("window.SahinGame.setExternalRadioActive($live);")
                }
            }
        }
        if (cloudBackend != null && !currentUserId.isNullOrBlank()) {
            startCloudSaveObserver(currentUserId, cloudBackend)
        }
    }

    private fun startCloudSaveObserver(uid: String, backend: CloudSyncBackend) {
        viewModelScope.launch {
            backend.observeUserSave(uid)
                .map<CloudSaveSnapshot, UiState<CloudSaveSnapshot>> { UiState.Success(it) }
                .catch { error ->
                    val firestoreError = generateSequence(error) { it.cause }
                        .filterIsInstance<FirebaseFirestoreException>()
                        .firstOrNull()
                    if (firestoreError == null && error is CancellationException) throw error
                    val rootError = firestoreError ?: error
                    Log.w(TAG, "Error observing cloud save", rootError)
                    emit(UiState.Error(rootError.message ?: "Cloud sync failed"))
                }
                .collect { state ->
                    when (state) {
                        is UiState.Loading -> _uiState.update { it.copy(cloudSyncState = UiState.Loading) }
                        is UiState.Error -> _uiState.update { it.copy(cloudSyncState = UiState.Error(state.message)) }
                        is UiState.Success -> {
                            when (val snap = state.data) {
                                CloudSaveSnapshot.Missing -> {
                                    if (!cloudInitialized) {
                                        cloudInitialized = true
                                        pushProgressToCloud(_uiState.value.progress, createIfMissing = true)
                                    }
                                }
                                is CloudSaveSnapshot.Exists -> {
                                    cloudInitialized = true
                                    repo.save(snap.progress)
                                    _uiState.update { cur ->
                                        cur.copy(
                                            progress = snap.progress,
                                            driverDisplayName = snap.displayName,
                                            cloudSyncState = UiState.Success("synced")
                                        )
                                    }
                                    if (_uiState.value.webReady) {
                                        syncAllToWeb()
                                        _jsCommands.trySend("window.SahinGame.setDamageLevel(${snap.progress.carWearPct});")
                                    }
                                }
                            }
                        }
                    }
                }
        }
    }

    private fun saveProgressEverywhere(updated: UserProgress) {
        repo.save(updated)
        pushProgressToCloud(updated, createIfMissing = true)
    }

    private fun pushProgressToCloud(progress: UserProgress, createIfMissing: Boolean) {
        val backend = cloudBackend ?: return
        val uid = currentUserId?.takeIf { it.isNotBlank() } ?: return
        val driverName = _uiState.value.driverDisplayName.ifBlank { accountDisplayName }
        viewModelScope.launch {
            _uiState.update { it.copy(cloudSyncState = UiState.Loading) }
            val result = backend.saveProgress(uid, driverName, progress, createIfMissing = createIfMissing)
            _uiState.update { cur ->
                cur.copy(
                    cloudSyncState = result.fold(
                        onSuccess = { UiState.Success("synced") },
                        onFailure = { err -> UiState.Error(err.message ?: "Cloud save failed") }
                    )
                )
            }
        }
    }

    fun deleteCloudRun(runId: String) {
        val backend = cloudBackend ?: return
        val uid = currentUserId?.takeIf { it.isNotBlank() } ?: return
        viewModelScope.launch {
            backend.deleteRun(uid, runId)
        }
    }

    fun onWebReady() {
        resetInputCaches()
        _uiState.update { it.copy(webReady = true) }
        syncAllToWeb()
        val p = _uiState.value.progress
        _jsCommands.trySend("window.SahinGame.setDamageLevel(${p.carWearPct});")
        radioPlayer.selectStation(p.audio.radioStation)
        updateRadioMix()
        _jsCommands.trySend("window.SahinGame.setExternalRadioActive(${_uiState.value.liveRadioActive});")
    }

    fun syncAllToWeb() {
        val p = _uiState.value.progress
        sendCustomToWeb(p.custom)
        sendCalibrationToWeb(p.calibration)
        sendAudioToWeb(p.audio)
        p.aiAcousticProfile?.let { sendAiAcousticProfileToWeb(it) }
        _jsCommands.trySend("window.SahinGame.updateGraphics('${p.graphicsQuality}', ${p.photosensitiveSafe}, ${p.retroMode}, ${p.reduceShake}, ${p.colorblindSafe}, ${p.brandSafe});")
        _jsCommands.trySend("window.SahinGame.setDynamicCycle(${p.dynamicCycle});")
        _jsCommands.trySend("window.SahinGame.setLanguage('${p.language}');")
    }

    fun navigateTo(route: ScreenRoute) {
        val curState = _uiState.value
        val p = curState.progress
        _jsCommands.trySend("window.SahinGame.playUiSound('click');")
        // If returning to Menu/Garage from Pause mid-run, persist current vehicle wear
        val updatedWear = if ((curState.route == ScreenRoute.Paused || curState.route == ScreenRoute.Playing) &&
            (route == ScreenRoute.Menu || route == ScreenRoute.Garage) && !runFinalized) {
            val w = curState.telemetry.damagePct.coerceIn(0, 92)
            val saved = p.copy(carWearPct = w)
            saveProgressEverywhere(saved)
            _uiState.update { it.copy(progress = saved) }
            w
        } else {
            p.carWearPct
        }
        when (route) {
            ScreenRoute.Menu -> {
                awaitingRunStart = false
                resetInputCaches()
                _jsCommands.trySend("window.SahinGame.setMode('menu', 'istanbul');")
                _jsCommands.trySend("window.SahinGame.setDamageLevel($updatedWear);")
            }
            ScreenRoute.Garage -> {
                awaitingRunStart = false
                resetInputCaches()
                _jsCommands.trySend("window.SahinGame.setMode('garage', '${p.selectedCity}');")
                _jsCommands.trySend("window.SahinGame.setDamageLevel($updatedWear);")
            }
            ScreenRoute.Calibration -> {
                awaitingRunStart = false
                resetInputCaches()
                val opts = JSONObject().apply {
                    put("calibration", true)
                    put("city", p.selectedCity)
                    put("weather", p.selectedWeather)
                }
                _jsCommands.trySend("window.SahinGame.startGame(${opts});")
            }
            ScreenRoute.Paused -> {
                awaitingRunStart = false
                resetInputCaches()
                _jsCommands.trySend("window.SahinGame.setMode('paused', null);")
            }
            ScreenRoute.Playing -> {
                resetInputCaches()
                _jsCommands.trySend("window.SahinGame.setMode('playing', null);")
            }
            else -> {}
        }
        val resetReturnRoute = route == ScreenRoute.Menu || route == ScreenRoute.Playing || route == ScreenRoute.Garage
        _uiState.update {
            it.copy(
                route = route,
                returnRouteAfterSubScreen = if (resetReturnRoute) ScreenRoute.Menu else it.returnRouteAfterSubScreen
            )
        }
        updateRadioMix()
    }

    fun openSettingsFromPause() {
        _jsCommands.trySend("window.SahinGame.playUiSound('click');")
        _uiState.update {
            it.copy(
                route = ScreenRoute.Settings,
                returnRouteAfterSubScreen = ScreenRoute.Paused
            )
        }
        updateRadioMix()
    }

    fun navigateBackFromSettings() {
        val target = _uiState.value.returnRouteAfterSubScreen
        _jsCommands.trySend("window.SahinGame.playUiSound('click');")
        if (target == ScreenRoute.Paused) {
            _uiState.update { it.copy(route = ScreenRoute.Paused) }
            updateRadioMix()
        } else {
            navigateTo(ScreenRoute.Menu)
        }
    }

    fun startQuickPlay(gameMode: String = _uiState.value.progress.selectedGameMode, chapter: Int = _uiState.value.progress.selectedChapter) {
        runFinalized = false
        awaitingRunStart = true
        runStartTimestampMs = System.currentTimeMillis()
        resetInputCaches()
        val p = _uiState.value.progress.copy(selectedGameMode = gameMode, selectedChapter = chapter)
        saveProgressEverywhere(p)
        val opts = JSONObject().apply {
            put("calibration", false)
            put("gameMode", gameMode)
            put("chapter", chapter)
            put("city", p.selectedCity)
            put("weather", p.selectedWeather)
            put("dynamicCycle", p.dynamicCycle)
            put("initialDamagePct", p.carWearPct)
        }
        _uiState.update {
            it.copy(
                route = ScreenRoute.Playing,
                returnRouteAfterSubScreen = ScreenRoute.Menu,
                progress = p,
                lastEarnedCoins = 0,
                lastEarnedStars = 0
            )
        }
        _jsCommands.trySend("window.SahinGame.startGame(${opts});")
        updateRadioMix()
    }

    fun retryRun() {
        val p = _uiState.value.progress
        startQuickPlay(p.selectedGameMode, p.selectedChapter)
    }

    fun handleBack(): Boolean {
        return when (_uiState.value.route) {
            ScreenRoute.Playing -> {
                if (_uiState.value.telemetry.photoMode) {
                    setPhotoMode(false)
                } else {
                    navigateTo(ScreenRoute.Paused)
                }
                true
            }
            ScreenRoute.Paused -> { navigateTo(ScreenRoute.Playing); true }
            ScreenRoute.Settings -> { navigateBackFromSettings(); true }
            ScreenRoute.About -> { navigateTo(ScreenRoute.Settings); true }
            ScreenRoute.Garage, ScreenRoute.CityMode, ScreenRoute.Campaign,
            ScreenRoute.Calibration, ScreenRoute.Busted, ScreenRoute.Victory -> { navigateTo(ScreenRoute.Menu); true }
            ScreenRoute.Menu -> false
        }
    }

    fun onTelemetryJson(raw: String) {
        try {
            val j = JSONObject(raw)
            val t = GameTelemetry(
                mode = j.optString("mode", "menu"),
                gameMode = j.optString("gameMode", "endless"),
                city = j.optString("city", "ankara"),
                street = j.optString("street", "Atatürk Bulvarı"),
                surface = j.optString("surface", "asphalt"),
                speedKmh = j.optInt("speedKmh", 0),
                score = j.optInt("score", 0),
                driftMult = j.optInt("driftMult", 1),
                activeDrift = j.optInt("activeDrift", 0),
                bestDrift = j.optInt("bestDrift", 0),
                elapsed = j.optInt("elapsed", 0),
                timeLeft = j.optInt("timeLeft", 0),
                wanted = j.optInt("wanted", 1),
                nos = j.optInt("nos", 100),
                nosActive = j.optBoolean("nosActive", false),
                pinDown = j.optDouble("pinDown", 0.0).toFloat(),
                pacing = j.optString("pacing", "BIRIKIM"),
                copsWrecked = j.optInt("copsWrecked", 0),
                nearMiss = j.optInt("nearMiss", 0),
                deliveriesDone = j.optInt("deliveriesDone", 0),
                deliveriesGoal = j.optInt("deliveriesGoal", 3),
                passengersDone = j.optInt("passengersDone", 0),
                passengersGoal = j.optInt("passengersGoal", 4),
                passengerState = j.optString("passengerState", "none"),
                targetDistM = j.optInt("targetDistM", 0),
                subtitle = j.optString("subtitle", ""),
                megaphoneText = j.optString("megaphoneText", ""),
                radioOn = j.optBoolean("radioOn", true),
                radioStation = j.optString("radioStation", "94.8 ARABESK FM"),
                damagePct = j.optInt("damagePct", 0),
                steeringPull = j.optDouble("steeringPull", 0.0).toFloat(),
                flatTire = j.optBoolean("flatTire", false),
                wheelsLost = j.optInt("wheelsLost", 0),
                engineFire = j.optBoolean("engineFire", false),
                glassBroken = j.optBoolean("glassBroken", false),
                cameraMode = j.optString("cameraMode", "chase"),
                gear = j.optString("gear", "N"),
                missionText = j.optString("missionText", ""),
                missionReward = j.optInt("missionReward", 0),
                missionProgress = j.optDouble("missionProgress", 0.0).toFloat().coerceIn(0f, 1f),
                missionGoalLabel = j.optString("missionGoalLabel", ""),
                chapterGoalText = j.optString("chapterGoalText", ""),
                chapterProgress = j.optDouble("chapterProgress", 0.0).toFloat().coerceIn(0f, 1f),
                chapterProgressLabel = j.optString("chapterProgressLabel", ""),
                escapeProgress = j.optDouble("escapeProgress", 0.0).toFloat().coerceIn(0f, 1f),
                objectiveHint = j.optString("objectiveHint", ""),
                adrenalineStreak = j.optInt("adrenalineStreak", 0),
                countdownLabel = j.optString("countdownLabel", ""),
                bossHeliActive = j.optBoolean("bossHeliActive", false),
                pursuitStyle = j.optString("pursuitStyle", "balanced"),
                pursuitTactic = j.optString("pursuitTactic", "patrol"),
                driftAngleDeg = j.optInt("driftAngleDeg", 0),
                rpm = j.optDouble("rpm", 0.14).toFloat().coerceIn(0f, 1.1f),
                transmissionMode = j.optString("transmissionMode", "auto"),
                physicsProfile = j.optString("physicsProfile", "balanced"),
                timeOfDay = j.optString("timeOfDay", "night"),
                photoMode = j.optBoolean("photoMode", false),
                photoFilter = j.optString("photoFilter", "none"),
                distanceM = j.optInt("distanceM", 0),
                maxDriftAngle = j.optInt("maxDriftAngle", 0)
            )
            val nowMs = System.currentTimeMillis()
            val launchAgeMs = nowMs - runStartTimestampMs
            val ignoreStaleFrame = awaitingRunStart && launchAgeMs in 0..4000L && t.mode != "playing"
            if (awaitingRunStart && ((t.mode == "playing" && (t.elapsed <= 2 || t.countdownLabel.isNotEmpty() || launchAgeMs >= 1200L)) || launchAgeMs > 4000L)) {
                awaitingRunStart = false
            }
            if (ignoreStaleFrame) return
            _uiState.update { state ->
                var nextRoute = state.route
                if (t.mode == "busted" && state.route == ScreenRoute.Playing) nextRoute = ScreenRoute.Busted
                else if (t.mode == "victory" && state.route == ScreenRoute.Playing) nextRoute = ScreenRoute.Victory
                else if (t.mode == "paused" && state.route == ScreenRoute.Playing) nextRoute = ScreenRoute.Paused
                state.copy(telemetry = t, route = nextRoute)
            }
            updateRadioMix()
            if ((t.mode == "busted" || t.mode == "victory") && !runFinalized) {
                finalizeRun(t, t.mode == "victory")
            }
        } catch (_: Exception) {}
    }

    private fun finalizeRun(t: GameTelemetry, victory: Boolean) {
        runFinalized = true
        val cur = _uiState.value.progress
        val earned = (t.score / 25).coerceAtLeast(50) + t.copsWrecked * 150 + (if (victory) 500 else 0)
        var stars = 0
        val newStarsMap = cur.chapterStars.toMutableMap()
        if (victory && cur.selectedGameMode == "campaign") {
            stars = if (t.score >= 4500 || t.nearMiss >= 3) 3 else if (t.copsWrecked >= 1 || t.bestDrift >= 600) 2 else 1
            val prev = newStarsMap[cur.selectedChapter] ?: 0
            if (stars > prev) newStarsMap[cur.selectedChapter] = stars
        }
        val updatedDaily = DailyChallenges.applyRun(cur.dailyChallenges, t)
        val updated = cur.copy(
            coins = cur.coins + earned,
            bestScore = maxOf(cur.bestScore, t.score),
            totalCopsWrecked = cur.totalCopsWrecked + t.copsWrecked,
            totalNearMiss = cur.totalNearMiss + t.nearMiss,
            carWearPct = t.damagePct.coerceIn(0, 92),
            chapterStars = newStarsMap,
            dailyChallenges = updatedDaily
        )
        saveProgressEverywhere(updated)
        _uiState.update { it.copy(progress = updated, lastEarnedCoins = earned, lastEarnedStars = stars) }

        val backend = cloudBackend
        val uid = currentUserId
        if (backend != null && !uid.isNullOrBlank()) {
            viewModelScope.launch {
                backend.recordRun(
                    uid,
                    CloudRunRecord(
                        city = t.city,
                        gameMode = t.gameMode,
                        carId = cur.custom.carId,
                        score = t.score.toLong(),
                        bestDrift = t.bestDrift.toLong(),
                        copsWrecked = t.copsWrecked.toLong(),
                        nearMiss = t.nearMiss.toLong(),
                        elapsedSec = t.elapsed.toLong(),
                        earnedCoins = earned.toLong(),
                        victory = victory
                    )
                )
            }
        }
    }

    fun selectOrBuyCar(car: TofasCar) {
        val cur = _uiState.value.progress
        val totalStars = cur.chapterStars.values.sum()
        if (cur.ownedCars.contains(car.id)) {
            val nextCustom = cur.custom.copy(carId = car.id)
            val updated = cur.copy(custom = nextCustom)
            saveProgressEverywhere(updated)
            _uiState.update { it.copy(progress = updated) }
            sendCustomToWeb(nextCustom)
            _jsCommands.trySend("window.SahinGame.playUiSound('click');")
        } else if (totalStars >= car.requiredStars && cur.coins >= car.price) {
            val nextOwned = cur.ownedCars + car.id
            val nextCustom = cur.custom.copy(carId = car.id)
            val updated = cur.copy(coins = cur.coins - car.price, ownedCars = nextOwned, custom = nextCustom)
            saveProgressEverywhere(updated)
            _uiState.update { it.copy(progress = updated) }
            sendCustomToWeb(nextCustom)
            _jsCommands.trySend("window.SahinGame.playUiSound('ignition');")
        } else {
            _jsCommands.trySend("window.SahinGame.playUiSound('click');")
        }
    }

    fun updateCustom(transform: (GarageCustomState) -> GarageCustomState, sound: String = "click") {
        val cur = _uiState.value.progress
        val next = transform(cur.custom)
        val updated = cur.copy(custom = next)
        saveProgressEverywhere(updated)
        _uiState.update { it.copy(progress = updated) }
        sendCustomToWeb(next)
        _jsCommands.trySend("window.SahinGame.playUiSound('$sound');")
    }

    fun generateAiExhaustSound(rawPrompt: String) {
        val prompt = rawPrompt.trim()
        val cur = _uiState.value.progress
        if (prompt.isEmpty()) {
            _aiSoundState.value = AiSoundUiState.Error(com.example.ui.i18n.AppStrings.of(cur.language).aiSoundErrorEmpty)
            return
        }
        val carName = GameCatalog.cars.find { it.id == cur.custom.carId }?.displayName(cur.brandSafe) ?: "Şahin S"
        viewModelScope.launch {
            _aiSoundState.value = AiSoundUiState.Loading
            try {
                val profile = aiSoundDesigner.designExhaustProfile(prompt, carName, cur.language)
                val nextCustom = cur.custom.copy(exhaustPack = "popcorn_fire")
                val updated = _uiState.value.progress.copy(
                    custom = nextCustom,
                    aiAcousticProfile = profile
                )
                saveProgressEverywhere(updated)
                _uiState.update { it.copy(progress = updated) }
                sendCustomToWeb(nextCustom)
                sendAiAcousticProfileToWeb(profile)
                _aiSoundState.value = AiSoundUiState.Success(profile)
                _jsCommands.trySend("window.SahinGame.previewExhaustShow();")
            } catch (e: TimeoutCancellationException) {
                Log.e(TAG, "AI exhaust generation timed out", e)
                _aiSoundState.value = AiSoundUiState.Error(e.localizedMessage ?: "AI request timed out. Please try again.")
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "AI exhaust generation failed", e)
                _aiSoundState.value = AiSoundUiState.Error(e.localizedMessage ?: "AI sound generation failed.")
            }
        }
    }

    fun clearAiExhaustSound() {
        val updated = _uiState.value.progress.copy(aiAcousticProfile = null)
        saveProgressEverywhere(updated)
        _uiState.update { it.copy(progress = updated) }
        _aiSoundState.value = AiSoundUiState.Idle
        _jsCommands.trySend("window.SahinGame.clearAiAcousticProfile();")
        _jsCommands.trySend("window.SahinGame.playUiSound('click');")
    }

    fun previewExhaustShow() {
        _jsCommands.trySend("window.SahinGame.previewExhaustShow();")
    }

    fun buyUpgrade(key: String, cost: Int) {
        val cur = _uiState.value.progress
        val level = cur.custom.upgrades[key] ?: 0
        if (level >= 3 || cur.coins < cost) return
        val nextUpgrades = cur.custom.upgrades.toMutableMap().apply { put(key, level + 1) }
        val nextCustom = cur.custom.copy(upgrades = nextUpgrades)
        val updated = cur.copy(coins = cur.coins - cost, custom = nextCustom)
        saveProgressEverywhere(updated)
        _uiState.update { it.copy(progress = updated) }
        sendCustomToWeb(nextCustom)
        _jsCommands.trySend("window.SahinGame.playUiSound('wrench');")
    }

    fun repairCarTier(tier: Int) {
        val cur = _uiState.value.progress
        if (cur.carWearPct <= 0) return
        val (cost, reducePct) = when (tier) {
            1 -> 150 to 35
            2 -> 300 to 70
            else -> 500 to 100
        }
        if (cur.coins < cost) return
        val nextWear = (cur.carWearPct - reducePct).coerceAtLeast(0)
        val updated = cur.copy(coins = cur.coins - cost, carWearPct = nextWear)
        saveProgressEverywhere(updated)
        _uiState.update { it.copy(progress = updated) }
        _jsCommands.trySend("window.SahinGame.setDamageLevel($nextWear);")
        _jsCommands.trySend("window.SahinGame.playUiSound('wrench');")
    }

    fun updateCalibration(transform: (CalibrationState) -> CalibrationState) {
        val cur = _uiState.value.progress
        val next = transform(cur.calibration)
        val updated = cur.copy(calibration = next)
        saveProgressEverywhere(updated)
        _uiState.update { it.copy(progress = updated) }
        sendCalibrationToWeb(next)
    }

    fun updateCityAndMode(city: String? = null, weather: String? = null, mode: String? = null) {
        val cur = _uiState.value.progress
        val updated = cur.copy(
            selectedCity = city ?: cur.selectedCity,
            selectedWeather = weather ?: cur.selectedWeather,
            selectedGameMode = mode ?: cur.selectedGameMode
        )
        saveProgressEverywhere(updated)
        _uiState.update { it.copy(progress = updated) }
        _jsCommands.trySend("window.SahinGame.playUiSound('click');")
    }

    fun updateAudioSettings(transform: (AudioSettingsState) -> AudioSettingsState) {
        val cur = _uiState.value.progress
        val next = transform(cur.audio)
        if (next.radioStation != "off") {
            lastNonOffStation = next.radioStation
        }
        val updated = cur.copy(audio = next)
        saveProgressEverywhere(updated)
        _uiState.update { it.copy(progress = updated) }
        sendAudioToWeb(next)
        radioPlayer.selectStation(next.radioStation)
        updateRadioMix()
    }

    fun updateGraphics(
        quality: String? = null,
        photoSafe: Boolean? = null,
        retroMode: Boolean? = null,
        reduceShake: Boolean? = null,
        colorblindSafe: Boolean? = null,
        brandSafe: Boolean? = null
    ) {
        val cur = _uiState.value.progress
        val q = quality ?: cur.graphicsQuality
        val ps = photoSafe ?: cur.photosensitiveSafe
        val rm = retroMode ?: cur.retroMode
        val rs = reduceShake ?: cur.reduceShake
        val cb = colorblindSafe ?: cur.colorblindSafe
        val bs = brandSafe ?: cur.brandSafe
        val updated = cur.copy(
            graphicsQuality = q,
            photosensitiveSafe = ps,
            retroMode = rm,
            reduceShake = rs,
            colorblindSafe = cb,
            brandSafe = bs
        )
        saveProgressEverywhere(updated)
        _uiState.update { it.copy(progress = updated) }
        _jsCommands.trySend("window.SahinGame.updateGraphics('$q', $ps, $rm, $rs, $cb, $bs);")
    }

    fun setLanguage(lang: String) {
        val safeLang = if (lang in setOf("tr", "en", "de", "ar")) lang else "tr"
        val cur = _uiState.value.progress
        if (cur.language == safeLang) return
        val updated = cur.copy(language = safeLang)
        saveProgressEverywhere(updated)
        _uiState.update { it.copy(progress = updated) }
        _jsCommands.trySend("window.SahinGame.setLanguage('$safeLang');")
        _jsCommands.trySend("window.SahinGame.playUiSound('click');")
    }

    fun setHybridInput(handbrake: Boolean, nos: Boolean) {
        val mask = (if (handbrake) 1 else 0) or (if (nos) 2 else 0)
        if (mask == lastHybridMask) return
        lastHybridMask = mask
        _jsCommands.trySend("window.SahinGame.setHybridAction($handbrake, $nos);")
    }

    fun setClassicInput(
        left: Boolean,
        right: Boolean,
        gas: Boolean,
        brake: Boolean,
        handbrake: Boolean,
        nos: Boolean,
        reverse: Boolean = false
    ) {
        val mask = (if (left) 1 else 0) or
            (if (right) 2 else 0) or
            (if (gas) 4 else 0) or
            (if (brake) 8 else 0) or
            (if (handbrake) 16 else 0) or
            (if (nos) 32 else 0) or
            (if (reverse) 64 else 0)
        if (mask == lastClassicMask) return
        lastClassicMask = mask
        _jsCommands.trySend("window.SahinGame.setClassicControls($left, $right, $gas, $brake, $handbrake, $nos, $reverse);")
    }

    fun cycleCameraMode() {
        _jsCommands.trySend("window.SahinGame.cycleCamera();")
    }

    private var lastRearView: Boolean? = null

    fun setRearView(active: Boolean) {
        if (lastRearView == active) return
        lastRearView = active
        _jsCommands.trySend("window.SahinGame.setRearView($active);")
    }

    fun flashHeadlights() {
        _jsCommands.trySend("window.SahinGame.flashHeadlights();")
    }

    fun shiftGearUp() {
        _jsCommands.trySend("window.SahinGame.shiftGearUp();")
    }

    fun shiftGearDown() {
        _jsCommands.trySend("window.SahinGame.shiftGearDown();")
    }

    fun setDynamicCycle(enabled: Boolean) {
        val cur = _uiState.value.progress
        val updated = cur.copy(dynamicCycle = enabled)
        saveProgressEverywhere(updated)
        _uiState.update { it.copy(progress = updated) }
        _jsCommands.trySend("window.SahinGame.setDynamicCycle($enabled);")
    }

    fun setPhotoMode(active: Boolean) {
        _jsCommands.trySend("window.SahinGame.setPhotoMode($active);")
        _uiState.update { it.copy(telemetry = it.telemetry.copy(photoMode = active)) }
        updateRadioMix()
    }

    fun setPhotoOptions(
        preset: String? = null,
        filter: String? = null,
        brightness: Float? = null,
        vignette: Float? = null
    ) {
        val j = JSONObject().apply {
            if (preset != null) put("preset", preset)
            if (filter != null) put("filter", filter)
            if (brightness != null) put("brightness", brightness.toDouble())
            if (vignette != null) put("vignette", vignette.toDouble())
        }
        _jsCommands.trySend("window.SahinGame.setPhotoOptions(${j});")
        if (filter != null) {
            _uiState.update { it.copy(telemetry = it.telemetry.copy(photoFilter = filter)) }
        }
    }

    fun orbitPhotoCam(dyaw: Float, dpitch: Float, dzoom: Float = 0f) {
        _jsCommands.trySend("window.SahinGame.orbitPhotoCam($dyaw, $dpitch, $dzoom);")
    }

    fun claimDailyChallenge(challengeId: String) {
        val cur = _uiState.value.progress
        val ensured = DailyChallenges.ensureToday(cur.dailyChallenges)
        val def = DailyChallenges.defsForDate(ensured.dateKey).find { it.id == challengeId } ?: return
        if (!DailyChallenges.isClaimable(ensured, def)) return
        val updatedDaily = ensured.copy(claimedIds = ensured.claimedIds + def.id)
        val updated = cur.copy(
            coins = cur.coins + def.rewardCoins,
            dailyChallenges = updatedDaily
        )
        saveProgressEverywhere(updated)
        _uiState.update { it.copy(progress = updated) }
        _jsCommands.trySend("window.SahinGame.playUiSound('combo');")
    }

    fun toggleRadio() {
        val cur = _uiState.value.progress.audio.radioStation
        val nextStation = if (cur == "off") lastNonOffStation else "off"
        updateAudioSettings { it.copy(radioStation = nextStation) }
        _jsCommands.trySend("window.SahinGame.setRadioStation('$nextStation');")
    }

    fun switchRadioStation() {
        val cur = _uiState.value.progress.audio.radioStation
        val idx = stationCycle.indexOf(cur)
        val nextStation = if (idx >= 0) stationCycle[(idx + 1) % stationCycle.size] else stationCycle[0]
        lastNonOffStation = nextStation
        updateAudioSettings { it.copy(radioStation = nextStation) }
        _jsCommands.trySend("window.SahinGame.setRadioStation('$nextStation');")
    }

    fun toggleMasterMute() {
        val nextMuted = !_uiState.value.progress.audio.masterMuted
        updateAudioSettings { it.copy(masterMuted = nextMuted) }
        _jsCommands.trySend("window.SahinGame.setMasterAudio($nextMuted, ${_uiState.value.progress.audio.masterVol});")
    }

    fun setMasterVolume(vol: Float) {
        val clamped = vol.coerceIn(0f, 1f)
        updateAudioSettings { it.copy(masterVol = clamped, masterMuted = clamped <= 0.01f) }
        _jsCommands.trySend("window.SahinGame.setMasterAudio(${clamped <= 0.01f}, $clamped);")
    }

    fun onAppPause() {
        radioPlayer.onAppPause()
    }

    fun onAppResume() {
        radioPlayer.onAppResume()
        updateRadioMix()
    }

    override fun onCleared() {
        radioPlayer.release()
        super.onCleared()
    }

    private fun updateRadioMix() {
        val st = _uiState.value
        val inPlay = st.route == ScreenRoute.Playing || st.route == ScreenRoute.Calibration
        val paused = st.route == ScreenRoute.Paused || st.route == ScreenRoute.Busted || st.route == ScreenRoute.Victory ||
            (st.route == ScreenRoute.Settings && st.returnRouteAfterSubScreen == ScreenRoute.Paused)
        val muted = st.progress.audio.masterMuted || (!st.progress.audio.menuRadioEnabled && !inPlay)
        val ducked = st.telemetry.megaphoneText.isNotBlank() || st.telemetry.pinDown > 0.15f
        val focusMusicMult = when (st.progress.audio.audioFocus) {
            "music" -> 1.32f
            "engine", "police", "sfx" -> 0.58f
            else -> 1.0f
        }
        val effectiveVol = (st.progress.audio.musicVol * st.progress.audio.masterVol * focusMusicMult).coerceIn(0f, 1f)
        val volStep = (effectiveVol * 100f).toInt()
        val mixKey = (volStep shl 3) or (if (paused) 1 else 0) or (if (ducked) 2 else 0) or (if (muted) 4 else 0)
        if (mixKey == lastRadioMixKey) return
        lastRadioMixKey = mixKey
        radioPlayer.setMix(effectiveVol, paused, ducked, muted)
    }

    private fun sendCustomToWeb(c: GarageCustomState) {
        val uj = JSONObject()
        c.upgrades.forEach { (k, v) -> uj.put(k, v) }
        val j = JSONObject().apply {
            put("carId", c.carId)
            put("colorHex", c.colorHex)
            put("rim", c.rim)
            put("tint", c.tint.toDouble())
            put("lip", c.lip)
            put("spoiler", c.spoiler)
            put("underglow", c.underglow)
            put("underglowColorHex", c.underglowColorHex)
            put("underglowMode", c.underglowMode)
            put("underglowIntensity", c.underglowIntensity.toDouble())
            put("underglowSpeed", c.underglowSpeed.toDouble())
            put("stance", c.stance)
            put("suspensionHeight", c.suspensionHeight.coerceIn(-0.10f, 0.08f).toDouble())
            put("exhaustPack", c.exhaustPack)
            put("livery", c.livery)
            put("sticker", c.sticker)
            put("charm", c.charm)
            put("upgrades", uj)
        }
        _jsCommands.trySend("window.SahinGame.updateCustom(${j});")
    }

    private fun sendCalibrationToWeb(c: CalibrationState) {
        val j = JSONObject().apply {
            put("sensitivity", c.sensitivity.toDouble())
            put("handbrakeThreshold", c.handbrakeThreshold)
            put("controlMode", c.controlMode)
            put("haptics", c.haptics)
            put("physicsProfile", c.physicsProfile)
            put("transmissionMode", c.transmissionMode)
        }
        _jsCommands.trySend("window.SahinGame.updateCalibration(${j});")
    }

    private fun sendAudioToWeb(a: AudioSettingsState) {
        val j = JSONObject().apply {
            put("masterMuted", a.masterMuted)
            put("masterVol", a.masterVol.toDouble())
            put("musicVol", a.musicVol.toDouble())
            put("engineVol", a.engineVol.toDouble())
            put("sfxVol", a.sfxVol.toDouble())
            put("policeVol", a.policeVol.toDouble())
            put("ambienceVol", a.ambienceVol.toDouble())
            put("culturalAmbience", a.culturalAmbience)
            put("radioStation", a.radioStation)
            put("menuRadioEnabled", a.menuRadioEnabled)
            put("audioFocus", a.audioFocus)
        }
        _jsCommands.trySend("window.SahinGame.updateAudioSettings(${j});")
    }

    private fun sendAiAcousticProfileToWeb(ap: AiAcousticProfile) {
        val j = JSONObject().apply {
            put("displayName", ap.displayName)
            put("tunerNote", ap.tunerNote)
            put("pitchMul", ap.pitchMul.toDouble())
            put("volMul", ap.volMul.toDouble())
            put("cutoffAdd", ap.cutoffAdd.toDouble())
            put("crackAdd", ap.crackAdd)
            put("popGain", ap.popGain.toDouble())
            put("turboBoost", ap.turboBoost.toDouble())
            put("lopeMul", ap.lopeMul.toDouble())
            put("flutterCount", ap.flutterCount)
            put("spoolFreqHz", ap.spoolFreqHz.toDouble())
            put("pipeRaspQ", ap.pipeRaspQ.toDouble())
            put("flameLenMul", ap.flameLenMul.toDouble())
            put("crackDecay", ap.crackDecay.toDouble())
            put("whooshGain", ap.whooshGain.toDouble())
        }
        _jsCommands.trySend("window.SahinGame.applyAiAcousticProfile(${j});")
    }

    private companion object {
        const val TAG = "GameVM"
    }
}
