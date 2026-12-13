const MAX_RIPPLES = 5;
const MAX_PARTICLES = 100;
const CYCLE_SECONDS = 150;
const GRASS_COUNT = 2600;

export function createEffects() {
  return { ripples: [], particles: [] };
}

export function addTouchEffect(effects, x, y, random = Math.random) {
  effects.ripples.push({ x, y, age: 0 });
  if (effects.ripples.length > MAX_RIPPLES) effects.ripples.shift();

  for (let i = 0; i < 18; i += 1) {
    const angle = random() * Math.PI * 2;
    const speed = 0.12 + random() * 0.34;
    effects.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      lifetime: 0.65 + random() * 0.65,
      size: 2 + random() * 4,
    });
  }
  if (effects.particles.length > MAX_PARTICLES) {
    effects.particles.splice(0, effects.particles.length - MAX_PARTICLES);
  }
}

export function advanceEffects(effects, deltaSeconds) {
  const delta = Math.max(0, Math.min(deltaSeconds, 0.1));
  for (const ripple of effects.ripples) ripple.age += delta;
  effects.ripples = effects.ripples.filter((ripple) => ripple.age < 1.8);

  for (const particle of effects.particles) {
    particle.age += delta;
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.vy += delta * 0.12;
  }
  effects.particles = effects.particles.filter((particle) => particle.age < particle.lifetime);
}

const sceneVertex = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const sceneFragment = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform float uCycle;
uniform vec3 uRipples[5];
uniform vec2 uResolution;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = vUv;
  float angle = uCycle * 6.2831853 - 1.5707963;
  float sunHeight = sin(angle);
  float daylight = smoothstep(-0.12, 0.2, sunHeight);
  float twilight = 1.0 - smoothstep(0.02, 0.48, abs(sunHeight));
  vec3 nightTop = vec3(0.025, 0.055, 0.15);
  vec3 dayTop = vec3(0.12, 0.49, 0.79);
  vec3 nightHorizon = vec3(0.12, 0.17, 0.3);
  vec3 dayHorizon = vec3(0.74, 0.86, 0.91);
  vec3 sky = mix(mix(nightHorizon, nightTop, smoothstep(0.0, 1.0, uv.y)),
                 mix(dayHorizon, dayTop, smoothstep(0.0, 1.0, uv.y)), daylight);
  sky = mix(sky, vec3(1.0, 0.47, 0.27), twilight * (1.0 - smoothstep(0.12, 0.8, uv.y)) * 0.72);

  vec2 sun = vec2(0.5 + cos(angle) * 0.38, 0.38 + sunHeight * 0.3);
  float sunDisc = 1.0 - smoothstep(0.025, 0.03, distance(uv, sun));
  float sunGlow = exp(-distance(uv, sun) * 8.0) * daylight;
  sky += vec3(1.0, 0.75, 0.42) * (sunDisc * 0.9 + sunGlow * 0.24);

  vec2 moon = vec2(0.5 - cos(angle) * 0.38, 0.38 - sunHeight * 0.3);
  float moonDisc = 1.0 - smoothstep(0.018, 0.024, distance(uv, moon));
  sky += vec3(0.76, 0.85, 1.0) * moonDisc * (1.0 - daylight);

  vec2 starGrid = floor(uv * vec2(88.0, 48.0));
  float star = step(0.988, hash(starGrid));
  star *= smoothstep(0.55, 1.0, hash(starGrid + 3.1)) * (1.0 - daylight);
  sky += vec3(0.75, 0.85, 1.0) * star * smoothstep(0.2, 0.72, uv.y);

  float hillFar = 0.24 + 0.035 * sin(uv.x * 8.0 + 1.2) + 0.02 * sin(uv.x * 17.0);
  float hillNear = 0.14 + 0.025 * sin(uv.x * 9.0) + 0.012 * sin(uv.x * 23.0 + 2.0);
  vec3 farGreen = mix(vec3(0.055, 0.16, 0.2), vec3(0.28, 0.47, 0.35), daylight);
  vec3 nearGreen = mix(vec3(0.018, 0.075, 0.08), vec3(0.075, 0.28, 0.12), daylight);
  if (uv.y < hillFar) sky = farGreen;
  if (uv.y < hillNear) sky = nearGreen;

  for (int i = 0; i < 5; i++) {
    float age = uRipples[i].z;
    float radius = age * 0.28;
    float d = distance((uv - uRipples[i].xy) * vec2(uResolution.x / uResolution.y, 1.0), vec2(0.0));
    float ring = 1.0 - smoothstep(0.008, 0.018, abs(d - radius));
    float alive = 1.0 - smoothstep(1.25, 1.8, age);
    sky += vec3(0.45, 0.83, 0.98) * ring * alive * 0.48;
  }

  outColor = vec4(sky, 1.0);
}`;

const grassVertex = `#version 300 es
precision highp float;
uniform float uTime;
uniform vec2 uResolution;
out float vShade;

float hash(float n) { return fract(sin(n) * 43758.5453); }

void main() {
  float id = float(gl_InstanceID);
  float x = hash(id * 1.73) * 2.0 - 1.0;
  float depth = hash(id * 2.31);
  float baseY = -0.79 + depth * 0.23;
  float height = 0.09 + depth * 0.26 + hash(id * 4.17) * 0.07;
  float width = (0.0012 + depth * 0.0032) * (uResolution.y / uResolution.x);
  float phase = hash(id * 5.13) * 6.2831853;
  float gust = sin(uTime * 1.5 + x * 3.0) + 0.35 * sin(uTime * 2.4 + phase);
  int vertex = gl_VertexID;
  float side = vertex == 0 ? -1.0 : (vertex == 1 ? 1.0 : 0.0);
  float t = vertex == 2 ? 1.0 : 0.0;
  float bend = gust * t * t * (0.035 + height * 0.13);
  vec2 pos = vec2(x + bend + side * width * (1.0 - t), baseY + t * height);
  gl_Position = vec4(pos, 0.0, 1.0);
  vShade = 0.55 + depth * 0.4;
}`;

const grassFragment = `#version 300 es
precision highp float;
in float vShade;
out vec4 outColor;
void main() {
  outColor = vec4(vec3(0.13, 0.43, 0.16) * vShade + vec3(0.02, 0.08, 0.015), 1.0);
}`;

const particleVertex = `#version 300 es
precision highp float;
in vec2 aPosition;
in float aSize;
in float aLife;
uniform vec2 uResolution;
out float vLife;
void main() {
  gl_Position = vec4(aPosition * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = aSize * (uResolution.y / 700.0);
  vLife = aLife;
}`;

const particleFragment = `#version 300 es
precision highp float;
in float vLife;
out vec4 outColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float glow = 1.0 - smoothstep(0.12, 0.5, d);
  outColor = vec4(vec3(1.0, 0.82, 0.48), glow * (1.0 - vLife) * 0.9);
}`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message || "Unable to compile wallpaper shader");
  }
  return shader;
}

function createProgram(gl, vertexSource, fragmentSource) {
  const program = gl.createProgram();
  gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(message || "Unable to link wallpaper shader");
  }
  return program;
}

function createScene(gl) {
  const sceneProgram = createProgram(gl, sceneVertex, sceneFragment);
  const grassProgram = createProgram(gl, grassVertex, grassFragment);
  const particleProgram = createProgram(gl, particleVertex, particleFragment);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const sceneVao = gl.createVertexArray();
  gl.bindVertexArray(sceneVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  const scenePosition = gl.getAttribLocation(sceneProgram, "aPosition");
  gl.enableVertexAttribArray(scenePosition);
  gl.vertexAttribPointer(scenePosition, 2, gl.FLOAT, false, 0, 0);

  const particleVao = gl.createVertexArray();
  const particleBuffer = gl.createBuffer();
  gl.bindVertexArray(particleVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, particleBuffer);
  const stride = 4 * Float32Array.BYTES_PER_ELEMENT;
  for (const [name, size, offset] of [["aPosition", 2, 0], ["aSize", 1, 2], ["aLife", 1, 3]]) {
    const location = gl.getAttribLocation(particleProgram, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset * Float32Array.BYTES_PER_ELEMENT);
  }
  gl.bindVertexArray(null);
  return { sceneProgram, grassProgram, particleProgram, sceneVao, particleVao, particleBuffer };
}

export function startWallpaper(canvas, options = {}) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true });
  if (!gl) return null;

  const scene = createScene(gl);
  const effects = createEffects();
  const slider = options.slider;
  let cycle = Number(slider?.value ?? 0.42);
  let paused = false;
  let previousTime;
  let elapsed = 0;
  let animationId;
  let pixelRatio = 1;
  const uniform = (program, name) => gl.getUniformLocation(program, name);

  function resize() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(canvas.clientWidth * pixelRatio));
    const height = Math.max(1, Math.floor(canvas.clientHeight * pixelRatio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  function render(now) {
    const time = now * 0.001;
    const delta = previousTime === undefined ? 0 : Math.min(time - previousTime, 0.1);
    previousTime = time;
    if (!paused) elapsed += delta;
    if (!paused) {
      if (slider && document.activeElement !== slider) {
        cycle = (cycle + delta / CYCLE_SECONDS) % 1;
        slider.value = String(cycle);
      } else if (slider) {
        cycle = Number(slider.value);
      } else {
        cycle = (cycle + delta / CYCLE_SECONDS) % 1;
      }
    } else if (slider) {
      cycle = Number(slider.value);
    }
    if (!paused) advanceEffects(effects, delta);
    resize();

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(scene.sceneProgram);
    gl.bindVertexArray(scene.sceneVao);
    gl.uniform1f(uniform(scene.sceneProgram, "uCycle"), cycle);
    gl.uniform2f(uniform(scene.sceneProgram, "uResolution"), canvas.width, canvas.height);
    const rippleData = new Float32Array(MAX_RIPPLES * 3);
    effects.ripples.forEach((ripple, index) => {
      rippleData.set([ripple.x, ripple.y, ripple.age], index * 3);
    });
    gl.uniform3fv(uniform(scene.sceneProgram, "uRipples[0]"), rippleData);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    gl.useProgram(scene.grassProgram);
    gl.uniform1f(uniform(scene.grassProgram, "uTime"), elapsed);
    gl.uniform2f(uniform(scene.grassProgram, "uResolution"), canvas.width, canvas.height);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, GRASS_COUNT);

    if (effects.particles.length) {
      const particleData = new Float32Array(effects.particles.length * 4);
      effects.particles.forEach((particle, index) => {
        particleData.set([
          particle.x,
          particle.y,
          particle.size * pixelRatio,
          particle.age / particle.lifetime,
        ], index * 4);
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, scene.particleBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, particleData, gl.DYNAMIC_DRAW);
      gl.useProgram(scene.particleProgram);
      gl.bindVertexArray(scene.particleVao);
      gl.uniform2f(uniform(scene.particleProgram, "uResolution"), canvas.width, canvas.height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.drawArrays(gl.POINTS, 0, effects.particles.length);
      gl.disable(gl.BLEND);
    }
    animationId = requestAnimationFrame(render);
  }

  canvas.addEventListener("pointerdown", (event) => {
    const bounds = canvas.getBoundingClientRect();
    addTouchEffect(
      effects,
      (event.clientX - bounds.left) / bounds.width,
      1 - (event.clientY - bounds.top) / bounds.height,
    );
  });
  slider?.addEventListener("input", () => { cycle = Number(slider.value); });
  options.toggle?.addEventListener("click", (event) => {
    paused = !paused;
    event.currentTarget.textContent = paused ? "Resume motion" : "Pause motion";
    event.currentTarget.setAttribute("aria-pressed", String(paused));
  });
  window.addEventListener("resize", resize);
  resize();
  animationId = requestAnimationFrame(render);

  return {
    stop() {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

if (typeof document !== "undefined") {
  const canvas = document.querySelector("#wallpaper");
  if (canvas) {
    const app = startWallpaper(canvas, {
      slider: document.querySelector("#time-of-day"),
      toggle: document.querySelector("#motion-toggle"),
    });
    if (!app) document.querySelector("#webgl-error").hidden = false;
  }
}
