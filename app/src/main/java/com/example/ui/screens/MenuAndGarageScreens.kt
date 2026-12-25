package com.example.ui.screens

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.ai.AiSoundUiState
import com.example.data.DailyChallenges
import com.example.model.*
import com.example.ui.i18n.AppStrings
import com.example.ui.theme.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun MainMenuOverlay(
    progress: UserProgress,
    onQuickPlay: () -> Unit,
    onOpenCarSwitcher: () -> Unit = {},
    onToggleRadio: () -> Unit = {},
    onClaimDaily: (String) -> Unit = {},
    onNavigate: (ScreenRoute) -> Unit
) {
    val s = AppStrings.of(progress.language)
    val cityName = s.cityNames[progress.selectedCity] ?: "ANKARA"
    val carObj = GameCatalog.cars.find { it.id == progress.custom.carId }
    val carName = if (carObj != null) {
        AppStrings.carName(carObj.id, carObj.name, progress.brandSafe, progress.language)
    } else "Şahin S"
    val modeName = s.modeShortNames[progress.selectedGameMode] ?: s.modeShortNames["endless"] ?: "SONSUZ"
    val exhaustName = progress.aiAcousticProfile?.displayName
        ?: (s.exhaustLabels[progress.custom.exhaustPack] ?: progress.custom.exhaustPack)
    val radioOn = progress.audio.radioStation != "off" && progress.audio.menuRadioEnabled

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(horizontal = 14.dp, vertical = 10.dp)
    ) {
        val isLandscape = maxWidth > maxHeight && maxHeight < 600.dp

        if (isLandscape) {
            Row(
                modifier = Modifier.fillMaxSize(),
                horizontalArrangement = Arrangement.spacedBy(14.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                // Left side: clean floating brand bar + open center showcase + compact setup chip
                Box(
                    modifier = Modifier
                        .weight(1.12f)
                        .fillMaxHeight()
                ) {
                    SmartMenuTopBar(
                        title = s.appTitle,
                        subtitle = s.appSubtitle,
                        coins = progress.coins,
                        bestScore = progress.bestScore,
                        recordPrefix = s.recordPrefix,
                        radioOn = radioOn,
                        settingsDesc = s.btnSettings,
                        aboutDesc = s.btnOsmAbout,
                        radioDesc = if (radioOn) s.descRadioOff else s.descRadioOn,
                        onToggleRadio = onToggleRadio,
                        onOpenSettings = { onNavigate(ScreenRoute.Settings) },
                        onOpenAbout = { onNavigate(ScreenRoute.About) },
                        compact = true,
                        modifier = Modifier.align(Alignment.TopStart)
                    )

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .align(Alignment.BottomStart),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        SmartContextPill(
                            carName = carName,
                            cityName = cityName,
                            modeName = modeName,
                            exhaustName = exhaustName,
                            isAiActive = progress.aiAcousticProfile != null,
                            aiBadge = s.aiSoundActiveBadge,
                            switchDesc = s.btnSwitchCar,
                            onClick = onOpenCarSwitcher,
                            modifier = Modifier.weight(1f, fill = false)
                        )
                    }
                }

                // Right side: sleek compact action deck
                Column(
                    modifier = Modifier
                        .weight(0.88f)
                        .widthIn(max = 420.dp)
                        .fillMaxHeight()
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(8.dp, Alignment.Bottom)
                ) {
                    DailyChallengesCompactCard(
                        progress = progress,
                        onClaim = onClaimDaily,
                        compact = true
                    )

                    SmartPlayButton(
                        label = s.btnPlay,
                        heightDp = 54,
                        onClick = onQuickPlay
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        SmartIconActionTile(
                            title = s.btnCampaign,
                            icon = Icons.Default.Flag,
                            accent = BosphorusCyan,
                            testTag = "campaign_button",
                            modifier = Modifier.weight(1f),
                            onClick = { onNavigate(ScreenRoute.Campaign) }
                        )
                        SmartIconActionTile(
                            title = s.btnGarage,
                            icon = Icons.Default.Build,
                            accent = SodiumAmber,
                            testTag = "garage_button",
                            modifier = Modifier.weight(1f),
                            onClick = { onNavigate(ScreenRoute.Garage) }
                        )
                        SmartIconActionTile(
                            title = s.btnCityMode,
                            icon = Icons.Default.Map,
                            accent = InkPrimary,
                            testTag = "city_mode_button",
                            modifier = Modifier.weight(1f),
                            onClick = { onNavigate(ScreenRoute.CityMode) }
                        )
                        SmartIconActionTile(
                            title = s.labelControlsShort,
                            icon = Icons.Default.TouchApp,
                            accent = EmeraldSuccess,
                            testTag = "calibration_button",
                            modifier = Modifier.weight(1f),
                            onClick = { onNavigate(ScreenRoute.Calibration) }
                        )
                    }
                }
            }
        } else {
            // Portrait: ultra-clean floating top bar, huge open 3D Istanbul chase window, smart bottom dock
            SmartMenuTopBar(
                title = s.appTitle,
                subtitle = s.appSubtitle,
                coins = progress.coins,
                bestScore = progress.bestScore,
                recordPrefix = s.recordPrefix,
                radioOn = radioOn,
                settingsDesc = s.btnSettings,
                aboutDesc = s.btnOsmAbout,
                radioDesc = if (radioOn) s.descRadioOff else s.descRadioOn,
                onToggleRadio = onToggleRadio,
                onOpenSettings = { onNavigate(ScreenRoute.Settings) },
                onOpenAbout = { onNavigate(ScreenRoute.About) },
                compact = false,
                modifier = Modifier
                    .widthIn(max = 540.dp)
                    .fillMaxWidth()
                    .align(Alignment.TopCenter)
            )

            Column(
                modifier = Modifier
                    .widthIn(max = 540.dp)
                    .fillMaxWidth()
                    .align(Alignment.BottomCenter),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                DailyChallengesCompactCard(
                    progress = progress,
                    onClaim = onClaimDaily,
                    compact = true
                )

                // Smart bottom dock keeping 3D car & skyline crystal clear
                SoftGlassCard(
                    cornerRadius = 22.dp,
                    accentColor = BosphorusCyan,
                    accentAlpha = 0.28f,
                    surfaceAlpha = 0.72f,
                    elevation = 10.dp,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            SmartContextPill(
                                carName = carName,
                                cityName = cityName,
                                modeName = modeName,
                                exhaustName = exhaustName,
                                isAiActive = progress.aiAcousticProfile != null,
                                aiBadge = s.aiSoundActiveBadge,
                                switchDesc = s.btnSwitchCar,
                                onClick = onOpenCarSwitcher,
                                modifier = Modifier.weight(1f)
                            )
                        }

                        SmartPlayButton(
                            label = s.btnPlay,
                            heightDp = 56,
                            onClick = onQuickPlay
                        )

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            SmartIconActionTile(
                                title = s.btnCampaign,
                                icon = Icons.Default.Flag,
                                accent = BosphorusCyan,
                                testTag = "campaign_button",
                                modifier = Modifier.weight(1f),
                                onClick = { onNavigate(ScreenRoute.Campaign) }
                            )
                            SmartIconActionTile(
                                title = s.btnGarage,
                                icon = Icons.Default.Build,
                                accent = SodiumAmber,
                                testTag = "garage_button",
                                modifier = Modifier.weight(1f),
                                onClick = { onNavigate(ScreenRoute.Garage) }
                            )
                            SmartIconActionTile(
                                title = s.btnCityMode,
                                icon = Icons.Default.Map,
                                accent = InkPrimary,
                                testTag = "city_mode_button",
                                modifier = Modifier.weight(1f),
                                onClick = { onNavigate(ScreenRoute.CityMode) }
                            )
                            SmartIconActionTile(
                                title = s.labelControlsShort,
                                icon = Icons.Default.TouchApp,
                                accent = EmeraldSuccess,
                                testTag = "calibration_button",
                                modifier = Modifier.weight(1f),
                                onClick = { onNavigate(ScreenRoute.Calibration) }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SmartMenuTopBar(
    title: String,
    subtitle: String,
    coins: Int,
    bestScore: Int,
    recordPrefix: String,
    radioOn: Boolean,
    settingsDesc: String,
    aboutDesc: String,
    radioDesc: String,
    onToggleRadio: () -> Unit,
    onOpenSettings: () -> Unit,
    onOpenAbout: () -> Unit,
    compact: Boolean,
    modifier: Modifier = Modifier
) {
    SoftGlassCard(
        cornerRadius = if (compact) 18.dp else 20.dp,
        accentColor = BosphorusCyan,
        accentAlpha = 0.28f,
        surfaceAlpha = 0.72f,
        modifier = modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = 14.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = title,
                    style = if (compact) MaterialTheme.typography.titleMedium else MaterialTheme.typography.titleLarge,
                    fontSize = if (compact) 18.sp else 21.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = InkPrimary,
                    maxLines = 1,
                    softWrap = false,
                    overflow = TextOverflow.Ellipsis
                )
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = "$coins ₺",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = SodiumAmber,
                        maxLines = 1,
                        softWrap = false
                    )
                    Text(
                        text = "$recordPrefix $bestScore",
                        style = MaterialTheme.typography.labelSmall,
                        color = InkSecondary,
                        maxLines = 1,
                        softWrap = false,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }

            IconButton(
                onClick = onToggleRadio,
                modifier = Modifier.testTag("menu_radio_toggle_button")
            ) {
                Icon(
                    imageVector = if (radioOn) Icons.Default.MusicNote else Icons.Default.MusicOff,
                    contentDescription = radioDesc,
                    tint = if (radioOn) BosphorusCyan else InkSecondary,
                    modifier = Modifier.size(21.dp)
                )
            }

            IconButton(
                onClick = onOpenAbout,
                modifier = Modifier.testTag("about_shortcut_button")
            ) {
                Icon(
                    imageVector = Icons.Default.Public,
                    contentDescription = aboutDesc,
                    tint = InkSecondary,
                    modifier = Modifier.size(20.dp)
                )
            }

            IconButton(
                onClick = onOpenSettings,
                modifier = Modifier.testTag("settings_button")
            ) {
                Icon(
                    imageVector = Icons.Default.Settings,
                    contentDescription = settingsDesc,
                    tint = BosphorusCyan,
                    modifier = Modifier.size(21.dp)
                )
            }
        }
    }
}

@Composable
private fun SmartContextPill(
    carName: String,
    cityName: String,
    modeName: String,
    exhaustName: String,
    isAiActive: Boolean,
    aiBadge: String,
    switchDesc: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        modifier = modifier
            .defaultMinSize(minHeight = 48.dp)
            .softGlassSurface(
                cornerRadius = 14.dp,
                accentColor = if (isAiActive) SodiumAmber else BosphorusCyan,
                accentAlpha = 0.42f,
                surfaceAlpha = 0.78f,
                elevation = 4.dp
            )
            .clip(RoundedCornerShape(14.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 8.dp)
            .testTag("menu_car_switch_button")
    ) {
        Icon(
            imageVector = Icons.Default.DirectionsCar,
            contentDescription = switchDesc,
            tint = if (isAiActive) SodiumAmber else BosphorusCyan,
            modifier = Modifier.size(18.dp)
        )
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = "$carName • $cityName",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.Bold,
                color = InkPrimary,
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Ellipsis
            )
            Text(
                text = if (isAiActive) "$modeName • $aiBadge: $exhaustName" else "$modeName • $exhaustName",
                style = MaterialTheme.typography.labelSmall,
                color = if (isAiActive) SodiumAmber else BosphorusCyan,
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Ellipsis
            )
        }
        Icon(
            imageVector = Icons.Default.SwapHoriz,
            contentDescription = null,
            tint = InkSecondary,
            modifier = Modifier.size(18.dp)
        )
    }
}

@Composable
private fun SmartPlayButton(
    label: String,
    heightDp: Int,
    onClick: () -> Unit
) {
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .fillMaxWidth()
            .height(heightDp.dp)
            .softGlassSurface(
                cornerRadius = 16.dp,
                accentColor = SodiumAmber,
                accentAlpha = 0.90f,
                surfaceAlpha = 0.98f,
                elevation = 8.dp
            )
            .background(
                Brush.horizontalGradient(listOf(SodiumAmber, SodiumAmberSoft, SodiumAmber)),
                shape = RoundedCornerShape(16.dp)
            )
            .clip(RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .testTag("play_button")
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center
        ) {
            Icon(
                imageVector = Icons.Default.PlayArrow,
                contentDescription = null,
                tint = MidnightNavy,
                modifier = Modifier.size(26.dp)
            )
            Spacer(Modifier.width(6.dp))
            Text(
                text = label,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.ExtraBold,
                letterSpacing = 0.8.sp,
                color = MidnightNavy,
                maxLines = 1,
                softWrap = false
            )
        }
    }
}

@Composable
private fun SmartIconActionTile(
    title: String,
    icon: ImageVector,
    accent: Color,
    testTag: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(4.dp, Alignment.CenterVertically),
        modifier = modifier
            .defaultMinSize(minHeight = 58.dp)
            .softGlassSurface(
                cornerRadius = 14.dp,
                accentColor = accent,
                accentAlpha = 0.34f,
                surfaceAlpha = 0.78f,
                elevation = 4.dp
            )
            .clip(RoundedCornerShape(14.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 4.dp, vertical = 8.dp)
            .testTag(testTag)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = title,
            tint = accent,
            modifier = Modifier.size(20.dp)
        )
        Text(
            text = title,
            style = MaterialTheme.typography.labelSmall,
            fontSize = 10.sp,
            fontWeight = FontWeight.SemiBold,
            color = InkPrimary,
            maxLines = 1,
            softWrap = false,
            overflow = TextOverflow.Ellipsis,
            textAlign = TextAlign.Center
        )
    }
}

@Composable
private fun DailyChallengesCompactCard(
    progress: UserProgress,
    onClaim: (String) -> Unit,
    compact: Boolean
) {
    val s = AppStrings.of(progress.language)
    val todayState = remember(progress.dailyChallenges) {
        DailyChallenges.ensureToday(progress.dailyChallenges)
    }
    val defs = remember(todayState.dateKey) {
        DailyChallenges.defsForDate(todayState.dateKey)
    }
    val claimableCount = defs.count { DailyChallenges.isClaimable(todayState, it) }
    var expanded by remember { mutableStateOf(claimableCount > 0) }

    SoftGlassCard(
        cornerRadius = 16.dp,
        accentColor = if (claimableCount > 0) SodiumAmber else BosphorusCyan,
        accentAlpha = if (claimableCount > 0) 0.55f else 0.25f,
        surfaceAlpha = 0.82f,
        modifier = Modifier
            .fillMaxWidth()
            .testTag("daily_challenges_card")
    ) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .defaultMinSize(minHeight = 48.dp)
                    .clickable { expanded = !expanded }
                    .padding(horizontal = 12.dp, vertical = if (compact) 6.dp else 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(
                        imageVector = Icons.Default.EmojiEvents,
                        contentDescription = null,
                        tint = SodiumAmber,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = s.dailyChallengesTitle,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.ExtraBold,
                        color = InkPrimary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    if (claimableCount > 0) {
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(SodiumAmber)
                                .padding(horizontal = 6.dp, vertical = 2.dp)
                        ) {
                            Text(
                                text = "+$claimableCount",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.ExtraBold,
                                color = MidnightNavy
                            )
                        }
                    }
                }
                Icon(
                    imageVector = if (expanded) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                    contentDescription = null,
                    tint = InkSecondary,
                    modifier = Modifier.size(20.dp)
                )
            }

            if (expanded) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(start = 12.dp, end = 12.dp, bottom = 10.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    defs.forEach { def ->
                        val cur = (todayState.progressMap[def.id] ?: 0).coerceAtMost(def.target)
                        val ratio = (cur.toFloat() / def.target.coerceAtLeast(1)).coerceIn(0f, 1f)
                        val claimable = DailyChallenges.isClaimable(todayState, def)
                        val claimed = todayState.claimedIds.contains(def.id)

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(ElevatedCard.copy(alpha = 0.55f))
                                .padding(horizontal = 10.dp, vertical = 7.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Column(
                                modifier = Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(3.dp)
                            ) {
                                Text(
                                    text = s.challengeDesc(def.kind.name, def.target),
                                    style = MaterialTheme.typography.bodySmall,
                                    fontWeight = FontWeight.SemiBold,
                                    color = InkPrimary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    LinearProgressIndicator(
                                        progress = { ratio },
                                        color = if (claimed || claimable) EmeraldSuccess else BosphorusCyan,
                                        trackColor = MidnightNavy.copy(alpha = 0.65f),
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(5.dp)
                                            .clip(RoundedCornerShape(3.dp))
                                    )
                                    Text(
                                        text = "$cur/${def.target}",
                                        style = MaterialTheme.typography.labelSmall,
                                        fontSize = 10.sp,
                                        color = InkSecondary
                                    )
                                }
                            }
                            if (claimable) {
                                Box(
                                    contentAlignment = Alignment.Center,
                                    modifier = Modifier
                                        .defaultMinSize(minWidth = 56.dp, minHeight = 48.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(SodiumAmber)
                                        .clickable { onClaim(def.id) }
                                        .padding(horizontal = 10.dp)
                                        .testTag("claim_daily_${def.id}")
                                ) {
                                    Text(
                                        text = "${s.btnClaimReward} +${def.rewardCoins}",
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = MidnightNavy,
                                        maxLines = 1,
                                        softWrap = false
                                    )
                                }
                            } else {
                                Text(
                                    text = if (claimed) s.dailyClaimed else "+${def.rewardCoins} ₺",
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = if (claimed) EmeraldSuccess else SodiumAmber,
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
}

@Composable
fun OpeningSplashOverlay(
    language: String = "tr",
    onPlayIntroAudio: () -> Unit = {},
    onFinished: () -> Unit
) {
    val s = AppStrings.of(language)
    val logoScale = remember { Animatable(0.62f) }
    val logoAlpha = remember { Animatable(0f) }
    val revProgress = remember { Animatable(0f) }
    val roadFlow = remember { Animatable(0f) }
    val carSlide = remember { Animatable(0f) }
    val flashBurst = remember { Animatable(0f) }
    val curtainAlpha = remember { Animatable(1f) }
    var sirenPulse by remember { mutableStateOf(true) }

    LaunchedEffect(Unit) {
        onPlayIntroAudio()
        val sirenJob = launch {
            while (true) {
                sirenPulse = !sirenPulse
                delay(150)
            }
        }
        launch {
            roadFlow.animateTo(1f, tween(2400, easing = LinearEasing))
        }
        launch {
            carSlide.animateTo(1f, tween(1350, easing = FastOutSlowInEasing))
        }
        launch {
            revProgress.animateTo(1f, tween(1450, easing = FastOutSlowInEasing))
            flashBurst.animateTo(1f, tween(140))
            flashBurst.animateTo(0f, tween(340))
        }
        launch {
            delay(360)
            launch { logoAlpha.animateTo(1f, tween(420, easing = FastOutSlowInEasing)) }
            launch { logoScale.animateTo(1f, spring(dampingRatio = 0.54f, stiffness = Spring.StiffnessMediumLow)) }
        }
        delay(2200)
        curtainAlpha.animateTo(0f, tween(380))
        sirenJob.cancel()
        onFinished()
    }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .alpha(curtainAlpha.value)
            .background(
                Brush.verticalGradient(
                    listOf(
                        Color(0xFF04070F),
                        MidnightNavy,
                        Color(0xFF091426)
                    )
                )
            )
            .clickable { onFinished() }
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .testTag("splash_skip_overlay")
    ) {
        val isLandscape = maxWidth > maxHeight && maxHeight < 600.dp

        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            val horizonY = h * 0.44f

            // 1. Sweeping Red/Blue Police Strobe Spotlights
            val sweep = sin(roadFlow.value * Math.PI * 3.0).toFloat()
            val crimsonAlpha = if (sirenPulse) 0.34f else 0.08f
            val cobaltAlpha = if (sirenPulse) 0.08f else 0.36f
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(SirenCrimson.copy(alpha = crimsonAlpha), Color.Transparent),
                    center = Offset(w * (0.24f + sweep * 0.14f), h * 0.18f),
                    radius = w * 0.62f
                ),
                center = Offset(w * (0.24f + sweep * 0.14f), h * 0.18f),
                radius = w * 0.62f
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(PoliceCobalt.copy(alpha = cobaltAlpha), Color.Transparent),
                    center = Offset(w * (0.76f - sweep * 0.14f), h * 0.18f),
                    radius = w * 0.62f
                ),
                center = Offset(w * (0.76f - sweep * 0.14f), h * 0.18f),
                radius = w * 0.62f
            )

            // 2. Perspective Midnight Asphalt Highway & Rushing Speed Markers
            val roadPath = Path().apply {
                moveTo(w * 0.44f, horizonY)
                lineTo(w * 0.56f, horizonY)
                lineTo(w * 1.05f, h)
                lineTo(-w * 0.05f, h)
                close()
            }
            drawPath(
                path = roadPath,
                brush = Brush.verticalGradient(
                    colors = listOf(Color(0xFF0A1220), Color(0xFF141D2E), Color(0xFF0A0E17)),
                    startY = horizonY,
                    endY = h
                )
            )
            // Perspective Shoulder Lines
            drawLine(
                color = BosphorusCyan.copy(alpha = 0.48f),
                start = Offset(w * 0.44f, horizonY),
                end = Offset(-w * 0.02f, h),
                strokeWidth = 3.dp.toPx()
            )
            drawLine(
                color = SodiumAmber.copy(alpha = 0.52f),
                start = Offset(w * 0.56f, horizonY),
                end = Offset(w * 1.02f, h),
                strokeWidth = 3.dp.toPx()
            )
            // Rushing Center Dashed Markings
            for (i in 0 until 7) {
                val p = (i / 7f + roadFlow.value * 4.2f) % 1f
                val t0 = p * p
                val t1 = ((p + 0.08f).coerceAtMost(1f)).let { it * it }
                val y0 = horizonY + (h - horizonY) * t0
                val y1 = horizonY + (h - horizonY) * t1
                drawLine(
                    color = SodiumAmber.copy(alpha = 0.25f + 0.65f * p),
                    start = Offset(w * 0.5f, y0),
                    end = Offset(w * 0.5f, y1),
                    strokeWidth = (1.5f + 4.5f * p).dp.toPx(),
                    cap = StrokeCap.Round
                )
            }

            // 3. Diagonal Speed Streaks
            for (i in 0 until 10) {
                val y = h * (0.10f + i * 0.088f)
                val segW = w * (0.24f + (i % 3) * 0.14f)
                val x = ((roadFlow.value * (2.2f + (i % 3) * 0.45f) + i * 0.19f) % 1.45f - 0.35f) * w
                val col = if (i % 2 == 0) BosphorusCyan else SodiumAmber
                drawLine(
                    color = col.copy(alpha = 0.24f),
                    start = Offset(x, y),
                    end = Offset(x + segW, y - segW * 0.06f),
                    strokeWidth = (1.8f + (i % 2)).dp.toPx(),
                    cap = StrokeCap.Round
                )
            }

            // 4. Precision Tachometer Arc (0 -> Redline)
            val arcSize = minOf(w, h) * (if (w > h) 0.72f else 0.56f)
            val topLeft = Offset((w - arcSize) * 0.5f, (h - arcSize) * 0.40f)
            drawArc(
                color = ElevatedCard.copy(alpha = 0.72f),
                startAngle = 145f,
                sweepAngle = 250f,
                useCenter = false,
                topLeft = topLeft,
                size = Size(arcSize, arcSize),
                style = Stroke(width = 11.dp.toPx(), cap = StrokeCap.Round)
            )
            drawArc(
                brush = Brush.horizontalGradient(listOf(BosphorusCyan, SodiumAmber, SirenCrimson)),
                startAngle = 145f,
                sweepAngle = 250f * revProgress.value,
                useCenter = false,
                topLeft = topLeft,
                size = Size(arcSize, arcSize),
                style = Stroke(width = 11.dp.toPx(), cap = StrokeCap.Round)
            )

            val needleDeg = 145f + 250f * revProgress.value
            val needleRad = Math.toRadians(needleDeg.toDouble())
            val cx = w * 0.5f
            val cy = topLeft.y + arcSize * 0.5f
            val r = arcSize * 0.44f
            drawLine(
                color = SirenCrimson,
                start = Offset(cx, cy),
                end = Offset(cx + (cos(needleRad) * r).toFloat(), cy + (sin(needleRad) * r).toFloat()),
                strokeWidth = 4.5f.dp.toPx(),
                cap = StrokeCap.Round
            )

            // 5. Animated Drifting Coupe Silhouette + Tire Smoke + Amber Sparks near lower asphalt
            val carScale = minOf(w, h) * (if (isLandscape) 0.0022f else 0.0025f)
            val carCenterX = w * (0.96f - 0.46f * carSlide.value)
            val carCenterY = h * (if (isLandscape) 0.78f else 0.72f)
            val driftTilt = -12f + sin(roadFlow.value * 14f) * 1.8f

            // Billowing tire smoke trail behind rear wheel
            for (sIdx in 0 until 7) {
                val driftFrac = ((sIdx / 7f) + roadFlow.value * 2.4f) % 1f
                val sx = carCenterX + (46f + driftFrac * 150f) * carScale
                val sy = carCenterY + (20f - driftFrac * 34f) * carScale
                val sr = (14f + driftFrac * 26f) * carScale
                drawCircle(
                    color = Color(0xFFD6E8FF).copy(alpha = (1f - driftFrac) * 0.28f * carSlide.value),
                    radius = sr,
                    center = Offset(sx, sy)
                )
            }
            // Golden drift sparks
            for (sp in 0 until 6) {
                val p = ((sp / 6f) + roadFlow.value * 3.8f) % 1f
                val sx = carCenterX + (56f + p * 125f) * carScale
                val sy = carCenterY + (22f + sin(sp * 2.1 + p * 6.0).toFloat() * 18f) * carScale
                drawLine(
                    color = SodiumAmber.copy(alpha = (1f - p) * 0.9f),
                    start = Offset(sx, sy),
                    end = Offset(sx + 16f * carScale, sy - 5f * carScale),
                    strokeWidth = 2.dp.toPx(),
                    cap = StrokeCap.Round
                )
            }

            withTransform({
                translate(left = carCenterX, top = carCenterY)
                rotate(degrees = driftTilt, pivot = Offset.Zero)
                scale(scaleX = carScale, scaleY = carScale, pivot = Offset.Zero)
            }) {
                // Ground shadow
                drawOval(
                    color = Color.Black.copy(alpha = 0.65f),
                    topLeft = Offset(-110f, 16f),
                    size = Size(220f, 22f)
                )
                // Classic boxy fastback Şahin drift silhouette
                val body = Path().apply {
                    moveTo(-98f, 14f)
                    lineTo(-96f, -8f)
                    lineTo(-68f, -12f)
                    lineTo(-42f, -34f)
                    lineTo(22f, -35f)
                    lineTo(54f, -12f)
                    lineTo(96f, -7f)
                    lineTo(100f, 14f)
                    close()
                }
                drawPath(
                    path = body,
                    brush = Brush.linearGradient(
                        listOf(Color(0xFF1F2B44), Color(0xFF3E5278), BosphorusCyan.copy(alpha = 0.85f))
                    )
                )
                drawPath(
                    path = body,
                    color = BosphorusCyan.copy(alpha = 0.9f),
                    style = Stroke(width = 2.4f)
                )
                // Tinted greenhouse cabin
                val glass = Path().apply {
                    moveTo(-60f, -13f)
                    lineTo(-39f, -30f)
                    lineTo(19f, -31f)
                    lineTo(46f, -13f)
                    close()
                }
                drawPath(path = glass, color = Color(0xFF0A1424))
                // Crimson tailglow & Xenon headlight flare
                drawCircle(color = SirenCrimson, radius = 6f, center = Offset(94f, -1f))
                drawCircle(color = BosphorusCyan, radius = 7f, center = Offset(-93f, -2f))
                // Wheels
                listOf(-58f, 58f).forEach { wx ->
                    drawCircle(color = Color(0xFF0C0F16), radius = 19f, center = Offset(wx, 15f))
                    drawCircle(color = SodiumAmber, radius = 10f, center = Offset(wx, 15f), style = Stroke(width = 2.5f))
                }
            }

            // Redline Shift Flash Pulse
            if (flashBurst.value > 0.01f) {
                drawRect(color = Color.White.copy(alpha = flashBurst.value * 0.22f))
            }
        }

        Column(
            modifier = Modifier
                .align(Alignment.Center)
                .scale(logoScale.value)
                .alpha(logoAlpha.value)
                .padding(horizontal = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(if (isLandscape) 6.dp else 10.dp)
        ) {
            Surface(
                color = if (sirenPulse) SirenCrimson.copy(alpha = 0.90f) else PoliceCobalt.copy(alpha = 0.90f),
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, Color.White.copy(alpha = 0.78f))
            ) {
                Text(
                    text = s.splashBadge,
                    style = MaterialTheme.typography.labelSmall,
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    softWrap = false,
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp)
                )
            }

            Text(
                text = s.appTitle,
                style = MaterialTheme.typography.headlineLarge,
                fontSize = if (isLandscape) 32.sp else 40.sp,
                fontWeight = FontWeight.Black,
                color = InkPrimary,
                textAlign = TextAlign.Center,
                maxLines = 1,
                softWrap = false
            )

            Box(
                modifier = Modifier
                    .width(if (isLandscape) 150.dp else 190.dp)
                    .height(3.dp)
                    .background(
                        Brush.horizontalGradient(listOf(SirenCrimson, SodiumAmber, BosphorusCyan)),
                        RoundedCornerShape(2.dp)
                    )
            )

            Text(
                text = s.splashTagline,
                style = MaterialTheme.typography.labelLarge,
                color = SodiumAmber,
                letterSpacing = 2.sp,
                textAlign = TextAlign.Center
            )
        }

        Text(
            text = s.splashSkip,
            style = MaterialTheme.typography.labelMedium,
            color = BosphorusCyan.copy(alpha = 0.90f),
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(bottom = if (isLandscape) 10.dp else 24.dp)
        )
    }
}

@Composable
private fun MenuTileButton(
    title: String,
    icon: ImageVector,
    accent: Color,
    testTag: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .height(52.dp)
            .softGlassSurface(
                cornerRadius = 15.dp,
                accentColor = accent,
                accentAlpha = 0.30f,
                surfaceAlpha = 0.80f,
                elevation = 6.dp
            )
            .clip(RoundedCornerShape(15.dp))
            .clickable(onClick = onClick)
            .testTag(testTag)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center
        ) {
            Icon(
                imageVector = icon,
                contentDescription = title,
                tint = accent,
                modifier = Modifier.size(18.dp)
            )
            Spacer(Modifier.width(7.dp))
            Text(
                text = title,
                style = MaterialTheme.typography.labelLarge,
                fontSize = 12.sp,
                color = InkPrimary,
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun GarageOverlay(
    progress: UserProgress,
    aiSoundState: AiSoundUiState = AiSoundUiState.Idle,
    onSelectOrBuyCar: (TofasCar) -> Unit,
    onUpdateCustom: ((GarageCustomState) -> GarageCustomState, String) -> Unit,
    onBuyUpgrade: (String, Int) -> Unit,
    onRepairTier: (Int) -> Unit = {},
    onGenerateAiSound: (String) -> Unit = {},
    onClearAiSound: () -> Unit = {},
    onPreviewExhaust: () -> Unit = {},
    onBack: () -> Unit
) {
    var selectedTab by remember { mutableIntStateOf(0) }
    var lockFeedback by remember { mutableStateOf<String?>(null) }
    val s = AppStrings.of(progress.language)
    val activeCar = GameCatalog.cars.find { it.id == progress.custom.carId } ?: GameCatalog.cars[0]
    val activeCarTitle = AppStrings.carName(activeCar.id, activeCar.name, progress.brandSafe, progress.language)
    val activeCarNick = AppStrings.carNickname(activeCar.id, activeCar.nickname, progress.brandSafe, progress.language)
    val totalStars = progress.chapterStars.values.sum()
    val healthPct = (100 - progress.carWearPct).coerceIn(5, 100)
    val healthAccent = when {
        healthPct >= 75 -> EmeraldSuccess
        healthPct >= 40 -> SodiumAmber
        else -> SirenCrimson
    }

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
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // Left half open for left-shifted 3D car on turntable + header/wallet pills
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .align(Alignment.TopStart),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        SoftGlassCircleButton(
                            onClick = onBack,
                            accentColor = BosphorusCyan,
                            modifier = Modifier.testTag("garage_back_button")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = s.backDesc, tint = InkPrimary)
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = s.btnGarage,
                                style = MaterialTheme.typography.titleMedium,
                                color = InkPrimary,
                                maxLines = 1,
                                softWrap = false,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "$activeCarTitle • \"$activeCarNick\"",
                                style = MaterialTheme.typography.bodySmall,
                                color = BosphorusCyan,
                                maxLines = 1,
                                softWrap = false,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .align(Alignment.BottomStart),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .softGlassSurface(
                                    cornerRadius = 12.dp,
                                    accentColor = healthAccent,
                                    accentAlpha = 0.50f,
                                    surfaceAlpha = 0.86f,
                                    elevation = 4.dp
                                )
                                .clip(RoundedCornerShape(12.dp))
                                .clickable { selectedTab = 3 }
                                .padding(horizontal = 10.dp, vertical = 7.dp)
                                .testTag("garage_health_badge")
                        ) {
                            Text(
                                text = s.garageHealthPct(healthPct),
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                color = healthAccent,
                                maxLines = 1,
                                softWrap = false
                            )
                        }

                        Box(
                            modifier = Modifier
                                .softGlassSurface(
                                    cornerRadius = 12.dp,
                                    accentColor = BosphorusCyan,
                                    accentAlpha = 0.45f,
                                    surfaceAlpha = 0.86f,
                                    elevation = 4.dp
                                )
                                .padding(horizontal = 10.dp, vertical = 7.dp)
                        ) {
                            Text(
                                text = "★ $totalStars",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                color = SodiumAmber,
                                maxLines = 1,
                                softWrap = false
                            )
                        }

                        Box(
                            modifier = Modifier
                                .softGlassSurface(
                                    cornerRadius = 12.dp,
                                    accentColor = SodiumAmber,
                                    accentAlpha = 0.55f,
                                    surfaceAlpha = 0.88f,
                                    elevation = 5.dp
                                )
                                .padding(horizontal = 12.dp, vertical = 7.dp)
                        ) {
                            Text(
                                text = "${progress.coins} ₺",
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold,
                                color = SodiumAmber,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }
                }

                // Right half docked glass panel
                SoftGlassCard(
                    cornerRadius = 24.dp,
                    accentColor = BosphorusCyan,
                    accentAlpha = 0.28f,
                    surfaceAlpha = 0.92f,
                    elevation = 10.dp,
                    modifier = Modifier
                        .weight(1.08f)
                        .widthIn(max = 480.dp)
                        .fillMaxHeight()
                ) {
                    GaragePanelBody(
                        selectedTab = selectedTab,
                        onTabSelect = { selectedTab = it },
                        progress = progress,
                        activeCar = activeCar,
                        totalStars = totalStars,
                        healthPct = healthPct,
                        healthAccent = healthAccent,
                        lockFeedback = lockFeedback,
                        onCardClick = { car, msg ->
                            lockFeedback = msg
                            onSelectOrBuyCar(car)
                        },
                        onUpdateCustom = onUpdateCustom,
                        onBuyUpgrade = onBuyUpgrade,
                        onRepairTier = onRepairTier,
                        aiSoundState = aiSoundState,
                        onGenerateAiSound = onGenerateAiSound,
                        onClearAiSound = onClearAiSound,
                        onPreviewExhaust = onPreviewExhaust,
                        modifier = Modifier.padding(14.dp)
                    )
                }
            }
        } else {
            // Portrait Top Header + Bottom Sheet
            Row(
                modifier = Modifier
                    .widthIn(max = 600.dp)
                    .fillMaxWidth()
                    .align(Alignment.TopCenter)
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.weight(1f).padding(end = 8.dp)
                ) {
                    SoftGlassCircleButton(
                        onClick = onBack,
                        accentColor = BosphorusCyan,
                        modifier = Modifier.testTag("garage_back_button")
                    ) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = s.backDesc, tint = InkPrimary)
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = s.btnGarage,
                            style = MaterialTheme.typography.titleLarge,
                            color = InkPrimary,
                            maxLines = 1,
                            softWrap = false,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = "$activeCarTitle • \"$activeCarNick\"",
                            style = MaterialTheme.typography.bodyMedium,
                            color = BosphorusCyan,
                            maxLines = 1,
                            softWrap = false,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .softGlassSurface(
                                cornerRadius = 14.dp,
                                accentColor = healthAccent,
                                accentAlpha = 0.50f,
                                surfaceAlpha = 0.86f,
                                elevation = 4.dp
                            )
                            .clip(RoundedCornerShape(14.dp))
                            .clickable { selectedTab = 3 }
                            .padding(horizontal = 10.dp, vertical = 8.dp)
                            .testTag("garage_health_badge")
                    ) {
                        Text(
                            text = s.garageHealthPct(healthPct),
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = healthAccent,
                            maxLines = 1,
                            softWrap = false
                        )
                    }

                    Box(
                        modifier = Modifier
                            .softGlassSurface(
                                cornerRadius = 14.dp,
                                accentColor = SodiumAmber,
                                accentAlpha = 0.55f,
                                surfaceAlpha = 0.88f,
                                elevation = 5.dp
                            )
                            .padding(horizontal = 14.dp, vertical = 8.dp)
                    ) {
                        Text(
                            text = "${progress.coins} ₺",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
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
                    .widthIn(max = 600.dp)
                    .fillMaxWidth()
                    .fillMaxHeight(0.54f)
            ) {
                GaragePanelBody(
                    selectedTab = selectedTab,
                    onTabSelect = { selectedTab = it },
                    progress = progress,
                    activeCar = activeCar,
                    totalStars = totalStars,
                    healthPct = healthPct,
                    healthAccent = healthAccent,
                    lockFeedback = lockFeedback,
                    onCardClick = { car, msg ->
                        lockFeedback = msg
                        onSelectOrBuyCar(car)
                    },
                    onUpdateCustom = onUpdateCustom,
                    onBuyUpgrade = onBuyUpgrade,
                    onRepairTier = onRepairTier,
                    aiSoundState = aiSoundState,
                    onGenerateAiSound = onGenerateAiSound,
                    onClearAiSound = onClearAiSound,
                    onPreviewExhaust = onPreviewExhaust,
                    modifier = Modifier.padding(16.dp)
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun GaragePanelBody(
    selectedTab: Int,
    onTabSelect: (Int) -> Unit,
    progress: UserProgress,
    activeCar: TofasCar,
    totalStars: Int,
    healthPct: Int,
    healthAccent: Color,
    lockFeedback: String?,
    onCardClick: (TofasCar, String?) -> Unit,
    onUpdateCustom: ((GarageCustomState) -> GarageCustomState, String) -> Unit,
    onBuyUpgrade: (String, Int) -> Unit,
    onRepairTier: (Int) -> Unit,
    aiSoundState: AiSoundUiState = AiSoundUiState.Idle,
    onGenerateAiSound: (String) -> Unit = {},
    onClearAiSound: () -> Unit = {},
    onPreviewExhaust: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    val s = AppStrings.of(progress.language)
    Column(modifier = modifier) {
        TabRow(
            selectedTabIndex = selectedTab,
            containerColor = Color.Transparent,
            contentColor = SodiumAmber
        ) {
            Tab(
                selected = selectedTab == 0,
                onClick = { onTabSelect(0) },
                text = { Text(s.garageTabs.getOrElse(0) { "ARAÇLAR" }, fontSize = 11.sp, maxLines = 1, softWrap = false) },
                modifier = Modifier.testTag("garage_tab_cars")
            )
            Tab(
                selected = selectedTab == 1,
                onClick = { onTabSelect(1) },
                text = { Text(s.garageTabs.getOrElse(1) { "MODİFİYE" }, fontSize = 11.sp, maxLines = 1, softWrap = false) },
                modifier = Modifier.testTag("garage_tab_style")
            )
            Tab(
                selected = selectedTab == 2,
                onClick = { onTabSelect(2) },
                text = { Text(s.garageTabs.getOrElse(2) { "MOTOR" }, fontSize = 11.sp, maxLines = 1, softWrap = false) },
                modifier = Modifier.testTag("garage_tab_upgrades")
            )
            Tab(
                selected = selectedTab == 3,
                onClick = { onTabSelect(3) },
                text = {
                    val baseRepair = s.garageTabs.getOrElse(3) { "BAKIM" }
                    Text(
                        text = if (progress.carWearPct > 0) "$baseRepair!" else baseRepair,
                        fontSize = 11.sp,
                        color = if (progress.carWearPct > 0 && selectedTab != 3) SirenCrimson else Color.Unspecified,
                        maxLines = 1,
                        softWrap = false
                    )
                },
                modifier = Modifier.testTag("garage_tab_repair")
            )
        }

        Spacer(Modifier.height(10.dp))

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            when (selectedTab) {
                0 -> {
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        GameCatalog.cars.forEach { car ->
                            val owned = progress.ownedCars.contains(car.id)
                            val selected = progress.custom.carId == car.id
                            val starsLocked = !owned && totalStars < car.requiredStars
                            val coinsShort = !owned && progress.coins < car.price
                            val canBuyNow = !owned && !starsLocked && !coinsShort
                            val cardAccent = when {
                                selected -> SodiumAmber
                                starsLocked -> SirenCrimson
                                canBuyNow -> EmeraldSuccess
                                else -> GlassBorderLight
                            }
                            val cardName = AppStrings.carName(car.id, car.name, progress.brandSafe, progress.language)
                            val cardNick = AppStrings.carNickname(car.id, car.nickname, progress.brandSafe, progress.language)

                            Column(
                                verticalArrangement = Arrangement.spacedBy(4.dp),
                                modifier = Modifier
                                    .width(172.dp)
                                    .softGlassSurface(
                                        cornerRadius = 16.dp,
                                        accentColor = cardAccent,
                                        accentAlpha = if (selected) 0.72f else if (starsLocked) 0.45f else 0.24f,
                                        surfaceAlpha = if (selected) 0.90f else if (starsLocked) 0.66f else 0.76f,
                                        elevation = if (selected) 3.dp else 6.dp,
                                        pressed = selected
                                    )
                                    .clip(RoundedCornerShape(16.dp))
                                    .clickable {
                                        val msg = when {
                                            starsLocked -> s.carLockedStarsMsg(cardName, car.requiredStars, totalStars, car.price)
                                            coinsShort -> s.carLockedCoinsMsg(cardName, car.price, progress.coins)
                                            else -> null
                                        }
                                        onCardClick(car, msg)
                                    }
                                    .padding(12.dp)
                                    .testTag("car_card_${car.id}")
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = cardName,
                                        style = MaterialTheme.typography.titleMedium,
                                        color = if (starsLocked) InkSecondary else InkPrimary,
                                        maxLines = 1,
                                        softWrap = false,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.weight(1f).padding(end = 4.dp)
                                    )
                                    if (starsLocked) {
                                        Icon(
                                            imageVector = Icons.Default.Lock,
                                            contentDescription = null,
                                            tint = SirenCrimson,
                                            modifier = Modifier.size(16.dp)
                                        )
                                    }
                                }
                                Text(
                                    text = cardNick,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = InkSecondary,
                                    maxLines = 1,
                                    softWrap = false,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = when {
                                        selected -> s.selectedTag
                                        owned -> s.selectTag
                                        starsLocked -> s.lockedTag(totalStars, car.requiredStars, car.price)
                                        canBuyNow -> s.buyTag(car.price)
                                        else -> "${car.price} ₺"
                                    },
                                    style = MaterialTheme.typography.labelSmall,
                                    color = when {
                                        selected -> BosphorusCyan
                                        owned -> EmeraldSuccess
                                        starsLocked -> SirenCrimson
                                        canBuyNow -> EmeraldSuccess
                                        else -> SodiumAmber
                                    },
                                    maxLines = 1,
                                    softWrap = false,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }

                    if (lockFeedback != null) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .softGlassSurface(
                                    cornerRadius = 12.dp,
                                    accentColor = SirenCrimson,
                                    accentAlpha = 0.55f,
                                    surfaceAlpha = 0.86f,
                                    elevation = 4.dp
                                )
                                .padding(horizontal = 10.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(Icons.Default.Lock, contentDescription = null, tint = SirenCrimson, modifier = Modifier.size(18.dp))
                            Text(
                                text = lockFeedback,
                                style = MaterialTheme.typography.bodySmall,
                                color = InkPrimary
                            )
                        }
                    } else if (!progress.ownedCars.contains("egea")) {
                        val egea = GameCatalog.cars.find { it.id == "egea" }
                        if (egea != null) {
                            val egeaName = AppStrings.carName(egea.id, egea.name, progress.brandSafe, progress.language)
                            Text(
                                text = s.egeaUnlockHintPrefix(egeaName, egea.unlockHint, totalStars, egea.requiredStars),
                                style = MaterialTheme.typography.bodySmall,
                                color = SodiumAmber
                            )
                        }
                    }

                    Text(s.carPerks[activeCar.id] ?: activeCar.perk, style = MaterialTheme.typography.bodyMedium, color = BosphorusCyan)
                    StatBar(s.statSpeed, activeCar.speedStat)
                    StatBar(s.statDrift, activeCar.driftStat)
                    StatBar(s.statTough, activeCar.toughStat)
                    StatBar(s.statAgility, activeCar.agilityStat)
                }

                1 -> {
                    Text(s.labelPaint, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        GameCatalog.paints.forEach { p ->
                            val col = Color(android.graphics.Color.parseColor(p.hex))
                            val sel = progress.custom.colorHex.equals(p.hex, ignoreCase = true)
                            Box(
                                modifier = Modifier
                                    .size(48.dp)
                                    .clip(CircleShape)
                                    .background(col)
                                    .border(if (sel) 3.dp else 1.5.dp, if (sel) SodiumAmber else InkMuted, CircleShape)
                                    .testTag("paint_${p.name}")
                                    .clickable { onUpdateCustom({ it.copy(colorHex = p.hex) }, "spray") }
                            )
                        }
                    }

                    Text(s.labelRim, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        GameCatalog.rims.forEach { (id, label) ->
                            SoftGlassChip(
                                label = label,
                                selected = progress.custom.rim == id,
                                onClick = { onUpdateCustom({ it.copy(rim = id) }, "wrench") },
                                modifier = Modifier.testTag("rim_$id")
                            )
                        }
                    }

                    Text(s.labelSpoiler, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        GameCatalog.spoilers.forEach { (id, label) ->
                            SoftGlassChip(
                                label = s.spoilerLabels[id] ?: label,
                                selected = progress.custom.spoiler == id,
                                onClick = { onUpdateCustom({ it.copy(spoiler = id) }, "wrench") },
                                modifier = Modifier.testTag("spoiler_$id")
                            )
                        }
                    }

                    Text(s.labelUnderglow, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                    val activeNeonColor = remember(progress.custom.underglowColorHex) {
                        runCatching { Color(android.graphics.Color.parseColor(progress.custom.underglowColorHex)) }
                            .getOrDefault(BosphorusCyan)
                    }
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        GameCatalog.underglows.forEach { (id, label) ->
                            val chipAccent = when (id) {
                                "off" -> InkSecondary
                                "rgb_cycle", "rgb_wave" -> BosphorusCyan
                                "custom" -> activeNeonColor
                                else -> runCatching {
                                    Color(android.graphics.Color.parseColor(GameCatalog.underglowPresetHex[id] ?: "#00EBFF"))
                                }.getOrDefault(BosphorusCyan)
                            }
                            SoftGlassChip(
                                label = s.underglowLabels[id] ?: label,
                                selected = progress.custom.underglow == id,
                                accentColor = chipAccent,
                                onClick = {
                                    onUpdateCustom({ cur ->
                                        when (id) {
                                            "off" -> cur.copy(underglow = "off")
                                            "rgb_cycle", "rgb_wave" -> cur.copy(underglow = id, underglowMode = id)
                                            "custom" -> cur.copy(
                                                underglow = "custom",
                                                underglowMode = if (cur.underglowMode == "rgb_cycle" || cur.underglowMode == "rgb_wave") "solid" else cur.underglowMode
                                            )
                                            else -> cur.copy(
                                                underglow = id,
                                                underglowColorHex = GameCatalog.underglowPresetHex[id] ?: cur.underglowColorHex,
                                                underglowMode = if (cur.underglowMode == "rgb_cycle" || cur.underglowMode == "rgb_wave") "solid" else cur.underglowMode
                                            )
                                        }
                                    }, "click")
                                },
                                modifier = Modifier.testTag("underglow_$id")
                            )
                        }
                    }

                    if (progress.custom.underglow != "off") {
                        val rgbInt = remember(progress.custom.underglowColorHex) {
                            runCatching { android.graphics.Color.parseColor(progress.custom.underglowColorHex) }
                                .getOrDefault(android.graphics.Color.rgb(0, 229, 255))
                        }
                        val curR = android.graphics.Color.red(rgbInt)
                        val curG = android.graphics.Color.green(rgbInt)
                        val curB = android.graphics.Color.blue(rgbInt)
                        val isSpectrumMode = progress.custom.underglowMode == "rgb_cycle" || progress.custom.underglowMode == "rgb_wave"

                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .softGlassSurface(
                                    cornerRadius = 15.dp,
                                    accentColor = if (isSpectrumMode) BosphorusCyan else activeNeonColor,
                                    accentAlpha = 0.42f,
                                    surfaceAlpha = 0.84f,
                                    elevation = 5.dp
                                )
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text(s.labelUnderglowMode, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                GameCatalog.underglowModes.forEach { (modeId, modeFallback) ->
                                    SoftGlassChip(
                                        label = s.underglowModeLabels[modeId] ?: modeFallback,
                                        selected = progress.custom.underglowMode == modeId,
                                        accentColor = if (modeId == "rgb_cycle" || modeId == "rgb_wave") BosphorusCyan else activeNeonColor,
                                        onClick = {
                                            onUpdateCustom({ cur ->
                                                cur.copy(
                                                    underglowMode = modeId,
                                                    underglow = if (modeId == "rgb_cycle" || modeId == "rgb_wave") modeId
                                                    else if (cur.underglow == "rgb_cycle" || cur.underglow == "rgb_wave") "custom"
                                                    else cur.underglow
                                                )
                                            }, "click")
                                        },
                                        modifier = Modifier.testTag("underglow_mode_$modeId")
                                    )
                                }
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(s.labelUnderglowColor, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(24.dp)
                                            .clip(CircleShape)
                                            .background(activeNeonColor)
                                            .border(1.5.dp, InkPrimary.copy(alpha = 0.8f), CircleShape)
                                    )
                                    Text(
                                        text = progress.custom.underglowColorHex.uppercase(java.util.Locale.US),
                                        style = MaterialTheme.typography.labelMedium,
                                        color = activeNeonColor,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }

                            val updateRgbChannel: (Int, Int, Int) -> Unit = { nr, ng, nb ->
                                val hex = String.format(
                                    java.util.Locale.US,
                                    "#%02X%02X%02X",
                                    nr.coerceIn(0, 255),
                                    ng.coerceIn(0, 255),
                                    nb.coerceIn(0, 255)
                                )
                                onUpdateCustom({ cur ->
                                    cur.copy(
                                        underglow = "custom",
                                        underglowColorHex = hex,
                                        underglowMode = if (cur.underglowMode == "rgb_cycle" || cur.underglowMode == "rgb_wave") "solid" else cur.underglowMode
                                    )
                                }, "silent")
                            }

                            RgbChannelSliderRow(
                                label = s.rgbChannelRed,
                                value = curR,
                                channelColor = Color(0xFFFF3B5C),
                                testTagName = "underglow_rgb_r",
                                onValueChange = { updateRgbChannel(it, curG, curB) }
                            )
                            RgbChannelSliderRow(
                                label = s.rgbChannelGreen,
                                value = curG,
                                channelColor = Color(0xFF2CE68B),
                                testTagName = "underglow_rgb_g",
                                onValueChange = { updateRgbChannel(curR, it, curB) }
                            )
                            RgbChannelSliderRow(
                                label = s.rgbChannelBlue,
                                value = curB,
                                channelColor = Color(0xFF26B8FF),
                                testTagName = "underglow_rgb_b",
                                onValueChange = { updateRgbChannel(curR, curG, it) }
                            )

                            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(s.labelUnderglowIntensity, style = MaterialTheme.typography.bodyMedium, color = InkSecondary)
                                    Text(
                                        text = "${kotlin.math.round(progress.custom.underglowIntensity * 100).toInt()}%",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = InkPrimary,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                                Slider(
                                    value = progress.custom.underglowIntensity.coerceIn(0.25f, 1.40f),
                                    onValueChange = { v ->
                                        onUpdateCustom({ it.copy(underglowIntensity = v.coerceIn(0.25f, 1.40f)) }, "silent")
                                    },
                                    valueRange = 0.25f..1.40f,
                                    modifier = Modifier.fillMaxWidth().testTag("underglow_intensity_slider")
                                )
                            }

                            if (progress.custom.underglowMode != "solid") {
                                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(s.labelUnderglowSpeed, style = MaterialTheme.typography.bodyMedium, color = InkSecondary)
                                        Text(
                                            text = String.format(java.util.Locale.US, "%.1fx", progress.custom.underglowSpeed),
                                            style = MaterialTheme.typography.labelMedium,
                                            color = InkPrimary,
                                            fontWeight = FontWeight.Bold
                                        )
                                    }
                                    Slider(
                                        value = progress.custom.underglowSpeed.coerceIn(0.30f, 2.50f),
                                        onValueChange = { v ->
                                            onUpdateCustom({ it.copy(underglowSpeed = v.coerceIn(0.30f, 2.50f)) }, "silent")
                                        },
                                        valueRange = 0.30f..2.50f,
                                        modifier = Modifier.fillMaxWidth().testTag("underglow_speed_slider")
                                    )
                                }
                            }
                        }
                    }

                    Text(s.labelStance, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        GameCatalog.stances.forEach { (id, label) ->
                            SoftGlassChip(
                                label = s.stanceLabels[id] ?: label,
                                selected = progress.custom.stance == id,
                                onClick = {
                                    onUpdateCustom({ cur ->
                                        val presetHeight = when (id) {
                                            "stock" -> 0f
                                            "basik" -> -0.065f
                                            "air" -> -0.030f
                                            else -> cur.suspensionHeight
                                        }
                                        cur.copy(stance = id, suspensionHeight = presetHeight)
                                    }, "wrench")
                                },
                                modifier = Modifier.testTag("stance_$id")
                            )
                        }
                    }

                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .softGlassSurface(
                                cornerRadius = 15.dp,
                                accentColor = SodiumAmber,
                                accentAlpha = 0.34f,
                                surfaceAlpha = 0.84f,
                                elevation = 4.dp
                            )
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        val heightMm = kotlin.math.round(progress.custom.suspensionHeight * 1000f).toInt()
                        val heightStr = if (heightMm > 0) "+${heightMm} mm" else "$heightMm mm"
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(s.labelSuspensionHeight, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                            Text(
                                text = heightStr,
                                style = MaterialTheme.typography.labelMedium,
                                color = if (heightMm < -20) BosphorusCyan else SodiumAmber,
                                fontWeight = FontWeight.Bold
                            )
                        }
                        Slider(
                            value = progress.custom.suspensionHeight.coerceIn(-0.10f, 0.08f),
                            onValueChange = { v ->
                                val clamped = v.coerceIn(-0.10f, 0.08f)
                                onUpdateCustom({ cur ->
                                    cur.copy(
                                        suspensionHeight = clamped,
                                        stance = if (cur.stance == "air") "air" else "custom"
                                    )
                                }, "silent")
                            },
                            valueRange = -0.10f..0.08f,
                            colors = SliderDefaults.colors(
                                thumbColor = SodiumAmber,
                                activeTrackColor = SodiumAmber,
                                inactiveTrackColor = SodiumAmber.copy(alpha = 0.24f)
                            ),
                            modifier = Modifier.fillMaxWidth().testTag("suspension_height_slider")
                        )
                    }

                    Text(s.labelLivery, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        GameCatalog.liveries.forEach { (id, label) ->
                            SoftGlassChip(
                                label = s.liveryLabels[id] ?: label,
                                selected = progress.custom.livery == id,
                                onClick = { onUpdateCustom({ it.copy(livery = id) }, "spray") },
                                modifier = Modifier.testTag("livery_$id")
                            )
                        }
                    }

                    Text(s.labelTint, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        GameCatalog.tints.forEach { (lvl, label) ->
                            val tintKey = when {
                                lvl <= 0.25f -> "0.2"
                                lvl <= 0.55f -> "0.5"
                                lvl <= 0.80f -> "0.78"
                                else -> "0.94"
                            }
                            SoftGlassChip(
                                label = s.tintLabels[tintKey] ?: label,
                                selected = kotlin.math.abs(progress.custom.tint - lvl) < 0.08f,
                                onClick = { onUpdateCustom({ it.copy(tint = lvl) }, "click") },
                                modifier = Modifier.testTag("tint_$label")
                            )
                        }
                    }

                    Text(s.labelSticker, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        GameCatalog.stickers.forEach { st ->
                            SoftGlassChip(
                                label = st,
                                selected = progress.custom.sticker == st,
                                onClick = { onUpdateCustom({ it.copy(sticker = st) }, "click") }
                            )
                        }
                    }

                    Text(s.labelCharm, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        GameCatalog.charms.forEach { (id, label) ->
                            SoftGlassChip(
                                label = s.charmLabels[id] ?: label,
                                selected = progress.custom.charm == id,
                                onClick = { onUpdateCustom({ it.copy(charm = id) }, "click") }
                            )
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(s.labelExhaust, style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                        TextButton(
                            onClick = onPreviewExhaust,
                            modifier = Modifier.defaultMinSize(minHeight = 48.dp).testTag("exhaust_preview_button")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.VolumeUp, contentDescription = s.aiSoundPreview, tint = SodiumAmber, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(s.aiSoundPreview, color = SodiumAmber, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                        }
                    }
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        GameCatalog.exhaustPacks.forEach { (id, label) ->
                            SoftGlassChip(
                                label = s.exhaustLabels[id] ?: label,
                                selected = progress.custom.exhaustPack == id,
                                onClick = {
                                    onUpdateCustom({ it.copy(exhaustPack = id) }, "wrench")
                                    onPreviewExhaust()
                                },
                                modifier = Modifier.testTag("exhaust_$id")
                            )
                        }
                    }

                    AiSoundStudioCard(
                        progress = progress,
                        aiSoundState = aiSoundState,
                        onGenerate = onGenerateAiSound,
                        onClear = onClearAiSound,
                        onPreview = onPreviewExhaust
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = s.labelFrontLip,
                            style = MaterialTheme.typography.bodyLarge,
                            color = InkPrimary,
                            modifier = Modifier.weight(1f).padding(end = 8.dp)
                        )
                        Switch(
                            checked = progress.custom.lip,
                            onCheckedChange = { v -> onUpdateCustom({ it.copy(lip = v) }, "wrench") }
                        )
                    }
                }

                2 -> {
                    UpgradeRow(s.upgradeNames["turbo"] ?: "Turbo / NOS", "turbo", progress.custom.upgrades["turbo"] ?: 0, 500, progress.coins, s.levelFmt, s.maxLabel, onBuyUpgrade)
                    UpgradeRow(s.upgradeNames["diff"] ?: "Differential", "diff", progress.custom.upgrades["diff"] ?: 0, 600, progress.coins, s.levelFmt, s.maxLabel, onBuyUpgrade)
                    UpgradeRow(s.upgradeNames["bumper"] ?: "Bumper", "bumper", progress.custom.upgrades["bumper"] ?: 0, 550, progress.coins, s.levelFmt, s.maxLabel, onBuyUpgrade)
                    UpgradeRow(s.upgradeNames["tire"] ?: "Tires", "tire", progress.custom.upgrades["tire"] ?: 0, 700, progress.coins, s.levelFmt, s.maxLabel, onBuyUpgrade)
                }

                3 -> {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .softGlassSurface(
                                cornerRadius = 15.dp,
                                accentColor = healthAccent,
                                accentAlpha = 0.45f,
                                surfaceAlpha = 0.85f,
                                elevation = 5.dp
                            )
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(s.carConditionTitle, style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                            Text(
                                text = if (progress.carWearPct <= 0) s.carConditionFactory else s.carConditionDamage(progress.carWearPct),
                                style = MaterialTheme.typography.labelLarge,
                                color = healthAccent
                            )
                        }
                        LinearProgressIndicator(
                            progress = { healthPct / 100f },
                            color = healthAccent,
                            trackColor = MidnightNavy,
                            modifier = Modifier.fillMaxWidth().height(9.dp).clip(RoundedCornerShape(5.dp))
                        )
                        Text(
                            text = if (progress.carWearPct <= 0) s.carConditionCleanDesc else s.carConditionWearDesc,
                            style = MaterialTheme.typography.bodyMedium,
                            color = InkSecondary
                        )
                    }

                    s.repairTiers.forEachIndexed { idx, (title, desc, cost) ->
                        RepairTierRow(
                            tier = idx + 1,
                            title = title,
                            desc = desc,
                            cost = cost,
                            wearPct = progress.carWearPct,
                            coins = progress.coins,
                            healthyLabel = s.healthyLabel,
                            onRepair = onRepairTier
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun RepairTierRow(
    tier: Int,
    title: String,
    desc: String,
    cost: Int,
    wearPct: Int,
    coins: Int,
    healthyLabel: String,
    onRepair: (Int) -> Unit
) {
    val canRepair = wearPct > 0 && coins >= cost
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .softGlassSurface(
                cornerRadius = 15.dp,
                accentColor = if (canRepair) EmeraldSuccess else GlassBorderLight,
                accentAlpha = if (canRepair) 0.40f else 0.16f,
                surfaceAlpha = 0.80f,
                elevation = 5.dp
            )
            .padding(12.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 10.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = InkPrimary)
            Text(desc, style = MaterialTheme.typography.bodyMedium, color = InkSecondary)
        }
        Button(
            onClick = { onRepair(tier) },
            enabled = canRepair,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.height(48.dp).testTag("repair_tier_$tier")
        ) {
            Text(
                text = if (wearPct <= 0) healthyLabel else "$cost ₺",
                maxLines = 1,
                softWrap = false
            )
        }
    }
}

@Composable
private fun StatBar(label: String, value: Float) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodyMedium,
            color = InkSecondary,
            maxLines = 1,
            softWrap = false,
            modifier = Modifier.width(86.dp)
        )
        LinearProgressIndicator(
            progress = { value },
            color = SodiumAmber,
            trackColor = MidnightNavy,
            modifier = Modifier.weight(1f).height(8.dp).clip(RoundedCornerShape(4.dp))
        )
    }
}

@Composable
private fun UpgradeRow(
    title: String,
    key: String,
    level: Int,
    baseCost: Int,
    coins: Int,
    levelFmt: (Int) -> String,
    maxLabel: String,
    onBuy: (String, Int) -> Unit
) {
    val cost = baseCost * (level + 1)
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .softGlassSurface(
                cornerRadius = 15.dp,
                accentColor = BosphorusCyan,
                accentAlpha = 0.20f,
                surfaceAlpha = 0.80f,
                elevation = 5.dp
            )
            .padding(12.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 10.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = InkPrimary)
            Text(levelFmt(level), style = MaterialTheme.typography.labelSmall, color = BosphorusCyan)
        }
        Button(
            onClick = { onBuy(key, cost) },
            enabled = level < 3 && coins >= cost,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.height(48.dp).testTag("upgrade_$key")
        ) {
            Text(
                text = if (level >= 3) maxLabel else "$cost ₺",
                maxLines = 1,
                softWrap = false
            )
        }
    }
}

@Composable
private fun RgbChannelSliderRow(
    label: String,
    value: Int,
    channelColor: Color,
    testTagName: String,
    onValueChange: (Int) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = channelColor,
            fontWeight = FontWeight.Bold,
            maxLines = 1,
            softWrap = false,
            modifier = Modifier.width(64.dp)
        )
        Slider(
            value = value.toFloat(),
            onValueChange = { onValueChange(kotlin.math.round(it).toInt().coerceIn(0, 255)) },
            valueRange = 0f..255f,
            colors = SliderDefaults.colors(
                thumbColor = channelColor,
                activeTrackColor = channelColor,
                inactiveTrackColor = channelColor.copy(alpha = 0.24f)
            ),
            modifier = Modifier.weight(1f).testTag(testTagName)
        )
        Text(
            text = value.toString().padStart(3, ' '),
            style = MaterialTheme.typography.labelMedium,
            color = InkPrimary,
            fontWeight = FontWeight.SemiBold,
            textAlign = TextAlign.End,
            modifier = Modifier.width(32.dp)
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AiSoundStudioCard(
    progress: UserProgress,
    aiSoundState: AiSoundUiState,
    onGenerate: (String) -> Unit,
    onClear: () -> Unit,
    onPreview: () -> Unit
) {
    val s = AppStrings.of(progress.language)
    var promptText by remember(progress.language) {
        mutableStateOf(progress.aiAcousticProfile?.prompt.orEmpty())
    }
    var localError by remember { mutableStateOf<String?>(null) }

    val activeProfile = when (aiSoundState) {
        is AiSoundUiState.Success -> aiSoundState.profile
        else -> progress.aiAcousticProfile
    }
    val isLoading = aiSoundState is AiSoundUiState.Loading

    SoftGlassCard(
        cornerRadius = 16.dp,
        accentColor = if (activeProfile != null) SodiumAmber else BosphorusCyan,
        accentAlpha = if (activeProfile != null) 0.50f else 0.34f,
        surfaceAlpha = 0.86f,
        elevation = 6.dp,
        modifier = Modifier
            .fillMaxWidth()
            .testTag("ai_sound_studio_card")
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(
                        imageVector = Icons.Default.AutoAwesome,
                        contentDescription = s.aiSoundTitle,
                        tint = if (activeProfile != null) SodiumAmber else BosphorusCyan,
                        modifier = Modifier.size(20.dp)
                    )
                    Text(
                        text = s.aiSoundTitle,
                        style = MaterialTheme.typography.titleSmall,
                        color = InkPrimary,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                if (activeProfile != null) {
                    Surface(
                        color = SodiumAmber.copy(alpha = 0.18f),
                        shape = RoundedCornerShape(10.dp),
                        border = BorderStroke(1.dp, SodiumAmber.copy(alpha = 0.55f))
                    ) {
                        Text(
                            text = s.aiSoundActiveBadge,
                            style = MaterialTheme.typography.labelSmall,
                            color = SodiumAmber,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            softWrap = false,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                        )
                    }
                }
            }

            Text(
                text = s.aiSoundHint,
                style = MaterialTheme.typography.bodySmall,
                color = InkSecondary
            )

            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                s.aiSoundQuickPresets.forEachIndexed { idx, (label, presetPrompt) ->
                    SoftGlassChip(
                        label = label,
                        selected = promptText.trim() == presetPrompt.trim(),
                        onClick = {
                            localError = null
                            promptText = presetPrompt
                        },
                        accentColor = BosphorusCyan,
                        modifier = Modifier.testTag("ai_sound_preset_$idx")
                    )
                }
            }

            OutlinedTextField(
                value = promptText,
                onValueChange = {
                    promptText = it
                    if (localError != null) localError = null
                },
                placeholder = {
                    Text(
                        text = s.aiSoundPromptPlaceholder,
                        color = InkMuted,
                        style = MaterialTheme.typography.bodySmall,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )
                },
                maxLines = 2,
                enabled = !isLoading,
                shape = RoundedCornerShape(12.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = BosphorusCyan,
                    unfocusedBorderColor = GlassBorderLight.copy(alpha = 0.35f),
                    focusedTextColor = InkPrimary,
                    unfocusedTextColor = InkPrimary,
                    cursorColor = SodiumAmber
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("ai_sound_prompt_input")
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Button(
                    onClick = {
                        val clean = promptText.trim()
                        if (clean.isEmpty()) {
                            localError = s.aiSoundErrorEmpty
                        } else {
                            localError = null
                            onGenerate(clean)
                        }
                    },
                    enabled = !isLoading,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = SodiumAmber,
                        contentColor = MidnightNavy
                    ),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .weight(1f)
                        .defaultMinSize(minHeight = 48.dp)
                        .testTag("ai_sound_generate_button")
                ) {
                    if (isLoading) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(16.dp),
                            strokeWidth = 2.dp,
                            color = MidnightNavy
                        )
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = s.aiSoundGenerating,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    } else {
                        Icon(
                            imageVector = Icons.Default.AutoAwesome,
                            contentDescription = null,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(Modifier.width(6.dp))
                        Text(
                            text = s.aiSoundGenerate,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                OutlinedButton(
                    onClick = onPreview,
                    border = BorderStroke(1.dp, BosphorusCyan.copy(alpha = 0.65f)),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .defaultMinSize(minHeight = 48.dp)
                        .testTag("ai_sound_preview_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.VolumeUp,
                        contentDescription = s.aiSoundPreview,
                        tint = BosphorusCyan,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(Modifier.width(4.dp))
                    Text(
                        text = s.aiSoundPreview,
                        color = BosphorusCyan,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        softWrap = false
                    )
                }
            }

            val errorMsg = localError ?: (aiSoundState as? AiSoundUiState.Error)?.message
            if (!errorMsg.isNullOrBlank()) {
                Text(
                    text = errorMsg,
                    style = MaterialTheme.typography.bodySmall,
                    color = SirenCrimson,
                    modifier = Modifier.testTag("ai_sound_error_text")
                )
            }

            if (activeProfile != null) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(MidnightNavy.copy(alpha = 0.55f), RoundedCornerShape(12.dp))
                        .border(1.dp, SodiumAmber.copy(alpha = 0.28f), RoundedCornerShape(12.dp))
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = activeProfile.displayName,
                            style = MaterialTheme.typography.labelLarge,
                            color = SodiumAmber,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f)
                        )
                        TextButton(
                            onClick = onClear,
                            modifier = Modifier
                                .defaultMinSize(minHeight = 48.dp)
                                .testTag("ai_sound_clear_button")
                        ) {
                            Text(
                                text = s.aiSoundClear,
                                color = InkSecondary,
                                style = MaterialTheme.typography.labelMedium
                            )
                        }
                    }

                    if (activeProfile.tunerNote.isNotBlank()) {
                        Text(
                            text = activeProfile.tunerNote,
                            style = MaterialTheme.typography.bodySmall,
                            color = InkSecondary,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                    }

                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        AiDspStatPill("POP +${activeProfile.crackAdd}", SodiumAmber)
                        AiDspStatPill("TURBO ${String.format(java.util.Locale.US, "%.1fx", activeProfile.turboBoost)}", BosphorusCyan)
                        AiDspStatPill("STUTUTU ${activeProfile.flutterCount}x", BosphorusCyan)
                        AiDspStatPill("FLAME ${String.format(java.util.Locale.US, "%.1fx", activeProfile.flameLenMul)}", EmeraldSuccess)
                    }
                }
            }
        }
    }
}

@Composable
private fun AiDspStatPill(label: String, tint: Color) {
    Surface(
        color = tint.copy(alpha = 0.14f),
        shape = RoundedCornerShape(8.dp),
        border = BorderStroke(1.dp, tint.copy(alpha = 0.35f))
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = tint,
            fontWeight = FontWeight.Bold,
            maxLines = 1,
            softWrap = false,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
        )
    }
}
