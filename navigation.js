const header = document.querySelector(".site-header");
const navigation = document.querySelector("#main-navigation");
const toggle = document.querySelector(".nav-toggle");
const narrow = matchMedia("(max-width: 54rem)");
const animated = matchMedia("(prefers-reduced-motion: no-preference)");
const links = [...navigation.querySelectorAll("a")];
const sections = links.map((link) => document.querySelector(link.hash));

const railLinks = [...document.querySelectorAll(".chapter-rail a")];
const railSections = railLinks.map((link) => document.querySelector(link.hash));

let expanded = false;
let pending = false;

function updateMenu(open) {
  expanded = open && narrow.matches;
  toggle.setAttribute("aria-expanded", String(expanded));
  navigation.inert = narrow.matches && !expanded;
}

function closeMenu(restoreFocus = false) {
  if (!expanded) return;
  if (restoreFocus || navigation.contains(document.activeElement)) toggle.focus();
  updateMenu(false);
}

function syncLayout() {
  if (narrow.matches) {
    toggle.hidden = false;
    closeMenu();
    if (navigation.contains(document.activeElement)) toggle.focus();
  } else if (document.activeElement === toggle) {
    navigation.inert = false;
    links[0].focus();
  }
  updateMenu(false);
  toggle.hidden = !narrow.matches;
}

function syncIndicator(targetLinks, targetSections) {
  const edge = header.getBoundingClientRect().bottom + 140;
  let current = -1;
  for (let index = 0; index < targetSections.length; index++) {
    const section = targetSections[index];
    if (section && section.getBoundingClientRect().top <= edge) current = index;
  }
  const root = document.documentElement;
  if (window.scrollY > 0 && window.scrollY + root.clientHeight >= root.scrollHeight - 4) {
    current = targetLinks.length - 1;
  }
  if (current === -1 && targetLinks === railLinks) current = 0;

  targetLinks.forEach((link, index) => {
    if (index === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function updateActiveLink() {
  pending = false;
  syncIndicator(links, sections);
  syncIndicator(railLinks, railSections);
}

function queueActiveLink() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(updateActiveLink);
}

header.classList.add("nav-ready");
syncLayout();
queueActiveLink();
narrow.addEventListener("change", syncLayout);
toggle.addEventListener("click", () => updateMenu(!expanded));
navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeMenu(true);
});
document.addEventListener("pointerdown", (event) => {
  if (!header.contains(event.target)) closeMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu(true);
});
window.addEventListener("scroll", queueActiveLink, { passive: true });
window.addEventListener("resize", queueActiveLink, { passive: true });
window.addEventListener("hashchange", queueActiveLink);

header.addEventListener("pointermove", (event) => {
  if (!animated.matches || event.pointerType === "touch") return;
  const bounds = header.getBoundingClientRect();
  header.style.setProperty("--nav-glow", `${event.clientX - bounds.left}px`);
}, { passive: true });

header.addEventListener("pointerleave", () => header.style.removeProperty("--nav-glow"));

// Light (White) / Dark (Black) Theme Switcher
const themeToggle = document.querySelector("#theme-toggle");
const lightQuery = matchMedia("(prefers-color-scheme: light)");

function getCurrentTheme() {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function setTheme(theme, persist = false) {
  document.documentElement.dataset.theme = theme;
  if (themeToggle) {
    themeToggle.setAttribute("aria-pressed", String(theme === "light"));
    themeToggle.setAttribute("aria-label", theme === "light" ? "Switch to dark theme" : "Switch to light theme");
  }
  if (persist) {
    try { localStorage.setItem("portfolio-theme", theme); } catch {}
  }
  window.dispatchEvent(new Event("themechange"));
}

setTheme(getCurrentTheme(), false);

themeToggle?.addEventListener("click", () => {
  setTheme(getCurrentTheme() === "light" ? "dark" : "light", true);
});

lightQuery.addEventListener("change", (event) => {
  try {
    if (localStorage.getItem("portfolio-theme")) return;
  } catch {}
  setTheme(event.matches ? "light" : "dark", false);
});
