package com.example.data

import android.content.Context
import com.example.model.*
import org.json.JSONArray
import org.json.JSONObject

class ProgressRepository(context: Context) {
    private val prefs = context.getSharedPreferences("sahin_drift_prefs", Context.MODE_PRIVATE)

    fun load(): UserProgress {
        val raw = prefs.getString("user_progress_json", null) ?: return UserProgress()
        return try {
            val j = JSONObject(raw)
            val validCarIds = GameCatalog.cars.map { it.id }.toSet()
            val owned = mutableSetOf("sahin")
            j.optJSONArray("ownedCars")?.let { arr ->
                for (i in 0 until arr.length()) {
                    val id = arr.getString(i)
                    if (validCarIds.contains(id)) owned.add(id)
                }
            }
            val stars = mutableMapOf<Int, Int>()
            j.optJSONObject("chapterStars")?.let { obj ->
                obj.keys().forEach { k -> stars[k.toInt()] = obj.optInt(k, 0) }
            }
            val cj = j.optJSONObject("custom") ?: JSONObject()
            val rawCarId = cj.optString("carId", "sahin")
            val safeCarId = if (validCarIds.contains(rawCarId)) rawCarId else "sahin"
            val uj = cj.optJSONObject("upgrades") ?: JSONObject()
            val upgrades = mapOf(
                "turbo" to uj.optInt("turbo", 0),
                "diff" to uj.optInt("diff", 0),
                "bumper" to uj.optInt("bumper", 0),
                "tire" to uj.optInt("tire", 0)
            )
            val calj = j.optJSONObject("calibration") ?: JSONObject()
            val aj = j.optJSONObject("audio") ?: JSONObject()
            val schemaVer = j.optInt("schemaVersion", 1)
            val savedControlMode = calj.optString("controlMode", "classic")
            val migratedControlMode = if (schemaVer < 2 && savedControlMode == "single") "classic" else savedControlMode

            val rawRadio = aj.optString("radioStation", "arabesk")
            val safeRadio = if (rawRadio in setOf("arabesk", "turkpop", "turku", "off")) rawRadio else "arabesk"
            val rawCity = j.optString("selectedCity", "ankara")
            val safeCity = if (rawCity in setOf("ankara", "istanbul", "izmir")) rawCity else "ankara"
            val rawWeather = j.optString("selectedWeather", "clear")
            val safeWeather = if (rawWeather in setOf("day_sunny", "sunset", "clear", "rain", "snow")) rawWeather else "clear"
            val rawQuality = j.optString("graphicsQuality", "high")
            val safeQuality = if (rawQuality in setOf("low", "med", "high", "ultra")) rawQuality else "high"
            val rawLang = j.optString("language", "tr")
            val safeLang = if (rawLang in setOf("tr", "en", "de", "ar")) rawLang else "tr"

            val rawExhaust = cj.optString("exhaustPack", "stock")
            val safeExhaust = if (rawExhaust in setOf("stock", "abart", "turbo_pop", "straight_pipe", "popcorn_fire")) rawExhaust else "stock"
            val rawPhys = calj.optString("physicsProfile", "balanced")
            val safePhys = if (rawPhys in setOf("arcade", "balanced", "sim")) rawPhys else "balanced"
            val rawTrans = calj.optString("transmissionMode", "auto")
            val safeTrans = if (rawTrans in setOf("auto", "manual")) rawTrans else "auto"

            val dcj = j.optJSONObject("dailyChallenges")
            val dailyProg = if (dcj != null) {
                val pMap = mutableMapOf<String, Int>()
                dcj.optJSONObject("progressMap")?.let { obj ->
                    obj.keys().forEach { k -> pMap[k] = obj.optInt(k, 0) }
                }
                val claimed = mutableSetOf<String>()
                dcj.optJSONArray("claimedIds")?.let { arr ->
                    for (i in 0 until arr.length()) claimed.add(arr.getString(i))
                }
                DailyChallengeProgress(
                    dateKey = dcj.optString("dateKey", ""),
                    progressMap = pMap,
                    claimedIds = claimed
                )
            } else {
                DailyChallengeProgress()
            }

            val aipj = j.optJSONObject("aiAcousticProfile")
            val loadedAiProfile = if (aipj != null && aipj.optString("displayName", "").isNotBlank()) {
                AiAcousticProfile(
                    displayName = aipj.optString("displayName", "AI Tune").take(36),
                    tunerNote = aipj.optString("tunerNote", "").take(140),
                    pitchMul = aipj.optDouble("pitchMul", 1.0).toFloat().coerceIn(0.72f, 1.38f),
                    volMul = aipj.optDouble("volMul", 1.15).toFloat().coerceIn(0.85f, 1.48f),
                    cutoffAdd = aipj.optDouble("cutoffAdd", 600.0).toFloat().coerceIn(-180f, 1600f),
                    crackAdd = aipj.optInt("crackAdd", 3).coerceIn(0, 6),
                    popGain = aipj.optDouble("popGain", 1.18).toFloat().coerceIn(0.50f, 1.65f),
                    turboBoost = aipj.optDouble("turboBoost", 1.45).toFloat().coerceIn(0.60f, 2.15f),
                    lopeMul = aipj.optDouble("lopeMul", 1.35).toFloat().coerceIn(0.80f, 2.30f),
                    flutterCount = aipj.optInt("flutterCount", 4).coerceIn(2, 7),
                    spoolFreqHz = aipj.optDouble("spoolFreqHz", 3150.0).toFloat().coerceIn(1700f, 5200f),
                    pipeRaspQ = aipj.optDouble("pipeRaspQ", 2.8).toFloat().coerceIn(1.0f, 5.2f),
                    flameLenMul = aipj.optDouble("flameLenMul", 1.45).toFloat().coerceIn(0.75f, 2.20f),
                    crackDecay = aipj.optDouble("crackDecay", 0.105).toFloat().coerceIn(0.055f, 0.175f),
                    whooshGain = aipj.optDouble("whooshGain", 0.90).toFloat().coerceIn(0.25f, 1.45f),
                    prompt = aipj.optString("prompt", "").take(140)
                )
            } else {
                null
            }

            UserProgress(
                coins = j.optInt("coins", 2500),
                ownedCars = owned,
                bestScore = j.optInt("bestScore", 0),
                totalCopsWrecked = j.optInt("totalCopsWrecked", 0),
                totalNearMiss = j.optInt("totalNearMiss", 0),
                carWearPct = j.optInt("carWearPct", 0).coerceIn(0, 95),
                chapterStars = stars,
                custom = GarageCustomState(
                    carId = safeCarId,
                    colorHex = cj.optString("colorHex", "#F4F7FC"),
                    rim = cj.optString("rim", "cms40"),
                    tint = cj.optDouble("tint", 0.5).toFloat(),
                    lip = cj.optBoolean("lip", false),
                    spoiler = cj.optString("spoiler", "none"),
                    underglow = cj.optString("underglow", "off"),
                    underglowColorHex = cj.optString("underglowColorHex", "#00E5FF"),
                    underglowMode = cj.optString("underglowMode", "solid"),
                    underglowIntensity = cj.optDouble("underglowIntensity", 0.90).toFloat().coerceIn(0.25f, 1.4f),
                    underglowSpeed = cj.optDouble("underglowSpeed", 1.0).toFloat().coerceIn(0.3f, 2.5f),
                    stance = cj.optString("stance", "stock"),
                    suspensionHeight = cj.optDouble("suspensionHeight", 0.0).toFloat().coerceIn(-0.10f, 0.08f),
                    exhaustPack = safeExhaust,
                    livery = cj.optString("livery", "none"),
                    sticker = cj.optString("sticker", "Babam Sağolsun"),
                    charm = cj.optString("charm", "nazar"),
                    upgrades = upgrades
                ),
                calibration = CalibrationState(
                    sensitivity = calj.optDouble("sensitivity", 1.0).toFloat(),
                    handbrakeThreshold = calj.optString("handbrakeThreshold", "med"),
                    controlMode = migratedControlMode,
                    haptics = calj.optBoolean("haptics", true),
                    physicsProfile = safePhys,
                    transmissionMode = safeTrans
                ),
                audio = AudioSettingsState(
                    masterMuted = aj.optBoolean("masterMuted", false),
                    masterVol = aj.optDouble("masterVol", 1.0).toFloat(),
                    musicVol = aj.optDouble("musicVol", 0.65).toFloat(),
                    engineVol = aj.optDouble("engineVol", 0.75).toFloat(),
                    sfxVol = aj.optDouble("sfxVol", 0.85).toFloat(),
                    policeVol = aj.optDouble("policeVol", 0.80).toFloat(),
                    ambienceVol = aj.optDouble("ambienceVol", 0.60).toFloat(),
                    culturalAmbience = aj.optBoolean("culturalAmbience", true),
                    radioStation = safeRadio,
                    menuRadioEnabled = aj.optBoolean("menuRadioEnabled", false),
                    audioFocus = aj.optString("audioFocus", "balanced"),
                    subtitles = aj.optBoolean("subtitles", true)
                ),
                graphicsQuality = safeQuality,
                photosensitiveSafe = j.optBoolean("photosensitiveSafe", false),
                retroMode = j.optBoolean("retroMode", false),
                brandSafe = j.optBoolean("brandSafe", false),
                colorblindSafe = j.optBoolean("colorblindSafe", false),
                reduceShake = j.optBoolean("reduceShake", false),
                dynamicCycle = j.optBoolean("dynamicCycle", true),
                selectedCity = safeCity,
                selectedWeather = safeWeather,
                selectedGameMode = j.optString("selectedGameMode", "endless"),
                selectedChapter = j.optInt("selectedChapter", 1),
                language = safeLang,
                dailyChallenges = DailyChallenges.ensureToday(dailyProg),
                aiAcousticProfile = loadedAiProfile
            )
        } catch (_: Exception) {
            UserProgress(dailyChallenges = DailyChallenges.ensureToday(DailyChallengeProgress()))
        }
    }

    fun save(p: UserProgress) {
        val j = JSONObject()
        j.put("schemaVersion", 2)
        j.put("coins", p.coins)
        j.put("ownedCars", JSONArray(p.ownedCars.toList()))
        j.put("bestScore", p.bestScore)
        j.put("totalCopsWrecked", p.totalCopsWrecked)
        j.put("totalNearMiss", p.totalNearMiss)
        j.put("carWearPct", p.carWearPct)
        val starsObj = JSONObject()
        p.chapterStars.forEach { (k, v) -> starsObj.put(k.toString(), v) }
        j.put("chapterStars", starsObj)

        val cj = JSONObject()
        cj.put("carId", p.custom.carId)
        cj.put("colorHex", p.custom.colorHex)
        cj.put("rim", p.custom.rim)
        cj.put("tint", p.custom.tint.toDouble())
        cj.put("lip", p.custom.lip)
        cj.put("spoiler", p.custom.spoiler)
        cj.put("underglow", p.custom.underglow)
        cj.put("underglowColorHex", p.custom.underglowColorHex)
        cj.put("underglowMode", p.custom.underglowMode)
        cj.put("underglowIntensity", p.custom.underglowIntensity.toDouble())
        cj.put("underglowSpeed", p.custom.underglowSpeed.toDouble())
        cj.put("stance", p.custom.stance)
        cj.put("suspensionHeight", p.custom.suspensionHeight.coerceIn(-0.10f, 0.08f).toDouble())
        cj.put("exhaustPack", p.custom.exhaustPack)
        cj.put("livery", p.custom.livery)
        cj.put("sticker", p.custom.sticker)
        cj.put("charm", p.custom.charm)
        val uj = JSONObject()
        p.custom.upgrades.forEach { (k, v) -> uj.put(k, v) }
        cj.put("upgrades", uj)
        j.put("custom", cj)

        val calj = JSONObject()
        calj.put("sensitivity", p.calibration.sensitivity.toDouble())
        calj.put("handbrakeThreshold", p.calibration.handbrakeThreshold)
        calj.put("controlMode", p.calibration.controlMode)
        calj.put("haptics", p.calibration.haptics)
        calj.put("physicsProfile", p.calibration.physicsProfile)
        calj.put("transmissionMode", p.calibration.transmissionMode)
        j.put("calibration", calj)

        val aj = JSONObject()
        aj.put("masterMuted", p.audio.masterMuted)
        aj.put("masterVol", p.audio.masterVol.toDouble())
        aj.put("musicVol", p.audio.musicVol.toDouble())
        aj.put("engineVol", p.audio.engineVol.toDouble())
        aj.put("sfxVol", p.audio.sfxVol.toDouble())
        aj.put("policeVol", p.audio.policeVol.toDouble())
        aj.put("ambienceVol", p.audio.ambienceVol.toDouble())
        aj.put("culturalAmbience", p.audio.culturalAmbience)
        aj.put("radioStation", p.audio.radioStation)
        aj.put("menuRadioEnabled", p.audio.menuRadioEnabled)
        aj.put("audioFocus", p.audio.audioFocus)
        aj.put("subtitles", p.audio.subtitles)
        j.put("audio", aj)

        val dcj = JSONObject()
        dcj.put("dateKey", p.dailyChallenges.dateKey)
        val pObj = JSONObject()
        p.dailyChallenges.progressMap.forEach { (k, v) -> pObj.put(k, v) }
        dcj.put("progressMap", pObj)
        dcj.put("claimedIds", JSONArray(p.dailyChallenges.claimedIds.toList()))
        j.put("dailyChallenges", dcj)

        j.put("graphicsQuality", p.graphicsQuality)
        j.put("photosensitiveSafe", p.photosensitiveSafe)
        j.put("retroMode", p.retroMode)
        j.put("brandSafe", p.brandSafe)
        j.put("colorblindSafe", p.colorblindSafe)
        j.put("reduceShake", p.reduceShake)
        j.put("dynamicCycle", p.dynamicCycle)
        j.put("selectedCity", p.selectedCity)
        j.put("selectedWeather", p.selectedWeather)
        j.put("selectedGameMode", p.selectedGameMode)
        j.put("selectedChapter", p.selectedChapter)
        j.put("language", p.language)
        p.aiAcousticProfile?.let { ap ->
            val apj = JSONObject().apply {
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
                put("prompt", ap.prompt)
            }
            j.put("aiAcousticProfile", apj)
        }

        prefs.edit().putString("user_progress_json", j.toString()).apply()
    }

    fun isGuestMode(): Boolean = prefs.getBoolean("guest_mode_enabled", false)

    fun setGuestMode(enabled: Boolean) {
        prefs.edit().putBoolean("guest_mode_enabled", enabled).apply()
    }
}
