VEREDICTO: PASA

# Auditoría ciega · tarea 91 · vuelta 3

- Rama `fabrica/91-cobro-ningun-pago-pierde` · commit auditado `823f796d91ae24548124e609b4b9f9796bec595c` · 2026-12-29T20:35Z
- Base: `origin/dev` (`git fetch origin dev` hecho antes de medir). Diff: `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 22 archivos, +810 / −64.
- Leído de la carpeta de la tarea: solo `01-spec.md`. Ningún informe 00/02–07, `contexto.md` ni `estado.json`.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 91`, salida literal)
```
CE1 OK · 59 archivos, todos en la spec o en .fabrica/tareas/91/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```
CE4 no aplica (el diff no toca `plantillas/produccion/**`).

## Criterios C1–C21
| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | `capabase_core/src/cobro/morosidad.ts:146-152` (`seSincroniza` suma `suspendida` con `fin_prueba`/`cancelacion` e `intentoPendiente`, `:134`). Test «C1 · cobros recupera el pago de una cuenta suspendida por fin de prueba» ✓ (vitest verbose, 300 ms): 1 llamada a `sincronizar` con `orgId` A, `activa` sin `suspendidaPor`, `periodoInicio/Fin` 2026-12-15 → 2027-01-15, intento `pagado`, 1 cobro `pago-70`, 2 `pago_recibido`, 0 `cuenta_reactivada` (`test/cobro-pagos-perdidos.test.ts:175-193`) |
| C2 | OK | Test «C2 · cobros recupera el pago de una cuenta suspendida por cancelación» ✓: `activa`, 1 cobro `pago-71`, 2 `cuenta_reactivada` (`cobro-pagos-perdidos.test.ts:195-207`) |
| C3 | OK | Cinco casos (a–e) en `cobro-pagos-perdidos.test.ts:210-227`, incluido el proveedor `manual` (`morosidad.ts:235` corta antes de `seSincroniza`); espía no llamado y `toEqual` de la suscripción. Test ✓ |
| C4 | OK | `capabase_core/src/tareas/tareas.ts:36-38` (`purga`, `cobros`, `prueba`, …). `tareas-hora.test.ts:23` `NOMBRES` con el orden nuevo y `:157` compara `tareas.map((t) => t.tarea)` con `NOMBRES`; `integracion-cierre5.test.ts:871` igual. Los dos archivos ✓ en la corrida |
| C5 | OK | Test «C5 · quien paga el último día de prueba no pasa por suspendida» ✓: `cobros` antes que `prueba` en el resumen, `prueba` con `{ suspendidas: 0 }`, A `activa` con 1 cobro `pago-72` (`cobro-pagos-perdidos.test.ts:231-254`) |
| C6 | OK | `aplicar.ts:84-90` (`terminado?`), `:105-106` registro con `terminado: false` y `:115` `update` a `true`. Test «C6» ✓ |
| C7 | OK | `aplicar.ts:188-191` (`registrar` devuelve el registro con `terminado: false` para reaplicar), `:179` cobro por `idExterno`, `:114` período con `recibido`. Test «C7 · un evento cortado se termina con el reintento sin duplicar» ✓: segunda aplicación 1, tercera 0, 1 cobro, 2 `pago_recibido`, `terminado: true` (`:282-289`) |
| C8 | OK | Test «C8 · la sincronización termina un evento cortado» ✓: dos corridas de `cobros` el 16-dic, mismo estado final que C7 (`:291-299`) |
| C9 | OK | `aplicar.ts:191` (`ya.terminado === false ? ya : null`: sin el campo cuenta como terminado). Test «C9» ✓: devuelve 0, 0 cobros, sigue `prueba`, sin `pago_recibido` (`:323-331`) |
| C10 | OK | `morosidad.ts:120-121` (`deOtraSuscripcion`) y `:130` en el predicado de `entrarEnMora`; `aplicar.ts:142` pasa `ev.suscripcionExterna`. Test «C10» ✓: devuelve 1, registro `terminado: true`, suscripción `toEqual` a la de antes, 0 `pago_fallido` (`:335-344`) |
| C11 | OK | Tres casos (pagada, sin suscripción en el evento, sin suscripción en la cuenta) → `pago_pendiente`, `morosaDesde` = ahora, `motivoMora` «Tarjeta rechazada de prueba», 2 `pago_fallido`. Test «C11» ✓ (`:346-359`) |
| C12 | OK | `aplicar.ts:141` + `:158-162` (`marcarDevuelto` por `idExterno` sin `:devuelto`). Test «C12» ✓: cobro `devuelto` con los demás campos iguales, `pago_pendiente` con «el pago fue devuelto o desconocido», 1 `operador_pago_devuelto` de op1, `GET account/payments` 200 con `estado: "devuelto"`, `GET plataforma/payments?estado=devuelto` 200 con el cobro (`:361-380`) |
| C13 | OK | Test «C13» ✓: cobro `devuelto`, suscripción `toEqual`, sin `pago_fallido` ni `operador_pago_devuelto` (`:382-394`) |
| C14 | OK | `mercadopago.ts:224-230` (`deLaSuscripcion` en rechazo y devolución). Test «C14 · el rechazo y la devolución dicen su suscripción» ✓ (27 ms): los dos de `sincronizar` y el de la notificación con `suscripcionExterna: "pre-1"` |
| C15 | OK | `flow.ts:208-213` y `:308` (vencido); `lemonsqueezy.ts:184-190`. Tests «#91 · C15 …» ✓ en `cobro-flow.test.ts` (9005:rechazado, 9006:devuelto, inv_venc:vencido → `sus_flow_1`) y en `cobro-lemonsqueezy.test.ts` (inv_no, inv_dev → `sub_1`) |
| C16 | OK | `mercadopago.ts:164-182` (`todasLasPaginas`: primera URL tal cual, siguientes `&offset=<leídos>`, corte por `paging.total` o página vacía); `:83-87` `paginacion` en `POR_CONFIRMAR_MP`. Test «C16 · sincronizar recorre todas las páginas» ✓: 3 `pago_confirmado` C-1/C-2/C-3, primera llamada sin `offset`, `JSON.stringify(POR_CONFIRMAR_MP)` contiene `"offset"` y `"paging"` |
| C17 | OK | `mercadopago.ts:100` `MAX_PAGINAS = 50`, `:168-171` `console.warn` con «50 páginas». Test «C17» ✓: 50 peticiones, 1 `console.warn` |
| C18 | OK | `aplicar.ts:107-113` (`efectos`: empresa inexistente + `pago_confirmado` → `pagoSinEmpresa`, `:119-125`, sin `empresa` → `______` por `avisos/textos.ts:18`; `operador_pago_sin_plan` va a operadores activos, `avisos/avisos.ts:217-218`). Test «C18» ✓ en los dos casos (correo sano y caído): 200, registro `terminado: true`, sin cobro `pago-80`, 1 correo a op1 con asunto «Pago sin plan asociado» y cuerpo «______ pagó $49.000 y el pago no corresponde a ningún plan pedido.», 0 a op2, un rechazo de `org_no_existe` sin correo |
| C19 | OK | `capa_estructura_sass/src/componentes/plan/etiquetas.ts:23,31-32`. Test «C19 · el historial del cliente muestra Devuelto» ✓ (20 ms) |
| C20 | OK | `capa_estructura_sass/src/plataforma/insignias.tsx:55,63-64`; el filtro de `lista-cobros.tsx:130` sale de `Object.keys(etiquetaEstadoCobro)`. Test «C20 · la consola muestra Devuelto» ✓ (71 ms): fila «Cuarta Prueba» con «Devuelto», sin «Registrar factura» ni «Anular» |
| C21 | OK | Comandos abajo, todos con código 0. `git diff origin/dev...HEAD -- <las 7 pruebas viejas de §4> ':(exclude).fabrica'`: solo el orden de `TAREAS` (`tareas-hora:23`, `tareas.test:35-37`, `carpeta-volver-a-guardar:211`, `integracion-cierre5:871`, `respaldo:152`) y `suscripcionExterna: "pre-1"` en `cobro-mercadopago:614` y `cobro-mercadopago-cierre:74-75`. `git diff origin/dev...HEAD --stat -- capabase_core/src/cobro/contrato.test-kit.ts ':(exclude).fabrica'` → sin salida |

## Alcance (archivo del diff → dentro / fuera)
Los 22 archivos del diff están en la tabla §4 de la spec: `capabase_core/src/cobro/{aplicar,flow,lemonsqueezy,mercadopago,morosidad,proveedor}.ts`, `capabase_core/src/tareas/tareas.ts`, `capabase_core/src/types.ts`, `capa_estructura_sass/src/componentes/plan/etiquetas.ts`, `capa_estructura_sass/src/plataforma/insignias.tsx`, nuevos `capabase_core/test/cobro-pagos-perdidos.test.ts`, `capabase_core/test/cobro-mercadopago-paginas.test.ts`, `capa_estructura_sass/src/plataforma/cobro-devuelto.test.tsx`, y las 9 pruebas viejas listadas en §4 → todos **dentro**. Ninguno fuera.
Alcance NO respetado: sin cambios en `capabase_core/src/api/**`, `store/postgres-store.ts`, `plataforma/suscripciones.ts`, `client.ts`, `avisos/**` (el catálogo sigue en 28, `integracion-cierre5.test.ts:874`) ni `contrato.test-kit.ts`.

## Reglas duras
- Spec (`docs/_md/`), `docs/brain/**`, `CLAUDE.md`, `.claude/`, `.github/`, `scripts/`, `package.json`, lockfile: `git diff --stat` vacío → intactos (R4).
- Sin `.env*`, `.data/` ni `idea_base/` en el diff; CE2 sin secretos; el `console.warn` del tope (`mercadopago.ts:169`) no lleva token ni cuerpo.
- Mensajes: «Devuelto» (etiqueta del issue), textos de aviso reusados del núcleo (`avisos/textos.ts:95-98`), sin exclamaciones ni nombres de proveedor de IA; dato ausente `______` (ADR-010). Montos como texto canónico (`montoAviso` con `formatNumber`, sin `Number`).
- Tema: `bg-destructive/10 text-destructive` y tono `peligro`, variables del tema (skill `stack-app`). Regla D no aplica (sin mutación de pantalla).
- `plataforma-datos`: los estados los sigue cambiando solo `plataforma/suscripciones.ts` (no tocado); `morosidad.ts` solo cambia el predicado que le pasa a `entrarEnMora`. Rastro en `eventos_cobro` ampliado con `terminado` sin migración (registro `jsonb`).
- ADR-002: todo lo común está en el núcleo; la UI solo agrega una clave de etiqueta en cada pantalla.
- `findOne({ idExterno })` existe en la interfaz `Store` (`store/store.ts:17`) y en `postgres-store.ts:184` y `file-store.ts:57`: no es un atajo que solo sirva en `MemoryStore`.

## Comandos que corrí (nube, `node_modules` presente)
| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 91` | CE1–CE3 OK · CUMPLE |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0 (juridico: 0 errores, 7 avisos) |
| `TZ=UTC pnpm test` | exit 0 · core 126 archivos / 1508 tests · capa_estructura_sass 66 / 339 · genérico 6 / 14 · jurídico 44 / 173, todos passed |
| `pnpm build` | exit 0 (genérico y jurídico «Compiled successfully») |
| `pnpm test:hooks` | exit 0 · 1052 tests, 1025 pass, 0 fail, 27 skipped |
| `pnpm brain:check` | exit 0 (avisos `[tamano]` de agentes, previos a esta tarea) |
| `pnpm spec:check` | exit 0 · mapa al día · 126 archivos, 0 errores |
| `TZ=UTC pnpm --filter @capabase/core exec vitest run test/cobro-pagos-perdidos.test.ts test/cobro-mercadopago-paginas.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/cobro-contrato.test.ts test/cobro-mercadopago.test.ts test/cobro-contrato-moneda.test.ts test/tareas-hora.test.ts test/integracion-cierre5.test.ts --reporter=verbose` | exit 0; cada caso de #91 ✓ (nombres literales arriba); contrato 15 + 1 ✓ |
| `TZ=UTC pnpm --filter @capabase/core exec vitest run test/cobro-mercadopago-paginas.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/cobro-contrato.test.ts test/cobro-contrato-moneda.test.ts test/tareas-hora.test.ts test/tareas.test.ts --reporter=verbose` | exit 0 · 7 archivos, 94 tests passed |
| `TZ=UTC pnpm --filter capausuario_nicho_juridico test` | exit 0 · 44 / 173 passed |
| `pnpm exec vitest run src/plataforma/cobro-devuelto.test.tsx --reporter=verbose` (en `capa_estructura_sass/`) | exit 0 · C19 ✓, C20 ✓ |

## FAIL
Ninguno.

## Observaciones (no cambian el veredicto; para el responsable)
1. **Comportamiento no descrito en la spec, en archivo de riesgo alto:** `aplicar.ts:99-104` ahora sigue con los demás eventos del lote cuando un efecto falla y rechaza al final con el primer error (prueba propia «C7 · un efecto que siempre falla no frena a los demás eventos del lote», `cobro-pagos-perdidos.test.ts:301-321`). La spec dice «`aplicar` rechaza, como hoy»: rechaza, pero hoy cortaba en el primer error y no registraba los siguientes. Efecto de borde: `sincronizarEmpresa` ordena los pagos antes que los rechazos (`morosidad.ts:171`); si un `pago_confirmado` falla antes de insertar su cobro, un rechazo de la misma cuenta en el mismo lote ahora sí abre la mora y manda `pago_fallido`, y el reintento del pago la cierra después. Ningún Cn lo contradice; conviene que la spec o la bitácora lo deje escrito.
2. El aviso del pago de una empresa inexistente se guarda en la colección `avisos` de `paraEmpresa("org_no_existe")` (`avisos/avisos.ts:184`); `deTodas()` recorre solo las empresas existentes (`:338-340`), así que la consola de avisos no lo lista: queda solo el correo al operador, que es lo que C18 exige.
3. P1 de la spec (texto propio para la empresa inexistente) sigue abierta; S6 reusa «Pago sin plan asociado».
