# Pruebas en rojo · tarea 22 · bloque 1/6 (RF-18, RF-19, RF-20) · vuelta 0

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto`; gana sobre la regla de pruebas co-ubicadas de `spec-factory`).

## Comandos corridos

```
cd capabase_core && pnpm exec vitest run test/cobro-proveedor.test.ts test/cobro-contrato.test.ts test/cobro-manual.test.ts test/facturacion.test.ts test/aislamiento.test.ts test/consola-acciones.test.ts test/integracion-consola.test.ts
→ Test Files 6 failed | 1 passed (7) · Tests 65 failed | 36 passed (101)
```
- Fallan: `cobro-proveedor` (23 de 23), `cobro-manual` (22 de 22), `facturacion` (17 de 17), `aislamiento` (2: el «C1 · RUTAS …» de cada store), `consola-acciones` (1: «C9 · registrar un pago manual»).
- `cobro-contrato.test.ts` no carga (0 pruebas): importa `../src/cobro/contrato.test-kit` y `../src/cobro/proveedor`, que crea la spec (RF-18). Es la única razón de ese rojo.
- Pasa `integracion-consola.test.ts` (36 pasadas son las que ya existían en los otros archivos): el reordenamiento de C21 es previo al pago y hoy también pasa; se queda en verde a propósito.
- `pnpm typecheck` desde la raíz: 12 errores, todos en mis archivos y todos por lo que la spec crea: `Cannot find module '../src/cobro/proveedor'` (3 archivos), `Cannot find module '../src/cobro/contrato.test-kit'` y el `any` implícito que arrastra ese import. Sin otros errores: en cuanto exista el módulo, el typecheck de estos archivos queda limpio (el acceso a `app.cobro` y a `CapabaseConfig.cobro` va con casts, para no fijar más de lo que dice la spec).

## Cn → archivo → caso → falla con

Archivo `P` = `capabase_core/test/cobro-proveedor.test.ts` · `K` = `cobro-contrato.test.ts` · `M` = `cobro-manual.test.ts` · `F` = `facturacion.test.ts` (todos en `capabase_core/test/`).

### RF-18
| Cn | archivo | caso | falla con |
|---|---|---|---|
| C1 | P | C1 · sin proveedor configurado el cobro es manual | `Cannot find module '/src/cobro/proveedor'` (el módulo lo crea la spec) |
| C2 | P | C2 · sin sus variables se usa manual y el log avisa una vez | ídem |
| C3 | P | C3 · un plan sin precio usa siempre manual | `TypeError: Cannot read properties of undefined (reading 'proveedor')` (`app.cobro` no existe) |
| C4 | P | C4 · un pago confirmado activa la cuenta con período nuevo y avisa | `TypeError … undefined (reading 'aplicar')` |
| C5 | P | C5 · un evento repetido se aplica una sola vez | ídem (FileStore y PGlite) |
| C6–C15 | P | C6 · … C15 · (títulos de la spec) | `TypeError … undefined (reading 'aplicar')` |
| C16 | P | C16 · un solo lugar aplica los eventos y los montos siguen en texto | `expected [] to deeply equal [ 'cobro/aplicar.ts' ]` |
| C17 | P | C17 · la notificación se procesa y se aplica una vez | `expected 401 to be 200` (la ruta no existe) |
| C18 | P | C18 · firma inválida: rechazo sin efectos | `expected '{"error":"Tu sesión terminó…' to be '{"error":"Firma inválida"}'` |
| C19 | P | C19 · si la consulta falla, el proveedor puede reintentar | `expected 401 to be 500` |
| C20 | P | C20 · un proveedor que no es el elegido no existe | `manual: expected 401 to be 404` |
| C21 | P | C21 · la vuelta redirige y no activa nada | `expected 401 to be 303` |
| C22 | P | C22 · las rutas de cobro son públicas | `POST cobro/:proveedor/notificacion: expected [] to have a length of 1` |
| C22 (matriz) | `aislamiento.test.ts` | C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera de la lista (FileStore y PostgresStore) | falta en `RUTAS` cada ruta de `PUBLICAS_PERMITIDAS` nueva |
| C23 | K | C23 · un adaptador que cumple pasa los seis casos (y `probarContrato("ensayo bueno", …)` al cargar) | no carga: `Cannot find module '../src/cobro/contrato.test-kit'` |
| C24 | K | C24 · la batería detecta cada defecto | ídem |
| C25 | K | C25 · la batería no entra al código de producción | ídem |
| C26 | P | C26 · el manual no llama a ninguna pasarela | `Cannot find module '/src/cobro/proveedor'` |
| C27 | — | comando | sin test (ver abajo) |

### RF-19
| Cn | archivo | caso | falla con |
|---|---|---|---|
| C1–C6, C9, C10 | F | C1 … C10 · (títulos de la spec) | `expected 404 to be 200` (la ruta `account/billing-profile` no existe); C3 y C6 fallan en su primer `PUT` de siembra |
| C7 | F | C7 · solo un admin lee y guarda el perfil | `GET editor: expected 404 to be 403` |
| C8 | F | C8 · sin sesión responde 401 | el 401 ya se da hoy; falla en su gemelo de presencia: `expected 404 to be 200` con sesión |
| C11–C14 | F | C11 · … C14 · (títulos de la spec) | `expected 404 to be 400` / `a: expected 404 to be 403` (`account/subscribe` no existe) |
| C15 | F | C15 · ninguna sesión trae el perfil de facturación | `respuesta 1 · perfilFacturacion: expected true to be false` (el login entrega `org` entero) |
| C16 | F | C16 · aceptar una invitación no entrega el perfil | `perfilFacturacion: expected true to be false` |
| C17 | `aislamiento/casos-facturacion.ts` | — | **no escrito** (candado, ver «Sin test») |
| C18 | F | C18 · un solo texto y las utilidades de util/chile | `expected [] to deeply equal [ 'cuentas/facturacion.ts' ]` |
| C19 | — | comando | sin test |

### RF-20
| Cn | archivo | caso | falla con |
|---|---|---|---|
| C1–C12, C14–C21 | M | C1 · … C21 · (títulos de la spec) | `expected 404 to be 200` / `… to be 403/400/409` (la ruta no existe); C18 `TypeError … undefined (reading 'aplicar')`; C21 con operador activo: `expected 409 to be 200` |
| C13 | M | C13 · el texto de miembros vive en un solo lugar | `expected [] to deeply equal [ 'plataforma/limites.ts' ]` |
| C22 | M | C22 · la ruta de contratar es con sesión de empresa | `expected [] to have a length of 1` |
| C22 (matriz) | `aislamiento/casos-contratar.ts` | — | **no escrito** (candado) |
| C23 | `consola-acciones.test.ts` | C9 · registrar un pago manual (ahora espera `activa`) | `expected 'prueba' to be 'activa'` |
| C23 | `integracion-consola.test.ts` | C21 · la baja borra lo de la empresa… (`extend-trial` antes del pago) | en verde antes y después; el ajuste lo pide la spec |

## Sin test, y por qué
- **RF-18 C27 · RF-19 C19 · RF-20 C23:** son comandos (`pnpm --filter @capabase/core test` y `typecheck`), no un caso de vitest.
- **RF-19 C17 y RF-20 C22 (casos de la matriz de aislamiento):** `capabase_core/test/aislamiento/casos-facturacion.ts` y `casos-contratar.ts` son archivos `.ts` que no son `*.test.ts`: el candado de probador-rojo los niega («solo tests (*.test.ts, *.test.tsx)»; el propio `aislamiento.test.ts` lo dice en su cabecera). Quedan **para el constructor** (no son tests de la etapa 2, no están bajo candado). Sin ellos la matriz ya hace fallar «C4 · una ruta con sesión sin caso» en cuanto exista la ruta. Contenido que espera esta prueba:
  - `casos-facturacion.ts` exporta `casos` con `{ clave: "GET account/billing-profile", tipo: "propio", lectura: true, peticion: () => ({ path: "account/billing-profile" }) }` y `{ clave: "PUT account/billing-profile", tipo: "propio", peticion: () => ({ path: "account/billing-profile", body: <perfil válido de B> }) }`; `sembrar(ctx)` guarda en `orgs` de A (`store.collection("orgs").update(A.orgId, …)`) un `perfilFacturacion` con `razonSocial` = «Razón social de » + `A.orgName` (marcador de A); `fotoA(ctx)` devuelve ese perfil (con `expect` de presencia). Mismo molde que `casos-cuenta.ts`.
  - `casos-contratar.ts` exporta `casos` con `{ clave: "POST account/subscribe", tipo: "propio", peticion: () => ({ path: "account/subscribe", body: { planId: "inicial" } }) }`; si la admin de B no tiene perfil la respuesta será 400, que la matriz tolera (solo mira que no se vea ni cambie nada de A); si se prefiere un 200, `sembrar` le da perfil a B.
- Cobertura exacta de «ensayo bueno» en la salida de vitest (C23, «lista seis pruebas bajo ensayo bueno»): `probarContrato("ensayo bueno", …)` está al cargar el archivo; se verifica corriendo `pnpm exec vitest run test/cobro-contrato.test.ts` y mirando el árbol (los nombres de los seis casos se afirman además dentro de C23).

## Decisiones de diseño que la spec deja abiertas y esta prueba fija (el constructor las lee aquí)
- **Forma del arnés de la batería** (`casosContrato(arnes)` / `probarContrato(titulo, arnes)`): la spec solo lista lo que trae. Esta prueba fija los nombres, documentados en la cabecera de `cobro-contrato.test.ts`: `adaptador`, `org`, `plan`, `suscripcion`, `fetch` (el simulador), `peticiones` (`{ metodo, url }[]`, que el kit vacía con `length = 0` antes de cada caso), `notificaciones: { valida, firmaInvalida, rechazo }` (`{ cabeceras, query, cuerpo }`), `pagoInformado`, `pagoPerdido` (`{ idExterno, monto }`), `esperadas: { cambiarPlan, cancelar, reanudar }` (`{ metodo, url }`, `url` = una parte de la URL), `aplicar(eventos)` y `contarCobros()` (el aplicador sobre un store en memoria lo pone el arnés, así el kit no conoce `Capabase`). El kit debe exportar su tipo de arnés con a lo sumo esos campos.
- **Cómo lee el adaptador de prueba `fetch`:** siempre `globalThis.fetch` en el momento de la llamada (el kit lo reemplaza durante cada caso y lo restaura al terminar).
- `app.cobro.aplicar(proveedorId, eventos)` y `app.cobro.proveedorPara(plan)` son síncronas o asíncronas indistintamente en `proveedorPara` (la prueba no hace `await` en C2; sí `await` en `aplicar`); `proveedorPara` recibe el objeto `Plan` del store.
- La notificación pasa a `procesarNotificacion` `{ cabeceras, query, cuerpo }` con las claves de cabecera en minúsculas.
- Una ruta pública inexistente responde 401 (el handler pide sesión antes del 404): por eso C20 lleva su gemelo de presencia (el proveedor elegido responde 200).
- Los tests de RF-18 que usan `FileStore` y PGlite (C5) corren con reloj real; el resto, con `Date` simulado en `2026-12-21T15:00:00.000Z`.

## Candado
Archivos de test creados o tocados (el constructor no puede editarlos):
- `capabase_core/test/cobro-proveedor.test.ts` (nuevo)
- `capabase_core/test/cobro-contrato.test.ts` (nuevo)
- `capabase_core/test/cobro-manual.test.ts` (nuevo)
- `capabase_core/test/facturacion.test.ts` (nuevo)
- `capabase_core/test/aislamiento.test.ts` (modificado: `PUBLICAS_PERMITIDAS` suma las tres rutas `cobro/:proveedor/*`)
- `capabase_core/test/consola-acciones.test.ts` (modificado: C9 espera `activa`)
- `capabase_core/test/integracion-consola.test.ts` (modificado: C21 hace `extend-trial` antes del pago)

## Vuelta 2 · ajustes pedidos por el aprobador
Comando: `pnpm --filter @capabase/core exec vitest run cobro-manual integracion-cuentas` → 2 archivos, 36 pasados / 0 fallidos. Luego `pnpm --filter @capabase/core test` → 36 archivos, 510 pasados, código 0; `pnpm typecheck` en verde.
- `cobro-manual.test.ts` · «C7 · solo un admin contrata»: `w.enviar.mockClear()` tras el ingreso de soporte (el correo es de RF-17, no del contratar).
- `integracion-cuentas.test.ts` · «C10 · RUTAS trae las rutas de toda la tanda»: la lista exacta de públicas suma `POST cobro/:proveedor/notificacion`, `GET cobro/:proveedor/vuelta`, `POST cobro/:proveedor/vuelta`.
- Son correcciones de pruebas mal armadas: pasan en verde porque el código ya existe.
- Candado suma: `capabase_core/test/integracion-cuentas.test.ts` (modificado).
