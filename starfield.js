const canvas = document.querySelector("#starfield");
const context = canvas?.getContext("2d");

if (context) startStarfield();

function startStarfield() {
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, active: false };
  const DEPTH = 1100;
  let stars = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let previousTime = 0;
  const currentRgb = [255, 138, 67];

  function createStar(randomZ = true) {
    const spreadX = Math.max(width, 1000) * 1.45;
    const spreadY = Math.max(height, 750) * 1.45;
    return {
      x: (Math.random() - 0.5) * spreadX,
      y: (Math.random() - 0.5) * spreadY,
      z: randomZ ? 90 + Math.random() * (DEPTH - 90) : DEPTH,
      prevZ: DEPTH,
      size: 0.7 + Math.random() * 1.35,
      twinkle: Math.random() * Math.PI * 2,
      warmth: Math.random(),
    };
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = Math.min(180, Math.max(70, Math.round((width * height) / 9200)));
    stars = Array.from({ length: count }, () => createStar(true));
    draw(0);
  }

  function draw(elapsed) {
    context.clearRect(0, 0, width, height);

    const dt = Math.min(elapsed / 1000, 0.05);
    const scene = window.__jzenoScene;
    const targetRgb = scene?.targetAccent ?? [255, 138, 67];
    const colorRate = Math.min(1, dt * 3.5);
    for (let i = 0; i < 3; i++) {
      currentRgb[i] += (targetRgb[i] - currentRgb[i]) * colorRate;
    }

    const scrollVelocity = scene?.velocity ?? 0;
    const clampedVel = Math.max(-2400, Math.min(2400, scrollVelocity));
    // Ambient gentle forward drift + scroll-reactive 3D warp flight
    const zStep = (26 + clampedVel * 0.24) * dt;
    const warpStreak = Math.min(1, Math.abs(clampedVel) / 1400);

    const pointerRate = 1 - Math.exp(-dt * 5);
    pointer.x += ((pointer.active ? pointer.targetX : 0) - pointer.x) * pointerRate;
    pointer.y += ((pointer.active ? pointer.targetY : 0) - pointer.y) * pointerRate;

    const cx = width * 0.5 + pointer.x * 28;
    const cy = height * 0.5 + pointer.y * 22;
    const focal = Math.min(width, height) * 0.72;

    const [r, g, b] = currentRgb.map((v) => Math.round(v));
    const accentColor = `rgb(${r}, ${g}, ${b})`;
    const softColor = `rgb(${Math.min(255, r + 52)}, ${Math.min(255, g + 52)}, ${Math.min(255, b + 52)})`;

    const projected = [];

    for (const star of stars) {
      star.prevZ = star.z;
      star.z -= zStep;
      star.twinkle += dt * 1.4;

      if (star.z <= 45) {
        star.z = DEPTH;
        star.prevZ = DEPTH;
        star.x = (Math.random() - 0.5) * Math.max(width, 1000) * 1.45;
        star.y = (Math.random() - 0.5) * Math.max(height, 750) * 1.45;
      } else if (star.z > DEPTH) {
        star.z = 60;
        star.prevZ = 60;
      }

      const scale = focal / star.z;
      const sx = cx + star.x * scale;
      const sy = cy + star.y * scale;
      if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;

      const depthAlpha = Math.min(1, (DEPTH - star.z) / 360) * Math.min(1, (star.z - 45) / 140);
      const twinkle = 0.78 + Math.sin(star.twinkle) * 0.22;
      const alpha = depthAlpha * twinkle * 0.78;
      const radius = Math.max(0.45, star.size * scale * 0.62);

      // Subtle Apple-cinematic 3D warp streak when scrolling fast
      if (warpStreak > 0.08) {
        const prevScale = focal / Math.max(45, star.prevZ + clampedVel * 0.014);
        const px = cx + star.x * prevScale;
        const py = cy + star.y * prevScale;
        context.strokeStyle = star.warmth > 0.45 ? accentColor : softColor;
        context.lineWidth = Math.max(0.6, radius * 0.85);
        context.globalAlpha = alpha * (0.28 + warpStreak * 0.42);
        context.beginPath();
        context.moveTo(px, py);
        context.lineTo(sx, sy);
        context.stroke();
      }

      projected.push({ sx, sy, radius, alpha, warmth: star.warmth, z: star.z });
    }

    // Subtle 3D constellation links for foreground stars
    context.strokeStyle = accentColor;
    context.lineWidth = 0.7;
    const linkDist = 92;
    const foreground = projected.filter((p) => p.z < 520);
    for (let i = 0; i < foreground.length; i++) {
      const a = foreground[i];
      for (let j = i + 1; j < Math.min(i + 10, foreground.length); j++) {
        const bStar = foreground[j];
        const dist = Math.hypot(a.sx - bStar.sx, a.sy - bStar.sy);
        if (dist >= linkDist) continue;
        context.globalAlpha = (1 - dist / linkDist) * Math.min(a.alpha, bStar.alpha) * 0.26;
        context.beginPath();
        context.moveTo(a.sx, a.sy);
        context.lineTo(bStar.sx, bStar.sy);
        context.stroke();
      }
    }

    // Render glowing star points
    for (const point of projected) {
      context.fillStyle = point.warmth > 0.42 ? accentColor : softColor;
      context.globalAlpha = point.alpha * 0.16;
      context.beginPath();
      context.arc(point.sx, point.sy, point.radius * 2.8, 0, Math.PI * 2);
      context.fill();

      context.globalAlpha = point.alpha;
      context.beginPath();
      context.arc(point.sx, point.sy, point.radius, 0, Math.PI * 2);
      context.fill();
    }

    context.globalAlpha = 1;
  }

  function animate(time) {
    const elapsed = previousTime ? Math.min(time - previousTime, 45) : 16;
    previousTime = time;
    draw(elapsed);
    frame = requestAnimationFrame(animate);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    pointer.active = false;

    if (motion.matches && !document.hidden) {
      frame = requestAnimationFrame(animate);
    } else {
      draw(0);
    }
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", (event) => {
    if (!motion.matches || event.pointerType === "touch") return;
    pointer.targetX = (event.clientX / Math.max(1, width) - 0.5) * 2;
    pointer.targetY = (event.clientY / Math.max(1, height) - 0.5) * 2;
    pointer.active = true;
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { pointer.active = false; });
  window.addEventListener("blur", () => { pointer.active = false; });
  motion.addEventListener("change", updateMotion);
  document.addEventListener("visibilitychange", updateMotion);
  resize();
  updateMotion();
}
