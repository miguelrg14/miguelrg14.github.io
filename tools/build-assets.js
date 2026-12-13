// Minifies the shipped CSS/JS without touching the readable sources.
// The HTML keeps version query strings, so file:// caching still works.
// Usage: npm run build
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const pages = [
  'index.html', 'games/index.html', 'code/index.html', 'art/index.html',
  'music/index.html', 'contact/index.html', 'share/index.html', '404.html'
];
const assets = [
  'css/style.css',
  'js/main.js',
  'js/case.js',
  'js/share.js',
  'js/router.js',
  'js/pages.js',
  'data/audio.js',
  'data/auto.js',
  'data/project-media.js',
  'data/projects.js',
  'data/thumbs.js'
];
// Bundled sources are not shipped on their own, but a change must still
// trigger the version warning on the next build.
const watched = [
  ...assets,
  ...cssPartsList(),
  'js/state/filters.js',
  'js/ui/cards.js',
  'js/ui/filters.js',
  'js/ui/filter-groups.js',
  'js/ui/filter-menu.js',
  'js/ui/filter-summary.js',
  'js/ui/group-heads.js',
  'js/ui/panel-tools.js',
  'js/ui/site-search.js',
  'js/ui/theme.js',
  'js/ui/clipboard.js',
  'js/ui/contact.js',
  'js/ui/hero-reel.js',
  'js/ui/category-bar.js',
  'js/ui/card-glow.js',
  'js/ui/stats.js',
  'js/ui/play-stage.js',
  'js/ui/nav-menu.js',
  'js/ui/qr.js',
  'js/ui/share-card.js',
  'js/ui/share-loader.js',
  'js/data/auto-feed.js',
  'js/config.js'
];
function cssPartsList() {
  return fs.readFileSync(path.join(root, 'css/style.css'), 'utf8')
    .match(/@import\s+"[^"]+";/g)
    .map((line) => path.join('css', line.match(/"([^"]+)"/)[1]).replace(/\\/g, '/'));
}
const stateFile = path.join(__dirname, '.build-state.json');
const versionPattern = /202\d{5}b\d+/g;
const digest = (file) => crypto.createHash('sha256')
  .update(fs.readFileSync(path.join(root, file)))
  .digest('hex');

// pages.js is generated from the HTML, so build it before minifying anything.
execFileSync(process.execPath, [path.join(__dirname, 'build-thumbs.js')], { stdio: 'inherit' });
execFileSync(process.execPath, [path.join(__dirname, 'build-pages.js')], {
  cwd: root,
  stdio: 'inherit'
});

// style.css only lists the files in css/src, in cascade order. Join them here
// (their url()s are written relative to css/, where the result lives) and
// minify the whole sheet in one go.
const cssParts = (file) => fs.readFileSync(path.join(root, file), 'utf8')
  .match(/@import\s+"[^"]+";/g)
  .map((line) => path.join('css', line.match(/"([^"]+)"/)[1]).replace(/\\/g, '/'));

for (const asset of assets) {
  const source = path.join(root, asset);
  const output = source.replace(/(\.[^.]+)$/, '.min$1');
  if (asset === 'css/style.css') {
    const css = cssParts(asset).map((file) => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
    const minified = execFileSync('npx', ['--yes', 'esbuild', '--loader=css', '--minify', '--target=es2020'], {
      cwd: root,
      input: css,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['pipe', 'pipe', 'inherit'],
      shell: true
    });
    fs.writeFileSync(output, minified);
    continue;
  }
  // main.js (and case.js for the project pages) import the shared UI modules.
  // Bundle them into one classic script so file:// keeps working without type="module".
  const bundles = ['js/main.js', 'js/case.js', 'js/share.js'].includes(asset) ? ['--bundle', '--format=iife'] : [];
  execFileSync('npx', ['--yes', 'esbuild', source, ...bundles, '--minify', '--target=es2020', `--outfile=${output}`], {
    cwd: root,
    stdio: 'inherit',
    shell: true
  });
}

const rename = (html) => html
  .replace(/style(?:\.min)?\.css/g, 'style.min.css')
  .replace(/router(?:\.min)?\.js/g, 'router.min.js')
  .replace(/pages(?:\.min)?\.js/g, 'pages.min.js')
  .replace(/(audio|project-media|projects|thumbs)(?:\.min)?\.js/g, '$1.min.js');

for (const file of pages) {
  const target = path.join(root, file);
  const html = fs.readFileSync(target, 'utf8');
  const next = rename(html);
  if (next !== html) fs.writeFileSync(target, next);
}
console.log('Minified assets are linked from every page.');

execFileSync(process.execPath, [path.join(__dirname, 'build-share-pages.js')], {
  cwd: root,
  stdio: 'inherit'
});

execFileSync(process.execPath, [path.join(__dirname, 'build-sitemap.js')], {
  cwd: root,
  stdio: 'inherit'
});

// Cache busting still depends on the version in the HTML. Remember what was
// built and warn if sources change without a new ?v=; npm run bump does both.
const versions = new Set();
const hashes = {};
for (const file of pages) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  for (const match of html.match(versionPattern) || []) versions.add(match);
  hashes[file] = crypto.createHash('sha256').update(html).digest('hex');
}
for (const file of watched) hashes[file] = digest(file);
const version = versions.size === 1 ? [...versions][0] : 'mixed';
let previous = null;
try { previous = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch { /* first build */ }
if (previous && previous.version === version) {
  const changed = Object.keys(hashes).filter((file) => previous.hashes?.[file] !== hashes[file]);
  if (changed.length) {
    console.warn(`Warning: sources changed without bumping ${version}: ${changed.join(', ')}`);
    console.warn('Run npm run bump so browsers do not keep the old assets.');
  }
}
fs.writeFileSync(stateFile, `${JSON.stringify({ version, hashes }, null, 2)}\n`);
