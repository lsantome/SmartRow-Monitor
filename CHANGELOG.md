# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); versiones según [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

## [0.6.0] - 2026-12-11
### Añadido
- Interfaz nueva con cinco pantallas (Conexión, Remando, Gráfica, Entrenos, Resumen), tema claro/oscuro y banda de FC.
- Motor de entrenos por tiempo/distancia (constantes y variables) con aviso sonoro y vibración al cambiar de paso.
- PWA instalable: manifest, service worker (sin `skipWaiting`), iconos y fuentes autoalojadas; funciona sin conexión.
- Sellado de versión (`APP_VERSION`/`APP_BUILD`) y workflow de GitHub Pages con tests.
- Pruebas: motor, repetición de una captura real del handle y comprobaciones de la PWA.
### Corregido
- La distancia ocupaba dos líneas en las pantallas de remo: el campo admite ahora hasta 5 dígitos en una línea.
- Incrementos duplicados del contador de palas (<400 ms) ya no distorsionan las palas/min.

[Sin publicar]: https://github.com/lsantome/SmartRow-Monitor/compare/v0.6.0...HEAD
[0.6.0]: https://github.com/lsantome/SmartRow-Monitor/releases/tag/v0.6.0
