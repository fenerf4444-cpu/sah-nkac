package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.CloudRunRecord
import com.example.data.UiState
import com.example.model.*
import com.example.ui.auth.CloudAuthCopy
import com.example.ui.i18n.AppStrings
import com.example.ui.theme.*
import kotlin.math.roundToInt

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CalibrationOverlay(
    progress: UserProgress,
    telemetry: GameTelemetry,
    onUpdateCalibration: ((CalibrationState) -> CalibrationState) -> Unit,
    onBack: () -> Unit
) {
    val s = AppStrings.of(progress.language)
    val cal = progress.calibration
    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .windowInsetsPadding(WindowInsets.safeDrawing)
    ) {
        val isLandscape = maxWidth > maxHeight && maxHeight < 600.dp

        if (isLandscape) {
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                ) {
                    SoftGlassCard(
                        cornerRadius = 16.dp,
                        accentColor = BosphorusCyan,
                        accentAlpha = 0.30f,
                        surfaceAlpha = 0.86f,
                        modifier = Modifier
                            .align(Alignment.TopStart)
                            .fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 10.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.weight(1f).padding(end = 6.dp)
                            ) {
                                SoftGlassCircleButton(
                                    onClick = onBack,
                                    accentColor = BosphorusCyan,
                                    modifier = Modifier.testTag("calibration_back_button")
                                ) {
                                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = s.backDesc, tint = InkPrimary)
                                }
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = s.btnCalibration,
                                        style = MaterialTheme.typography.titleSmall,
                                        color = InkPrimary,
                                        maxLines = 1,
                                        softWrap = false,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    val tip = if (cal.controlMode == "classic") s.calTipClassic else s.calTipDrag
                                    Text(
                                        text = tip,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = BosphorusCyan,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                            Box(
                                modifier = Modifier
                                    .softGlassSurface(
                                        cornerRadius = 10.dp,
                                        accentColor = SodiumAmber,
                                        accentAlpha = 0.45f,
                                        surfaceAlpha = 0.88f,
                                        elevation = 4.dp
                                    )
                                    .padding(horizontal = 9.dp, vertical = 5.dp)
                            ) {
                                Text(
                                    text = "${telemetry.speedKmh} ${s.speedUnit}",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = SodiumAmber,
                                    maxLines = 1,
                                    softWrap = false
                                )
                            }
                        }
                    }
                }

                SoftGlassCard(
                    cornerRadius = 22.dp,
                    accentColor = BosphorusCyan,
                    accentAlpha = 0.28f,
                    surfaceAlpha = 0.92f,
                    elevation = 10.dp,
                    modifier = Modifier
                        .weight(1.05f)
                        .widthIn(max = 440.dp)
                        .fillMaxHeight()
                ) {
                    CalibrationControlsBody(cal = cal, lang = progress.language, onUpdateCalibration = onUpdateCalibration, modifier = Modifier.padding(14.dp))
                }
            }
        } else {
            SoftGlassCard(
                cornerRadius = 18.dp,
                accentColor = BosphorusCyan,
                accentAlpha = 0.30f,
                surfaceAlpha = 0.86f,
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(14.dp)
                    .widthIn(max = 560.dp)
                    .fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.weight(1f).padding(end = 8.dp)
                    ) {
                        SoftGlassCircleButton(
                            onClick = onBack,
                            accentColor = BosphorusCyan,
                            modifier = Modifier.testTag("calibration_back_button")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = s.backDesc, tint = InkPrimary)
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = s.btnCalibration,
                                style = MaterialTheme.typography.titleMedium,
                                color = InkPrimary,
                                maxLines = 1,
                                softWrap = false,
                                overflow = TextOverflow.Ellipsis
                            )
                            val tip = if (cal.controlMode == "classic") s.calTipClassic else s.calTipDrag
                            Text(
                                text = tip,
                                style = MaterialTheme.typography.bodyMedium,
                                color = BosphorusCyan,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                    Box(
                        modifier = Modifier
                            .softGlassSurface(
                                cornerRadius = 10.dp,
                                accentColor = SodiumAmber,
                                accentAlpha = 0.45f,
                                surfaceAlpha = 0.88f,
                                elevation = 4.dp
                            )
                            .padding(horizontal = 10.dp, vertical = 6.dp)
                    ) {
                        Text(
                            text = "${telemetry.speedKmh} ${s.speedUnit}",
                            style = MaterialTheme.typography.labelLarge,
                            color = SodiumAmber,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }
            }

            SoftGlassCard(
                cornerRadius = 26.dp,
                accentColor = BosphorusCyan,
                accentAlpha = 0.28f,
                surfaceAlpha = 0.92f,
                elevation = 10.dp,
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .widthIn(max = 560.dp)
                    .fillMaxWidth()
            ) {
                CalibrationControlsBody(cal = cal, lang = progress.language, onUpdateCalibration = onUpdateCalibration, modifier = Modifier.padding(16.dp))
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CalibrationControlsBody(
    cal: CalibrationState,
    lang: String,
    onUpdateCalibration: ((CalibrationState) -> CalibrationState) -> Unit,
    modifier: Modifier = Modifier
) {
    val s = AppStrings.of(lang)
    Column(
        modifier = modifier.verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(s.labelSensitivity, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
            Text("${((cal.sensitivity * 100).roundToInt() / 100f)}x", style = MaterialTheme.typography.labelLarge, color = SodiumAmber)
        }
        Slider(
            value = cal.sensitivity,
            onValueChange = { v -> onUpdateCalibration { it.copy(sensitivity = v) } },
            valueRange = 0.5f..2.0f,
            modifier = Modifier.testTag("sensitivity_slider")
        )

        Text(s.labelHandbrakeThreshold, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf("short" to s.hbShort, "med" to s.hbMed, "long" to s.hbLong).forEach { (id, label) ->
                SoftGlassChip(
                    label = label,
                    selected = cal.handbrakeThreshold == id,
                    onClick = { onUpdateCalibration { it.copy(handbrakeThreshold = id) } },
                    modifier = Modifier.testTag("hb_threshold_$id")
                )
            }
        }

        Text(s.labelControlMode, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            SoftGlassChip(
                label = s.ctrlClassic,
                selected = cal.controlMode == "classic",
                onClick = { onUpdateCalibration { it.copy(controlMode = "classic") } },
                modifier = Modifier.testTag("control_mode_classic")
            )
            SoftGlassChip(
                label = s.ctrlSingle,
                selected = cal.controlMode == "single",
                onClick = { onUpdateCalibration { it.copy(controlMode = "single") } },
                modifier = Modifier.testTag("control_mode_single")
            )
            SoftGlassChip(
                label = s.ctrlHybrid,
                selected = cal.controlMode == "hybrid",
                onClick = { onUpdateCalibration { it.copy(controlMode = "hybrid") } },
                modifier = Modifier.testTag("control_mode_hybrid")
            )
        }

        Text(s.labelPhysicsProfile, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            GameCatalog.physicsProfiles.forEach { id ->
                SoftGlassChip(
                    label = s.physicsProfileLabels[id] ?: id,
                    selected = cal.physicsProfile == id,
                    onClick = { onUpdateCalibration { it.copy(physicsProfile = id) } },
                    modifier = Modifier.testTag("physics_profile_$id")
                )
            }
        }

        Text(s.labelTransmission, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf("auto" to s.transAuto, "manual" to s.transManual).forEach { (id, label) ->
                SoftGlassChip(
                    label = label,
                    selected = cal.transmissionMode == id,
                    onClick = { onUpdateCalibration { it.copy(transmissionMode = id) } },
                    modifier = Modifier.testTag("transmission_$id")
                )
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = s.labelHaptics,
                style = MaterialTheme.typography.bodyLarge,
                color = InkPrimary,
                modifier = Modifier.weight(1f).padding(end = 8.dp)
            )
            Switch(
                checked = cal.haptics,
                onCheckedChange = { v -> onUpdateCalibration { it.copy(haptics = v) } },
                modifier = Modifier.testTag("haptics_switch")
            )
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CityModeOverlay(
    progress: UserProgress,
    onUpdateCityMode: (String?, String?, String?) -> Unit,
    onToggleDynamicCycle: (Boolean) -> Unit = {},
    onPlayNow: () -> Unit,
    onBack: () -> Unit
) {
    val s = AppStrings.of(progress.language)
    ScreenSheetWrapper(title = s.btnCityMode, backDesc = s.backDesc, onBack = onBack) {
        Text(s.citySelectHeader, style = MaterialTheme.typography.titleMedium, color = BosphorusCyan)
        Column(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(IntrinsicSize.Max)
            ) {
                CityCard(
                    title = s.cityNames["ankara"] ?: "ANKARA",
                    subtitle = s.cityDescriptions["ankara"] ?: "",
                    badgeColor = AnkaraSignBlue,
                    selected = progress.selectedCity == "ankara",
                    testTag = "city_ankara_card",
                    modifier = Modifier.weight(1f).fillMaxHeight(),
                    onClick = { onUpdateCityMode("ankara", null, null) }
                )
                CityCard(
                    title = s.cityNames["istanbul"] ?: "İSTANBUL",
                    subtitle = s.cityDescriptions["istanbul"] ?: "",
                    badgeColor = IstanbulSignRed,
                    selected = progress.selectedCity == "istanbul",
                    testTag = "city_istanbul_card",
                    modifier = Modifier.weight(1f).fillMaxHeight(),
                    onClick = { onUpdateCityMode("istanbul", null, null) }
                )
            }
            CityCard(
                title = "${s.cityNames["izmir"] ?: "İZMİR"} • KORDON",
                subtitle = s.cityDescriptions["izmir"] ?: "",
                badgeColor = IzmirSignTeal,
                selected = progress.selectedCity == "izmir",
                testTag = "city_izmir_card",
                modifier = Modifier.fillMaxWidth(),
                onClick = { onUpdateCityMode("izmir", null, null) }
            )
        }

        Text(s.weatherSelectHeader, style = MaterialTheme.typography.titleMedium, color = BosphorusCyan)
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf("day_sunny", "sunset", "clear", "rain", "snow").forEach { id ->
                SoftGlassChip(
                    label = s.weatherLabels[id] ?: id,
                    selected = progress.selectedWeather == id,
                    onClick = { onUpdateCityMode(null, id, null) },
                    modifier = Modifier.testTag("weather_$id")
                )
            }
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .softGlassSurface(
                    cornerRadius = 14.dp,
                    accentColor = BosphorusCyan,
                    accentAlpha = if (progress.dynamicCycle) 0.50f else 0.20f,
                    surfaceAlpha = 0.78f,
                    elevation = 4.dp
                )
                .padding(horizontal = 14.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.weight(1f).padding(end = 8.dp)
            ) {
                Icon(
                    imageVector = Icons.Default.Brightness6,
                    contentDescription = null,
                    tint = if (progress.dynamicCycle) SodiumAmber else InkSecondary,
                    modifier = Modifier.size(20.dp)
                )
                Text(
                    text = s.labelDynamicCycle,
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = InkPrimary
                )
            }
            Switch(
                checked = progress.dynamicCycle,
                onCheckedChange = onToggleDynamicCycle,
                modifier = Modifier.testTag("dynamic_cycle_switch")
            )
        }

        Text(s.gameModeHeader, style = MaterialTheme.typography.titleMedium, color = BosphorusCyan)
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf("endless", "passenger", "delivery", "timed_escape", "drift", "freeroam").forEach { id ->
                SoftGlassChip(
                    label = s.gameModeLabels[id] ?: id,
                    selected = progress.selectedGameMode == id,
                    onClick = { onUpdateCityMode(if (id == "drift") "ankara" else null, null, id) },
                    modifier = Modifier.testTag("mode_$id")
                )
            }
        }

        Spacer(Modifier.height(8.dp))
        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp)
                .softGlassSurface(
                    cornerRadius = 16.dp,
                    accentColor = SodiumAmber,
                    accentAlpha = 0.85f,
                    surfaceAlpha = 0.96f,
                    elevation = 7.dp
                )
                .background(Brush.horizontalGradient(listOf(SodiumAmber, SodiumAmberSoft, SodiumAmber)), RoundedCornerShape(16.dp))
                .clip(RoundedCornerShape(16.dp))
                .clickable(onClick = onPlayNow)
                .testTag("city_mode_play_button")
        ) {
            Text(
                text = s.btnStartWithSettings,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.ExtraBold,
                color = MidnightNavy,
                maxLines = 1,
                softWrap = false
            )
        }
    }
}

@Composable
private fun CityCard(
    title: String,
    subtitle: String,
    badgeColor: Color,
    selected: Boolean,
    testTag: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Column(
        verticalArrangement = Arrangement.spacedBy(8.dp),
        modifier = modifier
            .softGlassSurface(
                cornerRadius = 18.dp,
                accentColor = if (selected) SodiumAmber else GlassBorderLight,
                accentAlpha = if (selected) 0.72f else 0.22f,
                surfaceAlpha = if (selected) 0.90f else 0.72f,
                elevation = if (selected) 3.dp else 6.dp,
                pressed = selected
            )
            .clip(RoundedCornerShape(18.dp))
            .clickable(onClick = onClick)
            .padding(13.dp)
            .testTag(testTag)
    ) {
        Surface(
            color = badgeColor,
            shape = RoundedCornerShape(8.dp),
            border = BorderStroke(1.dp, Color.White)
        ) {
            Text(
                text = title,
                style = MaterialTheme.typography.labelSmall,
                color = Color.White,
                maxLines = 1,
                softWrap = false,
                modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp)
            )
        }
        Text(
            text = subtitle,
            style = MaterialTheme.typography.bodyMedium,
            color = InkSecondary
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CampaignOverlay(
    progress: UserProgress,
    onStartChapter: (Int) -> Unit,
    onBack: () -> Unit
) {
    val s = AppStrings.of(progress.language)
    var cityFilter by remember { mutableStateOf("all") }
    val filteredChapters = remember(cityFilter) {
        when (cityFilter) {
            "ankara" -> GameCatalog.chapters.filter { it.city == "ankara" }
            "istanbul" -> GameCatalog.chapters.filter { it.city == "istanbul" }
            "izmir" -> GameCatalog.chapters.filter { it.city == "izmir" }
            else -> GameCatalog.chapters
        }
    }
    val totalStars = progress.chapterStars.values.sum()

    ScreenSheetWrapper(title = s.campaignTitle, backDesc = s.backDesc, onBack = onBack) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.weight(1f)
            ) {
                SoftGlassChip(
                    label = s.filterAll,
                    selected = cityFilter == "all",
                    onClick = { cityFilter = "all" },
                    modifier = Modifier.testTag("campaign_filter_all")
                )
                SoftGlassChip(
                    label = s.filterAnkara,
                    selected = cityFilter == "ankara",
                    onClick = { cityFilter = "ankara" },
                    modifier = Modifier.testTag("campaign_filter_ankara")
                )
                SoftGlassChip(
                    label = s.filterIstanbul,
                    selected = cityFilter == "istanbul",
                    onClick = { cityFilter = "istanbul" },
                    modifier = Modifier.testTag("campaign_filter_istanbul")
                )
                SoftGlassChip(
                    label = s.filterIzmir,
                    selected = cityFilter == "izmir",
                    onClick = { cityFilter = "izmir" },
                    modifier = Modifier.testTag("campaign_filter_izmir")
                )
            }
            Text(
                text = "★ $totalStars / 90",
                style = MaterialTheme.typography.labelLarge,
                color = SodiumAmber,
                maxLines = 1,
                softWrap = false
            )
        }

        filteredChapters.forEach { chap ->
            val stars = progress.chapterStars[chap.id] ?: 0
            val locChap = AppStrings.chapter(chap.id, progress.language)
            val diffText = locChap?.difficulty ?: chap.difficulty
            val modeText = locChap?.modeLabel ?: chap.modeLabel
            val targetText = locChap?.targetDesc ?: chap.targetDesc
            val titleText = locChap?.title ?: chap.title
            val descText = locChap?.desc ?: chap.desc
            val diffColor = when (chap.difficulty) {
                "KOLAY" -> EmeraldSuccess
                "ORTA" -> BosphorusCyan
                "ZOR" -> SodiumAmber
                else -> SirenCrimson
            }
            val cityBadgeColor = when (chap.city) {
                "ankara" -> AnkaraSignBlue
                "izmir" -> IzmirSignTeal
                else -> IstanbulSignRed
            }
            val cityBadgeText = s.cityNames[chap.city] ?: "İSTANBUL"
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .softGlassSurface(
                        cornerRadius = 18.dp,
                        accentColor = if (chap.city == "ankara") BosphorusCyan else (if (chap.city == "izmir") EmeraldSuccess else SodiumAmber),
                        accentAlpha = 0.28f,
                        surfaceAlpha = 0.82f,
                        elevation = 6.dp
                    )
                    .clip(RoundedCornerShape(18.dp))
                    .clickable { onStartChapter(chap.id) }
                    .padding(14.dp)
                    .testTag("chapter_${chap.id}"),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f).padding(end = 10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                        Surface(
                            color = cityBadgeColor,
                            shape = RoundedCornerShape(6.dp)
                        ) {
                            Text(
                                text = cityBadgeText,
                                style = MaterialTheme.typography.labelSmall,
                                color = Color.White,
                                maxLines = 1,
                                softWrap = false,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                        Surface(
                            color = diffColor.copy(alpha = 0.20f),
                            shape = RoundedCornerShape(6.dp),
                            border = BorderStroke(1.dp, diffColor.copy(alpha = 0.75f))
                        ) {
                            Text(
                                text = diffText,
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                color = diffColor,
                                maxLines = 1,
                                softWrap = false,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                        Surface(
                            color = ElevatedCard,
                            shape = RoundedCornerShape(6.dp)
                        ) {
                            Text(
                                text = "$modeText • $targetText",
                                style = MaterialTheme.typography.labelSmall,
                                color = InkSecondary,
                                maxLines = 1,
                                softWrap = false,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                    }
                    Text(
                        text = "${chap.id}. $titleText",
                        style = MaterialTheme.typography.titleMedium,
                        color = InkPrimary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(descText, style = MaterialTheme.typography.bodyMedium, color = InkSecondary)
                }
                Row {
                    for (st in 1..3) {
                        Icon(
                            Icons.Default.Star,
                            contentDescription = null,
                            tint = if (st <= stars) SodiumAmber else InkMuted.copy(alpha = 0.3f),
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsOverlay(
    progress: UserProgress,
    liveRadioActive: Boolean,
    openedFromPause: Boolean = false,
    driverName: String = "",
    cloudSyncState: UiState<String>? = null,
    isGuestMode: Boolean = false,
    onSignOut: (() -> Unit)? = null,
    onRequestSignIn: (() -> Unit)? = null,
    onUpdateAudio: ((AudioSettingsState) -> AudioSettingsState) -> Unit,
    onUpdateGraphics: (String?, Boolean?) -> Unit,
    onUpdateAccessibility: (Boolean?, Boolean?, Boolean?, Boolean?) -> Unit = { _, _, _, _ -> },
    onSelectLanguage: (String) -> Unit = {},
    onNavigateAbout: () -> Unit,
    onResumeFromPause: (() -> Unit)? = null,
    onBack: () -> Unit
) {
    val s = AppStrings.of(progress.language)
    val cloudCopy = remember(progress.language) { CloudAuthCopy.of(progress.language) }
    ScreenSheetWrapper(title = s.btnSettings, backDesc = s.backDesc, onBack = onBack) {
        if (openedFromPause && onResumeFromPause != null) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
                    .softGlassSurface(
                        cornerRadius = 15.dp,
                        accentColor = EmeraldSuccess,
                        accentAlpha = 0.85f,
                        surfaceAlpha = 0.94f,
                        elevation = 6.dp
                    )
                    .background(
                        Brush.horizontalGradient(listOf(EmeraldSuccess, BosphorusCyan, EmeraldSuccess)),
                        RoundedCornerShape(15.dp)
                    )
                    .clip(RoundedCornerShape(15.dp))
                    .clickable(onClick = onResumeFromPause)
                    .testTag("settings_resume_run_button")
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(Icons.Default.PlayArrow, contentDescription = null, tint = MidnightNavy)
                    Text(
                        text = s.btnResumeFromPause,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.ExtraBold,
                        color = MidnightNavy,
                        maxLines = 1,
                        softWrap = false
                    )
                }
            }
        }

        if (onSignOut != null) {
            SoftGlassCard(
                cornerRadius = 18.dp,
                accentColor = SodiumAmber,
                accentAlpha = 0.42f,
                surfaceAlpha = 0.86f,
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("settings_cloud_account_card")
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(
                        modifier = Modifier.weight(1f).padding(end = 10.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Text(
                            text = cloudCopy.accountSectionTitle,
                            style = MaterialTheme.typography.labelMedium,
                            color = BosphorusCyan
                        )
                        Text(
                            text = driverName.ifBlank { "Şahin Pilotu" },
                            style = MaterialTheme.typography.titleMedium,
                            color = InkPrimary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        val (syncLabel, syncColor) = when (cloudSyncState) {
                            is UiState.Success -> cloudCopy.cloudSyncedLabel to EmeraldSuccess
                            is UiState.Error -> "${cloudCopy.cloudErrorLabel}: ${cloudSyncState.message}" to SirenCrimson
                            else -> cloudCopy.cloudSyncingLabel to SodiumAmber
                        }
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.CloudDone,
                                contentDescription = null,
                                tint = syncColor,
                                modifier = Modifier.size(15.dp)
                            )
                            Text(
                                text = syncLabel,
                                style = MaterialTheme.typography.labelSmall,
                                color = syncColor,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }

                    OutlinedButton(
                        onClick = onSignOut,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, SirenCrimson.copy(alpha = 0.75f)),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = SirenCrimson.copy(alpha = 0.14f),
                            contentColor = SirenCrimson
                        ),
                        modifier = Modifier
                            .defaultMinSize(minHeight = 48.dp)
                            .testTag("sign_out_button")
                    ) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.Logout,
                            contentDescription = cloudCopy.signOutButton,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(Modifier.width(6.dp))
                        Text(
                            text = cloudCopy.signOutButton,
                            style = MaterialTheme.typography.labelLarge,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }
            }
        } else if (isGuestMode && onRequestSignIn != null) {
            SoftGlassCard(
                cornerRadius = 18.dp,
                accentColor = BosphorusCyan,
                accentAlpha = 0.42f,
                surfaceAlpha = 0.86f,
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("settings_guest_account_card")
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(
                        modifier = Modifier.weight(1f).padding(end = 10.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Text(
                            text = cloudCopy.guestModeLabel,
                            style = MaterialTheme.typography.titleMedium,
                            color = InkPrimary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = cloudCopy.guestAccountSubtitle,
                            style = MaterialTheme.typography.labelSmall,
                            color = InkSecondary
                        )
                    }
                    Button(
                        onClick = onRequestSignIn,
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = SodiumAmber,
                            contentColor = MidnightNavy
                        ),
                        modifier = Modifier
                            .defaultMinSize(minHeight = 48.dp)
                            .testTag("guest_sign_in_button")
                    ) {
                        Text(
                            text = cloudCopy.guestSignInButton,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }
            }
        }

        SoftGlassCard(
            cornerRadius = 18.dp,
            accentColor = BosphorusCyan,
            accentAlpha = 0.45f,
            surfaceAlpha = 0.84f,
            modifier = Modifier
                .fillMaxWidth()
                .testTag("settings_language_card")
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.Language,
                        contentDescription = s.languageSectionTitle,
                        tint = BosphorusCyan,
                        modifier = Modifier.size(20.dp)
                    )
                    Text(
                        text = s.languageSectionTitle,
                        style = MaterialTheme.typography.titleMedium,
                        color = BosphorusCyan
                    )
                }
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    AppStrings.supportedLanguages.forEach { (code, shortLabel) ->
                        val full = AppStrings.languageFullNames[code] ?: shortLabel
                        SoftGlassChip(
                            label = "$shortLabel • $full",
                            selected = progress.language == code,
                            onClick = { onSelectLanguage(code) },
                            modifier = Modifier.testTag("settings_lang_$code")
                        )
                    }
                }
            }
        }

        Text(s.gfxQualityHeader, style = MaterialTheme.typography.titleMedium, color = BosphorusCyan)
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf("low", "med", "high", "ultra").forEach { id ->
                SoftGlassChip(
                    label = s.gfxLabels[id] ?: id,
                    selected = progress.graphicsQuality == id,
                    onClick = { onUpdateGraphics(id, null) },
                    modifier = Modifier.testTag("gfx_$id")
                )
            }
        }

        SwitchRow(
            label = s.labelRetroMode,
            checked = progress.retroMode,
            testTag = "switch_retro_mode"
        ) { v ->
            onUpdateAccessibility(v, null, null, null)
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(s.radioStationHeader, style = MaterialTheme.typography.titleMedium, color = BosphorusCyan)
            if (progress.audio.radioStation != "off") {
                Box(
                    modifier = Modifier
                        .softGlassSurface(
                            cornerRadius = 10.dp,
                            accentColor = if (liveRadioActive) EmeraldSuccess else SodiumAmber,
                            accentAlpha = 0.55f,
                            surfaceAlpha = 0.85f,
                            elevation = 3.dp
                        )
                        .padding(horizontal = 8.dp, vertical = 4.dp)
                ) {
                    Text(
                        text = if (liveRadioActive) s.badgeLiveStream else s.badgeSynthBackup,
                        style = MaterialTheme.typography.labelSmall,
                        color = if (liveRadioActive) EmeraldSuccess else SodiumAmber,
                        maxLines = 1,
                        softWrap = false
                    )
                }
            }
        }
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf(
                "arabesk" to "94.8 Arabesk FM",
                "turkpop" to "100.2 Türkçe Pop",
                "turku" to "91.6 Türkü Radyo",
                "off" to s.radioOffLabel
            ).forEach { (id, label) ->
                SoftGlassChip(
                    label = label,
                    selected = progress.audio.radioStation == id,
                    onClick = { onUpdateAudio { it.copy(radioStation = id) } },
                    modifier = Modifier.testTag("radio_station_$id")
                )
            }
        }

        SwitchRow(
            label = s.labelMenuRadio,
            checked = progress.audio.menuRadioEnabled,
            testTag = "menu_radio_switch"
        ) { v ->
            onUpdateAudio { it.copy(menuRadioEnabled = v) }
        }

        Text(s.audioFocusHeader, style = MaterialTheme.typography.titleMedium, color = BosphorusCyan)
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf("balanced", "engine", "music", "police", "sfx").forEach { id ->
                SoftGlassChip(
                    label = s.audioFocusLabels[id] ?: id,
                    selected = progress.audio.audioFocus == id,
                    onClick = { onUpdateAudio { it.copy(audioFocus = id) } },
                    modifier = Modifier.testTag("audio_focus_$id")
                )
            }
        }

        SwitchRow(
            label = s.labelMasterMute,
            checked = progress.audio.masterMuted,
            testTag = "settings_master_mute_switch"
        ) { v ->
            onUpdateAudio { it.copy(masterMuted = v) }
        }
        AudioSliderRow(s.labelMasterVol, progress.audio.masterVol) { v ->
            onUpdateAudio { it.copy(masterVol = v, masterMuted = v <= 0.01f) }
        }
        AudioSliderRow(s.labelMusicVol, progress.audio.musicVol) { v -> onUpdateAudio { it.copy(musicVol = v) } }
        AudioSliderRow(s.labelEngineVol, progress.audio.engineVol) { v -> onUpdateAudio { it.copy(engineVol = v) } }
        AudioSliderRow(s.labelSfxVol, progress.audio.sfxVol) { v -> onUpdateAudio { it.copy(sfxVol = v) } }
        AudioSliderRow(s.labelPoliceVol, progress.audio.policeVol) { v -> onUpdateAudio { it.copy(policeVol = v) } }
        AudioSliderRow(s.labelAmbienceVol, progress.audio.ambienceVol) { v -> onUpdateAudio { it.copy(ambienceVol = v) } }

        SwitchRow(s.labelCulturalAmbience, progress.audio.culturalAmbience) { v ->
            onUpdateAudio { it.copy(culturalAmbience = v) }
        }
        SwitchRow(s.labelSubtitles, progress.audio.subtitles) { v ->
            onUpdateAudio { it.copy(subtitles = v) }
        }

        Text(s.a11yHeader, style = MaterialTheme.typography.titleMedium, color = BosphorusCyan)
        SwitchRow(
            label = s.labelPhotoSafe,
            checked = progress.photosensitiveSafe,
            testTag = "switch_photosensitive"
        ) { v ->
            onUpdateGraphics(null, v)
        }
        SwitchRow(
            label = s.labelColorblind,
            checked = progress.colorblindSafe,
            testTag = "switch_colorblind_safe"
        ) { v ->
            onUpdateAccessibility(null, null, v, null)
        }
        SwitchRow(
            label = s.labelReduceShake,
            checked = progress.reduceShake,
            testTag = "switch_reduce_shake"
        ) { v ->
            onUpdateAccessibility(null, v, null, null)
        }
        SwitchRow(
            label = s.labelBrandSafe,
            checked = progress.brandSafe,
            testTag = "switch_brand_safe"
        ) { v ->
            onUpdateAccessibility(null, null, null, v)
        }

        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
                .softGlassSurface(
                    cornerRadius = 14.dp,
                    accentColor = BosphorusCyan,
                    accentAlpha = 0.35f,
                    surfaceAlpha = 0.78f,
                    elevation = 5.dp
                )
                .clip(RoundedCornerShape(14.dp))
                .clickable(onClick = onNavigateAbout)
                .testTag("about_button")
        ) {
            Text(
                text = s.btnAboutOsm,
                style = MaterialTheme.typography.labelLarge,
                color = BosphorusCyan,
                maxLines = 1,
                softWrap = false
            )
        }
    }
}

@Composable
fun AboutOverlay(
    progress: UserProgress,
    runHistoryState: UiState<List<CloudRunRecord>> = UiState.Success(emptyList()),
    isGuestMode: Boolean = false,
    onDeleteCloudRun: (String) -> Unit = {},
    onBack: () -> Unit
) {
    val s = AppStrings.of(progress.language)
    val cloudCopy = remember(progress.language) { CloudAuthCopy.of(progress.language) }
    ScreenSheetWrapper(title = s.aboutScreenTitle, backDesc = s.backDesc, onBack = onBack) {
        SoftGlassCard(
            cornerRadius = 18.dp,
            accentColor = BosphorusCyan,
            accentAlpha = 0.30f,
            surfaceAlpha = 0.82f,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(s.aboutMapHeader, style = MaterialTheme.typography.titleMedium, color = BosphorusCyan)
                Text(s.aboutOsmCredit, style = MaterialTheme.typography.labelLarge, color = SodiumAmber)
                Text(
                    s.aboutMapDesc,
                    style = MaterialTheme.typography.bodyMedium,
                    color = InkSecondary
                )
            }
        }

        Text(s.aboutCareerHeader, style = MaterialTheme.typography.titleMedium, color = BosphorusCyan)
        val ach0 = s.achievements.getOrElse(0) { "Kedi Dostu" to "" }
        val ach1 = s.achievements.getOrElse(1) { "Dikmen'den Sıfır Fren" to "" }
        val ach2 = s.achievements.getOrElse(2) { "Çelik Tampon" to "" }
        val ach3 = s.achievements.getOrElse(3) { "Makas Ustası" to "" }
        AchievementBadge(ach0.first, ach0.second, progress.bestScore >= 1000)
        AchievementBadge(ach1.first, "${ach1.second} (${progress.bestScore} / 5000)", progress.bestScore >= 5000)
        AchievementBadge(ach2.first, "${ach2.second} (${progress.totalCopsWrecked} / 10)", progress.totalCopsWrecked >= 10)
        AchievementBadge(ach3.first, "${ach3.second} (${progress.totalNearMiss} / 15)", progress.totalNearMiss >= 15)

        Text(cloudCopy.recentRunsTitle, style = MaterialTheme.typography.titleMedium, color = BosphorusCyan)
        when (runHistoryState) {
            is UiState.Loading -> {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                    horizontalArrangement = Arrangement.Center
                ) {
                    CircularProgressIndicator(modifier = Modifier.size(22.dp), color = BosphorusCyan)
                }
            }
            is UiState.Error -> {
                Text(
                    text = "${cloudCopy.cloudErrorLabel}: ${runHistoryState.message}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = SirenCrimson
                )
            }
            is UiState.Success -> {
                val runs = runHistoryState.data
                if (runs.isEmpty()) {
                    Text(
                        text = if (isGuestMode) cloudCopy.guestHistoryEmpty else cloudCopy.noRunsYet,
                        style = MaterialTheme.typography.bodyMedium,
                        color = InkSecondary
                    )
                } else {
                    runs.forEach { run ->
                        val cityLabel = s.cityNames[run.city] ?: run.city.uppercase()
                        val modeLabel = s.modeShortNames[run.gameMode] ?: run.gameMode.uppercase()
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .softGlassSurface(
                                    cornerRadius = 14.dp,
                                    accentColor = if (run.victory) EmeraldSuccess else SirenCrimson,
                                    accentAlpha = 0.38f,
                                    surfaceAlpha = 0.80f,
                                    elevation = 4.dp
                                )
                                .padding(horizontal = 12.dp, vertical = 10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Text(
                                        text = "$cityLabel • $modeLabel",
                                        style = MaterialTheme.typography.labelLarge,
                                        color = InkPrimary
                                    )
                                    Surface(
                                        color = (if (run.victory) EmeraldSuccess else SirenCrimson).copy(alpha = 0.2f),
                                        shape = RoundedCornerShape(6.dp)
                                    ) {
                                        Text(
                                            text = if (run.victory) cloudCopy.victoryTag else cloudCopy.bustedTag,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = if (run.victory) EmeraldSuccess else SirenCrimson,
                                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                        )
                                    }
                                }
                                Text(
                                    text = "${run.score} ${s.ptsSuffix} • ${run.copsWrecked} ★ • +${run.earnedCoins} ₺",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = SodiumAmber
                                )
                            }
                            if (run.id.isNotBlank()) {
                                IconButton(
                                    onClick = { onDeleteCloudRun(run.id) },
                                    modifier = Modifier
                                        .minimumInteractiveComponentSize()
                                        .testTag("delete_run_${run.id}")
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.DeleteOutline,
                                        contentDescription = cloudCopy.signOutButton,
                                        tint = InkMuted
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AchievementBadge(title: String, desc: String, unlocked: Boolean) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .softGlassSurface(
                cornerRadius = 15.dp,
                accentColor = if (unlocked) EmeraldSuccess else GlassBorderLight,
                accentAlpha = if (unlocked) 0.50f else 0.18f,
                surfaceAlpha = if (unlocked) 0.86f else 0.72f,
                elevation = 5.dp
            )
            .padding(12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Icon(
            if (unlocked) Icons.Default.Verified else Icons.Default.Lock,
            contentDescription = null,
            tint = if (unlocked) EmeraldSuccess else InkMuted
        )
        Column {
            Text(title, style = MaterialTheme.typography.titleMedium, color = InkPrimary)
            Text(desc, style = MaterialTheme.typography.bodyMedium, color = InkSecondary)
        }
    }
}

@Composable
private fun AudioSliderRow(label: String, value: Float, onChange: (Float) -> Unit) {
    Column {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, style = MaterialTheme.typography.bodyLarge, color = InkPrimary)
            Text("${(value * 100).roundToInt()}%", style = MaterialTheme.typography.labelSmall, color = SodiumAmber)
        }
        Slider(value = value, onValueChange = onChange, valueRange = 0f..1f)
    }
}

@Composable
private fun SwitchRow(label: String, checked: Boolean, testTag: String? = null, onChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 48.dp)
            .clickable { onChange(!checked) }
            .padding(vertical = 2.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, style = MaterialTheme.typography.bodyLarge, color = InkPrimary, modifier = Modifier.weight(1f).padding(end = 8.dp))
        Switch(
            checked = checked,
            onCheckedChange = onChange,
            modifier = (if (testTag != null) Modifier.testTag(testTag) else Modifier).minimumInteractiveComponentSize()
        )
    }
}

@Composable
private fun ScreenSheetWrapper(
    title: String,
    backDesc: String = "Back",
    onBack: () -> Unit,
    content: @Composable ColumnScope.() -> Unit
) {
    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(MidnightNavy.copy(alpha = 0.80f))
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(12.dp),
        contentAlignment = Alignment.Center
    ) {
        val isLandscape = maxWidth > maxHeight && maxHeight < 600.dp

        SoftGlassCard(
            cornerRadius = 24.dp,
            accentColor = BosphorusCyan,
            accentAlpha = 0.28f,
            surfaceAlpha = 0.92f,
            elevation = 10.dp,
            modifier = Modifier
                .widthIn(max = if (isLandscape) 720.dp else 600.dp)
                .fillMaxWidth()
                .fillMaxHeight(if (isLandscape) 0.96f else 0.92f)
        ) {
            Column(modifier = Modifier.padding(if (isLandscape) 14.dp else 18.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    SoftGlassCircleButton(
                        onClick = onBack,
                        accentColor = BosphorusCyan,
                        modifier = Modifier.testTag("sheet_back_button")
                    ) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = backDesc, tint = InkPrimary)
                    }
                    Text(
                        text = title,
                        style = if (isLandscape) MaterialTheme.typography.titleLarge else MaterialTheme.typography.headlineMedium,
                        color = InkPrimary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(Modifier.height(if (isLandscape) 10.dp else 14.dp))
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    content = content
                )
            }
        }
    }
}
