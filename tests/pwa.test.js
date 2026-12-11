'use strict';
// Pruebas mínimas del estándar de repos: sintaxis, manifest, SW, referencias externas, prefijo de storage, versión.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { inlineScript, readRoot, root } = require('./helpers/load-app');

const html = readRoot('index.html');
const sw = readRoot('sw.js');
const manifest = JSON.parse(readRoot('manifest.webmanifest'));
const pkg = JSON.parse(readRoot('package.json'));

test('sintaxis del script inline de index.html y de sw.js', () => {
  assert.doesNotThrow(() => new vm.Script(inlineScript(html), { filename: 'index.html' }));
  assert.doesNotThrow(() => new vm.Script(sw, { filename: 'sw.js' }));
});

test('manifest: campos obligatorios, id estable e iconos existentes', () => {
  for (const k of ['name', 'short_name', 'id', 'start_url', 'scope', 'display', 'icons']) assert.ok(manifest[k], 'falta ' + k);
  assert.equal(manifest.id, 'remoerg-ftms', 'el id no debe cambiar (rompe la instalación)');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.some(i => i.sizes === '192x192'));
  assert.ok(manifest.icons.some(i => i.sizes === '512x512'));
  assert.ok(manifest.icons.some(i => /maskable/.test(i.purpose || '')));
  for (const i of manifest.icons) assert.ok(fs.existsSync(path.join(root, i.src)), 'no existe ' + i.src);
});

test('service worker: caché con prefijo propio, solo borra las suyas y sin skipWaiting', () => {
  assert.match(sw, /const CACHE\s*=\s*'remoerg-'/);
  assert.match(sw, /startsWith\('remoerg-'\)\s*&&\s*k\s*!==\s*CACHE/, 'solo borra cachés remoerg- distintas de la actual');
  assert.match(sw, /startsWith\('remoerg-'\)/, 'debe borrar solo cachés con su prefijo');
  assert.doesNotMatch(sw, /skipWaiting\s*\(/, 'la versión nueva debe esperar a reabrir la app');
  const assets = sw.match(/ASSETS\s*=\s*\[([\s\S]*?)\]/)[1].match(/["']([^"']+)["']/g).map(s => s.slice(1, -1));
  for (const a of assets) {
    if (a === './') continue;
    assert.ok(fs.existsSync(path.join(root, a)), 'ASSETS apunta a un fichero que no existe: ' + a);
  }
});

test('sin referencias externas (CDN, fuentes de Google…)', () => {
  const refs = [...html.matchAll(/(?:src|href)\s*=\s*"(https?:)?\/\/[^"]+"/g)].map(m => m[0]);
  assert.deepEqual(refs, [], 'referencias externas en index.html');
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic|cdn\./i);
  assert.doesNotMatch(html, /url\(\s*['"]?https?:/i);
});

test('localStorage: todo el acceso pasa por LS con prefijo remoerg:', () => {
  assert.match(html, /const LS='remoerg:';/);
  const uses = [...html.matchAll(/localStorage\.(?:get|set|remove)Item\(\s*([^,)]+)/g)].map(m => m[1].trim());
  assert.ok(uses.length > 0);
  for (const k of uses) assert.match(k, /^LS\s*\+/, 'acceso a storage sin prefijo: ' + k);
  assert.doesNotMatch(html, /localStorage\.clear\(|sessionStorage|indexedDB/, 'no se debe limpiar ni usar otros almacenes');
});

test('versión: package.json es semver y los ficheros fuente están en modo desarrollo', () => {
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/);
  assert.match(html, /const APP_VERSION='dev',APP_BUILD='dev',APP_DATE='';/, 'index.html fuente debe llevar el marcador dev (lo sella build:pwa)');
  assert.match(sw, /const APP_VERSION='dev',APP_BUILD='dev';/);
});

test('build:pwa sella versión y dist/site es autónomo', () => {
  const { execFileSync } = require('node:child_process');
  execFileSync(process.execPath, [path.join(root, 'scripts', 'build-pwa.js')], { stdio: 'pipe' });
  const out = path.join(root, 'dist', 'site');
  const idx = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  const sww = fs.readFileSync(path.join(out, 'sw.js'), 'utf8');
  assert.match(idx, new RegExp(`const APP_VERSION='${pkg.version.replace(/\./g, '\\.')}',APP_BUILD='[^']+',APP_DATE='\\d{4}-\\d{2}-\\d{2}';`));
  assert.match(sww, new RegExp(`const APP_VERSION='${pkg.version.replace(/\./g, '\\.')}',APP_BUILD='[^']+';`));
  for (const f of ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'fonts/barlow-condensed-700.woff2', 'fonts/inter-var.woff2', '.nojekyll'])
    assert.ok(fs.existsSync(path.join(out, f)), 'falta en dist/site: ' + f);
  assert.doesNotThrow(() => new vm.Script(sww));
});
