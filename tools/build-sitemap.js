// Writes sitemap.xml with each page's real last change: the newest git commit
// that touched the page or the data it shows, or today if those files have
// uncommitted edits. Run by npm run build.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const site = 'https://miguelrg14.github.io/';
const pages = [
  ['', ['index.html', 'data/projects.js', 'data/audio.js', 'data/auto.js']],
  ['games/', ['games/index.html', 'data/projects.js', 'data/project-media.js', 'data/auto.js']],
  ['code/', ['code/index.html', 'data/projects.js', 'data/project-media.js', 'data/auto.js']],
  ['art/', ['art/index.html', 'data/auto.js']],
  ['music/', ['music/index.html', 'data/audio.js', 'data/auto.js']],
  ['contact/', ['contact/index.html']],
  ['share/', ['share/index.html']]
];

const git = (args) => {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};
const today = new Date().toISOString().slice(0, 10);

const lastChange = (files) => {
  const existing = files.filter((file) => fs.existsSync(path.join(root, file)));
  if (git(['status', '--porcelain', '--', ...existing])) return today;
  return git(['log', '-1', '--format=%cs', '--', ...existing]) || today;
};

// Project case studies (p/<id>/) for games and code; art and audio ones are noindex.
const vm = require('vm');
const sandbox = { window: {} };
for (const file of ['data/projects.js', 'data/auto.js']) {
  const full = path.join(root, file);
  if (fs.existsSync(full)) vm.runInNewContext(fs.readFileSync(full, 'utf8'), sandbox);
}
const projectIds = [...(sandbox.window.PROJECTS || []), ...((sandbox.window.AUTO_FEED || {}).projects || [])]
  .map((p) => p.id).filter((id, i, all) => id && all.indexOf(id) === i && fs.existsSync(path.join(root, 'p', id, 'index.html')));
for (const id of projectIds) pages.push([`p/${id}/`, ['data/projects.js', 'data/project-media.js', 'data/auto.js']]);

const urls = pages.map(([loc, files]) =>
  `  <url><loc>${site}${loc}</loc><lastmod>${lastChange(files)}</lastmod></url>`);
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(root, 'sitemap.xml'), xml);
console.log('sitemap.xml updated.');
