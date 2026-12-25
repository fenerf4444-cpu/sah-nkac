package com.example.data

import androidx.annotation.Keep
import com.example.model.UserProgress
import com.google.firebase.Timestamp
import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.IgnoreExtraProperties
import com.google.firebase.firestore.ServerTimestamp
import kotlinx.coroutines.flow.Flow

sealed interface UiState<out T> {
    data object Loading : UiState<Nothing>
    data class Success<T>(val data: T) : UiState<T>
    data class Error(val message: String) : UiState<Nothing>
}

sealed interface CloudSaveSnapshot {
    data object Missing : CloudSaveSnapshot
    data class Exists(
        val progress: UserProgress,
        val displayName: String
    ) : CloudSaveSnapshot
}

@Keep
@IgnoreExtraProperties
data class CloudRunRecord(
    @DocumentId val id: String = "",
    val city: String = "ankara",
    val gameMode: String = "endless",
    val carId: String = "sahin",
    val score: Long = 0L,
    val bestDrift: Long = 0L,
    val copsWrecked: Long = 0L,
    val nearMiss: Long = 0L,
    val elapsedSec: Long = 0L,
    val earnedCoins: Long = 0L,
    val victory: Boolean = false,
    @ServerTimestamp val createdAt: Timestamp? = null
)

interface CloudSyncBackend {
    fun observeUserSave(userId: String): Flow<CloudSaveSnapshot>
    fun observeRunHistory(userId: String): Flow<List<CloudRunRecord>>
    suspend fun saveProgress(
        userId: String,
        displayName: String,
        progress: UserProgress,
        createIfMissing: Boolean = true
    ): Result<Unit>
    suspend fun recordRun(userId: String, record: CloudRunRecord): Result<Unit>
    suspend fun deleteRun(userId: String, runId: String): Result<Unit>
}
