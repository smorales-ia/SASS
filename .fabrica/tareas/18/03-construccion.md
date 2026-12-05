# Construcción · tarea 18 · bloque 7/8 «consola y soporte» (RF-15, RF-16, RF-17) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/consola.ts | A | RF-15: clase `Consola` con `resumen()`, `empresas(filtro)` y `detalle(id)`. Sumas con `sumDecimals`; `cobrosMes` por el lector de `datos/`; cada dato de la empresa por su módulo (suscripciones, límites, avisos, cobros, bitácora). Una fecha `AAAA-MM-DD` cuenta en ese día; un instante, en su mes de Santiago (`santiagoMonth`) |
| capabase_core/src/datos/cobros-plataforma.ts | A | RF-16 (lo comparte RF-15): `cobrosDeTodas` y `cobroPorId`, única lectura de `cobros` entre empresas (lista blanca de RF-03), también de empresas dadas de baja |
| capabase_core/src/plataforma/bitacora.ts | A | RF-16: clase `BitacoraPlataforma`, única puerta a la colección de plataforma (`anotar`, `listar` con el nombre del operador), `anotarEnEmpresa` (`org_audit` por `paraEmpresa`, autor «<nombre> (operador de la plataforma)», «Motivo: …» en el detalle) y `deEmpresa` (los 100 eventos más recientes, para el detalle de RF-15). `exigirMotivo` y su texto únicos para acciones, anular y soporte (S9) |
| capabase_core/src/plataforma/acciones.ts | A | RF-16: clase `AccionesConsola`: las 6 acciones (motivo 400 → empresa 404 → datos 400 → regla 409 → cambio → bitácoras → avisos); avisos `cuenta_suspendida`/`cuenta_reactivada` con período = id del registro de bitácora (S5); crear y editar plan y reintentar aviso con su fila de bitácora sin motivo (S7) |
| capabase_core/src/plataforma/cobros.ts | A | RF-16: clase `CobrosPlataforma`: pago manual (validación de monto, fecha, período y medio; sin `Number`), lista de todas con `empresa` (`""` si ya no existe), anular (manual y no anulado) y factura (PDF por `%PDF-`, guardado en `plataforma/facturas/<cobro>.pdf`, fuera de la carpeta de la empresa para que sobreviva a la baja) |
| capabase_core/src/plataforma/soporte.ts | A | RF-17: `entrarComoSoporte` (motivo, empresa, sesión, dos bitácoras, aviso `soporte_ingreso` con período = id de la sesión y `{fecha}` = día en Santiago con `formatDateLong`; un fallo del aviso va a `console.error` y no frena el ingreso), `sesionDeSoporte` (lector sin datos de acceso + marca `soporte`) y `franjaSoporte` (hora de Santiago `HH:MM`) |
| capabase_core/src/auth/sesiones.ts | M | RF-17: `crearSoporte` (30 min fijos, `uid` = `soporte_<operador>`, marca `soporte`, sin el token) y `validar` devuelve la marca |
| capabase_core/src/plataforma/suscripciones.ts | M | RF-16: `suspender`, `reactivar`, `cambiarPlan`, `extenderPrueba`; la regla 409 y el cambio en un solo `update` |
| capabase_core/src/plataforma/planes.ts | M | RF-16: `todosLosPlanes`, `crearPlan` (409 si el id existe) y `editarPlan` (nunca el id; 404), con una sola validación |
| capabase_core/src/plataforma/operadores.ts | M | RF-16 · C24: fila de bitácora al invitar (solo si sale; `detalle` con el id del registro del enlace, nunca el enlace) y al desactivar. `enviarAlta` devuelve también ese id |
| capabase_core/src/plataforma/cuenta.ts | M | RF-17: franja `soporte` en `GET account` con la sesión de soporte |
| capabase_core/src/avisos/avisos.ts | M | RF-15/RF-16: `paraConsola` (detalle, 100, sin asunto, cuerpo, clave ni enlace), `deTodas` (filtro `estado`, con `empresa`) y `reintentarFallido` (misma `enviarRegistro`; un fallo manual deja `fallido`; 409 para token, no correo o no fallido) |
| capabase_core/src/api/handler.ts | M | 19 rutas de operador tras el corte por IP y la sesión de operador de RF-14; formulario de la factura; `Set-Cookie` de la sesión de soporte (`Max-Age=1800`); regla única de solo lectura: sesión de soporte + método ≠ GET → 403 antes de leer el cuerpo |
| capabase_core/src/api/rutas.ts | M | 19 entradas con `operador: true` y `sesion: true` |
| capabase_core/src/types.ts | M | `Session.soporte`, `SoporteSesion`, `RegistroSesion.soporte`, franja `soporte`, `Cobro`, `EntradaBitacoraPlataforma`, `ResumenPlataforma`, `EmpresaResumen`, `PerfilFacturacion`, `AvisoConsola`, `DetalleEmpresa` |
| capabase_core/src/engine/capabase.ts | M | Solo cableado: construye bitácora, cobros, consola y acciones; `sessionWithId` delega la sesión de soporte en `sesionDeSoporte`; `entrarComoSoporte` delega en `plataforma/soporte.ts` |
| capabase_core/docs/PRIVACIDAD.md | M | RF-16 · C27: §1 tratamiento propio del operador (obligación legal y seguridad); §2 filas de cobros, facturas y bitácora de plataforma; §4 plazo de cobros (hasta 6 años) y de la bitácora de plataforma; §7 qué queda tras la baja y por qué. No quita nada de los bloques 2–4 |

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run test/consola.test.ts test/consola-acciones.test.ts test/consola-catalogo.test.ts test/soporte.test.ts`
desde `capabase_core/` → 4 archivos, 59 casos, todos en verde.

- RF-15 · C1–C15, C20, C21 → `capabase_core/test/consola.test.ts` › «C1 · …» … «C21 · …» (verdes).
- RF-15 · C16 → suite `aislamiento` dentro de `pnpm --filter @capabase/core test` (30 archivos, 412 casos, verde).
- RF-15 · C17 → `grep -nE "parseFloat|parseInt|Number\(" …/consola.ts` sin salida (código 1); `grep -c sumDecimals` = 3; en `capabase.ts` = 0.
- RF-15 · C18 → `grep -rlE "[\"']suscripciones[\"']"` imprime solo `plataforma/suscripciones.ts`; el de `avisos` no imprime nada.
- RF-15 · C19 / RF-16 · C29 / RF-17 · C19 → `pnpm --filter @capabase/core test` (412 verdes) y `pnpm --filter capausuario_nicho_juridico test` (3 verdes); los cuatro tests de C19 no se tocaron.
- RF-16 · C1–C13 → `capabase_core/test/consola-acciones.test.ts`; C14–C26 → `capabase_core/test/consola-catalogo.test.ts` (verdes).
- RF-16 · C27 → los cinco `grep -c` sobre `PRIVACIDAD.md` imprimen `1` cada uno.
- RF-16 · C28 → `grep -rl "bitacora_plataforma" capabase_core/src` = solo `plataforma/bitacora.ts`; sin `Number(` en `plataforma/cobros.ts` ni `datos/cobros-plataforma.ts`.
- RF-17 · C1–C16 → `capabase_core/test/soporte.test.ts` (verdes).
- RF-17 · C17 → `grep -rlE "[\"']sesiones[\"']"` = solo `auth/sesiones.ts`; C18 → solo `plataforma/bitacora.ts`.
- `pnpm typecheck`: los tres paquetes `Done`. `pnpm brain:check`: `ERRORES (0)`. `base-vigente.mjs revisar`: `SIN PLANTILLAS`, código 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- El registro de la sesión de soporte guarda además `soporte.operador` (nombre del operador) junto a `operadorId`, `motivo` y `hasta`
  (diseño §3): así `GET auth/me` y la franja no leen la colección de operadores, que solo abre `plataforma/operadores.ts`.
- `soporte.ts` lleva su propio cálculo de día y hora en America/Santiago (`Intl.DateTimeFormat`): el `diaEnSantiago` que ya existe es
  privado de `avisos/contrasena.ts` y `util/chile.ts`, donde iría compartido, no está en §4 (FA-128: nota, no cambio). Propuesta para INT-1
  u otra tarea: exportar un `santiagoDia`/`santiagoHora` de `util/chile.ts` y usarlo en los dos lugares.
- El `{enlace}` de `cuenta_suspendida` arma `CAPABASE_APP_URL` + `/configuracion/plan` en `acciones.ts`: la misma lectura de la variable
  está en `tokenLink` (`auth/tokens.ts`, fuera de §4) y solo sirve para enlaces con token.
- Nombres de `accion` en la bitácora de plataforma para lo que no es una de las 7 rutas con nombre fijo (la spec no los fija):
  `crear-plan`, `editar-plan`, `anular-cobro`, `factura`, `reintentar-aviso`, `invitar-operador`, `desactivar-operador`.
- `Operadores.invitar(email, actor?)`: el actor es opcional para no cambiar las llamadas existentes; la ruta siempre lo pasa.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
