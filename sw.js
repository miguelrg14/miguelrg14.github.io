// Service worker: repeat visits load from the device and the site still opens
// offline. main.js registers it as sw.js?v=<site version>, so every
// npm run bump installs a fresh worker with a fresh cache and drops the old one.
//
// - Pages: network first, so a new version is seen at once; the cached copy
//   is only used offline.
// - Versioned files (?v=...), fonts and pictures: cache first, they never change
//   under the same address.
// - Video and audio are left to the browser: they stream in ranges.
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const CACHE = `mrg14-${VERSION}`;
const MAX_PICTURES = 150;

const scope = new URL(self.registration.scope);
const CORE = [
    "",
    "games/",
    "code/",
    "art/",
    "music/",
    "contact/",
    "share/",
    `css/style.min.css?v=${VERSION}`,
    `js/router.min.js?v=${VERSION}`,
    `js/main.min.js?v=${VERSION}`,
    `js/case.min.js?v=${VERSION}`,
    // Share tools (loaded on demand): cached so the QR and the picture also work offline.
    `js/share.min.js?v=${VERSION}`,
    `js/pages.min.js?v=${VERSION}`,
    `data/projects.min.js?v=${VERSION}`,
    `data/project-media.min.js?v=${VERSION}`,
    `data/audio.min.js?v=${VERSION}`,
    `data/thumbs.min.js?v=${VERSION}`,
    `data/auto.min.js?v=${VERSION}`,
    "assets/fonts/nunito.woff2"
].map((path) => new URL(path, scope).href);

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE)
            // One missing file must not block the install.
            .then((cache) => Promise.allSettled(CORE.map((url) => cache.add(url))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys
                .filter((key) => key.startsWith("mrg14-") && key !== CACHE)
                .map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

// Written by tools/build-share-pages.js: project id -> its section folder.
const PROJECT_SECTIONS = {"z-battle-yard":"games","ivers-tales":"games","horror-project":"games","rope-monster":"games","last-grounds":"games","sticky-fabric":"code","3d-renderer":"code","u-shaders-vfx":"code","ai-cookbook":"code","unity-lab":"code","ue-lab":"code","genesis-engine":"code","csharp-fundamentals":"code","winforms-games":"code","csharp-networking":"code","web-fundamentals":"code","networking-notes":"code","design-patterns-notes":"code","procedural-generation":"code","physics-simulations":"code","game-prototypes":"code","gameplay-systems":"code","digital-logic-sim":"code","dev-tools":"code","moving-on":"music","synthwave":"music","rope-audio":"music","horror-audio":"music","ivers-audio":"music","mixing":"music","art-cowboy-digital":"art","art-explorer":"art","art-cowboy-drawing":"art","art-hospital-pixel-art":"art","art-zombie-game":"art","art-alcatraz-1":"art","art-alcatraz-2":"art"};

const isPicture = (url) => /\.(webp|png|jpe?g|svg|gif|avif)$/i.test(url.pathname);
const isStream = (request, url) => request.headers.has("range") || /\.(mp4|webm|mp3|ogg|wav)$/i.test(url.pathname);

async function trimPictures(cache) {
    const keys = (await cache.keys()).filter((request) => isPicture(new URL(request.url)));
    const extra = keys.length - MAX_PICTURES;
    for (let i = 0; i < extra; i++) await cache.delete(keys[i]);
}

async function networkFirst(request) {
    const cache = await caches.open(CACHE);
    try {
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
    } catch (error) {
        const cached = await cache.match(request, { ignoreSearch: true });
        if (cached) return cached;
        // A project page never opened: show the same project in its section.
        const page = new URL(request.url).pathname.slice(scope.pathname.length).match(/^p\/([^/]+)\/?(?:index\.html)?$/);
        const folder = page && PROJECT_SECTIONS[page[1]];
        if (folder) return Response.redirect(new URL(`${folder}/?open=${encodeURIComponent(page[1])}`, scope).href, 302);
        // Offline on a page never seen: the home page can still route there.
        const home = await cache.match(new URL("", scope).href);
        if (home) return home;
        throw error;
    }
}

async function cacheFirst(request) {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) {
        await cache.put(request, response.clone());
        if (isPicture(new URL(request.url))) trimPictures(cache);
    }
    return response;
}

self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET") return;
    const url = new URL(request.url);
    // Only this site; other hosts (YouTube, fonts of others) are left alone.
    if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
    if (isStream(request, url)) return;
    if (request.mode === "navigate") {
        event.respondWith(networkFirst(request));
    } else if (url.searchParams.has("v") || isPicture(url) || url.pathname.endsWith(".woff2")) {
        event.respondWith(cacheFirst(request));
    }
});
