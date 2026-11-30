// Syntax-check every readable JS source, not just the two biggest files.
// Usage: npm run check
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const directories = ['js', 'js/state', 'js/ui', 'data', 'tools'];
let count = 0;

for (const directory of directories) {
  const folder = path.join(root, directory);
  for (const name of fs.readdirSync(folder).sort()) {
    if (!name.endsWith('.js')) continue;
    const source = fs.readFileSync(path.join(folder, name), 'utf8');
    // Source files use ES imports; esbuild bundles them into a classic script.
    execFileSync(process.execPath, ['--input-type=module', '--check'], {
      cwd: root,
      input: source,
      stdio: ['pipe', 'inherit', 'inherit']
    });
    count++;
  }
}

console.log(`Checked ${count} JavaScript files.`);
