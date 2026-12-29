# Pruebas en rojo · tarea 64 · bloque 3/7 «ingreso con Google y segundo factor» (RF-50, RF-51)

Vuelta 0. Ninguna spec pide `*.check.mjs`; todo son pruebas de la app. Gana la skill `reglas-proyecto` sobre la
co-ubicación: las del núcleo van en `capabase_core/test/` (RF-50 · S13).

## RF-50 · Cn → test

| Cn | Archivo · caso | Falla con |
|---|---|---|
| C1 | `capabase_core/test/google.test.ts` · C1 · apagado sin las dos variables | `GOOGLE_CLIENT_SECRET: expected 401 to be 404` |
| C2 | idem · C2 · inicio con state, nonce y PKCE | `el inicio redirige a Google: expected [ 302, 303 ] to include 401` |
| C3 | idem · C3 · state que no calza | igual que C2 (la ruta no existe) |
| C4 | idem · C4 · canje del código con PKCE | igual que C2 |
| C5 | idem · C5 · correo con cuenta confirmada: enlaza y entra | igual que C2 |
| C6 | idem · C6 · correo sin confirmar: cierra lo anterior antes de enlazar | `setup del segundo factor: expected 404 to be 200` |
| C7 a C10 | idem · C7 · …, C8 · …, C9 · …, C10 · … | igual que C2 |
| C11 a C17 | idem · C11 · …, C12 · …, C13 · …, C14 · …, C15 · …, C16 · …, C17 · … | igual que C2 |
| C18 | idem · C18 · no guarda tokens de Google | igual que C2 |
| C19 | `capa_estructura_sass/src/acceso/google.test.tsx` · C19 · botón solo con hrefGoogle | `Unable to find … role "link" and name "Continuar con Google"` |
| C20 | idem · C20 · rutas según el interruptor | igual que C19 |
| C21 | idem · C21 · errores de la vuelta en Entrar | `Unable to find an accessible element with the role "alert"` |
| C22 | idem · C22 · invitación con otro correo | `Unable to find … Esta invitación es para persona@prueba.cl. …` |
| C23 | idem · C23 · pide el nombre de la empresa | `NEXT_NOT_FOUND` (el tramo `google` no existe) |
| C24 | idem · C24 · crear la cuenta con feedback | `NEXT_NOT_FOUND` |
| C25 | `capabase_core/test/google.test.ts` · C25 · SDK y README | `api.googleSignup is not a function` |
| C26 | `capabase_core/test/aislamiento.test.ts` · C1 · RUTAS contiene las rutas de hoy… | `to include 'POST auth/login/totp'` (la lista pide las 3 de Google y la de RF-51) |
| C27 | `integracion-cobro.test.ts` · C8 · RUTAS final… y `integracion-cuentas.test.ts` · C10 · RUTAS trae… | `expected [ 'GET auth/invitation/:token', …(13) ] to deeply equal [ 'GET auth/google', …(17) ]` |

## RF-51 · Cn → test

| Cn | Archivo · caso | Falla con |
|---|---|---|
| C1 a C5 | `capabase_core/test/segundo-factor.test.ts` · C1 · …, C2 · …, C3 · …, C4 · …, C5 · … | `setup: expected 404 to be 200` |
| C6 | idem · C6 · la contraseña sola no abre sesión | `setup: expected 404 to be 200` |
| C7 a C11 | idem · C7 · …, C8 · …, C9 · …, C10 · …, C11 · … | `setup: expected 404 to be 200` |
| C12 | idem · C12 · solo un admin exige el factor | **pasa hoy** (guarda: `PATCH settings` ya mezcla el cuerpo y exige admin) |
| C13 | idem · C13 · inscribir al entrar… | `expected 'cb_session_demo=…' to be null` |
| C14 | idem · C14 · sin factor ni exigencia, entrar no cambia | **pasa hoy** (guarda de «no cambia») |
| C15 | idem · C15 · un admin quita el factor de otra persona | `setup: expected 404 to be 200` |
| C16 | `capabase_core/test/avisos-textos.test.ts` · C16 · textos del segundo factor (además C1, C2, C3, C6) | `segundo_factor_quitado: expected undefined to match object …` |
| C17 a C22 | `segundo-factor.test.ts` · C17 · …, C18 · …, C19 · …, C20 · …, C21 · …, C22 · … | `setup: expected 404 to be 200` |
| C23 | `aislamiento.test.ts` · C23 · rutas del segundo factor en la matriz (además C4: casos sin ruta) | `expected undefined to be false` |
| C24 | `integracion-cobro.test.ts` · C8 y `integracion-cuentas.test.ts` · C10 | las mismas de RF-50 · C27 |
| C25 | `capabase_core/test/client-acceso.test.ts` · C25 · SDK del segundo factor | `sdk.loginTotp is not a function` |
| C26 | `capa_estructura_sass/src/acceso/paginas.test.tsx` · C26 · paso del código al entrar | `Unable to find … Código de tu app de autenticación` |
| C27 | idem · C27 · código errado al entrar | igual que C26 |
| C28 | idem · C28 · inscribir al entrar | `Unable to find … Escanea el código…` |
| C29 a C33 | `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` · C29 · … a C33 · … | `Unable to find role="region" and name "Segundo factor"` |
| C34 | `pagina-equipo.test.tsx` · C34 · quitar el segundo factor de un miembro | `Unable to find role="menuitem" and name "Quitar segundo factor"` |

## Pruebas viejas ajustadas (RO-99)
Los 3 eventos de aviso nuevos cambian conteos y listas: `avisos-catalogo.test.ts` (C1 a C6), `avisos-textos.test.ts`,
`avisos-preferencias.test.ts` (19 en la lista, 13 bloqueados, 22 en el catálogo) e `integracion-cuentas.test.ts` · **C7**
(22 eventos, 16 no apagables). La spec (§4) nombra `integracion-cuentas` solo por la lista de rutas; el conteo de C7
también cambia. Fallan hoy por la razón correcta (`got 19`, `No hay texto para el evento…`).
En `aislamiento.test.ts` se sumaron los 5 casos de la matriz de las rutas con sesión.

## Comandos y resumen
- `(cd capabase_core && TZ=UTC pnpm exec vitest run test/google.test.ts test/segundo-factor.test.ts test/aislamiento.test.ts test/integracion-cobro.test.ts test/integracion-cuentas.test.ts test/avisos-catalogo.test.ts test/avisos-textos.test.ts test/avisos-preferencias.test.ts test/client-acceso.test.ts)`
  → 63 fallidos, 64 pasados.
- `(cd capa_estructura_sass && pnpm exec vitest run src/acceso/google.test.tsx src/acceso/paginas.test.tsx src/contenedores/configuracion/pagina-seguridad.test.tsx src/contenedores/configuracion/pagina-equipo.test.tsx)`
  → 15 fallidos (los nuevos), 35 pasados.
- `pnpm typecheck` → los 4 paquetes sin errores.
- `grep -c GOOGLE_CLIENT_SECRET capabase_core/README.md` → 0 (RF-50 · C25, hoy).

## Cn sin test
Ninguno.

## Lo que las pruebas dan por fijado (para el constructor)
- Google (S3): autorización `https://accounts.google.com/o/oauth2/v2/auth`, canje `https://oauth2.googleapis.com/token`
  por `fetch` con `method: "POST"`, `signal` y cuerpo de formulario (texto o `URLSearchParams`, no JSON).
- Las variables de Google y `CAPABASE_APP_URL` se leen al atender cada petición, no solo al armar la app.
- `Location` de la vuelta: se acepta relativa o con el origen de `CAPABASE_APP_URL` delante.
- La cookie de alta pendiente es la de `Max-Age=600` con valor; la del inicio se borra con `Max-Age=0`.
- `ingresoGoogleActivo(env)` se exporta desde `capabase_core/src/index.ts`.
- Pantallas: la tarjeta «Segundo factor» es una región con ese nombre (`TarjetaSeccion`); «Exigir…» es un `switch`
  (`ui/switch.tsx`); el error va en `role="alert"`; los códigos, en una lista `aria-label="Códigos de respaldo"`.

## Observación (no bloquea)
`capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` no está en §4: los 3 avisos nuevos saldrán en
Preferencias con el rótulo derivado del nombre («Segundo factor quitado», etc.) y no con su asunto.

## Candado
El constructor no puede editarlos:
- `capabase_core/test/google.test.ts`
- `capabase_core/test/segundo-factor.test.ts`
- `capabase_core/test/aislamiento.test.ts`
- `capabase_core/test/integracion-cobro.test.ts`
- `capabase_core/test/integracion-cuentas.test.ts`
- `capabase_core/test/avisos-catalogo.test.ts`
- `capabase_core/test/avisos-textos.test.ts`
- `capabase_core/test/avisos-preferencias.test.ts`
- `capabase_core/test/client-acceso.test.ts`
- `capa_estructura_sass/src/acceso/google.test.tsx`
- `capa_estructura_sass/src/acceso/paginas.test.tsx`
- `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx`
- `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx`
