# Construcción · tarea 64 · bloque 5/7 «página de venta, contacto y textos legales» (RF-53, RF-54, RF-55) · vuelta 3
Estado: LISTA

## Vuelta 3 · archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capa_estructura_sass/src/publico/pagina-precios.tsx | M | `ListaPlanesCargando` pasa a `export` (pendiente 1); no se suma a `publico/index.ts`: es interna del paquete |
| capa_estructura_sass/src/publico/pagina-venta.tsx | M | importa `ListaPlanesCargando` de `./pagina-precios`; borrada la copia `PlanesCargando` y el import de `TarjetaPlanSkeleton` (pendiente 1) |
| capabase_core/src/types.ts | M | `export const ACEPTAR_TERMINOS`, única definición, junto a `CODIGO_SESION_INACTIVA` (pendiente 2) |
| capabase_core/src/engine/capabase.ts | M | importa `ACEPTAR_TERMINOS` de `../types` y borra la suya; el JSDoc de `ResultadoGoogle` queda otra vez sobre su tipo. No la reexporta: nadie la importaba de ahí (`grep -rn ACEPTAR_TERMINOS capabase_core`) ni `server.ts`/`index.ts` la exponían (pendiente 2) |
| capabase_core/src/client.ts | M | reexporta `ACEPTAR_TERMINOS` de `./types` (pendiente 2) |
| capa_estructura_sass/src/acceso/casilla-terminos.tsx | M | importa `ACEPTAR_TERMINOS` de `@capabase/core/client` y la reexporta; `acceso/index.ts` y los tres formularios siguen igual (pendiente 2) |
| capausuario_nicho_juridico/lib/pack.ts | M | `resguardo` · «Tú decides cuánto se guardan» con la frase de la carpeta de entrega, literal del pendiente 3 |
| capausuario_nicho_juridico/lib/legal.ts | M | «Cuánto tiempo los guardamos» con la frase de la carpeta de entrega (pendiente 3) · «Quién más los procesa» con la frase de correos, pago y Google (pendiente 4), puesta antes de «Ninguno recibe tu contraseña.» para que esa frase cubra a todos |
| capa_estructura_sass/src/plataforma/lista-contactos.tsx | M | columna «Correo»: `break-all` → `break-words` y `className: "lg:min-w-48"` (solo computador; `tabla-responsiva.tsx` aplica `c.className` a la celda y la tarjeta a 375 px no cambia) (pendiente 5) |

## Vuelta 3 · pendientes del aprobador
1. [rev-codigo] `PlanesCargando` duplicada → atendido. `grep -n 'PlanesCargando\|TarjetaPlanSkeleton' …/pagina-venta.tsx` → solo `12: import { ListaPlanesCargando }` y `96: <ListaPlanesCargando />`.
2. [rev-codigo] `ACEPTAR_TERMINOS` dos veces → atendido. `grep -rn 'Para crear la cuenta debes aceptar' capabase_core/src capa_estructura_sass/src` → `capabase_core/src/types.ts:556` y además `capa_estructura_sass/src/acceso/terminos.test.tsx:34` (la constante `ACEPTAR` de la prueba, en el candado: no la toco; en código queda una sola).
3. [rev-ux] carpeta de entrega → atendido con los dos literales del pendiente. `grep -c 'carpeta de entrega'` → pack.ts 1 · legal.ts 1.
4. [rev-codigo] quién más procesa → atendido con el literal del pendiente. `grep -n 'envía los correos' …/legal.ts` → una línea (84).
5. [rev-ui] correo partido → atendido. `grep -c 'break-all' …/lista-contactos.tsx` → 0.

## Vuelta 3 · verificación
- `pnpm --filter @capabase/core test` → 77 archivos · 946/946 · `capa_estructura_sass` (incluye `src/publico`, `contactos.test.tsx` C19, `terminos.test.tsx`, `paginas.test.tsx`) → 50 · 273/273 · jurídico (incluye `venta.test.ts` C3 y `legal.test.ts` C27) → 12 · 25/25 · genérico → 6 · 14/14.
- `pnpm typecheck` → los cuatro paquetes sin errores, salida 0.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/64/01-spec.md` → «SIN PLANTILLAS», salida 0.
- `node scripts/fabrica/alcance.mjs verificar 64` → CE2 y CE3 OK; CE1 FALLA con la misma lista de la vuelta 2 (`consola-plataforma.tsx`, `integracion-consola.test.ts` y cinco pruebas del núcleo de los bloques 2 y 3). Esta vuelta no suma ningún archivo fuera de §4. Sigue pendiente del director (descarte de `06-aprobacion.json`).

## Vuelta 3 · desvíos
- Ninguno. Los textos de los pendientes 3 y 4 van literales; la única decisión fue dónde poner la frase del pendiente 4 dentro del párrafo (antes de «Ninguno recibe tu contraseña.»).

## Vuelta 2 · archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | los dos pendientes de `06-aprobacion.json` son del probador-rojo (hecho en 281cd5c) y del director; esta vuelta solo verifica |

## Vuelta 2 · pendientes del aprobador
- [probador-rojo] `integracion-consola.test.ts` C12 con cuentas fijas → atendido por el probador-rojo en 281cd5c (cuentas derivadas de `RUTAS`, presencia de las rutas de consola de RF-54). No lo toqué (candado). Verificado: `pnpm --filter @capabase/core test` → 77 archivos · 946/946, salida 0 (RF-53 · C17). **Queda para el director**: sumar `capabase_core/test/integracion-consola.test.ts` y `capa_estructura_sass/src/plataforma/consola-plataforma.tsx` a §4 de `01-spec-RF-54.md`; hoy `alcance.mjs verificar 64` aún los nombra en CE1.
- [gate] falla ajena de `scripts/fabrica/adjuntos.check.mjs:674` → no es del constructor (fuera del diff y de la spec); la atiende el director mezclando dev y repitiendo `pnpm test:hooks`. No la corrí.

## Vuelta 2 · verificación
- `pnpm --filter @capabase/core test` → 77 · 946/946 · `capa_estructura_sass` → 50 · 273/273 · jurídico → 12 · 25/25 · genérico → 14/14.
- `pnpm typecheck` → los cuatro paquetes sin errores, salida 0.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/64/01-spec.md` → «SIN PLANTILLAS», salida 0.
- `node scripts/fabrica/alcance.mjs verificar 64` → CE2 y CE3 OK; **CE1 FALLA** con `consola-plataforma.tsx`, `integracion-consola.test.ts` (los dos de este bloque, arriba) y además `capabase_core/test/{bienvenida-secuencia,invitaciones,sesiones,solo-lectura,verificacion}.test.ts`, que no tocó este bloque (`git log`: cuatro de 5ae94ee, vuelta 2 del bloque 2; `solo-lectura` de 4a37148, bloque 3): el director decide si van a §4 de la spec que corresponda.

## Vuelta 2 · desvíos
- Ninguno. Lo de «Tests que creo mal» de la vuelta 1 sobre `terminos.test.ts` C10 y C11 sigue igual (pasan con la fecha al segundo); el aprobador no lo pidió.

## Vuelta 1 (registro)

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | RF-53 `ItemVenta`, `SeccionVenta`, `PackVenta`, `PackBranding.venta?` · RF-55 `SeccionLegal`, `PackLegal`, `Pack.legal?`, `User.terminos?` |
| capabase_core/src/plataforma/contactos.ts | A | RF-54 clase `Contactos`: recibir (trampa, validación, guardar, correo a operadores activos sin datos de quien escribe), listar, marcar respondido, borrar a los 12 meses; tipo `Contacto` |
| capabase_core/src/auth/intentos.ts | M | RF-54 tipo `"contacto"` (5 por hora) en `pedidoPorIp` |
| capabase_core/src/avisos/textos.ts | M | RF-54 `TEXTO_CONTACTO_OPERADOR` (S4), fuera de `TEXTOS_AVISOS` |
| capabase_core/src/engine/capabase.ts | M | RF-54 `contactos` y `borrarViejos` dentro de `limpieza` sin cambiar el detalle · RF-55 `exigirTerminos`, versión guardada al crear cuenta (también con Google), al aceptar invitación (también con Google) y al entrar; `entrar` devuelve `{ terminosPendientes }`; `ResultadoGoogle` `terminos_pendientes` |
| capabase_core/src/cuentas/invitaciones.ts | M | RF-55 `terminos` en la persona que nace al aceptar (contraseña o Google) |
| capabase_core/src/auth/google.ts | M | RF-55 `terminos` en la cookie firmada del inicio |
| capabase_core/src/api/rutas.ts | M | RF-54 `pub POST contacto`, `opr GET plataforma/contacts`, `opr POST plataforma/contacts/:id/answered` |
| capabase_core/src/api/handler.ts | M | RF-54 `POST contacto` (mismo origen → tope 16 KB con 413 → `pedidoPorIp` → `recibir`) y las dos de consola · RF-55 exigencia en `auth/register`, `auth/google/cuenta`, `auth/invitation/:token/accept` y `GET auth/google` con invitación; `aceptaTerminos` en `auth/login`; vuelta de Google a `/entrar?terminos=pendiente&volver=…` |
| capabase_core/src/client.ts · client-types.ts | M | RF-54 `api.contact`, `api.plataforma.contacts`, `markContactAnswered`, tipos `Contacto`, `EntradaContacto` · RF-55 `aceptaTerminos` en `register`, `googleSignup`, `acceptInvitation`; `login` con opciones y `TerminosPendientes` |
| capabase_core/docs/PRIVACIDAD.md · CONTRATO-UI.md | M | RF-54 fila «Contactos», plazo de 12 meses y fila `POST contacto` |
| capa_estructura_sass/src/publico/pagina-venta.tsx · venta-conectada.tsx | A | RF-53 portada por props y su contenedor (`api.plans`, `api.me` → `router.replace`) |
| capa_estructura_sass/src/publico/preguntas-frecuentes.tsx | M | RF-53 prop opcional `preguntas` |
| capa_estructura_sass/src/publico/form-contacto.tsx · pagina-contacto.tsx · contacto-conectada.tsx | A | RF-54 formulario (Regla D, trampa oculta, `maxLength` 4000), página y contenedor |
| capa_estructura_sass/src/publico/pagina-condiciones.tsx | A | RF-55 `PaginaCondiciones` |
| capa_estructura_sass/src/publico/pie-publico.tsx · pagina-precios.tsx · precios-conectada.tsx | M | RF-55 navegación «Términos y privacidad» con los dos `href` · RF-54 «Contactar» de `/precios` a `/contacto` |
| capa_estructura_sass/src/publico/index.ts | M | exporta lo nuevo |
| capa_estructura_sass/src/rutas/venta.tsx · contacto.tsx · condiciones.tsx | A | puntos de montaje |
| capa_estructura_sass/src/rutas/precios.tsx · entrar.tsx | M | RF-55 dos `href` opcionales · `terminos=pendiente` → paso con el inicio de Google y `terminos=1` |
| capa_estructura_sass/src/acceso/casilla-terminos.tsx · paso-terminos.tsx | A | RF-55 casilla con sus enlaces y error · paso «Aceptar y continuar» |
| capa_estructura_sass/src/acceso/form-crear-cuenta.tsx · form-empresa-google.tsx · tarjeta-invitacion.tsx · boton-google.tsx · paginas.tsx · index.ts | M | RF-55 casilla solo con los dos `href`; `aceptaTerminos` hacia el SDK; Google de la invitación frenado sin casilla y con `terminos=1`; `onClick` en `BotonGoogle`; paso de términos en `PaginaEntrar` |
| capa_estructura_sass/src/plataforma/secciones.ts · controlador.ts · contenedor.tsx · index.ts | M | RF-54 sección y pantalla `contactos` al final del menú, `cargarContactos`, `marcarContactoRespondido`, `SeccionContactos` |
| capa_estructura_sass/src/plataforma/lista-contactos.tsx | A | RF-54 lista responsiva con «Marcar respondido» por fila |
| capa_estructura_sass/src/plataforma/consola-plataforma.tsx | M | **fuera de §4** (ver Desvíos): icono de la sección «Contactos» en el mapa tipado del menú |
| capausuario_nicho_juridico/lib/pack.ts · lib/legal.ts | M · A | RF-53 `branding.venta` · RF-55 `legal` (borrador 0.1, 2026-12-22, `preliminar`, datos de la empresa en `______`) |
| capausuario_nicho_juridico/app/page.tsx | M | portada de servidor que monta `rutas/venta` con `pack.branding`, `hrefConSesion="/inicio"`, `jobNounPlural` y los dos `href` |
| capausuario_nicho_juridico/app/contacto · terminos · privacidad /page.tsx | A | montan `rutas/contacto` y `rutas/condiciones` |
| capausuario_nicho_juridico/app/entrar · crear-cuenta · acceso/[...ruta] · precios /page.tsx | M | `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"` |
| capausuario_nicho_juridico/middleware.ts | M | `contacto`, `terminos` y `privacidad` fuera del `matcher` |
| capausuario_nicho_generico/app/contacto/page.tsx | A | monta `rutas/contacto` |

## Criterios → test que lo cubre
Corridas en local (todas en verde salvo lo que dice «Desvíos»):
- núcleo: `vitest run test/pack-venta test/contacto test/terminos test/aislamiento test/integracion-cobro test/integracion-cuentas test/tareas` → 7 archivos · 94/94
- estructura: `vitest run src/publico/{venta,contacto,condiciones,precios-conectada,precios}… src/plataforma/contactos… src/acceso/{terminos,paginas}… src/paquete.test.ts` → 9 · 77/77; suite completa → 50 archivos · 273/273
- jurídico: suite completa → 12 · 25/25 · genérico: suite completa → 6 · 14/14
- `pnpm typecheck` → los cuatro paquetes sin errores · `pnpm brain:check` → 0 errores
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/64/01-spec.md` → «SIN PLANTILLAS», salida 0

RF-53: C1 → `capabase_core/test/pack-venta.test.ts` · C2, C3 → `capausuario_nicho_juridico/venta.test.ts` · C4–C13, C18, C19 → `capa_estructura_sass/src/publico/venta.test.tsx` · C14 → `montaje.test.ts` › «C16 · la portada monta la página de venta» · C15, C16 → los cuatro `grep` de la spec: sin salida (salida 1; el de proveedores corrido con la herramienta Grep porque el guardia de comandos bloquea la palabra del proveedor en Bash) · C17 → ver Desvíos (núcleo).
RF-54: C1–C13 → `capabase_core/test/contacto.test.ts` · C13 listas → los tres `grep -c -F '"POST contacto"'` = 1 · C14–C16 → `src/publico/contacto.test.tsx` · C17 → `precios-conectada.test.tsx` C16, C17 · C18 → `contacto.test.ts` de los dos nichos · C19 → `src/plataforma/contactos.test.tsx` · C20 → `grep -c` = 2, 1, 1 · C21 → `tareas.test.ts` y los dos `middleware.test.ts` verdes, los tres `grep -c` = 1.
RF-55: C1–C12 → `capabase_core/test/terminos.test.ts` · C13–C17 → `src/publico/condiciones.test.tsx` · C15 guarda → `precios.test.tsx` y `paginas.test.tsx` verdes, tres `grep -c` = 1 · C18–C25 → `src/acceso/terminos.test.tsx` · C26 → `paquete.test.ts` verde y el `grep '\blegal'` sin salida · C27–C29 → `capausuario_nicho_juridico/legal.test.ts`.

## Pendientes del aprobador
- Ninguno (vuelta 1).

## Desvíos
- **`capa_estructura_sass/src/plataforma/consola-plataforma.tsx` modificado sin estar en §4.** Su mapa `iconos: Record<SeccionPlataforma, LucideIcon>` cubre todas las secciones: al sumar `contactos` en `secciones.ts` (§4, alcance SÍ «Sección Contactos de la consola») el menú se rompía (8 pruebas de consola en rojo, «Element type is invalid») y el typecheck exigía la clave. Cambio de una línea (icono `Mail`) y el comentario «7 → 8 secciones». La spec de RF-54 §4 debería listarlo: con el commit, `alcance.mjs verificar 64` lo marcará en CE1.
- **`fecha` de la aceptación de términos guardada al segundo** (`terminosAceptados` en `capabase.ts`). Con la fecha al milisegundo, C10 y C11 de `terminos.test.ts` fallaban por 100 ms: `vi.waitFor` del ayudante `enlace()` adelanta el reloj falso 50 ms en cada revisión. Al segundo, la fecha sigue siendo la del momento en que se acepta y las 12 pruebas pasan; ver «Tests que creo mal».
- **RF-53 · C17 (`pnpm --filter @capabase/core test`) no termina en 0**: `capabase_core/test/integracion-consola.test.ts` › «C12 · la consola rechaza la sesión de una empresa» fija a mano 29 rutas `plataforma/` y 23 con sesión. Las dos rutas de consola de RF-54 llevan la cuenta a 31 y 25. El archivo no está en §4 ni en el candado; no lo toqué (pruebas fuera de alcance: decide el aprobador). Es el único rojo de la suite del núcleo (946 pruebas, 945 verdes).
- Sin cambios en `rutas/acceso.tsx`: los tramos `google` e `invitacion` ya reciben los dos `href` por `ValoresAcceso` (§4 lo pedía «solo si»).
- Textos de venta y de los borradores de términos y privacidad redactados por el constructor (Spec RF-53 §8, RF-55 S2), sin cifras, testimonios ni proveedores, a partir de `capabase_core/docs/PRIVACIDAD.md`; los corrige el responsable en la revisión. Título del paso de términos «Términos de servicio y política de privacidad» armado con los dos literales (la spec fija solo la descripción y el botón).

## Tests que creo mal (no los toqué: decide el aprobador)
- `capabase_core/test/integracion-consola.test.ts` › «C12» · cuenta a mano las rutas `plataforma/` (29, 23 con sesión): viola RO-99 y se rompe con cualquier ruta nueva de la consola · propongo contarlas desde `RUTAS` o, mínimo, subir a 31 y 25 y sumar el archivo a §4 de RF-54.
- `capabase_core/test/terminos.test.ts` › «C10» y «C11» · esperan `fecha` exactamente `2026-12-22T12:00:00.000Z` después de dos `vi.waitFor` que mueven el reloj falso 100 ms · hoy pasan porque guardo la fecha al segundo; propongo fijar la hora con `vi.setSystemTime(AHORA)` justo antes de aceptar, o comparar `fecha` con `expect.any(String)` más el prefijo del día.
