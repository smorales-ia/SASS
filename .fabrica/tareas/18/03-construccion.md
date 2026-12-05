# Construcción · tarea 18 · bloque 5/8 · vuelta 1
Estado: LISTA

Bloque 5/8 «planes, límites y estado» (RF-10, RF-11, RF-12, RF-13). Solo núcleo: motor, API y un caso de la matriz.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/planes.ts | A | RF-10: los tres planes de partida (único lugar de «Inicial», «Profesional», «Empresa»); `sembrarPlanes` siembra solo si `planes` está vacía y tolera el «Duplicado» de un arranque en paralelo; `planesVisibles` (visibles por `orden` numérico, solo los 7 campos con `planPublico`); `planPorId` |
| capabase_core/src/plataforma/suscripciones.ts | A | RF-11: única puerta a `suscripciones` (por `paraEmpresa`). `crearPrueba` con `CAPABASE_PLAN_PRUEBA` (`profesional`) y `CAPABASE_DIAS_PRUEBA` (14); `deEmpresa` crea la faltante una sola vez (id derivado de la empresa + promesa en curso por empresa; el «Duplicado» de otro servidor se resuelve releyendo); `borrarDeEmpresa` |
| capabase_core/src/plataforma/cuenta.ts | A | RF-11: arma `GET account` (estado, motivo, plan, período, días restantes con `ceil` y piso 0, uso por las funciones de `limites.ts`, límites del plan, franjas). Importa el texto de la franja suspendida de `solo-lectura.ts` (RF-13 §4) |
| capabase_core/src/plataforma/limites.ts | A | RF-12: `trabajosDelMes` (jobs por `paraEmpresa` con `createdAt` en el mes de Santiago), `miembrosDe` (`users` con filtro `{ orgId }` + `listTokens` de invitaciones vigentes), `limitesDe`, y los dos 402 con su código y mensaje |
| capabase_core/src/plataforma/solo-lectura.ts | A | RF-13: el texto y el código `cuenta_suspendida` y `exigirCuentaActiva`, que lee el estado por `suscripciones.ts` y lanza el 402 |
| capabase_core/src/util/chile.ts | M | RF-12: `santiagoMonth(fecha)` → «AAAA-MM» con `Intl` y `timeZone: "America/Santiago"` (sin dependencias; cubre el cambio de horario) |
| capabase_core/src/types.ts | M | `Plan`, `EstadoCuenta`, `MotivoSuspension`, `Suscripcion`, `Franja`, `Cuenta` |
| capabase_core/src/engine/capabase.ts | M | solo cableado: `init` llama a `sembrarPlanes`; `createAccount` a `suscripciones.crearPrueba`; `account(s)` delega en `cuentaDe`; `deleteOrg` a `suscripciones.borrarDeEmpresa`; `createJob` e `invite` llaman a `exigirCupoTrabajos` / `exigirCupoMiembros` tras el rol; los 22 métodos de mutación de los cuatro grupos (las 24 rutas: PATCH y PUT de un ítem comparten método, igual que PUT y POST de la plantilla) llaman a `exigirCuentaActiva` en su primera línea (no `removeMember` ni `cancelInvitation`) |
| capabase_core/src/api/handler.ts | M | `GET plans` en la zona pública (llama a `planesVisibles(app.store)`) y `GET account` con sesión (`app.account(s)`) |
| capabase_core/src/api/rutas.ts | M | `pub("GET", "plans")` y `emp("GET", "account")` |
| capabase_core/test/aislamiento/casos-cuenta.ts | A | RF-11 C13: caso `GET account` (propio, lectura) y `fotoA` con la suscripción de A; comprueba además que la cuenta de B no trae el id de la suscripción de A ni el id de A |

No toqué `capabase_core/src/cuentas/invitaciones.ts`: `POST team`, `reset-link` y `resend` ya pasan por métodos de `capabase.ts` (§4 de RF-13 lo deja condicional).

## Criterios → test que lo cubre
Todos verdes en local: `pnpm --filter @capabase/core exec vitest run test/planes.test.ts test/suscripcion.test.ts test/limites.test.ts test/solo-lectura.test.ts test/aislamiento.test.ts` → 5 archivos, 62 pruebas, 0 fallas.
- RF-10 · C1…C10 → `capabase_core/test/planes.test.ts` › «C1 …» a «C10 …» (C4 con MemoryStore y PostgresStore)
- RF-10 · C11 → `pnpm --filter @capabase/core exec vitest run aislamiento -t "C1 ·" --reporter=verbose`: código 0, «C1 · RUTAS contiene…» con FileStore y PostgresStore
- RF-10 · C12 → `grep -rlE '"(Inicial|Profesional|Empresa)"' capabase_core/src` → solo `capabase_core/src/plataforma/planes.ts`
- RF-10 · C13, RF-11 · C15 (dos primeros), RF-12 · C10, RF-13 · C9 → `pnpm --filter @capabase/core test` (24 archivos, 326 pruebas, código 0) y `pnpm --filter capausuario_nicho_juridico test` (código 0)
- RF-11 · C1…C12 y C16 → `capabase_core/test/suscripcion.test.ts` › «C1 …» a «C12 …» y «C16 …»
- RF-11 · C13 → matriz `aislamiento.test.ts` (C4 completitud, C5, C7, C8) con `casos-cuenta.ts`, FileStore y PostgresStore, código 0
- RF-11 · C14 → `grep -rlE "[\"']suscripciones[\"']" capabase_core/src` → solo `capabase_core/src/plataforma/suscripciones.ts`; matriz C10 en verde
- RF-11 · C15 (tercero) → el `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts … ':(exclude).fabrica'` sin salida (tampoco hay cambios sin commitear en esos archivos)
- RF-12 · C1…C8, C11…C15 → `capabase_core/test/limites.test.ts` › «C1 …» a «C15 …»
- RF-12 · C9 → con `grep -rl` (los archivos nuevos aún no están en el índice de git, `git grep` los verá al commitear): solo `capabase_core/src/plataforma/limites.ts`
- RF-12 · C16 → el `grep -nE …` sobre `limites.ts` no imprime nada (código 1)
- RF-13 · C1…C7 → `capabase_core/test/solo-lectura.test.ts` › «C1 …» a «C7 …»
- RF-13 · C8 → `grep -rn "Tu cuenta está suspendida: puedes ver y exportar tus datos" capabase_core/src | wc -l` → `1`; `grep -rln` → solo `solo-lectura.ts`
- RF-13 · C10 → `grep -cE "HttpError\(402|[\"']suspendida[\"']" capabase_core/src/engine/capabase.ts` → `0`
- Además: `pnpm typecheck` sin errores (3 paquetes), `pnpm lint` sin errores, `node scripts/fabrica/alcance.mjs verificar 18` CE1–CE3 OK, `base-vigente.mjs revisar` sale 0 (sin plantillas).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno de alcance. Decisiones que la spec dejaba al constructor:
  - Fechas de la suscripción en ISO 8601 (RF-11 S1). Id de la suscripción derivado de la empresa (`sus_<orgId>`): así dos creaciones a la vez, en un proceso o en dos servidores, chocan en el mismo id y nunca quedan dos (RF-11 C12 y su riesgo de concurrencia).
  - `pruebaDiasRestantes` = días que faltan redondeados hacia arriba, con piso 0 (RF-11 S9 no fija el redondeo).
  - Un plan que ya no está en el catálogo (id de `CAPABASE_PLAN_PRUEBA` inexistente u operador que lo quitó): `GET account` entrega `plan: null` y `limites: null`, y los límites de RF-12 no se aplican (el código no puede inventar números, RN-07). Ningún Cn lo fija (RF-11 S11).
  - `CAPABASE_DIAS_PRUEBA` que no es un entero positivo → 14 (RF-11 S11).
  - En `capabase.ts` las llamadas de RF-13 van en la primera línea de cada mutación (antes del 403 de rol), y las de RF-12 después del rol y del correo verificado (RF-12 S6, RF-13 S5: el orden no se fija).

## Notas fuera de alcance (FA-128)
- Reinvitar un correo que ya tiene una invitación pendiente, con la empresa en su límite de `miembros`, responde 402 aunque la nueva invitación reemplazaría a la anterior (cuenta la pendiente). Ningún Cn lo mide; para esa acción existe `POST team/invitations/:id/resend`, que no pasa por el límite.
- `stats` (`thisMonth`) sigue contando el mes en UTC: no es de este bloque.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
