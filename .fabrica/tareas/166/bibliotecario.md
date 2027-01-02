# Bibliotecario · tarea #166 (borrador para el barrido, no decisión)

| ítem | firma | ¿existe? | destino propuesto | evidencia |
|---|---|---|---|---|
| redactor-spec-01 + auditor-02 | brain/indice-por-empresa | nueva (una sola firma; `brain/indice-por-empresa-a-mano` como alias) | carril registro: corregir el dato de `docs/brain/INDICE.md:29` (ya no se suma a mano; lo descubre `capabase_core/test/ayudantes/colecciones.ts`) | 01-redactor-spec:items[0] · 08-auditor-ciego:items[1] |
| redactor-spec-02 | brain/bateria-por-empresa | nueva | carril reglas `[índice]`: BC-27 de `docs/brain/pruebas/bateria-ciega.json:34` deja de esperar `POR_EMPRESA` | 01-redactor-spec:items[1] |
| redactor-spec-03 | spec/rf03-matriz-siembra-incompleta | nueva | issue pedido `decision-de-producto` (¿la matriz RF-03 (a) debe sembrar A y B en las 13 colecciones?); verificable con prueba después | 01-redactor-spec:items[2] |
| redactor-spec-04 | spec/logica-de-prueba-en-ayudante | alias de `factory/spec-pide-helper-de-test-fuera-del-candado` (enviada) | solo ocurrencia | 01-redactor-spec:items[3] |
| redactor-spec-05 + director-01 | spec/ceguera-backticks-en-prosa | alias de `spec/fa137-mencion-en-prosa` (enviada); `spec/backtick-git-diff-en-prosa` alias | solo ocurrencia (2 capturas, misma tarea) | 01-redactor-spec:items[4] · 09-director:items[0] |
| probador-rojo-01 | tests/tipos-contra-firma-de-spec | nueva (sin rastro de `rootDirs` en brain ni bitácora) | captura; alcance factory, trae síntoma y solución pero sin `causa_raiz`/`prevencion`: no viaja al buzón todavía | 02-probador-rojo:items[0] |
| probador-rojo-02 | factory/candado-copia-de-carpeta | alias de `factory/candado-no-se-rodea` | cita (regla_aplicada) | 02-probador-rojo:items[1] |
| constructor-01 · revisor-seguridad-01 · auditor-01 | tests/guardia-lee-fuente-sin-comentarios · tests/guardia-mas-estricta · tests/guardia-lee-codigo | alias de `tests/guardia-conteo-atado` (RO-119) | cita ×3 de RO-119 | 03-constructor:items[0] · 05-revisor-seguridad:items[0] · 08-auditor-ciego:items[0] |
| constructor-02 | tests/lista-sale-del-codigo | cita de RO-99 (`tests/prueba-previa-fragil-ante-cambio-aditivo`) | cita | 03-constructor:items[1] |
| constructor-03 | metodo/reutilizar-lo-vigente | alias de `metodo/reutilizar-antes-de-crear` (FA-125) | cita | 03-constructor:items[2] |
| probador-gate-01 | gate/omitidos-test-hooks-sin-fallo | nueva | ninguno (trivial: 27 omitidos, 0 fallos) | 04-probador-gate:items[0] |
| revisor-codigo-01 | tests/quitador-de-comentarios-repetido | alias de `tests/quitador-comentarios-duplicado` (bitácora, #48) | 3.ª copia de `sinComentarios` (su `destino_actual` dice que con una tercera pasa a issue): issue pedido `aprendizaje-a-codigo` (grep: una sola `function sinComentarios` en `capabase_core/test/`) | 05-revisor-codigo:items[0] |
| revisor-seguridad-02 | tests/ayudante-solo-lee | alias de `tests/guardia-sobre-fuente-sin-io-externo` (cita RO-119) | ocurrencia; alcance factory con síntoma implícito: revisar si trae lo necesario para el buzón | 05-revisor-seguridad:items[1] |
| aprobador-01 | tests/guardia-salta-en-silencio | nueva | bitácora (deuda baja) + candidata a issue pedido `aprendizaje-a-codigo` (caso en `colecciones.test.ts` que exija `sinResolver`); no es de producto aunque la captura diga `issue_producto` | 06-aprobador:items[0] (`colecciones.ts:213`) |
| revisor-riesgo-01 | factory/riesgo-ayudante-de-pruebas-cuenta-lineas | cercana a `factory/riesgo-lineas-tests-aparte` pero distinta (el ayudante no calza con `*.test.*`) | nueva, alcance factory, completa (síntoma, causa, prevención): buzón de salida (copia, `es_fabrica: false`) | 07-revisor-riesgo:items[0] |
| auditor-03 | comandos/vitest-dir-scratchpad | alias de `vitest/prueba-de-humo-fuera-del-repo` | ocurrencia; sin causa/prevención: sigue en captura | 08-auditor-ciego:items[2] |

**Para el barrido:** #166 es el pedido AA7 de `tests/coleccion-por-empresa-en-lista-blanca-aislamiento`; cuando su «Closes» llegue a `main` (`en-main`), la firma baja a `escalon: "codigo"` con guarda `capabase_core/test/ayudantes/colecciones.ts`.

**Capturas inválidas:** ninguna (las 11 se leen como JSON v3; `00-recepcion` sin ítems). No corrí `capturas.mjs` (el guardia lo bloquea para este agente).
**`lecturas.no_encontrado`:** vacío en las 11 capturas.
