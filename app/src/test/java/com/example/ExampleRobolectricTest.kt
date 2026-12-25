package com.example

import android.app.Application
import android.content.Context
import android.content.pm.ApplicationInfo
import androidx.test.core.app.ApplicationProvider
import com.example.audio.RadioStreamPlayer
import com.example.data.CloudRunRecord
import com.example.data.CloudSaveSnapshot
import com.example.data.CloudSyncBackend
import com.example.data.ProgressRepository
import com.example.data.UiState
import com.example.model.GameCatalog
import com.example.model.ScreenRoute
import com.example.model.UserProgress
import com.example.viewmodel.GameViewModel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.take
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class ExampleRobolectricTest {

  @Test
  fun `app name matches Turkish brand`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val appName = context.getString(R.string.app_name)
    assertEquals("Şahin Drift", appName)
  }

  @Test
  fun `cleartext traffic is disabled and all radio streams use https`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val cleartextFlag = context.applicationInfo.flags and ApplicationInfo.FLAG_USES_CLEARTEXT_TRAFFIC
    assertEquals(0, cleartextFlag)

    val player = RadioStreamPlayer(context)
    val urls = player.allStationMirrorUrls()
    assertTrue(urls.isNotEmpty())
    assertTrue(urls.all { it.startsWith("https://") })
    player.release()
  }

  @Test
  fun `progress repository persists and restores user progress`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val repo = ProgressRepository(context)
    val saved = UserProgress(
      coins = 8450,
      ownedCars = setOf("sahin", "serce", "egea"),
      bestScore = 12400,
      carWearPct = 28,
      selectedCity = "istanbul",
      selectedWeather = "sunset",
      language = "en",
      graphicsQuality = "ultra"
    )
    repo.save(saved)

    val loaded = repo.load()
    assertEquals(8450, loaded.coins)
    assertTrue(loaded.ownedCars.containsAll(setOf("sahin", "serce", "egea")))
    assertEquals(12400, loaded.bestScore)
    assertEquals(28, loaded.carWearPct)
    assertEquals("istanbul", loaded.selectedCity)
    assertEquals("sunset", loaded.selectedWeather)
    assertEquals("en", loaded.language)
    assertEquals("ultra", loaded.graphicsQuality)
  }

  @Test
  fun `game viewmodel navigation and garage purchase flow behave correctly`() {
    val app = ApplicationProvider.getApplicationContext<Application>()
    val vm = GameViewModel(app)

    assertEquals(ScreenRoute.Menu, vm.uiState.value.route)
    vm.startQuickPlay("endless", 1)
    assertEquals(ScreenRoute.Playing, vm.uiState.value.route)

    assertTrue(vm.handleBack())
    assertEquals(ScreenRoute.Paused, vm.uiState.value.route)

    vm.openSettingsFromPause()
    assertEquals(ScreenRoute.Settings, vm.uiState.value.route)
    assertTrue(vm.handleBack())
    assertEquals(ScreenRoute.Paused, vm.uiState.value.route)

    vm.navigateTo(ScreenRoute.Garage)
    assertEquals(ScreenRoute.Garage, vm.uiState.value.route)

    val serce = GameCatalog.cars.first { it.id == "serce" }
    val beforeCoins = vm.uiState.value.progress.coins
    assertFalse(vm.uiState.value.progress.ownedCars.contains("serce"))
    vm.selectOrBuyCar(serce)
    assertTrue(vm.uiState.value.progress.ownedCars.contains("serce"))
    assertEquals(beforeCoins - serce.price, vm.uiState.value.progress.coins)
    assertEquals("serce", vm.uiState.value.progress.custom.carId)

    vm.setLanguage("de")
    assertEquals("de", vm.uiState.value.progress.language)
  }

  @Test
  fun `cloud sync backend pushes initial save and records completed runs`() = runBlocking {
    val app = ApplicationProvider.getApplicationContext<Application>()
    val savedSnapshots = MutableStateFlow<CloudSaveSnapshot>(CloudSaveSnapshot.Missing)
    val runsFlow = MutableStateFlow<List<CloudRunRecord>>(emptyList())
    val fakeBackend = object : CloudSyncBackend {
      override fun observeUserSave(userId: String): Flow<CloudSaveSnapshot> = savedSnapshots
      override fun observeRunHistory(userId: String): Flow<List<CloudRunRecord>> = runsFlow
      override suspend fun saveProgress(
        userId: String,
        displayName: String,
        progress: UserProgress,
        createIfMissing: Boolean
      ): Result<Unit> {
        savedSnapshots.value = CloudSaveSnapshot.Exists(progress, displayName)
        return Result.success(Unit)
      }
      override suspend fun recordRun(userId: String, record: CloudRunRecord): Result<Unit> {
        runsFlow.value = listOf(record.copy(id = "run_test_1")) + runsFlow.value
        return Result.success(Unit)
      }
      override suspend fun deleteRun(userId: String, runId: String): Result<Unit> {
        runsFlow.value = runsFlow.value.filterNot { it.id == runId }
        return Result.success(Unit)
      }
    }

    val vm = GameViewModel(app, fakeBackend, currentUserId = "uid_test_1", accountDisplayName = "Kaan")
    vm.startQuickPlay("endless", 1)
    vm.onTelemetryJson("""{"mode":"playing","gameMode":"endless","city":"istanbul","score":100,"elapsed":1}""")
    vm.onTelemetryJson("""{"mode":"victory","gameMode":"endless","city":"istanbul","score":3200,"bestDrift":900,"copsWrecked":2,"nearMiss":4,"elapsed":75}""")

    val history = vm.runHistoryState.first { it is UiState.Success && it.data.isNotEmpty() }
    assertTrue(history is UiState.Success)
    val runs = (history as UiState.Success).data
    assertEquals(1, runs.size)
    assertEquals("istanbul", runs[0].city)
    assertEquals(3200L, runs[0].score)
    assertTrue(runs[0].victory)
  }

  @Test
  fun `guest mode preference persists and guest viewmodel buffers web commands before collector`() = runBlocking {
    val app = ApplicationProvider.getApplicationContext<Application>()
    val repo = ProgressRepository(app)
    assertFalse(repo.isGuestMode())
    repo.setGuestMode(true)
    assertTrue(repo.isGuestMode())

    val vm = GameViewModel(
      application = app,
      cloudBackend = null,
      currentUserId = null,
      accountDisplayName = "Misafir Sürücü"
    )
    assertEquals(UiState.Success("local"), vm.uiState.value.cloudSyncState)
    val guestHistory = vm.runHistoryState.first()
    assertTrue(guestHistory is UiState.Success && guestHistory.data.isEmpty())

    // Emit before subscriber collects; Channel must deliver all 8 startup commands in order
    vm.onWebReady()
    val commands = vm.jsCommands.take(8).toList()
    assertEquals(8, commands.size)
    assertTrue(commands[0].contains("updateCustom"))
    assertTrue(commands[1].contains("updateCalibration"))
    assertTrue(commands[2].contains("updateAudioSettings"))
    assertTrue(commands[3].contains("updateGraphics"))
    assertTrue(commands[4].contains("setDynamicCycle"))
    assertTrue(commands[5].contains("setLanguage"))
    assertTrue(commands[6].contains("setDamageLevel"))
    assertTrue(commands[7].contains("setExternalRadioActive"))

    vm.startQuickPlay("endless", 1)
    assertEquals(ScreenRoute.Playing, vm.uiState.value.route)
  }

  @Test
  fun `custom rgb neon underglow settings persist and serialize to web bridge`() = runBlocking {
    val app = ApplicationProvider.getApplicationContext<Application>()
    val repo = ProgressRepository(app)
    val customNeon = com.example.model.GarageCustomState(
      carId = "sahin",
      underglow = "custom",
      underglowColorHex = "#FF298F",
      underglowMode = "drift_reactive",
      underglowIntensity = 1.25f,
      underglowSpeed = 1.75f
    )
    repo.save(UserProgress(custom = customNeon))

    val loaded = repo.load()
    assertEquals("custom", loaded.custom.underglow)
    assertEquals("#FF298F", loaded.custom.underglowColorHex)
    assertEquals("drift_reactive", loaded.custom.underglowMode)
    assertEquals(1.25f, loaded.custom.underglowIntensity, 0.001f)
    assertEquals(1.75f, loaded.custom.underglowSpeed, 0.001f)

    val vm = GameViewModel(app, cloudBackend = null, currentUserId = null, accountDisplayName = "Misafir")
    vm.onWebReady()
    val startupCmds = vm.jsCommands.take(7).toList()
    assertTrue(startupCmds[0].contains("underglowColorHex"))
    assertTrue(startupCmds[0].contains("#FF298F"))
    assertTrue(startupCmds[0].contains("drift_reactive"))
  }

  @Test
  fun `ankara drift mode is localized in all four languages and selectable`() {
    val app = ApplicationProvider.getApplicationContext<Application>()
    for (lang in listOf("tr", "en", "de", "ar")) {
      val strings = com.example.ui.i18n.AppStrings.of(lang)
      assertTrue((strings.gameModeLabels["drift"] ?: "").isNotBlank())
      assertTrue((strings.modeShortNames["drift"] ?: "").isNotBlank())
      assertTrue(strings.labelDriftModeHud.isNotBlank())
    }

    val vm = GameViewModel(app, cloudBackend = null, currentUserId = null, accountDisplayName = "Misafir")
    vm.updateCityAndMode(city = "ankara", weather = "sunset", mode = "drift")
    assertEquals("ankara", vm.uiState.value.progress.selectedCity)
    assertEquals("drift", vm.uiState.value.progress.selectedGameMode)

    vm.startQuickPlay("drift", 1)
    assertEquals(ScreenRoute.Playing, vm.uiState.value.route)
  }

  @Test
  fun `suspension height and expanded spoiler styles persist, serialize, and localize`() = runBlocking {
    val app = ApplicationProvider.getApplicationContext<Application>()
    val repo = ProgressRepository(app)
    val custom = com.example.model.GarageCustomState(
      carId = "sahin",
      spoiler = "drag_wing",
      stance = "custom",
      suspensionHeight = -0.075f
    )
    repo.save(UserProgress(custom = custom))

    val loaded = repo.load()
    assertEquals("drag_wing", loaded.custom.spoiler)
    assertEquals("custom", loaded.custom.stance)
    assertEquals(-0.075f, loaded.custom.suspensionHeight, 0.001f)

    for (lang in listOf("tr", "en", "de", "ar")) {
      val strings = com.example.ui.i18n.AppStrings.of(lang)
      assertTrue(strings.labelSuspensionHeight.isNotBlank())
      assertTrue((strings.spoilerLabels["lip_spoiler"] ?: "").isNotBlank())
      assertTrue((strings.spoilerLabels["drag_wing"] ?: "").isNotBlank())
      assertTrue((strings.stanceLabels["custom"] ?: "").isNotBlank())
    }

    val vm = GameViewModel(app, cloudBackend = null, currentUserId = null, accountDisplayName = "Misafir")
    vm.onWebReady()
    val startupCmds = vm.jsCommands.take(7).toList()
    assertTrue(startupCmds[0].contains("suspensionHeight"))
    assertTrue(startupCmds[0].contains("drag_wing"))
  }

  @Test
  fun `telemetry parses pursuit tactics and all four languages include tactical and accessibility HUD labels`() {
    val app = ApplicationProvider.getApplicationContext<Application>()
    val vm = GameViewModel(app, cloudBackend = null, currentUserId = null, accountDisplayName = "Misafir")
    vm.onTelemetryJson("""{"mode":"playing","wanted":3,"pursuitStyle":"drifter","pursuitTactic":"pincer"}""")
    assertEquals("drifter", vm.uiState.value.telemetry.pursuitStyle)
    assertEquals("pincer", vm.uiState.value.telemetry.pursuitTactic)

    for (lang in listOf("tr", "en", "de", "ar")) {
      val s = com.example.ui.i18n.AppStrings.of(lang)
      assertTrue(s.tacticEncircle.isNotBlank())
      assertTrue(s.tacticAmbush.isNotBlank())
      assertTrue(s.tacticPincer.isNotBlank())
      assertTrue(s.styleDrifter.isNotBlank())
      assertTrue(s.descStreetSign.isNotBlank())
      assertTrue(s.descSwitchRadio.isNotBlank())
      assertTrue(s.descRadioOn.isNotBlank())
      assertTrue(s.descRadioOff.isNotBlank())
      assertTrue(s.descPoliceMegaphone.isNotBlank())
      assertTrue(s.descSteerLeft.isNotBlank())
      assertTrue(s.descSteerRight.isNotBlank())
      assertTrue(s.descWantedLevel(3).isNotBlank())
    }
  }

  @Test
  fun `new features persist, parse telemetry, claim daily challenges, and localize across all four languages`() = runBlocking {
    val app = ApplicationProvider.getApplicationContext<Application>()
    val repo = ProgressRepository(app)
    val today = com.example.data.DailyChallenges.todayKey()
    val defs = com.example.data.DailyChallenges.defsForDate(today)
    assertEquals(3, defs.size)

    val saved = UserProgress(
      coins = 1000,
      dynamicCycle = true,
      custom = com.example.model.GarageCustomState(carId = "dogan", exhaustPack = "turbo_pop"),
      calibration = com.example.model.CalibrationState(physicsProfile = "sim", transmissionMode = "manual"),
      dailyChallenges = com.example.model.DailyChallengeProgress(
        dateKey = today,
        progressMap = mapOf(defs[0].id to defs[0].target),
        claimedIds = emptySet()
      )
    )
    repo.save(saved)
    val loaded = repo.load()
    assertTrue(loaded.dynamicCycle)
    assertEquals("dogan", loaded.custom.carId)
    assertEquals("turbo_pop", loaded.custom.exhaustPack)
    assertEquals("sim", loaded.calibration.physicsProfile)
    assertEquals("manual", loaded.calibration.transmissionMode)
    assertEquals(today, loaded.dailyChallenges.dateKey)
    assertTrue(com.example.data.DailyChallenges.isClaimable(loaded.dailyChallenges, defs[0]))

    val vm = GameViewModel(app, cloudBackend = null, currentUserId = null, accountDisplayName = "Misafir")
    val beforeCoins = vm.uiState.value.progress.coins
    vm.claimDailyChallenge(defs[0].id)
    assertEquals(beforeCoins + defs[0].rewardCoins, vm.uiState.value.progress.coins)
    assertTrue(vm.uiState.value.progress.dailyChallenges.claimedIds.contains(defs[0].id))

    vm.onTelemetryJson(
      """{"mode":"playing","driftAngleDeg":-38,"rpm":0.82,"transmissionMode":"manual","physicsProfile":"sim","timeOfDay":"sunset","photoMode":true,"photoFilter":"neon_noir","distanceM":1200,"maxDriftAngle":44}"""
    )
    val t = vm.uiState.value.telemetry
    assertEquals(-38, t.driftAngleDeg)
    assertEquals(0.82f, t.rpm, 0.001f)
    assertEquals("manual", t.transmissionMode)
    assertEquals("sim", t.physicsProfile)
    assertEquals("sunset", t.timeOfDay)
    assertTrue(t.photoMode)
    assertEquals("neon_noir", t.photoFilter)
    assertEquals(1200, t.distanceM)
    assertEquals(44, t.maxDriftAngle)

    val applied = com.example.data.DailyChallenges.applyRun(
      com.example.model.DailyChallengeProgress(dateKey = today),
      t,
      today
    )
    assertTrue(applied.progressMap.values.any { it > 0 })

    for (lang in listOf("tr", "en", "de", "ar")) {
      val s = com.example.ui.i18n.AppStrings.of(lang)
      assertTrue((s.carPerks["dogan"] ?: "").isNotBlank())
      assertTrue((s.carPerks["murat131"] ?: "").isNotBlank())
      assertTrue((s.carBrandSafeNames["dogan"] ?: "").isNotBlank())
      assertTrue((s.carBrandSafeNames["murat131"] ?: "").isNotBlank())
      assertTrue(s.labelExhaust.isNotBlank())
      assertTrue(GameCatalog.exhaustPacks.all { (id, _) -> (s.exhaustLabels[id] ?: "").isNotBlank() })
      assertTrue(s.labelPhysicsProfile.isNotBlank())
      assertTrue(GameCatalog.physicsProfiles.all { (s.physicsProfileLabels[it] ?: "").isNotBlank() })
      assertTrue(s.labelTransmission.isNotBlank() && s.transAuto.isNotBlank() && s.transManual.isNotBlank())
      assertTrue(s.labelDynamicCycle.isNotBlank())
      assertTrue(s.labelDriftAngle.isNotBlank())
      assertTrue(s.photoModeTitle.isNotBlank() && s.photoExit.isNotBlank())
      assertTrue(GameCatalog.photoPresets.all { (s.photoPresetLabels[it] ?: "").isNotBlank() })
      assertTrue(GameCatalog.photoFilters.all { (s.photoFilterLabels[it] ?: "").isNotBlank() })
      assertTrue(s.dailyChallengesTitle.isNotBlank() && s.btnClaimReward.isNotBlank())
      assertTrue(s.challengeDesc("DRIFT_SCORE", 2500).isNotBlank())
    }
  }

  @Test(timeout = 15000)
  fun `startQuickPlay resets input caches and ignores stale pre-launch busted frames`() = runBlocking {
    val app = ApplicationProvider.getApplicationContext<Application>()
    val vm = GameViewModel(app, cloudBackend = null, currentUserId = null, accountDisplayName = "Misafir")

    // Hold gas once before starting run
    vm.setClassicInput(false, false, true, false, false, false, false)
    val firstGas = kotlinx.coroutines.withTimeout(2000) { vm.jsCommands.first() }
    assertTrue(firstGas.contains("setClassicControls(false, false, true, false, false, false, false)"))

    // Start run: mask cache must reset so re-sending gas=true emits again
    vm.startQuickPlay("endless", 1)
    assertEquals(ScreenRoute.Playing, vm.uiState.value.route)
    vm.setClassicInput(false, false, true, false, false, false, false)
    val reEmittedGas = kotlinx.coroutines.withTimeout(2000) {
      vm.jsCommands.first { it.contains("setClassicControls(false, false, true, false, false, false, false)") }
    }
    assertTrue(reEmittedGas.contains("setClassicControls(false, false, true, false, false, false, false)"))

    // Stale busted frame before playing telemetry arrives must be ignored
    vm.onTelemetryJson("""{"mode":"busted","score":9999,"elapsed":120}""")
    assertEquals(ScreenRoute.Playing, vm.uiState.value.route)

    // Once active playing telemetry arrives, subsequent busted transitions cleanly
    vm.onTelemetryJson("""{"mode":"playing","score":0,"elapsed":1}""")
    vm.onTelemetryJson("""{"mode":"busted","score":1200,"elapsed":45}""")
    assertEquals(ScreenRoute.Busted, vm.uiState.value.route)
  }

  @Test
  fun `ai acoustic profile parses with clamped bounds, persists, localizes, and radio timeout is fast`() = runBlocking {
    val designer = com.example.ai.AiSoundDesigner()
    val parsed = designer.parseProfileJson(
      rawJson = """{"displayName":"Alevli Sahin","tunerNote":"Patlak egzoz","pitchMul":9.0,"volMul":0.1,"cutoffAdd":9000,"crackAdd":99,"popGain":5.0,"turboBoost":9.0,"lopeMul":9.0,"flutterCount":99,"spoolFreqHz":99000,"pipeRaspQ":99,"flameLenMul":9.0,"crackDecay":9.0,"whooshGain":9.0}""",
      sourcePrompt = "patlak egzoz"
    )
    assertEquals("Alevli Sahin", parsed.displayName)
    assertEquals(1.38f, parsed.pitchMul, 0.001f)
    assertEquals(0.85f, parsed.volMul, 0.001f)
    assertEquals(1600f, parsed.cutoffAdd, 0.001f)
    assertEquals(6, parsed.crackAdd)
    assertEquals(1.65f, parsed.popGain, 0.001f)
    assertEquals(2.15f, parsed.turboBoost, 0.001f)
    assertEquals(2.30f, parsed.lopeMul, 0.001f)
    assertEquals(7, parsed.flutterCount)
    assertEquals(5200f, parsed.spoolFreqHz, 0.001f)
    assertEquals(5.2f, parsed.pipeRaspQ, 0.001f)
    assertEquals(2.20f, parsed.flameLenMul, 0.001f)
    assertEquals(0.175f, parsed.crackDecay, 0.001f)
    assertEquals(1.45f, parsed.whooshGain, 0.001f)

    val app = ApplicationProvider.getApplicationContext<Application>()
    val repo = ProgressRepository(app)
    repo.save(
      UserProgress(
        custom = com.example.model.GarageCustomState(exhaustPack = "popcorn_fire"),
        aiAcousticProfile = parsed
      )
    )
    val loaded = repo.load()
    assertEquals("popcorn_fire", loaded.custom.exhaustPack)
    assertEquals("Alevli Sahin", loaded.aiAcousticProfile?.displayName)
    assertEquals("patlak egzoz", loaded.aiAcousticProfile?.prompt)
    assertEquals(6, loaded.aiAcousticProfile?.crackAdd)
    assertEquals(7, loaded.aiAcousticProfile?.flutterCount)

    val radio = com.example.audio.RadioStreamPlayer(app)
    assertTrue("Expected fast radio prepare timeout <= 3000ms", radio.prepareTimeoutMs() <= 3000L)
    radio.release()

    for (lang in listOf("tr", "en", "de", "ar")) {
      val s = com.example.ui.i18n.AppStrings.of(lang)
      assertTrue((s.exhaustLabels["popcorn_fire"] ?: "").isNotBlank())
      assertTrue(s.aiSoundTitle.isNotBlank())
      assertTrue(s.aiSoundHint.isNotBlank())
      assertTrue(s.aiSoundGenerate.isNotBlank())
      assertTrue(s.aiSoundPreview.isNotBlank())
      assertTrue(s.aiSoundClear.isNotBlank())
      assertTrue(s.aiSoundActiveBadge.isNotBlank())
      assertTrue(s.aiSoundQuickPresets.isNotEmpty())
      assertTrue(s.labelQuickSwitch.isNotBlank())
      assertTrue(s.labelControlsShort.isNotBlank())
      assertTrue(s.labelDailyChip.isNotBlank())
    }
  }
}

