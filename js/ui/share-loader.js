// Loads js/share.min.js (see js/share.js) on demand, once. A classic <script> tag rather
// than import(), so it also works from file://. The version query is copied from the page's
// own main or case script, so a new build never serves a stale copy.
let pending = null;

// True where the page can write NFC tags (Chrome on Android, HTTPS). Kept here so the
// button can show up without loading the share tools.
export const canWriteNfc = () => "NDEFReader" in window && window.isSecureContext;

export function loadShareTools(siteBase) {
    if (window.ShareTools) return Promise.resolve(window.ShareTools);
    if (pending) return pending;
    const own = document.querySelector('script[src*="main.min.js"], script[src*="case.min.js"], script[src*="main.js"], script[src*="case.js"]');
    const version = own ? new URL(own.src, location.href).search : "";
    pending = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = new URL(`js/share.min.js${version}`, siteBase).href;
        script.onload = () => (window.ShareTools ? resolve(window.ShareTools) : reject(new Error("Share tools did not load")));
        script.onerror = () => {
            pending = null;
            script.remove();
            reject(new Error("Share tools could not be downloaded"));
        };
        document.head.append(script);
    });
    return pending;
}
