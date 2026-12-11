// Builds one small page per project under p/<id>/ so a shared link shows that
// project's own picture, title and summary in LinkedIn, WhatsApp, X or Slack
// previews (the site itself is one page app, so ?open= links cannot do that).
// Each page sends the visitor straight on to the project sheet.
// It also writes the JSON-LD lists of games, code and audio into those pages'
// <head>, so search engines see the projects without running JavaScript.
// Run by npm run build. Preview pictures (og.jpg) are only made when missing
// or when their source picture changed; that needs the sharp dev dependency.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const root = path.resolve(__dirname, '..');
const site = 'https://miguelrg14.github.io/';
const outDir = path.join(root, 'p');
const stateFile = path.join(__dirname, 'og-state.json');

function loadData(file) {
  const sandbox = { window: {} };
  const full = path.join(root, file);
  if (fs.existsSync(full)) vm.runInNewContext(fs.readFileSync(full, 'utf8'), sandbox, { filename: file });
  return sandbox.window;
}

const data = { ...loadData('data/projects.js'), ...loadData('data/audio.js') };
const auto = loadData('data/auto.js').AUTO_FEED || {};
const byId = new Map();
const add = (item) => { if (item?.id && !byId.has(item.id)) byId.set(item.id, item); };
(data.PROJECTS || []).forEach((p) => add({ ...p, folder: p.kind === 'game' ? 'games' : 'code' }));
(auto.projects || []).forEach((p) => add({ ...p, folder: p.kind === 'game' ? 'games' : 'code' }));
[...(data.AUDIO_ITEMS || []), ...(auto.audio || [])].forEach((a) => add({
  id: a.id, title: a.title, summary: a.summary, image: a.cover, folder: 'music', kind: 'audio', meta: a.meta
}));
// Art pieces live in the Art page HTML; the sheet id is art-<cover>.
const artHtml = fs.readFileSync(path.join(root, 'art/index.html'), 'utf8');
for (const [, cover, full, caption] of artHtml.matchAll(/data-cover="([^"]+)"[^>]*>\s*<img[^>]*data-full="([^"]+)"[\s\S]*?<figcaption>([\s\S]*?)<\/figcaption>/g)) {
  const title = (caption.match(/<strong>([\s\S]*?)<\/strong>/) || [])[1] || cover;
  const summary = caption.replace(/<strong>[\s\S]*?<\/strong>/, '').replace(/<[^>]+>/g, '').trim();
  add({ id: `art-${cover}`, title, summary, image: full.replace(/^\.\.\//, ''), folder: 'art', kind: 'art' });
}

const esc = (text) => String(text ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const isRemote = (url) => /^https?:/.test(url || '');

let sharp = null;
try { sharp = require('sharp'); } catch { /* optional: pages still build without new pictures */ }
let state = {};
try { state = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch { /* first run */ }
const nextState = {};

async function previewImage(item, dir) {
  const target = path.join(dir, 'og.jpg');
  const source = item.image && !isRemote(item.image) ? path.join(root, item.image) : null;
  if (!source || !fs.existsSync(source)) return isRemote(item.image) ? item.image : `${site}assets/img/og.jpg`;
  const hash = crypto.createHash('sha256').update(fs.readFileSync(source)).digest('hex').slice(0, 16);
  nextState[item.id] = hash;
  if (fs.existsSync(target) && state[item.id] === hash) return `${site}p/${item.id}/og.jpg`;
  if (!sharp) {
    if (fs.existsSync(target)) return `${site}p/${item.id}/og.jpg`;
    console.warn(`No preview for ${item.id}: install sharp (npm install) to make one.`);
    delete nextState[item.id];
    return `${site}assets/img/og.jpg`;
  }
  // 1200x630 is what every network expects. Square art and covers sit on a
  // blurred copy of themselves instead of being cropped.
  const input = fs.readFileSync(source);
  const meta = await sharp(input).metadata();
  const wide = meta.width / meta.height > 1.5;
  let image;
  if (wide) {
    image = sharp(input).resize(1200, 630, { fit: 'cover' });
  } else {
    const back = await sharp(input).resize(1200, 630, { fit: 'cover' }).blur(28).modulate({ brightness: 0.7 }).toBuffer();
    const front = await sharp(input).resize(1100, 590, { fit: 'inside' }).toBuffer();
    image = sharp(back).composite([{ input: front, gravity: 'centre' }]);
  }
  await image.jpeg({ quality: 82, mozjpeg: true }).toFile(target);
  return `${site}p/${item.id}/og.jpg`;
}

function page(item, image) {
  const target = `${site}${item.folder}/?open=${encodeURIComponent(item.id)}`;
  // Relative, so a local preview stays local; crawlers read the tags above it.
  const go = `../../${item.folder}/?open=${encodeURIComponent(item.id)}`;
  const title = `${item.title} | Miguel Rodríguez Gallego`;
  const description = item.summary || 'Game developer from Vigo, Spain: games in Unity and C#, code, art and music.';
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>${esc(title)}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <meta name="description" content="${esc(description)}">
    <link rel="canonical" href="${esc(target)}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Miguel Rodríguez Gallego">
    <meta property="og:title" content="${esc(item.title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:url" content="${site}p/${esc(item.id)}/">
    <meta property="og:image" content="${esc(image)}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${esc(item.title)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta http-equiv="refresh" content="0; url=${esc(go)}">
    <script>location.replace(${JSON.stringify(go)} + location.hash);</script>
</head>
<body>
    <p><a href="${esc(go)}">${esc(item.title)}</a></p>
</body>
</html>
`;
}

// ---------- JSON-LD in the section pages ----------
const absolute = (url) => (isRemote(url) ? url : `${site}${String(url || '').replace(/^\.?\//, '')}`);
function itemList(name, items, toThing) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, item: toThing(item) }))
  };
}
const author = { '@type': 'Person', name: 'Miguel Rodríguez Gallego', url: site };
const sourceOf = (p) => (p.links || []).find((link) => link.kind === 'source')?.url;
const playOf = (p) => (p.links || []).find((link) => link.kind === 'play' || link.kind === 'itch')?.url;
const projects = [...(data.PROJECTS || []), ...(auto.projects || [])];
const lists = {
  'games/index.html': itemList('Games by Miguel Rodríguez Gallego', projects.filter((p) => p.kind === 'game'), (p) => ({
    '@type': 'VideoGame',
    name: p.title,
    description: p.summary,
    url: `${site}games/?open=${p.id}`,
    image: p.image ? absolute(p.image) : undefined,
    author,
    gamePlatform: (p.tags || []).includes('browser') ? ['Web browser', 'PC'] : ['PC'],
    keywords: (p.tags || []).join(', ') || undefined,
    ...(playOf(p) ? { sameAs: playOf(p) } : {})
  })),
  'code/index.html': itemList('Code by Miguel Rodríguez Gallego', projects.filter((p) => p.kind !== 'game'), (p) => ({
    '@type': 'SoftwareSourceCode',
    name: p.title,
    description: p.summary,
    url: `${site}code/?open=${p.id}`,
    image: p.image ? absolute(p.image) : undefined,
    author,
    keywords: (p.tags || []).join(', ') || undefined,
    ...(sourceOf(p) ? { codeRepository: sourceOf(p) } : {})
  })),
  'music/index.html': itemList('Audio by Miguel Rodríguez Gallego', [...(data.AUDIO_ITEMS || []), ...(auto.audio || [])], (a) => ({
    '@type': 'MusicRecording',
    name: a.title,
    description: a.summary,
    url: `${site}music/?open=${a.id}`,
    image: a.cover ? absolute(a.cover) : undefined,
    byArtist: author
  }))
};
const START = '<!-- projects-ld -->';
const END = '<!-- /projects-ld -->';
for (const [file, list] of Object.entries(lists)) {
  const full = path.join(root, file);
  const html = fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
  const block = `    ${START}\n    <script type="application/ld+json">\n${JSON.stringify(list, null, 2).replace(/^/gm, '    ')}\n    </script>\n    ${END}\n`;
  const pattern = new RegExp(`    ${START}[\\s\\S]*?${END}\\n`);
  const next = pattern.test(html) ? html.replace(pattern, () => block) : html.replace('</head>', `${block}</head>`);
  if (next !== html) fs.writeFileSync(full, next);
}

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const keep = new Set();
  for (const item of byId.values()) {
    const dir = path.join(outDir, item.id);
    fs.mkdirSync(dir, { recursive: true });
    const image = await previewImage(item, dir);
    fs.writeFileSync(path.join(dir, 'index.html'), page(item, image));
    keep.add(item.id);
  }
  // Projects that were removed lose their share page too.
  for (const entry of fs.readdirSync(outDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !keep.has(entry.name)) fs.rmSync(path.join(outDir, entry.name), { recursive: true, force: true });
  }
  fs.writeFileSync(stateFile, `${JSON.stringify(nextState, null, 2)}\n`);
  console.log(`Share pages: ${keep.size} in p/.`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
