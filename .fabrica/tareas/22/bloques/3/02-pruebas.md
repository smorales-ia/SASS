# Pruebas en rojo · tarea 22 · bloque 3/6 · RF-22, RF-23, RF-24

Archivos de test (la skill `reglas-proyecto` manda las pruebas del núcleo a `capabase_core/test/`):
`capabase_core/test/historial-cobros.test.ts` (RF-22), `capabase_core/test/cobro-morosidad.test.ts` (RF-23) y
`capabase_core/test/cobro-cambios.test.ts` (RF-24).

## Comando y resumen
`pnpm --filter @capabase/core exec vitest run test/historial-cobros.test.ts test/cobro-morosidad.test.ts test/cobro-cambios.test.ts`
→ 50 pruebas: **47 fallidas, 3 pasan** (RF-23 C8 y C10 y RF-24 C24: el bloque 1 ya dejó el rechazo sobre una cuenta
suspendida, la suspensión del operador que manda y el texto de miembros en un solo lugar; aquí solo se comprueban).
`pnpm --filter @capabase/core typecheck` → solo 2 errores, ambos en `test/historial-cobros.test.ts`: `emisorDteManual` y
`EmisorDte` no existen en `../src/server` (los crea la spec RF-22, `src/cobro/emisor-dte.ts` y `src/server.ts`). Ningún otro error de tipos.

## Cn → test → falla con
### RF-22 · `historial-cobros.test.ts`
| Cn | Caso | Falla con |
|---|---|---|
| C1 | C1 · las dos rutas están en RUTAS con sesión de empresa | `account/payments: expected undefined to be defined` |
| C2 | C2 · el historial trae fecha, período, monto, estado y folio | `expected 404 to be 200` (Ruta no encontrada) |
| C3 | C3 · una empresa sin cobros recibe la lista vacía | `expected 404 to be 200` |
| C4 | C4 · descarga el PDF de la factura que subió el operador | `expected 404 to be 200` |
| C5 | C5 · un cobro sin factura responde 404 | `'{"error":"Ruta no encontrada"}' to be '{"error":"El cobro no tiene factura"}'` |
| C6 | C6 · el cobro de otra empresa responde como si no existiera | `'{"error":"Ruta no encontrada"}' to be '{"error":"El cobro no existe"}'` |
| C7 | C7 · editor, lector y soporte reciben 403 en el historial y la factura | `editor account/payments: expected 404 to be 403` |
| C8 | C8 · con la cuenta suspendida el admin sigue viendo el historial | `expected 404 to be 200` |
| C9 | C9 · el emisor manual no emite: el folio y el PDF los registra el operador | `expected undefined to be defined` (`emisorDteManual` no existe) |

### RF-23 · `cobro-morosidad.test.ts`
| Cn | Caso | Falla con |
|---|---|---|
| C1 | C1 · un rechazo abre la mora y avisa el día 0 | `expected {…} to match object { estado: 'pago_pendiente', morosaDesde… }` (no guarda `morosaDesde`) |
| C2 | C2 · un segundo rechazo no reinicia la mora | mismo `toMatchObject`: la mora no guarda `morosaDesde` |
| C3–C7 | C3 · aviso del día 3 · C4 · la tarea repetida no duplica avisos · C5 · aviso del día 7 · C6 · día 10 sin pago suspende por impago y avisa · C7 · días de gracia por variable | `Cannot find module '…/src/cobro/morosidad'` (lo crea la spec) |
| C8 | C8 · un rechazo no saca de ninguna suspensión | pasa ya (bloque 1) |
| C9 | C9 · un pago reactiva la cuenta suspendida por impago o cancelación y avisa | `impago morosaDesde: expected [ 'id', 'orgId', … ] to not include 'morosaDesde'` |
| C10 | C10 · la suspensión del operador manda y el fin de prueba no avisa reactivación | pasa ya (bloque 1) |
| C11–C15 | C11 · un pago cierra la mora · C12 · la cancelación del proveedor no corta la mora · C13 · una mora nueva vuelve a avisar la suspensión · C14 · el aviso de mora nombra el plan próximo · C15 · manual: período vencido sin pago abre la mora con su motivo | `Cannot find module '…/src/cobro/morosidad'` |
| C16 | C16 · cobros sincroniza activas, pendientes y pruebas con plan próximo | `Cannot find module '…/src/cobro/morosidad'` |
| C17 | C17 · la consola sincroniza una empresa con la misma función | `expected 'suspendida' to be 'activa'` (la acción `sync` aún no llama a `sincronizar`) |

### RF-24 · `cobro-cambios.test.ts`
| Cn | Caso | Falla con |
|---|---|---|
| C1 | C1 · el cambio de plan queda para el próximo período | `expected undefined to be false` (`GET account` sin `cancelarAlFinal`) |
| C2–C3 | C2 · el plan próximo entra con el período nuevo · C3 · no se baja a un plan con menos miembros que los actuales | `change-plan: {"error":"Ruta no encontrada"}: expected 404 to be 200` / `expected 404 to be 409` |
| C4–C8 | C4 · Mercado Pago: cambiar plan actualiza el monto · C5 · cancelar mantiene el acceso… · C6 · Mercado Pago: cancelar pausa y reanudar autoriza · C7 · reanudar deshace la cancelación… · C8 · si el proveedor falla, la suscripción queda igual | `Ruta no encontrada`: `expected 404 to be 200` (C8: `to be 500`) |
| C9–C14 | C9 · no se reanuda una cancelación vencida ni inexistente · C10 · cancelar dos veces · C11 · sin plan en curso… · C12 · con pago pendiente… · C13 · solo un admin cambia, cancela o reanuda · C14 · plan inexistente | `Ruta no encontrada`: `expected 404 to be 409 / 200 / 403 / 400` |
| C15–C17 | C15 · al fin del período la cancelación suspende la cuenta y avisa · C16 · Mercado Pago: la tarea cancela la preaprobación · C17 · un error del proveedor no suspende, no avisa ni detiene a las demás | `Cannot find module '…/src/cobro/morosidad'` |
| C18 | C18 · las tres rutas están en RUTAS con sesión de empresa | `account/change-plan: expected undefined to be defined` |
| C19–C23 | C19 · no se cambia a un plan oculto · C20 · con una cancelación pendiente… · C21 · un plan a convenir… · C22 · orden de las comprobaciones… · C23 · cambiar, cancelar y reanudar no exigen correo confirmado | `Ruta no encontrada`: `expected 404 to be 400 / 409 / 403 / 200` |
| C24 | C24 · el texto de la regla de miembros está en un solo lugar del código | pasa ya (bloque 1: una sola línea en `plataforma/limites.ts`) |

## Forma que fijan las pruebas (el constructor la sigue)
- **Tareas de RF-23** (la Spec solo las llama «funciones del núcleo con `ahora` como parámetro»; RF-28 las usa): `capabase_core/src/cobro/morosidad.ts`
  exporta **`morosidad(deps, ahora: Date)`** y **`cobros(deps, ahora: Date)`**, asíncronas, con
  `deps = { store, suscripciones, avisos, cobro }` (los del motor: `app.store`, `app.suscripciones`, `app.avisos`, `app.cobro`; las pruebas pasan
  exactamente esas cuatro propiedades, el constructor saca de ahí lo que necesite). Lo que devuelven no se mide.
  El cierre de las cancelaciones vencidas (RF-24) corre dentro de `cobros`; las pruebas de RF-24 lo llaman así (C15 a C17).
- `cobros` sigue sin lanzar si una empresa falla (`console.error`); `morosidad` y `cobros` usan `ahora` y no el reloj para decidir.
- `ahora` y el reloj del sistema valen lo mismo en las pruebas (`vi.setSystemTime`, solo `Date`): `morosaDesde` puede salir de cualquiera de los dos.
- El motor se arma con un `MemoryStore`; Mercado Pago se simula con `fetch` global: la búsqueda `GET <MP_API_URL>/preapproval/search?external_reference=<orgId>`
  devuelve `{ results: [{ id: "pre-123", status: "authorized", external_reference }] }` y todo `PUT` responde 200 (o 500 donde la spec lo pide).
- `EmisorDte`: `emitir(cobro, perfil)` resuelve `null` en el manual (C9); la prueba pasa un perfil con los campos de `perfilFacturacion`.

## Cn sin test vitest (comando de verificación)
- **RF-22 C10** (matriz de aislamiento: `capabase_core/test/aislamiento/casos-historial-cobros.ts`) y **RF-24 C18** (matriz con
  `capabase_core/test/aislamiento/casos-cambios-plan.ts`): el candado del probador no deja escribir `casos-*.ts` (solo `*.test.ts`), así que
  esos dos archivos son del constructor. Verificación: `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` con código 0
  (hoy pasa porque aún no hay rutas nuevas; la matriz se pone roja si el constructor agrega las rutas sin su caso, C4 de la matriz). Lo que sí
  mide la prueba vitest de cada uno: `RUTAS` y el 401 sin sesión (RF-22 C1, RF-24 C18).
- **RF-22 C9** (parte typecheck): `pnpm --filter @capabase/core typecheck` con código 0 (hoy falla solo por los dos exports que crea la spec).
- **RF-24 C24**: el caso de vitest lee `capabase_core/src` y cuenta las líneas con el texto; el comando equivalente de la spec es
  `grep -rn "Quita personas antes de cambiar a este plan" capabase_core/src | wc -l` → `1`.
- RF-24 C18 (diff de `rutas.ts`): `git diff origin/dev...HEAD -- 'capabase_core/src/api/rutas.ts' ':(exclude).fabrica'` con las tres líneas agregadas.

## Candado
Archivos de test creados o tocados (el constructor no puede editarlos):
- `capabase_core/test/historial-cobros.test.ts`
- `capabase_core/test/cobro-morosidad.test.ts`
- `capabase_core/test/cobro-cambios.test.ts`

## Vuelta 2 · corrección del pendiente [probador-rojo]
- `capabase_core/test/historial-cobros.test.ts` (RF-22 · C7): el cuerpo se decodifica como UTF-8 en vez de latin1 (el handler responde `application/json; charset=utf-8`).
- `pnpm --filter @capabase/core exec vitest run test/historial-cobros.test.ts` → 9 pasados / 0 fallidos; `grep -c latin1` del archivo → 0; `pnpm typecheck` en verde.
- Candado: sin cambios, `capabase_core/test/historial-cobros.test.ts`.
