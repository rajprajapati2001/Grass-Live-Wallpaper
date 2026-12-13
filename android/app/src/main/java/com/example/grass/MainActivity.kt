package com.example.grass

import android.app.Activity
import android.opengl.GLSurfaceView
import android.os.Bundle
import android.view.MotionEvent
import android.view.WindowInsets
import android.view.WindowInsetsController
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10
import android.opengl.GLES30
import android.opengl.GLSurfaceView.Renderer
import kotlin.math.cos
import kotlin.math.sin

class MainActivity : Activity() {
    private lateinit var surface: GLSurfaceView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val grassRenderer = GrassRenderer()
        surface = GLSurfaceView(this).apply {
            setEGLContextClientVersion(3)
            setRenderer(grassRenderer)
            renderMode = GLSurfaceView.RENDERMODE_CONTINUOUSLY
            setOnTouchListener { view, event ->
                if (event.action == MotionEvent.ACTION_DOWN) {
                    val x = event.x / view.width.coerceAtLeast(1)
                    val y = 1f - event.y / view.height.coerceAtLeast(1)
                    queueEvent { grassRenderer.touch(x, y) }
                    true
                } else {
                    event.action == MotionEvent.ACTION_UP
                }
            }
        }
        window.insetsController?.apply {
            hide(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
            systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }
        setContentView(surface)
    }

    override fun onPause() {
        surface.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        surface.onResume()
    }
}

private class GrassRenderer : Renderer {
    private data class Ripple(val x: Float, val y: Float, var age: Float = 0f)
    private data class Particle(
        var x: Float,
        var y: Float,
        val vx: Float,
        val vy: Float,
        var age: Float = 0f,
        val lifetime: Float,
        val size: Float,
    )

    private var sceneProgram = 0
    private var grassProgram = 0
    private var width = 1
    private var height = 1
    private var startTime = 0L
    private var lastFrame = 0L
    private val ripples = mutableListOf<Ripple>()
    private val particles = mutableListOf<Particle>()
    private var seed = 41

    private val sceneVertex = """#version 300 es
        void main() {
            vec2 p = gl_VertexID == 0 ? vec2(-1.0, -1.0) :
                (gl_VertexID == 1 ? vec2(3.0, -1.0) : vec2(-1.0, 3.0));
            gl_Position = vec4(p, 0.0, 1.0);
        }
    """

    private val sceneFragment = """#version 300 es
        precision highp float;
        uniform float uCycle;
        uniform vec2 uResolution;
        uniform vec3 uRipples[5];
        uniform vec4 uParticles[24];
        out vec4 color;
        float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        void main() {
            vec2 uv = gl_FragCoord.xy / uResolution;
            float angle = uCycle * 6.2831853 - 1.5707963;
            float sunHeight = sin(angle);
            float day = smoothstep(-0.12, 0.2, sunHeight);
            float twilight = (1.0 - smoothstep(0.02, 0.48, abs(sunHeight))) *
                (1.0 - smoothstep(0.12, 0.8, uv.y));
            vec3 night = mix(vec3(0.12, 0.17, 0.3), vec3(0.025, 0.055, 0.15), uv.y);
            vec3 daylight = mix(vec3(0.74, 0.86, 0.91), vec3(0.12, 0.49, 0.79), uv.y);
            vec3 sky = mix(night, daylight, day);
            sky = mix(sky, vec3(1.0, 0.47, 0.27), twilight * 0.72);
            vec2 sun = vec2(0.5 + cos(angle) * 0.38, 0.38 + sunHeight * 0.3);
            float sunDisc = 1.0 - smoothstep(0.025, 0.03, distance(uv, sun));
            sky += vec3(1.0, 0.75, 0.42) *
                (sunDisc * day + exp(-distance(uv, sun) * 8.0) * day * 0.24);
            vec2 moon = vec2(0.5 - cos(angle) * 0.38, 0.38 - sunHeight * 0.3);
            sky += vec3(0.76, 0.85, 1.0) *
                (1.0 - smoothstep(0.018, 0.024, distance(uv, moon))) * (1.0 - day);
            vec2 grid = floor(uv * vec2(88.0, 48.0));
            float stars = step(0.988, hash(grid)) * (1.0 - day) *
                smoothstep(0.2, 0.72, uv.y);
            sky += vec3(0.75, 0.85, 1.0) * stars;
            float farHill = 0.24 + 0.035 * sin(uv.x * 8.0 + 1.2) +
                0.02 * sin(uv.x * 17.0);
            float nearHill = 0.14 + 0.025 * sin(uv.x * 9.0) +
                0.012 * sin(uv.x * 23.0 + 2.0);
            if (uv.y < farHill) sky = mix(vec3(0.055, 0.16, 0.2),
                vec3(0.28, 0.47, 0.35), day);
            if (uv.y < nearHill) sky = mix(vec3(0.018, 0.075, 0.08),
                vec3(0.075, 0.28, 0.12), day);
            for (int i = 0; i < 5; i++) {
                float age = uRipples[i].z;
                float d = distance((uv - uRipples[i].xy) *
                    vec2(uResolution.x / uResolution.y, 1.0), vec2(0.0));
                float ring = 1.0 - smoothstep(0.008, 0.018, abs(d - age * 0.28));
                sky += vec3(0.45, 0.83, 0.98) * ring *
                    (1.0 - smoothstep(1.25, 1.8, age)) * 0.48;
            }
            for (int i = 0; i < 24; i++) {
                if (uParticles[i].z > 0.0) {
                    vec2 delta = (uv - uParticles[i].xy) *
                        vec2(uResolution.x / uResolution.y, 1.0);
                    float glow = 1.0 - smoothstep(uParticles[i].z * 0.4,
                        uParticles[i].z, length(delta));
                    sky += vec3(1.0, 0.82, 0.48) * glow *
                        (1.0 - uParticles[i].w) * 0.65;
                }
            }
            color = vec4(sky, 1.0);
        }
    """

    private val grassVertex = """#version 300 es
        precision highp float;
        uniform float uTime;
        uniform vec2 uResolution;
        out float shade;
        float hash(float n) { return fract(sin(n) * 43758.5453); }
        void main() {
            float id = float(gl_InstanceID);
            float x = hash(id * 1.73) * 2.0 - 1.0;
            float depth = hash(id * 2.31);
            float baseY = -0.79 + depth * 0.23;
            float bladeHeight = 0.09 + depth * 0.26 + hash(id * 4.17) * 0.07;
            float bladeWidth = (0.0012 + depth * 0.0032) *
                (uResolution.y / uResolution.x);
            float phase = hash(id * 5.13) * 6.2831853;
            float gust = sin(uTime * 1.5 + x * 3.0) +
                0.35 * sin(uTime * 2.4 + phase);
            float side = gl_VertexID == 0 ? -1.0 :
                (gl_VertexID == 1 ? 1.0 : 0.0);
            float tip = gl_VertexID == 2 ? 1.0 : 0.0;
            float bend = gust * tip * tip * (0.035 + bladeHeight * 0.13);
            gl_Position = vec4(x + bend + side * bladeWidth * (1.0 - tip),
                baseY + tip * bladeHeight, 0.0, 1.0);
            shade = 0.55 + depth * 0.4;
        }
    """

    private val grassFragment = """#version 300 es
        precision mediump float;
        in float shade;
        out vec4 color;
        void main() {
            color = vec4(vec3(0.13, 0.43, 0.16) * shade +
                vec3(0.02, 0.08, 0.015), 1.0);
        }
    """

    override fun onSurfaceCreated(gl: GL10?, config: EGLConfig?) {
        sceneProgram = createProgram(sceneVertex, sceneFragment)
        grassProgram = createProgram(grassVertex, grassFragment)
        GLES30.glClearColor(0f, 0f, 0f, 1f)
        startTime = System.nanoTime()
        lastFrame = startTime
    }

    override fun onSurfaceChanged(gl: GL10?, width: Int, height: Int) {
        this.width = width.coerceAtLeast(1)
        this.height = height.coerceAtLeast(1)
        GLES30.glViewport(0, 0, this.width, this.height)
    }

    override fun onDrawFrame(gl: GL10?) {
        val now = System.nanoTime()
        val delta = ((now - lastFrame) / 1_000_000_000f).coerceIn(0f, 0.1f)
        lastFrame = now
        val elapsed = (now - startTime) / 1_000_000_000f
        val cycle = (elapsed / 150f) % 1f
        ripples.forEach { it.age += delta }
        ripples.removeAll { it.age >= 1.8f }
        particles.forEach {
            it.age += delta
            it.x += it.vx * delta
            it.y += it.vy * delta
        }
        particles.removeAll { it.age >= it.lifetime }

        GLES30.glClear(GLES30.GL_COLOR_BUFFER_BIT)
        GLES30.glUseProgram(sceneProgram)
        GLES30.glUniform1f(GLES30.glGetUniformLocation(sceneProgram, "uCycle"), cycle)
        GLES30.glUniform2f(
            GLES30.glGetUniformLocation(sceneProgram, "uResolution"),
            width.toFloat(),
            height.toFloat(),
        )
        val rippleData = FloatArray(15)
        ripples.take(5).forEachIndexed { index, ripple ->
            rippleData[index * 3] = ripple.x
            rippleData[index * 3 + 1] = ripple.y
            rippleData[index * 3 + 2] = ripple.age
        }
        GLES30.glUniform3fv(
            GLES30.glGetUniformLocation(sceneProgram, "uRipples[0]"),
            5,
            rippleData,
            0,
        )
        val particleData = FloatArray(96)
        particles.takeLast(24).forEachIndexed { index, particle ->
            val offset = index * 4
            particleData[offset] = particle.x
            particleData[offset + 1] = particle.y
            particleData[offset + 2] = particle.size / height
            particleData[offset + 3] = particle.age / particle.lifetime
        }
        GLES30.glUniform4fv(
            GLES30.glGetUniformLocation(sceneProgram, "uParticles[0]"),
            24,
            particleData,
            0,
        )
        GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, 3)

        GLES30.glUseProgram(grassProgram)
        GLES30.glUniform1f(GLES30.glGetUniformLocation(grassProgram, "uTime"), elapsed)
        GLES30.glUniform2f(
            GLES30.glGetUniformLocation(grassProgram, "uResolution"),
            width.toFloat(),
            height.toFloat(),
        )
        GLES30.glDrawArraysInstanced(GLES30.GL_TRIANGLES, 0, 3, 2600)
    }

    fun touch(x: Float, y: Float) {
        ripples.add(Ripple(x, y))
        if (ripples.size > 5) ripples.removeAt(0)
        repeat(18) {
            val angle = random() * Math.PI.toFloat() * 2f
            val speed = 0.12f + random() * 0.34f
            particles.add(
                Particle(
                    x = x,
                    y = y,
                    vx = cos(angle) * speed,
                    vy = sin(angle) * speed,
                    lifetime = 0.65f + random() * 0.65f,
                    size = 2f + random() * 4f,
                ),
            )
        }
        if (particles.size > 100) particles.subList(0, particles.size - 100).clear()
    }

    private fun random(): Float {
        seed = (seed * 1_103_515_245 + 12_345) and 0x7fffffff
        return seed.toFloat() / Int.MAX_VALUE
    }

    private fun createProgram(vertexSource: String, fragmentSource: String): Int {
        val vertex = compileShader(GLES30.GL_VERTEX_SHADER, vertexSource)
        val fragment = compileShader(GLES30.GL_FRAGMENT_SHADER, fragmentSource)
        val program = GLES30.glCreateProgram()
        GLES30.glAttachShader(program, vertex)
        GLES30.glAttachShader(program, fragment)
        GLES30.glLinkProgram(program)
        val status = IntArray(1)
        GLES30.glGetProgramiv(program, GLES30.GL_LINK_STATUS, status, 0)
        if (status[0] == 0) {
            val message = GLES30.glGetProgramInfoLog(program)
            GLES30.glDeleteProgram(program)
            error("Could not link wallpaper shader: $message")
        }
        GLES30.glDeleteShader(vertex)
        GLES30.glDeleteShader(fragment)
        return program
    }

    private fun compileShader(type: Int, source: String): Int {
        val shader = GLES30.glCreateShader(type)
        GLES30.glShaderSource(shader, source)
        GLES30.glCompileShader(shader)
        val status = IntArray(1)
        GLES30.glGetShaderiv(shader, GLES30.GL_COMPILE_STATUS, status, 0)
        if (status[0] == 0) {
            val message = GLES30.glGetShaderInfoLog(shader)
            GLES30.glDeleteShader(shader)
            error("Could not compile wallpaper shader: $message")
        }
        return shader
    }
}
