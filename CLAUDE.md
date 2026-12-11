# CLAUDE.md — RemoErg

PWA de un solo `index.html` que monitoriza un SmartRow Power Handle por Web Bluetooth (FTMS). Sin dependencias ni compilación; solo `node` para tests y sellado de versión.

## Comandos
- `npm test` — pruebas (motor, captura real, PWA).
- `npm run build:pwa` — genera `dist/site` con la versión sellada.

## Estructura
`index.html` (app completa), `sw.js`, `manifest.webmanifest`, `icons/`, `fonts/`, `scripts/` (`version.js`, `build-pwa.js`), `tests/` (+ `fixtures/` con una captura real), `docs/PROTOCOLO.md`, `.github/workflows/pages.yml`.
Dentro de `index.html`: bloque `PARSERS_START…PARSERS_END` (parsers FTMS verificados con bytes reales; no tocar sin repetir `tests/replay.test.js`), motor puro (`expandConstant`, `makeRunner`, `makeAcc`…) y la app (estado `S`, BLE, render, gráfica).

## Reglas
- Responder y commitear en español; commits atómicos `tipo: resumen`.
- Nunca subir claves, keystores ni secretos. No subir la MAC del dispositivo ni volcados de Bluetooth del móvil (bugreports/btsnoop).
- No empujar a `main` directamente: rama + PR (main despliega Pages). No reescribir historia.
- No renombrar el repo ni cambiar el `id` del manifest (`remoerg-ftms`) ni el prefijo de storage `remoerg:` / de caché `remoerg-`.
- El service worker no usa `skipWaiting` a propósito.
- **Nunca enviar el opcode `01` (reset) del Control Point sin confirmación explícita del usuario en ese momento.** No sondear el handle a ciegas.
- Rutas siempre relativas (la app se sirve bajo `/SmartRow-Monitor/`). Sin recursos externos (CDN, Google Fonts).
- No afirmar como verificado nada que no se haya ejecutado; Web Bluetooth con el handle real solo se prueba en Chrome Android.

## Subir de versión
1. Cambiar `version` en `package.json` (y `package-lock.json`).
2. Añadir la entrada en `CHANGELOG.md`.
3. `npm test && npm run build:pwa`.
4. PR → merge a `main` → tag `vX.Y.Z` (igual que `package.json`).
