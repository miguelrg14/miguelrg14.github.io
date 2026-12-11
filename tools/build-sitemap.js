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

const urls = pages.map(([loc, files]) =>
  `  <url><loc>${site}${loc}</loc><lastmod>${lastChange(files)}</lastmod></url>`);
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(root, 'sitemap.xml'), xml);
console.log('sitemap.xml updated.');
