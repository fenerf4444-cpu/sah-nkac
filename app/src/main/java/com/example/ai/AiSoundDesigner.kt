package com.example.ai

import android.util.Log
import com.example.model.AiAcousticProfile
import com.google.firebase.Firebase
import com.google.firebase.ai.GenerativeModel
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.QuotaExceededException
import com.google.firebase.ai.type.RequestTimeoutException
import com.google.firebase.ai.type.Schema
import com.google.firebase.ai.type.ServerException
import com.google.firebase.ai.type.ThinkingLevel
import com.google.firebase.ai.type.content
import com.google.firebase.ai.type.generationConfig
import com.google.firebase.ai.type.thinkingConfig
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withTimeout
import org.json.JSONObject

private const val TAG = "AiSoundDesigner"
private const val PRIMARY_TIMEOUT_MS = 25_000L
private const val FALLBACK_TIMEOUT_MS = 35_000L

private val TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:429|503|504)\\b")
private val NON_TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:400|401|403)\\b")
private val TRANSIENT_SERVER_ERROR_PHRASES = listOf(
    "unavailable",
    "overloaded",
    "high demand",
    "resource exhausted",
    "resource_exhausted",
    "quota",
    "rate limit",
    "too many requests",
    "deadline exceeded",
)

sealed interface AiSoundUiState {
    data object Idle : AiSoundUiState
    data object Loading : AiSoundUiState
    data class Success(val profile: AiAcousticProfile) : AiSoundUiState
    data class Error(val message: String) : AiSoundUiState
}

class AiSoundDesigner {
    private val profileSchema = Schema.obj(
        properties = mapOf(
            "displayName" to Schema.string(description = "Short punchy custom exhaust tune name (max 28 chars)"),
            "tunerNote" to Schema.string(description = "One-sentence sound engineer description of the exhaust and turbo character"),
            "pitchMul" to Schema.double(description = "Engine fundamental pitch multiplier between 0.72 and 1.38"),
            "volMul" to Schema.double(description = "Exhaust body volume multiplier between 0.85 and 1.48"),
            "cutoffAdd" to Schema.double(description = "Lowpass openness boost in Hz between -180 and 1600"),
            "crackAdd" to Schema.integer(description = "Extra exhaust crack/pop count per overrun burst between 0 and 6"),
            "popGain" to Schema.double(description = "Popcorn crackle loudness between 0.50 and 1.65"),
            "turboBoost" to Schema.double(description = "Turbo spool whine and flutter gain multiplier between 0.60 and 2.15"),
            "lopeMul" to Schema.double(description = "Idle cam lope chop multiplier between 0.80 and 2.30"),
            "flutterCount" to Schema.integer(description = "STUTUTU compressor surge pulse count between 2 and 7"),
            "spoolFreqHz" to Schema.double(description = "Peak turbo compressor whistle frequency in Hz between 1700 and 5200"),
            "pipeRaspQ" to Schema.double(description = "Metallic straight-pipe rasp resonance Q factor between 1.0 and 5.2"),
            "flameLenMul" to Schema.double(description = "Tailpipe flame plume length/intensity multiplier between 0.75 and 2.20"),
            "crackDecay" to Schema.double(description = "Exhaust crack decay time in seconds between 0.055 and 0.175"),
            "whooshGain" to Schema.double(description = "Fuel-ignition fireball whoosh tail loudness between 0.25 and 1.45")
        )
    )

    private val systemPrompt = content {
        text(
            "You are an automotive acoustic engineer and WebAudio DSP tuner specializing in heavily modified " +
                "classic Turkish sedans (Tofas Sahin, Dogan SLX, Murat 131, Renault 9, Fiat Egea Turbo). " +
                "Translate the driver's description of an exhaust/turbo setup into realistic DSP acoustic parameters " +
                "that respect every numeric range in the JSON schema. Respond in the requested language for " +
                "displayName and tunerNote. Make popcorn/fire/patlak egzoz tunes explosive with higher crackAdd, " +
                "popGain, whooshGain, and flameLenMul; make turbo/stututu tunes rich in turboBoost, flutterCount, " +
                "and spoolFreqHz."
        )
    }

    private fun buildConfig(level: ThinkingLevel) = generationConfig {
        responseMimeType = "application/json"
        responseSchema = profileSchema
        maxOutputTokens = 4096
        thinkingConfig = thinkingConfig {
            thinkingLevel = level
        }
    }

    private val primaryModel by lazy {
        Firebase.ai.generativeModel(
            modelName = "gemini-4-hydrogen",
            generationConfig = buildConfig(ThinkingLevel.LOW),
            systemInstruction = systemPrompt
        )
    }

    private val fallbackModel by lazy {
        Firebase.ai.generativeModel(
            modelName = "gemini-3.5-flash-lite",
            generationConfig = buildConfig(ThinkingLevel.MINIMAL),
            systemInstruction = systemPrompt
        )
    }

    private fun isTransientAiFailure(e: Exception): Boolean {
        if (e is RequestTimeoutException || e is QuotaExceededException) return true
        if (e is ServerException) {
            val msg = e.message.orEmpty().lowercase()
            if ("app check" in msg || NON_TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(msg)) {
                return false
            }
            return TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(msg) ||
                TRANSIENT_SERVER_ERROR_PHRASES.any { phrase -> phrase in msg }
        }
        return false
    }

    private suspend fun <T> runWithFallback(block: suspend (GenerativeModel) -> T): T {
        try {
            return withTimeout(PRIMARY_TIMEOUT_MS) { block(primaryModel) }
        } catch (e: TimeoutCancellationException) {
            currentCoroutineContext().ensureActive()
            Log.w(TAG, "Primary model timed out after ${PRIMARY_TIMEOUT_MS}ms; falling back", e)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            if (!isTransientAiFailure(e)) throw e
            Log.w(TAG, "Primary model hit transient error; falling back", e)
        }
        return withTimeout(FALLBACK_TIMEOUT_MS) { block(fallbackModel) }
    }

    suspend fun designExhaustProfile(
        userPrompt: String,
        carName: String,
        language: String
    ): AiAcousticProfile {
        val langLabel = when (language) {
            "en" -> "English"
            "de" -> "German"
            "ar" -> "Arabic"
            else -> "Turkish"
        }
        val prompt = buildString {
            append("Vehicle: ").append(carName).append('\n')
            append("Output language for displayName and tunerNote: ").append(langLabel).append('\n')
            append("Driver request: ").append(userPrompt.trim()).append('\n')
            append("Generate a realistic, punchy DSP acoustic tuning profile matching this request.")
        }

        val rawJson = runWithFallback { model ->
            val sb = StringBuilder()
            model.generateContentStream(prompt).collect { chunk ->
                val delta = chunk.text
                if (!delta.isNullOrEmpty()) {
                    sb.append(delta)
                }
            }
            sb.toString().trim()
        }

        if (rawJson.isEmpty()) {
            throw IllegalStateException("AI returned an empty sound profile.")
        }

        return parseProfileJson(rawJson, userPrompt.trim())
    }

    internal fun parseProfileJson(rawJson: String, sourcePrompt: String = ""): AiAcousticProfile {
        val j = JSONObject(rawJson)
        return AiAcousticProfile(
            displayName = j.optString("displayName", "AI Custom Tune").take(36).ifBlank { "AI Custom Tune" },
            tunerNote = j.optString("tunerNote", "").take(140),
            pitchMul = j.optDouble("pitchMul", 1.0).toFloat().coerceIn(0.72f, 1.38f),
            volMul = j.optDouble("volMul", 1.15).toFloat().coerceIn(0.85f, 1.48f),
            cutoffAdd = j.optDouble("cutoffAdd", 600.0).toFloat().coerceIn(-180f, 1600f),
            crackAdd = j.optInt("crackAdd", 3).coerceIn(0, 6),
            popGain = j.optDouble("popGain", 1.18).toFloat().coerceIn(0.50f, 1.65f),
            turboBoost = j.optDouble("turboBoost", 1.45).toFloat().coerceIn(0.60f, 2.15f),
            lopeMul = j.optDouble("lopeMul", 1.35).toFloat().coerceIn(0.80f, 2.30f),
            flutterCount = j.optInt("flutterCount", 4).coerceIn(2, 7),
            spoolFreqHz = j.optDouble("spoolFreqHz", 3150.0).toFloat().coerceIn(1700f, 5200f),
            pipeRaspQ = j.optDouble("pipeRaspQ", 2.8).toFloat().coerceIn(1.0f, 5.2f),
            flameLenMul = j.optDouble("flameLenMul", 1.45).toFloat().coerceIn(0.75f, 2.20f),
            crackDecay = j.optDouble("crackDecay", 0.105).toFloat().coerceIn(0.055f, 0.175f),
            whooshGain = j.optDouble("whooshGain", 0.90).toFloat().coerceIn(0.25f, 1.45f),
            prompt = sourcePrompt.take(140)
        )
    }
}
