package com.example.ui.theme

import android.graphics.BlurMaskFilter
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Tactile Neumorphism (Soft UI) + Frosted Glassmorphism Modifier:
 * Combines dual top-left light / bottom-right ambient shadows with a translucent
 * multi-stop glass fill and luminous specular border.
 */
fun Modifier.softGlassSurface(
    cornerRadius: Dp = 18.dp,
    accentColor: Color = GlassBorderLight,
    accentAlpha: Float = 0.22f,
    surfaceAlpha: Float = 0.80f,
    elevation: Dp = 6.dp,
    pressed: Boolean = false
): Modifier = this
    .drawBehind {
        val radiusPx = cornerRadius.toPx()
        val blurPx = elevation.toPx().coerceAtLeast(1f)
        val offPx = (elevation * 0.55f).toPx()
        drawIntoCanvas { canvas ->
            val frameworkPaint = Paint().asFrameworkPaint().apply {
                isAntiAlias = true
                style = android.graphics.Paint.Style.FILL
            }
            if (!pressed) {
                frameworkPaint.color = SoftUiHighlight.copy(alpha = 0.26f).toArgb()
                frameworkPaint.maskFilter = BlurMaskFilter(blurPx, BlurMaskFilter.Blur.NORMAL)
                canvas.nativeCanvas.drawRoundRect(
                    -offPx, -offPx, size.width - offPx * 0.4f, size.height - offPx * 0.4f,
                    radiusPx, radiusPx, frameworkPaint
                )

                frameworkPaint.color = SoftUiShadow.copy(alpha = 0.72f).toArgb()
                frameworkPaint.maskFilter = BlurMaskFilter(blurPx * 1.25f, BlurMaskFilter.Blur.NORMAL)
                canvas.nativeCanvas.drawRoundRect(
                    offPx * 0.6f, offPx * 0.6f, size.width + offPx, size.height + offPx,
                    radiusPx, radiusPx, frameworkPaint
                )
            } else {
                frameworkPaint.color = SoftUiShadow.copy(alpha = 0.55f).toArgb()
                frameworkPaint.maskFilter = BlurMaskFilter(blurPx * 0.7f, BlurMaskFilter.Blur.NORMAL)
                canvas.nativeCanvas.drawRoundRect(
                    0f, 0f, size.width, size.height,
                    radiusPx, radiusPx, frameworkPaint
                )
            }
        }
    }
    .clip(RoundedCornerShape(cornerRadius))
    .background(
        brush = if (pressed) {
            Brush.verticalGradient(
                listOf(
                    SoftUiShadow.copy(alpha = (surfaceAlpha + 0.08f).coerceAtMost(0.95f)),
                    SoftUiBase.copy(alpha = surfaceAlpha)
                )
            )
        } else {
            Brush.verticalGradient(
                listOf(
                    GlassTopTint.copy(alpha = surfaceAlpha),
                    GlassBottomTint.copy(alpha = (surfaceAlpha + 0.06f).coerceAtMost(0.94f))
                )
            )
        }
    )
    .border(
        width = 1.dp,
        brush = Brush.linearGradient(
            listOf(
                GlassBorderLight.copy(alpha = if (pressed) 0.10f else 0.30f),
                accentColor.copy(alpha = accentAlpha),
                SoftUiShadow.copy(alpha = 0.45f)
            )
        ),
        shape = RoundedCornerShape(cornerRadius)
    )

@Composable
fun SoftGlassCard(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 20.dp,
    accentColor: Color = BosphorusCyan,
    accentAlpha: Float = 0.24f,
    surfaceAlpha: Float = 0.84f,
    elevation: Dp = 7.dp,
    content: @Composable ColumnScope.() -> Unit
) {
    Column(
        modifier = modifier.softGlassSurface(
            cornerRadius = cornerRadius,
            accentColor = accentColor,
            accentAlpha = accentAlpha,
            surfaceAlpha = surfaceAlpha,
            elevation = elevation
        ),
        content = content
    )
}

@Composable
fun SoftGlassChip(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    accentColor: Color = SodiumAmber,
    leadingIcon: ImageVector? = null
) {
    Surface(
        onClick = onClick,
        color = Color.Transparent,
        shape = RoundedCornerShape(14.dp),
        modifier = modifier
            .defaultMinSize(minHeight = 48.dp)
            .softGlassSurface(
                cornerRadius = 14.dp,
                accentColor = if (selected) accentColor else GlassBorderLight,
                accentAlpha = if (selected) 0.72f else 0.18f,
                surfaceAlpha = if (selected) 0.90f else 0.72f,
                elevation = if (selected) 2.dp else 5.dp,
                pressed = selected
            )
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 13.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center
        ) {
            if (leadingIcon != null) {
                Icon(
                    imageVector = leadingIcon,
                    contentDescription = null,
                    tint = if (selected) accentColor else InkSecondary,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(Modifier.width(6.dp))
            }
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = if (selected) FontWeight.Bold else FontWeight.SemiBold,
                color = if (selected) accentColor else InkPrimary,
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
fun SoftGlassCircleButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    size: Dp = 48.dp,
    accentColor: Color = GlassBorderLight,
    surfaceAlpha: Float = 0.82f,
    pressed: Boolean = false,
    content: @Composable BoxScope.() -> Unit
) {
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .size(size)
            .softGlassSurface(
                cornerRadius = size / 2,
                accentColor = accentColor,
                accentAlpha = if (pressed) 0.75f else 0.28f,
                surfaceAlpha = surfaceAlpha,
                elevation = if (pressed) 2.dp else 6.dp,
                pressed = pressed
            )
            .clip(CircleShape)
            .clickable(onClick = onClick),
        content = content
    )
}
