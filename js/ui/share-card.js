// Share extras, drawn in the browser so they always match the current data:
// - a picture card of me or of one project (portrait or cover, name, QR), in the visitor's
//   theme, 4:5 for chats and feeds or 9:16 for Stories on a phone held upright;
// - a vCard to save me as a contact;
// - the QR full screen, so it scans easily at an event;
// - writing the portfolio link to an NFC tag (Chrome on Android).
import { qrMatrix } from "./qr.js";

export const HOME = "https://miguelrg14.github.io/";
const W = 1080;

// Section colours: [light theme, dark theme].
const ZONES = {
    game: ["#008577", "#3dd6c4"],
    code: ["#4153c8", "#9aa8ff"],
    art: ["#ad6200", "#ffb35c"],
    audio: ["#0070cc", "#6cc0ff"]
};
const THEMES = {
    light: { sky: ["#cfe6ff", "#eef6ff"], card: "#ffffff", text: "#17304f", muted: "#4a6079", link: "#0b6bcb", plate: "#f4f9ff", shadow: "rgb(23 48 79 / 0.18)", tint: "1f", glow: "33" },
    dark: { sky: ["#07101b", "#132238"], card: "#11213a", text: "#e8f1ff", muted: "#a9bdd6", link: "#7cc4ff", plate: "#ffffff", shadow: "rgb(0 0 0 / 0.55)", tint: "2e", glow: "40" }
};
const themeName = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
const zoneColor = (zone, theme) => (ZONES[zone] || ZONES.audio)[theme === "dark" ? 1 : 0];
// A phone held upright gets the 9:16 Stories size; everything else 4:5.
const pictureHeight = () => (matchMedia("(pointer: coarse)").matches && innerHeight > innerWidth ? 1920 : 1350);

function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
}

async function loadImage(src) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    await img.decode();
    return img;
}

// Draws img over the box like object-fit: cover.
function drawCover(g, img, x, y, w, h) {
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    g.drawImage(img, x + (w - img.naturalWidth * s) / 2, y + (h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
}

// Splits text into at most maxLines lines that fit width; the last one ends with an ellipsis if cut.
function wrapLines(g, text, width, maxLines) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let line = "";
    for (let i = 0; i < words.length; i++) {
        const next = line ? `${line} ${words[i]}` : words[i];
        if (g.measureText(next).width <= width || !line) {
            line = next;
            continue;
        }
        lines.push(line);
        line = words[i];
        if (lines.length === maxLines) {
            line = "";
            let last = lines[maxLines - 1];
            while (g.measureText(`${last}…`).width > width && last.includes(" ")) last = last.replace(/\s+\S+$/, "");
            lines[maxLines - 1] = `${last}…`;
            break;
        }
    }
    if (line) lines.push(line);
    return lines;
}

function canvasFor(height, t) {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = height;
    const g = canvas.getContext("2d");
    const sky = g.createLinearGradient(0, 0, W, height);
    sky.addColorStop(0, t.sky[0]);
    sky.addColorStop(1, t.sky[1]);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, height);
    return { canvas, g };
}

function glows(g, height, t, spots) {
    spots.forEach(([color, x, y]) => {
        const glow = g.createRadialGradient(x, y * height, 0, x, y * height, 440);
        glow.addColorStop(0, `${color}${t.glow}`);
        glow.addColorStop(1, `${color}00`);
        g.fillStyle = glow;
        g.fillRect(0, 0, W, height);
    });
}

function panel(g, height, t) {
    g.save();
    g.shadowColor = t.shadow;
    g.shadowBlur = 60;
    g.shadowOffsetY = 24;
    roundRect(g, 80, 80, W - 160, height - 160, 56);
    g.fillStyle = t.card;
    g.fill();
    g.restore();
}

// The QR always dark on white, whatever the theme: scanners need the contrast.
function drawQr(g, url, x, y, size, t) {
    const modules = qrMatrix(url, "M");
    const cell = Math.floor(size / (modules.length + 2));
    const px = cell * (modules.length + 2);
    roundRect(g, x - 18, y - 18, px + 36, px + 36, 28);
    g.fillStyle = t.plate;
    g.fill();
    g.fillStyle = "#ffffff";
    g.fillRect(x, y, px, px);
    g.fillStyle = "#17304f";
    modules.forEach((row, my) => row.forEach((dark, mx) => {
        if (dark) g.fillRect(x + (mx + 1) * cell, y + (my + 1) * cell, cell, cell);
    }));
    return px;
}

const toBlob = (canvas) => new Promise((resolve, reject) => {
    try {
        canvas.toBlob(resolve, "image/png");
    } catch (error) {
        reject(error);
    }
});

const fontsReady = () => Promise.all(["900 64px Nunito", "800 28px Nunito", "700 34px Nunito"]
    // A font that cannot load (file:// blocks it) only falls back to sans-serif.
    .map((font) => document.fonts?.load(font).catch(() => null)));

async function drawPersonCard({ portrait, name, role }) {
    await fontsReady();
    const theme = themeName();
    const t = THEMES[theme];
    const H = pictureHeight();
    const { canvas, g } = canvasFor(H, t);
    glows(g, H, t, Object.values(ZONES).map(([light, dark], i) => [theme === "dark" ? dark : light, i % 2 ? 960 : 120, [0.1, 0.16, 0.92, 0.87][i]]));
    panel(g, H, t);
    // The 4:5 layout, centred in the taller Stories picture.
    g.translate(0, (H - 1350) / 2);

    const cx = W / 2;
    if (portrait) {
        const img = await loadImage(portrait);
        g.save();
        g.beginPath();
        g.arc(cx, 290, 120, 0, Math.PI * 2);
        g.clip();
        drawCover(g, img, cx - 120, 170, 240, 240);
        g.restore();
    } else {
        // Initials instead of the photo (see makePicture).
        const ring = g.createLinearGradient(cx - 120, 170, cx + 120, 410);
        ring.addColorStop(0, "#0b6bcb");
        ring.addColorStop(1, "#008577");
        g.beginPath();
        g.arc(cx, 290, 120, 0, Math.PI * 2);
        g.fillStyle = ring;
        g.fill();
        g.fillStyle = "#ffffff";
        g.font = "900 92px Nunito, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(name.split(/\s+/).slice(0, 2).map((word) => word[0]).join(""), cx, 296);
        g.textBaseline = "alphabetic";
    }

    g.textAlign = "center";
    g.fillStyle = t.text;
    g.font = "900 64px Nunito, sans-serif";
    g.fillText(name, cx, 490);
    g.fillStyle = t.muted;
    g.font = "700 34px Nunito, sans-serif";
    g.fillText(role, cx, 545);

    const pills = [["Games", "game"], ["Code", "code"], ["Art", "art"], ["Audio", "audio"]];
    g.font = "800 28px Nunito, sans-serif";
    const widths = pills.map(([label]) => g.measureText(label).width + 52);
    let x = cx - (widths.reduce((a, b) => a + b, 0) + 14 * (pills.length - 1)) / 2;
    pills.forEach(([label, zone], i) => {
        const color = zoneColor(zone, theme);
        roundRect(g, x, 590, widths[i], 52, 26);
        g.fillStyle = `${color}${t.tint}`;
        g.fill();
        g.fillStyle = color;
        g.fillText(label, x + widths[i] / 2, 626);
        x += widths[i] + 14;
    });

    const qr = drawQr(g, HOME, cx - 210, 700, 420, t);
    g.fillStyle = t.link;
    g.font = "900 40px Nunito, sans-serif";
    g.fillText("miguelrg14.github.io", cx, 700 + qr + 90);
    return toBlob(canvas);
}

async function drawProjectCard({ title, kicker, summary, image, url, zone }) {
    await fontsReady();
    const theme = themeName();
    const t = THEMES[theme];
    const accent = zoneColor(zone, theme);
    const H = pictureHeight();
    const { canvas, g } = canvasFor(H, t);
    glows(g, H, t, [[accent, 140, 0.12], [accent, 940, 0.9]]);
    panel(g, H, t);
    g.translate(0, (H - 1350) / 2);

    // Cover, 16:9.
    const x0 = 130, w = W - 260, coverH = Math.round(w * 9 / 16);
    g.save();
    roundRect(g, x0, 130, w, coverH, 32);
    g.clip();
    const fill = g.createLinearGradient(x0, 130, x0 + w, 130 + coverH);
    fill.addColorStop(0, accent);
    fill.addColorStop(1, t.text);
    g.fillStyle = fill;
    g.fillRect(x0, 130, w, coverH);
    if (image) {
        const img = await loadImage(image);
        const ratio = img.naturalWidth / img.naturalHeight;
        // Close to 16:9 fills the frame; any other shape is shown whole on the section colour,
        // so a title or a logo at the edge is never cut.
        if (Math.abs(ratio / (16 / 9) - 1) < 0.12) drawCover(g, img, x0, 130, w, coverH);
        else {
            const s = Math.min(w / img.naturalWidth, coverH / img.naturalHeight);
            g.drawImage(img, x0 + (w - img.naturalWidth * s) / 2, 130 + (coverH - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
        }
    }
    g.restore();

    let y = 130 + coverH + 80;
    g.textAlign = "left";
    g.fillStyle = accent;
    g.font = "900 28px Nunito, sans-serif";
    if ("letterSpacing" in g) g.letterSpacing = "4px";
    g.fillText(String(kicker).toUpperCase(), x0, y);
    if ("letterSpacing" in g) g.letterSpacing = "0px";
    g.fillStyle = t.text;
    g.font = "900 72px Nunito, sans-serif";
    const titleLines = wrapLines(g, title, w, 2);
    titleLines.forEach((line) => {
        y += 84;
        g.fillText(line, x0, y);
    });
    // The short description fills the space above the QR.
    if (summary) {
        g.fillStyle = t.muted;
        g.font = "600 32px Nunito, sans-serif";
        y += 22;
        wrapLines(g, summary, w, titleLines.length > 1 ? 2 : 3).forEach((line) => {
            y += 46;
            g.fillText(line, x0, y);
        });
    }

    // QR bottom left, who and where beside it.
    const qrSize = 250;
    const qy = 1270 - 50 - qrSize;
    const qr = drawQr(g, url, x0 + 18, qy, qrSize, t);
    const tx = x0 + qr + 80;
    g.fillStyle = t.muted;
    g.font = "700 30px Nunito, sans-serif";
    g.fillText("Scan to open it", tx, qy + 70);
    g.fillStyle = t.text;
    g.font = "900 38px Nunito, sans-serif";
    g.fillText("Miguel Rodríguez Gallego", tx, qy + 130);
    g.fillStyle = t.link;
    g.font = "800 32px Nunito, sans-serif";
    g.fillText("miguelrg14.github.io", tx, qy + 180);
    return toBlob(canvas);
}

// Opened from disk (file://) a photo "taints" the canvas and the browser refuses to export
// it: then the picture is made again without it (initials, or the section colour).
async function makePicture(draw, details, imageKey) {
    try {
        return await draw(details);
    } catch (error) {
        if (error?.name !== "SecurityError" && error?.name !== "EncodingError") throw error;
        return draw({ ...details, [imageKey]: "" });
    }
}

function download(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement("a"), { href: url, download: fileName });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// Touch devices that can share files send the picture (and link) through the share
// sheet; everywhere else the picture is downloaded.
async function shareOrDownload(blob, fileName, title, url) {
    if (!blob) return "The picture could not be made.";
    const file = new File([blob], fileName, { type: "image/png" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
        try {
            await navigator.share({ files: [file], title, text: `${title}: ${url}` });
            return "Shared.";
        } catch (error) {
            if (error?.name === "AbortError") return "";
        }
    }
    download(blob, fileName);
    return "Picture saved.";
}

export async function shareOrSaveCard(details) {
    const blob = await makePicture(drawPersonCard, details, "portrait");
    return shareOrDownload(blob, "miguel-rodriguez-gallego.png", details.name, HOME);
}

// details: { id, title, kicker, summary, image, url, zone }
export async function shareOrSaveProjectCard(details) {
    const blob = await makePicture(drawProjectCard, details, "image");
    return shareOrDownload(blob, `${details.id || "project"}-miguelrg14.png`, details.title, details.url);
}

// The QR full screen on white, for scanning at an event. Closes with a tap, Esc or Back.
export function showQrFullScreen(src, label) {
    const dialog = document.createElement("dialog");
    dialog.className = "qr-full";
    dialog.setAttribute("aria-label", label);
    dialog.innerHTML = `<button type="button" class="qr-full-close" aria-label="Close">×</button><img src="${src}" alt="${label}"><p>Scan to open the portfolio</p>`;
    document.body.append(dialog);
    const close = () => dialog.close();
    dialog.addEventListener("click", close);
    dialog.addEventListener("close", () => dialog.remove());
    dialog.showModal();
}

// vCard 3.0 so a phone offers to save the contact. Built on click: the address comes from
// the page's data-email (kept split so scrapers reading the HTML do not find it), and the
// portrait is shrunk to a small JPEG for the contact photo.
const vEscape = (value) => String(value).replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
// Lines longer than 75 characters continue on the next line after a space (RFC 2425).
const fold = (line) => line.match(/.{1,74}/g).join("\r\n ");

async function portraitJpeg(src) {
    try {
        const img = await loadImage(src);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 240;
        drawCover(canvas.getContext("2d"), img, 0, 0, 240, 240);
        return canvas.toDataURL("image/jpeg", 0.82).split(",")[1];
    } catch {
        return "";
    }
}

export async function saveContact({ given, family, title, city, country, email, links, portrait }) {
    const photo = portrait ? await portraitJpeg(portrait) : "";
    const lines = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${vEscape(family)};${vEscape(given)};;;`,
        `FN:${vEscape(`${given} ${family}`)}`,
        `TITLE:${vEscape(title)}`,
        `ADR;TYPE=WORK:;;;${vEscape(city)};;;${vEscape(country)}`,
        email ? `EMAIL;TYPE=INTERNET:${email}` : "",
        `URL:${HOME}`,
        ...links.map(([kind, url]) => `X-SOCIALPROFILE;TYPE=${kind}:${url}`),
        `NOTE:${vEscape(`Portfolio: ${HOME}`)}`,
        photo ? `PHOTO;ENCODING=b;TYPE=JPEG:${photo}` : "",
        "END:VCARD"
    ].filter(Boolean).map(fold);
    download(new Blob([`${lines.join("\r\n")}\r\n`], { type: "text/vcard;charset=utf-8" }), "miguel-rodriguez-gallego.vcf");
    return "Contact card saved.";
}

// Web NFC: only Chrome on Android, over HTTPS. Writes a URL record; any phone that taps the
// tag then opens the portfolio without an app. ?ref=nfc tells visits from tags apart.
export const canWriteNfc = () => "NDEFReader" in window && window.isSecureContext;

export async function writeNfcTag(onWaiting) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
        onWaiting?.("Hold an NFC tag to the back of your phone…");
        // eslint-disable-next-line no-undef
        await new NDEFReader().write({ records: [{ recordType: "url", data: `${HOME}?ref=nfc` }] }, { signal: controller.signal });
        return "Done: the tag now opens the portfolio.";
    } catch (error) {
        if (error?.name === "AbortError") return "No tag found — try again.";
        if (error?.name === "NotAllowedError") return "NFC permission was not given.";
        if (error?.name === "NotReadableError") return "Turn NFC on in the phone settings.";
        return "This tag could not be written.";
    } finally {
        clearTimeout(timer);
    }
}
