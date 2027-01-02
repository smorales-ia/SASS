# Construcción · tarea 153 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `capabase_core/src/plataforma/operadores.ts` | M | `arrancar`: se quitó el `console.info` que escribía `enviado.enlace`. Con proveedor efectivo `consola` (y el enlace creado) sale un `console.warn` que avisa «falta configurar el correo (CORREO_PROVEEDOR con sus variables)…» sin el enlace, el token ni el correo. `invitar`: `enlace` solo si `correo.proveedor === "consola"` y `process.env.NODE_ENV !== "production"` (se lee en cada llamada, como `handler.ts:56`). Comentarios de los dos métodos con la regla nueva (RF-14). |
| `capabase_core/src/client-types.ts` | M | comentario de `InvitacionOperador`: «`enlace` llega solo con el proveedor de correo `consola` y `NODE_ENV` distinto de `production`». |

`capabase_core/test/operadores.test.ts` (candado) no lo toqué: lo cambió el probador-rojo.

## Criterios → test que lo cubre
Verde en local con `pnpm exec vitest run test/operadores.test.ts test/operadores-correo-real.test.ts` desde `capabase_core/` (2 archivos, 36 pasados). `pnpm typecheck` (raíz) sale 0.
- C1 → `capabase_core/test/operadores.test.ts` › «C1 · sin proveedor de correo el arranque avisa en el log sin el enlace»
- C2 → › «C2 · en producción con Brevo sin sus variables el arranque avisa sin el enlace»
- C3 → › «C3 · con proveedor real el arranque no avisa ni escribe el enlace»
- C4 → › «C4 · en producción la invitación con consola no devuelve el enlace»
- C5 → › «C5 · fuera de producción la invitación con consola devuelve el enlace»
- C6 → › «C6 · con otro proveedor la invitación nunca devuelve el enlace»
- C7 → `grep -B1 "export interface InvitacionOperador" capabase_core/src/client-types.ts | head -1 | grep -c "NODE_ENV.*production\|production.*NODE_ENV"` imprime `1`. La misma línea contiene `consola`.
- C8 → `grep -c "el enlace sale una vez en el log" capabase_core/src/plataforma/operadores.ts` imprime `0`.
- C9 → el vitest de arriba sale 0. `git diff origin/dev...HEAD --stat -- capabase_core/test/operadores-correo-real.test.ts ':(exclude).fabrica'` no imprime nada, y tampoco hay cambios sin commitear en ese archivo.

`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/153/01-spec.md` → «SIN PLANTILLAS», sale 0.

## Pendientes del aprobador (vuelta 2 o 3)
- no aplica (vuelta 1)

## Desvíos
- ninguno. Texto del aviso (S3 de la spec, no es un literal de la Spec): «[capabase] falta configurar el correo (CORREO_PROVEEDOR con sus variables): el enlace de alta del primer operador se creó, pero no se envió y no se escribe en el log». No promete que al reiniciar se reenvía: mientras el enlace creado siga vigente (24 horas), `arrancar` no crea otro (`listTokens` solo devuelve los vigentes, `auth/tokens.ts:159`). Va por `console.warn` porque avisa de una configuración que falta. La línea de `correoConsola` («correo sin proveedor (consola), no se envía…») no incluye «falta configurar», así que solo una línea cumple C1 y C2.
- El aviso sale solo si el enlace se creó y el envío terminó bien (`enviado && proveedor === "consola"`, la misma condición que tenía la línea anterior). Con `consola` el envío no falla nunca. Si fallara, ya queda la línea de error de `enviarAlta`, sin el enlace.

## Notas fuera de alcance (FA-128)
- El comentario de `capa_estructura_sass/src/plataforma/controlador.ts:242` («`datos.enlace` solo si el núcleo lo devuelve (proveedor de correo `consola`)») no nombra producción. Sigue siendo cierto, porque depende de lo que devuelva el núcleo, pero queda incompleto. La spec lo deja fuera (§3 NO). Si se quiere al día, va en otra tarea.
- P1 de la spec (desarrollo con `brevo` sin sus variables → devuelve `enlace`, por S1) queda como está: ningún criterio lo fija.

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno
