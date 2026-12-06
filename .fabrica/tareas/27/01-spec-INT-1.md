# Spec · tarea 27 · INT-1 · Integración de la tanda C (bloque 9)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Tanda:** bloque 9/9 «integración» (INT-1)
- Sin «Respuestas» en el issue (`issue.md:20-21`, vacía).

## 1. Objetivo
Probar juntas las pantallas que los bloques 1–8 construyen por separado en `@capabase/estructura` y montan en los dos nichos:
que cada enlace y cada redirección de la tanda llegue a una pantalla real en los dos nichos, que cada rol vea solo lo suyo,
que la cuenta recorra sus estados con la misma lectura en Plan y en las franjas, y que los correos y la factura que la tanda
dispara salgan por el SDK con los campos de la Spec. No agrega comportamiento: tests de integración y las uniones mínimas que
ningún bloque tiene en su alcance (el marco alrededor de Plan, la bienvenida conectada a su punto de montaje y los valores
del nicho que la bienvenida necesita).

## 2. Contexto (fuentes)
- **Specs de la tanda** (fuente de cada criterio; se citan «RF-xx · Cn»): `01-spec-RF-34.md` … `01-spec-RF-42.md`, todas
  `Estado: LISTA`, sin Respuestas.
- Spec §1.9 · RF-34 … RF-42 (leídas por el mapa, líneas 131-144; sin ⚠). En particular RF-35 («re-exportan las rutas comunes
  (…), agregan las rutas con sesión al `matcher` y ponen `<CampanaAvisos/>` y `<FranjaCuenta/>` en su marco y
  `<ListaBienvenida/>` en su inicio») y RF-38 («Configuración. Perfil, Empresa, Equipo, Seguridad, Avisos, Plan (RF-39) y
  Privacidad»). Spec §1.1 · RN-04 (motivo en toda acción del operador), RN-05, RN-06. Spec §1.4 · RF-12 (402 al invitar por
  sobre el plan). Spec §1.5 · RF-16, RF-17. Spec §1.6 · RF-22.
- Skill `spec-factory` §Tanda (cuatro clases: navegación, permisos, estados, documentos) · referencia de la fábrica §Tanda (los
  tests de un bloque cerrado no se tocan).
- Skill `reglas-proyecto` (la prueba del jurídico sigue en verde; textos sin signos de exclamación) · skills
  `plataforma-datos` y `plataforma-automatizacion` sin plataforma elegida (no hay orquestador ni tabla de auditoría propia de la
  interfaz: S4).
- ADR-034 (pantallas comunes en el paquete, montadas por cada nicho) · ADR-045 · ADR-010.
- Avisos que las specs hermanas dejan a INT-1: RF-37 S2 y P5 (inicio tras entrar y props `hrefInicio`/`hrefNuevoTrabajo` de la
  bienvenida «se alinea en INT-1»), RF-39 §6 (vuelta `?pago=confirmando` y enlaces a Empresa y Equipo), RF-40 S4 (nadie suma
  `jsdom` antes del bloque 6), RF-41 §6 (soporte → `/avisos` con la franja de RF-40; choque con RF-34 S3), RF-42 §6 (dos
  archivos para `/acceso/*`, carpetas comunes distintas), RF-36 P4 (portada → `/entrar`). Grep `→ #27` en `.fabrica/tareas/`:
  ninguna spec de otro número deja algo a esta.
- Código medido (FA-48), 06-dic-2026: ninguna ruta común existe aún en los nichos (Glob `capausuario_nicho_*/app/**/page.tsx`:
  solo las del nicho); `capa_estructura_sass/src/` no existe; `capabase_core/src/client.ts` no tiene ninguno de los literales
  de C12 (Grep: 0); el núcleo redirige la vuelta del pago a `/configuracion/plan?pago=confirmando`
  (`capabase_core/src/api/handler.ts:141`); los enlaces de los correos abren `/acceso/verificar`, `/acceso/restablecer`,
  `/acceso/invitacion` (`capabase_core/src/auth/tokens.ts:62-64`) y `/plataforma/alta` (`tokens.ts:65`); el inicio es
  `/dashboard` (genérico) e `/inicio` (jurídico) y el nuevo trabajo `/nuevo` y `/operaciones/nueva` (Glob); el `middleware.ts`
  de cada nicho redirige a `/` todo lo que su `matcher` intercepta sin cookie (`capausuario_nicho_generico/middleware.ts:8-19`);
  el jurídico no tiene `vitest.config.*` (sus pruebas se recogen por el patrón por omisión).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- **Navegación:** cada destino interno de la tanda (enlaces, redirecciones y enlaces de los correos del núcleo) tiene una página
  en los dos nichos, y la de cada ruta común dibuja una pantalla del paquete, no «no encontrado».
- **Navegación:** los enlaces que dibujan las pantallas por props de la tanda llevan a una página que existe.
- **Unión:** `/configuracion/plan` se muestra dentro del marco de Configuración de RF-38, con «Plan» como sección activa.
- **Unión:** la bienvenida queda conectada: `ListaBienvenida` de `@capabase/estructura/marco` es la de RF-37, el módulo
  `src/rutas/bienvenida.tsx` dibuja `PaginaBienvenida` de RF-37, y cada nicho le pasa su inicio y su nuevo trabajo (los mismos a
  los que lleva entrar, RF-36).
- **Permisos:** la matriz efectiva del `middleware.ts` (matcher más respuesta) de cada nicho sobre todas las rutas de la tanda,
  sin cookie y con la cookie de sesión del nicho.
- **Permisos:** un mismo `api.me()` decide qué ven admin y lector en Empresa, Equipo, Plan y la bienvenida.
- **Estados:** la cuenta pasa por prueba → activa → cancelación pendiente → activa → suspendida → activa, con las acciones del
  admin (RF-39) y del operador (RF-41), y Plan y las franjas (RF-40) muestran lo que devuelve `GET account`.
- **Documentos:** el correo de confirmación (tres pantallas), el de invitación (dos pantallas) y la factura de un cobro
  (subida por el operador, descargada por el admin) salen por el SDK real con `fetch` simulado y los campos de la Spec.
- **SDK unido:** un solo método por endpoint en `capabase_core/src/client.ts` aunque varios bloques lo usen.
- **Suite junta en verde:** las pruebas de los nueve bloques, los typecheck y los build pasan juntos.

**NO**
- Rehacer, mover o renombrar lo que construyó un bloque: los componentes de `src/acceso/`, `src/bienvenida/`,
  `src/componentes/`, `src/contenedores/`, `src/avisos/`, `src/plataforma/`, `src/publico/` y `src/ui/`, ni sus tests
  (referencia §Tanda). Tampoco unificar `src/comun/` con `src/componentes/comun/` (§7 P3).
- Cambiar textos, reglas o estados de una pantalla: cada uno es del criterio de su RF.
- Tocar `capabase_core/src/**` (el SDK y el núcleo los cambian los bloques 2–8), un `middleware.ts`, un `next.config.ts`,
  `railway.json` o `scripts/nuevo-nicho.mjs`.
- Enlazar la portada (`app/page.tsx`) de cada nicho a `/entrar` y `/crear-cuenta` (responde `01-spec-RF-36.md` P4: ni RF-35 ni
  RF-36 lo piden; §8).
- Enlazar `/precios` desde la portada o la barra (RF-42 §8).
- Un envío real de correo, una llamada a Mercado Pago o la base de producción.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capa_estructura_sass/src/integracion/navegacion.test.tsx` | crear | C1–C5 (entorno node, `fs` sobre los nichos y `renderToStaticMarkup`) |
| `capa_estructura_sass/src/integracion/permisos.test.tsx` | crear | C7 (jsdom, SDK simulado) |
| `capa_estructura_sass/src/integracion/estados.test.tsx` | crear | C8 (jsdom, SDK simulado) |
| `capa_estructura_sass/src/integracion/documentos.test.tsx` | crear | C9–C11 (jsdom, SDK real con `fetch` simulado) |
| `capausuario_nicho_generico/permisos-integracion.test.ts` | crear | C6 (genérico) |
| `capausuario_nicho_juridico/permisos-integracion.test.ts` | crear | C6 (jurídico) |
| `capa_estructura_sass/src/rutas/configuracion-plan.tsx` | modificar | dibuja el contenedor de RF-39 dentro de `ConfiguracionMarco` de RF-38 con `seccionActiva="plan"` (C4) |
| `capa_estructura_sass/src/rutas/bienvenida.tsx` | modificar | su `default` es `PaginaBienvenida` de `src/bienvenida/index.ts` (C5) |
| `capa_estructura_sass/src/marco/lista-bienvenida.tsx` | modificar | re-exporta `ListaBienvenida` de `src/bienvenida/index.ts` (C5) |
| `capa_estructura_sass/src/rutas/entrar.tsx` | modificar | solo si un archivo de página de un nicho lo importa y sigue con `notFound()`: dibuja `PaginaEntrar` de RF-36 (C2) |
| `capa_estructura_sass/src/rutas/crear-cuenta.tsx` | modificar | igual, `PaginaCrearCuenta` (C2) |
| `capa_estructura_sass/src/rutas/configuracion-perfil.tsx` | modificar | igual, `PaginaPerfil` de RF-38 (C2) |
| `capa_estructura_sass/src/rutas/configuracion-empresa.tsx` | modificar | igual, `PaginaEmpresa` (C2) |
| `capa_estructura_sass/src/rutas/configuracion-equipo.tsx` | modificar | igual, `PaginaEquipo` (C2) |
| `capa_estructura_sass/src/rutas/configuracion-seguridad.tsx` | modificar | igual, `PaginaSeguridad` (C2) |
| `capa_estructura_sass/src/rutas/configuracion-avisos.tsx` | modificar | igual, `PaginaAvisos` (C2) |
| `capa_estructura_sass/src/rutas/configuracion-privacidad.tsx` | modificar | igual, `PaginaPrivacidad` (C2) |
| `capausuario_nicho_generico/app/bienvenida/page.tsx` | modificar | dibuja la bienvenida del paquete con `hrefInicio="/dashboard"` y `hrefNuevoTrabajo="/nuevo"` (C5) |
| `capausuario_nicho_juridico/app/bienvenida/page.tsx` | modificar | igual con `"/inicio"` y `"/operaciones/nueva"` (C5) |
| `capausuario_nicho_generico/app/(app)/dashboard/page.tsx` | modificar | `<ListaBienvenida hrefNuevoTrabajo="/nuevo" />` (C5) |
| `capausuario_nicho_juridico/app/(app)/inicio/page.tsx` | modificar | `<ListaBienvenida hrefNuevoTrabajo="/operaciones/nueva" />` (C5) |
| `capa_estructura_sass/package.json` | modificar | solo si faltan: `jsdom` y `@testing-library/react` en `devDependencies` (S1), o la entrada de `exports` que importa un archivo de página de un nicho (C2) |
| `pnpm-lock.yaml` | modificar | solo si cambia `capa_estructura_sass/package.json` (lo regenera `pnpm install`) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos inventados en todas las pruebas: producto «Producto Prueba», empresa `org_1` «Empresa Prueba», persona
`usr_1` «Persona Prueba» `persona@ejemplo.cl`, operadora «Olga Prueba», planes Profesional (`"49000"`, 150 trabajos, 10
personas) y Empresa (`"190000"`, 1000, 50), `periodoFin` `"2027-01-05T15:00:00.000Z"`, cobro `cob_1` de `"49000"`. Las pruebas
del paquete corren con `pnpm --filter @capabase/estructura test`; las que hacen clic llevan `// @vitest-environment jsdom` y
usan `@testing-library/react` (S1).

**Regla de ruta** (la usan C1–C3 y C5): una ruta `R` «tiene página» en un nicho si existe un `app/**/page.tsx` del nicho cuyo
camino, quitando los segmentos entre paréntesis (`(app)`), es igual a `R`; o, si no hay uno exacto, uno con un segmento
`[x]` que toma un solo tramo; o, si tampoco, uno que termina en `[...x]` (uno o más tramos) o `[[...x]]` (cero o más) con el
prefijo igual. Si hay varios, sirve el primero en ese orden (precedencia de Next, S2). «El archivo que sirve `R`» es ese.

*Navegación*
- **C1** · Dado el árbol `app/` de cada nicho tras la tanda · Cuando la prueba aplica la regla de ruta a cada destino de esta
  tabla · Entonces cada uno tiene página en los dos nichos, salvo los marcados con un nicho, que se miden solo en el suyo
  · **Integración:** navegación
  | Destino | Lo enlaza o redirige |
  |---|---|
  | `/entrar`, `/crear-cuenta` | RF-42 · C6, C8 · RF-36 · C7, C9, C18, C21 |
  | `/acceso/olvide` | RF-36 · C7, C22 |
  | `/acceso/verificar`, `/acceso/restablecer`, `/acceso/invitacion` | correos del núcleo (`tokens.ts:62-64`) · RF-36 §3 |
  | `/bienvenida` | RF-37 · C26 |
  | `/configuracion/perfil`, `/configuracion/empresa`, `/configuracion/equipo`, `/configuracion/seguridad`, `/configuracion/avisos`, `/configuracion/plan`, `/configuracion/privacidad` | RF-38 · C4 · RF-37 · C18, C19 · RF-39 · C10, C14 · RF-40 · C17 · `handler.ts:141` (RF-39 · C24) |
  | `/avisos` | RF-40 · C6 · RF-41 · C14 (entrar como soporte) |
  | `/precios` | RF-35 (ruta común) |
  | `/plataforma`, `/plataforma/entrar`, `/plataforma/alta`, `/plataforma/empresas`, `/plataforma/empresas/org_1`, `/plataforma/planes`, `/plataforma/cobros`, `/plataforma/avisos`, `/plataforma/bitacora`, `/plataforma/operadores` | RF-41 · C7, C21, C22 · `tokens.ts:65` |
  | `/dashboard`, `/nuevo` (genérico) · `/inicio`, `/operaciones/nueva` (jurídico) | RF-36 §3 (`hrefInicio`) · RF-37 §3 (`hrefNuevoTrabajo`) |
  · **Verifica:** `capa_estructura_sass/src/integracion/navegacion.test.tsx` › «C1 · cada destino de la tanda tiene página en los dos nichos»
- **C2** · Dado cada destino de C1 que no es propio de un nicho, en cada nicho · Cuando la prueba lee el archivo que lo sirve ·
  Entonces ese archivo no contiene `notFound` y tiene al menos un especificador de `import` o `export … from` que empieza con
  `@capabase/estructura`; cada uno de esos especificadores, resuelto con `exports` de `capa_estructura_sass/package.json`
  (patrones con `*` incluidos), apunta a un archivo que existe bajo `capa_estructura_sass/src/`; y ninguno de esos archivos que
  esté en `src/rutas/`, salvo `acceso.tsx` y `plataforma.tsx` (comodines que responden «no encontrado» a un tramo desconocido,
  RF-41 · C6), contiene `notFound` (une RF-35 · C5 con el bloque de cada pantalla: ningún destino queda en el punto de montaje
  vacío de RF-35 · S1) · **Integración:** navegación
  · **Verifica:** `capa_estructura_sass/src/integracion/navegacion.test.tsx` › «C2 · cada ruta común llega a una pantalla del paquete»
- **C3** · Dado, con `next/navigation` simulado y el SDK en promesas pendientes, estas pantallas por props dibujadas con
  `renderToStaticMarkup`: `PaginaPrecios` con los planes Profesional y Empresa visibles y los `href` de RF-42 · C5;
  `PaginaEntrar`, `PaginaCrearCuenta` y `PaginaOlvide` de `src/acceso/index.ts` con `productName="Producto Prueba"` y
  `hrefInicio="/dashboard"` (RF-36 §3); `ConfiguracionMarco` con `seccionActiva="perfil"` y `productName="Producto Prueba"`
  (RF-38 · C4); `ConsolaPlataforma` con `productName="Producto Prueba"` y `seccionActiva="cobros"` (RF-41 · C22) y
  `AltaOperador` con los 8 `codigosRespaldo` (RF-41 · C21) de `src/plataforma/index.ts` · Cuando la prueba junta todos los
  valores de `href` que empiezan con `/` y no con `//` ni `/api/` · Entonces la lista contiene `/entrar`, `/crear-cuenta`,
  `/acceso/olvide`, `/configuracion/plan` y `/plataforma/entrar`, y cada valor (sin su `?…`) tiene página en los dos nichos por
  la regla de ruta (`/dashboard`, solo en el genérico) · **Integración:** navegación
  · **Verifica:** `capa_estructura_sass/src/integracion/navegacion.test.tsx` › «C3 · los enlaces de las pantallas llevan a una página»
- **C4** · Dado el `default` de `capa_estructura_sass/src/rutas/configuracion-plan.tsx` con el SDK en promesas pendientes ·
  Cuando se dibuja con `renderToStaticMarkup` · Entonces no lanza, la salida contiene «Configuración» y los 7 enlaces de RF-38 ·
  C4 en su orden («Perfil», «Empresa», «Equipo», «Seguridad», «Avisos», «Plan», «Privacidad») con `href` `/configuracion/perfil`
  … `/configuracion/privacidad`, solo el de «Plan» lleva `aria-current="page"`, y contiene «Cargando tu plan» (RF-39 · C23)
  (une RF-38 · C4 con RF-39 §3: la Spec pone Plan como sección de Configuración) · **Integración:** navegación
  · **Verifica:** `capa_estructura_sass/src/integracion/navegacion.test.tsx` › «C4 · Plan se ve dentro del marco de Configuración»
- **C5** · Dado la tanda construida · Cuando la prueba lee los archivos y los módulos · Entonces: (a) el archivo que sirve
  `/entrar`, `/crear-cuenta`, `/acceso/invitacion` y `/bienvenida` contiene `"/dashboard"` en el genérico y `"/inicio"` en el
  jurídico (destino tras entrar, crear la cuenta o aceptar la invitación, RF-36 · C27, y vuelta de la bienvenida, RF-37 · C17);
  (b) el archivo que sirve `/bienvenida` contiene además `"/nuevo"` en el genérico y `"/operaciones/nueva"` en el jurídico;
  (c) `app/(app)/dashboard/page.tsx` del genérico contiene `<ListaBienvenida` y `hrefNuevoTrabajo="/nuevo"`, y
  `app/(app)/inicio/page.tsx` del jurídico contiene `<ListaBienvenida` y `hrefNuevoTrabajo="/operaciones/nueva"` (RF-35 · C7);
  (d) `ListaBienvenida` exportado por `capa_estructura_sass/src/marco/index.ts` es el mismo valor (`toBe`) que el exportado por
  `capa_estructura_sass/src/bienvenida/index.ts`; y (e) el `default` de `capa_estructura_sass/src/rutas/bienvenida.tsx` es el
  mismo valor que `PaginaBienvenida` de `src/bienvenida/index.ts` (une RF-36 · C7, C12, C24 con RF-35 · C7 y RF-37 · C17, C26:
  quien entra llega al inicio donde está la lista, y la lista abre la bienvenida que vuelve a ese mismo inicio)
  · **Integración:** navegación
  · **Verifica:** `capa_estructura_sass/src/integracion/navegacion.test.tsx` › «C5 · entrar, inicio y bienvenida calzan en cada nicho»

*Permisos*
- **C6** · Dado el `middleware.ts` de cada nicho y el resultado efectivo de una petición `GET http://localhost<R>` (si el
  `config` no intercepta `R`, por ejemplo según `unstable_doesMiddlewareMatch` de `next/experimental/testing/server`, la
  petición pasa; si la intercepta, manda `middleware(req)`) · Cuando la prueba lo calcula sin cookies y con la cookie
  `sessionCookieName(pack.id)` = `prueba` (`pack.id` de `lib/pack.ts`) · Entonces:
  | Rutas | Sin cookie | Con la cookie del nicho |
  |---|---|---|
  | `/entrar`, `/crear-cuenta`, `/acceso/verificar`, `/acceso/olvide`, `/acceso/restablecer`, `/acceso/invitacion`, `/precios` | pasa | pasa |
  | `/plataforma`, `/plataforma/entrar`, `/plataforma/alta`, `/plataforma/empresas/org_1` | pasa | pasa |
  | `/bienvenida`, `/avisos`, `/configuracion/perfil`, `/configuracion/empresa`, `/configuracion/equipo`, `/configuracion/seguridad`, `/configuracion/avisos`, `/configuracion/plan`, `/configuracion/privacidad` y el inicio del nicho (`/dashboard` · `/inicio`) | 307 con `location` de ruta `/` | pasa |
  («pasa» = la ruta no es interceptada o la respuesta trae `x-middleware-next: 1`.) Une RF-35 · C9–C11 con RF-36 · C28,
  RF-42 §3 (pública), RF-41 S10 (la consola la protege la API, no el middleware) y las rutas con sesión de RF-37, RF-38, RF-39
  y RF-40 · **Integración:** permisos
  · **Verifica:** `capausuario_nicho_generico/permisos-integracion.test.ts` y `capausuario_nicho_juridico/permisos-integracion.test.ts` › «C6 · matriz del middleware de la tanda»
- **C7** · Dado `api` de `@capabase/core/client` simulado con `api.me()` → `usr_1` rol `lector` de «Empresa Prueba» con
  `lastLoginAt` `2026-12-01T10:00:00Z`, `api.pack()` → «Producto Prueba», `api.account()` → `activa` con Profesional y
  `periodoFin`, `api.plans()` con Profesional y Empresa, `api.team()` con `usr_1` y otra persona, `api.onboarding()` con los
  cuatro pasos sin hacer y `oculta: false`, y `next/navigation` simulado · Cuando se montan, uno por vez, `PaginaEmpresa` y
  `PaginaEquipo` de `src/contenedores/configuracion/index.ts`, el `default` de `src/rutas/configuracion-plan.tsx`,
  `ListaBienvenida` de `src/marco/index.ts` y el `default` de `src/rutas/bienvenida.tsx` con `hrefInicio="/inicio-prueba"` y
  `hrefNuevoTrabajo="/nuevo-prueba"`, y se espera a que terminen las cargas · Entonces, con rol `lector`: Empresa, Equipo y Plan
  muestran «Solo un administrador puede cambiar esto»; no aparecen el botón «Guardar» en Empresa, «Datos de facturación»,
  «Invitar persona», «Elegir este plan», «Contactar», «Cancelar plan» ni «Historial de cobros»; la lista no muestra «Primeros
  pasos»; la bienvenida llama `router.replace("/inicio-prueba")`; y `api.billingProfile`, `api.payments`, `api.invite` y
  `api.updateSettings` no se llaman. Con rol `admin` y los mismos datos (más `api.billingProfile` y `api.payments` que
  resuelven): aparecen «Datos de facturación», «Invitar persona», «Historial de cobros» y «Primeros pasos», ninguna de las tres
  pantallas de configuración muestra «Solo un administrador puede cambiar esto» y la bienvenida no llama `router.replace`
  (une RF-38 · C14, C21 con RF-39 · C25 y RF-37 · C5, C20: un mismo `api.me()` decide en las cuatro pantallas)
  · **Integración:** permisos
  · **Verifica:** `capa_estructura_sass/src/integracion/permisos.test.tsx` › «C7 · admin y lector en Configuración y bienvenida»

*Estados*
- **C8** · Dado una sola sesión `admin` (`api` simulado), `api.account()` que devuelve, lectura a lectura, la cuenta de cada
  paso de la tabla, y la consola con `crearControlador(apiOperador)` de `src/plataforma/` sobre otro `api` simulado · Cuando la
  prueba monta juntos `<FranjaCuenta />` de `src/marco/index.ts` y el `default` de `src/rutas/configuracion-plan.tsx` (el
  marco de la app), hace la acción de cada paso y vuelve a montar ambos cuando la acción es del operador ·
  Entonces, en cada paso:
  | Paso | Acción | `GET account` después | Plan muestra | Franjas muestran |
  |---|---|---|---|---|
  | 1 | (inicio) | `prueba`, `pruebaDiasRestantes: 9`, franja `prueba` «Te quedan 9 días de prueba» con acción «Elegir plan» → `/configuracion/plan` | insignia «Prueba», «Elegir este plan» en Profesional, sin «Cancelar plan» (RF-39 · C5) | en la sección «Estado de tu cuenta», ese texto y el enlace «Elegir plan» con `href="/configuracion/plan"` (RF-40 · C17) |
  | 2 | operador: `accionEmpresa("org_1", "pago_manual", { monto: "49000", fecha: "2026-12-01", medio: "transferencia", periodo: "2026-12", motivo: " Pago recibido " })` | `activa`, `franjas: []` | «Activo», «Próximo cobro el 5 de enero de 2027», «Cancelar plan» (RF-39 · C4) | nada: ninguna `section`, enlace ni botón (RF-40 · C19) |
  | 3 | admin: «Cancelar plan» y «Cancelar plan» en el diálogo | `activa`, `cancelarAlFinal: true` | «Tu plan termina el 5 de enero de 2027» y «Reanudar plan», sin «Cancelar plan» (RF-39 · C17) | nada |
  | 4 | admin: «Reanudar plan» | `activa`, `cancelarAlFinal: false` | «Cancelar plan», sin «Reanudar plan» (RF-39 · C18) | nada |
  | 5 | operador: `accionEmpresa("org_1", "suspender", { motivo: "Prueba de integración" })` | `suspendida`, `motivoSuspension: "operador"`, franja `suspendida` «Cuenta suspendida de prueba» sin acción | insignia «Suspendido», sin «Cancelar plan», «Elegir este plan» en Profesional (RF-39 §3 y · C19) | ese texto con el texto oculto «Importante: » y sin enlace (RF-40 · C17) |
  | 6 | operador: `accionEmpresa("org_1", "reactivar", { motivo: "Pagó" })` | `activa`, `franjas: []` | «Activo» y «Cancelar plan» | nada |
  y además: `apiOperador.orgAction` recibe, en orden, `("org_1", "payments", { monto: "49000", fecha: "2026-12-01", medio:
  "transferencia", periodo: "2026-12", motivo: "Pago recibido" })`, `("org_1", "suspend", { motivo: "Prueba de integración" })`
  y `("org_1", "reactivate", { motivo: "Pagó" })`, con los avisos «Pago registrado.», «Cuenta suspendida.» y «Cuenta
  reactivada.» (RF-41 · C13; RN-04: el motivo es lo que el núcleo deja en la bitácora, S4); `api.cancelPlan` y
  `api.resumePlan` se llaman una vez cada uno y tras cada uno `api.account` se vuelve a llamar (RF-39 §3: el servidor decide);
  y, como camino de error, si en el paso 4 `api.resumePlan` rechaza primero con `ApiError(409, "Tu plan no tiene una
  cancelación pendiente")`, ese texto se lee junto al botón, vuelve «Reanudar plan» habilitado y la pantalla sigue como en el
  paso 3 (RF-39 · C18) · **Integración:** estados
  · **Verifica:** `capa_estructura_sass/src/integracion/estados.test.tsx` › «C8 · la cuenta recorre sus estados en Plan y en las franjas»

*Documentos* (SDK real de `@capabase/core/client` con `fetch` simulado por `vi.stubGlobal`, que responde a cada lectura de
carga; nunca un correo real)
- **C9** · Dado `fetch` simulado y, por separado: `PaginaVerificar` con `token="tok-ok"` cuyo `POST /api/auth/verify` responde
  410 `{"error":"Este enlace venció o ya se usó. Pide un enlace nuevo."}` (RF-36 · C15); `PaginaPerfil` con `GET /api/auth/me`
  que trae `correoVerificado: false` (RF-38 · C7); y `<FranjaCuenta />` de `src/marco/index.ts` con `GET /api/account` que trae
  la franja `correo_sin_verificar` «Confirma tu correo» sin acción (RF-40 · C20) · Cuando la persona hace clic en «Enviar un
  enlace nuevo», «Reenviar confirmación» y «Reenviar», respectivamente · Entonces cada clic produce exactamente un `fetch`
  `POST /api/auth/verify/resend` con `credentials: "same-origin"` y ningún otro `POST`; y si ese `fetch` responde 429
  `{"error":"Demasiados intentos. Espera unos minutos y vuelve a intentar."}`, las tres pantallas muestran ese texto literal
  en un `role="alert"` (une RF-36 · C16, RF-38 · C7 y RF-40 · C20 sobre el mismo `api.resendVerification`)
  · **Integración:** documentos
  · **Verifica:** `capa_estructura_sass/src/integracion/documentos.test.tsx` › «C9 · el correo de confirmación sale igual desde las tres pantallas»
- **C10** · Dado `fetch` simulado, la bienvenida de un `admin` en el paso Equipo (RF-37 · C10) y `PaginaEquipo` de un `admin`
  con el diálogo «Invitar persona» abierto (RF-38 · C16) · Cuando envía «persona.uno@ejemplo.cl» con rol «Editor» en la
  bienvenida y «Nueva.Persona@Ejemplo.cl» con «Lector» en Equipo · Entonces hay un `fetch` `POST /api/team` con cuerpo
  `{"email":"persona.uno@ejemplo.cl","role":"editor"}` y otro con `email` `"nueva.persona@ejemplo.cl"`, `role` `"lector"` y sin
  `name`; y si `POST /api/team` responde 402 `{"error":"Tu plan permite 10 personas. Cambia de plan o quita a alguien para
  invitar."}`, las dos pantallas muestran ese texto literal (RF-12; RF-37 · C12 y RF-38 · C17) · **Integración:** documentos
  · **Verifica:** `capa_estructura_sass/src/integracion/documentos.test.tsx` › «C10 · la invitación sale igual desde la bienvenida y desde Equipo»
- **C11** · Dado `fetch` simulado, un `File` «factura.pdf» de prueba (`application/pdf`), `URL.createObjectURL` simulado y el
  cobro `cob_1` `pagado` sin factura · Cuando el operador llama `registrarFactura("cob_1", "100", <file>, { estado: "pagado" })`
  de `crearControlador(api)` (RF-41 · C16) y después el admin abre el `default` de `src/rutas/configuracion-plan.tsx` con
  `GET /api/account/payments` que trae `cob_1` con `folio: "100"` y hace clic en «Descargar factura» de esa fila ·
  Entonces el primer envío es `PUT /api/plataforma/payments/cob_1/invoice` con un `FormData` que trae `folio` = `"100"` y `file`
  = ese archivo y sin cabecera `Content-Type` JSON (RF-41 · C4); el historial del admin muestra «100» y el botón «Descargar
  factura» en la fila de `cob_1` (RF-39 · C20 y S6); el clic produce un `fetch` `GET /api/account/payments/cob_1/invoice`
  (RF-39 · C21); y si esa respuesta es 404 `{"error":"El cobro no tiene factura"}`, se lee ese texto en la fila y el botón
  vuelve a «Descargar factura» (une RF-41 · C16 con RF-39 · C20, C21: el PDF que sube el operador es el que baja el admin,
  RF-22) · **Integración:** documentos
  · **Verifica:** `capa_estructura_sass/src/integracion/documentos.test.tsx` › «C11 · la factura que sube el operador es la que descarga el admin»

*SDK y suite*
- **C12** · Dado `capabase_core/src/client.ts` tras la tanda · Cuando se corren
  `grep -o '"/auth/verify/resend"' capabase_core/src/client.ts | wc -l` y lo mismo con `'"/account"'`, `'"/plans"'`,
  `'"/onboarding"'` y `'"/notifications"'`, y `pnpm --filter @capabase/core typecheck` · Entonces cada `grep` imprime `1`
  (RF-36, RF-38 y RF-40 usan el mismo `resendVerification`; RF-38, RF-39 y RF-40 el mismo `account`; RF-39 y RF-42 el mismo
  `plans`) y el typecheck termina con código 0 (sin propiedades repetidas en `api`)
  · **Verifica:** los seis comandos y su salida (no es vitest: mide el archivo que escriben cuatro bloques). Hoy cada `grep`
  imprime `0` (medido con Grep el 06-12).
- **C13** · Dado la tanda construida · Cuando se corren, desde la raíz, `pnpm --filter @capabase/core test`,
  `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter capausuario_nicho_generico test`, `pnpm --filter capausuario_nicho_juridico test`,
  `pnpm --filter capausuario_nicho_generico typecheck`, `pnpm --filter capausuario_nicho_juridico typecheck`,
  `pnpm --filter capausuario_nicho_generico build`, `pnpm --filter capausuario_nicho_juridico build` y
  `node --test scripts/nuevo-nicho.test.mjs` · Entonces los diez terminan con código 0 (las pruebas de los nueve bloques pasan
  juntas, incluida la prueba del jurídico, skill `reglas-proyecto` «revisor-codigo»; une RF-34 · C4, RF-35 · C12, C13 y la
  suite de cada RF)
  · **Verifica:** los diez comandos y su código de salida (no es vitest: es el gate de la tanda entera)

Las cuatro clases tienen criterio: navegación C1–C5, permisos C6–C7, estados C8, documentos C9–C11 (ninguna «No aplica»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno propio. INT-1 no escribe en la base ni en un orquestador (el proyecto no tiene). Las acciones que
  recorre C8 (cancelar, reanudar, pago manual, suspender, reactivar) y los envíos de C9–C11 (correos, factura) son
  irreversibles en uso real, pero aquí van con el SDK o `fetch` simulados: ningún correo, ninguna llamada a Mercado Pago, ninguna
  base de producción.
- **Riesgo de seguridad:** C6 fija qué rutas exigen cookie en los dos nichos; si una ruta con sesión quedara fuera del
  `matcher`, la pantalla se dibujaría sin redirección (la API igual responde 401). Ninguna ruta nueva del handler; nada de
  `.data/`, `.env*` ni `idea_base/`.
- **Nivel esperado: alto** (nunca auto-merge). La tanda ya sale alta por el bloque 1 (`next.config.ts`, `middleware.ts`,
  `package.json`, `pnpm-lock.yaml`). Este bloque por sí solo es **bajo** (tests, módulos del paquete y páginas de los nichos fuera
  de `app/api/**`); lo suben a **alto** `capa_estructura_sass/package.json` y `pnpm-lock.yaml` si hace falta sumar `jsdom` (S1).
  Lo subiría además tocar `capabase_core/src/**`, un `middleware.ts` o un `next.config.ts`, que esta spec excluye.
- **S1** · Entorno de pruebas: el paquete corre en node por omisión (RF-34 · S3); los archivos de C7–C11 declaran
  `// @vitest-environment jsdom` y usan `@testing-library/react`, que suma RF-40 (§4 y S4 de RF-40) y suponen RF-36 · S1,
  RF-37 · S5, RF-38 · S1 y RF-39 · S1. Si al llegar a INT-1 faltan, se suman aquí como `devDependencies` (§4). `URL.createObjectURL`
  y `window.location.assign` se simulan (jsdom no los trae completos).
- **S2** · La regla de ruta sigue la precedencia del App Router de Next 15 (exacto, luego `[x]`, luego `[...x]` y `[[...x]]`;
  los grupos `(app)` no cuentan). Así vale tanto el montaje de RF-35 (`app/acceso/[...ruta]/page.tsx`) como las páginas fijas de
  RF-36 (`app/acceso/verificar/page.tsx`): con las dos, la fija sirve `/acceso/verificar` y el comodín, lo desconocido.
- **S3** · Valores de cada nicho: inicio `/dashboard` (genérico, `components/app/access-card.tsx:41`) e `/inicio` (jurídico,
  `app/page.tsx:78`), como en RF-36 §3; nuevo trabajo `/nuevo` y `/operaciones/nueva` (Glob; RF-37 §2). `PackInfo` y
  `PackBranding` no los traen (`capabase_core/src/types.ts:245-251, 273-279`), así que los pasa la página del nicho.
- **S4** · La fila de auditoría de cada paso de C8 la escribe el núcleo (bitácora de plataforma, RF-16, con el motivo de RN-04) y
  la prueba la integración de la tanda A (`.fabrica/tareas/18/01-spec-INT-1.md` §1: suspensión y reactivación). La skill
  `plataforma-datos` no tiene plataforma: la interfaz no tiene tabla de auditoría propia; aquí se mide que cada acción del
  operador lleve su motivo sin espacios a los lados.
- **S5** · El marco alrededor de Plan es de INT-1: la Spec RF-38 lista «Plan (RF-39)» como sección de Configuración, RF-38 · C4 lo
  enlaza y su §3 NO deja la sección a RF-39, y RF-39 §3 NO deja el marco a RF-38 (ninguno lo tiene en su SÍ).
- **S6** · La bienvenida conectada es de INT-1: RF-35 deja `src/rutas/bienvenida.tsx` con `notFound()` y
  `src/marco/lista-bienvenida.tsx` con `null` (su S1), y RF-37 crea los contenedores en `src/bienvenida/` sin tocar esos dos
  archivos (su §4) y deja la alineación a INT-1 (su P5). Lo mismo `src/rutas/configuracion-plan.tsx`: RF-39 crea su contenedor
  en `src/contenedores/` y no lista ese módulo en su §4.
- **S7** · En C8, «Elegir este plan» en una cuenta `suspendida` y la insignia «Suspendido» salen de RF-39 §3 y · C19; el texto de
  la franja suspendida lo manda el servidor (RF-40 §3 NO), por eso la prueba usa uno inventado.

## 7. Preguntas abiertas
- P1 · Choque entre specs de la tanda sobre el archivo de página del nicho: RF-35 · C5 pide que cada uno «re-exporte por defecto»
  `@capabase/estructura/rutas/<módulo>`; RF-36 · C27 pide `"/dashboard"`/`"/inicio"` en las de acceso; RF-38 · C31 pide que las
  12 de configuración contengan `@capabase/estructura/configuracion` (que `…/rutas/configuracion-<x>` no contiene) y RF-38 §3 que
  Privacidad reciba el contenido de cada nicho; y la bienvenida necesita los valores del nicho (C5 de aquí). Un mismo archivo no
  cumple a la vez un `export { default } from …` literal y esos textos. ¿Qué criterio cede? Propuesta: RF-35 · C5 se lee
  «importa su pantalla de `@capabase/estructura` y la exporta por defecto, pasando solo valores del nicho», y RF-38 · C31 acepta
  también `@capabase/estructura/rutas/configuracion-<x>`. · **Bloquea:** no para INT-1 (C2 y C5 valen con las dos formas); sí
  conviene resolverlo antes de construir el bloque 2, porque el test de RF-35 · C5 queda en un bloque cerrado y no se toca ·
  **Se resuelve con:** Spec RF-35 («re-exportan las rutas comunes») y RF-38 («Privacidad (la actual, movida aquí)»);
  `01-spec-RF-35.md` P3; respuesta de smorales-ia.
- P2 · Entorno de pruebas del paquete: RF-34 · S3 lo fija en node sin `jsdom`, mientras RF-36, RF-37, RF-38 y RF-39 (bloques 2–5)
  prueban con clics y suponen `jsdom` y Testing Library dejados por el bloque 1, y solo RF-40 (bloque 6) los suma. ¿Se suman en
  el bloque 1? · **Bloquea:** no (INT-1 los suma solo si faltan, S1) · **Se resuelve con:** `01-spec-RF-34.md` S3 y
  `01-spec-RF-40.md` S4; respuesta de smorales-ia.
- P3 · Carpetas comunes repetidas: `src/comun/` (RF-36, RF-37, RF-40) y `src/componentes/comun/` (RF-39, RF-41) traen cada una su
  `use-accion` y su botón con gerundio; `src/lib/formato.ts` lo crean «si falta» RF-38, RF-39, RF-40, RF-41 y RF-42. INT-1 no
  los unifica (sería rehacer bloques); el revisor de código lo verá como duplicación. ¿Se fija una sola carpeta en las specs
  antes de construir? · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-36.md` §4, `01-spec-RF-39.md` §4 y S1,
  `01-spec-RF-40.md` S5; respuesta de smorales-ia.

## 8. Fuera de la Spec
- Enlazar la portada de cada nicho a `/entrar` y `/crear-cuenta` (diseño §13.2; `01-spec-RF-35.md` §8 y `01-spec-RF-36.md` P4):
  RF-35 y RF-36 no lo piden. Hasta entonces, la tarjeta de acceso de la portada sigue siendo la entrada habitual.
- Que `/precios` aparezca enlazada desde algún lugar de la app (RF-42 §8): ninguna pantalla de la tanda la enlaza.
- Las capturas del robot a 375 px y de escritorio (plan §4 «Tanda C · Sale con»): evidencia del PR, no un criterio.
