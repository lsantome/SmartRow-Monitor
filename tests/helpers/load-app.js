'use strict';
// Carga el script inline de index.html en un contexto de Node con un DOM de pega, para probar la lógica sin navegador.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', '..');
const readRoot = f => fs.readFileSync(path.join(root, f), 'utf8');

function inlineScript(html) {
  const m = html.match(/<script>([\s\S]*)<\/script>\s*<\/body>/);
  if (!m) throw new Error('No se encuentra el script inline de index.html');
  return m[1];
}
function dummy() {
  const store = {};
  return new Proxy(function () {}, {
    get(t, p) {
      if (p in store) return store[p];
      if (p === Symbol.toPrimitive) return () => '';
      if (p === 'then') return undefined;
      if (p === 'length') return 0;
      const d = dummy(); store[p] = d; return d;
    },
    set(t, p, v) { store[p] = v; return true; },
    apply() { return dummy(); }
  });
}
function loadApp() {
  const ctx = { __t: 1_000_000, ls: new Map() };
  const RealDate = Date;
  class FakeDate extends RealDate { static now() { return ctx.__t; } }
  const els = new Map();
  const doc = {
    querySelector: s => { if (!els.has(s)) els.set(s, dummy()); return els.get(s); },
    querySelectorAll: () => [],
    addEventListener() {}, createElement: () => dummy(), body: dummy(), documentElement: dummy(),
    visibilityState: 'visible'
  };
  Object.assign(ctx, {
    document: doc, Date: FakeDate, console,
    localStorage: { getItem: k => (ctx.ls.has(k) ? ctx.ls.get(k) : null), setItem: (k, v) => ctx.ls.set(k, String(v)), removeItem: k => ctx.ls.delete(k) },
    navigator: {}, history: { pushState() {}, replaceState() {} },
    matchMedia: () => ({ matches: false }),
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
    addEventListener() {}, confirm: () => false, URL, Blob, Uint8Array, DataView, ArrayBuffer
  });
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(inlineScript(readRoot('index.html')), ctx, { filename: 'index.html' });
  return { ctx, ev: code => vm.runInContext(code, ctx) };
}
module.exports = { loadApp, inlineScript, readRoot, root };
