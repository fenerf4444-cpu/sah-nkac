package com.example.model

enum class ScreenRoute {
    Menu,
    Garage,
    CityMode,
    Campaign,
    Calibration,
    Settings,
    About,
    Playing,
    Paused,
    Busted,
    Victory
}

data class TofasCar(
    val id: String,
    val name: String,
    val nickname: String,
    val price: Int,
    val speedStat: Float,
    val driftStat: Float,
    val toughStat: Float,
    val agilityStat: Float,
    val perk: String,
    val requiredStars: Int = 0,
    val unlockHint: String = ""
)

fun TofasCar.displayName(brandSafe: Boolean): String = if (!brandSafe) name else when (id) {
    "sahin" -> "Anadolu Klasik S"
    "dogan" -> "Anadolu SLX 93"
    "murat131" -> "Anadolu Klasik 131"
    "serce" -> "Anadolu Serçe"
    "broadway" -> "Anadolu R9"
    "egea" -> "Anadolu Lounge Turbo"
    else -> name
}

fun TofasCar.displayNickname(brandSafe: Boolean): String = if (!brandSafe) nickname else when (id) {
    "sahin" -> "Klasik Sedancı"
    "dogan" -> "Füme Stop Efsanesi"
    "murat131" -> "70'ler Retro"
    "serce" -> "Cep Herkülü"
    "broadway" -> "90'lar Yıldızı"
    "egea" -> "Lüks Amiral"
    else -> nickname
}

data class PaintColor(
    val name: String,
    val hex: String
)

data class ChapterInfo(
    val id: Int,
    val city: String,
    val weather: String,
    val difficulty: String,
    val modeLabel: String,
    val targetDesc: String,
    val title: String,
    val desc: String
)

data class GarageCustomState(
    val carId: String = "sahin",
    val colorHex: String = "#F4F7FC",
    val rim: String = "cms40",
    val tint: Float = 0.5f,
    val lip: Boolean = false,
    val spoiler: String = "none",       // none | lip_spoiler | ducktail | gt_wing | drag_wing
    val underglow: String = "off",    // off | rgb_cycle | rgb_wave | cyan | amber | pink | emerald | white | custom
    val underglowColorHex: String = "#00E5FF",
    val underglowMode: String = "solid", // solid | rgb_cycle | rgb_wave | pulse | drift_reactive
    val underglowIntensity: Float = 0.90f,
    val underglowSpeed: Float = 1.0f,
    val stance: String = "stock",     // stock | basik | air | custom
    val suspensionHeight: Float = 0f, // -0.10f (-100mm) .. +0.08f (+80mm)
    val exhaustPack: String = "stock", // stock | abart | turbo_pop | straight_pipe
    val livery: String = "none",      // none | double_stripe | hood_black | drift_tribal
    val sticker: String = "Babam Sağolsun",
    val charm: String = "nazar",
    val upgrades: Map<String, Int> = mapOf("turbo" to 0, "diff" to 0, "bumper" to 0, "tire" to 0)
)

data class CalibrationState(
    val sensitivity: Float = 1.0f,
    val handbrakeThreshold: String = "med", // short | med | long
    val controlMode: String = "classic",   // classic | single | hybrid
    val haptics: Boolean = true,
    val physicsProfile: String = "balanced", // arcade | balanced | sim
    val transmissionMode: String = "auto"    // auto | manual
)

data class DailyChallengeProgress(
    val dateKey: String = "",
    val progressMap: Map<String, Int> = emptyMap(),
    val claimedIds: Set<String> = emptySet()
)

data class AudioSettingsState(
    val masterMuted: Boolean = false,
    val masterVol: Float = 1.0f,
    val musicVol: Float = 0.65f,
    val engineVol: Float = 0.75f,
    val sfxVol: Float = 0.85f,
    val policeVol: Float = 0.80f,
    val ambienceVol: Float = 0.60f,
    val culturalAmbience: Boolean = true,
    val radioStation: String = "arabesk",
    val menuRadioEnabled: Boolean = false,
    val audioFocus: String = "balanced",
    val subtitles: Boolean = true
)

data class GameTelemetry(
    val mode: String = "menu",
    val gameMode: String = "endless",
    val city: String = "ankara",
    val street: String = "Atatürk Bulvarı",
    val surface: String = "asphalt",
    val speedKmh: Int = 0,
    val score: Int = 0,
    val driftMult: Int = 1,
    val activeDrift: Int = 0,
    val bestDrift: Int = 0,
    val elapsed: Int = 0,
    val timeLeft: Int = 0,
    val wanted: Int = 1,
    val nos: Int = 100,
    val nosActive: Boolean = false,
    val pinDown: Float = 0f,
    val pacing: String = "BIRIKIM",
    val copsWrecked: Int = 0,
    val nearMiss: Int = 0,
    val deliveriesDone: Int = 0,
    val deliveriesGoal: Int = 3,
    val passengersDone: Int = 0,
    val passengersGoal: Int = 4,
    val passengerState: String = "none",
    val targetDistM: Int = 0,
    val subtitle: String = "",
    val megaphoneText: String = "",
    val radioOn: Boolean = true,
    val radioStation: String = "94.8 ARABESK FM",
    val damagePct: Int = 0,
    val steeringPull: Float = 0f,
    val flatTire: Boolean = false,
    val wheelsLost: Int = 0,
    val engineFire: Boolean = false,
    val glassBroken: Boolean = false,
    val cameraMode: String = "chase",
    val gear: String = "N",
    val missionText: String = "",
    val missionReward: Int = 0,
    val missionProgress: Float = 0f,
    val missionGoalLabel: String = "",
    val chapterGoalText: String = "",
    val chapterProgress: Float = 0f,
    val chapterProgressLabel: String = "",
    val escapeProgress: Float = 0f,
    val objectiveHint: String = "",
    val adrenalineStreak: Int = 0,
    val countdownLabel: String = "",
    val bossHeliActive: Boolean = false,
    val pursuitStyle: String = "balanced",
    val pursuitTactic: String = "patrol",
    val driftAngleDeg: Int = 0,
    val rpm: Float = 0.14f,
    val transmissionMode: String = "auto",
    val physicsProfile: String = "balanced",
    val timeOfDay: String = "night",
    val photoMode: Boolean = false,
    val photoFilter: String = "none",
    val distanceM: Int = 0,
    val maxDriftAngle: Int = 0
)

data class AiAcousticProfile(
    val displayName: String,
    val tunerNote: String = "",
    val pitchMul: Float = 1.0f,
    val volMul: Float = 1.15f,
    val cutoffAdd: Float = 600f,
    val crackAdd: Int = 3,
    val popGain: Float = 1.18f,
    val turboBoost: Float = 1.45f,
    val lopeMul: Float = 1.35f,
    val flutterCount: Int = 4,
    val spoolFreqHz: Float = 3150f,
    val pipeRaspQ: Float = 2.8f,
    val flameLenMul: Float = 1.45f,
    val crackDecay: Float = 0.105f,
    val whooshGain: Float = 0.90f,
    val prompt: String = ""
)

data class UserProgress(
    val coins: Int = 2500,
    val ownedCars: Set<String> = setOf("sahin"),
    val bestScore: Int = 0,
    val totalCopsWrecked: Int = 0,
    val totalNearMiss: Int = 0,
    val carWearPct: Int = 0,
    val chapterStars: Map<Int, Int> = emptyMap(),
    val custom: GarageCustomState = GarageCustomState(),
    val calibration: CalibrationState = CalibrationState(),
    val audio: AudioSettingsState = AudioSettingsState(),
    val graphicsQuality: String = "high",
    val photosensitiveSafe: Boolean = false,
    val retroMode: Boolean = false,
    val brandSafe: Boolean = false,
    val colorblindSafe: Boolean = false,
    val reduceShake: Boolean = false,
    val dynamicCycle: Boolean = true,
    val selectedCity: String = "ankara",
    val selectedWeather: String = "clear",
    val selectedGameMode: String = "endless",
    val selectedChapter: Int = 1,
    val language: String = "tr",
    val dailyChallenges: DailyChallengeProgress = DailyChallengeProgress(),
    val aiAcousticProfile: AiAcousticProfile? = null
)

object GameCatalog {
    val cars = listOf(
        TofasCar(
            id = "sahin",
            name = "Şahin S",
            nickname = "Beyaz Melek",
            price = 0,
            speedStat = 0.72f,
            driftStat = 0.80f,
            toughStat = 0.72f,
            agilityStat = 0.76f,
            perk = "Dengeli hızlanma, ikonik köşeli hatlar ve kolay drift kontrolü"
        ),
        TofasCar(
            id = "serce",
            name = "Tofaş Serçe",
            nickname = "Cep Herkülü",
            price = 1600,
            speedStat = 0.68f,
            driftStat = 0.86f,
            toughStat = 0.64f,
            agilityStat = 0.96f,
            perk = "Klasik yuvarlak farlar ve dar sokaklarda en çevik dönüş yarıçapı"
        ),
        TofasCar(
            id = "murat131",
            name = "Murat 131",
            nickname = "70'ler Retro",
            price = 1900,
            speedStat = 0.70f,
            driftStat = 0.88f,
            toughStat = 0.66f,
            agilityStat = 0.92f,
            perk = "Çift yuvarlak far, krom tampon ve oynak arka aks ile klasik drift keyfi"
        ),
        TofasCar(
            id = "dogan",
            name = "Doğan SLX",
            nickname = "Füme Stop Efsanesi",
            price = 2900,
            speedStat = 0.78f,
            driftStat = 0.85f,
            toughStat = 0.80f,
            agilityStat = 0.78f,
            perk = "Sarı sis farları, füme stoplar, çift çıkış egzoz ve yüksek gövde dengesi"
        ),
        TofasCar(
            id = "broadway",
            name = "Renault 9 Broadway",
            nickname = "90'ların Efsanesi",
            price = 4200,
            speedStat = 0.84f,
            driftStat = 0.79f,
            toughStat = 0.88f,
            agilityStat = 0.78f,
            perk = "Sağlam şasi, yüksek tork ve polis barikatını yarma gücü"
        ),
        TofasCar(
            id = "egea",
            name = "Fiat Egea Lounge",
            nickname = "Lüks Amiral",
            price = 15000,
            speedStat = 0.96f,
            driftStat = 0.84f,
            toughStat = 0.94f,
            agilityStat = 0.85f,
            perk = "En hızlı, en lüks ve en dayanıklı araç! Açmak için 12 ★ ve 15.000 ₺ gerekir",
            requiredStars = 12,
            unlockHint = "Gece Vardiyası'ndan 12 ★ kazan ve 15.000 ₺ biriktir"
        )
    )

    val exhaustPacks = listOf(
        "stock" to "Orijinal",
        "abart" to "Abart",
        "turbo_pop" to "Turbo Pop-Bang",
        "straight_pipe" to "Düz Boru",
        "popcorn_fire" to "Popcorn Alev"
    )
    val physicsProfiles = listOf("arcade", "balanced", "sim")
    val photoPresets = listOf("hero_low", "rear_34", "top_orbit", "wheel_detail", "wide_cinema")
    val photoFilters = listOf("none", "neon_noir", "golden_hour", "retro_vhs", "bw_chrome", "cyber_teal")

    val paints = listOf(
        PaintColor("Klasik Beyaz", "#F4F7FC"),
        PaintColor("Bordo", "#7D1628"),
        PaintColor("Fıstık Yeşili", "#58B347"),
        PaintColor("Gece Mavisi", "#163F8A"),
        PaintColor("Taksi Sarısı", "#F4B400")
    )

    val rims = listOf("cms40" to "CMS 40", "mangels" to "Mangels", "bbs" to "BBS Gold")
    val spoilers = listOf(
        "none" to "Yok",
        "lip_spoiler" to "İnce Çıta",
        "ducktail" to "Ducktail",
        "gt_wing" to "GT Kanat",
        "drag_wing" to "Drag Kanat"
    )
    val underglows = listOf(
        "off" to "Kapalı",
        "rgb_cycle" to "RGB Gökkuşağı",
        "rgb_wave" to "RGB Dalga",
        "cyan" to "Turkuaz",
        "amber" to "Amber",
        "pink" to "Pembe",
        "emerald" to "Zümrüt",
        "white" to "Buz Beyazı",
        "custom" to "Özel RGB"
    )
    val underglowModes = listOf(
        "solid" to "Sabit",
        "rgb_cycle" to "RGB Döngü",
        "rgb_wave" to "RGB Dalga",
        "pulse" to "Nabız",
        "drift_reactive" to "Drift Tepkili"
    )
    val underglowPresetHex = mapOf(
        "cyan" to "#00EBFF",
        "amber" to "#FF9E1A",
        "pink" to "#FF298F",
        "emerald" to "#14EB8A",
        "white" to "#F2FAFF"
    )
    val stances = listOf("stock" to "Orijinal", "basik" to "Basık", "air" to "Air Süspansiyon", "custom" to "Özel Yükseklik")
    val liveries = listOf(
        "none" to "Sade",
        "double_stripe" to "Çift Şerit",
        "hood_black" to "Karbon Kaput",
        "drift_tribal" to "Yan Çizgi"
    )
    val tints = listOf(
        0.20f to "Açık",
        0.50f to "Orta",
        0.78f to "Koyu",
        0.94f to "VIP Siyah"
    )
    val stickers = listOf("Babam Sağolsun", "Tek Rakibim THY", "Hatalıysam Ara", "Ankara Rüzgarı")
    val charms = listOf("nazar" to "Nazar Boncuğu", "tespih" to "Tespih", "cam" to "Çam Kokusu")

    val chapters = listOf(
        // ANKARA (1-12)
        ChapterInfo(1,  "ankara", "clear",     "KOLAY",  "TESLİMAT", "2 Paket",     "Kızılay'da İlk Gece",        "Güvenpark çevresinde 2 acil paketi bırak, ilk ekipten sıyrıl."),
        ChapterInfo(2,  "ankara", "day_sunny", "KOLAY",  "DRİFT",    "1.400 Puan",  "Bahçeli 7. Cadde Turu",      "7. Cadde'nin geniş bulvarında 1.400 drift puanı topla."),
        ChapterInfo(3,  "ankara", "clear",     "KOLAY",  "YOLCU",    "2 Yolcu",     "Gece Dolmuşu: Sıhhiye",      "Sıhhiye'den aldığın 2 gece yolcusunu Meşrutiyet'e güvenle bırak."),
        ChapterInfo(4,  "ankara", "snow",      "ORTA",   "TESLİMAT", "3 Paket",     "Tunalı'da Sıcak Sipariş",    "Kış ayazında 3 sıcak siparişi Bestekar ve Tunalı'ya yetiştir."),
        ChapterInfo(5,  "ankara", "snow",      "ORTA",   "DRİFT",    "2.600 Puan",  "Kuğulu Kavşağı Dansı",       "Kuğulu Park çevresinde buzlu asfaltta 2.600 drift puanı yap."),
        ChapterInfo(6,  "ankara", "sunset",    "ORTA",   "KAÇIŞ",    "85 sn",       "Dikmen Yokuşu Kaçışı",       "Dikmen yokuşundan aşağı 85 sn boyunca yakalanmadan in."),
        ChapterInfo(7,  "ankara", "snow",      "ORTA",   "YOLCU",    "3 Yolcu",     "Esat Dörtyol Taksi",         "Esat'ta mahsur kalan 3 yolcuyu Kızılay durağına ulaştır."),
        ChapterInfo(8,  "ankara", "clear",     "ZOR",    "BARİKAT",  "2 Devriye",   "İnönü Bulvarı Barikatı",     "Önünü kesen 2 devriye aracını kafa kafaya devirip yolu aç!"),
        ChapterInfo(9,  "ankara", "snow",      "ZOR",    "KAÇIŞ",    "105 sn",      "Ulus–Kale Labirenti",        "Arnavut kaldırımında barikatları aş, 105 sn dayan."),
        ChapterInfo(10, "ankara", "snow",      "ZOR",    "TESLİMAT", "4 Paket",     "Kocatepe Ekspres Kargo",     "Kar yağışında Kocatepe ve Kolej hattında 4 teslimat tamamla."),
        ChapterInfo(11, "ankara", "clear",     "ZOR",    "DRİFT",    "4.200 Puan",  "Cinnah Drift Efsanesi",      "Cinnah yokuşunda polis sirenleri altında 4.200 drift puanı kır!"),
        ChapterInfo(12, "ankara", "clear",     "PATRON", "FİNAL",    "125 sn Spot", "Ankara Gecesi Finali",       "Helikopter spotu ve özel tim ablukasında 125 sn kaç!"),

        // İSTANBUL (13-24)
        ChapterInfo(13, "istanbul", "clear",     "KOLAY",  "TESLİMAT", "2 Paket",     "Karaköy İskele Başlangıcı", "Karaköy sahilinden 2 paketi Galata eteklerine bırak."),
        ChapterInfo(14, "istanbul", "day_sunny", "KOLAY",  "DRİFT",    "1.800 Puan",  "Bağdat Caddesi Şovu",       "4 şeritli Bağdat Caddesi'nde 1.800 drift puanı topla."),
        ChapterInfo(15, "istanbul", "rain",      "KOLAY",  "YOLCU",    "2 Yolcu",     "Kadıköy Gece Yolcusu",      "Rıhtım'daki 2 yolcuyu Moda ve Bahariye duraklarına bırak."),
        ChapterInfo(16, "istanbul", "rain",      "ORTA",   "TESLİMAT", "3 Paket",     "Galata Kulesi Kuryesi",     "Yağmurlu Arnavut kaldırımında simit arabalarını sıyır, 3 teslimat yap."),
        ChapterInfo(17, "istanbul", "rain",      "ORTA",   "DRİFT",    "3.000 Puan",  "Taksim Meydanı Kıvılcımı",  "Taksim Meydanı döner kavşağında ıslak zeminde 3.000 drift puanı!"),
        ChapterInfo(18, "istanbul", "sunset",    "ORTA",   "KAÇIŞ",    "95 sn",       "Boğaz Köprüsü Geçişi",      "Avrupa'dan Anadolu'ya köprü üzerinden 95 sn yakalanmadan kaç!"),
        ChapterInfo(19, "istanbul", "rain",  "ORTA",   "YOLCU",    "3 Yolcu",     "Üsküdar – Moda Ringi",      "T3 tramvay hattı boyunca 3 yolcuyu hedefe yetiştir."),
        ChapterInfo(20, "istanbul", "rain",  "ZOR",    "BARİKAT",  "3 Devriye",   "Barbaros Bulvarı Darbesi",  "Beşiktaş'ta peşindeki 3 polis aracını devre dışı bırak!"),
        ChapterInfo(21, "istanbul", "rain",  "ZOR",    "KAÇIŞ",    "115 sn",      "Lodos Gecesi",              "Şiddetli lodos rüzgarında Rıhtım hattında 115 sn tutun."),
        ChapterInfo(22, "istanbul", "clear", "ZOR",    "TESLİMAT", "4 Paket",     "İki Yaka Kargo Hattı",      "Köprüyü kullanıp iki yakada toplam 4 teslimat gerçekleştir."),
        ChapterInfo(23, "istanbul", "rain",  "ZOR",    "DRİFT",    "4.800 Puan",  "Kalamış Sahil Fırtınası",   "Sağanak altında Kadıköy–Bağdat kavsinde 4.800 drift puanı kır!"),
        ChapterInfo(24, "istanbul", "clear", "PATRON", "FİNAL",    "135 sn Şafak","Boğazda Şafak Kaçışı",      "Büyük final! Güneş Boğaz'dan doğana dek helikopterden kaç!"),

        // İZMİR (25-30)
        ChapterInfo(25, "izmir", "day_sunny", "KOLAY",  "DRİFT",    "1.900 Puan",  "Kordon Boyu Güneşli Tur",   "İzmir Körfezi boyunca güneşli sahil yolunda 1.900 drift puanı yap."),
        ChapterInfo(26, "izmir", "day_sunny", "KOLAY",  "TESLİMAT", "3 Paket",     "Alsancak Boyoz Ekspresi",   "Sıcak boyoz ve gevrekleri Kordon'dan Gazi Bulvarı'na yetiştir."),
        ChapterInfo(27, "izmir", "sunset",    "ORTA",   "YOLCU",    "3 Yolcu",     "Konak İskele Gün Batımı",   "Kızıl gün batımında Konak Saat Kulesi'nden 3 yolcuyu Kültürpark'a taşı."),
        ChapterInfo(28, "izmir", "day_sunny", "ORTA",   "KAÇIŞ",    "100 sn",      "Mustafa Kemal Sahil Kaçışı","Uzun sahil bulvarında 100 saniye boyunca polis ekiplerini atlat."),
        ChapterInfo(29, "izmir", "sunset",    "ZOR",    "BARİKAT",  "3 Devriye",   "Cumhuriyet Bulvarı Ablukası","Alsancak–Konak hattındaki 3 devriye aracını saf dışı bırak!"),
        ChapterInfo(30, "izmir", "day_sunny", "PATRON", "FİNAL",    "140 sn Spot", "Ege Fırtınası Finali",      "Körfez kıyısında helikopter spotu altında 140 sn nefes kesen kaçış!")
    )
}
