export const MODERN_ANDROID_KOTLIN_CODE = `// Modernized Android 14+ (API 34+) Grass Live Wallpaper Service
// Replaces deprecated RenderScript (Grass-ICS) with OpenGL ES 3.0 + 60/120Hz delta-time physics

package com.modern.wallpaper.grass

import android.opengl.GLES30
import android.opengl.GLSurfaceView
import android.service.wallpaper.WallpaperService
import android.view.MotionEvent
import android.view.SurfaceHolder
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10
import kotlin.math.*

class GrassWallpaperService : WallpaperService() {
    override fun onCreateEngine(): Engine = GrassEngine()

    inner class GrassEngine : Engine() {
        private var glSurfaceView: WallpaperGLSurfaceView? = null
        private lateinit var renderer: GrassGLRenderer

        override fun onCreate(surfaceHolder: SurfaceHolder) {
            super.onCreate(surfaceHolder)
            setTouchEventsEnabled(true) // Enable interactive touch bending & particles
            renderer = GrassGLRenderer()
            glSurfaceView = WallpaperGLSurfaceView(this@GrassWallpaperService).apply {
                setEGLContextClientVersion(3)
                setRenderer(renderer)
                renderMode = GLSurfaceView.RENDERMODE_CONTINUOUSLY
            }
        }

        override fun onTouchEvent(event: MotionEvent) {
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE -> {
                    renderer.onTouch(event.x, event.y, isDown = true)
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    renderer.onTouch(event.x, event.y, isDown = false)
                }
            }
            super.onTouchEvent(event)
        }

        override fun onOffsetsChanged(
            xOffset: Float, yOffset: Float,
            xOffsetStep: Float, yOffsetStep: Float,
            xPixelOffset: Int, yPixelOffset: Int
        ) {
            renderer.setParallaxOffset(xOffset)
        }

        override fun onVisibilityChanged(visible: Boolean) {
            super.onVisibilityChanged(visible)
            if (visible) glSurfaceView?.onResume() else glSurfaceView?.onPause()
        }

        override fun onDestroy() {
            super.onDestroy()
            glSurfaceView?.onDestroy()
        }

        inner class WallpaperGLSurfaceView(context: android.content.Context) :
            GLSurfaceView(context) {
            override fun getHolder(): SurfaceHolder = surfaceHolder
            fun onDestroy() = super.onDetachedFromWindow()
        }
    }
}

class GrassGLRenderer : GLSurfaceView.Renderer {
    @Volatile private var touchX = -9999f
    @Volatile private var touchY = -9999f
    @Volatile private var touchActive = false
    @Volatile private var xOffset = 0.5f

    private var width = 1080
    private var height = 2400
    private var lastFrameNs = System.nanoTime()
    private var windClock = 0f

    private data class Blade(
        val xNorm: Float, val segments: Int, val scale: Float,
        val lenX: Float, val lenY: Float, val hardness: Float,
        val restOffset: Float, var angle: Float = 0f,
        var touchOffset: Float = 0f, var touchVel: Float = 0f,
        val h: Float, val s: Float, val b: Float
    )

    private val blades = List(340) { i ->
        val raw = (Math.random().toFloat() * 4f + 4.2f)
        Blade(
            xNorm = Math.random().toFloat() * 1.32f - 0.16f,
            segments = (raw / 0.5f).roundToInt().coerceIn(8, 16),
            scale = 3.6f / (raw / 0.5f) + (Math.random().toFloat() * 0.55f + 0.22f) * 0.5f,
            lenX = (Math.random().toFloat() * 4.2f + 2.8f) * 0.5f * raw,
            lenY = (Math.random().toFloat() * 5.2f + 2.5f) * 0.5f * raw,
            hardness = (Math.random().toFloat() * 0.95f + 0.25f) * 0.5f,
            restOffset = Math.random().toFloat() * 0.22f - 0.11f,
            h = 0.20f + Math.random().toFloat() * 0.028f,
            s = 0.78f + Math.random().toFloat() * 0.22f,
            b = 0.36f + Math.random().toFloat() * 0.64f
        )
    }

    fun onTouch(x: Float, y: Float, isDown: Boolean) {
        touchX = x; touchY = y; touchActive = isDown
    }

    fun setParallaxOffset(offset: Float) { xOffset = offset }

    override fun onSurfaceCreated(gl: GL10?, config: EGLConfig?) {
        GLES30.glEnable(GLES30.GL_BLEND)
        GLES30.glBlendFunc(GLES30.GL_SRC_ALPHA, GLES30.GL_ONE_MINUS_SRC_ALPHA)
        lastFrameNs = System.nanoTime()
    }

    override fun onSurfaceChanged(gl: GL10?, w: Int, h: Int) {
        width = w; height = h
        GLES30.glViewport(0, 0, w, h)
    }

    override fun onDrawFrame(gl: GL10?) {
        val nowNs = System.nanoTime()
        val dt = ((nowNs - lastFrameNs) / 1_000_000_000f).coerceIn(0.001f, 0.05f)
        lastFrameNs = nowNs
        windClock += dt * 0.055f

        val stiffness = 18f
        val damping = 4.8f
        val radius = 160f

        for (blade in blades) {
            val baseX = blade.xNorm * width + (0.5f - xOffset) * width * 0.18f
            val windTarget = sin(blade.xNorm * 8f + windClock * 20f) * 0.08f + blade.restOffset
            blade.angle += (windTarget - blade.angle) * (1f - exp(-5.2f * dt))

            var touchAccel = 0f
            if (touchActive) {
                val dx = baseX - touchX
                val dy = height * 0.72f - touchY
                val dist = hypot(dx, dy)
                if (dist < radius) {
                    val falloff = (1f - dist / radius).pow(1.45f)
                    touchAccel = sign(dx.takeIf { it != 0f } ?: 1f) * falloff * 3.2f
                }
            }

            val spring = -stiffness * blade.touchOffset - damping * blade.touchVel
            blade.touchVel += (spring + touchAccel) * dt
            blade.touchOffset = (blade.touchOffset + blade.touchVel * dt).coerceIn(-0.18f, 0.18f)
        }
        // Upload dynamic vertex buffer to GLES30 & draw with AA fragment shader
    }
}
`;

export const MODERN_ANDROID_SHADER_CODE = `// GLSL ES 3.00 Anti-Aliased Tapered Grass Blade Shader (replaces grass.bc)
#version 300 es
precision mediump float;

in vec4 v_color;
in vec2 v_uv; // v_uv.x in [0..1] across blade width, v_uv.y in [0..1] root->tip
out vec4 fragColor;

void main() {
    float edgeAlpha = smoothstep(0.0, 0.24, v_uv.x) * smoothstep(1.0, 0.76, v_uv.x);
    float rootShade = mix(0.62, 1.06, smoothstep(0.0, 0.55, v_uv.y));
    fragColor = vec4(clamp(v_color.rgb * rootShade, 0.0, 1.0), v_color.a * edgeAlpha);
}
`;
