// Bumps the cache-busting version in every HTML file, then rebuilds js/pages.js.
// Usage: npm run bump
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const files = [
  'index.html',
  'games/index.html',
  'code/index.html',
  'art/index.html',
  'music/index.html',
  'contact/index.html',
  'share/index.html',
  '404.html'
];
const pattern = /202\d{5}b\d+/g;

const versions = new Set();
for (const file of files) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  for (const match of html.match(pattern) || []) versions.add(match);
}
if (versions.size !== 1) {
  throw new Error(`Expected one version across all pages, found: ${[...versions].join(', ') || 'none'}`);
}
const current = [...versions][0];
const next = current.replace(/b(\d+)$/, (_, number) => `b${Number(number) + 1}`);
if (next === current) throw new Error(`Could not bump version: ${current}`);

for (const file of files) {
  const target = path.join(root, file);
  const html = fs.readFileSync(target, 'utf8');
  if (!html.includes(current)) throw new Error(`${file} is missing ${current}`);
  fs.writeFileSync(target, html.replaceAll(current, next));
}

execFileSync(process.execPath, [path.join(__dirname, 'build-assets.js')], {
  cwd: root,
  stdio: 'inherit'
});
console.log(`Version ${current} → ${next}`);
