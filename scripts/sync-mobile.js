// Copies the web game into ./www for the Capacitor Android build.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const www = path.join(root, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www, { recursive: true });
for (const f of ['index.html', 'manifest.json']) if (fs.existsSync(path.join(root, f))) fs.copyFileSync(path.join(root, f), path.join(www, f));
for (const dir of ['src', 'data', 'levels', 'vendor', 'assets', 'icons']) {
  const src = path.join(root, dir);
  if (fs.existsSync(src)) fs.cpSync(src, path.join(www, dir), { recursive: true, filter: (p) => !p.includes(`${path.sep}assets${path.sep}ref`) });
}
console.log('Copied web game into ./www');
