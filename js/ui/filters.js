// Filter panel UI: chip labels, status, counts, search and result feedback.
// Kept as a factory so main.js only orchestrates state and events; helpers are
// injected instead of imported from the entry point.

export function createFilterUI({
    fold,
    normaliseSearchTerm,
    searchTerms,
    matchesSearchTerms,
    tagLabel,
    highlightRanges,
    filterPageKey,
    readSearchHistory,
    writeSearchHistory,
    SEARCH_HISTORY_LIMIT,
    flushFilterState,
    matchesSearch,
    openItemById,
    TAG_VISIBLE_LIMIT,
    VIEW_IDS,
    GROUP_MATCH,
    TAG_MATCH,
    matchesAll,
    ORDER_STATES
}) {
    const IDLE_FILTER_LABELS = new Set(["All", "Grouped"]);
    const sharedPageNames = { code: "Code", games: "Games", art: "Art", music: "Audio" };

    // The count span is not part of the visible menu label. Reading only direct
    // text nodes also keeps icon-only tool chips from absorbing their count.
    const buttonLabel = (button) => {
        if (button.dataset.baseLabel) return button.dataset.baseLabel;
        const text = [...button.childNodes]
            .filter((node) => !(node instanceof Element && node.classList.contains("count")))
            .map((node) => node.nodeType === Node.TEXT_NODE ? node.textContent : "")
            .join("").trim();
        return text || button.textContent.trim();
    };

    // Highlight a search hit inside a chip without touching its count badge. The
    // original label is kept so sorting and counts never read the marked fragment.
    function highlightFilterLabel(chip, term) {
        if (!chip.dataset.baseLabel) chip.dataset.baseLabel = buttonLabel(chip);
        const base = chip.dataset.baseLabel;
        const count = chip.querySelector(".count");
        chip.querySelectorAll("mark").forEach((mark) => mark.remove());
        [...chip.childNodes].forEach((node) => {
            if (node.nodeType === Node.TEXT_NODE) node.remove();
        });
        const ranges = highlightRanges(base, term);
        const fragment = document.createDocumentFragment();
        let cursor = 0;
        ranges.forEach((range) => {
            fragment.append(base.slice(cursor, range.start));
            const mark = document.createElement("mark");
            mark.textContent = base.slice(range.start, range.end);
            fragment.append(mark);
            cursor = range.end;
        });
        fragment.append(base.slice(cursor));
        if (count) chip.insertBefore(fragment, count);
        else chip.append(fragment);
    }

    // A status chip is neutral while it is not actually narrowing the shelf.
    function setFilterStatus(element, label) {
        if (!element) return;
        const text = label || "All";
        const idle = IDLE_FILTER_LABELS.has(text);
        element.textContent = text;
        element.title = text;
        element.dataset.idle = String(idle);
        // The open sheet shows the full value without widening the bar's summary.
        const panel = element.closest(".filter-menu")?.querySelector(".filter-sheet") || element.closest(".filter-menu")?.querySelector(".filters");
        if (panel) {
            panel.dataset.fullStatus = text;
            panel.dataset.fullStatusIdle = String(idle);
        }
    }

    // One summary replaces the two old labels; both sections stay readable inside.
    function setCombinedFilterStatus(scope, category, tags) {
        const menu = scope.querySelector(".combined-filters");
        const summary = menu?.querySelector("[data-filter-summary]");
        if (!summary) return;
        const parts = [category, tags].filter((text) => text && text !== "All");
        const text = parts.length ? parts.join(" · ") : "All";
        summary.textContent = text;
        summary.title = text;
        summary.dataset.idle = String(text === "All");
        const panel = menu.querySelector(".filter-sheet");
        if (panel) {
            panel.dataset.fullStatus = text;
            panel.dataset.fullStatusIdle = String(text === "All");
        }
    }

    // Counts disappear on narrow screens, so keep them in the chips' accessible names.
    function labelFilterCounts(scope) {
        scope.querySelectorAll(".filter-menu button[data-group]").forEach((button) => {
            const count = button.querySelector(".count")?.textContent;
            if (count) button.setAttribute("aria-label", `${buttonLabel(button)} (${count} items)`);
        });
    }

    function labelCategoryShortcuts(scope) {
        scope.querySelectorAll(".filter-menu .category-chips button[data-group]").forEach((button, index) => {
            if (index > 4) return;
            button.dataset.shortcut = String(index + 1);
            button.setAttribute("aria-keyshortcuts", String(index + 1));
        });
    }

    function setFilterCount(button, count, selected = false) {
        let span = button.querySelector(".count");
        if (!span) {
            span = document.createElement("span");
            span.className = "count";
            button.appendChild(span);
        }
        span.textContent = String(count);
        const shortcut = button.dataset.shortcut ? ` · Press ${button.dataset.shortcut}` : "";
        const fullLabel = `${buttonLabel(button)} (${count} ${count === 1 ? "item" : "items"})${shortcut}`;
        const stateLabel = selected ? `${fullLabel} · Selected` : fullLabel;
        button.setAttribute("aria-label", stateLabel);
        button.title = stateLabel;
        const id = button.dataset.tag || button.dataset.group;
        const deadEnd = count === 0 && !selected && !!id && !VIEW_IDS.has(id) && id !== "all";
        if (deadEnd) {
            const reason = `${fullLabel} · No projects match this filter`;
            button.setAttribute("aria-label", reason);
            button.title = reason;
            button.setAttribute("aria-disabled", "true");
        } else button.removeAttribute("aria-disabled");
    }

    // Category chips show their own size (under the active tags); tag chips keep the "what if added" count.
    function refreshFilterCounts(scope, items, state) {
        const { groups, groupsOf, tags, query } = state;
        const inScope = state.inScope || (() => true);
        const tagsOf = (item) => {
            try { return JSON.parse(item.dataset.tags || "[]"); } catch { return []; }
        };
        const withTags = (item, selected) => matchesAll(tagsOf(item), selected, TAG_MATCH);
        scope.querySelectorAll(".filter-menu button[data-group]").forEach((button) => {
            const id = button.dataset.group;
            // The view toggle is not a filter: it has no result count to refresh.
            if (VIEW_IDS.has(id)) return;
            // Categories widen the result, so a "what if" union would inflate the
            // other chips. Each chip must keep the real count of its own category.
            const count = items.filter((item) => inScope(item, [id]) && groupsOf(item).includes(id) && withTags(item, tags) && matchesSearch(item, query)).length;
            setFilterCount(button, count, groups.includes(id));
        });
        scope.querySelectorAll(".filter-menu button[data-tag]").forEach((button) => {
            const tag = button.dataset.tag;
            const chosen = tags.includes(tag);
            const effective = chosen ? tags : [...tags, tag];
            const count = items.filter((item) => inScope(item, groups) && matchesAll(groupsOf(item), groups, GROUP_MATCH) && withTags(item, effective) && matchesSearch(item, query)).length;
            setFilterCount(button, count, chosen);
        });
    }

    // Announce the result quietly after a filter changes the shelf.
    function announceFilters(scope, message) {
        // The visible search note is already a polite live region: while typing,
        // this hidden one would make screen readers read the change twice.
        if (document.activeElement?.classList.contains("filter-search")) return;
        let live = scope.querySelector("[data-filter-live]");
        if (!live) {
            live = document.createElement("p");
            live.className = "visually-hidden";
            live.dataset.filterLive = "";
            live.setAttribute("aria-live", "polite");
            scope.querySelector(".filter-bar")?.after(live);
            if (!live.parentNode) scope.appendChild(live);
        }
        if (live.textContent !== message) live.textContent = message;
    }

    // Always-visible counterpart of the live region: "3 of 19".
    function ensureFilterResult(scope) {
        let result = scope.querySelector(".filter-bar .filter-result");
        if (!result) {
            result = document.createElement("span");
            result.className = "filter-result";
            result.setAttribute("aria-hidden", "true");
            scope.querySelector(".filter-bar .filter-controls")?.appendChild(result);
        }
        const bar = result.closest(".filter-bar");
        if (bar && !bar.querySelector(".filter-jump")) {
            const jump = document.createElement("button");
            jump.type = "button";
            jump.className = "button small ghost filter-jump";
            jump.hidden = true;
            jump.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v14m0 0-5-5m5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Results</span>`;
            jump.setAttribute("aria-keyshortcuts", "J");
            jump.title = "Skip to the first result (J)";
            jump.setAttribute("aria-label", "Skip to the first result (J)");
            jump.addEventListener("click", () => {
                const main = bar.closest("main:not([hidden])") || bar.closest("main");
                const target = [...(main?.querySelectorAll("[data-item], .card") || [])]
                    .find((el) => !el.closest("[hidden]") && el.getClientRects().length);
                if (!target) return;
                target.setAttribute("tabindex", "-1");
                target.scrollIntoView({ behavior: "smooth", block: "start" });
                target.focus({ preventScroll: true });
            });
            bar.querySelector(".filter-controls")?.appendChild(jump);
        }
        return result;
    }

    // The mobile bottom sheet needs an explicit way out after several picks.
    // The count is refreshed by updateFilterFeedback on every filter pass.
    function ensureSheetApply(scope) {
        // One footer per sheet: the fieldsets live inside it, so selecting them
        // too used to add duplicate "View results" rows on narrow screens.
        scope.querySelectorAll(".filter-menu > .filter-sheet").forEach((panel) => {
            if (panel.querySelector(".sheet-footer")) return;
            const footer = document.createElement("div");
            footer.className = "sheet-footer";
            footer.innerHTML = `<button type="button" class="button small sheet-apply"><span class="sheet-apply-count">View results</span></button>`;
            const button = footer.querySelector("button");
            button.title = "Close filters and view the results";
            button.setAttribute("aria-label", button.title);
            button.addEventListener("click", () => {
                const menu = panel.closest(".filter-menu");
                if (menu) menu.open = false;
            });
            panel.appendChild(footer);
        });
    }

    function ensureFilterClear(scope) {
        let button = scope.querySelector(".filter-bar .filter-clear");
        if (!button) {
            button = document.createElement("button");
            button.type = "button";
            button.className = "button small ghost filter-clear";
            button.innerHTML = `<span class="filter-clear-label">Clear</span>`;
            button.title = "Clear all filters and search";
            button.setAttribute("aria-label", "Clear all filters and search");
            button.hidden = true;
            scope.querySelector(".filter-bar .filter-controls")?.appendChild(button);
        }
        button.dataset.reset = "";
        return button;
    }

    function updateFilterFeedback(result, clear, shown, total, filtered, sort = "alpha") {
        const order = sort === "alpha" ? "" : ORDER_STATES.find((entry) => entry.id === sort)?.label || "";
        if (result) {
            result.textContent = `${shown} of ${total}${order ? ` · ${order}` : ""}`;
            result.title = `Showing ${shown} of ${total} projects${order ? `, ${order} first` : ""}`;
            result.hidden = false;
        }
        if (clear) clear.hidden = !filtered;
        const bar = result?.closest(".filter-bar");
        const jump = bar?.querySelector(".filter-jump");
        if (jump) {
            jump.hidden = shown === 0 || !filtered;
            jump.title = `Skip to the first of ${shown} result${shown === 1 ? "" : "s"} (J)`;
        }
        const label = `View ${shown} result${shown === 1 ? "" : "s"}`;
        bar?.querySelectorAll(".sheet-apply-count").forEach((el) => { el.textContent = label; });
    }

    function showFilterToast(message, action) {
        document.querySelector(".filter-toast")?.remove();
        const toast = document.createElement(action ? "div" : "p");
        toast.className = "filter-toast";
        if (action) {
            toast.classList.add("has-action");
            const text = document.createElement("span");
            text.className = "filter-toast-text";
            text.setAttribute("role", "status");
            text.textContent = message;
            const button = document.createElement("button");
            button.type = "button";
            button.className = "filter-toast-action";
            button.textContent = "Remove";
            button.setAttribute("aria-label", "Remove carried tags");
            button.addEventListener("click", () => {
                action();
                toast.remove();
            });
            toast.append(text, button);
        } else {
            toast.setAttribute("role", "status");
            toast.textContent = message;
        }
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), action ? 8000 : 4000);
    }

    function syncSearchHistory(panel, page) {
        const list = panel.querySelector(".filter-search-history");
        if (!list) return;
        const main = panel.closest("main") || document;
        const values = new Set(readSearchHistory(page));
        // Tags and years are real searchable fields, so offer them as typed hits.
        main.querySelectorAll(".filters button[data-tag], .filters button[data-group]").forEach((button) => {
            const label = button.dataset.tag ? tagLabel(button.dataset.tag) : buttonLabel(button);
            if (label && label !== "All") values.add(label.trim());
        });
        main.querySelectorAll("[data-year]").forEach((item) => {
            (item.dataset.year.match(/(?:19|20)\d{2}/g) || []).forEach((year) => values.add(year));
        });
        const terms = [...values].filter((term) => term && term.length >= 2).slice(0, 24);
        list.replaceChildren(...terms.map((term) => {
            const option = document.createElement("option");
            option.value = term;
            option.label = values.has(term) && readSearchHistory(page).includes(term) ? "Recent search" : "Suggestion";
            return option;
        }));
    }
    function rememberSearch(panel, value) {
        const term = String(value || "").trim();
        if (term.length < 2) return;
        const page = filterPageKey(panel.closest("main") || document);
        const saved = [term, ...readSearchHistory(page).filter((item) => fold(item) !== fold(term))]
            .slice(0, SEARCH_HISTORY_LIMIT);
        writeSearchHistory(page, saved);
        syncSearchHistory(panel, page);
    }
    function ensureFilterSearch(panel) {
        if (!panel || panel.querySelector(".filter-search")) return;
        const wrap = document.createElement("div");
        wrap.className = "filter-search-wrap";
        wrap.innerHTML = `<label class="filter-search-field"><span class="visually-hidden">Find projects or filters</span><input class="filter-search" type="search" maxlength="80" placeholder="Find projects or filters" title="Find projects or filters (/)" aria-keyshortcuts="/" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label><button type="button" class="filter-search-clear" aria-label="Clear search" aria-keyshortcuts="Escape" title="Clear search (Esc)" hidden>×</button>`;
        panel.prepend(wrap);
        const input = wrap.querySelector("input");
        const clear = wrap.querySelector(".filter-search-clear");
        const page = filterPageKey(panel.closest("main") || document);
        const list = document.createElement("datalist");
        list.className = "filter-search-history";
        list.id = `filter-search-history-${page}`;
        input.setAttribute("list", list.id);
        wrap.appendChild(list);
        syncSearchHistory(panel, page);
        input.addEventListener("focus", () => syncSearchHistory(panel, page));
        const syncClear = () => { clear.hidden = !input.value; };
        input.dataset.historyQuery = input.value;
        syncClear();
        let historyPending = false;
        let historyTimer = 0;
        input.addEventListener("input", (event) => {
            if (!historyPending) {
                panel.closest("main")?.dispatchEvent(new CustomEvent("filtersearchbeforechange", {
                    detail: { query: (input.dataset.historyQuery || "").trim() }
                }));
                historyPending = true;
            }
            clearTimeout(historyTimer);
            historyTimer = setTimeout(() => {
                historyPending = false;
                rememberSearch(panel, input.value);
            }, 700);
            input.dataset.historyQuery = event.target.value;
            syncClear();
            applyFilterSearch(panel, event.target.value);
            panel.closest("main")?.dispatchEvent(new CustomEvent("filtersearchchange"));
        });
        input.addEventListener("change", flushFilterState);
        input.addEventListener("blur", flushFilterState);
        clear.addEventListener("click", () => {
            clearTimeout(historyTimer);
            historyPending = false;
            panel.closest("main")?.dispatchEvent(new CustomEvent("filtersearchbeforechange", {
                detail: { query: (input.dataset.historyQuery || "").trim() }
            }));
            setFilterSearch(panel, "", { notify: true });
            input.focus({ preventScroll: true });
        });
        input.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && input.value) {
                event.preventDefault();
                event.stopPropagation();
                clearTimeout(historyTimer);
                historyPending = false;
                panel.closest("main")?.dispatchEvent(new CustomEvent("filtersearchbeforechange", {
                    detail: { query: input.value.trim() }
                }));
                setFilterSearch(panel, "", { notify: true });
                return;
            }
            const typed = event.target.value.trim();
            if (event.key !== "Enter" || !typed) return;
            rememberSearch(panel, typed);
            const candidates = [...panel.querySelectorAll("button[data-group], button[data-tag]")].filter((button) => {
                const id = button.dataset.group;
                return id !== "all" && id !== "grouped" && !button.hidden && button.getClientRects().length
                    && button.getAttribute("aria-disabled") !== "true";
            });
            // "js", "js[av]" and "JavaScript" all land on the same chip: Enter uses
            // the same alias expansion as the search itself.
            const wanted = searchTerms(typed);
            const canonical = wanted[wanted.length - 1];
            const exact = candidates.find((button) => normaliseSearchTerm(buttonLabel(button)) === canonical)
                || candidates.find((button) => normaliseSearchTerm(buttonLabel(button)) === normaliseSearchTerm(typed));
            const target = exact || (candidates.length === 1 ? candidates[0] : null);
            if (!target) {
                event.preventDefault();
                // A unique project match is a useful destination even without a chip.
                const scope = panel.closest("main");
                const projects = [...(scope?.querySelectorAll(".card[data-project], .game[data-project], .audio-card") || [])]
                    .filter((el) => !el.hidden && !el.closest("[hidden]") && matchesSearch(el, typed));
                if (projects.length === 1) {
                    const id = projects[0].dataset.project || projects[0].querySelector("[data-project]")?.dataset.project;
                    if (id && openItemById(id)) return;
                }
                const note = panel.querySelector(".filter-search-empty");
                if (note) {
                    if (projects.length > 1) note.textContent = `${projects.length} projects match “${typed}”. Refine the search or pick a filter.`;
                    else if (candidates.length) note.textContent = `${candidates.length} filters match “${typed}”. Refine the search or pick one.`;
                }
                return;
            }
            event.preventDefault();
            // Moving focus to the applied chip lets the result be announced once.
            target.focus({ preventScroll: true });
            target.click();
        });
        panel.addEventListener("click", (event) => {
            const toggle = event.target.closest(".tag-group-more");
            if (!toggle || !panel.contains(toggle)) return;
            toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
            syncTagExpansion(panel, (panel.dataset.selectedTags || "").split(",").filter(Boolean));
            panel.closest("main")?.dispatchEvent(new CustomEvent("filtersearchchange"));
        });
    }
    function searchValue(panel) {
        return (panel?.querySelector(".filter-search")?.value || "").trim();
    }
    function setFilterSearch(panel, value, { notify = true } = {}) {
        const input = panel?.querySelector(".filter-search");
        if (!input) return;
        input.value = value;
        input.dataset.historyQuery = value;
        const clear = panel.querySelector(".filter-search-clear");
        if (clear) clear.hidden = !value;
        applyFilterSearch(panel, value);
        if (notify) panel.closest("main")?.dispatchEvent(new CustomEvent("filtersearchchange"));
    }
    function applyFilterSearch(panel, query) {
        if (!panel) return;
        const term = String(query || "").trim();
        const q = normaliseSearchTerm(term);
        const groups = [...panel.querySelectorAll(".tag-group")];
        const chips = [...panel.querySelectorAll("button[data-group], button[data-tag]")];
        const rememberExpansion = !!q && !panel.dataset.searchQuery;
        const restoreExpansion = !q && !!panel.dataset.searchQuery;
        // Order is visual only: sorting, restoring and reloading can never move a
        // match back to the right, and no temporary marker is left in the DOM.
        chips.forEach((chip) => { chip.style.order = ""; chip.classList.remove("is-search-match"); });
        groups.forEach((group) => { group.style.order = ""; });
        groups.forEach((group, index) => {
            if (group.dataset.filterIndex === undefined) group.dataset.filterIndex = String(index);
            const toggle = group.querySelector(".tag-group-more");
            if (rememberExpansion && toggle) toggle.dataset.preSearchExpanded = String(toggle.getAttribute("aria-expanded") === "true");
            const expanded = toggle?.getAttribute("aria-expanded") === "true";
            const options = [...group.querySelectorAll("button[data-tag]")];
            // A page can take tags out of its panel (data-out-of-scope): the
            // "Show more" limit then counts only the tags still on offer.
            const offered = options.filter((chip) => chip.dataset.outOfScope === undefined);
            const rankOf = (chip) => offered.indexOf(chip);
            options.forEach((chip, i) => {
                if (chip.dataset.tagIndex === undefined) chip.dataset.tagIndex = String(i);
                const matches = !q || matchesSearchTerms(buttonLabel(chip), q);
                const extra = rankOf(chip) >= TAG_VISIBLE_LIMIT;
                chip.hidden = rankOf(chip) < 0 || !matches || (extra && !expanded && !q);
                if (q && matches) {
                    chip.style.order = "-1";
                    chip.classList.add("is-search-match");
                }
            });
            const matching = options.filter((chip) => !chip.hidden);
            group.hidden = !offered.length || (!!q && !matching.length);
            if (q && matching.length) group.style.order = "-1";
            if (toggle) {
                const extra = offered.filter((chip) => rankOf(chip) >= TAG_VISIBLE_LIMIT).length;
                const name = group.querySelector(".tag-group-title")?.textContent.trim() || "this group";
                toggle.hidden = !!q || !extra;
                toggle.textContent = expanded ? "Show less" : `Show ${extra} more`;
                toggle.title = expanded ? `Hide the extra tags in ${name}` : `Show the remaining tags in ${name}`;
                toggle.setAttribute("aria-expanded", String(expanded));
            }
        });
        if (restoreExpansion) {
            const selected = new Set((panel.dataset.selectedTags || "").split(",").filter(Boolean));
            groups.forEach((group) => {
                const toggle = group.querySelector(".tag-group-more");
                if (!toggle || toggle.dataset.preSearchExpanded === undefined) return;
                const needed = [...group.querySelectorAll("button[data-tag]")].some((chip) =>
                    selected.has(chip.dataset.tag) && Number(chip.dataset.tagIndex || 0) >= TAG_VISIBLE_LIMIT);
                toggle.setAttribute("aria-expanded", String(needed || toggle.dataset.preSearchExpanded === "true"));
                delete toggle.dataset.preSearchExpanded;
            });
        }
        panel.querySelectorAll(".category-chips").forEach((box) => {
            [...box.querySelectorAll("button[data-group]")].forEach((chip, index) => {
                if (chip.dataset.filterIndex === undefined) chip.dataset.filterIndex = String(index);
                const matches = !q || matchesSearchTerms(buttonLabel(chip), q);
                chip.hidden = !matches;
                if (q && matches) {
                    chip.style.order = "-1";
                    chip.classList.add("is-search-match");
                }
            });
        });
        chips.forEach((chip) => {
            if (chip.closest(".tag-group") || chip.closest(".category-chips")) return;
            const matches = !q || matchesSearchTerms(buttonLabel(chip), q);
            chip.hidden = !matches;
            if (q && matches) {
                chip.style.order = "-1";
                chip.classList.add("is-search-match");
            }
        });
        panel.querySelectorAll(".category-view").forEach((row) => {
            row.hidden = !!q && !row.querySelector("button:not([hidden])");
        });
        chips.forEach((chip) => highlightFilterLabel(chip, term));
        let note = panel.querySelector(".filter-search-empty");
        if (!note) {
            note = document.createElement("p");
            note.className = "filter-search-empty";
            note.textContent = "No filters match.";
            const search = panel.querySelector(":scope > .filter-search-wrap");
            panel.insertBefore(note, search?.nextSibling || panel.firstChild);
        }
        note.setAttribute("aria-live", "polite");
        const shown = chips.filter((chip) => !chip.hidden).length;
        const projects = Number(panel.dataset.projectMatches || 0);
        if (shown) {
            const result = projects
                ? ` · ${projects} ${projects === 1 ? "project" : "projects"}`
                : "";
            const hint = shown === 1 ? " Press Enter to apply it."
                : projects === 1 ? " Press Enter to open it." : "";
            note.textContent = `${shown} ${shown === 1 ? "filter matches" : "filters match"} “${term}”${result}.${hint}`;
        } else if (projects) {
            const verb = projects === 1 ? "does" : "do";
            note.textContent = `No filters match “${term}”, but ${projects} ${projects === 1 ? "project" : "projects"} ${verb}.`;
        }
        else note.textContent = `No filters match “${term}”.`;
        note.hidden = !q;
        panel.dataset.searchQuery = q;
    }
    function syncTagExpansion(panel, selectedTags = []) {
        if (!panel) return;
        const selected = new Set(selectedTags);
        panel.dataset.selectedTags = [...selected].join(",");
        panel.querySelectorAll(".tag-group").forEach((group) => {
            const chosen = [...group.querySelectorAll("button[data-tag]")].filter((chip) => selected.has(chip.dataset.tag)).length;
            const badge = group.querySelector(".tag-group-selected");
            if (badge) {
                badge.textContent = chosen ? ` · ${chosen} selected` : "";
                badge.hidden = !chosen;
            }
            const toggle = group.querySelector(".tag-group-more");
            if (!toggle) return;
            const pinned = [...group.querySelectorAll("button[data-tag]")].some((chip) =>
                selected.has(chip.dataset.tag) && Number(chip.dataset.tagIndex || 0) >= TAG_VISIBLE_LIMIT);
            if (pinned) toggle.setAttribute("aria-expanded", "true");
        });
        applyFilterSearch(panel, panel.querySelector(".filter-search")?.value || "");
    }

    return {
        buttonLabel,
        highlightFilterLabel,
        setFilterStatus,
        setCombinedFilterStatus,
        labelFilterCounts,
        labelCategoryShortcuts,
        setFilterCount,
        refreshFilterCounts,
        announceFilters,
        ensureFilterResult,
        ensureSheetApply,
        ensureFilterClear,
        updateFilterFeedback,
        sharedPageNames,
        showFilterToast,
        syncSearchHistory,
        rememberSearch,
        ensureFilterSearch,
        searchValue,
        setFilterSearch,
        applyFilterSearch,
        syncTagExpansion
    };
}
