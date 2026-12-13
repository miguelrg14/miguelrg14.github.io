// Section pages: soft glows in the page's own colour family light the top of the page
// (see .page-ambient in css/src/44-backgrounds.css). One layer serves every route and
// only shows on section pages, the ones the router gives a zone; Home and Contact keep
// their own backgrounds.
export function createAmbient() {
    const layer = document.createElement("div");
    layer.className = "page-ambient";
    layer.setAttribute("aria-hidden", "true");
    document.body.prepend(layer);
    const update = () => { layer.hidden = !document.body.dataset.zone; };
    update();
    window.addEventListener("routechange", update);
}
