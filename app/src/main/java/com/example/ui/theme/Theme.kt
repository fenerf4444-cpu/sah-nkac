package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

private val SahinNightColorScheme = darkColorScheme(
    primary = SodiumAmber,
    onPrimary = MidnightNavy,
    primaryContainer = ElevatedCard,
    onPrimaryContainer = SodiumAmberSoft,
    secondary = BosphorusCyan,
    onSecondary = MidnightNavy,
    secondaryContainer = DeepAsphalt,
    onSecondaryContainer = InkPrimary,
    tertiary = SirenCrimson,
    onTertiary = InkPrimary,
    background = MidnightNavy,
    onBackground = InkPrimary,
    surface = DeepAsphalt,
    onSurface = InkPrimary,
    surfaceVariant = ElevatedCard,
    onSurfaceVariant = InkSecondary,
    outline = ElevatedCardBorder,
    error = SirenCrimson,
    onError = InkPrimary
)

@Composable
fun MyApplicationTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = SahinNightColorScheme,
        typography = Typography,
        content = content
    )
}
