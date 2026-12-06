# Spec · tarea 27 · RF-37 · Bienvenida (asistente y lista de pasos)

Estado: LISTA

- **Interfaz:** APP (paquete `@capabase/estructura` + SDK de `capabase_core`) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27
- **Tanda:** bloque 3 «bienvenida» (solo RF-37; no base). Se construye después del bloque 1 (RF-34 paquete, RF-35 montaje)
  y del bloque 2 (RF-36 acceso). Sin «Respuestas» en el issue (`issue.md:20-21`, vacía).

## 1. Objetivo
El admin de una empresa que entra por primera vez ve un asistente a pantalla completa (`/bienvenida`) con cuatro pasos
(Empresa, Equipo, Primer trabajo, Listo); después, en el inicio de su nicho, una tarjeta plegable «Primeros pasos» con lo
que le falta, hasta completarla u ocultarla. Las pantallas salen de `capa_estructura_sass/v0/bienvenida/` sin lo simulado y
leen y escriben solo por el SDK del núcleo (`GET onboarding` y compañía, ya construidos en la tanda B).

## 2. Contexto (fuentes)
- Spec §1.9 · **RF-37** (mapa `docs/brain/spec-mapa.md` fila RF-37, def. línea 138 §1.9; sin ⚠): «Asistente a pantalla
  completa la primera vez que entra el admin y lista de pasos plegable en el inicio, según `v0/bienvenida`».
- Spec §1.9 · RF-34 (paquete, primitivas en `src/ui/` con variables CSS de tema, componentes por props y contenedores con el
  SDK, «se adapta, nunca se copia lo simulado», textos RN-06) y RF-35 (cada nicho re-exporta `/bienvenida` y pone
  `<ListaBienvenida/>` en su inicio): bloque 1 de esta tanda; esta spec usa lo que dejan y no lo rehace.
- Spec §1.8 · RF-31 (`GET onboarding` → pasos `empresa`, `equipo` omitible, `primer_trabajo`, `listo`; `POST onboarding/skip
  { paso }` solo `equipo`; `POST onboarding/hide`) y RF-32 (`POST onboarding/sample-job` crea el trabajo de muestra y devuelve su
  id; sin muestras, 404 «y la interfaz lleva a "Nuevo trabajo"»). Spec §1.1 · RN-06 (textos fijos, sin «!», sin modelos ni
  proveedores de IA).
- ADR-034 (pantallas comunes en `@capabase/estructura`, dibujadas en v0) · ADR-045 (texto sin rubro, `grep` en cero; la v0 es
  fuente visual y se adapta «nunca al revés») · ADR-002 (lo común va al núcleo, no a una app).
- Diseño de apoyo, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §11 (asistente la primera
  vez; después lista «hasta completarla u ocultarla»; con muestras, «Probar con un documento de muestra»; sin ellas, «Nuevo
  trabajo»), §13.1 (props y contenedores, «errores del núcleo tal como vienen», estado de carga en cada acción), §13.2 (ruta
  `/bienvenida`, sesión de usuario) y §2 (`src/bienvenida/`). Prompt de la v0: `capa_estructura_sass/04-prompts-v0.md:128-150`.
- Fuente visual (v0, se lee y se adapta): `capa_estructura_sass/v0/bienvenida/components/estructura/bienvenida/*.tsx`,
  `components/estructura/comun/*`, `lib/etiquetas.ts`; textos de los pasos en `lib/mock.ts:212-217` (títulos y descripciones;
  lo demás de `mock.ts` es simulado y no se usa); cableado de ejemplo en `app/demo/bienvenida/_demo.tsx` (toast «Ocultaste los
  primeros pasos», línea 102).
- Código medido (FA-48), sin hacer: no existe `capa_estructura_sass/src/` (Glob 06-12); ningún archivo de los nichos nombra
  «Primeros pasos», `onboarding` ni `bienvenida` (Grep en `capausuario_nicho_*/{app,components,lib}`). El SDK
  `capabase_core/src/client.ts` no tiene métodos de bienvenida (líneas 79-193). Las rutas sí existen:
  `capabase_core/src/api/handler.ts:242-252` (GET cualquier rol; `skip` y `hide` solo admin; `sample-job` con los permisos de
  `createJob`); cuerpo `{ pasos: [{ id, hecho, omitible }], oculta }` en `capabase_core/src/bienvenida/estado.ts:28-38`; 404
  «Este producto no tiene documentos de muestra» en `capabase_core/src/bienvenida/muestra.ts:19`. `PackInfo` no dice si el pack
  tiene muestras (`capabase_core/src/types.ts:265-269`, «No sale en `PackInfo`»). `User.lastLoginAt` lo escribe solo `login`
  (`capabase_core/src/engine/capabase.ts:402-404`); `register` no (`:365-387`). Invitar exige correo confirmado: 403 «Confirma
  tu correo para continuar» (`capabase_core/src/cuentas/verificacion.ts:15,22-24`, `engine/capabase.ts:520-526`). Inicio de
  cada nicho: `/dashboard` (genérico, `components/app/access-card.tsx:41`) y `/inicio` (jurídico, `app/(app)/inicio/page.tsx`);
  nuevo trabajo: `/nuevo` y `/operaciones/nueva`. `jobNoun.singular`: «documento» (genérico, `lib/pack.ts:14`) y «operación»
  (jurídico, `lib/pack.ts:305`).
- Pedido: sin adjuntos. `issue.md:16` (bloque 3 «bienvenida (RF-37)»), `issue.md:18` (Notas: se quita `lib/mock.ts` y los
  temporizadores, se conecta a `@capabase/core/client`; primitivas propias con variables de tema; cero términos de rubro).

## 3. Alcance
**SÍ**
- SDK (`capabase_core/src/client.ts`): cuatro métodos tipados, `api.onboarding()` (`GET /onboarding`),
  `api.skipOnboardingStep(paso)` (`POST /onboarding/skip` con `{ paso }`), `api.hideOnboarding()` (`POST /onboarding/hide`) y
  `api.createSampleJob()` (`POST /onboarding/sample-job` → `{ id }`); los errores salen como `ApiError` con el status y el mensaje
  del núcleo, como el resto del SDK.
- Componentes de presentación en `capa_estructura_sass/src/bienvenida/`, adaptados de la v0: indicador de pasos, marco de paso,
  pasos Empresa, Equipo, Primer trabajo y Listo, asistente y tarjeta de lista. Reciben datos y acciones por props, sin `fetch`,
  sin `lib/mock.ts`, sin temporizadores, y con los textos de la v0 (los títulos y descripciones de los pasos, de
  `lib/mock.ts:212-217`, en `textos.ts`).
- Contenedor de la página `/bienvenida` (`PaginaBienvenida`, props `hrefInicio` y `hrefNuevoTrabajo`): con sesión de admin
  carga sesión, pack y estado con el SDK y muestra el asistente; con otro rol vuelve a `hrefInicio`; mientras carga, un contenedor
  `aria-busy`; con error de carga, el mensaje del núcleo tal cual y «Reintentar».
- Paso Empresa: guarda el nombre con `api.updateSettings({ orgName })` tras validar vacío y largo (≤ 120), como la v0.
- Paso Equipo: hasta 3 filas (correo y rol); «Enviar invitaciones» llama `api.invite({ email, role })` por fila; si fallan solo
  algunas, cada fila fallida lleva su mensaje del núcleo y las demás quedan «Enviada»; si fallan todas, sale el mensaje del núcleo
  de la primera; «Lo haré después» llama `api.skipOnboardingStep("equipo")`.
- Paso Primer trabajo: tarjeta «Probar con un documento de muestra» (`api.createSampleJob()`; con 404 lleva a
  `hrefNuevoTrabajo`, RF-32) y enlace «Crear un {jobNoun} con tus archivos» a `hrefNuevoTrabajo`.
- Paso Listo: resumen de lo hecho en el asistente y «Ir al inicio» a `hrefInicio`.
- Contenedor de la tarjeta del inicio (`ListaBienvenida`, la pieza que nombra RF-35; prop `hrefNuevoTrabajo`): para un admin
  muestra «Primeros pasos» con `n de 3`, el estado de cada paso y su enlace (`/configuracion/empresa`, `/configuracion/equipo`,
  `hrefNuevoTrabajo`), plegable, con carga, error y «Reintentar»; con `oculta: true` o con otro rol no muestra nada (S3).
- Ocultar desde la tarjeta: menú «Ocultar» → diálogo de confirmación → `api.hideOnboarding()`; al terminar la tarjeta desaparece.
- «Primera vez» (S1): la tarjeta del inicio abre `/bienvenida` una sola vez por persona y navegador cuando el admin nunca entró con
  contraseña (`lastLoginAt` ausente), la lista no está oculta y `listo` no está hecho; la marca queda en `localStorage`.
- Feedback de cada acción: botón deshabilitado con su gerundio de la v0 («Guardando…», «Enviando…», «Omitiendo…», «Preparando la
  muestra…», «Ocultando…», «Reintentando…») y error tal cual junto al formulario.
- `capa_estructura_sass/src/bienvenida/` sin términos de rubro, sin «¡», sin nombres de modelos ni proveedores de IA, sin colores
  fijos y sin lo simulado de la v0.

**NO**
- Montar `/bienvenida` y `<ListaBienvenida/>` en los nichos (`capausuario_nicho_*/app/**`), el `matcher`, `transpilePackages` y
  `scripts/nuevo-nicho.mjs` (→ #27 RF-35 · Spec §1.9, bloque 1 de esta tanda: la Spec se lo da a RF-35 con esas palabras; su
  `01-spec-RF-35.md` aún no existe al escribir esta, ver P5).
- `package.json`, `tsconfig`, la configuración de pruebas del paquete y las primitivas que ya dejó el bloque 1 (→ #27 RF-34 ·
  Spec §1.9). Las filas `src/ui/*` y `src/comun/*` de §4 se crean solo si el bloque 1 no las dejó; si existen, no se tocan.
- La navegación de «Crear cuenta» y «Entrar» al terminar (#27 RF-36 · Spec §1.9): esta spec no la cambia; supone que llegan al
  inicio del nicho (S2).
- Cambiar las rutas o el cuerpo de `onboarding` en el núcleo (`capabase_core/src/api/**`, `src/bienvenida/**`): son de RF-31 y
  RF-32 (#22, cerrada). Ni un campo nuevo «primera vez», «omitido» ni «tiene muestras».
- Las páginas de configuración `/configuracion/empresa` y `/configuracion/equipo` a las que enlaza la tarjeta (#27 RF-38).
- La línea del SDK nuevo en `capabase_core/docs/CONTRATO-UI.md` (§8).
- Textos de los pasos por nicho desde `pack.branding` (§8). Copiar `app/demo/**`, `lib/mock.ts`, `lib/formato.ts` ni
  `app/globals.css` de la v0.
- Refactorizar `client.ts` o los demás métodos del SDK.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/client.ts` | modificar | `onboarding`, `skipOnboardingStep`, `hideOnboarding`, `createSampleJob` (tipos con `import type` desde `./bienvenida/estado`) |
| `capabase_core/test/client-bienvenida.test.ts` | crear | C1–C3 (con `fetch` simulado) |
| `capa_estructura_sass/src/bienvenida/textos.ts` | crear | títulos y descripciones de los 4 pasos (v0 `lib/mock.ts:212-217`) y la unión con el estado del núcleo |
| `capa_estructura_sass/src/bienvenida/errores.ts` | crear | `ErrorInvitacionParcial` (v0 `errores.ts`) |
| `capa_estructura_sass/src/bienvenida/primera-vez.ts` | crear | clave de `localStorage` y la regla de S1 |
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
| `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` | crear | C4–C17 |
| `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` | crear | C18–C27 |
| `capa_estructura_sass/src/comun/boton-accion.tsx` | crear | solo si el bloque 1 no lo dejó (v0 `comun/boton-accion.tsx`) |
| `capa_estructura_sass/src/comun/mensaje-error.tsx` | crear | solo si falta (v0 `comun/mensaje-error.tsx`) |
| `capa_estructura_sass/src/comun/use-accion.ts` | crear | solo si falta (v0 `comun/use-accion.ts`) |
| `capa_estructura_sass/src/comun/etiquetas-rol.ts` | crear | solo si falta (v0 `lib/etiquetas.ts`) |
| `capa_estructura_sass/src/ui/button.tsx` | crear | solo si falta |
| `capa_estructura_sass/src/ui/input.tsx` | crear | solo si falta |
| `capa_estructura_sass/src/ui/label.tsx` | crear | solo si falta |
| `capa_estructura_sass/src/ui/select.tsx` | crear | solo si falta |
| `capa_estructura_sass/src/ui/progress.tsx` | crear | solo si falta |
| `capa_estructura_sass/src/ui/skeleton.tsx` | crear | solo si falta |
| `capa_estructura_sass/src/ui/dropdown-menu.tsx` | crear | solo si falta |
| `capa_estructura_sass/src/ui/alert-dialog.tsx` | crear | solo si falta |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/27/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos inventados en todas las pruebas: producto «Generador de Prueba», empresa «Empresa Prueba», persona
`usr_1` admin, `jobNoun` «documento», `hrefInicio` `/inicio-prueba`, `hrefNuevoTrabajo` `/nuevo-prueba`. En las pruebas del
paquete, `api` de `@capabase/core/client` (con `ApiError` real), `next/navigation` (`useRouter` con `push` y `replace`) y `sonner`
(`toast`) van simulados, y `localStorage` empieza vacío. «Estado» = cuerpo de `api.onboarding()` `{ pasos: [{ id, hecho, omitible }], oculta }`.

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
  `jobNoun.singular` «documento», y un estado con los cuatro pasos en `hecho: false` · Cuando se monta `PaginaBienvenida` · Entonces
  se ve «Generador de Prueba», el indicador con «Empresa», «Equipo», «Primer documento» y «Listo», el título (h1) «Confirma tu
  empresa», «Revisa el nombre con el que vas a trabajar.», el campo «Nombre de la empresa» con el valor «Empresa Prueba» y «Así verá
  tu equipo el nombre de la empresa.», y `localStorage` guarda la clave `capabase:bienvenida-vista:usr_1`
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
- **C15** · Dado el paso Primer trabajo · Cuando se pulsa «Probar con un documento de muestra» · Entonces se llama
  `api.createSampleJob()`; mientras está pendiente la tarjeta dice «Preparando la muestra…» y está deshabilitada; al resolver con
  `{ id: "job_1" }` aparece el h1 «Todo listo» con «Probaste con un documento de muestra». En ese paso también se ven el enlace «Crear
  un documento con tus archivos» con `href` `/nuevo-prueba` y «Revisas todo antes de usarlo: nada sale sin tu aprobación.»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C15 · trabajo de muestra»
- **C16** · Dado el paso Primer trabajo y `api.createSampleJob` que rechaza con `ApiError(404, "Este producto no tiene documentos de
  muestra")` · Cuando se pulsa «Probar con un documento de muestra» · Entonces se llama `router.push("/nuevo-prueba")` y no aparece
  ningún `role="alert"`. Con `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")`, en cambio, se
  ve ese mensaje, `router.push` no se llama y sigue el h1 «Haz una primera prueba»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C16 · sin muestras lleva a nuevo trabajo»
- **C17** · Dado el asistente de C4 · Cuando se guarda «Empresa Nueva», se pulsa «Lo haré después» y en Primer trabajo se pulsa
  «Continuar» · Entonces el h1 es «Todo listo» con «Esto es lo que dejaste configurado.», el resumen trae «Empresa confirmada: Empresa
  Nueva», «Dejaste la invitación del equipo para después.» y «Tu primer documento quedó pendiente.», y el enlace «Ir al inicio» tiene
  `href` `/inicio-prueba`
  · **Verifica:** `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C17 · resumen del paso Listo»

Tarjeta del inicio (`ListaBienvenida`)
- **C18** · Dado `usr_1` admin con `lastLoginAt` `2026-12-01T10:00:00Z` y el estado `empresa` hecho, `equipo` y `primer_trabajo` sin
  hacer, `oculta: false` · Cuando se monta `ListaBienvenida` · Entonces se ve el h2 «Primeros pasos», «1 de 3», «Confirma tu
  empresa» con «Hecho» y sin enlace, «Invita a tu equipo» con «Pendiente» y el enlace «Invitar personas» a `/configuracion/equipo`,
  y «Haz una primera prueba» con «Pendiente» y el enlace «Crear un documento» a `/nuevo-prueba`
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C18 · pasos y enlaces»
- **C19** · Dado el estado de C18 con `empresa` sin hacer · Cuando se monta `ListaBienvenida` · Entonces «Confirma tu empresa» trae
  el enlace «Revisar datos» a `/configuracion/empresa` y se ve «0 de 3»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C19 · enlace del paso empresa»
- **C20** · Dado el estado con `oculta: true` (admin), y aparte una persona de rol `lector` con `oculta: false` · Cuando se monta
  `ListaBienvenida` en cada caso · Entonces en los dos no aparece «Primeros pasos» y `router.replace` no se llama
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C20 · oculta u otro rol: no se muestra»
- **C21** · Dado `api.onboarding()` primero pendiente y después rechazado con `ApiError(0, "No hay conexión con el servidor. Revisa tu
  conexión e inténtalo de nuevo.")` · Cuando se monta `ListaBienvenida` · Entonces mientras está pendiente hay una sección con
  `aria-busy="true"` y el título «Primeros pasos: cargando»; tras el rechazo se ven ese mensaje y «Reintentar»; al pulsarlo con la
  llamada pendiente el botón dice «Reintentando…» y está deshabilitado, y al resolver con el estado de C18 aparece «1 de 3»
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C21 · carga, error y reintento»
- **C22** · Dado la tarjeta de C18 abierta · Cuando se pulsa el botón «Plegar primeros pasos» · Entonces «Invita a tu equipo» deja de
  estar visible, el botón pasa a llamarse «Desplegar primeros pasos» con `aria-expanded="false"`, y «Primeros pasos» y «1 de 3»
  siguen visibles
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C22 · plegar y desplegar»
- **C23** · Dado la tarjeta de C18 · Cuando se abre «Opciones de primeros pasos», se elige «Ocultar» y en el diálogo se pulsa «Ocultar» ·
  Entonces el diálogo se titula «Ocultar primeros pasos» y dice «Aún te quedan 2 pasos. La tarjeta dejará de aparecer en el inicio y
  tendrás que completarlos por tu cuenta.»; se llama `api.hideOnboarding()`; mientras está pendiente el botón dice «Ocultando…» y
  está deshabilitado, igual que «Cancelar»; al resolver desaparece «Primeros pasos» y se llama `toast("Ocultaste los primeros pasos")`
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C23 · ocultar con confirmación»
- **C24** · Dado el diálogo de C23 y `api.hideOnboarding` que rechaza con `ApiError(403, "Tu rol no permite esta acción")` · Cuando se
  pulsa «Ocultar» · Entonces el diálogo sigue abierto con «Tu rol no permite esta acción», el botón vuelve a «Ocultar» habilitado y
  la tarjeta sigue en pantalla
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C24 · error al ocultar»
- **C25** · Dado el estado con `empresa`, `equipo` y `primer_trabajo` hechos y `oculta: false` · Cuando se monta `ListaBienvenida` ·
  Entonces se ven «Todo listo» (dos veces: junto al título y en el cuerpo), «Completaste los primeros pasos en Generador de Prueba. Ya
  puedes ocultar esta tarjeta.» y un botón «Ocultar» que llama `api.hideOnboarding()`
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C25 · todo listo»
- **C26** · Dado `usr_1` admin sin `lastLoginAt`, el estado de C18 (`oculta: false`, `listo` sin hacer) y `localStorage` vacío · Cuando
  se monta `ListaBienvenida` · Entonces `localStorage.getItem("capabase:bienvenida-vista:usr_1")` es `"1"` y se llama
  `router.replace("/bienvenida")` una vez
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C26 · primera vez abre el asistente»
- **C27** · Dado el caso de C26 cambiando una sola cosa por vez: (a) la clave `capabase:bienvenida-vista:usr_1` ya guardada,
  (b) `lastLoginAt` `2026-12-01T10:00:00Z`, (c) el paso `listo` hecho · Cuando se monta `ListaBienvenida` · Entonces en los tres casos
  `router.replace` no se llama
  · **Verifica:** `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C27 · sin primera vez no redirige»

Textos y simulado (comandos; no son de vitest porque miran el código, no el comportamiento)
- **C28** · Dado el paquete construido · Cuando se corre
  `grep -rniE --exclude-dir=.fabrica "jur[ií]dic|notar[ií]|escritura|abogad|compraventa|inmobiliari|m[eé]dic[oa]s?\b|paciente|cl[ií]nic|¡|openai|anthropic|claude|gpt|gemini|mistral" capa_estructura_sass/src/bienvenida`
  · Entonces la salida está vacía (código de salida 1). Un patrón más amplio sobre `capa_estructura_sass/v0/bienvenida/components`
  dio 0 coincidencias (medido con Grep el 06-12)
  · **Verifica:** el comando exacto y su salida vacía
- **C29** · Dado el paquete construido · Cuando se corre
  `grep -rnE --exclude-dir=.fabrica --exclude='*.test.*' "mock|simularRetardo|retardoDemo|setTimeout|#[0-9a-fA-F]{3,8}\b|\b(bg|text|border|ring|fill|stroke)-(red|blue|green|gray|slate|zinc|neutral|stone|amber|yellow|orange|lime|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose|white|black)\b" capa_estructura_sass/src/bienvenida`
  · Entonces la salida está vacía (código de salida 1): ni datos ni retardos simulados ni colores fijos fuera de las pruebas. Las dos
  mitades del patrón sobre `capa_estructura_sass/v0/bienvenida/components` dieron 0 coincidencias (medido con Grep el 06-12)
  · **Verifica:** el comando exacto y su salida vacía

Las pruebas del paquete corren con `pnpm --filter @capabase/estructura test` y las del SDK con `pnpm --filter @capabase/core test`
(S5). La prueba del nicho jurídico sigue en verde (skill `reglas-proyecto`, revisor-codigo).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la interfaz escribe solo a través de la API del núcleo, por acción de una persona: nombre de la empresa
  (`PATCH settings`), invitaciones con correo real (`POST team`), omisión y ocultado (`POST onboarding/skip` y `hide`, que no se
  deshacen: RF-31 no trae ruta para volver a mostrar) y el trabajo de muestra (`POST onboarding/sample-job`, crea un trabajo y
  consume cupo). En las pruebas todo va simulado: ni base ni correo reales. Ninguna escritura al orquestador.
- **Riesgo de seguridad:** ninguna ruta nueva en el servidor; los permisos los sigue exigiendo el núcleo (`handler.ts:242-252`,
  `engine/capabase.ts:520-526`, `:580-581`). Esconder la tarjeta a otros roles es solo presentación. La clave de `localStorage`
  guarda el id de la persona y `"1"`, sin datos personales.
- **Nivel esperado del bloque: medio.** Por rutas sería bajo (`capabase_core/src/client.ts` no está en `riesgo.reglas_proyecto` y
  los `.tsx` del paquete no están en la tabla alta), pero las ~1 000 líneas de código adaptadas de la v0 superan
  `frenos.limite_lineas_riesgo` (400). Lo subiría a alto tocar `capabase_core/src/api/**`, `src/engine/**`, cualquier `package.json`
  o `next.config.*` (fuera de §4). La tanda entera sale alta por RF-35 (`next.config.ts`, `middleware.ts`, `package.json`).
- **S1** · «La primera vez que entra el admin» = un admin que nunca entró con contraseña (`lastLoginAt` ausente: solo lo escribe
  `login`, `engine/capabase.ts:402-404`; `register` y aceptar una invitación no), con la lista no oculta y `listo` sin hacer; se
  abre una sola vez por persona y navegador (marca en `localStorage`, para no volver al asistente al pulsar «Ir al inicio»). Fuente:
  Spec RF-37 y diseño §11; la API de RF-31 no trae un campo para esto (`01-spec-RF-31.md:254` de #22, «Fuera de la Spec»). Ver P1.
- **S2** · Tras «Crear cuenta» y «Entrar» la persona llega al inicio del nicho, donde RF-35 monta `<ListaBienvenida/>`: hoy la tarjeta
  de acceso empuja a `/dashboard` (`capausuario_nicho_generico/components/app/access-card.tsx:41`). Si RF-36 lleva a otra ruta, la
  «primera vez» se pierde: lo cruza INT-1.
- **S3** · La tarjeta del inicio solo se muestra al admin: sus acciones de empresa y equipo y el «Ocultar» (que oculta para toda la
  empresa) son solo de admin (`handler.ts:241-250`, `engine/capabase.ts:522,581`) y el diseño §11 la pone tras el asistente del admin.
  La Spec no nombra roles para la lista. Ver P3.
- **S4** · La tarjeta «Probar con un documento de muestra» se muestra siempre: `PackInfo` no dice si hay muestras (`types.ts:265-269`)
  y la Spec RF-32 resuelve el caso sin muestras con el 404 que lleva a «Nuevo trabajo» (C16). Ver P4.
- **S5** · El bloque 1 (RF-34) deja `capa_estructura_sass/package.json` con el script `test` (vitest con entorno de navegador y
  Testing Library), la entrada del paquete a `src/bienvenida/index.ts` y las primitivas de `src/ui/`. Si falta la configuración de
  pruebas, este bloque no puede crearla (no está en §4): es un pendiente del bloque 1. Ver P6.
- **S6** · Un `equipo` omitido llega del núcleo como `hecho: true` (`bienvenida/estado.ts:75`), así que la tarjeta lo muestra «Hecho»:
  el estado «Omitido» de la v0 (`lista-bienvenida.tsx:47`, demo «a medias») no tiene dato de dónde salir y no se usa (§8).
- **S7** · `primer_trabajo.omitible` es `false` en el núcleo y `true` en la v0 (`lib/mock.ts:215`): manda el núcleo (RF-31). El
  asistente no lo usa: en Primer trabajo «Continuar» siempre avanza, como en la v0.
- **S8** · El asistente empieza siempre en el paso Empresa (valor por omisión de `pasoInicial` en la v0,
  `asistente-bienvenida.tsx:47`), aunque algún paso ya esté hecho; el resumen de Listo toma `hecho` del estado inicial.
- **Móvil a 375 px y teclado** (RF-34, diseño §13.1): valen para estas pantallas como para todo el paquete; no se prueban con vitest
  (jsdom no mide desborde): los miran el revisor de UI y las capturas del robot al pasar el PR a revisión (DF-038).

## 7. Preguntas abiertas
- P1 · ¿«La primera vez que entra el admin» es el admin que nunca entró con contraseña, una sola vez por navegador (S1), o solo la
  sesión que abre «Crear cuenta» (y entonces RF-36 redirige a `/bienvenida`)? · **Bloquea:** no · **Se resuelve con:** Spec RF-37 y
  diseño §11 (no lo precisan); `01-spec-RF-31.md:254` de #22.
- P2 · Con un `jobNoun` femenino (jurídico: «operación», `capausuario_nicho_juridico/lib/pack.ts:305`) los textos de la v0 salen
  «Primer operación», «Crear un operación» y «Tu primer operación quedó pendiente.»: ¿se dejan literales como la v0 (supuesto de esta
  spec) o se reescriben sin artículo ni adjetivo? · **Bloquea:** no · **Se resuelve con:** v0 `asistente-bienvenida.tsx:84,108-109`,
  `lista-bienvenida.tsx:52`, `paso-primer-trabajo.tsx:82`; RN-06.
- P3 · ¿La tarjeta «Primeros pasos» la ven solo los admin (S3) o todas las personas de la empresa? · **Bloquea:** no ·
  **Se resuelve con:** Spec RF-37 (no nombra roles); `handler.ts:241` («cualquier rol lee»).
- P4 · ¿La tarjeta del trabajo de muestra se muestra siempre y el 404 lleva a «Nuevo trabajo» (S4, RF-32), o el núcleo debe decir de
  antemano si el pack tiene muestras (cambio a RF-32, otro pedido)? · **Bloquea:** no · **Se resuelve con:** Spec RF-32;
  `types.ts:265-269`; diseño §11.
- P5 · Contrato con el montaje de RF-35 (bloque 1): ¿el nicho monta `PaginaBienvenida` y `ListaBienvenida` desde
  `@capabase/estructura` pasándoles `hrefInicio` y `hrefNuevoTrabajo`, como supone esta spec? Si `01-spec-RF-35.md` elige otros
  nombres o una configuración común del paquete, se alinea en INT-1 · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-35.md` y
  `01-spec-INT-1.md` de esta tanda.
- P6 · ¿El bloque 1 (RF-34) deja la configuración de pruebas del paquete (vitest, entorno de navegador, Testing Library) que piden C4–C27
  (S5)? · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-34.md` de esta tanda.

## 8. Fuera de la Spec
- Estado «Omitido» distinto de «Hecho» en la tarjeta (v0 `lista-bienvenida.tsx:27,178`): la API de RF-31 no distingue la omisión
  (S6); haría falta un campo nuevo en RF-31.
- Volver a mostrar la tarjeta oculta o deshacer la omisión: RF-31 solo trae `skip` y `hide` (`01-spec-RF-31.md:250` de #22).
- Textos de los pasos por nicho desde `pack.branding` (diseño §11, «Cada nicho puede cambiar los textos»): la Spec no lo pide.
- La línea del SDK nuevo en `capabase_core/docs/CONTRATO-UI.md` (diseño §14): la Spec no la pide.
- Páginas de demostración de la v0 (`app/demo/**`) y su estado «Sin pasos» («No hay pasos para mostrar por ahora.»): el núcleo
  siempre devuelve los cuatro pasos.
