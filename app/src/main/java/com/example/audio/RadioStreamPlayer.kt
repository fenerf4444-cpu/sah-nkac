package com.example.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Handler
import android.os.Looper
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

class RadioStreamPlayer(private val context: Context) {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var mediaPlayer: MediaPlayer? = null
    private var requestToken = 0
    private var activeStationKey = "off"
    private var currentMirrorIndex = 0
    private var isPrepared = false

    private var baseVolume = 0.65f
    private var isPaused = false
    private var isDucked = false
    private var isMuted = true
    private var lifecyclePaused = false

    private val _isLiveStreamPlaying = MutableStateFlow(false)
    val isLiveStreamPlaying: StateFlow<Boolean> = _isLiveStreamPlaying.asStateFlow()

    private val stationMirrors = mapOf(
        "arabesk" to listOf(
            "https://yayin.damarfm.com/stream",
            "https://ssl123.ozelip.com:7014/;stream.mp3",
            "https://host.onlineradyotv.net/8004/stream"
        ),
        "turkpop" to listOf(
            "https://playerservices.streamtheworld.com/api/livestream-redirect/SUPER_FM.mp3",
            "https://playerservices.streamtheworld.com/api/livestream-redirect/JOY_TURK.mp3"
        ),
        "turku" to listOf(
            "https://nmicen.trt.net.tr/trtturku.m3u8",
            "https://yayin.netradyom.com:8090/turku"
        )
    )

    internal fun allStationMirrorUrls(): List<String> = stationMirrors.values.flatten()
    internal fun prepareTimeoutMs(): Long = PREPARE_TIMEOUT_MS

    private val prepareTimeoutRunnable = Runnable {
        if (!_isLiveStreamPlaying.value && activeStationKey in stationMirrors && !isMuted && !lifecyclePaused) {
            advanceMirrorOrFallback()
        }
    }

    fun selectStation(stationKey: String) {
        if (stationKey == activeStationKey && (mediaPlayer != null || stationKey !in stationMirrors || isMuted || lifecyclePaused)) {
            return
        }
        activeStationKey = stationKey
        currentMirrorIndex = 0
        if (!isMuted && !lifecyclePaused && stationKey in stationMirrors) {
            startCurrentMirror()
        } else {
            stopAndReleaseStream()
        }
    }

    fun setMix(musicVolume: Float, paused: Boolean, ducked: Boolean, muted: Boolean = false) {
        baseVolume = musicVolume.coerceIn(0f, 1f)
        isPaused = paused
        isDucked = ducked
        isMuted = muted
        if (isMuted || activeStationKey !in stationMirrors) {
            stopAndReleaseStream()
            return
        }
        if (!lifecyclePaused && mediaPlayer == null) {
            currentMirrorIndex = 0
            startCurrentMirror()
            return
        }
        applyPlayerVolume()
    }

    fun onAppPause() {
        lifecyclePaused = true
        stopAndReleaseStream()
    }

    fun onAppResume() {
        lifecyclePaused = false
        if (activeStationKey in stationMirrors && !isMuted && mediaPlayer == null) {
            currentMirrorIndex = 0
            startCurrentMirror()
        }
    }

    fun release() {
        stopAndReleaseStream()
    }

    private fun stopAndReleaseStream() {
        requestToken++
        mainHandler.removeCallbacks(prepareTimeoutRunnable)
        releasePlayerOnly()
        _isLiveStreamPlaying.value = false
    }

    private fun startCurrentMirror() {
        requestToken++
        val token = requestToken
        mainHandler.removeCallbacks(prepareTimeoutRunnable)
        releasePlayerOnly()
        _isLiveStreamPlaying.value = false

        val mirrors = stationMirrors[activeStationKey]
        if (isMuted || lifecyclePaused || mirrors == null || currentMirrorIndex >= mirrors.size || !hasNetworkConnection()) {
            return
        }

        val url = mirrors[currentMirrorIndex]
        val player = MediaPlayer()
        mediaPlayer = player
        isPrepared = false

        try {
            player.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            )
            player.setOnPreparedListener { mp ->
                if (token != requestToken || isMuted || lifecyclePaused) {
                    safeRelease(mp, prepared = true)
                    if (mediaPlayer === mp) mediaPlayer = null
                    return@setOnPreparedListener
                }
                isPrepared = true
                mainHandler.removeCallbacks(prepareTimeoutRunnable)
                _isLiveStreamPlaying.value = true
                applyPlayerVolume()
                try {
                    mp.start()
                } catch (_: Exception) {
                    advanceMirrorOrFallback()
                }
            }
            player.setOnInfoListener { _, what, _ ->
                if (token == requestToken) {
                    if (what == MediaPlayer.MEDIA_INFO_BUFFERING_END && isPrepared && !isMuted && !lifecyclePaused) {
                        _isLiveStreamPlaying.value = true
                        applyPlayerVolume()
                    }
                }
                false
            }
            player.setOnErrorListener { _, _, _ ->
                if (token == requestToken) {
                    mainHandler.removeCallbacks(prepareTimeoutRunnable)
                    advanceMirrorOrFallback()
                }
                true
            }
            player.setOnCompletionListener {
                if (token == requestToken) {
                    advanceMirrorOrFallback()
                }
            }
            player.setDataSource(url)
            player.prepareAsync()
            mainHandler.postDelayed(prepareTimeoutRunnable, PREPARE_TIMEOUT_MS)
        } catch (_: Exception) {
            mainHandler.removeCallbacks(prepareTimeoutRunnable)
            advanceMirrorOrFallback()
        }
    }

    private fun advanceMirrorOrFallback() {
        val mirrors = stationMirrors[activeStationKey] ?: run {
            releasePlayerOnly()
            _isLiveStreamPlaying.value = false
            return
        }
        currentMirrorIndex++
        if (!isMuted && !lifecyclePaused && currentMirrorIndex < mirrors.size) {
            startCurrentMirror()
        } else {
            releasePlayerOnly()
            _isLiveStreamPlaying.value = false
        }
    }

    private fun applyPlayerVolume() {
        val mp = mediaPlayer ?: return
        if (!_isLiveStreamPlaying.value || isMuted) return
        val pauseMult = if (isPaused) 0.22f else 1.0f
        val duckMult = if (isDucked) 0.56f else 1.0f
        val v = (baseVolume * 0.78f * pauseMult * duckMult).coerceIn(0f, 1f)
        try {
            mp.setVolume(v, v)
        } catch (_: Exception) {}
    }

    private fun releasePlayerOnly() {
        val mp = mediaPlayer
        val wasPrepared = isPrepared
        mediaPlayer = null
        isPrepared = false
        if (mp != null) safeRelease(mp, wasPrepared)
    }

    private fun safeRelease(mp: MediaPlayer, prepared: Boolean = false) {
        if (prepared) {
            try {
                if (mp.isPlaying) mp.stop()
            } catch (_: Exception) {}
        }
        try {
            mp.reset()
        } catch (_: Exception) {}
        try {
            mp.release()
        } catch (_: Exception) {}
    }

    private fun hasNetworkConnection(): Boolean {
        return try {
            val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                ?: return false
            val net = cm.activeNetwork ?: return false
            val caps = cm.getNetworkCapabilities(net) ?: return false
            caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
        } catch (_: Exception) {
            false
        }
    }

    companion object {
        private const val PREPARE_TIMEOUT_MS = 2500L
    }
}
