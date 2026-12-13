// Project pages (p/<id>/, made by tools/build-share-pages.js). They are plain
// pages outside the one-page site, so this small script gives them the same
// header tools (search, theme, menu) and a viewer for the gallery pictures.
// Bundled to js/case.min.js; <html data-root="../../"> points at the site root.
import { createThemeToggle } from "./ui/theme.js";
import { createSiteSearch } from "./ui/site-search.js";
import { createNavMenu } from "./ui/nav-menu.js";
import { createClipboard } from "./ui/clipboard.js";
import { loadShareTools } from "./ui/share-loader.js";

const siteBase = new URL(document.documentElement.dataset.root || "../../", location.href);
const esc = (text) =>
    String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fold = (text) => String(text ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const asset = (path) => (/^https?:/.test(path) ? path : new URL(path, siteBase).href);
const thumbOf = (path) => (window.THUMBS && window.THUMBS[path.replace(/^\.\.\//, "")]) || null;
const itemPage = (item) => {
    const folder = item.isAudio ? "music" : item.kind === "game" ? "games" : item.kind === "art" ? "art" : "code";
    const url = new URL(`${folder}/index.html`, siteBase);
    if (item.id) url.searchParams.set("open", item.id);
    return url.href;
};

createNavMenu({ siteBase });
const bar = document.querySelector(".bar-actions");
createThemeToggle(bar);

// Search: the same box as the rest of the site, over the same project data.
const items = [
    ...(window.PROJECTS || []),
    ...(window.AUDIO_ITEMS || []).map((a) => ({ ...a, isAudio: true, image: a.cover }))
];
const { copyText } = createClipboard(() => null);
const search = createSiteSearch({
    items,
    fold,
    esc,
    asset,
    thumbOf,
    itemPage,
    siteBase,
    shareUrlFor: (p) => (p.isAudio ? "" : new URL(`p/${encodeURIComponent(p.id)}/`, siteBase).href),
    copyText
});
const searchButton = document.createElement("button");
searchButton.type = "button";
searchButton.className = "header-search";
searchButton.setAttribute("aria-label", "Search the site");
searchButton.setAttribute("aria-keyshortcuts", "Control+K Meta+K");
searchButton.title = "Search the site (Ctrl+K)";
searchButton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>`;
searchButton.addEventListener("click", () => search.open());
bar?.prepend(searchButton);

// Same "?" header button as the rest of the site, listing only the shortcuts
// that work on a project page.
const helpButton = document.createElement("button");
helpButton.type = "button";
helpButton.className = "header-help";
helpButton.textContent = "?";
helpButton.title = "Keyboard shortcuts (?)";
helpButton.setAttribute("aria-label", "Keyboard shortcuts");
helpButton.setAttribute("aria-haspopup", "dialog");
helpButton.setAttribute("aria-keyshortcuts", "?");
(bar?.querySelector(".theme-toggle") || searchButton).after(helpButton);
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
            <div><dt>Ctrl / ⌘ + K</dt><dd>Search the whole site</dd></div>
            <div><dt>↑ / ↓, Enter</dt><dd>Move through the search results and open one</dd></div>
            <div><dt>← / →</dt><dd>Previous or next picture in the picture viewer</dd></div>
            <div><dt>Esc</dt><dd>Close the search, the picture viewer or this help</dd></div>
            <div><dt>?</dt><dd>Open this help</dd></div>
        </dl>
    </div>`;
document.body.append(helpDialog);
const showHelp = () => { if (!helpDialog.open) helpDialog.showModal(); };
helpButton.addEventListener("click", showHelp);
helpDialog.addEventListener("click", (event) => {
    if (event.target === helpDialog || event.target.closest(".help-close")) helpDialog.close();
});
document.addEventListener("keydown", (event) => {
    if (event.key !== "?" || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest("input, textarea, [contenteditable], dialog[open]")) return;
    event.preventDefault();
    showHelp();
});

// Trailers: the YouTube picture turns into the player in place (no cookies
// until it is clicked). A modified click still opens YouTube in a new tab.
document.querySelectorAll(".case-trailer[data-youtube]").forEach((link) => {
    link.addEventListener("click", (event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        const frame = document.createElement("iframe");
        frame.className = "case-trailer";
        frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(link.dataset.youtube)}?rel=0&autoplay=1`;
        frame.title = link.closest("figure")?.querySelector("figcaption")?.textContent || "Trailer";
        frame.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture";
        frame.allowFullscreen = true;
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        link.replaceWith(frame);
        frame.focus();
    });
});

// Gallery: a picture opens large over the page, with arrows, Esc and swipes.
const links = [...document.querySelectorAll(".case-gallery a")];
if (links.length) {
    const viewer = document.createElement("dialog");
    viewer.className = "case-viewer";
    viewer.setAttribute("aria-label", "Picture viewer");
    viewer.innerHTML = `
        <img alt="">
        <p class="case-viewer-count" aria-live="polite"></p>
        <button type="button" class="case-viewer-close" aria-label="Close" title="Close (Esc)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        ${links.length > 1 ? `<button type="button" class="case-viewer-arrow prev" data-step="-1" aria-label="Previous picture"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg></button>
        <button type="button" class="case-viewer-arrow next" data-step="1" aria-label="Next picture"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>` : ""}`;
    document.body.append(viewer);
    const img = viewer.querySelector("img");
    const count = viewer.querySelector(".case-viewer-count");
    let index = 0;
    const show = (next) => {
        index = (next + links.length) % links.length;
        const link = links[index];
        img.src = link.href;
        img.alt = link.querySelector("img")?.alt || "";
        count.textContent = links.length > 1 ? `${index + 1} / ${links.length}` : "";
    };
    links.forEach((link, i) => link.addEventListener("click", (event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        show(i);
        viewer.showModal();
    }));
    viewer.addEventListener("click", (event) => {
        const step = event.target.closest("[data-step]");
        if (step) show(index + Number(step.dataset.step));
        else if (event.target.closest(".case-viewer-close") || event.target === viewer) viewer.close();
    });
    viewer.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") show(index - 1);
        if (event.key === "ArrowRight") show(index + 1);
    });
    let startX = null;
    viewer.addEventListener("pointerdown", (event) => { startX = event.clientX; });
    viewer.addEventListener("pointerup", (event) => {
        if (startX === null) return;
        const dx = event.clientX - startX;
        startX = null;
        if (Math.abs(dx) > 50 && links.length > 1) show(index + (dx < 0 ? 1 : -1));
    });
    viewer.addEventListener("close", () => links[index]?.focus({ preventScroll: true }));
}

// Before/after slider: the range input (keyboard and pointer) moves the split.
document.querySelectorAll(".compare-frame").forEach((frame) => {
    const range = frame.querySelector(".compare-range");
    const update = () => frame.style.setProperty("--pos", `${range.value}%`);
    range.addEventListener("input", update);
    update();
});

// On phones the picture goes through the share sheet, which must open soon after the tap:
// load the share tools once the page is idle so the first tap does not wait for them.
if (document.querySelector("[data-save-project-card]") && matchMedia("(pointer: coarse)").matches) {
    (window.requestIdleCallback || setTimeout)(() => loadShareTools(siteBase).catch(() => {}));
}

// "Save picture": the project card with its cover and QR, sent or downloaded.
document.querySelector("[data-save-project-card]")?.addEventListener("click", (event) => {
    const button = event.currentTarget;
    if (button.disabled) return;
    const label = button.querySelector("span");
    const { cardId: id, cardTitle: title, cardKicker: kicker, cardSummary: summary, cardImage: image, cardUrl: url, cardZone: zone } = button.dataset;
    button.disabled = true;
    loadShareTools(siteBase).then((tools) => tools.shareOrSaveProjectCard({ id, title, kicker, summary, image, url, zone })).then((message) => {
        if (message) label.textContent = message === "Shared." ? "Shared!" : "Saved!";
    }, (error) => {
        console.error(error);
        label.textContent = "Try again";
    }).finally(() => {
        button.disabled = false;
        setTimeout(() => { label.textContent = "Save picture"; }, 2200);
    });
});
