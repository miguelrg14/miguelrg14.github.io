// Renders the projects from data/projects.js and the README images from
// data/project-media.js, plays card previews on hover, filters the Code page
// and opens the Art lightbox and the project details dialog.

import { createCardRenderers } from "./ui/cards.js";
import { createFilterStore, filterPageKey } from "./state/filters.js";
import { createFilterUI } from "./ui/filters.js";
import { createFilterOrders, createFilterPanelTools } from "./ui/panel-tools.js";
import { createFilterGroups } from "./ui/filter-groups.js";
import { createFilterMenuInteractions } from "./ui/filter-menu.js";
import { createFilterSummary } from "./ui/filter-summary.js";
import { createGroupHeaderUI } from "./ui/group-heads.js";
import { createSiteSearch } from "./ui/site-search.js";
import { mergeAutoFeed } from "./data/auto-feed.js";
import { createThemeToggle } from "./ui/theme.js";
import { createClipboard } from "./ui/clipboard.js";
import { initContact } from "./ui/contact.js";
import { createHeroReel } from "./ui/hero-reel.js";
import { tagLabel, toolTags } from "./ui/tag-labels.js";
import { createCategoryBars } from "./ui/category-bar.js";
import { createStats } from "./ui/stats.js";
import { createTimeline } from "./ui/timeline.js";
import { createMasonry } from "./ui/masonry.js";
import { createAmbient } from "./ui/ambient.js";
import { createPlayStage } from "./ui/play-stage.js";
import { createNavMenu } from "./ui/nav-menu.js";
import { canWriteNfc, loadShareTools } from "./ui/share-loader.js";
// The share tools (QR, pictures, vCard, NFC) load on first use: see js/share.js.
const shareTools = () => loadShareTools(siteBase);

// Presentation-only factories have no injected dependencies. They are created
// here so the rest of main.js only orchestrates state and events.
const { groupIcons, groupIconFor, allHead, decorateGroupHeads, setGroupHeadCount } = createGroupHeaderUI();
const { keepFilterPanelInView, linkFilterMenus, wireFilterMenuDismiss } = createFilterMenuInteractions();

// Work found by tools/sync-feeds.js joins the hand-written lists first.
mergeAutoFeed();

// projectDialog is created further down; the getter reads it when copying.
const { copyText } = createClipboard(() => (projectDialog?.open ? projectDialog : null));

const root = document.documentElement.dataset.root || "";
// All generated URLs are absolute against the site root, so they keep working
// when the router swaps the visible page without reloading the document.
const siteBase = new URL(window.__siteBase || root || ".", location.href);

const siteHeader = document.querySelector(".site-header");
createNavMenu({ siteBase: window.__siteBase || location.href });

// A quiet back-to-top control, shown only after the reader has moved down.
const toTop = document.createElement("button");
toTop.type = "button";
toTop.className = "to-top";
toTop.setAttribute("aria-label", "Back to top");
toTop.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 4 12h5v8h6v-8h5z"/></svg>`;
document.body.appendChild(toTop);
// At the end of the page it moves up, so it never covers the footer links.
const footerBand = document.querySelector(".footer-band");
if (footerBand && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
        toTop.style.setProperty("--footer-lift", entry.isIntersecting ? `${-Math.round(entry.boundingClientRect.height)}px` : "0px");
    }).observe(footerBand);
}
toTop.addEventListener("click", () => window.scrollTo({
    top: 0,
    behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
}));

// Discoverable shortcuts: a small header button, plus "?" when not typing.
// Built here so the same control appears on every routed page without editing
// eight separate HTML files.
const helpButton = document.createElement("button");
helpButton.type = "button";
helpButton.className = "header-help";
helpButton.textContent = "?";
helpButton.title = "Keyboard shortcuts (?)";
helpButton.setAttribute("aria-label", "Keyboard shortcuts");
helpButton.setAttribute("aria-haspopup", "dialog");
helpButton.setAttribute("aria-keyshortcuts", "?");
document.querySelector(".bar-actions")?.prepend(helpButton);

createThemeToggle(document.querySelector(".bar-actions"));

// The static .skip link lives in every HTML page; make its target focusable.
document.getElementById("main")?.setAttribute("tabindex", "-1");

// Static external links (footer, about, fallback note) follow the same rule as
// cards and dialogs: a new tab, with the destination announced up front.
document.querySelectorAll('a[href^="http"]').forEach((link) => {
    // Links to this site written as full addresses (the menu's Share link) stay in the tab.
    if (link.target || link.origin === location.origin) return;
    const suffix = " (opens in a new tab)";
    const base = (link.title || link.textContent.trim() || "Link").replace(suffix, "");
    link.title = `${base}${suffix}`;
    const screenReaderLabel = link.querySelector(".visually-hidden");
    if (screenReaderLabel) screenReaderLabel.textContent = `${screenReaderLabel.textContent.trim().replace(suffix, "")}${suffix}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
});
// On the narrowest screens Contact becomes icon-only, so keep its name.
const headerContact = document.querySelector(".bar-actions .button.small");
if (headerContact && !headerContact.hasAttribute("aria-label")) headerContact.setAttribute("aria-label", "Contact");

const helpDialog = document.createElement("dialog");
helpDialog.className = "help-dialog";
helpDialog.setAttribute("aria-labelledby", "help-title");
helpDialog.innerHTML = `
    <div class="help-content">
        <div class="help-head">
            <h2 id="help-title">Keyboard shortcuts</h2>
            <button type="button" class="help-close" aria-label="Close help" title="Close help">×</button>
        </div>
        <dl class="help-list">
            <div><dt><kbd>←</kbd> / <kbd>→</kbd></dt><dd>Previous or next item in a project or image sheet</dd></div>
            <div><dt><kbd>Page Up</kbd> / <kbd>Page Down</kbd></dt><dd>Scroll the project details sheet when its side bar has focus</dd></div>
            <div><dt><kbd>Home</kbd> / <kbd>End</kbd></dt><dd>First or last filter option, or top or bottom of the details sheet</dd></div>
            <div><dt><kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>K</kbd></dt><dd>Search the whole site</dd></div>
            <div><dt><kbd>/</kbd></dt><dd>Search projects and filters on this page (the whole site where there are no filters)</dd></div>
            <div><dt><kbd>J</kbd></dt><dd>Skip to the first visible result</dd></div>
            <div><dt><kbd>1</kbd>–<kbd>5</kbd></dt><dd>Toggle one of the first five categories</dd></div>
            <div><dt><kbd>Enter</kbd></dt><dd>Apply the only matching filter, or open the only matching project</dd></div>
            <div><dt><kbd>C</kbd></dt><dd>Copy the link to the open project</dd></div>
            <div><dt>Media keys</dt><dd>Play, pause or skip tracks while the audio player is open</dd></div>
            <div><dt><kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Z</kbd></dt><dd>Undo the last filter change</dd></div>
            <div><dt><kbd>Esc</kbd></dt><dd>Clear the filter search, or close a sheet, the help or the small-screen menu</dd></div>
            <div><dt><kbd>?</kbd></dt><dd>Open this help</dd></div>
            <div><dt>Filters</dt><dd>Categories combine with OR; tags combine with AND</dd></div>
        </dl>
    </div>`;
document.body.appendChild(helpDialog);
// The shortcuts sheet covers the shelf: hold the carousel, but never undo a
// pause the reader chose before opening it.
let helpPausedAuto = false;
function showHelp() {
    if (helpDialog.open) return;
    helpPausedAuto = !!auto.box && !auto.paused;
    pauseAuto();
    helpDialog.showModal();
}
helpDialog.addEventListener("close", () => {
    if (helpPausedAuto && !document.hidden) resumeAuto();
    helpPausedAuto = false;
});
helpButton.addEventListener("click", showHelp);
helpDialog.querySelector(".help-close")?.addEventListener("click", () => helpDialog.close());
helpDialog.addEventListener("click", (event) => {
    if (event.target === helpDialog) helpDialog.close();
});
document.addEventListener("keydown", (event) => {
    if (event.key !== "?" || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest("input, textarea, [contenteditable], dialog[open]")) return;
    event.preventDefault();
    showHelp();
});
document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable], dialog[open]")) return;
    const menu = [...document.querySelectorAll(".filter-menu")].find((el) =>
        !el.closest("main[hidden]") && el.querySelector(".filter-search"));
    if (!menu) {
        // Pages without filters (Home, Contact, Share) search the whole site.
        event.preventDefault();
        siteSearch?.open();
        return;
    }
    event.preventDefault();
    menu.open = true;
    const search = menu.querySelector(".filter-search");
    search?.focus();
    search?.select();
});
document.addEventListener("keydown", (event) => {
    if (!/^[1-5]$/.test(event.key) || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (event.target instanceof Element && event.target.closest("input, textarea, [contenteditable], dialog[open]")) return;
    const main = document.querySelector("main:not([hidden])");
    const menu = main?.querySelector(".filter-menu.combined-filters");
    if (menu && !menu.open) menu.open = true;
    const chips = [...(main?.querySelectorAll(".filter-menu button[data-group]") || [])].filter((button) =>
        !VIEW_IDS.has(button.dataset.group) && !button.hidden && !button.closest("[hidden]"));
    const chip = chips.find((button) => button.dataset.shortcut === event.key) || chips[Number(event.key) - 1];
    if (!chip || chip.getAttribute("aria-disabled") === "true") return;
    event.preventDefault();
    chip.focus({ preventScroll: true });
    chip.click();
});

// Route changes swap <main> without a reload: move focus with the content and
// announce the new page, instead of leaving the reader on the old nav link.
const routeStatus = document.createElement("div");
routeStatus.className = "visually-hidden";
routeStatus.setAttribute("role", "status");
document.body.appendChild(routeStatus);
window.addEventListener("routechange", () => {
    const main = document.querySelector("main:not([hidden])");
    if (!main) return;
    const heading = main.querySelector("h1") || main;
    if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
    const title = heading === main ? document.title.split("|")[0].trim() : heading.textContent.trim();
    routeStatus.textContent = `${title} ready`;
    heading.focus({ preventScroll: true });
});

// Header shadow and the back-to-top button share one passive scroll pass.
const syncScrollUI = () => {
    siteHeader?.classList.toggle("is-scrolled", window.scrollY > 8);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const showTop = window.scrollY > Math.min(480, Math.max(80, max * 0.35));
    toTop.classList.toggle("is-visible", showTop);
    toTop.tabIndex = showTop ? 0 : -1;
    toTop.inert = !showTop;
    toTop.setAttribute("aria-hidden", String(!showTop));
    // Once the filter tray sticks under the header, give the shelf back its space.
    const bar = document.querySelector("main:not([hidden]) .filter-bar");
    const headerHeight = siteHeader?.getBoundingClientRect().height || 60;
    const compact = !!bar && bar.getBoundingClientRect().top <= headerHeight + 2;
    document.documentElement.classList.toggle("is-filter-scrolled", compact);
};
syncScrollUI();
window.addEventListener("scroll", syncScrollUI, { passive: true });
window.addEventListener("resize", syncScrollUI);
window.addEventListener("routechange", syncScrollUI);

const esc = (text) =>
    String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// Search ignores case and diacritics, so "musica" also finds "Música".
const fold = (text) => String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Search shorthand expands to the real tag in both the shelf and the chips.
// Separators are normalised, so "game dev", "game-dev" and "gamedev" all work,
// while "ai" still means the AI tag, not Illustrator.
const normaliseSearchTerm = (value) => fold(value).replace(/[^a-z0-9+#]+/g, " ").trim().replace(/\s+/g, " ");
const SEARCH_ALIASES = new Map([
    ["js", "javascript"], ["java script", "javascript"], ["ts", "typescript"],
    ["ps", "photoshop"], ["photo shop", "photoshop"], ["ae", "after effects"],
    ["csharp", "c#"], ["c sharp", "c#"], ["cpp", "c++"], ["c plus plus", "c++"],
    ["gamedev", "unity"], ["game dev", "unity"],
    ["webdev", "web"], ["web dev", "web"], ["frontend", "web"], ["front end", "web"],
    ["backend", "php"], ["back end", "php"], ["db", "mysql"], ["database", "mysql"],
    ["nodejs", "node"], ["node js", "node"], ["py", "python"]
].map(([key, value]) => [normaliseSearchTerm(key), normaliseSearchTerm(value)]));
function searchTerms(query) {
    const q = normaliseSearchTerm(query);
    if (!q) return [];
    const terms = new Set([q]);
    const alias = SEARCH_ALIASES.get(q);
    if (alias) terms.add(alias);
    return [...terms];
}
// A phrase or alias wins. Otherwise every word must hit somewhere in the text,
// so "unity zombies" finds a card whose tags read "zombies ... unity".
const searchQueryWords = (query) => normaliseSearchTerm(query).split(/\s+/).filter(Boolean);
const bestHit = (haystack, query) => searchTerms(query)
    .filter((term) => haystack.includes(term))
    .sort((a, b) => b.length - a.length)[0] || "";
function searchHitTerms(text, query, requireAll = false) {
    const haystack = normaliseSearchTerm(text);
    const phrase = bestHit(haystack, query);
    if (phrase) return [phrase];
    const words = searchQueryWords(query);
    if (words.length < 2) return [];
    const hits = words.map((word) => bestHit(haystack, word));
    if (requireAll && !hits.every(Boolean)) return [];
    return hits.filter(Boolean);
}
const matchesSearchTerms = (text, query) => searchHitTerms(text, query, true).length > 0;
// Marking is per element: a card can match "unity zombies" across two tags.
const matchesAnySearchTerm = (text, query) => searchHitTerms(text, query).length > 0;
// Highlight every word the card or chip contains, not just a contiguous phrase.
const searchHitTerm = (text, query) => searchHitTerms(text, query)[0] || "";
// Search collapses separators ("top-down" -> "top down"), so an index in the
// normalised string cannot be used on the original one. Keep a character map
// and translate the hit back before marking it up.
function normaliseWithMap(value) {
    const original = String(value ?? "");
    let text = "";
    const map = [];
    for (let i = 0; i < original.length; i++) {
        const c = fold(original[i]);
        if (/[a-z0-9+#]/.test(c)) {
            text += c;
            map.push(i);
        } else if (text && !text.endsWith(" ")) {
            text += " ";
            map.push(i);
        }
    }
    while (text.endsWith(" ")) {
        text = text.slice(0, -1);
        map.pop();
    }
    return { text, map };
}
function highlightRanges(base, term) {
    const { text, map } = normaliseWithMap(base);
    const ranges = [];
    for (const hit of searchHitTerms(base, term)) {
        const at = text.indexOf(hit);
        if (at < 0 || !map.length) continue;
        const last = Math.min(at + hit.length, text.length) - 1;
        if (last < at || map[last] === undefined) continue;
        ranges.push({ start: map[at], end: map[last] + 1 });
    }
    ranges.sort((a, b) => a.start - b.start);
    return ranges.filter((range, i) => i === 0 || range.start >= ranges[i - 1].end);
}
const highlightRange = (base, term) => highlightRanges(base, term)[0] || null;

// The whole grid fades in once on load: no per-card delay, no movement,
// and never again when a filter is clicked.
function enterCards(scope) {
    const containers = scope === document
        ? [...document.querySelectorAll("[data-featured], [data-code], [data-games], [data-audio], [data-group-filter]")]
        : [scope];
    containers.forEach((el) => {
        if (!el?.animate) return;
        el.dataset.fadeBound = "1";
        el.addEventListener("animationend", (event) => {
            if (event.target === el && event.animationName === "gridEnter") el.classList.remove("is-entering");
        });
        el.classList.add("is-entering");
    });
}

const asset = (path) => (/^https?:/.test(path) ? path : new URL(path, siteBase).href);
const thumbOf = (path) => (window.THUMBS && window.THUMBS[path.replace(/^\.\.\//, "")]) || null;
// Card pictures come in 640 and 960 px copies (tools/build-thumbs.js). srcset
// lists their widths and sizes says how wide a card is, so a phone or a 2x
// screen gets the 960 px copy and never the full original.
const fullImages = (() => {
    const reverse = new Map();
    Object.entries(window.THUMBS || {}).forEach(([full, thumb]) => {
        reverse.set(String(thumb).replace(/^\.\.\//, ""), full);
    });
    return reverse;
})();
const coverSrcSet = (path) => {
    if (!path || /^https?:/.test(path)) return "";
    const key = String(path).replace(/^\.\.\//, "");
    const full = fullImages.get(key) || key;
    const wide = window.THUMB_WIDE?.[full];
    if (!wide || full === key) return "";
    return ` srcset="${esc(asset(key))} 640w, ${esc(asset(wide))} 960w" sizes="${CARD_SIZES}"`;
};
// The featured game banner is wider: the 960 px copy, or the original on big screens.
const featuredSrcSet = (path) => {
    const wide = window.THUMB_WIDE?.[path];
    const width = window.IMAGE_WIDTH?.[path];
    return wide && width ? ` srcset="${esc(asset(wide))} 960w, ${esc(asset(path))} ${width}w" sizes="(max-width: 64rem) 92vw, 60vw"` : "";
};
// One column under 40rem, two up to 64rem, then three or four (about 300 px).
const CARD_SIZES = "(max-width: 40rem) 92vw, (max-width: 64rem) 46vw, 320px";
// Code shows two columns on phones (38-category-bar.css): half the width.
const CODE_CARD_SIZES = "(max-width: 64rem) 46vw, 320px";

// A track can open its own page and detail sheet from the player.
const itemPage = (item) => {
    const folder = item.isAudio || item.kind === "audio" ? "music"
        : item.kind === "game" ? "games"
        : item.kind === "art" ? "art" : "code";
    const url = new URL(`${folder}/index.html`, siteBase);
    if (item.id) url.searchParams.set("open", item.id);
    return url.href;
};

// Brand marks are reserved for official tech: languages, engines and programs.
// Everything else reads as a text label, so these glyphs are only a fallback
// for any future official tag that still lacks a brand symbol.
const TAG_ICONS = {
    unity: "unity", unreal: "unreal", blender: "blender",
    photoshop: "photoshop", illustrator: "illustrator", opengl: "opengl",
    "fl studio": "flstudio", plugins: "music",
    "c++": "cplusplus", "c#": "csharp", blueprints: "blueprints", net: "dotnet", web: "html5",
    html: "html5", css: "css3", javascript: "javascript", php: "php",
    mysql: "mysql", sqlite: "sqlite", python: "python", node: "nodejs",
    git: "git", github: "github",
    "first-person": "tag-crosshair", "wave shooter": "tag-waves",
    zombies: "tag-zombie", browser: "tag-browser", "3d": "tag-3d",
    "dungeon crawler": "tag-dungeon", "top-down": "tag-topdown",
    puzzle: "tag-puzzle", "boss fights": "tag-boss", horror: "tag-horror",
    casual: "tag-casual", mobile: "tag-mobile", climbing: "tag-climbing",
    "arcade shooter": "tag-target", "pixel art": "tag-pixel", "2d": "tag-2d",
    "procedural mesh": "tag-mesh", simulation: "tag-simulation",
    tests: "tag-tests", renderer: "tag-renderer", shaders: "tag-shaders",
    vfx: "tag-vfx", ai: "tag-ai", "board games": "tag-board",
    multiplayer: "tag-multiplayer", engine: "tag-engine", rpg: "tag-rpg",
    networking: "tag-network", chat: "tag-chat", sql: "tag-database",
    ambient: "tag-ambient", synth: "tag-synth", synthwave: "tag-synthwave",
    soundtrack: "tag-soundtrack", "sound effects": "tag-sfx",
    "sound design": "tag-sounddesign", fantasy: "tag-fantasy",
    mixing: "tag-mixing", djing: "tag-djing", illustration: "tag-illustration",
    "character design": "tag-character", western: "tag-western",
    painting: "tag-painting", watercolour: "tag-watercolour",
    isometric: "tag-isometric", environment: "tag-environment",
    "low poly": "tag-lowpoly"
};
const OFFICIAL_TAGS = toolTags;
// Recognisable brand ink for the official marks. Kept as a custom property so
// hover and pressed states can still take over without an inline !important.
const TAG_ICON_COLORS = {
    unity: "#24292e", unreal: "#111827", blender: "#e2761b",
    photoshop: "#31a8ff", illustrator: "#ff9a00", opengl: "#5586a4",
    "fl studio": "#f47b20", plugins: "#f47b20", "c++": "#00599c",
    "c#": "#68217a", blueprints: "#111827", net: "#512bd4", web: "#e44d26", html: "#e44d26",
    css: "#1572b6", javascript: "#d9b400", php: "#777bb4",
    mysql: "#00758f", sqlite: "#003b57", python: "#3776ab",
    node: "#339933", git: "#f05033", github: "#24292f"
};
const toolColorStyle = (tag) => TAG_ICON_COLORS[tag] ? ` style="--tool-color:${TAG_ICON_COLORS[tag]}"` : "";
const isOfficialTag = (tag) => OFFICIAL_TAGS.has(tag);
const panelTagIcon = (tag) => isOfficialTag(tag) ? tagIcon(tag) : "";
const tagIcon = (tag) => `<svg class="icon tool-icon" aria-hidden="true"><use href="#${TAG_ICONS[tag] || "tag"}"></use></svg>`;
const toolIcon = tagIcon;

// Cards keep a one-line preview: as soon as the tags would wrap, the rest go
// behind the +... control so the strip stays inside the card text.
function tagFilterLabel(tag, active = false) {
    const name = tagLabel(tag);
    if (active) return `Remove ${name} filter`;
    return isOfficialTag(tag) ? `Uses ${name}` : `Filter by ${name}`;
}
const tagItemButton = (item) => item.querySelector("[data-tag-button]");
const tagItemTag = (item) => tagItemButton(item)?.dataset.tagButton || "";
// Active chips get a visual order, never a DOM move, so they survive a refit.
function orderedTagItems(strip) {
    return [...strip.querySelectorAll("li[data-extra-tag]")]
        .map((item, index) => ({ item, index, order: Number(item.style.order) || 0 }))
        .sort((a, b) => a.order - b.order || a.index - b.index)
        .map((entry) => entry.item);
}
// Reading a rect after hiding each chip forces a full layout and dominated the
// first paint on Code. Fit every row in two batched layout passes instead.
function rowMeasurements(row, items) {
    const tops = [];
    const widths = [];
    items.forEach((li) => {
        const rect = li.getBoundingClientRect();
        tops.push(Math.round(rect.top));
        widths.push(rect.width);
    });
    const styles = getComputedStyle(row);
    const gap = parseFloat(styles.columnGap || styles.gap) || 0;
    const padding = parseFloat(styles.paddingLeft || 0) + parseFloat(styles.paddingRight || 0);
    return { tops, widths, gap, room: row.clientWidth - padding };
}
function visiblePrefix(items, extraWidth, { widths, gap, room }) {
    const extra = extraWidth + gap;
    let used = 0;
    let keep = 0;
    for (let i = 0; i < items.length; i++) {
        const next = used + widths[i] + (i ? gap : 0);
        if (next + extra > room - 1) break;
        used = next;
        keep = i + 1;
    }
    return keep;
}
// What a row's last fit depended on. Startup, fonts, filters and page changes all ask for a
// fit; a row where none of this changed keeps its result and is not measured again.
const fittedRows = new WeakMap();
let fontsSettled = document.fonts?.status === "loaded";
const fitKey = ({ items }, width) =>
    [width, innerWidth, fontsSettled, ...items.map((li) => li.dataset.extraTag || li.textContent)].join("|");
// The "+..." control is as wide in every card of a kind, so it is measured once.
const moreWidths = new Map();
const moreKey = ({ el, kind }) => [kind, innerWidth, fontsSettled, rowHost(el).classList[0] || rowHost(el).tagName].join("|");
function fitRowBatch(elements) {
    let targets = elements.map((el) => [el, el.matches(".tag-strip") ? "tag" : "link"]).map(([el, kind]) => ({
        el,
        kind,
        items: kind === "tag" ? orderedTagItems(el)
            : [...el.children].filter((li) => li.tagName === "LI" && !li.classList.contains("link-overflow-item")),
        moreItem: el.querySelector(kind === "tag" ? ".tag-overflow-item" : ".link-overflow-item"),
        button: el.querySelector(kind === "tag" ? "[data-tag-overflow]" : "[data-link-overflow]")
    })).filter((t) => t.items.length && t.moreItem && t.button);
    const roomNow = targets.map(({ el }) => el.clientWidth);
    targets = targets.filter((t, i) => {
        const key = fitKey(t, roomNow[i]);
        if (fittedRows.get(t.el) === key && !t.el.classList.contains("is-expanded")) return false;
        fittedRows.set(t.el, key);
        return true;
    });
    if (!targets.length) return;
    // All resets first: no rect is read until every row is ready to measure.
    targets.forEach(({ el, items, moreItem, button }) => {
        items.forEach((li) => { li.hidden = false; });
        moreItem.hidden = true;
        button.hidden = true;
        el.classList.remove("is-expanded");
    });
    const measured = targets.map((t) => rowMeasurements(t.el, t.items));
    const overflowing = measured.map((m) => new Set(m.tops).size > 1);
    // A "−" is narrower than "+...", so give the control its final label before measuring.
    targets.forEach((t, i) => {
        if (!overflowing[i]) return;
        t.moreItem.hidden = false;
        t.button.hidden = false;
        t.button.textContent = "+...";
        t.button.setAttribute("aria-expanded", "false");
    });
    const extras = targets.map((t, i) => {
        if (!overflowing[i]) return 0;
        const key = moreKey(t);
        if (!moreWidths.get(key)) moreWidths.set(key, t.moreItem.getBoundingClientRect().width);
        return moreWidths.get(key);
    });
    targets.forEach((t, i) => {
        if (!overflowing[i]) return;
        const { kind } = t;
        const keep = visiblePrefix(t.items, extras[i], measured[i]);
        t.items.forEach((li, index) => { li.hidden = index >= keep; });
        if (!keep) {
            t.items[0].hidden = false;
            t.moreItem.hidden = true;
            t.button.hidden = true;
            return;
        }
        const count = t.items.length - keep;
        t.button.dataset.extraCount = String(count);
        if (kind === "tag") {
            const shortLabel = `Show ${count} more tag${count === 1 ? "" : "s"}`;
            const names = t.items.slice(keep, keep + 3).map((li) => tagLabel(tagItemTag(li)));
            const rest = count > names.length ? ` and ${count - names.length} more` : "";
            t.button.title = shortLabel;
            t.button.setAttribute("aria-label", `${shortLabel}: ${names.join(", ")}${rest}`);
        } else {
            const label = `Show ${count} more action${count === 1 ? "" : "s"}`;
            t.button.title = label;
            t.button.setAttribute("aria-label", label);
        }
    });
}
function fitRow(elements, force) {
    return elements.filter((el) => !el.closest("[hidden]")
        && (force || !el.classList.contains("is-expanded"))
        && el.dataset.userExpanded !== "true");
}
// Cards off screen skip rendering (content-visibility), and measuring inside one makes the
// browser lay it out on the spot, card by card. So only rows on or near the screen are fitted
// now; the rest wait until their card comes close.
const FIT_MARGIN = 500;
const waitingRows = new Map();
const rowHost = (row) => row.closest(".card, .games .game, .audio-card, .gallery > li") || row;
const nearObserver = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        const rows = entries.filter((entry) => entry.isIntersecting).flatMap(({ target }) => takeWaiting(target));
        if (rows.length) fitNow(rows);
    }, { rootMargin: `${FIT_MARGIN}px 0px` })
    : null;
function takeWaiting(host) {
    const rows = [...(waitingRows.get(host) || [])].map(([row, force]) => ({ row, force }));
    waitingRows.delete(host);
    nearObserver?.unobserve(host);
    return rows;
}
function fitNow(rows) {
    const ready = rows.filter(({ row, force }) => fitRow([row], force).length).map(({ row }) => row);
    const strips = ready.filter((row) => row.matches(".tag-strip"));
    // Until its first frame even a card on screen counts as skipped. Switching these cards to
    // plain rendering while they are measured lets the browser lay them all out in one go.
    const hosts = [...new Set(ready.map(rowHost))];
    hosts.forEach((host) => { host.style.contentVisibility = "visible"; });
    fitRowBatch(ready);
    hosts.forEach((host) => { host.style.contentVisibility = ""; });
    // A tag in use must stay in sight: open the strip when it did not fit.
    strips.forEach((strip) => {
        if ([...strip.querySelectorAll("li[data-extra-tag][hidden]")].some((li) => li.style.order === "-1")) setTagStripExpanded(strip, true);
    });
}
// While the script starts nothing has been painted yet: each section would measure its rows on
// its own, so they all wait for the single pass at the end of the start-up.
let starting = true;
function fitSoon(allRows, force) {
    if (starting) return;
    const rows = allRows.filter((row) => !row.closest("[hidden]"));
    const now = [];
    const boxes = rows.map((row) => rowHost(row).getBoundingClientRect());
    rows.forEach((row, i) => {
        const { top, bottom, width } = boxes[i];
        if (!nearObserver || (width && bottom > -FIT_MARGIN && top < innerHeight + FIT_MARGIN)) {
            now.push({ row, force });
            return;
        }
        const host = rowHost(row);
        if (!waitingRows.has(host)) waitingRows.set(host, new Map());
        const waiting = waitingRows.get(host);
        waiting.set(row, force || waiting.get(row) || false);
        nearObserver.observe(host);
    });
    fitNow(now);
}
// Paper shows every card, so none can wait.
window.addEventListener("beforeprint", () => fitNow([...waitingRows.keys()].flatMap(takeWaiting)));
// Fits many strips together; the ones the reader opened stay open.
function fitTagStrips(strips) {
    strips.forEach((strip) => { if (strip.dataset.userExpanded === "true") setTagStripExpanded(strip, true); });
    fitSoon(strips, true);
}
function fitTagPreview(strip, force = false) {
    if (!strip) return;
    // A reader-expanded strip stays open until a filter pass resets it.
    if (strip.dataset.userExpanded === "true") { setTagStripExpanded(strip, true); return; }
    fitRowBatch(fitRow([strip], force));
}
function setTagStripExpanded(strip, expanded, remember = false) {
    if (!strip) return;
    if (remember) strip.dataset.userExpanded = String(expanded);
    if (!expanded && strip.dataset.userExpanded !== "true") {
        fitTagPreview(strip, true);
        return;
    }
    strip.querySelectorAll("li[data-extra-tag]").forEach((li) => { li.hidden = false; });
    strip.classList.add("is-expanded");
    const moreItem = strip.querySelector(".tag-overflow-item");
    const button = strip.querySelector("[data-tag-overflow]");
    if (!moreItem || !button) return;
    moreItem.hidden = false;
    button.hidden = false;
    button.setAttribute("aria-expanded", "true");
    button.textContent = "−";
    button.title = "Show fewer tags";
    button.setAttribute("aria-label", "Show fewer tags");
}

// Action rows use the same one-line budget as tag strips. Details stays first;
// extra links collapse into the +/... control at the end of the row.
function fitLinkPreview(row, force = false) {
    if (!row) return;
    if (row.dataset.userExpanded === "true") { setLinkRowExpanded(row, true); return; }
    fitRowBatch(fitRow([row], force));
}
function fitPreviews(scope = document, force = false) {
    fitSoon([...scope.querySelectorAll(".tag-strip, .card-links")], force);
}
function setLinkRowExpanded(row, expanded, remember = false) {
    if (!row) return;
    if (remember) row.dataset.userExpanded = String(expanded);
    if (!expanded && row.dataset.userExpanded !== "true") {
        fitLinkPreview(row, true);
        return;
    }
    [...row.children].filter((li) => li.tagName === "LI" && !li.classList.contains("link-overflow-item"))
        .forEach((li) => { li.hidden = false; });
    row.classList.add("is-expanded");
    const moreItem = row.querySelector(".link-overflow-item");
    const button = row.querySelector("[data-link-overflow]");
    if (!moreItem || !button) return;
    moreItem.hidden = false;
    button.hidden = false;
    button.setAttribute("aria-expanded", "true");
    button.textContent = "−";
    button.title = "Show fewer actions";
    button.setAttribute("aria-label", "Show fewer actions");
}

// Art items are static HTML; give their figures the same icon strip.
function decorateGalleryTags(scope) {
    scope.querySelectorAll("li[data-tags]").forEach((item) => {
        if (item.querySelector(".tag-strip")) return;
        let tags = [];
        try { tags = JSON.parse(item.dataset.tags || "[]"); } catch { return; }
        const strip = tagStrip({ tags });
        if (!item.dataset.search) {
            item.dataset.search = searchableText(item.querySelector("figcaption strong")?.textContent, tags);
        }
        // Tags belong directly under the title, before the description.
        const title = item.querySelector("figcaption strong");
        if (strip && title) title.insertAdjacentHTML("afterend", strip);
    });
}

// The tag-group sections and builders now live in js/ui/filter-groups.js.
// Only the shared visible limit is needed here to configure the filter UI.
const TAG_VISIBLE_LIMIT = 6;

// Search hits on the shelf itself, not only in the filter panel note. The
// original text is remembered so clearing the query always restores it.
function markSearchText(element, term) {
    if (!element) return;
    if (!element.dataset.baseText) element.dataset.baseText = element.textContent;
    const base = element.dataset.baseText;
    const ranges = highlightRanges(base, term);
    if (!ranges.length) { element.textContent = base; return; }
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
    element.replaceChildren(fragment);
}
function markSearchHits(scope, term) {
    const q = normaliseSearchTerm(term);
    scope.querySelectorAll(".tag-strip").forEach((strip) => {
        const hiddenMatch = !!q && [...strip.querySelectorAll("li[data-extra-tag][hidden] [data-tag-button]")]
            .some((button) => matchesAnySearchTerm(tagLabel(button.dataset.tagButton), q));
        if (hiddenMatch) setTagStripExpanded(strip, true);
    });
    scope.querySelectorAll(".card h3, .game-body h2, .audio-title, .audio-meta, .gallery figcaption strong, .tag-text-button, .dialog-tag span")
        .forEach((element) => markSearchText(element, term));
    // A card can match on summary, role, team or year even when nothing visible
    // contains the query. Show that one field, marked, so the hit makes sense.
    scope.querySelectorAll(".card-search-hit").forEach((hit) => {
        delete hit.dataset.baseText;
        hit.textContent = "";
        hit.hidden = true;
    });
    if (!q) return;
    scope.querySelectorAll("[data-hitfields]").forEach((item) => {
        let fields;
        try { fields = JSON.parse(item.dataset.hitfields || "{}"); } catch { return; }
        const match = Object.entries(fields).find(([, value]) => value && matchesAnySearchTerm(String(value), q));
        if (!match) return;
        const hit = item.querySelector(".card-search-hit");
        if (!hit) return;
        delete hit.dataset.baseText;
        hit.textContent = `${match[0]}: ${match[1]}`;
        markSearchText(hit, term);
        hit.hidden = false;
    });
}
// Icon-only tags have no text to mark, so a matching badge gets the same quiet
// highlight instead.
function markSearchIcons(scope, term) {
    const q = normaliseSearchTerm(term);
    scope.querySelectorAll(".tag-icon-button[data-tag-button]").forEach((button) => {
        const match = !!q && matchesAnySearchTerm(tagLabel(button.dataset.tagButton), q);
        button.classList.toggle("is-match", match);
    });
}

// Both menus are multi-choice now: a pick keeps the panel open for the next one.

const VIEW_IDS = new Set(["all", "grouped"]);
// One predictable rule per section: categories widen, tags narrow. No modes.
const GROUP_MATCH = "any";
const TAG_MATCH = "all";
const asList = (value) => Array.isArray(value) ? value : (value && value !== "all" ? [value] : []);
function matchesAll(values, selected, mode) {
    if (!selected.length) return true;
    return mode === "any" ? selected.some((value) => values.includes(value)) : selected.every((value) => values.includes(value));
}
// The panel search now narrows the shelf as well as the chip list.
const searchableText = (...parts) => parts.flat().filter(Boolean).join(" ");
let categoryLabels = null;
let categoryLabelsPage = "";
function categoryLabelMap() {
    const page = document.documentElement.dataset.page || "";
    if (categoryLabels && categoryLabelsPage === page) return categoryLabels;
    categoryLabels = new Map();
    categoryLabelsPage = page;
    // Only the visible page owns the labels: group ids repeat across sections.
    const scope = document.querySelector("main:not([hidden])") || document;
    scope.querySelectorAll("button[data-group]").forEach((button) => {
        categoryLabels.set(button.dataset.group, buttonLabel(button));
    });
    return categoryLabels;
}
function matchesSearch(item, query) {
    const q = fold(query).trim();
    if (!q) return true;
    let labels = item.dataset.tags || "[]";
    try { labels = JSON.parse(labels).map(tagLabel).join(" "); } catch { /* keep raw tags */ }
    let groups = [];
    try { groups = JSON.parse(item.dataset.groups || "[]"); } catch { /* keep raw groups */ }
    const categories = groups.map((id) => `${id} ${categoryLabelMap().get(id) || ""}`).join(" ");
    const title = item.querySelector("h2, h3, .audio-title")?.textContent || "";
    return matchesSearchTerms(searchableText(title, labels, categories, item.dataset.search), q);
}
function joinedLabel(labels, mode, plural) {
    if (!labels.length) return "All";
    if (labels.length === 1) return labels[0];
    const joined = labels.join(mode === "any" ? " / " : " + ");
    return joined.length <= 28 ? joined : `${labels.length} ${plural}`;
}
const filterStatusLabel = (tags, mode) => joinedLabel(tags.map(tagLabel), mode, "tags");

// --- Small conveniences shared by both filter menus ---------------------

// Ordering lives only in the filter panel. A second control in the bar kept
// resizing the mobile tray whenever the state changed. The store needs these
// helpers before the DOM factories are built, so create them first.
const { ORDER_STATES, orderStatesFor, normaliseOrder } = createFilterOrders({ filterPageKey });
// Filter persistence and history live in js/state/filters.js; the DOM code
// below only asks this store to read or write the current page's state.
const {
    readUndoHistory, writeUndoHistory, UNDO_LIMIT,
    readFilterState, hasCarriedFilters, currentFilterState,
    routeHashParts, setRouteHash, hashRouteForPage,
    filterParamsFromState,
    flushFilterState, writeFilterState,
    filterSignature,
    readSharedTags, writeSharedTags,
    readSearchHistory, writeSearchHistory,
    SEARCH_HISTORY_LIMIT
} = createFilterStore({ VIEW_IDS, normaliseOrder, tagLabel, orderStatesFor });
// The filter panel's DOM helpers now live in js/ui/filters.js. The existing
// helpers are injected so the generated markup and behaviour stay unchanged.
const {
    buttonLabel, highlightFilterLabel,
    setFilterStatus, setCombinedFilterStatus,
    labelFilterCounts, labelCategoryShortcuts,
    setFilterCount, refreshFilterCounts,
    announceFilters, ensureFilterResult, ensureSheetApply, ensureFilterClear,
    updateFilterFeedback, sharedPageNames, showFilterToast,
    syncSearchHistory, rememberSearch, ensureFilterSearch,
    searchValue, setFilterSearch, applyFilterSearch, syncTagExpansion
} = createFilterUI({
    fold, normaliseSearchTerm, searchTerms, matchesSearchTerms,
    tagLabel, highlightRanges, filterPageKey,
    readSearchHistory, writeSearchHistory, SEARCH_HISTORY_LIMIT, flushFilterState,
    matchesSearch, openItemById,
    TAG_VISIBLE_LIMIT, VIEW_IDS, GROUP_MATCH, TAG_MATCH, matchesAll, ORDER_STATES
});
// The remaining filter factories can now be built with the UI helpers injected.
const {
    buildTagFilters, expandedTagGroups, setExpandedTagGroups,
    sortFilterChips, syncFilterChipOrder, syncCardTagLabels
} = createFilterGroups({
    esc, fold, tagLabel, toolColorStyle, panelTagIcon,
    buttonLabel, syncTagExpansion, applyFilterSearch,
    tagFilterLabel, tagItemTag, fitTagStrips, setTagStripExpanded,
    VIEW_IDS, TAG_VISIBLE_LIMIT
});
const { ensurePanelTools } = createFilterPanelTools({
    sortFilterChips, applyFilterSearch, searchValue
});
const {
    ensurePanelCopyLink, ensureFilterUndo, syncUndoButton,
    ensureFilterSummary, updateFilterSummary, syncFilteredTitle
} = createFilterSummary({
    tagLabel, panelTagIcon, TAG_ICON_COLORS, ORDER_STATES, filterPageKey,
    currentFilterState, filterParamsFromState, routeHashParts, setRouteHash,
    hashRouteForPage, flushFilterState
});
const endYear = (el) => {
    const years = (el.dataset.year || "").match(/(?:19|20)\d{2}/g) || [];
    return Number(years[years.length - 1]) || 0;
};
const updatedAt = (el) => el.dataset.updated || "";
const sortIndex = (el) => Number(el.dataset.sortIndex) || 0;
// With a query, title hits lead, then tags, then description/category hits.
function relevanceOf(item, query) {
    const q = normaliseSearchTerm(query);
    if (!q) return 0;
    const title = item.querySelector("h2, h3, .audio-title")?.textContent || "";
    if (matchesSearchTerms(title, q)) return 3;
    let tags = item.dataset.tags || "[]";
    try { tags = JSON.parse(tags).map(tagLabel).join(" "); } catch { /* keep raw tags */ }
    if (matchesSearchTerms(tags, q) || matchesSearchTerms(item.dataset.tags, q)) return 2;
    return 1;
}
const bestRelevance = (group, query) => [...group.querySelectorAll("[data-item], .card")]
    .reduce((best, item) => Math.max(best, relevanceOf(item, query)), 0);
// Recent reorders both the cards inside a group and the groups themselves by
// their newest project. A search in A–Z ranks by where the query matched; the
// authored order is kept otherwise.
function sortShelf(scope, order, query = "") {
    const q = normaliseSearchTerm(query);
    const byRelevance = !!q && order === "alpha";
    scope.querySelectorAll("[data-code], [data-group-filter]").forEach((box) => {
        const sections = [...box.querySelectorAll(".group[data-group]")];
        sections.forEach((group, index) => {
            if (group.dataset.sortIndex === undefined) group.dataset.sortIndex = String(index);
        });
        const anchor = box.querySelector(":scope > .empty");
        const sorted = [...sections].sort((a, b) => order === "recent"
            ? newestIn(b).localeCompare(newestIn(a)) || newestYear(b) - newestYear(a) || sortIndex(a) - sortIndex(b)
            : byRelevance
                ? bestRelevance(b, q) - bestRelevance(a, q) || sortIndex(a) - sortIndex(b)
                : sortIndex(a) - sortIndex(b));
        sorted.forEach((group) => box.insertBefore(group, anchor));
        sections.forEach((group) => {
            const items = [...group.querySelectorAll("[data-item], .card")];
            [...new Set(items.map((item) => item.parentElement))].forEach((parent) => {
                if (!parent) return;
                const cards = items.filter((item) => item.parentElement === parent);
                cards.sort((a, b) => order === "recent"
                    ? updatedAt(b).localeCompare(updatedAt(a)) || endYear(b) - endYear(a) || sortIndex(a) - sortIndex(b)
                    : byRelevance
                        ? relevanceOf(b, q) - relevanceOf(a, q) || sortIndex(a) - sortIndex(b)
                        : sortIndex(a) - sortIndex(b));
                cards.forEach((card) => parent.appendChild(card));
            });
        });
    });
}
function newestIn(group) {
    return [...group.querySelectorAll("[data-item], .card")].reduce((best, item) => {
        const date = updatedAt(item);
        return date > best ? date : best;
    }, "");
}
function newestYear(group) {
    return [...group.querySelectorAll("[data-item], .card")].reduce((best, item) => Math.max(best, endYear(item)), 0);
}
function editDistance(a, b) {
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        let previous = row[0];
        row[0] = i;
        for (let j = 1; j <= b.length; j++) {
            const saved = row[j];
            row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
            previous = saved;
        }
    }
    return row[b.length];
}
function suggestedTag(query, items, tagsOf, selected = []) {
    const q = normaliseSearchTerm(query);
    const terms = searchTerms(q);
    const chosen = new Set(selected.map(normaliseSearchTerm));
    const choices = new Set(items.flatMap(tagsOf).map(normaliseSearchTerm));
    // "js" and other shortcuts suggest their canonical tag even when short.
    const alias = terms.find((term) => term !== q && choices.has(term) && !chosen.has(term));
    if (alias) return alias;
    if (terms.some((term) => choices.has(term) || chosen.has(term))) return "";
    if (q.length < 4) return "";
    const limit = q.length >= 7 ? 3 : 2;
    let best = "";
    let distance = limit + 1;
    choices.forEach((choice) => {
        if (!choice || choice.length < 3 || chosen.has(choice)) return;
        const next = editDistance(q, choice);
        if (next < distance) { best = choice; distance = next; }
    });
    return best;
}
function updateEmptyActions(box, {
    shown, onUndo, onClearSearch, query = "", items = [], groups = [], tags = [],
    groupsOf = () => [], tagsOf = () => [], onRemoveTag, onSuggest
}) {
    const empty = box?.querySelector(".empty");
    if (!empty) return;
    const lead = empty.firstChild;
    if (lead?.nodeType === Node.TEXT_NODE) {
        lead.textContent = query ? `No results for “${query}”. ` : "No results for that combination. ";
    }
    empty.querySelector(".empty-partial")?.remove();
    empty.querySelector(".empty-suggest")?.remove();
    empty.querySelector(".empty-clear-tags")?.remove();
    const suggestion = shown === 0 && query ? suggestedTag(query, items, tagsOf, tags) : "";
    if (suggestion) {
        const name = tagLabel(suggestion);
        const hint = document.createElement("span");
        hint.className = "empty-suggest";
        hint.append(document.createTextNode(`Did you mean “${name}”? `));
        const apply = document.createElement("button");
        apply.type = "button";
        apply.className = "button ghost small empty-apply-suggestion";
        apply.textContent = name;
        apply.title = `Search for ${name}`;
        apply.setAttribute("aria-label", apply.title);
        apply.onclick = () => onSuggest?.(suggestion);
        hint.append(apply, document.createTextNode(" "));
        const clear = empty.querySelector(".empty-clear-search");
        const undo = empty.querySelector(".empty-undo");
        empty.insertBefore(hint, clear || undo || null);
    } else if (shown === 0 && tags.length > 1) {
        const withAny = items.filter((item) => matchesAll(groupsOf(item), groups, GROUP_MATCH)
            && matchesAll(tagsOf(item), tags, "any")
            && matchesSearch(item, query)).length;
        if (withAny) {
            const best = tags.map((tag) => {
                const remaining = tags.filter((value) => value !== tag);
                const count = items.filter((item) => matchesAll(groupsOf(item), groups, GROUP_MATCH)
                    && matchesAll(tagsOf(item), remaining, "all")
                    && matchesSearch(item, query)).length;
                return { tag, count };
            }).sort((a, b) => b.count - a.count)[0];
            const partial = document.createElement("span");
            partial.className = "empty-partial";
            partial.append(document.createTextNode(`${withAny} ${withAny === 1 ? "project" : "projects"} have at least one of these tags. `));
            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "button ghost small empty-remove-tag";
            remove.textContent = `Remove ${tagLabel(best.tag)}`;
            const label = tagFilterLabel(best.tag, true);
            remove.title = label;
            remove.setAttribute("aria-label", label);
            remove.onclick = () => onRemoveTag?.("tag", best.tag);
            partial.append(remove, document.createTextNode(" "));
            const clear = empty.querySelector(".empty-clear-search");
            const undo = empty.querySelector(".empty-undo");
            empty.insertBefore(partial, clear || undo || null);
        }
    } else if (shown === 0 && groups.length > 1) {
        // Categories widen the shelf: if even their union is empty, removing
        // one cannot help. Clearing the whole category row is the useful escape.
        const partial = document.createElement("span");
        partial.className = "empty-partial";
        partial.append(document.createTextNode(`No category combination matches. `));
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "button ghost small empty-remove-group";
        remove.textContent = `Remove all ${groups.length} categories`;
        const label = "Keep the tags and search, remove only the categories";
        remove.title = label;
        remove.setAttribute("aria-label", label);
        remove.onclick = () => onRemoveTag?.("groups", "");
        partial.append(remove, document.createTextNode(" "));
        const clear = empty.querySelector(".empty-clear-search");
        const undo = empty.querySelector(".empty-undo");
        empty.insertBefore(partial, clear || undo || null);
    }
    if (shown === 0 && tags.length) {
        const clearTags = document.createElement("button");
        clearTags.type = "button";
        clearTags.className = "button ghost small empty-clear-tags";
        clearTags.textContent = `Remove all ${tags.length} tag${tags.length === 1 ? "" : "s"}`;
        clearTags.title = "Keep the categories and search, remove only the tags";
        clearTags.setAttribute("aria-label", clearTags.title);
        clearTags.onclick = () => onRemoveTag?.("tags", "");
        const clear = empty.querySelector(".empty-clear-search");
        const undo = empty.querySelector(".empty-undo");
        empty.insertBefore(clearTags, clear || undo || null);
    }
    // With a query, clearing just the search is less drastic than Show all.
    let clear = empty.querySelector(".empty-clear-search");
    if (query && !clear) {
        clear = document.createElement("button");
        clear.type = "button";
        clear.className = "button ghost small empty-clear-search";
        clear.textContent = "Clear search";
        const anchor = empty.querySelector(".empty-undo");
        if (anchor) {
            empty.insertBefore(clear, anchor);
            anchor.before(document.createTextNode(" "));
        } else empty.append(" ", clear);
    }
    if (clear) {
        clear.hidden = shown !== 0 || !query;
        clear.onclick = onClearSearch;
    }
    let undo = empty.querySelector(".empty-undo");
    if (!undo) {
        undo = document.createElement("button");
        undo.type = "button";
        undo.className = "button ghost small empty-undo";
        undo.textContent = "Undo last";
        empty.append(" ", undo);
    }
    undo.hidden = shown !== 0;
    undo.onclick = onUndo;
}

// Carried filters are already listed in the active-filter strip. Opening the
// sheet on load used to swallow the first scroll gesture until a click closed
// it, so restore the state without taking over the viewport.
function revealFilterSheet() {}
function anchorIdFromLocation() {
    if (location.protocol === "file:") return routeHashParts().anchor || "";
    return location.hash.startsWith("#") && !location.hash.startsWith("#/") ? location.hash.slice(1) : "";
}
function focusRouteAnchor(id) {
    if (!id) return;
    let tries = 0;
    const step = () => {
        if (document.querySelector("dialog[open]")) return;
        const target = document.getElementById(id)
            || [...document.querySelectorAll("[data-project]")].find((el) => el.dataset.project === id);
        if (!target) {
            if (++tries < 30) requestAnimationFrame(step);
            return;
        }
        if (target.hidden || target.closest("[hidden]")) {
            const reset = document.querySelector("main:not([hidden]) .filter-reset");
            if (reset && tries < 5) {
                tries++;
                reset.click();
                requestAnimationFrame(step);
                return;
            }
            showFilterToast(`${target.querySelector("h2, h3")?.textContent || id} is hidden by the current filters`);
            return;
        }
        if (!target.matches("a, button, input, select, textarea, [tabindex]")) target.tabIndex = -1;
        const root = document.documentElement;
        const previous = root.style.scrollBehavior;
        root.style.scrollBehavior = "auto";
        target.scrollIntoView({ block: "start" });
        root.style.scrollBehavior = previous;
        target.focus({ preventScroll: true });
    };
    requestAnimationFrame(step);
}
window.addEventListener("routeanchor", (event) => focusRouteAnchor(event.detail?.id));

linkFilterMenus();
wireFilterMenuDismiss();

// Trailer links are played in the media player, never as small action icons.
// Nothing is downloaded: the YouTube link itself becomes the embedded player.
function youtubeInfo(url) {
    try {
        const target = new URL(url, location.href);
        let id = "";
        if (target.hostname === "youtu.be") id = target.pathname.slice(1).split("/")[0];
        else if (/(^|\.)youtube\.com$/.test(target.hostname)) {
            if (target.pathname === "/watch") id = target.searchParams.get("v") || "";
            else id = target.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1] || "";
        }
        if (!id) return null;
        return {
            id,
            watch: target.href,
            src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`,
            // hq720 is a clean 16:9 frame; hqdefault has baked-in black bars.
            thumb: `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hq720.jpg`
        };
    } catch { return null; }
}

function trailerItems(p, poster = "") {
    const seen = new Set();
    return (p.links || []).filter((link) => link.kind === "video").map((link) => {
        const video = youtubeInfo(link.url);
        if (!video || seen.has(video.id)) return null;
        seen.add(video.id);
        // link.frame picks another frame of the video (YouTube keeps 1-3) when
        // two trailers share the same uploaded cover.
        const thumb = link.frame ? `https://i.ytimg.com/vi/${encodeURIComponent(video.id)}/maxres${Number(link.frame)}.jpg` : video.thumb;
        return { kind: "youtube", ...video, thumb, poster: thumb, cover: poster, alt: link.label || `Trailer of ${p.title}` };
    }).filter(Boolean);
}

function mediaItems(p, dialog = false) {
    const cover = dialog ? p.image : thumbOf(p.image || "") || p.image;
    const poster = p.image ? asset(cover) : "";
    const items = [];
    if (p.image) items.push({ kind: "image", src: poster, source: cover, poster, alt: p.alt || p.title });
    if (dialog) {
        const video = p.video || p.coverVideo;
        if (video) items.push({ kind: "video", src: asset(video), poster, alt: `Video preview of ${p.title}` });
    }
    if (p.extra) items.push({ kind: "image", src: asset(p.extra), alt: `Another view of ${p.title}` });
    const readme = (window.PROJECT_MEDIA && window.PROJECT_MEDIA[p.id]) || [];
    for (const item of readme) {
        const src = asset(item.src);
        if (items.some((existing) => existing.src === src)) continue;
        const alt = item.alt || `Another view of ${p.title}`;
        if (item.kind === "video") {
            // Cards only ever show pictures.
            if (dialog) items.push({ kind: "video", src, poster, alt });
        } else items.push({ kind: "image", src, small: asset(thumbOf(item.src) || item.src), alt });
    }
    // Photos and clips from events go after the project's own pictures.
    const moments = (p.moments || []).filter((m) => m.src && (dialog || m.kind !== "video"));
    for (const m of moments) {
        items.push(m.kind === "video"
            ? { kind: "video", src: asset(m.src), poster: m.poster ? asset(m.poster) : poster, alt: m.alt || `Video of ${p.title}` }
            : { kind: "image", src: asset(m.src), alt: m.alt || `Another view of ${p.title}` });
    }
    // Cards stay a single static cover; trailers and videos live only in the sheet.
    return dialog ? [...trailerItems(p, poster), ...items] : items;
}

function media(p, dialog = false, index = 0, withActions = false, eager = false) {
    const items = mediaItems(p, dialog);
    if (!items.length) return "";
    if (!dialog) {
        // No videos, no trailers and no carousel: just the project's static cover.
        const cover = items[0];
        const contained = p.contain && p.kind !== "art";
        const loading = eager ? "eager" : "lazy";
        const priority = eager ? ' fetchpriority="high"' : "";
        const srcset = coverSrcSet(cover.source);
        return `<div class="media card-media${contained ? " contain" : ""}" style="--cover: url('${esc(cover.src)}')">
            <span class="media-backdrop" style="background-image: url('${esc(cover.src)}')" aria-hidden="true"></span>
            <img class="card-cover" src="${esc(cover.src)}" alt="${esc(cover.alt)}" loading="${loading}"${priority} decoding="async" width="640" height="360"${srcset}>
            ${withActions ? `<button type="button" class="media-open" data-open-project="${esc(p.id)}" aria-hidden="true" tabindex="-1" title="Open details of ${esc(p.title)}"></button>` : ""}
        </div>`;
    }
    const slides = items.map((item, i) => {
        const hidden = i === index ? "" : " hidden";
        if (item.kind === "youtube") return trailerSlide(item, p, hidden);
        if (item.kind === "video") {
            const poster = item.poster ? ` poster="${esc(item.poster)}"` : "";
            return `<video data-media-slide${hidden} data-src="${esc(item.src)}"${poster} muted playsinline controls preload="none" aria-label="${esc(item.alt)}"></video>`;
        }
        return `<img data-media-slide${hidden} data-src="${esc(item.src)}" alt="${esc(item.alt || p.title)}" loading="lazy" decoding="async" width="640" height="360">`;
    }).join("");
    const controls = `${items.length < 2 ? "" : `
        <button type="button" class="media-arrow media-prev" data-media-step="-1" aria-label="Previous media of ${esc(p.title)}" title="Previous media of ${esc(p.title)}"><svg class="media-chevron tall-chevron" viewBox="0 0 32 48" aria-hidden="true"><path d="M25 6 8 24l17 18"/></svg></button>
        <button type="button" class="media-arrow media-next" data-media-step="1" aria-label="Next media of ${esc(p.title)}" title="Next media of ${esc(p.title)}"><svg class="media-chevron tall-chevron" viewBox="0 0 32 48" aria-hidden="true"><path d="M7 6 24 24 7 42"/></svg></button>
        <span class="media-count" aria-live="polite" aria-label="Media ${index + 1} of ${items.length}" hidden>${index + 1} / ${items.length}</span>`}
        <div class="fs-controls">
            <button type="button" class="media-tool fs-tool" data-media-expand aria-label="Cinema view" title="Cinema view"><svg class="dialog-chevron" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7.5 5v14M16.5 5v14M3 9.7h4.5M3 14.3h4.5M16.5 9.7H21M16.5 14.3H21"/></svg></button>
            <button type="button" class="media-tool fs-tool" data-media-cinema aria-label="Exit full screen" title="Exit full screen" aria-pressed="true">
                <svg class="dialog-chevron icon-enter" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>
                <svg class="dialog-chevron icon-exit" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/></svg>
            </button>
        </div>`;
    const strip = items.length < 2 ? "" : `<div class="media-strip" aria-label="Media thumbnails">
        <button type="button" class="media-strip-arrow" data-strip-step="-1" aria-label="Previous media of ${esc(p.title)}" title="Previous"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg></button>
        <div class="media-strip-track">
        ${items.map((item, i) => {
            const thumb = item.small || item.poster || item.src || "";
            const selected = i === index;
            const kind = item.kind === "youtube" ? "video" : (item.kind === "video" ? "video" : "image");
            const label = item.kind === "youtube" ? `Trailer ${i + 1}` : (item.kind === "video" ? `Video ${i + 1}` : `Image ${i + 1}`);
            return `<button type="button" class="media-thumb${selected ? " is-active" : ""}" data-media-pick="${i}" aria-label="${esc(label)}" aria-pressed="${selected}" title="${esc(label)}">
                <img src="${esc(thumb)}" alt="" loading="lazy" decoding="async">
                ${kind === "video" ? '<span class="media-thumb-badge" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg></span>' : ""}
            </button>`;
        }).join("")}
        </div>
        <button type="button" class="media-strip-arrow" data-strip-step="1" aria-label="Next media of ${esc(p.title)}" title="Next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>`;
    const toolbar = `<div class="media-toolbar" aria-label="Media controls">
        <span class="media-toolbar-left">${items.length > 1 ? `<button type="button" class="media-tool media-autoplay" data-autoplay aria-label="Pause automatic slides" title="Pause automatic slides" aria-pressed="true"><svg class="auto-icon-pause dialog-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg><svg class="auto-icon-play dialog-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></button>` : ""}</span>
        <span class="media-toolbar-count" aria-live="polite">${items.length > 1 ? `1 / ${items.length}` : ""}</span>
        <span class="media-toolbar-actions">
            <button type="button" class="media-tool" data-media-expand aria-label="Cinema view" title="Cinema view">
                <svg class="dialog-chevron" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7.5 5v14M16.5 5v14M3 9.7h4.5M3 14.3h4.5M16.5 9.7H21M16.5 14.3H21"/></svg>
            </button>
            <button type="button" class="media-tool" data-media-cinema aria-label="Full screen" title="Full screen" aria-pressed="false">
                <svg class="dialog-chevron icon-enter" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>
                <svg class="dialog-chevron icon-exit" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/></svg>
            </button>
        </span>
    </div>`;
    return `<div class="dialog-media-shell">
    <div class="media dialog-media${p.contain ? " contain" : ""}" data-media-carousel data-media-index="${index}" style="--cover: url('${esc(items[0].poster || items[0].src)}')">
        <span class="media-backdrop" style="background-image: url('${esc(items[0].poster || items[0].src)}')" aria-hidden="true"></span>
        ${slides}${controls}
    </div>
    ${toolbar}
    ${strip}
    </div>`;
}

function meta(p) {
    if (p.meta) return esc(p.meta);
    return [p.team, p.year].filter(Boolean).map(esc).join(", ");
}

function tags(p, active = new Set()) {
    const items = (p.tags || []).filter((t) => !isOfficialTag(t)).map((t) => {
        const name = tagLabel(t);
        const label = tagFilterLabel(t, active.has(t));
        return `<li><button type="button" class="dialog-tag dialog-text-tag" data-dialog-tag="${esc(t)}" aria-pressed="${active.has(t)}" title="${esc(label)}" aria-label="${esc(label)}"><span>${esc(name)}</span></button></li>`;
    }).join("");
    return `<ul class="tags dialog-tags" aria-label="Tags">${items}</ul>`;
}

// Official tech gets its own block so it is not buried among descriptive tags.
function toolButtons(p, active = new Set()) {
    const tech = (p.tags || []).filter(isOfficialTag);
    if (!tech.length) return "";
    const items = tech.map((t) => {
        const name = tagLabel(t);
        const label = tagFilterLabel(t, active.has(t));
        return `<li><button type="button" class="dialog-tag made-with-tag" data-dialog-tag="${esc(t)}"${toolColorStyle(t)} aria-pressed="${active.has(t)}" title="${esc(label)}" aria-label="${esc(label)}">${tagIcon(t)}<span>${esc(name)}</span></button></li>`;
    }).join("");
    return `<ul class="tags dialog-tags made-with" aria-label="Technologies used">${items}</ul>`;
}

const linkIcons = { play: "play", itch: "itch", video: "youtube", source: "github", download: "download", soundcloud: "soundcloud", artstation: "artstation" };
const isExternalLink = (url) => {
    try {
        const target = new URL(url, location.href);
        return target.protocol !== location.protocol || target.host !== location.host;
    } catch { return false; }
};
const linkTargetAttrs = (url) => isExternalLink(url) ? ' target="_blank" rel="noopener noreferrer"' : "";
const linkTargetSuffix = (url) => isExternalLink(url) ? " (opens in a new tab)" : "";
// Video links are trailer slides in the media player, not action-row buttons.
const linkOrder = { video: -1, play: 0, itch: 1, soundcloud: 1, artstation: 1, source: 2, download: 4 };
const orderedLinks = (p) => [...(p.links || [])]
    .filter((link) => link.kind !== "video")
    .sort((a, b) => (linkOrder[a.kind] ?? 9) - (linkOrder[b.kind] ?? 9));

// Small line icons for the sheet's section headings and quick facts.
const sheetIcon = (body) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const sheetIcons = {
    overview: sheetIcon('<path d="M4 6h16M4 12h16M4 18h10"/>'),
    tech: sheetIcon('<path d="m8 8-4 4 4 4M16 8l4 4-4 4"/>'),
    tags: sheetIcon('<path d="M3 12V4h8l10 10-8 8L3 12Z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
    links: sheetIcon('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    related: sheetIcon('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
    did: sheetIcon('<path d="m4 12 5 5L20 6"/>'),
    team: sheetIcon('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>'),
    solo: sheetIcon('<circle cx="12" cy="8" r="3.5"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/>'),
    year: sheetIcon('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    rebuilt: sheetIcon('<path d="M20 11a8 8 0 0 0-14.6-4.5L3 9"/><path d="M3 4v5h5"/><path d="M4 13a8 8 0 0 0 14.6 4.5L21 15"/><path d="M21 20v-5h-5"/>')
};
const sheetHeading = (label, icon) => `<h3>${sheetIcons[icon] || ""}<span>${esc(label)}</span></h3>`;
const useIcon = (id) => `<svg class="icon" aria-hidden="true"><use href="#${id}"></use></svg>`;

// The line above the sheet title: what the entry is, when, and the rebuild badge.
function sheetKicker(p) {
    const kind = p.isAudio ? "Audio" : p.kind === "art" || p.id === "home-art" ? "Artwork" : p.kind === "game" ? "Game" : "Code project";
    // Audio and art entries have no year field: their meta line ("Ambient · 2024") says it.
    const when = p.year || (!p.team ? p.meta : "") || "";
    const rebuilt = p.rebuilt ? `<span class="sheet-badge">${sheetIcons.rebuilt}Rebuilt ${esc(String(p.rebuilt))}</span>` : "";
    return `<p class="sheet-kicker"><span>${[kind, when].filter(Boolean).map(esc).join(" · ")}</span>${rebuilt}</p>`;
}

// The facts strip under the header: team, role, where it runs and what it is made with.
// The years are in the line above the title, so they are not repeated here.
function sheetStrip(p, active) {
    const kinds = new Set((p.links || []).map((link) => link.kind));
    const plats = [kinds.has("play") && "Browser", kinds.has("download") && "Desktop", (p.tags || []).includes("mobile") && "Mobile"].filter(Boolean);
    // itch.io is a store, not a platform: it has its own link button.
    const solo = /^solo/i.test(p.team || "");
    const cells = [
        p.team && [solo ? sheetIcons.solo : sheetIcons.team, "Team", `<strong>${esc(p.team)}</strong>`],
        // The role is a short fact ("Production, sound direction and UI"); what was
        // done in detail is the "What I did" list below, so it is not repeated as prose.
        p.role && [sheetIcons.did, "My role", `<strong>${esc(p.role)}</strong>`],
        plats.length && [useIcon("tag-browser"), "Plays on", `<strong>${plats.map(esc).join(" · ")}</strong>`],
        (p.tags || []).some(isOfficialTag) && [sheetIcons.tech, "Made with", toolButtons(p, active)]
    ].filter(Boolean);
    if (!cells.length) return "";
    return `<dl class="sheet-strip" style="--cells: ${cells.length}">${cells.map(([icon, label, value]) => `<div><dt>${icon}${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
}

// The first link (play when there is one) is the main call to action of the sheet.
function actions(p) {
    const items = orderedLinks(p).map((link, i) => {
        const icon = `<svg class="icon" aria-hidden="true"><use href="#${linkIcons[link.kind] || "arrow"}"></use></svg>`;
        const suffix = linkTargetSuffix(link.url);
        const inline = link.kind === "play" ? ` data-play-inline="${esc(p.title)}"` : "";
        return `<li${i === 0 ? ' class="is-primary"' : ""}><a class="button ${i === 0 ? "dialog-cta" : "ghost"}" href="${esc(link.url)}"${linkTargetAttrs(link.url)}${inline} title="${esc(link.label + suffix)}" aria-label="${esc(link.label + " (" + p.title + ")" + suffix)}">${icon}<span class="dialog-link-label">${esc(link.label)}</span></a></li>`;
    });
    return `<ul class="actions">${items.join("")}</ul>`;
}

const projectSearchText = (p) => searchableText(p.title, p.tags, p.year, p.team, p.role, p.summary);
// Fields that take part in search but are not printed on a card. When one of
// them matches, the card briefly names it so the hit is understandable.
const projectHitFields = (p) => JSON.stringify({ Year: p.year, Team: p.team, Role: p.role, Summary: p.summary });
const audioHitFields = (a) => JSON.stringify({ Summary: a.summary });
// Shared card markup lives in js/ui/cards.js. The helpers are injected so the
// generated HTML stays byte-for-byte identical to the old inline renderers.
// Pages the router keeps hidden in the background never fetch their first pictures
// eagerly: a high index makes every card lazy until that page is opened.
// The router keeps every page in the DOM, so the start-up would also prepare the pages
// nobody is looking at. Those wait: they are set up one by one when the browser is free,
// or right away if the reader goes there first.
const pageJobs = new Map();
function whenShown(el, job) {
    const main = el.closest("main");
    if (!main?.hidden) { job(); return; }
    if (!pageJobs.has(main)) pageJobs.set(main, []);
    pageJobs.get(main).push(job);
}
function setUpPage(main) {
    const jobs = pageJobs.get(main);
    if (!jobs) return;
    pageJobs.delete(main);
    jobs.forEach((job) => job());
    decorateGroupHeads();
    createCategoryBars();
}
function setUpPagesWhenIdle() {
    const later = window.requestIdleCallback || ((run) => setTimeout(run, 200));
    const next = () => {
        const [main] = pageJobs.keys();
        if (!main) return;
        setUpPage(main);
        later(next);
    };
    later(next);
}
// First routechange listener of this file, so the page is ready for all the others.
window.addEventListener("routechange", () => setUpPage(document.querySelector("main:not([hidden])")));
const eagerIndex = (box, index) => (box.closest("main[hidden]") ? Infinity : index);
const { tagStrip, trailerSlide, cardLinks, cardMetaLine, card, gameRow, audioCard, zoneCard } = createCardRenderers({
    esc, asset, coverSrcSet, thumbOf, searchableText,
    isOfficialTag, tagLabel, tagFilterLabel, tagIcon, toolColorStyle,
    projectSearchText, projectHitFields, audioHitFields,
    groupIcons, media, linkIcons, orderedLinks, linkTargetAttrs, linkTargetSuffix
});

// The Art zone has no data file, so give it a project entry like the other zones.
// That lets its card join the same detail dialog and pager instead of using the lightbox.
const homeArtProject = {
    id: "home-art",
    kind: "art",
    title: "Sunset gunslinger",
    meta: "Illustration · Illustrator",
    summary: "Character illustration drawn from scratch in Illustrator, exploring colour and shape.",
    tags: ["illustration", "character design", "2d", "illustrator"],
    image: "assets/art/cowboy-digital.webp",
    alt: "Digital illustration of a green-skinned cowboy firing a revolver at sunset",
    contain: true,
    links: [{ kind: "view", label: "See all art", url: new URL("art/index.html", siteBase).href }]
};

document.querySelectorAll("[data-featured]").forEach((list) => {
    const projects = window.PROJECTS || [];
    // "pin: true" in data/projects.js chooses the project; otherwise the first game and the first engine.
    const games = projects.find((p) => p.pin && p.kind === "game") || projects.find((p) => p.kind === "game");
    const engine = projects.find((p) => p.pin && p.kind !== "game")
        || projects.find((p) => p.kind === "code" && /engine/i.test(p.title) && (p.groups || [p.group]).includes("engines"));
    const audio = (window.AUDIO_ITEMS || [])[0];
    // On another page Home is hidden: its first picture waits until Home is shown.
    const hiddenHome = !!list.closest("main[hidden]");
    // Counts come from the cached shelves, so Home stays in step with each page.
    const countIn = (page, selector) => window.__routePages?.[page]?.querySelectorAll(selector).length || 0;
    const counts = {
        games: projects.filter((p) => p.kind === "game").length,
        // The Code page lists games only under its Games category, so they are not counted.
        code: projects.filter((p) => p.kind !== "game").length,
        art: countIn("art", "[data-group-filter] [data-item]"),
        audio: (window.AUDIO_ITEMS || []).length
    };
    const cards = [];
    if (games) {
        cards.push(zoneCard(games, {
            label: "Games",
            icon: "game",
            href: new URL("games/index.html", siteBase).href,
            cta: "View all games",
            count: counts.games
        }, cards.length === 0 && !hiddenHome));
    }
    if (engine) {
        cards.push(zoneCard(engine, {
            label: "Code",
            icon: "code",
            context: "Engines, graphics and AI projects.",
            href: new URL("code/index.html", siteBase).href,
            cta: "View all code",
            count: counts.code
        }, cards.length === 0 && !hiddenHome));
    }
    cards.push(zoneCard(homeArtProject, {
        label: "Art",
        icon: "art",
        context: "Digital art, pixel art and 3D models.",
        href: new URL("art/index.html", siteBase).href,
        cta: "View all art",
        count: counts.art
    }));
    if (audio) {
        cards.push(zoneCard({
            id: audio.id,
            title: audio.title,
            meta: audio.meta,
            summary: audio.summary,
            tags: audio.tags || [],
            image: audio.cover,
            coverVideo: audio.coverVideo,
            preview: audio.preview,
            tracks: audio.tracks || [],
            extra: audio.extra
        }, {
            label: "Audio",
            icon: "music",
            context: "Music, game audio and studio work.",
            href: new URL("music/index.html", siteBase).href,
            cta: "View all audio",
            count: counts.audio
        }));
    }
    list.innerHTML = cards.join("");
});

// Home: the most recently updated projects, from the "updated" field of the data,
// so the row refreshes itself whenever a project is added or pushed again.
document.querySelectorAll("[data-latest]").forEach((list) => whenShown(list, () => {
    const latest = (window.PROJECTS || [])
        .filter((p) => p.updated && p.image)
        .sort((a, b) => b.updated.localeCompare(a.updated))
        .slice(0, 6);
    const section = list.closest(".latest");
    if (!latest.length) return;
    // One formatter for every date: making one per card is slow.
    const format = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
    const when = (iso) => {
        const date = new Date(`${iso}T12:00:00`);
        return Number.isNaN(date.getTime()) ? iso : format.format(date);
    };
    list.innerHTML = latest.map((p) => {
        const cover = thumbOf(p.image) || p.image;
        const zone = p.kind === "game" ? "game" : "code";
        return `<li class="latest-item" data-project="${esc(p.id)}" data-zone="${zone}">
            <img src="${esc(asset(cover))}" alt="" width="320" height="180" loading="lazy" decoding="async">
            <div class="latest-text">
                <h3><button type="button" data-open-project="${esc(p.id)}">${esc(p.title)}</button></h3>
                <p>${zone === "game" ? "Game" : "Code"} · <time datetime="${esc(p.updated)}">${esc(when(p.updated))}</time></p>
            </div>
        </li>`;
    }).join("");
    if (section) section.hidden = false;
}));

// Games page: grouped by solo/team work, using the Code page's section layout.
document.querySelectorAll("[data-games]").forEach((box) => {
    const games = (window.PROJECTS || []).filter((p) => p.kind === "game");
    const groups = [
        { id: "solo", title: "Solo", intro: "Designed and built on my own in Unity.", test: (p) => /solo/i.test(p.team || "") },
        { id: "team", title: "Team", intro: "Made in Unity with other students at ESNE and UDIT.", test: (p) => !/solo/i.test(p.team || "") }
    ];
    box.innerHTML = groups.map((g) => {
        const items = games.filter(g.test);
        if (!items.length) return "";
        return `<section class="group" data-group="${g.id}" aria-labelledby="games-${g.id}">
            <div class="group-head">
                <h2 id="games-${g.id}">${g.title}</h2>
                <p class="group-intro">${g.intro}</p>
            </div>
            <div class="games">${items.map((p, i) => gameRow(p, eagerIndex(box, i))).join("")}</div>
        </section>`;
    }).join("") + `<p class="empty" hidden>No results for that combination. <button type="button" class="button ghost small empty-reset">Show all</button></p>`;
});

// The first sentences that fit in about four lines, so the text never stops halfway.
const shortSummary = (text = "", limit = 210) => {
    const sentences = text.match(/[^.!?]+[.!?]+(?=\s|$)/g) || [text];
    let out = sentences[0];
    for (const next of sentences.slice(1)) {
        if ((out + next).length > limit) break;
        out += next;
    }
    return out.trim();
};

// Games page: one featured game as a wide banner above the shelf, like a store front.
// It hides while a filter or search is active (see CSS), so results stay first.
document.querySelectorAll("[data-games]").forEach((box) => {
    const p = (window.PROJECTS || []).find((item) => item.kind === "game" && item.featured);
    if (!p || box.parentElement.querySelector(".featured-banner")) return;
    const play = (p.links || []).find((link) => link.kind === "play");
    const metaText = [p.year, p.team].filter(Boolean).join(" · ");
    const section = document.createElement("section");
    section.className = "featured-banner";
    section.dataset.project = p.id;
    section.setAttribute("aria-labelledby", `featured-${p.id}`);
    section.innerHTML = `
        <div class="featured-media">
            <img src="${esc(asset(p.image))}" alt="${esc(p.alt || "")}" width="1280" height="720" decoding="async" ${box.closest("main[hidden]") ? 'loading="lazy"' : 'fetchpriority="high"'}${featuredSrcSet(p.image)}>
            ${p.video ? `<video muted loop playsinline preload="none" aria-hidden="true" data-src="${esc(asset(p.video))}"></video>` : ""}
        </div>
        <div class="featured-body">
            <p class="featured-kicker">Featured game</p>
            <h2 id="featured-${esc(p.id)}">${esc(p.title)}</h2>
            ${metaText ? `<p class="featured-meta">${esc(metaText)}</p>` : ""}
            <p class="featured-summary">${esc(shortSummary(p.summary))}</p>
            <div class="featured-actions">
                ${play ? `<a class="button featured-play" href="${esc(play.url)}" target="_blank" rel="noopener noreferrer" data-banner-play><svg class="icon" aria-hidden="true"><use href="#play"></use></svg>Play in the browser<span class="visually-hidden"> (opens in a new tab)</span></a>` : ""}
                <button type="button" class="button ghost" data-open-project="${esc(p.id)}">See details</button>
            </div>
        </div>`;
    box.before(section);
    // "Play in the browser" opens the sheet with the game running inside it,
    // like the sheet's own play button (wide screens with a mouse only).
    section.querySelector("[data-banner-play]")?.addEventListener("click", (event) => {
        if (!playStage.canInline() || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const wasOpen = projectDialog.open;
        if (!openItemById(p.id)) return;
        if (!wasOpen) pushSheetEntry(p.id);
        playStage.open(event.currentTarget.href, p.title, event.currentTarget);
    });
    // Hovering (or focusing) the banner plays the muted gameplay clip over the picture.
    const clip = section.querySelector("video");
    if (clip) {
        const start = () => {
            if (!clip.src) clip.src = clip.dataset.src;
            clip.play().then(() => section.classList.add("is-playing")).catch(() => {});
        };
        const stop = () => {
            section.classList.remove("is-playing");
            clip.pause();
        };
        section.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") start(); });
        section.addEventListener("pointerleave", stop);
        section.addEventListener("focusin", start);
        section.addEventListener("focusout", (event) => { if (!section.contains(event.relatedTarget)) stop(); });
    }
});

// Audio page: small square covers, a preview button and the same group filters.
const audioBox = document.querySelector("[data-audio]");
if (audioBox) {
    const items = window.AUDIO_ITEMS || [];
    audioBox.innerHTML = (window.AUDIO_GROUPS || []).map((g) => {
        const inGroup = items.filter((a) => a.group === g.id);
        if (!inGroup.length) return "";
        return `<section class="group" data-group="${esc(g.id)}" aria-labelledby="audio-${esc(g.id)}">
            <div class="group-head">
                <h2 id="audio-${esc(g.id)}">${esc(g.title)}</h2>
                <p class="group-intro">${esc(g.intro)}</p>
            </div>
            <ul class="audio-grid">${inGroup.map((a, i) => audioCard(a, eagerIndex(audioBox, i))).join("")}</ul>
        </section>`;
    }).join("") + `<p class="empty" hidden>No results for that combination. <button type="button" class="button ghost small empty-reset">Show all</button></p>`;
}

// One bottom bar owns the playlist. Tracks can come from any album, and the
// queue keeps working after the details sheet is closed.
const soundBar = document.createElement("div");
soundBar.className = "soundbar";
soundBar.setAttribute("role", "region");
soundBar.setAttribute("aria-label", "Audio player");
soundBar.hidden = true;
soundBar.innerHTML = `
    <div class="soundbar-track">
        <a class="soundbar-cover-link" href="#" aria-label="Open this item's page" title="Open this item's page" hidden><img class="soundbar-cover" alt="" width="48" height="48" hidden></a>
        <div class="soundbar-info">
            <a class="soundbar-title" href="#"></a>
            <span class="soundbar-meta"><span class="soundbar-eq" aria-hidden="true"><i></i><i></i><i></i></span><span data-sound-meta></span><span class="soundbar-count" hidden></span><button type="button" class="soundbar-resume" title="Resume playback" hidden>Resume</button></span>
        </div>
    </div>
    <div class="soundbar-center">
        <div class="soundbar-controls">
            <button type="button" class="soundbar-skip" data-sound-step="-1" aria-label="Previous track" title="Previous track"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5 8 12l10 7z"/></svg></button>
            <button type="button" class="soundbar-toggle" aria-label="Play" title="Play">
                <svg class="icon soundbar-play" aria-hidden="true"><use href="#play"></use></svg>
                <svg class="icon soundbar-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>
            </button>
            <button type="button" class="soundbar-skip" data-sound-step="1" aria-label="Next track" title="Next track"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5l10 7L6 19z"/></svg></button>
        </div>
        <div class="soundbar-progress-row">
            <div class="soundbar-seek">
                <input class="soundbar-progress" type="range" min="0" max="100" value="0" step="0.1" aria-label="Seek">
                <span class="soundbar-scrub" hidden></span>
            </div>
            <span class="soundbar-time">0:00</span>
        </div>
    </div>
    <div class="soundbar-extra">
        <span class="soundbar-volume-control">
            <button type="button" class="soundbar-mute" aria-label="Mute" title="Mute"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h3l5-4v14l-5-4H4z"/><path class="soundbar-wave" d="M16 9a4 4 0 0 1 0 6m2.5-8.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
            <input class="soundbar-volume-range" type="range" min="0" max="100" value="100" step="1" aria-label="Volume">
        </span>
        <button type="button" class="soundbar-close" aria-label="Close player" title="Close player">&times;</button>
    </div>
    <audio class="soundbar-player" preload="none"></audio>`;
document.body.appendChild(soundBar);

const soundPlayer = soundBar.querySelector(".soundbar-player");
const soundToggle = soundBar.querySelector(".soundbar-toggle");
const soundProgress = soundBar.querySelector(".soundbar-progress");
const soundTime = soundBar.querySelector(".soundbar-time");
const soundScrub = soundBar.querySelector(".soundbar-scrub");
const soundVolumeRange = soundBar.querySelector(".soundbar-volume-range");
const soundMute = soundBar.querySelector(".soundbar-mute");
const soundCoverLink = soundBar.querySelector(".soundbar-cover-link");
const soundTitleLink = soundBar.querySelector(".soundbar-title");
// A quiet header badge confirms the playlist survives a page change. It links
// back to Music, and the router keeps its href correct on every route.
const headerAudio = document.createElement("a");
headerAudio.className = "header-audio";
headerAudio.dataset.siteHref = "music/index.html";
headerAudio.href = new URL("music/index.html", window.__siteBase || location.href).href;
headerAudio.hidden = true;
headerAudio.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#music"></use></svg>`;
document.querySelector(".bar-actions")?.prepend(headerAudio);
let playlist = [];

// The player floats above the page or the details sheet. Reserve its real
// height so the last track can always be scrolled out from under it.
const syncSoundbarSpace = () => {
    if (soundBar.hidden) {
        document.documentElement.style.removeProperty("--soundbar-space");
        syncScrollUI();
        return;
    }
    const space = Math.ceil(soundBar.getBoundingClientRect().height + 24);
    document.documentElement.style.setProperty("--soundbar-space", `${space}px`);
    syncScrollUI();
};
window.addEventListener("resize", syncSoundbarSpace);
let playlistIndex = 0;
let soundKey = "";
let soundOnTrack = null;
// Remember what opened the player so closing it never strands keyboard focus
// on a control that is about to be hidden.
let soundReturnFocus = null;
let soundVolume = 1;
let previousVolume = 1;

// Media keys and a phone's lock screen drive the same playlist as the bar.
const mediaSession = navigator.mediaSession || null;
if (mediaSession) {
    const skip = (delta) => playPlaylistIndex(playlistIndex + delta);
    const actions = {
        play: () => soundPlayer.play().catch(() => {}),
        pause: () => soundPlayer.pause(),
        previoustrack: () => {
            if (playlistIndex === 0 && soundPlayer.currentTime > 3) soundPlayer.currentTime = 0;
            else skip(-1);
        },
        nexttrack: () => skip(1),
        seekto: (details) => {
            if (Number.isFinite(details.seekTime)) soundPlayer.currentTime = details.seekTime;
        }
    };
    Object.entries(actions).forEach(([name, handler]) => {
        try { mediaSession.setActionHandler(name, handler); } catch { /* unsupported action */ }
    });
}
const syncMediaSession = () => {
    if (!mediaSession || !playlist.length) return;
    mediaSession.playbackState = soundPlayer.paused ? "paused" : "playing";
    if (typeof MediaMetadata !== "function") return;
    const track = playlist[playlistIndex];
    const cover = soundBar.querySelector(".soundbar-cover");
    const artwork = cover?.getAttribute("src");
    const extension = (artwork?.split("?")[0].match(/\.([^.]+)$/) || [])[1]?.toLowerCase() || "";
    const artType = ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", gif: "image/gif", svg: "image/svg+xml" })[extension] || "";
    const width = cover?.naturalWidth;
    const height = cover?.naturalHeight;
    try {
        mediaSession.metadata = new MediaMetadata({
            title: track.title || "Audio",
            artist: track.meta && track.meta !== track.title ? track.meta : "Miguel Rodríguez Gallego",
            album: "Portfolio audio",
            artwork: artwork
                ? [{ src: new URL(artwork, location.href).href,
                    ...(width && height ? { sizes: `${width}x${height}` } : {}),
                    ...(artType ? { type: artType } : {}) }]
                : []
        });
    } catch { /* metadata refused */ }
};
const syncMediaPosition = () => {
    if (!mediaSession || !Number.isFinite(soundPlayer.duration) || soundPlayer.duration <= 0) return;
    try {
        mediaSession.setPositionState({
            duration: soundPlayer.duration,
            playbackRate: soundPlayer.playbackRate || 1,
            position: Math.min(soundPlayer.currentTime, soundPlayer.duration)
        });
    } catch { /* position unsupported */ }
};

// Keep the last track and position for the next page of this tab. Storage can
// be refused on file://, so every access is guarded.
const AUDIO_SESSION_KEY = "mrg14-audio-session";
const SOUNDBAR_MOTION_MS = 180;
const audioSession = {
    read() {
        try {
            const raw = sessionStorage.getItem(AUDIO_SESSION_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch { return null; }
    },
    write(state) {
        try { sessionStorage.setItem(AUDIO_SESSION_KEY, JSON.stringify(state)); } catch { /* storage disabled */ }
    },
    clear() {
        try { sessionStorage.removeItem(AUDIO_SESSION_KEY); } catch { /* storage disabled */ }
    }
};
const resumeButton = soundBar.querySelector(".soundbar-resume");
let lastSessionSave = 0;

const saveAudioSession = () => {
    if (!playlist.length || soundBar.hidden) return;
    lastSessionSave = Date.now();
    audioSession.write({
        tracks: playlist,
        index: playlistIndex,
        time: soundPlayer.currentTime || 0,
        playing: !soundPlayer.paused,
        volume: soundVolume,
        savedAt: lastSessionSave
    });
};

const applyVolume = (value, persist = true) => {
    const next = Math.min(1, Math.max(0, Number(value)));
    if (!Number.isFinite(next)) return;
    soundVolume = next;
    soundPlayer.volume = next;
    soundVolumeRange.value = String(Math.round(next * 100));
    soundVolumeRange.setAttribute("aria-valuetext", `${Math.round(next * 100)}%`);
    soundMute.classList.toggle("is-muted", next === 0);
    soundMute.setAttribute("aria-label", next === 0 ? "Unmute" : "Mute");
    soundMute.title = next === 0 ? "Unmute" : "Mute";
    if (next > 0) previousVolume = next;
    if (persist) saveAudioSession();
};

const syncHeaderAudio = () => {
    if (!headerAudio) return;
    const playing = !soundBar.hidden && soundBar.classList.contains("is-playing");
    const onMusic = document.documentElement.dataset.page === "music";
    headerAudio.hidden = !playing || onMusic;
    const title = soundTitleLink.textContent.trim();
    const label = title ? `Audio playing: ${title}. Open Music` : "Audio playing. Open Music";
    headerAudio.title = label;
    headerAudio.setAttribute("aria-label", label);
};
const soundPlaying = (on) => {
    soundBar.classList.toggle("is-playing", on);
    soundToggle.setAttribute("aria-label", on ? "Pause" : "Play");
    soundToggle.title = on ? "Pause" : "Play";
    syncHeaderAudio();
};

const hideSoundBar = () => {
    if (soundBar.contains(document.activeElement)) {
        const activeTrack = document.querySelector("main:not([hidden]) [data-track][aria-pressed='true']");
        const target = [soundReturnFocus, activeTrack, soundToggle]
            .find((el) => el?.isConnected && el.getClientRects().length);
        if (target) restoreFocusSafely(target);
    }
    soundReturnFocus = null;
    soundPlayer.pause();
    if (mediaSession) {
        try {
            mediaSession.metadata = null;
            mediaSession.playbackState = "none";
        } catch { /* metadata refused */ }
    }
    audioSession.clear();
    resumeButton.hidden = true;
    soundBar.classList.remove("needs-resume");
    soundBar.classList.remove("is-open");
    soundKey = "";
    playlist = [];
    soundOnTrack = null;
    soundBar.classList.remove("has-queue");
    soundPlaying(false);
    syncHeaderAudio();
    window.setTimeout(() => {
        if (!soundBar.classList.contains("is-open")) {
            soundBar.hidden = true;
            syncSoundbarSpace();
            syncScrollUI();
        }
    }, SOUNDBAR_MOTION_MS);
};

const formatTime = (seconds) => {
    if (!Number.isFinite(seconds)) return "0:00";
    const all = Math.floor(seconds);
    return `${Math.floor(all / 60)}:${String(all % 60).padStart(2, "0")}`;
};
// The range's numeric value stays 0–100 for the seek thumb; a screen reader
// announces the musical position instead of a bare percentage.
const syncProgressLabel = (time = soundPlayer.currentTime) => {
    const duration = soundPlayer.duration;
    soundProgress.setAttribute("aria-valuetext", Number.isFinite(duration) && duration > 0
        ? `${formatTime(time)} of ${formatTime(duration)}`
        : formatTime(time));
};

const setTrackInfo = (track, index) => {
    soundTitleLink.textContent = track.title || "";
    syncHeaderAudio();
    soundBar.querySelector("[data-sound-meta]").textContent = track.meta || "";
    const count = soundBar.querySelector(".soundbar-count");
    count.textContent = `${index + 1} / ${playlist.length}`;
    count.hidden = playlist.length < 2;
    const cover = soundBar.querySelector(".soundbar-cover");
    if (track.cover) {
        cover.src = asset(thumbOf(track.cover) || track.cover);
        cover.hidden = false;
    } else {
        cover.removeAttribute("src");
        cover.hidden = true;
    }
    syncMediaSession();
    const target = track.target || (track.itemId ? itemPage(track) : "");
    [soundCoverLink, soundTitleLink].forEach((link) => {
        if (target) link.href = target;
        else link.removeAttribute("href");
        link.setAttribute("aria-disabled", String(!target));
        link.title = target ? `Open ${track.title || "this item"}` : "";
    });
    soundCoverLink.hidden = !track.cover;
    soundBar.classList.toggle("has-queue", playlist.length > 1);
};

const playPlaylistIndex = (index, resumeTime = 0, startPaused = false) => {
    if (index < 0 || index >= playlist.length) {
        hideSoundBar();
        return;
    }
    const opener = document.activeElement;
    if (opener instanceof HTMLElement && opener !== document.body && !soundBar.contains(opener)) soundReturnFocus = opener;
    playlistIndex = index;
    const track = playlist[index];
    const url = asset(track.src);
    soundPlayer.pause();
    soundPlayer.volume = soundVolume;
    soundKey = url;
    soundPlayer.src = url;
    if (startPaused) soundPlayer.load();
    setTrackInfo(track, index);
    soundProgress.value = "0";
    soundTime.textContent = "0:00";
    soundProgress.removeAttribute("aria-valuetext");
    if (resumeTime > 0) {
        const seek = () => {
            try { soundPlayer.currentTime = Math.min(resumeTime, soundPlayer.duration || resumeTime); } catch { /* not seekable */ }
            soundTime.textContent = formatTime(soundPlayer.currentTime);
            syncProgressLabel();
        };
        if (soundPlayer.readyState >= 1) seek();
        else soundPlayer.addEventListener("loadedmetadata", seek, { once: true });
    }
    resumeButton.hidden = true;
    soundBar.classList.remove("needs-resume");
    soundBar.hidden = false;
    void soundBar.offsetWidth;
    soundBar.classList.add("is-open");
    syncSoundbarSpace();
    syncScrollUI();
    if (startPaused) {
        soundPlayer.volume = soundVolume;
        soundPlaying(false);
        saveAudioSession();
    } else {
        soundPlayer.play()
            .then(() => {
                soundPlaying(true);
                saveAudioSession();
            })
            .catch(() => {
                soundPlayer.volume = soundVolume;
                soundPlaying(false);
                resumeButton.hidden = false;
                soundBar.classList.add("needs-resume");
            });
    }
    soundOnTrack?.(index);
};

const playPlaylist = (tracks, index = 0, context = {}, resumeTime = 0, startPaused = false) => {
    if (!tracks?.length) return;
    playlist = tracks.map((track) => ({
        src: track.src,
        title: track.title,
        meta: track.meta || context.meta || "",
        cover: track.cover || context.cover || "",
        target: track.target || context.target || "",
        itemId: track.itemId || context.itemId || "",
        kind: track.kind || context.kind || "",
        isAudio: track.isAudio || context.isAudio || false
    }));
    soundOnTrack = context.onTrack || null;
    playPlaylistIndex(Math.min(Math.max(index, 0), playlist.length - 1), resumeTime, startPaused);
};

soundToggle.addEventListener("click", () => {
    if (soundPlayer.paused) {
        soundPlayer.play().then(() => {
            resumeButton.hidden = true;
            soundBar.classList.remove("needs-resume");
            saveAudioSession();
        }).catch(() => soundPlaying(false));
    } else soundPlayer.pause();
});
resumeButton.addEventListener("click", () => soundToggle.click());
soundBar.querySelectorAll("[data-sound-step]").forEach((button) => {
    button.addEventListener("click", () => {
        // Previous restarts the current track, like Spotify does.
        if (button.dataset.soundStep === "-1" && playlistIndex === 0 && soundPlayer.currentTime > 3) {
            soundPlayer.currentTime = 0;
            return;
        }
        playPlaylistIndex(playlistIndex + Number(button.dataset.soundStep));
    });
});
soundBar.querySelector(".soundbar-close").addEventListener("click", hideSoundBar);
soundPlayer.addEventListener("play", () => { soundPlaying(true); syncMediaSession(); saveAudioSession(); });
soundPlayer.addEventListener("pause", () => { soundPlaying(false); syncMediaSession(); saveAudioSession(); });
soundPlayer.addEventListener("loadedmetadata", () => { syncProgressLabel(); syncMediaPosition(); });
soundPlayer.addEventListener("durationchange", syncProgressLabel);
soundPlayer.addEventListener("timeupdate", () => {
    const ratio = soundPlayer.duration ? soundPlayer.currentTime / soundPlayer.duration : 0;
    soundProgress.value = String(ratio * 100);
    soundTime.textContent = formatTime(soundPlayer.currentTime);
    syncProgressLabel();
    syncMediaPosition();
    if (Date.now() - lastSessionSave > 1000) saveAudioSession();
});
soundPlayer.addEventListener("ended", () => playPlaylistIndex(playlistIndex + 1));
soundProgress.addEventListener("input", () => {
    if (soundPlayer.duration) soundPlayer.currentTime = soundPlayer.duration * Number(soundProgress.value) / 100;
    syncProgressLabel();
    showScrubAt(Number(soundProgress.value) / 100);
});

// Hover/focus preview: show the minute and second under the pointer.
const showScrubAt = (ratio) => {
    if (!Number.isFinite(soundPlayer.duration) || soundPlayer.duration <= 0) return;
    const clamped = Math.min(1, Math.max(0, ratio));
    soundScrub.textContent = formatTime(clamped * soundPlayer.duration);
    const half = soundScrub.offsetWidth / 2;
    soundScrub.style.left = `${Math.min(Math.max(clamped * soundProgress.clientWidth, half), soundProgress.clientWidth - half)}px`;
    soundScrub.hidden = false;
};
const hideScrub = () => { soundScrub.hidden = true; };
soundProgress.addEventListener("pointerenter", (event) => showScrubAt(
    (event.clientX - soundProgress.getBoundingClientRect().left) / soundProgress.clientWidth
));
soundProgress.addEventListener("pointermove", (event) => showScrubAt(
    (event.clientX - soundProgress.getBoundingClientRect().left) / soundProgress.clientWidth
));
soundProgress.addEventListener("pointerleave", hideScrub);
soundProgress.addEventListener("focus", () => showScrubAt(Number(soundProgress.value) / 100));
soundProgress.addEventListener("blur", hideScrub);

soundVolumeRange.addEventListener("input", () => applyVolume(Number(soundVolumeRange.value) / 100));
soundMute.addEventListener("click", () => applyVolume(soundVolume > 0 ? 0 : previousVolume || 1));
window.addEventListener("pagehide", saveAudioSession);

// A new page continues the track that was playing before the navigation.
const restoreAudioSession = () => {
    const saved = audioSession.read();
    if (!saved?.tracks?.length || !Number.isFinite(saved.time)) return;
    if (Date.now() - (saved.savedAt || 0) > 10 * 60 * 1000) {
        audioSession.clear();
        return;
    }
    const index = Math.min(Math.max(Number(saved.index) || 0, 0), saved.tracks.length - 1);
    const track = saved.tracks[index];
    const paused = saved.playing === false;
    applyVolume(Number.isFinite(saved.volume) ? saved.volume : 1, false);
    playPlaylist(saved.tracks, index, {
        meta: track.meta || "",
        cover: track.cover || ""
    }, saved.time, paused);
};
applyVolume(soundVolume, false);
restoreAudioSession();

// Code page: category bar as the main filter, tags as a refinement.
const codeBox = document.querySelector("[data-code]");
if (codeBox) {
    // The router keeps every page in the DOM: scope filter controls to this page.
    const scope = codeBox.closest("main") || document;
    const [gamesGroup, ...otherGroups] = window.PROJECT_GROUPS;
    const orderedGroups = [...otherGroups, gamesGroup];
    const projectGroups = (p) => p.groups || (p.group ? [p.group] : []);
    const projectsIn = (g) => window.PROJECTS.filter((p) => (g.id === "games" ? p.kind === "game" : projectGroups(p).includes(g.id)));

    codeBox.innerHTML = allHead() + orderedGroups.map((g) => {
        const items = projectsIn(g);
        if (!items.length) return "";
        return `<section class="group" data-group="${esc(g.id)}" aria-labelledby="group-${g.id}">
            <div class="group-head">
                <h2 id="group-${g.id}">${esc(g.title)}</h2>
                <p class="group-intro">${esc(g.intro)}</p>
            </div>
            <ul class="cards">${items.map((p, i) => card(p, g.id === "games" ? Infinity : eagerIndex(codeBox, i))).join("")}</ul>
        </section>`;
    }).join("") + `<p class="empty" hidden>No results for that combination. <button type="button" class="button ghost small empty-reset">Show all</button></p>`;
    // Same task as the insert, so the browser picks the copy with these sizes.
    codeBox.querySelectorAll("img.card-cover[sizes]").forEach((img) => { img.sizes = CODE_CARD_SIZES; });

    const tabs = scope.querySelector("[data-group-tabs]");
    const categoryMenu = scope.querySelector(".filter-bar .group-filters");
    const sheet = scope.querySelector(".filter-bar .filter-sheet");
    const categoryStatus = scope.querySelector("[data-category-status]");
    setFilterStatus(categoryStatus, categoryStatus.textContent);
    // Games have their own page: here they only show under the Games category.
    const inScope = (item, selected) => item.dataset.zone !== "game" || selected.includes("games");
    if (tabs) {
        const options = orderedGroups.map((g) => ({ id: g.id, title: g.title, count: projectsIn(g).length }));
        tabs.innerHTML = `<legend>Category</legend>` +
            `<div class="category-chips">` +
            options.map((g) => `<button type="button" data-group="${esc(g.id)}" aria-pressed="false">${esc(g.title)}<span class="count">${g.count}</span></button>`).join("") +
            `</div><div class="category-view"><span class="category-view-label" aria-hidden="true">View</span>` +
            `<button type="button" data-group="grouped" aria-pressed="false" title="Restores the section headings">Grouped</button></div>`;
        labelFilterCounts(scope);
        labelCategoryShortcuts(scope);
        keepFilterPanelInView(scope.querySelector(".filter-bar .combined-filters"));
    }

    let view = "all";
    let groups = [];
    let tags = [];
    let sort = "alpha";
    const result = ensureFilterResult(scope);
    ensureSheetApply(scope);
    const clearButton = ensureFilterClear(scope);
    const page = filterPageKey(scope);
    const countItems = [...codeBox.querySelectorAll(".card")];
    countItems.forEach((item, i) => { item.dataset.sortIndex = i; });
    const groupsOf = (item) => {
        try { return JSON.parse(item.dataset.groups || "[]"); } catch { return []; }
    };
    const tagsOf = (item) => {
        try { return JSON.parse(item.dataset.tags || "[]"); } catch { return []; }
    };
    const groupLabel = (id) => {
        const button = tabs?.querySelector(`button[data-group="${id}"]`);
        return button ? buttonLabel(button) : "All";
    };
    const categoryLabel = () => {
        let selected = joinedLabel(groups.map(groupLabel), GROUP_MATCH, "categories");
        if (view === "grouped" && selected !== "All") selected = `Grouped + ${selected}`;
        else if (view === "grouped") selected = "Grouped";
        return selected;
    };

    const groupPanel = categoryMenu?.querySelector(".filters");
    const filterStatus = scope.querySelector("[data-filter-status]");
    const tagFilters = scope.querySelector(".filter-bar .tag-filters");
    const tagPanel = tagFilters?.querySelector(".filters");
    buildTagFilters(tagPanel, "code", countItems, (item) => {
        try { return JSON.parse(item.dataset.tags || "[]"); } catch { return []; }
    });
    setFilterStatus(filterStatus, filterStatus?.textContent);
    ensureFilterSearch(sheet);
    const { syncOrder, syncReset } = ensurePanelTools(sheet, (id) => {
        pushHistory();
        sort = normaliseOrder(id, scope);
        applyFilters();
    }, () => clearFilters(), orderStatesFor(scope));
    ensurePanelCopyLink(sheet);
    const summary = ensureFilterSummary(scope);

    const syncGroupChips = () => {
        tabs?.querySelectorAll("button[data-group]").forEach((b) => {
            const id = b.dataset.group;
            b.setAttribute("aria-pressed", String(id === "grouped" ? view === "grouped" : groups.includes(id)));
        });
    };
    const syncTagChips = () => {
        tagPanel?.querySelectorAll("button[data-tag]").forEach((b) => {
            b.setAttribute("aria-pressed", String(tags.includes(b.dataset.tag)));
        });
    };
    const syncStatuses = () => {
        setFilterStatus(categoryStatus, categoryLabel());
        setFilterStatus(filterStatus, filterStatusLabel(tags, TAG_MATCH));
        setCombinedFilterStatus(scope, categoryLabel(), filterStatusLabel(tags, TAG_MATCH));
    };

    const history = readUndoHistory(page);
    const undoButton = ensureFilterUndo(scope, () => undo());
    syncUndoButton(undoButton, history.length);
    const snapshot = () => ({ view, groups: [...groups], tags: [...tags], sort, query: searchValue(sheet), more: expandedTagGroups(sheet) });
    const pushHistory = (query) => {
        history.push({ ...snapshot(), query: query ?? searchValue(sheet) });
        if (history.length > UNDO_LIMIT) history.shift();
        writeUndoHistory(page, history);
        syncUndoButton(undoButton, history.length);
    };
    const restore = (state, message = "Last filter undone") => {
        view = VIEW_IDS.has(state.view) ? state.view : "all";
        groups = [...state.groups];
        tags = [...state.tags];
        sort = normaliseOrder(state.sort, scope);
        syncOrder?.(sort);
        setFilterSearch(sheet, state.query || "", { notify: false });
        setExpandedTagGroups(sheet, state.more || []);
        writeSharedTags(tags, page);
        syncGroupChips();
        syncTagChips();
        syncStatuses();
        syncUndoButton(undoButton, history.length);
        applyFilters();
        sortFilterChips(sheet, sort === "recent" ? "count" : sort);
        applyFilterSearch(sheet, searchValue(sheet));
        if (message) showFilterToast(message);
    };
    const undo = () => {
        const previous = history.pop();
        if (!previous) return;
        writeUndoHistory(page, history);
        syncUndoButton(undoButton, history.length);
        restore(previous);
    };
    document.addEventListener("keydown", (event) => {
        if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z") return;
        if (event.target instanceof Element && event.target.closest("input, textarea, [contenteditable]")) return;
        if (document.querySelector("dialog[open]")) return;
        if (scope !== (document.querySelector("main:not([hidden])") || scope)) return;
        event.preventDefault();
        undo();
    });

    const setView = (id) => {
        view = id;
        syncGroupChips();
        syncStatuses();
        applyFilters();
    };

    const applyFilters = () => {
        let shown = 0;
        const query = searchValue(sheet);
        const flat = view === "all";
        codeBox.classList.toggle("flat", flat);
        // Without the group titles (h2), the card titles come right after the page title.
        codeBox.querySelectorAll(".card h3").forEach((title) => {
            if (flat) title.setAttribute("aria-level", "2");
            else title.removeAttribute("aria-level");
        });
        sortShelf(scope, sort, query);
        codeBox.querySelectorAll(".group").forEach((group) => {
            let inGroup = 0;
            group.querySelectorAll(".card").forEach((c) => {
                const match = inScope(c, groups)
                    && matchesAll(groupsOf(c), groups, GROUP_MATCH)
                    && matchesAll(JSON.parse(c.dataset.tags), tags, TAG_MATCH)
                    && matchesSearch(c, query);
                c.hidden = !match;
                if (match) inGroup++;
            });
            group.hidden = inGroup === 0;
            group.classList.toggle("filtered", !flat && groups.length > 0);
            setGroupHeadCount(group, inGroup);
            shown += inGroup;
        });
        codeBox.querySelector(".empty").hidden = shown > 0;
        codeBox.querySelector(".all-head").hidden = shown === 0;
        setGroupHeadCount(codeBox.querySelector(".all-head"), shown);
        // syncCardTagLabels measures each strip once after ordering active tags.
        syncCardTagLabels(scope, tags);
        markSearchHits(scope, query);
        markSearchIcons(scope, query);
        sheet.dataset.projectMatches = String(shown);
        // Tags only the games carry leave the panel while Games is not picked.
        tagPanel?.querySelectorAll("button[data-tag]").forEach((button) => {
            const used = countItems.some((item) => inScope(item, groups) && tagsOf(item).includes(button.dataset.tag));
            if (used) delete button.dataset.outOfScope;
            else button.dataset.outOfScope = "";
        });
        syncTagExpansion(sheet, tags);
        refreshFilterCounts(scope, countItems, { view, groups, groupsOf, tags, query, inScope });
        syncFilterChipOrder(sheet, sort, query);
        updateEmptyActions(codeBox, {
            shown, onUndo: undo, onClearSearch: clearJustSearch, query,
            items: countItems, groups, tags, groupsOf, tagsOf, onRemoveTag: removeFilter,
            onSuggest: applySuggestion
        });
        const countWith = (nextGroups, nextTags, nextQuery) => countItems.filter((item) =>
            inScope(item, nextGroups)
            && matchesAll(groupsOf(item), nextGroups, GROUP_MATCH)
            && matchesAll(tagsOf(item), nextTags, TAG_MATCH)
            && matchesSearch(item, nextQuery)).length;
        updateFilterSummary(summary, {
            groups, tags, query, view, sort, groupLabel, onRemove: removeFilter,
            countIfRemoved: (kind, value) => {
                if (kind === "group") return countWith(groups.filter((id) => id !== value), tags, query);
                if (kind === "tag") return countWith(groups, tags.filter((tag) => tag !== value), query);
                if (kind === "query") return countWith(groups, tags, "");
                return null;
            }
        });
        // The category bar's "All" chip: what the shelf holds with no category picked.
        if (tabs) tabs.dataset.allCount = String(countWith([], tags, query));
        // Code holds 12 projects; picking Games swaps in what the picked categories hold ("5 of 5").
        const total = countWith(groups.includes("games") ? groups : [], [], "");
        syncUndoButton(undoButton, history.length);
        const filtered = groups.length > 0 || tags.length > 0 || view !== "all" || !!query;
        const changed = filtered || sort !== "alpha";
        syncReset?.(changed);
        // Order is not a filter: showing Clear for it alone would resize the
        // mobile bar on every tap. Reset in the panel still covers the order.
        updateFilterFeedback(result, clearButton, shown, total, filtered, sort);
        const parts = [];
        const category = categoryLabel();
        const tagStatus = filterStatusLabel(tags, TAG_MATCH);
        if (category && category !== "All") parts.push(category);
        if (tagStatus !== "All") parts.push(tagStatus);
        if (query) parts.push(`Search: ${query}`);
        announceFilters(scope, `${parts.join(" · ") || "All"} · ${shown} ${shown === 1 ? "project" : "projects"}`);
        syncFilteredTitle(changed ? `${shown} of ${total}${parts.length ? ` · ${parts.join(" · ")}` : ""}` : "", scope);
        writeFilterState(scope, { view, groups, tags, sort, query, more: expandedTagGroups(sheet) });
    };

    groupPanel?.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-group]");
        if (!button) return;
        const id = button.dataset.group;
        if (button.getAttribute("aria-disabled") === "true" && !groups.includes(id)) return;
        pushHistory();
        if (id === "grouped") {
            setView(view === "grouped" ? "all" : "grouped");
            return;
        }
        if (groups.includes(id)) groups = groups.filter((g) => g !== id);
        else groups = [...groups, id];
        syncGroupChips();
        syncStatuses();
        applyFilters();
    });

    tagPanel?.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-tag]");
        if (!button) return;
        const tag = button.dataset.tag;
        if (button.getAttribute("aria-disabled") === "true" && !tags.includes(tag)) return;
        pushHistory();
        if (tags.includes(tag)) tags = tags.filter((t) => t !== tag);
        else tags = [...tags, tag];
        writeSharedTags(tags, page);
        syncTagChips();
        syncStatuses();
        applyFilters();
    });

    const clearFilters = () => {
        pushHistory();
        view = "all";
        groups = [];
        tags = [];
        sort = "alpha";
        syncOrder?.("alpha");
        setFilterSearch(sheet, "", { notify: false });
        setExpandedTagGroups(sheet, []);
        writeSharedTags([], page);
        syncGroupChips();
        syncTagChips();
        syncStatuses();
        applyFilters();
        sortFilterChips(sheet, "alpha");
        applyFilterSearch(sheet, searchValue(sheet));
        showFilterToast("Filters cleared");
    };
    const clearJustSearch = () => {
        pushHistory(searchValue(sheet));
        setFilterSearch(sheet, "", { notify: false });
        applyFilters();
    };
    const applySuggestion = (value) => {
        pushHistory(searchValue(sheet));
        setFilterSearch(sheet, value, { notify: true });
    };
    const removeFilter = (kind, value) => {
        pushHistory();
        if (kind === "group") groups = groups.filter((id) => id !== value);
        else if (kind === "groups") groups = [];
        else if (kind === "tag") {
            tags = tags.filter((tag) => tag !== value);
            writeSharedTags(tags, page);
        } else if (kind === "tags") {
            tags = [];
            writeSharedTags(tags, page);
        } else if (kind === "query") setFilterSearch(sheet, "", { notify: false });
        else if (kind === "view") view = "all";
        else if (kind === "sort") {
            sort = "alpha";
            syncOrder?.("alpha");
            sortFilterChips(sheet, "alpha");
        }
        syncGroupChips();
        syncTagChips();
        syncStatuses();
        applyFilters();
    };
    clearButton?.addEventListener("click", clearFilters);
    scope.addEventListener("filtersearchbeforechange", (event) => pushHistory(event.detail?.query));
    scope.addEventListener("filtersearchchange", () => applyFilters());
    codeBox.querySelector(".empty")?.addEventListener("click", (event) => {
        if (event.target.closest(".empty-reset")) clearFilters();
        else if (event.target.closest(".empty-clear-search")) clearJustSearch();
    });

    // Tags chosen on another page are applied on a full load and again when the
    // router brings this page back, so a shared link behaves the same both ways.
    const restoreSharedTags = ({ sync = false } = {}) => {
        // On file:// an empty session state is still an object, so only real
        // filters on this page may block tags carried from another one.
        if (hasCarriedFilters(readFilterState(scope))) return;
        const shared = readSharedTags();
        const allowed = new Set([...(tagPanel?.querySelectorAll("button[data-tag]") || [])].map((b) => b.dataset.tag));
        if (!shared?.tags?.length || shared.from === page) return;
        const carried = shared.tags.filter((tag) => allowed.has(tag));
        if (!carried.length) return;
        tags = carried;
        showFilterToast(`${carried.map(tagLabel).join(", ")} kept from ${sharedPageNames[shared.from] || "another page"}`, () => {
            writeSharedTags([], page);
            tags = [];
            syncTagChips();
            syncStatuses();
            applyFilters();
            sortFilterChips(sheet, sort === "recent" ? "count" : sort);
            applyFilterSearch(sheet, searchValue(sheet));
        });
        if (sync) {
            syncTagChips();
            syncStatuses();
            applyFilters();
            sortFilterChips(sheet, sort === "recent" ? "count" : sort);
            applyFilterSearch(sheet, searchValue(sheet));
        }
    };
    window.addEventListener("routechange", () => {
        if (scope === document.querySelector("main:not([hidden])")) restoreSharedTags({ sync: true });
    });

    const saved = readFilterState(scope);
    if (saved) {
        view = saved.view;
        groups = saved.groups;
        tags = saved.tags;
        sort = saved.sort;
    }
    if (!hasCarriedFilters(saved)) restoreSharedTags();
    setFilterSearch(sheet, saved?.query || "", { notify: false });
    setExpandedTagGroups(sheet, saved?.more || []);
    syncGroupChips();
    syncTagChips();
    syncOrder?.(sort);
    syncStatuses();
    applyFilters();
    sortFilterChips(sheet, sort === "recent" ? "count" : sort);
    applyFilterSearch(sheet, searchValue(sheet));
    if (hasCarriedFilters(saved)) revealFilterSheet(sheet);
}

// Card covers are 16:9 boxes, but the source images keep their own proportions.
// Show any non-16:9 cover whole over its blurred copy; Art keeps its focal crop.
function fitCardCover(img) {
    const box = img.closest(".media");
    if (!box || box.classList.contains("contain") || img.closest('[data-zone="art"]')) return;
    if (!img.complete || !img.naturalWidth) {
        img.addEventListener("load", () => fitCardCover(img), { once: true });
        return;
    }
    const ratio = img.naturalWidth / img.naturalHeight;
    if (Math.abs(ratio - 16 / 9) > 0.02) box.classList.add("contain");
}
document.querySelectorAll(".card-cover").forEach(fitCardCover);

// Games, Art and Audio: both menus combine categories and tags.
document.querySelectorAll("[data-group-filter]").forEach((box) => whenShown(box, () => {
    const scope = box.closest("main") || document;
    const groups = [...box.querySelectorAll(".group[data-group]")];
    const tabs = scope.querySelector("[data-section-tabs]");
    const sheet = scope.querySelector(".filter-bar .filter-sheet");
    if (!groups.length || !tabs) return;
    // Grouped pages keep membership in the DOM; expose it to text search too.
    groups.forEach((group) => {
        group.querySelectorAll("[data-item]").forEach((item) => {
            if (!item.dataset.groups) item.dataset.groups = JSON.stringify([group.dataset.group]);
        });
    });
    const categoryStatus = scope.querySelector("[data-category-status]");
    setFilterStatus(categoryStatus, categoryStatus.textContent);
    const items = [...box.querySelectorAll("[data-item]")];
    items.forEach((item, i) => { item.dataset.sortIndex = i; });
    box.insertAdjacentHTML("afterbegin", allHead());
    const count = (group) => group.querySelectorAll("[data-item]").length;
    const total = groups.reduce((sum, group) => sum + count(group), 0);
    const options = groups.map((group) => ({
        id: group.dataset.group,
        title: group.querySelector("h2")?.textContent || group.dataset.group,
        count: count(group)
    }));
    tabs.innerHTML = `<legend>Category</legend>` +
        `<div class="category-chips">` +
        options.map((option) => `<button type="button" data-group="${esc(option.id)}" aria-pressed="false">${esc(option.title)}<span class="count">${option.count}</span></button>`).join("") +
        `</div><div class="category-view"><span class="category-view-label" aria-hidden="true">View</span>` +
        `<button type="button" data-group="grouped" aria-pressed="false" title="Restores the section headings">Grouped</button></div>`;
    labelFilterCounts(scope);
    labelCategoryShortcuts(scope);
    keepFilterPanelInView(scope.querySelector(".filter-bar .combined-filters"));

    const tagsOf = (item) => {
        try { return JSON.parse(item.dataset.tags || "[]"); } catch { return []; }
    };
    const tagFilters = scope.querySelector(".filter-bar .tag-filters");
    const filters = tagFilters?.querySelector(".filters");
    const filterStatus = scope.querySelector("[data-filter-status]");
    setFilterStatus(filterStatus, filterStatus?.textContent);
    buildTagFilters(filters, filterPageKey(scope), items, tagsOf);

    let view = "all";
    let activeGroups = [];
    let tags = [];
    let sort = "alpha";
    const result = ensureFilterResult(scope);
    ensureSheetApply(scope);
    const clearButton = ensureFilterClear(scope);
    const page = filterPageKey(scope);
    const groupsOf = (item) => [item.closest(".group")?.dataset.group].filter(Boolean);
    const groupLabel = (id) => {
        const button = tabs.querySelector(`button[data-group="${id}"]`);
        return button ? buttonLabel(button) : "All";
    };
    const categoryLabel = () => {
        let selected = joinedLabel(activeGroups.map(groupLabel), GROUP_MATCH, "categories");
        if (view === "grouped" && selected !== "All") selected = `Grouped + ${selected}`;
        else if (view === "grouped") selected = "Grouped";
        return selected;
    };

    const groupPanel = scope.querySelector(".filter-bar .group-filters .filters");
    ensureFilterSearch(sheet);
    const { syncOrder, syncReset } = ensurePanelTools(sheet, (id) => {
        pushHistory();
        sort = normaliseOrder(id, scope);
        applyFilters();
    }, () => clearFilters(), orderStatesFor(scope));
    ensurePanelCopyLink(sheet);
    const summary = ensureFilterSummary(scope);

    const syncGroupChips = () => {
        tabs.querySelectorAll("button[data-group]").forEach((b) => {
            const id = b.dataset.group;
            b.setAttribute("aria-pressed", String(id === "grouped" ? view === "grouped" : activeGroups.includes(id)));
        });
    };
    const syncTagChips = () => {
        filters?.querySelectorAll("button[data-tag]").forEach((b) => {
            b.setAttribute("aria-pressed", String(tags.includes(b.dataset.tag)));
        });
    };
    const syncStatuses = () => {
        setFilterStatus(categoryStatus, categoryLabel());
        setFilterStatus(filterStatus, filterStatusLabel(tags, TAG_MATCH));
        setCombinedFilterStatus(scope, categoryLabel(), filterStatusLabel(tags, TAG_MATCH));
    };

    const history = readUndoHistory(page);
    const undoButton = ensureFilterUndo(scope, () => undo());
    syncUndoButton(undoButton, history.length);
    const snapshot = () => ({ view, groups: [...activeGroups], tags: [...tags], sort, query: searchValue(sheet), more: expandedTagGroups(sheet) });
    const pushHistory = (query) => {
        history.push({ ...snapshot(), query: query ?? searchValue(sheet) });
        if (history.length > UNDO_LIMIT) history.shift();
        writeUndoHistory(page, history);
        syncUndoButton(undoButton, history.length);
    };
    const restore = (state, message = "Last filter undone") => {
        view = VIEW_IDS.has(state.view) ? state.view : "all";
        activeGroups = [...state.groups];
        tags = [...state.tags];
        sort = normaliseOrder(state.sort, scope);
        syncOrder?.(sort);
        setFilterSearch(sheet, state.query || "", { notify: false });
        setExpandedTagGroups(sheet, state.more || []);
        writeSharedTags(tags, page);
        syncGroupChips();
        syncTagChips();
        syncStatuses();
        syncUndoButton(undoButton, history.length);
        applyFilters();
        sortFilterChips(sheet, sort === "recent" ? "count" : sort);
        applyFilterSearch(sheet, searchValue(sheet));
        if (message) showFilterToast(message);
    };
    const undo = () => {
        const previous = history.pop();
        if (!previous) return;
        writeUndoHistory(page, history);
        syncUndoButton(undoButton, history.length);
        restore(previous);
    };
    document.addEventListener("keydown", (event) => {
        if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z") return;
        if (event.target instanceof Element && event.target.closest("input, textarea, [contenteditable]")) return;
        if (document.querySelector("dialog[open]")) return;
        if (scope !== (document.querySelector("main:not([hidden])") || scope)) return;
        event.preventDefault();
        undo();
    });

    const setView = (id) => {
        view = id;
        syncGroupChips();
        syncStatuses();
        applyFilters();
    };

    const applyFilters = () => {
        let shown = 0;
        const query = searchValue(sheet);
        const flat = view === "all";
        box.classList.toggle("flat", flat);
        sortShelf(scope, sort, query);
        groups.forEach((group) => {
            const groupItems = items.filter((item) => group.contains(item));
            let inGroup = 0;
            groupItems.forEach((item) => {
                const match = matchesAll(groupsOf(item), activeGroups, GROUP_MATCH)
                    && matchesAll(tagsOf(item), tags, TAG_MATCH)
                    && matchesSearch(item, query);
                item.hidden = !match;
                if (match) inGroup++;
            });
            group.hidden = inGroup === 0;
            group.classList.toggle("filtered", !flat && activeGroups.length > 0);
            setGroupHeadCount(group, inGroup);
            shown += inGroup;
        });
        box.querySelector(".empty")?.toggleAttribute("hidden", shown > 0);
        box.querySelector(".all-head")?.toggleAttribute("hidden", shown === 0);
        setGroupHeadCount(box.querySelector(".all-head"), shown);
        // syncCardTagLabels measures each strip once after ordering active tags.
        syncCardTagLabels(scope, tags);
        markSearchHits(scope, query);
        markSearchIcons(scope, query);
        sheet.dataset.projectMatches = String(shown);
        syncTagExpansion(sheet, tags);
        refreshFilterCounts(scope, items, { view, groups: activeGroups, groupsOf, tags, query });
        syncFilterChipOrder(sheet, sort, query);
        updateEmptyActions(box, {
            shown, onUndo: undo, onClearSearch: clearJustSearch, query,
            items, groups: activeGroups, tags, groupsOf, tagsOf, onRemoveTag: removeFilter,
            onSuggest: applySuggestion
        });
        const countWith = (nextGroups, nextTags, nextQuery) => items.filter((item) =>
            matchesAll(groupsOf(item), nextGroups, GROUP_MATCH)
            && matchesAll(tagsOf(item), nextTags, TAG_MATCH)
            && matchesSearch(item, nextQuery)).length;
        updateFilterSummary(summary, {
            groups: activeGroups, tags, query, view, sort, groupLabel, onRemove: removeFilter,
            countIfRemoved: (kind, value) => {
                if (kind === "group") return countWith(activeGroups.filter((id) => id !== value), tags, query);
                if (kind === "tag") return countWith(activeGroups, tags.filter((tag) => tag !== value), query);
                if (kind === "query") return countWith(activeGroups, tags, "");
                return null;
            }
        });
        syncUndoButton(undoButton, history.length);
        const filtered = activeGroups.length > 0 || tags.length > 0 || view !== "all" || !!query;
        const changed = filtered || sort !== "alpha";
        syncReset?.(changed);
        // Keep the phone bar stable: Clear belongs to filters, not to ordering.
        updateFilterFeedback(result, clearButton, shown, total, filtered, sort);
        const parts = [];
        const category = categoryLabel();
        const tagStatus = filterStatusLabel(tags, TAG_MATCH);
        if (category && category !== "All") parts.push(category);
        if (tagStatus !== "All") parts.push(tagStatus);
        if (query) parts.push(`Search: ${query}`);
        announceFilters(scope, `${parts.join(" · ") || "All"} · ${shown} ${shown === 1 ? "project" : "projects"}`);
        syncFilteredTitle(changed ? `${shown} of ${total}${parts.length ? ` · ${parts.join(" · ")}` : ""}` : "", scope);
        writeFilterState(scope, { view, groups: activeGroups, tags, sort, query, more: expandedTagGroups(sheet) });
    };

    groupPanel?.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-group]");
        if (!button) return;
        const id = button.dataset.group;
        if (button.getAttribute("aria-disabled") === "true" && !activeGroups.includes(id)) return;
        pushHistory();
        if (id === "grouped") {
            setView(view === "grouped" ? "all" : "grouped");
            return;
        }
        if (activeGroups.includes(id)) activeGroups = activeGroups.filter((g) => g !== id);
        else activeGroups = [...activeGroups, id];
        syncGroupChips();
        syncStatuses();
        applyFilters();
    });

    filters?.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-tag]");
        if (!button) return;
        const tag = button.dataset.tag;
        if (button.getAttribute("aria-disabled") === "true" && !tags.includes(tag)) return;
        pushHistory();
        if (tags.includes(tag)) tags = tags.filter((t) => t !== tag);
        else tags = [...tags, tag];
        writeSharedTags(tags, page);
        syncTagChips();
        syncStatuses();
        applyFilters();
    });

    const clearFilters = () => {
        pushHistory();
        view = "all";
        activeGroups = [];
        tags = [];
        sort = "alpha";
        syncOrder?.("alpha");
        setFilterSearch(sheet, "", { notify: false });
        setExpandedTagGroups(sheet, []);
        writeSharedTags([], page);
        syncGroupChips();
        syncTagChips();
        syncStatuses();
        applyFilters();
        sortFilterChips(sheet, "alpha");
        applyFilterSearch(sheet, searchValue(sheet));
        showFilterToast("Filters cleared");
    };
    const clearJustSearch = () => {
        pushHistory(searchValue(sheet));
        setFilterSearch(sheet, "", { notify: false });
        applyFilters();
    };
    const applySuggestion = (value) => {
        pushHistory(searchValue(sheet));
        setFilterSearch(sheet, value, { notify: true });
    };
    const removeFilter = (kind, value) => {
        pushHistory();
        if (kind === "group") activeGroups = activeGroups.filter((id) => id !== value);
        else if (kind === "groups") activeGroups = [];
        else if (kind === "tag") {
            tags = tags.filter((tag) => tag !== value);
            writeSharedTags(tags, page);
        } else if (kind === "tags") {
            tags = [];
            writeSharedTags(tags, page);
        } else if (kind === "query") setFilterSearch(sheet, "", { notify: false });
        else if (kind === "view") view = "all";
        else if (kind === "sort") {
            sort = "alpha";
            syncOrder?.("alpha");
            sortFilterChips(sheet, "alpha");
        }
        syncGroupChips();
        syncTagChips();
        syncStatuses();
        applyFilters();
    };
    clearButton?.addEventListener("click", clearFilters);
    scope.addEventListener("filtersearchbeforechange", (event) => pushHistory(event.detail?.query));
    scope.addEventListener("filtersearchchange", () => applyFilters());
    box.querySelector(".empty")?.addEventListener("click", (event) => {
        if (event.target.closest(".empty-reset")) clearFilters();
        else if (event.target.closest(".empty-clear-search")) clearJustSearch();
    });

    const restoreSharedTags = ({ sync = false } = {}) => {
        // On file:// an empty session state is still an object, so only real
        // filters on this page may block tags carried from another one.
        if (hasCarriedFilters(readFilterState(scope))) return;
        const shared = readSharedTags();
        const allowed = new Set([...(filters?.querySelectorAll("button[data-tag]") || [])].map((b) => b.dataset.tag));
        if (!shared?.tags?.length || shared.from === page) return;
        const carried = shared.tags.filter((tag) => allowed.has(tag));
        if (!carried.length) return;
        tags = carried;
        showFilterToast(`${carried.map(tagLabel).join(", ")} kept from ${sharedPageNames[shared.from] || "another page"}`, () => {
            writeSharedTags([], page);
            tags = [];
            syncTagChips();
            syncStatuses();
            applyFilters();
            sortFilterChips(sheet, sort === "recent" ? "count" : sort);
            applyFilterSearch(sheet, searchValue(sheet));
        });
        if (sync) {
            syncTagChips();
            syncStatuses();
            applyFilters();
            sortFilterChips(sheet, sort === "recent" ? "count" : sort);
            applyFilterSearch(sheet, searchValue(sheet));
        }
    };
    window.addEventListener("routechange", () => {
        if (scope === document.querySelector("main:not([hidden])")) restoreSharedTags({ sync: true });
    });

    const saved = readFilterState(scope);
    if (saved) {
        view = saved.view;
        activeGroups = saved.groups;
        tags = saved.tags;
        sort = saved.sort;
    }
    if (!hasCarriedFilters(saved)) restoreSharedTags();
    setFilterSearch(sheet, saved?.query || "", { notify: false });
    setExpandedTagGroups(sheet, saved?.more || []);
    syncGroupChips();
    syncTagChips();
    syncOrder?.(sort);
    syncStatuses();
    applyFilters();
    sortFilterChips(sheet, sort === "recent" ? "count" : sort);
    applyFilterSearch(sheet, searchValue(sheet));
    if (hasCarriedFilters(saved)) revealFilterSheet(sheet);
}));

decorateGroupHeads();

// Media carousels: image, video and any extra view can be browsed on each card.
/* The detail hero advances itself in a loop: trailers play to the end, stills
   rest for a few seconds, and only the pause control stops the tour. */
const AUTO_IMAGE_MS = 4500;
const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
let REDUCED_MOTION = motionQuery?.matches || false;
let auto = { box: null, frame: 0, elapsed: 0, last: 0, paused: false };
let autoReady = false;
let autoPausedByUser = false;

function autoButton(box, mode) {
    // The button lives in the toolbar next to the carousel, not inside it.
    const button = box?.closest(".dialog-media-shell")?.querySelector("[data-autoplay]")
        || box?.querySelector("[data-autoplay]");
    if (!button) return;
    const paused = mode !== "pause";
    button.classList.toggle("is-paused", paused);
    const label = paused ? "Resume automatic slides" : "Pause automatic slides";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.setAttribute("aria-pressed", String(!paused));
}

function stopAuto() {
    autoPausedByUser = false;
    if (auto.box) auto.box.classList.remove("auto-paused", "auto-video");
    if (auto.frame) cancelAnimationFrame(auto.frame);
    auto = { box: null, frame: 0, elapsed: 0, last: 0, paused: false, done: false };
}

function pauseAuto() {
    if (!auto.box || auto.paused) return;
    auto.paused = true;
    if (auto.frame) cancelAnimationFrame(auto.frame);
    auto.frame = 0;
    auto.box.classList.add("auto-paused");
    autoButton(auto.box, "play");
}

// A preference changed mid-session must stop motion without a reload.
motionQuery?.addEventListener?.("change", (event) => {
    REDUCED_MOTION = event.matches;
    if (!REDUCED_MOTION) return;
    pauseAuto();
    document.querySelectorAll(".card-video.playing, .audio-cover.playing video").forEach((video) => {
        video.pause();
        if (video.classList.contains("card-video") && video.readyState > 0) video.currentTime = 0;
    });
    document.querySelectorAll(".card-video.playing, .audio-cover.playing").forEach((box) => box.classList.remove("playing"));
});

function resumeAuto(manual = false) {
    if (!auto.box) return;
    if (!auto.paused && auto.frame) return;
    if (REDUCED_MOTION && !autoPausedByUser && !manual) return;
    autoPausedByUser = false;
    auto.paused = false;
    auto.last = performance.now();
    auto.box.classList.remove("auto-paused");
    autoButton(auto.box, "pause");
    auto.frame = requestAnimationFrame(autoTick);
}

function startAuto(box, manual = false) {
    stopAuto();
    autoReady = false;
    const paused = REDUCED_MOTION && !manual;
    auto = { box, frame: 0, elapsed: 0, last: performance.now(), paused };
    box.classList.remove("auto-paused", "auto-video");
    if (paused) {
        box.classList.add("auto-paused");
        autoButton(box, "play");
        return;
    }
    autoButton(box, "pause");
    auto.frame = requestAnimationFrame(autoTick);
    requestAnimationFrame(() => { autoReady = true; });
}

function advanceAuto() {
    const box = auto.box;
    if (!box) return false;
    const slides = [...box.querySelectorAll("[data-media-slide]")];
    if (!slides.length) return false;
    // The tour loops: after the last slide it starts again from the first.
    const next = (Number(box.dataset.mediaIndex || 0) + 1) % slides.length;
    if (next === Number(box.dataset.mediaIndex || 0) && slides[next].tagName === "VIDEO") {
        slides[next].currentTime = 0;
        slides[next].play().catch(() => {});
    }
    setMedia(box, next);
    auto.elapsed = 0;
    auto.last = performance.now();
    return true;
}

function autoTick(now) {
    if (!auto.box || !projectDialog.open || imageDialog.open) {
        pauseAuto();
        return;
    }
    const box = auto.box;
    auto.elapsed += now - auto.last;
    auto.last = now;
    const active = box.querySelector("[data-media-slide]:not([hidden])");
    if (!active) {
        stopAuto();
        return;
    }
    let advance = false;
    if (active.dataset.mediaKind === "youtube") {
        // A trailer has no duration we can read; let the reader control it.
        box.classList.add("auto-video");
        auto.frame = requestAnimationFrame(autoTick);
        return;
    }
    if (active.tagName === "VIDEO" && !active.error && !active.ended && active.readyState > 0) {
        // Keep the video badges hidden even when the reader pauses playback,
        // but let the tour continue on its timer instead of freezing forever.
        box.classList.add("auto-video");
        if (active.paused && auto.elapsed >= AUTO_IMAGE_MS) advance = true;
    } else {
        box.classList.remove("auto-video");
        if (auto.elapsed >= AUTO_IMAGE_MS) advance = true;
    }
    if (advance && !advanceAuto()) return;
    auto.frame = requestAnimationFrame(autoTick);
}

// Only the active slide and its two neighbours are fetched; the rest stay as
// data-src until the tour reaches them. Videos are already lazy via data-src.
function loadSlide(slide) {
    if (slide?.tagName !== "IMG" || slide.src || !slide.dataset.src) return;
    // A lazy picture that is hidden never starts to load.
    slide.loading = "eager";
    slide.src = slide.dataset.src;
}
function preloadMedia(box, index) {
    const slides = [...box.querySelectorAll("[data-media-slide]")];
    if (!slides.length) return;
    [index - 1, index, index + 1].forEach((position) => {
        loadSlide(slides[(position + slides.length) % slides.length]);
    });
}

function resetTrailer(stage) {
    const frame = stage.querySelector("iframe");
    if (frame) {
        frame.hidden = true;
        frame.removeAttribute("src");
    }
    stage.classList.remove("has-started", "is-loading");
}

function setMedia(box, index, manual = false) {
    const slides = [...box.querySelectorAll("[data-media-slide]")];
    if (!slides.length) return;
    const next = (index + slides.length) % slides.length;
    preloadMedia(box, next);
    const current = slides.find((slide) => !slide.hidden);
    if (current && current !== slides[next] && current.tagName === "VIDEO") {
        current.pause();
        if (current.readyState > 0) current.currentTime = 0;
    }
    slides.forEach((slide, i) => {
        slide.hidden = i !== next;
        // A hidden trailer goes back to its poster so its audio cannot linger.
        if (slide.dataset.mediaKind === "youtube" && slide.hidden) resetTrailer(slide);
        // Zoom is handled by the explicit expand button, not by clicking the media.
    });
    const active = slides[next];
    box.dataset.mediaIndex = String(next);
    if (manual && auto.box === box) auto.elapsed = 0;
    if (auto.box === box) {
        auto.elapsed = 0;
        auto.last = performance.now();
        // Arriving at a new slide restarts the tour, even if the video was
        // paused or the tour was stopped while the previous slide was zoomed.
        // A slide chosen by hand never restarts a tour the reader paused with
        // the button, and full screen always stays still.
        const inFullscreen = !!(document.fullscreenElement || document.webkitFullscreenElement);
        if (manual && projectDialog.open && !imageDialog.open && !autoPausedByUser && !inFullscreen
            && (auto.paused || !auto.frame)) {
            resumeAuto();
        }
    }
    if (manual) box.dataset.mediaManual = "true";
    const navSlides = slides;
    const count = box.querySelector(".media-count");
    const pos = navSlides.indexOf(active);
    const position = Math.max(pos, 0) + 1;
    if (count) {
        count.hidden = false;
        count.textContent = `${position} / ${navSlides.length}`;
        count.setAttribute("aria-label", `Media ${position} of ${navSlides.length}`);
    }
    const shell = box.closest(".dialog-media-shell");
    const toolbarCount = shell?.querySelector(".media-toolbar-count");
    if (toolbarCount) {
        toolbarCount.hidden = navSlides.length < 2;
        toolbarCount.textContent = navSlides.length > 1 ? `${position} / ${navSlides.length}` : "";
        toolbarCount.setAttribute("aria-label", navSlides.length > 1 ? `Media ${position} of ${navSlides.length}` : "");
    }
    shell?.querySelectorAll("[data-media-expand]").forEach((expandBtn) => {
        // YouTube trailers open in the cinema view too, in their own player.
        const isVideo = active.tagName === "VIDEO" || active.dataset.mediaKind === "youtube";
        expandBtn.hidden = false;
        const label = isVideo ? "Cinema view of this video" : "Cinema view of this image";
        expandBtn.setAttribute("aria-label", label);
        expandBtn.title = label;
    });
    shell?.querySelectorAll("[data-media-pick]").forEach((btn) => {
        const on = Number(btn.dataset.mediaPick) === next;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", String(on));
        if (on) btn.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    });
    if (shell) syncCinemaButtons();
    if (active.tagName === "IMG") {
        const src = active.currentSrc || active.src;
        if (src) {
            const url = `url("${src.replace(/"/g, '\\"')}")`;
            box.style.setProperty("--cover", url);
            const backdrop = box.querySelector(".media-backdrop");
            if (backdrop) backdrop.style.backgroundImage = url;
        }
    }
    if (active.dataset.mediaKind === "youtube") {
        const src = active.dataset.poster;
        if (src) {
            const url = `url("${src.replace(/"/g, '\\"')}")`;
            box.style.setProperty("--cover", url);
            const backdrop = box.querySelector(".media-backdrop");
            if (backdrop) backdrop.style.backgroundImage = url;
        }
        return;
    }
    if (active.tagName === "VIDEO") {
        if (!active.src) active.src = active.dataset.src;
        active.play().catch(() => {});
    }
}

function stepMedia(box, step) {
    const slides = [...box.querySelectorAll("[data-media-slide]")];
    if (!slides.length) return;
    setMedia(box, Number(box.dataset.mediaIndex || 0) + step, box.classList.contains("dialog-media"));
}

// Make the first card slide real: trailers start as data-src so inactive ones
// never load. Only the visible page is restored after a route change.
function syncCardCarousels(visibleOnly = false) {
    const scope = visibleOnly
        ? "main:not([hidden]) .card-media[data-media-carousel]"
        : ".card-media[data-media-carousel]";
    document.querySelectorAll(scope).forEach((box) => setMedia(box, Number(box.dataset.mediaIndex || 0)));
}

// A trailer left playing on a card must not follow the reader to another page.
window.addEventListener("routechange", () => {
    document.querySelectorAll("main[hidden] .trailer-stage.has-started").forEach(resetTrailer);
    syncCardCarousels(true);
});

document.addEventListener("click", (event) => {
    const arrow = event.target.closest("[data-media-step]");
    if (!arrow) return;
    const box = arrow.closest("[data-media-carousel]");
    if (box) stepMedia(box, Number(arrow.dataset.mediaStep));
});

// Keep the thumbnail until YouTube really loads, so a slow or blocked embed
// never looks like the video vanished. Browsers allow autoplay only muted.
document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-trailer-play]");
    if (!button) return;
    event.stopPropagation();
    const stage = button.closest(".trailer-stage");
    const frame = stage?.querySelector("iframe");
    if (!stage || !frame) return;
    if (!frame.hasAttribute("src")) frame.src = `${frame.dataset.src}&autoplay=1&mute=1`;
    stage.classList.add("is-loading");
});

// load/error do not bubble, but their capture phase reaches document.
const trailerLoaded = (event) => {
    const frame = event.target;
    if (!(frame instanceof HTMLIFrameElement) || !frame.classList.contains("trailer-frame")) return;
    const stage = frame.closest(".trailer-stage");
    if (!stage || !stage.classList.contains("is-loading")) return;
    stage.classList.remove("is-loading");
    stage.classList.add("has-started");
    frame.hidden = false;
    frame.focus({ preventScroll: true });
};
document.addEventListener("load", trailerLoaded, true);
document.addEventListener("error", trailerLoaded, true);

document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-autoplay]");
    if (!button) return;
    const shell = button.closest(".dialog-media-shell");
    const box = shell?.querySelector("[data-media-carousel]") || button.closest(".dialog-media");
    if (!box) return;
    event.stopPropagation();
    if (auto.box !== box) {
        startAuto(box, true);
        return;
    }
    if (auto.paused || !auto.frame) {
        autoPausedByUser = false; // explicit user resume
        resumeAuto(true);
    } else {
        autoPausedByUser = true;
        pauseAuto();
    }
});

// Full-size image viewer opened from a card or from the project dialog.
const imageDialog = document.createElement("dialog");
imageDialog.className = "image-lightbox";
imageDialog.setAttribute("aria-label", "Enlarged image");
imageDialog.innerHTML = `<span class="lightbox-backdrop" aria-hidden="true"></span>
    <div class="lightbox-bar">
        <p class="lightbox-bar-title"></p>
        <button type="button" class="lightbox-close" data-image-close aria-label="Close enlarged image" title="Close enlarged image"><svg class="dialog-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>
    <div class="lightbox-stage">
        <button type="button" class="dialog-arrow lightbox-arrow lightbox-prev" data-image-step="-1" aria-label="Previous image" title="Previous image"><svg class="media-chevron tall-chevron" viewBox="0 0 32 48" aria-hidden="true"><path d="M25 6 8 24l17 18"/></svg></button>
        <img class="lightbox-image" alt="" decoding="sync" role="button" tabindex="0" aria-label="Close enlarged image" title="Click to close" data-image-close>
        <video class="lightbox-video" controls muted loop playsinline hidden aria-label="Enlarged video"></video>
        <iframe class="lightbox-youtube" title="Enlarged trailer" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" hidden></iframe>
        <button type="button" class="dialog-arrow lightbox-arrow lightbox-next" data-image-step="1" aria-label="Next image" title="Next image"><svg class="media-chevron tall-chevron" viewBox="0 0 32 48" aria-hidden="true"><path d="M7 6 24 24 7 42"/></svg></button>
        <div class="fs-controls">
            <button type="button" class="media-tool fs-tool" data-image-exit-fs aria-label="Cinema view" title="Cinema view"><svg class="dialog-chevron" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7.5 5v14M16.5 5v14M3 9.7h4.5M3 14.3h4.5M16.5 9.7H21M16.5 14.3H21"/></svg></button>
            <button type="button" class="media-tool fs-tool" data-image-exit-fs aria-label="Exit full screen" title="Exit full screen"><svg class="dialog-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/></svg></button>
        </div>
    </div>
    <div class="lightbox-bottom-bar">
        <p class="lightbox-count" aria-live="polite"></p>
        <button type="button" class="lightbox-cinema" data-image-cinema-exit aria-label="Exit cinema view" title="Exit cinema view" aria-pressed="true"><svg class="dialog-chevron" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7.5 5v14M16.5 5v14M3 9.7h4.5M3 14.3h4.5M16.5 9.7H21M16.5 14.3H21"/></svg></button>
        <button type="button" class="lightbox-fullscreen" data-image-fullscreen aria-label="Full screen" title="Full screen" aria-pressed="false">
            <svg class="dialog-chevron icon-enter" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>
            <svg class="dialog-chevron icon-exit" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/></svg>
        </button>
    </div>`;
document.body.appendChild(imageDialog);
let imageOpener = null;
let imageBox = null;
let imageSlides = [];
let imageIndex = 0;
let imageStepped = false;

function startZoomVideo(video) {
    video.play().catch(() => {
        video.addEventListener("loadeddata", () => video.play().catch(() => {}), { once: true });
    });
}

// The cinema view reuses one <img>/<video>, so restart the fade by hand on each change.
function fadeIn(element) {
    element.classList.remove("media-fade");
    void element.offsetWidth;
    element.classList.add("media-fade");
}

// Counts the changes, so a picture that loads late never replaces a newer one.
let imageRequest = 0;
const slideSource = (slide) => slide.currentSrc || slide.src || slide.dataset.src;
const setMediaRatio = (width, height) => {
    const ratio = width && height ? width / height : 16 / 9;
    imageDialog.style.setProperty("--media-ratio", Math.min(3.2, Math.max(0.45, ratio)).toFixed(4));
};
// The next and previous pictures load ahead, so stepping through them is immediate.
function preloadNeighbours() {
    [1, -1].forEach((step) => loadSlide(imageSlides[(imageIndex + step + imageSlides.length) % imageSlides.length]));
}

function renderImage() {
    const slide = imageSlides[imageIndex];
    if (!slide) return;
    const request = ++imageRequest;
    const isYoutube = slide.dataset.mediaKind === "youtube";
    const isVideo = slide.tagName === "VIDEO" || isYoutube;
    const img = imageDialog.querySelector(".lightbox-image");
    const video = imageDialog.querySelector(".lightbox-video");
    const youtube = imageDialog.querySelector(".lightbox-youtube");
    // YouTube trailers play in their own frame; leaving them stops the sound.
    const trailerSrc = isYoutube ? slide.querySelector(".trailer-frame")?.dataset.src || "" : "";
    if (!isYoutube && youtube.hasAttribute("src")) youtube.removeAttribute("src");
    youtube.hidden = !isYoutube;
    const backdrop = imageDialog.querySelector(".lightbox-backdrop");
    const count = imageDialog.querySelector(".lightbox-count");
    const src = slideSource(slide);
    if (isVideo) setMediaRatio(slide.videoWidth, slide.videoHeight);

    if (isYoutube) {
        img.hidden = true;
        img.removeAttribute("src");
        video.pause();
        video.hidden = true;
        video.removeAttribute("src");
        const next = `${trailerSrc}&autoplay=1`;
        if (youtube.getAttribute("src") !== next) youtube.src = next;
        youtube.title = slide.querySelector(".trailer-frame")?.title || "Trailer";
        const poster = slide.dataset.poster || "";
        backdrop.style.backgroundImage = poster ? `url("${poster.replace(/"/g, "%22")}")` : "none";
        fadeIn(youtube);
    } else if (isVideo) {
        img.hidden = true;
        img.removeAttribute("src");
        video.hidden = false;
        if (video.getAttribute("src") !== src) {
            video.pause();
            video.src = src;
            video.load();
            startZoomVideo(video);
        } else if (video.paused) {
            startZoomVideo(video);
        }
        backdrop.style.backgroundImage = "none";
        fadeIn(video);
    } else {
        // An <img> keeps painting its old picture until the new one has loaded. So the new one
        // is loaded apart, and only then swapped in and faded; until then the old one stays.
        const loaded = new Image();
        const show = () => {
            if (request !== imageRequest) return;
            video.pause();
            video.hidden = true;
            video.removeAttribute("src");
            video.load();
            const width = loaded.naturalWidth;
            const height = loaded.naturalHeight;
            setMediaRatio(width, height);
            if (width && height) {
                img.setAttribute("width", width);
                img.setAttribute("height", height);
            } else {
                img.removeAttribute("width");
                img.removeAttribute("height");
            }
            img.hidden = false;
            img.src = src;
            img.alt = slide.alt || "";
            fadeIn(img);
            backdrop.style.backgroundImage = `url("${src.replace(/"/g, "%22")}")`;
            preloadNeighbours();
        };
        video.pause();
        loaded.src = src;
        // Opening the viewer: nothing to keep on screen, and no picture left from last time.
        if (!imageDialog.open) {
            img.removeAttribute("src");
            show();
        } else loaded.decode().then(show, show);
    }

    const imageTitle = (slide.alt?.trim()
        || slide.closest("[data-project], .card, .game, .audio-card")?.querySelector("h2, h3, .audio-title")?.textContent.trim()
        || document.querySelector(".project-dialog .dialog-title h2")?.textContent.trim()
        || "media").slice(0, 80).replace(/\s+/g, " ").trim();
    imageDialog.setAttribute("aria-label", isVideo ? `Enlarged video: ${imageTitle}` : `Enlarged image: ${imageTitle}`);
    video.setAttribute("aria-label", `Enlarged video: ${imageTitle}`);
    const barTitle = imageDialog.querySelector(".lightbox-bar-title");
    if (barTitle) {
        const projectEl = slide.closest?.("[data-project]") || imageBox?.closest?.("[data-project]");
        const p = projectEl?.dataset?.project ? projectsById.get(projectEl.dataset.project) : null;
        const name = p?.title || imageTitle;
        const kind = isVideo ? "Video" : "Image";
        barTitle.textContent = name ? (name + " - " + kind) : kind;
        barTitle.title = barTitle.textContent;
    }
    syncImageFullscreen();
    const noun = isVideo ? "video" : "image";
    imageDialog.querySelectorAll("[data-image-step]").forEach((button) => {
        const label = `${button.dataset.imageStep === "-1" ? "Previous" : "Next"} ${noun}`;
        button.setAttribute("aria-label", label);
        button.title = label;
    });
    count.textContent = `${imageIndex + 1} / ${imageSlides.length}`;
    count.setAttribute("aria-label", `Image ${imageIndex + 1} of ${imageSlides.length}`);
    count.hidden = imageSlides.length < 2;
    const bottomBar = imageDialog.querySelector(".lightbox-bottom-bar");
    // The bar always holds the cinema button that leaves this view.
    if (bottomBar) bottomBar.hidden = false;
    imageDialog.querySelectorAll("[data-image-step]").forEach((button) => {
        button.hidden = imageSlides.length < 2;
    });
}

async function openImage(opener, box, slide) {
    pauseAuto();
    imageSlides = [...box.querySelectorAll("[data-media-slide]")];
    if (!imageSlides.length) return;
    imageIndex = Math.max(imageSlides.indexOf(slide), 0);
    imageOpener = slide;
    imageBox = box;
    imageStepped = false;
    const zone = slide.closest("[data-zone]")?.dataset.zone || document.body.dataset.zone || "";
    imageDialog.style.setProperty("--card-accent", zone ? `var(--zone-${zone})` : "var(--zone-accent)");
    if (slide.tagName === "IMG") {
        await Promise.race([
            slide.decode().catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, 250))
        ]);
    }
    renderImage();
    imageOpener.focus({ preventScroll: true });
    imageDialog.showModal();
    syncImageFullscreen();
}

// Image/video zoom is opened only via the explicit expand button in the media toolbar.

function stepZoom(step) {
    if (imageSlides.length < 2) return;
    imageIndex = (imageIndex + step + imageSlides.length) % imageSlides.length;
    imageStepped = true;
    renderImage();
}

imageDialog.addEventListener("click", (event) => {
    if (event.target === imageDialog) {
        imageDialog.close();
        return;
    }
    const step = event.target.closest("[data-image-step]");
    if (step) {
        stepZoom(Number(step.dataset.imageStep));
        return;
    }
    const full = event.target.closest("[data-image-fullscreen]");
    if (full) {
        event.preventDefault();
        event.stopPropagation();
        const doc = document;
        const fsEl = doc.fullscreenElement || doc.webkitFullscreenElement;
        if (fsEl) {
            const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
            if (exit) Promise.resolve(exit.call(doc)).catch(() => {});
        } else {
            // Full screen shows only the picture and the two arrows.
            const target = imageDialog.querySelector(".lightbox-stage");
            const req = target.requestFullscreen || target.webkitRequestFullscreen;
            if (req) Promise.resolve(req.call(target)).catch(() => {});
        }
        return;
    }
    // The cinema button in the bottom bar leaves the cinema view.
    if (event.target.closest("[data-image-cinema-exit]")) {
        imageDialog.close();
        return;
    }
    // Both corner tools of the clean full screen lead back to the cinema view.
    if (event.target.closest("[data-image-exit-fs]")) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) Promise.resolve(exit.call(document)).catch(() => {});
        return;
    }
    // In full screen a click on the picture must not close the viewer behind it.
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    if (event.target.closest("[data-image-close]")) imageDialog.close();
});
// A YouTube trailer has its own full-screen button. Ours would sit under it:
// leaving YouTube's full screen then lands in ours, which feels stuck. So on a
// trailer only YouTube's button is offered (ours stays only to leave it).
function isTrailerSlide(slide) {
    return slide?.dataset?.mediaKind === "youtube";
}
function syncImageFullscreen() {
    const btn = imageDialog.querySelector("[data-image-fullscreen]");
    if (!btn) return;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    const on = !!fsEl && imageDialog.contains(fsEl);
    const canFull = !!(imageDialog.requestFullscreen || imageDialog.webkitRequestFullscreen);
    btn.hidden = !canFull || (isTrailerSlide(imageSlides[imageIndex]) && !on);
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", on ? "Exit full screen" : "Full screen");
    btn.title = on ? "Exit full screen" : "Full screen";
}
function syncCinemaButtons() {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    document.querySelectorAll("[data-media-cinema]").forEach((btn) => {
        const shell = btn.closest(".dialog-media-shell");
        const on = !!fsEl && fsEl === shell;
        const active = shell?.querySelector("[data-media-slide]:not([hidden])");
        const canFull = !!(shell?.requestFullscreen || shell?.webkitRequestFullscreen);
        btn.hidden = !canFull || (isTrailerSlide(active) && !on);
        btn.setAttribute("aria-pressed", String(on));
        btn.setAttribute("aria-label", on ? "Exit full screen" : "Full screen");
        btn.title = on ? "Exit full screen" : "Full screen";
    });
}
// The element that was full screen before the latest change.
let lastFullscreen = null;
function onFullscreenChange(){
    syncImageFullscreen();
    syncCinemaButtons();
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    // Leaving YouTube's full screen while ours was under it leaves both, so one
    // click on YouTube's button always brings the page back.
    const leftTrailer = lastFullscreen?.matches?.(".trailer-frame, .lightbox-youtube");
    lastFullscreen = fsEl || null;
    if (leftTrailer && fsEl?.matches?.(".dialog-media-shell, .lightbox-stage")) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) Promise.resolve(exit.call(document)).catch(() => {});
        return;
    }
    if (fsEl) {
        // Automatic slide changes are distracting in fullscreen/cinema mode.
        if (auto.box && !auto.paused) pauseAuto();
    } else {
        // Resume only if the user didn't pause manually.
        if (!autoPausedByUser && auto.box && projectDialog.open && (auto.paused || !auto.frame)) {
            resumeAuto();
        }
    }
}
document.addEventListener("fullscreenchange", onFullscreenChange);
document.addEventListener("webkitfullscreenchange", onFullscreenChange);

imageDialog.addEventListener("keydown", (event) => {
    if (event.target instanceof Element && event.target.closest("input, textarea, select, video, audio, [contenteditable]")) return;
    if ((event.key === "Enter" || event.key === " ") && event.target.closest?.("[data-image-close]")) {
        event.preventDefault();
        imageDialog.close();
        return;
    }
    if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepZoom(-1);
    }
    if (event.key === "ArrowRight") {
        event.preventDefault();
        stepZoom(1);
    }
});

/* A horizontal touch swipe steps through the same slides as the arrows. Touch
   events are handled directly so mobile Safari and Chrome behave the same.
   Vertical scrolling stays with the browser; only a decided horizontal move
   is used, and the click that follows it is swallowed. */
let swipeState = null;
let clickSuppressedUntil = 0;
const SWIPE_MIN = 44;

function clearClickSuppression() {
    clickSuppressedUntil = 0;
}

/* A real tap produces a click after touchend, sometimes hundreds of ms later on
   iOS. Suppress that one click, but clear it as soon as a new touch begins.
   Don't swallow explicit control buttons (close/fullscreen/arrows). */
document.addEventListener("click", (event) => {
    if (Date.now() >= clickSuppressedUntil) return;
    if (event.target.closest("[data-image-close], [data-image-fullscreen], [data-image-step], .lightbox-close, .lightbox-arrow, .lightbox-fullscreen, .lightbox-cinema, .dialog-close, .dialog-step, .media-arrow, .hero-dot, .hero-pause, .media-tool, .fs-tool, [data-media-expand], [data-media-cinema]")) return;
    clickSuppressedUntil = 0;
    event.preventDefault();
    event.stopPropagation();
}, true);

function swipeTarget(el, clientY) {
    if (!el || typeof el.closest !== "function") return null;
    if (el.closest(".media-arrow, .dialog-step, .lightbox-close, .lightbox-arrow, .lightbox-fullscreen, [data-image-fullscreen]")) return null;

    const stage = el.closest(".image-lightbox .lightbox-stage");
    if (stage && imageDialog.open) {
        const video = imageDialog.querySelector(".lightbox-video");
        if (!video.hidden) {
            const rect = video.getBoundingClientRect();
            if (clientY > rect.bottom - 48) return null;
        }
        return { kind: "zoom", el: stage };
    }

    const card = el.closest(".media-open");
    if (card) return { kind: "card", el: card };

    const box = el.closest("[data-media-carousel]");
    if (!box) {
        if (projectDialog.open && el.closest(".project-dialog")
            && !el.closest("a, button, input, textarea, select, video, audio, .dialog-scrollbar")) {
            return { kind: "project", el: projectDialog };
        }
        return null;
    }
    const video = el.closest("video[data-media-slide]");
    if (video && video.controls) {
        const rect = video.getBoundingClientRect();
        if (clientY > rect.bottom - 48) return null;
    }
    return { kind: "carousel", el: box };
}

function beginSwipe(el, id, x, y) {
    if (swipeState) return;
    clearClickSuppression();
    const target = swipeTarget(el, y);
    if (!target) return;
    swipeState = { ...target, id, x, y, active: false };
}

function moveSwipe(id, x, y, event) {
    if (!swipeState || swipeState.id !== id) return;
    const dx = x - swipeState.x;
    const dy = y - swipeState.y;
    if (!swipeState.active && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        swipeState.active = true;
    }
    if (swipeState.active && event.cancelable) event.preventDefault();
}

function endSwipe(id, x, y) {
    if (!swipeState || swipeState.id !== id) return;
    const state = swipeState;
    swipeState = null;
    if (!state.active) return;
    const dx = x - state.x;
    const dy = y - state.y;
    if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    clickSuppressedUntil = Date.now() + 500;
    if (state.kind === "card") return;
    const step = dx < 0 ? 1 : -1;
    if (state.kind === "project") stepProject(step);
    else if (state.kind === "zoom") stepZoom(step);
    else stepMedia(state.el, step);
}

document.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    beginSwipe(event.target, touch.identifier, touch.clientX, touch.clientY);
}, { passive: true });

document.addEventListener("touchmove", (event) => {
    if (!swipeState) return;
    const touch = [...event.touches].find((item) => item.identifier === swipeState.id);
    if (touch) moveSwipe(swipeState.id, touch.clientX, touch.clientY, event);
}, { passive: false });

document.addEventListener("touchend", (event) => {
    if (!swipeState) return;
    const touch = [...event.changedTouches].find((item) => item.identifier === swipeState.id);
    if (touch) endSwipe(swipeState.id, touch.clientX, touch.clientY);
});

document.addEventListener("touchcancel", (event) => {
    if (swipeState && [...event.changedTouches].some((item) => item.identifier === swipeState.id)) {
        swipeState = null;
    }
});

document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    pauseAuto();
    document.querySelectorAll(".card-video.playing").forEach((video) => {
        video.classList.remove("playing");
        video.pause();
    });
    document.querySelectorAll(".audio-cover.playing").forEach((box) => {
        box.classList.remove("playing");
        box.querySelector("video")?.pause();
    });
});

// A transient focus must not light up the card it belongs to, whether it comes
// from a closed viewer or from pressing arrow keys over an already focused control.
function quietFocus(target) {
    if (!target || target.classList.contains("focus-quiet")) return;
    target.classList.add("focus-quiet");
    target.addEventListener("blur", () => target.classList.remove("focus-quiet"), { once: true });
}

function restoreFocusSafely(target) {
    if (!target) return;
    quietFocus(target);
    target.focus({ preventScroll: true });
}

document.addEventListener("keydown", (event) => {
    if (event.key.startsWith("Arrow")) quietFocus(document.activeElement);
});

imageDialog.addEventListener("close", () => {
    imageRequest++;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl && imageDialog.contains(fsEl)) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) Promise.resolve(exit.call(document)).catch(() => {});
    }
    const video = imageDialog.querySelector(".lightbox-video");
    video.pause();
    video.removeAttribute("src");
    video.load();
    const youtube = imageDialog.querySelector(".lightbox-youtube");
    youtube.removeAttribute("src");
    youtube.hidden = true;
    // Whatever was last shown in the zoom becomes the image in the sheet behind it.
    const chosen = imageSlides[imageIndex];
    if (imageStepped && imageBox?.isConnected && chosen?.isConnected) {
        setMedia(imageBox, imageIndex);
        imageOpener = chosen;
    }
    imageBox = null;
    imageStepped = false;
    // Closing the viewer returns to the tour unless the reader paused it
    // explicitly with the button.
    if (!autoPausedByUser && auto.box && projectDialog.open && (auto.paused || !auto.frame)) {
        resumeAuto();
    }
    // The slide can be hidden by the auto tour while zoomed. Return focus to a
    // stable control inside the sheet so arrow keys still change projects.
    const returnTo = projectDialog.open
        ? projectDialog.querySelector(".dialog-close")
        : imageOpener;
    requestAnimationFrame(() => restoreFocusSafely(returnTo));
});

// Short muted previews run only for a fine pointer or keyboard focus, and never
// for reduced motion or data saving. The video has no src until one happens.
const finePointer = window.matchMedia?.("(hover: hover) and (pointer: fine)");
const dataQuery = window.matchMedia?.("(prefers-reduced-data: reduce)");
const saveData = () => !!dataQuery?.matches || navigator.connection?.saveData === true;
const canPreview = () => !REDUCED_MOTION && !saveData() && (finePointer?.matches ?? true);

// Home figures and timeline.
document.querySelectorAll(".intro").forEach((intro) => whenShown(intro, () => {
    createStats({ projects: window.PROJECTS || [], reducedMotion: () => REDUCED_MOTION });
    createTimeline({
        projects: window.PROJECTS || [],
        picture: (path) => asset(thumbOf(path) || path)
    });
}));
createMasonry();
// Section pages glow softly in their own colour family.
createAmbient();

// Every project with a gameplay clip joins the hero reel, games first.
createHeroReel({
    clips: (window.PROJECTS || [])
        .filter((p) => p.video)
        .sort((a, b) => (a.kind === "game" ? 0 : 1) - (b.kind === "game" ? 0 : 1))
        .map((p) => ({ src: asset(p.video), title: p.title, href: itemPage(p) })),
    reducedMotion: () => REDUCED_MOTION,
    saveData,
    motionQuery
});

// Scrolling away with a still pointer must not leave a preview running unseen.
// One observer serves every card; the map holds each element's cancel hooks.
let offscreenObserver = null;
const offscreenStops = new Map();
const previewCleanups = [];
function pauseOffscreen(el, stop) {
    if (!("IntersectionObserver" in window)) return () => {};
    if (!offscreenObserver) {
        offscreenObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) return;
                [...(offscreenStops.get(entry.target) || [])].forEach((fn) => fn());
            });
        });
    }
    if (!offscreenStops.has(el)) {
        offscreenStops.set(el, new Set());
        offscreenObserver.observe(el);
    }
    const stops = offscreenStops.get(el);
    stops.add(stop);
    return () => {
        stops.delete(stop);
        if (stops.size) return;
        offscreenObserver.unobserve(el);
        offscreenStops.delete(el);
    };
}
// A quick pass of the mouse must not download or flash a video.
const PREVIEW_DELAY = 120;
function wirePreview(el, { start, stop, arrowGuard = false }) {
    let timer = 0;
    const controller = new AbortController();
    const cancel = () => { clearTimeout(timer); timer = 0; stop(); };
    const options = { signal: controller.signal };
    el.addEventListener("pointerenter", () => {
        clearTimeout(timer);
        if (!canPreview()) return;
        timer = setTimeout(() => { timer = 0; start(); }, PREVIEW_DELAY);
    }, options);
    el.addEventListener("pointerleave", cancel, options);
    el.addEventListener("pointerout", (event) => {
        if (!el.contains(event.relatedTarget)) cancel();
    }, options);
    el.addEventListener("pointercancel", cancel, options);
    el.addEventListener("focusin", (event) => {
        if (arrowGuard && event.target.closest(".media-arrow")) return;
        if (!el.matches(":focus-visible")) return;
        clearTimeout(timer);
        timer = 0;
        start();
    }, options);
    el.addEventListener("focusout", (event) => {
        if (!el.contains(event.relatedTarget)) cancel();
    }, options);
    const release = pauseOffscreen(el, cancel);
    return () => {
        controller.abort();
        clearTimeout(timer);
        release();
        stop();
    };
}
function stopAllPreviews() {
    document.querySelectorAll(".card, .game, .audio-card").forEach((el) => {
        el.dispatchEvent(new PointerEvent("pointerleave"));
        el.dispatchEvent(new Event("focusout"));
    });
    document.querySelectorAll(".card-video, .audio-cover video").forEach((video) => {
        try { video.pause(); } catch {}
    });
    document.querySelectorAll(".card-video.playing, .audio-cover.playing").forEach((el) => el.classList.remove("playing"));
}

window.addEventListener("pagehide", () => {
    while (previewCleanups.length) previewCleanups.pop()();
});
dataQuery?.addEventListener?.("change", (event) => {
    if (!event.matches) return;
    document.querySelectorAll(".card-video.playing, .audio-cover.playing video").forEach((video) => video.pause());
    document.querySelectorAll(".card-video.playing, .audio-cover.playing").forEach((el) => el.classList.remove("playing"));
});
document.querySelectorAll(".card, .game").forEach((el) => {
    const video = el.querySelector(".card-video");
    if (video) {
        let wantsPreview = false;
        const start = () => {
            if (!canPreview()) return;
            wantsPreview = true;
            if (!video.src) video.src = video.dataset.src;
            video.play().then(() => {
                if (wantsPreview) video.classList.add("playing");
                else {
                    video.pause();
                    if (video.readyState > 0) video.currentTime = 0;
                }
            }).catch(() => {});
        };
        const stop = () => {
            wantsPreview = false;
            video.classList.remove("playing");
            video.pause();
            if (video.readyState > 0) video.currentTime = 0;
        };
        previewCleanups.push(wirePreview(el, { start, stop, arrowGuard: true }));
    }
});
document.querySelectorAll(".audio-card").forEach((el) => {
    const box = el.querySelector(".audio-cover");
    const video = box && box.querySelector("video");
    if (!video) return;
    let wantsPreview = false;
    const start = () => {
        if (!canPreview()) return;
        wantsPreview = true;
        if (!video.src) video.src = video.dataset.src;
        video.play().then(() => {
            const hovering = el.matches(":hover");
            const focused = el.contains(document.activeElement) && (document.activeElement?.matches?.(":focus-visible") ?? false);
            if (wantsPreview && (hovering || focused)) box.classList.add("playing");
            else {
                box.classList.remove("playing");
                video.pause();
            }
        }).catch(() => {});
    };
    const stop = () => {
        wantsPreview = false;
        box.classList.remove("playing");
        video.pause();
    };
    previewCleanups.push(wirePreview(el, { start, stop }));
});

// Project details: click a card (or its Details button) to see the full project.
const projectsById = new Map([...(window.PROJECTS || []), homeArtProject].map((p) => [p.id, p]));
(window.AUDIO_ITEMS || []).forEach((a) => {
    projectsById.set(a.id, {
        id: a.id,
        isAudio: true,
        title: a.title,
        meta: a.meta,
        summary: a.summary,
        tags: a.tags || [],
        image: a.cover,
        coverVideo: a.coverVideo,
        preview: a.preview,
        tracks: a.tracks || [],
        extra: a.extra,
        soundcloud: a.soundcloud,
        links: [
            ...(a.links || []),
            ...(a.link ? [{ kind: "view", label: "See it on Games", url: new URL(a.link, siteBase).href }] : [])
        ]
    });
});
// Art gallery pieces get the same detail sheet as the Home art card.
document.querySelectorAll(".gallery [data-cover]").forEach((button) => {
    const li = button.closest("li");
    const img = button.querySelector("img");
    if (!li || !img) return;
    const thumbPath = String(img.getAttribute("src") || "").replace(/^\.\.\//, "");
    const fullPath = String(img.dataset.full || "").replace(/^\.\.\//, "");
    if (thumbPath && fullPath) {
        const wide = window.THUMB_WIDE?.[fullPath];
        img.setAttribute("srcset", wide
            ? `${esc(asset(thumbPath))} 640w, ${esc(asset(wide))} 960w`
            : `${esc(asset(thumbPath))} 1x, ${esc(asset(fullPath))} 2x`);
        if (wide) img.setAttribute("sizes", CARD_SIZES);
    }
    const id = `art-${button.dataset.cover}`;
    const caption = li.querySelector("figcaption")?.cloneNode(true);
    caption?.querySelector("strong")?.remove();
    projectsById.set(id, {
        id,
        kind: "art",
        title: li.querySelector("figcaption strong")?.textContent.trim() || img.alt,
        // The heading also holds a project count; only its own text names the section.
        meta: li.closest(".group")?.querySelector("h2")?.firstChild?.textContent.trim() || "Art",
        summary: caption?.textContent.trim() || "",
        tags: JSON.parse(li.dataset.tags || "[]"),
        image: (img.dataset.full || img.getAttribute("src")).replace(/^\.\.\//, ""),
        alt: img.alt,
        contain: true,
        links: li.dataset.link ? [{ kind: "artstation", label: "See it on ArtStation", url: li.dataset.link }] : []
    });
    li.dataset.project = id;
});

const projectDialog = document.createElement("dialog");
projectDialog.className = "project-dialog";
projectDialog.setAttribute("aria-label", "Project details");
// A small top bar (Steam-like) stays above the content for every project.
const dialogClose = `<form method="dialog" class="dialog-close-form"><button type="submit" class="dialog-close" autofocus aria-label="Close project details" aria-keyshortcuts="Escape" title="Close project details"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></form>`;
const dialogPager = `<div class="dialog-pager" role="group" aria-label="Project navigation" aria-keyshortcuts="ArrowLeft ArrowRight">
        <button type="button" class="dialog-step" data-dialog-step="-1" aria-label="Previous project" aria-keyshortcuts="ArrowLeft" title="Previous project"><svg class="dialog-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg></button>
        <p class="dialog-bar-title" aria-hidden="true"></p>
        <span class="dialog-counter" aria-live="polite"></span>
        <button type="button" class="dialog-step" data-dialog-step="1" aria-label="Next project" aria-keyshortcuts="ArrowRight" title="Next project"><svg class="dialog-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 17 12l-8 8"/></svg></button>
    </div>`;
const shareLabel = canNativeShare() ? "Share" : "Copy link";
const shareTitle = `${canNativeShare() ? "Share this project" : "Copy a link to this project"} (C)`;
const dialogTools = `<div class="dialog-tools">
        <button type="button" class="button ghost small dialog-copy" data-dialog-copy title="${shareTitle}" aria-label="${shareTitle}" aria-keyshortcuts="C"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#share"></use></svg><span class="dialog-copy-label">${shareLabel}</span></button>
        <span class="visually-hidden" data-copy-status aria-live="polite"></span>
    </div>`;
projectDialog.innerHTML = `<div class="dialog-bar">
        <div class="dialog-bar-left">${dialogTools}</div>
        ${dialogPager}
        ${dialogClose}
    </div>
    <div class="dialog-scroll" id="dialog-scroll"><div class="dialog-content"></div></div>
    <div class="dialog-scrollbar" role="scrollbar" tabindex="-1" aria-label="Scroll project details" aria-controls="dialog-scroll" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>`;
document.body.appendChild(projectDialog);
const dialogScroll = projectDialog.querySelector(".dialog-scroll");
const dialogScrollbar = projectDialog.querySelector(".dialog-scrollbar");
const dialogThumb = dialogScrollbar.firstElementChild;
const scrollRange = () => Math.max(0, dialogScroll.scrollHeight - dialogScroll.clientHeight);

// A thin bar drawn over the edge: no reserved gutter, so the pager never shifts.
// Thumbnail strips show their arrows only when the thumbnails do not all fit.
function fitMediaStrips(root) {
    root.querySelectorAll(".media-strip").forEach((strip) => {
        const track = strip.querySelector(".media-strip-track");
        strip.classList.toggle("is-fit", !!track && track.scrollWidth <= track.clientWidth + 1);
    });
}
addEventListener("resize", () => { if (projectDialog.open) fitMediaStrips(projectDialog); });

function updateDialogScrollbar() {
    const range = scrollRange();
    dialogScrollbar.hidden = range < 2;
    dialogScrollbar.tabIndex = range < 2 ? -1 : 0;
    if (range < 2) {
        dialogScrollbar.setAttribute("aria-valuenow", "0");
        dialogScrollbar.removeAttribute("aria-valuetext");
        return;
    }
    const percent = Math.round((dialogScroll.scrollTop / range) * 100);
    dialogScrollbar.setAttribute("aria-valuenow", String(percent));
    dialogScrollbar.setAttribute("aria-valuetext", `${percent}%`);
    const travel = dialogScrollbar.clientHeight;
    const thumbHeight = Math.max(28, Math.round(travel * dialogScroll.clientHeight / dialogScroll.scrollHeight));
    dialogThumb.style.height = `${thumbHeight}px`;
    dialogThumb.style.top = `${Math.round((percent / 100) * (travel - thumbHeight))}px`;
}

dialogScroll.addEventListener("scroll", updateDialogScrollbar, { passive: true });
dialogScroll.addEventListener("load", updateDialogScrollbar, true);
window.addEventListener("resize", updateDialogScrollbar);

let dragScroll = null;
dialogScrollbar.addEventListener("pointerdown", (event) => {
    const range = scrollRange();
    if (range < 2) return;
    event.preventDefault();
    dialogScrollbar.setPointerCapture(event.pointerId);
    const rect = dialogScrollbar.getBoundingClientRect();
    const travel = rect.height - dialogThumb.offsetHeight;
    if (!event.target.closest(".dialog-scrollbar span")) {
        const ratio = (event.clientY - rect.top - dialogThumb.offsetHeight / 2) / travel;
        dialogScroll.scrollTop = Math.min(1, Math.max(0, ratio)) * range;
    }
    dragScroll = { y: event.clientY, top: dialogScroll.scrollTop, range, travel };
});
dialogScrollbar.addEventListener("pointermove", (event) => {
    if (!dragScroll) return;
    dialogScroll.scrollTop = Math.min(dragScroll.range,
        Math.max(0, dragScroll.top + (event.clientY - dragScroll.y) / dragScroll.travel * dragScroll.range));
});
const endDrag = () => { dragScroll = null; };
dialogScrollbar.addEventListener("pointerup", endDrag);
dialogScrollbar.addEventListener("pointercancel", endDrag);
dialogScrollbar.addEventListener("keydown", (event) => {
    const step = dialogScroll.clientHeight * 0.9;
    const moves = {
        ArrowDown: 48, ArrowUp: -48,
        PageDown: step, PageUp: -step,
        Home: -Infinity, End: Infinity
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    dialogScroll.scrollTop = Math.min(scrollRange(), Math.max(0, dialogScroll.scrollTop + moves[event.key]));
});
let dialogOpener = null;
let dialogOrder = [];
let dialogIndex = 0;
let urlOpenTrigger = null;
let suppressCloseFocus = false;
// How the visitor last interacted: "key" or "pointer" (see openItemById).
let lastInput = "pointer";
document.addEventListener("keydown", (event) => {
    if (!event.altKey && !event.ctrlKey && !event.metaKey) lastInput = "key";
}, true);
document.addEventListener("pointerdown", () => { lastInput = "pointer"; }, true);
// A card click adds a history entry with ?open=<id>, so the address names the
// sheet and the browser or phone back button closes it. sheetEntry says the
// current entry is one of those; sheetBackPending marks our own history.back().
let sheetEntry = false;
let sheetBackPending = false;
const canPushSheet = () => location.protocol !== "file:";
function pushSheetEntry(id) {
    if (!canPushSheet() || openIdFromUrl()) return;
    flushFilterState();
    const url = new URL(location.href);
    url.searchParams.set("open", id);
    history.pushState({ ...history.state, sheet: id }, "", url.pathname + url.search + url.hash);
    sheetEntry = true;
    urlOpenTrigger = id;
}
// Arrows and Related change the sheet: keep the address on what is shown.
function syncSheetEntry(id) {
    if (!sheetEntry || history.state?.sheet === id) return;
    const url = new URL(location.href);
    url.searchParams.set("open", id);
    history.replaceState({ ...history.state, sheet: id }, "", url.pathname + url.search + url.hash);
    urlOpenTrigger = id;
}
// The router asks first on back/forward within the same page (router.js).
window.__routeSheetPop = (event, pageKey, currentKey) => {
    if (pageKey !== currentKey) return false;
    if (sheetBackPending) {
        sheetBackPending = false;
        return true;
    }
    const id = event?.state?.sheet;
    if (id) {
        if (!projectDialog.open && openItemById(id)) {
            sheetEntry = true;
            urlOpenTrigger = id;
        }
        return true;
    }
    if (projectDialog.open && sheetEntry) {
        sheetEntry = false;
        urlOpenTrigger = null;
        projectDialog.close();
        return true;
    }
    return false;
};

// Play in the browser inside the sheet (js/ui/play-stage.js).
const playStage = createPlayStage({
    dialog: projectDialog,
    esc,
    onOpen: () => {
        stopAuto();
        projectDialog.querySelectorAll("[data-media-carousel] video").forEach((video) => video.pause());
        projectDialog.querySelectorAll("[data-media-carousel] .trailer-stage.has-started").forEach(resetTrailer);
    }
});

const renderProject = (index, mediaIndex = 0) => {
    playStage.close();
    stopAuto();
    const p = projectsById.get(dialogOrder[index]);
    if (!p) return;
    dialogIndex = index;
    syncSheetEntry(p.id);
    projectDialog.dataset.zone = p.isAudio ? "audio" : p.id === "home-art" ? "art" : p.kind || "code";
    // The sheet takes the colour of its picture, like its card (css/src/46-project-sheet.css).
    const sheetTint = window.IMAGE_TINT?.[String(p.image || p.cover || "").replace(/^\.\.\//, "")];
    if (sheetTint) projectDialog.style.setProperty("--tint", sheetTint);
    else projectDialog.style.removeProperty("--tint");
    const dialogBarTitle = projectDialog.querySelector(".dialog-bar-title");
    if (dialogBarTitle) {
        // The sheet shows the title in large type, so the bar only says where the reader
        // is: the section and, in the counter beside it, the position ("Games  2 / 5").
        // A short, steady label keeps the bar centred from one project to the next.
        const section = { game: "Games", code: "Code", art: "Art", audio: "Audio" }[projectDialog.dataset.zone] || "Projects";
        dialogBarTitle.textContent = section;
        dialogBarTitle.title = dialogBarTitle.textContent;
    }
    // Keep the sound bar above the modal dialog while the sheet is open.
    if (soundBar.parentElement !== projectDialog) projectDialog.appendChild(soundBar);
    projectDialog.querySelectorAll("[data-media-carousel] video").forEach((video) => video.pause());
    projectDialog.querySelectorAll("[data-media-carousel] .trailer-stage.has-started").forEach(resetTrailer);
    const hasTracks = p.tracks?.length > 0;
    // One track needs no numbered list repeating the title: a single play button.
    const singleTrack = p.tracks?.length === 1;
    const trackList = singleTrack
        ? `<div class="dialog-tracks dialog-tracks-single"><button type="button" class="button track-single" data-track-row data-track="0" aria-label="Play or pause ${esc(p.tracks[0].title)}"><svg class="icon" aria-hidden="true"><use href="#play"></use></svg>Play ${p.kind === "video" ? "the video" : "the track"}</button></div>`
        : hasTracks
        ? `<div class="dialog-tracks" aria-label="Tracks">${p.tracks.map((t, i) => `
            <div class="track-row" data-track-row data-track="${i}">
                <span class="track-num">${String(i + 1).padStart(2, "0")}</span>
                <button type="button" class="track-trigger" data-track="${i}" aria-label="Play ${esc(t.title)}"><svg class="icon" aria-hidden="true"><use href="#play"></use></svg></button>
                <span class="track-name">${esc(t.title)}</span>
            </div>`).join("")}</div>`
        : "";
    const preview = !hasTracks && p.preview
        ? (/\.mp4$/.test(p.preview)
            ? `<video class="dialog-preview" controls loop preload="none" src="${esc(asset(p.preview))}">Your browser can't play this video.</video>`
            : `<audio class="dialog-preview" controls preload="none" src="${esc(asset(p.preview))}">Your browser can't play this audio.</audio>`)
        : "";
    // The player is the point of an audio sheet, so it spans the whole card.
    const playerBlock = hasTracks
        ? `<section class="dialog-block dialog-player-block">${singleTrack
            // One track: its button already says "Play the track", so the heading is for screen readers only.
            ? `<h3 class="visually-hidden">${p.kind === "video" ? "Watch" : "Listen"}</h3>`
            : "<h3>Tracks</h3>"}${trackList}</section>`
        : preview
            ? `<section class="dialog-block dialog-player-block"><h3>Preview</h3>${preview}</section>`
            : p.soundcloud
                // Tracks found on SoundCloud play in its own widget.
                ? `<section class="dialog-block dialog-player-block"><h3>Listen</h3><iframe class="dialog-soundcloud" title="${esc(p.title)} on SoundCloud" loading="lazy" allow="autoplay" src="https://w.soundcloud.com/player/?url=${encodeURIComponent(p.soundcloud)}&amp;color=%23ff5500&amp;show_comments=false&amp;show_reposts=false&amp;visual=false"></iframe></section>`
                : "";
    // An audio entry with nothing to play yet (studio work) simply shows no player.
    const slideIndex = Math.min(Math.max(mediaIndex, 0), Math.max(mediaItems(p, true).length - 1, 0));
    const hero = media(p, true, slideIndex);
    const focusedBefore = document.activeElement;
    const keepDialogFocus = projectDialog.contains(focusedBefore);
    const focusStep = focusedBefore?.dataset?.dialogStep;
    const tagMain = window.__routePages?.[zonePageKey(p)] || document.querySelector("main:not([hidden])");
    const activeTags = new Set([...tagMain.querySelectorAll(".tag-filters button[data-tag][aria-pressed='true']")]
        .map((button) => button.dataset.tag).filter((tag) => tag !== "all"));
    const related = relatedProjects(p);
    const relatedBlock = related.length
        ? `<section class="sheet-related dialog-related">${sheetHeading("Related", "related")}<ul>${related.map((q) => {
            const pic = q.image || q.cover;
            return `
            <li><button type="button" class="related-link" data-related-project="${esc(q.id)}" title="Open ${esc(q.title)}" aria-label="Open ${esc(q.title)}">${pic ? `<img src="${esc(asset(thumbOf(pic) || pic))}" alt="" loading="lazy" decoding="async" width="56" height="36">` : ""}<span>${esc(q.title)}</span><svg class="icon" aria-hidden="true"><use href="#arrow"></use></svg></button></li>`;
        }).join("")}</ul></section>`
        : "";
    projectDialog.setAttribute("aria-label", `${p.title} details`);
    hideDialogQr();
    // The close button lives in the persistent top bar (.dialog-bar).
    const content = projectDialog.querySelector(".dialog-content");
    const hasTags = p.tags?.some((tag) => !isOfficialTag(tag));
    // Entries with no "What I did" list (most art and audio) are short: their facts, tags
    // and related entries join the column beside the media instead of a mostly empty page.
    const short = !p.highlights?.length;
    const facts = sheetStrip(p, activeTags);
    const foot = hasTags || relatedBlock ? `<footer class="sheet-foot">
                ${hasTags ? `<section class="sheet-tags">${sheetHeading("Tags", "tags")}${tags(p, activeTags)}</section>` : ""}
                ${relatedBlock}
            </footer>` : "";
    content.innerHTML = `
        <article class="sheet${hero ? "" : " has-no-media"}${short ? " is-short" : ""}">
            <header class="sheet-top">
                <div class="sheet-intro">
                    ${sheetKicker(p)}
                    <div class="dialog-title"><h2>${esc(p.title)}</h2><p class="meta visually-hidden">${meta(p)}</p></div>
                    ${p.summary ? `<p class="sheet-lead summary">${esc(p.summary)}</p>` : ""}
                    ${playerBlock}
                    ${p.links?.length ? `<nav class="dialog-links" aria-label="Links for ${esc(p.title)}"><h3 class="visually-hidden">Links</h3>${actions(p)}</nav>` : ""}
                    ${short ? facts + foot : ""}
                </div>
                ${hero ? `<div class="sheet-pic dialog-hero">${hero}</div>` : ""}
            </header>
            ${short ? "" : facts}
            ${p.highlights?.length ? `<section class="sheet-section sheet-did-block" aria-label="What I did">${sheetHeading("What I did", "did")}<ol class="sheet-did">${p.highlights.map((h, i) => `<li><span class="sheet-did-num" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span><span>${esc(h)}</span></li>`).join("")}</ol></section>` : ""}
            ${short ? "" : foot}
        </article>`;
    // Close lives in the top bar for every card (including trailers).
    const searchTerm = document.querySelector("main:not([hidden]) .filter-search")?.value?.trim() || "";
    markSearchHits(projectDialog, searchTerm);
    markSearchIcons(projectDialog, searchTerm);
    dialogScroll.scrollTop = 0;
    requestAnimationFrame(() => {
        dialogScroll.scrollTop = 0;
        updateDialogScrollbar();
        fitMediaStrips(projectDialog);
    });
    const dialogMedia = projectDialog.querySelector("[data-media-carousel]");
    if (dialogMedia) {
        setMedia(dialogMedia, slideIndex);
        startAuto(dialogMedia);
    }
    const counter = projectDialog.querySelector(".dialog-counter");
    counter.textContent = `${index + 1} / ${dialogOrder.length}`;
    counter.setAttribute("aria-label", `Project ${index + 1} of ${dialogOrder.length}`);
    projectDialog.querySelectorAll(".dialog-pager .dialog-step, .dialog-counter").forEach((el) => { el.hidden = dialogOrder.length < 2; });
    [-1, 1].forEach((step) => {
        const neighbor = (index + step + dialogOrder.length) % dialogOrder.length;
        const title = projectsById.get(dialogOrder[neighbor])?.title || (step < 0 ? "Previous project" : "Next project");
        const button = projectDialog.querySelector(`[data-dialog-step="${step}"]`);
        const verb = step < 0 ? "Previous" : "Next";
        button.setAttribute("aria-label", `${verb} project: ${title}`);
        button.title = `${verb} project: ${title}`;
    });
    // Re-rendering removes the focused control; keep arrow navigation alive.
    if (keepDialogFocus && projectDialog.open) {
        const nextFocus = projectDialog.querySelector(
            focusStep ? `[data-dialog-step="${focusStep}"]` : ".dialog-close"
        );
        if (nextFocus) restoreFocusSafely(nextFocus);
    }
    if (hasTracks) {
        const rows = [...projectDialog.querySelectorAll("[data-track-row]")];
        const onTrack = (i) => rows.forEach((row, j) => row.classList.toggle("is-current", j === i));
        const openTrack = (i) => playPlaylist(p.tracks, i, {
            meta: p.title,
            cover: p.image || p.cover,
            target: itemPage(p),
            itemId: p.id,
            kind: p.kind || "",
            isAudio: !!p.isAudio,
            onTrack
        });
        rows.forEach((row, i) => row.addEventListener("click", () => {
            if (i === playlistIndex && soundKey === asset(p.tracks[i].src) && !soundPlayer.paused) {
                soundPlayer.pause();
                return;
            }
            openTrack(i);
        }));
    }
    const card = [...document.querySelectorAll("[data-project]")].find((el) => el.dataset.project === p.id);
    if (card && (!dialogOpener || !dialogOpener.isConnected)) dialogOpener = card;
};

// Stepping swaps the sheet in place: no slide, no staged exit.
const stepProject = (delta) => {
    if (dialogOrder.length < 2) return;
    renderProject((dialogIndex + delta + dialogOrder.length) % dialogOrder.length, 0);
};

projectDialog.addEventListener("click", async (event) => {
    // A click on the picture itself opens the cinema view (not in full screen,
    // where the picture is already as large as it gets).
    const slideImage = event.target.closest(".dialog-media img[data-media-slide]");
    if (slideImage && !(document.fullscreenElement || document.webkitFullscreenElement)) {
        const box = slideImage.closest("[data-media-carousel]");
        if (box) openImage(slideImage, box, slideImage);
        return;
    }
    const stripStep = event.target.closest("[data-strip-step]");
    if (stripStep) {
        const box = stripStep.closest(".dialog-media-shell")?.querySelector("[data-media-carousel]");
        if (box) stepMedia(box, Number(stripStep.dataset.stripStep));
        return;
    }
    const pick = event.target.closest("[data-media-pick]");
    if (pick) {
        const shell = pick.closest(".dialog-media-shell");
        const box = shell?.querySelector("[data-media-carousel]");
        if (box) setMedia(box, Number(pick.dataset.mediaPick), true);
        return;
    }
    const expand = event.target.closest("[data-media-expand]");
    if (expand) {
        event.preventDefault();
        event.stopPropagation();
        const shell = expand.closest(".dialog-media-shell");
        const box = shell?.querySelector("[data-media-carousel]");
        if (box) {
            const active = [...box.querySelectorAll("[data-media-slide]")].find((s) => !s.hidden) || box.querySelector("[data-media-slide]");
            if (active) {
                // If cinema/fullscreen is active, exit it first so the lightbox can open cleanly.
                const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
                if (fsEl) {
                    const exit = document.exitFullscreen || document.webkitExitFullscreen;
                    if (exit) try { await exit.call(document); } catch {}
                    await new Promise((r) => setTimeout(r, 60));
                }
                if (active.dataset.mediaKind === "youtube") resetTrailer(active);
                openImage(active, box, active);
            }
        }
        return;
    }
    const cinema = event.target.closest("[data-media-cinema]");
    if (cinema) {
        event.preventDefault();
        event.stopPropagation();
        const shell = cinema.closest(".dialog-media-shell");
        if (!shell) return;
        const doc = document;
        const fsEl = doc.fullscreenElement || doc.webkitFullscreenElement;
        if (fsEl) {
            // Exit current fullscreen (toggle off if it's this shell, or leave other fullscreen first).
            const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
            if (exit) try { await exit.call(doc); } catch {}
            if (fsEl === shell) return;
        }
        const req = shell.requestFullscreen || shell.webkitRequestFullscreen;
        if (req) try { await req.call(shell); } catch {}
        // The toolbar is hidden in full screen, so keep focus on the picture:
        // the arrow keys keep working and Escape leaves full screen.
        const box = shell.querySelector("[data-media-carousel]");
        if (box && (document.fullscreenElement || document.webkitFullscreenElement) === shell) {
            box.tabIndex = -1;
            box.focus({ preventScroll: true });
        }
        return;
    }
    if (event.target === projectDialog) closeSheet();
    const arrow = event.target.closest("[data-dialog-step]");
    if (arrow) stepProject(Number(arrow.dataset.dialogStep));
});
const keepsAutoTour = "[data-autoplay], [data-media-step], [data-strip-step]";
projectDialog.addEventListener("pointerdown", (event) => {
    if (!autoReady || !auto.box || !event.target.closest(".dialog-media")) return;
    if (event.target.closest(keepsAutoTour)) return;
    pauseAuto();
});
projectDialog.addEventListener("focusin", (event) => {
    if (!autoReady || !auto.box || !event.target.closest(".dialog-media")) return;
    if (event.target.closest(keepsAutoTour)) return;
    pauseAuto();
});
// Play/pause do not bubble, so listen in capture: restarting a video brings the
// tour back with it, like stepping to the next slide does.
projectDialog.addEventListener("play", (event) => {
    const video = event.target;
    if (!video.matches?.("[data-media-slide]")) return;
    const box = video.closest("[data-media-carousel]");
    if (!box || auto.box !== box || imageDialog.open) return;
    if (auto.paused || !auto.frame) resumeAuto();
}, true);
projectDialog.addEventListener("keydown", (event) => {
    if (imageDialog.open || playStage.isOpen()) return; // image lightbox owns arrow keys
    if (event.target instanceof Element && event.target.closest("input, textarea, select, video, audio, [contenteditable]")) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const step = event.key === "ArrowLeft" ? -1 : 1;
        // In cinema/fullscreen (or when media has focus context), arrows navigate media slides, not projects.
        const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
        const shell = projectDialog.querySelector(".dialog-media-shell");
        const box = shell?.querySelector("[data-media-carousel]");
        if (box && fsEl && shell && (fsEl === shell || shell.contains(fsEl) || fsEl === projectDialog)) {
            event.preventDefault();
            stepMedia(box, step);
            return;
        }
        event.preventDefault();
        stepProject(step);
        return;
    }
    if (event.key.toLowerCase() === "c" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (event.target instanceof Element && event.target.closest("input, textarea, [contenteditable]")) return;
        event.preventDefault();
        projectDialog.querySelector("[data-dialog-copy]")?.click();
    }
});
projectDialog.addEventListener("close", () => {
    hideDialogQr();
    const closedId = dialogOrder[dialogIndex];
    // Closed with the X, Esc or a click outside: step back over our entry.
    if (sheetEntry && history.state?.sheet) {
        sheetEntry = false;
        urlOpenTrigger = null;
        sheetBackPending = true;
        history.back();
    }
    sheetEntry = false;
    dialogScroll.scrollTop = 0;
    stopAuto();
    soundOnTrack = null;
    if (soundBar.parentElement === projectDialog) document.body.appendChild(soundBar);
    projectDialog.querySelectorAll("[data-media-carousel] video").forEach((video) => video.pause());
    projectDialog.querySelectorAll("[data-media-carousel] .trailer-stage.has-started").forEach(resetTrailer);
    const openerTarget = dialogOpener?.matches(".audio-art")
        ? dialogOpener.parentElement.querySelector(".audio-open")
        : dialogOpener?.querySelector(".card-details, [data-open-project]:not([aria-hidden])") || dialogOpener;
    // A deep link has no opener; fall back to its card, or to the page itself.
    const cardTarget = [...document.querySelectorAll("[data-project], [data-open-audio]")]
        .find((el) => (el.dataset.project || el.dataset.openAudio) === closedId && el.getClientRects().length);
    const target = openerTarget?.getClientRects?.().length
        ? openerTarget : cardTarget || document.querySelector("main:not([hidden])");
    if (suppressCloseFocus) suppressCloseFocus = false;
    else requestAnimationFrame(() => restoreFocusSafely(target));
    // Clear ?open= by the id that came from the URL, not by the project on screen
    // now: arrows and Related change the sheet without touching the address.
    // A route change may reopen it in the meantime, so check on the next task.
    setTimeout(() => {
        if (projectDialog.open || !urlOpenTrigger) return;
        if (openIdFromUrl() !== urlOpenTrigger) return;
        clearOpenParam();
        urlOpenTrigger = null;
    }, 0);
});

// Card to sheet: the card's picture grows into the sheet's media, and on a
// user close it shrinks back into its card (View Transitions). Programmatic
// closes stay instant, because code after them expects the sheet shut at once.
const MORPH_NAME = "project-cover";
function morphCover(card) {
    if (!document.startViewTransition || REDUCED_MOTION || document.hidden || !card) return null;
    const cover = card.matches?.(".audio-art") ? card : card.querySelector(".media, .audio-art, .featured-media, figure");
    if (!cover || cover.closest("main[hidden], dialog")) return null;
    const box = cover.getBoundingClientRect();
    const onScreen = box.width > 0 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
    return onScreen ? cover : null;
}
function morphSheet(cover, update, opening) {
    const shell = () => projectDialog.querySelector(".dialog-media-shell") || projectDialog.querySelector(".dialog-media");
    const from = opening ? cover : shell();
    if (!from) {
        update();
        return;
    }
    from.style.viewTransitionName = MORPH_NAME;
    const transition = document.startViewTransition(() => {
        from.style.viewTransitionName = "";
        update();
        const to = opening ? shell() : cover;
        if (to) to.style.viewTransitionName = MORPH_NAME;
    });
    transition.ready.catch(() => {});
    transition.finished.finally(() => {
        cover.style.viewTransitionName = "";
        const media = shell();
        if (media) media.style.viewTransitionName = "";
    });
}
function closeSheet() {
    if (!projectDialog.open) return;
    const id = dialogOrder[dialogIndex];
    // Close back onto the card it was opened from, if that is still the project on screen.
    const card = (dialogOpener?.isConnected && dialogOpener.dataset?.project === id && dialogOpener.getClientRects().length ? dialogOpener : null)
        || [...document.querySelectorAll("main:not([hidden]) [data-project]:not(.featured-banner)")]
            .find((el) => el.dataset.project === id && el.getClientRects().length);
    const cover = imageDialog.open || document.fullscreenElement ? null : morphCover(card);
    if (cover) morphSheet(cover, () => projectDialog.close(), false);
    else projectDialog.close();
}
// The close button, Escape and a click outside go through closeSheet.
projectDialog.addEventListener("submit", (event) => {
    if (!event.target.matches?.(".dialog-close-form")) return;
    event.preventDefault();
    closeSheet();
});
projectDialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeSheet();
});

// A link from the player can land on the exact item page and open its sheet.
// morph: only a click on a card animates it into the sheet. Deep links and
// search results arrive during the page change, which has its own transition.
const openItemById = (id, { morph = false, from = null } = {}) => {
    if (!id || !projectsById.has(id)) return false;
    // A click opens from the card that was clicked (the same project can sit in several
    // rows on Home). The Games banner repeats a grid card: open from the card so arrows
    // walk the page's shelf.
    const clicked = from?.closest("[data-project]:not(.featured-banner), [data-open-audio]");
    const opener = (clicked && (clicked.dataset.project || clicked.dataset.openAudio) === id && !clicked.closest("main[hidden]") ? clicked : null)
        || [...document.querySelectorAll("[data-project]:not(.featured-banner), [data-open-audio]")]
            .find((el) => (el.dataset.project || el.dataset.openAudio) === id && !el.closest("main[hidden]"));
    if (!opener) return false;
    const scope = opener.closest("[data-featured], [data-latest], [data-code], [data-games], [data-audio], [data-group-filter], .timeline-year") || document;
    dialogOrder = [...new Set([...scope.querySelectorAll("[data-project]")]
        .filter((el) => !el.hidden)
        .map((el) => el.dataset.project))];
    let index = dialogOrder.indexOf(id);
    if (index < 0) {
        dialogOrder = [id];
        index = 0;
    }
    dialogOpener = opener;
    const mediaBox = opener.closest("[data-project], .audio-art")?.querySelector("[data-media-carousel]");
    const wasOpen = projectDialog.open;
    // Only scroll when the card is off screen, so a click never moves the page.
    opener.scrollIntoView({ block: "nearest", inline: "nearest" });
    const show = () => {
        renderProject(index, mediaBox ? Number(mediaBox.dataset.mediaIndex || 0) : 0);
        if (!projectDialog.open) {
            stopAllPreviews();
            projectDialog.showModal();
            dialogScroll.scrollTop = 0;
            // Opened with a tap or click: focus the sheet itself, so the close
            // button does not show a focus ring nobody asked for. From the
            // keyboard the close button keeps the focus (autofocus).
            if (lastInput !== "key") {
                projectDialog.tabIndex = -1;
                projectDialog.focus({ preventScroll: true });
            }
        }
    };
    const cover = wasOpen || !morph ? null : morphCover(opener);
    if (cover) morphSheet(cover, show, true);
    else show();
    requestAnimationFrame(() => {
        dialogScroll.scrollTop = 0;
        updateDialogScrollbar();
    });
    return true;
};

function canNativeShare() {
    return typeof navigator.share === "function" && !!window.matchMedia?.("(pointer: coarse)").matches;
}

function zonePageKey(p) {
    if (p?.isAudio) return "music";
    if (p?.kind === "game") return "games";
    if (p?.kind === "art") return "art";
    return "code";
}

function activePageKey() {
    const main = document.querySelector("main:not([hidden])");
    return Object.keys(window.__routePages || {}).find((key) => window.__routePages[key] === main) || "";
}

function filterButtonForTag(tag, pageKey) {
    const main = window.__routePages?.[pageKey];
    return [...(main?.querySelectorAll(".tag-filters button[data-tag]") || [])].find((button) => button.dataset.tag === tag);
}

// A tag in the sheet uses the very same control as the filter panel, so counts,
// chips, URLs and undo stay in step. From Home it first opens the zone page.
function applyDialogTag(tag, p) {
    const pageKey = zonePageKey(p);
    const apply = () => {
        const main = window.__routePages?.[pageKey];
        let button = null;
        // The opener can be hidden by this filter, so keep focus on the chip
        // (or on a visible bar control) in every path, including no-change.
        const keepFocus = () => {
            const focusable = (el) => el?.getClientRects().length && !el.closest("details:not([open]), [inert], [hidden]");
            const targets = [button, ...(main?.querySelectorAll(".filter-menu > summary, .filter-clear:not([hidden])") || [])].filter(Boolean);
            const target = targets.find(focusable);
            target?.focus?.({ preventScroll: true });
        };
        try {
            const projectsView = main?.querySelector('[data-view-shortcut="projects"]');
            if (projectsView && projectsView.getAttribute("aria-pressed") === "false") projectsView.click();
            button = filterButtonForTag(tag, pageKey);
            if (!button) {
                showFilterToast(`${tagLabel(tag)} is not available here`);
                return;
            }
            const wasActive = button.getAttribute("aria-pressed") === "true";
            if (!wasActive && button.getAttribute("aria-disabled") === "true") {
                showFilterToast(`No results for ${tagLabel(tag)} with the current filters`);
                return;
            }
            button.click();
            const active = button.getAttribute("aria-pressed") === "true";
            if (active === wasActive) {
                showFilterToast(`${tagLabel(tag)} could not be changed`);
                return;
            }
            showFilterToast(active ? `Filtered by ${tagLabel(tag)}` : `Removed ${tagLabel(tag)} filter`);
        } finally {
            // Native dialog close restores focus to the opener afterwards, so
            // repeat on the next frame to land on the visible chip instead.
            keepFocus();
            requestAnimationFrame(keepFocus);
        }
    };
    if (projectDialog.open) {
        suppressCloseFocus = true;
        projectDialog.close();
    }
    if (activePageKey() === pageKey) {
        apply();
        return;
    }
    const link = [...document.querySelectorAll(".site-nav a[href]")]
        .find((a) => new URL(a.href, location.href).pathname.includes(`/${pageKey}/`));
    if (!link) return;
    window.addEventListener("routechange", apply, { once: true });
    link.click();
}

// Related items come from the shelf already open, so each one has a real card
// to return to when its sheet replaces the current one.
function relatedProjects(p) {
    const mine = p.tags || [];
    return [...new Set(dialogOrder)]
        .filter((id) => id !== p.id)
        .map((id) => projectsById.get(id))
        .filter((q) => q?.tags?.length)
        .map((q) => ({ q, score: q.tags.filter((tag) => mine.includes(tag)).length }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score || a.q.title.localeCompare(b.q.title))
        .slice(0, 3)
        .map((entry) => entry.q);
}

// A direct link keeps the current shelf and its filters, adding only ?open=.
// Online, a shared link points at the project share page (p/<id>/), which has
// that project picture and summary for link previews and then opens the sheet.
const shareUrlFor = (p) => (location.protocol === "file:" || p.id === homeArtProject.id
    ? ""
    : new URL(`p/${encodeURIComponent(p.id)}/`, siteBase).href);

function directProjectUrl(p) {
    flushFilterState();
    const shareUrl = shareUrlFor(p);
    if (shareUrl) return shareUrl;
    const url = new URL(location.href);
    if (url.protocol === "file:" && url.hash.startsWith("#/")) {
        const { route, rawQuery, anchor } = routeHashParts(url);
        const query = new URLSearchParams(rawQuery);
        query.set("open", p.id);
        setRouteHash(url, { route, rawQuery: query.toString(), anchor });
    } else {
        url.searchParams.set("open", p.id);
    }
    return url.href;
}

async function shareOrCopy(p) {
    const url = directProjectUrl(p);
    if (canNativeShare()) {
        try {
            await navigator.share({ title: p.title, text: p.summary || p.title, url });
            return "Shared.";
        } catch (error) {
            if (error?.name === "AbortError") return "";
        }
    }
    const copied = await copyText(url);
    return copied ? "Link copied." : "Copy failed — copy the URL from the address bar.";
}

function hideDialogQr() {
    projectDialog.querySelector(".dialog-qr")?.remove();
}
// Shown inside the sheet, under the links, so it never covers the title or the media.
async function showDialogQr(p, copied) {
    let tools;
    try {
        tools = await shareTools();
    } catch (error) {
        console.error(error);
        return;
    }
    // The sheet may have moved on while the tools loaded.
    if (!projectDialog.open || projectsById.get(dialogOrder[dialogIndex]) !== p) return;
    hideDialogQr();
    const intro = projectDialog.querySelector(".sheet-intro");
    if (!intro) return;
    const box = document.createElement("div");
    box.className = "dialog-qr";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", `Share ${p.title}`);
    box.innerHTML = `${tools.qrSvg(directProjectUrl(p), { label: `QR code linking to ${p.title}` })}
        <div class="dialog-qr-text">
            <p class="dialog-qr-title">${copied ? `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${checkIcon}</svg>Link copied` : "Share this project"}</p>
            <p>Scan the code to open it on your phone, or save a picture to send.</p>
            <button type="button" class="button ghost small" data-save-project-card><svg class="icon" aria-hidden="true"><use href="#download"></use></svg><span>Save picture</span></button>
        </div>
        <button type="button" class="dialog-qr-close" aria-label="Close the share panel" title="Close">×</button>`;
    const after = intro.querySelector(".dialog-links") || intro.querySelector(".sheet-lead") || intro.querySelector(".dialog-title");
    after ? after.after(box) : intro.append(box);
}

function saveProjectPicture(p, button) {
    if (button.disabled) return;
    const label = button.querySelector("span");
    const src = p.image || p.cover;
    button.disabled = true;
    shareTools().then((tools) => tools.shareOrSaveProjectCard({
        id: p.id,
        title: p.title,
        kicker: projectDialog.querySelector(".sheet-kicker span")?.textContent.trim() || "",
        summary: p.summary || "",
        image: src && !/\.(mp4|webm)$/i.test(src) ? asset(src) : "",
        url: directProjectUrl(p),
        zone: projectDialog.dataset.zone
    })).then((message) => {
        if (message) label.textContent = message === "Shared." ? "Shared!" : "Saved!";
    }, (error) => {
        console.error(error);
        label.textContent = "Try again";
    }).finally(() => {
        button.disabled = false;
        setTimeout(() => { label.textContent = "Save picture"; }, 2200);
    });
}

const checkIcon = '<path d="m5 12.5 4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
const shareUse = '<use href="#share"></use>';
let dialogCopyTimer;
function reportCopyStatus(message) {
    const status = projectDialog.querySelector("[data-copy-status]");
    const button = projectDialog.querySelector("[data-dialog-copy]");
    if (!status || !button) return;
    const label = button.querySelector(".dialog-copy-label");
    const icon = button.querySelector("svg");
    clearTimeout(dialogCopyTimer);
    if (!message) {
        status.textContent = "";
        return;
    }
    const done = message === "Link copied." || message === "Shared.";
    status.textContent = message;
    label.textContent = done ? (message === "Shared." ? "Shared!" : "Copied!") : shareLabel;
    icon.innerHTML = done ? checkIcon : shareUse;
    dialogCopyTimer = setTimeout(() => {
        status.textContent = "";
        label.textContent = shareLabel;
        icon.innerHTML = shareUse;
    }, 2200);
}

projectDialog.addEventListener("click", (event) => {
    if (event.target === projectDialog) {
        const box = projectDialog.getBoundingClientRect();
        const inside = event.clientX >= box.left && event.clientX <= box.right
            && event.clientY >= box.top && event.clientY <= box.bottom;
        if (!inside) closeSheet();
        return;
    }
    const p = projectsById.get(dialogOrder[dialogIndex]);
    if (!p) return;
    const tag = event.target.closest("[data-dialog-tag]");
    if (tag) {
        applyDialogTag(tag.dataset.dialogTag, p);
        return;
    }
    const related = event.target.closest("[data-related-project]");
    if (related) {
        openItemById(related.dataset.relatedProject);
        return;
    }
    if (event.target.closest(".dialog-qr-close")) {
        hideDialogQr();
        projectDialog.querySelector("[data-dialog-copy]")?.focus();
        return;
    }
    const savePicture = event.target.closest("[data-save-project-card]");
    if (savePicture) {
        saveProjectPicture(p, savePicture);
        return;
    }
    if (!event.target.closest("[data-dialog-copy]")) return;
    shareOrCopy(p).then((message) => {
        reportCopyStatus(message);
        // On a computer the link is copied; the panel adds its QR, to open the project on a
        // phone, and a picture to send.
        if (!canNativeShare()) showDialogQr(p, message === "Link copied.");
    });
});

const openIdFromUrl = () => {
    const fromSearch = new URLSearchParams(location.search).get("open");
    if (fromSearch) return fromSearch;
    if (location.hash.startsWith("#/")) {
        const { rawQuery } = routeHashParts();
        if (rawQuery) return new URLSearchParams(rawQuery).get("open");
    }
    return null;
};

function clearOpenParam() {
    flushFilterState();
    const url = new URL(location.href);
    if (url.protocol === "file:" && url.hash.startsWith("#/")) {
        const { route, rawQuery, anchor } = routeHashParts(url);
        const params = new URLSearchParams(rawQuery);
        if (!params.has("open")) return;
        params.delete("open");
        setRouteHash(url, { route, rawQuery: params.toString(), anchor });
    } else {
        if (!url.searchParams.has("open")) return;
        url.searchParams.delete("open");
    }
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
}

// The site search indexes every sheet the dialog can open (not the Home art
// card, which repeats a gallery piece).
const siteSearch = createSiteSearch({
    items: [...projectsById.values()].filter((p) => p.id !== homeArtProject.id),
    fold,
    esc,
    asset,
    thumbOf,
    itemPage,
    siteBase,
    shareUrlFor,
    copyText
});
const searchButton = document.createElement("button");
searchButton.type = "button";
searchButton.className = "header-search";
searchButton.setAttribute("aria-label", "Search the site");
searchButton.setAttribute("aria-keyshortcuts", "Control+K Meta+K");
searchButton.title = "Search the site (Ctrl+K)";
searchButton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>`;
searchButton.addEventListener("click", () => siteSearch.open());
// Any page can offer the search with a data-open-search button (the 404 does).
document.addEventListener("click", (event) => {
    if (event.target.closest?.("[data-open-search]")) siteSearch.open();
});
document.querySelector(".bar-actions")?.prepend(searchButton);

const syncOpenParam = () => {
    const id = openIdFromUrl();
    if (id && !projectDialog.open && openItemById(id)) urlOpenTrigger = id;
};
window.addEventListener("routechange", syncOpenParam);
syncOpenParam();
syncHeaderAudio();
document.querySelectorAll(".gallery").forEach(decorateGalleryTags);
setUpPagesWhenIdle();
// One measuring pass for the whole start-up. Nunito is preloaded, so it is normally ready
// right after this script and before the first paint: measure then, not once now and once
// more with the real font. If it is late, the fallback font is measured in the meantime.
let firstFitDone = false;
const firstFit = () => {
    if (firstFitDone) return;
    firstFitDone = true;
    starting = false;
    fitPreviews(document, true);
};
requestAnimationFrame(firstFit);
setTimeout(firstFit, 100);
// The router keeps every page in the DOM but hidden. Their strips and action
// rows have no measurable width on the first pass, so fit the incoming page.
window.addEventListener("routechange", () => {
    const main = document.querySelector("main:not([hidden])");
    if (main) fitPreviews(main);
    syncHeaderAudio();
});
// Nunito is a little wider than the fallback face. When it is still loading,
// the first pass can think everything fits; re-measure once it is ready so the
// "+..." controls appear on the initial paint as later.
let refitted = false;
const refitPreviews = () => {
    if (refitted) return;
    refitted = true;
    fontsSettled = true;
    if (firstFitDone) fitPreviews();
    else firstFit();
};
if (document.fonts?.ready) document.fonts.ready.then(refitPreviews);
else window.addEventListener("load", refitPreviews, { once: true });
let tagFitTimer;
window.addEventListener("resize", () => {
    clearTimeout(tagFitTimer);
    tagFitTimer = setTimeout(() => fitPreviews(), 120);
});

// A missing cover should still read as a card, not as an empty rectangle.
function showCoverFallback(source) {
    if (!(source instanceof HTMLImageElement) && !(source instanceof HTMLVideoElement)) return;
    const holder = source.closest(".media, .audio-art, .gallery figure > button[data-cover]");
    if (!holder || holder.dataset.coverFailed !== undefined) return;
    holder.dataset.coverFailed = "";
    source.hidden = true;
    const title = holder.closest("li, figure")
        ?.querySelector(".audio-title, h2, h3, figcaption h3")?.textContent.trim()
        || source.getAttribute("alt") || "Preview unavailable";
    const iconKey = ({ games: "game", code: "code", art: "art", music: "music" })[document.documentElement.dataset.page] || "all";
    const fallback = document.createElement("span");
    fallback.className = "cover-fallback";
    fallback.setAttribute("aria-hidden", "true");
    fallback.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${groupIcons[iconKey]}</svg><span>${esc(title.slice(0, 48))}</span>`;
    holder.appendChild(fallback);
}
document.addEventListener("error", (event) => showCoverFallback(event.target), true);
// A lazy image can fail before main.js attaches its listener. Catch those too
// at load and when a routed page becomes visible.
function repairFailedCovers(scope = document) {
    scope.querySelectorAll("img, video").forEach((source) => {
        // Slides that wait in data-src have no src yet: not loaded is not failed.
        if (source instanceof HTMLImageElement && !source.getAttribute("src")) return;
        const failed = source instanceof HTMLImageElement
            ? source.complete && source.naturalWidth === 0
            : !!source.error;
        if (failed) showCoverFallback(source);
    });
}
repairFailedCovers();
window.addEventListener("load", () => repairFailedCovers(), { once: true });
window.addEventListener("routechange", () => repairFailedCovers(document.querySelector("main:not([hidden])") || document));

document.addEventListener("click", (event) => {
    const linkOverflow = event.target.closest("[data-link-overflow]");
    if (linkOverflow) {
        const row = linkOverflow.closest(".card-links");
        setLinkRowExpanded(row, !row?.classList.contains("is-expanded"), true);
        linkOverflow.focus({ preventScroll: true });
        return;
    }
    const overflow = event.target.closest("[data-tag-overflow]");
    if (overflow) {
        const strip = overflow.closest(".tag-strip");
        setTagStripExpanded(strip, !strip?.classList.contains("is-expanded"), true);
        overflow.focus({ preventScroll: true });
        return;
    }
    const tagButton = event.target.closest("[data-tag-button]");
    if (tagButton) {
        const page = activePageKey();
        const project = projectsById.get(tagButton.dataset.tagProject)
            || { isAudio: page === "music", kind: page === "art" ? "art" : "code" };
        applyDialogTag(tagButton.dataset.tagButton, project);
        return;
    }
    if (event.target.closest("a, [data-media-step], [data-trailer-play], .media-arrow")) return;
    const opener = event.target.closest("[data-open-project], [data-project], [data-open-audio]");
    if (!opener || projectDialog.contains(opener)) return;
    const id = opener.dataset.openProject || opener.dataset.project || opener.dataset.openAudio;
    const wasOpen = projectDialog.open;
    if (openItemById(id, { morph: true, from: opener }) && !wasOpen) pushSheetEntry(id);
});

// Clipboard helper shared by the contact form and the share page.
// file:// pages often lack the async Clipboard API, so keep the legacy fallback.
initContact({ copyText });

// The Share head script only runs on a full load. Keep the capability in sync
// with the visible page so SPA navigation cannot leave a stale native label.
function syncNativeShareCapability() {
    const button = document.querySelector("main:not([hidden]) [data-copy-link]");
    const native = !!button && !!navigator.share && matchMedia("(pointer: coarse)").matches &&
        (!navigator.canShare || navigator.canShare({ url: button.dataset.copyLink }));
    document.documentElement.classList.toggle("has-native-share", native);
    // Sharing a file and writing NFC must follow the tap closely (Safari and Chrome drop the
    // permission after a short wait), so the share tools load once the Share page is shown.
    // The other pages carry it hidden and never load them.
    if (button) (window.requestIdleCallback || setTimeout)(() => shareTools().catch(() => {}));
}
syncNativeShareCapability();
window.addEventListener("routechange", syncNativeShareCapability);

// Share page: open the native share sheet on touch devices, otherwise copy the link.
const shareCopy = document.querySelector("[data-copy-link]");
if (shareCopy) {
    const status = document.querySelector("[data-copy-status]");
    let resetTimer;
    const showStatus = (message) => {
        if (!status) return;
        status.textContent = message;
        clearTimeout(resetTimer);
        if (message) {
            resetTimer = setTimeout(() => {
                status.textContent = "";
            }, 2200);
        }
    };
    const copyLink = () => {
        copyText(shareCopy.dataset.copyLink).then((copied) => {
            showStatus(copied ? "Copied!" : "Copy failed — copy the URL from the address bar.");
        });
    };
    shareCopy.addEventListener("click", () => {
        if (!document.documentElement.classList.contains("has-native-share")) {
            copyLink();
            return;
        }
        navigator.share({
            title: shareCopy.dataset.shareTitle,
            text: shareCopy.dataset.shareText,
            url: shareCopy.dataset.copyLink
        }).catch((error) => {
            // Cancelling the sheet is not an error; a real failure falls back to copying.
            if (error?.name !== "AbortError") copyLink();
        });
    });

    // Picture card, contact card and the full-screen QR.
    const card = shareCopy.closest(".share-card");
    const details = () => ({
        portrait: card.querySelector(".share-portrait")?.currentSrc || card.querySelector(".share-portrait")?.src,
        name: card.querySelector("#share-name")?.textContent.trim() || "",
        role: (card.querySelector(".share-role")?.textContent || "").split(" — ")[0].trim()
    });
    const busy = (button, task) => {
        if (button.disabled) return;
        button.disabled = true;
        task().then(showStatus, (error) => {
            console.error(error);
            showStatus("Something went wrong — try again.");
        }).finally(() => { button.disabled = false; });
    };
    card.querySelector("[data-save-card]")?.addEventListener("click", (event) => {
        busy(event.currentTarget, () => shareTools().then((tools) => tools.shareOrSaveCard(details())));
    });
    card.querySelector("[data-save-contact]")?.addEventListener("click", (event) => {
        const [title, place = ""] = (card.querySelector(".share-role")?.textContent || "").split(" — ");
        const [city = "", country = ""] = place.split(",").map((part) => part.trim());
        const email = (document.querySelector("[data-email]")?.dataset.email || "").split("|").join("@");
        const links = [...card.querySelectorAll(".social a")]
            .map((a) => [a.textContent.replace(/\(.*\)/, "").trim().toLowerCase().replace(/[^a-z]/g, ""), a.href]);
        busy(event.currentTarget, () => shareTools().then((tools) => tools.saveContact({
            given: "Miguel", family: "Rodríguez Gallego", title: title.trim(), city, country, email, links, portrait: details().portrait
        })));
    });
    const nfc = card.querySelector("[data-nfc-write]");
    if (nfc && canWriteNfc()) {
        nfc.hidden = false;
        nfc.addEventListener("click", () => busy(nfc, () => shareTools().then((tools) => tools.writeNfcTag((waiting) => {
            status.textContent = waiting;
            clearTimeout(resetTimer);
        }))));
    }
    card.querySelector("[data-qr-full]")?.addEventListener("click", (event) => {
        const img = event.currentTarget.querySelector("img");
        shareTools().then((tools) => tools.showQrFullScreen(img.currentSrc || img.src, img.alt), console.error);
    });
}

// Load the first trailer slide on the visible page before the reveal animation.
syncCardCarousels(true);

// One quiet entrance for every card already rendered on this page.
// Category tabs over the cards, mirroring the Filters panel.
createCategoryBars();
// The Games banner already shows the featured game: its card in the list is
// hidden until a filter or a search is in use (see css/src/38-category-bar.css).
document.querySelectorAll(".featured-banner[data-project]").forEach((banner) => {
    banner.closest("main")?.querySelector(`[data-games] [data-item][data-project="${CSS.escape(banner.dataset.project)}"]`)
        ?.classList.add("is-featured-copy");
});
enterCards(document);

// A direct link to a card on file:// cannot use the browser's native anchor:
// the visible page lives inside the route hash. Do it here after the filters
// have settled. Later navigations arrive through the routeanchor event.
focusRouteAnchor(anchorIdFromLocation());

// Reveal the routed page now that its content is fully rendered.
window.__routeReveal?.();

// Offline support and instant repeat visits (sw.js). Only on the real site:
// on localhost a cached copy would hide edits made without npm run bump.
if ("serviceWorker" in navigator && location.protocol === "https:" && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
    const version = new URL(document.querySelector("script[src*='router']")?.src || location.href).searchParams.get("v") || "dev";
    const register = () => navigator.serviceWorker
        .register(new URL(`sw.js?v=${version}`, siteBase).href, { scope: siteBase.pathname })
        .catch(() => { /* the site works the same without it */ });
    // main.js often runs after the load event (the router adds it late).
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
}
