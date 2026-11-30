// Filter-menu plumbing is DOM-only, so it lives outside the orchestrator.
// The factory keeps the same listeners and markup that main.js used to own.
export function createFilterMenuInteractions() {
    function keepFilterPanelInView(menu) {
        const panel = menu?.querySelector(".filter-sheet") || menu?.querySelector(".filters");
        if (!panel) return;
        const shift = () => {
            panel.style.transform = "";
            if (!menu.open) return;
            const box = panel.getBoundingClientRect();
            const delta = box.left < 8 ? 8 - box.left : box.right > innerWidth - 8 ? innerWidth - 8 - box.right : 0;
            if (delta) panel.style.transform = `translateX(${delta}px)`;
        };
        menu.addEventListener("toggle", () => requestAnimationFrame(shift));
        window.addEventListener("resize", shift);
        // The wheel must always drive the panel while it can still scroll in that
        // direction, even over a chip, and never jump to the page behind it.
        panel.addEventListener("wheel", (event) => {
            const top = panel.scrollTop;
            const max = panel.scrollHeight - panel.clientHeight;
            const up = event.deltaY < 0 && top > 0;
            const down = event.deltaY > 0 && top < max;
            if (!up && !down) return;
            event.preventDefault();
            panel.scrollTop = Math.max(0, Math.min(max, top + event.deltaY));
        }, { passive: false });
    }

    // Opening one menu closes the other so both panels never overlap.
    function linkFilterMenus() {
        const menus = [...document.querySelectorAll(".filter-bar .filter-menu")];
        menus.forEach((menu) => {
            menu.addEventListener("toggle", () => {
                // The search chip is kept in sync by applyFilterSearch; closing the
                // panel must not drop its result count.
                if (!menu.open) return;
                menus.forEach((other) => { if (other !== menu) other.open = false; });
            });
            menu.addEventListener("keydown", (event) => {
                const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
                if (!keys.includes(event.key)) return;
                const buttons = [...menu.querySelectorAll(".filters button[data-group], .filters button[data-tag], .filters button[data-tag-more], .filter-order, .filter-only, .filter-reset, .filter-close")].filter((b) =>
                    b.getClientRects().length && b.getAttribute("aria-disabled") !== "true");
                if (document.activeElement?.classList.contains("filter-search")) return;
                const current = buttons.indexOf(document.activeElement);
                if (current < 0) return;
                event.preventDefault();
                let next = current;
                if (event.key === "Home") next = 0;
                else if (event.key === "End") next = buttons.length - 1;
                else if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (current + 1) % buttons.length;
                else next = (current - 1 + buttons.length) % buttons.length;
                buttons[next].focus();
            });
        });
    }

    // Disclosures behave like popovers: Escape and clicks outside dismiss them.
    function wireFilterMenuDismiss() {
        // Esc clears a typed search anywhere on the page, but leaves dialogs and
        // real text fields alone. It runs before the sheet dismissal below so a
        // pending search is not lost while the panel closes.
        document.addEventListener("keydown", (event) => {
            if (event.key !== "Escape" || event.defaultPrevented) return;
            if (document.querySelector("dialog[open]")) return;
            if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
            const main = document.querySelector("main:not([hidden])");
            const wrap = [...(main?.querySelectorAll(".filter-search-wrap") || [])]
                .find((item) => item.querySelector(".filter-search")?.value);
            const clear = wrap?.querySelector(".filter-search-clear");
            if (!clear || clear.hidden) return;
            event.preventDefault();
            event.stopPropagation();
            clear.click();
        });
        document.addEventListener("keydown", (event) => {
            if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
            const menu = document.querySelector(".filter-menu[open]");
            if (!menu) return;
            menu.open = false;
            menu.querySelector("summary")?.focus();
        });
        document.addEventListener("click", (event) => {
            if (!(event.target instanceof Element) || event.target.closest(".filter-menu")) return;
            document.querySelectorAll(".filter-menu[open]").forEach((menu) => { menu.open = false; });
        });
        // Short presets for the common taps. Dialogs and text fields keep their keys.
        document.addEventListener("keydown", (event) => {
            if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
            if (document.querySelector("dialog[open]")) return;
            if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
            const main = document.querySelector("main:not([hidden])") || document;
            const key = event.key.toLowerCase();
            const inPresets = event.target instanceof Element && !!event.target.closest(".filter-presets");
            let button = null;
            // Plain digits still switch categories. Presets use them only while
            // their row has focus, or anywhere with Shift held.
            if (/^[1-4]$/.test(event.key) && (event.shiftKey || inPresets)) {
                button = main.querySelectorAll(".filter-presets button[data-preset]")[Number(event.key) - 1];
            } else if (key === "c") button = main.querySelector(".filter-compact");
            else if (key === "j") button = main.querySelector(".filter-jump:not([hidden])");
            if (!button || !button.getClientRects().length) return;
            event.preventDefault();
            button.click();
        });
    }

    return { keepFilterPanelInView, linkFilterMenus, wireFilterMenuDismiss };
}
