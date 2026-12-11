'use strict';
// Genera dist/site (lo que publica Pages) con la versión sellada.
const fs = require('node:fs');
const path = require('node:path');
const { info, sealIndex, sealSw } = require('./version');

const root = path.join(__dirname, '..');
const out = path.join(root, 'dist', 'site');
const FILES = ['index.html', 'manifest.webmanifest', 'sw.js'];
const DIRS = ['icons', 'fonts'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const v = info();
for (const f of FILES) {
  let txt = fs.readFileSync(path.join(root, f), 'utf8');
  if (f === 'index.html') txt = sealIndex(txt, v);
  if (f === 'sw.js') txt = sealSw(txt, v);
  fs.writeFileSync(path.join(out, f), txt);
}
for (const d of DIRS) fs.cpSync(path.join(root, d), path.join(out, d), { recursive: true });
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log(`dist/site listo: v${v.version} · build ${v.build} · ${v.date}`);
