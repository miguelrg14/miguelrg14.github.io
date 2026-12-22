// Home: the timeline. A rail with every year works as a row of tabs; under it, the
// chosen year shows its milestone and its projects, read from data/projects.js, so a
// new project shows up without editing the page. A project with a "rebuilt" year shows
// up again under that year. The years and milestones are written in index.html.
// A busy year shows its main projects and a "+N more" button, so the section keeps its
// height. Each card opens the project sheet, like the other cards on Home (data-project).
const SHOWN = 4; // one row on a wide screen; the "more" button takes the last place

export function createTimeline({ projects, picture }) {
    const lists = document.querySelectorAll("[data-timeline-projects]");
    if (!lists.length) return;
    const byYear = new Map();
    const add = (year, entry) => {
        if (!Number.isFinite(year)) return;
        if (!byYear.has(year)) byYear.set(year, []);
        byYear.get(year).push(entry);
    };
    projects.forEach((p) => {
        add(Number.parseInt(String(p.year || ""), 10), { p, note: p.year });
        if (p.rebuilt) add(Number.parseInt(String(p.rebuilt), 10), { p, note: `Rebuilt ${p.rebuilt}` });
    });
    lists.forEach((list) => {
        const year = Number(list.dataset.timelineProjects);
        // A year with nothing new shows the work finished in it.
        const items = byYear.get(year) || projects
            .filter((p) => Number.parseInt(String(p.year || "").split("–")[1], 10) === year)
            .map((p) => ({ p, note: p.year }));
        // Games first, then featured work; the rest follows the data file, where projects
        // found by the feeds come last.
        const rank = ({ p }) => (p.kind === "game" ? 0 : p.featured ? 1 : 2);
        items.sort((a, b) => rank(a) - rank(b));
        list.replaceChildren(...items.map(({ p, note }) => {
            const li = document.createElement("li");
            const a = document.createElement("button");
            a.type = "button";
            a.className = "timeline-chip";
            a.dataset.project = p.id;
            a.setAttribute("aria-label", `${p.title}, ${note}: open details`);
            a.dataset.kind = p.kind === "game" ? "game" : "code";
            const src = p.image ? picture(p.image) : "";
            if (src) {
                const img = document.createElement("img");
                img.src = src;
                img.alt = "";
                img.loading = "lazy";
                img.decoding = "async";
                img.width = 64;
                img.height = 36;
                a.append(img);
            }
            const text = document.createElement("span");
            text.className = "timeline-chip-text";
            const title = document.createElement("strong");
            title.textContent = p.title;
            const meta = document.createElement("small");
            meta.textContent = `${p.kind === "game" ? "Game" : "Code"} · ${note}`;
            text.append(title, meta);
            a.append(text);
            li.append(a);
            return li;
        }));
        if (items.length > SHOWN) foldRest(list);
    });
    document.querySelectorAll(".timeline").forEach(setUpTabs);
}

function foldRest(list) {
    const rest = [...list.children].slice(SHOWN - 1);
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "timeline-more";
    const show = (open) => {
        rest.forEach((item) => { item.hidden = !open; });
        button.setAttribute("aria-expanded", String(open));
        button.textContent = open ? "Show fewer" : `+${rest.length} more`;
    };
    button.addEventListener("click", () => show(button.getAttribute("aria-expanded") !== "true"));
    li.append(button);
    list.append(li);
    show(false);
}

function setUpTabs(timeline) {
    const tabs = [...timeline.querySelectorAll('[role="tab"]')];
    const select = (tab) => tabs.forEach((other) => {
        const on = other === tab;
        other.setAttribute("aria-selected", String(on));
        other.tabIndex = on ? 0 : -1;
        document.getElementById(other.getAttribute("aria-controls")).hidden = !on;
    });
    tabs.forEach((tab, i) => {
        tab.addEventListener("click", () => select(tab));
        tab.addEventListener("keydown", (event) => {
            const to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 }[event.key];
            if (to === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
            // The arrows also move between pages elsewhere: here they only change the year.
            event.preventDefault();
            event.stopPropagation();
            const next = tabs[(to + tabs.length) % tabs.length];
            select(next);
            next.focus();
        });
    });
}
