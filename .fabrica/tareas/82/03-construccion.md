# Construcción · tarea 82 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/embudo/conversion.ts | A | `configEmbudo` (las 3 variables, leídas en cada aviso; sin una, `null`), `tokenEmbudo` (texto no vacío de ≤ 2 048, tal cual), `firmaConversion` (`t=<unix>,v1=<hex>` sobre `<t>.<cuerpo>`), `enviarConversion` (1 + 2 reintentos a 1 s y 2 s con el `setTimeout` global ante 5xx o red; 4xx sin reintento; tope de 10 s por intento; una línea de log al no entregarse, con evento y status, sin cuerpo ni datos) y `avisarConversion` (empresa con token + admin más antigua con `terminos.fecha`; `plan_contratado` deja `embudo.planAvisado` antes de enviar; nunca lanza). El nombre del SaaS sale de `EMBUDO_SAAS` (C18) |
| capabase_core/src/types.ts | M | `Org.embudo?: { token; planAvisado? }` |
| capabase_core/src/engine/capabase.ts | M | `register` y `crearCuentaConGoogle` reciben `l`; `createAccount` lo guarda solo con `pack.legal` y token válido, y al final dispara `void avisarConversion(…, "cuenta_creada")` (un solo lugar para las dos altas) |
| capabase_core/src/api/handler.ts | M | `POST auth/register` pasa `l` del cuerpo; `GET auth/google` lee `?l=`; la vuelta copia `ini.l` a la cookie del alta pendiente; `POST auth/google/cuenta` pasa `alta.l` |
| capabase_core/src/auth/google.ts | M | `InicioGoogle.l`, `nuevoInicio(…, l)`, `leerInicio` lo revalida con `tokenEmbudo`; tipo `AltaGoogle` (= `DatosGoogle & { l? }`) para `firmarAlta`/`leerAlta` |
| capabase_core/src/client.ts | M | `register` acepta `l?: string` |
| capabase_core/src/cobro/aplicar.ts | M | tras un `pago_confirmado` que calza, `void avisarConversion(…, "plan_contratado", sus.planId)`; la marca de la empresa lo deja una sola vez |
| capabase_core/src/cobro/cambios.ts | M | `DepsCierre.store`; tras `cerrarCancelacion`, `void avisarConversion(…, "cuenta_cancelada")` (su único llamador, `morosidad.ts`, ya le pasa `store`: sin cambios ahí) |
| capa_estructura_sass/src/rutas/crear-cuenta.tsx | M | lee `l` (solo texto no vacío) de `searchParams` y lo pasa a la página y a la consulta de `hrefInicioGoogle`; `origen` y `utm_*` no se usan |
| capa_estructura_sass/src/acceso/paginas.tsx | M | `PaginaCrearCuenta` recibe `l` y lo manda en `register` solo si viene |
| capausuario_nicho_juridico/lib/legal.ts | M | «Para qué los usamos»: el párrafo de `:78` nombra el aviso (S9) y se agrega el texto de la Respuesta P1; «Quién más los procesa»: la frase del sitio de ventas antes de «Ninguno recibe tu contraseña.». Sin tocar `version`, `fecha` ni `preliminar` |
| capabase_core/docs/PRIVACIDAD.md | M | §1: «no los usa para otro fin, salvo el aviso al sitio de ventas» + viñeta «Aviso al sitio de ventas» (eventos, solo con `l`, campos, quién lo recibe por categoría); §2 fila Organización con el token y la marca |
| capa_estructura_sass/01-diseno-construccion.md | M | §15: fila de las tres variables, sin valores |
| capabase_core/README.md | M | §Variables de entorno: las tres y un párrafo del aviso |
| docs/brain/despliegue.md | M | tabla de variables: las tres; el secreto en Doppler, el resto en el panel |

## Criterios → test que lo cubre
- C1 → capabase_core/test/embudo-conversion.test.ts › «C1 · crear cuenta con l avisa cuenta_creada con el token tal cual» (verde)
- C2 → … › «C2 · sin l no hay ningún aviso» (verde)
- C3 → … › «C3 · l de más de 2 048 caracteres no se guarda ni avisa» (verde)
- C4 → capa_estructura_sass/src/rutas/crear-cuenta.test.tsx › «C4 · crear cuenta lleva l al alta y al inicio con Google» (verde)
- C5 → … › «C5 · el alta con Google conserva l» (verde)
- C6 → … › «C6 · firma HMAC de t y cuerpo» (verde)
- C7 → … › «C7 · solo el primer pago que calza avisa plan_contratado» (verde)
- C8 → … › «C8 · solo el cierre de la cancelación avisa cuenta_cancelada» (verde)
- C9 → … › «C9 · sin términos en el pack no se avisa» (verde)
- C10 → … › «C10 · 5xx reintenta dos veces y deja log» (verde)
- C11 → … › «C11 · error de red reintenta» (verde)
- C12 → … › «C12 · 4xx no reintenta» (verde)
- C13 → … › «C13 · un embudo caído no rompe el alta ni el pago» (verde)
- C14 → … › «C14 · sin variables no se envía nada» (verde)
- C15 → capausuario_nicho_juridico/lib/legal.test.ts › «C15 · la política dice el aviso al sitio de ventas» (verde)
- C16 → `git diff origin/dev -- capausuario_nicho_juridico/lib/legal.ts` sin líneas +/- con `version:`/`fecha:`/`preliminar:` (cuenta 0); `lib/retencion.test.ts` 4 pasados
- C17 → los cuatro `grep` sobre PRIVACIDAD.md: 1 · 1 · 1 · 0
- C18 → `EMBUDO_SAAS` en el diseño: 1 · `CONVERSION_HMAC_SECRET` en el README: 3 · `EMBUDO_URL` en despliegue: 1 · `grep -n escritura conversion.ts`: nada

Comandos corridos: `pnpm exec vitest run test/embudo-conversion.test.ts` (13/13) · `src/rutas/crear-cuenta.test.tsx` (1/1) ·
`lib/legal.test.ts lib/retencion.test.ts` (5/5) · suites completas: núcleo 1489/1489, `capa_estructura_sass` 337/337,
jurídico 173/173 · `pnpm lint` sin errores · `pnpm typecheck`: núcleo, estructura y genérico limpios; el jurídico solo con
los 4 `Cannot find module '@sentry/nextjs'` de la instalación local que ya anotó `02-pruebas.md` · `base-vigente.mjs
revisar` exit 0 · `alcance.mjs verificar 82`: CE1–CE3 CUMPLE.

## Pendientes del aprobador (vuelta 2 o 3)
- no aplica (vuelta 1)

## Desvíos
- `createAccount` no guarda el token con un pack sin términos (además de que sin `terminos.fecha` no se avisa): así el
  genérico no guarda un dato que su política no menciona. C9 lo cubre igual.
- Nota fuera de alcance (FA-128, no aplicada): la sesión devuelve la empresa con `sinPerfil(org)`
  (`capabase_core/src/cuentas/facturacion.ts:84`), así que `org.embudo` (el token que la persona trajo en su propio enlace
  y la marca) sale en la respuesta del alta y en `GET me` a las personas de esa empresa. No es dato de terceros, pero si
  se prefiere que no salga, basta quitar `embudo` en `sinPerfil`; ese archivo no está en §4.

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno
