// Work found by tools/sync-feeds.js (data/auto.js) joins the hand-written lists
// before anything renders. Hand-written entries keep their place and win on id.
export function mergeAutoFeed() {
    const feed = window.AUTO_FEED;
    if (!feed || feed.merged) return;
    feed.merged = true;
    const addNew = (list, items) => {
        if (!Array.isArray(list)) return;
        const ids = new Set(list.map((item) => item.id));
        (items || []).forEach((item) => { if (!ids.has(item.id)) list.push(item); });
    };
    addNew(window.PROJECTS, feed.projects);
    addNew(window.AUDIO_ITEMS, feed.audio);
    // Galleries: the pictures added by hand come first, then the ones found in the repository.
    const galleries = (window.PROJECT_MEDIA ||= {});
    const addGallery = (id, items) => { if (items?.length) galleries[id] = [...(galleries[id] || []), ...items]; };
    Object.entries(feed.media || {}).forEach(([id, items]) => addGallery(id, items));
    (window.PROJECTS || []).forEach((p) => addGallery(p.id, p.media));
    // Art pieces are static HTML, so ArtStation work gets its own section in
    // every Art gallery already in the document (the router caches all pages).
    const art = feed.art || [];
    if (!art.length) return;
    const attr = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/'/g, "&#39;");
    const pieces = art.map((a) => `
                    <li data-item data-tags='${attr(JSON.stringify(a.tags || []))}' data-link="${attr(a.links?.[0]?.url)}">
                        <figure>
                            <button type="button" aria-label="Enlarge ${attr(a.title)}" data-cover="${attr(a.id)}"><img src="${attr(a.thumb || a.image)}" data-full="${attr(a.image)}" alt="${attr(a.alt || a.title)}" width="1200" height="900" loading="lazy" decoding="async"></button>
                            <figcaption><strong>${attr(a.title)}</strong>${attr(a.summary)}</figcaption>
                        </figure>
                    </li>`).join("");
    document.querySelectorAll("[data-group-filter]").forEach((box) => {
        if (!box.querySelector(".gallery") || box.querySelector('[data-group="artstation"]')) return;
        const section = document.createElement("section");
        section.className = "group";
        section.dataset.group = "artstation";
        section.setAttribute("aria-labelledby", "art-artstation");
        section.innerHTML = `
                <div class="group-head">
                    <h2 id="art-artstation">On ArtStation</h2>
                    <p class="group-intro">Latest work posted on ArtStation.</p>
                </div>
                <ul class="gallery">${pieces}</ul>`;
        const empty = box.querySelector(":scope > .empty");
        box.insertBefore(section, empty);
    });
}
