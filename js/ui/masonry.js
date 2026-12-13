// Art: a masonry wall. The grid has tiny rows (see css/src/43-art-masonry.css) and
// each piece spans as many as its own height needs, so tall and wide artwork pack
// together left to right without gaps. Heights are measured, so captions, filters,
// the column width and late images are all covered by one ResizeObserver.
const ROW = 4;  // px, matches grid-auto-rows
const GAP = 18; // px of space under each piece

export function createMasonry() {
    if (!("ResizeObserver" in window)) return;
    const seen = new WeakSet();
    const observer = new ResizeObserver((entries) => {
        entries.forEach(({ target }) => {
            const li = target.parentElement;
            const height = target.getBoundingClientRect().height;
            if (!height) return;
            li.style.gridRowEnd = `span ${Math.ceil((height + GAP) / ROW)}`;
        });
    });
    const watch = (root) => {
        root.querySelectorAll(".gallery > li > figure").forEach((figure) => {
            if (seen.has(figure)) return;
            seen.add(figure);
            observer.observe(figure);
        });
    };
    watch(document);
    // Pages bundled by the router can arrive later.
    let queued = 0;
    new MutationObserver((records) => {
        if (queued || !records.some((r) => r.addedNodes.length)) return;
        queued = requestAnimationFrame(() => { queued = 0; watch(document); });
    }).observe(document.body, { childList: true, subtree: true });
}
