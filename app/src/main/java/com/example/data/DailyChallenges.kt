package com.example.data

import com.example.model.DailyChallengeProgress
import com.example.model.GameTelemetry
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

enum class ChallengeKind {
    DRIFT_SCORE,
    DISTANCE_M,
    NEAR_MISS,
    COPS_WRECKED,
    DRIFT_ANGLE,
    SURVIVE_SEC
}

data class DailyChallengeDef(
    val id: String,
    val kind: ChallengeKind,
    val target: Int,
    val rewardCoins: Int
)

object DailyChallenges {
    private val pool = listOf(
        DailyChallengeDef("drift_2500", ChallengeKind.DRIFT_SCORE, 2500, 450),
        DailyChallengeDef("drift_4500", ChallengeKind.DRIFT_SCORE, 4500, 750),
        DailyChallengeDef("dist_1500", ChallengeKind.DISTANCE_M, 1500, 400),
        DailyChallengeDef("dist_3000", ChallengeKind.DISTANCE_M, 3000, 700),
        DailyChallengeDef("nearmiss_6", ChallengeKind.NEAR_MISS, 6, 450),
        DailyChallengeDef("nearmiss_12", ChallengeKind.NEAR_MISS, 12, 800),
        DailyChallengeDef("cops_2", ChallengeKind.COPS_WRECKED, 2, 550),
        DailyChallengeDef("angle_42", ChallengeKind.DRIFT_ANGLE, 42, 500),
        DailyChallengeDef("survive_90", ChallengeKind.SURVIVE_SEC, 90, 600)
    )

    fun todayKey(nowMs: Long = System.currentTimeMillis()): String {
        return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date(nowMs))
    }

    fun defsForDate(dateKey: String): List<DailyChallengeDef> {
        val hash = dateKey.hashCode() and 0x7fffffff
        val byKind = listOf(
            pool.filter { it.kind == ChallengeKind.DRIFT_SCORE || it.kind == ChallengeKind.DRIFT_ANGLE },
            pool.filter { it.kind == ChallengeKind.DISTANCE_M || it.kind == ChallengeKind.SURVIVE_SEC },
            pool.filter { it.kind == ChallengeKind.NEAR_MISS || it.kind == ChallengeKind.COPS_WRECKED }
        )
        return byKind.mapIndexed { idx, bucket ->
            bucket[(hash + idx * 7) % bucket.size]
        }
    }

    fun ensureToday(current: DailyChallengeProgress, today: String = todayKey()): DailyChallengeProgress {
        if (current.dateKey == today && current.progressMap.isNotEmpty()) return current
        val defs = defsForDate(today)
        return DailyChallengeProgress(
            dateKey = today,
            progressMap = defs.associate { it.id to 0 },
            claimedIds = emptySet()
        )
    }

    fun applyRun(
        current: DailyChallengeProgress,
        telemetry: GameTelemetry,
        today: String = todayKey()
    ): DailyChallengeProgress {
        val base = ensureToday(current, today)
        val defs = defsForDate(today)
        val nextMap = base.progressMap.toMutableMap()
        for (def in defs) {
            val prev = nextMap[def.id] ?: 0
            val nextVal = when (def.kind) {
                ChallengeKind.DRIFT_SCORE -> maxOf(prev, telemetry.bestDrift)
                ChallengeKind.DISTANCE_M -> prev + telemetry.distanceM.coerceAtLeast(0)
                ChallengeKind.NEAR_MISS -> prev + telemetry.nearMiss.coerceAtLeast(0)
                ChallengeKind.COPS_WRECKED -> prev + telemetry.copsWrecked.coerceAtLeast(0)
                ChallengeKind.DRIFT_ANGLE -> maxOf(prev, telemetry.maxDriftAngle)
                ChallengeKind.SURVIVE_SEC -> maxOf(prev, telemetry.elapsed)
            }
            nextMap[def.id] = nextVal.coerceAtMost(def.target)
        }
        return base.copy(progressMap = nextMap)
    }

    fun isCompleted(progress: DailyChallengeProgress, def: DailyChallengeDef): Boolean {
        return (progress.progressMap[def.id] ?: 0) >= def.target
    }

    fun isClaimable(progress: DailyChallengeProgress, def: DailyChallengeDef): Boolean {
        return isCompleted(progress, def) && !progress.claimedIds.contains(def.id)
    }
}
