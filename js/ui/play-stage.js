// "Play in the browser" inside the project sheet: the game's own page loads in
// a frame over the sheet, with full screen, new tab and close. Only on wide
// screens with a mouse; phones and modifier clicks keep the normal new tab.
// The frame gets its src only on click, so a heavy WebGL build never loads
// unless asked, and closing removes it, which stops the game and its sound.
export function createPlayStage({ dialog, esc, onOpen }) {
    const wide = window.matchMedia?.("(min-width: 48rem) and (hover: hover) and (pointer: fine)");
    let stage = null;
    let returnFocus = null;

    const close = () => {
        if (!stage) return false;
        const frame = stage.querySelector("iframe");
        frame?.removeAttribute("src");
        stage.remove();
        stage = null;
        dialog.classList.remove("is-playing-game");
        returnFocus?.focus?.({ preventScroll: true });
        returnFocus = null;
        return true;
    };

    const open = (url, title, opener) => {
        close();
        returnFocus = opener;
        onOpen?.();
        stage = document.createElement("section");
        stage.className = "play-stage";
        stage.setAttribute("aria-label", `Playing ${title}`);
        stage.innerHTML = `
            <div class="play-bar">
                <p class="play-title"><svg class="icon" aria-hidden="true"><use href="#play"></use></svg>Playing <strong>${esc(title)}</strong></p>
                <div class="play-tools">
                    <button type="button" class="button ghost small" data-play-full><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>Full screen</button>
                    <a class="button ghost small" href="${esc(url)}" target="_blank" rel="noopener">New tab<span class="visually-hidden"> (opens in a new tab)</span></a>
                    <button type="button" class="button small" data-play-close>Back to details</button>
                </div>
            </div>
            <div class="play-frame-wrap">
                <iframe title="${esc(title)} (game)" allow="fullscreen; autoplay; gamepad; xr-spatial-tracking; clipboard-write" allowfullscreen></iframe>
                <p class="play-hint">Click the game to give it the keyboard. Esc leaves full screen.</p>
            </div>`;
        stage.querySelector("iframe").src = url;
        dialog.append(stage);
        dialog.classList.add("is-playing-game");
        const frame = stage.querySelector("iframe");
        frame.addEventListener("load", () => stage?.classList.add("is-loaded"), { once: true });
        stage.querySelector("[data-play-full]").addEventListener("click", () => {
            const req = frame.requestFullscreen || frame.webkitRequestFullscreen;
            if (req) Promise.resolve(req.call(frame)).catch(() => {});
            frame.focus();
        });
        stage.querySelector("[data-play-close]").addEventListener("click", close);
        frame.focus();
    };

    dialog.addEventListener("click", (event) => {
        const link = event.target.closest?.("a[data-play-inline]");
        if (!link || !wide?.matches) return;
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        event.stopPropagation();
        open(link.href, link.dataset.playInline || "the game", link);
    }, true);
    // Escape with the focus on the bar closes the game, not the sheet.
    dialog.addEventListener("cancel", (event) => {
        if (!stage) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        close();
    }, true);
    dialog.addEventListener("close", close);

    return { close, open, isOpen: () => !!stage, canInline: () => !!wide?.matches };
}
