# Bibliotecario · tarea #64 (borrador para el barrido, no decide)

123 capturas válidas y 1 inválida · 259 ítems · 15 fugas · gate 13 verdes y 4 rojos · 10 «otra_vuelta» · auditoría FALLA (CE1). Copia (`es_fabrica: false`): lo `factory` y `plataforma:*` va al buzón (`enviada`), sin RO ni skill. Evidencia = captura (sin `.json`):línea, en `aprendizajes/`.

| ítem (agrupado) | firma propuesta | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| Conteos fijos de rutas y avisos rompen pruebas viejas | spec/ruta-nueva-rompe-cuenta-fija-de-rutas, spec/entrada-nueva-rompe-cuenta-fija-de-catalogo, tests/conteo-* | alias de RO-99 (`tests/prueba-previa-fragil-ante-cambio-aditivo`) | ocurrencias y fuga; issue a código: check de conteos fijos | 06-aprobador-bloque5-vuelta1:32 · 06-aprobador-bloque6-vuelta1:54 |
| Cierre por inactividad, semilla o tope por IP nuevos rompen pruebas viejas (17 en 11 archivos) | spec/plazo-por-omision-rompe-pruebas-con-reloj, tests/reloj-salta-sesion-inactiva, tests/semilla-de-planes-y-pruebas-viejas | alias de `tests/reloj-simulado-vence-la-sesion` (bitácora) y `tests/sesion-vence-con-reloj-simulado` (enviada) | ampliar RO-99 (2.ª tarea, costo alto) | 06-aprobador-bloque2-vuelta1:30 · 06-aprobador-bloque6-vuelta1:31 |
| Tarea diaria probada el día del arranque halla el candado tomado | tests/diaria-candado-tomado-por-el-arranque | nueva (3 capturas, 3 firmas: unir) | bitácora | 06-aprobador-bloque4-vuelta1:30 · 02-probador-rojo-bloque4-vuelta2:22 |
| Texto o código copiado en núcleo y pantalla, o entre pantallas | metodo/constante-duplicada (unir ui/constante-duplicada-nucleo-pantalla, ui/texto-con-dos-fuentes, codigo/*) | alias de `reutilizacion/tipo-duplicado-sdk` (bitácora) | RO nueva (2.ª tarea, con fugas) | 06-aprobador-bloque2-vuelta2:30 · 05-revisor-codigo-bloque5-vuelta2:24 |
| Texto público o legal promete más de lo que hace el núcleo | texto-legal/promesa-que-el-nucleo-no-cumple | nueva | RO nueva (costo alto, 3 bloques) | 06-aprobador-bloque5-vuelta2:36 · 06-aprobador-bloque6-vuelta2:100 |
| Paso de acceso sin salida; cierre fuera del SessionProvider | ui/paso-con-token-sin-salida | nueva | bitácora | 06-aprobador-bloque3-vuelta1:31 · 05-revisor-ux-bloque2-vuelta2:27 |
| Toque bajo 44 px, contraste de aviso, textos partidos a 375 px | ui/select-toque-menor-44, ui/contraste-aviso-warning | nueva | bitácora; issue a código (altura de BotonAccion y Select) | 05-revisor-ui-bloque2-vuelta2:25 · 06-aprobador-bloque2-vuelta2:53 |
| Lectura nueva tumba el resumen; redirección OAuth muestra JSON | spec/campo-agregado-de-otra-fuente-sin-falla-aislada, api/redireccion-con-error-en-json | nueva | bitácora | 06-aprobador-bloque6-vuelta2:37 · 05-revisor-codigo-bloque3-vuelta1:25 |
| Evento de aviso nuevo sin rótulo | spec/evento-de-aviso-sin-rotulo-en-preferencias (unir ui/aviso-nuevo-sin-rotulo) | nueva | bitácora | 06-aprobador-bloque3-vuelta1:77 |
| Campo sin tope; JSON con sesión | api/ruta-publica-sin-tope-por-campo | alias de RO-110 (`api/texto-libre-sin-tope`) | ocurrencia; decidir si RO-110 cubre campo y sesión | 05-revisor-seguridad-bloque5-vuelta2:65 |
| RO-110 aún dice que la subida lee `formData()` sin tope | brain/ro-110-dato-vencido | alias de RO-110 | corregir texto de la RO (carril reglas) | 05-revisor-seguridad-bloque1-vuelta1:61 |
| CE1 en tanda: pruebas fuera de §4 y nadie edita §4 | factory/ce1-de-tanda-sin-dueno (unir spec/pruebas-viejas-*) | alias de `factory/probador-rojo-fuera-de-tabla-4`, `factory/ce1-pendiente-tras-descarte` (enviada) | solo ocurrencia | 08-auditor-ciego:35 · 06-aprobador-bloque5-vuelta3:49 |
| Respuestas cruzadas, numeración estable, diff vacío en tanda | spec/tanda-* | la mayoría alias de `spec/tanda-*` ya en el libro | ocurrencia; las nuevas al buzón | 01-redactor-spec-INT-1:50 · 01-redactor-spec-RF-46:50 |
| Redactor sin Bash · guardia bloquea grep · candado lee redirección | factory/redactor-sin-bash, factory/guardia-bloquea-patron-de-grep | alias de `factory/redactor-sin-bash-ni-edit`, `comandos/guardia-bloquea-grep-con-nombre-de-proveedor`, `factory/candado-redireccion-nombra-test` (enviada) | solo ocurrencia | 01-redactor-spec-RF-48:122 · 08-auditor-ciego:60 |
| Revisión omitida por gate rojo; método por vuelta | metodo/primera-revision-en-vuelta-dos | alias de `factory/revision-omitida-gate-rojo` (enviada) | solo ocurrencia | 05-revisor-seguridad-bloque6-vuelta2:114 |
| `riesgo.mjs` no marca next.config.ts ni middleware.ts | factory/riesgo-patron-raiz-monorepo | nueva | buzón | 07-revisor-riesgo:28 |
| `pnpm -r` corta en el primer paquete rojo; prompt dice mal el TZ | factory/gate-pnpm-r-corta-en-el-primer-paquete | nueva (el TZ solo está en `no_encontrado`) | buzón | 06-aprobador-bloque4-vuelta1:75 |
| Falla intermitente de test:hooks · `estado.mjs pedido` rechaza tanda | gate/falla-ajena-intermitente-test-hooks, tanda/pedido-a-mano | `tanda/pedido-integracion` es afín (captura) | buzón | 09-director:20 · 09-director:34 |
| Secreto nuevo sin nombrar en config ni Doppler | secretos/variable-nueva-sin-ficha | nueva | Duda para smorales-ia: cargar GOOGLE_CLIENT_SECRET y SENTRY_DSN | 07-revisor-riesgo:50 · 05-revisor-seguridad-bloque3-vuelta1:91 |
| jsdom sin ResizeObserver; global-error sin viewport | tests/jsdom-sin-resizeobserver-radix, next/global-error-sin-viewport | nuevas | buzón (plataforma) | 06-aprobador-bloque4-vuelta1:52 · 06-aprobador-bloque6-vuelta2:57 |
| Spec calla textos o reglas de RF-47, 49–52, 54–57 | spec/* (`decision_de_producto_pendiente`) | nuevas | un issue `decision-de-producto` agrupado, tras ver lo ya contestado | 01-redactor-spec-RF-51:63 · 01-redactor-spec-INT-1:110 |
| Resto: reglas aplicadas y lecciones bajas de una sola vez | sus firmas | ver al barrer | ocurrencia o cita; bitácora (1 entrada de la tarea) | todas las capturas |

**Capturas inválidas** (`recolectar-senales.mjs tarea 64`): `03-constructor-bloque6-vuelta3.json`, ítem 2, firma `plataforma:claude-code/candado-lee-redireccion-como-escritura` con forma inválida. El esquema estricto además marca resúmenes de más de 200 caracteres y `FA-`/`DF-` en `reglas_relacionadas` en varias que ese script da por válidas.

**`lecturas.no_encontrado` (31; candidatas a índice o tema y a batería ciega):**
- Cabeceras CSP/HSTS y cómo las combina Next (00-recepcion, seguridad b1v1); tipos con lectura IA y doble del proveedor (b1v2, b1v3).
- Huella de IP o correo, qué va en `console.error`, firma del token OIDC, tope de cuerpo y de campo (seguridad b2 a b5).
- Qué puede reexportar `client.ts` (b2v3, b5v3); nombres de colección (b6v2); dónde registrar un secreto nuevo (b3v1); ambiente de Sentry (RF-48).
- Qué paso del gate usa TZ=UTC (probador-gate, 3 veces); qué hace el auditor si un hook bloquea su medición (08-auditor-ciego).
- Fotos del robot capturas: no hay ninguna en la tarea (revisor-ui, 5 veces): a buzón. Huecos de producto de RF-50 a RF-57 e INT-1: al issue agrupado. `tareas/respaldo` (RF-28) no existe (00-recepcion).
