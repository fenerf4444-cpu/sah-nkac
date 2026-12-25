package com.example.ui.auth

import android.app.Activity
import android.content.Context
import android.util.Log
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.filled.CloudSync
import androidx.compose.material.icons.filled.DirectionsCar
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Security
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import com.example.R
import com.example.ui.i18n.AppStrings
import com.example.ui.theme.*
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential.Companion.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
import com.google.firebase.Firebase
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.auth.auth
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext

fun attemptAutoSignIn(
    context: Context,
    credentialManager: CredentialManager,
    onAuthSuccess: () -> Unit,
    onUnauthenticated: () -> Unit,
    scope: CoroutineScope
) {
    if (Firebase.auth.currentUser != null) {
        onAuthSuccess()
        return
    }
    val clientId = try {
        context.getString(R.string.default_web_client_id)
    } catch (_: Exception) {
        onUnauthenticated()
        return
    }
    val googleIdOption = GetGoogleIdOption.Builder()
        .setFilterByAuthorizedAccounts(true)
        .setServerClientId(clientId)
        .setAutoSelectEnabled(true)
        .build()
    val request = GetCredentialRequest.Builder()
        .addCredentialOption(googleIdOption)
        .build()
    scope.launch {
        try {
            val cred = credentialManager.getCredential(context, request).credential
            if (cred is CustomCredential && cred.type == TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                val token = GoogleIdTokenCredential.createFrom(cred.data).idToken
                Firebase.auth.signInWithCredential(GoogleAuthProvider.getCredential(token, null)).await()
                onAuthSuccess()
            } else {
                onUnauthenticated()
            }
        } catch (_: Exception) {
            onUnauthenticated()
        }
    }
}

fun onGoogleSignInClicked(
    context: Context,
    credentialManager: CredentialManager,
    onAuthSuccess: () -> Unit,
    onAuthError: (String) -> Unit,
    scope: CoroutineScope,
    onAuthCancelled: () -> Unit = {}
) {
    val clientId = try {
        context.getString(R.string.default_web_client_id)
    } catch (_: Exception) {
        onAuthError("Google Sign-In configuration missing: default_web_client_id not found")
        return
    }
    val activity = context as? Activity
    if (activity == null) {
        onAuthError("Sign in requires an Activity context")
        return
    }
    val signInOption = GetSignInWithGoogleOption.Builder(serverClientId = clientId).build()
    val request = GetCredentialRequest.Builder()
        .addCredentialOption(signInOption)
        .build()
    scope.launch {
        try {
            val cred = credentialManager.getCredential(activity, request).credential
            if (cred is CustomCredential && cred.type == TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                val token = GoogleIdTokenCredential.createFrom(cred.data).idToken
                Firebase.auth.signInWithCredential(GoogleAuthProvider.getCredential(token, null)).await()
                onAuthSuccess()
            } else {
                onAuthError("Unexpected credential type")
            }
        } catch (e: GetCredentialCancellationException) {
            Log.w("Auth", "Google Sign-In flow cancelled or dismissed: ${e.message}", e)
            onAuthCancelled()
        } catch (e: Exception) {
            Log.e("Auth", "Google Sign-In failed", e)
            onAuthError(e.localizedMessage ?: "Sign in failed")
        }
    }
}

fun signOutFromFirebase(
    credentialManager: CredentialManager,
    scope: CoroutineScope,
    onSignOutComplete: () -> Unit = {}
) {
    scope.launch {
        withContext(NonCancellable) {
            try {
                credentialManager.clearCredentialState(ClearCredentialStateRequest())
            } catch (e: Exception) {
                Log.w("Auth", "Failed to clear credential state: ${e.message}")
            } finally {
                Firebase.auth.signOut()
                onSignOutComplete()
            }
        }
    }
}

data class CloudAuthCopy(
    val title: String,
    val subtitle: String,
    val cloudPitch: String,
    val securityNote: String,
    val buttonLabel: String,
    val checkingLabel: String,
    val accountSectionTitle: String,
    val cloudSyncedLabel: String,
    val cloudSyncingLabel: String,
    val cloudErrorLabel: String,
    val signOutButton: String,
    val recentRunsTitle: String,
    val noRunsYet: String,
    val victoryTag: String,
    val bustedTag: String,
    val guestPlayButton: String,
    val guestNote: String,
    val guestModeLabel: String,
    val guestAccountSubtitle: String,
    val guestSignInButton: String,
    val guestHistoryEmpty: String
) {
    companion object {
        fun of(lang: String): CloudAuthCopy = when (lang) {
            "en" -> CloudAuthCopy(
                title = "SAHIN DRIFT CLOUD",
                subtitle = "Ankara • Istanbul • Izmir Night Escape",
                cloudPitch = "Sign in with Google to sync your garage cars, coins, 30 Night Shift chapters, and run records across devices.",
                securityNote = "Zero-trust per-driver Firestore sync",
                buttonLabel = "Sign in with Google",
                checkingLabel = "Checking session...",
                accountSectionTitle = "Driver Profile & Cloud Save",
                cloudSyncedLabel = "Cloud Synced",
                cloudSyncingLabel = "Syncing...",
                cloudErrorLabel = "Sync Warning",
                signOutButton = "Sign Out",
                recentRunsTitle = "Recent Cloud Runs",
                noRunsYet = "Finish a chase or mission to record your first cloud telemetry log.",
                victoryTag = "ESCAPED",
                bustedTag = "BUSTED",
                guestPlayButton = "Play as Guest",
                guestNote = "Saved locally on this device. Connect Google anytime in Settings.",
                guestModeLabel = "Guest Driver (Local Save)",
                guestAccountSubtitle = "Sign in to back up progress to the cloud",
                guestSignInButton = "Connect Google",
                guestHistoryEmpty = "Guest mode saves career stats on this device. Connect Google to sync cloud run logs."
            )
            "de" -> CloudAuthCopy(
                title = "SAHIN DRIFT CLOUD",
                subtitle = "Ankara • Istanbul • Izmir Nachtflucht",
                cloudPitch = "Melde dich mit Google an, um Garage, Münzen, 30 Nachtschicht-Kapitel und Fahrten geräteübergreifend zu synchronisieren.",
                securityNote = "Sichere Cloud-Speicherung pro Fahrer",
                buttonLabel = "Mit Google anmelden",
                checkingLabel = "Sitzung wird geprüft...",
                accountSectionTitle = "Fahrerprofil & Cloud-Speicher",
                cloudSyncedLabel = "Cloud Synchron",
                cloudSyncingLabel = "Synchronisiere...",
                cloudErrorLabel = "Sync-Warnung",
                signOutButton = "Abmelden",
                recentRunsTitle = "Letzte Cloud-Fahrten",
                noRunsYet = "Beende eine Verfolgungsjagd, um deinen ersten Cloud-Lauf zu speichern.",
                victoryTag = "ENTKOMMEN",
                bustedTag = "GESCHNAPPT",
                guestPlayButton = "Als Gast spielen",
                guestNote = "Wird lokal auf diesem Gerät gespeichert. Google-Konto jederzeit verbindbar.",
                guestModeLabel = "Gast-Fahrer (Lokal)",
                guestAccountSubtitle = "Anmelden für Cloud-Sicherung",
                guestSignInButton = "Google verbinden",
                guestHistoryEmpty = "Im Gastmodus werden Statistiken lokal gespeichert. Verbinde Google für Cloud-Fahrten."
            )
            "ar" -> CloudAuthCopy(
                title = "سحابة شاهين دريفت",
                subtitle = "أنقرة • إسطنبول • إزمير مطاردة الليل",
                cloudPitch = "سجّل الدخول بحساب Google لمزامنة الكراج والعملات ومراحل المناوبة الليلية وسجل المطاردات.",
                securityNote = "مزامنة سحابية آمنة لكل سائق",
                buttonLabel = "تسجيل الدخول عبر Google",
                checkingLabel = "جاري التحقق من الجلسة...",
                accountSectionTitle = "ملف السائق والحفظ السحابي",
                cloudSyncedLabel = "متزامن سحابياً",
                cloudSyncingLabel = "جاري المزامنة...",
                cloudErrorLabel = "تحذير المزامنة",
                signOutButton = "تسجيل الخروج",
                recentRunsTitle = "أحدث المطاردات السحابية",
                noRunsYet = "أكمل جولة لتسجيل أول سجل مطاردة في السحابة.",
                victoryTag = "نجاح",
                bustedTag = "تم القبض",
                guestPlayButton = "اللعب كضيف",
                guestNote = "يُحفظ التقدم محلياً على الجهاز. يمكنك ربط Google لاحقاً من الإعدادات.",
                guestModeLabel = "سائق ضيف (حفظ محلي)",
                guestAccountSubtitle = "سجّل الدخول لمزامنة التقدم سحابياً",
                guestSignInButton = "ربط Google",
                guestHistoryEmpty = "في وضع الضيف يتم الحفظ محلياً. اربط Google لعرض سجل المطاردات السحابية."
            )
            else -> CloudAuthCopy(
                title = "ŞAHİN DRİFT BULUT",
                subtitle = "Ankara • İstanbul • İzmir Gece Kaçışı",
                cloudPitch = "Garajındaki araçları, paranı, 30 Gece Vardiyası yıldızlarını ve koşu geçmişini cihazlar arasında eşitlemek için Google ile giriş yap.",
                securityNote = "Her sürücüye özel güvenli Firestore bulut kaydı",
                buttonLabel = "Google ile Giriş Yap",
                checkingLabel = "Oturum kontrol ediliyor...",
                accountSectionTitle = "Sürücü Profili & Bulut Kaydı",
                cloudSyncedLabel = "Bulut Eşitlendi",
                cloudSyncingLabel = "Eşitleniyor...",
                cloudErrorLabel = "Eşitleme Uyarısı",
                signOutButton = "Çıkış Yap",
                recentRunsTitle = "Son Bulut Koşuları",
                noRunsYet = "İlk bulut sürüş kaydını oluşturmak için bir kaçış veya görev tamamla.",
                victoryTag = "KAÇIŞ",
                bustedTag = "YAKALANDI",
                guestPlayButton = "Misafir Olarak Oyna",
                guestNote = "İlerlemen cihazında güvenle saklanır; istediğin zaman Ayarlar'dan Google bağlayabilirsin.",
                guestModeLabel = "Misafir Sürücü (Yerel Kayıt)",
                guestAccountSubtitle = "İlerlemeni buluta yedeklemek için Google ile bağlan",
                guestSignInButton = "Google Bağla",
                guestHistoryEmpty = "Misafir modunda veriler cihazda saklanır. Bulut koşu geçmişi için Google hesabını bağla."
            )
        }
    }
}

@Composable
fun AuthScreen(
    language: String,
    isAutoSigningIn: Boolean,
    onSelectLanguage: (String) -> Unit,
    onAuthSuccess: () -> Unit,
    onGuestPlay: () -> Unit = {}
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val credentialManager = remember(context) { CredentialManager.create(context) }
    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    val copy = remember(language) { CloudAuthCopy.of(language) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MidnightNavy.copy(alpha = 0.72f))
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(20.dp),
        contentAlignment = Alignment.Center
    ) {
        SoftGlassCard(
            cornerRadius = 26.dp,
            accentColor = BosphorusCyan,
            accentAlpha = 0.42f,
            surfaceAlpha = 0.90f,
            elevation = 12.dp,
            modifier = Modifier
                .widthIn(max = 460.dp)
                .fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(22.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Surface(
                        color = SirenCrimson.copy(alpha = 0.22f),
                        shape = RoundedCornerShape(10.dp),
                        border = BorderStroke(1.dp, SirenCrimson.copy(alpha = 0.7f))
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.DirectionsCar,
                                contentDescription = null,
                                tint = SodiumAmber,
                                modifier = Modifier.size(16.dp)
                            )
                            Text(
                                text = AppStrings.of(language).appTitle,
                                style = MaterialTheme.typography.labelLarge,
                                color = InkPrimary,
                                fontWeight = FontWeight.ExtraBold
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        AppStrings.supportedLanguages.forEach { (code, shortLabel) ->
                            val selected = language == code
                            Surface(
                                onClick = { onSelectLanguage(code) },
                                shape = RoundedCornerShape(8.dp),
                                color = if (selected) BosphorusCyan.copy(alpha = 0.24f) else SoftUiBase,
                                border = BorderStroke(1.dp, if (selected) BosphorusCyan else GlassBorderLight.copy(alpha = 0.2f))
                            ) {
                                Text(
                                    text = shortLabel,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (selected) BosphorusCyan else InkSecondary,
                                    fontWeight = FontWeight.Bold,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 5.dp)
                                )
                            }
                        }
                    }
                }

                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = copy.title,
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Black,
                        color = InkPrimary,
                        textAlign = TextAlign.Center
                    )
                    Text(
                        text = copy.subtitle,
                        style = MaterialTheme.typography.labelMedium,
                        color = BosphorusCyan,
                        textAlign = TextAlign.Center
                    )
                }

                Text(
                    text = copy.cloudPitch,
                    style = MaterialTheme.typography.bodyMedium,
                    color = InkSecondary,
                    textAlign = TextAlign.Center
                )

                Surface(
                    color = SoftUiBase.copy(alpha = 0.8f),
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, BosphorusCyan.copy(alpha = 0.28f)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.CloudSync,
                            contentDescription = null,
                            tint = EmeraldSuccess,
                            modifier = Modifier.size(20.dp)
                        )
                        Text(
                            text = copy.securityNote,
                            style = MaterialTheme.typography.labelMedium,
                            color = InkPrimary,
                            modifier = Modifier.weight(1f)
                        )
                        Icon(
                            imageVector = Icons.Default.Security,
                            contentDescription = null,
                            tint = SodiumAmber,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }

                if (errorMessage != null) {
                    Surface(
                        color = SirenCrimson.copy(alpha = 0.16f),
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, SirenCrimson.copy(alpha = 0.65f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = errorMessage!!,
                            style = MaterialTheme.typography.bodySmall,
                            color = InkPrimary,
                            modifier = Modifier.padding(10.dp)
                        )
                    }
                }

                val busy = isLoading || isAutoSigningIn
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
                            elevation = 8.dp
                        )
                        .background(
                            Brush.horizontalGradient(listOf(SodiumAmber, SodiumAmberSoft, SodiumAmber)),
                            RoundedCornerShape(16.dp)
                        )
                        .clip(RoundedCornerShape(16.dp))
                        .clickable(enabled = !busy) {
                            errorMessage = null
                            isLoading = true
                            onGoogleSignInClicked(
                                context = context,
                                credentialManager = credentialManager,
                                onAuthSuccess = {
                                    isLoading = false
                                    onAuthSuccess()
                                },
                                onAuthError = { msg ->
                                    isLoading = false
                                    errorMessage = msg
                                },
                                scope = scope,
                                onAuthCancelled = {
                                    isLoading = false
                                }
                            )
                        }
                        .testTag("google_sign_in_button")
                ) {
                    if (busy) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(20.dp),
                                color = MidnightNavy,
                                strokeWidth = 2.5.dp
                            )
                            Text(
                                text = copy.checkingLabel,
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold,
                                color = MidnightNavy
                            )
                        }
                    } else {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.Login,
                                contentDescription = copy.buttonLabel,
                                tint = MidnightNavy,
                                modifier = Modifier.size(20.dp)
                            )
                            Text(
                                text = copy.buttonLabel,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.ExtraBold,
                                color = MidnightNavy
                            )
                        }
                    }
                }

                OutlinedButton(
                    onClick = onGuestPlay,
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.2.dp, BosphorusCyan.copy(alpha = 0.72f)),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = BosphorusCyan.copy(alpha = 0.14f),
                        contentColor = InkPrimary
                    ),
                    modifier = Modifier
                        .fillMaxWidth()
                        .defaultMinSize(minHeight = 50.dp)
                        .testTag("guest_play_button")
                ) {
                    Icon(
                        imageVector = Icons.Default.PlayArrow,
                        contentDescription = copy.guestPlayButton,
                        tint = BosphorusCyan,
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = copy.guestPlayButton,
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = InkPrimary
                    )
                }

                Text(
                    text = copy.guestNote,
                    style = MaterialTheme.typography.labelSmall,
                    color = InkMuted,
                    textAlign = TextAlign.Center
                )
            }
        }
    }
}
