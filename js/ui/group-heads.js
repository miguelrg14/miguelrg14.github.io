// Category badges and the shared "All" heading are presentation only.
// groupIcons is returned so the card renderer and the cover fallback can keep
// using the same glyphs without a second copy.
export function createGroupHeaderUI() {
    const groupIcons = {
        all: `<rect x="3.5" y="3.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/>`,
        game: `<path d="M7 8h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5.2 2l-1-1H9.2l-1 1A3 3 0 0 1 3 13v-1a4 4 0 0 1 4-4Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M7 11.5v3M5.5 13h3M16 12h.01M18 13.5h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
        art: `<path d="m4 20 4-1 10-10-3-3L5 16l-1 4Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="m14 6 4 4" fill="none" stroke="currentColor" stroke-width="1.9"/>`,
        cube: `<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 0v10m0 0 9-5m-9 5-9-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>`,
        ai: `<circle cx="12" cy="12" r="3.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
        web: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" fill="none" stroke="currentColor" stroke-width="1.8"/>`,
        music: `<path d="M9 18V5l10-2v13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="6" cy="18" r="3" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="16" cy="16" r="3" fill="none" stroke="currentColor" stroke-width="1.9"/>`,
        code: `<path d="m9 6-6 6 6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
    };

    const groupIconFor = (id) => {
        if (/^(games|solo|team)$/.test(id)) return "game";
        if (id === "game" || /^(albums|studio)$/.test(id)) return "music";
        if (/^(digital|pixel|art)$/.test(id)) return "art";
        if (id === "3d" || /engine|graphic/i.test(id)) return "cube";
        if (/ai/i.test(id)) return "ai";
        if (id === "web") return "web";
        return "code";
    };

    // The flat shelf needs the same labelled head as the category sections.
    const allHead = () => `<div class="group-head all-head">
    <span class="group-badge" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${groupIcons.all}</svg></span>
    <h2>All</h2>
</div>`;

    function decorateGroupHeads() {
        // Same hue as the page, just slightly different shades per subcategory.
        const tones = ["", "tone-mid", "tone-deep"];
        const groups = [...document.querySelectorAll(".group[data-group]")];
        groups.forEach((group, index) => {
            const head = group.querySelector(".group-head");
            const title = head?.querySelector("h2");
            if (!head || !title || head.querySelector(".group-badge")) return;
            const tone = tones[index % tones.length];
            if (tone) head.classList.add(tone);
            const badge = document.createElement("span");
            badge.className = "group-badge";
            badge.setAttribute("aria-hidden", "true");
            badge.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${groupIcons[groupIconFor(group.dataset.group)]}</svg>`;
            head.prepend(badge);
        });
    }

    // The visible counter stays inside the heading so the group's accessible name
    // includes the live number of matching projects.
    function setGroupHeadCount(group, count) {
        const title = group?.querySelector(".group-head h2");
        if (!title) return;
        let badge = title.querySelector(".group-count");
        if (!badge) {
            badge = document.createElement("span");
            badge.className = "group-count";
            title.append(badge);
        }
        badge.innerHTML = `<span aria-hidden="true"> · <span class="group-count-value">${count}</span></span><span class="visually-hidden"> ${count} ${count === 1 ? "project" : "projects"}</span>`;
    }

    return { groupIcons, groupIconFor, allHead, decorateGroupHeads, setGroupHeadCount };
}
