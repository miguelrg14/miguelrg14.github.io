export function createThemeToggle(bar) {
    // Light or dark: the head script already applied the saved or system choice.
    // Clicking stores an explicit choice; without one the site follows the system.
    const THEME_KEY = "mrg14-theme";
    const themeToggle = document.createElement("button");
    themeToggle.type = "button";
    themeToggle.className = "theme-toggle";
    themeToggle.innerHTML = `<svg class="theme-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg><svg class="theme-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
    // The browser bar follows the theme. The router swaps the page meta tags on
    // every route, so the dark colour is applied again after each change.
    const syncThemeColor = () => {
        const meta = document.querySelector("meta[name='theme-color']");
        if (!meta) return;
        if (meta.dataset.light === undefined) meta.dataset.light = meta.content;
        meta.content = document.documentElement.dataset.theme === "dark" ? "#0a1119" : meta.dataset.light;
    };
    window.addEventListener("routechange", syncThemeColor);
    const syncThemeToggle = () => {
        syncThemeColor();
        const dark = document.documentElement.dataset.theme === "dark";
        const label = dark ? "Switch to light mode" : "Switch to dark mode";
        themeToggle.setAttribute("aria-label", label);
        themeToggle.title = label;
    };
    // origin: the point the new theme grows from (the button), or none for a
    // plain cross-fade when the system theme changes.
    const applyTheme = (theme, origin) => {
        const root = document.documentElement;
        const apply = () => {
            root.dataset.theme = theme;
            syncThemeToggle();
        };
        if (!document.startViewTransition || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
            apply();
            return;
        }
        if (!origin) {
            document.startViewTransition(apply);
            return;
        }
        // The new theme grows as a circle from the button over the whole window.
        root.classList.add("theme-reveal");
        const transition = document.startViewTransition(apply);
        transition.ready.then(() => {
            // On a phone the animated picture also covers the space behind the address bar, so
            // it is taller than innerHeight. Measured with innerHeight the circle stopped short
            // of the far edge and the rest of the page changed at once.
            const picture = getComputedStyle(root, "::view-transition-new(root)");
            const width = Math.max(parseFloat(picture.width) || 0, innerWidth);
            const height = Math.max(parseFloat(picture.height) || 0, innerHeight);
            const { x } = origin;
            // Android keeps that bar at the top, above the page: the button sits lower in the picture.
            const y = origin.y + (/Android/i.test(navigator.userAgent) ? height - innerHeight : 0);
            // A little beyond the farthest corner, for bars that change size meanwhile.
            const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) * 1.08;
            root.animate({
                clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`]
            }, {
                duration: 480,
                easing: "cubic-bezier(.4, 0, .2, 1)",
                pseudoElement: "::view-transition-new(root)"
            });
        }).catch(() => {});
        transition.finished.finally(() => root.classList.remove("theme-reveal"));
    };
    themeToggle.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        try { localStorage.setItem(THEME_KEY, next); } catch { /* private mode */ }
        const box = themeToggle.getBoundingClientRect();
        applyTheme(next, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
    });
    window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", (event) => {
        let saved = null;
        try { saved = localStorage.getItem(THEME_KEY); } catch { /* private mode */ }
        if (!saved) applyTheme(event.matches ? "dark" : "light");
    });
    syncThemeToggle();
    bar?.prepend(themeToggle);
    return themeToggle;
}
