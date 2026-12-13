package com.grasslive.wallpaper;

import android.content.Context;
import android.opengl.GLES30;
import android.opengl.GLSurfaceView;
import android.os.SystemClock;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;
import java.nio.IntBuffer;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Random;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;

public final class GrassGLRenderer implements GLSurfaceView.Renderer {

    private static final String SKY_VERT =
        "#version 300 es\n" +
        "in vec2 a_pos;\n" +
        "out vec2 v_uv;\n" +
        "void main() {\n" +
        "  v_uv = a_pos * 0.5 + 0.5;\n" +
        "  gl_Position = vec4(a_pos, 0.0, 1.0);\n" +
        "}\n";

    private static final String SKY_FRAG =
        "#version 300 es\n" +
        "precision highp float;\n" +
        "in vec2 v_uv;\n" +
        "uniform vec3 u_top;\n" +
        "uniform vec3 u_mid;\n" +
        "uniform vec3 u_horizon;\n" +
        "uniform float u_time;\n" +
        "out vec4 outColor;\n" +
        "float hash12(vec2 p) {\n" +
        "  vec3 p3 = fract(vec3(p.xyx) * 0.1031);\n" +
        "  p3 += dot(p3, p3.yzx + 33.33);\n" +
        "  return fract((p3.x + p3.y) * p3.z);\n" +
        "}\n" +
        "void main() {\n" +
        "  float y = clamp(v_uv.y, 0.0, 1.0);\n" +
        "  vec3 col;\n" +
        "  if (y < 0.48) {\n" +
        "    col = mix(u_horizon, u_mid, smoothstep(0.0, 0.48, y));\n" +
        "  } else {\n" +
        "    col = mix(u_mid, u_top, smoothstep(0.48, 1.0, y));\n" +
        "  }\n" +
        "  float dither = (hash12(gl_FragCoord.xy + fract(u_time) * 17.0) - 0.5) / 255.0;\n" +
        "  outColor = vec4(clamp(col + dither, 0.0, 1.0), 1.0);\n" +
        "}\n";

    private static final String STAR_VERT =
        "#version 300 es\n" +
        "in vec2 a_pos;\n" +
        "in float a_size;\n" +
        "in float a_alpha;\n" +
        "uniform vec2 u_resolution;\n" +
        "uniform float u_dpr;\n" +
        "out float v_alpha;\n" +
        "void main() {\n" +
        "  vec2 clip = (a_pos / u_resolution) * 2.0 - 1.0;\n" +
        "  clip.y = -clip.y;\n" +
        "  gl_Position = vec4(clip, 0.0, 1.0);\n" +
        "  gl_PointSize = a_size * u_dpr;\n" +
        "  v_alpha = a_alpha;\n" +
        "}\n";

    private static final String STAR_FRAG =
        "#version 300 es\n" +
        "precision mediump float;\n" +
        "in float v_alpha;\n" +
        "out vec4 outColor;\n" +
        "void main() {\n" +
        "  vec2 d = gl_PointCoord - vec2(0.5);\n" +
        "  float r = length(d) * 2.0;\n" +
        "  float alpha = smoothstep(1.0, 0.15, r) * v_alpha;\n" +
        "  if (alpha < 0.01) discard;\n" +
        "  outColor = vec4(0.92, 0.96, 1.0, alpha);\n" +
        "}\n";

    private static final String GRASS_VERT =
        "#version 300 es\n" +
        "in vec2 a_pos;\n" +
        "in vec4 a_color;\n" +
        "in vec2 a_uv;\n" +
        "uniform vec2 u_resolution;\n" +
        "out vec4 v_color;\n" +
        "out vec2 v_uv;\n" +
        "void main() {\n" +
        "  vec2 clip = (a_pos / u_resolution) * 2.0 - 1.0;\n" +
        "  clip.y = -clip.y;\n" +
        "  gl_Position = vec4(clip, 0.0, 1.0);\n" +
        "  v_color = a_color;\n" +
        "  v_uv = a_uv;\n" +
        "}\n";

    private static final String GRASS_FRAG =
        "#version 300 es\n" +
        "precision mediump float;\n" +
        "in vec4 v_color;\n" +
        "in vec2 v_uv;\n" +
        "out vec4 outColor;\n" +
        "void main() {\n" +
        "  float edge = smoothstep(0.0, 0.24, v_uv.x) * smoothstep(1.0, 0.76, v_uv.x);\n" +
        "  float rootShade = mix(0.62, 1.06, smoothstep(0.0, 0.55, v_uv.y));\n" +
        "  vec3 col = clamp(v_color.rgb * rootShade, 0.0, 1.0);\n" +
        "  float alpha = v_color.a * edge;\n" +
        "  if (alpha < 0.01) discard;\n" +
        "  outColor = vec4(col, alpha);\n" +
        "}\n";

    private static final String PARTICLE_VERT =
        "#version 300 es\n" +
        "in vec2 a_pos;\n" +
        "in float a_size;\n" +
        "in vec4 a_color;\n" +
        "uniform vec2 u_resolution;\n" +
        "uniform float u_dpr;\n" +
        "out vec4 v_color;\n" +
        "void main() {\n" +
        "  vec2 clip = (a_pos / u_resolution) * 2.0 - 1.0;\n" +
        "  clip.y = -clip.y;\n" +
        "  gl_Position = vec4(clip, 0.0, 1.0);\n" +
        "  gl_PointSize = a_size * u_dpr;\n" +
        "  v_color = a_color;\n" +
        "}\n";

    private static final String PARTICLE_FRAG =
        "#version 300 es\n" +
        "precision mediump float;\n" +
        "in vec4 v_color;\n" +
        "out vec4 outColor;\n" +
        "void main() {\n" +
        "  vec2 d = gl_PointCoord - vec2(0.5);\n" +
        "  float dist = length(d) * 2.0;\n" +
        "  if (dist > 1.0) discard;\n" +
        "  float core = smoothstep(0.55, 0.0, dist);\n" +
        "  float halo = pow(max(0.0, 1.0 - dist), 2.2);\n" +
        "  float intensity = mix(halo, 1.0, core * 0.65);\n" +
        "  outColor = vec4(v_color.rgb, v_color.a * intensity);\n" +
        "}\n";

    private static final class Blade {
        float xNorm;
        int size;
        float baseScale;
        float baseLengthX;
        float baseLengthY;
        float hardness;
        float restOffset;
        float angle;
        float touchOffset;
        float touchVel;
        float h;
        float s;
        float b;
        float depth;
        float turbulenceX;
        float tipX;
        float tipY;
    }

    private static final class Star {
        float x, y, radius, alpha, phase, speed;
    }

    private static final class Particle {
        float x, y, vx, vy, size, alpha, life, maxLife, phase, hueShift;
        boolean isBurst;
    }

    private static final class Ripple {
        float x, y, radius, maxRadius, strength, age, maxAge;
    }

    private static final class GustWake {
        float x, y, vx, radius, life, maxLife;
    }

    private final Context context;
    private final PerlinNoise perlin = new PerlinNoise(2012);
    private final SunCalculator.SkyState skyState = new SunCalculator.SkyState();
    private final float[] rgbTmp = new float[3];
    private final Random random = new Random();

    private volatile WallpaperPrefs prefs;
    private volatile float parallaxTarget = 0.5f;
    private float parallaxCurrent = 0.5f;

    private volatile boolean pointerActive = false;
    private volatile float pointerX = -9999f;
    private volatile float pointerY = -9999f;
    private float pointerVx = 0f;
    private float pointerVy = 0f;

    private final List<Ripple> ripples = new ArrayList<>();
    private final List<GustWake> gusts = new ArrayList<>();
    private final List<Particle> particles = new ArrayList<>();
    private final Object interactionLock = new Object();

    private List<Blade> blades = new ArrayList<>();
    private int lastBladeCount = -1;
    private final Star[] stars = new Star[195];

    private float width = 1080f;
    private float height = 2400f;
    private float density = 2.5f;

    private long lastFrameNs = System.nanoTime();
    private float elapsedWindTime = 0f;
    private long cycleStartMs = SystemClock.uptimeMillis();
    private int cachedDayOfYear = -1;
    private float[] cachedBoundaries = new float[]{0.25f, 0.333f, 0.667f, 0.77f};

    // GL handles
    private int skyProg, starProg, grassProg, particleProg;
    private int skyVbo, starVbo, grassVbo, grassIbo, particleVbo;
    private int grassIndexCount;

    private FloatBuffer skyBuf;
    private FloatBuffer starBuf;
    private FloatBuffer grassVertBuf;
    private float[] grassVertArr = new float[0];
    private FloatBuffer particleBuf;
    private float[] particleArr = new float[340 * 7];

    public GrassGLRenderer(Context context) {
        this.context = context.getApplicationContext();
        this.density = Math.min(2.2f, Math.max(1.0f, context.getResources().getDisplayMetrics().density));
        this.prefs = WallpaperPrefs.load(this.context);
        initStars();
    }

    public void reloadPrefs() {
        this.prefs = WallpaperPrefs.load(this.context);
    }

    public void setParallaxOffset(float offset) {
        this.parallaxTarget = Math.max(0f, Math.min(1f, offset));
    }

    public void onSystemTimeOrWake() {
        cachedDayOfYear = -1;
        lastFrameNs = System.nanoTime();
    }

    public void onTouchDown(float x, float y) {
        pointerX = x;
        pointerY = y;
        pointerVx = 0f;
        pointerVy = 0f;
        pointerActive = true;

        WallpaperPrefs cfg = this.prefs;
        synchronized (interactionLock) {
            if ("ripple".equals(cfg.touchMode) || cfg.touchRippleGlow) {
                Ripple r = new Ripple();
                r.x = x;
                r.y = y;
                r.radius = 6f;
                r.maxRadius = cfg.touchRadius * 2.4f;
                r.strength = cfg.touchForce;
                r.age = 0f;
                r.maxAge = 0.95f;
                if (ripples.size() < 12) ripples.add(r);
            }
            if (cfg.touchBurst) {
                spawnBurst(x, y, 0f, -40f, 8);
            }
        }
    }

    public void onTouchMove(float x, float y) {
        float vx = Math.max(-1400f, Math.min(1400f, (x - pointerX) * 26f));
        float vy = Math.max(-1400f, Math.min(1400f, (y - pointerY) * 26f));
        pointerX = x;
        pointerY = y;
        pointerVx = vx;
        pointerVy = vy;
        pointerActive = true;

        WallpaperPrefs cfg = this.prefs;
        synchronized (interactionLock) {
            if ("gust".equals(cfg.touchMode) && Math.abs(vx) > 60f && gusts.size() < 12) {
                GustWake g = new GustWake();
                g.x = x;
                g.y = y;
                g.vx = Math.max(-900f, Math.min(900f, vx * 0.45f));
                g.radius = cfg.touchRadius * 1.15f;
                g.life = 0f;
                g.maxLife = 0.9f;
                gusts.add(g);
            }
            if (cfg.touchBurst && random.nextFloat() < 0.35f) {
                spawnBurst(x, y, vx * 0.2f, vy * 0.2f, 2);
            }
        }
    }

    public void onTouchUp() {
        pointerActive = false;
    }

    private void spawnBurst(float x, float y, float vx, float vy, int count) {
        for (int i = 0; i < count && particles.size() < 300; i++) {
            Particle p = new Particle();
            p.x = x + (random.nextFloat() - 0.5f) * 18f;
            p.y = y + (random.nextFloat() - 0.5f) * 18f;
            p.vx = vx * 0.25f + (random.nextFloat() - 0.5f) * 110f;
            p.vy = vy * 0.25f - 30f - random.nextFloat() * 90f;
            p.size = 5f + random.nextFloat() * 7f;
            p.alpha = 0.95f;
            p.life = 0f;
            p.maxLife = 0.75f + random.nextFloat() * 0.7f;
            p.phase = random.nextFloat() * (float) (Math.PI * 2.0);
            p.isBurst = true;
            p.hueShift = (random.nextFloat() - 0.5f) * 0.1f;
            particles.add(p);
        }
    }

    private void initStars() {
        long s = 9001L;
        for (int i = 0; i < stars.length; i++) {
            Star st = new Star();
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            st.x = (s / 4294967296.0f) * 1.2f - 0.1f;
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            st.y = (float) Math.pow(s / 4294967296.0f, 1.25) * 0.82f;
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            float rRand = s / 4294967296.0f;
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            float rSize = s / 4294967296.0f;
            st.radius = rRand < 0.14f ? 2.2f + rSize * 1.2f : 1.0f + rSize * 1.1f;
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            st.alpha = 0.32f + (s / 4294967296.0f) * 0.68f;
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            st.phase = (s / 4294967296.0f) * (float) (Math.PI * 2.0);
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            st.speed = 0.8f + (s / 4294967296.0f) * 2.4f;
            stars[i] = st;
        }
    }

    private void rebuildBlades(int count) {
        long s = 404L;
        List<Blade> next = new ArrayList<>(count);
        float tess = 0.5f;
        for (int i = 0; i < count; i++) {
            Blade b = new Blade();
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            float rawSize = (s / 4294967296.0f) * 4.0f + 4.2f;
            b.size = Math.max(8, Math.round(rawSize / tess));

            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            b.xNorm = (s / 4294967296.0f) * 1.36f - 0.18f;

            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            b.depth = s / 4294967296.0f;

            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            b.baseScale = 3.6f / (rawSize / tess) + ((s / 4294967296.0f) * 0.55f + 0.22f) * tess;

            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            b.baseLengthX = ((s / 4294967296.0f) * 4.2f + 2.8f) * tess * rawSize;

            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            b.baseLengthY = ((s / 4294967296.0f) * 5.2f + 2.5f) * tess * rawSize;

            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            b.hardness = ((s / 4294967296.0f) * 0.95f + 0.25f) * tess;

            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            b.restOffset = (s / 4294967296.0f) * 0.22f - 0.11f;

            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            b.h = s / 4294967296.0f;
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            b.s = s / 4294967296.0f;
            s = (1664525L * s + 1013904223L) & 0xFFFFFFFFL;
            b.b = s / 4294967296.0f;

            b.turbulenceX = b.xNorm * 6.5f;
            next.add(b);
        }
        Collections.sort(next, new Comparator<Blade>() {
            @Override
            public int compare(Blade a, Blade b) {
                return Float.compare(a.depth, b.depth);
            }
        });
        blades = next;
        lastBladeCount = count;

        int totalVerts = 0;
        int totalIndices = 0;
        for (int i = 0; i < blades.size(); i++) {
            int segs = blades.get(i).size;
            totalVerts += (segs + 1) * 2;
            totalIndices += segs * 6;
        }
        grassVertArr = new float[totalVerts * 8];
        grassVertBuf = ByteBuffer.allocateDirect(grassVertArr.length * 4)
            .order(ByteOrder.nativeOrder()).asFloatBuffer();
        grassIndexCount = totalIndices;

        int[] idx = new int[totalIndices];
        int ii = 0;
        int vi = 0;
        for (int i = 0; i < blades.size(); i++) {
            int segs = blades.get(i).size;
            for (int c = 0; c < segs; c++) {
                idx[ii++] = vi;
                idx[ii++] = vi + 1;
                idx[ii++] = vi + 2;
                idx[ii++] = vi + 1;
                idx[ii++] = vi + 3;
                idx[ii++] = vi + 2;
                vi += 2;
            }
            vi += 2;
        }
        IntBuffer idxBuf = ByteBuffer.allocateDirect(idx.length * 4)
            .order(ByteOrder.nativeOrder()).asIntBuffer();
        idxBuf.put(idx).position(0);
        GLES30.glBindBuffer(GLES30.GL_ELEMENT_ARRAY_BUFFER, grassIbo);
        GLES30.glBufferData(GLES30.GL_ELEMENT_ARRAY_BUFFER, idx.length * 4, idxBuf, GLES30.GL_STATIC_DRAW);
    }

    private int compileShader(int type, String src) {
        int shader = GLES30.glCreateShader(type);
        GLES30.glShaderSource(shader, src);
        GLES30.glCompileShader(shader);
        return shader;
    }

    private int createProgram(String v, String f) {
        int vs = compileShader(GLES30.GL_VERTEX_SHADER, v);
        int fs = compileShader(GLES30.GL_FRAGMENT_SHADER, f);
        int p = GLES30.glCreateProgram();
        GLES30.glAttachShader(p, vs);
        GLES30.glAttachShader(p, fs);
        GLES30.glLinkProgram(p);
        GLES30.glDeleteShader(vs);
        GLES30.glDeleteShader(fs);
        return p;
    }

    @Override
    public void onSurfaceCreated(GL10 gl, EGLConfig config) {
        skyProg = createProgram(SKY_VERT, SKY_FRAG);
        starProg = createProgram(STAR_VERT, STAR_FRAG);
        grassProg = createProgram(GRASS_VERT, GRASS_FRAG);
        particleProg = createProgram(PARTICLE_VERT, PARTICLE_FRAG);

        int[] buffers = new int[5];
        GLES30.glGenBuffers(5, buffers, 0);
        skyVbo = buffers[0];
        starVbo = buffers[1];
        grassVbo = buffers[2];
        grassIbo = buffers[3];
        particleVbo = buffers[4];

        float[] quad = {-1f, -1f, 1f, -1f, -1f, 1f, 1f, 1f};
        skyBuf = ByteBuffer.allocateDirect(quad.length * 4).order(ByteOrder.nativeOrder()).asFloatBuffer();
        skyBuf.put(quad).position(0);
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, skyVbo);
        GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, quad.length * 4, skyBuf, GLES30.GL_STATIC_DRAW);

        starBuf = ByteBuffer.allocateDirect(stars.length * 4 * 4).order(ByteOrder.nativeOrder()).asFloatBuffer();
        particleBuf = ByteBuffer.allocateDirect(particleArr.length * 4).order(ByteOrder.nativeOrder()).asFloatBuffer();

        rebuildBlades(prefs.bladeCount);
        lastFrameNs = System.nanoTime();
    }

    @Override
    public void onSurfaceChanged(GL10 gl, int w, int h) {
        this.width = Math.max(1f, w);
        this.height = Math.max(1f, h);
        GLES30.glViewport(0, 0, w, h);
    }

    @Override
    public void onDrawFrame(GL10 gl) {
        long nowNs = System.nanoTime();
        float dt = Math.min(0.05f, Math.max(0.001f, (nowNs - lastFrameNs) / 1_000_000_000f));
        lastFrameNs = nowNs;

        WallpaperPrefs cfg = this.prefs;
        if (cfg.bladeCount != lastBladeCount) {
            rebuildBlades(cfg.bladeCount);
        }

        // System time & solar boundaries
        Calendar cal = Calendar.getInstance();
        int doy = cal.get(Calendar.DAY_OF_YEAR);
        if (doy != cachedDayOfYear) {
            cachedDayOfYear = doy;
            cachedBoundaries = SunCalculator.computeBoundaries(cal);
        }

        float dayFraction;
        if ("manual".equals(cfg.timeMode)) {
            dayFraction = cfg.manualTime;
        } else if ("cycle".equals(cfg.timeMode)) {
            float cycleSec = Math.max(10f, cfg.cycleDurationSec);
            dayFraction = (((SystemClock.uptimeMillis() - cycleStartMs) / 1000f) / cycleSec + 0.18f) % 1.0f;
        } else {
            // Default: Live system time
            dayFraction = (cal.get(Calendar.HOUR_OF_DAY) * 3600f +
                cal.get(Calendar.MINUTE) * 60f +
                cal.get(Calendar.SECOND) +
                cal.get(Calendar.MILLISECOND) / 1000f) / 86400f;
        }

        SunCalculator.computeSkyState(dayFraction, cachedBoundaries, skyState);

        // Parallax smoothing
        float pTarget = parallaxTarget;
        if ("autodrift".equals(cfg.parallaxMode)) {
            pTarget = 0.5f + (float) Math.sin(SystemClock.uptimeMillis() * 0.00025) * 0.45f;
        } else if ("locked".equals(cfg.parallaxMode)) {
            pTarget = 0.5f;
        }
        parallaxCurrent += (pTarget - parallaxCurrent) * Math.min(1f, dt * 6f);
        float xOffsetPx = (0.5f - parallaxCurrent) * width * 0.18f;

        // Palette constants
        float hueBase = 0.20f, hueRange = 0.028f, satMin = 0.78f, satRange = 0.22f, briMin = 0.36f, briRange = 0.64f, nightMin = 0.035f;
        if ("emerald".equals(cfg.palette)) {
            hueBase = 0.29f; hueRange = 0.045f; satMin = 0.68f; satRange = 0.28f; briMin = 0.32f; briRange = 0.62f; nightMin = 0.05f;
        } else if ("golden".equals(cfg.palette)) {
            hueBase = 0.125f; hueRange = 0.055f; satMin = 0.72f; satRange = 0.24f; briMin = 0.42f; briRange = 0.58f; nightMin = 0.045f;
        } else if ("moonlit".equals(cfg.palette)) {
            hueBase = 0.46f; hueRange = 0.05f; satMin = 0.55f; satRange = 0.30f; briMin = 0.28f; briRange = 0.65f; nightMin = 0.09f;
        }

        elapsedWindTime += dt * 0.055f * cfg.windSpeed;
        float bladeBrightness = Math.max(nightMin, skyState.brightness);
        float heightRatio = Math.max(0.55f, Math.min(1.65f, height / (820f * density)));
        float stiffness = 18.0f * cfg.springStiffness;
        float damping = 4.8f * (float) Math.sqrt(cfg.springStiffness);
        float maxBend = 0.135f;
        float touchRadPx = cfg.touchRadius * density;

        pointerVx *= (float) Math.pow(0.02, dt);
        pointerVy *= (float) Math.pow(0.02, dt);

        synchronized (interactionLock) {
            for (int i = ripples.size() - 1; i >= 0; i--) {
                Ripple r = ripples.get(i);
                r.age += dt;
                r.radius = (r.age / r.maxAge) * r.maxRadius * density;
                if (r.age >= r.maxAge) ripples.remove(i);
            }
            for (int i = gusts.size() - 1; i >= 0; i--) {
                GustWake g = gusts.get(i);
                g.life += dt;
                g.x += g.vx * dt;
                if (g.life >= g.maxLife) gusts.remove(i);
            }
        }

        int vIdx = 0;
        float windLerp = 1.0f - (float) Math.exp(-5.2 * dt);

        for (int i = 0; i < blades.size(); i++) {
            Blade blade = blades.get(i);
            float baseX = blade.xNorm * width + xOffsetPx * (0.65f + blade.depth * 0.55f);
            float baseY = height + 2f;

            float turb = (perlin.turbulence2(blade.turbulenceX, elapsedWindTime, 4.0f) - 0.5f) * 0.48f;
            float targetWind = turb * cfg.windStrength + blade.restOffset;
            blade.angle += (targetWind - blade.angle) * windLerp;

            float touchAccel = 0f;
            float midX = blade.tipX > 0 ? (baseX + blade.tipX) * 0.5f : baseX;
            float midY = blade.tipY > 0 ? (baseY + blade.tipY) * 0.5f : height * 0.72f;

            if (pointerActive && touchRadPx > 0) {
                float dx = midX - pointerX;
                float dy = midY - pointerY;
                float distSq = dx * dx + dy * dy;
                if (distSq < touchRadPx * touchRadPx) {
                    float dist = (float) Math.sqrt(distSq);
                    if (dist < 1f) dist = 1f;
                    float falloff = (float) Math.pow(1f - dist / touchRadPx, 1.45);
                    float f = cfg.touchForce * falloff;
                    float sign = dx >= 0 ? 1f : -1f;
                    if ("part".equals(cfg.touchMode)) {
                        touchAccel += sign * f * 2.8f + (pointerVx / 550f) * f * 1.9f;
                    } else if ("attract".equals(cfg.touchMode)) {
                        touchAccel += -sign * f * 2.2f;
                    } else if ("gust".equals(cfg.touchMode)) {
                        float dir = Math.abs(pointerVx) > 15f ? Math.signum(pointerVx) : 1f;
                        touchAccel += dir * f * (1.2f + Math.min(2.5f, Math.abs(pointerVx) / 300f));
                    } else {
                        touchAccel += sign * f * 1.6f;
                    }
                }
            }

            synchronized (interactionLock) {
                for (int r = 0; r < ripples.size(); r++) {
                    Ripple rip = ripples.get(r);
                    float dx = baseX - rip.x;
                    float dy = height * 0.78f - rip.y;
                    float dist = (float) Math.hypot(dx, dy);
                    float ringWidth = 85f * density;
                    float delta = Math.abs(dist - rip.radius);
                    if (delta < ringWidth) {
                        float fade = (1f - rip.age / rip.maxAge) * (1f - delta / ringWidth);
                        touchAccel += (dx >= 0 ? 1f : -1f) * fade * rip.strength * 2.4f;
                    }
                }
                for (int g = 0; g < gusts.size(); g++) {
                    GustWake gw = gusts.get(g);
                    float dx = baseX - gw.x;
                    float dy = height * 0.78f - gw.y;
                    float dist = (float) Math.hypot(dx, dy);
                    float rad = gw.radius * density;
                    if (dist < rad) {
                        float fade = (1f - gw.life / gw.maxLife) * (1f - dist / rad);
                        touchAccel += (gw.vx / 450f) * fade * 2.4f;
                    }
                }
            }

            float springForce = -stiffness * blade.touchOffset - damping * blade.touchVel;
            blade.touchVel += (springForce + touchAccel) * dt;
            blade.touchOffset = Math.max(-maxBend * 1.4f, Math.min(maxBend * 1.4f, blade.touchOffset + blade.touchVel * dt));

            float totalAngle = Math.max(-maxBend, Math.min(maxBend, blade.angle + blade.touchOffset));

            float hue = hueBase + blade.h * hueRange;
            float sat = satMin + blade.s * satRange;
            float depthDim = 0.78f + blade.depth * 0.28f;
            float bri = (briMin + blade.b * briRange) * bladeBrightness * depthDim;
            SunCalculator.hsbToRgb(hue, sat, Math.min(1f, bri), rgbTmp);

            float goldenBoost = skyState.twilightWarmth * (0.06f + skyState.brightness * 0.14f);
            float rCol = Math.min(1f, rgbTmp[0] + goldenBoost);
            float gCol = Math.min(1f, rgbTmp[1] + goldenBoost * 0.45f);
            float bCol = rgbTmp[2];

            float bx = baseX;
            float by = baseY;
            float curAngle = (float) (Math.PI * 0.5);
            int segCount = blade.size;
            float dAngle = totalAngle * blade.hardness;
            float scale = blade.baseScale * cfg.bladeThickness * density;
            float lenX = blade.baseLengthX * heightRatio * cfg.bladeHeightScale * density;
            float lenY = blade.baseLengthY * heightRatio * cfg.bladeHeightScale * density;

            float siBase = segCount * scale;
            grassVertArr[vIdx++] = bx - siBase; grassVertArr[vIdx++] = by;
            grassVertArr[vIdx++] = rCol; grassVertArr[vIdx++] = gCol; grassVertArr[vIdx++] = bCol; grassVertArr[vIdx++] = 1f;
            grassVertArr[vIdx++] = 0f; grassVertArr[vIdx++] = 0f;

            grassVertArr[vIdx++] = bx + siBase; grassVertArr[vIdx++] = by;
            grassVertArr[vIdx++] = rCol; grassVertArr[vIdx++] = gCol; grassVertArr[vIdx++] = bCol; grassVertArr[vIdx++] = 1f;
            grassVertArr[vIdx++] = 1f; grassVertArr[vIdx++] = 0f;

            for (int s = segCount; s > 0; s--) {
                float topX = bx - (float) Math.cos(curAngle) * lenX;
                float topY = by - (float) Math.sin(curAngle) * lenY;
                float si = s * scale;
                float spi = Math.max(0.2f, si - scale);
                float vNorm = (segCount - s + 1f) / segCount;

                grassVertArr[vIdx++] = topX - spi; grassVertArr[vIdx++] = topY;
                grassVertArr[vIdx++] = rCol; grassVertArr[vIdx++] = gCol; grassVertArr[vIdx++] = bCol; grassVertArr[vIdx++] = 1f;
                grassVertArr[vIdx++] = 0f; grassVertArr[vIdx++] = vNorm;

                grassVertArr[vIdx++] = topX + spi; grassVertArr[vIdx++] = topY;
                grassVertArr[vIdx++] = rCol; grassVertArr[vIdx++] = gCol; grassVertArr[vIdx++] = bCol; grassVertArr[vIdx++] = 1f;
                grassVertArr[vIdx++] = 1f; grassVertArr[vIdx++] = vNorm;

                bx = topX;
                by = topY;
                curAngle += dAngle;
            }
            blade.tipX = bx;
            blade.tipY = by;
        }

        // Particles update
        int pRenderCount = 0;
        float timeSec = SystemClock.uptimeMillis() * 0.001f;
        synchronized (interactionLock) {
            int targetAmbient = "none".equals(cfg.particleType) ? 0 : cfg.particleDensity;
            int ambientCount = 0;
            for (int i = 0; i < particles.size(); i++) {
                if (!particles.get(i).isBurst) ambientCount++;
            }
            while (ambientCount < targetAmbient && particles.size() < 300) {
                Particle p = new Particle();
                p.x = random.nextFloat() * width;
                p.y = height * (0.28f + random.nextFloat() * 0.7f);
                p.vx = (random.nextFloat() - 0.5f) * 18f * density;
                p.vy = (-6f - random.nextFloat() * 14f) * density;
                p.size = 4f + random.nextFloat() * 7f;
                p.alpha = 0.3f + random.nextFloat() * 0.7f;
                p.life = random.nextFloat() * 10f;
                p.maxLife = 8f + random.nextFloat() * 8f;
                p.phase = random.nextFloat() * (float) (Math.PI * 2.0);
                p.isBurst = false;
                p.hueShift = (random.nextFloat() - 0.5f) * 0.08f;
                particles.add(p);
                ambientCount++;
            }

            for (int i = particles.size() - 1; i >= 0; i--) {
                Particle p = particles.get(i);
                p.life += dt;
                if (p.isBurst) {
                    p.vy += 40f * dt * density;
                    p.vx *= (float) Math.pow(0.25, dt);
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    if (p.life >= p.maxLife) {
                        particles.remove(i);
                        continue;
                    }
                } else {
                    if (ambientCount > targetAmbient) {
                        particles.remove(i);
                        ambientCount--;
                        continue;
                    }
                    float windPush = (perlin.noise2(p.x * 0.004f / density, elapsedWindTime * 1.4f) - 0.1f) * 42f * cfg.windStrength * density;
                    if ("fireflies".equals(cfg.particleType)) {
                        p.vx += ((float) Math.sin(timeSec * 1.3 + p.phase) * 16f * density + windPush * 0.45f - p.vx) * dt * 1.4f;
                        p.vy += ((float) Math.cos(timeSec * 1.1 + p.phase) * 14f * density - 4f * density - p.vy) * dt * 1.4f;
                    } else if ("pollen".equals(cfg.particleType)) {
                        p.vx += (windPush + 18f * cfg.windStrength * density - p.vx) * dt * 2.0f;
                        p.vy += ((float) Math.sin(timeSec * 1.8 + p.phase) * 12f * density - 10f * density - p.vy) * dt * 1.5f;
                    } else if ("dew".equals(cfg.particleType)) {
                        p.vx += (windPush * 0.5f - p.vx) * dt * 1.8f;
                        p.vy += (-28f * density - (float) Math.sin(timeSec + p.phase) * 6f * density - p.vy) * dt * 1.6f;
                    } else {
                        p.vx += ((float) Math.sin(timeSec * 0.9 + p.phase) * 10f * density + windPush * 0.25f - p.vx) * dt;
                        p.vy += (-22f * density - p.vy) * dt;
                    }
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    if (p.x < -30f) p.x = width + 25f;
                    if (p.x > width + 30f) p.x = -25f;
                    if (p.y < height * 0.08f || p.life > p.maxLife) {
                        p.x = random.nextFloat() * width;
                        p.y = height * (0.55f + random.nextFloat() * 0.42f);
                        p.life = 0f;
                    }
                }

                if (pRenderCount < 320) {
                    float lifeT = Math.min(1f, p.life / p.maxLife);
                    float envAlpha = p.isBurst ? (1f - lifeT) : (float) Math.sin(lifeT * Math.PI);
                    float pulse = "fireflies".equals(cfg.particleType)
                        ? 0.45f + 0.55f * (float) Math.sin(timeSec * 3.2 + p.phase)
                        : 0.78f + 0.22f * (float) Math.sin(timeSec * 2.5 + p.phase);

                    float pr = 0.78f + p.hueShift, pg = 1f, pb = 0.34f;
                    float typeAlpha = 0.4f + (1f - skyState.brightness * 0.65f) * 0.6f;
                    if ("pollen".equals(cfg.particleType)) {
                        pr = 0.98f; pg = 0.96f; pb = 0.78f; typeAlpha = 0.45f + skyState.brightness * 0.45f;
                    } else if ("dew".equals(cfg.particleType)) {
                        pr = 0.78f; pg = 0.96f; pb = 1f; typeAlpha = 0.75f;
                    } else if ("starlight".equals(cfg.particleType)) {
                        pr = 0.68f; pg = 0.86f; pb = 1f; typeAlpha = 0.55f + skyState.starAlpha * 0.45f;
                    }
                    if (p.isBurst) {
                        pr = 0.85f; pg = 1f; pb = 0.58f; typeAlpha = 0.95f;
                    }
                    float finalAlpha = Math.max(0f, Math.min(1f, envAlpha * pulse * p.alpha * typeAlpha * cfg.particleGlow));
                    int off = pRenderCount * 7;
                    particleArr[off] = p.x;
                    particleArr[off + 1] = p.y;
                    particleArr[off + 2] = p.size * (0.75f + cfg.particleGlow * 0.35f);
                    particleArr[off + 3] = pr;
                    particleArr[off + 4] = pg;
                    particleArr[off + 5] = pb;
                    particleArr[off + 6] = finalAlpha;
                    pRenderCount++;
                }
            }
        }

        // OpenGL Draw Passes
        GLES30.glDisable(GLES30.GL_DEPTH_TEST);
        GLES30.glEnable(GLES30.GL_BLEND);
        GLES30.glBlendFunc(GLES30.GL_SRC_ALPHA, GLES30.GL_ONE_MINUS_SRC_ALPHA);

        // 1. Sky
        GLES30.glUseProgram(skyProg);
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, skyVbo);
        int skyPos = GLES30.glGetAttribLocation(skyProg, "a_pos");
        GLES30.glEnableVertexAttribArray(skyPos);
        GLES30.glVertexAttribPointer(skyPos, 2, GLES30.GL_FLOAT, false, 0, 0);
        GLES30.glUniform3fv(GLES30.glGetUniformLocation(skyProg, "u_top"), 1, skyState.top, 0);
        GLES30.glUniform3fv(GLES30.glGetUniformLocation(skyProg, "u_mid"), 1, skyState.mid, 0);
        GLES30.glUniform3fv(GLES30.glGetUniformLocation(skyProg, "u_horizon"), 1, skyState.horizon, 0);
        GLES30.glUniform1f(GLES30.glGetUniformLocation(skyProg, "u_time"), timeSec);
        GLES30.glDrawArrays(GLES30.GL_TRIANGLE_STRIP, 0, 4);
        GLES30.glDisableVertexAttribArray(skyPos);

        // 2. Stars
        if (skyState.starAlpha > 0.01f) {
            starBuf.position(0);
            for (int i = 0; i < stars.length; i++) {
                Star st = stars[i];
                float sx = st.x * width + xOffsetPx * 0.25f;
                float sy = st.y * height;
                float twinkle = cfg.starTwinkle ? (0.55f + 0.45f * (float) Math.sin(timeSec * st.speed + st.phase)) : 1.0f;
                starBuf.put(sx).put(sy).put(st.radius).put(st.alpha * twinkle * skyState.starAlpha);
            }
            starBuf.position(0);
            GLES30.glUseProgram(starProg);
            GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, starVbo);
            GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, stars.length * 16, starBuf, GLES30.GL_DYNAMIC_DRAW);
            int sp = GLES30.glGetAttribLocation(starProg, "a_pos");
            int ss = GLES30.glGetAttribLocation(starProg, "a_size");
            int sa = GLES30.glGetAttribLocation(starProg, "a_alpha");
            GLES30.glEnableVertexAttribArray(sp); GLES30.glVertexAttribPointer(sp, 2, GLES30.GL_FLOAT, false, 16, 0);
            GLES30.glEnableVertexAttribArray(ss); GLES30.glVertexAttribPointer(ss, 1, GLES30.GL_FLOAT, false, 16, 8);
            GLES30.glEnableVertexAttribArray(sa); GLES30.glVertexAttribPointer(sa, 1, GLES30.GL_FLOAT, false, 16, 12);
            GLES30.glUniform2f(GLES30.glGetUniformLocation(starProg, "u_resolution"), width, height);
            GLES30.glUniform1f(GLES30.glGetUniformLocation(starProg, "u_dpr"), density);
            GLES30.glDrawArrays(GLES30.GL_POINTS, 0, stars.length);
            GLES30.glDisableVertexAttribArray(sp); GLES30.glDisableVertexAttribArray(ss); GLES30.glDisableVertexAttribArray(sa);
        }

        // 3. Grass Blades
        grassVertBuf.position(0);
        grassVertBuf.put(grassVertArr, 0, grassVertArr.length);
        grassVertBuf.position(0);
        GLES30.glUseProgram(grassProg);
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, grassVbo);
        GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, grassVertArr.length * 4, grassVertBuf, GLES30.GL_DYNAMIC_DRAW);
        GLES30.glBindBuffer(GLES30.GL_ELEMENT_ARRAY_BUFFER, grassIbo);
        int gp = GLES30.glGetAttribLocation(grassProg, "a_pos");
        int gc = GLES30.glGetAttribLocation(grassProg, "a_color");
        int gu = GLES30.glGetAttribLocation(grassProg, "a_uv");
        GLES30.glEnableVertexAttribArray(gp); GLES30.glVertexAttribPointer(gp, 2, GLES30.GL_FLOAT, false, 32, 0);
        GLES30.glEnableVertexAttribArray(gc); GLES30.glVertexAttribPointer(gc, 4, GLES30.GL_FLOAT, false, 32, 8);
        GLES30.glEnableVertexAttribArray(gu); GLES30.glVertexAttribPointer(gu, 2, GLES30.GL_FLOAT, false, 32, 24);
        GLES30.glUniform2f(GLES30.glGetUniformLocation(grassProg, "u_resolution"), width, height);
        GLES30.glDrawElements(GLES30.GL_TRIANGLES, grassIndexCount, GLES30.GL_UNSIGNED_INT, 0);
        GLES30.glDisableVertexAttribArray(gp); GLES30.glDisableVertexAttribArray(gc); GLES30.glDisableVertexAttribArray(gu);

        // 4. Particles (Additive)
        if (pRenderCount > 0) {
            GLES30.glBlendFunc(GLES30.GL_SRC_ALPHA, GLES30.GL_ONE);
            particleBuf.position(0);
            particleBuf.put(particleArr, 0, pRenderCount * 7);
            particleBuf.position(0);
            GLES30.glUseProgram(particleProg);
            GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, particleVbo);
            GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, pRenderCount * 28, particleBuf, GLES30.GL_DYNAMIC_DRAW);
            int pp = GLES30.glGetAttribLocation(particleProg, "a_pos");
            int ps = GLES30.glGetAttribLocation(particleProg, "a_size");
            int pc = GLES30.glGetAttribLocation(particleProg, "a_color");
            GLES30.glEnableVertexAttribArray(pp); GLES30.glVertexAttribPointer(pp, 2, GLES30.GL_FLOAT, false, 28, 0);
            GLES30.glEnableVertexAttribArray(ps); GLES30.glVertexAttribPointer(ps, 1, GLES30.GL_FLOAT, false, 28, 8);
            GLES30.glEnableVertexAttribArray(pc); GLES30.glVertexAttribPointer(pc, 4, GLES30.GL_FLOAT, false, 28, 12);
            GLES30.glUniform2f(GLES30.glGetUniformLocation(particleProg, "u_resolution"), width, height);
            GLES30.glUniform1f(GLES30.glGetUniformLocation(particleProg, "u_dpr"), density);
            GLES30.glDrawArrays(GLES30.GL_POINTS, 0, pRenderCount);
            GLES30.glDisableVertexAttribArray(pp); GLES30.glDisableVertexAttribArray(ps); GLES30.glDisableVertexAttribArray(pc);
        }
    }
}
