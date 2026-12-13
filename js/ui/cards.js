// Shared card renderers. Kept as a factory so the HTML strings stay byte-for-byte
// identical to the old inline versions: helpers are injected, not duplicated.

export function createCardRenderers({
    esc,
    asset,
    coverSrcSet,
    thumbOf,
    searchableText,
    isOfficialTag,
    tagLabel,
    tagFilterLabel,
    tagIcon,
    toolColorStyle,
    projectSearchText,
    projectHitFields,
    audioHitFields,
    groupIcons,
    media,
    linkIcons,
    orderedLinks,
    linkTargetAttrs,
    linkTargetSuffix
}) {
function tagStrip(item, projectId = "") {
    const tags = item.tags || [];
    if (!tags.length) return "";
    const ordered = [...tags.filter(isOfficialTag), ...tags.filter((tag) => !isOfficialTag(tag))];
    const chip = (tag) => {
        const label = tagFilterLabel(tag);
        const id = projectId ? ` data-tag-project="${esc(projectId)}"` : "";
        const attrs = `type="button" data-tag-button="${esc(tag)}" data-tag="${esc(tag)}"${id} aria-pressed="false" title="${esc(label)}" aria-label="${esc(label)}"`;
        if (isOfficialTag(tag)) {
            return `<li data-extra-tag><button ${attrs}${toolColorStyle(tag)} class="tag-icon-button is-tool">${tagIcon(tag)}</button></li>`;
        }
        return `<li data-extra-tag><button ${attrs} class="tag-text-button">${esc(tagLabel(tag))}</button></li>`;
    };
    const chips = ordered.map(chip).join("");
    const more = `<li class="tag-overflow-item" hidden><button type="button" class="tag-overflow-button" data-tag-overflow hidden aria-expanded="false">+...</button></li>`;
    return `<ul class="tag-strip" aria-label="Tags and tools used">${chips}${more}</ul>`;
}

function trailerSlide(item, p, hidden = "") {
    const label = `Play trailer of ${p.title}`;
    return `<div class="trailer-stage" data-media-slide${hidden} data-media-kind="youtube" data-poster="${esc(item.poster)}" style="--trailer-cover: url('${esc(item.poster)}')">
        <img class="trailer-poster" src="${esc(item.poster)}" alt="" loading="lazy" decoding="async" width="1280" height="720">
        <button type="button" class="trailer-play" data-trailer-play aria-label="${esc(label)}" title="${esc(label)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg><span class="visually-hidden">Play trailer</span></button>
        <iframe class="trailer-frame" data-src="${esc(item.src)}" title="${esc(item.alt)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" hidden></iframe>
    </div>`;
}

function cardLinks(p) {
    const details = `<li><button type="button" class="button ghost small card-details" data-open-project="${esc(p.id)}" aria-label="Details of ${esc(p.title)}" title="Details of ${esc(p.title)}"><span class="card-details-label">Details</span><svg class="icon" aria-hidden="true"><use href="#arrow"></use></svg></button></li>`;
    const links = orderedLinks(p);
    const items = links.map((link) => {
        const icon = `<svg class="icon" aria-hidden="true"><use href="#${linkIcons[link.kind] || "arrow"}"></use></svg>`;
        const suffix = linkTargetSuffix(link.url);
        return `<li><a class="icon-link" href="${esc(link.url)}"${linkTargetAttrs(link.url)} title="${esc(link.label + suffix)}" aria-label="${esc(link.label + " (" + p.title + ")" + suffix)}">${icon}</a></li>`;
    }).join("");
    // Short action rows stay on one line; the extra control mirrors the tag strip.
    const more = `<li class="link-overflow-item" hidden><button type="button" class="link-overflow-button" data-link-overflow hidden aria-expanded="false">+...</button></li>`;
    return `<ul class="actions card-links" aria-label="More on ${esc(p.title)}">${details}${items}${more}</ul>`;
}

// Years and team only: the role is too long for one line and is shown in the open sheet.
// Code projects are all solo work, so there "Solo project" would only repeat on every card.
// Art and audio entries have no year or team: their own meta line ("Ambient · 2024")
// takes its place, so every card of a row has the same lines. A remade project gets its
// "Rebuilt" badge here, beside the years, rather than over its picture.
const cardMetaLine = (p) => {
    const team = p.kind === "code" && /^solo/i.test(p.team || "") ? "" : p.team;
    const text = [p.year, team].filter(Boolean).map(String).join(" · ") || String(p.meta || "");
    const badge = p.rebuilt ? `<span class="card-badge">Rebuilt ${esc(String(p.rebuilt))}</span>` : "";
    return text || badge ? `<p class="card-meta-line" title="${esc(text)}">${badge}<span>${esc(text)}</span></p>` : "";
};
// Projects with a "play" link get a small badge on their picture (see CSS).
const playableAttr = (p) => ((p.links || []).some((link) => link.kind === "play") ? " data-playable" : "");
function card(p, index = 0) {
    const search = p.tags.map((t) => t.toLowerCase());
    const projectGroups = p.groups || (p.group ? [p.group] : (p.kind === "game" ? ["games"] : []));
    return `<li class="card" data-project="${esc(p.id)}"${playableAttr(p)} data-zone="${esc(p.kind || "code")}" data-year="${esc(p.year || "")}" data-updated="${esc(p.updated || "")}" data-groups="${esc(JSON.stringify(projectGroups))}" data-tags="${esc(JSON.stringify(search))}" data-hitfields="${esc(projectHitFields(p))}" data-search="${esc(projectSearchText(p))}">
        ${media(p, false, 0, true, index < 2)}
        <h3 title="${esc(p.title)}">${esc(p.title)}</h3>
        ${cardMetaLine(p)}
        ${tagStrip(p, p.id)}
        <p class="card-search-hit" hidden></p>
        ${cardLinks(p)}
    </li>`;
}

function gameRow(p, index = 0) {
    const search = p.tags.map((t) => t.toLowerCase());
    return `<article class="game" id="${esc(p.id)}" data-project="${esc(p.id)}"${playableAttr(p)} data-item data-year="${esc(p.year || "")}" data-updated="${esc(p.updated || "")}" data-tags="${esc(JSON.stringify(search))}" data-hitfields="${esc(projectHitFields(p))}" data-search="${esc(projectSearchText(p))}">
        ${media(p, false, 0, true, index < 2)}
        <div class="game-body">
            <h2 title="${esc(p.title)}">${esc(p.title)}</h2>
            ${cardMetaLine(p)}
            ${tagStrip(p, p.id)}
            <p class="card-search-hit" hidden></p>
            ${cardLinks(p)}
        </div>
    </article>`;
}

function audioCard(a, index = 0) {
    const eager = index < 2;
    const cover = thumbOf(a.cover) || a.cover;
    const srcset = coverSrcSet(cover);
    const video = a.coverVideo
        ? `<video muted loop playsinline preload="none" aria-hidden="true" data-src="${esc(asset(a.coverVideo))}"></video>`
        : "";
    const search = (a.tags || []).map((t) => t.toLowerCase());
    const year = String(a.meta || "").match(/(?:19|20)\d{2}/g)?.pop() || "";
    const audioSearch = searchableText(a.title, a.tags, a.meta, a.summary);
    return `<li class="audio-card" data-item data-year="${esc(year)}" data-tags="${esc(JSON.stringify(search))}" data-hitfields="${esc(audioHitFields(a))}" data-search="${esc(audioSearch)}">
        <div class="audio-art audio-cover" data-open-audio="${esc(a.id)}" style="--cover: url('${esc(asset(cover))}')">
            <span class="audio-backdrop" aria-hidden="true"></span>
            <img src="${esc(asset(cover))}" alt="" loading="${eager ? "eager" : "lazy"}"${eager ? ' fetchpriority="high"' : ""} decoding="async" width="600" height="600"${srcset}>${video}
        </div>
        <button type="button" class="audio-open" data-project="${esc(a.id)}">
            <span class="visually-hidden">Details of </span><span class="audio-title">${esc(a.title)}</span>
            <span class="audio-meta">${esc(a.meta)}</span>
        </button>
        ${tagStrip(a, a.id)}
        <p class="card-search-hit" hidden></p>
    </li>`;
}

function zoneCard(p, zone, eager = false) {
    const icon = groupIcons[zone.icon] || "";
    const count = Number(zone.count) || 0;
    const countLabel = `${count} ${count === 1 ? "project" : "projects"}`;
    return `<li class="zone-item" data-zone="${esc(zone.icon)}">
        <p class="zone-label zone-${esc(zone.icon)}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><span>${esc(zone.label)}</span></p>
        <article class="card zone-card" data-project="${esc(p.id)}" data-zone="${esc(zone.icon)}" data-hitfields="${esc(projectHitFields(p))}" data-search="${esc(projectSearchText(p))}">
            ${media(p, false, 0, true, eager)}
            <h3>${esc(p.title)}</h3>
            ${cardMetaLine(p)}
            ${tagStrip(p, p.id)}
            <p class="card-search-hit" hidden></p>
        </article>
        <a class="button ghost small zone-link" href="${esc(zone.href)}">${esc(zone.cta)}${count ? `<span class="zone-count" aria-hidden="true">${count}</span>` : ""}<span class="visually-hidden"> ${esc(countLabel)}</span><svg class="icon" aria-hidden="true"><use href="#arrow"></use></svg></a>
    </li>`;
}

return { tagStrip, trailerSlide, cardLinks, cardMetaLine, card, gameRow, audioCard, zoneCard };
}
