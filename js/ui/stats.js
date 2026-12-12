// Home: the figures in the "In numbers" row count up from zero the first time
// they come into view. The HTML already holds the final numbers, so without JS
// (or with reduced motion) they simply show. data-stat="games|code|years" are
// refreshed from the project data so they never go stale.
export function createStats({ projects, reducedMotion }) {
    const rows = document.querySelectorAll(".stats [data-count]");
    if (!rows.length) return;
    const firstYear = Math.min(...projects
        .map((p) => Number.parseInt(String(p.year || ""), 10))
        .filter(Number.isFinite));
    const live = {
        games: projects.filter((p) => p.kind === "game").length,
        code: projects.filter((p) => p.kind !== "game").length,
        years: Number.isFinite(firstYear) ? new Date().getFullYear() - firstYear : null
    };
    const format = (n) => n.toLocaleString("en");
    rows.forEach((el) => {
        const value = live[el.dataset.stat];
        if (value) el.dataset.count = String(value);
        el.textContent = format(Number(el.dataset.count)) + (el.dataset.suffix || "");
    });
    if (reducedMotion() || !("IntersectionObserver" in window)) return;

    const run = (el) => {
        const target = Number(el.dataset.count);
        const suffix = el.dataset.suffix || "";
        const start = performance.now();
        const step = (now) => {
            const t = Math.min(1, (now - start) / 1100);
            const eased = 1 - (1 - t) ** 3;
            el.textContent = format(Math.round(target * eased)) + suffix;
            if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };
    const seen = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            seen.unobserve(entry.target);
            run(entry.target);
        });
    }, { threshold: 0.6 });
    rows.forEach((el) => seen.observe(el));
}
