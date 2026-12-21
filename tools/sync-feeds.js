// Finds new public work on GitHub, itch.io, SoundCloud and ArtStation and writes data/auto.js.
// Hand-written entries in data/projects.js, data/audio.js and art/index.html always win: anything
// whose link is already there is skipped, so this only adds what is missing.
//
// Usage: npm run sync
//   GITHUB_TOKEN   optional, raises the GitHub API rate limit (set by Actions)
//   ITCH_API_KEY   optional, itch.io API key (itch.io > Settings > API keys);
//                  without it itch.io is skipped
// Settings live in tools/feeds.json. "ignore" takes URLs that should never appear;
// github.team sets the Team line of a repository that has no portfolio.json.
//
// GitHub: public repositories of my own that have a website (the "Website" field, such as
// their playable demo) or the topic from feeds.json (default "portfolio"). Forks, archived
// repositories and anything in "ignore" stay out. The card is filled from the README: its
// opening paragraph, first picture and the rows of its "Demos" table.
// A repository can add a portfolio.json at its root to fill the card by hand:
//   { "title", "kind": "game"|"code", "group", "year", "team", "role", "summary",
//     "highlights": [], "tags": [], "image": "docs/cover.png", "alt" }
// image is a path inside that repository.
// The gallery takes every picture and video of the repository (tools/repo-media.js). Projects
// written by hand get theirs the same way when their id is listed in github.gallery, with the
// files to leave out (the ones already on the card).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const repoMedia = require('./repo-media.js');

const root = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'feeds.json'), 'utf8'));
const outFile = path.join(root, 'data', 'auto.js');

// ---------- Hand-written data, to skip what is already on the site ----------
function loadData(file) {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
  return sandbox.window;
}
const site = { ...loadData('data/projects.js'), ...loadData('data/audio.js') };
const manualProjects = site.PROJECTS || [];
const manualAudio = site.AUDIO_ITEMS || [];
const groupIds = new Set((site.PROJECT_GROUPS || []).map((g) => g.id));
const audioGroupIds = new Set((site.AUDIO_GROUPS || []).map((g) => g.id));

// URLs compare without protocol, www, case, trailing slash or GitHub suffixes such
// as /releases/latest, so a repo linked by hand matches its API URL.
const normaliseUrl = (url) => String(url || '').trim().toLowerCase()
  .replace(/^https?:\/\//, '').replace(/^www\./, '')
  .replace(/^(github\.com\/[^/]+\/[^/#?]+).*$/, '$1')
  .replace(/[?#].*$/, '').replace(/\/+$/, '');
const known = new Set([
  ...manualProjects.flatMap((p) => (p.links || []).map((l) => normaliseUrl(l.url))),
  ...manualAudio.flatMap((a) => [a.soundcloud, ...(a.links || []).map((l) => l.url)].filter(Boolean).map(normaliseUrl)),
  // Art pieces written by hand can point at their ArtStation page with data-link.
  ...[...fs.readFileSync(path.join(root, 'art/index.html'), 'utf8').matchAll(/data-link="([^"]+)"/g)].map((m) => normaliseUrl(m[1])),
  ...(config.ignore || []).map(normaliseUrl)
]);
const knownIds = new Set([...manualProjects, ...manualAudio].map((p) => p.id));
const isKnown = (...urls) => urls.some((url) => url && known.has(normaliseUrl(url)));

// Tags stay inside the site's vocabulary so the filters do not fill with one-off topics.
const vocabulary = new Set([...manualProjects, ...manualAudio].flatMap((p) => p.tags || []));
const TOPIC_TAGS = {
  csharp: 'c#', 'c-sharp': 'c#', cpp: 'c++', cplusplus: 'c++', dotnet: 'net', 'dotnet-core': 'net',
  unity3d: 'unity', unity6: 'unity', 'unreal-engine': 'unreal', 'unreal-engine-5': 'unreal', ue5: 'unreal',
  opengl3: 'opengl', webgl: 'browser', 'github-pages': 'browser', 'mobile-game': 'mobile', android: 'mobile',
  'game-ai': 'ai', 'artificial-intelligence': 'ai', 'game-engine': 'engine', 'unit-testing': 'tests',
  xunit: 'tests', nunit: 'tests', 'pixel-art': 'pixel art', 'first-person': 'first-person',
  'horror-game': 'horror', 'zombie-game': 'zombies', 'dungeon-crawler': 'dungeon crawler',
  'wave-shooter': 'wave shooter', 'procedural-mesh': 'procedural mesh', 'physics-simulation': 'simulation',
  'web-development': 'web', 'real-time-rendering': 'renderer', 'vfx-graph': 'vfx', 'visual-effects': 'vfx',
  '3d-graphics': '3d', '3d-game': '3d', '2d-game': '2d', sockets: 'networking', tcp: 'networking'
};
const LANGUAGE_TAGS = { 'C#': 'c#', 'C++': 'c++', JavaScript: 'javascript', HTML: 'html', CSS: 'css', PHP: 'php', Python: 'python' };
function toTags(words) {
  const tags = words.map((word) => {
    const clean = String(word).toLowerCase();
    return TOPIC_TAGS[clean] || clean.replace(/-/g, ' ');
  }).filter((tag) => vocabulary.has(tag));
  return [...new Set(tags)];
}

const slug = (text) => String(text).normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const uniqueId = (base, taken) => {
  let id = base || 'item';
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  taken.add(id);
  return id;
};
const yearOf = (date) => (date ? String(new Date(date).getUTCFullYear()) : '');
const dayOf = (date) => (date ? new Date(date).toISOString().slice(0, 10) : '');
const prettyName = (name) => name.replace(/^(U|VS|UE)_/, '').replace(/[_-]+/g, ' ').trim();

async function getJson(url, headers = {}) {
  const response = await fetch(url, { headers: { 'User-Agent': 'portfolio-feed-sync', ...headers } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url.replace(/\/api\/1\/[^/]+/, '/api/1/***')}`);
  return response.json();
}

// ---------- GitHub ----------
const plainText = (md) => md.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/<[^>]+>/g, '').replace(/[*`]/g, '').replace(/\s+/g, ' ').trim();
function readReadme(md) {
  const text = String(md || '').replace(/\r/g, '');
  const title = plainText((text.match(/^#\s+(.+)$/m) || [])[1] || '');
  // First paragraph of prose: not a heading, badge, picture, table, list or quote.
  const summary = text.split(/\n\s*\n/).map((block) => block.trim())
    .filter((block) => block && !/^(#|\||>|[-*+] |\d+\. |```|<)/.test(block))
    .map(plainText).find((block) => block.length > 40) || '';
  const pictures = [...text.matchAll(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)]
    .map(([, alt, src]) => ({ alt, src: src.replace(/^\.?\//, '') }))
    .filter((pic) => !/^https?:/.test(pic.src) && /\.(png|jpe?g|webp|gif)$/i.test(pic.src));
  const picture = pictures.find((pic) => !/menu/i.test(pic.src)) || pictures[0];
  // Rows of a table with a "Demo" column, joined with its "Technique" column.
  const rows = text.split('\n').filter((line) => /^\s*\|/.test(line)).map((line) => line.trim().replace(/^\||\|$/g, '').split('|').map(plainText));
  const head = rows.findIndex((row) => row.some((cell) => /^demo$/i.test(cell)));
  const demos = [];
  if (head >= 0) {
    const name = rows[head].findIndex((cell) => /^demo$/i.test(cell));
    const how = rows[head].findIndex((cell) => /^techniques?$/i.test(cell));
    for (const row of rows.slice(head + 2)) {
      if (!/^\d+$/.test(row[0] || '') || !row[name]) break;
      demos.push(how >= 0 && row[how] ? `${row[name]} — ${row[how].replace(/\s*·\s*/g, ', ')}` : row[name]);
    }
  }
  const shown = demos.length > 6 ? [...demos.slice(0, 5), `And ${demos.length - 5} more demos.`] : demos;
  return {
    title,
    // Every multi-demo project says this; it adds nothing to a card.
    summary: summary.replace(/\s*(They are )?all in one project,? (and )?all start(ed)? from one menu\./i, '').trim(),
    image: picture?.src, alt: picture?.alt, highlights: shown
  };
}
// Known tags named in the text itself, for repositories without topics.
const wordsIn = (text) => [...vocabulary].filter((tag) =>
  new RegExp(`(^|[^a-z0-9])${tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?($|[^a-z0-9+#])`, 'i').test(text));
// Every picture and video of a repository, saved as light copies.
async function mediaOf(id, repo, readme, headers, { cover, title, release, skip }) {
  const tree = await getJson(`https://api.github.com/repos/${repo.full_name}/git/trees/${repo.default_branch}?recursive=1`, headers);
  if (!tree?.tree) throw new Error(`no file list for ${repo.name}`);
  return repoMedia.collect({ id, repo, readme, tree: tree.tree, release, cover, title, skip });
}
const galleries = {};
async function githubProjects(taken) {
  const { user, topic = 'portfolio' } = config.github || {};
  if (!user) return [];
  const headers = { Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const repos = await getJson(`https://api.github.com/users/${user}/repos?per_page=100&type=owner&sort=pushed`, headers);
  // The result is published without review: an empty answer must not wipe the cards.
  if (!repos?.length) throw new Error('GitHub returned no repositories');
  const picked = repos.filter((r) => !r.fork && !r.archived && !r.private
    // This site and the profile README are not projects.
    && ![user, `${user}.github.io`].includes(r.name)
    && (r.homepage || (r.topics || []).includes(topic)) && !isKnown(r.html_url, r.homepage));
  // Newest first and always in the same order, so a push to one repository does not reshuffle the file.
  picked.sort((a, b) => b.created_at.localeCompare(a.created_at) || a.name.localeCompare(b.name));
  const out = [];
  for (const repo of picked) {
    const raw = `https://raw.githubusercontent.com/${repo.full_name}/${repo.default_branch}`;
    let extra = {};
    try {
      const response = await fetch(`${raw}/portfolio.json`);
      if (response.ok) extra = await response.json();
    } catch { /* optional file */ }
    let readme = {};
    let readmeText = '';
    // No README is fine; a failed download is not, or a half-empty card would be published.
    const page = await fetch(`${raw}/README.md`);
    if (page.ok) { readmeText = await page.text(); readme = readReadme(readmeText); }
    else if (page.status !== 404) throw new Error(`${page.status} for the README of ${repo.name}`);
    const title = extra.title || readme.title || prettyName(repo.name);
    const summary = extra.summary || readme.summary || repo.description || '';
    const release = await getJson(`https://api.github.com/repos/${repo.full_name}/releases/latest`, headers).catch(() => null);
    const topics = (repo.topics || []).filter((t) => t !== topic);
    const tags = extra.tags || toTags([
      ...(/\.github\.io\//.test(repo.homepage || '') ? ['browser'] : []),
      ...topics, LANGUAGE_TAGS[repo.language] || '', ...wordsIn(`${title}. ${summary}`)
    ]);
    const kind = extra.kind === 'game' ? 'game' : 'code';
    const group = groupIds.has(extra.group) ? extra.group : guessGroup(tags, repo.language, `${title}. ${summary}`);
    const start = yearOf(repo.created_at), end = yearOf(repo.pushed_at);
    const links = [];
    if (repo.homepage && !/github\.com/.test(repo.homepage)) links.push({ kind: 'play', label: kind === 'game' || tags.includes('unity') ? 'Play in the browser' : 'Live demo', url: repo.homepage });
    if (release) links.push({ kind: 'download', label: 'Download', url: `${repo.html_url}/releases/latest` });
    links.push({ kind: 'source', label: 'Source code', url: repo.html_url });
    const id = uniqueId(slug(extra.id || prettyName(repo.name)), taken);
    const coverFile = String(extra.image || readme.image || '').replace(/^\.?\/+/, '');
    const { media, youtube } = await mediaOf(id, repo, readmeText, headers, {
      cover: coverFile && { src: coverFile, alt: extra.alt || (!extra.image && readme.alt) || '' }, title, release
    });
    youtube.forEach((video) => links.push({ kind: 'video', label: video.label || 'Watch the video', url: video.url }));
    // The first picture is the cover; the others make the gallery.
    const picture = media.find((item) => item.kind !== 'video');
    const gallery = media.filter((item) => item !== picture);
    out.push(clean({
      id,
      updated: dayOf(repo.pushed_at),
      kind,
      group: kind === 'code' ? group : undefined,
      featured: false,
      title,
      year: extra.year || (start === end ? start : `${start}–${end}`),
      team: extra.team || config.github.team?.[repo.name],
      role: extra.role,
      summary,
      highlights: [extra.highlights, readme.highlights].find((list) => Array.isArray(list) && list.length),
      tags,
      // Without a picture in portfolio.json or the README, GitHub's own preview card stands in.
      image: picture?.src || `https://opengraph.githubassets.com/1/${repo.full_name}`,
      alt: picture?.alt || `${title} preview`,
      media: gallery.length ? gallery : undefined,
      links,
      auto: 'github'
    }));
  }
  // Hand-written projects that asked for it: same gallery, without their cover.
  for (const [id, skip] of Object.entries(config.github.gallery || {})) {
    const project = manualProjects.find((p) => p.id === id);
    const link = (project?.links || []).map((l) => normaliseUrl(l.url)).find((url) => url.startsWith(`github.com/${user.toLowerCase()}/`));
    const repo = repos.find((r) => link && normaliseUrl(r.html_url) === link);
    if (!repo) { console.warn(`github.gallery: no public repository for "${id}"`); continue; }
    const page = await fetch(`https://raw.githubusercontent.com/${repo.full_name}/${repo.default_branch}/README.md`);
    if (!page.ok && page.status !== 404) throw new Error(`${page.status} for the README of ${repo.name}`);
    const { media } = await mediaOf(id, repo, page.ok ? await page.text() : '', headers, { title: project.title, skip });
    if (media.length) galleries[id] = media;
  }
  return out;
}
function guessGroup(tags, language, text = '') {
  const has = (...t) => t.some((x) => tags.includes(x));
  const pick = (id, fallback) => (groupIds.has(id) ? id : fallback);
  if (has('ai')) return pick('ai', 'engines');
  if (has('renderer', 'shaders', 'vfx', 'opengl', 'simulation') || /\b(procedural|terrain|physics|fluids?|rendering)\b/i.test(text)) return pick('graphics', 'engines');
  if (has('web', 'html', 'css', 'javascript', 'php') || ['HTML', 'CSS', 'JavaScript', 'PHP', 'TypeScript'].includes(language)) return pick('web', 'engines');
  if (has('net') || (language === 'C#' && !has('unity'))) return pick('dotnet', 'engines');
  return pick('engines', [...groupIds][0]);
}

// ---------- itch.io ----------
async function itchProjects(taken) {
  const key = process.env.ITCH_API_KEY;
  if (!key) {
    // null keeps what an earlier run with the key found.
    return null;
  }
  const data = await getJson(`https://itch.io/api/1/${encodeURIComponent(key)}/my-games`);
  const games = (data?.games || []).filter((g) => g.published && (!g.classification || g.classification === 'game') && !isKnown(g.url));
  return games.map((game) => {
    const browser = game.type === 'html';
    const links = [browser
      ? { kind: 'play', label: 'Play in the browser', url: game.url }
      : { kind: 'itch', label: 'See it on itch.io', url: game.url }];
    const tags = browser && vocabulary.has('browser') ? ['browser'] : [];
    if (game.p_android && vocabulary.has('mobile')) tags.push('mobile');
    return clean({
      id: uniqueId(slug(game.title), taken),
      updated: dayOf(game.published_at || game.created_at),
      kind: 'game',
      featured: false,
      title: game.title,
      year: yearOf(game.published_at || game.created_at),
      summary: game.short_text || '',
      tags,
      image: game.cover_url || undefined,
      alt: `${game.title} cover`,
      links,
      auto: 'itch'
    });
  }).filter((p) => p.image);
}

// ---------- SoundCloud (public RSS, no key needed) ----------
const xmlText = (block, tag) => {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  if (!match) return '';
  return match[1].replace(/^<!\[CDATA\[|\]\]>$/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim();
};
async function soundcloudAudio(taken) {
  const { userId, group } = config.soundcloud || {};
  if (!userId) return [];
  const response = await fetch(`https://feeds.soundcloud.com/users/soundcloud:users:${userId}/sounds.rss`, { headers: { 'User-Agent': 'portfolio-feed-sync' } });
  if (!response.ok) throw new Error(`SoundCloud feed: ${response.status}`);
  const xml = await response.text();
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  return items.map((item) => {
    const url = xmlText(item, 'link');
    const title = xmlText(item, 'title');
    const date = xmlText(item, 'pubDate');
    const cover = (item.match(/<itunes:image href="([^"]+)"/) || [])[1] || '';
    return { url, title, date, cover, summary: xmlText(item, 'itunes:summary') || xmlText(item, 'description') };
  }).filter((t) => t.url && t.title && !isKnown(t.url)).map((t) => clean({
    id: uniqueId(slug(`sc-${t.title}`), taken),
    group: audioGroupIds.has(group) ? group : [...audioGroupIds][0],
    title: t.title,
    meta: ['SoundCloud', yearOf(t.date)].filter(Boolean).join(' · '),
    tags: [],
    summary: t.summary.split('\n')[0].slice(0, 280),
    // Artwork comes in many sizes; 500x500 matches the square cards.
    cover: t.cover.replace(/-(original|large|t\d+x\d+)\.(jpg|png)$/, '-t500x500.$2') || undefined,
    soundcloud: t.url,
    tracks: [],
    links: [{ kind: 'soundcloud', label: 'Listen on SoundCloud', url: t.url }],
    kind: 'audio',
    auto: 'soundcloud'
  })).filter((a) => a.cover);
}

// ---------- ArtStation (public RSS of the profile) ----------
// The RSS is the one ArtStation address that is not behind the bot check. A
// profile with no public projects answers 404, which simply means nothing new.
async function artstationArt(taken) {
  const { user } = config.artstation || {};
  if (!user) return [];
  const response = await fetch(`https://www.artstation.com/${user}.rss`, { headers: { 'User-Agent': 'portfolio-feed-sync', Accept: 'application/rss+xml' } });
  if (response.status === 404) return [];
  if (!response.ok || !/xml/.test(response.headers.get('content-type') || '')) throw new Error(`ArtStation feed: ${response.status}`);
  const xml = await response.text();
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  return items.map((item) => {
    const html = xmlText(item, 'description');
    const image = (html.match(/<img[^>]+src="([^"]+)"/) || item.match(/<media:(?:content|thumbnail)[^>]+url="([^"]+)"/) || [])[1] || '';
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return { url: xmlText(item, 'link'), title: xmlText(item, 'title'), date: xmlText(item, 'pubDate'), image, text };
  }).filter((a) => a.url && a.title && a.image && !isKnown(a.url)).map((a) => clean({
    id: uniqueId(slug(`as-${a.title}`), taken),
    updated: dayOf(a.date),
    title: a.title,
    summary: a.text.slice(0, 280),
    // ArtStation serves each cover in several sizes inside the same path.
    image: a.image.replace(/\/(smaller_square|small_square|small|medium|micro_square)\//, '/large/'),
    thumb: a.image.replace(/\/(smaller_square|small_square|small|large|micro_square)\//, '/medium/'),
    tags: [],
    links: [{ kind: 'artstation', label: 'See it on ArtStation', url: a.url }],
    auto: 'artstation'
  }));
}

function clean(entry) {
  return Object.fromEntries(Object.entries(entry).filter(([, value]) => value !== undefined && value !== ''));
}

// A failing source keeps its previous entries instead of wiping them.
function previous() {
  if (!fs.existsSync(outFile)) return { projects: [], audio: [], art: [] };
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(outFile, 'utf8'), sandbox);
  return sandbox.window.AUTO_FEED || { projects: [], audio: [], art: [] };
}

(async () => {
  const old = previous();
  const taken = new Set(knownIds);
  const results = {};
  let failed = 0;
  const keep = (name, list) => (old[list] || []).filter((item) => item.auto === name && !isKnown(...(item.links || []).map((l) => l.url)));
  for (const [name, run, list] of [
    ['github', githubProjects, 'projects'],
    ['itch', itchProjects, 'projects'],
    ['soundcloud', soundcloudAudio, 'audio'],
    ['artstation', artstationArt, 'art']
  ]) {
    try {
      const found = await run(taken);
      if (found === null) {
        results[name] = keep(name, list);
        console.log(`${name}: skipped (no ITCH_API_KEY); kept ${results[name].length} previous`);
        continue;
      }
      results[name] = found;
      console.log(`${name}: ${found.length} new`);
    } catch (error) {
      failed++;
      if (name === 'github') results.githubFailed = true;
      results[name] = keep(name, list);
      console.warn(`${name}: failed (${error.message}); kept ${results[name].length} previous`);
    }
  }
  const githubFailed = results.githubFailed;
  repoMedia.finish({
    cleanUp: !githubFailed,
    handWritten: ['data/projects.js', 'data/project-media.js'].map((file) => fs.readFileSync(path.join(root, file), 'utf8')).join('')
  });
  const feed = {
    // Galleries of hand-written projects, by project id (github.gallery in tools/feeds.json).
    media: githubFailed ? old.media || {} : galleries,
    projects: [...results.github, ...results.itch],
    audio: results.soundcloud,
    art: results.artstation
  };
  const body = `/*
 * Generated by tools/sync-feeds.js (npm run sync). Do not edit by hand:
 * to change a card, copy it into data/projects.js, data/audio.js or art/index.html
 * (that copy wins; for art add data-link="<ArtStation URL>" to its <li>),
 * and to hide one, add its URL to "ignore" in tools/feeds.json.
 */
window.AUTO_FEED = ${JSON.stringify(feed, null, 4)};
`;
  const before = fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8') : '';
  if (before !== body) fs.writeFileSync(outFile, body);
  console.log(before === body ? 'data/auto.js unchanged.' : `data/auto.js updated: ${feed.projects.length} projects, ${feed.audio.length} audio, ${feed.art.length} art.`);
  if (failed === 4) process.exit(1);
})();
