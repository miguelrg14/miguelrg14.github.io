// Order state and panel controls lived in main.js. They are pure UI state, so
// they move together; helpers are injected and nothing imports the entry point.
const ORDER_STATES = [
    { id: "alpha", label: "A–Z", next: "Sort filters by result count" },
    { id: "count", label: "By count", next: "Show the most recent projects first" },
    { id: "recent", label: "Recent", next: "Sort filters alphabetically" }
];
const ART_ORDER_STATES = ORDER_STATES.filter((entry) => entry.id !== "recent");
// The store needs normaliseOrder before the DOM factories exist, so the tiny
// order factory is separate from the panel builder.
export function createFilterOrders({ filterPageKey }) {
    // Art pieces have no dates, so "Recent" would quietly change nothing there.
    const orderStatesFor = (scope) => filterPageKey(scope) === "art" ? ART_ORDER_STATES : ORDER_STATES;
    const normaliseOrder = (id, scope) => orderStatesFor(scope).some((entry) => entry.id === id) ? id : "alpha";
    return { ORDER_STATES, ART_ORDER_STATES, orderStatesFor, normaliseOrder };
}

export function createFilterPanelTools({
    sortFilterChips, applyFilterSearch, searchValue
}) {
    function ensurePanelTools(panel, onOrder, onReset, states = ORDER_STATES) {
        const noop = { syncOrder() {}, syncReset() {} };
        if (!panel || panel.querySelector(".filter-close")) return noop;
        const toolbar = document.createElement("div");
        toolbar.className = "filter-toolbar";
        toolbar.setAttribute("role", "toolbar");
        toolbar.setAttribute("aria-label", "Filter order and reset");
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
        toolbar.append(reset, close);
        return { syncOrder, syncReset };
    }

    return { ensurePanelTools };
}
