package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.PointerId
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.GameCatalog
import com.example.model.GameTelemetry
import com.example.model.TofasCar
import com.example.model.UserProgress
import com.example.ui.i18n.AppStrings
import com.example.ui.theme.*
import kotlinx.coroutines.delay
import kotlin.math.abs

@Composable
fun GameHudOverlay(
    telemetry: GameTelemetry,
    progress: UserProgress,
    liveRadioActive: Boolean,
    onPause: () -> Unit,
    onCycleCamera: () -> Unit,
    onRearViewChange: (Boolean) -> Unit = {},
    onFlashHeadlights: () -> Unit = {},
    onOpenCarSwitcher: () -> Unit = {},
    onToggleRadio: () -> Unit,
    onSwitchStation: () -> Unit,
    onToggleMasterMute: () -> Unit = {},
    onSetMasterVolume: (Float) -> Unit = {},
    onShiftUp: () -> Unit = {},
    onShiftDown: () -> Unit = {},
    onEnterPhotoMode: () -> Unit = {},
    onHybridAction: (Boolean, Boolean) -> Unit,
    onClassicAction: (Boolean, Boolean, Boolean, Boolean, Boolean, Boolean, Boolean) -> Unit
) {
    val s = AppStrings.of(progress.language)
    var blink by remember { mutableStateOf(false) }
    var showSoundPopover by remember { mutableStateOf(false) }
    LaunchedEffect(telemetry.wanted) {
        while (true) {
            blink = !blink
            delay(if (progress.photosensitiveSafe) 450 else 200)
        }
    }

    var cLeft by remember { mutableStateOf(false) }
    var cRight by remember { mutableStateOf(false) }
    var cGas by remember { mutableStateOf(false) }
    var cBrake by remember { mutableStateOf(false) }
    var cNos by remember { mutableStateOf(false) }
    val haptic = LocalHapticFeedback.current
    val currentOnClassicAction by rememberUpdatedState(onClassicAction)

    LaunchedEffect(cLeft, cRight, cGas, cBrake, cNos) {
        currentOnClassicAction(cLeft, cRight, cGas, cBrake, false, cNos, false)
    }
    DisposableEffect(Unit) {
        onDispose {
            currentOnClassicAction(false, false, false, false, false, false, false)
        }
    }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(horizontal = 12.dp, vertical = 8.dp)
    ) {
        val isCompactWidth = maxWidth < 560.dp
        val isLandscape = maxWidth > maxHeight && maxHeight < 600.dp

        // Quick Top-Screen Tap Zone: tapping cleanly along the upper screen switches camera mode (chase -> hood -> sky -> cockpit)
        Box(
            modifier = Modifier
                .fillMaxWidth(0.56f)
                .height(60.dp)
                .align(Alignment.TopCenter)
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClick = onCycleCamera
                )
                .testTag("top_camera_tap_zone")
        )

        // Top Row: Left (Score/Time/Drift + Street Sign + Unified Mission Progress Card) | Right (Wanted + Camera + Pause + Radio)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.TopCenter),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top
        ) {
            Column(
                modifier = Modifier
                    .weight(1f, fill = false)
                    .padding(end = 8.dp),
                verticalArrangement = Arrangement.spacedBy(5.dp)
            ) {
                // Unified Top-Left Telemetry Capsule (Score • Time • Drift / Combo)
                Row(
                    modifier = Modifier
                        .softGlassSurface(
                            cornerRadius = 15.dp,
                            accentColor = if (telemetry.adrenalineStreak > 1) SodiumAmber else BosphorusCyan,
                            accentAlpha = 0.34f,
                            surfaceAlpha = 0.80f,
                            elevation = 5.dp
                        )
                        .padding(horizontal = if (isCompactWidth) 10.dp else 12.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Column {
                        Text(
                            text = s.labelScore,
                            style = MaterialTheme.typography.labelSmall,
                            fontSize = 9.sp,
                            color = InkSecondary,
                            maxLines = 1,
                            softWrap = false
                        )
                        Text(
                            text = telemetry.score.toString(),
                            style = if (isCompactWidth) MaterialTheme.typography.titleMedium else MaterialTheme.typography.titleLarge,
                            color = InkPrimary,
                            maxLines = 1,
                            softWrap = false
                        )
                    }

                    Box(
                        modifier = Modifier
                            .width(1.dp)
                            .height(24.dp)
                            .background(GlassBorderLight.copy(alpha = 0.25f))
                    )

                    Column(horizontalAlignment = Alignment.Start) {
                        Text(
                            text = if (telemetry.timeLeft > 0) s.labelLeftTime else s.labelTime,
                            style = MaterialTheme.typography.labelSmall,
                            fontSize = 9.sp,
                            color = InkSecondary,
                            maxLines = 1,
                            softWrap = false
                        )
                        val sec = if (telemetry.timeLeft > 0) telemetry.timeLeft else telemetry.elapsed
                        Text(
                            text = String.format("%02d:%02d", sec / 60, sec % 60),
                            style = MaterialTheme.typography.labelLarge,
                            color = if (telemetry.timeLeft in 1..15) SirenCrimson else BosphorusCyan,
                            maxLines = 1,
                            softWrap = false
                        )
                    }

                    if (telemetry.driftMult > 1 || telemetry.activeDrift > 0) {
                        Surface(
                            color = if (telemetry.driftMult >= 4) BosphorusCyan else SodiumAmber,
                            shape = RoundedCornerShape(8.dp),
                            border = BorderStroke(1.dp, Color.White.copy(alpha = 0.6f))
                        ) {
                            Text(
                                text = "x${telemetry.driftMult} +${telemetry.activeDrift}",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                color = MidnightNavy,
                                maxLines = 1,
                                softWrap = false,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 3.dp)
                            )
                        }
                    } else if (telemetry.adrenalineStreak > 1) {
                        Surface(
                            color = BosphorusCyan.copy(alpha = 0.22f),
                            shape = RoundedCornerShape(8.dp),
                            border = BorderStroke(1.dp, BosphorusCyan.copy(alpha = 0.8f))
                        ) {
                            Text(
                                text = s.streakFmt(telemetry.adrenalineStreak),
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                color = BosphorusCyan,
                                maxLines = 1,
                                softWrap = false,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 3.dp)
                            )
                        }
                    }
                }

                // Authentic Turkish Street Sign Badge
                val signBg = when (telemetry.city) {
                    "ankara" -> AnkaraSignBlue
                    "izmir" -> IzmirSignTeal
                    else -> IstanbulSignRed
                }
                Surface(
                    color = signBg.copy(alpha = 0.92f),
                    shape = RoundedCornerShape(8.dp),
                    border = BorderStroke(1.5.dp, Color.White)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 9.dp, vertical = 3.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Signpost,
                            contentDescription = s.descStreetSign,
                            tint = Color.White,
                            modifier = Modifier.size(13.dp)
                        )
                        Text(
                            text = telemetry.street,
                            style = MaterialTheme.typography.labelSmall,
                            color = Color.White,
                            maxLines = 1,
                            softWrap = false,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                // Unified Chapter / Mode & Street Mission Progress Card with Progress Bars
                val hasChapterOrMode = telemetry.chapterProgressLabel.isNotBlank() ||
                    telemetry.chapterGoalText.isNotBlank() ||
                    telemetry.gameMode == "delivery" ||
                    telemetry.gameMode == "passenger" ||
                    telemetry.gameMode == "drift" ||
                    telemetry.gameMode == "freeroam"
                val hasMission = telemetry.missionText.isNotBlank()

                if (hasChapterOrMode || hasMission) {
                    Column(
                        modifier = Modifier
                            .widthIn(min = if (isCompactWidth) 172.dp else 210.dp, max = if (isCompactWidth) 212.dp else 264.dp)
                            .softGlassSurface(
                                cornerRadius = 12.dp,
                                accentColor = if (telemetry.bossHeliActive) SirenCrimson else SodiumAmber,
                                accentAlpha = 0.48f,
                                surfaceAlpha = 0.82f,
                                elevation = 4.dp
                            )
                            .padding(horizontal = 9.dp, vertical = 6.dp)
                            .testTag("hud_mission_progress_bar"),
                        verticalArrangement = Arrangement.spacedBy(5.dp)
                    ) {
                        if (hasChapterOrMode) {
                            val modeAccent = when {
                                telemetry.bossHeliActive -> SirenCrimson
                                telemetry.gameMode == "delivery" -> EmeraldSuccess
                                telemetry.gameMode == "passenger" -> BosphorusCyan
                                telemetry.gameMode == "drift" -> SodiumAmber
                                telemetry.gameMode == "freeroam" -> BosphorusCyan
                                else -> SodiumAmber
                            }
                            val fallbackLabel = when (telemetry.gameMode) {
                                "delivery" -> "${s.labelCargoShort}: ${telemetry.deliveriesDone}/${telemetry.deliveriesGoal}" +
                                    if (telemetry.targetDistM > 0) " • ${telemetry.targetDistM}m" else ""
                                "passenger" -> {
                                    val act = if (telemetry.passengerState == "pickup") s.labelPassengerPickup else s.labelPassengerDropoff
                                    "$act (${telemetry.passengersDone}/${telemetry.passengersGoal})" +
                                        if (telemetry.targetDistM > 0) " • ${telemetry.targetDistM}m" else ""
                                }
                                "drift" -> s.labelDriftModeHud
                                "freeroam" -> s.labelFreeroamHud
                                else -> if (telemetry.bossHeliActive) "${s.labelHeliPrefix} • ${telemetry.chapterGoalText}" else telemetry.chapterGoalText
                            }
                            val labelText = telemetry.chapterProgressLabel.ifBlank { fallbackLabel }
                            val progVal = telemetry.chapterProgress.coerceIn(0f, 1f)
                            Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                Text(
                                    text = labelText,
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 10.sp,
                                    color = modeAccent,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                LinearProgressIndicator(
                                    progress = { progVal },
                                    color = modeAccent,
                                    trackColor = MidnightNavy.copy(alpha = 0.55f),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(5.dp)
                                        .clip(RoundedCornerShape(3.dp))
                                )
                            }
                        }

                        if (hasMission) {
                            Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = telemetry.missionText,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontSize = 10.sp,
                                        color = SodiumAmber,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.weight(1f).padding(end = 6.dp)
                                    )
                                    if (telemetry.missionGoalLabel.isNotBlank()) {
                                        Text(
                                            text = telemetry.missionGoalLabel,
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 10.sp,
                                            color = InkPrimary,
                                            maxLines = 1,
                                            softWrap = false
                                        )
                                    }
                                }
                                LinearProgressIndicator(
                                    progress = { telemetry.missionProgress.coerceIn(0f, 1f) },
                                    color = SodiumAmber,
                                    trackColor = MidnightNavy.copy(alpha = 0.55f),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(4.dp)
                                        .clip(RoundedCornerShape(2.dp))
                                )
                            }
                        }

                        if (telemetry.objectiveHint.isNotBlank()) {
                            Text(
                                text = telemetry.objectiveHint,
                                style = MaterialTheme.typography.labelSmall,
                                fontSize = 10.sp,
                                color = if (progress.colorblindSafe) Color.White else BosphorusCyan,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.testTag("hud_objective_hint")
                            )
                        }
                    }
                } else if (telemetry.objectiveHint.isNotBlank()) {
                    Box(
                        modifier = Modifier
                            .widthIn(min = if (isCompactWidth) 172.dp else 210.dp, max = if (isCompactWidth) 224.dp else 280.dp)
                            .softGlassSurface(
                                cornerRadius = 11.dp,
                                accentColor = BosphorusCyan,
                                accentAlpha = 0.45f,
                                surfaceAlpha = 0.82f,
                                elevation = 4.dp
                            )
                            .padding(horizontal = 9.dp, vertical = 5.dp)
                            .testTag("hud_objective_hint")
                    ) {
                        Text(
                            text = telemetry.objectiveHint,
                            style = MaterialTheme.typography.labelSmall,
                            fontSize = 10.sp,
                            color = if (progress.colorblindSafe) Color.White else BosphorusCyan,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                // Escape / Police Heat Cooldown Progress Pill
                if (telemetry.escapeProgress > 0.05f && telemetry.wanted > 0 && telemetry.gameMode != "freeroam" && telemetry.gameMode != "drift") {
                    val escapeAccent = if (progress.colorblindSafe) BosphorusCyan else EmeraldSuccess
                    Column(
                        modifier = Modifier
                            .widthIn(min = if (isCompactWidth) 172.dp else 210.dp, max = if (isCompactWidth) 212.dp else 264.dp)
                            .softGlassSurface(
                                cornerRadius = 11.dp,
                                accentColor = escapeAccent,
                                accentAlpha = 0.65f,
                                surfaceAlpha = 0.86f,
                                elevation = 4.dp
                            )
                            .padding(horizontal = 9.dp, vertical = 5.dp)
                            .testTag("hud_escape_progress"),
                        verticalArrangement = Arrangement.spacedBy(3.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = s.labelEscaping,
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                fontSize = 10.sp,
                                color = escapeAccent,
                                maxLines = 1,
                                softWrap = false
                            )
                            Text(
                                text = "%${(telemetry.escapeProgress * 100f).toInt().coerceIn(0, 100)}",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 10.sp,
                                color = InkPrimary,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                        LinearProgressIndicator(
                            progress = { telemetry.escapeProgress.coerceIn(0f, 1f) },
                            color = escapeAccent,
                            trackColor = MidnightNavy.copy(alpha = 0.55f),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(5.dp)
                                .clip(RoundedCornerShape(3.dp))
                        )
                    }
                }
            }

            // Right: Wanted Beacons + Camera Mode + Pause, with Radio Controls right below
            Column(
                horizontalAlignment = Alignment.End,
                verticalArrangement = Arrangement.spacedBy(if (isLandscape) 4.dp else 8.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    if (telemetry.gameMode != "freeroam" && telemetry.gameMode != "drift") {
                        Row(
                            modifier = Modifier
                                .softGlassSurface(
                                    cornerRadius = 16.dp,
                                    accentColor = when {
                                        progress.colorblindSafe -> SodiumAmber
                                        telemetry.wanted >= 3 && blink -> SirenCrimson
                                        else -> PoliceCobalt
                                    },
                                    accentAlpha = if (progress.colorblindSafe) 0.65f else 0.35f,
                                    surfaceAlpha = 0.82f,
                                    elevation = 5.dp
                                )
                                .padding(horizontal = if (isCompactWidth) 7.dp else 10.dp, vertical = 8.dp),
                            horizontalArrangement = Arrangement.spacedBy(if (isCompactWidth) 2.dp else 4.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            if (progress.colorblindSafe) {
                                Text(
                                    text = "P${telemetry.wanted}",
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = SodiumAmber,
                                    maxLines = 1,
                                    softWrap = false,
                                    modifier = Modifier.padding(end = 2.dp)
                                )
                            }
                            for (lvl in 1..5) {
                                val active = lvl <= telemetry.wanted
                                val tint = when {
                                    !active -> InkMuted.copy(alpha = 0.35f)
                                    progress.colorblindSafe -> if ((lvl % 2 == 0) == blink) SodiumAmber else BosphorusCyan
                                    (lvl % 2 == 0) == blink -> SirenCrimson
                                    else -> PoliceCobalt
                                }
                                Icon(
                                    imageVector = Icons.Default.LocalPolice,
                                    contentDescription = s.descWantedLevel(lvl),
                                    tint = tint,
                                    modifier = Modifier.size(if (isCompactWidth) 14.dp else 18.dp)
                                )
                            }
                        }
                    }

                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .defaultMinSize(minWidth = 48.dp, minHeight = 48.dp)
                            .softGlassSurface(
                                cornerRadius = 24.dp,
                                accentColor = BosphorusCyan,
                                accentAlpha = 0.55f,
                                surfaceAlpha = 0.82f,
                                elevation = 5.dp
                            )
                            .clip(RoundedCornerShape(24.dp))
                            .clickable(onClick = onCycleCamera)
                            .testTag("camera_cycle_button")
                    ) {
                        val camLabel = when (telemetry.cameraMode) {
                            "hood" -> s.camHood
                            "sky" -> s.camSky
                            "cockpit" -> s.camCockpit
                            else -> s.camChase
                        }
                        Row(
                            modifier = Modifier.padding(horizontal = if (isCompactWidth) 8.dp else 12.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(if (isCompactWidth) 3.dp else 4.dp)
                        ) {
                            Icon(
                                imageVector = when (telemetry.cameraMode) {
                                    "hood" -> Icons.Default.Speed
                                    "sky" -> Icons.Default.ZoomOutMap
                                    "cockpit" -> Icons.Default.DirectionsCar
                                    else -> Icons.Default.Videocam
                                },
                                contentDescription = camLabel,
                                tint = BosphorusCyan,
                                modifier = Modifier.size(if (isCompactWidth) 15.dp else 18.dp)
                            )
                            Text(
                                text = camLabel,
                                style = MaterialTheme.typography.labelSmall.copy(
                                    fontSize = if (isCompactWidth) 10.sp else 11.sp
                                ),
                                color = InkPrimary,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }

                    SoftGlassCircleButton(
                        onClick = onEnterPhotoMode,
                        accentColor = BosphorusCyan,
                        modifier = Modifier.testTag("photo_mode_button")
                    ) {
                        Icon(
                            imageVector = Icons.Default.PhotoCamera,
                            contentDescription = s.btnPhotoMode,
                            tint = BosphorusCyan
                        )
                    }

                    SoftGlassCircleButton(
                        onClick = onOpenCarSwitcher,
                        accentColor = SodiumAmber,
                        modifier = Modifier.testTag("hud_car_switch_button")
                    ) {
                        Icon(
                            imageVector = Icons.Default.DirectionsCar,
                            contentDescription = s.btnSwitchCar,
                            tint = SodiumAmber
                        )
                    }

                    SoftGlassCircleButton(
                        onClick = onPause,
                        accentColor = GlassBorderLight,
                        modifier = Modifier.testTag("pause_button")
                    ) {
                        Icon(
                            imageVector = Icons.Default.Pause,
                            contentDescription = s.labelPaused,
                            tint = InkPrimary
                        )
                    }
                }

                // HUD Ses & Radyo Kontrolü: Ses Mikseri + İstasyon Hapı + Radyo Güç Butonu
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    val isMuted = progress.audio.masterMuted
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .size(48.dp)
                            .softGlassSurface(
                                cornerRadius = 24.dp,
                                accentColor = if (isMuted) SirenCrimson else BosphorusCyan,
                                accentAlpha = if (showSoundPopover || isMuted) 0.72f else 0.45f,
                                surfaceAlpha = 0.84f,
                                elevation = 5.dp,
                                pressed = showSoundPopover
                            )
                            .clip(CircleShape)
                            .clickable { showSoundPopover = !showSoundPopover }
                            .testTag("sound_panel_button")
                    ) {
                        Icon(
                            imageVector = if (isMuted) Icons.AutoMirrored.Filled.VolumeOff else Icons.AutoMirrored.Filled.VolumeUp,
                            contentDescription = s.soundControlTitle,
                            tint = if (isMuted) SirenCrimson else BosphorusCyan,
                            modifier = Modifier.size(21.dp)
                        )
                    }

                    val shortStation = when {
                        !telemetry.radioOn -> s.radioOffShort
                        telemetry.radioStation.contains("TÜRKÜ", ignoreCase = true) -> "TÜRKÜ RADYO"
                        telemetry.radioStation.contains("POP", ignoreCase = true) -> "TÜRKÇE POP"
                        else -> "ARABESK FM"
                    }
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .defaultMinSize(minWidth = 48.dp, minHeight = 48.dp)
                            .softGlassSurface(
                                cornerRadius = 20.dp,
                                accentColor = if (telemetry.radioOn) SodiumAmber else InkMuted,
                                accentAlpha = if (telemetry.radioOn) 0.60f else 0.20f,
                                surfaceAlpha = if (telemetry.radioOn) 0.84f else 0.72f,
                                elevation = 5.dp,
                                pressed = !telemetry.radioOn
                            )
                            .clip(RoundedCornerShape(20.dp))
                            .clickable(onClick = onSwitchStation)
                            .testTag("radio_switch_button")
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Radio,
                                contentDescription = s.descSwitchRadio,
                                tint = if (telemetry.radioOn) SodiumAmber else InkMuted,
                                modifier = Modifier.size(16.dp)
                            )
                            Text(
                                text = shortStation,
                                style = MaterialTheme.typography.labelSmall,
                                color = if (telemetry.radioOn) InkPrimary else InkMuted,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                softWrap = false
                            )
                            if (telemetry.radioOn && liveRadioActive) {
                                Box(
                                    modifier = Modifier
                                        .size(7.dp)
                                        .clip(CircleShape)
                                        .background(EmeraldSuccess)
                                )
                            }
                            Icon(
                                imageVector = Icons.Default.SkipNext,
                                contentDescription = null,
                                tint = if (telemetry.radioOn) BosphorusCyan else InkMuted,
                                modifier = Modifier.size(14.dp)
                            )
                        }
                    }

                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .size(48.dp)
                            .softGlassSurface(
                                cornerRadius = 24.dp,
                                accentColor = if (telemetry.radioOn) SirenCrimson else EmeraldSuccess,
                                accentAlpha = 0.55f,
                                surfaceAlpha = 0.84f,
                                elevation = 5.dp,
                                pressed = !telemetry.radioOn
                            )
                            .clip(CircleShape)
                            .clickable(onClick = onToggleRadio)
                            .testTag("radio_toggle_button")
                    ) {
                        Icon(
                            imageVector = Icons.Default.PowerSettingsNew,
                            contentDescription = if (telemetry.radioOn) s.descRadioOff else s.descRadioOn,
                            tint = if (telemetry.radioOn) SirenCrimson else EmeraldSuccess,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                }
                val showTacticPill = telemetry.wanted >= 2 &&
                    telemetry.pursuitTactic != "patrol" &&
                    telemetry.gameMode != "freeroam" &&
                    telemetry.gameMode != "drift"
                AnimatedVisibility(
                    visible = showTacticPill,
                    enter = fadeIn() + expandVertically(expandFrom = Alignment.Top),
                    exit = fadeOut() + shrinkVertically(shrinkTowards = Alignment.Top)
                ) {
                    val tacticLabel = when (telemetry.pursuitTactic) {
                        "encircle" -> s.tacticEncircle
                        "ambush" -> s.tacticAmbush
                        "pincer" -> s.tacticPincer
                        else -> ""
                    }
                    val styleLabel = when (telemetry.pursuitStyle) {
                        "drifter" -> s.styleDrifter
                        "speedster" -> s.styleSpeedster
                        "evader" -> s.styleEvader
                        "brawler" -> s.styleBrawler
                        else -> ""
                    }
                    val tacticTint = when {
                        progress.colorblindSafe -> SodiumAmber
                        telemetry.pursuitTactic == "pincer" -> SirenCrimson
                        telemetry.pursuitTactic == "ambush" -> SodiumAmber
                        else -> PoliceCobalt
                    }
                    Row(
                        modifier = Modifier
                            .softGlassSurface(
                                cornerRadius = 12.dp,
                                accentColor = tacticTint,
                                accentAlpha = if (blink) 0.72f else 0.36f,
                                surfaceAlpha = 0.84f,
                                elevation = 4.dp
                            )
                            .padding(horizontal = 9.dp, vertical = 4.dp)
                            .testTag("pursuit_tactic_pill"),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.GpsFixed,
                            contentDescription = null,
                            tint = tacticTint,
                            modifier = Modifier.size(12.dp)
                        )
                        Text(
                            text = if (styleLabel.isNotEmpty()) "$tacticLabel • $styleLabel" else tacticLabel,
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = tacticTint,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }
            }
        }

        // Top-Right Quick Sound Mixer Popover (Mute/Unmute + Master Volume Slider)
        AnimatedVisibility(
            visible = showSoundPopover,
            enter = fadeIn() + expandVertically(expandFrom = Alignment.Top),
            exit = fadeOut() + shrinkVertically(shrinkTowards = Alignment.Top),
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(top = if (isLandscape) 104.dp else 112.dp)
                .widthIn(min = 216.dp, max = 256.dp)
        ) {
            val isMuted = progress.audio.masterMuted
            val volPct = (progress.audio.masterVol * 100f).toInt().coerceIn(0, 100)
            Column(
                modifier = Modifier
                    .softGlassSurface(
                        cornerRadius = 18.dp,
                        accentColor = if (isMuted) SirenCrimson else BosphorusCyan,
                        accentAlpha = 0.55f,
                        surfaceAlpha = 0.94f,
                        elevation = 8.dp
                    )
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = s.soundControlTitle,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = InkPrimary
                    )
                    IconButton(
                        onClick = { showSoundPopover = false },
                        modifier = Modifier
                            .size(48.dp)
                            .testTag("sound_popover_close_button")
                    ) {
                        Icon(
                            imageVector = Icons.Default.Close,
                            contentDescription = null,
                            tint = InkSecondary,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }

                Button(
                    onClick = onToggleMasterMute,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (isMuted) EmeraldSuccess else SirenCrimson,
                        contentColor = MidnightNavy
                    ),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .defaultMinSize(minHeight = 48.dp)
                        .testTag("sound_mute_button")
                ) {
                    Icon(
                        imageVector = if (isMuted) Icons.AutoMirrored.Filled.VolumeUp else Icons.AutoMirrored.Filled.VolumeOff,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(Modifier.width(6.dp))
                    Text(
                        text = if (isMuted) s.btnUnmuteAll else s.btnMuteAll,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.ExtraBold,
                        maxLines = 1,
                        softWrap = false
                    )
                }

                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = s.labelMasterVol,
                            style = MaterialTheme.typography.labelSmall,
                            color = InkSecondary
                        )
                        Text(
                            text = "%$volPct",
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = if (isMuted) SirenCrimson else BosphorusCyan
                        )
                    }
                    Slider(
                        value = progress.audio.masterVol.coerceIn(0f, 1f),
                        onValueChange = onSetMasterVolume,
                        valueRange = 0f..1f,
                        enabled = !isMuted,
                        colors = SliderDefaults.colors(
                            thumbColor = BosphorusCyan,
                            activeTrackColor = BosphorusCyan
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("sound_master_slider")
                    )
                }
            }
        }

        // Race Start Countdown Banner (3 - 2 - 1 - GAZLA!)
        AnimatedVisibility(
            visible = telemetry.countdownLabel.isNotBlank(),
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier
                .align(Alignment.TopCenter)
                .padding(top = if (isLandscape) 64.dp else 172.dp)
        ) {
            val isGo = telemetry.countdownLabel.isNotBlank() && !telemetry.countdownLabel.all { it.isDigit() }
            val accent = if (isGo) EmeraldSuccess else SodiumAmber
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier
                    .softGlassSurface(
                        cornerRadius = 22.dp,
                        accentColor = accent,
                        accentAlpha = 0.85f,
                        surfaceAlpha = 0.90f,
                        elevation = 8.dp
                    )
                    .padding(horizontal = 24.dp, vertical = 10.dp)
                    .testTag("race_countdown_banner")
            ) {
                Text(
                    text = if (isGo) s.countdownGoWord else telemetry.countdownLabel,
                    style = if (isGo) MaterialTheme.typography.headlineMedium else MaterialTheme.typography.displaySmall,
                    fontWeight = FontWeight.ExtraBold,
                    color = accent,
                    maxLines = 1,
                    softWrap = false
                )
                if (!isGo) {
                    Text(
                        text = s.countdownPrepTip,
                        style = MaterialTheme.typography.labelSmall,
                        color = InkPrimary,
                        maxLines = 1,
                        softWrap = false
                    )
                }
            }
        }

        // Dynamic Subtitle Banner (positioned cleanly below Top Bar + Mission Card)
        AnimatedVisibility(
            visible = progress.audio.subtitles && telemetry.subtitle.isNotBlank(),
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier
                .align(Alignment.TopCenter)
                .padding(top = if (isLandscape) 60.dp else if (isCompactWidth) 162.dp else 148.dp)
                .widthIn(max = if (isCompactWidth) 310.dp else if (isLandscape) 260.dp else 440.dp)
        ) {
            Box(
                modifier = Modifier
                    .softGlassSurface(
                        cornerRadius = 20.dp,
                        accentColor = BosphorusCyan,
                        accentAlpha = 0.45f,
                        surfaceAlpha = 0.88f,
                        elevation = 5.dp
                    )
                    .padding(horizontal = 14.dp, vertical = 7.dp)
            ) {
                Text(
                    text = telemetry.subtitle,
                    style = MaterialTheme.typography.bodyMedium,
                    color = InkPrimary,
                    textAlign = TextAlign.Center,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }

        // Pin-Down (YAKALANIYORSUN!) Alert
        AnimatedVisibility(
            visible = telemetry.pinDown > 0.08f,
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier
                .align(Alignment.Center)
                .padding(top = 64.dp)
        ) {
            val isTrafficStop = telemetry.wanted <= 1
            Surface(
                color = (if (isTrafficStop) SodiumAmber else SirenCrimson).copy(alpha = 0.92f),
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(2.dp, Color.White)
            ) {
                Column(
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = if (isTrafficStop) s.labelTrafficStop else s.labelPinDown,
                        style = MaterialTheme.typography.labelLarge,
                        color = if (isTrafficStop) MidnightNavy else Color.White,
                        maxLines = 1,
                        softWrap = false
                    )
                    LinearProgressIndicator(
                        progress = { telemetry.pinDown },
                        color = Color.White,
                        trackColor = MidnightNavy.copy(alpha = 0.5f),
                        modifier = Modifier
                            .padding(top = 4.dp)
                            .width(140.dp)
                            .height(6.dp)
                            .clip(RoundedCornerShape(3.dp))
                    )
                }
            }
        }

        // Police Megaphone Banner (stacked cleanly below subtitle so bottom speedometer, damage pill & radar stay unobstructed)
        val hasTopSub = progress.audio.subtitles && telemetry.subtitle.isNotBlank()
        AnimatedVisibility(
            visible = progress.audio.subtitles && telemetry.megaphoneText.isNotBlank(),
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier
                .align(Alignment.TopCenter)
                .padding(
                    top = if (isLandscape) {
                        if (hasTopSub) 108.dp else 60.dp
                    } else if (hasTopSub) {
                        if (isCompactWidth) 216.dp else 200.dp
                    } else {
                        if (isCompactWidth) 162.dp else 148.dp
                    }
                )
                .widthIn(max = if (isCompactWidth) 310.dp else if (isLandscape) 260.dp else 440.dp)
                .testTag("megaphone_subtitle_banner")
        ) {
            Row(
                modifier = Modifier
                    .softGlassSurface(
                        cornerRadius = 16.dp,
                        accentColor = if (blink) SirenCrimson else PoliceCobalt,
                        accentAlpha = 0.72f,
                        surfaceAlpha = 0.90f,
                        elevation = 6.dp
                    )
                    .padding(horizontal = 14.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Icon(
                    imageVector = Icons.Default.Campaign,
                    contentDescription = s.descPoliceMegaphone,
                    tint = if (blink) SirenCrimson else SodiumAmber,
                    modifier = Modifier.size(20.dp)
                )
                Text(
                    text = telemetry.megaphoneText,
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = InkPrimary,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }

        // Bottom Bar: Classic Controls (< > + GAZ [2x=R] + FREN/R + NOS) OR Single/Hybrid HUD
        val rotPull = kotlin.math.abs(telemetry.steeringPull) >= 0.04f
        val hasAlertDamage = telemetry.engineFire || telemetry.wheelsLost > 0 || telemetry.flatTire || telemetry.damagePct >= 15 || telemetry.glassBroken
        val rawSurfLabel = when {
            telemetry.engineFire -> s.dmgEngineFire
            telemetry.wheelsLost > 0 -> s.dmgWheelsLost(telemetry.wheelsLost)
            telemetry.flatTire -> s.dmgFlatTire
            telemetry.damagePct >= 15 || telemetry.glassBroken -> buildString {
                if (telemetry.glassBroken) append("${s.dmgGlassBroken} • ")
                append(s.dmgDamagePct(telemetry.damagePct))
                if (rotPull) append(" • ${s.dmgAlignmentBroken}")
            }
            telemetry.surface == "cobblestone" -> s.surfCobble
            telemetry.surface == "wet" -> s.surfWet
            telemetry.surface == "snow" -> s.surfSnow
            else -> s.surfAsphalt
        }
        val surfLabel = if (progress.colorblindSafe && hasAlertDamage) "[!] $rawSurfLabel" else rawSurfLabel

        // Keep steering & pedals anchored to canonical Left=Steer, Right=Pedals even in Arabic RTL UI!
        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .align(Alignment.BottomCenter)
            ) {
        if (progress.calibration.controlMode == "classic") {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
            ) {
                // Bottom-Left Deck: Rear-View + Surface/Damage Pill -> < & >
                Column(
                    modifier = Modifier.align(Alignment.BottomStart),
                    horizontalAlignment = Alignment.Start,
                    verticalArrangement = Arrangement.spacedBy(if (isLandscape) 6.dp else 8.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        HoldActionButton(
                            onHoldChange = onRearViewChange,
                            modifier = Modifier
                                .defaultMinSize(minWidth = 48.dp, minHeight = 48.dp)
                                .height(48.dp)
                                .testTag("rear_view_button")
                        ) { pressed ->
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp),
                                modifier = Modifier
                                    .softGlassSurface(
                                        cornerRadius = 18.dp,
                                        accentColor = if (pressed) SodiumAmber else BosphorusCyan,
                                        accentAlpha = if (pressed) 0.88f else 0.40f,
                                        surfaceAlpha = if (pressed) 0.92f else 0.78f,
                                        elevation = if (pressed) 2.dp else 5.dp,
                                        pressed = pressed
                                    )
                                    .padding(horizontal = 10.dp, vertical = 8.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Visibility,
                                    contentDescription = s.btnRearView,
                                    tint = if (pressed) SodiumAmber else InkPrimary,
                                    modifier = Modifier.size(16.dp)
                                )
                                Text(
                                    text = s.btnRearView,
                                    style = MaterialTheme.typography.labelSmall,
                                    fontSize = 9.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (pressed) SodiumAmber else InkPrimary,
                                    maxLines = 1,
                                    softWrap = false
                                )
                            }
                        }

                        Box(
                            modifier = Modifier
                                .softGlassSurface(
                                    cornerRadius = 11.dp,
                                    accentColor = BosphorusCyan,
                                    accentAlpha = 0.25f,
                                    surfaceAlpha = 0.78f,
                                    elevation = 4.dp
                                )
                                .padding(horizontal = 9.dp, vertical = 4.dp)
                        ) {
                            Text(
                                text = surfLabel,
                                style = MaterialTheme.typography.labelSmall,
                                color = when {
                                    telemetry.engineFire || telemetry.wheelsLost > 0 || telemetry.flatTire -> SirenCrimson
                                    telemetry.damagePct >= 45 -> SirenCrimson
                                    telemetry.damagePct >= 15 || telemetry.glassBroken -> SodiumAmber
                                    else -> InkSecondary
                                },
                                maxLines = 1,
                                softWrap = false,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(if (isLandscape) 8.dp else 10.dp)) {
                        HoldActionButton(
                            onHoldChange = { cLeft = it },
                            modifier = Modifier
                                .size(if (isLandscape) 56.dp else 64.dp)
                                .testTag("classic_left_button")
                        ) { pressed ->
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .fillMaxSize()
                                    .softGlassSurface(
                                        cornerRadius = 32.dp,
                                        accentColor = BosphorusCyan,
                                        accentAlpha = if (pressed) 0.90f else 0.45f,
                                        surfaceAlpha = if (pressed) 0.92f else 0.78f,
                                        elevation = if (pressed) 2.dp else 6.dp,
                                        pressed = pressed
                                    )
                            ) {
                                Icon(
                                    imageVector = Icons.Default.ChevronLeft,
                                    contentDescription = s.descSteerLeft,
                                    tint = if (pressed) BosphorusCyan else Color.White,
                                    modifier = Modifier.size(32.dp)
                                )
                            }
                        }
                        HoldActionButton(
                            onHoldChange = { cRight = it },
                            modifier = Modifier
                                .size(if (isLandscape) 56.dp else 64.dp)
                                .testTag("classic_right_button")
                        ) { pressed ->
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .fillMaxSize()
                                    .softGlassSurface(
                                        cornerRadius = 32.dp,
                                        accentColor = BosphorusCyan,
                                        accentAlpha = if (pressed) 0.90f else 0.45f,
                                        surfaceAlpha = if (pressed) 0.92f else 0.78f,
                                        elevation = if (pressed) 2.dp else 6.dp,
                                        pressed = pressed
                                    )
                            ) {
                                Icon(
                                    imageVector = Icons.Default.ChevronRight,
                                    contentDescription = s.descSteerRight,
                                    tint = if (pressed) BosphorusCyan else Color.White,
                                    modifier = Modifier.size(32.dp)
                                )
                            }
                        }
                    }
                }

                // Non-Overlapping Center Soft-Glass Speedometer + Automatic Gear + Curved NOS Bar + Drift Gauge + Manual Shift Paddles
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .padding(bottom = if (isCompactWidth) 80.dp else 2.dp)
                ) {
                    if (abs(telemetry.driftAngleDeg) >= 8) {
                        DriftAngleGaugePill(
                            angleDeg = telemetry.driftAngleDeg,
                            label = s.labelDriftAngle
                        )
                    }
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        if (progress.calibration.transmissionMode == "manual") {
                            ManualShiftPaddle(
                                text = "−",
                                contentDesc = s.descShiftDown,
                                testTag = "shift_down_button",
                                onClick = {
                                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                    onShiftDown()
                                }
                            )
                        }
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .size(width = if (isLandscape) 148.dp else 142.dp, height = if (isLandscape) 60.dp else 66.dp)
                                .softGlassSurface(
                                    cornerRadius = 20.dp,
                                    accentColor = if (telemetry.nosActive) BosphorusCyan else GlassBorderLight,
                                    accentAlpha = if (telemetry.nosActive) 0.65f else 0.22f,
                                    surfaceAlpha = 0.78f,
                                    elevation = 6.dp
                                )
                                .testTag("hud_speedometer")
                        ) {
                            val nosFraction = (telemetry.nos / 100f).coerceIn(0f, 1f)
                            Canvas(modifier = Modifier.fillMaxSize()) {
                                val strokeW = 6.5.dp.toPx()
                                drawArc(
                                    color = ElevatedCard.copy(alpha = 0.85f),
                                    startAngle = 195f,
                                    sweepAngle = 150f,
                                    useCenter = false,
                                    topLeft = Offset(12f, 8f),
                                    size = Size(size.width - 24f, size.height * 1.4f),
                                    style = Stroke(width = strokeW, cap = StrokeCap.Round)
                                )
                                drawArc(
                                    brush = Brush.horizontalGradient(listOf(BosphorusCyan, SodiumAmber)),
                                    startAngle = 195f,
                                    sweepAngle = 150f * nosFraction,
                                    useCenter = false,
                                    topLeft = Offset(12f, 8f),
                                    size = Size(size.width - 24f, size.height * 1.4f),
                                    style = Stroke(width = strokeW, cap = StrokeCap.Round)
                                )
                            }
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier.padding(top = 10.dp)
                            ) {
                                Text(
                                    text = "${telemetry.speedKmh}",
                                    style = MaterialTheme.typography.headlineSmall,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = if (telemetry.nosActive) BosphorusCyan else InkPrimary,
                                    maxLines = 1,
                                    softWrap = false
                                )
                                Text(
                                    text = "${s.speedUnit} • ${telemetry.gear} • NOS ${telemetry.nos}%",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (telemetry.gear == "R") SodiumAmber else if (telemetry.nosActive) BosphorusCyan else InkSecondary,
                                    fontSize = 9.sp,
                                    maxLines = 1,
                                    softWrap = false
                                )
                            }
                        }
                        if (progress.calibration.transmissionMode == "manual") {
                            ManualShiftPaddle(
                                text = "+",
                                contentDesc = s.descShiftUp,
                                testTag = "shift_up_button",
                                onClick = {
                                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                    onShiftUp()
                                }
                            )
                        }
                    }
                }

                // Bottom-Right Deck: [SELLEKTÖR] + [NOS] -> FREN/R + GAZ (Double-Tap = Geri Vites!)
                Column(
                    modifier = Modifier.align(Alignment.BottomEnd),
                    horizontalAlignment = Alignment.End,
                    verticalArrangement = Arrangement.spacedBy(if (isLandscape) 6.dp else 8.dp)
                ) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(if (isLandscape) 6.dp else 8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .size(if (isLandscape) 48.dp else 50.dp)
                                .softGlassSurface(
                                    cornerRadius = 25.dp,
                                    accentColor = SodiumAmber,
                                    accentAlpha = 0.55f,
                                    surfaceAlpha = 0.82f,
                                    elevation = 6.dp
                                )
                                .clip(CircleShape)
                                .clickable {
                                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                    onFlashHeadlights()
                                }
                                .testTag("highbeam_flash_button")
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Highlight,
                                    contentDescription = s.btnHighBeam,
                                    tint = SodiumAmber,
                                    modifier = Modifier.size(16.dp)
                                )
                                Text(
                                    text = s.btnHighBeam,
                                    style = MaterialTheme.typography.labelSmall,
                                    fontSize = 8.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = InkPrimary,
                                    maxLines = 1,
                                    softWrap = false
                                )
                            }
                        }

                        HoldActionButton(
                            onHoldChange = { cNos = it },
                            modifier = Modifier
                                .size(if (isLandscape) 48.dp else 50.dp)
                                .testTag("classic_nos_button")
                        ) { pressed ->
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .fillMaxSize()
                                    .softGlassSurface(
                                        cornerRadius = 25.dp,
                                        accentColor = BosphorusCyan,
                                        accentAlpha = if (pressed || telemetry.nosActive) 0.90f else 0.50f,
                                        surfaceAlpha = if (pressed || telemetry.nosActive) 0.94f else 0.80f,
                                        elevation = if (pressed) 2.dp else 6.dp,
                                        pressed = pressed
                                    )
                            ) {
                                Text(
                                    text = "NOS",
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = if (pressed || telemetry.nosActive) BosphorusCyan else InkPrimary,
                                    maxLines = 1,
                                    softWrap = false
                                )
                            }
                        }
                    }

                    Row(
                        horizontalArrangement = Arrangement.spacedBy(if (isLandscape) 8.dp else 10.dp),
                        verticalAlignment = Alignment.Bottom
                    ) {
                        HoldActionButton(
                            onHoldChange = { cBrake = it },
                            modifier = Modifier
                                .size(if (isLandscape) 52.dp else 58.dp)
                                .testTag("classic_brake_button")
                        ) { pressed ->
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .fillMaxSize()
                                    .softGlassSurface(
                                        cornerRadius = 29.dp,
                                        accentColor = SirenCrimson,
                                        accentAlpha = if (pressed) 0.92f else 0.55f,
                                        surfaceAlpha = if (pressed) 0.92f else 0.80f,
                                        elevation = if (pressed) 2.dp else 6.dp,
                                        pressed = pressed
                                    )
                            ) {
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.Center
                                ) {
                                    Text(
                                        text = s.pedalBrake,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = Color.White,
                                        fontSize = 9.sp,
                                        maxLines = 1,
                                        softWrap = false
                                    )
                                    Text(
                                        text = "R",
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = if (pressed) Color.White else SodiumAmber,
                                        fontSize = 9.sp,
                                        maxLines = 1,
                                        softWrap = false
                                    )
                                }
                            }
                        }

                        HoldActionButton(
                            onHoldChange = { down -> cGas = down },
                            modifier = Modifier
                                .size(if (isLandscape) 62.dp else 70.dp)
                                .testTag("classic_gas_button")
                        ) { pressed ->
                            val accent = EmeraldSuccess
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .fillMaxSize()
                                    .softGlassSurface(
                                        cornerRadius = 35.dp,
                                        accentColor = accent,
                                        accentAlpha = if (pressed) 0.95f else 0.58f,
                                        surfaceAlpha = if (pressed) 0.94f else 0.82f,
                                        elevation = if (pressed) 2.dp else 7.dp,
                                        pressed = pressed
                                    )
                            ) {
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.Center
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.KeyboardArrowUp,
                                        contentDescription = s.pedalGas,
                                        tint = accent,
                                        modifier = Modifier.size(24.dp)
                                    )
                                    Text(
                                        text = s.pedalGas,
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = Color.White,
                                        maxLines = 1,
                                        softWrap = false
                                    )
                                }
                            }
                        }
                    }
                }
            }
        } else {
            Row(
                modifier = Modifier
                    .fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Bottom
            ) {
                Column(
                    horizontalAlignment = Alignment.Start,
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    HoldActionButton(
                        onHoldChange = onRearViewChange,
                        modifier = Modifier
                            .defaultMinSize(minWidth = 48.dp, minHeight = 48.dp)
                            .height(48.dp)
                            .testTag("rear_view_button")
                    ) { pressed ->
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                            modifier = Modifier
                                .softGlassSurface(
                                    cornerRadius = 18.dp,
                                    accentColor = if (pressed) SodiumAmber else BosphorusCyan,
                                    accentAlpha = if (pressed) 0.88f else 0.40f,
                                    surfaceAlpha = if (pressed) 0.92f else 0.78f,
                                    elevation = if (pressed) 2.dp else 5.dp,
                                    pressed = pressed
                                )
                                .padding(horizontal = 10.dp, vertical = 8.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Visibility,
                                contentDescription = s.btnRearView,
                                tint = if (pressed) SodiumAmber else InkPrimary,
                                modifier = Modifier.size(16.dp)
                            )
                            Text(
                                text = s.btnRearView,
                                style = MaterialTheme.typography.labelSmall,
                                fontSize = 9.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (pressed) SodiumAmber else InkPrimary,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }
                    Box(
                        modifier = Modifier
                            .softGlassSurface(
                                cornerRadius = 12.dp,
                                accentColor = BosphorusCyan,
                                accentAlpha = 0.25f,
                                surfaceAlpha = 0.78f,
                                elevation = 4.dp
                            )
                            .padding(horizontal = 10.dp, vertical = 6.dp)
                    ) {
                        Text(
                            text = surfLabel,
                            style = MaterialTheme.typography.labelSmall,
                            color = when {
                                telemetry.engineFire || telemetry.wheelsLost > 0 || telemetry.flatTire -> SirenCrimson
                                telemetry.damagePct >= 45 -> SirenCrimson
                                telemetry.damagePct >= 15 || telemetry.glassBroken -> SodiumAmber
                                else -> InkSecondary
                            },
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }

                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    if (abs(telemetry.driftAngleDeg) >= 8) {
                        DriftAngleGaugePill(
                            angleDeg = telemetry.driftAngleDeg,
                            label = s.labelDriftAngle
                        )
                    }
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        if (progress.calibration.transmissionMode == "manual") {
                            ManualShiftPaddle(
                                text = "−",
                                contentDesc = s.descShiftDown,
                                testTag = "shift_down_button",
                                onClick = {
                                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                    onShiftDown()
                                }
                            )
                        }
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .size(width = 168.dp, height = 74.dp)
                                .softGlassSurface(
                                    cornerRadius = 22.dp,
                                    accentColor = if (telemetry.nosActive) BosphorusCyan else GlassBorderLight,
                                    accentAlpha = if (telemetry.nosActive) 0.65f else 0.24f,
                                    surfaceAlpha = 0.78f,
                                    elevation = 6.dp
                                )
                                .testTag("hud_speedometer")
                        ) {
                            val nosFraction = (telemetry.nos / 100f).coerceIn(0f, 1f)
                            Canvas(modifier = Modifier.fillMaxSize()) {
                                val strokeW = 7.dp.toPx()
                                drawArc(
                                    color = ElevatedCard.copy(alpha = 0.85f),
                                    startAngle = 195f,
                                    sweepAngle = 150f,
                                    useCenter = false,
                                    topLeft = Offset(14f, 10f),
                                    size = Size(size.width - 28f, size.height * 1.4f),
                                    style = Stroke(width = strokeW, cap = StrokeCap.Round)
                                )
                                drawArc(
                                    brush = Brush.horizontalGradient(listOf(BosphorusCyan, SodiumAmber)),
                                    startAngle = 195f,
                                    sweepAngle = 150f * nosFraction,
                                    useCenter = false,
                                    topLeft = Offset(14f, 10f),
                                    size = Size(size.width - 28f, size.height * 1.4f),
                                    style = Stroke(width = strokeW, cap = StrokeCap.Round)
                                )
                            }
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier.padding(top = 12.dp)
                            ) {
                                Text(
                                    text = "${telemetry.speedKmh}",
                                    style = MaterialTheme.typography.headlineMedium,
                                    color = if (telemetry.nosActive) BosphorusCyan else InkPrimary,
                                    maxLines = 1,
                                    softWrap = false
                                )
                                Text(
                                    text = "${s.speedUnit} • ${telemetry.gear} • NOS ${telemetry.nos}%",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (telemetry.gear == "R") SodiumAmber else if (telemetry.nosActive) BosphorusCyan else InkSecondary,
                                    fontSize = 10.sp,
                                    maxLines = 1,
                                    softWrap = false
                                )
                            }
                        }
                        if (progress.calibration.transmissionMode == "manual") {
                            ManualShiftPaddle(
                                text = "+",
                                contentDesc = s.descShiftUp,
                                testTag = "shift_up_button",
                                onClick = {
                                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                    onShiftUp()
                                }
                            )
                        }
                    }
                }

                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .size(50.dp)
                            .softGlassSurface(
                                cornerRadius = 25.dp,
                                accentColor = SodiumAmber,
                                accentAlpha = 0.55f,
                                surfaceAlpha = 0.84f,
                                elevation = 6.dp
                            )
                            .clip(CircleShape)
                            .clickable {
                                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                onFlashHeadlights()
                            }
                            .testTag("highbeam_flash_button")
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Icon(
                                imageVector = Icons.Default.Highlight,
                                contentDescription = s.btnHighBeam,
                                tint = SodiumAmber,
                                modifier = Modifier.size(16.dp)
                            )
                            Text(
                                text = s.btnHighBeam,
                                style = MaterialTheme.typography.labelSmall,
                                fontSize = 8.sp,
                                fontWeight = FontWeight.Bold,
                                color = InkPrimary,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }

                    if (progress.calibration.controlMode == "hybrid") {
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .size(56.dp)
                                .softGlassSurface(
                                    cornerRadius = 28.dp,
                                    accentColor = BosphorusCyan,
                                    accentAlpha = 0.65f,
                                    surfaceAlpha = 0.86f,
                                    elevation = 6.dp
                                )
                                .clip(CircleShape)
                                .testTag("hybrid_nos_button")
                                .pointerInput(Unit) {
                                    detectTapGestures(
                                        onPress = {
                                            onHybridAction(false, true)
                                            tryAwaitRelease()
                                            onHybridAction(false, false)
                                        }
                                    )
                                }
                        ) {
                            Text("NOS", style = MaterialTheme.typography.labelSmall, color = BosphorusCyan, fontWeight = FontWeight.Bold, maxLines = 1, softWrap = false)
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
private fun HoldActionButton(
    modifier: Modifier = Modifier,
    onHoldChange: (Boolean) -> Unit,
    content: @Composable BoxScope.(Boolean) -> Unit
) {
    var pressed by remember { mutableStateOf(false) }
    val currentOnHold by rememberUpdatedState(onHoldChange)
    DisposableEffect(Unit) {
        onDispose {
            if (pressed) currentOnHold(false)
        }
    }
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier.pointerInput(Unit) {
            awaitPointerEventScope {
                var activePointerId: PointerId? = null
                while (true) {
                    val event = awaitPointerEvent()
                    val tracked = if (activePointerId != null) {
                        event.changes.firstOrNull { it.id == activePointerId }
                    } else {
                        null
                    }
                    val down = if (tracked != null) {
                        tracked.pressed
                    } else {
                        val next = event.changes.firstOrNull { it.pressed && !it.previousPressed }
                            ?: event.changes.firstOrNull { it.pressed }
                        if (next != null && event.type != PointerEventType.Exit) {
                            activePointerId = next.id
                            true
                        } else {
                            false
                        }
                    }
                    if (!down) {
                        activePointerId = null
                    }
                    event.changes.forEach { it.consume() }
                    if (down != pressed) {
                        pressed = down
                        currentOnHold(down)
                    }
                }
            }
        }
    ) {
        content(pressed)
    }
}

@Composable
fun PauseOverlay(
    language: String = "tr",
    onResume: () -> Unit,
    onSwitchCar: () -> Unit = {},
    onSettings: () -> Unit,
    onCalibration: () -> Unit,
    onMainMenu: () -> Unit
) {
    val s = AppStrings.of(language)
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MidnightNavy.copy(alpha = 0.72f))
            .windowInsetsPadding(WindowInsets.safeDrawing),
        contentAlignment = Alignment.Center
    ) {
        SoftGlassCard(
            cornerRadius = 24.dp,
            accentColor = BosphorusCyan,
            accentAlpha = 0.35f,
            surfaceAlpha = 0.92f,
            elevation = 12.dp,
            modifier = Modifier
                .padding(vertical = 10.dp)
                .widthIn(max = 400.dp)
                .fillMaxWidth(0.88f)
        ) {
            Column(
                modifier = Modifier
                    .verticalScroll(rememberScrollState())
                    .padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = s.labelPaused,
                    style = MaterialTheme.typography.headlineMedium,
                    color = InkPrimary,
                    maxLines = 1,
                    softWrap = false
                )
                Spacer(Modifier.height(4.dp))
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp)
                        .softGlassSurface(
                            cornerRadius = 15.dp,
                            accentColor = SodiumAmber,
                            accentAlpha = 0.85f,
                            surfaceAlpha = 0.96f,
                            elevation = 6.dp
                        )
                        .background(Brush.horizontalGradient(listOf(SodiumAmber, SodiumAmberSoft, SodiumAmber)), RoundedCornerShape(15.dp))
                        .clip(RoundedCornerShape(15.dp))
                        .clickable(onClick = onResume)
                        .testTag("resume_button")
                ) {
                    Text(
                        text = s.btnResume,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.ExtraBold,
                        color = MidnightNavy,
                        maxLines = 1,
                        softWrap = false
                    )
                }
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .softGlassSurface(
                            cornerRadius = 14.dp,
                            accentColor = SodiumAmber,
                            accentAlpha = 0.52f,
                            surfaceAlpha = 0.84f,
                            elevation = 5.dp
                        )
                        .clip(RoundedCornerShape(14.dp))
                        .clickable(onClick = onSwitchCar)
                        .testTag("pause_switch_car_button")
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.DirectionsCar,
                            contentDescription = s.btnSwitchCar,
                            tint = SodiumAmber,
                            modifier = Modifier.size(18.dp)
                        )
                        Text(
                            text = s.btnSwitchCar,
                            style = MaterialTheme.typography.labelLarge,
                            color = SodiumAmber,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .softGlassSurface(
                            cornerRadius = 14.dp,
                            accentColor = EmeraldSuccess,
                            accentAlpha = 0.50f,
                            surfaceAlpha = 0.84f,
                            elevation = 5.dp
                        )
                        .clip(RoundedCornerShape(14.dp))
                        .clickable(onClick = onSettings)
                        .testTag("pause_settings_button")
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Settings,
                            contentDescription = null,
                            tint = EmeraldSuccess,
                            modifier = Modifier.size(18.dp)
                        )
                        Text(
                            text = s.btnPauseSettings,
                            style = MaterialTheme.typography.labelLarge,
                            color = EmeraldSuccess,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .softGlassSurface(
                            cornerRadius = 14.dp,
                            accentColor = BosphorusCyan,
                            accentAlpha = 0.42f,
                            surfaceAlpha = 0.82f,
                            elevation = 5.dp
                        )
                        .clip(RoundedCornerShape(14.dp))
                        .clickable(onClick = onCalibration)
                        .testTag("pause_calibration_button")
                ) {
                    Text(
                        text = s.btnCalibration,
                        style = MaterialTheme.typography.labelLarge,
                        color = BosphorusCyan,
                        maxLines = 1,
                        softWrap = false
                    )
                }
                TextButton(
                    onClick = onMainMenu,
                    modifier = Modifier.fillMaxWidth().height(48.dp).testTag("pause_menu_button")
                ) {
                    Text(s.btnMainMenu, color = InkSecondary, maxLines = 1, softWrap = false)
                }
            }
        }
    }
}

@Composable
fun EndRunOverlay(
    isVictory: Boolean,
    language: String = "tr",
    telemetry: GameTelemetry,
    earnedCoins: Int,
    earnedStars: Int,
    onRetry: () -> Unit,
    onMainMenu: () -> Unit
) {
    val s = AppStrings.of(language)
    val accent = if (isVictory) EmeraldSuccess else SirenCrimson
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(
                        accent.copy(alpha = 0.25f),
                        MidnightNavy.copy(alpha = 0.88f)
                    )
                )
            )
            .windowInsetsPadding(WindowInsets.safeDrawing),
        contentAlignment = Alignment.Center
    ) {
        if (isVictory) {
            VictoryKonfettiCanvas(modifier = Modifier.fillMaxSize())
        }
        SoftGlassCard(
            cornerRadius = 24.dp,
            accentColor = accent,
            accentAlpha = 0.65f,
            surfaceAlpha = 0.92f,
            elevation = 12.dp,
            modifier = Modifier
                .padding(vertical = 10.dp)
                .widthIn(max = 420.dp)
                .fillMaxWidth(0.90f)
        ) {
            Column(
                modifier = Modifier
                    .verticalScroll(rememberScrollState())
                    .padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Icon(
                    imageVector = if (isVictory) Icons.Default.EmojiEvents else Icons.Default.LocalPolice,
                    contentDescription = null,
                    tint = if (isVictory) SodiumAmber else SirenCrimson,
                    modifier = Modifier.size(48.dp)
                )
                Text(
                    text = if (isVictory) s.labelVictory else s.labelBusted,
                    style = MaterialTheme.typography.headlineMedium,
                    color = accent,
                    maxLines = 1,
                    softWrap = false
                )

                if (isVictory && earnedStars > 0) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        for (st in 1..3) {
                            Icon(
                                imageVector = Icons.Default.Star,
                                contentDescription = null,
                                tint = if (st <= earnedStars) SodiumAmber else InkMuted.copy(alpha = 0.35f),
                                modifier = Modifier.size(32.dp)
                            )
                        }
                    }
                }

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .softGlassSurface(
                            cornerRadius = 16.dp,
                            accentColor = BosphorusCyan,
                            accentAlpha = 0.24f,
                            surfaceAlpha = 0.80f,
                            elevation = 4.dp
                        )
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    StatRow(s.statTotalScore, "${telemetry.score}")
                    StatRow(s.statEscapeTime, String.format("%02d:%02d", telemetry.elapsed / 60, telemetry.elapsed % 60))
                    StatRow(s.statBestDrift, "${telemetry.bestDrift} ${s.ptsSuffix}")
                    StatRow(s.statCopsWrecked, "${telemetry.copsWrecked}")
                    StatRow(s.statEarnedCoins, "+$earnedCoins ₺", highlight = true)
                }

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
                        .clickable(onClick = onRetry)
                        .testTag("retry_button")
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Refresh, contentDescription = null, tint = MidnightNavy)
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = s.btnRetry,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.ExtraBold,
                            color = MidnightNavy,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }

                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .softGlassSurface(
                            cornerRadius = 14.dp,
                            accentColor = GlassBorderLight,
                            accentAlpha = 0.30f,
                            surfaceAlpha = 0.80f,
                            elevation = 5.dp
                        )
                        .clip(RoundedCornerShape(14.dp))
                        .clickable(onClick = onMainMenu)
                        .testTag("end_menu_button")
                ) {
                    Text(
                        text = s.btnMainMenu,
                        style = MaterialTheme.typography.labelLarge,
                        color = InkPrimary,
                        maxLines = 1,
                        softWrap = false
                    )
                }
            }
        }
    }
}

@Composable
private fun VictoryKonfettiCanvas(modifier: Modifier = Modifier) {
    val particles = remember {
        val colors = listOf(SodiumAmber, BosphorusCyan, EmeraldSuccess, SirenCrimson, Color.White)
        List(44) { idx ->
            KonfettiPiece(
                xRatio = ((idx * 73 + 19) % 100) / 100f,
                startY = -((idx * 37) % 85) / 100f,
                speedY = 0.24f + ((idx * 29) % 35) / 100f,
                swayAmp = 14f + ((idx * 17) % 24),
                swayFreq = 2.0f + ((idx * 11) % 30) / 10f,
                sizeDp = 7f + ((idx * 13) % 7),
                rotSpeed = 120f + ((idx * 41) % 180),
                color = colors[idx % colors.size]
            )
        }
    }
    var elapsedSec by remember { mutableFloatStateOf(0f) }
    LaunchedEffect(Unit) {
        val startNanos = withFrameNanos { it }
        while (true) {
            withFrameNanos { now ->
                elapsedSec = (now - startNanos) / 1_000_000_000f
            }
        }
    }
    Canvas(modifier = modifier) {
        particles.forEachIndexed { idx, p ->
            val cycleY = ((p.startY + elapsedSec * p.speedY) % 1.25f)
            if (cycleY >= -0.05f) {
                val px = size.width * p.xRatio + kotlin.math.sin(elapsedSec * p.swayFreq + idx) * p.swayAmp
                val py = size.height * cycleY
                val rot = elapsedSec * p.rotSpeed + idx * 25f
                val pxSize = p.sizeDp.dp.toPx()
                withTransform({
                    translate(left = px, top = py)
                    rotate(degrees = rot, pivot = Offset.Zero)
                }) {
                    drawRect(
                        color = p.color.copy(alpha = 0.88f),
                        topLeft = Offset(-pxSize * 0.5f, -pxSize * 0.3f),
                        size = Size(pxSize, pxSize * 0.6f)
                    )
                }
            }
        }
    }
}

private data class KonfettiPiece(
    val xRatio: Float,
    val startY: Float,
    val speedY: Float,
    val swayAmp: Float,
    val swayFreq: Float,
    val sizeDp: Float,
    val rotSpeed: Float,
    val color: Color
)

@Composable
private fun StatRow(label: String, value: String, highlight: Boolean = false) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = InkSecondary)
        Text(
            value,
            style = MaterialTheme.typography.labelLarge,
            color = if (highlight) SodiumAmber else InkPrimary,
            maxLines = 1,
            softWrap = false
        )
    }
}

@Composable
fun QuickCarSwitcherDialog(
    progress: UserProgress,
    onSelectOrBuyCar: (TofasCar) -> Unit,
    onOpenGarage: (() -> Unit)? = null,
    onDismiss: () -> Unit
) {
    val s = AppStrings.of(progress.language)
    val totalStars = progress.chapterStars.values.sum()
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MidnightNavy.copy(alpha = 0.78f))
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
                onClick = onDismiss
            )
            .testTag("quick_car_switcher_dialog"),
        contentAlignment = Alignment.Center
    ) {
        SoftGlassCard(
            cornerRadius = 24.dp,
            accentColor = BosphorusCyan,
            accentAlpha = 0.45f,
            surfaceAlpha = 0.94f,
            elevation = 14.dp,
            modifier = Modifier
                .padding(horizontal = 16.dp, vertical = 14.dp)
                .widthIn(max = 460.dp)
                .fillMaxWidth()
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClick = {}
                )
        ) {
            Column(
                modifier = Modifier
                    .verticalScroll(rememberScrollState())
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                        Text(
                            text = s.carSwitcherTitle,
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.ExtraBold,
                            color = InkPrimary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = "${progress.coins} ₺ • $totalStars ★",
                            style = MaterialTheme.typography.labelSmall,
                            color = SodiumAmber,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                    IconButton(
                        onClick = onDismiss,
                        modifier = Modifier
                            .size(48.dp)
                            .testTag("car_switcher_close_button")
                    ) {
                        Icon(
                            imageVector = Icons.Default.Close,
                            contentDescription = s.btnCloseLabel,
                            tint = InkSecondary
                        )
                    }
                }

                GameCatalog.cars.forEach { car ->
                    val owned = progress.ownedCars.contains(car.id)
                    val selected = progress.custom.carId == car.id
                    val canUnlock = !owned && totalStars >= car.requiredStars && progress.coins >= car.price
                    val displayName = AppStrings.carName(car.id, car.name, progress.brandSafe, progress.language)
                    val displayNick = AppStrings.carNickname(car.id, car.nickname, progress.brandSafe, progress.language)

                    val accent = when {
                        selected -> EmeraldSuccess
                        owned -> BosphorusCyan
                        canUnlock -> SodiumAmber
                        else -> GlassBorderLight
                    }
                    val statusText = when {
                        selected -> s.selectedTag
                        owned -> s.selectTag
                        canUnlock || (totalStars >= car.requiredStars) -> s.buyTag(car.price)
                        else -> s.lockedTag(car.requiredStars, car.price, totalStars)
                    }

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .defaultMinSize(minHeight = 64.dp)
                            .softGlassSurface(
                                cornerRadius = 16.dp,
                                accentColor = accent,
                                accentAlpha = if (selected) 0.78f else 0.36f,
                                surfaceAlpha = if (selected) 0.90f else 0.76f,
                                elevation = if (selected) 7.dp else 4.dp
                            )
                            .clip(RoundedCornerShape(16.dp))
                            .clickable {
                                if (owned || canUnlock) {
                                    onSelectOrBuyCar(car)
                                    onDismiss()
                                }
                            }
                            .padding(horizontal = 14.dp, vertical = 10.dp)
                            .testTag("switch_car_option_${car.id}"),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            modifier = Modifier.weight(1f).padding(end = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Icon(
                                imageVector = if (selected) Icons.Default.CheckCircle else if (owned || canUnlock) Icons.Default.DirectionsCar else Icons.Default.Lock,
                                contentDescription = displayName,
                                tint = accent,
                                modifier = Modifier.size(22.dp)
                            )
                            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text(
                                    text = displayName,
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = InkPrimary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "$displayNick • ${s.statSpeed} ${(car.speedStat * 100).toInt()}% • ${s.statDrift} ${(car.driftStat * 100).toInt()}%",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = InkSecondary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }

                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .softGlassSurface(
                                    cornerRadius = 10.dp,
                                    accentColor = accent,
                                    accentAlpha = 0.50f,
                                    surfaceAlpha = 0.90f,
                                    elevation = 3.dp
                                )
                                .padding(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Text(
                                text = statusText,
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.ExtraBold,
                                color = accent,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }
                }

                if (onOpenGarage != null) {
                    Spacer(Modifier.height(2.dp))
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp)
                            .softGlassSurface(
                                cornerRadius = 14.dp,
                                accentColor = SodiumAmber,
                                accentAlpha = 0.55f,
                                surfaceAlpha = 0.86f,
                                elevation = 5.dp
                            )
                            .clip(RoundedCornerShape(14.dp))
                            .clickable {
                                onDismiss()
                                onOpenGarage()
                            }
                            .testTag("car_switcher_open_garage_button")
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Build,
                                contentDescription = null,
                                tint = SodiumAmber,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = s.btnOpenGarage,
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold,
                                color = SodiumAmber,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ManualShiftPaddle(
    text: String,
    contentDesc: String,
    testTag: String,
    onClick: () -> Unit
) {
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .size(48.dp)
            .softGlassSurface(
                cornerRadius = 14.dp,
                accentColor = SodiumAmber,
                accentAlpha = 0.65f,
                surfaceAlpha = 0.85f,
                elevation = 5.dp
            )
            .clip(RoundedCornerShape(14.dp))
            .clickable(onClick = onClick)
            .semantics { contentDescription = contentDesc }
            .testTag(testTag)
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.ExtraBold,
            color = SodiumAmber,
            maxLines = 1,
            softWrap = false
        )
    }
}

@Composable
private fun DriftAngleGaugePill(
    angleDeg: Int,
    label: String
) {
    val absAngle = abs(angleDeg).coerceIn(0, 75)
    val frac = (absAngle / 60f).coerceIn(0f, 1f)
    val gaugeColor = when {
        absAngle >= 45 -> SirenCrimson
        absAngle >= 24 -> SodiumAmber
        else -> BosphorusCyan
    }
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        modifier = Modifier
            .softGlassSurface(
                cornerRadius = 14.dp,
                accentColor = gaugeColor,
                accentAlpha = 0.65f,
                surfaceAlpha = 0.82f,
                elevation = 4.dp
            )
            .padding(horizontal = 10.dp, vertical = 4.dp)
            .testTag("drift_angle_gauge")
    ) {
        Canvas(modifier = Modifier.size(width = 40.dp, height = 20.dp)) {
            val strokeW = 3.5.dp.toPx()
            drawArc(
                color = ElevatedCard.copy(alpha = 0.8f),
                startAngle = 180f,
                sweepAngle = 180f,
                useCenter = false,
                topLeft = Offset(2f, 2f),
                size = Size(size.width - 4f, size.height * 1.75f),
                style = Stroke(width = strokeW, cap = StrokeCap.Round)
            )
            drawArc(
                color = gaugeColor,
                startAngle = 180f,
                sweepAngle = 180f * frac,
                useCenter = false,
                topLeft = Offset(2f, 2f),
                size = Size(size.width - 4f, size.height * 1.75f),
                style = Stroke(width = strokeW, cap = StrokeCap.Round)
            )
        }
        Text(
            text = "$label ${absAngle}°",
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.ExtraBold,
            color = gaugeColor,
            maxLines = 1,
            softWrap = false
        )
    }
}

@Composable
fun PhotoModeOverlay(
    language: String,
    activeFilter: String,
    onSetOptions: (preset: String?, filter: String?, brightness: Float?, vignette: Float?) -> Unit,
    onOrbitPhoto: (dx: Float, dy: Float, dDist: Float) -> Unit,
    onExit: () -> Unit
) {
    val s = AppStrings.of(language)
    var hideUi by remember { mutableStateOf(false) }
    var selectedPreset by remember { mutableStateOf("hero_low") }
    var brightness by remember { mutableFloatStateOf(1.0f) }
    var vignette by remember { mutableFloatStateOf(0.35f) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .pointerInput(Unit) {
                detectDragGestures { change, dragAmount ->
                    change.consume()
                    onOrbitPhoto(-dragAmount.x * 0.008f, dragAmount.y * 0.005f, 0f)
                }
            }
            .testTag("photo_mode_overlay")
    ) {
        if (hideUi) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .windowInsetsPadding(WindowInsets.safeDrawing)
                    .padding(14.dp)
            ) {
                SoftGlassCircleButton(
                    onClick = { hideUi = false },
                    accentColor = BosphorusCyan,
                    modifier = Modifier.testTag("photo_show_ui_button")
                ) {
                    Icon(
                        imageVector = Icons.Default.Visibility,
                        contentDescription = s.photoShowUi,
                        tint = BosphorusCyan
                    )
                }
            }
            return@Box
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 14.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier
                        .softGlassSurface(
                            cornerRadius = 18.dp,
                            accentColor = BosphorusCyan,
                            accentAlpha = 0.55f,
                            surfaceAlpha = 0.85f,
                            elevation = 5.dp
                        )
                        .padding(horizontal = 14.dp, vertical = 8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.PhotoCamera,
                        contentDescription = null,
                        tint = BosphorusCyan,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = s.photoModeTitle,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.ExtraBold,
                        color = InkPrimary,
                        maxLines = 1,
                        softWrap = false
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    SoftGlassCircleButton(
                        onClick = { onOrbitPhoto(0f, 0f, -0.8f) },
                        accentColor = GlassBorderLight,
                        modifier = Modifier.testTag("photo_zoom_in_button")
                    ) {
                        Icon(Icons.Default.ZoomIn, contentDescription = s.photoZoomIn, tint = InkPrimary)
                    }
                    SoftGlassCircleButton(
                        onClick = { onOrbitPhoto(0f, 0f, 0.8f) },
                        accentColor = GlassBorderLight,
                        modifier = Modifier.testTag("photo_zoom_out_button")
                    ) {
                        Icon(Icons.Default.ZoomOut, contentDescription = s.photoZoomOut, tint = InkPrimary)
                    }
                    SoftGlassCircleButton(
                        onClick = { hideUi = true },
                        accentColor = BosphorusCyan,
                        modifier = Modifier.testTag("photo_hide_ui_button")
                    ) {
                        Icon(Icons.Default.VisibilityOff, contentDescription = s.photoHideUi, tint = BosphorusCyan)
                    }
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .defaultMinSize(minWidth = 64.dp, minHeight = 48.dp)
                            .softGlassSurface(
                                cornerRadius = 18.dp,
                                accentColor = SodiumAmber,
                                accentAlpha = 0.70f,
                                surfaceAlpha = 0.90f,
                                elevation = 5.dp
                            )
                            .clip(RoundedCornerShape(18.dp))
                            .clickable(onClick = onExit)
                            .padding(horizontal = 14.dp)
                            .testTag("photo_exit_button")
                    ) {
                        Text(
                            text = s.photoExit,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.ExtraBold,
                            color = SodiumAmber,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 640.dp)
                    .align(Alignment.CenterHorizontally)
                    .softGlassSurface(
                        cornerRadius = 18.dp,
                        accentColor = BosphorusCyan,
                        accentAlpha = 0.35f,
                        surfaceAlpha = 0.84f,
                        elevation = 6.dp
                    )
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    GameCatalog.photoPresets.forEach { preset ->
                        val active = selectedPreset == preset
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .defaultMinSize(minHeight = 48.dp)
                                .softGlassSurface(
                                    cornerRadius = 12.dp,
                                    accentColor = if (active) SodiumAmber else GlassBorderLight,
                                    accentAlpha = if (active) 0.75f else 0.25f,
                                    surfaceAlpha = if (active) 0.90f else 0.65f,
                                    elevation = 3.dp
                                )
                                .clip(RoundedCornerShape(12.dp))
                                .clickable {
                                    selectedPreset = preset
                                    onSetOptions(preset, null, null, null)
                                }
                                .padding(horizontal = 12.dp)
                                .testTag("photo_preset_$preset")
                        ) {
                            Text(
                                text = s.photoPresetLabels[preset] ?: preset,
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = if (active) FontWeight.ExtraBold else FontWeight.SemiBold,
                                color = if (active) SodiumAmber else InkPrimary,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    GameCatalog.photoFilters.forEach { filter ->
                        val active = activeFilter == filter
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .defaultMinSize(minHeight = 48.dp)
                                .softGlassSurface(
                                    cornerRadius = 12.dp,
                                    accentColor = if (active) BosphorusCyan else GlassBorderLight,
                                    accentAlpha = if (active) 0.75f else 0.25f,
                                    surfaceAlpha = if (active) 0.90f else 0.65f,
                                    elevation = 3.dp
                                )
                                .clip(RoundedCornerShape(12.dp))
                                .clickable { onSetOptions(null, filter, null, null) }
                                .padding(horizontal = 12.dp)
                                .testTag("photo_filter_$filter")
                        ) {
                            Text(
                                text = s.photoFilterLabels[filter] ?: filter,
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = if (active) FontWeight.ExtraBold else FontWeight.SemiBold,
                                color = if (active) BosphorusCyan else InkPrimary,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "${s.photoBrightness} ${((brightness * 100).toInt())}%",
                            style = MaterialTheme.typography.labelSmall,
                            color = InkSecondary
                        )
                        Slider(
                            value = brightness,
                            onValueChange = { v ->
                                brightness = v
                                onSetOptions(null, null, v, null)
                            },
                            valueRange = 0.6f..1.5f,
                            modifier = Modifier.testTag("photo_brightness_slider")
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "${s.photoVignette} ${((vignette * 100).toInt())}%",
                            style = MaterialTheme.typography.labelSmall,
                            color = InkSecondary
                        )
                        Slider(
                            value = vignette,
                            onValueChange = { v ->
                                vignette = v
                                onSetOptions(null, null, null, v)
                            },
                            valueRange = 0.0f..0.85f,
                            modifier = Modifier.testTag("photo_vignette_slider")
                        )
                    }
                }
            }
        }
    }
}
