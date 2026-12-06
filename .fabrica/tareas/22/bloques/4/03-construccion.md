# Construcción · tarea 22 · bloque 4/6 (RF-28 tareas programadas) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/tareas/tareas.ts | A | `TAREAS` (8, en orden), `claveCandado` (día/hora de Santiago con `Intl`, `hourCycle: "h23"`), `NO_AUTORIZADO` (única aparición de «No autorizado»), `exigirSecretoCron` (404 sin variable o en blanco; 401 sin Bearer válido; `timingSafeEqual` sobre SHA-256, mismo largo siempre) y la clase `Tareas` (`correr(ahora, { solo })`, candado en `tareas_corridas` con `get` + `insert` que choca con «Duplicado», un `Set` en proceso para dos llamadas a la vez, error → `console.error` con el nombre, borra su candado y sigue; el resumen no lleva el mensaje) |
| capabase_core/src/tareas/prueba.ts | A | `cerrarPruebas({ store, suscripciones }, ahora)` → `{ suspendidas }`: único cierre de prueba, sin avisos; error por empresa al log y sigue |
| capabase_core/src/tareas/cuota.ts | A | `avisarCuota`: solo el umbral más alto (`umbralCuota`), período = mes de Santiago, datos del texto de RF-30 y `enlace` = `enlaceApp(PANTALLA_PLAN)` (reutiliza `plataforma/acciones.ts`, `trabajosDelMes`, `planPorId`); detalle `{ enUmbral }` |
| capabase_core/src/tareas/limpieza.ts | A | `limpiar`: llama a los tres borrados de `auth/` y junta `{ tokens, sesiones, intentos }` |
| capabase_core/src/auth/tokens.ts | M | `deleteExpiredTokens(store, ahora)`: `expira` ≤ `ahora`, cualquier estado; cabecera nombra la tarea |
| capabase_core/src/auth/sesiones.ts | M | `Sesiones.borrarVencidas(ahora)`: `expira` < `ahora` − 30 días, revocadas o no |
| capabase_core/src/auth/intentos.ts | M | `Intentos.borrarViejos(ahora)`: ventana vencida y sin bloqueo vigente |
| capabase_core/src/plataforma/suscripciones.ts | M | `cerrarPrueba(orgId, ahora)`: regla (`prueba` y `pruebaHasta` ≤ `ahora`) dentro del `update`; devuelve si cambió; cabecera lo nombra |
| capabase_core/src/plataforma/operadores.ts | M | Solo el comentario de cabecera: `POST plataforma/tareas` fuera de `CAPABASE_OPERADOR_IPS` |
| capabase_core/src/engine/capabase.ts | M | `readonly tareas: Tareas` con los 8 cuerpos (`bienvenida` vacía hasta RF-33); `init()` corre las diarias en vez de solo `purgeExpired` |
| capabase_core/src/api/rutas.ts | M | `opr("POST", "plataforma/tareas", false)` |
| capabase_core/src/api/handler.ts | M | Acción en `operadorSinSesion` y atención antes de `exigirIp` solo para esa clave de ruta |
| capabase_core/docs/PRIVACIDAD.md | M | §4: purga también como tarea diaria `purga`; filas de Sesiones, Enlaces de un solo uso e Intentos fallidos de ingreso |

No toqué los tests del candado (`tareas.test.ts`, `integracion-consola.test.ts`).

## Criterios → test que lo cubre
Comando: `pnpm --filter @capabase/core exec vitest run test/tareas.test.ts test/integracion-consola.test.ts` → 2 archivos, 31/31 en verde (también con `TZ=UTC`).
- C1–C8 → `tareas.test.ts` › «C1 …» a «C8 …» (verde)
- C9–C12 → `tareas.test.ts` › «C9 …» a «C12 …» (verde)
- C13 → `tareas.test.ts` › «C13 …» e `integracion-consola.test.ts` › «C12 · la consola rechaza la sesión de una empresa» (verde)
- C14 → `grep -c "timingSafeEqual" capabase_core/src/tareas/tareas.ts` → 2
- C15 → `grep -rn '"No autorizado"' capabase_core/src` → 1 línea, `capabase_core/src/tareas/tareas.ts:35`
- C16 → `grep -n "plataforma/tareas" capabase_core/src/plataforma/operadores.ts` → línea 16 (primer `import` en la 19)
- C17–C18 → `tareas.test.ts` › «C17 …», «C18 …» (verde)
- C19–C27 → `tareas.test.ts` › «C19 …» a «C27 …» (verde)
- C28 → primer grep: 3 líneas (82, 83, 84, entre `## 4.` y `## 5.`); segundo: 1 línea (76, fila de trabajos)

Además: suite completa del núcleo `pnpm --filter @capabase/core test` → 41 archivos, 616/616 en verde (incluye `aislamiento.test.ts` y `operadores.test.ts`); jurídico 3/3; `pnpm typecheck` sin errores; `pnpm lint` sin errores; `pnpm brain:check` 0 errores; `alcance.mjs verificar 22` CUMPLE; `base-vigente.mjs revisar` sale 0 (sin plantillas).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `MemoryStore.insert` no rechaza un id repetido (sí lo hacen `FileStore` y `PostgresStore`), y `store/` no está en §4. Por eso el candado mira primero con `get` y guarda en un `Set` del proceso las claves que está tomando; entre servidores manda el «Duplicado» del `insert`. Sin cambiar el store.
- Lo que devuelve un cuerpo va como `detalle` solo si no es `undefined` (`purga` y `bienvenida` salen sin `detalle`).
- `inicio` y `fin` del candado son el reloj del servidor al correr, no `ahora` (la spec dice «ISO UTC» sin decir de qué instante).

## Notas fuera de alcance (FA-128)
- Al arrancar, con un proveedor de cobro que no es `manual`, la tarea `cobros` consulta al proveedor una vez por día y por base (el candado lo limita). Es lo que pide P4; lo anoto por el riesgo de red al desplegar.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
