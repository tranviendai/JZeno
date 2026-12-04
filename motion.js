const motionPreference = matchMedia("(prefers-reduced-motion: no-preference)");
const desktopSticky = matchMedia("(min-width: 60.01rem)");

const scrollBar = document.querySelector(".scroll-progress");
const timelineStage = document.querySelector(".timeline-stage");
const beamFill = document.querySelector(".timeline-beam-fill");
const projectsSection = document.querySelector("#projects");
const showcaseTrack = document.querySelector(".iphone-showcase-track");
const iphoneRig = document.querySelector(".iphone-rig");
const iphoneGlareBeam = document.querySelector(".iphone-glare-beam");
const iphoneOrbitRing = document.querySelector(".iphone-orbit-ring");
const contactFooter = document.querySelector("#contact");

const projectCards = [...document.querySelectorAll(".projects-deck .project")];
const projectMeters = projectCards.map((c) => c.querySelector(".project-meter span"));
const phoneSlides = [...document.querySelectorAll(".phone-slide")];
const dockPills = [...document.querySelectorAll(".dock-pill")];

const scrollHeadings = [...document.querySelectorAll("[data-scroll-heading]")];
const timelineItems = [...document.querySelectorAll(".timeline li[data-scroll-card]")];
const standaloneCards = [
  ...document.querySelectorAll(".edu-stage[data-scroll-card]"),
  ...(contactFooter ? [contactFooter] : []),
];

const sceneState = {
  velocity: 0,
  targetAccent: [255, 138, 67],
  hoverRx: 0,
  hoverRy: 0,
  schedule: null,
};
window.__jzenoScene = sceneState;

const PROJECT_ACCENTS = [
  [72, 198, 255],   // Pandlish
  [255, 166, 76],   // HabiCat
  [64, 224, 198],   // Montune
];

// Piecewise 3D iPhone camera keyframes across showcase progress [0..1]
// [progress, rx(deg), ry(deg), rz(deg), scale, ty(px), glare(%)]
const IPHONE_KEYFRAMES = [
  [0.00,  16, -34, -5.0, 0.89,  28, -44],
  [0.14,   5, -14, -1.2, 1.00,   0, -10],
  [0.30,  -4,   8,  1.6, 1.02,  -4,  22],
  [0.38,   7,  30,  4.5, 0.96,   5,  52],
  [0.48,  -3,  14,  1.6, 1.02,   0,  12],
  [0.63,   5, -10, -1.6, 1.02,  -4, -20],
  [0.71,  -6, -32, -4.5, 0.96,   5, -50],
  [0.82,   5, -13, -1.4, 1.03,   0,  -8],
  [1.00,  -2,  11,  1.6, 1.05,  -5,  30],
];

const MOBILE_PHONE_POSES = [
  { rx: 5,  ry: -14, rz: -1.4, glare: -12 },
  { rx: -3, ry:  14, rz:  1.5, glare:  14 },
  { rx: 5,  ry: -12, rz: -1.3, glare:  -8 },
];

let activeProject = 0;
let targetScroll = window.scrollY;
let smoothScroll = window.scrollY;
let rafId = 0;
let lastTime = 0;
let metrics = {};

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function sampleIphonePose(p) {
  if (p <= IPHONE_KEYFRAMES[0][0]) return IPHONE_KEYFRAMES[0];
  const last = IPHONE_KEYFRAMES[IPHONE_KEYFRAMES.length - 1];
  if (p >= last[0]) return last;

  for (let i = 0; i < IPHONE_KEYFRAMES.length - 1; i++) {
    const a = IPHONE_KEYFRAMES[i];
    const b = IPHONE_KEYFRAMES[i + 1];
    if (p >= a[0] && p <= b[0]) {
      const t = smoothstep(a[0], b[0], p);
      return [
        p,
        lerp(a[1], b[1], t),
        lerp(a[2], b[2], t),
        lerp(a[3], b[3], t),
        lerp(a[4], b[4], t),
        lerp(a[5], b[5], t),
        lerp(a[6], b[6], t),
      ];
    }
  }
  return last;
}

function getDocumentTop(el) {
  return el ? el.getBoundingClientRect().top + window.scrollY : 0;
}

function measureLayout() {
  const vh = window.innerHeight || 800;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
  metrics = {
    vh,
    maxScroll,
    timelineTop: getDocumentTop(timelineStage),
    timelineHeight: timelineStage?.offsetHeight ?? 600,
    projectsTop: getDocumentTop(projectsSection),
    showcaseTop: getDocumentTop(showcaseTrack),
    showcaseHeight: showcaseTrack?.offsetHeight ?? vh,
    headings: scrollHeadings.map((el) => ({
      h2: el.querySelector("h2"),
      top: getDocumentTop(el),
      height: el.offsetHeight,
      settled: false,
    })),
    timelineCards: timelineItems.map((el, index) => ({
      surface: el.querySelector(".card-surface"),
      side: index % 2 === 0 ? -1 : 1,
      top: getDocumentTop(el),
      height: el.offsetHeight,
    })),
    standaloneCards: standaloneCards.map((el) => ({
      surface: el.classList.contains("footer") ? el : el.querySelector(".card-surface"),
      top: getDocumentTop(el),
      height: el.offsetHeight,
    })),
  };
}

function applyActiveProject(index, actProgress = 1) {
  if (index !== activeProject || projectsSection.dataset.activeProject !== String(index)) {
    activeProject = index;
    projectsSection.dataset.activeProject = String(index);

    for (let i = 0; i < projectCards.length; i++) {
      projectCards[i].classList.toggle("is-active", i === index);
      phoneSlides[i]?.classList.toggle("is-active", i === index);
      const pill = dockPills[i];
      if (pill) {
        const current = i === index;
        pill.classList.toggle("is-active", current);
        pill.setAttribute("aria-selected", String(current));
      }
    }
  }

  for (let i = 0; i < projectMeters.length; i++) {
    const span = projectMeters[i];
    if (!span) continue;
    const fill = i < index ? 1 : i === index ? actProgress : 0;
    span.style.transform = `scaleX(${fill.toFixed(3)})`;
  }
}

function applyIphonePose(rx, ry, rz, scale, ty, glare, ringDeg) {
  if (!iphoneRig) return;
  const totalRx = rx + sceneState.hoverRx;
  const totalRy = ry + sceneState.hoverRy;
  iphoneRig.style.transform =
    `translate3d(0,${ty.toFixed(1)}px,0) rotateX(${totalRx.toFixed(2)}deg) rotateY(${totalRy.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
  if (iphoneGlareBeam) {
    iphoneGlareBeam.style.transform = `translateX(${glare.toFixed(1)}%)`;
  }
  if (iphoneOrbitRing) {
    iphoneOrbitRing.style.transform =
      `translate(-50%,-50%) translateZ(-22px) rotateX(74deg) rotateZ(${ringDeg.toFixed(1)}deg)`;
  }
}

function updateCard3D(surface, top, height, scrollY, vh, side) {
  if (!surface) return;
  // Cull cards far offscreen to save composite/style work
  const pad = vh * 0.4;
  if (top + height < scrollY - pad || top > scrollY + vh + pad) return;

  const centerY = top + height * 0.5 - scrollY;
  const norm = clamp((centerY - vh * 0.54) / (vh * 0.72), -1, 1);

  if (Math.abs(norm) < 0.04) {
    surface.style.transform = "translate3d(0,0,0)";
    surface.style.opacity = "1";
    return;
  }

  if (norm > 0) {
    const e = norm * norm;
    const rx = e * 22;
    const ry = e * side * 8;
    const ty = e * 32;
    const scale = 1 - e * 0.07;
    const opacity = clamp(1 - e * 0.5, 0.38, 1);
    surface.style.transform =
      `translate3d(0,${ty.toFixed(1)}px,0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    surface.style.opacity = opacity.toFixed(3);
  } else {
    const e = norm * norm;
    const rx = -e * 12;
    const ty = -e * 12;
    const scale = 1 - e * 0.04;
    const opacity = clamp(1 - e * 0.24, 0.72, 1);
    surface.style.transform =
      `translate3d(0,${ty.toFixed(1)}px,0) rotateX(${rx.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    surface.style.opacity = opacity.toFixed(3);
  }
}

function renderScene(scrollY) {
  const { vh, maxScroll } = metrics;
  const isDesktop = desktopSticky.matches;

  // 1. Direct GPU top progress beam (ZERO :root mutation!)
  if (scrollBar) {
    scrollBar.style.transform = `scaleX(${clamp(scrollY / maxScroll, 0, 1).toFixed(4)})`;
  }

  // 2. Lightweight 3D section headings (only when near viewport)
  for (const item of metrics.headings) {
    if (!item.h2) continue;
    const dist = item.top - scrollY;
    if (dist > vh * 1.2 || dist < -vh * 0.5) continue;

    const enter = clamp((vh * 0.94 - dist) / (vh * 0.42), 0, 1);
    const eased = 1 - (1 - enter) * (1 - enter) * (1 - enter);
    const inv = 1 - eased;
    if (inv < 0.005) {
      if (!item.settled) {
        item.h2.style.transform = "none";
        item.h2.style.opacity = "1";
        item.settled = true;
      }
      continue;
    }
    item.settled = false;
    item.h2.style.transform =
      `translate3d(0,${(inv * 28).toFixed(1)}px,0) rotateX(${(inv * 20).toFixed(2)}deg) scale(${(0.94 + eased * 0.06).toFixed(4)})`;
    item.h2.style.opacity = (0.25 + eased * 0.75).toFixed(3);
  }

  // 3. Experience beam & viewport-culled 3D cards
  if (beamFill && scrollY + vh > metrics.timelineTop - 200 && scrollY < metrics.timelineTop + metrics.timelineHeight + 200) {
    const bp = clamp((scrollY + vh * 0.56 - metrics.timelineTop) / Math.max(1, metrics.timelineHeight), 0.06, 1);
    beamFill.style.transform = `scaleY(${bp.toFixed(4)})`;
  }
  for (const card of metrics.timelineCards) {
    updateCard3D(card.surface, card.top, card.height, scrollY, vh, isDesktop ? card.side : 0);
  }
  for (const card of metrics.standaloneCards) {
    updateCard3D(card.surface, card.top, card.height, scrollY, vh, 0);
  }

  // 4. Apple iPhone 3D Sticky Showcase
  if (showcaseTrack && projectsSection) {
    if (isDesktop) {
      const range = Math.max(1, metrics.showcaseHeight - vh);
      const sp = clamp((scrollY - metrics.showcaseTop) / range, 0, 1);
      const [, rx, ry, rz, scale, ty, glare] = sampleIphonePose(sp);
      applyIphonePose(rx, ry, rz, scale, ty, glare, sp * 190);

      let actIndex = 0;
      let actLocal = 0;
      if (sp < 0.34) {
        actIndex = 0;
        actLocal = clamp(sp / 0.34, 0, 1);
      } else if (sp < 0.67) {
        actIndex = 1;
        actLocal = clamp((sp - 0.34) / 0.33, 0, 1);
      } else {
        actIndex = 2;
        actLocal = clamp((sp - 0.67) / 0.33, 0, 1);
      }
      applyActiveProject(actIndex, actLocal);
    } else {
      const pose = MOBILE_PHONE_POSES[activeProject] ?? MOBILE_PHONE_POSES[0];
      const rel = clamp((scrollY + vh * 0.5 - metrics.projectsTop) / vh, -1, 1);
      applyIphonePose(pose.rx + rel * 5, pose.ry + rel * 8, pose.rz, 1, 0, pose.glare + rel * 14, rel * 35);
      applyActiveProject(activeProject, 1);
    }
  }

  // 5. Sync subtle starfield tint with current section
  if (scrollY + vh * 0.45 >= metrics.projectsTop - vh * 0.1) {
    sceneState.targetAccent = PROJECT_ACCENTS[activeProject] ?? PROJECT_ACCENTS[0];
  } else {
    sceneState.targetAccent = [255, 138, 67];
  }
}

function tick(now) {
  const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
  lastTime = now;

  const prev = smoothScroll;
  const alpha = 1 - Math.exp(-dt * 18);
  smoothScroll += (targetScroll - smoothScroll) * alpha;
  if (Math.abs(targetScroll - smoothScroll) < 0.35) smoothScroll = targetScroll;

  const rawVel = (smoothScroll - prev) / Math.max(dt, 0.008);
  sceneState.velocity += (rawVel - sceneState.velocity) * Math.min(1, dt * 12);

  renderScene(smoothScroll);

  if (Math.abs(targetScroll - smoothScroll) > 0.35 || Math.abs(sceneState.velocity) > 10) {
    rafId = requestAnimationFrame(tick);
  } else {
    sceneState.velocity = 0;
    rafId = 0;
    lastTime = 0;
  }
}

function scheduleFrame() {
  if (!motionPreference.matches) return;
  targetScroll = window.scrollY;
  if (!rafId) rafId = requestAnimationFrame(tick);
}
sceneState.schedule = scheduleFrame;

// Clickable Showcase Dock
const ACT_SCROLL_STOPS = [0.18, 0.52, 0.86];

for (const pill of dockPills) {
  pill.addEventListener("click", () => {
    const index = Number(pill.dataset.selectProject);
    if (Number.isNaN(index)) return;

    if (motionPreference.matches && desktopSticky.matches && showcaseTrack) {
      measureLayout();
      const range = Math.max(1, metrics.showcaseHeight - metrics.vh);
      window.scrollTo({ top: metrics.showcaseTop + range * ACT_SCROLL_STOPS[index], behavior: "smooth" });
    } else {
      applyActiveProject(index, 1);
      const pose = MOBILE_PHONE_POSES[index] ?? MOBILE_PHONE_POSES[0];
      applyIphonePose(pose.rx, pose.ry, pose.rz, 1, 0, pose.glare, index * 55);
    }
  });
}

function initMotion() {
  measureLayout();
  if (!motionPreference.matches) {
    applyActiveProject(activeProject, 1);
    return;
  }
  smoothScroll = targetScroll = window.scrollY;
  renderScene(smoothScroll);
}

window.addEventListener("scroll", scheduleFrame, { passive: true });
window.addEventListener("resize", () => {
  measureLayout();
  scheduleFrame();
}, { passive: true });
window.addEventListener("load", () => {
  measureLayout();
  scheduleFrame();
});
motionPreference.addEventListener("change", initMotion);
desktopSticky.addEventListener("change", () => {
  measureLayout();
  scheduleFrame();
});

initMotion();

// Lightweight tap ring feedback
document.addEventListener("click", (event) => {
  if (!motionPreference.matches || event.detail === 0) return;
  if (!event.target.closest(".button, .nav-toggle, #main-navigation a, .contact-links a, .dock-pill, .phone-link-pill")) return;

  const ring = document.createElement("span");
  ring.className = "tap-ring";
  ring.setAttribute("aria-hidden", "true");
  ring.style.left = `${event.clientX}px`;
  ring.style.top = `${event.clientY}px`;
  document.body.append(ring);
  const animation = ring.animate(
    [{ scale: 0.25, opacity: 0.8 }, { scale: 3.2, opacity: 0 }],
    { duration: 400, easing: "cubic-bezier(.15,.55,.3,1)" },
  );
  animation.finished.then(() => ring.remove(), () => ring.remove());
});
