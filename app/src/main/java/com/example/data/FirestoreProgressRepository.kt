package com.example.data

import android.content.Context
import com.example.R
import com.example.model.*
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.Query
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await

class FirestoreProgressRepository(
    private val db: FirebaseFirestore,
    private val auth: FirebaseAuth = Firebase.auth
) : CloudSyncBackend {

    constructor(context: Context) : this(
        FirebaseFirestore.getInstance(
            context.applicationContext.getString(R.string.firestore_database_id)
        )
    )

    private fun requireUserId(expectedUid: String): String {
        val uid = auth.currentUser?.uid
            ?: throw IllegalStateException("User must be signed in with Google before accessing Firestore.")
        check(uid == expectedUid) { "Signed-in user changed; refusing cross-user Firestore operation." }
        return uid
    }

    override fun observeUserSave(userId: String): Flow<CloudSaveSnapshot> = flow {
        val uid = requireUserId(userId)
        val path = "users/$uid"
        emitAll(
            db.collection("users").document(uid)
                .snapshots()
                .map { snapshot ->
                    if (!snapshot.exists()) {
                        CloudSaveSnapshot.Missing
                    } else {
                        val raw = snapshot.data ?: emptyMap()
                        val displayName = (raw["displayName"] as? String)?.takeIf { it.isNotBlank() } ?: "Şahin Pilotu"
                        CloudSaveSnapshot.Exists(
                            progress = decodeUserProgress(raw),
                            displayName = displayName
                        )
                    }
                }
                .catch { error ->
                    val firestoreError = generateSequence(error) { it.cause }
                        .filterIsInstance<FirebaseFirestoreException>()
                        .firstOrNull()
                    if (firestoreError == null && error is CancellationException) throw error
                    val exceptionToLog = firestoreError ?: (error as? Exception)
                    if (exceptionToLog != null && auth.currentUser?.uid == uid) {
                        handleFirestoreError(exceptionToLog, OperationType.GET, path)
                    }
                    throw error
                }
        )
    }

    override fun observeRunHistory(userId: String): Flow<List<CloudRunRecord>> = flow {
        val uid = requireUserId(userId)
        val path = "users/$uid/runs"
        emitAll(
            db.collection("users").document(uid).collection("runs")
                .orderBy("createdAt", Query.Direction.DESCENDING)
                .limit(15)
                .snapshots()
                .map { snapshot ->
                    snapshot.toObjects(
                        CloudRunRecord::class.java,
                        DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                    )
                }
                .catch { error ->
                    val firestoreError = generateSequence(error) { it.cause }
                        .filterIsInstance<FirebaseFirestoreException>()
                        .firstOrNull()
                    if (firestoreError == null && error is CancellationException) throw error
                    val exceptionToLog = firestoreError ?: (error as? Exception)
                    if (exceptionToLog != null && auth.currentUser?.uid == uid) {
                        handleFirestoreError(exceptionToLog, OperationType.LIST, path)
                    }
                    throw error
                }
        )
    }

    override suspend fun saveProgress(
        userId: String,
        displayName: String,
        progress: UserProgress,
        createIfMissing: Boolean
    ): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}"
        return try {
            val uid = requireUserId(userId)
            val docRef = db.collection("users").document(uid)
            docPath = docRef.path
            val updatePayload = buildMutablePayload(displayName, progress)
            try {
                docRef.update(updatePayload).await()
            } catch (e: FirebaseFirestoreException) {
                if (e.code == FirebaseFirestoreException.Code.NOT_FOUND && createIfMissing) {
                    val createPayload = HashMap<String, Any>(updatePayload).apply {
                        put("userId", uid)
                        put("createdAt", FieldValue.serverTimestamp())
                    }
                    docRef.set(createPayload).await()
                } else {
                    throw e
                }
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, docPath)
            Result.failure(e)
        }
    }

    override suspend fun recordRun(userId: String, record: CloudRunRecord): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/runs"
        return try {
            val uid = requireUserId(userId)
            val safeCity = record.city.takeIf { it in VALID_CITIES } ?: "ankara"
            val safeMode = record.gameMode.takeIf { it in VALID_MODES } ?: "endless"
            val safeCar = record.carId.ifBlank { "sahin" }.take(32)
            val docRef = db.collection("users").document(uid).collection("runs").document()
            docPath = docRef.path
            val payload = mapOf<String, Any>(
                "city" to safeCity,
                "gameMode" to safeMode,
                "carId" to safeCar,
                "score" to record.score.coerceIn(0L, 100_000_000L),
                "bestDrift" to record.bestDrift.coerceIn(0L, 10_000_000L),
                "copsWrecked" to record.copsWrecked.coerceIn(0L, 10_000L),
                "nearMiss" to record.nearMiss.coerceIn(0L, 10_000L),
                "elapsedSec" to record.elapsedSec.coerceIn(0L, 86_400L),
                "earnedCoins" to record.earnedCoins.coerceIn(0L, 1_000_000L),
                "victory" to record.victory,
                "createdAt" to FieldValue.serverTimestamp()
            )
            docRef.set(payload).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, docPath)
            Result.failure(e)
        }
    }

    override suspend fun deleteRun(userId: String, runId: String): Result<Unit> {
        var docPath = "users/${auth.currentUser?.uid ?: "unauthenticated"}/runs/$runId"
        return try {
            val uid = requireUserId(userId)
            require(runId.isNotBlank()) { "Run ID must not be blank" }
            val docRef = db.collection("users").document(uid).collection("runs").document(runId)
            docPath = docRef.path
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docPath)
            Result.failure(e)
        }
    }

    private fun buildMutablePayload(displayName: String, p: UserProgress): Map<String, Any> {
        val validCars = GameCatalog.cars.map { it.id }.toSet()
        val safeName = displayName.trim().ifBlank { "Şahin Pilotu" }.take(60)
        val safeOwned = (p.ownedCars + "sahin").filter { it in validCars }.take(8).ifEmpty { listOf("sahin") }
        val safeCarId = p.custom.carId.takeIf { it in validCars } ?: "sahin"
        val safeCity = p.selectedCity.takeIf { it in VALID_CITIES } ?: "ankara"
        val safeWeather = p.selectedWeather.takeIf { it in VALID_WEATHERS } ?: "clear"
        val safeMode = p.selectedGameMode.takeIf { it in VALID_MODES } ?: "endless"
        val safeChapter = p.selectedChapter.coerceIn(1, 30)
        val safeLang = p.language.takeIf { it in VALID_LANGUAGES } ?: "tr"
        val safeGfx = p.graphicsQuality.takeIf { it in VALID_GFX } ?: "high"

        val upgradesMap = mapOf(
            "turbo" to (p.custom.upgrades["turbo"] ?: 0).coerceIn(0, 3),
            "diff" to (p.custom.upgrades["diff"] ?: 0).coerceIn(0, 3),
            "bumper" to (p.custom.upgrades["bumper"] ?: 0).coerceIn(0, 3),
            "tire" to (p.custom.upgrades["tire"] ?: 0).coerceIn(0, 3)
        )
        val customMap = mapOf<String, Any>(
            "colorHex" to p.custom.colorHex.take(16),
            "rim" to p.custom.rim.take(24),
            "tint" to p.custom.tint.coerceIn(0f, 1f).toDouble(),
            "lip" to p.custom.lip,
            "spoiler" to p.custom.spoiler.take(24),
            "underglow" to p.custom.underglow.take(24),
            "underglowColorHex" to p.custom.underglowColorHex.take(16),
            "underglowMode" to p.custom.underglowMode.take(24),
            "underglowIntensity" to p.custom.underglowIntensity.coerceIn(0.25f, 1.4f).toDouble(),
            "underglowSpeed" to p.custom.underglowSpeed.coerceIn(0.3f, 2.5f).toDouble(),
            "stance" to p.custom.stance.take(24),
            "suspensionHeight" to p.custom.suspensionHeight.coerceIn(-0.10f, 0.08f).toDouble(),
            "livery" to p.custom.livery.take(32),
            "sticker" to p.custom.sticker.take(64),
            "charm" to p.custom.charm.take(24),
            "upgrades" to upgradesMap
        )
        val starsMap = buildMap<String, Any> {
            p.chapterStars.forEach { (k, v) ->
                if (k in 1..30) put(k.toString(), v.coerceIn(0, 3))
            }
        }
        val calibrationMap = mapOf<String, Any>(
            "sensitivity" to p.calibration.sensitivity.coerceIn(0.4f, 2.5f).toDouble(),
            "handbrakeThreshold" to p.calibration.handbrakeThreshold.take(16),
            "controlMode" to p.calibration.controlMode.take(16),
            "haptics" to p.calibration.haptics
        )
        val audioMap = mapOf<String, Any>(
            "masterMuted" to p.audio.masterMuted,
            "masterVol" to p.audio.masterVol.coerceIn(0f, 1f).toDouble(),
            "musicVol" to p.audio.musicVol.coerceIn(0f, 1f).toDouble(),
            "engineVol" to p.audio.engineVol.coerceIn(0f, 1f).toDouble(),
            "sfxVol" to p.audio.sfxVol.coerceIn(0f, 1f).toDouble(),
            "policeVol" to p.audio.policeVol.coerceIn(0f, 1f).toDouble(),
            "ambienceVol" to p.audio.ambienceVol.coerceIn(0f, 1f).toDouble(),
            "culturalAmbience" to p.audio.culturalAmbience,
            "radioStation" to p.audio.radioStation.take(24),
            "menuRadioEnabled" to p.audio.menuRadioEnabled,
            "audioFocus" to p.audio.audioFocus.take(24),
            "subtitles" to p.audio.subtitles
        )
        val a11yMap = mapOf<String, Any>(
            "photosensitiveSafe" to p.photosensitiveSafe,
            "retroMode" to p.retroMode,
            "brandSafe" to p.brandSafe,
            "colorblindSafe" to p.colorblindSafe,
            "reduceShake" to p.reduceShake
        )

        return mapOf(
            "displayName" to safeName,
            "coins" to p.coins.coerceIn(0, 100_000_000),
            "bestScore" to p.bestScore.coerceIn(0, 100_000_000),
            "totalCopsWrecked" to p.totalCopsWrecked.coerceIn(0, 1_000_000),
            "totalNearMiss" to p.totalNearMiss.coerceIn(0, 1_000_000),
            "carWearPct" to p.carWearPct.coerceIn(0, 95),
            "ownedCars" to safeOwned,
            "selectedCarId" to safeCarId,
            "selectedCity" to safeCity,
            "selectedWeather" to safeWeather,
            "selectedGameMode" to safeMode,
            "selectedChapter" to safeChapter,
            "language" to safeLang,
            "graphicsQuality" to safeGfx,
            "customState" to customMap,
            "chapterStars" to starsMap,
            "calibrationState" to calibrationMap,
            "audioState" to audioMap,
            "accessibilityFlags" to a11yMap,
            "updatedAt" to FieldValue.serverTimestamp()
        )
    }

    @Suppress("UNCHECKED_CAST")
    private fun decodeUserProgress(data: Map<String, Any>): UserProgress {
        val validCars = GameCatalog.cars.map { it.id }.toSet()
        val ownedRaw = (data["ownedCars"] as? List<*>)?.mapNotNull { it as? String } ?: emptyList()
        val owned = (ownedRaw.filter { it in validCars } + "sahin").toSet()

        val customRaw = data["customState"] as? Map<String, Any?> ?: emptyMap()
        val upRaw = customRaw["upgrades"] as? Map<String, Any?> ?: emptyMap()
        val upgrades = mapOf(
            "turbo" to ((upRaw["turbo"] as? Number)?.toInt() ?: 0).coerceIn(0, 3),
            "diff" to ((upRaw["diff"] as? Number)?.toInt() ?: 0).coerceIn(0, 3),
            "bumper" to ((upRaw["bumper"] as? Number)?.toInt() ?: 0).coerceIn(0, 3),
            "tire" to ((upRaw["tire"] as? Number)?.toInt() ?: 0).coerceIn(0, 3)
        )
        val rawCarId = (data["selectedCarId"] as? String) ?: "sahin"
        val custom = GarageCustomState(
            carId = rawCarId.takeIf { it in validCars } ?: "sahin",
            colorHex = (customRaw["colorHex"] as? String) ?: "#F4F7FC",
            rim = (customRaw["rim"] as? String) ?: "cms40",
            tint = (customRaw["tint"] as? Number)?.toFloat() ?: 0.5f,
            lip = (customRaw["lip"] as? Boolean) ?: false,
            spoiler = (customRaw["spoiler"] as? String) ?: "none",
            underglow = (customRaw["underglow"] as? String) ?: "off",
            underglowColorHex = ((customRaw["underglowColorHex"] as? String) ?: "#00E5FF").take(16),
            underglowMode = ((customRaw["underglowMode"] as? String) ?: "solid").take(24),
            underglowIntensity = ((customRaw["underglowIntensity"] as? Number)?.toFloat() ?: 0.90f).coerceIn(0.25f, 1.4f),
            underglowSpeed = ((customRaw["underglowSpeed"] as? Number)?.toFloat() ?: 1.0f).coerceIn(0.3f, 2.5f),
            stance = (customRaw["stance"] as? String) ?: "stock",
            suspensionHeight = ((customRaw["suspensionHeight"] as? Number)?.toFloat() ?: 0f).coerceIn(-0.10f, 0.08f),
            livery = (customRaw["livery"] as? String) ?: "none",
            sticker = (customRaw["sticker"] as? String) ?: "Babam Sağolsun",
            charm = (customRaw["charm"] as? String) ?: "nazar",
            upgrades = upgrades
        )

        val starsRaw = data["chapterStars"] as? Map<String, Any?> ?: emptyMap()
        val stars = buildMap {
            starsRaw.forEach { (k, v) ->
                val id = k.toIntOrNull()
                val s = (v as? Number)?.toInt()?.coerceIn(0, 3)
                if (id != null && s != null) put(id, s)
            }
        }

        val calRaw = data["calibrationState"] as? Map<String, Any?> ?: emptyMap()
        val calibration = CalibrationState(
            sensitivity = (calRaw["sensitivity"] as? Number)?.toFloat() ?: 1.0f,
            handbrakeThreshold = (calRaw["handbrakeThreshold"] as? String) ?: "med",
            controlMode = (calRaw["controlMode"] as? String) ?: "classic",
            haptics = (calRaw["haptics"] as? Boolean) ?: true
        )

        val audioRaw = data["audioState"] as? Map<String, Any?> ?: emptyMap()
        val rawRadio = (audioRaw["radioStation"] as? String) ?: "arabesk"
        val audio = AudioSettingsState(
            masterMuted = (audioRaw["masterMuted"] as? Boolean) ?: false,
            masterVol = (audioRaw["masterVol"] as? Number)?.toFloat() ?: 1.0f,
            musicVol = (audioRaw["musicVol"] as? Number)?.toFloat() ?: 0.65f,
            engineVol = (audioRaw["engineVol"] as? Number)?.toFloat() ?: 0.75f,
            sfxVol = (audioRaw["sfxVol"] as? Number)?.toFloat() ?: 0.85f,
            policeVol = (audioRaw["policeVol"] as? Number)?.toFloat() ?: 0.80f,
            ambienceVol = (audioRaw["ambienceVol"] as? Number)?.toFloat() ?: 0.60f,
            culturalAmbience = (audioRaw["culturalAmbience"] as? Boolean) ?: true,
            radioStation = if (rawRadio in setOf("arabesk", "turkpop", "turku", "off")) rawRadio else "arabesk",
            menuRadioEnabled = (audioRaw["menuRadioEnabled"] as? Boolean) ?: false,
            audioFocus = (audioRaw["audioFocus"] as? String) ?: "balanced",
            subtitles = (audioRaw["subtitles"] as? Boolean) ?: true
        )

        val a11yRaw = data["accessibilityFlags"] as? Map<String, Any?> ?: emptyMap()

        return UserProgress(
            coins = ((data["coins"] as? Number)?.toInt() ?: 2500).coerceAtLeast(0),
            ownedCars = owned,
            bestScore = ((data["bestScore"] as? Number)?.toInt() ?: 0).coerceAtLeast(0),
            totalCopsWrecked = ((data["totalCopsWrecked"] as? Number)?.toInt() ?: 0).coerceAtLeast(0),
            totalNearMiss = ((data["totalNearMiss"] as? Number)?.toInt() ?: 0).coerceAtLeast(0),
            carWearPct = ((data["carWearPct"] as? Number)?.toInt() ?: 0).coerceIn(0, 95),
            chapterStars = stars,
            custom = custom,
            calibration = calibration,
            audio = audio,
            graphicsQuality = ((data["graphicsQuality"] as? String) ?: "high").takeIf { it in VALID_GFX } ?: "high",
            photosensitiveSafe = (a11yRaw["photosensitiveSafe"] as? Boolean) ?: false,
            retroMode = (a11yRaw["retroMode"] as? Boolean) ?: false,
            brandSafe = (a11yRaw["brandSafe"] as? Boolean) ?: false,
            colorblindSafe = (a11yRaw["colorblindSafe"] as? Boolean) ?: false,
            reduceShake = (a11yRaw["reduceShake"] as? Boolean) ?: false,
            selectedCity = ((data["selectedCity"] as? String) ?: "ankara").takeIf { it in VALID_CITIES } ?: "ankara",
            selectedWeather = ((data["selectedWeather"] as? String) ?: "clear").takeIf { it in VALID_WEATHERS } ?: "clear",
            selectedGameMode = ((data["selectedGameMode"] as? String) ?: "endless").takeIf { it in VALID_MODES } ?: "endless",
            selectedChapter = ((data["selectedChapter"] as? Number)?.toInt() ?: 1).coerceIn(1, 30),
            language = ((data["language"] as? String) ?: "tr").takeIf { it in VALID_LANGUAGES } ?: "tr"
        )
    }

    private companion object {
        val VALID_CITIES = setOf("ankara", "istanbul", "izmir")
        val VALID_WEATHERS = setOf("day_sunny", "sunset", "clear", "rain", "snow")
        val VALID_MODES = setOf("endless", "passenger", "delivery", "timed_escape", "drift", "freeroam", "campaign")
        val VALID_LANGUAGES = setOf("tr", "en", "de", "ar")
        val VALID_GFX = setOf("low", "med", "high", "ultra")
    }
}
