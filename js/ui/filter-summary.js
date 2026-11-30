// Active-filter pills, copy/undo controls and the filtered tab title are all
// reflections of the same filter state, so they live in one injected factory.
export function createFilterSummary({
    tagLabel, panelTagIcon, TAG_ICON_COLORS, ORDER_STATES, filterPageKey,
    currentFilterState, filterParamsFromState, routeHashParts, setRouteHash,
    hashRouteForPage, flushFilterState
}) {
    // Router owns the plain page title; filters add a short suffix for the tab.
    let pageTitleBase = document.title;
    const filterTitleDetails = new Map();
    window.addEventListener("routechange", () => {
        pageTitleBase = document.title;
        const active = document.querySelector("main:not([hidden])") || document;
        // Back/forward restores the filters but the router reset the title first.
        syncFilteredTitle(filterTitleDetails.get(filterPageKey(active)) || "", active, false);
    });
    function syncFilteredTitle(detail, scope, remember = true) {
        // Several pages keep their filters live; only the visible one owns the tab.
        if (scope && scope !== document.querySelector("main:not([hidden])")) return;
        if (remember) {
            const key = filterPageKey(scope || document);
            if (detail) filterTitleDetails.set(key, detail);
            else filterTitleDetails.delete(key);
        }
        const title = detail ? `${pageTitleBase} — ${detail}` : pageTitleBase;
        if (document.title !== title) document.title = title;
    }

    const copyIcon = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 14.5 14.5 9.5M8 12l-1.5 1.5a3 3 0 0 0 4.2 4.2L12 16m4-4 1.5-1.5a3 3 0 0 0-4.2-4.2L12 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const copyTitle = "Copy a link with these filters";
    const copyLabel = "Copy link with current filters";

    function shareUrlFor(scope) {
        // A keystroke may still be in the debounced write when Copy is tapped.
        flushFilterState?.();
        const url = new URL(location.href);
        if (location.protocol === "file:") {
            // file:// keeps state in session storage, so put it in the route
            // hash for the recipient instead of copying a useless local URL.
            const parts = routeHashParts(url);
            const params = filterParamsFromState(currentFilterState?.(scope), new URLSearchParams(parts.rawQuery));
            setRouteHash(url, {
                route: parts.route || hashRouteForPage(filterPageKey(scope)),
                rawQuery: params.toString(),
                anchor: parts.anchor
            });
        }
        return url.href;
    }
    function wireCopyButton(button, status, scope) {
        let resetTimer;
        button.addEventListener("click", async () => {
            const text = shareUrlFor(scope);
            try { await navigator.clipboard.writeText(text); }
            catch {
                const field = document.createElement("textarea");
                field.value = text;
                document.body.appendChild(field);
                field.select();
                document.execCommand("copy");
                field.remove();
            }
            const label = button.querySelector("[data-copy-label]");
            const original = label?.textContent || "Copy link";
            clearTimeout(resetTimer);
            if (label) label.textContent = "Copied";
            button.setAttribute("aria-label", "Copied");
            status.textContent = "Copied";
            resetTimer = setTimeout(() => {
                if (label) label.textContent = original;
                button.setAttribute("aria-label", copyLabel);
                status.textContent = "";
            }, 1400);
        });
    }
    function copyStatus() {
        // The visible label alone is easy to miss for a screen reader.
        const status = document.createElement("span");
        status.className = "visually-hidden";
        status.setAttribute("aria-live", "polite");
        return status;
    }

    function ensureCopyLink(scope) {
        const controls = scope.querySelector(".filter-bar .filter-controls");
        if (!controls || controls.querySelector(".filter-copy")) return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button small ghost filter-copy";
        button.innerHTML = `${copyIcon}<span class="filter-copy-label" data-copy-label>Copy link</span>`;
        button.title = copyTitle;
        button.setAttribute("aria-label", copyLabel);
        controls.appendChild(button);
        const status = copyStatus();
        controls.appendChild(status);
        wireCopyButton(button, status, scope);
    }

    // The bar hides Copy link on narrow screens; the open panel carries it there.
    function ensurePanelCopyLink(panel) {
        const toolbar = panel?.querySelector(".filter-toolbar");
        if (!toolbar || toolbar.querySelector(".filter-panel-copy")) return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button small ghost filter-panel-copy";
        button.innerHTML = `${copyIcon}<span class="filter-panel-copy-label visually-hidden" data-copy-label>Copy link</span>`;
        button.title = copyTitle;
        button.setAttribute("aria-label", copyLabel);
        const status = copyStatus();
        const anchor = toolbar.querySelector(".filter-reset") || toolbar.querySelector(".filter-close") || null;
        toolbar.insertBefore(button, anchor);
        toolbar.insertBefore(status, anchor);
        wireCopyButton(button, status, panel.closest("main") || document);
    }

    function ensureFilterUndo(scope, onUndo) {
        const controls = scope.querySelector(".filter-bar .filter-controls");
        if (!controls || controls.querySelector(".filter-undo")) return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button small ghost filter-undo";
        button.textContent = "↶";
        button.title = "Undo last filter (Ctrl+Z)";
        button.setAttribute("aria-label", "Undo last filter");
        button.setAttribute("aria-keyshortcuts", "Control+Z Meta+Z");
        button.hidden = true;
        controls.appendChild(button);
        button.addEventListener("click", onUndo);
        return button;
    }

    // A removable summary keeps the active filters visible without opening a panel.
    function ensureFilterSummary(scope) {
        const bar = scope.querySelector(".filter-bar");
        if (!bar) return null;
        let strip = bar.nextElementSibling;
        if (!strip?.classList.contains("active-filters")) {
            strip = document.createElement("div");
            strip.className = "active-filters";
            strip.setAttribute("role", "group");
            strip.setAttribute("aria-label", "Active filters");
            strip.hidden = true;
            bar.after(strip);
        }
        return strip;
    }

    function updateFilterSummary(strip, { groups = [], tags = [], query = "", view = "all", sort = "alpha", groupLabel, onRemove, countIfRemoved }) {
        if (!strip) return;
        if (onRemove && !strip.onRemove) {
            const actionSelector = "button[data-remove], button[data-clear]";
            strip.addEventListener("click", (event) => {
                const pill = event.target.closest(actionSelector);
                if (!pill || !strip.contains(pill)) return;
                const index = [...strip.querySelectorAll(actionSelector)].indexOf(pill);
                if (pill.dataset.remove !== undefined) strip.onRemove?.(pill.dataset.remove, pill.dataset.value);
                else strip.onRemove?.(pill.dataset.clear, "");
                const focusable = (el) => el?.getClientRects().length && !el.closest("details:not([open]), [inert], [hidden]");
                const buttons = [...strip.querySelectorAll(actionSelector)].filter(focusable);
                const bar = strip.parentElement?.querySelector(".filter-bar");
                const fallback = [...(bar?.querySelectorAll(".filter-search, .filter-menu > summary, .filter-clear:not([hidden]), .filter-copy:not([hidden])") || [])]
                    .find(focusable);
                (buttons[index] || buttons[buttons.length - 1] || fallback)?.focus?.({ preventScroll: true });
            });
        }
        strip.onRemove = onRemove;
        const pills = [];
        if (view === "grouped" || view === "toolbox") {
            pills.push({ kind: "view", value: view, label: view === "grouped" ? "Grouped" : "Toolbox" });
        }
        groups.forEach((id) => pills.push({ kind: "group", value: id, label: groupLabel(id) }));
        tags.forEach((tag) => pills.push({ kind: "tag", value: tag, label: tagLabel(tag) }));
        if (query) pills.push({ kind: "query", value: query, label: `Search: ${query}` });
        if (sort !== "alpha") {
            const label = ORDER_STATES.find((entry) => entry.id === sort)?.label || sort;
            pills.push({ kind: "sort", value: sort, label: `Order: ${label}` });
        }
        // Removing overlapping chips one by one is tedious; these two shortcuts
        // reuse the same removeFilter("groups"/"tags", "") path as the empty state.
        if (groups.length > 1) pills.push({ kind: "clear-groups", label: `Clear ${groups.length} categories` });
        if (tags.length > 1) pills.push({ kind: "clear-tags", label: `Clear ${tags.length} tags` });
        strip.replaceChildren(...pills.map(({ kind, value, label }) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "button small ghost filter-pill";
            if (kind === "clear-groups" || kind === "clear-tags") {
                button.dataset.clear = kind === "clear-groups" ? "groups" : "tags";
                button.classList.add("filter-quick-clear");
                button.title = kind === "clear-groups"
                    ? "Keep the tags and search, remove only the categories"
                    : "Keep the categories and search, remove only the tags";
                button.setAttribute("aria-label", button.title);
                const text = document.createElement("span");
                text.textContent = label;
                button.append(text);
                return button;
            }
            button.dataset.remove = kind;
            button.dataset.value = value;
            if (kind === "tag") {
                button.insertAdjacentHTML("afterbegin", panelTagIcon(value));
                if (TAG_ICON_COLORS[value]) button.style.setProperty("--tool-color", TAG_ICON_COLORS[value]);
            }
            const text = document.createElement("span");
            text.textContent = label;
            button.append(text);
            const types = { view: "view", group: "category", tag: "tag", query: "search", sort: "order" };
            const target = kind === "query" ? `“${value}”` : kind === "sort" ? label.replace(/^Order:\s*/, "") : label;
            let tooltip = `Remove ${types[kind] || "filter"} ${target}`;
            if (["group", "tag", "query"].includes(kind) && typeof countIfRemoved === "function") {
                const remaining = countIfRemoved(kind, value);
                if (Number.isFinite(remaining)) {
                    tooltip += ` · ${remaining} ${remaining === 1 ? "project" : "projects"} remain`;
                }
            }
            button.title = tooltip;
            button.setAttribute("aria-label", tooltip);
            return button;
        }));
        strip.hidden = !pills.length;
    }

    // Filters survive a reload: URL on http(s), session storage on file://.
    function syncUndoButton(button, count) {
        if (!button) return;
        button.hidden = !count;
        const steps = count > 1 ? `, ${count} steps available` : "";
        button.title = `Undo last filter${steps} (Ctrl+Z)`;
        button.setAttribute("aria-label", `Undo last filter${steps}`);
    }

    return {
        ensureCopyLink, ensurePanelCopyLink, ensureFilterUndo, syncUndoButton,
        ensureFilterSummary, updateFilterSummary, syncFilteredTitle
    };
}
