// Visible category tabs over the cards ("All 17 · Graphics 3 · Game AI 1 ...").
// The categories already live in the Filters panel; this bar mirrors them so
// they can be seen and used in one click. It presses the panel's own buttons,
// so the filter logic, the URL state and the counts stay in one place.
export function createCategoryBars() {
    document.querySelectorAll("main").forEach((main) => {
        const tabs = main.querySelector("[data-group-tabs], [data-section-tabs]");
        const box = main.querySelector("[data-code], [data-games], [data-audio], [data-group-filter]");
        if (!tabs || !box || main.querySelector(".category-bar")) return;
        // Same order as the sections on the page, whatever order the panel uses.
        const sectionOrder = [...box.querySelectorAll("[data-group]")].map((section) => section.dataset.group);
        const rank = (id) => (sectionOrder.indexOf(id) + 1) || 999;
        const chips = () => [...tabs.querySelectorAll(".category-chips button[data-group]")]
            .sort((a, b) => rank(a.dataset.group) - rank(b.dataset.group));
        if (chips().length < 2) return;

        const bar = document.createElement("nav");
        bar.className = "category-bar";
        bar.setAttribute("aria-label", "Categories");
        const countOf = (button) => button.querySelector(".count")?.textContent.trim() || "";
        const nameOf = (button) => [...button.childNodes]
            .filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join("").trim();
        // A page can say what "All" holds (Code leaves its games out of it).
        const total = () => tabs.dataset.allCount ?? chips().reduce((sum, b) => sum + (Number(countOf(b)) || 0), 0);

        const render = () => {
            const pressed = chips().filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.group);
            bar.innerHTML = [
                `<button type="button" data-category="all" aria-pressed="${pressed.length === 0}">All<span class="count">${total()}</span></button>`,
                ...chips().map((b) => `<button type="button" data-category="${b.dataset.group}" aria-pressed="${pressed.includes(b.dataset.group)}"${b.disabled ? " disabled" : ""}>${nameOf(b)}<span class="count">${countOf(b)}</span></button>`)
            ].join("");
        };

        bar.addEventListener("click", (event) => {
            const button = event.target.closest("button[data-category]");
            if (!button) return;
            const id = button.dataset.category;
            // One category at a time here; the Filters panel still allows several.
            chips().forEach((chip) => {
                const on = chip.getAttribute("aria-pressed") === "true";
                if (on !== (chip.dataset.group === id)) chip.click();
            });
            render();
            bar.querySelector(`[data-category="${CSS.escape(id)}"]`)?.focus();
        });

        // Filters changed in the panel (or by a link): show the same state.
        new MutationObserver(render).observe(tabs, { subtree: true, attributes: true, attributeFilter: ["aria-pressed", "disabled", "data-all-count"], characterData: true, childList: true });
        render();
        box.before(bar);
    });
}
