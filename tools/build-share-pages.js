// Builds one page per project under p/<id>/: a standalone case study that a
// shared link opens, with that project's own picture, title and summary in
// LinkedIn, WhatsApp, X or Slack previews (the site itself is one page app, so
// ?open= links cannot do that). Games and code pages are indexed by search
// engines and listed in sitemap.xml.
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
// Whole sentences up to 160 characters; failing that, whole words and an ellipsis.
function shortDescription(text, max = 160) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  let out = '';
  for (const sentence of clean.split(/(?<=[.!?])\s+/)) {
    const next = out ? out + ' ' + sentence : sentence;
    if (next.length > max) break;
    out = next;
  }
  if (out.length >= 70) return out;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[,;:·-]$/, '') + '…';
}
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

// Each project gets a real page: picture or video, what it is, what I did,
// the gallery and the links. It is the page a shared link opens (with its own
// preview picture), and search engines can index it. Optional caseStudy data
// in data/projects.js adds "The problem", "How I solved it" and "Result".
const version = (fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/\?v=([\w]+)/) || [])[1] || '';
const withV = (file) => `../../${file}${version ? `?v=${version}` : ''}`;
const sprite = (fs.readFileSync(path.join(root, 'games/index.html'), 'utf8').match(/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" data-icon-sprite[\s\S]*?\n<\/svg>/) || [''])[0];
const media = loadData('data/project-media.js').PROJECT_MEDIA || {};
const autoMedia = loadData('data/auto.js').AUTO_FEED?.media || {};
// Gallery tiles show the 640 px copies (tools/build-thumbs.js); the link keeps the original.
const thumbs = loadData('data/thumbs.js').THUMBS || {};
const local = (url) => (isRemote(url) ? url : `../../${String(url).replace(/^\.?\.?\//, '')}`);
const zoneOf = { games: 'game', code: 'code', art: 'art', music: 'audio' };
const sectionName = { games: 'Games', code: 'Code', art: 'Art', music: 'Audio' };
const linkIcon = { play: 'play', itch: 'itch', source: 'github', download: 'download', video: 'youtube', view: 'arrow' };
// Same tag names as the site (Node loads the ES module through require).
const { tagLabel: tagText, toolTags } = require('../js/ui/tag-labels.js');
// The video id of a YouTube link, or "" for any other address.
function youtubeId(url) {
  try {
    const target = new URL(url);
    if (target.hostname === 'youtu.be') return target.pathname.slice(1).split('/')[0];
    if (!/(^|\.)youtube\.com$/.test(target.hostname)) return '';
    if (target.pathname === '/watch') return target.searchParams.get('v') || '';
    return target.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1] || '';
  } catch { return ''; }
}
const indexable = (item) => item.folder === 'games' || item.folder === 'code';
// Previous and next project in the same section, in the order of the data.
function neighbours(item) {
  const list = [...byId.values()].filter((other) => other.folder === item.folder);
  const at = list.findIndex((other) => other.id === item.id);
  if (list.length < 2 || at < 0) return [];
  return [list[(at - 1 + list.length) % list.length], list[(at + 1) % list.length]];
}
// Prefetch section pages and prerender other project pages once the pointer
// rests on a link, so the next page opens at once (Chromium; others ignore it).
const speculation = JSON.stringify({
  prerender: [{ where: { href_matches: '/p/*' }, eagerness: 'moderate' }],
  prefetch: [{ where: { href_matches: '/*/index.html*' }, eagerness: 'moderate' }]
});

function page(item, image) {
  const open = `../../${item.folder}/index.html?open=${encodeURIComponent(item.id)}`;
  const self = `${site}p/${item.id}/`;
  const title = `${item.title} | Miguel Rodríguez Gallego`;
  const description = item.summary || 'Game developer and software engineer from Vigo, Spain: games in Unity and C#, code, art and music.';
  // Search results show about 155 characters: the meta tags get a short form.
  const short = shortDescription(description);
  // Same editorial layout as the project sheet in the site (css/src/46-project-sheet.css):
  // a kicker (kind and years) over a large title, the lead and the links beside the
  // media, a strip of facts, then the numbered "What I did".
  const kind = { games: 'Game', code: 'Code project', art: 'Artwork', music: 'Audio' }[item.folder] || '';
  const when = item.year || item.meta || '';
  // Picture for the "Save picture" card: the cover, never a video.
  const cardPic = item.image || item.cover || '';
  const cardImage = cardPic && !/\.(mp4|webm)$/i.test(cardPic) ? local(cardPic) : '';
  const rebuilt = item.rebuilt ? `<span class="sheet-badge">Rebuilt ${esc(item.rebuilt)}</span>` : '';
  const tools = (item.tags || []).filter((tag) => toolTags.has(tag)).map(tagText);
  const otherTags = (item.tags || []).filter((tag) => !toolTags.has(tag));
  const kinds = new Set((item.links || []).map((link) => link.kind));
  // itch.io is a store, not a platform: it has its own link button.
  const platforms = [kinds.has('play') && 'Browser', kinds.has('download') && 'Desktop', (item.tags || []).includes('mobile') && 'Mobile'].filter(Boolean);
  const facts = [['Team', item.team && esc(item.team)], ['My role', item.role && esc(item.role)], ['Plays on', platforms.map(esc).join(' · ')],
    ['Made with', tools.length && `<ul class="case-tools">${tools.map((tool) => `<li>${esc(tool)}</li>`).join('')}</ul>`]]
    .filter(([, value]) => value);
  // Optional before/after pair: { before: { src, label }, after: { src, label }, caption }.
  const compare = item.compare?.before?.src && item.compare?.after?.src ? item.compare : null;
  // README shots carry their own description in data/project-media.js.
  const gallery = [...(media[item.id] || []), ...(autoMedia[item.id] || []), ...(item.media || [])];
  const pictures = [{ src: item.image }, ...gallery.filter((pic) => pic.kind !== 'video')]
    .filter((pic, i, all) => pic.src && all.findIndex((other) => other.src === pic.src) === i).slice(1)
    .map((pic, i) => ({ src: pic.src, alt: pic.alt || `${item.title}, picture ${i + 2}` }));
  // Photos from events join the gallery; their clips get a player below it.
  const moments = (item.moments || []).filter((m) => m.src);
  for (const m of moments) if (m.kind !== 'video') pictures.push({ src: m.src, alt: m.alt || item.title });
  const clips = [...gallery, ...moments].filter((m) => m.kind === 'video');
  const allLinks = (item.links || []).filter((link) => link.url);
  // YouTube trailers play on the page; the side keeps the other links.
  const trailers = allLinks.map((link) => ({ link, id: youtubeId(link.url) })).filter((t) => t.id);
  // Same order as the sheet in the site (js/main.js, linkOrder): play first, download last.
  const linkOrder = { play: 0, itch: 1, soundcloud: 1, artstation: 1, source: 2, download: 4 };
  const links = allLinks.filter((link) => !youtubeId(link.url))
    .sort((a, b) => (linkOrder[a.kind] ?? 9) - (linkOrder[b.kind] ?? 9));
  const study = item.caseStudy || {};
  const section = (heading, body) => (body ? `<section class="sheet-section"><h2>${esc(heading)}</h2>${body}</section>` : '');
  const numbered = (items) => (items?.length ? `<ol class="sheet-did">${items.map((text, i) => `<li><span class="sheet-did-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span>${esc(text)}</span></li>`).join('')}</ol>` : '');
  const linkButton = (link, primary) => `<li${primary ? ' class="is-primary"' : ''}><a class="button ${primary ? 'dialog-cta' : 'ghost'}" href="${esc(local(link.url))}"${isRemote(link.url) ? ' target="_blank" rel="noopener noreferrer"' : ''}><svg class="icon" aria-hidden="true"><use href="#${linkIcon[link.kind] || 'arrow'}"></use></svg>${esc(link.label)}</a></li>`;
  const paragraphs = (text) => (text ? [].concat(text).map((p) => `<p>${esc(p)}</p>`).join('') : '');
  const list = (items) => (items?.length ? `<ul class="case-list">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '');
  const hero = item.video && !isRemote(item.video)
    ? `<video class="case-hero" src="${esc(local(item.video))}" poster="${esc(local(item.image))}" muted loop playsinline controls preload="none" aria-label="Gameplay clip of ${esc(item.title)}"></video>`
    : item.image ? `<img class="case-hero" src="${esc(local(item.image))}" alt="${esc(item.alt || item.title)}" fetchpriority="high" decoding="async">` : '';
  const ld = {
    '@context': 'https://schema.org',
    '@type': item.folder === 'games' ? 'VideoGame' : item.folder === 'code' ? 'SoftwareSourceCode' : 'CreativeWork',
    name: item.title,
    description,
    url: self,
    image,
    author: { '@type': 'Person', name: 'Miguel Rodríguez Gallego', url: site },
    keywords: (item.tags || []).join(', ') || undefined
  };
  return `<!DOCTYPE html>
<html lang="en" data-page="case" data-section="${zoneOf[item.folder] || 'code'}" data-root="../../">
<head>
    <script>
        (function () {
            var saved = null;
            try { saved = localStorage.getItem("mrg14-theme"); } catch (e) { /* private mode */ }
            var dark = saved ? saved === "dark" : !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
            document.documentElement.dataset.theme = dark ? "dark" : "light";
        }());
    </script>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${esc(title)}</title>
    ${indexable(item) ? '' : '<meta name="robots" content="noindex">\n    '}<meta name="description" content="${esc(short)}">
    <meta name="theme-color" content="#d6ebff">
    <link rel="canonical" href="${esc(self)}">
    <meta property="og:type" content="article">
    <meta property="og:site_name" content="Miguel Rodríguez Gallego">
    <meta property="og:title" content="${esc(item.title)}">
    <meta property="og:description" content="${esc(short)}">
    <meta property="og:url" content="${esc(self)}">
    <meta property="og:image" content="${esc(image)}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${esc(item.title)}">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" href="../../assets/img/favicon.png" sizes="32x32" type="image/png">
    <link rel="icon" href="../../assets/img/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="../../assets/img/apple-touch-icon.png">
    <link rel="preload" href="../../assets/fonts/nunito.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="${withV('css/style.min.css')}">
    <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
    <script type="speculationrules">${speculation}</script>
</head>
<body data-zone="${zoneOf[item.folder] || 'code'}">
${sprite}
    <a class="skip" href="#main">Skip to content</a>
    <div class="case-progress" aria-hidden="true"></div>
    <header class="site-header">
        <div class="bar">
            <a class="brand" href="../../index.html">Miguel<span>rg14</span></a>
            <nav class="site-nav" aria-label="Main">
                <ul>
                    <li><a href="../../index.html">Home</a></li>
                    <li><a href="../../games/index.html"${item.folder === 'games' ? ' aria-current="true"' : ''}>Games</a></li>
                    <li><a href="../../code/index.html"${item.folder === 'code' ? ' aria-current="true"' : ''}>Code</a></li>
                    <li><a href="../../art/index.html"${item.folder === 'art' ? ' aria-current="true"' : ''}>Art</a></li>
                    <li><a href="../../music/index.html"${item.folder === 'music' ? ' aria-current="true"' : ''}>Audio</a></li>
                </ul>
            </nav>
            <div class="bar-actions">
                <a class="header-share" href="../../share/index.html" aria-label="Share this portfolio" title="Share this portfolio"><svg class="icon" aria-hidden="true"><use href="#share"></use></svg></a>
                <a class="button small" href="../../contact/index.html"><svg class="icon" aria-hidden="true"><use href="#mail"></use></svg>Contact</a>
            </div>
        </div>
    </header>

    <main id="main" class="case-study">
        <p class="case-back"><a href="../../${item.folder}/index.html"><svg class="icon" aria-hidden="true"><use href="#arrow"></use></svg>All ${esc(sectionName[item.folder] || 'work')}</a></p>
        <article class="sheet case-sheet">
            <header class="sheet-top">
                <div class="sheet-intro">
                    <p class="sheet-kicker"><span>${esc([kind, when].filter(Boolean).join(' · '))}</span>${rebuilt}</p>
                    <h1>${esc(item.title)}</h1>
                    ${item.summary ? `<p class="sheet-lead">${esc(item.summary)}</p>` : ''}
                    <nav class="dialog-links" aria-label="Links for ${esc(item.title)}">
                        <ul class="actions">${links.map((link, i) => linkButton(link, i === 0)).join('')}<li><a class="button ghost" href="${esc(open)}"><svg class="icon" aria-hidden="true"><use href="#arrow"></use></svg>Open in the portfolio</a></li><li><button type="button" class="button ghost" data-save-project-card data-card-id="${esc(item.id)}" data-card-title="${esc(item.title)}" data-card-kicker="${esc([kind, when].filter(Boolean).join(' · '))}" data-card-summary="${esc(item.summary || '')}" data-card-image="${esc(cardImage)}" data-card-url="${esc(`${site}p/${item.id}/`)}" data-card-zone="${esc({ games: 'game', code: 'code', art: 'art', music: 'audio' }[item.folder] || 'audio')}" title="A picture of this project with its QR, to send"><svg class="icon" aria-hidden="true"><use href="#download"></use></svg><span>Save picture</span></button></li></ul>
                    </nav>
                </div>
                ${hero ? `<div class="sheet-pic case-media">${hero}</div>` : ''}
            </header>
            ${facts.length ? `<dl class="sheet-strip">${facts.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${label === 'Made with' ? value : `<strong>${value}</strong>`}</dd></div>`).join('')}</dl>` : ''}
            ${section('The problem', paragraphs(study.problem))}
            ${section('How I solved it', paragraphs(study.approach) + list(study.steps))}
            ${section(study.approach || study.problem ? 'Highlights' : 'What I did', numbered(item.highlights))}
            ${section('Result', paragraphs(study.result))}
            ${compare ? `<section class="case-compare" aria-labelledby="compare-title"><h2 id="compare-title">${esc(compare.title || 'Before and after')}</h2><figure class="compare"><div class="compare-frame"><img class="compare-after" src="${esc(local(compare.after.src))}" alt="${esc(compare.after.alt || `${item.title}, ${compare.after.label || 'after'}`)}" loading="lazy" decoding="async"><div class="compare-before"><img src="${esc(local(compare.before.src))}" alt="${esc(compare.before.alt || `${item.title}, ${compare.before.label || 'before'}`)}" loading="lazy" decoding="async"></div><span class="compare-label compare-label-before" aria-hidden="true">${esc(compare.before.label || 'Before')}</span><span class="compare-label compare-label-after" aria-hidden="true">${esc(compare.after.label || 'After')}</span><span class="compare-handle" aria-hidden="true"></span><input class="compare-range" type="range" min="0" max="100" value="50" aria-label="Slide between ${esc(compare.before.label || 'before')} and ${esc(compare.after.label || 'after')}"></div>${compare.caption ? `<figcaption>${esc(compare.caption)}</figcaption>` : ''}</figure></section>` : ''}
            ${trailers.length ? `<section class="case-trailers" aria-label="Trailers of ${esc(item.title)}">${trailers.map(({ link, id }) => `<figure><a class="case-trailer" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer" data-youtube="${esc(id)}" aria-label="Play ${esc(link.label)} (YouTube)"><img src="https://i.ytimg.com/vi/${esc(id)}/${link.frame ? `maxres${Number(link.frame)}` : 'hq720'}.jpg" alt="" width="1280" height="720" loading="lazy" decoding="async"><span class="case-trailer-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg></span></a><figcaption>${esc(link.label)}</figcaption></figure>`).join('')}</section>` : ''}
            ${pictures.length ? `<section class="case-gallery" aria-label="More pictures of ${esc(item.title)}"><ul>${pictures.map((pic) => `<li><a href="${esc(local(pic.src))}"><img src="${esc(local(thumbs[pic.src] || pic.src))}" alt="${esc(pic.alt)}" loading="lazy" decoding="async"></a></li>`).join('')}</ul></section>` : ''}
            ${clips.length ? `<section class="case-clips" aria-label="Videos of ${esc(item.title)}">${clips.map((clip) => `<figure><video src="${esc(local(clip.src))}"${clip.poster ? ` poster="${esc(local(clip.poster))}"` : ''} controls playsinline preload="none" aria-label="${esc(clip.alt || item.title)}"></video>${clip.alt ? `<figcaption>${esc(clip.alt)}</figcaption>` : ''}</figure>`).join('')}</section>` : ''}
            ${otherTags.length ? `<footer class="sheet-foot"><section class="sheet-tags"><h2>Tags</h2><ul class="case-tags">${otherTags.map((tag) => `<li>${esc(tagText(tag))}</li>`).join('')}</ul></section></footer>` : ''}
            ${pager(item)}
        </article>
    </main>

    <footer class="site-footer">
        <p class="footer-copy">© Miguel Rodríguez Gallego, Vigo, Spain</p>
        <p class="footer-center"><a href="../../contact/index.html"><svg class="icon" aria-hidden="true"><use href="#mail"></use></svg>Contact</a></p>
        <p class="footer-source"><a href="https://github.com/miguelrg14/miguelrg14.github.io"><svg class="icon" aria-hidden="true"><use href="#github"></use></svg>Source of this site</a></p>
    </footer>
    <script src="${withV('data/thumbs.min.js')}"></script>
    <script src="${withV('data/projects.min.js')}"></script>
    <script src="${withV('data/audio.min.js')}"></script>
    <script src="${withV('js/case.min.js')}"></script>
</body>
</html>
`;
}

function pager(item) {
  const [prev, next] = neighbours(item);
  if (!prev) return '';
  const link = (other, label, cls) => `<a class="case-pager-link ${cls}" href="../${encodeURIComponent(other.id)}/"><span class="case-pager-label">${label}</span><span class="case-pager-title">${esc(other.title)}</span></a>`;
  return `<nav class="case-pager" aria-label="More ${esc((sectionName[item.folder] || 'work').toLowerCase())}">${link(prev, 'Previous', 'prev')}${link(next, 'Next', 'next')}</nav>`;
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

// ---------- Section previews ----------
// Games, Code, Art and Audio each get their own link preview: three of their
// pictures side by side on a blurred copy of the first, with the section name.
// Written to assets/img/og-<folder>.jpg and linked from that page's og:image.
const sectionPreviews = [
  { folder: 'games', file: 'games/index.html', label: 'Games', pick: (item) => item.folder === 'games' },
  { folder: 'code', file: 'code/index.html', label: 'Code', pick: (item) => item.folder === 'code' },
  { folder: 'art', file: 'art/index.html', label: 'Art', pick: (item) => item.folder === 'art' },
  { folder: 'music', file: 'music/index.html', label: 'Audio', pick: (item) => item.folder === 'music' }
];
// Line under the section name; it is part of the hash, so a new wording redraws the images.
const OG_SUBTITLE = 'Miguel Rodríguez Gallego · Game Developer & Software Engineer';
const svgText = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
async function sectionPreview({ folder, file, label, pick }) {
  const sources = [...byId.values()].filter(pick)
    .map((item) => item.image && !isRemote(item.image) ? path.join(root, item.image) : null)
    .filter((src, i, all) => src && fs.existsSync(src) && all.indexOf(src) === i)
    .slice(0, 3);
  if (!sources.length || !sharp) return;
  const name = `og-${folder}.jpg`;
  const target = path.join(root, 'assets/img', name);
  const hash = crypto.createHash('sha256').update(sources.map((s) => fs.readFileSync(s)).join('|') + label + OG_SUBTITLE).digest('hex').slice(0, 16);
  nextState[`section-${folder}`] = hash;
  if (!(fs.existsSync(target) && state[`section-${folder}`] === hash)) {
    const back = await sharp(sources[0]).resize(1200, 630, { fit: 'cover' }).blur(30).modulate({ brightness: 0.45 }).toBuffer();
    const tileW = 360;
    const tileH = 270;
    const gap = 24;
    const left = Math.round((1200 - (sources.length * tileW + (sources.length - 1) * gap)) / 2);
    const tiles = await Promise.all(sources.map(async (src, i) => ({
      input: await sharp(src).resize(tileW, tileH, { fit: 'cover' })
        .composite([{ input: Buffer.from(`<svg width="${tileW}" height="${tileH}"><rect width="${tileW}" height="${tileH}" rx="18" fill="#fff"/></svg>`), blend: 'dest-in' }])
        .png().toBuffer(),
      left: left + i * (tileW + gap),
      top: 250
    })));
    const title = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <text x="600" y="120" text-anchor="middle" font-family="Nunito, Segoe UI, Arial, sans-serif" font-size="76" font-weight="900" fill="#ffffff">${svgText(label)}</text>
      <text x="600" y="185" text-anchor="middle" font-family="Nunito, Segoe UI, Arial, sans-serif" font-size="30" font-weight="600" fill="#cfe4ff">${svgText(OG_SUBTITLE)}</text>
    </svg>`);
    await sharp(back).composite([...tiles, { input: title, left: 0, top: 0 }]).jpeg({ quality: 82, mozjpeg: true }).toFile(target);
  }
  // Point the page at it.
  const full = path.join(root, file);
  const html = fs.readFileSync(full, 'utf8');
  const next = html.replace(/(<meta property="og:image" content=")[^"]*(">)/, `$1${site}assets/img/${name}$2`);
  if (next !== html) fs.writeFileSync(full, next);
}

(async () => {
  for (const section of sectionPreviews) await sectionPreview(section);
  fs.mkdirSync(outDir, { recursive: true });
  const keep = new Set();
  for (const item of byId.values()) {
    const dir = path.join(outDir, item.id);
    fs.mkdirSync(dir, { recursive: true });
    const image = await previewImage(item, dir);
    // Optional sections leave blank lines behind; drop them.
    fs.writeFileSync(path.join(dir, 'index.html'), page(item, image).replace(/\n[ \t]+(?=\n)/g, ''));
    keep.add(item.id);
  }
  // Projects that were removed lose their share page too.
  for (const entry of fs.readdirSync(outDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !keep.has(entry.name)) fs.rmSync(path.join(outDir, entry.name), { recursive: true, force: true });
  }
  fs.writeFileSync(stateFile, `${JSON.stringify(nextState, null, 2)}\n`);
  // The service worker sends an unseen project page, offline, to the same
  // project's sheet in its section page (those are cached at install).
  const swFile = path.join(root, 'sw.js');
  const sw = fs.readFileSync(swFile, 'utf8');
  const homes = Object.fromEntries([...byId.values()].map((item) => [item.id, item.folder]));
  const nextSw = sw.replace(/const PROJECT_SECTIONS = \{[^\n]*\};/, `const PROJECT_SECTIONS = ${JSON.stringify(homes)};`);
  if (nextSw === sw && !sw.includes('const PROJECT_SECTIONS = ')) throw new Error('sw.js has no PROJECT_SECTIONS line');
  if (nextSw !== sw) fs.writeFileSync(swFile, nextSw);
  console.log(`Share pages: ${keep.size} in p/.`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
