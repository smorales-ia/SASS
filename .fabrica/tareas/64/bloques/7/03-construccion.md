# Construcción · tarea 64 · bloque 7/7 (INT-1) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `capabase_core/src/engine/capabase.ts` | M | `ResultadoGoogle` suma `{ tipo: "segundo_factor", paso }`. `entrarConGoogle`, con la persona que ya tiene cuenta, después de los términos y de la limpieza de RF-50 · P6, llama a `segundoFactor.pasoAlEntrar` (la misma decisión que usa `entrar`). Si hay paso, no abre la sesión y devuelve el paso. Orden: términos → segundo factor → sesión (C1–C3, C5, C24, C25) |
| `capabase_core/src/api/handler.ts` | M | La vuelta de Google con `segundo_factor` responde 303 a `/entrar?volver=<volver>#<paso>`: el paso va en el fragmento (`URLSearchParams` del paso de RF-51) y la consulta solo lleva `volver` (S1). `POST auth/google/cuenta` llama a `intentos.pedidoPorIp("crear-cuenta", ip)` tras el chequeo de mismo origen y de registro abierto, y antes de leer la cookie del alta y el cuerpo. Así cuenta en los mismos 5 por hora por IP de `auth/register`, también los 400 y 409 (C6, S3) |
| `capa_estructura_sass/src/acceso/paginas.tsx` | M | `PaginaEntrar` lee el fragmento una sola vez al montarse (`useUnaVez`, seguro bajo StrictMode). Si trae `segundoFactor`, `challenge` o `secret`, lo borra de la barra con `history.replaceState(history.state, "", pathname + search)`, así la ruta y la consulta quedan intactas. Con `codigo` + `challenge`, o con `inscribir` + `challenge` + `secret` + `otpauth`, muestra el paso del código o el de la inscripción. Con otro modo, sigue el formulario de siempre (C15). Tras «Aceptar y continuar», el paso que trae la respuesta ya lo atendía `trasEntrar` (C14) |

No se tocó ninguna fila «si un bloque quedó parcial»: los bloques 1 a 6 cerraron `listo` (tanda.md).

## Criterios → test que lo cubre
Todos en verde en local (`pnpm --filter <paquete> exec vitest run <archivo>`): núcleo 14/14, pantallas 6/6, nicho 3/3.
- INT-1 · C1 → `capabase_core/test/integracion-acceso-venta.test.ts` › «C1 · Google con el factor activo pide el código»
- INT-1 · C2 → idem › «C2 · Google con la empresa que exige el factor lo inscribe»
- INT-1 · C3 → idem › «C3 · Google: primero términos, después el código»
- INT-1 · C4 → idem › «C4 · contraseña: primero términos, después el código»
- INT-1 · C5 → idem › «C5 · las sesiones de Google y del código se cierran por inactividad»
- INT-1 · C6 → idem › «C6 · crear cuenta con Google cuenta en los 5 por hora por IP»
- INT-1 · C7 → `capa_estructura_sass/src/integracion/cierre2.test.tsx` › «C7 · Seguridad por rol con segundo factor e inactividad»
- INT-1 · C8 → núcleo › «C8 · rol, empresa y consola en las rutas de la tanda»
- INT-1 · C9 → núcleo › «C9 · RUTAS final de la tanda». El comando citado entra en la suite completa del núcleo: 82 archivos y 990 casos en verde
- INT-1 · C10 → `capausuario_nicho_juridico/cierre2-integracion.test.ts` › «C10 · páginas públicas de la tanda y las que piden sesión»
- INT-1 · C11 a C15 → `cierre2.test.tsx` › «C11 …», «C12 …», «C13 …», «C14 …», «C15 · Entrar toma el paso que deja la vuelta de Google»
- INT-1 · C16 → nicho › «C16 · el nicho pasa los enlaces legales y la unidad»
- INT-1 · C17 → núcleo › «C17 · el original del trabajo se sirve en línea con su CSP» y nicho › «C17 · la API también lleva la CSP de los nichos»
- INT-1 · C18 a C20 → núcleo › «C18 …», «C19 …», «C20 …»
- INT-1 · C24 → núcleo › «C24 · Google limpia una cuenta sin confirmar y respeta la exigencia»
- INT-1 · C25 → núcleo › «C25 · desactivar el factor cambia lo que pide Google»
- INT-1 · C21 (comandos; los mide el gate y el auditor). Corridos en local:
  - `pnpm --filter @capabase/core test`: 82 archivos y 990 casos en verde.
  - `pnpm --filter @capabase/estructura test`: 52 archivos y 282 casos en verde.
  - `pnpm --filter capausuario_nicho_juridico test`: 14 archivos y 32 casos en verde.
  - `pnpm --filter capausuario_nicho_generico test`: 6 archivos y 14 casos en verde.
  - `pnpm typecheck`: los 4 paquetes terminan en Done.
  - `pnpm build`: no lo corrí; queda para el gate.
- INT-1 · C22: es del gate y del auditor. No toqué ninguno de esos archivos.
- INT-1 · C23: `git diff origin/dev...HEAD --stat -- <los seis archivos> ':(exclude).fabrica'` sale vacío.

Otros controles:
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/64/01-spec.md` sale 0 («SIN PLANTILLAS»).
- `pnpm lint` termina en Done.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. Los 3 archivos tocados están en §4. `capabase_core/src/auth/google.ts` y `auth/segundo-factor.ts` no hicieron falta: la decisión ya se exporta como `SegundoFactor.pasoAlEntrar` y se reutiliza (FA-125).

## Notas (FA-128, sin cambio)
- En la vuelta de Google por invitación (`aceptarConGoogle`) no se pide el segundo factor aunque la empresa lo exija. La spec lo deja fuera a propósito (§3 NO, `01-spec-RF-51.md` S4: aceptar una invitación abre la sesión como hoy).
- Riesgo esperado alto: el cambio toca `capabase_core/src/api/**` y `src/engine/**`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
