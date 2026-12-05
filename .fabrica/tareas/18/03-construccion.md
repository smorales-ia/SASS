# Construcción · tarea 18 · bloque 7/8 «consola y soporte» (RF-15, RF-16, RF-17) · vuelta 2
Estado: LISTA

## Archivos tocados en la vuelta 2
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/cobros.ts | M | `OpcionesCobros.maxFileBytes` (el tope del motor) y `exigirTamanoFactura(bytes)`: más de `maxFileBytes` → 400 «Supera el máximo de N MB por archivo», el mismo texto de `capabase.ts:749`. `guardarFactura` lo llama después del folio y antes del chequeo `%PDF-`, de `cobroPorId` y de `storage.put` |
| capabase_core/src/engine/capabase.ts | M | Solo cableado: `new CobrosPlataforma({ …, maxFileBytes: this.maxFileBytes })` |
| capabase_core/src/api/handler.ts | M | `PUT plataforma/payments/:id/invoice`: `app.cobrosPlataforma.exigirTamanoFactura(f.size)` antes de `f.arrayBuffer()`; el archivo grande no se lee |

## Archivos del bloque (vuelta 1, sin cambios en la vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/consola.ts | A | RF-15: `Consola` con `resumen()`, `empresas(filtro)` y `detalle(id)`; sumas con `sumDecimals` |
| capabase_core/src/datos/cobros-plataforma.ts | A | RF-16 (y RF-15): `cobrosDeTodas` y `cobroPorId`, única lectura de `cobros` entre empresas |
| capabase_core/src/plataforma/bitacora.ts | A | RF-16: `BitacoraPlataforma`, única puerta a la colección de plataforma; `exigirMotivo` |
| capabase_core/src/plataforma/acciones.ts | A | RF-16: las 6 acciones sobre una empresa, planes y reintento de avisos |
| capabase_core/src/plataforma/cobros.ts | A | RF-16: pago manual, lista de todas, anular y factura |
| capabase_core/src/plataforma/soporte.ts | A | RF-17: entrar como soporte, sesión de soporte y franja |
| capabase_core/src/auth/sesiones.ts | M | RF-17: `crearSoporte` (30 min) y la marca `soporte` en `validar` |
| capabase_core/src/plataforma/suscripciones.ts | M | RF-16: suspender, reactivar, cambiar plan, extender prueba |
| capabase_core/src/plataforma/planes.ts | M | RF-16: `todosLosPlanes`, `crearPlan`, `editarPlan` |
| capabase_core/src/plataforma/operadores.ts | M | RF-16 · C24: bitácora al invitar y desactivar |
| capabase_core/src/plataforma/cuenta.ts | M | RF-17: franja `soporte` en `GET account` |
| capabase_core/src/avisos/avisos.ts | M | RF-15/RF-16: `paraConsola`, `deTodas`, `reintentarFallido` |
| capabase_core/src/api/handler.ts | M | 19 rutas de operador; cookie de soporte; solo lectura de la sesión de soporte |
| capabase_core/src/api/rutas.ts | M | 19 entradas con `operador: true` y `sesion: true` |
| capabase_core/src/types.ts | M | tipos de sesión de soporte, cobro, bitácora y consola |
| capabase_core/src/engine/capabase.ts | M | solo cableado |
| capabase_core/docs/PRIVACIDAD.md | M | RF-16 · C27 |

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run test/consola.test.ts test/consola-acciones.test.ts test/consola-catalogo.test.ts test/soporte.test.ts`
desde `capabase_core/` → 4 archivos, 59 casos, todos en verde (vuelta 2).

- RF-15 · C1–C15, C20, C21 → `capabase_core/test/consola.test.ts` (verdes).
- RF-15 · C16 → suite `aislamiento` dentro de `pnpm --filter @capabase/core test` (30 archivos, 412 casos, verde).
- RF-15 · C17, C18 → los grep de la spec (sin cambios en la vuelta 2: no se tocó `consola.ts`).
- RF-15 · C19 / RF-16 · C29 / RF-17 · C19 → `pnpm --filter @capabase/core test` (412 verdes) y `pnpm --filter capausuario_nicho_juridico test` (3 verdes).
- RF-16 · C1–C13 → `capabase_core/test/consola-acciones.test.ts`; C14–C26 → `capabase_core/test/consola-catalogo.test.ts` (verdes; C19 sin tocar).
- RF-16 · C27 → los cinco `grep -c` sobre `PRIVACIDAD.md` (sin cambios).
- RF-16 · C28 → `grep -rl "bitacora_plataforma" capabase_core/src` = solo `plataforma/bitacora.ts`; sin `Number(` en `plataforma/cobros.ts` (la vuelta 2 no agrega ninguno).
- RF-17 · C1–C16 → `capabase_core/test/soporte.test.ts` (verdes); C17, C18 → grep (sin cambios).
- `pnpm typecheck`: los tres paquetes `Done`. `pnpm brain:check`: `ERRORES (0)`. `base-vigente.mjs revisar --spec`: `SIN PLANTILLAS`, código 0.

## Pendientes del aprobador (vuelta 2)
- [rev-codigo] tope de tamaño de la factura → atendido:
  - `cobros.ts`: `maxFileBytes` en `OpcionesCobros` y `exigirTamanoFactura(bytes)` con `bytes > max` → `HttpError(400, "Supera el máximo de ${Math.round(max / 1024 / 1024)} MB por archivo")`.
    `guardarFactura` lo llama (línea 114) antes de `cobroPorId` y de `storage.put`. El folio, el chequeo `%PDF-` y el 404 no cambian.
  - `capabase.ts:180`: `maxFileBytes: this.maxFileBytes`.
  - `handler.ts:297`: `exigirTamanoFactura(f.size)` antes de `arrayBuffer()`: el mismo rechazo, sin leer el archivo.
  - Verificación: `grep -n "maxFileBytes"` muestra el campo y la comparación en `cobros.ts:40,46,48` y el cableado en `capabase.ts:180`;
    en `handler.ts` la comparación entra por `exigirTamanoFactura` (`grep -n exigirTamanoFactura` → `handler.ts:297`, `cobros.ts:47,114`), así que
    `maxFileBytes` no aparece escrito en la ruta: el tope vive en un solo lugar.
  - Caso temporal `capabase_core/test/tmp-factura-tope.test.ts` (Capabase con `maxFileBytes` = 1 MB; un `%PDF-` de 1 MB + 1 byte), corrido y
    **borrado** después. Salida literal (`pnpm exec vitest run test/tmp-factura-tope.test.ts --silent=false --reporter=verbose`):
    ```
    ruta: 400 {"error":"Supera el máximo de 1 MB por archivo"}
    factura: undefined
    ✓ test/tmp-factura-tope.test.ts > tope de la factura: maxFileBytes + 1 da 400 y la factura no cambia 130ms
    Tests  1 passed (1)
    ```
    El caso también afirmó: `guardarFactura` directa con el archivo grande → 400 con el mismo texto; con un cobro inexistente → 400 (el tope va antes
    de buscar el cobro); con exactamente `maxFileBytes` bytes sí se guarda.
  - `pnpm --filter @capabase/core test`: 30 archivos, 412 casos en verde, tras borrar el caso temporal.

## Desvíos
- El tope en un solo método de `CobrosPlataforma` (`exigirTamanoFactura`) que usan la ruta y la clase, en vez de repetir la comparación en `handler.ts`:
  mismo texto, mismo número y una sola fuente.
- Con el archivo grande y sin folio, la ruta responde el 400 del tamaño (se mira antes de leer); por la clase sale el del folio. Ambos son 400 sin escribir.
- Los de la vuelta 1 siguen igual (registro de soporte con `soporte.operador`; cálculo propio de día y hora en `soporte.ts`; lectura de
  `CAPABASE_APP_URL` en `acciones.ts`; nombres de `accion` de la bitácora de plataforma; `Operadores.invitar(email, actor?)`).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
