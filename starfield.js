// JZeno Signature 3D Liquid Silk & Obsidian Satin Fluid Shader (GPU WebGL)
// Real-time 3D normal-lit organic flowing folds — zero grids, zero dot clouds.
// Adapts seamlessly to White (porcelain silk) and Black (liquid obsidian) themes at 60-120fps.

const canvas = document.querySelector("#starfield");
if (canvas) initLiquidSilk(canvas);

function isLightTheme() {
  return document.documentElement.dataset.theme === "light";
}

function initLiquidSilk(canvas) {
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
  });

  if (!gl) {
    initCanvas2DFallback(canvas, motion);
    return;
  }

  const VERT_SRC = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif

    varying vec2 vUv;

    uniform float uTime;
    uniform float uScroll;      // 0..1 page progress
    uniform vec2  uResolution;
    uniform vec2  uMouse;       // 0..1 screen space
    uniform vec2  uMouseVel;    // smoothed pointer velocity
    uniform float uMouseActive; // 0..1
    uniform vec2  uPulsePos;    // 0..1 last click
    uniform float uPulseAge;    // seconds since last click
    uniform float uLightMode;   // 0.0 dark, 1.0 light

    mat2 rot2(float a) {
      float s = sin(a), c = cos(a);
      return mat2(c, -s, s, c);
    }

    // Smooth non-grid organic 3D draped silk heightfield
    float silkHeight(vec2 p, float t, float scroll) {
      // Gently rotate drapery flow angle as user scrolls
      vec2 q = rot2(-0.34 + scroll * 0.55) * p;
      q.y -= scroll * 1.15;

      // Two-stage smooth domain warp for natural flowing fabric folds
      vec2 warp1 = vec2(
        sin(q.y * 1.85 + t * 0.36 + q.x * 0.65),
        cos(q.x * 1.65 - t * 0.30 + q.y * 0.55)
      );
      vec2 r = q + warp1 * 0.44;

      vec2 warp2 = vec2(
        sin(r.x * 2.35 - r.y * 1.45 + t * 0.24),
        cos(r.y * 2.15 + r.x * 1.25 - t * 0.28)
      );
      vec2 s = r + warp2 * 0.26;

      float h = 0.0;
      h += sin(s.x * 2.25 + s.y * 0.85 + t * 0.22) * 0.48;
      h += cos(s.y * 2.60 - s.x * 1.10 - t * 0.18) * 0.32;
      h += sin((s.x * 0.8 + s.y * 1.4) * 3.1 + t * 0.30) * 0.16;

      // Cursor fluid wake & gentle 3D dimple/ridge sculpting
      vec2 mp = (uMouse - 0.5) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0) * 2.1;
      vec2 dm = p - mp;
      float d2 = dot(dm, dm);
      float cursorField = exp(-d2 * 2.6) * uMouseActive;
      float wake = sin(sqrt(d2 + 0.0004) * 9.5 - t * 3.6) * exp(-d2 * 1.8) * 0.12 * uMouseActive;
      float drag = dot(dm, uMouseVel) * cursorField * 0.9;
      h += cursorField * 0.36 + wake + drag;

      // Click-triggered concentric 3D liquid ripple across the silk
      vec2 pp = (uPulsePos - 0.5) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0) * 2.1;
      float dp = length(p - pp);
      float waveFront = uPulseAge * 1.15;
      float band = (dp - waveFront) * 4.4;
      float pulseEnv = exp(-(band * band)) * exp(-uPulseAge * 1.15) * step(0.0, uPulseAge) * step(uPulseAge, 4.2);
      h += sin((dp - waveFront) * 14.0) * pulseEnv * 0.28;

      return h;
    }

    void main() {
      float aspect = uResolution.x / max(uResolution.y, 1.0);
      vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * 2.1;

      // Compute true 3D surface normal via central differences
      float eps = 0.018;
      float hC = silkHeight(p, uTime, uScroll);
      float hX = silkHeight(p + vec2(eps, 0.0), uTime, uScroll);
      float hY = silkHeight(p + vec2(0.0, eps), uTime, uScroll);
      vec3 N = normalize(vec3((hC - hX) / eps * 0.34, (hC - hY) / eps * 0.34, 1.0));

      // Moving 3D studio key light softly influenced by cursor & scroll
      vec2 lightXY = mix(
        vec2(0.55 * cos(uTime * 0.12 + uScroll * 1.2), 0.55 * sin(uTime * 0.10) + 0.25),
        (uMouse - 0.5) * vec2(aspect, 1.0) * 1.6,
        0.55 * uMouseActive
      );
      vec3 L = normalize(vec3(lightXY - p * 0.35, 1.15));
      vec3 V = vec3(0.0, 0.0, 1.0);
      vec3 H = normalize(L + V);

      // Soft sculptural wrap diffuse + liquid satin specular + subtle rim
      float ndl = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
      float spec = pow(max(0.0, dot(N, H)), 14.0);
      float sheen = pow(max(0.0, 1.0 - max(0.0, dot(N, V))), 2.2);

      // Subtle architectural vignette so edges rest calm and pure
      float vig = smoothstep(1.65, 0.25, length((vUv - 0.5) * vec2(1.05, 1.15)));
      float fold = clamp(hC * 0.35 + 0.5, 0.0, 1.0);

      // === Dark Mode: Liquid Obsidian & Brushed Titanium Satin ===
      vec3 darkBase = vec3(0.031, 0.035, 0.047);     // #08090c
      vec3 darkMid  = vec3(0.082, 0.088, 0.108);     // soft obsidian fold
      vec3 darkHigh = vec3(0.195, 0.205, 0.235);     // brushed titanium sheen
      vec3 darkCol = mix(darkBase, darkMid, ndl * 0.72 + fold * 0.28);
      darkCol += (darkHigh - darkBase) * (spec * 0.55 + sheen * 0.28) * (0.65 + 0.35 * vig);
      darkCol = mix(darkBase, darkCol, 0.32 + 0.68 * vig);

      // === Light Mode: Sculpted Alabaster & Porcelain White Silk ===
      vec3 lightBase   = vec3(1.000, 1.000, 1.000);  // #ffffff
      vec3 lightShadow = vec3(0.905, 0.912, 0.928);  // delicate porcelain shadow
      vec3 lightDeep   = vec3(0.845, 0.854, 0.876);  // sculpted satin crease
      float lightShade = (1.0 - ndl) * 0.62 + (1.0 - fold) * 0.25 + sheen * 0.35;
      vec3 lightCol = mix(lightBase, lightShadow, clamp(lightShade, 0.0, 1.0));
      lightCol = mix(lightCol, lightDeep, clamp(sheen * 0.55, 0.0, 0.65));
      lightCol = mix(lightCol, lightBase, clamp(spec * 0.78, 0.0, 0.85));
      lightCol = mix(lightBase, lightCol, 0.28 + 0.72 * vig);

      vec3 finalCol = mix(darkCol, lightCol, uLightMode);
      gl_FragColor = vec4(finalCol, 1.0);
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

  const quad = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(program, "uTime");
  const uScroll = gl.getUniformLocation(program, "uScroll");
  const uResolution = gl.getUniformLocation(program, "uResolution");
  const uMouse = gl.getUniformLocation(program, "uMouse");
  const uMouseVel = gl.getUniformLocation(program, "uMouseVel");
  const uMouseActive = gl.getUniformLocation(program, "uMouseActive");
  const uPulsePos = gl.getUniformLocation(program, "uPulsePos");
  const uPulseAge = gl.getUniformLocation(program, "uPulseAge");
  const uLightMode = gl.getUniformLocation(program, "uLightMode");

  let width = 1;
  let height = 1;
  let rafId = 0;
  let lightMode = isLightTheme() ? 1 : 0;
  let targetLight = lightMode;
  const startTime = performance.now();
  let lastFrame = startTime;

  const mouse = { tx: 0.5, ty: 0.5, x: 0.5, y: 0.5, vx: 0, vy: 0, targetActive: 0, active: 0 };
  const pulse = { x: 0.5, y: 0.5, start: -10000 };
  let smoothScroll = 0;
  let targetScroll = 0;

  function updateScrollTarget() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetScroll = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    // Silk folds are smooth low-frequency surfaces — 0.75x scale looks identically smooth at 2x speed!
    const scale = width > 900 ? 0.75 : 0.85;
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    updateScrollTarget();
    targetLight = isLightTheme() ? 1 : 0;
    renderFrame(performance.now());
  }

  function renderFrame(now) {
    const dt = Math.min(0.05, Math.max(0.004, (now - lastFrame) / 1000));
    lastFrame = now;
    const elapsed = (now - startTime) * 0.001;

    const mAlpha = 1 - Math.exp(-dt * 8);
    const prevX = mouse.x;
    const prevY = mouse.y;
    mouse.x += (mouse.tx - mouse.x) * mAlpha;
    mouse.y += (mouse.ty - mouse.y) * mAlpha;

    const rawVx = (mouse.x - prevX) / dt;
    const rawVy = (mouse.y - prevY) / dt;
    const vAlpha = 1 - Math.exp(-dt * 7);
    mouse.vx += (Math.max(-2, Math.min(2, rawVx)) - mouse.vx) * vAlpha;
    mouse.vy += (Math.max(-2, Math.min(2, rawVy)) - mouse.vy) * vAlpha;
    mouse.active += (mouse.targetActive - mouse.active) * (1 - Math.exp(-dt * 4.5));

    smoothScroll += (targetScroll - smoothScroll) * (1 - Math.exp(-dt * 8));
    lightMode += (targetLight - lightMode) * (1 - Math.exp(-dt * 12));

    const pulseAge = (now - pulse.start) * 0.001;

    gl.uniform1f(uTime, elapsed);
    gl.uniform1f(uScroll, smoothScroll);
    gl.uniform2f(uResolution, width, height);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform2f(uMouseVel, mouse.vx * 0.25, mouse.vy * 0.25);
    gl.uniform1f(uMouseActive, mouse.active);
    gl.uniform2f(uPulsePos, pulse.x, pulse.y);
    gl.uniform1f(uPulseAge, pulseAge);
    gl.uniform1f(uLightMode, lightMode);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function loop(now) {
    renderFrame(now);
    rafId = requestAnimationFrame(loop);
  }

  function syncLoop() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    targetLight = isLightTheme() ? 1 : 0;
    if (motion.matches && !document.hidden) {
      lastFrame = performance.now();
      rafId = requestAnimationFrame(loop);
    } else {
      lightMode = targetLight;
      mouse.targetActive = 0;
      mouse.active = 0;
      renderFrame(performance.now());
    }
  }

  window.addEventListener("pointermove", (event) => {
    if (!motion.matches) return;
    mouse.tx = event.clientX / Math.max(1, width);
    mouse.ty = 1 - event.clientY / Math.max(1, height);
    mouse.targetActive = event.pointerType === "touch" ? 0.6 : 1;
  }, { passive: true });

  window.addEventListener("pointerdown", (event) => {
    if (!motion.matches) return;
    pulse.x = event.clientX / Math.max(1, width);
    pulse.y = 1 - event.clientY / Math.max(1, height);
    pulse.start = performance.now();
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", () => { mouse.targetActive = 0; });
  window.addEventListener("blur", () => { mouse.targetActive = 0; });
  window.addEventListener("scroll", updateScrollTarget, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("themechange", () => {
    targetLight = isLightTheme() ? 1 : 0;
    if (!rafId) {
      lightMode = targetLight;
      renderFrame(performance.now());
    }
  });
  motion.addEventListener("change", syncLoop);
  document.addEventListener("visibilitychange", syncLoop);

  resize();
  syncLoop();
}

function initCanvas2DFallback(oldCanvas, motion) {
  const canvas = oldCanvas.cloneNode(false);
  oldCanvas.replaceWith(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  function draw() {
    const w = canvas.width = window.innerWidth;
    const h = canvas.height = window.innerHeight;
    const g = ctx.createRadialGradient(w * 0.65, h * 0.3, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    if (isLightTheme()) {
      g.addColorStop(0, "#eef0f4");
      g.addColorStop(1, "#ffffff");
    } else {
      g.addColorStop(0, "#15171f");
      g.addColorStop(1, "#08090c");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  window.addEventListener("resize", draw, { passive: true });
  window.addEventListener("themechange", draw);
  draw();
}
