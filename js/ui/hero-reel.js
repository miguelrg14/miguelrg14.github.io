// Home hero: a short muted gameplay loop behind the intro, so the first screen
// already shows games. Skipped for reduced motion, data saving and small screens;
// it only plays while Home is visible and the hero is on screen.
export function createHeroReel({ src, reducedMotion, saveData, motionQuery }) {
    document.querySelectorAll(".intro").forEach((intro) => {
        const wide = window.matchMedia?.("(min-width: 48rem)");
        if (reducedMotion() || saveData() || !wide?.matches) return;
        const reel = document.createElement("video");
        reel.className = "intro-reel";
        reel.muted = true;
        reel.loop = true;
        reel.playsInline = true;
        reel.preload = "auto";
        reel.setAttribute("aria-hidden", "true");
        reel.tabIndex = -1;
        reel.src = src;
        intro.classList.add("has-reel");
        intro.prepend(reel);
        let onScreen = true;
        const sync = () => {
            const shown = onScreen && !intro.closest("main[hidden]") && !document.hidden && !reducedMotion();
            if (shown) reel.play().catch(() => {});
            else reel.pause();
        };
        if ("IntersectionObserver" in window) {
            new IntersectionObserver(([entry]) => {
                onScreen = entry.isIntersecting;
                sync();
            }).observe(intro);
        }
        window.addEventListener("routechange", sync);
        document.addEventListener("visibilitychange", sync);
        motionQuery?.addEventListener?.("change", sync);
        sync();
    });
}
