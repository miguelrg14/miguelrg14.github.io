// Home: the timeline lists each project under the year it started, read from
// data/projects.js, so a new project shows up without editing the page. A project
// with a "rebuilt" year shows up again under that year.
// The year columns and their milestones are written in index.html. Each card
// opens the project sheet, like the other cards on Home (data-project).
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
        const items = byYear.get(Number(list.dataset.timelineProjects)) || [];
        // Games first, then the rest; the order inside each kind follows the data file.
        items.sort((a, b) => (a.p.kind === "game" ? 0 : 1) - (b.p.kind === "game" ? 0 : 1));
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
        list.closest(".timeline-year")?.classList.toggle("has-projects", items.length > 0);
    });
}
