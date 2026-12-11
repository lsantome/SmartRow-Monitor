'use strict';
// Reproduce una captura real del SmartRow Power Handle (10 dic 2026, 19:50 UTC) por los parsers de la app.
// Referencia independiente (script de análisis sobre el CSV crudo): 313 m, 32 incrementos de contador,
// 1 incremento duplicado (<400 ms), hueco máximo entre notificaciones 181 ms.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp } = require('./helpers/load-app');

const csv = fs.readFileSync(path.join(__dirname, 'fixtures', 'capture-2026-12-10-1950-rower.csv'), 'utf8')
  .trim().split('\n').slice(1).map(l => {
    const c = l.split(',');
    return { ms: +c[1], hex: c.slice(3).join(',').replace(/"/g, '').trim() };
  });

test('captura real: contadores, palas y duplicado', () => {
  const app = loadApp();
  const { parseRowerData, makeCounters } = app.ev('({parseRowerData,makeCounters})');
  const cnt = makeCounters();
  let prev = null, lastStroke = null, dup = 0, strokes = 0, maxGap = 0, lastMs = null;
  for (const r of csv) {
    const b = Uint8Array.from(r.hex.split(/\s+/).map(h => parseInt(h, 16)));
    const x = parseRowerData(new DataView(b.buffer));
    const reset = cnt.update(x.distance, x.strokes);
    if (!reset && prev != null && x.strokes > prev) {
      if (lastStroke != null && r.ms - lastStroke < 400) dup++;
      else { strokes++; lastStroke = r.ms; }
    }
    prev = x.strokes;
    if (lastMs != null) maxGap = Math.max(maxGap, r.ms - lastMs);
    lastMs = r.ms;
  }
  assert.equal(csv.length, 1353, 'paquetes');
  assert.equal(cnt.dist, 313, 'distancia de sesión (m)');
  assert.equal(dup, 1, 'incrementos duplicados descartados');
  assert.equal(strokes, 31, 'palas válidas (32 incrementos − 1 duplicado)');
  assert.ok(maxGap <= 200, 'hueco máximo ' + maxGap + ' ms');
});
