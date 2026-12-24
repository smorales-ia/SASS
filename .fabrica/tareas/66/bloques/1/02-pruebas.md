# Pruebas en rojo · tarea 66 · bloque 1/7 (RF-67 y RF-71)

## Reanudación tras el desbloqueo (24-dic-2026, commit b88e898)

**No hay rojo en esta pasada:** el bloque ya está construido en la rama (FA-48). No se creó ni se tocó ningún test.
La columna «Falla con» de las tablas de abajo es la medición de la primera pasada, antes de construir; no se repitió.

Comandos corridos ahora:
- `pnpm --filter @capabase/core exec vitest run test/etapas.test.ts test/cierre.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts`
  → 65 pasados · 0 fallidos (4 archivos).
- `pnpm --filter capausuario_nicho_juridico exec vitest run lib/etapas.test.ts lib/informe-final.test.ts lib/lista-operaciones.test.ts tests/informe-final-misma-operacion.test.ts tests/cierre3-integracion.test.ts`
  → 34 pasados · 0 fallidos (5 archivos).
- `pnpm typecheck` → sin errores, después de `pnpm install --frozen-lockfile` (antes, 4 `TS2307 '@sentry/nextjs'` en el
  jurídico por dependencias sin instalar, ninguno en tests).

Los tres pendientes del aprobador (vuelta 3) tienen prueba o verificación:
| Pendiente | Dónde se prueba |
|---|---|
| acción de la bitácora sin código interno | `cierre.test.ts` «la bitácora de un cierre que falla no trae el error crudo ni códigos internos» |
| texto del 409 con una sola fuente | `rg` del pendiente (constante `DOCUMENTO_SIN_GENERAR` en `types.ts`, importada por el motor y la pantalla) |
| campo `manual`, guarda `origin: "user"`, `detail` saneado | `cierre.test.ts` «un campo manual no se pide a la lectura ni queda pendiente», «lo que una persona guarda mientras se lee el cierre se conserva» y el de la bitácora |

Esos tres casos llegaron en b88e898, no los escribió esta etapa. No se midió que fallen contra el código anterior (el
candado no deja enlazar las dependencias en una copia temporal).

## Criterio → test

### RF-67 · núcleo (`capabase_core/test/etapas.test.ts`)
| Cn | Caso | Falla con |
|---|---|---|
| C1 | «C1 · GET pack entrega las etapas» | `expected undefined to deeply equal [ Array(7) ]` |
| C2 | «C2 · nace en la primera etapa con su creador de responsable» | `expected undefined to be 'uno'` |
| C3 | «C3 · un hecho registrado avanza la etapa» | `expected undefined to be 'dos'` |
| C4 | «C4 · el hecho respeta la plantilla» | `expected undefined to be 'tres'` |
| C5 | «C5 · un hecho sin from nunca hace retroceder la etapa» | `expected undefined to be 'cinco'` |
| C6 | «C6 · guardar un campo es un hecho registrado» | `expected undefined to be 'tres'` |
| C7 | «C7 · regla de avance por hechos explícitos» | `applyStageFacts is not a function` |
| C8 | «C8 · hechos detectados al guardar» | `jobStageFacts is not a function` |
| C9 | «C9 · una persona cambia la etapa» | `expected undefined to be 'tres'` |
| C10 | «C10 · el lector no cambia la etapa» | `expected undefined to be 'uno'` (el 403 ya pasa hoy) |
| C11 | «C11 · etapa que no existe» | `expected 200 to be 400` |
| C12 | «C12 · responsable de la misma empresa» | `expected undefined to be 'usr_lector'` |
| C13 | «C13 · responsable para avisos» | `responsibleUserId is not a function` |
| C14 | «C14 · lo creado antes calcula su etapa y sigue abriendo» | `expected undefined to be 'cuatro'` |
| C15 | «C15 · filtro y conteo por etapa» | `expected 3 to be 2` |
| C16 | «C16 · sin etapas en el pack nada cambia» | `expected undefined to be 'usr_editor'` |

### RF-67 · nicho jurídico
| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C17 | `lib/etapas.test.ts` | «C17 · las 8 etapas de RF-67 y sus hechos en el pack» | `expected [] to deeply equal [ Array(8) ]` |
| C18 | `lib/etapas.test.ts` | «C18 · los hechos de la respuesta recorren las etapas» | `applyStageFacts is not a function` |
| C19–C23 | `lib/etapas.test.ts` | un caso por Cn, con los nombres de la spec | `Cannot find module '/lib/etapas'` (la spec lo crea) |
| C24 | `lib/lista-operaciones.test.ts` | «C24 · filtro por etapa» | falta `stage` en la consulta |
| C25 | `lib/lista-operaciones.test.ts` | «C25 · etapa en la fila» | `expected undefined to be 'En el Conservador'` |

### RF-71 · núcleo (`capabase_core/test/cierre.test.ts`)
| Cn | Caso | Falla con |
|---|---|---|
| C1 | «C1 · GET pack entrega el cierre de la plantilla» | `expected undefined to deeply equal { templateId: 'doc-cierre', … }` |
| C2, C3 | nombres de la spec | `expected 404 to be 409` |
| C4, C6–C13, C15 | nombres de la spec | `expected 404 to be 200` (la ruta del cierre no existe) |
| C5 | «C5 · leer el cierre sin archivos responde 400» | `expected 404 to be 400` |
| C14 | «C14 · roles, empresas y cuenta suspendida» | `expected 404 to be 403` |
| C14 | `aislamiento.test.ts` «C1 · RUTAS…» y «C4 · una ruta con sesión sin caso…» | faltan las 3 rutas en `RUTAS` |
| C14 | `solo-lectura.test.ts` «C1 · C8 · cuenta suspendida…» | 29 claves contra 32 |
| C16 | «C16 · el SDK llama las rutas del cierre» | `uploadClosingFile is not a function` |
| C36 | «C36 · guardar un campo del cierre y generar el cierre son hechos que avanzan la etapa» | `expected undefined to be 'dos'` |

### RF-71 · nicho jurídico
| Cn | Archivo | Falla con |
|---|---|---|
| C17 | `tests/informe-final-misma-operacion.test.ts` | `expected undefined to deeply equal { …(3) }` (sin `closing`) |
| C18, C19, C21 | ídem | `addClosingFiles is not a function` |
| C20 | ídem | `expected 'pendiente_revision' to be 'generada'` |
| C37 | ídem | `expected undefined to be 'escritura_lista'` |
| C23–C26 | `lib/informe-final.test.ts` | `Cannot find module '/lib/informe-final'` (la spec lo crea) |

## Firmas que fijan los tests (la spec no las nombra o no las cierra)
El constructor las respeta:
- `lib/etapas.ts`: `proximoPaso(stages, stageId): string | null` · `tiempoPorEtapa(stages, history, ahora: Date): string[]` ·
  `gruposInicio(byStage): { rotulo, total, href }[]` · `responsableMostrado({ assignee?, createdBy? }, miembros: { id, name }[]): string` ·
  `opcionesEtapa(stages): { value, label }[]` · `enCurso = "Guardando…"`.
- `lib/lista-operaciones.ts`: `filaOperacion(j, etapas?)` recibe como 2.º argumento las etapas del pack (`pack.stages`; la
  pantalla no puede importar `lib/pack.ts`, que usa `node:path`). `FiltrosOperaciones.etapa`.
- `lib/informe-final.ts`: nombres de la spec; `estadoInformeFinal(job)` da `{ definitivo, borrador, historial: { rotulo, salida }[] }`;
  `camposDelCierre(pack, templateId)` y `pendientesDelCierre(pack, job)` reciben el pack.

## Cambios a pruebas que ya existían
- `lista-operaciones.test.ts` · RF-62 «C15»: la fila esperada suma `etapa: "Sin dato"` (RF-67 · C25 agrega el campo).
- `solo-lectura.test.ts`: tres rutas más en la tabla de 402 y la cuenta pasa de 29 a 32 (RF-71 · C14).
- `aislamiento.test.ts`: tres casos `ajeno` y las tres claves en `CON_SESION`.
- Vuelta 2 (pendiente del aprobador): `tests/cierre3-integracion.test.ts` · INT-1 de #65 «C10 · el segundo comprador se
  busca y se muestra en la lista»: la fila esperada suma `etapa: "Sin dato"` (RF-67 · C25; `filaOperacion` sin las etapas
  del pack como 2.º argumento). En el gate de la vuelta 1 fallaba con: esperado sin `etapa`, recibido `etapa: "Sin dato"`.
  El archivo ya está en §4 de `01-spec-RF-67.md` y `01-spec.md`.

## Comando corrido
- `pnpm --filter @capabase/core exec vitest run test/etapas.test.ts test/cierre.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts`
  → 24 pasados · 38 fallidos.
- `pnpm --filter capausuario_nicho_juridico exec vitest run lib/etapas.test.ts lib/informe-final.test.ts lib/lista-operaciones.test.ts tests/informe-final-misma-operacion.test.ts`
  → 3 pasados · 20 fallidos (19 casos nuevos y el C15 de RF-62 ajustado).
- `pnpm typecheck` → sin errores en los archivos de test. El jurídico falla con 4 `TS2307 Cannot find module
  '@sentry/nextjs'` en archivos de la app que este paso no toca: antes del gate, `pnpm install --frozen-lockfile`.
- Vuelta 2: `pnpm --filter capausuario_nicho_juridico exec vitest run tests/cierre3-integracion.test.ts lib/lista-operaciones.test.ts`
  → 17 pasados · 0 fallidos (el código ya está construido: aquí no queda rojo). `pnpm typecheck` → sin errores (ya no
  aparecen los `TS2307` de arriba). `node scripts/fabrica/alcance.mjs verificar 66` → CE1, CE2 y CE3 OK.

Los casos que hoy caen en la primera aserción (ruta 404, método o módulo ausente) no han ejecutado el resto de sus
aserciones.

## Criterios sin test
Se miden con los comandos que trae la spec (el nicho no tiene pruebas de componentes):
- RF-67 · C26–C30 (pantallas): `grep` de cada criterio sobre su archivo.
- RF-67 · C31: `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica'` sin términos del rubro (mira el diff).
- RF-67 · C32: las dos suites completas.
- RF-71 · C22: `pnpm --filter capausuario_nicho_juridico exec vitest run tests/informe-final.test.ts tests/flujo-escritura.test.ts lib/segundo-comprador.test.ts`
  y `git diff` de `informe-final.test.ts` vacío (mide pruebas que ya existen).
- RF-71 · C27–C34 (pantallas) y C35 (`CONTRATO-UI.md`): los `rg` de cada criterio.

## Candado (el constructor no puede editarlos)
- `capabase_core/test/etapas.test.ts`
- `capabase_core/test/cierre.test.ts`
- `capabase_core/test/aislamiento.test.ts`
- `capabase_core/test/solo-lectura.test.ts`
- `capausuario_nicho_juridico/lib/etapas.test.ts`
- `capausuario_nicho_juridico/lib/informe-final.test.ts`
- `capausuario_nicho_juridico/lib/lista-operaciones.test.ts`
- `capausuario_nicho_juridico/tests/informe-final-misma-operacion.test.ts`
- `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` (vuelta 2)
