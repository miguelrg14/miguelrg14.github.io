// Copies text, with a fallback for browsers without the async clipboard.
// host() names the element a temporary field may live in (an open modal
// dialog blocks copies from the document body).
export function createClipboard(host) {
    function copyFallback(text) {
        const field = document.createElement("textarea");
        field.value = text;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        // A modal dialog blocks copies from the document body; use its own top layer.
        (host() || document.body).appendChild(field);
        field.focus();
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        return copied;
    }

    function copyText(text) {
        return navigator.clipboard?.writeText
            ? navigator.clipboard.writeText(text).then(() => true, () => copyFallback(text))
            : Promise.resolve(copyFallback(text));
    }
    return { copyText };
}
