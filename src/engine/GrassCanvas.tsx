import React, { useEffect, useRef } from 'react';
import { PerlinNoise } from './perlin';
import { computeSolarBoundaries } from './SunCalculator';
import {
  computeSkyState,
  GRASS_PALETTES,
  hsbToRgb,
  presetToDayFraction,
} from './skyColors';
import type { SkyPhaseState, WallpaperConfig } from '../types/wallpaper';

interface GrassCanvasProps {
  config: WallpaperConfig;
  /** External parallax page offset in [0, 1], e.g. from launcher preview swiping */
  pageOffset: number;
  /** Incrementing trigger to fire a sweeping wind gust across the meadow */
  gustTrigger: number;
  onPhaseUpdate?: (phase: SkyPhaseState) => void;
}

interface Blade {
  xNorm: number; // [-0.18, 1.18] normalized horizontal world position
  size: number; // segments count (9..16)
  baseScale: number;
  baseLengthX: number;
  baseLengthY: number;
  hardness: number;
  restOffset: number;
  angle: number;
  touchOffset: number;
  touchVel: number;
  h: number;
  s: number;
  b: number;
  depth: number; // 0 (back) .. 1 (front)
  turbulenceX: number;
  tipX: number;
  tipY: number;
}

interface Star {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  phase: number;
  speed: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  phase: number;
  isBurst: boolean;
  hueShift: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  strength: number;
  age: number;
  maxAge: number;
}

interface GustWake {
  x: number;
  y: number;
  vx: number;
  radius: number;
  life: number;
  maxLife: number;
}

interface PointerState {
  active: boolean;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
}

const SKY_VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const SKY_FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform vec3 u_top;
uniform vec3 u_mid;
uniform vec3 u_horizon;
uniform float u_time;
out vec4 outColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  float y = clamp(v_uv.y, 0.0, 1.0);
  // Smooth C-infinity quadratic gradient matching 24h sky stops with zero banding
  vec3 col = mix(mix(u_horizon, u_mid, y), mix(u_mid, u_top, y), y);
  float dither = (hash12(gl_FragCoord.xy + fract(u_time) * 17.0) - 0.5) / 255.0;
  outColor = vec4(clamp(col + dither, 0.0, 1.0), 1.0);
}`;

const STAR_VERT = `#version 300 es
in vec2 a_pos;
in float a_size;
in float a_alpha;
uniform vec2 u_resolution;
uniform float u_dpr;
out float v_alpha;
void main() {
  vec2 clip = (a_pos / u_resolution) * 2.0 - 1.0;
  clip.y = -clip.y;
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = a_size * u_dpr;
  v_alpha = a_alpha;
}`;

const STAR_FRAG = `#version 300 es
precision mediump float;
in float v_alpha;
out vec4 outColor;
void main() {
  vec2 d = gl_PointCoord - vec2(0.5);
  float r = length(d) * 2.0;
  float alpha = smoothstep(1.0, 0.15, r) * v_alpha;
  if (alpha < 0.01) discard;
  outColor = vec4(0.92, 0.96, 1.0, alpha);
}`;

const GRASS_VERT = `#version 300 es
in vec2 a_pos;
in vec4 a_color;
in vec2 a_uv; // x = across blade [0..1], y = along blade [0..1]
uniform vec2 u_resolution;
out vec4 v_color;
out vec2 v_uv;
void main() {
  vec2 clip = (a_pos / u_resolution) * 2.0 - 1.0;
  clip.y = -clip.y;
  gl_Position = vec4(clip, 0.0, 1.0);
  v_color = a_color;
  v_uv = a_uv;
}`;

const GRASS_FRAG = `#version 300 es
precision mediump float;
in vec4 v_color;
in vec2 v_uv;
uniform vec3 u_skyTipTint;
uniform float u_skyTintMix;
uniform float u_rootDepth;
out vec4 outColor;
void main() {
  // Smooth anti-aliased edges matching Grass-ICS alpha ramp [0, 1, 1, 0]
  float edge = smoothstep(0.0, 0.24, v_uv.x) * smoothstep(1.0, 0.76, v_uv.x);
  // Natural root darkening + sky/twilight rim light near blade tips
  float rootShade = mix(u_rootDepth, 1.08, smoothstep(0.0, 0.62, v_uv.y));
  vec3 shaded = v_color.rgb * rootShade;
  float tipMask = smoothstep(0.25, 1.0, v_uv.y);
  vec3 col = clamp(mix(shaded, shaded * 0.8 + u_skyTipTint, u_skyTintMix * tipMask), 0.0, 1.0);
  float alpha = v_color.a * edge;
  if (alpha < 0.01) discard;
  outColor = vec4(col, alpha);
}`;

const PARTICLE_VERT = `#version 300 es
in vec2 a_pos;
in float a_size;
in vec4 a_color;
uniform vec2 u_resolution;
uniform float u_dpr;
out vec4 v_color;
void main() {
  vec2 clip = (a_pos / u_resolution) * 2.0 - 1.0;
  clip.y = -clip.y;
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = a_size * u_dpr;
  v_color = a_color;
}`;

const PARTICLE_FRAG = `#version 300 es
precision mediump float;
in vec4 v_color;
out vec4 outColor;
void main() {
  vec2 d = gl_PointCoord - vec2(0.5);
  float dist = length(d) * 2.0;
  if (dist > 1.0) discard;
  float core = smoothstep(0.55, 0.0, dist);
  float halo = pow(max(0.0, 1.0 - dist), 2.2);
  float intensity = mix(halo, 1.0, core * 0.65);
  outColor = vec4(v_color.rgb, v_color.a * intensity);
}`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(
  gl: WebGL2RenderingContext,
  vertSrc: string,
  fragSrc: string
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function createBlades(count: number, seed = 42): Blade[] {
  let s = seed >>> 0;
  const rand = (): number => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const tesselation = 0.5;
  const blades: Blade[] = [];

  for (let i = 0; i < count; i++) {
    const rawSize = rand() * 4.0 + 4.2; // ~4.2 .. 8.2
    const size = Math.max(8, Math.round(rawSize / tesselation)); // 8..16 segments
    const xNorm = rand() * 1.36 - 0.18; // [-0.18, 1.18] for seamless parallax
    const depth = rand();

    blades.push({
      xNorm,
      size,
      baseScale: 3.6 / (rawSize / tesselation) + (rand() * 0.55 + 0.22) * tesselation,
      baseLengthX: (rand() * 4.2 + 2.8) * tesselation * rawSize,
      baseLengthY: (rand() * 5.2 + 2.5) * tesselation * rawSize,
      hardness: (rand() * 0.95 + 0.25) * tesselation,
      restOffset: rand() * 0.22 - 0.11,
      angle: 0,
      touchOffset: 0,
      touchVel: 0,
      h: rand(),
      s: rand(),
      b: rand(),
      depth,
      turbulenceX: xNorm * 6.5,
      tipX: 0,
      tipY: 0,
    });
  }

  // Sort back-to-front by depth for natural layering
  blades.sort((a, b) => a.depth - b.depth);
  return blades;
}

function createStars(count = 190): Star[] {
  const stars: Star[] = [];
  let s = 9001;
  const rand = (): number => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rand() * 1.2 - 0.1,
      y: Math.pow(rand(), 1.25) * 0.82,
      radius: rand() < 0.14 ? 2.2 + rand() * 1.2 : 1.0 + rand() * 1.1,
      alpha: 0.32 + rand() * 0.68,
      phase: rand() * Math.PI * 2,
      speed: 0.8 + rand() * 2.4,
    });
  }
  return stars;
}

export const GrassCanvas: React.FC<GrassCanvasProps> = ({
  config,
  pageOffset,
  gustTrigger,
  onPhaseUpdate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef<WallpaperConfig>(config);
  const pageOffsetRef = useRef<number>(pageOffset);
  const onPhaseUpdateRef = useRef(onPhaseUpdate);

  configRef.current = config;
  pageOffsetRef.current = pageOffset;
  onPhaseUpdateRef.current = onPhaseUpdate;

  const ripplesRef = useRef<Ripple[]>([]);
  const gustsRef = useRef<GustWake[]>([]);
  const burstQueueRef = useRef<Array<{ x: number; y: number; vx: number; vy: number }>>([]);
  const pointerRef = useRef<PointerState>({
    active: false,
    x: -9999,
    y: -9999,
    prevX: -9999,
    prevY: -9999,
    vx: 0,
    vy: 0,
  });
  const parallaxTargetRef = useRef<number>(0.5);
  const parallaxCurrentRef = useRef<number>(0.5);

  // Trigger a sweeping wind gust when gustTrigger increments
  useEffect(() => {
    if (gustTrigger === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    gustsRef.current.push({
      x: w * 0.15,
      y: h * 0.78,
      vx: w * 0.95,
      radius: 260,
      life: 0,
      maxLife: 1.5,
    });
    ripplesRef.current.push({
      x: w * 0.5,
      y: h * 0.82,
      radius: 10,
      maxRadius: Math.max(w, h) * 0.85,
      strength: 1.4,
      age: 0,
      maxAge: 1.4,
    });
  }, [gustTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const perlin = new PerlinNoise(2012);
    const stars = createStars(195);
    let blades = createBlades(configRef.current.bladeCount, 404);
    let lastBladeCount = configRef.current.bladeCount;

    const particles: Particle[] = [];
    const syncAmbientParticles = (targetCount: number, w: number, h: number) => {
      const ambient = particles.filter((p) => !p.isBurst);
      const bursts = particles.filter((p) => p.isBurst);
      while (ambient.length < targetCount) {
        ambient.push({
          x: Math.random() * w,
          y: h * (0.28 + Math.random() * 0.7),
          vx: (Math.random() - 0.5) * 18,
          vy: -6 - Math.random() * 14,
          size: 4 + Math.random() * 7,
          alpha: 0.3 + Math.random() * 0.7,
          life: Math.random() * 10,
          maxLife: 8 + Math.random() * 8,
          phase: Math.random() * Math.PI * 2,
          isBurst: false,
          hueShift: (Math.random() - 0.5) * 0.08,
        });
      }
      if (ambient.length > targetCount) {
        ambient.length = targetCount;
      }
      particles.length = 0;
      particles.push(...ambient, ...bursts);
    };

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    });

    const ctx2d = gl ? null : canvas.getContext('2d');

    // WebGL2 state
    let skyProg: WebGLProgram | null = null;
    let starProg: WebGLProgram | null = null;
    let grassProg: WebGLProgram | null = null;
    let particleProg: WebGLProgram | null = null;

    let skyVao: WebGLVertexArrayObject | null = null;
    let starVao: WebGLVertexArrayObject | null = null;
    let starVbo: WebGLBuffer | null = null;
    let grassVao: WebGLVertexArrayObject | null = null;
    let grassVbo: WebGLBuffer | null = null;
    let grassIbo: WebGLBuffer | null = null;
    let particleVao: WebGLVertexArrayObject | null = null;
    let particleVbo: WebGLBuffer | null = null;

    let grassVertexFloatData = new Float32Array(0);
    let grassIndexCount = 0;

    const rebuildGrassBuffers = (bladeList: Blade[]) => {
      let totalVerts = 0;
      let totalIndices = 0;
      for (let i = 0; i < bladeList.length; i++) {
        const segs = bladeList[i].size;
        totalVerts += (segs + 1) * 2;
        totalIndices += segs * 6;
      }
      // 8 floats per vertex: x, y, r, g, b, a, u, v
      grassVertexFloatData = new Float32Array(totalVerts * 8);
      grassIndexCount = totalIndices;

      if (gl && grassIbo) {
        const idx = new Uint32Array(totalIndices);
        let ii = 0;
        let vi = 0;
        for (let i = 0; i < bladeList.length; i++) {
          const segs = bladeList[i].size;
          for (let c = 0; c < segs; c++) {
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
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, grassIbo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      }
    };

    if (gl) {
      skyProg = createProgram(gl, SKY_VERT, SKY_FRAG);
      starProg = createProgram(gl, STAR_VERT, STAR_FRAG);
      grassProg = createProgram(gl, GRASS_VERT, GRASS_FRAG);
      particleProg = createProgram(gl, PARTICLE_VERT, PARTICLE_FRAG);

      // Sky quad
      skyVao = gl.createVertexArray();
      const skyVbo = gl.createBuffer();
      gl.bindVertexArray(skyVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, skyVbo);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW
      );
      if (skyProg) {
        const loc = gl.getAttribLocation(skyProg, 'a_pos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      }

      // Stars
      starVao = gl.createVertexArray();
      starVbo = gl.createBuffer();
      gl.bindVertexArray(starVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, starVbo);
      if (starProg) {
        const pLoc = gl.getAttribLocation(starProg, 'a_pos');
        const sLoc = gl.getAttribLocation(starProg, 'a_size');
        const aLoc = gl.getAttribLocation(starProg, 'a_alpha');
        gl.enableVertexAttribArray(pLoc);
        gl.vertexAttribPointer(pLoc, 2, gl.FLOAT, false, 16, 0);
        gl.enableVertexAttribArray(sLoc);
        gl.vertexAttribPointer(sLoc, 1, gl.FLOAT, false, 16, 8);
        gl.enableVertexAttribArray(aLoc);
        gl.vertexAttribPointer(aLoc, 1, gl.FLOAT, false, 16, 12);
      }

      // Grass
      grassVao = gl.createVertexArray();
      grassVbo = gl.createBuffer();
      grassIbo = gl.createBuffer();
      gl.bindVertexArray(grassVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, grassVbo);
      if (grassProg) {
        const pLoc = gl.getAttribLocation(grassProg, 'a_pos');
        const cLoc = gl.getAttribLocation(grassProg, 'a_color');
        const uLoc = gl.getAttribLocation(grassProg, 'a_uv');
        gl.enableVertexAttribArray(pLoc);
        gl.vertexAttribPointer(pLoc, 2, gl.FLOAT, false, 32, 0);
        gl.enableVertexAttribArray(cLoc);
        gl.vertexAttribPointer(cLoc, 4, gl.FLOAT, false, 32, 8);
        gl.enableVertexAttribArray(uLoc);
        gl.vertexAttribPointer(uLoc, 2, gl.FLOAT, false, 32, 24);
      }

      // Particles
      particleVao = gl.createVertexArray();
      particleVbo = gl.createBuffer();
      gl.bindVertexArray(particleVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, particleVbo);
      if (particleProg) {
        const pLoc = gl.getAttribLocation(particleProg, 'a_pos');
        const sLoc = gl.getAttribLocation(particleProg, 'a_size');
        const cLoc = gl.getAttribLocation(particleProg, 'a_color');
        gl.enableVertexAttribArray(pLoc);
        gl.vertexAttribPointer(pLoc, 2, gl.FLOAT, false, 28, 0);
        gl.enableVertexAttribArray(sLoc);
        gl.vertexAttribPointer(sLoc, 1, gl.FLOAT, false, 28, 8);
        gl.enableVertexAttribArray(cLoc);
        gl.vertexAttribPointer(cLoc, 4, gl.FLOAT, false, 28, 12);
      }

      rebuildGrassBuffers(blades);
    }

    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    // Reduced motion check
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    motionQuery.addEventListener('change', onMotionChange);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsedWindTime = 0;
    let cycleStartMs = performance.now();
    let lastPhaseEmit = 0;
    let lastEmittedFraction = -1;

    const starData = new Float32Array(stars.length * 4);
    const maxParticlesBuffer = 340;
    const particleData = new Float32Array(maxParticlesBuffer * 7);

    const animate = (nowMs: number) => {
      rafId = requestAnimationFrame(animate);

      const rawDt = (nowMs - lastTime) / 1000;
      lastTime = nowMs;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      const motionScale = reducedMotion ? 0.15 : 1.0;

      const cfg = configRef.current;

      // Rebuild blades if density changed
      if (cfg.bladeCount !== lastBladeCount) {
        blades = createBlades(cfg.bladeCount, 404);
        lastBladeCount = cfg.bladeCount;
        rebuildGrassBuffers(blades);
      }

      // Compute solar boundaries & day fraction
      const nowDate = new Date();
      const boundaries = computeSolarBoundaries(
        cfg.latitude,
        cfg.longitude,
        nowDate,
        cfg.hasCustomLocation
      );

      let dayFraction = cfg.manualTime;
      const presetOverride = presetToDayFraction(cfg.skyPreset, boundaries);
      if (presetOverride !== null) {
        dayFraction = presetOverride;
      } else if (cfg.timeMode === 'realtime') {
        dayFraction =
          (nowDate.getHours() * 3600 +
            nowDate.getMinutes() * 60 +
            nowDate.getSeconds() +
            nowDate.getMilliseconds() / 1000) /
          86400;
      } else if (cfg.timeMode === 'cycle') {
        const cycleSec = Math.max(10, cfg.cycleDurationSec);
        dayFraction = (((nowMs - cycleStartMs) / 1000) / cycleSec + 0.18) % 1;
      }

      const { sky, phase } = computeSkyState(dayFraction, boundaries);
      if (
        nowMs - lastPhaseEmit > 45 ||
        Math.abs(dayFraction - lastEmittedFraction) > 0.0007
      ) {
        lastPhaseEmit = nowMs;
        lastEmittedFraction = dayFraction;
        onPhaseUpdateRef.current?.(phase);
      }

      // Smooth parallax target
      if (cfg.parallaxMode === 'autodrift') {
        parallaxTargetRef.current = 0.5 + Math.sin(nowMs * 0.00025) * 0.45;
      } else if (cfg.parallaxMode === 'locked') {
        parallaxTargetRef.current = 0.5;
      } else if (cfg.showLauncherPreview) {
        parallaxTargetRef.current = pageOffsetRef.current;
      }
      parallaxCurrentRef.current +=
        (parallaxTargetRef.current - parallaxCurrentRef.current) * Math.min(1, dt * 6.0);
      const xOffsetPx = (0.5 - parallaxCurrentRef.current) * width * 0.18;

      // Update active ripples & gust wakes
      const ripples = ripplesRef.current;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.age += dt;
        r.radius = (r.age / r.maxAge) * r.maxRadius;
        if (r.age >= r.maxAge) {
          ripples.splice(i, 1);
        }
      }

      const gusts = gustsRef.current;
      for (let i = gusts.length - 1; i >= 0; i--) {
        const g = gusts[i];
        g.life += dt;
        g.x += g.vx * dt;
        if (g.life >= g.maxLife) {
          gusts.splice(i, 1);
        }
      }

      // Decay pointer velocity when stationary
      const ptr = pointerRef.current;
      ptr.vx *= Math.pow(0.02, dt);
      ptr.vy *= Math.pow(0.02, dt);

      // Wind time advancement
      elapsedWindTime += dt * 0.055 * cfg.windSpeed * motionScale;

      const palette = GRASS_PALETTES[cfg.palette];
      const bladeBrightness = Math.max(palette.nightMinBrightness, phase.brightness);
      const heightRatio = Math.max(0.55, Math.min(1.65, height / 820));
      const stiffness = 18.0 * cfg.springStiffness;
      const damping = 4.8 * Math.sqrt(cfg.springStiffness);
      const maxBend = 0.135;

      // Physics + vertex generation
      let vIdx = 0;
      const bladeLen = blades.length;

      for (let i = 0; i < bladeLen; i++) {
        const blade = blades[i];
        const baseX = blade.xNorm * width + xOffsetPx * (0.65 + blade.depth * 0.55);
        const baseY = height + 2;

        // 2D Perlin turbulence wind matching grass.rs
        const turb = (perlin.turbulence2(blade.turbulenceX, elapsedWindTime, 4.0) - 0.5) * 0.48;
        const targetWindAngle = turb * cfg.windStrength + blade.restOffset;

        // Frame-rate independent wind approach (60fps smooth)
        const windLerp = 1.0 - Math.exp(-5.2 * dt);
        blade.angle += (targetWindAngle - blade.angle) * windLerp;

        // Touch & ripple & gust impulse accumulation
        let touchAccel = 0;
        const midX = blade.tipX > 0 ? (baseX + blade.tipX) * 0.5 : baseX;
        const midY = blade.tipY > 0 ? (baseY + blade.tipY) * 0.5 : height * 0.72;

        if (ptr.active && cfg.touchRadius > 0) {
          const dx = midX - ptr.x;
          const dy = midY - ptr.y;
          const distSq = dx * dx + dy * dy;
          const rad = cfg.touchRadius;
          if (distSq < rad * rad) {
            const dist = Math.sqrt(distSq) || 1;
            const falloff = Math.pow(1 - dist / rad, 1.45);
            const f = cfg.touchForce * falloff;

            if (cfg.touchMode === 'part') {
              const sign = dx >= 0 ? 1 : -1;
              touchAccel += sign * f * 2.8 + (ptr.vx / 550) * f * 1.9;
            } else if (cfg.touchMode === 'attract') {
              const sign = dx >= 0 ? -1 : 1;
              touchAccel += sign * f * 2.2;
            } else if (cfg.touchMode === 'gust') {
              const dir = Math.abs(ptr.vx) > 15 ? Math.sign(ptr.vx) : 1;
              touchAccel += dir * f * (1.2 + Math.min(2.5, Math.abs(ptr.vx) / 300));
            } else if (cfg.touchMode === 'ripple') {
              const sign = dx >= 0 ? 1 : -1;
              touchAccel += sign * f * 1.6;
            }
          }
        }

        // Expanding ripples
        for (let r = 0; r < ripples.length; r++) {
          const rip = ripples[r];
          const dx = baseX - rip.x;
          const dy = height * 0.78 - rip.y;
          const dist = Math.hypot(dx, dy);
          const ringWidth = 85;
          const delta = Math.abs(dist - rip.radius);
          if (delta < ringWidth) {
            const fade = (1 - rip.age / rip.maxAge) * (1 - delta / ringWidth);
            const sign = dx >= 0 ? 1 : -1;
            touchAccel += sign * fade * rip.strength * 2.4;
          }
        }

        // Gust wakes
        for (let g = 0; g < gusts.length; g++) {
          const gw = gusts[g];
          const dx = baseX - gw.x;
          const dy = height * 0.78 - gw.y;
          const dist = Math.hypot(dx, dy);
          if (dist < gw.radius) {
            const fade = (1 - gw.life / gw.maxLife) * (1 - dist / gw.radius);
            touchAccel += (gw.vx / 450) * fade * 2.4;
          }
        }

        // Second-order spring integrator for touch deflection
        const springForce = -stiffness * blade.touchOffset - damping * blade.touchVel;
        blade.touchVel += (springForce + touchAccel) * dt;
        blade.touchOffset += blade.touchVel * dt;
        blade.touchOffset = Math.max(-maxBend * 1.4, Math.min(maxBend * 1.4, blade.touchOffset));

        const totalAngle = Math.max(-maxBend, Math.min(maxBend, blade.angle + blade.touchOffset));

        // Color calculation in HSB
        const hue = palette.hueBase + blade.h * palette.hueRange;
        const sat = palette.satMin + blade.s * palette.satRange;
        const depthDim = 0.78 + blade.depth * 0.28;
        const bri =
          (palette.brightMin + blade.b * palette.brightRange) *
          bladeBrightness *
          depthDim;
        const [cr, cg, cb] = hsbToRgb(hue, sat, Math.min(1, bri));

        // Warm sunrise/sunset rim tint & cool nocturnal horizon bounce
        const goldenBoost = phase.twilightWarmth * (0.06 + phase.brightness * 0.14);
        const nightBounce = (1 - Math.min(1, phase.brightness * 3.0)) * 0.03;
        const rCol = Math.min(1, cr + goldenBoost + sky.horizon[0] * nightBounce);
        const gCol = Math.min(1, cg + goldenBoost * 0.52 + sky.horizon[1] * nightBounce);
        const bCol = Math.min(1, cb + goldenBoost * 0.12 + sky.horizon[2] * nightBounce);

        // Build tapered segmented ribbon vertices
        let bx = baseX;
        let by = baseY;
        let curAngle = Math.PI * 0.5;
        const segCount = blade.size;
        const dAngle = totalAngle * blade.hardness;
        const scale = blade.baseScale * cfg.bladeThickness;
        const lenX = blade.baseLengthX * heightRatio * cfg.bladeHeightScale;
        const lenY = blade.baseLengthY * heightRatio * cfg.bladeHeightScale;

        if (gl) {
          const siBase = segCount * scale;
          // Bottom pair
          grassVertexFloatData[vIdx++] = bx - siBase;
          grassVertexFloatData[vIdx++] = by;
          grassVertexFloatData[vIdx++] = rCol;
          grassVertexFloatData[vIdx++] = gCol;
          grassVertexFloatData[vIdx++] = bCol;
          grassVertexFloatData[vIdx++] = 1.0;
          grassVertexFloatData[vIdx++] = 0.0;
          grassVertexFloatData[vIdx++] = 0.0;

          grassVertexFloatData[vIdx++] = bx + siBase;
          grassVertexFloatData[vIdx++] = by;
          grassVertexFloatData[vIdx++] = rCol;
          grassVertexFloatData[vIdx++] = gCol;
          grassVertexFloatData[vIdx++] = bCol;
          grassVertexFloatData[vIdx++] = 1.0;
          grassVertexFloatData[vIdx++] = 1.0;
          grassVertexFloatData[vIdx++] = 0.0;

          for (let s = segCount; s > 0; s--) {
            const topX = bx - Math.cos(curAngle) * lenX;
            const topY = by - Math.sin(curAngle) * lenY;
            const si = s * scale;
            const spi = Math.max(0.15, si - scale);
            const vNorm = (segCount - s + 1) / segCount;

            grassVertexFloatData[vIdx++] = topX - spi;
            grassVertexFloatData[vIdx++] = topY;
            grassVertexFloatData[vIdx++] = rCol;
            grassVertexFloatData[vIdx++] = gCol;
            grassVertexFloatData[vIdx++] = bCol;
            grassVertexFloatData[vIdx++] = 1.0;
            grassVertexFloatData[vIdx++] = 0.0;
            grassVertexFloatData[vIdx++] = vNorm;

            grassVertexFloatData[vIdx++] = topX + spi;
            grassVertexFloatData[vIdx++] = topY;
            grassVertexFloatData[vIdx++] = rCol;
            grassVertexFloatData[vIdx++] = gCol;
            grassVertexFloatData[vIdx++] = bCol;
            grassVertexFloatData[vIdx++] = 1.0;
            grassVertexFloatData[vIdx++] = 1.0;
            grassVertexFloatData[vIdx++] = vNorm;

            bx = topX;
            by = topY;
            curAngle += dAngle;
          }
        } else {
          // Canvas2D tip calculation
          for (let s = segCount; s > 0; s--) {
            bx = bx - Math.cos(curAngle) * lenX;
            by = by - Math.sin(curAngle) * lenY;
            curAngle += dAngle;
          }
        }

        blade.tipX = bx;
        blade.tipY = by;
      }

      // Particles update
      const targetAmbient = cfg.particleType === 'none' ? 0 : cfg.particleDensity;
      syncAmbientParticles(targetAmbient, width, height);

      while (burstQueueRef.current.length > 0 && particles.length < maxParticlesBuffer) {
        const b = burstQueueRef.current.shift()!;
        particles.push({
          x: b.x + (Math.random() - 0.5) * 18,
          y: b.y + (Math.random() - 0.5) * 18,
          vx: b.vx * 0.25 + (Math.random() - 0.5) * 110,
          vy: b.vy * 0.25 - 30 - Math.random() * 90,
          size: 5 + Math.random() * 7,
          alpha: 0.95,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.7,
          phase: Math.random() * Math.PI * 2,
          isBurst: true,
          hueShift: (Math.random() - 0.5) * 0.1,
        });
      }

      let pRenderCount = 0;
      const timeSec = nowMs * 0.001;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;

        if (p.isBurst) {
          p.vy += 40 * dt;
          p.vx *= Math.pow(0.25, dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }
        } else {
          const windPush =
            (perlin.noise2(p.x * 0.004, elapsedWindTime * 1.4) - 0.1) *
            42 *
            cfg.windStrength;
          if (cfg.particleType === 'fireflies') {
            p.vx += (Math.sin(timeSec * 1.3 + p.phase) * 16 + windPush * 0.45 - p.vx) * dt * 1.4;
            p.vy += (Math.cos(timeSec * 1.1 + p.phase) * 14 - 4 - p.vy) * dt * 1.4;
          } else if (cfg.particleType === 'pollen') {
            p.vx += (windPush + 18 * cfg.windStrength - p.vx) * dt * 2.0;
            p.vy += (Math.sin(timeSec * 1.8 + p.phase) * 12 - 10 - p.vy) * dt * 1.5;
          } else if (cfg.particleType === 'dew') {
            p.vx += (windPush * 0.5 - p.vx) * dt * 1.8;
            p.vy += (-28 - Math.sin(timeSec + p.phase) * 6 - p.vy) * dt * 1.6;
          } else {
            // starlight
            p.vx += (Math.sin(timeSec * 0.9 + p.phase) * 10 + windPush * 0.25 - p.vx) * dt;
            p.vy += (-22 - p.vy) * dt;
          }

          // Pointer repels nearby ambient particles gently
          if (ptr.active) {
            const dx = p.x - ptr.x;
            const dy = p.y - ptr.y;
            const d2 = dx * dx + dy * dy;
            const rad = cfg.touchRadius * 0.9;
            if (d2 < rad * rad && d2 > 1) {
              const d = Math.sqrt(d2);
              const push = ((1 - d / rad) * 160 * cfg.touchForce) / d;
              p.vx += dx * push * dt;
              p.vy += dy * push * dt;
            }
          }

          p.x += p.vx * dt * motionScale;
          p.y += p.vy * dt * motionScale;

          if (p.x < -30) p.x = width + 25;
          if (p.x > width + 30) p.x = -25;
          if (p.y < height * 0.08 || p.life > p.maxLife) {
            p.x = Math.random() * width;
            p.y = height * (0.55 + Math.random() * 0.42);
            p.life = 0;
          }
          if (p.y > height + 20) p.y = height * 0.45;
        }

        if (pRenderCount < maxParticlesBuffer) {
          const lifeT = p.life / p.maxLife;
          const envAlpha = p.isBurst
            ? 1 - lifeT
            : Math.sin(Math.min(1, lifeT) * Math.PI);
          const pulse =
            cfg.particleType === 'fireflies'
              ? 0.45 + 0.55 * Math.sin(timeSec * 3.2 + p.phase)
              : 0.78 + 0.22 * Math.sin(timeSec * 2.5 + p.phase);

          let pr = 0.75;
          let pg = 1.0;
          let pb = 0.35;
          let typeAlpha = 0.85;

          if (cfg.particleType === 'fireflies') {
            pr = 0.78 + p.hueShift;
            pg = 1.0;
            pb = 0.34;
            // Fireflies glow brightest at twilight & night
            typeAlpha = 0.4 + (1 - phase.brightness * 0.65) * 0.6;
          } else if (cfg.particleType === 'pollen') {
            pr = 0.98;
            pg = 0.96;
            pb = 0.78;
            typeAlpha = 0.45 + phase.brightness * 0.45;
          } else if (cfg.particleType === 'dew') {
            pr = 0.78;
            pg = 0.96;
            pb = 1.0;
            typeAlpha = 0.75;
          } else if (cfg.particleType === 'starlight') {
            pr = 0.68;
            pg = 0.86;
            pb = 1.0;
            typeAlpha = 0.55 + phase.starAlpha * 0.45;
          }

          if (p.isBurst) {
            pr = 0.85;
            pg = 1.0;
            pb = 0.58;
            typeAlpha = 0.95;
          }

          const finalAlpha = Math.max(
            0,
            Math.min(1, envAlpha * pulse * p.alpha * typeAlpha * cfg.particleGlow)
          );

          const off = pRenderCount * 7;
          particleData[off] = p.x;
          particleData[off + 1] = p.y;
          particleData[off + 2] = p.size * (0.75 + cfg.particleGlow * 0.35);
          particleData[off + 3] = pr;
          particleData[off + 4] = pg;
          particleData[off + 5] = pb;
          particleData[off + 6] = finalAlpha;
          pRenderCount++;
        }
      }

      // Also push ripple glow motes into particleData if touchRippleGlow is enabled
      if (cfg.touchRippleGlow && ripples.length > 0) {
        for (let r = 0; r < ripples.length; r++) {
          const rip = ripples[r];
          const ringAlpha = (1 - rip.age / rip.maxAge) * 0.42;
          const samples = 14;
          for (let s = 0; s < samples && pRenderCount < maxParticlesBuffer; s++) {
            const ang = (s / samples) * Math.PI * 2 + rip.age * 1.5;
            const px = rip.x + Math.cos(ang) * rip.radius;
            const py = rip.y + Math.sin(ang) * rip.radius * 0.42;
            const off = pRenderCount * 7;
            particleData[off] = px;
            particleData[off + 1] = py;
            particleData[off + 2] = 9;
            particleData[off + 3] = 0.72;
            particleData[off + 4] = 1.0;
            particleData[off + 5] = 0.48;
            particleData[off + 6] = ringAlpha;
            pRenderCount++;
          }
        }
      }

      if (gl && skyProg && starProg && grassProg && particleProg) {
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        // 1. Sky Pass
        gl.useProgram(skyProg);
        gl.bindVertexArray(skyVao);
        gl.uniform3fv(gl.getUniformLocation(skyProg, 'u_top'), sky.top);
        gl.uniform3fv(gl.getUniformLocation(skyProg, 'u_mid'), sky.mid);
        gl.uniform3fv(gl.getUniformLocation(skyProg, 'u_horizon'), sky.horizon);
        gl.uniform1f(gl.getUniformLocation(skyProg, 'u_time'), timeSec);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        // 2. Starfield Pass
        if (phase.starAlpha > 0.01) {
          for (let i = 0; i < stars.length; i++) {
            const st = stars[i];
            const sx = st.x * width + xOffsetPx * 0.25;
            const sy = st.y * height;
            const twinkle = cfg.starTwinkle
              ? 0.55 + 0.45 * Math.sin(timeSec * st.speed + st.phase)
              : 1.0;
            const idx = i * 4;
            starData[idx] = sx;
            starData[idx + 1] = sy;
            starData[idx + 2] = st.radius;
            starData[idx + 3] = st.alpha * twinkle * phase.starAlpha;
          }
          gl.useProgram(starProg);
          gl.bindVertexArray(starVao);
          gl.bindBuffer(gl.ARRAY_BUFFER, starVbo);
          gl.bufferData(gl.ARRAY_BUFFER, starData, gl.DYNAMIC_DRAW);
          gl.uniform2f(gl.getUniformLocation(starProg, 'u_resolution'), width, height);
          gl.uniform1f(gl.getUniformLocation(starProg, 'u_dpr'), dpr);
          gl.drawArrays(gl.POINTS, 0, stars.length);
        }

        // 3. Grass Blades Mesh Pass
        gl.useProgram(grassProg);
        gl.bindVertexArray(grassVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, grassVbo);
        gl.bufferData(gl.ARRAY_BUFFER, grassVertexFloatData, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, grassIbo);
        const tipWarm: [number, number, number] = [
          sky.top[0] * 0.25 + phase.twilightWarmth * 0.28,
          sky.top[1] * 0.2 + phase.twilightWarmth * 0.15,
          sky.horizon[2] * 0.18,
        ];
        const tipMix = Math.min(0.65, 0.14 + phase.twilightWarmth * 0.42 + (1 - phase.brightness) * 0.12);
        const rootDepth = 0.44 + phase.brightness * 0.18;
        gl.uniform2f(gl.getUniformLocation(grassProg, 'u_resolution'), width, height);
        gl.uniform3fv(gl.getUniformLocation(grassProg, 'u_skyTipTint'), tipWarm);
        gl.uniform1f(gl.getUniformLocation(grassProg, 'u_skyTintMix'), tipMix);
        gl.uniform1f(gl.getUniformLocation(grassProg, 'u_rootDepth'), rootDepth);
        gl.drawElements(gl.TRIANGLES, grassIndexCount, gl.UNSIGNED_INT, 0);

        // 4. Particles Pass (Additive glow)
        if (pRenderCount > 0) {
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
          gl.useProgram(particleProg);
          gl.bindVertexArray(particleVao);
          gl.bindBuffer(gl.ARRAY_BUFFER, particleVbo);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            particleData.subarray(0, pRenderCount * 7),
            gl.DYNAMIC_DRAW
          );
          gl.uniform2f(gl.getUniformLocation(particleProg, 'u_resolution'), width, height);
          gl.uniform1f(gl.getUniformLocation(particleProg, 'u_dpr'), dpr);
          gl.drawArrays(gl.POINTS, 0, pRenderCount);
        }
      } else if (ctx2d) {
        // Canvas2D Fallback
        ctx2d.save();
        ctx2d.scale(dpr, dpr);
        const grad = ctx2d.createLinearGradient(0, 0, 0, height);
        const toCss = (c: [number, number, number]) =>
          `rgb(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)})`;
        grad.addColorStop(0, toCss(sky.top));
        grad.addColorStop(0.52, toCss(sky.mid));
        grad.addColorStop(1, toCss(sky.horizon));
        ctx2d.fillStyle = grad;
        ctx2d.fillRect(0, 0, width, height);

        if (phase.starAlpha > 0.01) {
          for (let i = 0; i < stars.length; i++) {
            const st = stars[i];
            const twinkle = cfg.starTwinkle
              ? 0.55 + 0.45 * Math.sin(timeSec * st.speed + st.phase)
              : 1.0;
            ctx2d.fillStyle = `rgba(235, 244, 255, ${(st.alpha * twinkle * phase.starAlpha).toFixed(3)})`;
            ctx2d.beginPath();
            ctx2d.arc(st.x * width + xOffsetPx * 0.25, st.y * height, st.radius * 0.65, 0, Math.PI * 2);
            ctx2d.fill();
          }
        }

        for (let i = 0; i < bladeLen; i++) {
          const blade = blades[i];
          const baseX = blade.xNorm * width + xOffsetPx * (0.65 + blade.depth * 0.55);
          const baseY = height + 2;
          const hue = palette.hueBase + blade.h * palette.hueRange;
          const sat = palette.satMin + blade.s * palette.satRange;
          const bri = (palette.brightMin + blade.b * palette.brightRange) * bladeBrightness * (0.78 + blade.depth * 0.28);
          const [cr, cg, cb] = hsbToRgb(hue, sat, Math.min(1, bri));
          const goldenBoost = phase.twilightWarmth * (0.06 + phase.brightness * 0.14);
          const nightBounce = (1 - Math.min(1, phase.brightness * 3.0)) * 0.03;
          const r = Math.min(1, cr + goldenBoost + sky.horizon[0] * nightBounce);
          const g = Math.min(1, cg + goldenBoost * 0.52 + sky.horizon[1] * nightBounce);
          const b = Math.min(1, cb + goldenBoost * 0.12 + sky.horizon[2] * nightBounce);
          ctx2d.fillStyle = `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
          const halfW = blade.size * blade.baseScale * cfg.bladeThickness;
          ctx2d.beginPath();
          ctx2d.moveTo(baseX - halfW, baseY);
          ctx2d.quadraticCurveTo(
            (baseX + blade.tipX) * 0.5,
            (baseY + blade.tipY) * 0.55,
            blade.tipX,
            blade.tipY
          );
          ctx2d.quadraticCurveTo(
            (baseX + blade.tipX) * 0.5 + halfW * 0.4,
            (baseY + blade.tipY) * 0.55,
            baseX + halfW,
            baseY
          );
          ctx2d.closePath();
          ctx2d.fill();
        }

        for (let i = 0; i < pRenderCount; i++) {
          const off = i * 7;
          const px = particleData[off];
          const py = particleData[off + 1];
          const ps = particleData[off + 2] * 0.5;
          const pr = Math.round(particleData[off + 3] * 255);
          const pg = Math.round(particleData[off + 4] * 255);
          const pb = Math.round(particleData[off + 5] * 255);
          const pa = particleData[off + 6];
          ctx2d.fillStyle = `rgba(${pr}, ${pg}, ${pb}, ${pa.toFixed(3)})`;
          ctx2d.beginPath();
          ctx2d.arc(px, py, ps, 0, Math.PI * 2);
          ctx2d.fill();
        }
        ctx2d.restore();
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  const spawnBurst = (x: number, y: number, vx: number, vy: number, count: number) => {
    if (!configRef.current.touchBurst) return;
    for (let i = 0; i < count; i++) {
      burstQueueRef.current.push({ x, y, vx, vy });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    pointerRef.current = {
      active: true,
      x,
      y,
      prevX: x,
      prevY: y,
      vx: 0,
      vy: 0,
    };

    if (configRef.current.touchMode === 'ripple' || configRef.current.touchRippleGlow) {
      ripplesRef.current.push({
        x,
        y,
        radius: 6,
        maxRadius: configRef.current.touchRadius * 2.4,
        strength: configRef.current.touchForce,
        age: 0,
        maxAge: 0.95,
      });
    }
    spawnBurst(x, y, 0, -40, 8);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (configRef.current.parallaxMode === 'interactive' && !configRef.current.showLauncherPreview) {
      parallaxTargetRef.current = Math.max(0, Math.min(1, x / Math.max(1, rect.width)));
    }

    const ptr = pointerRef.current;
    const vx = (x - ptr.x) * 26;
    const vy = (y - ptr.y) * 26;
    ptr.prevX = ptr.x;
    ptr.prevY = ptr.y;
    ptr.x = x;
    ptr.y = y;
    ptr.vx = Math.max(-1400, Math.min(1400, vx));
    ptr.vy = Math.max(-1400, Math.min(1400, vy));
    ptr.active = e.buttons > 0 || e.pointerType === 'mouse';

    if (e.buttons > 0 || e.pointerType === 'touch') {
      if (configRef.current.touchMode === 'gust' && Math.abs(vx) > 60) {
        gustsRef.current.push({
          x,
          y,
          vx: Math.max(-900, Math.min(900, vx * 0.45)),
          radius: configRef.current.touchRadius * 1.15,
          life: 0,
          maxLife: 0.9,
        });
      }
      if (Math.random() < 0.35) {
        spawnBurst(x, y, vx * 0.2, vy * 0.2, 2);
      }
    }
  };

  const handlePointerUp = () => {
    pointerRef.current.active = false;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className="fixed inset-0 w-full h-full block touch-none select-none cursor-crosshair"
      aria-label="Interactive live grass wallpaper canvas"
    />
  );
};
