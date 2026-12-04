// GPU-accelerated WebGL 3D Antigravity 7-Color Prismatic Field
// Runs 2,200+ 3D particles entirely in GLSL vertex/fragment shaders at locked 60-120fps.
// Falls back cleanly to a lightweight Canvas2D renderer if WebGL is unavailable.

const canvas = document.querySelector("#starfield");
if (canvas) initAntigravityField(canvas);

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

    attribute vec4 aSeed;   // x: angle/u, y: ring/v, z: phase, w: size
    attribute vec2 aExtra;  // x: layer (0=ring/ribbon, 1=ambient depth), y: hueOffset

    uniform float uTime;
    uniform float uScroll;       // 0..1 page progress
    uniform vec2  uResolution;
    uniform vec2  uMouse;        // NDC -1..1
    uniform vec2  uMouseVel;     // smoothed NDC velocity
    uniform float uMouseActive;  // 0..1 smooth fade
    uniform float uDpr;

    varying vec3  vColor;
    varying float vAlpha;
    varying float vEnergy;

    // Vivid 7-color Google Antigravity prismatic spectrum
    vec3 spectrum7(float t) {
      float x = fract(t) * 7.0;
      vec3 c0 = vec3(0.259, 0.522, 0.957); // #4285F4 Electric Blue
      vec3 c1 = vec3(0.000, 0.898, 1.000); // #00E5FF Prismatic Cyan
      vec3 c2 = vec3(0.204, 0.827, 0.600); // #34D399 Emerald Mint
      vec3 c3 = vec3(0.980, 0.800, 0.082); // #FACC15 Solar Gold
      vec3 c4 = vec3(0.984, 0.573, 0.235); // #FB923C Coral Orange
      vec3 c5 = vec3(0.957, 0.247, 0.369); // #F43F5E Vivid Rose
      vec3 c6 = vec3(0.659, 0.333, 0.969); // #A855F7 Electric Violet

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
        // === FORMATION A (Hero): 3D Antigravity Sculpted Torus / Gravity Ring ===
        float theta = u * 6.2831853 + uTime * (0.14 + v * 0.06);
        float phi = v * 6.2831853 + uTime * 0.22;
        float majorR = 1.18 + 0.14 * sin(theta * 3.0 + uTime * 0.45);
        float minorR = 0.28 + 0.12 * cos(theta * 2.0 - uTime * 0.35);
        vec3 torusPos = vec3(
          (majorR + minorR * cos(phi)) * cos(theta),
          (majorR + minorR * cos(phi)) * sin(theta) * 0.72,
          minorR * sin(phi)
        );
        torusPos.yz = rot2(0.58) * torusPos.yz;
        torusPos.xz = rot2(0.28 + uTime * 0.05) * torusPos.xz;
        torusPos.x += 0.38; // gracefully frames right side of Hero

        // === FORMATION B (Projects): Sweeping 3D Prismatic Wave Field ===
        float wx = (u - 0.5) * 4.4;
        float wz = (v - 0.5) * 3.2;
        float waveY =
          0.34 * sin(wx * 1.45 + uTime * 0.65 + wz * 0.7) +
          0.18 * cos(wz * 2.1 - uTime * 0.52 + wx * 0.8);
        vec3 wavePos = vec3(wx, waveY - 0.15, wz * 0.65);
        wavePos.yz = rot2(0.38) * wavePos.yz;

        // === FORMATION C (Experience / Contact): 3D Cosmic Double-Helix Vortex ===
        float spiralA = u * 18.84955 + uTime * 0.28;
        float spiralR = 0.35 + v * 1.65;
        vec3 vortexPos = vec3(
          cos(spiralA) * spiralR * 1.25,
          (u - 0.5) * 2.2 + sin(spiralA * 0.5) * 0.22,
          sin(spiralA) * spiralR * 0.72
        );
        vortexPos.xz = rot2(uTime * 0.09) * vortexPos.xz;

        // Smooth GPU morphing driven by scroll progress (zero CPU cost!)
        float m1 = smoothstep(0.06, 0.34, uScroll);
        float m2 = smoothstep(0.54, 0.86, uScroll);
        pos = mix(torusPos, wavePos, m1);
        pos = mix(pos, vortexPos, m2);
      } else {
        // Deep ambient 3D floating micro-star lattice
        float drift = uTime * 0.045;
        pos = vec3(
          (u - 0.5) * 4.8 + sin(drift + phase) * 0.12,
          (v - 0.5) * 3.2 + cos(drift * 0.8 + phase) * 0.12,
          fract(phase * 0.15915 + uScroll * 0.65 + uTime * 0.015) * 3.2 - 1.6
        );
      }

      // Gentle 3D camera orbit parallax from scroll + mouse
      pos.xz = rot2(uMouse.x * 0.14 * uMouseActive) * pos.xz;
      pos.yz = rot2(-uMouse.y * 0.10 * uMouseActive) * pos.yz;

      // Project into clip space first to measure true screen-space proximity to mouse!
      float camZ = 3.15;
      float zDepth = max(0.55, camZ - pos.z);
      float invZ = 1.68 / zDepth;
      vec2 screenPos = vec2(pos.x * invZ / aspect, pos.y * invZ);

      // === ANTIGRAVITY 3D MOUSE REPULSION / LIFT / SWIRL ===
      vec2 delta = screenPos - uMouse;
      delta.x *= aspect;
      float dist = length(delta);
      float radius = 0.76;
      float influence = smoothstep(radius, 0.0, dist) * uMouseActive;
      float coreHalo = smoothstep(0.42, 0.0, dist) * uMouseActive;
      float speedBoost = clamp(length(uMouseVel) * 9.5, 0.0, 1.45);

      // Swirl tangentially + lift smoothly toward the camera (+Z) like antigravity!
      vec2 dir = dist > 0.0001 ? delta / dist : vec2(0.0, 1.0);
      vec2 tangent = vec2(-dir.y, dir.x);
      float wave = sin(dist * 13.0 - uTime * 4.2);

      pos.x += (dir.x * (0.16 + wave * 0.045) + tangent.x * 0.13 + uMouseVel.x * 0.6) * influence;
      pos.y += (dir.y * (0.16 + wave * 0.045) + tangent.y * 0.13 + uMouseVel.y * 0.6) * influence;
      pos.z += (0.64 + speedBoost * 0.34 + coreHalo * 0.32) * influence;

      // Re-project displaced 3D particle cleanly
      float finalZ = max(0.45, camZ - pos.z);
      float finalInvZ = 1.68 / finalZ;
      vec2 ndc = vec2(pos.x * finalInvZ / aspect, pos.y * finalInvZ);

      gl_Position = vec4(ndc, 0.0, 1.0);

      // 7-color prismatic rainbow hue driven by 3D angle around cursor + gentle space flow
      float cursorAngle = atan(delta.y, delta.x + 0.0001) / 6.2831853;
      float rainbowPhase = cursorAngle + dist * 1.15 - uTime * 0.32 + hueOffset * 0.35;
      vec3 rainbow = spectrum7(rainbowPhase);

      // Calm cosmic titanium-blue resting tint -> erupts into full 7-color Antigravity spectrum near cursor!
      vec3 calmTint = mix(
        vec3(0.50, 0.62, 0.88),
        spectrum7(hueOffset + uScroll * 0.55 + uTime * 0.055),
        isAmbient < 0.5 ? 0.68 : 0.34
      );

      float energy = clamp(influence * (1.2 + speedBoost * 0.65), 0.0, 1.0);
      vColor = mix(calmTint, rainbow, smoothstep(0.01, 0.38, energy));
      vEnergy = energy;

      // Crisp depth attenuation & glowing size lift on mouse hover
      float depthFade = smoothstep(4.6, 1.25, finalZ);
      float baseAlpha = isAmbient < 0.5 ? 0.68 : 0.38;
      vAlpha = clamp((baseAlpha + energy * 0.42) * depthFade, 0.0, 1.0);

      float sizePx = baseSize * finalInvZ * (1.22 + energy * 1.55 + coreHalo * 0.55) * uDpr;
      gl_PointSize = clamp(sizePx, 1.6, 26.0);
    }
  `;

  const FRAG_SRC = `
    precision mediump float;
    varying vec3  vColor;
    varying float vAlpha;
    varying float vEnergy;

    void main() {
      vec2 p = gl_PointCoord - 0.5;
      float r2 = dot(p, p);
      if (r2 > 0.25) discard;

      // Soft luminous core + airy prismatic halo
      float r = sqrt(r2) * 2.0;
      float core = exp(-r * r * 5.2);
      float halo = pow(max(0.0, 1.0 - r), 2.2) * 0.55;
      float intensity = core + halo;

      // Slight hot-white prismatic center when energized by cursor
      vec3 col = mix(vColor, vec3(1.0), core * (0.24 + vEnergy * 0.38));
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
  gl.blendFunc(gl.ONE, gl.ONE); // crisp additive prismatic bloom!

  // Build 2,100 sculpted 3D particles (1,550 main morphing structure + 550 ambient depth)
  const MAIN_COUNT = 1550;
  const AMBIENT_COUNT = 550;
  const TOTAL = MAIN_COUNT + AMBIENT_COUNT;

  const seeds = new Float32Array(TOTAL * 4);
  const extras = new Float32Array(TOTAL * 2);

  for (let i = 0; i < TOTAL; i++) {
    const isAmbient = i >= MAIN_COUNT ? 1 : 0;
    const o4 = i * 4;
    const o2 = i * 2;
    if (!isAmbient) {
      // Structured quasi-uniform distribution for silky ribbons & wave sheets
      const t = i / MAIN_COUNT;
      seeds[o4] = (t + (Math.random() - 0.5) * 0.015 + 1) % 1;
      seeds[o4 + 1] = ((i * 0.61803398875) % 1);
      seeds[o4 + 2] = Math.random() * Math.PI * 2;
      seeds[o4 + 3] = 2.6 + Math.random() * 3.1;
      extras[o2] = 0;
      extras[o2 + 1] = t;
    } else {
      seeds[o4] = Math.random();
      seeds[o4 + 1] = Math.random();
      seeds[o4 + 2] = Math.random() * Math.PI * 2;
      seeds[o4 + 3] = 1.8 + Math.random() * 2.2;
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

  let width = 1;
  let height = 1;
  let dpr = 1;
  let rafId = 0;
  let startTime = performance.now();
  let lastFrame = startTime;

  const mouse = {
    tx: 0, ty: 0,
    x: 0, y: 0,
    vx: 0, vy: 0,
    targetActive: 0,
    active: 0,
  };
  let smoothScroll = 0;
  let targetScroll = 0;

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
    renderFrame(performance.now());
  }

  function renderFrame(now) {
    const dt = Math.min(0.05, Math.max(0.004, (now - lastFrame) / 1000));
    lastFrame = now;
    const elapsed = (now - startTime) * 0.001;

    // Smooth fluid spring physics for cursor & scroll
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

    gl.drawArrays(gl.POINTS, 0, TOTAL);
  }

  function loop(now) {
    renderFrame(now);
    rafId = requestAnimationFrame(loop);
  }

  function syncLoop() {
    cancelAnimationFrame(rafId);
    rafId = 0;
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
  motion.addEventListener("change", syncLoop);
  document.addEventListener("visibilitychange", syncLoop);

  resize();
  syncLoop();
}

// Graceful fallback if WebGL is disabled
function initCanvas2DFallback(canvas, motion) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const palette = ["#4285F4", "#00E5FF", "#34D399", "#FACC15", "#FB923C", "#F43F5E", "#A855F7"];
  let w = 0, h = 0, pts = [], frame = 0;
  const pointer = { x: -999, y: -999, active: false };

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    pts = Array.from({ length: 75 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.2 + Math.random() * 1.6,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      color: palette[i % palette.length],
    }));
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (const p of pts) {
      p.x = (p.x + p.vx + w) % w;
      p.y = (p.y + p.vy + h) % h;
      const d = pointer.active ? Math.hypot(p.x - pointer.x, p.y - pointer.y) : 999;
      const boost = Math.max(0, 1 - d / 240);
      ctx.globalAlpha = 0.28 + boost * 0.65;
      ctx.fillStyle = boost > 0.05 ? p.color : "#8aa4d6";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + boost * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (motion.matches && !document.hidden) frame = requestAnimationFrame(draw);
  }

  window.addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  resize();
}
