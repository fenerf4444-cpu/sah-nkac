package com.example

import android.annotation.SuppressLint
import android.content.Context
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import android.view.ViewGroup
import android.webkit.*
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.viewinterop.AndroidView
import androidx.credentials.CredentialManager
import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.example.ai.configureAppCheck
import com.example.audio.PoliceRadioVoicePlayer
import com.example.data.FirestoreProgressRepository
import com.example.data.ProgressRepository
import com.example.model.ScreenRoute
import com.example.ui.auth.AuthScreen
import com.example.ui.auth.CloudAuthCopy
import com.example.ui.auth.attemptAutoSignIn
import com.example.ui.auth.signOutFromFirebase
import com.example.ui.components.EndRunOverlay
import com.example.ui.components.GameHudOverlay
import com.example.ui.components.PauseOverlay
import com.example.ui.components.PhotoModeOverlay
import com.example.ui.components.QuickCarSwitcherDialog
import com.example.ui.screens.*
import com.example.ui.theme.MyApplicationTheme
import com.example.viewmodel.GameViewModel
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.auth
import com.google.firebase.firestore.FirebaseFirestore
import java.io.ByteArrayInputStream
import java.io.IOException

class MainActivity : ComponentActivity() {
    private var activeViewModel: GameViewModel? = null
    private var gameWebView: WebView? = null
    private lateinit var policeVoicePlayer: PoliceRadioVoicePlayer

    inner class AndroidBridge {
        @JavascriptInterface
        fun vibrate(durationMs: Int) {
            val ms = durationMs.coerceIn(5, 100).toLong()
            runOnUiThread {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                        vm?.defaultVibrator?.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
                    } else {
                        @Suppress("DEPRECATION")
                        val v = getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                            v?.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
                        } else {
                            @Suppress("DEPRECATION")
                            v?.vibrate(ms)
                        }
                    }
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun onGameEvent(json: String) {
            runOnUiThread {
                activeViewModel?.onTelemetryJson(json)
            }
        }

        @JavascriptInterface
        fun speakPoliceRadio(text: String, kind: String, volume: Float) {
            runOnUiThread {
                if (::policeVoicePlayer.isInitialized) {
                    policeVoicePlayer.speak(text, kind, volume)
                }
            }
        }

        @JavascriptInterface
        fun stopPoliceRadio() {
            runOnUiThread {
                if (::policeVoicePlayer.isInitialized) {
                    policeVoicePlayer.stop()
                }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        configureAppCheck(this, intent)
        policeVoicePlayer = PoliceRadioVoicePlayer(this)
        enableEdgeToEdge()

        setContent {
            MyApplicationTheme {
                AppContent()
            }
        }
    }

    @Composable
    private fun AppContent() {
        val context = LocalContext.current
        val scope = rememberCoroutineScope()
        val credentialManager = remember(context) { CredentialManager.create(context) }
        var currentUser by remember { mutableStateOf(Firebase.auth.currentUser) }
        val localPrefsRepo = remember(context) { ProgressRepository(context.applicationContext) }
        var isGuestMode by rememberSaveable { mutableStateOf(localPrefsRepo.isGuestMode()) }
        var showAuthInGuest by rememberSaveable { mutableStateOf(false) }
        var isAutoSigningIn by remember { mutableStateOf(Firebase.auth.currentUser == null && !isGuestMode) }
        var webPageReady by remember { mutableStateOf(false) }
        var authLanguage by remember { mutableStateOf(localPrefsRepo.load().language) }

        DisposableEffect(Unit) {
            val listener = FirebaseAuth.AuthStateListener { auth ->
                val u = auth.currentUser
                currentUser = u
                if (u != null) {
                    isGuestMode = false
                    localPrefsRepo.setGuestMode(false)
                    showAuthInGuest = false
                    isAutoSigningIn = false
                }
            }
            Firebase.auth.addAuthStateListener(listener)
            onDispose {
                Firebase.auth.removeAuthStateListener(listener)
            }
        }

        LaunchedEffect(Unit) {
            if (Firebase.auth.currentUser == null && !isGuestMode) {
                attemptAutoSignIn(
                    context = context,
                    credentialManager = credentialManager,
                    onAuthSuccess = {
                        currentUser = Firebase.auth.currentUser
                        isGuestMode = false
                        localPrefsRepo.setGuestMode(false)
                        showAuthInGuest = false
                        isAutoSigningIn = false
                    },
                    onUnauthenticated = {
                        isAutoSigningIn = false
                    },
                    scope = scope
                )
            } else {
                isAutoSigningIn = false
            }
        }

        Box(modifier = Modifier.fillMaxSize()) {
            SahinWebViewCanvas(
                onWebViewCreated = { wv -> gameWebView = wv },
                onPageReady = { webPageReady = true }
            )

            val user = currentUser
            val sessionKey = user?.uid ?: if (isGuestMode) "guest" else ""
            if (sessionKey.isNotEmpty()) {
                val uid = user?.uid
                val driverName = user?.displayName?.takeIf { it.isNotBlank() }
                    ?: user?.email?.substringBefore('@')
                    ?: CloudAuthCopy.of(authLanguage).guestModeLabel

                key(sessionKey) {
                    val viewModel: GameViewModel = viewModel(
                        key = sessionKey,
                        factory = viewModelFactory {
                            initializer {
                                val app = checkNotNull(this[APPLICATION_KEY]) {
                                    "APPLICATION_KEY missing from CreationExtras"
                                }
                                val cloudBackend = if (uid != null) {
                                    val databaseId = app.getString(R.string.firestore_database_id)
                                    val db = FirebaseFirestore.getInstance(databaseId)
                                    FirestoreProgressRepository(db)
                                } else {
                                    null
                                }
                                GameViewModel(
                                    application = app,
                                    cloudBackend = cloudBackend,
                                    currentUserId = uid,
                                    accountDisplayName = driverName
                                )
                            }
                        }
                    )

                    DisposableEffect(viewModel) {
                        activeViewModel = viewModel
                        onDispose {
                            if (activeViewModel === viewModel) {
                                activeViewModel = null
                            }
                        }
                    }

                    AuthenticatedGameUi(
                        viewModel = viewModel,
                        webPageReady = webPageReady,
                        isGuestMode = (user == null),
                        onSignOut = if (user != null) {
                            {
                                isGuestMode = false
                                localPrefsRepo.setGuestMode(false)
                                signOutFromFirebase(
                                    credentialManager = credentialManager,
                                    scope = scope
                                )
                            }
                        } else null,
                        onRequestSignIn = {
                            showAuthInGuest = true
                        }
                    )
                }
            }

            if (user == null && (!isGuestMode || showAuthInGuest)) {
                BackHandler(enabled = isGuestMode && showAuthInGuest) {
                    showAuthInGuest = false
                }
                val layoutDir = if (authLanguage == "ar") LayoutDirection.Rtl else LayoutDirection.Ltr
                CompositionLocalProvider(LocalLayoutDirection provides layoutDir) {
                    AuthScreen(
                        language = authLanguage,
                        isAutoSigningIn = isAutoSigningIn,
                        onSelectLanguage = { lang ->
                            authLanguage = lang
                            val cur = localPrefsRepo.load()
                            localPrefsRepo.save(cur.copy(language = lang))
                            gameWebView?.evaluateJavascript("window.SahinGame && window.SahinGame.setLanguage('$lang');", null)
                        },
                        onAuthSuccess = {
                            currentUser = Firebase.auth.currentUser
                            isGuestMode = false
                            localPrefsRepo.setGuestMode(false)
                            showAuthInGuest = false
                            isAutoSigningIn = false
                        },
                        onGuestPlay = {
                            isGuestMode = true
                            localPrefsRepo.setGuestMode(true)
                            showAuthInGuest = false
                            isAutoSigningIn = false
                        }
                    )
                }
            }
        }
    }

    @Composable
    private fun AuthenticatedGameUi(
        viewModel: GameViewModel,
        webPageReady: Boolean,
        isGuestMode: Boolean,
        onSignOut: (() -> Unit)?,
        onRequestSignIn: () -> Unit
    ) {
        val uiState by viewModel.uiState.collectAsStateWithLifecycle()
        val runHistoryState by viewModel.runHistoryState.collectAsStateWithLifecycle()
        val aiSoundState by viewModel.aiSoundState.collectAsStateWithLifecycle()

        BackHandler(enabled = uiState.route != ScreenRoute.Menu) {
            viewModel.handleBack()
        }

        LaunchedEffect(viewModel, webPageReady) {
            if (webPageReady) {
                viewModel.onWebReady()
                viewModel.jsCommands.collect { js ->
                    gameWebView?.evaluateJavascript(js, null)
                }
            }
        }

        LaunchedEffect(uiState.progress.language) {
            if (::policeVoicePlayer.isInitialized) {
                policeVoicePlayer.setLanguage(uiState.progress.language)
            }
        }

        var showSplash by rememberSaveable { mutableStateOf(true) }
        var showCarSwitcher by rememberSaveable { mutableStateOf(false) }
        var resumePlayingAfterSwitcher by rememberSaveable { mutableStateOf(false) }
        val layoutDir = if (uiState.progress.language == "ar") LayoutDirection.Rtl else LayoutDirection.Ltr

        BackHandler(enabled = showCarSwitcher) {
            showCarSwitcher = false
            if (resumePlayingAfterSwitcher) {
                resumePlayingAfterSwitcher = false
                viewModel.navigateTo(ScreenRoute.Playing)
            }
        }

        CompositionLocalProvider(LocalLayoutDirection provides layoutDir) {
            Box(modifier = Modifier.fillMaxSize()) {
                when (uiState.route) {
                    ScreenRoute.Menu -> MainMenuOverlay(
                        progress = uiState.progress,
                        onQuickPlay = { viewModel.startQuickPlay() },
                        onOpenCarSwitcher = {
                            resumePlayingAfterSwitcher = false
                            showCarSwitcher = true
                        },
                        onToggleRadio = {
                            val cur = uiState.progress.audio
                            if (!cur.menuRadioEnabled || cur.radioStation == "off") {
                                viewModel.updateAudioSettings {
                                    it.copy(
                                        menuRadioEnabled = true,
                                        radioStation = if (it.radioStation == "off") "arabesk" else it.radioStation
                                    )
                                }
                            } else {
                                viewModel.updateAudioSettings { it.copy(menuRadioEnabled = false) }
                            }
                        },
                        onClaimDaily = { viewModel.claimDailyChallenge(it) },
                        onNavigate = { viewModel.navigateTo(it) }
                    )

                    ScreenRoute.Garage -> GarageOverlay(
                        progress = uiState.progress,
                        aiSoundState = aiSoundState,
                        onSelectOrBuyCar = { viewModel.selectOrBuyCar(it) },
                        onUpdateCustom = { fn, snd -> viewModel.updateCustom(fn, snd) },
                        onBuyUpgrade = { key, cost -> viewModel.buyUpgrade(key, cost) },
                        onRepairTier = { tier -> viewModel.repairCarTier(tier) },
                        onGenerateAiSound = { prompt -> viewModel.generateAiExhaustSound(prompt) },
                        onClearAiSound = { viewModel.clearAiExhaustSound() },
                        onPreviewExhaust = { viewModel.previewExhaustShow() },
                        onBack = { viewModel.navigateTo(ScreenRoute.Menu) }
                    )

                    ScreenRoute.CityMode -> CityModeOverlay(
                        progress = uiState.progress,
                        onUpdateCityMode = { c, w, m -> viewModel.updateCityAndMode(c, w, m) },
                        onToggleDynamicCycle = { viewModel.setDynamicCycle(it) },
                        onPlayNow = { viewModel.startQuickPlay() },
                        onBack = { viewModel.navigateTo(ScreenRoute.Menu) }
                    )

                    ScreenRoute.Campaign -> CampaignOverlay(
                        progress = uiState.progress,
                        onStartChapter = { ch -> viewModel.startQuickPlay("campaign", ch) },
                        onBack = { viewModel.navigateTo(ScreenRoute.Menu) }
                    )

                    ScreenRoute.Calibration -> CalibrationOverlay(
                        progress = uiState.progress,
                        telemetry = uiState.telemetry,
                        onUpdateCalibration = { viewModel.updateCalibration(it) },
                        onBack = { viewModel.navigateTo(ScreenRoute.Menu) }
                    )

                    ScreenRoute.Settings -> SettingsOverlay(
                        progress = uiState.progress,
                        liveRadioActive = uiState.liveRadioActive,
                        openedFromPause = uiState.returnRouteAfterSubScreen == ScreenRoute.Paused,
                        driverName = uiState.driverDisplayName,
                        cloudSyncState = uiState.cloudSyncState,
                        isGuestMode = isGuestMode,
                        onSignOut = onSignOut,
                        onRequestSignIn = onRequestSignIn,
                        onUpdateAudio = { viewModel.updateAudioSettings(it) },
                        onUpdateGraphics = { q, ps -> viewModel.updateGraphics(q, ps) },
                        onUpdateAccessibility = { retro, shake, cb, brand ->
                            viewModel.updateGraphics(
                                retroMode = retro,
                                reduceShake = shake,
                                colorblindSafe = cb,
                                brandSafe = brand
                            )
                        },
                        onSelectLanguage = { viewModel.setLanguage(it) },
                        onNavigateAbout = { viewModel.navigateTo(ScreenRoute.About) },
                        onResumeFromPause = { viewModel.navigateTo(ScreenRoute.Playing) },
                        onBack = { viewModel.navigateBackFromSettings() }
                    )

                    ScreenRoute.About -> AboutOverlay(
                        progress = uiState.progress,
                        runHistoryState = runHistoryState,
                        isGuestMode = isGuestMode,
                        onDeleteCloudRun = { viewModel.deleteCloudRun(it) },
                        onBack = { viewModel.navigateTo(ScreenRoute.Settings) }
                    )

                    ScreenRoute.Playing -> if (uiState.telemetry.photoMode) {
                        PhotoModeOverlay(
                            language = uiState.progress.language,
                            activeFilter = uiState.telemetry.photoFilter,
                            onSetOptions = { preset, filter, brightness, vignette ->
                                viewModel.setPhotoOptions(preset, filter, brightness, vignette)
                            },
                            onOrbitPhoto = { dx, dy, dDist ->
                                viewModel.orbitPhotoCam(dx, dy, dDist)
                            },
                            onExit = { viewModel.setPhotoMode(false) }
                        )
                    } else {
                        GameHudOverlay(
                            telemetry = uiState.telemetry,
                            progress = uiState.progress,
                            liveRadioActive = uiState.liveRadioActive,
                            onPause = { viewModel.navigateTo(ScreenRoute.Paused) },
                            onCycleCamera = { viewModel.cycleCameraMode() },
                            onRearViewChange = { viewModel.setRearView(it) },
                            onFlashHeadlights = { viewModel.flashHeadlights() },
                            onOpenCarSwitcher = {
                                resumePlayingAfterSwitcher = true
                                showCarSwitcher = true
                                viewModel.navigateTo(ScreenRoute.Paused)
                            },
                            onToggleRadio = { viewModel.toggleRadio() },
                            onSwitchStation = { viewModel.switchRadioStation() },
                            onToggleMasterMute = { viewModel.toggleMasterMute() },
                            onSetMasterVolume = { viewModel.setMasterVolume(it) },
                            onShiftUp = { viewModel.shiftGearUp() },
                            onShiftDown = { viewModel.shiftGearDown() },
                            onEnterPhotoMode = { viewModel.setPhotoMode(true) },
                            onHybridAction = { hb, nos -> viewModel.setHybridInput(hb, nos) },
                            onClassicAction = { l, r, g, b, hb, nos, rev -> viewModel.setClassicInput(l, r, g, b, hb, nos, rev) }
                        )
                    }

                    ScreenRoute.Paused -> {
                        GameHudOverlay(
                            telemetry = uiState.telemetry,
                            progress = uiState.progress,
                            liveRadioActive = uiState.liveRadioActive,
                            onPause = { viewModel.navigateTo(ScreenRoute.Playing) },
                            onCycleCamera = {},
                            onRearViewChange = {},
                            onFlashHeadlights = {},
                            onOpenCarSwitcher = {},
                            onToggleRadio = {},
                            onSwitchStation = {},
                            onToggleMasterMute = {},
                            onSetMasterVolume = {},
                            onHybridAction = { _, _ -> },
                            onClassicAction = { _, _, _, _, _, _, _ -> }
                        )
                        PauseOverlay(
                            language = uiState.progress.language,
                            onResume = { viewModel.navigateTo(ScreenRoute.Playing) },
                            onSwitchCar = {
                                resumePlayingAfterSwitcher = false
                                showCarSwitcher = true
                            },
                            onSettings = { viewModel.openSettingsFromPause() },
                            onCalibration = { viewModel.navigateTo(ScreenRoute.Calibration) },
                            onMainMenu = { viewModel.navigateTo(ScreenRoute.Menu) }
                        )
                    }

                    ScreenRoute.Busted -> EndRunOverlay(
                        isVictory = false,
                        language = uiState.progress.language,
                        telemetry = uiState.telemetry,
                        earnedCoins = uiState.lastEarnedCoins,
                        earnedStars = 0,
                        onRetry = { viewModel.retryRun() },
                        onMainMenu = { viewModel.navigateTo(ScreenRoute.Menu) }
                    )

                    ScreenRoute.Victory -> EndRunOverlay(
                        isVictory = true,
                        language = uiState.progress.language,
                        telemetry = uiState.telemetry,
                        earnedCoins = uiState.lastEarnedCoins,
                        earnedStars = uiState.lastEarnedStars,
                        onRetry = { viewModel.retryRun() },
                        onMainMenu = { viewModel.navigateTo(ScreenRoute.Menu) }
                    )
                }

                if (showCarSwitcher && (uiState.route == ScreenRoute.Menu || uiState.route == ScreenRoute.Paused || uiState.route == ScreenRoute.Playing)) {
                    QuickCarSwitcherDialog(
                        progress = uiState.progress,
                        onSelectOrBuyCar = { car -> viewModel.selectOrBuyCar(car) },
                        onOpenGarage = if (uiState.route == ScreenRoute.Menu || uiState.route == ScreenRoute.Paused) {
                            {
                                resumePlayingAfterSwitcher = false
                                showCarSwitcher = false
                                viewModel.navigateTo(ScreenRoute.Garage)
                            }
                        } else null,
                        onDismiss = {
                            showCarSwitcher = false
                            if (resumePlayingAfterSwitcher && uiState.route == ScreenRoute.Paused) {
                                resumePlayingAfterSwitcher = false
                                viewModel.navigateTo(ScreenRoute.Playing)
                            }
                        }
                    )
                }

                if (showSplash && uiState.route == ScreenRoute.Menu) {
                    OpeningSplashOverlay(
                        language = uiState.progress.language,
                        onPlayIntroAudio = {
                            gameWebView?.evaluateJavascript(
                                "window.SahinGame && window.SahinGame.playUiSound('splash_intro');",
                                null
                            )
                        },
                        onFinished = { showSplash = false }
                    )
                }
            }
        }
    }

    override fun onPause() {
        super.onPause()
        if (::policeVoicePlayer.isInitialized) {
            policeVoicePlayer.stop()
        }
        activeViewModel?.onAppPause()
        val wv = gameWebView ?: return
        wv.evaluateJavascript("window.SahinGame && window.SahinGame.pauseFromLifecycle();") {
            wv.onPause()
        }
    }

    override fun onResume() {
        super.onResume()
        activeViewModel?.onAppResume()
        gameWebView?.onResume()
        gameWebView?.evaluateJavascript("window.SahinGame && window.SahinGame.resumeFromLifecycle();", null)
    }

    override fun onDestroy() {
        if (::policeVoicePlayer.isInitialized) {
            policeVoicePlayer.release()
        }
        gameWebView?.let { wv ->
            wv.evaluateJavascript("window.SahinGame && window.SahinGame.shutdownAudio();", null)
            wv.stopLoading()
            wv.onPause()
            wv.destroy()
        }
        gameWebView = null
        super.onDestroy()
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Composable
    private fun SahinWebViewCanvas(
        onWebViewCreated: (WebView) -> Unit,
        onPageReady: () -> Unit
    ) {
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                WebView(ctx).apply {
                    layoutParams = ViewGroup.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    )
                    setBackgroundColor(android.graphics.Color.parseColor("#080E1E"))
                    setLayerType(android.view.View.LAYER_TYPE_HARDWARE, null)
                    isFocusable = true
                    isFocusableInTouchMode = true
                    isVerticalScrollBarEnabled = false
                    isHorizontalScrollBarEnabled = false
                    overScrollMode = WebView.OVER_SCROLL_NEVER

                    settings.apply {
                        javaScriptEnabled = true
                        domStorageEnabled = true
                        mediaPlaybackRequiresUserGesture = false
                        allowFileAccess = false
                        allowContentAccess = false
                    }

                    addJavascriptInterface(AndroidBridge(), "AndroidBridge")

                    webChromeClient = object : WebChromeClient() {
                        override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                            if (consoleMessage != null) {
                                val msg = "${consoleMessage.sourceId()}:${consoleMessage.lineNumber()} ${consoleMessage.message()}"
                                if (consoleMessage.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                                    Log.e("SahinWeb", msg)
                                } else if (consoleMessage.messageLevel() == ConsoleMessage.MessageLevel.WARNING) {
                                    Log.w("SahinWeb", msg)
                                }
                            }
                            return super.onConsoleMessage(consoleMessage)
                        }
                    }

                    webViewClient = object : WebViewClient() {
                        override fun shouldInterceptRequest(view: WebView?, request: WebResourceRequest?): WebResourceResponse? {
                            val url = request?.url ?: return null
                            if (url.host == "appassets.androidplatform.net") {
                                val reqPath = url.path ?: ""
                                if (reqPath == "/favicon.ico") {
                                    return WebResourceResponse(
                                        "image/x-icon",
                                        null,
                                        204,
                                        "No Content",
                                        emptyMap(),
                                        ByteArrayInputStream(ByteArray(0))
                                    )
                                }
                                if (reqPath.startsWith("/assets/")) {
                                    val assetPath = reqPath.removePrefix("/assets/")
                                    return try {
                                        val stream = ctx.assets.open(assetPath)
                                        val (mime, encoding) = when {
                                            assetPath.endsWith(".html") -> "text/html" to "UTF-8"
                                            assetPath.endsWith(".js") -> "application/javascript" to "UTF-8"
                                            assetPath.endsWith(".geojson") || assetPath.endsWith(".json") -> "application/json" to "UTF-8"
                                            assetPath.endsWith(".css") -> "text/css" to "UTF-8"
                                            assetPath.endsWith(".glb") -> "model/gltf-binary" to null
                                            assetPath.endsWith(".mp3") -> "audio/mpeg" to null
                                            assetPath.endsWith(".wav") -> "audio/wav" to null
                                            assetPath.endsWith(".ogg") -> "audio/ogg" to null
                                            else -> "application/octet-stream" to null
                                        }
                                        val headers = mapOf(
                                            "Access-Control-Allow-Origin" to "https://appassets.androidplatform.net",
                                            "Cache-Control" to "no-cache"
                                        )
                                        WebResourceResponse(mime, encoding, 200, "OK", headers, stream)
                                    } catch (e: IOException) {
                                        Log.w("SahinWeb", "Missing asset $assetPath: ${e.message}")
                                        null
                                    }
                                }
                            }
                            return super.shouldInterceptRequest(view, request)
                        }

                        override fun onReceivedError(
                            view: WebView?,
                            request: WebResourceRequest?,
                            error: WebResourceError?
                        ) {
                            super.onReceivedError(view, request, error)
                            if (request?.isForMainFrame == true) {
                                Log.e("SahinWeb", "Main frame error: ${error?.description}")
                            }
                        }

                        override fun onRenderProcessGone(view: WebView?, detail: RenderProcessGoneDetail?): Boolean {
                            val crashed = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                                detail?.didCrash() == true
                            } else {
                                true
                            }
                            Log.e("SahinWeb", "WebView render process gone (didCrash=$crashed); reloading game page")
                            view?.post {
                                runCatching {
                                    view.loadUrl("https://appassets.androidplatform.net/assets/game/index.html")
                                }
                            }
                            return true
                        }

                        override fun onPageFinished(view: WebView?, url: String?) {
                            super.onPageFinished(view, url)
                            onPageReady()
                        }
                    }

                    loadUrl("https://appassets.androidplatform.net/assets/game/index.html")
                    onWebViewCreated(this)
                }
            }
        )
    }
}
