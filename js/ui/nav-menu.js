// Compact header: a menu button replaces the inline nav on phones and narrow tablets (up to 52rem).
// Shared by the site (main.js) and the project pages (case.js).
export function createNavMenu({ siteBase }) {
    const siteHeader = document.querySelector(".site-header");
    const siteNav = document.querySelector(".site-nav");
    if (!siteHeader || !siteNav) return;
    siteNav.id = "site-menu";
    const navToggle = document.createElement("button");
    navToggle.type = "button";
    navToggle.className = "nav-toggle";
    navToggle.setAttribute("aria-label", "Open menu");
    navToggle.title = "Open menu";
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-controls", "site-menu");
    navToggle.innerHTML = "<span></span><span></span><span></span>";
    siteHeader.querySelector(".bar")?.append(navToggle);

    // On phones the share icon leaves the crowded bar and joins the menu.
    const shareItem = document.createElement("li");
    shareItem.className = "nav-mobile-only";
    const shareLink = document.createElement("a");
    shareLink.dataset.siteHref = "share/index.html";
    shareLink.href = new URL("share/index.html", siteBase).href;
    shareLink.textContent = "Share";
    shareItem.append(shareLink);
    siteNav.querySelector("ul")?.append(shareItem);

    const setMenu = (open) => {
        siteHeader.classList.toggle("nav-open", open);
        navToggle.setAttribute("aria-expanded", String(open));
        navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        navToggle.title = open ? "Close menu" : "Open menu";
    };
    navToggle.addEventListener("click", () => {
        const open = !siteHeader.classList.contains("nav-open");
        setMenu(open);
        if (open) siteNav.querySelector("a")?.focus({ preventScroll: true });
    });
    siteNav.addEventListener("click", (event) => {
        if (event.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && siteHeader.classList.contains("nav-open")) {
            setMenu(false);
            navToggle.focus({ preventScroll: true });
        }
    });
    document.addEventListener("click", (event) => {
        if (siteHeader.classList.contains("nav-open") && !siteHeader.contains(event.target)) setMenu(false);
    });
    const navMedia = window.matchMedia?.("(min-width: 52.01rem)");
    const closeNavOnWide = (event) => { if (event.matches) setMenu(false); };
    if (navMedia?.addEventListener) navMedia.addEventListener("change", closeNavOnWide);
    else navMedia?.addListener?.(closeNavOnWide);
}
