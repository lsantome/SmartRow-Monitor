'use strict';
// Sellado de versión (fuente única: package.json → version). Lo comparte build:pwa.
const { execSync } = require('node:child_process');
const path = require('node:path');
const pkg = require(path.join(__dirname, '..', 'package.json'));

function gitHash() {
  try { return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || 'nogit'; }
  catch (e) { return 'nogit'; }
}
function info(now) {
  const d = (now || new Date()).toISOString().slice(0, 10);
  return { version: pkg.version, build: gitHash(), date: d };
}
// index.html: const APP_VERSION='dev',APP_BUILD='dev',APP_DATE='';
function sealIndex(html, v) {
  const re = /const APP_VERSION='[^']*',APP_BUILD='[^']*',APP_DATE='[^']*';/;
  if (!re.test(html)) throw new Error('index.html: no se encuentra la línea APP_VERSION');
  return html.replace(re, `const APP_VERSION='${v.version}',APP_BUILD='${v.build}',APP_DATE='${v.date}';`);
}
// sw.js: const APP_VERSION='dev',APP_BUILD='dev';
function sealSw(js, v) {
  const re = /const APP_VERSION='[^']*',APP_BUILD='[^']*';/;
  if (!re.test(js)) throw new Error('sw.js: no se encuentra la línea APP_VERSION');
  return js.replace(re, `const APP_VERSION='${v.version}',APP_BUILD='${v.build}';`);
}
module.exports = { info, sealIndex, sealSw };
