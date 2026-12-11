# RemoErg

Monitor de ergómetro de remo para el **SmartRow Power Handle** por Bluetooth (FTMS), pensado para Chrome en Android. PWA instalable, sin servidor ni cuentas: todo se queda en tu móvil.

- **URL (GitHub Pages):** https://lsantome.github.io/SmartRow-Monitor/ *(disponible cuando Pages esté activado, ver «Publicación»)*
- Repositorio: `lsantome/SmartRow-Monitor`

## Qué hace
- **Conexión** al handle (`SmartRowFTMS 01`) y, opcionalmente, a una banda de frecuencia cardiaca (servicio 0x180D). Hay un **simulador** para probar sin hardware.
- **Remando**: palas/min, ritmo /500 m, potencia, distancia, tiempo y FC en tiempo real.
- **Gráfica** de ritmo, potencia, palas/min y FC con ventana configurable.
- **Entrenos** por tiempo o distancia (constantes o variables, con calentamiento, descansos e intervalos); guarda tus entrenos en el móvil.
- **Resumen** de la sesión y exportación de datos (CSV procesado y hex crudo con marca de tiempo).
- Tema claro/oscuro.

## Instalar
1. Abre la URL en **Chrome para Android** (Web Bluetooth requiere HTTPS).
2. Menú ⋮ → *Instalar aplicación* / *Añadir a pantalla de inicio*.
3. Enciende el handle (botón de reactivación del Bluetooth si se había dormido) y pulsa *Conectar*.

Una versión nueva espera a que cierres y vuelvas a abrir la app (para no cambiar el código a mitad de un entreno); un aviso te lo indica.

## Desarrollo
Requisitos: Node ≥ 22. No hay dependencias.

```bash
npm test             # pruebas (motor, captura real, PWA)
npm run build:pwa    # genera dist/site con la versión sellada
npx http-server dist/site   # (opcional) servir en local; Web Bluetooth necesita https o localhost
```

La app es **un solo `index.html`** (HTML + CSS + JS), más `sw.js`, `manifest.webmanifest`, `icons/` y `fonts/`. No hay paso de compilación más que el sellado de versión.

## Publicación y versiones
- `main` se despliega solo en GitHub Pages (workflow `pages.yml`: tests → build → deploy).
- Activar Pages (una sola vez, manual): *Settings → Pages → Source = GitHub Actions*.
- Versión: fuente única `package.json`. `build:pwa` la sella en `index.html` y `sw.js` (visible al pie de la pantalla de conexión como `v0.6.0 · build abc1234 · fecha`; en el repo fuente aparece «desarrollo»). Tag `vX.Y.Z` = versión de `package.json`.
- Historial en [CHANGELOG.md](CHANGELOG.md).

## Datos y privacidad
Sin servidor ni telemetría. Se guardan en `localStorage` (claves `remoerg:*`: tema, FC máx., entrenos). Las exportaciones las descargas tú. Nada sale del dispositivo salvo que lo compartas.

## Documentación
- [docs/PROTOCOLO.md](docs/PROTOCOLO.md): protocolo FTMS del handle, comportamiento observado y decisiones.

## Licencia
MIT (ver [LICENSE](LICENSE)). Fuentes Barlow Condensed e Inter bajo licencia OFL (ver `fonts/LICENSE-*.txt`).
