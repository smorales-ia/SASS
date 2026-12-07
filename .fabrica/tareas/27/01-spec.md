# Spec · bloque 3/9 · bienvenida (tarea 27)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-37 · C1». -->

- **Bloque:** 3/9 · **RF:** RF-37 · **Base:** no

---

<!-- 01-spec-RF-37.md -->
# Spec · tarea 27 · RF-37 · Bienvenida (asistente y lista de pasos)

Estado: LISTA

- **Interfaz:** APP (paquete `@capabase/estructura` + SDK de `capabase_core`) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27
- **Tanda:** bloque 3 «bienvenida» (solo RF-37; no base). Se construye después del bloque 1 (RF-34 paquete, RF-35 montaje)
  y del bloque 2 (RF-36 acceso). **Reescrita con las «Respuestas» del responsable** (`issue.md:20-53`): RF-37 · P1–P6,
  RF-34 · P1, RF-35 · P1, INT-1 · P1, P2 y P3.

## 1. Objetivo
El admin de una empresa que entra por primera vez ve un asistente a pantalla completa (`/bienvenida`) con cuatro pasos
(Empresa, Equipo, el trabajo inicial y Listo); después, en el inicio de su nicho, una tarjeta plegable «Primeros pasos» con lo
que le falta, hasta completarla u ocultarla. Las pantallas salen de `capa_estructura_sass/v0/bienvenida/` sin lo simulado,
leen y escriben solo por el SDK del núcleo (`GET onboarding` y compañía, ya construidos en la tanda B) y sus textos valen
igual con un sustantivo de trabajo masculino o femenino.

## 2. Contexto (fuentes)
- Spec §1.9 · **RF-37** (mapa `docs/brain/spec-mapa.md` fila RF-37, def. línea 138 §1.9; sin ⚠): «Asistente a pantalla
  completa la primera vez que entra el admin y lista de pasos plegable en el inicio, según `v0/bienvenida`».
- Spec §1.9 · RF-34 (paquete, primitivas en `src/ui/` con variables CSS de tema, componentes por props y contenedores con el
  SDK, «se adapta, nunca se copia lo simulado», textos RN-06) y RF-35 (cada nicho monta `/bienvenida` y pone
  `<ListaBienvenida/>` en su inicio): bloque 1 de esta tanda; esta spec usa lo que dejan y no lo rehace.
- Spec §1.8 · RF-31 (`GET onboarding` → pasos `empresa`, `equipo` omitible, `primer_trabajo`, `listo`; `POST onboarding/skip
  { paso }` solo `equipo`; `POST onboarding/hide`) y RF-32 (`POST onboarding/sample-job` crea el trabajo de muestra y devuelve su
  id; sin muestras, 404 «y la interfaz lleva a "Nuevo trabajo"»). Spec §1.1 · RN-06 (textos fijos, sin «!», sin modelos ni
  proveedores de IA).
- ADR-034 (pantallas comunes en `@capabase/estructura`, dibujadas en v0) · ADR-045 (texto sin rubro, `grep` en cero; la v0 es
  fuente visual y se adapta «nunca al revés») · ADR-002 (lo común va al núcleo, no a una app).
- **Respuestas del responsable** (`issue.md` §Respuestas), que mandan sobre la spec anterior:
  - RF-37 · P1 (`issue.md:31`): «primera vez» = admin sin `lastLoginAt`, una vez por persona y navegador (era S1).
  - RF-37 · P2 (`issue.md:32`): sin artículo ni adjetivo con género delante de `{jobNoun}`: «Tu {jobNoun} inicial» (por
    «Primer {jobNoun}»), «Crear {jobNoun}» (por «Crear un {jobNoun}»), «Tu {jobNoun} quedó pendiente.»; un criterio lo comprueba.
  - RF-37 · P3 (`issue.md:33`): la tarjeta «Primeros pasos» solo la ven los admin (era S3).
  - RF-37 · P4 (`issue.md:34`): la tarjeta del trabajo de muestra se muestra siempre y el 404 lleva a «Nuevo trabajo» (era S4).
  - RF-37 · P5 (`issue.md:35`): contrato `hrefInicio` y `hrefNuevoTrabajo`; INT-1 lo alinea con el montaje de RF-35.
  - RF-37 · P6 e INT-1 · P2 (`issue.md:36,52`): el bloque 1 suma `jsdom`, `@testing-library/react` y
    `@testing-library/user-event` al paquete; las pruebas de pantalla usan jsdom.
  - INT-1 · P3 (`issue.md:53`): una sola ubicación, `src/comun/`, para `use-accion`, el botón con gerundio y lo que compartan
    las pantallas; el primer bloque que los necesita los crea y los siguientes los reutilizan.
  - RF-34 · P1 (`issue.md:23`): variables de color permitidas = las 10 de RF-34 más `--primary-foreground`, `--card-foreground`,
    `--muted-foreground`, `--input` y `--ring`; fuera `--destructive-foreground`, `--warning-foreground`, `--success-foreground`,
    `--popover`, `--accent` y `--secondary`.
  - RF-35 · P1 (`issue.md:24`): sin sesión, las rutas protegidas (`/bienvenida` entre ellas) van a `/entrar?volver=<ruta>`.
- Diseño de apoyo, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §11 (asistente la primera
  vez; después lista «hasta completarla u ocultarla»), §13.1 (props y contenedores, «errores del núcleo tal como vienen», estado
  de carga en cada acción), §13.2 (ruta `/bienvenida`, sesión de usuario) y §2 (`src/bienvenida/`). Prompt de la v0:
  `capa_estructura_sass/04-prompts-v0.md:128-150`.
- Fuente visual (v0, se lee y se adapta): `capa_estructura_sass/v0/bienvenida/components/estructura/bienvenida/*.tsx`,
  `components/estructura/comun/*`; textos de los pasos en `lib/mock.ts:212-217` (títulos y descripciones; lo demás de `mock.ts`
  es simulado y no se usa); toast «Ocultaste los primeros pasos» en `app/demo/bienvenida/_demo.tsx:102`. La v0 pone `{jobNoun}`
  tras un artículo o adjetivo con género en 5 lugares (Grep 06-12): `asistente-bienvenida.tsx:84,108,109`,
  `lista-bienvenida.tsx:52`, `paso-primer-trabajo.tsx:82`.
- Código medido (FA-48), sin hacer: no existe `capa_estructura_sass/src/` (Glob 06-12). El SDK `capabase_core/src/client.ts` no
  tiene métodos de bienvenida (Grep `onboarding`: 0); sí `updateSettings` (`:180`), `invite` (`:174`), `me` (`:86`) y `pack`
  (`:82`). Rutas del núcleo: `capabase_core/src/api/handler.ts:242-252` (GET cualquier rol; `skip` y `hide` solo admin;
  `sample-job` con los permisos de `createJob`); cuerpo `{ pasos: [{ id, hecho, omitible }], oculta }` en
  `capabase_core/src/bienvenida/estado.ts:28-38`; 404 «Este producto no tiene documentos de muestra» en
  `capabase_core/src/bienvenida/muestra.ts:19`. `PackInfo` no dice si hay muestras (`capabase_core/src/types.ts:265-269`).
  `User.lastLoginAt` es opcional (`types.ts:489`) y viaja en `Session.user` (`types.ts:500,525-526`); lo escribe solo `login`
  (`engine/capabase.ts:403`). Invitar exige correo confirmado: 403 «Confirma tu correo para continuar»
  (`capabase_core/src/cuentas/verificacion.ts:15,22-24`). Inicio de cada nicho: `/dashboard` (genérico) e `/inicio`
  (jurídico); nuevo trabajo: `/nuevo` y `/operaciones/nueva`. `jobNoun.singular`: «documento» (genérico, `lib/pack.ts:14`) y
  «operación» (jurídico, `lib/pack.ts:305`).
- Specs hermanas leídas: `01-spec-RF-34.md` §3 (crea 22 primitivas en `src/ui/`, entre ellas `button`, `input`, `label`,
  `select`, `progress`, `skeleton`, `dropdown-menu`, `alert-dialog`, `sonner`), `01-spec-RF-35.md` §3 y S2 (módulos
  `src/rutas/bienvenida.tsx` y `src/marco/lista-bienvenida.tsx` como punto de montaje), `01-spec-RF-36.md` §3–§4 (crea
  `src/comun/piezas.tsx`, `use-accion.ts` y `roles.ts`) y `01-spec-INT-1.md` §3–§4 (conecta la bienvenida a su montaje y le
  pasa los valores de cada nicho). Grep `→ #27` en `.fabrica/tareas/`: nada dejado a RF-37.
- Pedido: sin adjuntos. `issue.md:16` (bloque 3 «bienvenida (RF-37)»), `issue.md:18` (Notas: se quita `lib/mock.ts` y los
  temporizadores, se conecta a `@capabase/core/client`; primitivas propias con variables de tema; cero términos de rubro).

## 3. Alcance
**SÍ**
- SDK (`capabase_core/src/client.ts`): cuatro métodos tipados, `api.onboarding()` (`GET /onboarding`),
  `api.skipOnboardingStep(paso)` (`POST /onboarding/skip` con `{ paso }`), `api.hideOnboarding()` (`POST /onboarding/hide`) y
  `api.createSampleJob()` (`POST /onboarding/sample-job` → `{ id }`); los errores salen como `ApiError` con el status y el mensaje
  del núcleo, como el resto del SDK.
- Componentes de presentación en `capa_estructura_sass/src/bienvenida/`, adaptados de la v0: indicador de pasos, marco de paso,
  pasos Empresa, Equipo, trabajo inicial y Listo, asistente y tarjeta de lista. Reciben datos y acciones por props (el sustantivo
  de trabajo en la prop `jobNoun`, como la v0), sin `fetch`, sin `lib/mock.ts`, sin temporizadores, con los títulos y
  descripciones de los pasos de `lib/mock.ts:212-217` en `textos.ts`.
- Contenedor de la página `/bienvenida` (`PaginaBienvenida`, props `hrefInicio` y `hrefNuevoTrabajo`): con sesión de admin
  carga sesión, pack y estado con el SDK y muestra el asistente; con otro rol vuelve a `hrefInicio`; mientras carga, un contenedor
  `aria-busy`; con error de carga, el mensaje del núcleo tal cual y «Reintentar».
- Paso Empresa: guarda el nombre con `api.updateSettings({ orgName })` tras validar vacío y largo (≤ 120), como la v0.
- Paso Equipo: hasta 3 filas (correo y rol); «Enviar invitaciones» llama `api.invite({ email, role })` por fila; si fallan solo
  algunas, cada fila fallida lleva su mensaje del núcleo y las demás quedan «Enviada»; si fallan todas, sale el mensaje del núcleo
  de la primera; «Lo haré después» llama `api.skipOnboardingStep("equipo")`.
- Paso del trabajo inicial: tarjeta «Probar con un documento de muestra» siempre visible (`api.createSampleJob()`; con 404 lleva a
  `hrefNuevoTrabajo`, RF-32) y enlace «Crear {jobNoun} con tus archivos» a `hrefNuevoTrabajo`.
- Paso Listo: resumen de lo hecho en el asistente y «Ir al inicio» a `hrefInicio`.
- Contenedor de la tarjeta del inicio (`ListaBienvenida`, la pieza que nombra RF-35; prop `hrefNuevoTrabajo`): solo para un admin
  muestra «Primeros pasos» con `n de 3`, el estado de cada paso y su enlace (`/configuracion/empresa`, `/configuracion/equipo`,
  `hrefNuevoTrabajo`), plegable, con carga, error y «Reintentar»; con `oculta: true` o con otro rol no muestra nada.
- Ocultar desde la tarjeta: menú «Ocultar» → diálogo de confirmación → `api.hideOnboarding()`; al terminar la tarjeta desaparece.
- «Primera vez»: la tarjeta del inicio abre `/bienvenida` una sola vez por persona y navegador cuando el admin no tiene
  `lastLoginAt`, la lista no está oculta y `listo` no está hecho; la marca queda en `localStorage`.
- Textos con el sustantivo de trabajo sin artículo ni adjetivo con género delante: «Tu {jobNoun} inicial», «Crear {jobNoun} con
  tus archivos», «Crear {jobNoun}», «Tu {jobNoun} quedó pendiente.» y «Hiciste tu {jobNoun} inicial» (S1); se escriben con
  `${jobNoun}` o `{jobNoun}`, nunca concatenando cadenas.
- Feedback de cada acción: botón deshabilitado con su gerundio de la v0 («Guardando…», «Enviando…», «Omitiendo…», «Preparando la
  muestra…», «Ocultando…», «Reintentando…») y error tal cual junto al formulario.
- Piezas comunes desde `capa_estructura_sass/src/comun/` (`BotonAccion`, `MensajeError`, `useAccion`, `correoValido`,
  `etiquetaRol`), sin definir copias en `src/bienvenida/`; si el bloque 2 no dejó alguna, se crea en `src/comun/` con el nombre y
  la exportación que fija `01-spec-RF-36.md` §4.
- `capa_estructura_sass/src/bienvenida/` sin términos de rubro, sin «¡», sin nombres de modelos ni proveedores de IA, sin colores
  fijos, sin las variables de color excluidas por RF-34 · P1 y sin lo simulado de la v0.

**NO**
- Montar la bienvenida en los nichos: archivos de página `capausuario_nicho_*/app/bienvenida/page.tsx`, `<ListaBienvenida/>` en
  el inicio, el `matcher`, `transpilePackages` y `scripts/nuevo-nicho.mjs` (→ #27 RF-35 · Spec §1.9 RF-35, bloque 1).
- Conectar `capa_estructura_sass/src/rutas/bienvenida.tsx` y `capa_estructura_sass/src/marco/lista-bienvenida.tsx` con lo que
  exporta `src/bienvenida/index.ts`, y pasar a cada nicho su `hrefInicio` y `hrefNuevoTrabajo` (→ #27 INT-1 · Spec §1.9 RF-35:
  `01-spec-INT-1.md` §3 «Unión» y §4 los tienen; Respuesta RF-37 · P5).
- `package.json`, `tsconfig`, la configuración de pruebas del paquete (vitest, jsdom, Testing Library) y las primitivas de
  `src/ui/` (→ #27 RF-34 · Spec §1.9 RF-34, bloque 1, base; Respuesta INT-1 · P2).
- La navegación tras «Crear cuenta» y «Entrar» y el `volver` de RF-35 · P1 (→ #27 RF-36 · Spec §1.9 RF-36; RF-35): esta spec no
  la cambia.
- Cambiar las rutas o el cuerpo de `onboarding` en el núcleo (`capabase_core/src/api/**`, `src/bienvenida/**`): son de RF-31 y
  RF-32 (#22, cerrada). Ni un campo nuevo «primera vez», «omitido» ni «tiene muestras».
- Las páginas de configuración `/configuracion/empresa` y `/configuracion/equipo` a las que enlaza la tarjeta (→ #27 RF-38 ·
  Spec §1.9 RF-38: `01-spec-RF-38.md` §4 crea `PaginaEmpresa` y `PaginaEquipo`).
- Cambiar el contenido de `src/comun/` que dejó el bloque 2 (solo se crea lo que falte) o crear otra carpeta común
  (`src/componentes/comun/`, `src/bienvenida/comun/`).
- La línea del SDK nuevo en `capabase_core/docs/CONTRATO-UI.md` y los textos de los pasos por nicho desde `pack.branding` (§8).
  Copiar `app/demo/**`, `lib/mock.ts`, `lib/formato.ts` ni `app/globals.css` de la v0.
- Refactorizar `client.ts` o los demás métodos del SDK.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/client.ts` | modificar | `onboarding`, `skipOnboardingStep`, `hideOnboarding`, `createSampleJob` (tipos con `import type` desde `./bienvenida/estado`) |
| `capabase_core/test/client-bienvenida.test.ts` | crear | C1–C3 (con `fetch` simulado) |
| `capa_estructura_sass/src/bienvenida/textos.ts` | crear | títulos y descripciones de los 4 pasos (v0 `lib/mock.ts:212-217`), textos con `jobNoun` (RF-37 · P2) y la unión con el estado del núcleo |
| `capa_estructura_sass/src/bienvenida/errores.ts` | crear | `ErrorInvitacionParcial` (v0 `errores.ts`) |
| `capa_estructura_sass/src/bienvenida/primera-vez.ts` | crear | clave de `localStorage` y la regla de «primera vez» (RF-37 · P1) |
| `capa_estructura_sass/src/bienvenida/indicador-pasos.tsx` | crear | v0 `indicador-pasos.tsx` |
| `capa_estructura_sass/src/bienvenida/marco-paso.tsx` | crear | v0 `marco-paso.tsx` |
| `capa_estructura_sass/src/bienvenida/paso-empresa.tsx` | crear | v0 `paso-empresa.tsx` |
| `capa_estructura_sass/src/bienvenida/paso-equipo.tsx` | crear | v0 `paso-equipo.tsx` |
| `capa_estructura_sass/src/bienvenida/paso-primer-trabajo.tsx` | crear | v0 `paso-primer-trabajo.tsx` |
| `capa_estructura_sass/src/bienvenida/paso-listo.tsx` | crear | v0 `paso-listo.tsx` |
| `capa_estructura_sass/src/bienvenida/asistente-bienvenida.tsx` | crear | v0 `asistente-bienvenida.tsx` (presentación) |
| `capa_estructura_sass/src/bienvenida/lista-bienvenida-vista.tsx` | crear | v0 `lista-bienvenida.tsx` (presentación) |
| `capa_estructura_sass/src/bienvenida/pagina-bienvenida.tsx` | crear | contenedor `PaginaBienvenida` (SDK) |
| `capa_estructura_sass/src/bienvenida/lista-bienvenida.tsx` | crear | contenedor `ListaBienvenida` (SDK) |
| `capa_estructura_sass/src/bienvenida/index.ts` | crear | exporta `PaginaBienvenida` y `ListaBienvenida` |
| `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` | crear | C4–C18 |
| `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` | crear | C19–C29 |
| `capa_estructura_sass/src/comun/piezas.tsx` | crear | solo si el bloque 2 no lo dejó: `BotonAccion` y `MensajeError` con los nombres de `01-spec-RF-36.md` §4; si existe, no se toca |
| `capa_estructura_sass/src/comun/use-accion.ts` | crear | solo si falta: `useAccion` y `correoValido` (nombres de `01-spec-RF-36.md` §4); si existe, no se toca |
| `capa_estructura_sass/src/comun/roles.ts` | crear | solo si falta: `etiquetaRol` (`01-spec-RF-36.md` §4); si existe, no se toca |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos inventados en todas las pruebas: producto «Generador de Prueba», empresa «Empresa Prueba», persona
`usr_1` admin, `jobNoun` «documento» (salvo C18 y C29, «operación»), `hrefInicio` `/inicio-prueba`, `hrefNuevoTrabajo`
`/nuevo-prueba`. En las pruebas del paquete (entorno jsdom, Respuesta INT-1 · P2), `api` de `@capabase/core/client` (con
`ApiError` real), `next/navigation` (`useRouter` con `push` y `replace`) y `sonner` (`toast`) van simulados, y `localStorage`
empieza vacío. «Estado» = cuerpo de `api.onboarding()` `{ pasos: [{ id, hecho, omitible }], oculta }`.

SDK
- **C1** · Dado `fetch` simulado que responde 200 con `{ "pasos": [{ "id": "empresa", "hecho": true, "omitible": false }], "oculta": false }`
  · Cuando se llama `api.onboarding()` · Entonces `fetch` recibe la URL `/api/onboarding` con método GET (o sin `method`) y la
  promesa resuelve con ese mismo objeto
  · **Verifica:** `capabase_core/test/client-bienvenida.test.ts` › «C1 · onboarding hace GET /api/onboarding»
- **C2** · Dado `fetch` simulado que responde 200 · Cuando se llaman `api.skipOnboardingStep("equipo")`, `api.hideOnboarding()` y
  `api.createSampleJob()` · Entonces `fetch` recibe, en ese orden, `POST /api/onboarding/skip` con cuerpo `{"paso":"equipo"}`,
  `POST /api/onboarding/hide` y `POST /api/onboarding/sample-job`, y `createSampleJob` resuelve con el `{ "id": "job_1" }` de la
  respuesta
  · **Verifica:** `capabase_core/test/client-bienvenida.test.ts` › «C2 · skip, hide y sample-job»
- **C3** · Dado `fetch` simulado que responde 404 con `{ "error": "Este producto no tiene documentos de muestra" }` · Cuando se
  llama `api.createSampleJob()` · Entonces rechaza con un `ApiError` de `status` 404 y `message` «Este producto no tiene documentos
  de muestra»
  · **Verifica:** `capabase_core/test/client-bienvenida.test.ts` › «C3 · el 404 llega como ApiError»

Asistente (`PaginaBienvenida`)
- **C4** · Dado `api.me()` con `usr_1` admin de «Empresa Prueba», `api.pack()` con `branding.productName` «Generador de Prueba» y
  `jobNoun.singular` «documento», y un estado con los cuatro pasos en `hecho: false` · Cuando se monta `PaginaBienvenida` con
  `hrefInicio="/inicio-prueba"` y `hrefNuevoTrabajo="/nuevo-prueba"` · Entonces se ve «Generador de Prueba», el indicador con
  «Empresa», «Equipo», «Tu documento inicial» y «Listo» (y ningún texto «Primer documento»), el título (h1) «Confirma tu
  empresa», «Revisa el nombre con el que vas a trabajar.», el campo «Nombre de la empresa» con el valor «Empresa Prueba» y «Así verá
  tu equipo el nombre de la empresa.», y `localStorage` guarda la clave `capabase:bienvenida-vista:usr_1`
  · **Respuesta:** issue.md §Respuestas RF-37 · P2 y P5
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C4 · el admin ve el paso Empresa»
- **C5** · Dado `api.me()` con una persona de rol `editor` · Cuando se monta `PaginaBienvenida` · Entonces se llama
  `router.replace("/inicio-prueba")` y no aparece el título «Confirma tu empresa»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C5 · otro rol vuelve al inicio»
- **C6** · Dado `api.onboarding()` primero pendiente y después rechazado con `ApiError(0, "No hay conexión con el servidor. Revisa tu
  conexión e inténtalo de nuevo.")` · Cuando se monta `PaginaBienvenida` · Entonces mientras está pendiente la página tiene un
  contenedor con `aria-busy="true"` y ningún h1; tras el rechazo se ve ese mensaje en un `role="alert"` y el botón «Reintentar»; al
  pulsarlo con `api.onboarding()` aún pendiente el botón dice «Reintentando…» y está deshabilitado, y cuando resuelve aparece
  «Confirma tu empresa»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C6 · carga, error y reintento»
- **C7** · Dado el paso Empresa de C4 · Cuando se escribe «Empresa Nueva» en el campo y se pulsa «Continuar» · Entonces se llama
  `api.updateSettings({ orgName: "Empresa Nueva" })`; mientras está pendiente el botón dice «Guardando…» y está deshabilitado; al
  resolver aparece el h1 «Invita a tu equipo»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C7 · guarda el nombre y avanza»
- **C8** · Dado el paso Empresa · Cuando se vacía el campo y se pulsa «Continuar», y después se escriben 121 caracteres y se pulsa
  «Continuar» · Entonces aparece primero «Escribe el nombre de la empresa para continuar.» y después «El nombre puede tener hasta 120
  caracteres. Acórtalo para continuar.», y `api.updateSettings` no se llama ninguna vez
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C8 · validación del nombre»
- **C9** · Dado el paso Empresa y `api.updateSettings` que rechaza con `ApiError(403, "Tu rol no permite esta acción")` · Cuando se
  pulsa «Continuar» · Entonces se ve «Tu rol no permite esta acción» en un `role="alert"`, sigue el h1 «Confirma tu empresa» y el
  botón vuelve a «Continuar» habilitado
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C9 · error al guardar el nombre»
- **C10** · Dado el paso Equipo con el botón «Continuar» del pie deshabilitado y una fila con «persona.uno@ejemplo.cl» y rol
  «Editor» · Cuando se pulsa «Enviar invitaciones» · Entonces se llama `api.invite({ email: "persona.uno@ejemplo.cl", role: "editor" })`;
  mientras está pendiente el botón dice «Enviando…» y está deshabilitado; al resolver se llama `toast.success("Invitación enviada")` y
  aparece el h1 «Haz una primera prueba»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C10 · invita y avanza»
- **C11** · Dado el paso Equipo con dos filas, «persona.uno@ejemplo.cl» y «persona.dos@ejemplo.cl», y `api.invite` que resuelve para la
  primera y rechaza para la segunda con `ApiError(409, "Ya existe una cuenta con ese correo")` · Cuando se pulsa «Enviar
  invitaciones» · Entonces la fila 1 muestra «Enviada», la fila 2 muestra «Ya existe una cuenta con ese correo», se ve «Enviamos
  algunas invitaciones, pero otras no salieron. Revisa los correos marcados y vuelve a enviarlos.», el botón dice «Reenviar las que
  faltan» y sigue el h1 «Invita a tu equipo»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C11 · una invitación falla y la otra sale»
- **C12** · Dado el paso Equipo con una fila «persona.uno@ejemplo.cl» y `api.invite` que rechaza con `ApiError(403, "Confirma tu correo
  para continuar")` · Cuando se pulsa «Enviar invitaciones» · Entonces se ve «Confirma tu correo para continuar» en un `role="alert"`,
  la fila no muestra «Enviada» y sigue el h1 «Invita a tu equipo»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C12 · fallan todas: el mensaje del núcleo»
- **C13** · Dado el paso Equipo · Cuando se pulsa «Enviar invitaciones» con la única fila vacía, y después con «persona@» en la fila ·
  Entonces aparece primero «Escribe al menos un correo para enviar invitaciones, o elige “Lo haré después”.» y después «Revisa el
  correo: debe tener la forma nombre@empresa.cl.», y `api.invite` no se llama ninguna vez
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C13 · validación de correos»
- **C14** · Dado el paso Equipo · Cuando se pulsa «Lo haré después» · Entonces se llama `api.skipOnboardingStep("equipo")`; mientras está
  pendiente el botón dice «Omitiendo…» y está deshabilitado; al resolver aparece el h1 «Haz una primera prueba». Con
  `api.skipOnboardingStep` que rechaza con `ApiError(403, "Tu rol no permite esta acción")`, se ve ese mensaje y sigue el h1 «Invita a
  tu equipo»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C14 · omitir el equipo»
- **C15** · Dado el paso del trabajo inicial · Cuando se pulsa «Probar con un documento de muestra» · Entonces se llama
  `api.createSampleJob()`; mientras está pendiente la tarjeta dice «Preparando la muestra…» y está deshabilitada; al resolver con
  `{ id: "job_1" }` aparece el h1 «Todo listo» con «Probaste con un documento de muestra». En ese paso también se ven el enlace «Crear
  documento con tus archivos» con `href` `/nuevo-prueba` (y ningún texto «Crear un documento») y «Revisas todo antes de usarlo: nada
  sale sin tu aprobación.»
  · **Respuesta:** issue.md §Respuestas RF-37 · P2 y P4
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C15 · trabajo de muestra»
- **C16** · Dado el paso del trabajo inicial y `api.createSampleJob` que rechaza con `ApiError(404, "Este producto no tiene documentos de
  muestra")` · Cuando se pulsa «Probar con un documento de muestra» · Entonces se llama `router.push("/nuevo-prueba")` y no aparece
  ningún `role="alert"`. Con `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")`, en cambio, se
  ve ese mensaje, `router.push` no se llama y sigue el h1 «Haz una primera prueba»
  · **Respuesta:** issue.md §Respuestas RF-37 · P4
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C16 · sin muestras lleva a nuevo trabajo»
- **C17** · Dado el asistente de C4 · Cuando se guarda «Empresa Nueva», se pulsa «Lo haré después» y en el paso del trabajo inicial se
  pulsa «Continuar» · Entonces el h1 es «Todo listo» con «Esto es lo que dejaste configurado.», el resumen trae «Empresa confirmada:
  Empresa Nueva», «Dejaste la invitación del equipo para después.» y «Tu documento quedó pendiente.» (y ningún texto «Tu primer
  documento»), y el enlace «Ir al inicio» tiene `href` `/inicio-prueba`
  · **Respuesta:** issue.md §Respuestas RF-37 · P2 y P5
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C17 · resumen del paso Listo»
- **C18** · Dado el asistente de C4 con `jobNoun.singular` «operación» · Cuando se monta, se pulsa «Continuar» en Empresa, «Lo haré
  después» en Equipo y «Continuar» en el paso del trabajo inicial; y aparte, se monta con el estado inicial `primer_trabajo`
  `hecho: true` y se avanza igual hasta Listo · Entonces el indicador dice «Tu operación inicial», el paso del trabajo inicial trae
  el enlace «Crear operación con tus archivos», el resumen dice «Tu operación quedó pendiente.» y, en el segundo montaje, «Hiciste tu
  operación inicial»; en ningún momento aparece «Primer operación», «primer operación» ni «un operación»
  · **Respuesta:** issue.md §Respuestas RF-37 · P2
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C18 · textos con un sustantivo femenino»

Tarjeta del inicio (`ListaBienvenida`)
- **C19** · Dado `usr_1` admin con `lastLoginAt` `2026-12-01T10:00:00Z` y el estado `empresa` hecho, `equipo` y `primer_trabajo` sin
  hacer, `oculta: false` · Cuando se monta `ListaBienvenida` con `hrefNuevoTrabajo="/nuevo-prueba"` · Entonces se ve el h2 «Primeros
  pasos», «1 de 3», «Confirma tu empresa» con «Hecho» y sin enlace, «Invita a tu equipo» con «Pendiente» y el enlace «Invitar
  personas» a `/configuracion/equipo`, y «Haz una primera prueba» con «Pendiente» y el enlace «Crear documento» a `/nuevo-prueba`
  · **Respuesta:** issue.md §Respuestas RF-37 · P2 y P5
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C19 · pasos y enlaces»
- **C20** · Dado el estado de C19 con `empresa` sin hacer · Cuando se monta `ListaBienvenida` · Entonces «Confirma tu empresa» trae
  el enlace «Revisar datos» a `/configuracion/empresa` y se ve «0 de 3»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C20 · enlace del paso empresa»
- **C21** · Dado el estado con `oculta: true` (admin), y aparte una persona de rol `lector` y otra de rol `editor`, ambas con
  `oculta: false` · Cuando se monta `ListaBienvenida` en cada caso · Entonces en los tres no aparece «Primeros pasos» y
  `router.replace` no se llama
  · **Respuesta:** issue.md §Respuestas RF-37 · P3
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C21 · oculta u otro rol: no se muestra»
- **C22** · Dado `api.onboarding()` primero pendiente y después rechazado con `ApiError(0, "No hay conexión con el servidor. Revisa tu
  conexión e inténtalo de nuevo.")` · Cuando se monta `ListaBienvenida` · Entonces mientras está pendiente hay una sección con
  `aria-busy="true"` y el título «Primeros pasos: cargando»; tras el rechazo se ven ese mensaje y «Reintentar»; al pulsarlo con la
  llamada pendiente el botón dice «Reintentando…» y está deshabilitado, y al resolver con el estado de C19 aparece «1 de 3»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C22 · carga, error y reintento»
- **C23** · Dado la tarjeta de C19 abierta · Cuando se pulsa el botón «Plegar primeros pasos» · Entonces «Invita a tu equipo» deja de
  estar visible, el botón pasa a llamarse «Desplegar primeros pasos» con `aria-expanded="false"`, y «Primeros pasos» y «1 de 3»
  siguen visibles
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C23 · plegar y desplegar»
- **C24** · Dado la tarjeta de C19 · Cuando se abre «Opciones de primeros pasos», se elige «Ocultar» y en el diálogo se pulsa «Ocultar» ·
  Entonces el diálogo se titula «Ocultar primeros pasos» y dice «Aún te quedan 2 pasos. La tarjeta dejará de aparecer en el inicio y
  tendrás que completarlos por tu cuenta.»; se llama `api.hideOnboarding()`; mientras está pendiente el botón dice «Ocultando…» y
  está deshabilitado, igual que «Cancelar»; al resolver desaparece «Primeros pasos» y se llama `toast("Ocultaste los primeros pasos")`
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C24 · ocultar con confirmación»
- **C25** · Dado el diálogo de C24 y `api.hideOnboarding` que rechaza con `ApiError(403, "Tu rol no permite esta acción")` · Cuando se
  pulsa «Ocultar» · Entonces el diálogo sigue abierto con «Tu rol no permite esta acción», el botón vuelve a «Ocultar» habilitado y
  la tarjeta sigue en pantalla
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C25 · error al ocultar»
- **C26** · Dado el estado con `empresa`, `equipo` y `primer_trabajo` hechos y `oculta: false` · Cuando se monta `ListaBienvenida` ·
  Entonces se ven «Todo listo» (dos veces: junto al título y en el cuerpo), «Completaste los primeros pasos en Generador de Prueba. Ya
  puedes ocultar esta tarjeta.» y un botón «Ocultar» que llama `api.hideOnboarding()`
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C26 · todo listo»
- **C27** · Dado `usr_1` admin sin `lastLoginAt`, el estado de C19 (`oculta: false`, `listo` sin hacer) y `localStorage` vacío · Cuando
  se monta `ListaBienvenida` · Entonces `localStorage.getItem("capabase:bienvenida-vista:usr_1")` es `"1"` y se llama
  `router.replace("/bienvenida")` una vez
  · **Respuesta:** issue.md §Respuestas RF-37 · P1
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C27 · primera vez abre el asistente»
- **C28** · Dado el caso de C27 cambiando una sola cosa por vez: (a) la clave `capabase:bienvenida-vista:usr_1` ya guardada,
  (b) `lastLoginAt` `2026-12-01T10:00:00Z`, (c) el paso `listo` hecho, (d) `oculta: true` · Cuando se monta `ListaBienvenida` ·
  Entonces en los cuatro casos `router.replace` no se llama
  · **Respuesta:** issue.md §Respuestas RF-37 · P1
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C28 · sin primera vez no redirige»
- **C29** · Dado el estado de C19 y `api.pack()` con `jobNoun.singular` «operación» · Cuando se monta `ListaBienvenida` · Entonces
  «Haz una primera prueba» trae el enlace «Crear operación» a `/nuevo-prueba` y no aparece «Crear un operación»
  · **Respuesta:** issue.md §Respuestas RF-37 · P2
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C29 · enlace con un sustantivo femenino»

Textos, colores y piezas comunes (comandos; no son de vitest porque miran el código, no el comportamiento)
- **C30** · Dado el paquete construido · Cuando se corre
  `grep -rniE --exclude-dir=.fabrica "jur[ií]dic|notar[ií]|escritura|abogad|compraventa|inmobiliari|m[eé]dic[oa]s?\b|paciente|cl[ií]nic|¡|openai|anthropic|claude|gpt|gemini|mistral" capa_estructura_sass/src/bienvenida`
  · Entonces la salida está vacía (código de salida 1). Un patrón más amplio sobre `capa_estructura_sass/v0/bienvenida/components`
  dio 0 coincidencias (medido con Grep el 06-12)
  · **Verifica:** el comando exacto y su salida vacía
- **C31** · Dado el paquete construido · Cuando se corre
  `grep -rnE --exclude-dir=.fabrica --exclude='*.test.*' "mock|simularRetardo|retardoDemo|setTimeout|#[0-9a-fA-F]{3,8}\b|\b(bg|text|border|ring|fill|stroke)-(red|blue|green|gray|slate|zinc|neutral|stone|amber|yellow|orange|lime|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose|white|black)\b|\b(bg|text|border|ring|fill|stroke|outline|divide)-(accent|secondary|popover|destructive-foreground|warning-foreground|success-foreground)\b" capa_estructura_sass/src/bienvenida`
  · Entonces la salida está vacía (código de salida 1): ni datos ni retardos simulados, ni colores fijos, ni las variables de color
  que RF-34 · P1 deja fuera, fuera de las pruebas. Sobre `capa_estructura_sass/v0/bienvenida/components` las clases de color usadas
  son solo de variables permitidas y la última mitad del patrón dio 0 coincidencias (medido con Grep el 06-12)
  · **Respuesta:** issue.md §Respuestas RF-34 · P1
  · **Verifica:** el comando exacto y su salida vacía
- **C32** · Dado el paquete construido · Cuando se corre
  `grep -rniE --exclude='*.test.*' '\b(el|la|los|las|un|una|unos|unas|del|al|primer|primera|primero|primeros|primeras|nuevo|nueva|otro|otra|este|esta|ese|esa|aquel|aquella|algún|alguna|ningún|ninguna|mismo|misma|todo|toda)\s+\$?\{[^}]*jobNoun' capa_estructura_sass/src`
  · Entonces la salida está vacía (código de salida 1): ningún texto del paquete pone un artículo o adjetivo con género delante de
  `{jobNoun}`. El mismo patrón sobre `capa_estructura_sass/v0/bienvenida/components` da exactamente las 5 líneas de la v0
  (`asistente-bienvenida.tsx:84,108,109`, `lista-bienvenida.tsx:52`, `paso-primer-trabajo.tsx:82`; medido con Grep el 06-12), así
  que el patrón sí detecta el caso
  · **Respuesta:** issue.md §Respuestas RF-37 · P2
  · **Verifica:** el comando exacto y su salida vacía
- **C33** · Dado el paquete construido · Cuando se corren
  `grep -rnE --exclude='*.test.*' '(function|const|class) (useAccion|BotonAccion|MensajeError|correoValido|etiquetaRol)\b' capa_estructura_sass/src/bienvenida`
  y `grep -rlE 'from .\.\./comun/' capa_estructura_sass/src/bienvenida`
  · Entonces el primero no imprime nada (código de salida 1) y el segundo lista al menos un archivo: la bienvenida usa las piezas de
  `src/comun/` y no define copias propias
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** los dos comandos exactos y sus salidas

Las pruebas del paquete corren con `pnpm --filter @capabase/estructura test` y las del SDK con `pnpm --filter @capabase/core test`.
La prueba del nicho jurídico sigue en verde (skill `reglas-proyecto`, revisor-codigo).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la interfaz escribe solo a través de la API del núcleo, por acción de una persona: nombre de la empresa
  (`PATCH settings`), invitaciones con correo real (`POST team`), omisión y ocultado (`POST onboarding/skip` y `hide`, que no se
  deshacen: RF-31 no trae ruta para volver a mostrar) y el trabajo de muestra (`POST onboarding/sample-job`, crea un trabajo y
  consume cupo). En las pruebas todo va simulado: ni base ni correo reales. Ninguna escritura al orquestador.
- **Riesgo de seguridad:** ninguna ruta nueva en el servidor; los permisos los sigue exigiendo el núcleo (`handler.ts:242-252`,
  `engine/capabase.ts:520-526`, `:580-581`). Esconder la tarjeta a otros roles es solo presentación. La clave de `localStorage`
  guarda el id de la persona y `"1"`, sin datos personales.
- **Nivel esperado del bloque: medio.** Por rutas sería bajo (`capabase_core/src/client.ts` no está en `riesgo.reglas_proyecto` de
  `factory.config.json` ni en la tabla alta; los `.tsx` del paquete tampoco), pero las ~1 000 líneas de código adaptadas de la v0
  superan `frenos.limite_lineas_riesgo` (400). Lo subiría a alto tocar `capabase_core/src/api/**`, `src/engine/**`, `src/cuentas/**`,
  cualquier `package.json` o `next.config.*` (fuera de §4). La tanda entera sale alta por RF-35 (`next.config.ts`, `middleware.ts`,
  `package.json`).
- **C32 mira todo `capa_estructura_sass/src`**, como pide la respuesta («ningún texto del paquete»). Hoy solo RF-37 usa `jobNoun`
  entre las specs de la tanda (Grep `jobNoun` en `01-spec-RF-*.md`: solo esta), así que no depende de otro bloque; si un bloque
  posterior lo usa, el auditor de la tanda lo medirá con este mismo criterio.
- **S1** · «Hiciste tu {jobNoun} inicial» (v0 `asistente-bienvenida.tsx:108`, «Hiciste tu primer {jobNoun}»; sale cuando el paso del
  trabajo ya venía hecho) no lo nombra la respuesta: se aplica el mismo cambio que ella fija para «Primer {jobNoun}» → «Tu {jobNoun}
  inicial», porque la misma respuesta prohíbe el adjetivo con género delante de `{jobNoun}`. Fuente: Respuesta RF-37 · P2. Ver P1.
- **S2** · Tras «Crear cuenta» y «Entrar» la persona llega al inicio del nicho (o a la ruta de `volver`, Respuesta RF-35 · P1),
  donde RF-35 monta `<ListaBienvenida/>`; la «primera vez» la dispara la tarjeta. Si RF-36 lleva a otra ruta, lo cruza INT-1
  (`01-spec-INT-1.md` C5).
- **S3** · Un `equipo` omitido llega del núcleo como `hecho: true` (`bienvenida/estado.ts:75`), así que la tarjeta lo muestra «Hecho»:
  el estado «Omitido» de la v0 (`lista-bienvenida.tsx:47`) no tiene dato de dónde salir y no se usa (§8).
- **S4** · `primer_trabajo.omitible` es `false` en el núcleo y `true` en la v0 (`lib/mock.ts:215`): manda el núcleo (RF-31). El
  asistente no lo usa: en el paso del trabajo inicial «Continuar» siempre avanza, como en la v0.
- **S5** · El asistente empieza siempre en el paso Empresa (valor por omisión de `pasoInicial` en la v0,
  `asistente-bienvenida.tsx:47`), aunque algún paso ya esté hecho; el resumen de Listo toma `hecho` del estado inicial.
- **S6** · `useAccion` de `src/comun/` (RF-36, adaptado de `v0/acceso/components/estructura/comun/use-accion.ts:8`) recibe un solo
  argumento, y la v0 de bienvenida usa uno variádico (`v0/bienvenida/components/estructura/comun/use-accion.ts:13`): la bienvenida
  se adapta al de `src/comun/` (Respuesta INT-1 · P3), sin cambiarlo.
- **Móvil a 375 px y teclado** (RF-34, diseño §13.1): valen para estas pantallas como para todo el paquete; no se prueban con vitest
  (jsdom no mide desborde): los miran el revisor de UI y las capturas del robot al pasar el PR a revisión (DF-038).

## 7. Preguntas abiertas
- P1 · ¿El resumen del paso Listo dice «Hiciste tu {jobNoun} inicial» cuando el trabajo ya estaba hecho (S1), texto que la respuesta
  RF-37 · P2 no nombró? · **Bloquea:** no (se aplica la regla de la misma respuesta) · **Se resuelve con:** `issue.md:32`; v0
  `asistente-bienvenida.tsx:108`.

## 8. Fuera de la Spec
- Estado «Omitido» distinto de «Hecho» en la tarjeta (v0 `lista-bienvenida.tsx:27,178`): la API de RF-31 no distingue la omisión
  (S3); haría falta un campo nuevo en RF-31.
- Volver a mostrar la tarjeta oculta o deshacer la omisión: RF-31 solo trae `skip` y `hide` (`01-spec-RF-31.md:250` de #22).
- Que el núcleo diga de antemano si el pack tiene muestras: la Respuesta RF-37 · P4 lo deja como está (tarjeta siempre y 404).
- Textos de los pasos por nicho desde `pack.branding` (diseño §11, «Cada nicho puede cambiar los textos»): la Spec no lo pide.
- La línea del SDK nuevo en `capabase_core/docs/CONTRATO-UI.md` (diseño §14): la Spec no la pide.
- Páginas de demostración de la v0 (`app/demo/**`) y su estado «Sin pasos» («No hay pasos para mostrar por ahora.»): el núcleo
  siempre devuelve los cuatro pasos.
