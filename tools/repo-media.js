// Pictures and videos of a GitHub repository, for tools/sync-feeds.js: everything its README
// shows, then the rest of its docs/media/screenshots folders, then the files of its latest
// release. These are the pictures people enlarge, so they are never scaled down or compressed
// with loss: PNG and GIF become lossless WebP, JPEG and WebP are kept byte for byte. They go to
// assets/projects/auto/<project id>/; tools/build-thumbs.js makes the small copies for the cards.
// index.json remembers which version of each original was copied, so only changes are downloaded.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.resolve(__dirname, '..');
const BASE = 'assets/projects/auto';
const indexFile = path.join(root, BASE, 'index.json');
let sharp = null;
try { sharp = require('sharp'); } catch { /* without sharp the originals are linked instead */ }

const MAX_ITEMS = 64;
const MIN_WIDTH = 320;
const MAX_VIDEO_BYTES = 20 * 1024 * 1024;
const IMAGE = /\.(png|jpe?g|webp|gif)$/i;
const VIDEO = /\.(mp4|webm)$/i;
// Folders that hold pictures about the project, and folders that hold the project's own art.
const MEDIA_FOLDER = /^(docs?|documentation|media|screenshots?|screens|captures?|capturas|images?|imagenes|img|gallery|videos?|previews?|demos?|\.github)$/i;
const SOURCE_FOLDER = /^(assets|library|packages|content|source|src|textures?|texturas|materials?|sprites?|icons?|fonts?|vendor|third[-_ ]?party|node_modules|build|dist|bin|obj|plugins|tests?)$/i;
const DECORATION = /(^|[-_/])(logo|icon|favicon|badge|banner|avatar|social[-_]?preview)s?([-_.]|$)/i;
// Numbered pictures are a series of screenshots, even one called "12_SDF-Icons".
const decorative = (name) => DECORATION.test(name) && !/^\d+[-_ ]/.test(name);

const index = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, 'utf8')) : {};
const used = new Set();
const cleanText = (text) => String(text || '').replace(/[*`]/g, '').replace(/\s+/g, ' ').trim();
const nameToText = (file) => path.posix.basename(file).replace(/\.\w+$/, '').replace(/^\d+[-_ ]*/, '').replace(/[-_]+/g, ' ').trim();

// Everything the README shows, in its order: Markdown and HTML pictures, videos, files
// dropped into GitHub's editor, and YouTube videos behind a clickable picture. A plain
// YouTube link is left out: it is usually a credit to somebody else's channel.
function readmeMedia(md) {
  const text = String(md || '').replace(/\r/g, '').replace(/```[\s\S]*?```/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const found = [];
  const youtube = [];
  const add = (at, src, alt) => { if (src) found.push({ at, src: src.trim(), alt: cleanText(alt) }); };
  for (const m of text.matchAll(/\[!\[([^\]]*)\]\([^)]+\)\]\((https?:\/\/(?:www\.)?(?:youtu\.be\/|youtube\.com\/(?:watch|shorts|embed))[^)\s]*)[^)]*\)/g)) {
    youtube.push({ url: m[2], label: cleanText(m[1]) });
  }
  for (const m of text.matchAll(/!\[([^\]]*)\]\(<?([^)\s>]+)>?[^)]*\)/g)) add(m.index, m[2], m[1]);
  for (const m of text.matchAll(/<(img|video|source)\b[^>]*>/gi)) {
    const attr = (name) => (m[0].match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i')) || [])[1];
    add(m.index, attr('src'), attr('alt') || attr('title'));
  }
  for (const m of text.matchAll(/^\s*(https:\/\/github\.com\/user-attachments\/assets\/[\w-]+|https:\/\/user-images\.githubusercontent\.com\/\S+)\s*$/gm)) add(m.index, m[1], '');
  return { items: found.sort((a, b) => a.at - b.at), youtube };
}

async function collect({ id, repo, readme, tree, release, cover, title, skip = [] }) {
  const raw = `https://raw.githubusercontent.com/${repo.full_name}/${repo.default_branch}/`;
  const files = new Map((tree || []).filter((f) => f.type === 'blob').map((f) => [f.path, f]));
  const parsed = readmeMedia(readme);
  const list = [];
  const seen = new Set();
  const push = (key, item) => { if (!seen.has(key)) { seen.add(key); list.push(item); } };
  const inRepo = (file, alt) => push(file, { url: raw + file.split('/').map(encodeURIComponent).join('/'), name: file, rev: files.get(file)?.sha, size: files.get(file)?.size, alt });
  if (cover?.src) {
    if (files.has(cover.src)) inRepo(cover.src, cover.alt);
    else throw new Error(`${repo.name}: the cover ${cover.src} is not in the repository`);
  }
  for (const { src, alt } of parsed.items) {
    const own = src.match(new RegExp(`^https?://(?:raw\\.githubusercontent\\.com|github\\.com)/${repo.full_name}/(?:raw/|blob/)?(?:refs/heads/)?[^/]+/(.+?)(?:\\?.*)?$`, 'i'));
    if (own || !/^(https?:)?\/\//i.test(src)) {
      let file = (own ? own[1] : src).replace(/[?#].*$/, '');
      try { file = decodeURIComponent(file); } catch { /* keep it as written */ }
      file = path.posix.normalize(file.replace(/^\/+/, ''));
      if (files.has(file) && (IMAGE.test(file) || VIDEO.test(file)) && !decorative(path.posix.basename(file))) inRepo(file, alt);
    } else if (/^https:\/\/(github\.com\/user-attachments\/assets\/|user-images\.githubusercontent\.com\/)/.test(src)) {
      push(src, { url: src, name: src, rev: src, alt });
    }
  }
  // Not in the README, but kept in a folder made for this. The menu goes last.
  for (const file of [...files.keys()].sort()) {
    const folders = file.split('/').slice(0, -1);
    if (!(IMAGE.test(file) || VIDEO.test(file)) || decorative(path.posix.basename(file))) continue;
    if (folders.some((f) => MEDIA_FOLDER.test(f)) && !folders.some((f) => SOURCE_FOLDER.test(f))) inRepo(file, '');
  }
  for (const asset of release?.assets || []) {
    if ((IMAGE.test(asset.name) || VIDEO.test(asset.name)) && !decorative(asset.name)) {
      push(asset.browser_download_url, { url: asset.browser_download_url, name: asset.name, rev: `${asset.id}-${asset.updated_at}`, size: asset.size, alt: '' });
    }
  }
  const isMenu = (item) => /menu/i.test(path.posix.basename(item.name));
  const wanted = list.filter((item) => !skip.includes(path.posix.basename(item.name)));
  const ordered = [...wanted.filter((item) => !isMenu(item)), ...wanted.filter(isMenu)].slice(0, MAX_ITEMS);
  const media = [];
  const names = new Set();
  // A few at a time: quick, without flooding GitHub. The order stays the one above.
  for (let i = 0; i < ordered.length; i += 6) {
    const batch = ordered.slice(i, i + 6);
    const copies = await Promise.all(batch.map((item) => save(id, item, names)));
    copies.forEach((saved, n) => {
      const item = batch[n];
      if (saved) media.push({ ...saved, alt: item.alt || (/^https?:/.test(item.name) ? '' : `${title}: ${nameToText(item.name)}`) || undefined });
    });
  }
  return { media, youtube: parsed.youtube };
}

async function save(id, item, names) {
  const plain = path.posix.basename(item.name).replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'media';
  let name = plain;
  for (let n = 2; names.has(name); n++) name = `${plain}-${n}`;
  names.add(name);
  const key = `${id}/${name}`;
  const kept = index[key];
  // "full" marks originals; older copies were reduced and are fetched again.
  if (kept && kept.rev === item.rev && (kept.full || kept.skip || kept.kind) && (kept.skip || fs.existsSync(path.join(root, kept.src)))) {
    used.add(key);
    return kept.skip ? null : result(kept);
  }
  // A long video stays where it is.
  if (VIDEO.test(item.name) && item.size > MAX_VIDEO_BYTES) return { kind: 'video', src: item.url };
  if (!sharp && IMAGE.test(item.name)) return { src: item.url };
  const response = await fetch(item.url, { headers: { 'User-Agent': 'portfolio-feed-sync' } });
  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`${response.status} for ${item.url}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const type = response.headers.get('content-type') || '';
  const isVideo = VIDEO.test(item.name) || /^video\//.test(type);
  if (isVideo && bytes.length > MAX_VIDEO_BYTES) return { kind: 'video', src: item.url };
  const entry = { rev: item.rev || crypto.createHash('sha1').update(bytes).digest('hex') };
  let output = bytes;
  let ext = /webm/i.test(type + item.name) ? 'webm' : 'mp4';
  if (!isVideo) {
    if (!sharp) return { src: item.url };
    const meta = await sharp(bytes, { animated: true }).metadata();
    // Icons and other small pieces are not screenshots.
    if (meta.width < MIN_WIDTH) { index[key] = { ...entry, skip: true }; used.add(key); return null; }
    if (meta.format === 'jpeg' || meta.format === 'webp') ext = meta.format === 'jpeg' ? 'jpg' : 'webp';
    else {
      output = await sharp(bytes, { animated: true }).webp({ lossless: true, effort: 4 }).toBuffer();
      ext = 'webp';
    }
    entry.full = true;
  } else entry.kind = 'video';
  entry.src = `${BASE}/${id}/${name}.${ext}`;
  fs.mkdirSync(path.join(root, BASE, id), { recursive: true });
  fs.writeFileSync(path.join(root, entry.src), output);
  if (kept?.src && kept.src !== entry.src) removeCopies(kept.src);
  index[key] = entry;
  used.add(key);
  return result(entry);
}
const removeCopies = (src) => {
  for (const file of [src, src.replace(/\.\w+$/, '.thumb.webp'), src.replace(/\.\w+$/, '.w960.webp')]) fs.rmSync(path.join(root, file), { force: true });
};
const result = ({ kind, src }) => (kind ? { kind, src } : { src });

// Drops the copies no card uses any more. A card copied into data/projects.js keeps its files.
function finish({ handWritten = '', cleanUp = true } = {}) {
  if (cleanUp) {
    for (const [key, entry] of Object.entries(index)) {
      if (used.has(key) || (entry.src && handWritten.includes(entry.src))) continue;
      if (entry.src?.startsWith(`${BASE}/`)) removeCopies(entry.src);
      delete index[key];
    }
  }
  if (!Object.keys(index).length && !fs.existsSync(indexFile)) return;
  fs.mkdirSync(path.dirname(indexFile), { recursive: true });
  const sorted = Object.fromEntries(Object.entries(index).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(indexFile, JSON.stringify(sorted, null, 1) + '\n');
}

module.exports = { collect, finish, readmeMedia };
