const motionPreference = matchMedia("(prefers-reduced-motion: no-preference)");
const desktopSticky = matchMedia("(min-width: 60.01rem)");

const root = document.documentElement;
const heroTrack = document.querySelector(".hero-track");
const heroCopy = document.querySelector(".hero-copy");
const portraitStage = document.querySelector(".portrait-stage");
const portraitTilt = document.querySelector(".portrait-tilt");

const aboutSection = document.querySelector("#about");
const timelineStage = document.querySelector(".timeline-stage");
const educationSection = document.querySelector("#education");
const projectsSection = document.querySelector("#projects");
const contactFooter = document.querySelector("#contact");

const showcaseTrack = document.querySelector(".iphone-showcase-track");
const iphoneRig = document.querySelector(".iphone-rig");
const iphoneGlare = document.querySelector(".iphone-glass-glare");
const iphoneShadow = document.querySelector(".iphone-floor-shadow");
const projectCards = [...document.querySelectorAll(".projects-deck .project")];
const phoneSlides = [...document.querySelectorAll(".phone-slide")];
const dockPills = [...document.querySelectorAll(".dock-pill")];

const scrollHeadings = [...document.querySelectorAll("[data-scroll-heading]")];
const timelineItems = [...document.querySelectorAll(".timeline li[data-scroll-card]")];
const standaloneCards = [
  ...document.querySelectorAll(".edu-stage[data-scroll-card]"),
  ...(contactFooter ? [contactFooter] : []),
];

// Shared reactive telemetry consumed by starfield.js
const sceneState = {
  velocity: 0,
  scrollProgress: 0,
  accent: [255, 138, 67],
  targetAccent: [255, 138, 67],
};
window.__jzenoScene = sceneState;

const AMBIENT_THEMES = {
  hero:      { a: "rgba(255, 118, 42, 0.24)",  b: "rgba(56, 189, 248, 0.12)",  rgb: [255, 138, 67] },
  about:     { a: "rgba(255, 132, 60, 0.22)",  b: "rgba(168, 85, 247, 0.11)",  rgb: [255, 148, 78] },
  education: { a: "rgba(56, 189, 248, 0.22)",  b: "rgba(99, 102, 241, 0.13)",  rgb: [108, 204, 255] },
  pandlish:  { a: "rgba(56, 189, 248, 0.28)",  b: "rgba(37, 99, 235, 0.18)",   rgb: [72, 198, 255] },
  habicat:   { a: "rgba(251, 146, 60, 0.28)",  b: "rgba(245, 158, 11, 0.18)",  rgb: [255, 166, 76] },
  montune:   { a: "rgba(45, 212, 191, 0.27)",  b: "rgba(249, 115, 22, 0.18)",  rgb: [64, 224, 198] },
  contact:   { a: "rgba(255, 112, 150, 0.22)", b: "rgba(255, 128, 56, 0.16)",  rgb: [255, 146, 128] },
};

// Piecewise 3D iPhone camera keyframes across showcase progress [0..1]
// [progress, rx(deg), ry(deg), rz(deg), scale, ty(px), glare(%)]
const IPHONE_KEYFRAMES = [
  [0.00,  18, -38, -6.0, 0.87,  34, -46],
  [0.14,   5, -14, -1.2, 1.00,   0, -10],
  [0.30,  -4,   8,  1.8, 1.02,  -4,  24],
  [0.38,   8,  34,  5.0, 0.96,   6,  56],
  [0.48,  -3,  15,  1.8, 1.02,   0,  12],
  [0.63,   6, -10, -1.8, 1.02,  -4, -22],
  [0.71,  -7, -36, -5.0, 0.96,   6, -54],
  [0.82,   5, -13, -1.5, 1.04,   0,  -8],
  [1.00,  -2,  12,  1.8, 1.06,  -6,  32],
];

const MOBILE_PHONE_POSES = [
  { rx: 5,  ry: -15, rz: -1.5, glare: -12 },
  { rx: -3, ry:  15, rz:  1.6, glare:  16 },
  { rx: 5,  ry: -13, rz: -1.4, glare:  -8 },
];

let activeProject = 0;
let currentThemeKey = "";
let targetScroll = window.scrollY;
let smoothScroll = window.scrollY;
let rafId = 0;
let lastTime = 0;
let metrics = {};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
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
      const localT = smoothstep(a[0], b[0], p);
      return [
        p,
        lerp(a[1], b[1], localT),
        lerp(a[2], b[2], localT),
        lerp(a[3], b[3], localT),
        lerp(a[4], b[4], localT),
        lerp(a[5], b[5], localT),
        lerp(a[6], b[6], localT),
      ];
    }
  }
  return last;
}

function getDocumentTop(el) {
  if (!el) return 0;
  return el.getBoundingClientRect().top + window.scrollY;
}

function measureLayout() {
  const vh = window.innerHeight || 800;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
  metrics = {
    vh,
    vw: window.innerWidth || 1280,
    maxScroll,
    heroTop: getDocumentTop(heroTrack),
    heroHeight: heroTrack?.offsetHeight ?? vh,
    aboutTop: getDocumentTop(aboutSection),
    timelineTop: getDocumentTop(timelineStage),
    timelineHeight: timelineStage?.offsetHeight ?? 600,
    eduTop: getDocumentTop(educationSection),
    projectsTop: getDocumentTop(projectsSection),
    showcaseTop: getDocumentTop(showcaseTrack),
    showcaseHeight: showcaseTrack?.offsetHeight ?? vh,
    contactTop: getDocumentTop(contactFooter),
    headings: scrollHeadings.map((el) => ({
      el,
      h2: el.querySelector("h2"),
      top: getDocumentTop(el),
      height: el.offsetHeight,
    })),
    timelineCards: timelineItems.map((el, index) => ({
      el,
      surface: el.querySelector(".card-surface"),
      side: index % 2 === 0 ? -1 : 1,
      top: getDocumentTop(el),
      height: el.offsetHeight,
    })),
    standaloneCards: standaloneCards.map((el) => ({
      el,
      surface: el.classList.contains("footer") ? el : el.querySelector(".card-surface"),
      top: getDocumentTop(el),
      height: el.offsetHeight,
    })),
  };
}

function setTheme(key) {
  if (key === currentThemeKey || !AMBIENT_THEMES[key]) return;
  currentThemeKey = key;
  const theme = AMBIENT_THEMES[key];
  root.style.setProperty("--ambient-a", theme.a);
  root.style.setProperty("--ambient-b", theme.b);
  sceneState.targetAccent = theme.rgb;
}

function applyActiveProject(index, actProgress = 1) {
  if (index !== activeProject || projectsSection.dataset.activeProject !== String(index)) {
    activeProject = index;
    projectsSection.dataset.activeProject = String(index);

    projectCards.forEach((card, i) => {
      card.classList.toggle("is-active", i === index);
    });
    phoneSlides.forEach((slide, i) => {
      slide.classList.toggle("is-active", i === index);
    });
    dockPills.forEach((pill, i) => {
      const isCurrent = i === index;
      pill.classList.toggle("is-active", isCurrent);
      pill.setAttribute("aria-selected", String(isCurrent));
    });
  }

  projectCards.forEach((card, i) => {
    const fill = i < index ? 1 : i === index ? actProgress : 0;
    card.style.setProperty("--act-progress", fill.toFixed(3));
  });
}

function applyIphonePose(rx, ry, rz, scale, ty, glare) {
  if (!iphoneRig) return;
  iphoneRig.style.setProperty("--phone-rx", `${rx.toFixed(2)}deg`);
  iphoneRig.style.setProperty("--phone-ry", `${ry.toFixed(2)}deg`);
  iphoneRig.style.setProperty("--phone-rz", `${rz.toFixed(2)}deg`);
  iphoneRig.style.setProperty("--phone-scale", scale.toFixed(4));
  iphoneRig.style.setProperty("--phone-ty", `${ty.toFixed(1)}px`);
  if (iphoneGlare) iphoneGlare.style.setProperty("--glare-shift", `${glare.toFixed(1)}%`);
  if (iphoneShadow) {
    iphoneShadow.style.setProperty("--phone-ry-num", ry.toFixed(2));
    iphoneShadow.style.setProperty("--phone-scale", scale.toFixed(3));
  }
}

function updateCardDepth(surface, top, height, scrollY, vh, side = 0) {
  if (!surface) return;
  const centerY = top + height * 0.5 - scrollY;
  // Signed normalized position relative to viewport center (-1 above, 0 center, +1 below)
  const norm = clamp((centerY - vh * 0.54) / (vh * 0.68), -1.15, 1.15);

  if (norm >= 0) {
    const e = norm * norm;
    const rx = e * 28;
    const ry = e * side * 11;
    const tz = -e * 125;
    const ty = e * 44;
    const scale = 1 - e * 0.1;
    const opacity = clamp(1 - e * 0.62, 0.28, 1);

    surface.style.setProperty("--card-rx", `${rx.toFixed(2)}deg`);
    surface.style.setProperty("--card-ry", `${ry.toFixed(2)}deg`);
    surface.style.setProperty("--card-tz", `${tz.toFixed(1)}px`);
    surface.style.setProperty("--card-ty", `${ty.toFixed(1)}px`);
    surface.style.setProperty("--card-scale", scale.toFixed(4));
    surface.style.setProperty("--card-opacity", opacity.toFixed(3));
  } else {
    const abs = Math.min(1, Math.abs(norm));
    const e = abs * abs;
    const rx = -e * 15;
    const ry = -e * side * 5;
    const tz = -e * 68;
    const ty = -e * 18;
    const scale = 1 - e * 0.055;
    const opacity = clamp(1 - e * 0.34, 0.62, 1);

    surface.style.setProperty("--card-rx", `${rx.toFixed(2)}deg`);
    surface.style.setProperty("--card-ry", `${ry.toFixed(2)}deg`);
    surface.style.setProperty("--card-tz", `${tz.toFixed(1)}px`);
    surface.style.setProperty("--card-ty", `${ty.toFixed(1)}px`);
    surface.style.setProperty("--card-scale", scale.toFixed(4));
    surface.style.setProperty("--card-opacity", opacity.toFixed(3));
  }
}

function renderScene(scrollY) {
  const { vh, vw, maxScroll } = metrics;
  const pageProgress = clamp(scrollY / maxScroll, 0, 1);
  root.style.setProperty("--page-scroll", pageProgress.toFixed(4));
  sceneState.scrollProgress = pageProgress;

  const isDesktop = desktopSticky.matches;
  const isRtl = root.dir === "rtl";

  // 1. Chapter 1: Hero Sticky 3D Titanium Monolith Choreography
  if (heroTrack && portraitTilt && heroCopy && portraitStage) {
    if (isDesktop) {
      const heroRange = Math.max(1, metrics.heroHeight - vh);
      const hp = clamp((scrollY - metrics.heroTop) / heroRange, 0, 1);
      heroTrack.style.setProperty("--hero-p", hp.toFixed(4));

      // Copy glides upward and recedes smoothly into Z depth
      const copyOut = smoothstep(0.04, 0.56, hp);
      heroCopy.style.setProperty("--hero-copy-ty", `${(-copyOut * 78).toFixed(1)}px`);
      heroCopy.style.setProperty("--hero-copy-tz", `${(-copyOut * 165).toFixed(1)}px`);
      heroCopy.style.setProperty("--hero-copy-scale", (1 - copyOut * 0.1).toFixed(4));
      heroCopy.style.setProperty("--hero-copy-opacity", (1 - copyOut * 0.92).toFixed(3));
      heroCopy.style.setProperty("--hero-copy-blur", `${(copyOut * 4.5).toFixed(2)}px`);

      // 3D Monolith glides toward center, rotates dramatically, then explodes in Z-layers!
      const centerShift = smoothstep(0.05, 0.55, hp);
      const explode = smoothstep(0.30, 0.85, hp);
      const exitFade = smoothstep(0.84, 1.0, hp);

      const maxShift = Math.min(vw * 0.16, 205);
      const tx = (isRtl ? 1 : -1) * centerShift * maxShift;
      const ty = -centerShift * 12 + exitFade * 26;
      const scale = 1 + centerShift * 0.14 - exitFade * 0.1;

      const rx = lerp(-4, 12, centerShift) - explode * 18;
      const ry = lerp(-12, 24, centerShift) - explode * 14;
      const rz = lerp(0, -3.5, centerShift) + explode * 5;

      portraitStage.style.setProperty("--hero-stage-tx", `${tx.toFixed(1)}px`);
      portraitStage.style.setProperty("--hero-stage-ty", `${ty.toFixed(1)}px`);
      portraitStage.style.setProperty("--hero-stage-scale", scale.toFixed(4));

      portraitTilt.style.setProperty("--scroll-rx", `${rx.toFixed(2)}deg`);
      portraitTilt.style.setProperty("--scroll-ry", `${ry.toFixed(2)}deg`);
      portraitTilt.style.setProperty("--scroll-rz", `${rz.toFixed(2)}deg`);
      portraitTilt.style.setProperty("--explode", explode.toFixed(4));
    } else {
      heroTrack.style.setProperty("--hero-p", "0");
      heroCopy.style.removeProperty("--hero-copy-ty");
      heroCopy.style.removeProperty("--hero-copy-tz");
      heroCopy.style.removeProperty("--hero-copy-scale");
      heroCopy.style.removeProperty("--hero-copy-opacity");
      heroCopy.style.removeProperty("--hero-copy-blur");
      portraitStage.style.removeProperty("--hero-stage-tx");
      portraitStage.style.removeProperty("--hero-stage-ty");
      portraitStage.style.removeProperty("--hero-stage-scale");
      const tilt = clamp(scrollY / Math.max(1, vh), 0, 1);
      portraitTilt.style.setProperty("--scroll-rx", `${(-4 + tilt * 14).toFixed(2)}deg`);
      portraitTilt.style.setProperty("--scroll-ry", `${(-8 + tilt * 18).toFixed(2)}deg`);
      portraitTilt.style.setProperty("--scroll-rz", "0deg");
      portraitTilt.style.setProperty("--explode", (tilt * 0.45).toFixed(3));
    }
  }

  // 2. Kinetic 3D Section Headings
  for (const item of metrics.headings) {
    if (!item.h2) continue;
    const enter = clamp((vh * 0.94 - (item.top - scrollY)) / (vh * 0.44), 0, 1);
    const eased = 1 - Math.pow(1 - enter, 3);
    const inv = 1 - eased;
    item.h2.style.setProperty("--head-ty", `${(inv * 38).toFixed(1)}px`);
    item.h2.style.setProperty("--head-tz", `${(-inv * 120).toFixed(1)}px`);
    item.h2.style.setProperty("--head-rx", `${(inv * 26).toFixed(2)}deg`);
    item.h2.style.setProperty("--head-scale", (0.91 + eased * 0.09).toFixed(4));
    item.h2.style.setProperty("--head-opacity", (0.14 + eased * 0.86).toFixed(3));
  }

  // 3. Experience Luminous Spine & 3D Depth Tunnel Cards
  if (timelineStage) {
    const beamProgress = clamp((scrollY + vh * 0.56 - metrics.timelineTop) / Math.max(1, metrics.timelineHeight), 0.06, 1);
    timelineStage.style.setProperty("--beam-progress", beamProgress.toFixed(4));
  }
  for (const card of metrics.timelineCards) {
    updateCardDepth(card.surface, card.top, card.height, scrollY, vh, isDesktop ? card.side : 0);
  }
  for (const card of metrics.standaloneCards) {
    updateCardDepth(card.surface, card.top, card.height, scrollY, vh, 0);
  }

  // 4. Chapter 4: Apple iPhone 3D Showcase Track
  if (showcaseTrack && projectsSection) {
    if (isDesktop) {
      const range = Math.max(1, metrics.showcaseHeight - vh);
      const sp = clamp((scrollY - metrics.showcaseTop) / range, 0, 1);
      projectsSection.style.setProperty("--showcase-p", sp.toFixed(4));

      const [, rx, ry, rz, scale, ty, glare] = sampleIphonePose(sp);
      applyIphonePose(rx, ry, rz, scale, ty, glare);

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
      applyIphonePose(
        pose.rx + rel * 6,
        pose.ry + rel * 10,
        pose.rz,
        1,
        0,
        pose.glare + rel * 18,
      );
      applyActiveProject(activeProject, 1);
    }
  }

  // 5. Dynamic Room-Wide Studio Lighting Mood
  const focalY = scrollY + vh * 0.46;
  if (focalY >= metrics.contactTop - vh * 0.25) {
    setTheme("contact");
  } else if (focalY >= metrics.projectsTop - vh * 0.1) {
    setTheme(["pandlish", "habicat", "montune"][activeProject] ?? "pandlish");
  } else if (focalY >= metrics.eduTop - vh * 0.15) {
    setTheme("education");
  } else if (focalY >= metrics.aboutTop - vh * 0.15) {
    setTheme("about");
  } else {
    setTheme("hero");
  }
}

function tick(now) {
  const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
  lastTime = now;

  const prev = smoothScroll;
  const alpha = 1 - Math.exp(-dt * 14);
  smoothScroll += (targetScroll - smoothScroll) * alpha;
  if (Math.abs(targetScroll - smoothScroll) < 0.25) smoothScroll = targetScroll;

  const rawVel = (smoothScroll - prev) / Math.max(dt, 0.008);
  sceneState.velocity += (rawVel - sceneState.velocity) * Math.min(1, dt * 10);

  renderScene(smoothScroll);

  if (Math.abs(targetScroll - smoothScroll) > 0.25 || Math.abs(sceneState.velocity) > 6) {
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

// Clickable Showcase Dock — smoothly scrolls to the exact Act on desktop, or spins directly on mobile!
const ACT_SCROLL_STOPS = [0.18, 0.52, 0.86];

for (const pill of dockPills) {
  pill.addEventListener("click", () => {
    const index = Number(pill.dataset.selectProject);
    if (Number.isNaN(index)) return;

    if (motionPreference.matches && desktopSticky.matches && showcaseTrack) {
      measureLayout();
      const range = Math.max(1, metrics.showcaseHeight - metrics.vh);
      const destination = metrics.showcaseTop + range * ACT_SCROLL_STOPS[index];
      window.scrollTo({ top: destination, behavior: "smooth" });
    } else {
      applyActiveProject(index, 1);
      const pose = MOBILE_PHONE_POSES[index] ?? MOBILE_PHONE_POSES[0];
      applyIphonePose(pose.rx, pose.ry, pose.rz, 1, 0, pose.glare);
      setTheme(["pandlish", "habicat", "montune"][index] ?? "pandlish");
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

if ("ResizeObserver" in window) {
  const ro = new ResizeObserver(() => {
    measureLayout();
    scheduleFrame();
  });
  ro.observe(document.body);
}

initMotion();

// Tactile amber tap-ring feedback on interactive controls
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
    [{ scale: 0.25, opacity: 0.85 }, { scale: 3.6, opacity: 0 }],
    { duration: 480, easing: "cubic-bezier(.15,.55,.3,1)" },
  );
  animation.finished.then(() => ring.remove(), () => ring.remove());
});
