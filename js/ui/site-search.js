// Site-wide search: Ctrl/⌘ + K (or the header button) opens one box that finds
// any game, code project, art piece, track or page. Results are plain links, so
// the router handles them like any other navigation and ?open= shows the sheet.

const PAGES = [
    { title: "Home", meta: "Page", path: "index.html", words: "start tools" },
    // The About text on Home: name, places, studies and events.
    { title: "About me", meta: "Home", path: "index.html#about", words: "about me miguel rodriguez gallego vigo spain galicia studies esne oviedo udit madrid thesis internship esdac cometcon gijon ps talents match in games producer languages spanish galician english" },
    { title: "Games", meta: "Page", icon: "play", path: "games/index.html", words: "play unity" },
    { title: "Code", meta: "Page", icon: "code", path: "code/index.html", words: "github source engine" },
    { title: "Art", meta: "Page", icon: "palette", path: "art/index.html", words: "illustration drawing 3d models pixel" },
    { title: "Audio", meta: "Page", icon: "music", path: "music/index.html", words: "music tracks sound soundcloud" },
    { title: "Contact", meta: "Page", icon: "mail", path: "contact/index.html", words: "email message hire" },
    { title: "Share", meta: "Page", icon: "share", path: "share/index.html", words: "qr link" }
];

const HOUSE = '<path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z" fill="currentColor"/>';
const KIND_LABEL = { game: "Game", code: "Code", art: "Art", audio: "Audio" };

export function createSiteSearch({ items, fold, esc, asset, thumbOf, itemPage, siteBase, beforeOpen, shareUrlFor, copyText }) {
    const entries = [
        ...items.map((p) => {
            const kind = p.isAudio ? "audio" : p.kind || "code";
            return {
                title: p.title || "",
                meta: KIND_LABEL[kind] || "Project",
                href: itemPage(p),
                share: shareUrlFor?.(p) || itemPage(p),
                image: p.image ? asset(thumbOf(p.image) || p.image) : "",
                haystack: fold([p.title, p.tags, p.meta, p.team, p.role, p.year, p.summary].flat().filter(Boolean).join(" "))
            };
        }),
        ...PAGES.map((page) => ({
            title: page.title,
            meta: page.meta,
            href: new URL(page.path, siteBase).href,
            icon: page.icon,
            image: "",
            haystack: fold(`${page.title} ${page.words}`)
        }))
    ].map((entry) => ({
        ...entry,
        titleKey: fold(entry.title),
        // Words match from their start, so "ai" finds "AI" but not "painting".
        tokens: entry.haystack.split(/[^a-z0-9+#]+/).filter(Boolean)
    }));

    const dialog = document.createElement("dialog");
    dialog.className = "site-search";
    dialog.setAttribute("aria-label", "Search the site");
    dialog.innerHTML = `
        <div class="site-search-box">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>
            <input type="search" class="site-search-input" placeholder="Search games, code, art, audio…" aria-label="Search the site" autocomplete="off" spellcheck="false">
            <kbd class="site-search-esc">Esc</kbd>
        </div>
        <ul class="site-search-results" role="list"></ul>
        <p class="site-search-empty" hidden>Nothing matches. Try a tool like “Unity” or a word like “AI”.</p>
        <p class="site-search-status visually-hidden" role="status" aria-live="polite"></p>`;
    document.body.appendChild(dialog);

    const input = dialog.querySelector(".site-search-input");
    const list = dialog.querySelector(".site-search-results");
    const empty = dialog.querySelector(".site-search-empty");
    const status = dialog.querySelector(".site-search-status");

    const score = (entry, words) => {
        if (!words.every((word) => entry.tokens.some((token) => token.startsWith(word)))) return -1;
        let points = 0;
        words.forEach((word) => {
            if (entry.titleKey.startsWith(word)) points += 4;
            else if (entry.titleKey.includes(word)) points += 2;
        });
        return points;
    };

    const render = () => {
        const words = fold(input.value).split(/\s+/).filter(Boolean);
        const found = words.length
            ? entries
                .map((entry) => ({ entry, points: score(entry, words) }))
                .filter((hit) => hit.points >= 0)
                .sort((a, b) => b.points - a.points)
                .slice(0, 8)
                .map((hit) => hit.entry)
            : entries.filter((entry) => entry.meta === "Page");
        list.innerHTML = found.map((entry) => `<li class="site-search-row">
            <a class="site-search-hit" href="${esc(entry.href)}">
                ${entry.image
                    ? `<img src="${esc(entry.image)}" alt="" width="64" height="36" loading="lazy" decoding="async">`
                    : `<span class="site-search-glyph" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24">${entry.icon ? `<use href="#${entry.icon}"></use>` : HOUSE}</svg></span>`}
                <span class="site-search-text"><strong>${esc(entry.title)}</strong><span>${esc(entry.meta)}</span></span>
            </a>
            ${entry.share && copyText ? `<button type="button" class="site-search-copy" data-copy-share="${esc(entry.share)}" aria-label="Copy a link to ${esc(entry.title)}" title="Copy link"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#link"></use></svg></button>` : ""}
        </li>`).join("");
        empty.hidden = found.length > 0;
        status.textContent = words.length ? `${found.length} result${found.length === 1 ? "" : "s"}` : "";
    };

    const hits = () => [...list.querySelectorAll(".site-search-hit")];

    const open = () => {
        if (dialog.open) return;
        beforeOpen?.();
        document.querySelectorAll("dialog[open]").forEach((other) => other.close());
        input.value = "";
        render();
        dialog.showModal();
        input.focus();
    };

    input.addEventListener("input", render);
    dialog.addEventListener("keydown", (event) => {
        const links = hits();
        const at = links.indexOf(document.activeElement);
        if (event.key === "ArrowDown" && links.length) {
            event.preventDefault();
            links[Math.min(at + 1, links.length - 1)].focus();
        } else if (event.key === "ArrowUp" && links.length) {
            event.preventDefault();
            if (at <= 0) input.focus();
            else links[at - 1].focus();
        } else if (event.key === "Enter" && document.activeElement === input && links.length) {
            event.preventDefault();
            links[0].click();
        }
    });
    // A click on a result is a normal link; the router swaps the page and
    // closes open dialogs. Close here too, for the current page's own links.
    list.addEventListener("click", (event) => {
        // Copy a result link without leaving the search.
        const copy = event.target.closest("[data-copy-share]");
        if (copy) {
            copyText(copy.dataset.copyShare).then((copied) => {
                status.textContent = copied ? "Link copied." : "Copy failed.";
                copy.classList.toggle("is-copied", copied);
                setTimeout(() => copy.classList.remove("is-copied"), 1500);
            });
            return;
        }
        if (event.target.closest("a")) dialog.close();
    });
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
    });

    document.addEventListener("keydown", (event) => {
        if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey) || event.altKey) return;
        event.preventDefault();
        if (dialog.open) dialog.close();
        else open();
    });

    return { open, dialog };
}
