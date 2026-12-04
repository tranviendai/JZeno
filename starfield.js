// GPU-accelerated WebGL 3D Antigravity 7-Color Prismatic Field
// Adapts seamlessly to both Light (White) and Dark (Black) themes at 60-120fps.

const canvas = document.querySelector("#starfield");
if (canvas) initAntigravityField(canvas);

function isLightTheme() {
  return document.documentElement.dataset.theme === "light";
}

function initAntigravityField(canvas) {
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
    premultipliedAlpha: true,
  });

  if (!gl) {
    initCanvas2DFallback(canvas, motion);
    return;
  }

  const VERT_SRC = `
    precision highp float;

    attribute vec4 aSeed;   // x: u, y: v, z: phase, w: size
    attribute vec2 aExtra;  // x: layer (0=ring/ribbon, 1=ambient depth), y: hueOffset

    uniform float uTime;
    uniform float uScroll;       // 0..1 page progress
    uniform vec2  uResolution;
    uniform vec2  uMouse;        // NDC -1..1
    uniform vec2  uMouseVel;     // smoothed NDC velocity
    uniform float uMouseActive;  // 0..1 smooth fade
    uniform float uDpr;
    uniform float uLightMode;    // 0.0 dark, 1.0 light

    varying vec3  vColor;
    varying float vAlpha;
    varying float vEnergy;
    varying float vLightMode;

    // 7-color Google Antigravity spectrum
    vec3 spectrum7(float t) {
      float x = fract(t) * 7.0;
      vec3 c0 = vec3(0.200, 0.455, 0.945); // Electric Blue
      vec3 c1 = vec3(0.000, 0.745, 0.920); // Cyan
      vec3 c2 = vec3(0.118, 0.725, 0.506); // Emerald
      vec3 c3 = vec3(0.920, 0.690, 0.050); // Gold
      vec3 c4 = vec3(0.960, 0.470, 0.160); // Coral Orange
      vec3 c5 = vec3(0.910, 0.210, 0.340); // Rose
      vec3 c6 = vec3(0.580, 0.270, 0.920); // Violet

      if (x < 1.0) return mix(c0, c1, smoothstep(0.0, 1.0, x));
      if (x < 2.0) return mix(c1, c2, smoothstep(1.0, 2.0, x));
      if (x < 3.0) return mix(c2, c3, smoothstep(2.0, 3.0, x));
      if (x < 4.0) return mix(c3, c4, smoothstep(3.0, 4.0, x));
      if (x < 5.0) return mix(c4, c5, smoothstep(4.0, 5.0, x));
      if (x < 6.0) return mix(c5, c6, smoothstep(5.0, 6.0, x));
      return mix(c6, c0, smoothstep(6.0, 7.0, x));
    }

    mat2 rot2(float a) {
      float s = sin(a), c = cos(a);
      return mat2(c, -s, s, c);
    }

    void main() {
      float aspect = uResolution.x / max(uResolution.y, 1.0);
      float u = aSeed.x;
      float v = aSeed.y;
      float phase = aSeed.z;
      float baseSize = aSeed.w;
      float isAmbient = aExtra.x;
      float hueOffset = aExtra.y;

      vec3 pos;

      if (isAmbient < 0.5) {
        // Formation A (Hero): Sculpted 3D Orbital Torus Ring
        float theta = u * 6.2831853 + uTime * (0.14 + v * 0.06);
        float phi = v * 6.2831853 + uTime * 0.22;
        float majorR = 1.16 + 0.13 * sin(theta * 3.0 + uTime * 0.45);
        float minorR = 0.27 + 0.11 * cos(theta * 2.0 - uTime * 0.35);
        vec3 torusPos = vec3(
          (majorR + minorR * cos(phi)) * cos(theta),
          (majorR + minorR * cos(phi)) * sin(theta) * 0.72,
          minorR * sin(phi)
        );
        torusPos.yz = rot2(0.56) * torusPos.yz;
        torusPos.xz = rot2(0.28 + uTime * 0.05) * torusPos.xz;
        torusPos.x += 0.34;

        // Formation B (Projects): Sweeping 3D Wave Plane
        float wx = (u - 0.5) * 4.4;
        float wz = (v - 0.5) * 3.2;
        float waveY =
          0.32 * sin(wx * 1.45 + uTime * 0.65 + wz * 0.7) +
          0.16 * cos(wz * 2.1 - uTime * 0.52 + wx * 0.8);
        vec3 wavePos = vec3(wx, waveY - 0.12, wz * 0.65);
        wavePos.yz = rot2(0.38) * wavePos.yz;

        // Formation C (Experience / Contact): 3D Cosmic Vortex
        float spiralA = u * 18.84955 + uTime * 0.28;
        float spiralR = 0.35 + v * 1.65;
        vec3 vortexPos = vec3(
          cos(spiralA) * spiralR * 1.25,
          (u - 0.5) * 2.2 + sin(spiralA * 0.5) * 0.22,
          sin(spiralA) * spiralR * 0.72
        );
        vortexPos.xz = rot2(uTime * 0.09) * vortexPos.xz;

        float m1 = smoothstep(0.06, 0.34, uScroll);
        float m2 = smoothstep(0.54, 0.86, uScroll);
        pos = mix(torusPos, wavePos, m1);
        pos = mix(pos, vortexPos, m2);
      } else {
        float drift = uTime * 0.045;
        pos = vec3(
          (u - 0.5) * 4.8 + sin(drift + phase) * 0.12,
          (v - 0.5) * 3.2 + cos(drift * 0.8 + phase) * 0.12,
          fract(phase * 0.15915 + uScroll * 0.65 + uTime * 0.015) * 3.2 - 1.6
        );
      }

      pos.xz = rot2(uMouse.x * 0.13 * uMouseActive) * pos.xz;
      pos.yz = rot2(-uMouse.y * 0.09 * uMouseActive) * pos.yz;

      float camZ = 3.15;
      float zDepth = max(0.55, camZ - pos.z);
      float invZ = 1.68 / zDepth;
      vec2 screenPos = vec2(pos.x * invZ / aspect, pos.y * invZ);

      // Interactive 3D Antigravity cursor wave & swirl
      vec2 delta = screenPos - uMouse;
      delta.x *= aspect;
      float dist = length(delta);
      float radius = 0.74;
      float influence = smoothstep(radius, 0.0, dist) * uMouseActive;
      float coreHalo = smoothstep(0.40, 0.0, dist) * uMouseActive;
      float speedBoost = clamp(length(uMouseVel) * 9.0, 0.0, 1.4);

      vec2 dir = dist > 0.0001 ? delta / dist : vec2(0.0, 1.0);
      vec2 tangent = vec2(-dir.y, dir.x);
      float wave = sin(dist * 13.0 - uTime * 4.0);

      pos.x += (dir.x * (0.15 + wave * 0.04) + tangent.x * 0.12 + uMouseVel.x * 0.55) * influence;
      pos.y += (dir.y * (0.15 + wave * 0.04) + tangent.y * 0.12 + uMouseVel.y * 0.55) * influence;
      pos.z += (0.60 + speedBoost * 0.32 + coreHalo * 0.28) * influence;

      float finalZ = max(0.45, camZ - pos.z);
      float finalInvZ = 1.68 / finalZ;
      vec2 ndc = vec2(pos.x * finalInvZ / aspect, pos.y * finalInvZ);

      gl_Position = vec4(ndc, 0.0, 1.0);

      // Monochrome at rest -> crisp 7-color Antigravity iridescence around cursor!
      float cursorAngle = atan(delta.y, delta.x + 0.0001) / 6.2831853;
      float rainbowPhase = cursorAngle + dist * 1.15 - uTime * 0.28 + hueOffset * 0.35;
      vec3 rawRainbow = spectrum7(rainbowPhase);
      vec3 darkRainbow = mix(rawRainbow, vec3(1.0), 0.22);
      vec3 lightRainbow = rawRainbow * 0.92;
      vec3 rainbow = mix(darkRainbow, lightRainbow, uLightMode);

      vec3 calmColor = mix(vec3(0.76, 0.79, 0.85), vec3(0.24, 0.26, 0.32), uLightMode);
      float energy = clamp(influence * (1.12 + speedBoost * 0.55), 0.0, 1.0);
      vColor = mix(calmColor, rainbow, smoothstep(0.05, 0.48, energy));
      vEnergy = energy;
      vLightMode = uLightMode;

      float depthFade = smoothstep(4.6, 1.3, finalZ);
      float baseAlphaDark = isAmbient < 0.5 ? 0.36 : 0.18;
      float baseAlphaLight = isAmbient < 0.5 ? 0.28 : 0.13;
      float baseAlpha = mix(baseAlphaDark, baseAlphaLight, uLightMode);
      vAlpha = clamp((baseAlpha + energy * 0.62) * depthFade, 0.0, 0.92);

      float sizePx = baseSize * finalInvZ * (1.0 + energy * 1.32 + coreHalo * 0.42) * uDpr;
      gl_PointSize = clamp(sizePx, 1.4, 22.0);
    }
  `;

  const FRAG_SRC = `
    precision mediump float;
    varying vec3  vColor;
    varying float vAlpha;
    varying float vEnergy;
    varying float vLightMode;

    void main() {
      vec2 p = gl_PointCoord - 0.5;
      float r2 = dot(p, p);
      if (r2 > 0.25) discard;

      float r = sqrt(r2) * 2.0;
      float core = exp(-r * r * 5.2);
      float halo = pow(max(0.0, 1.0 - r), 2.2) * 0.5;
      float intensity = clamp(core + halo, 0.0, 1.0);

      // In dark mode add bright star core; in light mode keep jewel-crisp pigment
      vec3 col = mix(
        mix(vColor, vec3(1.0), core * (0.22 + vEnergy * 0.34)),
        vColor,
        vLightMode
      );
      float a = vAlpha * intensity;
      gl_FragColor = vec4(col * a, a);
    }
  `;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) {
    initCanvas2DFallback(canvas, motion);
    return;
  }

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    initCanvas2DFallback(canvas, motion);
    return;
  }

  gl.useProgram(program);
  gl.enable(gl.BLEND);

  const MAIN_COUNT = 1500;
  const AMBIENT_COUNT = 500;
  const TOTAL = MAIN_COUNT + AMBIENT_COUNT;

  const seeds = new Float32Array(TOTAL * 4);
  const extras = new Float32Array(TOTAL * 2);

  for (let i = 0; i < TOTAL; i++) {
    const isAmbient = i >= MAIN_COUNT ? 1 : 0;
    const o4 = i * 4;
    const o2 = i * 2;
    if (!isAmbient) {
      const t = i / MAIN_COUNT;
      seeds[o4] = (t + (Math.random() - 0.5) * 0.015 + 1) % 1;
      seeds[o4 + 1] = ((i * 0.61803398875) % 1);
      seeds[o4 + 2] = Math.random() * Math.PI * 2;
      seeds[o4 + 3] = 2.6 + Math.random() * 3.0;
      extras[o2] = 0;
      extras[o2 + 1] = t;
    } else {
      seeds[o4] = Math.random();
      seeds[o4 + 1] = Math.random();
      seeds[o4 + 2] = Math.random() * Math.PI * 2;
      seeds[o4 + 3] = 1.8 + Math.random() * 2.1;
      extras[o2] = 1;
      extras[o2 + 1] = Math.random();
    }
  }

  const seedBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  const aSeed = gl.getAttribLocation(program, "aSeed");
  gl.enableVertexAttribArray(aSeed);
  gl.vertexAttribPointer(aSeed, 4, gl.FLOAT, false, 0, 0);

  const extraBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, extraBuf);
  gl.bufferData(gl.ARRAY_BUFFER, extras, gl.STATIC_DRAW);
  const aExtra = gl.getAttribLocation(program, "aExtra");
  gl.enableVertexAttribArray(aExtra);
  gl.vertexAttribPointer(aExtra, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(program, "uTime");
  const uScroll = gl.getUniformLocation(program, "uScroll");
  const uResolution = gl.getUniformLocation(program, "uResolution");
  const uMouse = gl.getUniformLocation(program, "uMouse");
  const uMouseVel = gl.getUniformLocation(program, "uMouseVel");
  const uMouseActive = gl.getUniformLocation(program, "uMouseActive");
  const uDpr = gl.getUniformLocation(program, "uDpr");
  const uLightMode = gl.getUniformLocation(program, "uLightMode");

  let width = 1;
  let height = 1;
  let dpr = 1;
  let rafId = 0;
  let lightMode = isLightTheme() ? 1 : 0;
  const startTime = performance.now();
  let lastFrame = startTime;

  const mouse = { tx: 0, ty: 0, x: 0, y: 0, vx: 0, vy: 0, targetActive: 0, active: 0 };
  let smoothScroll = 0;
  let targetScroll = 0;

  function applyBlendMode() {
    lightMode = isLightTheme() ? 1 : 0;
    if (lightMode) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } else {
      gl.blendFunc(gl.ONE, gl.ONE);
    }
  }

  function updateScrollTarget() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetScroll = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    updateScrollTarget();
    applyBlendMode();
    renderFrame(performance.now());
  }

  function renderFrame(now) {
    const dt = Math.min(0.05, Math.max(0.004, (now - lastFrame) / 1000));
    lastFrame = now;
    const elapsed = (now - startTime) * 0.001;

    const mAlpha = 1 - Math.exp(-dt * 11);
    const prevX = mouse.x;
    const prevY = mouse.y;
    mouse.x += (mouse.tx - mouse.x) * mAlpha;
    mouse.y += (mouse.ty - mouse.y) * mAlpha;

    const rawVx = (mouse.x - prevX) / dt;
    const rawVy = (mouse.y - prevY) / dt;
    const vAlpha = 1 - Math.exp(-dt * 8);
    mouse.vx += (Math.max(-3, Math.min(3, rawVx)) - mouse.vx) * vAlpha;
    mouse.vy += (Math.max(-3, Math.min(3, rawVy)) - mouse.vy) * vAlpha;
    mouse.active += (mouse.targetActive - mouse.active) * (1 - Math.exp(-dt * 6));

    smoothScroll += (targetScroll - smoothScroll) * (1 - Math.exp(-dt * 10));

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform1f(uTime, elapsed);
    gl.uniform1f(uScroll, smoothScroll);
    gl.uniform2f(uResolution, width, height);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform2f(uMouseVel, mouse.vx * 0.14, mouse.vy * 0.14);
    gl.uniform1f(uMouseActive, mouse.active);
    gl.uniform1f(uDpr, dpr);
    gl.uniform1f(uLightMode, lightMode);

    gl.drawArrays(gl.POINTS, 0, TOTAL);
  }

  function loop(now) {
    renderFrame(now);
    rafId = requestAnimationFrame(loop);
  }

  function syncLoop() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    applyBlendMode();
    if (motion.matches && !document.hidden) {
      lastFrame = performance.now();
      rafId = requestAnimationFrame(loop);
    } else {
      mouse.targetActive = 0;
      mouse.active = 0;
      renderFrame(performance.now());
    }
  }

  window.addEventListener("pointermove", (event) => {
    if (!motion.matches) return;
    mouse.tx = (event.clientX / Math.max(1, width)) * 2 - 1;
    mouse.ty = -((event.clientY / Math.max(1, height)) * 2 - 1);
    mouse.targetActive = event.pointerType === "touch" ? 0.65 : 1;
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", () => { mouse.targetActive = 0; });
  window.addEventListener("blur", () => { mouse.targetActive = 0; });
  window.addEventListener("scroll", updateScrollTarget, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("themechange", () => {
    applyBlendMode();
    if (!rafId) renderFrame(performance.now());
  });
  motion.addEventListener("change", syncLoop);
  document.addEventListener("visibilitychange", syncLoop);

  resize();
  syncLoop();
}

function initCanvas2DFallback(canvas, motion) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const palette = ["#3374f1", "#00bee8", "#1eb980", "#eab00d", "#f57829", "#e83556", "#9445eb"];
  let w = 0, h = 0, pts = [];
  const pointer = { x: -999, y: -999, active: false };

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    pts = Array.from({ length: 72 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.2 + Math.random() * 1.5,
      vx: (Math.random() - 0.5) * 0.24,
      vy: (Math.random() - 0.5) * 0.24,
      color: palette[i % palette.length],
    }));
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const base = isLightTheme() ? "#52525b" : "#c4c8d4";
    for (const p of pts) {
      p.x = (p.x + p.vx + w) % w;
      p.y = (p.y + p.vy + h) % h;
      const d = pointer.active ? Math.hypot(p.x - pointer.x, p.y - pointer.y) : 999;
      const boost = Math.max(0, 1 - d / 230);
      ctx.globalAlpha = 0.24 + boost * 0.66;
      ctx.fillStyle = boost > 0.08 ? p.color : base;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + boost * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (motion.matches && !document.hidden) requestAnimationFrame(draw);
  }

  window.addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  resize();
}
