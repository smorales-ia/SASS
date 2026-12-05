# Spec · tarea 22 · RF-31 · Estado de bienvenida

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 5 «bienvenida» (RF-31, RF-32, RF-33; no base) · esta spec cubre solo RF-31.

## 1. Objetivo
Cada persona de una empresa puede leer por `GET onboarding` en qué va la bienvenida de su empresa: los pasos `empresa`,
`equipo`, `primer_trabajo` y `listo`, calculados de los datos que ya existen (nombre, invitaciones o personas, trabajos
generados). Un admin puede omitir el paso `equipo` (`POST onboarding/skip`) y ocultar la lista (`POST onboarding/hide`).
Es la base que leerán el asistente y la lista de pasos de las pantallas comunes (RF-37) y la secuencia de correos (RF-33).

## 2. Contexto (fuentes)
- Spec §1.8 · **RF-31** (leída por el mapa: `docs/brain/spec-mapa.md` fila RF-31, def. línea 127 §1.8; sin ⚠).
- Spec §1.8 · RF-32 (trabajo de muestra) y RF-33 (correo `bienvenida_recordatorio`, «día 3 sin trabajo generado»): mismo
  bloque 5; solo para trazar el NO y P2.
- Spec §1.4 · RF-13 (línea 68): con la cuenta `suspendida` responden 402 las mutaciones de «trabajos, mantenedores, plantillas
  y equipo»; la bienvenida no está en esa lista (regla única en `capabase_core/src/plataforma/solo-lectura.ts:2-6`).
- Spec §1.9 · RF-35 (línea 136: `<ListaBienvenida/>` en el inicio de cada nicho) y RF-37 (línea 138: «Asistente a pantalla
  completa la primera vez que entra el admin y lista de pasos plegable en el inicio»): pantallas fuera de esta tanda; fuente de S5.
- Spec §1.1 · RN-01 (aislamiento) · RN-06 (textos sobrios) · RF-03 (toda ruta con sesión de empresa lleva su caso en
  `capabase_core/test/aislamiento/casos-*.ts`, que se descubren solos: `capabase_core/test/aislamiento.test.ts:152-162`;
  `rutasSinCaso` en `:35-39`; la foto de A incluye su registro de `orgs`, `:333`).
- ADR-034 (capa estructural propia) · ADR-002 (núcleo y packs: el cambio va al núcleo) · CLAUDE.md «Reglas de oro».
- Diseño de apoyo, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §11 (líneas 444-458:
  «Estado por empresa, calculado de los datos (no hay que marcar nada a mano)», pasos 1-4, lista «hasta completarla u
  ocultarla»), §2 (línea 65: módulo `bienvenida/`), §14 (línea 564: las rutas). Tipo de la v0:
  `capa_estructura_sass/v0/bienvenida/lib/tipos-estructura.ts:14` (`PasoBienvenida { id, titulo, descripcion, hecho, omitible }`).
- Código medido (FA-48): no existe ninguna ruta `onboarding` (`capabase_core/src/api/rutas.ts:23-122`) ni el directorio
  `capabase_core/src/bienvenida/`. El registro crea la empresa con `input.orgName.trim() || "Mi organización"`
  (`capabase_core/src/engine/capabase.ts:321`) y `PATCH settings` nunca deja el nombre vacío (`:484`). Un trabajo suma sus
  documentos en `outputs` solo al generar (`:1176-1181`) y vuelve de `generada` a `pendiente_revision` al corregir datos
  (`:1070`) sin perder `outputs`. Las invitaciones viven en la colección global `tokens`, que solo abre
  `capabase_core/src/auth/tokens.ts` (`:2-4`; `countTokens` en `:165-169` cuenta en cualquier estado). El rol se exige con
  `requireRole` (`capabase.ts:378-380`, 403 «Tu rol no permite esta acción»); una sesión de soporte recibe 403 en toda ruta
  que no es GET (`capabase_core/src/api/handler.ts:388`); el handler ya llama a un módulo con `app.store` (`GET plans`, `:145`).
- Pedido: el issue no trae adjuntos. `issue.md:14` (Requisitos), `issue.md:15` (bloque 5 «bienvenida (RF-31–33)») y
  `issue.md:16` (Notas: «Módulos nuevos en capabase_core/src/{cobro,tareas,bienvenida}/», «Solo backend»).

## 3. Alcance
**SÍ**
- `GET onboarding` (con sesión de empresa, cualquier rol: S5) responde 200 con
  `{ pasos: [{ id, hecho, omitible }…], oculta }`: cuatro pasos en este orden `empresa`, `equipo`, `primer_trabajo`, `listo`;
  `omitible` es `true` solo en `equipo`; `oculta` es booleano (S6).
- `empresa.hecho` = el nombre de la empresa, sin espacios a los lados, no está vacío y no es «Mi organización» (el nombre que
  el núcleo pone cuando el registro llega sin nombre; S1).
- `equipo.hecho` = la empresa tiene más de una persona en `users`, o al menos una invitación creada para ella en cualquier
  estado (vigente, aceptada, anulada o vencida), o el paso fue omitido (S3). Las invitaciones se cuentan con las funciones de
  `capabase_core/src/auth/tokens.ts`, sin abrir la colección `tokens` desde otro módulo.
- `primer_trabajo.hecho` = al menos un trabajo de la empresa tiene uno o más documentos en `outputs` (S2).
- `listo.hecho` = los otros tres pasos están hechos (S4).
- `POST onboarding/skip { paso }` (solo `admin`): con `paso: "equipo"` marca el paso como omitido para la empresa y responde
  200 con el mismo cuerpo que `GET onboarding`; repetirlo responde igual. Cualquier otro valor de `paso` (otro paso, un texto
  desconocido, ausente o no texto) responde 400 «Este paso no se puede omitir» (S7) y no escribe nada.
- `POST onboarding/hide` (solo `admin`): marca la lista como oculta para la empresa y responde 200 con el mismo cuerpo que
  `GET onboarding` (`oculta: true`); repetirlo responde igual. Ocultar no cambia ningún `hecho`.
- Lo omitido y lo oculto son de la empresa (diseño §11 «Estado por empresa»): se guardan en el registro de `orgs` de la
  empresa de la sesión, campo `bienvenida` = `{ equipoOmitido?: true, oculta?: true }` (S8), y toda persona de la empresa los
  ve en su `GET onboarding`.
- Un rol distinto de `admin` (editor, lector) recibe 403 «Tu rol no permite esta acción» en las dos rutas POST sin escribir
  nada; sin sesión, las tres rutas responden 401 «Tu sesión terminó. Vuelve a entrar.».
- Con la cuenta `suspendida`, las tres rutas responden igual que con la cuenta activa (RF-13 no las incluye): no llaman a
  `exigirCuentaActiva`.
- El texto «Mi organización» queda en una sola constante exportada de `capabase_core/src/bienvenida/estado.ts`, que el
  registro (`capabase.ts:321`) importa en vez de repetir el literal.
- `Org` en `capabase_core/src/types.ts` suma `bienvenida?: { equipoOmitido?: boolean; oculta?: boolean }`.
- Casos de `GET onboarding`, `POST onboarding/skip` y `POST onboarding/hide` en la matriz de aislamiento de RF-03
  (`capabase_core/test/aislamiento/casos-bienvenida.ts`).

**NO**
- `POST onboarding/sample-job`, las `muestras` del pack y el 404 sin muestras (→ #22 RF-32 · Spec §1.8, mismo bloque 5; su
  spec aún no está escrita y el issue lo pide con palabras en `issue.md:14` y `issue.md:15`).
- Emitir `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar` y `prueba_terminada` y las tareas `bienvenida` y
  `prueba` (→ #22 RF-33 · Spec §1.8 y RF-28 · Spec §1.7, bloques 5 y 4; sin spec aún, pedidas en `issue.md:14` y `issue.md:15`).
  Ver P2: RF-33 debería usar la misma regla de «trabajo generado» que `primer_trabajo`.
- Pantallas: asistente y lista de pasos (Spec §1.9 RF-37) y su montaje en los nichos (RF-35): no pedidas en `issue.md:14`; el
  issue pide «Solo backend» (`issue.md:16`).
- Textos de los pasos (`titulo`, `descripcion` de la v0) y su cambio por nicho desde `pack.branding` (diseño §11, línea 458):
  la Spec RF-31 no los pide en la API (ver §8).
- Una ruta para volver a mostrar la lista o deshacer la omisión, y una fila de bitácora al omitir u ocultar (ver §8).
- Métodos del SDK `capabase_core/src/client.ts` y su línea en `capabase_core/docs/CONTRATO-UI.md` (ver §8), como en RF-19.
- Cambiar cómo se registran, aceptan o anulan las invitaciones, el cálculo de `GET stats`, la sesión que entrega `GET auth/me`
  o `GET settings`, editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), pruebas existentes o de
  bloques cerrados, dependencias nuevas o refactor vecino de `capabase.ts` más allá de importar la constante.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/bienvenida/estado.ts` | crear | cálculo de los cuatro pasos, omitir `equipo`, ocultar, la constante del nombre por omisión «Mi organización» y el 400 «Este paso no se puede omitir»; lee `orgs`, `users`, `jobs` (por `paraEmpresa`) e invitaciones por `auth/tokens.ts` |
| `capabase_core/src/api/handler.ts` | modificar | acciones `GET onboarding`, `POST onboarding/skip` y `POST onboarding/hide` que llaman al módulo con `app.store`; las POST exigen `app.requireRole(s, "admin")` |
| `capabase_core/src/api/rutas.ts` | modificar | tres entradas `emp("GET", "onboarding")`, `emp("POST", "onboarding/skip")`, `emp("POST", "onboarding/hide")` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo `createAccount` (línea 321): usa la constante importada de `bienvenida/estado.ts` en vez del literal |
| `capabase_core/src/types.ts` | modificar | `Org.bienvenida?: { equipoOmitido?: boolean; oculta?: boolean }` |
| `capabase_core/test/bienvenida.test.ts` | crear | pruebas de C1…C13 y C15 |
| `capabase_core/test/aislamiento/casos-bienvenida.ts` | crear | casos de la matriz para las tres rutas (C14) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/22/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (datos inventados; `MemoryStore`; las llamadas pasan por `createHandlers`; ningún correo real: el correo es el
adaptador `consola` o un doble de `Correo.enviar`). «El cuerpo de C1» =
`{ pasos: [{ id: "empresa", hecho: true, omitible: false }, { id: "equipo", hecho: false, omitible: true }, { id: "primer_trabajo", hecho: false, omitible: false }, { id: "listo", hecho: false, omitible: false }], oculta: false }`.
«Un trabajo generado» = un registro de `jobs` de la empresa con `status: "generada"` y un elemento en `outputs`.
- **C1** · Dado una empresa registrada con `POST auth/register { orgName: "Empresa Prueba", name: "Ana", email:
  "ana@prueba.test", password: "secreta123" }`, sin invitaciones, sin otras personas y sin trabajos · Cuando Ana llama
  `GET onboarding` · Entonces responde 200 con exactamente el cuerpo de C1 · **Supuesto:** S6
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C1 · empresa nueva: solo el paso empresa está hecho»
- **C2** · Dado una empresa registrada con `orgName: "   "` (queda «Mi organización») · Cuando su admin llama `GET onboarding`,
  luego `PATCH settings { orgName: "Empresa Prueba" }` y otra vez `GET onboarding` · Entonces el primer GET trae
  `empresa.hecho: false` y el segundo `empresa.hecho: true` · **Supuesto:** S1
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C2 · el nombre por omisión no cuenta como definido»
- **C3** · Dado la empresa de C1 con la admin con el correo verificado · Cuando la admin llama `POST team { email:
  "persona@prueba.test", role: "lector" }` (201), luego `GET onboarding`, luego `DELETE team/invitations/:id` con el `id` de esa
  invitación y otra vez `GET onboarding` · Entonces los dos GET traen `equipo.hecho: true` y `listo.hecho: false`
  · **Supuesto:** S3
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C3 · una invitación, aunque se anule, completa el paso equipo»
- **C4** · Dado la empresa de C1 sin invitaciones y con una segunda persona `editor` insertada en `users` con su `orgId` ·
  Cuando la admin llama `GET onboarding` · Entonces `equipo.hecho` es `true` · **Supuesto:** S3
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C4 · otra persona en la empresa completa el paso equipo»
- **C5** · Dado la empresa de C1 y, uno a la vez, un único trabajo suyo en `jobs` con: (a) `status: "borrador"` y `outputs: []`;
  (b) `status: "error_generacion"` y `outputs: []`; (c) `status: "generada"` y un elemento en `outputs`; (d)
  `status: "pendiente_revision"` y un elemento en `outputs` · Cuando la admin llama `GET onboarding` en cada caso · Entonces
  `primer_trabajo.hecho` es `false` en (a) y (b) y `true` en (c) y (d) · **Supuesto:** S2
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C5 · un trabajo con documentos generados completa el primer trabajo»
- **C6** · Dado dos empresas registradas como en C1, cada una con un trabajo generado: la primera con una invitación vigente y
  la segunda sin invitaciones y con `POST onboarding/skip { paso: "equipo" }` hecho por su admin · Cuando cada admin llama
  `GET onboarding` · Entonces en las dos respuestas los cuatro pasos traen `hecho: true` · **Supuesto:** S4
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C6 · listo cuando los otros tres pasos están hechos»
- **C7** · Dado la empresa de C1 · Cuando la admin llama `POST onboarding/skip { paso: "equipo" }` dos veces y luego
  `GET onboarding` · Entonces las dos respuestas POST son 200 con cuerpos iguales entre sí y al del GET, con `equipo.hecho:
  true` y `oculta: false`; el registro de `orgs` de la empresa tiene `bienvenida` = `{ equipoOmitido: true }` · **Supuesto:** S8
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C7 · el admin omite el paso equipo»
- **C8** · Dado la empresa de C1 · Cuando la admin llama `POST onboarding/skip` con cada uno de estos cuerpos:
  `{ paso: "empresa" }`, `{ paso: "primer_trabajo" }`, `{ paso: "listo" }`, `{ paso: "otro" }`, `{ paso: 1 }` y `{}` · Entonces
  las seis respuestas son 400 con `error` = «Este paso no se puede omitir» y el registro de `orgs` de la empresa no tiene el
  campo `bienvenida` · **Supuesto:** S7
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C8 · solo el paso equipo se puede omitir»
- **C9** · Dado la empresa de C1 con una persona `editor` de la misma empresa con sesión · Cuando la admin llama
  `POST onboarding/hide` dos veces y luego la editora llama `GET onboarding` · Entonces las dos respuestas POST son 200 con
  `oculta: true` y los cuatro `hecho` iguales a los del cuerpo de C1; el GET de la editora trae `oculta: true`; el registro de
  `orgs` tiene `bienvenida` = `{ oculta: true }` · **Supuesto:** S8
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C9 · el admin oculta la lista para toda la empresa»
- **C10** · Dado la empresa de C1 y dos personas más de la misma empresa con sesión, una `editor` y una `lector` · Cuando cada
  una llama `GET onboarding`, `POST onboarding/skip { paso: "equipo" }` y `POST onboarding/hide` · Entonces los dos GET
  responden 200 con el mismo cuerpo que recibe la admin; las cuatro POST responden 403 con `error` = «Tu rol no permite esta
  acción» y el registro de `orgs` de la empresa no tiene el campo `bienvenida` · **Supuesto:** S5
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C10 · cualquier rol lee y solo el admin omite u oculta»
- **C11** · Dado ninguna cookie de sesión · Cuando se llama `GET onboarding`, `POST onboarding/skip { paso: "equipo" }` y
  `POST onboarding/hide` · Entonces las tres responden 401 con `error` = «Tu sesión terminó. Vuelve a entrar.»
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C11 · sin sesión responde 401»
- **C12** · Dado la empresa de C1 con su suscripción fijada en `estado: "suspendida"`, `suspendidaPor: "impago"` · Cuando la
  admin llama `GET onboarding`, `POST onboarding/skip { paso: "equipo" }` y `POST onboarding/hide` · Entonces las tres
  responden 200 (ninguna 402 `cuenta_suspendida`) y la última trae `equipo.hecho: true` y `oculta: true` (RF-13)
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C12 · con la cuenta suspendida la bienvenida sigue disponible»
- **C13** · Dado dos empresas: «Empresa Prueba A» con una invitación vigente, un trabajo generado, `equipo` omitido y la lista
  oculta por su admin; y «Empresa Prueba B» recién registrada · Cuando la admin de B llama `GET onboarding` · Entonces
  responde 200 con exactamente el cuerpo de C1 (nada de A cuenta para B) y el registro de `orgs` de A sigue con
  `bienvenida` = `{ equipoOmitido: true, oculta: true }` (RN-01)
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C13 · los datos de otra empresa no cuentan»
- **C14** · Dado `capabase_core/test/aislamiento/casos-bienvenida.ts` con los casos `GET onboarding` (propio, lectura),
  `POST onboarding/skip` (propio, cuerpo `{ paso: "equipo" }`) y `POST onboarding/hide` (propio) · Cuando corre
  `capabase_core/test/aislamiento.test.ts` · Entonces pasan, con los dos stores, «C4 · una ruta con sesión sin caso hace fallar
  la matriz», «C7 · ningún listado de B contiene datos de A» y «C8 · A queda igual después de la matriz» (el registro de `orgs`
  de A, que entra a la foto, no cambia cuando B omite u oculta) (RF-03 · RN-01)
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C4 · una ruta con sesión sin caso hace fallar la matriz»,
  «C7 · ningún listado de B contiene datos de A» y «C8 · A queda igual después de la matriz»
- **C15** · Dado el cambio construido · Cuando una prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  «Mi organización» aparece exactamente una vez, en `capabase_core/src/bienvenida/estado.ts`; «Este paso no se puede omitir»
  aparece exactamente una vez, en ese mismo archivo; y ese archivo no contiene el texto `"tokens"` (las invitaciones se leen
  por `capabase_core/src/auth/tokens.ts`)
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C15 · textos únicos y tokens solo por auth/tokens»
- **C16** · Dado el cambio construido · Cuando corre `pnpm --filter @capabase/core test` desde la raíz · Entonces sale con
  código 0 (incluida `capabase_core/test/aislamiento.test.ts` con su «C10 · ninguna colección por empresa se abre fuera de
  datos», y las pruebas existentes del registro)
  · **Verifica:** ese comando y su código de salida

## 6. Riesgos y supuestos
- **Riesgo de datos:** la única escritura es el campo `bienvenida` del registro de `orgs` de la empresa de la sesión
  (Postgres en producción, ADR-029), al omitir `equipo` o al ocultar la lista. No hay ruta para deshacerlo (la Spec no la
  nombra): una vez oculta, la lista queda oculta para toda la empresa (ver §8). Ninguna escritura al orquestador ni a un
  proveedor de cobro; ningún correo; nada en `tokens`, `users` ni `jobs`. Las pruebas usan `MemoryStore` y datos inventados
  («Empresa Prueba», `ana@prueba.test`).
- **Riesgo de seguridad:** el estado es de una empresa: aislamiento por la sesión (RN-01, C13, C14) y solo admins para
  escribir (C10). Revisor-seguridad: sesión y rol en las tres rutas nuevas (skill `reglas-proyecto`).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/handler.ts` y `rutas.ts` (`api/**`) y
  `capabase_core/src/engine/capabase.ts` (`engine/**`) (`factory.config.json` → `riesgo.reglas_proyecto`; skill
  `reglas-proyecto` «revisor-riesgo»). `bienvenida/**` no está en esa lista. Nunca auto-merge.
- **S1** · «Nombre de la empresa definido» (RF-31) = sin espacios a los lados, no vacío y distinto de «Mi organización»: hoy el
  registro nunca deja el nombre vacío, lo rellena con «Mi organización» (`capabase_core/src/engine/capabase.ts:321`), y
  `PATCH settings` no lo vacía (`:484`); sin esta lectura el paso estaría siempre hecho. Ver P1.
- **S2** · «Trabajo generado» (RF-31) = un trabajo con al menos un documento en `outputs`: se llenan solo al generar
  (`capabase.ts:1176-1181`) y no se pierden cuando el trabajo vuelve a `pendiente_revision` al corregir datos (`:1070`). `GET
  stats` cuenta en cambio `status === "generada"` (`:614`). Ver P2.
- **S3** · «Al menos una persona invitada» (RF-31) = más de una persona en `users` de la empresa o al menos una invitación
  creada para ella en cualquier estado (`countTokens`, `capabase_core/src/auth/tokens.ts:165-169`): quien aceptó ya es una
  persona y la invitación anulada o vencida también se envió. Ver P3.
- **S4** · `listo.hecho` = los otros tres hechos: el diseño lo pone como cuarto paso tras los otros tres
  (`capa_estructura_sass/01-diseno-construccion.md:446-450`); la Spec lo nombra sin regla.
- **S5** · `GET onboarding` lo puede leer cualquier rol (la lista va en el inicio de cada nicho, RF-35) y omitir u ocultar es
  solo de `admin` (el asistente es del admin, RF-37; el estado es de la empresa, como los ajustes que solo cambia un admin,
  `capabase.ts:481`). Ver P4.
- **S6** · Forma de la respuesta `{ pasos: [{ id, hecho, omitible }], oculta }`: `id`, `hecho` y `omitible` son los campos de
  `PasoBienvenida` de la v0 (`capa_estructura_sass/v0/bienvenida/lib/tipos-estructura.ts:14`) sin los textos; `oculta` es lo que
  `POST onboarding/hide` cambia. Las dos rutas POST responden el mismo cuerpo.
- **S7** · El 400 de un paso que no se puede omitir dice «Este paso no se puede omitir»: la Spec RF-31 dice «(solo `equipo`)»
  pero no fija el texto. Ver P5.
- **S8** · Lo omitido y lo oculto se guardan en el registro de `orgs` (campo `bienvenida`): el diseño dice «Estado por empresa»
  (`01-diseno-construccion.md:446`) y así se borra con la empresa (`DELETE org` quita su registro, `capabase.ts:1511`).
  La sesión (`GET auth/me`, `GET settings`) traerá ese campo con el resto de `org`: no es un dato sensible.

## 7. Preguntas abiertas
- P1 · ¿El paso `empresa` queda sin hacer mientras el nombre sea «Mi organización» (el que pone el núcleo si el registro llega
  sin nombre), o está hecho desde el registro? La v0 muestra una cuenta nueva con `empresa` sin hacer
  (`capa_estructura_sass/v0/bienvenida/lib/mock.ts:223`). · **Bloquea:** no · **Se resuelve con:** Spec §1.8 RF-31 «nombre de la
  empresa definido». Se construye con S1.
- P2 · ¿«Trabajo generado» es un trabajo con documentos en `outputs` (aunque haya vuelto a revisión) o uno en estado `generada`?
  La spec de RF-33 (mismo bloque 5, aún sin escribir) debe usar la misma regla para `bienvenida_recordatorio` («día 3 sin
  trabajo generado»); la spec de integración `01-spec-INT-1.md` puede unirlas. · **Bloquea:** no · **Se resuelve con:** Spec
  §1.8 RF-31 y RF-33. Se construye con S2.
- P3 · ¿Cuenta para `equipo` una invitación anulada o vencida, o solo una vigente o aceptada? · **Bloquea:** no · **Se resuelve
  con:** Spec §1.8 RF-31 «al menos una persona invitada». Se construye con S3.
- P4 · ¿Leer la bienvenida es de cualquier rol, y omitir u ocultar solo del admin? · **Bloquea:** no · **Se resuelve con:**
  Spec §1.9 RF-35 y RF-37 (la Spec RF-31 no nombra roles). Se construye con S5.
- P5 · ¿El 400 al omitir otro paso dice «Este paso no se puede omitir»? · **Bloquea:** no · **Se resuelve con:** Spec §1.8
  RF-31 (no fija el texto). Se construye con S7.
- P6 · La v0 marca `primer_trabajo` como omitible (`capa_estructura_sass/v0/bienvenida/lib/mock.ts:215`); la Spec RF-31 dice
  «solo `equipo`». Gana la Spec (C1, C8); la pantalla de RF-37 deberá seguirla. · **Bloquea:** no · **Se resuelve con:** Spec
  §1.8 RF-31.

## 8. Fuera de la Spec
- Una ruta para volver a mostrar la lista o deshacer la omisión de `equipo`: la Spec RF-31 solo nombra `skip` y `hide`.
- Una fila en la bitácora de la empresa al omitir u ocultar: la Spec no la pide.
- Los textos de cada paso (`titulo`, `descripcion` de la v0) en la respuesta y su cambio por nicho desde `pack.branding`
  (`capa_estructura_sass/01-diseno-construccion.md:458`): la Spec RF-31 no los pide en la API; son de la pantalla (RF-37).
- Mostrar el asistente solo «la primera vez que entra el admin» (RF-37): la API de RF-31 no trae un campo que lo diga; es de
  la pantalla.
- Métodos del SDK `capabase_core/src/client.ts` y su línea en `capabase_core/docs/CONTRATO-UI.md` para las tres rutas: el
  diseño las lista (`capa_estructura_sass/01-diseno-construccion.md:564`), la Spec RF-31 no pide el SDK.
