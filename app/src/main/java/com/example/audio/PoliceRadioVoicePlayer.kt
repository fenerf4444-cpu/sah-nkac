package com.example.audio

import android.content.Context
import android.media.AudioAttributes
import android.os.Bundle
import android.speech.tts.TextToSpeech
import java.util.Locale
import java.util.UUID
import java.util.concurrent.Executors

/**
 * Native Turkish police dispatch & megaphone voice synthesizer via Android TextToSpeech.
 * Uses USAGE_GAME + CONTENT_TYPE_SPEECH without requesting AudioFocus so live Turkish radio
 * streams continue smoothly in the background without pausing or stuttering.
 */
class PoliceRadioVoicePlayer(context: Context) : TextToSpeech.OnInitListener {

    private val appContext = context.applicationContext
    private val ttsExecutor = Executors.newSingleThreadExecutor()
    private var tts: TextToSpeech? = TextToSpeech(appContext, this)
    @Volatile
    private var isReady = false
    @Volatile
    private var ttsInitialized = false
    @Volatile
    private var activeLang = "tr"
    @Volatile
    private var released = false

    override fun onInit(status: Int) {
        if (released || status != TextToSpeech.SUCCESS) {
            isReady = false
            ttsInitialized = false
            return
        }
        ttsExecutor.execute {
            if (released) return@execute
            val engine = tts ?: return@execute
            ttsInitialized = true
            try {
                engine.setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_GAME)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build()
                )
                applyLocale(engine, activeLang)
            } catch (_: Exception) {
                isReady = false
            }
        }
    }

    fun setLanguage(lang: String) {
        val safe = if (lang in setOf("tr", "en", "de", "ar")) lang else "tr"
        activeLang = safe
        if (released) return
        ttsExecutor.execute {
            if (released || !ttsInitialized) return@execute
            val engine = tts ?: return@execute
            try {
                applyLocale(engine, safe)
            } catch (_: Exception) {}
        }
    }

    private fun applyLocale(engine: TextToSpeech, lang: String) {
        val targetLocale = when (lang) {
            "en" -> Locale.US
            "de" -> Locale.GERMANY
            "ar" -> Locale("ar", "SA")
            else -> Locale("tr", "TR")
        }
        val res = engine.setLanguage(targetLocale)
        if (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED) {
            try {
                val langVoices = engine.voices?.filter { it.locale?.language == targetLocale.language }.orEmpty()
                val bestVoice = langVoices.firstOrNull { !it.isNetworkConnectionRequired }
                    ?: langVoices.firstOrNull()
                if (bestVoice != null) {
                    engine.voice = bestVoice
                }
            } catch (_: Exception) {}
            isReady = true
        } else {
            isReady = false
        }
    }

    fun speak(text: String, kind: String, volume: Float) {
        if (released || !isReady || text.isBlank() || volume <= 0.01f) return
        val isMegaphone = kind == "megaphone"
        ttsExecutor.execute {
            if (released || !isReady) return@execute
            val engine = tts ?: return@execute
            try {
                if (!isMegaphone && engine.isSpeaking) {
                    return@execute
                }
                engine.setPitch(if (isMegaphone) 0.86f else 0.98f)
                engine.setSpeechRate(if (isMegaphone) 1.06f else 1.04f)
                val params = Bundle().apply {
                    putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume.coerceIn(0f, 1f))
                }
                val queueMode = if (isMegaphone) TextToSpeech.QUEUE_FLUSH else TextToSpeech.QUEUE_ADD
                engine.speak(text, queueMode, params, "sahin_police_${UUID.randomUUID()}")
            } catch (_: Exception) {}
        }
    }

    fun stop() {
        if (released) return
        ttsExecutor.execute {
            try {
                tts?.stop()
            } catch (_: Exception) {}
        }
    }

    fun release() {
        released = true
        isReady = false
        ttsExecutor.execute {
            try {
                tts?.stop()
                tts?.shutdown()
            } catch (_: Exception) {}
            tts = null
        }
        ttsExecutor.shutdown()
    }
}
