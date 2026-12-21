// Home hero: short muted gameplay clips play one after another behind the
// intro, so the first screen already shows the work. A small label names the
// clip and opens its project. Skipped for reduced motion, data saving and small
// screens; it only plays while Home is visible and the hero is on screen.
import { createHeroShader } from "./hero-shader.js";

export function createHeroReel({ clips, reducedMotion, saveData, motionQuery }) {
    if (!clips.length) return;
    document.querySelectorAll(".intro").forEach((intro) => {
        const wide = window.matchMedia?.("(min-width: 48rem)");
        if (reducedMotion() || saveData() || !wide?.matches) return;
        const reel = document.createElement("video");
        reel.className = "intro-reel";
        reel.muted = true;
        reel.playsInline = true;
        reel.preload = "auto";
        reel.setAttribute("aria-hidden", "true");
        reel.tabIndex = -1;

        const label = document.createElement("a");
        label.className = "intro-reel-label";
        label.innerHTML = '<span class="intro-reel-dot" aria-hidden="true"></span><span class="intro-reel-title"></span><svg class="icon" aria-hidden="true"><use href="#arrow"></use></svg>';

        let index = 0;
        // No src until Home is first shown, so other pages never download the clip.
        let started = false;
        const load = () => {
            const src = clips[index].src;
            if (reel.getAttribute("src") !== src) reel.src = src;
        };
        const show = (next) => {
            index = (next + clips.length) % clips.length;
            const clip = clips[index];
            if (started) load();
            label.href = clip.href;
            label.querySelector(".intro-reel-title").textContent = clip.title;
            label.setAttribute("aria-label", `Open ${clip.title}`);
            label.title = `Now showing: ${clip.title}`;
        };
        // One clip plays through, then the next one starts; a single clip loops.
        reel.loop = clips.length === 1;
        reel.addEventListener("ended", () => {
            show(index + 1);
            sync();
        });
        show(0);
        intro.classList.add("has-reel");
        intro.prepend(reel);
        intro.append(label);
        // Draw the clip through the water shader where WebGL works. Compiling it holds up the
        // page, so it waits until Home is shown and the browser is free.
        let shaderAsked = false;
        const askShader = () => {
            if (shaderAsked) return;
            shaderAsked = true;
            (window.requestIdleCallback || setTimeout)(() => createHeroShader(reel, intro));
        };

        let onScreen = true;
        const sync = () => {
            const shown = onScreen && !intro.closest("main[hidden]") && !document.hidden && !reducedMotion();
            if (shown) {
                started = true;
                load();
                askShader();
                reel.play().catch(() => {});
            }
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
