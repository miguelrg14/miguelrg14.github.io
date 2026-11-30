// Order state and panel controls lived in main.js. They are pure UI state, so
// they move together; helpers are injected and nothing imports the entry point.
const ORDER_STATES = [
    { id: "alpha", label: "A–Z", next: "Sort filters by result count" },
    { id: "count", label: "By count", next: "Show the most recent projects first" },
    { id: "recent", label: "Recent", next: "Sort filters alphabetically" }
];
const ART_ORDER_STATES = ORDER_STATES.filter((entry) => entry.id !== "recent");
// One-tap combinations for the usual questions. Presets only use existing
// tag/sort state, so the URL and the undo history stay unchanged in shape.
const FILTER_PRESETS = {
    games: [
        { label: "Unity", tags: ["unity"] },
        { label: "C#", tags: ["c#"] },
        { label: "3D", tags: ["3d"] },
        { label: "Recent", sort: "recent" }
    ],
    code: [
        { label: "Unity", tags: ["unity"] },
        { label: "C#", tags: ["c#"] },
        { label: "3D", tags: ["3d"] },
        { label: "Recent", sort: "recent" }
    ],
    art: [
        { label: "2D", tags: ["2d"] },
        { label: "Photoshop", tags: ["photoshop"] },
        { label: "Blender", tags: ["blender"] }
    ],
    music: [
        { label: "Soundtrack", tags: ["soundtrack"] },
        { label: "Synth", tags: ["synth"] },
        { label: "FL Studio", tags: ["fl studio"] }
    ]
};

// The store needs normaliseOrder before the DOM factories exist, so the tiny
// order factory is separate from the panel builder.
export function createFilterOrders({ filterPageKey }) {
    // Art pieces have no dates, so "Recent" would quietly change nothing there.
    const orderStatesFor = (scope) => filterPageKey(scope) === "art" ? ART_ORDER_STATES : ORDER_STATES;
    const normaliseOrder = (id, scope) => orderStatesFor(scope).some((entry) => entry.id === id) ? id : "alpha";
    return { ORDER_STATES, ART_ORDER_STATES, orderStatesFor, normaliseOrder, FILTER_PRESETS };
}

export function createFilterPanelTools({
    sortFilterChips, applyFilterSearch, searchValue,
    filterPageKey, writeOnlyMode, writeCompact, writeList,
    fitPreviews, esc
}) {
    function ensurePanelTools(panel, onOrder, onReset, states = ORDER_STATES) {
        const noop = { syncOrder() {}, syncReset() {}, syncOnly() {}, syncCompact() {}, syncList() {}, syncPresets() {}, syncRecent() {} };
        if (!panel || panel.querySelector(".filter-close")) return noop;
        const toolbar = document.createElement("div");
        toolbar.className = "filter-toolbar";
        toolbar.setAttribute("role", "toolbar");
        toolbar.setAttribute("aria-label", "Filter view and layout");
        panel.prepend(toolbar);
        const close = document.createElement("button");
        close.type = "button";
        close.className = "filter-close";
        close.setAttribute("aria-label", "Close filters");
        close.addEventListener("click", () => {
            const menu = panel.closest(".filter-menu");
            if (!menu) return;
            menu.open = false;
            menu.querySelector("summary")?.focus();
        });
        const menu = panel.closest(".filter-menu");
        menu?.addEventListener("click", (event) => {
            // A tap on the mobile backdrop lands on the <details> itself.
            if (event.target === menu) menu.open = false;
        });
        const order = document.createElement("button");
        order.type = "button";
        order.className = "filter-order";
        const syncOrder = (id) => {
            const state = states.find((entry) => entry.id === id) || states[0];
            order.dataset.order = state.id;
            order.textContent = state.label;
            order.title = state.next;
            order.setAttribute("aria-label", `Order: ${state.label}`);
        };
        syncOrder("alpha");
        order.addEventListener("click", () => {
            const index = states.findIndex((entry) => entry.id === order.dataset.order);
            const next = states[(index + 1) % states.length];
            syncOrder(next.id);
            sortFilterChips(panel, next.id === "recent" ? "count" : next.id);
            applyFilterSearch(panel, searchValue(panel));
            // onOrder applies the filters, and applyFilters owns the sorting.
            onOrder?.(next.id);
        });
        toolbar.append(order);
        const only = document.createElement("button");
        only.type = "button";
        only.className = "filter-only";
        only.innerHTML = `<span class="filter-only-label">Active</span>`;
        only.setAttribute("aria-pressed", "false");
        only.title = "Show only selected filters";
        only.setAttribute("aria-label", only.title);
        const syncOnly = (value) => {
            const on = typeof value === "boolean" ? value : only.getAttribute("aria-pressed") === "true";
            only.setAttribute("aria-pressed", String(on));
            panel.classList.toggle("only-active-groups", on && !!panel.querySelector("button[data-group][aria-pressed='true']"));
            panel.classList.toggle("only-active-tags", on && !!panel.querySelector("button[data-tag][aria-pressed='true']"));
            only.title = on ? "Show all filters" : "Show only selected filters";
            only.setAttribute("aria-label", only.title);
        };
        only.addEventListener("click", () => {
            const on = only.getAttribute("aria-pressed") !== "true";
            syncOnly(on);
            writeOnlyMode(filterPageKey(panel.closest("main") || document), on);
        });
        const compact = document.createElement("button");
        compact.type = "button";
        compact.className = "filter-compact";
        compact.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="14" y="3" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3" y="14" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="14" y="14" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span class="filter-compact-label">Compact</span>`;
        compact.setAttribute("aria-pressed", "false");
        compact.setAttribute("aria-keyshortcuts", "C");
        compact.title = "Use a denser card grid (C)";
        compact.setAttribute("aria-label", compact.title);
        const syncCompact = (value) => {
            const on = typeof value === "boolean" ? value : compact.getAttribute("aria-pressed") === "true";
            compact.setAttribute("aria-pressed", String(on));
            compact.title = on ? "Use the regular card size (C)" : "Use a denser card grid (C)";
            compact.setAttribute("aria-label", compact.title);
            const main = panel.closest("main");
            main?.classList.toggle("is-compact", on);
            if (on) {
                main?.classList.remove("is-list");
                list?.setAttribute("aria-pressed", "false");
            }
        };
        compact.addEventListener("click", () => {
            const on = compact.getAttribute("aria-pressed") !== "true";
            const pageKey = filterPageKey(panel.closest("main") || document);
            syncCompact(on);
            writeCompact(pageKey, on);
            if (on) writeList(pageKey, false);
            // Compact changes the card width, so the one-line tag budget changes too.
            requestAnimationFrame(() => fitPreviews(panel.closest("main")));
        });
        const list = document.createElement("button");
        list.type = "button";
        list.className = "filter-list";
        list.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg><span class="filter-list-label">List</span>`;
        list.setAttribute("aria-pressed", "false");
        list.title = "Show projects as a dense list";
        list.setAttribute("aria-label", list.title);
        const syncList = (value) => {
            const on = typeof value === "boolean" ? value : list.getAttribute("aria-pressed") === "true";
            list.setAttribute("aria-pressed", String(on));
            list.title = on ? "Return to the card grid" : "Show projects as a dense list";
            list.setAttribute("aria-label", list.title);
            const main = panel.closest("main");
            main?.classList.toggle("is-list", on);
            if (on) {
                main?.classList.remove("is-compact");
                compact.setAttribute("aria-pressed", "false");
            }
        };
        list.addEventListener("click", () => {
            const on = list.getAttribute("aria-pressed") !== "true";
            const pageKey = filterPageKey(panel.closest("main") || document);
            syncList(on);
            writeList(pageKey, on);
            if (on) writeCompact(pageKey, false);
            // List mode also changes the strip width; recompute the visible tags.
            requestAnimationFrame(() => fitPreviews(panel.closest("main")));
        });
        const reset = document.createElement("button");
        reset.type = "button";
        reset.className = "filter-reset";
        reset.dataset.reset = "";
        reset.innerHTML = `<span class="filter-reset-label">Reset</span>`;
        reset.title = "Reset view, categories, tags, order and search";
        reset.setAttribute("aria-label", reset.title);
        reset.disabled = true;
        reset.addEventListener("click", () => onReset?.());
        const syncReset = (active) => { reset.disabled = !active; };
        toolbar.append(only, compact, list, reset, close);
        const filterPage = filterPageKey(panel.closest("main") || document);
        const presets = FILTER_PRESETS[filterPage] || [];
        const presetBox = document.createElement("div");
        presetBox.className = "filter-presets";
        presetBox.setAttribute("role", "group");
        presetBox.setAttribute("aria-label", "Filter presets");
        presetBox.innerHTML = `<span class="filter-presets-label" aria-hidden="true">Quick filters</span>` +
            presets.map((preset, index) => `<button type="button" data-preset="${esc(preset.label)}" aria-pressed="false" aria-keyshortcuts="${index + 1} Shift+${index + 1}" title="Apply the ${esc(preset.label)} preset (${index + 1} here, Shift+${index + 1} anywhere)">${esc(preset.label)}</button>`).join("");
        presetBox.querySelectorAll("button[data-preset]").forEach((button) => {
            button.addEventListener("click", () => {
                const preset = presets.find((entry) => entry.label === button.dataset.preset);
                const active = button.getAttribute("aria-pressed") === "true";
                panel.dispatchEvent(new CustomEvent("filterpreset", { detail: active ? null : preset, bubbles: true }));
            });
        });
        const sameTags = (left = [], right = []) => left.length === right.length && left.every((tag) => right.includes(tag));
        const syncPresets = (state = {}) => {
            presetBox.querySelectorAll("button[data-preset]").forEach((button) => {
                const preset = presets.find((entry) => entry.label === button.dataset.preset);
                const active = !!preset && sameTags(state.tags || [], preset.tags || [])
                    && (state.sort || "alpha") === (preset.sort || "alpha") && !state.query;
                button.setAttribute("aria-pressed", String(active));
            });
        };
        const recentBox = document.createElement("div");
        recentBox.className = "filter-recent";
        recentBox.setAttribute("role", "group");
        recentBox.setAttribute("aria-label", "Recently used filters");
        recentBox.hidden = true;
        recentBox.innerHTML = `<span class="filter-recent-label" aria-hidden="true">Recent filters</span>`;
        const shortcuts = document.createElement("div");
        shortcuts.className = "filter-shortcuts";
        shortcuts.append(presetBox, recentBox);
        (panel.querySelector(".filter-search-wrap") || toolbar).after(shortcuts);
        let recentSignature = "";
        const syncRecent = (items = []) => {
            const signature = items.map((item) => item.signature).join("|");
            if (signature === recentSignature) return;
            recentSignature = signature;
            recentBox.hidden = !items.length;
            const label = recentBox.querySelector(".filter-recent-label");
            recentBox.replaceChildren(label);
            items.forEach((item) => {
                const button = document.createElement("button");
                button.type = "button";
                button.textContent = item.label;
                button.title = item.current ? `Current filters: ${item.label}` : `Restore: ${item.label}`;
                if (item.current) button.setAttribute("aria-current", "true");
                button.addEventListener("click", () => {
                    panel.dispatchEvent(new CustomEvent("filterrecent", { detail: item.state, bubbles: true }));
                });
                recentBox.appendChild(button);
            });
        };
        return { syncOrder, syncReset, syncOnly, syncCompact, syncList, syncPresets, syncRecent };
    }

    return { ensurePanelTools };
}
