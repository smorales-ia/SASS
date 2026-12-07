# Spec · bloque 9/9 · integración (tarea 27)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 9/9 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 27 · INT-1 · Integración de la tanda C (bloque 9)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Tanda:** bloque 9/9 «integración» (INT-1)
- **Rehecha con las Respuestas** de smorales-ia (`issue.md` §Respuestas, 06-12) y con las nueve specs de la tanda ya rehechas
  con ellas: INT-1 · P1, P2 y P3; RF-35 · P1 y P2; RF-36 · P3 y P4; RF-37 · P5; RF-38 · P2; RF-39 · P1 y P3; RF-40 · P1;
  RF-41 · P3; RF-42 · P1. Cada criterio que sale de una respuesta lo dice con `**Respuesta:**`.

## 1. Objetivo
Probar juntas las pantallas que los bloques 1–8 construyen por separado en `@capabase/estructura` y montan en los dos nichos:
que cada enlace, redirección y enlace de correo de la tanda llegue a una pantalla real en los dos nichos (incluida la vuelta
a la ruta pedida tras entrar), que cada rol vea solo lo suyo, que la cuenta recorra sus estados con la misma lectura en Plan
y en las franjas, y que los correos y la factura que la tanda dispara salgan por el SDK con los campos de la Spec. No agrega
comportamiento: tests de integración y las tres uniones que ningún bloque tiene en su alcance (la bienvenida conectada a sus
dos puntos de montaje y una sola definición del destino tras entrar).

## 2. Contexto (fuentes)
- **Specs de la tanda** (fuente de cada criterio; se citan «RF-xx · Cn»): `01-spec-RF-34.md` … `01-spec-RF-42.md`, todas
  `Estado: LISTA` y rehechas con las Respuestas.
- Spec §1.9 · RF-34 … RF-42 (por el mapa, §1.9 líneas 131-144; sin ⚠). En particular RF-35 (rutas comunes re-exportadas,
  `matcher` con las rutas con sesión, `<CampanaAvisos/>` y `<FranjaCuenta/>` en el marco, `<ListaBienvenida/>` en el inicio) y
  RF-38 (Configuración: Perfil, Empresa, Equipo, Seguridad, Avisos, Plan (RF-39) y Privacidad). Spec §1.1 · RN-04 (motivo en
  toda acción del operador), RN-05, RN-06. Spec §1.4 · RF-12 (402 al invitar sobre el plan). Spec §1.5 · RF-16, RF-17. Spec
  §1.6 · RF-22.
- **Respuestas** (`issue.md` §Respuestas):
  - INT-1 · P1: el archivo de página del nicho «importa su pantalla de `@capabase/estructura` y la exporta por defecto,
    pasando solo valores del nicho» (C2 mide esa forma).
  - INT-1 · P2: `jsdom`, `@testing-library/react` y `@testing-library/user-event` los suma el bloque 1 (RF-34 · C3): este bloque
    no toca ningún `package.json`.
  - INT-1 · P3: una sola ubicación para lo compartido, `src/comun/`, y `src/lib/formato.ts` para formatos (C13).
  - RF-35 · P1: sin sesión, `/entrar?volver=<ruta>` y, tras entrar, vuelta a esa ruta (C6, C7). RF-35 · P2: `/plataforma/**`
    fuera del redirect de usuario; la redirige el contenedor de RF-41 (C7).
  - RF-36 · P4: la portada de cada nicho enlaza a `/entrar` y `/crear-cuenta` (C1). RF-37 · P5 y RF-41 · P3: `hrefInicio` y
    `hrefNuevoTrabajo` que pasa el nicho; soporte vuelve al inicio del nicho (C5).
  - RF-38 · P2: `/configuracion` → `/configuracion/perfil`, entrada extra «Documentos» del nicho (C1, C4). RF-39 · P1 y P3:
    vista de quien no es admin y sin «Tu plan» en `prueba` y `suspendida` (C8, C9). RF-40 · P1: sin franja de cuota con la
    cuenta suspendida (C9). RF-36 · P3 y RF-42 · P1: «Contactar» sin correo de soporte va a `/crear-cuenta` (C3).
- Skill `spec-factory` §Tanda (cuatro clases) · referencia de la fábrica §Tanda (los tests de un bloque cerrado no se tocan) ·
  skill `reglas-proyecto` (la prueba del jurídico sigue en verde; textos sin signos de exclamación) · skills `plataforma-datos`
  y `plataforma-automatizacion` sin plataforma elegida (no hay orquestador ni tabla de auditoría propia de la interfaz: S3).
- ADR-034 (pantallas comunes en el paquete, montadas por cada nicho) · ADR-045 · ADR-010.
- **Lo que las specs hermanas dejan a INT-1:** RF-37 §3 NO (conectar `src/rutas/bienvenida.tsx` y
  `src/marco/lista-bienvenida.tsx` con `src/bienvenida/index.ts`, «→ #27 INT-1»; está en el SÍ); RF-38 §6 «Aviso a INT-1 y
  RF-39» (Plan va dentro del marco por el `layout` del nicho); RF-39 §6 (vuelta `?pago=confirmando` por `/entrar?volver=`);
  RF-41 §6 (soporte → `hrefInicio` del nicho con la franja de RF-40; `crearControlador(api, { hrefInicio })`); RF-40 §6 (la
  suspendida sin cuota). Grep `→ #27` en `.fabrica/tareas/` fuera de la 27: sin resultados.
- **Código medido (FA-48), 07-12-2026:** `capa_estructura_sass/src/` y `capa_estructura_sass/package.json` no existen (Glob);
  `capabase_core/src/client.ts` no contiene ninguno de los literales de C14 (Grep: 0); la vuelta del pago redirige a
  `/configuracion/plan?pago=confirmando` (`capabase_core/src/api/handler.ts:141`); los correos abren `/acceso/verificar`,
  `/acceso/restablecer`, `/acceso/invitacion` y `/plataforma/alta` (`capabase_core/src/auth/tokens.ts:62-65`); `api.invite`
  manda a `POST /team` el objeto que recibe (`client.ts:174`); los nombres de paquete y sus scripts (`test`, `typecheck`,
  `build`) son los de C15 (`package.json` del núcleo y de los nichos; el script `test` del genérico lo suma RF-35).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- **Navegación:** cada destino interno de la tanda (enlaces, redirecciones y enlaces de los correos del núcleo) tiene página en
  los dos nichos, y la de cada ruta común dibuja una pantalla del paquete, no «no encontrado».
- **Navegación:** los enlaces que dibujan las pantallas por props llevan a una página que existe.
- **Navegación:** Plan se ve dentro de un solo marco de Configuración (el del `layout` de RF-38), con «Plan» activa.
- **Navegación:** el inicio que pasa cada nicho a entrar, crear cuenta, invitación, bienvenida y consola es la página que
  tiene la lista de bienvenida y el marco con las franjas, y la bienvenida y la lista usan el mismo nuevo trabajo.
- **Navegación:** la vuelta tras entrar: la `location` del middleware se lee en Entrar y la persona llega a la ruta pedida.
- **Unión:** `ListaBienvenida` de `@capabase/estructura/marco` es la de RF-37 y el módulo `src/rutas/bienvenida.tsx` es
  `PaginaBienvenida` de RF-37.
- **Unión:** una sola definición de `destinoTrasEntrar` (la de `src/comun/volver.ts`, RF-35): `src/acceso/destino.ts` la
  re-exporta (Respuesta INT-1 · P3).
- **Permisos:** la matriz efectiva del `middleware.ts` (matcher más respuesta) de cada nicho sobre las rutas de la tanda, sin
  cookie y con la cookie de sesión del nicho.
- **Permisos:** un mismo `api.me()` decide qué ven admin y lector en Empresa, Equipo, Plan, Privacidad, la lista y la bienvenida.
- **Estados:** la cuenta pasa por prueba → activa → cancelación pendiente → activa → suspendida → activa, con las acciones del
  admin (RF-39) y del operador (RF-41), y Plan y las franjas (RF-40) muestran lo que devuelve `GET account`.
- **Documentos:** el correo de confirmación (tres pantallas), la invitación (dos pantallas) y la factura de un cobro (subida por
  el operador, descargada por el admin) salen por el SDK real con `fetch` simulado y los campos de la Spec.
- **Lo compartido y el SDK unidos:** una sola definición de cada pieza común y de cada formato, y un solo método por endpoint
  en `capabase_core/src/client.ts` aunque varios bloques lo usen.
- **Suite junta en verde:** las pruebas de los nueve bloques, los typecheck y los build pasan juntos.

**NO**
- Rehacer, mover o renombrar lo que construyó un bloque: `src/ui/`, `src/comun/`, `src/lib/`, `src/acceso/` (salvo la línea de
  re-export de `destino.ts`), `src/bienvenida/`, `src/componentes/`, `src/contenedores/`, `src/avisos/`, `src/plataforma/`,
  `src/publico/`, los demás módulos de `src/rutas/` y `src/marco/`, ni sus tests (referencia §Tanda).
- Cambiar textos, reglas o estados de una pantalla: cada uno es del criterio de su RF.
- Quitar el marco que dibuje el contenedor de Plan de RF-39 si lo dibuja (choque con RF-38, §7 P1): es del bloque 5.
- Tocar `capabase_core/**`, un `middleware.ts`, un `next.config.ts`, un `package.json`, `pnpm-lock.yaml`, `railway.json`, las
  páginas de los nichos o `scripts/nuevo-nicho.mjs` (los cambian los bloques 1–8).
- Enlazar `/precios` desde la portada o la barra (RF-42 §8).
- Un envío real de correo, una llamada a Mercado Pago o la base de producción.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capa_estructura_sass/src/integracion/rutas.test.ts` | crear | C1, C2, C5 (entorno node; `fs` sobre los nichos e identidad de módulos) |
| `capa_estructura_sass/src/integracion/navegacion.test.tsx` | crear | C3, C4, C6 (jsdom; SDK y `next/navigation` simulados) |
| `capa_estructura_sass/src/integracion/permisos.test.tsx` | crear | C8 (jsdom; SDK simulado) |
| `capa_estructura_sass/src/integracion/estados.test.tsx` | crear | C9 (jsdom; SDK simulado) |
| `capa_estructura_sass/src/integracion/documentos.test.tsx` | crear | C10–C12 (jsdom; SDK real con `fetch` simulado) |
| `capa_estructura_sass/src/integracion/compartido.test.ts` | crear | C13 (identidad de `destinoTrasEntrar`) |
| `capausuario_nicho_generico/permisos-integracion.test.ts` | crear | C7 (genérico) |
| `capausuario_nicho_juridico/permisos-integracion.test.ts` | crear | C7 (jurídico) |
| `capa_estructura_sass/src/rutas/bienvenida.tsx` | modificar | su `default` es `PaginaBienvenida` de `src/bienvenida/index.ts` (C5) |
| `capa_estructura_sass/src/marco/lista-bienvenida.tsx` | modificar | re-exporta `ListaBienvenida` de `src/bienvenida/index.ts` (C5) |
| `capa_estructura_sass/src/acceso/destino.ts` | modificar | re-exporta `destinoTrasEntrar` de `../comun/volver` en vez de definirla (C13) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos inventados en todas las pruebas: producto «Producto Prueba», empresa `org_1` «Empresa Prueba», persona
`usr_1` «Persona Prueba» `persona@ejemplo.cl`, operadora «Olga Prueba» `olga@prueba.test`, planes Profesional (`"49000"`, 150
trabajos, 10 personas) y Empresa (`"190000"`, 1000, 50), `periodoFin` `"2027-01-05T15:00:00.000Z"`, cobro `cob_1` de
`"49000"`. Las pruebas del paquete corren con `pnpm --filter @capabase/estructura test`; las que hacen clic llevan
`// @vitest-environment jsdom` en su primera línea y usan `@testing-library/react` y `@testing-library/user-event` (RF-34 · S2).
`next/navigation` (`useRouter`, `usePathname`, `useSearchParams`, `notFound`, `redirect`) y `sonner` van simulados.

**Regla de ruta** (la usan C1–C3 y C5): una ruta `R` (sin su `?…`) «tiene página» en un nicho si existe un `app/**/page.tsx`
del nicho cuyo camino, quitando los segmentos entre paréntesis (`(app)`), es igual a `R`; o, si no hay uno exacto, uno con un
segmento `[x]` que toma un solo tramo; o, si tampoco, uno que termina en `[...x]` (uno o más tramos) o `[[...x]]` (cero o más)
con el prefijo igual. Si hay varios, sirve el primero en ese orden (S1). «El archivo que sirve `R`» es ese.

*Navegación*
- **C1** · Dado el árbol `app/` de cada nicho tras la tanda · Cuando la prueba aplica la regla de ruta a cada destino de esta
  tabla · Entonces cada uno tiene página en los dos nichos, salvo los marcados con un nicho, que se miden solo en el suyo
  · **Integración:** navegación · **Respuesta:** `issue.md` §Respuestas RF-36 · P4, RF-38 · P2 y RF-41 · P3
  | Destino | Lo enlaza o redirige |
  |---|---|
  | `/` | marca de `/precios` (RF-42 · C8) |
  | `/entrar`, `/crear-cuenta` | portada (RF-35 · C15, C16) · middleware (RF-35 · C11) · RF-42 · C6, C8 · RF-36 · C10, C13 |
  | `/acceso/olvide` | RF-36 · C10, C27 |
  | `/acceso/verificar`, `/acceso/restablecer`, `/acceso/invitacion` | correos del núcleo (`tokens.ts:62-64`) · RF-36 · C32 |
  | `/bienvenida` | RF-37 · C27 |
  | `/configuracion`, `/configuracion/perfil`, `/configuracion/empresa`, `/configuracion/equipo`, `/configuracion/seguridad`, `/configuracion/avisos`, `/configuracion/plan`, `/configuracion/privacidad`, `/configuracion/documentos` | barra de los nichos · RF-38 · C4, C5, C15, C30 · RF-37 · C19, C20 · RF-39 · C10, C14 · RF-40 · C17 · `handler.ts:141` |
  | `/avisos` | RF-40 · C6 |
  | `/precios` | RF-35 (ruta común) |
  | `/plataforma`, `/plataforma/entrar`, `/plataforma/alta`, `/plataforma/empresas`, `/plataforma/empresas/org_1`, `/plataforma/planes`, `/plataforma/cobros`, `/plataforma/avisos`, `/plataforma/bitacora`, `/plataforma/operadores` | RF-41 · C8, C24, C26 · `tokens.ts:65` |
  | `/dashboard`, `/nuevo` (genérico) · `/inicio`, `/operaciones/nueva` (jurídico) | RF-35 · C5 (`hrefInicio`, `hrefNuevoTrabajo`) · RF-41 · C33 |
  · **Verifica:** `capa_estructura_sass/src/integracion/rutas.test.ts` › «C1 · cada destino de la tanda tiene página en los dos nichos»
- **C2** · Dado cada destino de C1 que es una ruta común (todos salvo `/`, `/configuracion`, `/configuracion/documentos` y los
  propios de un nicho), en cada nicho · Cuando la prueba lee el archivo que lo sirve · Entonces ese archivo no contiene
  `notFound` y tiene al menos un especificador de `import` o `export … from` que empieza con `@capabase/estructura`; cada uno de
  esos especificadores, resuelto con `exports` de `capa_estructura_sass/package.json` (patrones con `*` incluidos), apunta a un
  archivo que existe bajo `capa_estructura_sass/src/`; y ninguno de esos archivos que esté en `src/rutas/`, salvo `acceso.tsx`
  y `plataforma.tsx` (comodines que responden «no encontrado» a un tramo desconocido, RF-36 · C32 y RF-41 · C7), contiene
  `notFound` (une RF-35 · C5 con el bloque de cada pantalla: ningún destino queda en el punto de montaje vacío de RF-35 · S1)
  · **Integración:** navegación · **Respuesta:** `issue.md` §Respuestas INT-1 · P1
  · **Verifica:** `capa_estructura_sass/src/integracion/rutas.test.ts` › «C2 · cada ruta común llega a una pantalla del paquete»
- **C3** · Dado, con el SDK en promesas pendientes, estas pantallas dibujadas: `PaginaPrecios` de `src/publico/index.ts` con
  los planes Profesional y uno sin precio, `diasPrueba={14}`, `hrefInicio="/"`, `hrefEntrar="/entrar"`,
  `hrefCrearCuenta="/crear-cuenta"` y `hrefContacto` = `destinoContacto(undefined)` (RF-42 · C4, C8); `PaginaEntrar` y
  `PaginaCrearCuenta` de `src/acceso/index.ts` con `productName="Producto Prueba"` y `hrefInicio="/dashboard"`;
  `ConfiguracionMarco` de `src/contenedores/configuracion/index.ts` con `entradasExtra={[{ etiqueta: "Documentos", href:
  "/configuracion/documentos" }]}` y `usePathname()` en `/configuracion/perfil`; y `AltaOperador` de `src/plataforma/index.ts`
  con los 8 `codigosRespaldo` (RF-41 · C24); más la lista de `hrefPlataforma` para las 9 pantallas de RF-41 · C8 · Cuando la
  prueba junta todos los valores de `href` que empiezan con `/` y no con `//` ni `/api/` · Entonces la lista contiene `/`,
  `/entrar`, `/crear-cuenta`, `/acceso/olvide`, `/configuracion/plan`, `/configuracion/documentos` y `/plataforma/entrar`, y cada
  valor tiene página en los dos nichos por la regla de ruta (`/dashboard`, solo en el genérico); y el enlace «Contactar por el
  plan …» del plan sin precio tiene `href="/crear-cuenta"` (los nichos aún no llenan `correoSoporte`, RF-36 §3 NO)
  · **Integración:** navegación · **Respuesta:** `issue.md` §Respuestas RF-42 · P1, RF-36 · P3 y RF-38 · P2
  · **Verifica:** `capa_estructura_sass/src/integracion/navegacion.test.tsx` › «C3 · los enlaces de las pantallas llevan a una página»
- **C4** · Dado lo que dibuja cada nicho en `/configuracion/plan`: `ConfiguracionMarco` de
  `src/contenedores/configuracion/index.ts` con `entradasExtra={[{ etiqueta: "Documentos", href: "/configuracion/documentos" }]}`
  (lo que pone el `layout` del nicho, RF-38 · C30) envolviendo el `default` de `src/rutas/configuracion-plan.tsx`, con
  `usePathname()` en `/configuracion/plan`, `api.me()` admin y las demás lecturas del SDK pendientes · Cuando se dibuja ·
  Entonces hay exactamente un encabezado de nombre «Configuración» y un solo enlace de nombre «Plan» con
  `href="/configuracion/plan"`; el menú trae, en orden, «Perfil», «Empresa», «Equipo», «Seguridad», «Avisos», «Plan»,
  «Privacidad» y «Documentos» (8 enlaces); solo «Plan» lleva `aria-current="page"`; y hay un `role="status"` de nombre «Cargando
  tu plan» (une RF-38 · C4, C5 y C30 con RF-39 · C23, C28: la Spec pone Plan como sección de Configuración y el marco lo pone
  el `layout`, S4) · **Integración:** navegación · **Respuesta:** `issue.md` §Respuestas RF-38 · P2
  · **Verifica:** `capa_estructura_sass/src/integracion/navegacion.test.tsx` › «C4 · Plan se ve dentro de un solo marco de Configuración»
- **C5** · Dado cada nicho tras la tanda, con `I` = el texto entre comillas dobles que sigue a `hrefInicio` (con `=` o `:`) en
  `app/entrar/page.tsx` y `N` = el que sigue a `hrefNuevoTrabajo` en `app/bienvenida/page.tsx` · Cuando la prueba lee los
  archivos y los módulos · Entonces: (a) `I` es `"/dashboard"` en el genérico e `"/inicio"` en el jurídico, y `N` es `"/nuevo"`
  y `"/operaciones/nueva"`; (b) el mismo `I` sigue a `hrefInicio` en `app/crear-cuenta/page.tsx`, `app/acceso/[...ruta]/page.tsx`,
  `app/bienvenida/page.tsx` y `app/plataforma/[[...ruta]]/page.tsx`; (c) el archivo que sirve `I` está bajo `app/(app)/`,
  contiene `<ListaBienvenida` y `hrefNuevoTrabajo="<N>"`, y `app/(app)/layout.tsx` contiene `<FranjaCuenta`; (d) `N` tiene
  página; (e) `ListaBienvenida` exportado por `capa_estructura_sass/src/marco/index.ts` es el mismo valor (`toBe`) que el de
  `capa_estructura_sass/src/bienvenida/index.ts`; y (f) el `default` de `capa_estructura_sass/src/rutas/bienvenida.tsx` es el
  mismo valor que `PaginaBienvenida` de `src/bienvenida/index.ts` (une RF-35 · C5, C6 y C7, RF-36 · C10, C17, C29, RF-37 · C17,
  C19, C27 y RF-41 · C16, C33 con RF-40 · C18: quien entra, crea la cuenta, acepta una invitación o entra como soporte llega al
  inicio donde están la lista y las franjas, y la lista abre la bienvenida, que vuelve a ese mismo inicio)
  · **Integración:** navegación · **Respuesta:** `issue.md` §Respuestas RF-37 · P5 y RF-41 · P3
  · **Verifica:** `capa_estructura_sass/src/integracion/rutas.test.ts` › «C5 · inicio, lista, bienvenida y soporte calzan en cada nicho»
- **C6** · Dado `URL` = `http://localhost/entrar?volver=%2Fconfiguracion%2Fplan%3Fpago%3Dconfirmando` (la `location` que da el
  middleware de cada nicho para la vuelta del pago sin sesión, C7 y RF-35 · C12) y `api.login` simulado que resuelve una
  `Session` · Cuando la prueba llama el `default` de `src/rutas/entrar.tsx` con `productName: "Producto Prueba"`,
  `hrefInicio: "/inicio-prueba"` y `searchParams` = `Promise.resolve(Object.fromEntries(new URL(URL).searchParams))`, dibuja el
  elemento que devuelve, escribe `persona@ejemplo.cl` y `clave-prueba-1` y pulsa «Entrar» · Entonces el elemento es
  `PaginaEntrar` con `props.volver === "/configuracion/plan?pago=confirmando"`, `api.login` se llama una vez y
  `router.replace` se llama con `"/configuracion/plan?pago=confirmando"`; y con
  `volver=https%3A%2F%2Fotro.ejemplo%2Fx` en la URL, `router.replace` se llama con `"/inicio-prueba"` (une RF-35 · C12 y C14 con
  RF-36 · C11 y C33 y RF-39 · C24: la vuelta de Mercado Pago llega a Plan aunque la sesión haya vencido)
  · **Integración:** navegación · **Respuesta:** `issue.md` §Respuestas RF-35 · P1
  · **Verifica:** `capa_estructura_sass/src/integracion/navegacion.test.tsx` › «C6 · tras entrar vuelve a la ruta pedida»

*Permisos*
- **C7** · Dado el `middleware.ts` de cada nicho y el resultado efectivo de una petición `GET http://localhost<R>` (si el
  `config` no intercepta `R`, por ejemplo según `unstable_doesMiddlewareMatch` de `next/experimental/testing/server`, la
  petición pasa; si la intercepta, manda `middleware(req)`) · Cuando la prueba lo calcula sin cookies y con la cookie
  `sessionCookieName(pack.id)` = `prueba` (`pack.id` de `lib/pack.ts`) · Entonces:
  | Rutas | Sin cookie | Con la cookie del nicho |
  |---|---|---|
  | `/`, `/entrar`, `/crear-cuenta`, `/acceso/verificar`, `/acceso/olvide`, `/acceso/restablecer`, `/acceso/invitacion`, `/precios` | pasa | pasa |
  | `/plataforma`, `/plataforma/entrar`, `/plataforma/alta`, `/plataforma/empresas/org_1` | pasa | pasa |
  | `/bienvenida`, `/avisos`, `/configuracion`, `/configuracion/perfil`, `/configuracion/empresa`, `/configuracion/equipo`, `/configuracion/seguridad`, `/configuracion/avisos`, `/configuracion/plan`, `/configuracion/privacidad`, `/configuracion/documentos` y el inicio del nicho (`/dashboard` · `/inicio`) | 307 con `location` de `pathname` `/entrar` y `searchParams.get("volver")` = la ruta pedida | pasa |
  | `/configuracion/plan?pago=confirmando` | 307 a `pathname` `/entrar` con `searchParams.get("volver")` = `/configuracion/plan?pago=confirmando` | pasa |
  («pasa» = la ruta no es interceptada o la respuesta trae `x-middleware-next: 1`.) Une RF-35 · C9–C12 con RF-36 (rutas
  públicas), RF-42 §3 (pública), RF-41 · C26 (sin sesión de operador la consola lleva a `/plataforma/entrar` desde su
  contenedor, no el middleware) y las rutas con sesión de RF-37, RF-38, RF-39 y RF-40 · **Integración:** permisos
  · **Respuesta:** `issue.md` §Respuestas RF-35 · P1 y P2
  · **Verifica:** `capausuario_nicho_generico/permisos-integracion.test.ts` y `capausuario_nicho_juridico/permisos-integracion.test.ts` › «C7 · matriz del middleware de la tanda»
- **C8** · Dado `api` de `@capabase/core/client` simulado con `api.me()` → `usr_1` rol `lector` de «Empresa Prueba» con
  `lastLoginAt` `2026-12-01T10:00:00Z`, `api.pack()` → «Producto Prueba», `api.account()` → `activa` con Profesional y
  `periodoFin`, `api.plans()` con Profesional y Empresa, `api.team()` con `usr_1` y otra persona, `api.onboarding()` con
  `empresa` hecho, `equipo` y `primer_trabajo` sin hacer y `oculta: false` · Cuando se montan, uno por vez, `PaginaEmpresa`,
  `PaginaEquipo` y `PaginaPrivacidad` (con un hijo `<p>Contenido del nicho</p>`) de `src/contenedores/configuracion/index.ts`, el
  `default` de `src/rutas/configuracion-plan.tsx`, `ListaBienvenida` de `src/marco/index.ts` con `hrefNuevoTrabajo="/nuevo-prueba"`
  y el `default` de `src/rutas/bienvenida.tsx` con `hrefInicio="/inicio-prueba"` y `hrefNuevoTrabajo="/nuevo-prueba"`, y se
  espera a que terminen las cargas · Entonces, con rol `lector`: Empresa, Equipo, Privacidad y Plan muestran un `role="note"` con
  «Solo un administrador puede cambiar esto.»; no aparecen el botón «Guardar» en Empresa, «Datos de facturación», «Invitar
  persona», «Planes de Producto Prueba», «Elegir este plan», «Cancelar plan» ni «Historial de cobros»; la lista no muestra
  «Primeros pasos»; la bienvenida llama `router.replace("/inicio-prueba")` y no muestra «Confirma tu empresa»; y
  `api.billingProfile`, `api.payments`, `api.invite` y `api.updateSettings` no se llaman. Con rol `admin` y los mismos datos
  (más `api.billingProfile` y `api.payments` que resuelven): aparecen «Datos de facturación», «Invitar persona», «Historial de
  cobros» y «Primeros pasos», ninguna de las cuatro pantallas de configuración muestra ese `role="note"` y la bienvenida no llama
  `router.replace` y muestra «Confirma tu empresa» (une RF-38 · C14, C21, C28 con RF-39 · C25 y RF-37 · C4, C5, C19, C21: un
  mismo `api.me()` decide en las seis pantallas) · **Integración:** permisos · **Respuesta:** `issue.md` §Respuestas RF-39 · P1
  · **Verifica:** `capa_estructura_sass/src/integracion/permisos.test.tsx` › «C8 · admin y lector en Configuración y bienvenida»

*Estados*
- **C9** · Dado una sola sesión `admin` (`api` simulado, con `api.billingProfile` completo y `api.payments` → `[]`), `api.account()`
  que devuelve en cada paso la cuenta de la tabla, y la consola con `crearControlador(apiOperador, { hrefInicio: "/inicio-prueba" })`
  de `src/plataforma/index.ts` sobre otro `api` simulado cuyos `orgAction` y `org` resuelven · Cuando la prueba monta juntos
  `<FranjaCuenta />` de `src/marco/index.ts` y lo de C4 (marco y Plan), hace la acción de cada paso y vuelve a montar ambos
  cuando la acción es del operador · Entonces, en cada paso:
  | Paso | Acción | `GET account` después | Plan muestra | Franjas muestran |
  |---|---|---|---|---|
  | 1 | (inicio) | `prueba`, `pruebaDiasRestantes: 9`, franjas `[prueba «Te quedan 9 días de prueba» con acción «Elegir plan» → /configuracion/plan]` | insignia «Prueba», «Elegir este plan» en Profesional, ni «Tu plan» ni «Cancelar plan» (RF-39 · C5) | en la sección «Estado de tu cuenta», ese texto y el enlace «Elegir plan» con `href="/configuracion/plan"` (RF-40 · C17) |
  | 2 | operador: `accionEmpresa("org_1", "pago_manual", { monto: "49000", fecha: "2026-12-01", medio: "transferencia", periodo: "2026-12", motivo: " Pago recibido " })` | `activa`, `franjas: []` | «Activo», «Próximo cobro el 5 de enero de 2027», «Cancelar plan», «Tu plan» deshabilitado en Profesional (RF-39 · C4, C7) | nada: ninguna `section`, enlace ni botón (RF-40 · C19) |
  | 3 | admin: «Cancelar plan» y «Cancelar plan» en el diálogo | `activa`, `cancelarAlFinal: true` | «Tu plan termina el 5 de enero de 2027» y «Reanudar plan», sin «Cancelar plan» (RF-39 · C17) | nada |
  | 4 | admin: «Reanudar plan» | `activa`, `cancelarAlFinal: false` | «Cancelar plan», sin «Reanudar plan» (RF-39 · C18) | nada |
  | 5 | operador: `accionEmpresa("org_1", "suspender", { motivo: "Prueba de integración" })` | `suspendida`, `motivoSuspension: "operador"`, franjas `[suspendida «Cuenta suspendida de prueba» sin acción]` (sin `cuota`, RF-40 · C3) | insignia «Suspendido», sin «Cancelar plan» ni «Tu plan», «Elegir este plan» en Profesional (RF-39 · C5) | ese texto con el texto oculto «Importante: » y sin enlace (RF-40 · C17) |
  | 6 | operador: `accionEmpresa("org_1", "reactivar", { motivo: "Pagó" })` | `activa`, `franjas: []` | «Activo» y «Cancelar plan» | nada |
  y además: `apiOperador.orgAction` recibe, en orden, `("org_1", "payments", { monto: "49000", fecha: "2026-12-01", medio:
  "transferencia", periodo: "2026-12", motivo: "Pago recibido" })`, `("org_1", "suspend", { motivo: "Prueba de integración" })`
  y `("org_1", "reactivate", { motivo: "Pagó" })`; los resultados traen `aviso` «Pago registrado.», «Cuenta suspendida.» y «Cuenta
  reactivada.», y `apiOperador.org("org_1")` se llama después de cada uno (RF-41 · C15; RN-04: el motivo es lo que el núcleo
  deja en la bitácora, S3); `api.cancelPlan` y `api.resumePlan` se llaman una vez cada uno, tras cada uno `api.account` se vuelve
  a llamar y `toast.success` recibe «Cancelaste tu plan. Seguirá activo hasta el fin del período.» y «Reanudamos tu plan.»
  (RF-39 §3: el servidor decide); y, como camino de error, si en el paso 4 `api.resumePlan` rechaza primero con `ApiError(409,
  "Tu plan no tiene una cancelación pendiente")`, ese texto se lee junto al botón, vuelve «Reanudar plan» habilitado y la
  pantalla sigue como en el paso 3 (RF-39 · C18) · **Integración:** estados · **Respuesta:** `issue.md` §Respuestas RF-39 · P3 y
  RF-40 · P1
  · **Verifica:** `capa_estructura_sass/src/integracion/estados.test.tsx` › «C9 · la cuenta recorre sus estados en Plan y en las franjas»

*Documentos* (SDK real de `@capabase/core/client` con `fetch` simulado por `vi.stubGlobal`, que responde 200 a cada lectura de
carga con datos de prueba; nunca un correo real)
- **C10** · Dado `fetch` simulado y, por separado: `PaginaVerificar` de `src/acceso/index.ts` con `token="tok-ok"`,
  `productName="Producto Prueba"` y `hrefInicio="/inicio-prueba"`, cuyo `POST /api/auth/verify` responde 410 `{"error":"Este
  enlace venció o ya se usó. Pide un enlace nuevo."}` (RF-36 · C20); `PaginaPerfil` de `src/contenedores/configuracion/index.ts`
  con `GET /api/auth/me` que trae `correoVerificado: false` (RF-38 · C7); y `<FranjaCuenta />` de `src/marco/index.ts` con
  `GET /api/account` que trae la franja `correo_sin_verificar` «Confirma tu correo» sin acción (RF-40 · C20) · Cuando la persona
  hace clic en «Enviar un enlace nuevo», «Reenviar confirmación» y «Reenviar», respectivamente · Entonces cada clic produce
  exactamente un `fetch` `POST /api/auth/verify/resend` con `credentials: "same-origin"` y ningún otro `POST` (salvo el
  `POST /api/auth/verify` inicial de `PaginaVerificar`); y si ese `fetch` responde 429 `{"error":"Demasiados intentos. Espera unos
  minutos y vuelve a intentar."}`, las tres pantallas muestran ese texto literal (une RF-36 · C21, RF-38 · C7 y RF-40 · C20 sobre
  el mismo `api.resendVerification`) · **Integración:** documentos
  · **Verifica:** `capa_estructura_sass/src/integracion/documentos.test.tsx` › «C10 · el correo de confirmación sale igual desde las tres pantallas»
- **C11** · Dado `fetch` simulado, la bienvenida de un `admin` (`default` de `src/rutas/bienvenida.tsx`) llevada al paso Equipo
  con «Continuar» en Empresa (RF-37 · C7, C10) y `PaginaEquipo` de un `admin` con el diálogo «Invitar persona» abierto
  (RF-38 · C16) · Cuando envía «persona.uno@ejemplo.cl» con rol «Editor» en la bienvenida y «Nueva.Persona@Ejemplo.cl» con
  «Lector» en Equipo · Entonces hay un `fetch` `POST /api/team` con cuerpo `{"email":"persona.uno@ejemplo.cl","role":"editor"}`
  y otro con `email` `"nueva.persona@ejemplo.cl"`, `role` `"lector"` y sin `name`; y si `POST /api/team` responde 402
  `{"error":"Tu plan permite 10 personas. Cambia de plan o quita a alguien para invitar."}`, las dos pantallas muestran ese texto
  literal en un `role="alert"` (RF-12; une RF-37 · C10, C12 con RF-38 · C16, C17) · **Integración:** documentos
  · **Verifica:** `capa_estructura_sass/src/integracion/documentos.test.tsx` › «C11 · la invitación sale igual desde la bienvenida y desde Equipo»
- **C12** · Dado `fetch` simulado, un `File` «factura.pdf» de prueba (`application/pdf`), `URL.createObjectURL` simulado y el
  cobro `cob_1` `pagado` sin factura · Cuando el operador llama `registrarFactura("cob_1", "100", <file>, { estado: "pagado" })`
  de `crearControlador` (de `src/plataforma/index.ts`, con el SDK real que le pasa `ContenedorPlataforma` y `{ hrefInicio:
  "/inicio-prueba" }`, RF-41 · C18) y después el admin abre lo de C4 con `GET /api/account/payments` que trae `cob_1` con
  `folio: "100"` y hace clic en «Descargar factura» de esa fila · Entonces el primer envío es
  `PUT /api/plataforma/payments/cob_1/invoice` con un `FormData` que trae `folio` = `"100"` y `file` = ese archivo y sin cabecera
  `Content-Type` JSON (RF-41 · C5); el historial del admin muestra «100» y el botón «Descargar factura» en la fila de `cob_1`
  (RF-39 · C20 y S4); el clic produce un `fetch` `GET /api/account/payments/cob_1/invoice` (RF-39 · C3, C21); y si esa respuesta
  es 404 `{"error":"El cobro no tiene factura"}`, se lee ese texto en la fila y el botón vuelve a «Descargar factura» (une
  RF-41 · C18 con RF-39 · C20, C21: el PDF que sube el operador es el que baja el admin, RF-22) · **Integración:** documentos
  · **Verifica:** `capa_estructura_sass/src/integracion/documentos.test.tsx` › «C12 · la factura que sube el operador es la que descarga el admin»

*Lo compartido, el SDK y la suite*
- **C13** · Dado el paquete tras la tanda · Cuando se corren
  `grep -rnE --exclude='*.test.ts' --exclude='*.test.tsx' "(function|const) (destinoTrasEntrar|useAccion|BotonAccion|MensajeError|formatoCLP|formatoFecha|formatoNumero|formatoFechaRelativa|formatoHora|formatoFechaHora|formatoPeriodo)\b" capa_estructura_sass/src`
  y, en su propia llamada, `test -d capa_estructura_sass/src/componentes/comun`, y la prueba importa `destinoTrasEntrar` de
  `src/acceso/index.ts` y de `src/comun/volver.ts` · Entonces el `grep` imprime exactamente una línea por cada uno de los once
  nombres: la de `destinoTrasEntrar` en `capa_estructura_sass/src/comun/volver.ts`, las de `useAccion`, `BotonAccion` y
  `MensajeError` en archivos de `capa_estructura_sass/src/comun/` y las de los siete formatos en
  `capa_estructura_sass/src/lib/formato.ts`; `test -d` termina con código 1; y los dos `destinoTrasEntrar` son el mismo valor
  (`toBe`) (une RF-35 · C14 con RF-36 · C11, y RF-37 · C33, RF-39 · C32, RF-40 · C22, RF-41 · C39 y RF-42 · C20 sobre la tanda
  entera) · **Respuesta:** `issue.md` §Respuestas INT-1 · P3
  · **Verifica:** el `grep` y `test -d` con su salida (no son vitest: miden el árbol que escriben siete bloques) y
  `capa_estructura_sass/src/integracion/compartido.test.ts` › «C13 · una sola definición del destino tras entrar». Hoy el
  `grep` no tiene sobre qué correr (`capa_estructura_sass/src/` no existe, Glob 07-12).
- **C14** · Dado `capabase_core/src/client.ts` tras la tanda · Cuando se corren
  `grep -o '"/auth/verify/resend"' capabase_core/src/client.ts | wc -l` y lo mismo con `'"/account"'`, `'"/onboarding"'` y
  `'"/notifications"'`, y `pnpm --filter @capabase/core typecheck` · Entonces cada `grep` imprime `1` (RF-36, RF-38 y RF-40 usan el
  mismo `resendVerification`; RF-38, RF-39 y RF-40 el mismo `account`; RF-37 y RF-40 crean `onboarding` y `notifications` una vez)
  y el typecheck termina con código 0 (sin propiedades repetidas en `api`, que TypeScript rechaza; así `plans`, que RF-39 y RF-42
  crean «si falta», queda una sola vez)
  · **Verifica:** los cinco comandos y su salida (no es vitest: mide el archivo que escriben seis bloques). Hoy los cuatro `grep`
  imprimen `0` (medido con Grep el 07-12).
- **C15** · Dado la tanda construida · Cuando se corren, desde la raíz, `pnpm --filter @capabase/core test`,
  `pnpm --filter @capabase/core typecheck`, `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter capausuario_nicho_generico test`, `pnpm --filter capausuario_nicho_juridico test`,
  `pnpm --filter capausuario_nicho_generico typecheck`, `pnpm --filter capausuario_nicho_juridico typecheck`,
  `pnpm --filter capausuario_nicho_generico build`, `pnpm --filter capausuario_nicho_juridico build` y
  `node --test scripts/nuevo-nicho.test.mjs` · Entonces los once terminan con código 0 (las pruebas de los nueve bloques pasan
  juntas, incluida la prueba del jurídico, skill `reglas-proyecto` «revisor-codigo»; une RF-34 · C5, RF-35 · C13, C17 y la suite
  de cada RF)
  · **Verifica:** los once comandos y su código de salida (no es vitest: es el gate de la tanda entera)

Las cuatro clases tienen criterio: navegación C1–C6, permisos C7–C8, estados C9, documentos C10–C12 (ninguna «No aplica»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno propio. INT-1 no escribe en la base ni en un orquestador (el proyecto no tiene). Las acciones que
  recorre C9 (cancelar, reanudar, pago manual, suspender, reactivar) y los envíos de C10–C12 (correos, invitación, factura) son
  irreversibles en uso real, pero aquí van con el SDK o `fetch` simulados: ningún correo, ninguna llamada a Mercado Pago, ninguna
  base de producción.
- **Riesgo de seguridad:** C7 fija qué rutas exigen cookie en los dos nichos y que `volver` lleva solo la ruta pedida; C6 y C13
  dejan una sola regla para `volver` (redirección abierta en potencia, RF-35 §6). Ninguna ruta nueva del handler; nada de
  `.data/`, `.env*` ni `idea_base/`.
- **Nivel esperado: alto** (nunca auto-merge). La tanda ya sale alta por el bloque 1 (`next.config.ts`, `middleware.ts`,
  `package.json`, `pnpm-lock.yaml`) y por `capabase_core/src/api/**` y `src/plataforma/**` (bloques 2, 6 y 7). Este bloque por
  sí solo es **bajo** (tests y tres módulos del paquete fuera de `app/api/**`). Lo subiría tocar `capabase_core/src/**`, un
  `middleware.ts`, un `next.config.ts` o un `package.json`, que esta spec excluye.
- **S1** · La regla de ruta sigue la precedencia del App Router de Next 15 (exacto, luego `[x]`, luego `[...x]` y `[[...x]]`; los
  grupos `(app)` no cuentan). Vale para los comodines de RF-35 (`app/acceso/[...ruta]/page.tsx`, `app/plataforma/[[...ruta]]/page.tsx`).
- **S2** · Valores de cada nicho: inicio `/dashboard` y `/inicio`, nuevo trabajo `/nuevo` y `/operaciones/nueva`, que escribe la
  página del nicho (`01-spec-RF-35.md` C5 y S8; `PackInfo` y `PackBranding` no los traen).
- **S3** · La fila de auditoría de cada paso de C9 la escribe el núcleo (bitácora de plataforma, RF-16, con el motivo de RN-04) y
  la prueba la integración de la tanda A (`.fabrica/tareas/18/01-spec-INT-1.md`: suspensión y reactivación). La skill
  `plataforma-datos` no tiene plataforma: la interfaz no tiene tabla de auditoría propia; aquí se mide que cada acción del
  operador lleve su motivo sin espacios a los lados.
- **S4** · El marco alrededor de Plan es del `layout` de `/configuracion` de cada nicho (`01-spec-RF-38.md` §3 SÍ y §6 «Aviso a
  INT-1 y RF-39»), y `01-spec-RF-39.md` §3 NO deja «el marco de Configuración en sí» a RF-38. Por eso C4 envuelve el módulo de
  ruta con `ConfiguracionMarco` como lo hace el `layout`, y exige un solo marco (§7 P1).
- **S5** · La bienvenida conectada es de INT-1: RF-35 deja `src/rutas/bienvenida.tsx` con `notFound()` y
  `src/marco/lista-bienvenida.tsx` con `null` (su S1), y RF-37 crea los contenedores en `src/bienvenida/` sin tocar esos dos
  archivos y los deja a INT-1 (su §3 NO, «→ #27 INT-1»).
- **S6** · El texto de la franja suspendida lo manda el servidor (RF-40 §3 NO), por eso C9 usa uno inventado; que la suspendida
  no traiga franja de cuota lo prueba el núcleo en RF-40 · C3 y aquí se refleja en el dato simulado.
- **S7** · `GET /plans` tiene dos métodos en el SDK, `trialDays()` (RF-36 · S5) y `plans()` (RF-39, RF-42 · S4), por decisión de
  las specs hermanas: C14 no cuenta `"/plans"` y mide `plans` repetido con el typecheck.
- **S8** · `URL.createObjectURL`, `window.location.assign` y `navigator.clipboard` se simulan en jsdom; los Radix que pidan
  `hasPointerCapture`, `scrollIntoView` o `ResizeObserver` se definen en la prueba, sin dependencias nuevas (como RF-41).

## 7. Preguntas abiertas
- P1 · Choque entre specs de la tanda sobre el marco de Plan: RF-38 pone `ConfiguracionMarco` en el `layout` de `/configuracion`
  de cada nicho y avisa que «el contenedor de RF-39 no dibuja un segundo marco» (`01-spec-RF-38.md` §6), pero RF-39 · C27 pide que
  su contenedor muestre el encabezado «Configuración» y el menú (y su §2 cita un `ConfiguracionMarco` con `seccionActiva` y
  `puedeEditar` que la RF-38 rehecha ya no tiene). Construidos los dos, `/configuracion/plan` mostraría dos marcos y C4 fallaría.
  Propuesta: manda RF-38 (RF-39 §3 NO le deja el marco); RF-39 · C27 se lee «dentro del `layout` del nicho» (su prueba envuelve el
  contenedor con `ConfiguracionMarco`, como C4) y su línea del SÍ «La pantalla va dentro del marco…» se cumple con el `layout`. ·
  **Bloquea:** no para INT-1 (C4 ya mide el resultado); sí conviene corregir `01-spec-RF-39.md` antes de construir el bloque 5,
  porque el test de RF-39 · C27 queda en un bloque cerrado y no se toca · **Se resuelve con:** `01-spec-RF-38.md` §3 SÍ y §6,
  `01-spec-RF-39.md` §3 NO y C27, Respuesta RF-38 · P2; respuesta de smorales-ia.
- P2 · Dos definiciones de `destinoTrasEntrar`: RF-35 la crea en `src/comun/volver.ts` («es la que usa Entrar», su §3 SÍ) y RF-36
  en `src/acceso/destino.ts` (su §3 y §4). INT-1 deja una sola (C13: `destino.ts` la re-exporta, Respuesta INT-1 · P3), sin cambiar
  su comportamiento: los casos de RF-36 · C11 son un subconjunto de los de RF-35 · C14. ¿Se corrige `01-spec-RF-36.md` antes del
  bloque 2 para que importe de `src/comun/volver.ts` en vez de crear `destino.ts`? · **Bloquea:** no (C13 y la fila de §4 ya
  unen) · **Se resuelve con:** `01-spec-RF-35.md` §3 y §4, `01-spec-RF-36.md` §3 y §4, Respuesta INT-1 · P3; respuesta de
  smorales-ia.

## 8. Fuera de la Spec
- Que `/precios` aparezca enlazada desde algún lugar de la app (RF-42 §8): ninguna pantalla de la tanda la enlaza.
- Las capturas del robot a 375 px y de escritorio (plan §4 «Tanda C · Sale con»): evidencia del PR, no un criterio.
- El paso `activa` → `pago_pendiente`: lo produce el aviso del procesador de pagos, no una acción de la tanda; su franja y su
  vista de Plan las prueban RF-40 · C17 (a) y RF-39 · C16.
