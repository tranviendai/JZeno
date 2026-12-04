const canvas = document.querySelector("#starfield");
const context = canvas?.getContext("2d", { alpha: true });

if (context) startStarfield();

function startStarfield() {
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const DEPTH = 1000;
  let stars = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastDraw = 0;
  const currentRgb = [255, 138, 67];

  function createStar(randomZ = true) {
    const spreadX = Math.max(width, 960) * 1.35;
    const spreadY = Math.max(height, 700) * 1.35;
    return {
      x: (Math.random() - 0.5) * spreadX,
      y: (Math.random() - 0.5) * spreadY,
      z: randomZ ? 90 + Math.random() * (DEPTH - 90) : DEPTH,
      size: 0.75 + Math.random() * 1.25,
      warmth: Math.random(),
    };
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    // Cap DPR to 1 for silky background performance on high-DPI displays
    canvas.width = width;
    canvas.height = height;

    const count = Math.min(72, Math.max(36, Math.round((width * height) / 22000)));
    stars = Array.from({ length: count }, () => createStar(true));
    draw(0.016);
  }

  function draw(dt) {
    context.clearRect(0, 0, width, height);

    const scene = window.__jzenoScene;
    const targetRgb = scene?.targetAccent ?? [255, 138, 67];
    const colorRate = Math.min(1, dt * 4);
    for (let i = 0; i < 3; i++) {
      currentRgb[i] += (targetRgb[i] - currentRgb[i]) * colorRate;
    }

    const scrollVelocity = scene?.velocity ?? 0;
    const clampedVel = Math.max(-2000, Math.min(2000, scrollVelocity));
    const zStep = (20 + clampedVel * 0.2) * dt;

    const cx = width * 0.5;
    const cy = height * 0.5;
    const focal = Math.min(width, height) * 0.7;

    const r = Math.round(currentRgb[0]);
    const g = Math.round(currentRgb[1]);
    const b = Math.round(currentRgb[2]);
    const accentColor = `rgb(${r},${g},${b})`;
    const softColor = `rgb(${Math.min(255, r + 55)},${Math.min(255, g + 55)},${Math.min(255, b + 55)})`;

    for (let i = 0; i < stars.length; i++) {
      const star = stars[i];
      star.z -= zStep;

      if (star.z <= 50) {
        star.z = DEPTH;
        star.x = (Math.random() - 0.5) * Math.max(width, 960) * 1.35;
        star.y = (Math.random() - 0.5) * Math.max(height, 700) * 1.35;
      } else if (star.z > DEPTH) {
        star.z = 65;
      }

      const scale = focal / star.z;
      const sx = cx + star.x * scale;
      const sy = cy + star.y * scale;
      if (sx < -10 || sx > width + 10 || sy < -10 || sy > height + 10) continue;

      const depthAlpha = Math.min(1, (DEPTH - star.z) / 340) * Math.min(1, (star.z - 50) / 140);
      const radius = Math.max(0.6, star.size * scale * 0.58);

      context.fillStyle = star.warmth > 0.45 ? accentColor : softColor;
      context.globalAlpha = depthAlpha * 0.72;
      context.beginPath();
      context.arc(sx, sy, radius, 0, Math.PI * 2);
      context.fill();
    }

    context.globalAlpha = 1;
  }

  function animate(now) {
    const scrolling = Math.abs(window.__jzenoScene?.velocity ?? 0) > 12;
    const minInterval = scrolling ? 16 : 33; // 60fps when scrolling, calm 30fps idle
    if (!lastDraw || now - lastDraw >= minInterval) {
      const dt = lastDraw ? Math.min((now - lastDraw) / 1000, 0.06) : 0.016;
      lastDraw = now;
      draw(dt);
    }
    frame = requestAnimationFrame(animate);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastDraw = 0;

    if (motion.matches && !document.hidden) {
      frame = requestAnimationFrame(animate);
    } else {
      draw(0.016);
    }
  }

  window.addEventListener("resize", resize, { passive: true });
  motion.addEventListener("change", updateMotion);
  document.addEventListener("visibilitychange", updateMotion);
  resize();
  updateMotion();
}
