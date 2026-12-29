# Construcción · tarea 91 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/cobro/morosidad.ts | M | `seSincroniza` suma `suspendida (fin_prueba \| cancelacion)` con un intento sin `pagado` ni `anulado` (S1); `moraPorRechazo` recibe la `suscripcionExterna` del evento y no entra en mora si es de otra suscripción que la pagada (`deOtraSuscripcion`, dentro del mismo `update` de `entrarEnMora`); comentario de la tarea `cobros` |
| capabase_core/src/cobro/aplicar.ts | M | registro con `terminado: false` → `true` al terminar los efectos; un registro `terminado: false` se reaplica (sin el campo = terminado); período y mora con el `recibido` del registro; cobro buscado también por su campo `idExterno` (el pago manual sigue por `id`); devolución marca el cobro `devuelto` (por `idExterno` sin `:devuelto`, sea o no de la pagada) antes de mirar la mora; rechazo de otra suscripción pasa a `moraPorRechazo`; `pago_confirmado` de empresa inexistente → `operador_pago_sin_plan` sin `empresa` (sale `______`), con try/catch; `eventos_cobro` se abre en un solo getter |
| capabase_core/src/cobro/proveedor.ts | M | `suscripcionExterna?: string` en `pago_rechazado` y su doc |
| capabase_core/src/cobro/mercadopago.ts | M | rechazo y devolución con `suscripcionExterna`; `todasLasPaginas` para las dos búsquedas (primera URL de hoy, luego `&offset=<leídos>`, corte por `paging.total`, página vacía o 50 páginas con `console.warn` «… 50 páginas …» sin token ni cuerpo); `paginacion` (`offset`, `paging`, `total`) en `POR_CONFIRMAR_MP` |
| capabase_core/src/cobro/flow.ts | M | `suscripcionExterna` en rechazo, devolución (anulado) y vencido |
| capabase_core/src/cobro/lemonsqueezy.ts | M | `suscripcionExterna` en factura fallida y devuelta si la factura la trae |
| capabase_core/src/tareas/tareas.ts | M | `cobros` antes que `prueba` en `TAREAS` y en sus dos comentarios |
| capabase_core/src/types.ts | M | `Cobro.estado` suma `"devuelto"` |
| capa_estructura_sass/src/componentes/plan/etiquetas.ts | M | `devuelto: "Devuelto"` y la clase de `rechazado` |
| capa_estructura_sass/src/plataforma/insignias.tsx | M | `devuelto: "Devuelto"` y el tono `peligro` de `rechazado` (el filtro de `lista-cobros.tsx` sale de esas claves) |

No toqué tests (ni los del candado ni otros), `contrato.test-kit.ts`, `api/**`, `suscripciones.ts`, `postgres-store.ts` ni `avisos/`.

## Criterios → test que lo cubre
Comando: en `capabase_core/`, `pnpm exec vitest run test/cobro-pagos-perdidos.test.ts test/cobro-mercadopago-paginas.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/tareas-hora.test.ts test/carpeta-volver-a-guardar.test.ts test/integracion-cierre5.test.ts test/respaldo.test.ts test/cobro-mercadopago.test.ts test/cobro-mercadopago-cierre.test.ts` → **170 pasados, 1 fallido (C5)**. En `capa_estructura_sass/`, `cobro-devuelto.test.tsx` → 2 pasados.
- C1 → cobro-pagos-perdidos › «C1 · …fin de prueba» (verde)
- C2 → «C2 · …cancelación» (verde)
- C3 → «C3 · sin intento pendiente…» (verde)
- C4 → tareas-hora.test.ts e integracion-cierre5.test.ts (verdes; también respaldo y carpeta-volver-a-guardar)
- C5 → «C5 · quien paga el último día de prueba…» (**rojo por el test**, ver «Tests que creo mal»; la conducta se verificó aparte)
- C6 → «C6 · …queda terminado» (verde)
- C7 → «C7 · un evento cortado…» (verde)
- C8 → «C8 · la sincronización termina…» (verde)
- C9 → «C9 · un registro guardado antes…» (verde)
- C10 → «C10 · el rechazo de otra suscripción…» (verde)
- C11 → «C11 · …sigue la regla de hoy» (verde)
- C12 → «C12 · la devolución de la suscripción pagada…» (verde)
- C13 → «C13 · la devolución de otra suscripción…» (verde)
- C14 → cobro-mercadopago-paginas › «C14» (verde)
- C15 → cobro-flow › «#91 · C15…» y cobro-lemonsqueezy › «#91 · C15…» (verdes)
- C16 → cobro-mercadopago-paginas › «C16» (verde)
- C17 → cobro-mercadopago-paginas › «C17» (verde)
- C18 → «C18 · el pago de una empresa inexistente…» (verde)
- C19 → cobro-devuelto.test.tsx › «C19» (verde)
- C20 → cobro-devuelto.test.tsx › «C20» (verde)
- C21 → `pnpm --filter @capabase/core typecheck` 0 · `pnpm --filter capausuario_nicho_juridico test` 0 (173 pasados) · batería de contrato (incluida en la suite) verde · `pnpm --filter @capabase/core test` **1 de 4 en rojo**: 6 fallidos de 1507 (C5 y 5 casos de `test/tareas.test.ts`, ver abajo). `contrato.test-kit.ts` sin cambios. `pnpm typecheck` (raíz) 0 tras `pnpm install --frozen-lockfile` (faltaba `@sentry/nextjs` instalado en el contenedor; el lockfile no cambió).
- CE1–CE3 → `node scripts/fabrica/alcance.mjs verificar 91`: CUMPLE. `base-vigente.mjs revisar`: 0 (sin plantillas).

## Pendientes del aprobador (vuelta 2 o 3)
- Ninguno (vuelta 1).

## Desvíos
- **Prueba vieja fuera de §4 (FA-128, no la toqué):** `capabase_core/test/tareas.test.ts` fija el orden viejo de `TAREAS` (`purga, prueba, cobros…`) en 5 casos: C1 (línea 187), C3 (210), C7 (289), C11 (352) y C27 (585). Es el mismo cambio RO-99 que §4 autoriza en `tareas-hora`, `carpeta-volver-a-guardar`, `integracion-cierre5` y `respaldo`, pero la spec no la lista y CE1 rechaza un archivo fuera de §4. Sin ese cambio la suite del núcleo (C21) no queda en verde. Propuesta: sumar a §4 `capabase_core/test/tareas.test.ts | modificar | orden nuevo de TAREAS (RO-99)` y, en esas 5 aserciones, intercambiar `"prueba"` y `"cobros"`. Pide decisión del director/aprobador.
- `integracion-cobro.test.ts` C10 exige una sola aparición de `"eventos_cobro"` en el código: por eso la colección se abre en un getter único de `AplicadorCobro` (sin desvío de conducta).
- La búsqueda paginada de Mercado Pago también la usa `cambiar` (cambiar, cancelar y reanudar sin `suscripcionExterna` guardada); su primera página es la URL de hoy, así que sus pruebas no cambian.
- `moraPorRechazo` recibe la mora con el instante `recibido` del registro (igual a «ahora» en la primera aplicación), para que un rechazo reaplicado no mueva `morosaDesde`; extiende S2 a la mora.

## Tests que creo mal (no los toqué: decide el aprobador)
- **`capabase_core/test/cobro-pagos-perdidos.test.ts` › «C5 · quien paga el último día de prueba no pasa por suspendida»** · `mundo()` hace `await app.whenReady()` con el reloj ya en `2026-12-15T12:00Z`, y el arranque corre las diarias pendientes (`runDailyOnStart`, RF-28 · P4) y deja los candados `purga:2026-12-15`, `cobros:2026-12-15`, `prueba:2026-12-15`… Después, `app.tareas.correr(new Date(AHORA), { solo: "diarias" })` devuelve **todas `saltada`** (sin `detalle`), así que falla en `detalle` → `undefined` con cualquier código. Medido con una prueba temporal (borrada): `CANDADOS ['purga:2026-12-15','cobros:2026-12-15','prueba:2026-12-15',…]` y `RESUMEN [["purga","saltada"],["cobros","saltada"],["prueba","saltada"],…]`. La misma prueba, borrando antes los registros de `tareas_corridas`, pasa con este código (orden `cobros` < `prueba`, `prueba` con `{ suspendidas: 0 }`, A `activa` sin `suspendidaPor`, 1 cobro `pago-72` pagado). Propongo, antes de `correr`, vaciar `tareas_corridas` (`for (const c of await w.store.collection<Ent>("tareas_corridas").find()) await w.store.collection<Ent>("tareas_corridas").remove(c.id);`) o correr con un `ahora` de otro día de Santiago ajustando `pruebaHasta`.
