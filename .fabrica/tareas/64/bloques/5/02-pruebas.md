# Pruebas en rojo · tarea 64 · bloque 5/7 «página de venta, contacto y textos legales» (RF-53, RF-54, RF-55)

Vuelta 0. Ninguna spec pide `*.check.mjs`. Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto`).

## Pendientes para el constructor (leer antes de construir)

1. **Sin las dos rutas de términos, las llamadas no cambian** (RO-99): `api.googleSignup("Empresa Prueba")` sin segundo
   argumento (`google.test.tsx` C24), `api.login(email, password)` sin tercero (`paginas.test.tsx` C10) y `api.register`
   sin la clave `aceptaTerminos`.
2. **Contratos que fijan las pruebas** (lo que la spec no nombra queda libre):
   - `rutas/venta`, `rutas/contacto`, `rutas/condiciones` y `rutas/precios`: `export default` que se dibuja con JSX (no
     `async`); `rutas/contacto` sin props obligatorias.
   - `PaginaVenta`: basta `productName`, `venta?` y `planes` (más `tagline`, `cargando`, `error`, `onReintentar`,
     `jobNounPlural` cuando vienen); los `href` de `/crear-cuenta` y `/contacto` los pone la pantalla.
   - `PaginaContacto`: se dibuja con `productName` y `onEnviar`.
   - Consola: «Pendiente» y «Respondido» como texto propio de su elemento; un solo «Marcar respondido» por pendiente.
3. Los módulos que la spec crea se cargan dentro de cada prueba (`import(/* @vite-ignore */ ruta)`): el archivo carga
   hoy y el typecheck del paquete no se pone rojo por ellos.
4. `precios-conectada.test.tsx` C16 y C17 ya esperan `/contacto` (RF-54 · C17).

## RF-53 · Cn → test

| Cn | Archivo · caso | Falla con |
|---|---|---|
| C1 | `capabase_core/test/pack-venta.test.ts` · C1 · GET pack entrega los textos de venta | vitest **pasa hoy** (el motor ya entrega `branding` entero); rojo en typecheck: no existe `PackVenta` |
| C2 | `capausuario_nicho_juridico/venta.test.ts` · C2 · textos de venta del pack | `pack.branding.venta: expected undefined to be defined` |
| C3 | idem · C3 · sin cifras, testimonios ni proveedores | `no hay textos de venta que revisar: expected 0 to be greater than 10` |
| C4 a C11, C18 | `capa_estructura_sass/src/publico/venta.test.tsx` · un caso `Cn · …` cada uno | `Cannot find module '/src/publico/pagina-venta'` (la spec lo crea) |
| C12, C13, C19 | idem | `Cannot find module '/src/rutas/venta'` (la spec lo crea) |
| C14 | `capausuario_nicho_juridico/montaje.test.ts` · C16 · la portada monta la página de venta | `to include '@capabase/estructura/rutas/venta'` |

## RF-54 · Cn → test

| Cn | Archivo · caso | Falla con |
|---|---|---|
| C1 a C10 | `capabase_core/test/contacto.test.ts` · un caso `Cn · …` cada uno | `expected 401 to be 200` (400, 403 según el caso): la ruta no existe |
| C11 | idem · C11 · se borran a los 12 meses | `expected [ 'A', 'B' ] to deeply equal [ 'B' ]` |
| C12 | idem · C12 · SDK | `sdk.contact is not a function` |
| C13 | idem · C13 · rutas en la tabla; más las tres listas (`aislamiento.test.ts`, `integracion-cobro.test.ts` C8, `integracion-cuentas.test.ts` C10) | `expected undefined to match object { sesion: false }` · `to include 'POST contacto'` |
| C14 | `capa_estructura_sass/src/publico/contacto.test.tsx` · C14 | `Cannot find module '/src/publico/pagina-contacto'` |
| C15, C16 | idem | `Cannot find module '/src/rutas/contacto'` |
| C17 | `capa_estructura_sass/src/publico/precios-conectada.test.tsx` · C16 · … y C17 · … | `expected 'mailto:…' to be '/contacto'` · `expected '/crear-cuenta' to be '/contacto'` |
| C18 | `capausuario_nicho_juridico/contacto.test.ts` y `capausuario_nicho_generico/contacto.test.ts` · C18 | `falta ../capa_estructura_sass/src/rutas/contacto.tsx` |
| C19 | `capa_estructura_sass/src/plataforma/contactos.test.tsx` · C19 | `expected null to deeply equal { tipo: 'contactos' }` |

## RF-55 · Cn → test

| Cn | Archivo · caso | Falla con |
|---|---|---|
| C1, C8, C10 | `capabase_core/test/terminos.test.ts` | `expected 201 to be 400` |
| C2 | idem | `expected undefined to deeply equal { version: '0.2', … }` |
| C3, C7 | idem | **pasan hoy** (guardas de «no cambia») |
| C4, C6 | idem | entra con sesión: `to deeply equal { terminosPendientes: true }` |
| C5 | idem | la versión sigue en `0.1` |
| C9 | idem | `expected '/operaciones/abc' to be '/entrar'` |
| C11 | idem | `expected 302 to be 400` |
| C12 | idem · C12 · SDK con aceptaTerminos | los cuerpos no llevan `aceptaTerminos` |
| C13 | `capa_estructura_sass/src/publico/condiciones.test.tsx` · C13 | `Cannot find module '/src/rutas/condiciones'` |
| C14, C15 | idem | no hay navegación «Términos y privacidad» |
| C16, C17 | idem | `Cannot find module '/src/rutas/venta'` · `'/src/rutas/contacto'` |
| C18, C19 | `capa_estructura_sass/src/acceso/terminos.test.tsx` | no hay `checkbox` |
| C20, C21 | idem | no hay botón «Aceptar y continuar» |
| C22 | idem | falta el texto del paso |
| C23, C24 | idem | falta la aceptación pedida (texto o enlace «términos») |
| C25 | idem | el clic no se frena: `expected true to be false` |
| C27 | `capausuario_nicho_juridico/legal.test.ts` · C27 | `pack.legal: expected undefined to be defined` |
| C28 | idem · C28 | `expected true to be false` (el middleware intercepta `/terminos`) |
| C29 | idem · C29 | `falta app/terminos/page.tsx` |

## Comandos y resumen (sobre el código sin construir)

| Comando | Resultado |
|---|---|
| `cd capabase_core && pnpm exec vitest run test/pack-venta.test.ts test/contacto.test.ts test/terminos.test.ts test/aislamiento.test.ts test/integracion-cobro.test.ts test/integracion-cuentas.test.ts` | 27 fallidos, 43 pasados (70) |
| `cd capa_estructura_sass && pnpm exec vitest run src/publico/venta.test.tsx src/publico/contacto.test.tsx src/publico/condiciones.test.tsx src/publico/precios-conectada.test.tsx src/plataforma/contactos.test.tsx src/acceso/terminos.test.tsx` | 31 fallidos, 1 pasado (32) |
| `cd capausuario_nicho_juridico && pnpm exec vitest run venta.test.ts montaje.test.ts contacto.test.ts legal.test.ts` | 7 fallidos, 6 pasados (13) |
| `cd capausuario_nicho_generico && pnpm exec vitest run contacto.test.ts` | 1 fallido (1) |

`pnpm typecheck` por paquete: `capa_estructura_sass` y el genérico limpios. Quedan errores solo por tipos que la spec
crea: `capabase_core` (`pack-venta.test.ts`: `PackVenta`, `PackBranding.venta`) y el jurídico (`venta.test.ts`,
`legal.test.ts`: `branding.venta`, `Pack.legal` y los `any` que caen de ellos).

## Cn sin test (se miden con comandos)

| Cn | Cómo |
|---|---|
| RF-53 · C15, C16 | los `grep` de la spec sobre los archivos que crea el bloque (hoy no existen) |
| RF-53 · C17 | los cinco comandos `test` y `typecheck` de la spec |
| RF-54 · C13 (parte), C20 | los `grep -c` de la spec (archivos `.md`; hoy imprimen 0) y `pnpm --filter @capabase/core test` |
| RF-54 · C21 | tres `vitest` y tres `grep -c` por nombre de caso sobre pruebas que no cambian (guarda) |
| RF-55 · C15 (parte) | `vitest` de `precios.test.tsx` y `paginas.test.tsx` más los tres `grep -c` |
| RF-55 · C26 | `vitest run src/paquete.test.ts` y el `grep` de la spec (guarda, hoy en verde) |

## Candado (el constructor no los edita)

- `capabase_core/test/pack-venta.test.ts` (nuevo)
- `capabase_core/test/contacto.test.ts` (nuevo)
- `capabase_core/test/terminos.test.ts` (nuevo)
- `capabase_core/test/aislamiento.test.ts`
- `capabase_core/test/integracion-cobro.test.ts`
- `capabase_core/test/integracion-cuentas.test.ts`
- `capa_estructura_sass/src/publico/venta.test.tsx` (nuevo)
- `capa_estructura_sass/src/publico/contacto.test.tsx` (nuevo)
- `capa_estructura_sass/src/publico/condiciones.test.tsx` (nuevo)
- `capa_estructura_sass/src/publico/precios-conectada.test.tsx`
- `capa_estructura_sass/src/plataforma/contactos.test.tsx` (nuevo)
- `capa_estructura_sass/src/acceso/terminos.test.tsx` (nuevo)
- `capausuario_nicho_juridico/venta.test.ts` (nuevo)
- `capausuario_nicho_juridico/contacto.test.ts` (nuevo)
- `capausuario_nicho_juridico/legal.test.ts` (nuevo)
- `capausuario_nicho_juridico/montaje.test.ts`
- `capausuario_nicho_generico/contacto.test.ts` (nuevo)
- `capabase_core/test/integracion-consola.test.ts` (vuelta 2)

## Vuelta 2 · pendiente [probador-rojo] de `06-aprobacion.json`

| Cn | Archivo · caso | Falla con (antes del cambio) |
|---|---|---|
| RF-53 · C17 (suite del núcleo en 0) | `capabase_core/test/integracion-consola.test.ts` · C12 · la consola rechaza la sesión de una empresa | `expected 29 plataforma/ rutas, received 31` (`04-gate.json`): cuentas escritas a mano |

Cambio (RO-99): las cuentas salen de `RUTAS` (`n` = `conSesion.length * 2`; sin largo fijo para `plat` ni `conSesion`).
Se mantienen: todas de operador, 5 de `plataforma/auth/` sin sesión, 6 sin sesión, `conSesion` todas con sesión y 401
con M5 a la cookie y al bearer de una empresa. Presencia (contra un barrido vacío): `conSesion` contiene
`GET plataforma/summary` y las dos rutas de consola de RF-54. No es una prueba en rojo: el código ya está construido,
pasa. No queda nada para el constructor en este archivo.

| Comando | Resultado |
|---|---|
| `cd capabase_core && pnpm exec vitest run test/integracion-consola.test.ts` | 7 pasados |
| `cd capabase_core && pnpm typecheck` | sin errores |
| `pnpm --filter @capabase/core test` | 77 archivos, 946 pasados, 0 fallidos |
