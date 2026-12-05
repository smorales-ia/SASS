# Pruebas en rojo · tarea 18 · bloque 3/8 · avisos y correo (RF-25, RF-26, RF-27, RF-29, RF-30)

## Comando y resultado
```
pnpm --filter @capabase/core exec vitest run test/correo.test.ts test/avisos-registro.test.ts test/avisos-preferencias.test.ts test/avisos-catalogo.test.ts test/avisos-textos.test.ts
```
Test Files 5 failed (5) · Tests: no tests (0 pasados, 0 ejecutados; los 5 archivos fallan al importar).
Razón: `Cannot find module '../src/avisos/avisos'` (registro, preferencias, catálogo), `'../src/avisos/textos'` (textos),
`'../src/avisos/correo'` (correo). Los crea la spec en este bloque, así que es el rojo válido de «módulo por crear»; no hay typo ni mock mal armado.
Con los módulos ausentes ningún caso corre, por eso no hay extracto de aserción: el rojo por aserción aparece cuando existan los módulos.

`pnpm typecheck`: en mis archivos solo hay `TS2307` por esos mismos módulos y `TS2339/TS2353` por `app.avisos`, `app.correo` y
`CapabaseConfig.correo`, que la spec crea. `casos-notificaciones.ts` se importa de forma dinámica (no cuenta como error).

## Contrato que fijan las pruebas (la spec S9 lo dejó libre)
- `avisos/avisos.ts` exporta la clase `Avisos`, `new Avisos({ store, correo, catalogo, producto })`, con `emitir(evento, datos)`,
  `reintentar(ahora: Date)`. El motor la expone como `app.avisos`.
- `avisos/catalogo.ts` exporta `catalogoAvisos: Record<evento, { destinatarios: string, canales: string[], apagable: boolean, asunto, cuerpo }>`
  (destinatarios es un texto: `usuario` · `admins` · `invitado` · `operadores`).
- `avisos/textos.ts` exporta `TEXTOS_AVISOS` y `textoAviso(evento, vars)` con `producto` dentro de `vars`.
- `avisos/correo.ts` exporta `correoFromEnv(env)`, `htmlCorreo`, `botonCorreo` y el tipo `Correo { proveedor, enviar }`.
- `emitir` arma el texto con el asunto y el cuerpo de la entrada del catálogo que recibe (la prueba de RF-25 usa un «evento_de_prueba» que no está en `TEXTOS_AVISOS`).
- Un evento fuera del catálogo hace que `emitir` rechace (RF-29 C7). Un registro lleva `orgId, uid?, evento, canal, estado, intentos, asunto, cuerpo, clave, creado, error?`.
- Las rutas devuelven `{ items, unread }` y `{ ok: true }`; las preferencias `{ items: [{ evento, correo, bloqueado }] }`.
- `casos-notificaciones.ts` exporta `casos` con `clave: "<METODO> <patron>"`, igual que `casos-sesiones.ts`.

## Cn → archivo → caso → falla con
Todos fallan con `Cannot find module '../src/avisos/<módulo>'` (extracto de una línea) hasta que el constructor cree los módulos.

| Cn | Archivo | Caso |
|---|---|---|
| RF-25 C1…C8 | `capabase_core/test/avisos-registro.test.ts` | «C1 · un registro por destinatario y canal», «C2 · la misma clave no duplica», «C3 · dos emisiones simultáneas no duplican» (FileStore y PostgresStore sobre PGlite), «C4 · otro período crea avisos nuevos», «C5 · un correo que falla no rompe la emisión», «C6 · reintentos a 1, 2, 4, 8 y 16 h y después fallido», «C7 · un reintento que sale deja el correo enviado», «C8 · reintentar solo toca correos pendientes, de toda empresa» |
| RF-25 C9…C14 | idem | «C9 · GET notifications lista lo propio con no leídos», «C10 · marcar un aviso como leído», «C11 · un aviso ajeno responde 404 y no cambia», «C12 · marcar todo como leído solo toca lo propio», «C13 · sin sesión responde 401», «C14 · editor y lector usan sus avisos» |
| RF-25 C16…C18, C24 | idem | «C16 · cada correo lleva el HTML con el botón de su evento y el producto», «C17 · un correo con token no deja el enlace en avisos», «C18 · un correo con token que falla queda fallido y no se reintenta», «C24 · un reintento conserva el botón y el producto» |
| RF-25 C19, C20 | idem | «C19 · la baja de la empresa borra sus avisos», «C20 · las rutas de avisos están en RUTAS y en la matriz» (C20 falla también si falta `casos-notificaciones.ts`) |
| RF-26 C1…C13, C15, C16 | `capabase_core/test/correo.test.ts` | «C1 · sin proveedor, consola por omisión» … «C13 · el texto recibido y el producto se escapan», «C15 · texto del botón de cada evento», «C16 · sin enlace no hay botón y sí el producto» (fetch simulado, sin red) |
| RF-26 C14 | idem | «C14 · el motor arranca sin proveedor de correo y acepta uno inyectado» |
| RF-27 C1…C11, C13, C14 | `capabase_core/test/avisos-preferencias.test.ts` | «C1 · GET lista los eventos con lo que se puede apagar» … «C14 · apagable de cada evento según la regla única»; C7 y C8 en «RF-27 · emitir respeta la preferencia» |
| RF-29 C1…C11 | `capabase_core/test/avisos-catalogo.test.ts` | «C1 · el catálogo trae los 17 eventos de RF-30» … «C11 · el motor usa el nombre de producto del pack» |
| RF-30 C1…C7 | `capabase_core/test/avisos-textos.test.ts` | «C1 · los 17 eventos de la tabla» … «C7 · un evento sin texto lanza» (una expectativa literal por evento en C2) |
| RF-30 C8…C11 | idem | «C8 · cambiar la contraseña emite contrasena_cambiada», «C9 · dos cambios dan dos avisos», «C10 · un cambio rechazado no emite aviso», «C11 · un correo que falla no frena el cambio» |

## Cn sin test de vitest (con su verificación)
- RF-25 C15: `grep -rnE "collection(<[^>]*>)?\(\s*.avisos." capabase_core/src | grep -v "^capabase_core/src/datos/"`, salida vacía.
- RF-25 C21: `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose`, código 0. Necesita `casos-notificaciones.ts`; no es un `.test.ts`, así que no lo puedo escribir (lo crea el constructor, spec §4).
- RF-25 C22: `grep -cE "htmlCorreo|botonCorreo|Confirmar mi correo|Crear contraseña nueva|Aceptar invitación|\.reintentar\(" capabase_core/src/engine/capabase.ts`, imprime `0`.
- RF-25 C23: los dos comandos sobre `PRIVACIDAD.md` de la spec (un `.md`).
- RF-25 C25: los dos grep sobre `avisos.ts` (`0` y `2` o más).
- RF-26 C17: el grep de los cuatro textos de botón en `capabase_core/src`, una sola línea `capabase_core/src/avisos/correo.ts`.
- RF-27 C12: matriz de aislamiento con `casos-preferencias.ts` (el constructor lo crea; no es `.test.ts`). RF-27 C15: `grep -rlE "apagable" capabase_core/src --include=*.ts`, todo bajo `avisos/`.
- RF-29 C12: grep de asignaciones de `apagable` fuera de `catalogo.ts`, salida vacía.
- RF-30 C12 y C13: los dos grep de la spec.

## Candado (archivos de test creados; el constructor no puede editarlos)
- `capabase_core/test/correo.test.ts`
- `capabase_core/test/avisos-registro.test.ts`
- `capabase_core/test/avisos-preferencias.test.ts`
- `capabase_core/test/avisos-catalogo.test.ts`
- `capabase_core/test/avisos-textos.test.ts`
