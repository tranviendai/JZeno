const interactiveMotion = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
const iphoneStage = document.querySelector(".iphone-stage");

if (iphoneStage) {
  function setPhoneHover(rx, ry) {
    const scene = window.__jzenoScene;
    if (!scene) return;
    scene.hoverRx = rx;
    scene.hoverRy = ry;
    scene.schedule?.();
  }

  iphoneStage.addEventListener("pointermove", (event) => {
    if (!interactiveMotion.matches || event.pointerType === "touch") return;
    const bounds = iphoneStage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    setPhoneHover((0.5 - y) * 14, (x - 0.5) * 16);
  }, { passive: true });

  iphoneStage.addEventListener("pointerleave", () => setPhoneHover(0, 0));
  iphoneStage.addEventListener("pointercancel", () => setPhoneHover(0, 0));
  interactiveMotion.addEventListener("change", () => setPhoneHover(0, 0));
}
