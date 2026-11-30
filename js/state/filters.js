// Filter state: URL params on http(s), session storage on file://, plus the
// small per-page preferences and undo/search histories. No DOM rendering here.

export const FILTER_PARAMS = ["view", "prev", "groups", "tags", "sort", "group", "q", "more"];

export function filterPageKey(scope) {
    if (scope.querySelector("[data-code]")) return "code";
    if (scope.querySelector("[data-games]")) return "games";
    if (scope.querySelector("[data-audio]")) return "music";
    if (scope.querySelector("[data-group-filter]")) return "art";
    return document.documentElement.dataset.page || "home";
}

// The same state is written to the address on http(s) and to the file:// hash
// when a link is copied. Keeping the serializer here avoids two definitions.
function filterParamsFromState(state, base = new URLSearchParams()) {
    const params = new URLSearchParams(base);
    FILTER_PARAMS.forEach((name) => params.delete(name));
    if (state?.view && state.view !== "all") params.set("view", state.view);
    if (state?.prev && state.prev !== "all") params.set("prev", state.prev);
    if (state?.groups?.length) params.set("groups", state.groups.join(","));
    if (state?.tags?.length) params.set("tags", state.tags.join(","));
    if (state?.sort && state.sort !== "alpha") params.set("sort", state.sort);
    if (state?.query) params.set("q", state.query);
    if (state?.more?.length) params.set("more", state.more.join(","));
    return params;
}

export function createFilterStore({ VIEW_IDS, normaliseOrder, tagLabel, orderStatesFor }) {
const onlyModeKey = (page) => `site-only:${page}`;
function readOnlyMode(page) {
    try { return sessionStorage.getItem(onlyModeKey(page)) === "true"; } catch { return false; }
}
function writeOnlyMode(page, on) {
    try { sessionStorage.setItem(onlyModeKey(page), String(on)); } catch { /* private mode */ }
}
const compactKey = (page) => `site-compact:${page}`;
function readCompact(page) {
    try { return sessionStorage.getItem(compactKey(page)) === "true"; } catch { return false; }
}
function writeCompact(page, on) {
    try { sessionStorage.setItem(compactKey(page), String(on)); } catch { /* private mode */ }
}
const listKey = (page) => `site-list:${page}`;
function readList(page) {
    try { return sessionStorage.getItem(listKey(page)) === "true"; } catch { return false; }
}
function writeList(page, on) {
    try { sessionStorage.setItem(listKey(page), String(on)); } catch { /* private mode */ }
}
const UNDO_LIMIT = 20;
const undoStorageKey = (page) => `site-undo:${page}`;
function readUndoHistory(page) {
    try {
        const parsed = JSON.parse(sessionStorage.getItem(undoStorageKey(page)) || "[]");
        return Array.isArray(parsed) ? parsed.slice(-UNDO_LIMIT) : [];
    } catch { return []; }
}
function writeUndoHistory(page, history) {
    try {
        sessionStorage.setItem(undoStorageKey(page), JSON.stringify(history.slice(-UNDO_LIMIT)));
    } catch { /* private mode */ }
}

function rawFromParams(params) {
    const legacy = params.get("group") || "";
    return {
        view: params.get("view") || (VIEW_IDS.has(legacy) ? legacy : ""),
        prev: params.get("prev") || "",
        groups: params.get("groups") ? params.get("groups").split(",").filter(Boolean) : (legacy && !VIEW_IDS.has(legacy) ? [legacy] : []),
        tags: params.get("tags") ? params.get("tags").split(",").filter(Boolean) : [],
        sort: params.get("sort") || "",
        query: params.get("q") || "",
        more: params.get("more") || ""
    };
}
function readFilterState(scope) {
    const key = filterPageKey(scope);
    let raw = null;
    if (location.protocol === "file:") {
        // A copied file:// link carries the filters inside the route hash.
        // Once read, the store rewrites that hash with the latest state.
        const shared = routeHashParts();
        if (shared.rawQuery && (!shared.route || pageKeyFromRoute(shared.route) === key)) {
            const params = new URLSearchParams(shared.rawQuery);
            if (FILTER_PARAMS.some((name) => params.has(name))) raw = rawFromParams(params);
        }
        if (!raw) {
            try { raw = JSON.parse(sessionStorage.getItem(`site-filters:${key}`) || "null"); } catch { raw = null; }
        }
    } else if (key === document.documentElement.dataset.page) {
        const params = new URLSearchParams(location.search);
        if (FILTER_PARAMS.some((name) => params.has(name))) raw = rawFromParams(params);
    }
    if (!raw) return null;
    const validGroups = [...scope.querySelectorAll(".filter-menu button[data-group]")].map((b) => b.dataset.group).filter((id) => !VIEW_IDS.has(id) && id !== "all");
    const validTags = [...scope.querySelectorAll(".filter-menu button[data-tag]")].map((b) => b.dataset.tag);
    // Older links stored one group in "group"; the old tag mode is dropped on write.
    const legacyGroup = raw.group || "";
    return {
        view: VIEW_IDS.has(raw.view) ? raw.view : (VIEW_IDS.has(legacyGroup) ? legacyGroup : "all"),
        prev: VIEW_IDS.has(raw.prev) ? raw.prev : "all",
        groups: [...new Set((raw.groups || (legacyGroup && !VIEW_IDS.has(legacyGroup) ? [legacyGroup] : [])).filter((id) => validGroups.includes(id)))],
        tags: [...new Set((raw.tags || []).filter((tag) => tag !== "all" && validTags.includes(tag)))],
        sort: normaliseOrder(raw.sort, scope),
        query: String(raw.query || "").slice(0, 80),
        more: Array.isArray(raw.more) ? raw.more : String(raw.more || "").split(",").filter(Boolean)
    };
}
function hasCarriedFilters(state) {
    return !!state && (!!state.query || state.tags.length > 0 || state.groups.length > 0 || state.more.length > 0);
}

// file:// routes live in the hash: #/games/?q=unity#z-battle-yard. The last
// '#' is a card anchor and must survive every filter/URL rewrite.
function routeHashParts(url = new URL(location.href)) {
    if (!url.hash.startsWith("#/")) return { route: "", rawQuery: "", anchor: "" };
    const raw = url.hash.slice(2);
    const hashAt = raw.indexOf("#");
    const beforeAnchor = hashAt < 0 ? raw : raw.slice(0, hashAt);
    const anchor = hashAt < 0 ? "" : raw.slice(hashAt + 1);
    const queryAt = beforeAnchor.indexOf("?");
    return {
        route: queryAt < 0 ? beforeAnchor : beforeAnchor.slice(0, queryAt),
        rawQuery: queryAt < 0 ? "" : beforeAnchor.slice(queryAt + 1),
        anchor
    };
}
function setRouteHash(url, { route, rawQuery = "", anchor = "" }) {
    url.hash = `#/${route}${rawQuery ? `?${rawQuery}` : ""}${anchor ? `#${anchor}` : ""}`;
}
const ROUTE_PAGE_KEYS = new Set(["home", "games", "code", "art", "music", "contact", "share"]);
function pageKeyFromRoute(route = "") {
    const clean = String(route).replace(/^#?\/?/, "").replace(/\/+$/, "").replace(/index\.html$/, "").replace(/\/+$/, "");
    return ROUTE_PAGE_KEYS.has(clean) ? clean : clean || "home";
}
function hashRouteForPage(key) {
    return key && key !== "home" ? `${key}/` : "";
}

// Links from the old UI can still carry mode/gmode. They no longer mean
// anything, so drop them instead of rewriting them into every new URL.
const LEGACY_FILTER_PARAMS = ["mode", "gmode"];
function stripLegacyFilterParams(url) {
    let changed = false;
    LEGACY_FILTER_PARAMS.forEach((name) => {
        if (url.searchParams.delete(name)) changed = true;
    });
    if (url.protocol === "file:" && url.hash.startsWith("#/")) {
        const { route, rawQuery, anchor } = routeHashParts(url);
        if (rawQuery) {
            const params = new URLSearchParams(rawQuery);
            LEGACY_FILTER_PARAMS.forEach((name) => {
                if (params.delete(name)) changed = true;
            });
            if (changed) setRouteHash(url, { route, rawQuery: params.toString(), anchor });
        }
    }
    return changed;
}

let filterStateTimer = 0;
const pendingFilterStates = new Map();
function applyFilterStateWrite(scope, state) {
    const key = filterPageKey(scope);
    const params = filterParamsFromState(state);
    if (location.protocol === "file:") {
        try { sessionStorage.setItem(`site-filters:${key}`, JSON.stringify(state)); } catch { /* private mode */ }
        const url = new URL(location.href);
        let changed = stripLegacyFilterParams(url);
        if (url.hash.startsWith("#/")) {
            const parts = routeHashParts(url);
            // Only the visible route owns the hash; cached pages keep theirs.
            if (pageKeyFromRoute(parts.route) === key) {
                const next = filterParamsFromState(state, new URLSearchParams(parts.rawQuery)).toString();
                if (next !== parts.rawQuery) {
                    setRouteHash(url, { ...parts, rawQuery: next });
                    changed = true;
                }
            }
        }
        if (changed) history.replaceState(history.state, "", url.pathname + url.search + url.hash);
        return;
    }
    if (key !== document.documentElement.dataset.page) return;
    const url = new URL(location.href);
    stripLegacyFilterParams(url);
    FILTER_PARAMS.forEach((name) => url.searchParams.delete(name));
    params.forEach((value, name) => url.searchParams.set(name, value));
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
}
// Typing must not rewrite the address on every keystroke; the latest state is
// flushed shortly after, and immediately when the page is left or shared.
function flushFilterState() {
    clearTimeout(filterStateTimer);
    filterStateTimer = 0;
    if (!pendingFilterStates.size) return;
    const pending = [...pendingFilterStates.values()];
    pendingFilterStates.clear();
    // Every cached page keeps its own state on file://; on http(s) only the
    // visible page's entry reaches the address (see applyFilterStateWrite).
    pending.forEach(({ scope, state }) => applyFilterStateWrite(scope, state));
}
const latestFilterStates = new Map();
function writeFilterState(scope, state) {
    const key = filterPageKey(scope);
    latestFilterStates.set(key, state);
    pendingFilterStates.set(key, { scope, state });
    clearTimeout(filterStateTimer);
    filterStateTimer = setTimeout(flushFilterState, 120);
}
function currentFilterState(scope) {
    const key = filterPageKey(scope);
    return latestFilterStates.get(key) || readFilterState(scope);
}
window.addEventListener("pagehide", flushFilterState);
window.addEventListener("routechange", flushFilterState);
document.addEventListener("visibilitychange", () => {
    if (document.hidden) flushFilterState();
});

// Recently used combinations come from the existing per-page undo history, so
// nothing new is written to the URL or to storage.
const EMPTY_FILTER_SIGNATURE = JSON.stringify({ view: "all", groups: [], tags: [], query: "", sort: "alpha" });
const filterSignature = (state) => JSON.stringify({
    view: state.view || "all",
    groups: [...(state.groups || [])],
    tags: [...(state.tags || [])],
    query: String(state.query || "").trim(),
    sort: state.sort || "alpha"
});
function recentChoicesFor(current, history, groupLabel, scope) {
    const currentSignature = filterSignature(current);
    const seen = new Set();
    return [current, ...[...history].reverse()].map((state) => ({ state, signature: filterSignature(state) }))
        .filter(({ state, signature }) => {
            if (signature === EMPTY_FILTER_SIGNATURE || seen.has(signature)) return false;
            seen.add(signature);
            return true;
        })
        .slice(0, 4)
        .map(({ state, signature }) => {
            const parts = [];
            if (state.view === "grouped") parts.push("Grouped");
            else if (state.view === "toolbox") parts.push("Toolbox");
            if (state.groups?.length) parts.push(state.groups.map(groupLabel).join(", "));
            if (state.tags?.length) parts.push(state.tags.map(tagLabel).join(", "));
            if (state.query) parts.push(`“${state.query}”`);
            if (state.sort && state.sort !== "alpha") {
                parts.push(orderStatesFor(scope).find((entry) => entry.id === state.sort)?.label || state.sort);
            }
            return { state, signature, label: parts.join(" · ") || "All", current: signature === currentSignature };
        });
}

// Tag choices follow you across the four filter pages.
const SHARED_FILTER_KEY = "site-filters:shared";
function readSharedTags() {
    try { return JSON.parse(localStorage.getItem(SHARED_FILTER_KEY) || "null"); } catch { return null; }
}
function writeSharedTags(tags, from) {
    try {
        if (tags.length) localStorage.setItem(SHARED_FILTER_KEY, JSON.stringify({ tags, from }));
        else localStorage.removeItem(SHARED_FILTER_KEY);
    } catch { /* private mode */ }
}

const SEARCH_HISTORY_LIMIT = 6;
const searchHistoryKey = (page) => `site-search-history:${page}`;
function readSearchHistory(page) {
    try {
        const items = JSON.parse(sessionStorage.getItem(searchHistoryKey(page)) || "[]");
        return Array.isArray(items) ? items.filter((item) => typeof item === "string" && item.trim()).slice(0, SEARCH_HISTORY_LIMIT) : [];
    } catch { return []; }
}
function writeSearchHistory(page, saved) {
    try { sessionStorage.setItem(searchHistoryKey(page), JSON.stringify(saved.slice(0, SEARCH_HISTORY_LIMIT))); } catch { /* private mode */ }
}

return {
    readOnlyMode, writeOnlyMode,
    readCompact, writeCompact,
    readList, writeList,
    readUndoHistory, writeUndoHistory, UNDO_LIMIT,
    readFilterState, hasCarriedFilters, currentFilterState,
    routeHashParts, setRouteHash, pageKeyFromRoute, hashRouteForPage,
    filterParamsFromState,
    flushFilterState, writeFilterState,
    filterSignature, recentChoicesFor,
    readSharedTags, writeSharedTags,
    readSearchHistory, writeSearchHistory,
    SEARCH_HISTORY_LIMIT
};
}
