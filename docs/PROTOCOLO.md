# Protocolo del SmartRow Power Handle (FTMS) — notas verificadas

Dispositivo: **SmartRow Power Handle**, firmware `SR-HANDLE V8.05`, anunciado como `SmartRowFTMS 01` (servicio 0x1826, tipo Rower). «Dual Bluetooth»: un canal FTMS abierto para otras apps y otro propietario (servicio 0x1234) para la app SmartRow. Un solo central por canal. El emisor BT se apaga por inactividad (hay un botón para reactivarlo).

Fuentes: nRF Connect (3 nov 2026); capturas BLE con `bleak` desde portátil (10 dic 2026: 300 s con la app SmartRow grabando y 300 s sin ella); exportación de la app SmartRow como referencia. La dirección MAC del dispositivo no se incluye en el repo.

## GATT (FTMS)
0x1826: 0x2ACC (Feature, read), 0x2AD1 (Rower Data, notify), 0x2AD2 (Indoor Bike Data, notify), 0x2AD9 (Control Point, write + indicate). Sin 0x2ADA ni 0x2AD3. Feature = `2C 48 00 00 00 00 00 00` (distancia total, inclinación, ritmo, MET, potencia); Target Setting Features = ninguna.

## Rower Data (0x2AD1) — 15 bytes, flags 0x046C, little-endian
| byte | campo | nota |
|---|---|---|
| 0-1 | flags | 0x046C |
| 2 | palas/min ×2 (u8) | truncado a entero |
| 3-4 | nº de palas (u16) | contador acumulativo |
| 5-7 | distancia (u24, m) | contador acumulativo |
| 8-9 | ritmo (u16, s/500 m) | = «Actual split» de la app SmartRow |
| 10-11 | potencia instantánea (s16, W) | por pala |
| 12-13 | potencia media (s16, W) | redondeada |
| 14 | «MET» | **no es MET**; no usar (ver abajo) |

No hay campo de tiempo ni marca de tiempo por pala: el tiempo es el de llegada del paquete (≈10 Hz, resolución ≈0,1 s). No hay frecuencia cardiaca en este paquete (se usa una banda externa, servicio 0x180D).

Indoor Bike Data (0x2AD2) contiene la misma información (velocidad u16 0,01 km/h, cadencia, potencia); la velocidad da el ritmo con más resolución, pero la app no la usa.

## Comportamiento observado
- **Notificaciones** a ≈9,9 Hz (hueco máx. 0,19 s); el 79-86 % repite el paquete anterior.
- **Contadores acumulativos**: a veces empiezan a 0 al conectar, a veces no → la app mide siempre **por diferencias** y tolera contadores que bajan (reset).
- **Detección de pala** = incremento del contador de palas. El byte final no sirve (vale 0x64 en ≈1-2 s tras casi toda pala).
- **Primera pala tras reposo: valores inválidos** (spm/ritmo/potencia falsos, p. ej. 50 W). Se descarta.
- **Incremento duplicado**: en una sesión el contador subió dos veces con 90 ms de diferencia (imposible como remo). La app ignora incrementos <400 ms tras el anterior para el cálculo de palas/min; no modifica el contador del ergómetro. Hipótesis sin confirmar: una pala física contada dos veces.
- **Parada**: tras la última pala la distancia sigue subiendo ≈6 s (inercia del volante) y a los ≈6,0 s palas/min, ritmo y potencia pasan a 0. El estado final se retiene.
- **Reset**: en la captura con la app SmartRow, los contadores se pusieron a 0 al cerrar la sesión de la app (≈62 s tras la última pala); sin app no hubo reset en 135 s. Probable: lo provoca la app, no el handle.
- Ritmo y potencia: P ≈ 2,8/(ritmo/500)³ en casi todas las palas (±20 %), con atípicas.
- La curva de fuerza (25 puntos por pala), fuerza máx., trabajo, etc. **no** salen por FTMS; solo existen en la exportación de la app SmartRow tras la sesión.

## Control Point (0x2AD9) — prueba del 10 dic 2026
Con el handle despierto y la app SmartRow cerrada:
| Comando | Resultado |
|---|---|
| `00` Request Control | Indicación `80 00 01` (éxito) en 27 ms |
| `0C F4 01 00` objetivo de distancia | Escritura aceptada, **sin indicación** |
| `0D 2C 01` objetivo de tiempo | Escritura aceptada, **sin indicación** |

El handle ignora `0C`/`0D` en silencio (no responde «no soportado»). Sin efecto observable. **No se envió `01` (reset)**: efecto desconocido; no enviarlo sin confirmación explícita del usuario en ese momento. Consecuencia: los objetivos de pieza los gestiona la app.

## Canal propietario (0x1234)
El handshake documentado para la polea antigua (V3.10) no sirve con V8.05: la unidad hace eco y responde `SR-HANDLE V8.05`, pero no emite registros. No se sondeó más. **Decisión: la curva de fuerza en vivo queda descartada.** (Referencia solo para V3.10: repo `madooroy/SmartRowBridge`, GPL-3.0.)

## Decisiones de diseño derivadas
1. Distancia/palas de sesión por diferencias entre paquetes; reset si un contador baja.
2. «Remando» (tiempo/ritmo) solo mientras hay palas recientes: límite máx(4,5 s; 1,6 × último intervalo).
3. Palas/min grande = mediana de los últimos 3 intervalos entre palas (si no hay, el byte del dispositivo).
4. Entrenos por tiempo/distancia: lógica en la app (el handle no acepta objetivos).
5. Se registra el hex crudo con marca de tiempo de cada notificación (exportable).

## Estado de la verificación
Verificado con scripts sobre capturas reales (`tests/fixtures/`) y simulador. **Pendiente de probar en el handle real con Chrome Android**: conexión/reconexión, primera pala, parada, bloqueo de pantalla, vibración/sonido y Web Bluetooth dentro de la PWA instalada.
