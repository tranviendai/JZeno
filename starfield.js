// JZeno Signature 3D Neural Latent Manifold (GPU WebGL)
// Flowing monochrome 3D topographic ribbons, structural ribs, neural crest nodes,
// interactive 3D cursor sculpting peak, and click-triggered 3D harmonic shockwaves.

const canvas = document.querySelector("#starfield");
if (canvas) initNeuralManifold(canvas);

function isLightTheme() {
  return document.documentElement.dataset.theme === "light";
}

function initNeuralManifold(canvas) {
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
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

    attribute vec2 aGrid; // u in [-1..1], v in [-1..1]

    uniform float uTime;
    uniform float uScroll;       // 0..1 page progress
    uniform vec2  uResolution;
    uniform vec2  uMouse;        // NDC -1..1
    uniform float uMouseActive;  // 0..1
    uniform vec2  uPulsePos;     // NDC of last click
    uniform float uPulseAge;     // seconds since last click
    uniform mediump float uLightMode;    // 0.0 dark, 1.0 light
    uniform float uDpr;
    uniform float uPassAlpha;    // per-pass intensity (ribbons vs ribs vs nodes)
    uniform mediump float uIsPoint;      // 0.0 line, 1.0 node point

    varying float vAlpha;
    varying float vHighlight;

    mat2 rot2(float a) {
      float s = sin(a), c = cos(a);
      return mat2(c, -s, s, c);
    }

    // Layered harmonic latent-manifold elevation
    float manifoldHeight(vec2 uv, float t, float scroll) {
      float w1 = sin(uv.x * 2.9 + t * 0.55 + uv.y * 1.35) * 0.22;
      float w2 = cos(uv.y * 3.4 - t * 0.42 + uv.x * 1.15) * 0.16;
      float w3 = sin((uv.x - uv.y) * 4.6 + t * 0.72) * 0.075;
      // Subtle architectural saddle twist morphing with scroll
      float arch = (uv.x * uv.x - uv.y * uv.y) * mix(0.08, -0.18, smoothstep(0.3, 0.9, scroll));
      return w1 + w2 + w3 + arch;
    }

    void main() {
      float aspect = uResolution.x / max(uResolution.y, 1.0);
      vec2 uv = aGrid;

      // Base 3D architectural manifold plane
      float x = uv.x * 2.55;
      float z = uv.y * 1.85;
      float y = manifoldHeight(uv, uTime, uScroll);

      // Smooth scroll-driven 3D camera sculpture morph
      // Hero -> deep oblique horizon; Projects -> sleek canopy; Lower -> twisted arch
      float pitch = mix(0.68, 0.44, smoothstep(0.0, 0.5, uScroll)) + 0.24 * smoothstep(0.5, 1.0, uScroll);
      float yaw = -0.22 + uScroll * 0.58 + sin(uTime * 0.12) * 0.06;
      float roll = sin(uScroll * 3.14159) * 0.14;

      // Map cursor & click pulse smoothly onto manifold space
      vec2 mouseUV = vec2(uMouse.x * 0.85, -uMouse.y * 0.95);
      float mDist = length((uv - mouseUV) * vec2(1.0, 0.85));
      float cursorLift = exp(-mDist * mDist * 4.8) * 0.52 * uMouseActive;
      float cursorWave = sin(mDist * 14.0 - uTime * 3.8) * exp(-mDist * 3.2) * 0.065 * uMouseActive;

      // Click-triggered radial 3D acoustic shockwave propagating across the surface
      vec2 pulseUV = vec2(uPulsePos.x * 0.85, -uPulsePos.y * 0.95);
      float pDist = length((uv - pulseUV) * vec2(1.0, 0.85));
      float waveFront = uPulseAge * 1.45;
      float ringDelta = (pDist - waveFront) * 5.2;
      float ringBand = exp(-(ringDelta * ringDelta));
      float pulseDecay = exp(-uPulseAge * 1.35) * step(0.0, uPulseAge) * step(uPulseAge, 3.8);
      float pulseLift = sin((pDist - waveFront) * 16.0) * ringBand * pulseDecay * 0.34;

      y += cursorLift + cursorWave + pulseLift;

      // Subtle architectural curvature around Y on lower sections
      float curveAmt = smoothstep(0.52, 0.96, uScroll) * 0.38;
      vec3 pos = vec3(x, y - 0.12, z);
      pos.y -= (pos.x * pos.x) * curveAmt * 0.12;

      // Apply 3D rotations + subtle mouse parallax camera sway
      pos.xy = rot2(roll) * pos.xy;
      pos.xz = rot2(yaw + uMouse.x * 0.09 * uMouseActive) * pos.xz;
      pos.yz = rot2(pitch - uMouse.y * 0.07 * uMouseActive) * pos.yz;

      float camZ = 3.55;
      float depth = max(0.65, camZ - pos.z);
      float invZ = 1.72 / depth;
      vec2 ndc = vec2(pos.x * invZ / aspect, pos.y * invZ);

      gl_Position = vec4(ndc, 0.0, 1.0);

      // Vignette edges smoothly so lines fade effortlessly into the pure canvas
      float edgeFade = smoothstep(1.04, 0.45, max(abs(uv.x), abs(uv.y)));
      float depthFade = smoothstep(5.4, 1.7, depth);
      float crest = clamp((y + 0.15) * 0.85, 0.0, 1.0);
      float energy = clamp(cursorLift * 2.1 + abs(pulseLift) * 2.8, 0.0, 1.0);

      vHighlight = clamp(crest * 0.45 + energy * 0.9, 0.0, 1.0);

      float baseOpacity = mix(0.28, 0.24, uLightMode);
      float boostOpacity = mix(0.62, 0.56, uLightMode);
      vAlpha = clamp((baseOpacity + vHighlight * boostOpacity) * edgeFade * depthFade * uPassAlpha, 0.0, 0.94);

      if (uIsPoint > 0.5) {
        float ptSize = (2.6 + energy * 3.8 + crest * 1.3) * invZ * uDpr;
        gl_PointSize = clamp(ptSize, 1.8, 10.0);
      } else {
        gl_PointSize = 1.0;
      }
    }
  `;

  const FRAG_SRC = `
    precision mediump float;
    uniform mediump float uLightMode;
    uniform mediump float uIsPoint;
    varying float vAlpha;
    varying float vHighlight;

    void main() {
      float mask = 1.0;
      if (uIsPoint > 0.5) {
        vec2 p = gl_PointCoord - 0.5;
        float r2 = dot(p, p);
        if (r2 > 0.25) discard;
        mask = smoothstep(0.25, 0.03, r2);
      }

      // Pure architectural monochrome: platinum-white on dark, crisp graphite-ink on light
      vec3 darkCol  = mix(vec3(0.68, 0.71, 0.78), vec3(1.0, 1.0, 1.0), vHighlight);
      vec3 lightCol = mix(vec3(0.32, 0.34, 0.40), vec3(0.035, 0.035, 0.045), vHighlight);
      vec3 col = mix(darkCol, lightCol, uLightMode);

      float a = vAlpha * mask;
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
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // Build structured 52 x 26 precision 3D topographic manifold mesh
  const COLS = 52;
  const ROWS = 26;
  const verts = new Float32Array(COLS * ROWS * 2);
  for (let r = 0; r < ROWS; r++) {
    const v = (r / (ROWS - 1)) * 2 - 1;
    for (let c = 0; c < COLS; c++) {
      const u = (c / (COLS - 1)) * 2 - 1;
      const idx = (r * COLS + c) * 2;
      verts[idx] = u;
      verts[idx + 1] = v;
    }
  }

  // Primary horizontal flowing contour ribbons
  const ribbonIndices = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      const i = r * COLS + c;
      ribbonIndices.push(i, i + 1);
    }
  }

  // Sparse architectural cross-ribs (every 4th column for clean sculptural cadence)
  const ribIndices = [];
  for (let c = 0; c < COLS; c += 4) {
    for (let r = 0; r < ROWS - 1; r++) {
      const i = r * COLS + c;
      ribIndices.push(i, i + COLS);
    }
  }

  // Sparse neural intersection nodes (every 4th col x every 3rd row)
  const nodeIndices = [];
  for (let r = 1; r < ROWS - 1; r += 3) {
    for (let c = 2; c < COLS - 1; c += 4) {
      nodeIndices.push(r * COLS + c);
    }
  }

  const vBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vBuf);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  const aGrid = gl.getAttribLocation(program, "aGrid");
  gl.enableVertexAttribArray(aGrid);
  gl.vertexAttribPointer(aGrid, 2, gl.FLOAT, false, 0, 0);

  const ribbonBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribbonBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ribbonIndices), gl.STATIC_DRAW);

  const ribBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ribIndices), gl.STATIC_DRAW);

  const nodeBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, nodeBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(nodeIndices), gl.STATIC_DRAW);

  const uTime = gl.getUniformLocation(program, "uTime");
  const uScroll = gl.getUniformLocation(program, "uScroll");
  const uResolution = gl.getUniformLocation(program, "uResolution");
  const uMouse = gl.getUniformLocation(program, "uMouse");
  const uMouseActive = gl.getUniformLocation(program, "uMouseActive");
  const uPulsePos = gl.getUniformLocation(program, "uPulsePos");
  const uPulseAge = gl.getUniformLocation(program, "uPulseAge");
  const uLightMode = gl.getUniformLocation(program, "uLightMode");
  const uDpr = gl.getUniformLocation(program, "uDpr");
  const uPassAlpha = gl.getUniformLocation(program, "uPassAlpha");
  const uIsPoint = gl.getUniformLocation(program, "uIsPoint");

  let width = 1;
  let height = 1;
  let dpr = 1;
  let rafId = 0;
  let lightMode = isLightTheme() ? 1 : 0;
  const startTime = performance.now();
  let lastFrame = startTime;

  const mouse = { tx: 0, ty: 0, x: 0, y: 0, targetActive: 0, active: 0 };
  const pulse = { x: 0, y: 0, start: -10000 };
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
    lightMode = isLightTheme() ? 1 : 0;
    renderFrame(performance.now());
  }

  function renderFrame(now) {
    const dt = Math.min(0.05, Math.max(0.004, (now - lastFrame) / 1000));
    lastFrame = now;
    const elapsed = (now - startTime) * 0.001;

    const mAlpha = 1 - Math.exp(-dt * 9);
    mouse.x += (mouse.tx - mouse.x) * mAlpha;
    mouse.y += (mouse.ty - mouse.y) * mAlpha;
    mouse.active += (mouse.targetActive - mouse.active) * (1 - Math.exp(-dt * 5));
    smoothScroll += (targetScroll - smoothScroll) * (1 - Math.exp(-dt * 9));

    const pulseAge = (now - pulse.start) * 0.001;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform1f(uTime, elapsed);
    gl.uniform1f(uScroll, smoothScroll);
    gl.uniform2f(uResolution, width, height);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform1f(uMouseActive, mouse.active);
    gl.uniform2f(uPulsePos, pulse.x, pulse.y);
    gl.uniform1f(uPulseAge, pulseAge);
    gl.uniform1f(uLightMode, lightMode);
    gl.uniform1f(uDpr, dpr);

    // Pass 1: Primary flowing topographic ribbons
    gl.uniform1f(uIsPoint, 0.0);
    gl.uniform1f(uPassAlpha, 1.0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribbonBuf);
    gl.drawElements(gl.LINES, ribbonIndices.length, gl.UNSIGNED_SHORT, 0);

    // Pass 2: Subtle structural cross-ribs
    gl.uniform1f(uPassAlpha, 0.42);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribBuf);
    gl.drawElements(gl.LINES, ribIndices.length, gl.UNSIGNED_SHORT, 0);

    // Pass 3: Sparse architectural neural nodes on elevated crests
    gl.uniform1f(uIsPoint, 1.0);
    gl.uniform1f(uPassAlpha, 1.15);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, nodeBuf);
    gl.drawElements(gl.POINTS, nodeIndices.length, gl.UNSIGNED_SHORT, 0);
  }

  function loop(now) {
    renderFrame(now);
    rafId = requestAnimationFrame(loop);
  }

  function syncLoop() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    lightMode = isLightTheme() ? 1 : 0;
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

  window.addEventListener("pointerdown", (event) => {
    if (!motion.matches) return;
    pulse.x = (event.clientX / Math.max(1, width)) * 2 - 1;
    pulse.y = -((event.clientY / Math.max(1, height)) * 2 - 1);
    pulse.start = performance.now();
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", () => { mouse.targetActive = 0; });
  window.addEventListener("blur", () => { mouse.targetActive = 0; });
  window.addEventListener("scroll", updateScrollTarget, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("themechange", () => {
    lightMode = isLightTheme() ? 1 : 0;
    if (!rafId) renderFrame(performance.now());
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
  let w = 0, h = 0, t = 0;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    draw();
  }

  function draw() {
    t += 0.014;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = isLightTheme() ? "rgba(24,24,27,0.14)" : "rgba(244,244,245,0.14)";
    ctx.lineWidth = 1;
    for (let row = 0; row < 12; row++) {
      ctx.beginPath();
      const baseY = h * (0.2 + row * 0.06);
      for (let x = 0; x <= w; x += 28) {
        const y = baseY + Math.sin(x * 0.006 + t + row * 0.45) * 18;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    if (motion.matches && !document.hidden) requestAnimationFrame(draw);
  }

  window.addEventListener("resize", resize, { passive: true });
  resize();
}
