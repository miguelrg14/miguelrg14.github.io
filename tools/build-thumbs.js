// Card pictures in two widths, so each screen downloads only what it shows:
//   <name>.thumb.webp  640 px wide  (1x screens, small cards)
//   <name>.w960.webp   960 px wide  (phones and 2x screens)
// The originals are only used in the project sheet and the cinema view.
// Writes data/thumbs.js: THUMBS maps each original to its 640 px copy,
// THUMB_WIDE to its 960 px copy, IMAGE_WIDTH gives the original width and IMAGE_TINT
// the colour of the picture (an average that favours its most vivid pixels), which
// tints the open project sheet. Run by npm run build; copies are only made
// when missing or older than their original. Needs the sharp dev dependency.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
let sharp = null;
try { sharp = require('sharp'); sharp.cache(false); } catch { /* without sharp the existing copies are kept */ }

function loadData(file) {
  const sandbox = { window: {} };
  const full = path.join(root, file);
  if (fs.existsSync(full)) vm.runInNewContext(fs.readFileSync(full, 'utf8'), sandbox, { filename: file });
  return sandbox.window;
}

const data = { ...loadData('data/projects.js'), ...loadData('data/audio.js') };
const auto = loadData('data/auto.js').AUTO_FEED || {};
const sources = new Set();
const add = (p) => {
  if (!p || /^https?:/.test(p) || !/\.(webp|png|jpe?g)$/i.test(p) || /\.(thumb|w960)\.webp$/.test(p)) return;
  sources.add(p.replace(/^\.\.\//, ''));
};
[...(data.PROJECTS || []), ...(auto.projects || [])].forEach((p) => add(p.image));
[...(data.AUDIO_ITEMS || []), ...(auto.audio || [])].forEach((a) => add(a.cover));
// Gallery pictures of the project pages (p/<id>/): README shots and event photos.
// Their tiles are small, so they only get the 640 px copy.
const galleryOnly = new Set();
const addGallery = (p) => {
  const before = sources.size;
  add(p);
  if (sources.size > before) galleryOnly.add(p.replace(/^\.\.\//, ''));
};
Object.values(loadData('data/project-media.js').PROJECT_MEDIA || {}).flat().forEach((m) => addGallery(m.src));
Object.values(auto.media || {}).flat().forEach((m) => addGallery(m.src));
[...(data.PROJECTS || []), ...(auto.projects || [])].forEach((p) => (p.media || []).forEach((m) => addGallery(m.src)));
(data.PROJECTS || []).forEach((p) => (p.moments || []).forEach((m) => m.kind === 'image' && addGallery(m.src)));
// Art covers are listed in the Art page as data-full.
const artHtml = fs.readFileSync(path.join(root, 'art/index.html'), 'utf8');
for (const [, full] of artHtml.matchAll(/data-full="([^"]+)"/g)) add(full);

const variant = (src, suffix) => src.replace(/\.(webp|png|jpe?g)$/i, `.${suffix}.webp`);
const newer = (a, b) => !fs.existsSync(b) || fs.statSync(a).mtimeMs > fs.statSync(b).mtimeMs;

// One colour per card picture: the average of a 24x24 copy, where vivid pixels count
// more than grey ones, so a mostly dark shot still gives its accent colour.
async function tintOf(input) {
  const { data } = await sharp(input).resize(24, 24, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < data.length; i += 3) {
    const w = 1 + (Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2])) / 40;
    r += data[i] * w; g += data[i + 1] * w; b += data[i + 2] * w; n += w;
  }
  return '#' + [r, g, b].map((c) => Math.round(c / n).toString(16).padStart(2, '0')).join('');
}

(async () => {
  const thumbs = {};
  const wide = {};
  const widths = {};
  // Without sharp the colours from the last build are kept.
  const tints = sharp ? {} : (loadData('data/thumbs.js').IMAGE_TINT || {});
  let made = 0;
  for (const src of [...sources].sort()) {
    const full = path.join(root, src);
    if (!fs.existsSync(full)) continue;
    const input = fs.readFileSync(full);
    const width = sharp ? (await sharp(input).metadata()).width : 0;
    if (width) widths[src] = width;
    if (sharp && !galleryOnly.has(src)) tints[src] = await tintOf(input);
    for (const [suffix, size, map] of [['thumb', 640, thumbs], ['w960', 960, wide]]) {
      const out = variant(src, suffix);
      const outFull = path.join(root, out);
      if (suffix === 'w960' && galleryOnly.has(src)) {
        if (fs.existsSync(outFull)) fs.unlinkSync(outFull);
        continue;
      }
      // A copy only helps when the original is clearly wider.
      if (sharp && width && width <= size * 1.15) {
        if (fs.existsSync(outFull) && suffix === 'w960') fs.unlinkSync(outFull);
        if (suffix === 'thumb' && fs.existsSync(outFull)) map[src] = out;
        continue;
      }
      if (sharp && newer(full, outFull)) {
        await sharp(input).resize({ width: size, withoutEnlargement: true }).webp({ quality: suffix === 'thumb' ? 70 : 78, effort: 5 }).toFile(outFull);
        made++;
      }
      if (fs.existsSync(outFull)) map[src] = out;
    }
  }
  const json = (o) => JSON.stringify(o, null, 2);
  fs.writeFileSync(path.join(root, 'data/thumbs.js'),
    '// Generated by tools/build-thumbs.js (npm run build). Do not edit.\n' +
    `window.THUMBS = ${json(thumbs)};\nwindow.THUMB_WIDE = ${json(wide)};\n` +
    `// Width in pixels of each original, for srcset.\nwindow.IMAGE_WIDTH = ${json(widths)};\n` +
    `// Colour of each card picture, for the tinted project sheet.\nwindow.IMAGE_TINT = ${json(tints)};\n`);
  console.log(`Thumbnails: ${Object.keys(thumbs).length} at 640 px, ${Object.keys(wide).length} at 960 px${made ? `, ${made} made` : ''}.`);
})();
