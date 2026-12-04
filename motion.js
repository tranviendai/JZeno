const motionPreference = matchMedia("(prefers-reduced-motion: no-preference)");
const scrollBar = document.querySelector(".scroll-progress");

// 1. Lightweight GPU top progress bar (single rAF-coalesced transform write)
if (scrollBar) {
  let pending = false;
  function syncScrollBar() {
    pending = false;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    scrollBar.style.transform = `scaleX(${progress.toFixed(4)})`;
  }
  function queueScrollBar() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(syncScrollBar);
  }
  syncScrollBar();
  window.addEventListener("scroll", queueScrollBar, { passive: true });
  window.addEventListener("resize", queueScrollBar, { passive: true });
}

// 2. Zero-lag one-shot reveal using IntersectionObserver
const revealNodes = [...document.querySelectorAll("[data-reveal]")];
if (motionPreference.matches && "IntersectionObserver" in window && revealNodes.length) {
  document.documentElement.classList.add("has-reveal");

  const observer = new IntersectionObserver((entries) => {
    let delay = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      el.style.transitionDelay = `${delay}ms`;
      el.classList.add("is-shown");
      setTimeout(() => el.style.removeProperty("transition-delay"), 450 + delay);
      observer.unobserve(el);
      delay = Math.min(delay + 40, 80);
    }
  }, { rootMargin: "120px 0px 90px 0px", threshold: 0.01 });

  for (const node of revealNodes) observer.observe(node);
} else {
  for (const node of revealNodes) node.classList.add("is-shown");
}

// 3. Crisp prismatic tap ring feedback on interactive controls
document.addEventListener("click", (event) => {
  if (!motionPreference.matches || event.detail === 0) return;
  if (!event.target.closest(".button, .hero-app-pill, .theme-toggle, .nav-toggle, #main-navigation a, .contact-links a")) return;

  const ring = document.createElement("span");
  ring.className = "tap-ring";
  ring.setAttribute("aria-hidden", "true");
  ring.style.left = `${event.clientX}px`;
  ring.style.top = `${event.clientY}px`;
  document.body.append(ring);
  const animation = ring.animate(
    [{ scale: 0.25, opacity: 0.8 }, { scale: 3.1, opacity: 0 }],
    { duration: 380, easing: "cubic-bezier(.15,.55,.3,1)" },
  );
  animation.finished.then(() => ring.remove(), () => ring.remove());
});
