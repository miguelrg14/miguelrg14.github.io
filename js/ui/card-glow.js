// Cards: a soft light follows the mouse and the card tilts a little toward it.
// Only for a real mouse; the tilt is left out for reduced motion. The look
// lives in css/src/40-modern-motion.css, this only writes the pointer position.
const CARDS = ".card, .games .game, .audio-card, .gallery > li";
const MAX_TILT = 3; // degrees each way

export function createCardGlow({ reducedMotion }) {
    const mouse = window.matchMedia?.("(hover: hover) and (pointer: fine)");
    if (!mouse?.matches) return;
    let card = null;
    let pointer = null;
    let frame = 0;

    const reset = (el) => {
        el.style.removeProperty("--tilt-x");
        el.style.removeProperty("--tilt-y");
    };
    const update = () => {
        frame = 0;
        const next = pointer?.target instanceof Element ? pointer.target.closest(CARDS) : null;
        if (card && card !== next) reset(card);
        card = next;
        if (!card) return;
        const box = card.getBoundingClientRect();
        if (!box.width || !box.height) return;
        const x = Math.min(1, Math.max(0, (pointer.clientX - box.left) / box.width));
        const y = Math.min(1, Math.max(0, (pointer.clientY - box.top) / box.height));
        card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        if (reducedMotion()) return;
        card.style.setProperty("--tilt-x", `${((x - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`);
        card.style.setProperty("--tilt-y", `${((0.5 - y) * 2 * MAX_TILT).toFixed(2)}deg`);
    };

    document.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        pointer = event;
        if (!frame) frame = requestAnimationFrame(update);
    }, { passive: true });
    // Leaving the window leaves the card too.
    document.addEventListener("pointerout", (event) => {
        if (event.relatedTarget || !card) return;
        reset(card);
        card = null;
    });
}
