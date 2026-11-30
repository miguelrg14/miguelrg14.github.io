// Tag-group markup, chip ordering and card-tag labels are one concern.
// The factory receives the small helpers they need instead of importing main.js.
export function createFilterGroups({
    esc, fold, tagLabel, toolColorStyle, panelTagIcon,
    buttonLabel, syncTagExpansion, applyFilterSearch,
    tagFilterLabel, tagItemTag, fitTagPreview, setTagStripExpanded,
    VIEW_IDS, TAG_VISIBLE_LIMIT
}) {
    // Tags describe the work; Art also files the tools used to make it.
    // The first four Code headings match Toolbox sections; Games adds the tags
    // of the games listed as a Code category.
    const GAME_TAG_SECTIONS = [
        ["Technologies", ["unity", "c#", "unreal", "c++", "blueprints"]],
        ["Genre", ["horror", "dungeon crawler", "wave shooter", "arcade shooter", "casual"]],
        ["View", ["first-person", "top-down", "2d", "3d"]],
        ["Features", ["zombies", "puzzle", "boss fights", "climbing", "pixel art"]],
        ["Platform", ["browser", "mobile"]],
        ["Techniques", ["procedural mesh", "simulation", "tests"]]
    ];
    // Dimension and platform tags belong to Code work too, not only to games.
    const CODE_CORE_SECTIONS = [
        ["Technologies", ["unity", "unreal", "opengl", "c++", "c#", "blueprints", "net", "html", "css", "javascript", "php", "mysql", "sqlite", "python", "node", "git", "github"]],
        ["Visual", ["renderer", "shaders", "vfx", "procedural mesh", "2d", "3d", "pixel art", "first-person", "top-down"]],
        ["Systems", ["engine", "simulation", "ai", "multiplayer", "networking"]],
        ["Practice", ["tests", "web", "rpg", "board games", "chat", "sql"]],
        ["Platform", ["browser", "mobile"]]
    ];
    const codeCoreTags = new Set(CODE_CORE_SECTIONS.flatMap(([, tags]) => tags));
    const TAG_GROUP_SECTIONS = {
        code: [
            ...CODE_CORE_SECTIONS,
            ["Games", GAME_TAG_SECTIONS.flatMap(([, tags]) => tags).filter((tag) => !codeCoreTags.has(tag))]
        ],
        games: GAME_TAG_SECTIONS,
        art: [
            ["Technologies", ["blender", "photoshop", "illustrator"]],
            ["Subjects", ["character design", "environment", "zombies"]],
            ["Styles", ["illustration", "painting", "watercolour", "pixel art", "low poly"]],
            ["Views", ["isometric", "top-down", "2d", "3d"]],
            ["Themes", ["western", "fantasy"]]
        ],
        music: [
            ["Technologies", ["fl studio"]],
            ["Styles", ["ambient", "synthwave", "synth"]],
            ["Work", ["soundtrack", "sound effects", "sound design", "mixing", "djing", "plugins"]],
            ["Themes", ["casual", "horror", "fantasy"]]
        ]
    };
    const allowedTags = (page) => (TAG_GROUP_SECTIONS[page] || []).flatMap(([, tags]) => tags);
    // Each tag group gets its own quiet tint so the blocks are easy to scan.
    const TAG_THEMES = ["sky", "mint", "amber", "lilac"];
    const PINNED_TAG_GROUP = "technologies";
    // Keep the old group id so saved "Show more" state keeps working after the rename.
    const TAG_GROUP_IDS = new Map([["technologies", "made-with"]]);
    const tagGroupTitle = (group) => fold(group.querySelector(".tag-group-title")?.firstChild?.textContent || "");
    const isPinnedTagGroup = (group) => tagGroupTitle(group) === PINNED_TAG_GROUP;

    function organizeTagFilters(panel, page) {
        if (!panel || panel.querySelector(".tag-group")) return;
        panel.classList.add("grouped-tags");
        const buttons = [...panel.querySelectorAll("button[data-tag]")]
            .filter((button) => button.dataset.tag && button.dataset.tag !== "all");
        if (!buttons.length) return;
        const sections = TAG_GROUP_SECTIONS[page] || [];
        const assigned = new Set(sections.flatMap(([, tags]) => tags));
        const present = new Set(buttons.map((button) => button.dataset.tag));
        const groups = sections
            .map(([title, tags]) => ({ title, tags: tags.filter((tag) => present.has(tag)) }))
            .filter((group) => group.tags.length);
        const leftovers = buttons.filter((button) => !assigned.has(button.dataset.tag)).map((button) => button.dataset.tag);
        if (leftovers.length) groups.push({ title: "Other", tags: leftovers });
        groups.sort((a, b) => Number(fold(b.title) === PINNED_TAG_GROUP) - Number(fold(a.title) === PINNED_TAG_GROUP));
        groups.forEach((group, index) => {
            const wrap = document.createElement("div");
            wrap.className = "tag-group";
            wrap.dataset.tagTheme = TAG_THEMES[index % TAG_THEMES.length];
            wrap.setAttribute("role", "group");
            const key = fold(group.title);
            const id = `tag-group-${page}-${TAG_GROUP_IDS.get(key) || key.replace(/[^a-z0-9]+/g, "-")}`;
            wrap.dataset.tagGroup = id;
            wrap.id = id;
            const heading = document.createElement("p");
            heading.className = "tag-group-title";
            heading.id = `${id}-title`;
            heading.textContent = group.title;
            const selectedCount = document.createElement("span");
            selectedCount.className = "tag-group-selected";
            selectedCount.setAttribute("aria-live", "polite");
            selectedCount.hidden = true;
            heading.append(selectedCount);
            wrap.setAttribute("aria-labelledby", `${id}-title`);
            wrap.appendChild(heading);
            group.node = wrap;
            group.tags.forEach((tag, tagIndex) => {
                const button = buttons.find((candidate) => candidate.dataset.tag === tag);
                if (!button) return;
                button.dataset.tagIndex = String(tagIndex);
                wrap.appendChild(button);
            });
            if (group.tags.length > TAG_VISIBLE_LIMIT) {
                const more = document.createElement("button");
                more.type = "button";
                more.className = "tag-group-more";
                more.dataset.tagMore = "";
                more.setAttribute("aria-expanded", "false");
                more.setAttribute("aria-controls", id);
                more.textContent = `Show ${group.tags.length - TAG_VISIBLE_LIMIT} more`;
                more.title = `Show the remaining tags in ${group.title}`;
                wrap.appendChild(more);
            }
            panel.appendChild(wrap);
        });
    }

    function expandedTagGroups(panel) {
        return [...(panel?.querySelectorAll(".tag-group") || [])]
            .filter((group) => group.querySelector(".tag-group-more")?.getAttribute("aria-expanded") === "true")
            .map((group) => group.dataset.tagGroup)
            .filter(Boolean);
    }

    function setExpandedTagGroups(panel, ids = []) {
        const wanted = new Set(ids);
        panel?.querySelectorAll(".tag-group").forEach((group) => {
            const more = group.querySelector(".tag-group-more");
            if (more) more.setAttribute("aria-expanded", String(wanted.has(group.dataset.tagGroup)));
        });
    }

    // Both renderers get their tags from the items they show, so Code includes the games.
    function buildTagFilters(panel, page, items, tagsOf) {
        if (!panel) return;
        const available = [...new Set(items.flatMap(tagsOf))];
        const allowed = allowedTags(page);
        const used = (allowed.length ? available.filter((tag) => allowed.includes(tag)) : available)
            .sort((a, b) => tagLabel(a).localeCompare(tagLabel(b)));
        panel.innerHTML = `<legend>Tags</legend>` + used.map((tag) =>
            `<button type="button" data-tag="${esc(tag)}" class="filter-tag-tool"${toolColorStyle(tag)} aria-pressed="false">${panelTagIcon(tag)}${esc(tagLabel(tag))}</button>`).join("");
        panel.title = "Shows projects that match every selected tag";
        organizeTagFilters(panel, page);
    }

    function sortFilterChips(panel, order) {
        const chips = [...panel.querySelectorAll("button[data-group], button[data-tag]")]
            .filter((b) => b.dataset.tag !== "all" && !VIEW_IDS.has(b.dataset.group || ""));
        const text = (b) => fold(buttonLabel(b));
        const arrange = (nodes) => {
            nodes.sort((a, b) => order === "count"
                ? (Number(b.querySelector(".count")?.textContent) || 0) - (Number(a.querySelector(".count")?.textContent) || 0) || text(a).localeCompare(text(b))
                : text(a).localeCompare(text(b)));
            nodes.forEach((chip, index) => {
                chip.parentNode?.appendChild(chip);
                chip.dataset.filterIndex = String(index);
            });
        };
        const groups = [...panel.querySelectorAll(".tag-group")];
        if (groups.length) {
            const title = tagGroupTitle;
            const count = (group) => Math.max(0, ...[...group.querySelectorAll(".count")].map((el) => Number(el.textContent) || 0));
            groups.sort((a, b) => {
                const pinned = Number(isPinnedTagGroup(b)) - Number(isPinnedTagGroup(a));
                if (pinned) return pinned;
                return order === "count"
                    ? count(b) - count(a) || title(a).localeCompare(title(b))
                    : title(a).localeCompare(title(b));
            });
            groups.forEach((group, index) => {
                group.parentNode?.appendChild(group);
                group.dataset.filterIndex = String(index);
            });
            groups.forEach((group) => {
                arrange([...group.querySelectorAll("button[data-group], button[data-tag]")]);
                [...group.querySelectorAll("button[data-tag]")].forEach((chip, index) => {
                    chip.dataset.tagIndex = String(index);
                });
                const more = group.querySelector(".tag-group-more");
                if (more) group.appendChild(more);
            });
            arrange(chips.filter((button) => button.dataset.group));
            syncTagExpansion(panel, [...panel.querySelectorAll('button[data-tag][aria-pressed="true"]')].map((button) => button.dataset.tag));
            return;
        }
        arrange(chips);
    }

    // Counts change whenever a filter changes, so a count-led panel must follow
    // them. Typing is excluded to keep the caret still while the query is edited.
    function syncFilterChipOrder(panel, order, query) {
        if (!panel || (order !== "count" && order !== "recent")) return;
        const focused = panel.contains(document.activeElement) ? document.activeElement : null;
        if (focused?.classList.contains("filter-search")) return;
        // appendChild() resorts by moving nodes. Remember the chip under the
        // keyboard and put the focus back on the same one afterwards.
        const attr = focused?.dataset.tag ? "data-tag" : focused?.dataset.group ? "data-group" : "";
        const key = attr ? focused.getAttribute(attr) : "";
        sortFilterChips(panel, order === "recent" ? "count" : order);
        if (attr && key) {
            const again = [...panel.querySelectorAll(`button[${attr}]`)]
                .find((button) => button.getAttribute(attr) === key && button.getClientRects().length);
            if (again) again.focus({ preventScroll: true });
        }
        applyFilterSearch(panel, query);
    }

    // A tag already narrowing the shelf becomes a remove control on every card.
    function syncCardTagLabels(scope, tags = []) {
        const active = new Set(tags);
        scope.querySelectorAll(".tag-strip").forEach((strip) => {
            strip.querySelectorAll("li[data-extra-tag]").forEach((item) => {
                item.style.order = active.has(tagItemTag(item)) ? "-1" : "";
            });
            fitTagPreview(strip, true);
            const activeHidden = [...strip.querySelectorAll("li[data-extra-tag][hidden] [data-tag-button]")]
                .some((button) => active.has(button.dataset.tagButton));
            if (activeHidden) setTagStripExpanded(strip, true);
        });
        scope.querySelectorAll("[data-tag-button]").forEach((button) => {
            const tag = button.dataset.tagButton;
            const label = tagFilterLabel(tag, active.has(tag));
            button.title = label;
            button.setAttribute("aria-label", label);
            button.setAttribute("aria-pressed", String(active.has(tag)));
        });
    }

    return {
        buildTagFilters, organizeTagFilters, expandedTagGroups, setExpandedTagGroups,
        sortFilterChips, syncFilterChipOrder, syncCardTagLabels
    };
}
