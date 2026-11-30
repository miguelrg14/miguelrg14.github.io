// The icon switch owns the view; Category narrows projects inside it.
// These helpers only touch attributes and listeners on the static shortcuts.
export function createViewShortcuts() {
    function syncViewShortcuts(scope, view) {
        const toolboxView = view === "toolbox";
        scope.querySelectorAll(".filter-bar [data-view-shortcut]").forEach((button) => {
            button.setAttribute("aria-pressed", String((button.dataset.viewShortcut === "toolbox") === toolboxView));
        });
    }

    function wireViewShortcuts(scope, handlers) {
        scope.querySelectorAll(".filter-bar [data-view-shortcut]").forEach((button) => {
            button.addEventListener("click", () => handlers[button.dataset.viewShortcut]?.());
        });
    }

    function setViewShortcutTitles(scope, projects, toolbox) {
        const title = (kind, label, count) => {
            const button = scope.querySelector(`[data-view-shortcut="${kind}"]`);
            if (!button) return;
            const text = `${label} (${count} ${count === 1 ? "item" : "items"})`;
            button.title = text;
            button.setAttribute("aria-label", text);
        };
        title("toolbox", "Toolbox", toolbox);
        title("projects", "Projects", projects);
    }

    return { syncViewShortcuts, wireViewShortcuts, setViewShortcutTitles };
}
