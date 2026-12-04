const interactive = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");

for (const surface of document.querySelectorAll("[data-holo]")) {
  const enableTilt = surface.dataset.holo === "tilt";
  let pendingFrame = 0;
  let lastEvent = null;

  function apply() {
    pendingFrame = 0;
    if (!lastEvent || !interactive.matches) return;
    const rect = surface.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const nx = (lastEvent.clientX - rect.left) / rect.width;
    const ny = (lastEvent.clientY - rect.top) / rect.height;
    surface.style.setProperty("--mx", `${(nx * 100).toFixed(1)}%`);
    surface.style.setProperty("--my", `${(ny * 100).toFixed(1)}%`);

    if (enableTilt) {
      const rx = (0.5 - ny) * 10;
      const ry = (nx - 0.5) * 12;
      surface.style.transform =
        `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
      surface.style.setProperty("--px", `${((nx - 0.5) * 14).toFixed(1)}px`);
      surface.style.setProperty("--py", `${((ny - 0.5) * 10).toFixed(1)}px`);
    }
  }

  function reset() {
    if (pendingFrame) {
      cancelAnimationFrame(pendingFrame);
      pendingFrame = 0;
    }
    lastEvent = null;
    if (enableTilt) {
      surface.style.removeProperty("transform");
      surface.style.removeProperty("--px");
      surface.style.removeProperty("--py");
    }
  }

  surface.addEventListener("pointermove", (event) => {
    if (!interactive.matches || event.pointerType === "touch") return;
    lastEvent = event;
    if (!pendingFrame) pendingFrame = requestAnimationFrame(apply);
  }, { passive: true });

  surface.addEventListener("pointerleave", reset);
  surface.addEventListener("pointercancel", reset);
  interactive.addEventListener("change", reset);
}
