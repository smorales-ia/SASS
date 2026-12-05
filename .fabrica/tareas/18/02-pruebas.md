# Pruebas · tarea 18 · bloque 7/8 · consola y soporte (RF-15, RF-16, RF-17)

Comando corrido (desde `capabase_core/`, con `node_modules` ya instalado):

`pnpm exec vitest run test/consola.test.ts test/consola-acciones.test.ts test/consola-catalogo.test.ts test/soporte.test.ts`

Resumen: 4 archivos, 59 casos: **56 fallidos, 3 pasados**. `pnpm typecheck` (raíz): sin errores en los archivos del bloque (los tres
paquetes terminan en `Done`).

Los 3 que pasan hoy lo hacen porque el comportamiento ya existe y la spec lo exige tal cual (guardan que el cambio no lo rompa):
RF-15 · C11 (sin sesión de operador, 401), RF-16 · C2 (401 y 404 por IP, sin efectos) y RF-17 · C14 (solo un operador entra, 401).

Los demás fallan por la razón correcta: las rutas `plataforma/summary|orgs|…`, `…/impersonate` y las 15 de RF-16 no existen, así que
con la sesión de operador el handler responde `404 Ruta no encontrada` donde el criterio espera 200, 201, 400, 409 o 404 «La organización
no existe»; las pruebas de `RUTAS` fallan por la entrada que falta; las de bitácora, por la colección `bitacora_plataforma` vacía.

## RF-15 · `capabase_core/test/consola.test.ts`
| Cn | Caso | Falla con |
|---|---|---|
| C1 | «C1 · resumen de la plataforma» | `expected 404 to be 200` |
| C2 | «C2 · las sumas son exactas» | `expected 404 to be 200` |
| C3 | «C3 · sin empresas» | `expected 404 to be 200` |
| C4 | «C4 · lista de empresas con sus columnas» | `expected 404 to be 200` |
| C5 | «C5 · búsqueda y filtros» | `?estado=activa: expected 404 to be 200` |
| C6 | «C6 · detalle de una empresa» | `expected 404 to be 200` |
| C7 | «C7 · el detalle no mezcla empresas» | `expected 404 to be 200` |
| C8 | «C8 · sin datos sensibles» | `expected 404 to be 200` |
| C9 | «C9 · bitácora y avisos, los 100 más recientes» | `expected 404 to be 200` |
| C10 | «C10 · empresa inexistente responde 404» | `expected '{"error":"Ruta no encontrada"}' to be '{"error":"La organización no existe"}'` |
| C11 | «C11 · sin sesión de operador responde 401» | pasa hoy (401 ya existe) |
| C12 | «C12 · empresa sin suscripción se ve con la de RF-11» | `expected 404 to be 200` |
| C13 | «C13 · la consola solo lee» | `plataforma/summary: expected 404 to be 200` |
| C14 | «C14 · un error inesperado responde el 500 genérico» | `expected 404 to be 500` |
| C15 | «C15 · las tres rutas están en RUTAS con la marca de operador» | `plataforma/summary: expected [] to have a length of 1 but got +0` |
| C20 | «C20 · desde una IP no permitida responde 404» | `plataforma/summary: expected 404 to be 200` (la parte de 404 por IP ya se cumple) |
| C21 | «C21 · los cobros de una empresa dada de baja siguen en cobros del mes» | `expected 404 to be 200` |

## RF-16 · `capabase_core/test/consola-acciones.test.ts` (C1…C13)
| Cn | Caso | Falla con |
|---|---|---|
| C1 | «C1 · las 15 rutas de la consola están en RUTAS con la marca de operador» | `POST plataforma/orgs/:id/suspend: expected [] to have a length of 1` |
| C2 | «C2 · sin sesión de operador activa o desde otra IP, sin efectos» | pasa hoy (401 y 404 por IP ya existen) |
| C3 | «C3 · suspender con motivo deja las dos bitácoras» | `expected 404 to be 200` |
| C4 | «C4 · suspender avisa a los admins con el motivo escrito» | `expected 404 to be 200` |
| C5 | «C5 · reactivar deja la cuenta activa y avisa» | `expected 404 to be 200` |
| C6 | «C6 · suspender dos veces o reactivar sin suspender da 409» | `expected 404 to be 200` |
| C7 | «C7 · cambiar el plan de una empresa desde ya» | `empresa: expected 404 to be 200` |
| C8 | «C8 · extender la prueba» | `expected 404 to be 200` |
| C9 | «C9 · registrar un pago manual» | `expected 404 to be 201` |
| C10 | «C10 · un pago con datos inválidos no se registra» | `{"monto":45000}: expected 404 to be 400` |
| C11 | «C11 · sin motivo no hay acción (RN-04)» | `suspend undefined: expected 404 to be 400` |
| C12 | «C12 · empresa inexistente da 404» | `expected '{"error":"Ruta no encontrada"}' to be '{"error":"La organización no existe"}'` |
| C13 | «C13 · sincronizar con cobro manual no cambia nada y queda en bitácora» | `expected 404 to be 200` |

## RF-16 · `capabase_core/test/consola-catalogo.test.ts` (C14…C26)
| Cn | Caso | Falla con |
|---|---|---|
| C14 | «C14 · crear un plan y verlo en la consola» | `expected 404 to be 201` |
| C15 | «C15 · un plan inválido no se crea» | `precio con punto de miles: expected 404 to be 400` |
| C16 | «C16 · editar y ocultar un plan, nunca borrarlo» | `expected 404 to be 200` |
| C17 | «C17 · cobros de todas las empresas con filtros» | `expected 404 to be 201` (el pago de A, de preparación) |
| C18 | «C18 · anular un cobro manual» | `expected 404 to be 201` (ídem) |
| C19 | «C19 · registrar folio y PDF de la factura» | `expected 404 to be 201` (ídem) |
| C20 | «C20 · avisos de todas las empresas sin cuerpo» | `expected 404 to be 200` |
| C21 | «C21 · reintentar un aviso fallido» | `expected 404 to be 200` (suspender, de preparación) |
| C22 | «C22 · un correo con token no se reintenta» | `verificar_correo: expected 404 to be 409` |
| C23 | «C23 · bitácora de plataforma de la más reciente a la más antigua» | `expected 404 to be 200` |
| C24 | «C24 · invitar y desactivar operadores queda en la bitácora» | `expected [] to have a length of 2 but got +0` |
| C25 | «C25 · la baja de la empresa conserva sus cobros y la bitácora de plataforma» | `expected 404 to be 201` (pago de A, de preparación) |
| C26 | «C26 · la bitácora de plataforma no guarda datos de personas de la empresa» | `expected 404 to be 200` |

## RF-17 · `capabase_core/test/soporte.test.ts` (C1…C16)
| Cn | Caso | Falla con |
|---|---|---|
| C1 | «C1 · entrar como soporte crea la sesión marcada» | `expected 404 to be 200` |
| C2 | «C2 · la sesión de soporte es lector de la empresa» | `expected 404 to be 200` |
| C3 | «C3 · soporte ve los datos de la empresa» | `expected 404 to be 200` |
| C4 | «C4 · soporte no ve otra empresa» | `expected 404 to be 200` |
| C5 | «C5 · 30 minutos sin renovar» | `expected 404 to be 200` |
| C6 | «C6 · solo lectura en toda mutación» | `expected 404 to be 200` |
| C7 | «C7 · una sesión normal no queda en solo lectura» | `expected 404 to be 200` |
| C8 | «C8 · el ingreso queda en la bitácora de la empresa» | `expected 404 to be 200` |
| C9 | «C9 · el ingreso queda en la bitácora de plataforma» | `expected 404 to be 200` |
| C10 | «C10 · se avisa a los admins» | `expected 404 to be 200` |
| C11 | «C11 · un correo que falla no frena el ingreso» | `expected 404 to be 200` |
| C12 | «C12 · franja de la sesión de soporte» | `expected 404 to be 200` |
| C13 | «C13 · sin motivo o sin empresa no entra» | `{}: expected 404 to be 400` |
| C14 | «C14 · solo un operador entra como soporte» | pasa hoy (401 ya existe) |
| C15 | «C15 · fuera de las IP permitidas no hay consola» | `expected 404 to be 200` (la segunda entrada, desde la IP permitida) |
| C16 | «C16 · la ruta de soporte está en RUTAS como ruta de operador» | `expected [] to have a length of 1 but got +0` |

## Cn sin test de vitest (se miden con comandos de la spec)
- RF-15 · C16 (`pnpm --filter @capabase/core exec vitest run aislamiento`), C17 y C18 (grep), C19 (suites completas y `git diff`).
- RF-16 · C27 (cinco `grep -c` sobre `PRIVACIDAD.md`: un `.md`), C28 (dos `grep`), C29 (suites completas).
- RF-17 · C17 y C18 (`grep -rlE` de dónde se abren `sesiones` y `bitacora_plataforma`), C19 (suites completas y `git diff`).

## Supuestos y desviaciones del test frente al texto de la spec (para el constructor y el auditor)
- Las listas de la consola (`GET plataforma/payments`, `notifications`, `audit`) se prueban con la forma `{ items: [...] }` (la spec la
  fija solo para `plans`; las demás siguen la de `GET jobs` y `GET plans`). Cada ítem de cobros lleva `orgId`, `empresa`, `monto`;
  el de avisos, `id`, `empresa`, `estado`, `intentos`, `error?`; el de bitácora, `accion`, `orgId?`, `motivo` y el nombre del operador
  en algún campo (se mide con `JSON.stringify`).
- RF-16 · C20: el registro de cada empresa ya deja avisos (verificación de correo, RF-06) y el criterio dice «los 2 avisos»; el
  caso borra esos avisos de preparación antes de insertar los suyos.
- RF-16 · C18: la quinta llamada (`cob_inexistente`) usa `{ estado: "anulado", motivo }`: el 404 por cobro inexistente.
- RF-15 · C14 y soporte C11: el `500` y el correo caído escriben `console.error`; el caso lo silencia con `vi.spyOn`.
- Las pruebas fijan el reloj con `vi.useFakeTimers({ toFake: ["Date"] })` y obtienen la cookie de operador con
  `entrarComoOperador` (ayudante de RF-14, ya existente).

## Candado
Archivos de test creados (el constructor no puede editarlos):
- `capabase_core/test/consola.test.ts`
- `capabase_core/test/consola-acciones.test.ts`
- `capabase_core/test/consola-catalogo.test.ts`
- `capabase_core/test/soporte.test.ts`
