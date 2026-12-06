# Construcción · tarea 22 · bloque 2/6 (RF-21 · Mercado Pago) · vuelta 2
Estado: LISTA

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/api/handler.ts | M | Constante `TOPE_NOTIFICACION = 64 * 1024` junto a `MARGEN_MULTIPART` y, en `POST cobro/:proveedor/notificacion`, después de `proveedorDeRuta(p.proveedor)` y antes de `await req.text()`: si `content-length` es un número finito mayor que el tope → `HttpError(400, "La notificación es demasiado grande")`. Sin la cabecera (`Number(null)` = 0) el cuerpo se lee igual. No usa `exigirLargo` porque su texto habla de un archivo. |

Lo de la vuelta 1 (`cobro/mercadopago.ts` A, `cobro/proveedor.ts` M, `engine/capabase.ts` M, el resto de `api/handler.ts` M) sigue igual; su detalle está en el commit 6292f88.

## Criterios → test que lo cubre
Sin cambios respecto de la vuelta 1: C1..C27 en `capabase_core/test/cobro-mercadopago.test.ts`, con el nombre de caso «Cn · …» de la spec (C13 y C26 además con sus `grep`, C27 con la batería `describe("mercadopago")`).
- `pnpm --filter @capabase/core exec vitest run cobro-mercadopago` → 32 passed (32).
- `pnpm --filter @capabase/core test` → 37 archivos, 542 pruebas en verde.
- `pnpm --filter @capabase/core typecheck` y `pnpm typecheck` → sin errores.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/22/01-spec.md` → «SIN PLANTILLAS», código 0.

## Pendientes del aprobador
- [rev-seguridad] handler.ts — tope de la notificación por `content-length` antes de `req.text()`: atendido como pedía el pendiente. `grep -n "TOPE_NOTIFICACION" capabase_core/src/api/handler.ts` → línea 67 (constante) y línea 177 (uso, antes de `req.text()` en la línea 180, en la ruta de notificación). Mensaje sin signos de exclamación. Sin tocar tests ni archivos fuera de §4.

## Desvíos
- Ninguno en esta vuelta. Los de la vuelta 1 siguen (ver commit 6292f88): `{ producto }` en `cobroFromEnv`, aviso del log con los nombres de las variables que faltan, `faltantesMercadoPago`, `Error` genérico si `iniciar` recibe una empresa sin correo, `diaEnSantiago` local, `motivo` fijo de `pago_rechazado`, `idExterno` `<id>:cancelada`, texto del 401 de firma.

## Notas fuera de alcance (FA-128)
- No agregué un test propio del 400 por tamaño: el pendiente pedía no tocar tests ni salir de §4. Si se quiere fijar, cabe un caso en un archivo propio del núcleo en una vuelta o tarea posterior.
- [rev-seguridad · baja] `cobro/mercadopago/vuelta` pública y sin límite de intentos: decide el responsable (tope por IP con `auth/intentos.ts`, o una vuelta sin consulta). Para «Pendientes» del PR.
- [rev-código · baja] mensaje «Mercado Pago respondió <status> sin un JSON válido» frente al canónico «Mercado Pago respondió <status>»; y `diaEnSantiago` repetida tres veces en el núcleo (candidata a `util/chile.ts` en una tarea propia).
- La Spec no regula dos preaprobaciones abiertas si se contrata dos veces desde `prueba` antes de pagar (spec §8).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
