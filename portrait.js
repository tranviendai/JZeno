const interactiveMotion = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");

function attachTilt(area, surface, strength, sheen = false) {
  if (!area || !surface) return;

  function resetTilt() {
    surface.style.removeProperty("--hover-rx");
    surface.style.removeProperty("--hover-ry");
    surface.style.removeProperty("--light-x");
    surface.style.removeProperty("--light-y");
    if (sheen) surface.style.removeProperty("--sheen-x");
  }

  area.addEventListener("pointermove", (event) => {
    if (!interactiveMotion.matches || event.pointerType === "touch") return;
    const bounds = area.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    surface.style.setProperty("--hover-rx", `${((0.5 - y) * strength).toFixed(2)}deg`);
    surface.style.setProperty("--hover-ry", `${((x - 0.5) * strength).toFixed(2)}deg`);
    surface.style.setProperty("--light-x", `${(x * 100).toFixed(1)}%`);
    surface.style.setProperty("--light-y", `${(y * 100).toFixed(1)}%`);
    if (sheen) surface.style.setProperty("--sheen-x", `${((x - 0.5) * 65 - 20).toFixed(1)}%`);
  }, { passive: true });

  area.addEventListener("pointerleave", resetTilt);
  area.addEventListener("pointercancel", resetTilt);
  interactiveMotion.addEventListener("change", resetTilt);
}

attachTilt(document.querySelector(".hero-sticky"), document.querySelector(".portrait-tilt"), 22, true);
attachTilt(document.querySelector(".iphone-stage"), document.querySelector(".iphone-rig"), 18, false);

for (const card of document.querySelectorAll(".card-surface, .project, .footer")) {
  attachTilt(card, card, 9, false);
}
