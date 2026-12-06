# Spec · bloque 5/6 · bienvenida (tarea 22)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-31 · C1». -->

- **Bloque:** 5/6 · **RF:** RF-31, RF-32, RF-33 · **Base:** no

---

<!-- 01-spec-RF-31.md -->
# Spec · tarea 22 · RF-31 · Estado de bienvenida

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 5 «bienvenida» (RF-31, RF-32, RF-33; no base) · esta spec cubre solo RF-31 · reescrita con las
  «Respuestas» del issue (`issue.md:56-61` RF-31 · P1–P6, `issue.md:57` y `:66` «trabajo generado», `issue.md:70` INT-1 · P1).

## 1. Objetivo
Cada persona de una empresa lee por `GET onboarding` en qué va la bienvenida de su empresa: los pasos `empresa`, `equipo`,
`primer_trabajo` y `listo`, calculados de los datos (nombre, invitaciones o personas, trabajos con documentos) o de una marca
que deja la tarea diaria para que un paso hecho no se deshaga solo. Un admin omite `equipo` (`POST onboarding/skip`) y oculta
la lista (`POST onboarding/hide`). Es la base que leen la secuencia de correos (RF-33) y las pantallas comunes (RF-37).

## 2. Contexto (fuentes)
- Spec §1.8 · **RF-31** (mapa `docs/brain/spec-mapa.md`, fila RF-31, def. línea 127 §1.8; sin ⚠).
- Spec §1.8 · RF-32 y RF-33 (correo `bienvenida_recordatorio`, «día 3 sin trabajo generado», emitido por la tarea
  `bienvenida`): mismo bloque 5; para trazar el NO y la función compartida de «trabajo generado».
- Spec §1.4 · RF-13 (línea 68): con la cuenta `suspendida` responden 402 las mutaciones de «trabajos, mantenedores,
  plantillas y equipo»; la bienvenida no está en esa lista (regla única en `capabase_core/src/plataforma/solo-lectura.ts`).
- Spec §1.9 · RF-35 (`<ListaBienvenida/>` en el inicio de cada nicho) y RF-37 (asistente y lista de pasos): pantallas fuera
  de esta tanda.
- Spec §1.1 · RN-01 (aislamiento) · RN-06 (textos sobrios) · RF-03 (toda ruta con sesión de empresa lleva su caso en
  `capabase_core/test/aislamiento/casos-*.ts`, que se descubren solos; `capabase_core/test/aislamiento.test.ts` «C4», «C7»,
  «C8» y «C10», líneas 421, 452, 471 y 499).
- ADR-034 (capa estructural propia) · ADR-002 (el cambio va al núcleo) · CLAUDE.md «Reglas de oro».
- **Respuestas** del responsable en el issue (DF-047), todas aplicadas:
  RF-31 · P1 (`issue.md:56`, nombre «Mi organización» no cuenta) · P2 (`:57`, «trabajo generado» = un elemento en `outputs`
  en cualquier estado o la marca `primerTrabajoHecho`, en una sola función de `bienvenida/estado.ts` que usan
  `GET onboarding` y RF-33) · P3 (`:58`, toda invitación o más de una persona; tras la limpieza manda la marca) · P4 (`:59`,
  GET cualquier rol; `skip` y `hide` solo admin) · P5 (`:60`, «Este paso no se puede omitir») · P6 (`:61`, gana la Spec: solo
  `equipo` es omitible) · RF-33 · P3 (`:66`, igual que RF-31 · P2) · INT-1 · P1 (`:70`, `Org.bienvenida` suma `equipoHecho?:
  true` y `primerTrabajoHecho?: true`, que escribe solo la tarea diaria `bienvenida` la primera vez que el cálculo da `true`;
  `GET onboarding` y el recordatorio leen «marca o cálculo»).
- Diseño de apoyo, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §11 («Estado por empresa,
  calculado de los datos»), §2 (módulo `bienvenida/`), §14 (las rutas). Tipo de la v0:
  `capa_estructura_sass/v0/bienvenida/lib/tipos-estructura.ts:14` (`PasoBienvenida { id, titulo, descripcion, hecho, omitible }`).
- Código medido (FA-48), sigue sin hacer: no existe ninguna ruta `onboarding` en `capabase_core/src/api/rutas.ts` ni los
  directorios `capabase_core/src/bienvenida/` y `capabase_core/src/tareas/` (Glob y Grep, 06-12). El registro crea la empresa
  con `input.orgName.trim() || "Mi organización"` (`capabase_core/src/engine/capabase.ts:321`). `Org` no tiene campo
  `bienvenida` (`capabase_core/src/types.ts:452-458`). Las invitaciones son tokens `tipo: "invitacion"` con `oid` de la empresa
  (`capabase_core/src/cuentas/invitaciones.ts:58`), en la colección `tokens` que solo abre `capabase_core/src/auth/tokens.ts`;
  `countTokens` (`:166-169`) cuenta en cualquier estado. La tarea `limpieza` de RF-28 borrará los tokens vencidos en cualquier
  estado (`01-spec-RF-28.md:80`): de ahí la marca. Una sesión de soporte recibe 403 en toda ruta que no es GET
  (`capabase_core/src/api/handler.ts:388`).
- Pedido: sin adjuntos. `issue.md:15` (Requisitos), `issue.md:16` (bloque 5 «bienvenida (RF-31–33)»), `issue.md:17` (Notas:
  «Módulos nuevos en capabase_core/src/{cobro,tareas,bienvenida}/», «Solo backend»).

## 3. Alcance
**SÍ**
- `GET onboarding` (con sesión de empresa, cualquier rol) responde 200 con `{ pasos: [{ id, hecho, omitible }…], oculta }`:
  cuatro pasos en este orden `empresa`, `equipo`, `primer_trabajo`, `listo`; `omitible` es `true` solo en `equipo`; `oculta`
  es booleano (S1).
- `empresa.hecho` = el nombre de la empresa, sin espacios a los lados, no está vacío y no es «Mi organización».
- `equipo.hecho` = la marca `equipoHecho`, o el paso omitido (`equipoOmitido`), o más de una persona en `users` de la empresa,
  o al menos una invitación creada para ella en cualquier estado (vigente, aceptada, anulada o vencida). Las invitaciones se
  cuentan con funciones de `capabase_core/src/auth/tokens.ts`, sin abrir la colección `tokens` desde otro módulo.
- `primer_trabajo.hecho` = «trabajo generado»: la marca `primerTrabajoHecho`, o al menos un trabajo de la empresa con uno o más
  elementos en `outputs`, en cualquier estado. Lo calcula una sola función exportada de `capabase_core/src/bienvenida/estado.ts`,
  `tieneTrabajoGenerado(store, orgId)`, que usa `GET onboarding` y que RF-33 usará para el recordatorio.
- `listo.hecho` = los otros tres pasos están hechos (S2).
- Una función exportada de `capabase_core/src/bienvenida/estado.ts`, `marcarPasosHechos(store, orgId)`: para esa empresa, si el
  cálculo por datos de `equipo` (personas o invitaciones) da `true` y falta `equipoHecho`, lo escribe en `Org.bienvenida`; igual
  con `primerTrabajoHecho` y los trabajos con `outputs`. Conserva los demás campos de `bienvenida`, nunca borra una marca y, si no
  hay nada que marcar, no escribe (S3, S4).
- `GET onboarding`, `POST onboarding/skip` y `POST onboarding/hide` nunca escriben `equipoHecho` ni `primerTrabajoHecho`: solo
  los lee («marca o cálculo»).
- `POST onboarding/skip { paso }` (solo `admin`): con `paso: "equipo"` deja `equipoOmitido: true` y responde 200 con el mismo
  cuerpo que `GET onboarding`; repetirlo responde igual. Cualquier otro valor de `paso` (otro paso, un texto desconocido,
  ausente o no texto) responde 400 «Este paso no se puede omitir» y no escribe nada.
- `POST onboarding/hide` (solo `admin`): deja `oculta: true` y responde 200 con el mismo cuerpo que `GET onboarding`; repetirlo
  responde igual. Ocultar no cambia ningún `hecho`.
- Omitido, oculto y las dos marcas son de la empresa: se guardan en el registro de `orgs` de la empresa, campo `bienvenida`, y
  toda persona de la empresa los ve en su `GET onboarding`.
- Un rol distinto de `admin` (editor, lector) recibe 403 «Tu rol no permite esta acción» en las dos rutas POST sin escribir
  nada; sin sesión, las tres rutas responden 401 «Tu sesión terminó. Vuelve a entrar.».
- Con la cuenta `suspendida`, las tres rutas responden igual que con la cuenta activa (RF-13 no las incluye).
- El texto «Mi organización» queda en una sola constante exportada de `capabase_core/src/bienvenida/estado.ts`, que el
  registro (`capabase.ts:321`) importa en vez de repetir el literal.
- `Org` en `capabase_core/src/types.ts` suma `bienvenida?: { equipoOmitido?: true; oculta?: true; equipoHecho?: true;
  primerTrabajoHecho?: true }`.
- Casos de las tres rutas en la matriz de aislamiento de RF-03 (`capabase_core/test/aislamiento/casos-bienvenida.ts`).

**NO**
- Llamar a `marcarPasosHechos` desde la tarea diaria `bienvenida` y leer `tieneTrabajoGenerado` en el recordatorio del día 3
  (→ #22 RF-33 · Spec §1.8, bloque 5; lo pide el issue con palabras: `issue.md:70` «que escribe solo la tarea diaria
  `bienvenida`» y `issue.md:57` «que usan `GET onboarding` y RF-33»; ver P1).
- La tarea `limpieza` que borra los tokens y el criterio «invitación anulada, corre la tarea, `limpieza` 8 días después,
  `equipo.hecho` sigue `true`» (→ #22 RF-28 · Spec §1.7 y → #22 INT-1; `01-spec-RF-28.md:80` y `issue.md:70` «INT-1 suma un
  criterio»).
- `POST onboarding/sample-job`, las `muestras` del pack y su 404 (→ #22 RF-32 · Spec §1.8; en el SÍ de `01-spec-RF-32.md`).
- Emitir `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar` y `prueba_terminada` y las tareas `bienvenida` y
  `prueba` (→ #22 RF-33 · Spec §1.8 y RF-28 · Spec §1.7; en el SÍ de `01-spec-RF-33.md` y lo pide `issue.md:64`).
- Pantallas (RF-35, RF-37): el issue pide «Solo backend» (`issue.md:17`). Que `primer_trabajo` sea omitible como en la v0
  (`capa_estructura_sass/v0/bienvenida/lib/mock.ts:215`): gana la Spec (`issue.md:61`).
- Textos de los pasos (`titulo`, `descripcion`) y su cambio por nicho; una ruta para volver a mostrar la lista o deshacer la
  omisión; una fila de bitácora al omitir u ocultar; métodos del SDK `capabase_core/src/client.ts` y su línea en
  `capabase_core/docs/CONTRATO-UI.md` (ver §8).
- Cambiar cómo se registran, aceptan o anulan las invitaciones, `GET stats`, `GET auth/me`, `GET settings`, editar
  `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), pruebas existentes, dependencias nuevas o
  refactor de `capabase.ts` más allá de importar la constante.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/bienvenida/estado.ts` | crear | cálculo de los cuatro pasos («marca o cálculo»), `tieneTrabajoGenerado`, `marcarPasosHechos`, omitir `equipo`, ocultar, la constante «Mi organización» y el 400 «Este paso no se puede omitir»; lee `orgs`, `users`, `jobs` (por `paraEmpresa`) e invitaciones por `auth/tokens.ts` |
| `capabase_core/src/api/handler.ts` | modificar | acciones `GET onboarding`, `POST onboarding/skip` y `POST onboarding/hide` que llaman al módulo con `app.store`; las POST exigen `app.requireRole(s, "admin")` |
| `capabase_core/src/api/rutas.ts` | modificar | tres entradas `emp("GET", "onboarding")`, `emp("POST", "onboarding/skip")`, `emp("POST", "onboarding/hide")` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo `createAccount` (línea 321): usa la constante importada de `bienvenida/estado.ts` en vez del literal |
| `capabase_core/src/types.ts` | modificar | `Org.bienvenida?: { equipoOmitido?: true; oculta?: true; equipoHecho?: true; primerTrabajoHecho?: true }` |
| `capabase_core/test/bienvenida.test.ts` | crear | pruebas de C1…C16 y C18 |
| `capabase_core/test/aislamiento/casos-bienvenida.ts` | crear | casos de la matriz para las tres rutas (C17) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/22/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (datos inventados; `MemoryStore`; las rutas se llaman por `createHandlers`; ningún correo real: adaptador
`consola` o un doble de `Correo.enviar`). «El cuerpo de C1» =
`{ pasos: [{ id: "empresa", hecho: true, omitible: false }, { id: "equipo", hecho: false, omitible: true }, { id: "primer_trabajo", hecho: false, omitible: false }, { id: "listo", hecho: false, omitible: false }], oculta: false }`.
«La empresa de C1» = registrada con `POST auth/register { orgName: "Empresa Prueba", name: "Ana Prueba", email:
"ana@prueba.test", password: "secreta123" }`, sin invitaciones, sin otras personas y sin trabajos; Ana es su admin.
«Un trabajo generado» = un registro de `jobs` de la empresa con `status: "generada"` y un elemento en `outputs`.
- **C1** · Dado la empresa de C1 · Cuando Ana llama `GET onboarding` · Entonces responde 200 con exactamente el cuerpo de C1
  y el registro de `orgs` de la empresa no tiene el campo `bienvenida` · **Supuesto:** S1
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C1 · empresa nueva: solo el paso empresa está hecho»
- **C2** · Dado una empresa registrada como la de C1 pero con `orgName: "   "` (queda «Mi organización») · Cuando su admin llama
  `GET onboarding`, luego `PATCH settings { orgName: "Empresa Prueba" }` y otra vez `GET onboarding` · Entonces el primer GET
  trae `empresa.hecho: false` y el segundo `empresa.hecho: true` · **Respuesta:** issue.md §Respuestas RF-31 · P1
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C2 · el nombre por omisión no cuenta como definido»
- **C3** · Dado la empresa de C1 con el correo de Ana verificado · Cuando Ana llama `POST team { email: "persona@prueba.test",
  role: "lector" }` (201), luego `GET onboarding`, luego `DELETE team/invitations/:id` con el `id` de esa invitación y otra vez
  `GET onboarding` · Entonces los dos GET traen `equipo.hecho: true` y `listo.hecho: false`, y el registro de `orgs` de la
  empresa sigue sin el campo `bienvenida` (el GET no escribe la marca) · **Respuesta:** issue.md §Respuestas RF-31 · P3 y
  INT-1 · P1
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C3 · una invitación, aunque se anule, completa el paso equipo»
- **C4** · Dado la empresa de C1 sin invitaciones y con una segunda persona `editor` insertada en `users` con su `orgId` ·
  Cuando Ana llama `GET onboarding` · Entonces `equipo.hecho` es `true` · **Respuesta:** issue.md §Respuestas RF-31 · P3
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C4 · otra persona en la empresa completa el paso equipo»
- **C5** · Dado la empresa de C1 y, uno a la vez, un único trabajo suyo en `jobs` con: (a) `status: "borrador"` y `outputs: []`;
  (b) `status: "error_generacion"` y `outputs: []`; (c) `status: "generada"` y un elemento en `outputs`; (d)
  `status: "pendiente_revision"` y un elemento en `outputs`; (e) `status: "documentos_cargados"` y un elemento en `outputs` ·
  Cuando Ana llama `GET onboarding` y se llama `tieneTrabajoGenerado(store, <id de la empresa>)` de
  `capabase_core/src/bienvenida/estado.ts` en cada caso · Entonces `primer_trabajo.hecho` y el valor de la función son `false`
  en (a) y (b) y `true` en (c), (d) y (e) · **Respuesta:** issue.md §Respuestas RF-31 · P2
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C5 · un trabajo con documentos, en cualquier estado, es trabajo generado»
- **C6** · Dado la empresa de C1 sin invitaciones, sin otras personas y sin trabajos, con su registro de `orgs` fijado con
  `bienvenida: { equipoHecho: true, primerTrabajoHecho: true }` · Cuando Ana llama `GET onboarding` y se llama
  `tieneTrabajoGenerado(store, <id de la empresa>)` · Entonces los cuatro pasos traen `hecho: true`, `oculta` es `false` y la
  función devuelve `true` · **Respuesta:** issue.md §Respuestas INT-1 · P1 y RF-31 · P2
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C6 · las marcas sostienen los pasos sin datos»
- **C7** · Dado la empresa de C1 con una invitación creada por `POST team` y anulada por `DELETE team/invitations/:id`, un único
  trabajo con `status: "pendiente_revision"` y un elemento en `outputs`, y su registro de `orgs` fijado con
  `bienvenida: { oculta: true }` · Cuando se llama `marcarPasosHechos(store, <id de la empresa>)` dos veces · Entonces tras cada
  llamada el registro de `orgs` tiene `bienvenida` = `{ oculta: true, equipoHecho: true, primerTrabajoHecho: true }`
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C7 · la marca se escribe una vez y conserva lo demás»
- **C8** · Dado la empresa de C1 (sin invitaciones, sin otras personas, sin trabajos) y una segunda empresa «Empresa Prueba B»
  con un trabajo generado y su admin con `POST onboarding/skip { paso: "equipo" }` hecho · Cuando se llama
  `marcarPasosHechos` con el id de cada empresa · Entonces el registro de `orgs` de la empresa de C1 sigue sin el campo
  `bienvenida` y el de B tiene `bienvenida` = `{ equipoOmitido: true, primerTrabajoHecho: true }` (sin `equipoHecho`)
  · **Supuesto:** S3 · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C8 · sin datos no se marca y omitir no es una marca»
- **C9** · Dado dos empresas registradas como la de C1, cada una con un trabajo generado: la primera con una invitación vigente y
  la segunda sin invitaciones y con `POST onboarding/skip { paso: "equipo" }` hecho por su admin · Cuando cada admin llama
  `GET onboarding` · Entonces en las dos respuestas los cuatro pasos traen `hecho: true` · **Supuesto:** S2
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C9 · listo cuando los otros tres pasos están hechos»
- **C10** · Dado la empresa de C1 · Cuando Ana llama `POST onboarding/skip { paso: "equipo" }` dos veces y luego
  `GET onboarding` · Entonces las dos respuestas POST son 200 con cuerpos iguales entre sí y al del GET, con `equipo.hecho:
  true` y `oculta: false`; el registro de `orgs` de la empresa tiene `bienvenida` = `{ equipoOmitido: true }`
  · **Respuesta:** issue.md §Respuestas RF-31 · P6
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C10 · el admin omite el paso equipo»
- **C11** · Dado la empresa de C1 · Cuando Ana llama `POST onboarding/skip` con cada uno de estos cuerpos: `{ paso: "empresa" }`,
  `{ paso: "primer_trabajo" }`, `{ paso: "listo" }`, `{ paso: "otro" }`, `{ paso: 1 }` y `{}` · Entonces las seis respuestas son
  400 con `error` = «Este paso no se puede omitir» y el registro de `orgs` de la empresa no tiene el campo `bienvenida`
  · **Respuesta:** issue.md §Respuestas RF-31 · P5 y P6
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C11 · solo el paso equipo se puede omitir»
- **C12** · Dado la empresa de C1 con una persona `editor` de la misma empresa con sesión · Cuando Ana llama
  `POST onboarding/hide` dos veces y luego la editora llama `GET onboarding` · Entonces las dos respuestas POST son 200 con
  `oculta: true` y los cuatro `hecho` iguales a los del cuerpo de C1; el GET de la editora trae `oculta: true`; el registro de
  `orgs` tiene `bienvenida` = `{ oculta: true }`
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C12 · el admin oculta la lista para toda la empresa»
- **C13** · Dado la empresa de C1 y dos personas más de la misma empresa con sesión, una `editor` y una `lector` · Cuando cada
  una llama `GET onboarding`, `POST onboarding/skip { paso: "equipo" }` y `POST onboarding/hide` · Entonces los dos GET
  responden 200 con el mismo cuerpo que recibe Ana; las cuatro POST responden 403 con `error` = «Tu rol no permite esta
  acción» y el registro de `orgs` de la empresa no tiene el campo `bienvenida` · **Respuesta:** issue.md §Respuestas RF-31 · P4
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C13 · cualquier rol lee y solo el admin omite u oculta»
- **C14** · Dado ninguna cookie de sesión · Cuando se llama `GET onboarding`, `POST onboarding/skip { paso: "equipo" }` y
  `POST onboarding/hide` · Entonces las tres responden 401 con `error` = «Tu sesión terminó. Vuelve a entrar.»
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C14 · sin sesión responde 401»
- **C15** · Dado la empresa de C1 con su suscripción fijada en `estado: "suspendida"`, `suspendidaPor: "impago"` · Cuando Ana
  llama `GET onboarding`, `POST onboarding/skip { paso: "equipo" }` y `POST onboarding/hide` · Entonces las tres responden 200
  (ninguna 402) y la última trae `equipo.hecho: true` y `oculta: true` (RF-13)
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C15 · con la cuenta suspendida la bienvenida sigue disponible»
- **C16** · Dado dos empresas: «Empresa Prueba A» con una invitación vigente, un trabajo generado, `equipo` omitido, la lista
  oculta por su admin y `marcarPasosHechos` llamado para A; y «Empresa Prueba B» recién registrada · Cuando la admin de B llama
  `GET onboarding` · Entonces responde 200 con exactamente el cuerpo de C1 (nada de A cuenta para B) y el registro de `orgs` de
  A sigue con `bienvenida` = `{ equipoOmitido: true, oculta: true, equipoHecho: true, primerTrabajoHecho: true }` (RN-01)
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C16 · los datos de otra empresa no cuentan»
- **C17** · Dado `capabase_core/test/aislamiento/casos-bienvenida.ts` con los casos `GET onboarding` (propio, lectura),
  `POST onboarding/skip` (propio, cuerpo `{ paso: "equipo" }`) y `POST onboarding/hide` (propio) · Cuando corre
  `capabase_core/test/aislamiento.test.ts` · Entonces pasan, con los dos stores, «C4 · una ruta con sesión sin caso hace fallar
  la matriz», «C7 · ningún listado de B contiene datos de A» y «C8 · A queda igual después de la matriz» (RF-03 · RN-01)
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C4 · una ruta con sesión sin caso hace fallar la matriz»,
  «C7 · ningún listado de B contiene datos de A» y «C8 · A queda igual después de la matriz»
- **C18** · Dado el cambio construido · Cuando una prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  «Mi organización» aparece exactamente una vez, en `capabase_core/src/bienvenida/estado.ts`; «Este paso no se puede omitir»
  aparece exactamente una vez, en ese mismo archivo; y ese archivo no contiene el texto `"tokens"` (las invitaciones se leen
  por `capabase_core/src/auth/tokens.ts`)
  · **Verifica:** `capabase_core/test/bienvenida.test.ts` › «C18 · textos únicos y tokens solo por auth/tokens»
- **C19** · Dado el cambio construido · Cuando corre `pnpm --filter @capabase/core test` desde la raíz (en la nube, antes:
  `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) · Entonces sale con código 0 (incluida
  `capabase_core/test/aislamiento.test.ts` con su «C10 · ninguna colección por empresa se abre fuera de datos», y las pruebas
  existentes del registro)
  · **Verifica:** ese comando y su código de salida

No aplica la Regla D ni textos de pantalla: la tanda es solo backend (`issue.md:17`).

## 6. Riesgos y supuestos
- **Riesgo de datos:** las escrituras son solo el campo `bienvenida` del registro de `orgs` de una empresa (Postgres en
  producción, ADR-029): al omitir `equipo`, al ocultar la lista y, desde la tarea diaria de RF-33, las marcas `equipoHecho` y
  `primerTrabajoHecho`. No hay ruta para deshacerlas (la Spec no la nombra): una lista oculta queda oculta para toda la empresa y
  una marca no se borra (es lo que pide INT-1 · P1). Ninguna escritura al orquestador ni a un proveedor de cobro; ningún correo;
  nada en `tokens`, `users` ni `jobs`. En producción, la primera corrida de la tarea marcará de una vez a toda empresa que ya
  invitó o generó: esperado. Las pruebas usan `MemoryStore` y datos inventados.
- **Riesgo de seguridad:** el estado es de una empresa: aislamiento por la sesión (RN-01, C16, C17) y solo admins para escribir
  (C13). Revisor-seguridad: sesión y rol en las tres rutas nuevas (skill `reglas-proyecto`).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/handler.ts` y `rutas.ts` (`api/**`) y
  `capabase_core/src/engine/capabase.ts` (`engine/**`) (skill `reglas-proyecto` «revisor-riesgo»; `riesgo.reglas_proyecto` de
  `factory.config.json`). `bienvenida/**`, `types.ts` y los tests no lo suben más. Nunca auto-merge.
- **S1** · Forma de la respuesta `{ pasos: [{ id, hecho, omitible }], oculta }`: `id`, `hecho` y `omitible` de `PasoBienvenida`
  de la v0 (`capa_estructura_sass/v0/bienvenida/lib/tipos-estructura.ts:14`) sin los textos; `oculta` es lo que cambia
  `POST onboarding/hide`. Las dos POST responden el mismo cuerpo. Aceptado por `issue.md:73` («se acepta el supuesto»).
- **S2** · `listo.hecho` = los otros tres hechos: el diseño lo pone como cuarto paso tras los otros tres
  (`capa_estructura_sass/01-diseno-construccion.md` §11); la Spec lo nombra sin regla. Aceptado por `issue.md:73`.
- **S3** · `equipoHecho` se escribe solo por datos (más de una persona o una invitación), no por la omisión: la omisión ya queda
  guardada en `equipoOmitido` y la marca existe para que el paso se sostenga cuando `limpieza` borre los tokens
  (`issue.md:58` «tras la limpieza el paso se sostiene con la marca»; `issue.md:70` «la primera vez que el cálculo da `true`»).
- **S4** · `marcarPasosHechos` vive en `bienvenida/estado.ts` junto al cálculo (`issue.md:57`: «una sola función de
  `bienvenida/estado.ts`») y la tarea diaria `bienvenida` de RF-33 la llama: así la escribe solo esa tarea (`issue.md:70`) y
  RF-33 no repite el cálculo. Ver P1.

## 7. Preguntas abiertas
- P1 · ¿La spec rehecha de RF-33 llama a `marcarPasosHechos` y a `tieneTrabajoGenerado` de `bienvenida/estado.ts` desde la
  tarea `bienvenida`, en vez de escribir las marcas por su cuenta? · **Bloquea:** no (S4; si RF-33 elige otro nombre, se alinea
  en el bloque 5, que construye las tres RF juntas) · **Se resuelve con:** `01-spec-RF-33.md` rehecha y `issue.md:57`, `:70`.

## 8. Fuera de la Spec
- Una ruta para volver a mostrar la lista o deshacer la omisión de `equipo`: la Spec RF-31 solo nombra `skip` y `hide`.
- Una fila en la bitácora de la empresa al omitir u ocultar: la Spec no la pide.
- Los textos de cada paso (`titulo`, `descripcion` de la v0) en la respuesta y su cambio por nicho desde `pack.branding`
  (`capa_estructura_sass/01-diseno-construccion.md` §11): son de la pantalla (RF-37).
- Mostrar el asistente solo «la primera vez que entra el admin» (RF-37): la API de RF-31 no trae un campo que lo diga.
- Métodos del SDK `capabase_core/src/client.ts` y su línea en `capabase_core/docs/CONTRATO-UI.md` para las tres rutas: el
  diseño las lista (§14), la Spec RF-31 no pide el SDK.

---

<!-- 01-spec-RF-32.md -->
# Spec · tarea 22 · RF-32 Trabajo de muestra (bloque 5 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 5 «bienvenida» (RF-31, RF-32, RF-33; no base) · esta spec cubre solo RF-32 · reescrita con las
  «Respuestas» del issue (RF-32 · P1 y P2, `issue.md:62-63`).

## 1. Objetivo
Un admin o un editor de una empresa puede pedir al núcleo un trabajo ya armado con los documentos de muestra que trae el
nicho (`POST onboarding/sample-job`), para probar el producto sin subir documentos propios. El pack de cada nicho
declara sus `muestras`; si no declara, la ruta responde 404 y la interfaz lleva a «Nuevo trabajo». El nicho jurídico
declara las suyas.

## 2. Contexto (fuentes)
- Spec RF-32 (§1.8): si el pack declara `muestras` (archivos ficticios del repo), `POST onboarding/sample-job` crea un
  trabajo con ellos y devuelve su id; si no, 404 y la interfaz lleva a «Nuevo trabajo»; el nicho jurídico declara sus
  `muestras/`. Sin ⚠ en el mapa (`docs/brain/spec-mapa.md`, fila RF-32: línea 128, §1.8).
- Respuestas del responsable (`issue.md` §Respuestas): **RF-32 · P1** — el 404 dice «Este producto no tiene documentos de
  muestra»; **RF-32 · P2** — admin y editor reciben 201; lector y sesión de soporte reciben 403.
- Spec RF-12 (§1.4): crear un trabajo por sobre `trabajosMes` responde 402 `limite_trabajos`.
- Spec RF-13 (§1.4) · RN-02: con la cuenta `suspendida`, toda mutación de trabajos responde 402 `cuenta_suspendida`.
- Spec RF-17 (§1.5): la sesión de soporte es de solo lectura (en el código, el handler responde 403 «Tu rol no permite esta
  acción» a toda ruta que no es GET, `capabase_core/src/api/handler.ts:386-388`).
- Spec RF-03 (§1.2): toda ruta con sesión de empresa tiene su caso en la matriz de aislamiento · RN-01.
- Diseño de referencia (no normativo): `capa_estructura_sass/01-diseno-construccion.md` §11 (el paso 3 ofrece «Probar con
  un documento de muestra»; ejemplo `capausuario_nicho_juridico/muestras/`) y la tabla de rutas de §14 (`POST onboarding/sample-job`).
- ADR-002: el comportamiento va al núcleo y cada nicho aporta su `lib/pack.ts`. ADR-034: capa estructural propia.
- RO-86 y `CLAUDE.md` raíz: `idea_base/` no se usa; los documentos ficticios son los de `capausuario_nicho_juridico/muestras/`.
- Código medido (FA-48, 06-12): `Pack` (`capabase_core/src/types.ts`) no tiene `muestras`; no existe ninguna ruta
  `onboarding/*` ni la carpeta `capabase_core/src/bienvenida/`; `capausuario_nicho_juridico/lib/pack.ts` no declara
  `muestras`. `Capabase.createJob` (`exigirCuentaActiva`, `requireRole(s, "editor")`, `exigirCupoTrabajos`) y
  `Capabase.addFiles` (`capabase_core/src/engine/capabase.ts:637` y `:734`) ya existen y se reutilizan. La matriz de
  aislamiento descubre sola los `capabase_core/test/aislamiento/casos-*.ts` (`aislamiento.test.ts:152-162`).
- Specs hermanas del bloque: `01-spec-RF-31.md` §3 NO deja `POST onboarding/sample-job` y las `muestras` a esta spec;
  `01-spec-RF-33.md` §3 NO, igual. `01-spec-INT-1.md` usa el pack «con muestras» de §5, la fila `sample-job` de C6
  (201 · 201 · 403 · 403 · 401) y S7 (el trabajo de muestra queda sin `outputs`).
- Skill `reglas-proyecto`: `capabase_core/src/api/**` es riesgo alto; el cambio del núcleo lleva su prueba en
  `capabase_core/test/` y la prueba del jurídico sigue en verde.

## 3. Alcance
**SÍ**
- Campo opcional `muestras` en el tipo `Pack` con la forma `{ templateId: string; files: string[] }`: plantilla con la que
  se crea el trabajo y rutas absolutas de los archivos ficticios (S1).
- Ruta nueva con sesión de empresa en la tabla `RUTAS`: `POST onboarding/sample-job`.
- Con `muestras` declaradas: lee los archivos, crea un trabajo de la plantilla `muestras.templateId` con
  `Capabase.createJob` (por cada `requires` de la plantilla elige el primer ítem del mantenedor de la empresa, S2), le
  agrega los archivos con `Capabase.addFiles` y responde 201 `{ "id": "<id del trabajo>" }` (S3).
- Sin `muestras` en el pack: 404 `{"error":"Este producto no tiene documentos de muestra"}` y no se crea nada
  (Respuesta RF-32 · P1).
- Roles: admin y editor reciben 201; lector y sesión de soporte reciben 403 «Tu rol no permite esta acción» sin crear
  nada (Respuesta RF-32 · P2).
- Lo que ya exige crear un trabajo sigue valiendo aquí, sin trabajo creado a medias: cuenta suspendida 402
  `cuenta_suspendida` (RF-13), cupo del mes agotado 402 `limite_trabajos` (RF-12).
- Un archivo de `muestras.files` que no se puede leer: responde el 500 genérico del handler y no se crea ningún trabajo
  (se leen todos los archivos antes de crear).
- El pack jurídico declara `muestras` con la plantilla `escritura` y los 4 archivos de
  `capausuario_nicho_juridico/muestras/Operación de ejemplo/` cuyo nombre no empieza con «Borrador» ni «Inscripciones» (S4).
- Caso de la ruta en la matriz de aislamiento (RF-03).

**NO**
- `GET onboarding`, `POST onboarding/skip` y `POST onboarding/hide` y el cálculo del paso `primer_trabajo` (→ #22 RF-31 ·
  Spec §1.8, bloque 5; está en el SÍ de `01-spec-RF-31.md`).
- Las marcas `equipoHecho` y `primerTrabajoHecho` de `Org.bienvenida`, que escribe solo la tarea diaria `bienvenida`
  (→ #22 RF-31, RF-33 e INT-1 · Spec §1.8; pedidas con palabras en `issue.md:70`, INT-1 · P1). Esta ruta no las escribe.
- Los correos de la secuencia de bienvenida (→ #22 RF-33 · Spec §1.8, bloque 5; está en el SÍ de `01-spec-RF-33.md`).
- El botón «Probar con un documento de muestra» y el paso a «Nuevo trabajo» en la pantalla de bienvenida (RF-37, Spec
  §1.9): el issue pide «Solo backend» (`issue.md:17`).
- Procesar (leer o extraer) el trabajo de muestra: la ruta lo deja en `documentos_cargados` y sin `outputs`; procesar
  sigue siendo `POST jobs/:id/process` (por eso no cuenta como «trabajo generado» de RF-31 · P2, `issue.md:57`).
- Declarar `muestras` en `capausuario_nicho_generico/lib/pack.ts`: RF-32 solo lo pide al jurídico.
- Exponer `muestras` (ni sus rutas del servidor) en `GET pack` / `PackInfo`, métodos del SDK (`capabase_core/src/client.ts`)
  y `capabase_core/docs/CONTRATO-UI.md`: RF-32 no los pide.
- Cambiar `createJob`, `addFiles` o el motor (`capabase_core/src/engine/**`), la regla de la sesión de soporte del handler,
  regenerar las muestras (`scripts/generar-muestras.mjs`) o tocar los archivos de `muestras/`.
- Un nombre especial para el trabajo de muestra o impedir pedir más de uno (ver §8).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/bienvenida/muestra.ts` | crear | lee `pack.muestras.files`, elige los ítems de `requires`, llama `createJob` y `addFiles`; 404 sin muestras |
| `capabase_core/src/types.ts` | modificar | campo opcional `muestras?: { templateId: string; files: string[] }` en `Pack` |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("POST", "onboarding/sample-job")` |
| `capabase_core/src/api/handler.ts` | modificar | acción `"POST onboarding/sample-job"` en `conSesion` (201 `{ id }`) |
| `capabase_core/test/muestra.test.ts` | crear | pruebas de C1..C8 y C11 |
| `capabase_core/test/aislamiento/casos-muestra.ts` | crear | caso `propio` de `POST onboarding/sample-job` en la matriz RF-03; C9 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `muestras` con `templateId: "escritura"` y los 4 archivos de `muestras/Operación de ejemplo/` (rutas con `path.join(process.cwd(), …)`, como `docxPath`) |
| `capausuario_nicho_juridico/tests/muestra.test.ts` | crear | prueba de C10 con el pack jurídico (sigue la carpeta `tests/` que ya usa el nicho) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea). Datos inventados de las pruebas del núcleo (`capabase_core/test/muestra.test.ts`):
en una carpeta temporal, `muestra-uno.txt` («Nombre: Cliente Prueba») y `muestra-dos.txt` («Documento de muestra 2»).
Pack «con muestras»: mantenedor `proyectos` con la semilla «Proyecto semilla», plantilla `tpl-muestra` con
`requires: [{ catalog: "proyectos", label: "Proyecto" }]` y `muestras: { templateId: "tpl-muestra", files: [<ruta de
muestra-uno.txt>, <ruta de muestra-dos.txt>] }`. Pack «sin muestras»: el mismo, sin el campo `muestras`. Empresa
«Empresa Prueba A» creada con `POST auth/register`, cuyo admin está verificado; un editor «Beto Prueba» y un lector «Luis
Prueba» insertados en `users` de A; las llamadas van por `createHandlers(app)`, con un doble de correo (nunca un envío real).

- **C1** · Dado la tabla `RUTAS` · Cuando se busca `POST onboarding/sample-job` · Entonces está con `sesion: true` y sin
  `operador`, y una llamada sin cookie ni `Authorization` responde 401 con el cuerpo
  `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C1 · la ruta está en RUTAS con sesión de empresa»
- **C2** · Dado el pack «con muestras» y la sesión del admin de A · Cuando llama `POST onboarding/sample-job` · Entonces
  responde 201, el JSON tiene una sola clave `id` que empieza con `job_`, y `GET jobs/<id>` devuelve `templateId`
  "tpl-muestra", `status` "documentos_cargados", `outputs` vacío, `files` con 2 elementos cuyos `name` son
  "muestra-uno.txt" y "muestra-dos.txt" y cuyos `size` son los bytes de cada archivo en disco, `selections.proyectos` igual
  al id del primer ítem de `GET catalogs/proyectos`, y en `audit` las acciones "creado" y "archivos agregados"
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C2 · crea un trabajo con los archivos de muestra y devuelve su id»
- **C3** · Dado el pack «sin muestras» y la sesión del admin de A · Cuando llama `POST onboarding/sample-job` · Entonces
  responde 404 con el cuerpo `{"error":"Este producto no tiene documentos de muestra"}` y `GET jobs` de A sigue con
  `total` 0
  · **Respuesta:** issue.md §Respuestas RF-32 · P1
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C3 · sin muestras en el pack responde 404 y no crea nada»
- **C4** · Dado el pack «con muestras» y las sesiones del lector Luis y del editor Beto de A · Cuando Luis llama
  `POST onboarding/sample-job` y después Beto llama la misma ruta · Entonces la de Luis responde 403 con `error` "Tu rol no
  permite esta acción" y, tras ella, `GET jobs` de A sigue con `total` 0; la de Beto responde 201 y `GET jobs` de A queda
  con `total` 1
  · **Respuesta:** issue.md §Respuestas RF-32 · P2
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C4 · el lector no crea el trabajo de muestra y el editor sí»
- **C5** · Dado el pack «con muestras» y la suscripción de A con `estado` "suspendida" · Cuando su admin llama
  `POST onboarding/sample-job` · Entonces responde 402 con `error` "Tu cuenta está suspendida: puedes ver y exportar tus
  datos. Para seguir generando documentos, activa un plan." y `code` "cuenta_suspendida", y no se crea ningún trabajo (RF-13)
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C5 · con la cuenta suspendida responde 402 sin crear el trabajo»
- **C6** · Dado el pack «con muestras», el plan de A con `limites.trabajosMes` 1 y un trabajo ya creado este mes con
  `POST jobs` · Cuando su admin llama `POST onboarding/sample-job` · Entonces responde 402 con `error` "Llegaste al límite
  de 1 trabajos de tu plan este mes. Puedes cambiar de plan o esperar al próximo mes." y `code` "limite_trabajos", y
  `GET jobs` de A sigue con `total` 1 (RF-12)
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C6 · con el cupo del mes agotado responde 402 limite_trabajos»
- **C7** · Dado un pack como «con muestras» cuyo `muestras.files` nombra además un archivo que no existe en disco · Cuando
  el admin de A llama `POST onboarding/sample-job` · Entonces responde 500 con el cuerpo
  `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}` (el error genérico del handler) y `GET jobs`
  de A sigue con `total` 0
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C7 · si falta un archivo de muestra no queda un trabajo a medias»
- **C8** · Dado el pack «con muestras» y las empresas A y B («Empresa Prueba B»), cada una con la sesión de su admin ·
  Cuando el admin de B llama `POST onboarding/sample-job` · Entonces el trabajo creado es de B (`GET jobs/<id>` con la
  sesión de B responde 200) y `GET jobs/<id>` con la sesión de A responde 404 (RN-01)
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C8 · el trabajo de muestra queda en la empresa de la sesión»
- **C9** · Dado `capabase_core/test/aislamiento/casos-muestra.ts` con un caso `propio` para `POST onboarding/sample-job` ·
  Cuando se corre `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` (antes, `test -d node_modules ||
  pnpm install --frozen-lockfile`, FA-138) · Entonces termina con código 0, con sus casos C4 (ninguna ruta con sesión sin
  caso), C5 y C8 en verde, con `FileStore` y con `PostgresStore`
  · **Verifica:** el comando de este criterio (salida sin `FAIL`)
- **C10** · Dado el pack de `capausuario_nicho_juridico/lib/pack.ts` (`MemoryStore`, `LocalStorage` en una carpeta
  temporal, `LocalGateway`) y la sesión del admin de una empresa recién registrada · Cuando llama
  `POST onboarding/sample-job` · Entonces responde 201 y el trabajo tiene `templateId` "escritura", `status`
  "documentos_cargados", `selections.mutuarias` y `selections.proyectos` iguales a los ids del primer ítem de
  `listCatalog` de cada mantenedor, y 4 archivos cuyos nombres son exactamente los de
  `capausuario_nicho_juridico/muestras/Operación de ejemplo/` que no empiezan con «Borrador» ni «Inscripciones»
  (comparados con `fs.readdir` de esa carpeta); además `pnpm --filter @capabase/core typecheck` y
  `pnpm --filter capausuario_nicho_juridico typecheck` terminan con código 0
  · **Verifica:** `capausuario_nicho_juridico/tests/muestra.test.ts` › «C10 · el nicho jurídico crea el trabajo de muestra con sus muestras/» y los dos comandos de typecheck
- **C11** · Dado el pack «con muestras», un operador creado con `entrarComoOperador` (`capabase_core/test/ayudantes/operador.ts`)
  y la cookie de soporte que devuelve `POST plataforma/orgs/<id de A>/impersonate` con `{ "motivo": "Revisión de prueba" }` ·
  Cuando con esa cookie se llama `POST onboarding/sample-job` · Entonces responde 403 con el cuerpo
  `{"error":"Tu rol no permite esta acción"}` y `GET jobs` con la sesión del admin de A sigue con `total` 0
  · **Respuesta:** issue.md §Respuestas RF-32 · P2
  · **Verifica:** `capabase_core/test/muestra.test.ts` › «C11 · la sesión de soporte no crea el trabajo de muestra»

No aplica la Regla D ni textos de pantalla: la tanda es solo backend (issue #22 «Notas», `issue.md:17`).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la ruta escribe en la base (un trabajo en `jobs` de la empresa de la sesión, con su bitácora) y en
  el almacenamiento (copias de los archivos de muestra en la carpeta del trabajo y, si el nicho la define, en su carpeta
  de entrega). Es reversible con `DELETE jobs/:id`. Nada va al orquestador ni a un proveedor de cobro. Las pruebas usan
  `MemoryStore`/`FileStore`/PGlite y `LocalStorage` en carpetas temporales, con datos inventados; los archivos de
  `muestras/` son ficticios (README del nicho). Cada trabajo de muestra cuenta para `trabajosMes` (RF-12).
- **Riesgo de seguridad:** que el trabajo quede en otra empresa (C8, C9), que una sesión de soporte o un lector escriba
  (C4, C11) o que la ruta lea un archivo que no sea de `muestras`: las rutas salen solo del pack (código del repo), nunca
  del cuerpo de la petición. Las rutas absolutas del servidor no salen en ninguna respuesta (la respuesta es solo
  `{ id }`; `PackInfo` no cambia).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/rutas.ts` y `capabase_core/src/api/handler.ts`
  (`riesgo.reglas_proyecto` y skill `reglas-proyecto` §revisor-riesgo). `capabase_core/src/bienvenida/**`, `types.ts` y
  el pack del jurídico son bajo. Lo subiría además tocar `capabase_core/src/engine/**` o `src/auth/**` (fuera de alcance).
  Nunca auto-merge.
- **S1** · La forma `muestras: { templateId: string; files: string[] }` (rutas absolutas) es técnica: RF-32 solo dice que
  el pack declara `muestras` (archivos ficticios del repo); hace falta la plantilla porque `createJob` la exige, y las
  rutas absolutas siguen el patrón de `docxPath` del pack jurídico (`path.join(process.cwd(), …)`). Aceptado
  («Todas las demás preguntas: se acepta el supuesto», `issue.md:73`).
- **S2** · Para los `requires` de la plantilla se usa el primer ítem del mantenedor de la empresa (la semilla del pack en
  una empresa nueva); si no hay ítem y es obligatorio, se responde el 400 que ya da `createJob` («Elige …»). Fuente:
  `createJob` en `capabase_core/src/engine/capabase.ts:643-646` y `capausuario_nicho_juridico/tests/flujo-escritura.test.ts`,
  que arma el trabajo con las muestras de la misma forma.
- **S3** · 201 y cuerpo `{ "id" }`: RF-32 dice «devuelve su id»; 201 es lo que responde hoy `POST jobs` al crear un trabajo.
- **S4** · El trabajo de muestra del jurídico lleva la ODE, la hoja resumen, la resolución del subsidio y el anexo; el
  borrador de notaría es para el cotejo y las inscripciones del Conservador para el informe final de cierre. Fuente:
  `capausuario_nicho_juridico/README.md` (sección de `muestras/`) y `tests/flujo-escritura.test.ts`, que excluye esos dos.
- **S5** · El bloque 5 de esta tanda (RF-31) crea también archivos en `capabase_core/src/bienvenida/` y rutas
  `onboarding/*` en `rutas.ts` y `handler.ts`; esta spec usa un archivo propio (`muestra.ts`) y una sola ruta. Las dos
  specs comparten `rutas.ts`, `handler.ts` y la matriz de aislamiento en el mismo bloque.
- **S6** · El 403 de la sesión de soporte (C11) ya lo da el handler antes de llegar a la acción (RF-17,
  `handler.ts:386-388`); el 403 del lector (C4) lo da `createJob` con `requireRole(s, "editor")` (`capabase.ts:639`). La
  respuesta RF-32 · P2 coincide con ambos: no hace falta un chequeo de rol nuevo.

## 7. Preguntas abiertas
- Ninguna. P1 (texto del 404) y P2 (roles) quedaron respondidas en `issue.md` §Respuestas RF-32 · P1 y P2 y están
  aplicadas en C3, C4 y C11.

## 8. Fuera de la Spec
- El nombre del trabajo de muestra (hoy sale el nombre por omisión de `createJob`: «<plantilla> — <fecha>») y si se puede
  pedir más de un trabajo de muestra: RF-32 no lo dice; cada llamada crea uno nuevo y cuenta para `trabajosMes` (RF-12).
- El texto «Probar con un documento de muestra» del diseño §11 es de la pantalla (RF-37), fuera de esta tanda solo backend.

---

<!-- 01-spec-RF-33.md -->
# Spec · tarea 22 · RF-33 · Secuencia de correos de bienvenida (bloque 5 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 5 «bienvenida» (RF-31, RF-32, RF-33; no base) · esta spec cubre solo RF-33 · **rehecha con las
  «Respuestas» de smorales-ia** (`issue.md` §Respuestas, 06-12): RF-33 · P1–P6, INT-1 · P1, RF-31 · P2 y la regla común de
  suspensión (`issue.md:21`).

## 1. Objetivo
Quien crea una cuenta recibe el aviso `bienvenida` en ese momento. Después, la tarea diaria `bienvenida` deja las marcas
de los pasos hechos y manda a cada admin, con su nombre, el recordatorio del día 3 si la empresa aún no genera un
documento; la tarea diaria `prueba` avisa 3 días antes del fin de la prueba, cierra la prueba vencida (cuenta suspendida en
solo lectura) y emite `prueba_terminada`. Es lógica del núcleo; la reciben la persona que crea la cuenta y los admins de la
empresa (app y correo).

## 2. Contexto (fuentes)
- **RF-33** (Spec §1.8, línea 129): eventos `bienvenida` (al crear la cuenta), `bienvenida_recordatorio` (día 3 sin trabajo
  generado), `prueba_por_terminar` (3 días antes) y `prueba_terminada`, emitidos por la tarea `bienvenida` y la tarea
  `prueba`. Sin ⚠ en el mapa (`docs/brain/spec-mapa.md:81`).
- **RF-30** (Spec §1.7, tabla «Textos de avisos»): textos y destinatarios de los cuatro eventos, ya en
  `capabase_core/src/avisos/textos.ts:27-58` y en el catálogo `capabase_core/src/avisos/catalogo.ts:40-47` (medido:
  `bienvenida` → `usuario`; los otros tres → `admins`; los cuatro por app y correo; `prueba_terminada` no apagable).
- **RF-25 · RF-29** (Spec §1.7): `avisos.emitir(evento, datos)` con clave evento + empresa + persona + período
  (`capabase_core/src/avisos/avisos.ts:116-156`); para `admins` hoy arma un solo texto y lo manda a todos los admins (`:174-175`).
- **RF-28** (Spec §1.7): `prueba` y `bienvenida` son tareas diarias. `01-spec-RF-28.md` (rehecha) deja el único cierre de
  prueba en `cerrarPruebas({ store, suscripciones }, ahora)` → `{ suspendidas }` de `capabase_core/src/tareas/prueba.ts`
  (líneas 78-82 y 127), la clase `Tareas` con los cuerpos conectados en `engine/capabase.ts` (línea 135) y deja a esta RF
  cambiar la entrada `prueba` y dar cuerpo a `bienvenida` (§3 NO, líneas 106-109).
- **RF-31** (Spec §1.8): `01-spec-RF-31.md` (rehecha) crea en `capabase_core/src/bienvenida/estado.ts`
  `tieneTrabajoGenerado(store, orgId)` («marca o cálculo», líneas 58-60) y `marcarPasosHechos(store, orgId)` (líneas 62-65),
  y el tipo `Org.bienvenida` con `equipoHecho?` y `primerTrabajoHecho?` (línea 80); su §3 NO (líneas 85-87) deja a esta RF
  llamarlas desde la tarea `bienvenida`.
- **RF-11 · RF-13** (Spec §1.4): `suspendida` con motivo `fin_prueba`; `CAPABASE_DIAS_PRUEBA` (14 por omisión); suspendida =
  solo lectura. **RN-02** (Spec §1.1): nada se borra por fin de la prueba. **RN-06** (textos fijos) · **RN-09** (sin correo
  el sistema funciona igual). **RF-35** (Spec §1.9): rutas `/bienvenida` y `/configuracion/plan`.
- **ADR-034** (capa estructural propia) · **ADR-002** (todo en el núcleo) · **ADR-010** (dato ausente sale `______`).
- **Respuestas** (`issue.md` §Respuestas), todas aplicadas:
  RF-33 · P1 (`issue.md:64`: archivo `tareas/tareas.ts`; un solo cierre, el de RF-28; `prueba` llama a `bienvenida/secuencia.ts`
  que emite el aviso previo, llama al cierre y emite `prueba_terminada` con `detalle: { suspendidas }`; cada corrida emite
  `prueba_terminada` a toda `suspendida (fin_prueba)` con `pruebaHasta` en los últimos 7 días, período = `pruebaHasta`) ·
  P2 (`:65`, solo `prueba_terminada`, sin `cuenta_suspendida`; también `:21` y `:40`) · P3 (`:66` = RF-31 · P2, `:57`) ·
  P4 (`:67`, un recordatorio por admin con su nombre; `emitir` con `admins` y `datos.uid` limita a ese admin) · P5 (`:68`,
  ventana `createdAt + 72 h ≤ ahora < createdAt + 7 días`, período «dia3») · P6 (`:69`, «1 día» en `armarTexto`) ·
  INT-1 · P1 (`:70`, marcas que escribe solo la tarea diaria `bienvenida`) · demás supuestos aceptados (`:73`).
- Código medido (FA-48), 06-12: nada en `capabase_core/src` emite `bienvenida`, `bienvenida_recordatorio`,
  `prueba_por_terminar` ni `prueba_terminada` (Grep `emitir\(`: solo `contrasena_cambiada`, `invitacion`,
  `recuperar_contrasena`, `verificar_correo`, `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso`; ninguno a
  `admins` con `uid`). `Capabase.register` (`engine/capabase.ts:309-314`) crea la cuenta y espera `verificacion.enviar`, que
  no lanza (`cuentas/verificacion.ts:45-52`); la cuenta demo usa `createAccount` sin `register` (`:244`). `diasPrueba()` de
  `plataforma/suscripciones.ts:21` no está exportada; `Suscripciones` es privada en el motor (`capabase.ts:146`). El botón del
  correo de estos eventos es «Abrir {producto}» (`avisos/correo.ts:108-119`). No existen `capabase_core/src/bienvenida/` ni
  `capabase_core/src/tareas/`.
- Hermanas: `01-spec-RF-23.md` y `01-spec-RF-32.md` dejan a esta RF la secuencia de bienvenida y los avisos de la prueba;
  `01-spec-RF-28.md` y `01-spec-RF-31.md`, lo citado arriba. Todo está en el SÍ.

## 3. Alcance
**SÍ**
- Al crear la cuenta con `POST auth/register`: emitir `bienvenida` a la persona que la crea con `{nombre}` (su nombre),
  `{empresa}`, `{dias}` (días de prueba de `CAPABASE_DIAS_PRUEBA`, 14 si falta) y `{enlace}` = `CAPABASE_APP_URL` +
  `/bienvenida`, después del correo de verificación. Un error al emitirlo no hace fallar el registro: va a `console.error`
  sin el correo de la persona.
- `capabase_core/src/bienvenida/secuencia.ts` exporta `tareaBienvenida(deps, ahora)` (`deps = { store, avisos }`) y
  `tareaPrueba(deps, ahora)` (`deps = { store, avisos, suscripciones }`) → `{ suspendidas: <n> }`.
- `tareaBienvenida`: por cada empresa, llama a `marcarPasosHechos(store, orgId)` de RF-31; y si
  `createdAt + 72 h ≤ ahora < createdAt + 7 días` y `tieneTrabajoGenerado(store, orgId)` es `false`, emite
  `bienvenida_recordatorio` una vez por cada admin de la empresa con su `uid`, su `{nombre}`, `periodo: "dia3"` y `{enlace}` =
  `CAPABASE_APP_URL` + `/bienvenida`. · Respuestas RF-33 · P3, P4, P5 e INT-1 · P1.
- `tareaPrueba`, en este orden: (1) a cada empresa con suscripción en `prueba` y `pruebaHasta − 72 h ≤ ahora < pruebaHasta`,
  emite `prueba_por_terminar` a sus admins con `{dias}` (días restantes redondeados hacia arriba), `{empresa}`, `{fecha}`
  (día de `pruebaHasta` en America/Santiago con `formatDateLong`), `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan` y
  `periodo` = `pruebaHasta`; (2) llama a `cerrarPruebas({ store, suscripciones }, ahora)` de RF-28 y devuelve sus
  `{ suspendidas }`; (3) a cada suscripción `suspendida` con `suspendidaPor: "fin_prueba"` y `pruebaHasta` entre `ahora − 7 días`
  y `ahora`, emite `prueba_terminada` a sus admins con `{empresa}`, `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan` y
  `periodo` = `pruebaHasta`. · Respuesta RF-33 · P1.
- Al cerrar la prueba solo sale `prueba_terminada`: nunca `cuenta_suspendida`. Nada se borra (RN-02). · Respuesta RF-33 · P2.
- Las suscripciones `activa`, `pago_pendiente` y `suspendida` por otro motivo no reciben `prueba_por_terminar` ni
  `prueba_terminada` ni cambian. Una empresa sin suscripción recibe la de prueba desde ahora (`Suscripciones.deEmpresa`) y no
  se suspende en esa corrida.
- Las entradas `prueba` y `bienvenida` de la lista de tareas de RF-28 llaman a `tareaPrueba` y a `tareaBienvenida` con el
  `ahora` de la corrida; el `detalle` de `prueba` sigue `{ suspendidas: <n> }`. · Respuesta RF-33 · P1.
- `avisos.emitir`: con un evento de destinatarios `admins` y `datos.uid`, crea los avisos y manda el correo solo a ese admin;
  si `datos.uid` no es un admin de esa empresa, rechaza sin crear nada. Sin `datos.uid`, todo sigue igual. · Respuesta RF-33 · P4.
- `armarTexto` de `avisos/textos.ts`: cuando la plantilla trae «{dias} días» y `dias` vale el número 1, escribe «1 día». Las
  plantillas no cambian. · Respuesta RF-33 · P6.
- Ajustar las pruebas existentes que cuentan o recorren los correos tras `POST auth/register` (§4): el correo «Tu cuenta en
  Producto Prueba está lista» pasa a ser el segundo, tras «Confirma tu correo».

**NO**
- El endpoint `POST plataforma/tareas`, su Bearer, el candado, el resumen y la corrida al arrancar (→ #22 RF-28 · Spec §1.7;
  en el SÍ de `01-spec-RF-28.md`, líneas 48-75).
- El cierre de la prueba en sí (`cerrarPruebas` y el método de `Suscripciones` con la regla dentro del `update`) (→ #22 RF-28 ·
  Spec §1.7; `01-spec-RF-28.md` líneas 78-82). Esta RF no crea otro cierre ni toca `plataforma/suscripciones.ts`.
- `GET onboarding`, `skip`, `hide`, el cálculo de los pasos, `tieneTrabajoGenerado`, `marcarPasosHechos` y el tipo
  `Org.bienvenida` (→ #22 RF-31 · Spec §1.8; `01-spec-RF-31.md` §3 SÍ y §4). Aquí solo se llaman.
- `POST onboarding/sample-job` y `muestras` del pack (→ #22 RF-32 · Spec §1.8; en el SÍ de `01-spec-RF-32.md`).
- La mora, `pago_fallido`, `cuenta_reactivada` y la suspensión por impago con su `cuenta_suspendida` (→ #22 RF-23 · Spec §1.6;
  en el SÍ de `01-spec-RF-23.md`).
- El criterio «invitación anulada, corre la tarea, `limpieza` 8 días después, `equipo.hecho` sigue `true`» (→ #22 INT-1;
  lo pide `issue.md:70` «INT-1 suma un criterio»).
- Emitir `bienvenida` al crear la cuenta demo (`capabase.ts:244`) o al aceptar una invitación.
- Cambiar las plantillas de `TEXTOS_AVISOS`, el catálogo, `avisos/correo.ts` (botón), las preferencias o
  `Avisos.reintentar`.
- Pantallas, franjas, rutas nuevas en `capabase_core/src/api/**`, el SDK o una fila de bitácora al cerrar la prueba: la
  tanda es solo backend (`issue.md:17`) y RF-33 no los pide.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/bienvenida/secuencia.ts` | crear | Aviso `bienvenida` de una cuenta nueva; `tareaBienvenida(deps, ahora)` (marcas y recordatorio por admin); `tareaPrueba(deps, ahora)` (aviso previo, `cerrarPruebas`, `prueba_terminada` de los últimos 7 días); enlaces con `CAPABASE_APP_URL` |
| `capabase_core/src/engine/capabase.ts` | modificar | `register` emite `bienvenida` después de `verificacion.enviar` (error a `console.error` sin el correo); los cuerpos `prueba` y `bienvenida` de `tareas` llaman a `tareaPrueba` y `tareaBienvenida`; nada más |
| `capabase_core/src/tareas/tareas.ts` | modificar | Solo si RF-28 declaró ahí los cuerpos de las entradas: `prueba` y `bienvenida` llaman a las funciones de `secuencia.ts` |
| `capabase_core/src/avisos/avisos.ts` | modificar | `emitir`: destinatarios `admins` con `datos.uid` → solo ese admin; rechaza si no es admin de la empresa |
| `capabase_core/src/avisos/textos.ts` | modificar | `armarTexto`: «{dias} días» con `dias` = 1 → «1 día» |
| `capabase_core/test/bienvenida-secuencia.test.ts` | crear | Pruebas de C1..C25 (`MemoryStore`, correo doble, reloj fijo, sin red) |
| `capabase_core/test/verificacion.test.ts` | modificar | Solo las aserciones de correos tras `auth/register`: C1 (línea 121), C8 (líneas 227-229) y C9 (línea 253) suman el correo `bienvenida` |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | Solo C4 (líneas 307-342: 5 correos, «Tu cuenta en Producto Prueba está lista» en segundo lugar), C5 (líneas 348-349: los tokens salen de los correos con token) y C6 (líneas 391-396: el reintento también reenvía el correo `bienvenida` pendiente) |
| `capabase_core/test/integracion-consola.test.ts` | modificar | Solo C13 (línea 220): los correos de Ana tras la suspensión se toman sin el de verificación ni el de `bienvenida` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes: pack con `productName` «Producto Prueba»; `CAPABASE_APP_URL=https://app.prueba.test`; sin
`CAPABASE_DIAS_PRUEBA` salvo donde se dice; correo doble que guarda cada `enviar({ para, asunto, texto, html })`; reloj fijo
con `vi.setSystemTime`. Empresa A «Empresa Prueba» creada con `POST auth/register` a las `2026-12-01T12:00:00.000Z` por «Ana
Prueba» (`ana@prueba.test`, admin), con un editor «Beto Prueba» (`beto@prueba.test`) insertado en `users`. «Avisos de A» =
la colección `avisos` de `store.paraEmpresa(A)`. `deps` = `{ store: app.store, avisos: app.avisos, suscripciones: new
Suscripciones(app.store) }`. «Tarea `bienvenida` con `ahora = t`» = `tareaBienvenida(deps, new Date(t))` de
`capabase_core/src/bienvenida/secuencia.ts` con el reloj en `t`; igual «tarea `prueba`» con `tareaPrueba`.

*Al crear la cuenta*
- **C1** · Dado el reloj en `2026-12-01T12:00:00.000Z` · Cuando se llama `POST auth/register` con `{ orgName: "Empresa
  Prueba", name: "Ana Prueba", email: "ana@prueba.test", password: "secreta123" }` · Entonces responde 201; los avisos de A
  tienen exactamente 2 registros `bienvenida` (canal `app` y `correo`) con `uid` de Ana, asunto «Tu cuenta en Producto Prueba
  está lista» y cuerpo «Hola Ana Prueba. Creaste la cuenta de Empresa Prueba. Tienes 14 días de prueba con todas las
  funciones. Te dejamos los primeros pasos en https://app.prueba.test/bienvenida.»; el correo doble recibió 2 mensajes para
  `ana@prueba.test`: primero «Confirma tu correo» y después «Tu cuenta en Producto Prueba está lista», cuyo `html` trae
  `href="https://app.prueba.test/bienvenida"` y el texto «Abrir Producto Prueba»
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C1 · crear la cuenta emite bienvenida»
- **C2** · Dado `CAPABASE_DIAS_PRUEBA=7` · Cuando se llama `POST auth/register` como en C1 · Entonces el cuerpo del registro
  `bienvenida` de canal `app` contiene «Tienes 7 días de prueba con todas las funciones.»
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C2 · los días de la bienvenida salen de CAPABASE_DIAS_PRUEBA»
- **C3** · Dado `CAPABASE_DIAS_PRUEBA=1` · Cuando se llama `POST auth/register` como en C1 · Entonces el cuerpo del registro
  `bienvenida` de canal `app` contiene «Tienes 1 día de prueba con todas las funciones.» y no contiene «1 días»
  · **Respuesta:** issue.md §Respuestas RF-33 · P6
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C3 · con un día de prueba dice 1 día»
- **C4** · Dado `app.avisos.emitir` espiado para que rechace solo con el evento `bienvenida` y `console.error` espiado ·
  Cuando se llama `POST auth/register` como en C1 · Entonces responde 201 con su cookie de sesión, `GET auth/me` con esa cookie
  responde 200, `console.error` se llamó al menos una vez y ninguno de sus argumentos contiene `ana@prueba.test`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C4 · un error del aviso no impide crear la cuenta»

*Tarea `bienvenida`*
- **C5** · Dado A sin trabajos · Cuando se corre la tarea `bienvenida` con `ahora = 2026-12-04T11:59:59.000Z` y después con
  `ahora = 2026-12-04T12:00:00.000Z` · Entonces tras la primera no hay registros `bienvenida_recordatorio` en los avisos de A;
  tras la segunda hay exactamente 2 (app y correo), ambos con `uid` de Ana y ninguno de Beto, asunto «Tu primer documento en
  Producto Prueba» y cuerpo «Hola Ana Prueba. Aún no generas tu primer documento. Puedes probar con un documento de muestra
  en https://app.prueba.test/bienvenida.»
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C5 · recordatorio del día 3 a los admins»
- **C6** · Dado A sin trabajos y con una segunda admin «Carla Prueba» (`carla@prueba.test`, `role: "admin"`) insertada en
  `users` · Cuando se corre la tarea `bienvenida` con `ahora = 2026-12-04T12:00:00.000Z` · Entonces los avisos de A tienen
  exactamente 4 registros `bienvenida_recordatorio`: 2 con `uid` de Ana y cuerpo que empieza «Hola Ana Prueba.» y 2 con `uid`
  de Carla y cuerpo que empieza «Hola Carla Prueba.»; el correo doble recibió un «Tu primer documento en Producto Prueba» para
  `ana@prueba.test` con texto que empieza «Hola Ana Prueba.» y uno para `carla@prueba.test` con texto que empieza «Hola Carla
  Prueba.» · **Respuesta:** issue.md §Respuestas RF-33 · P4
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C6 · cada admin recibe el recordatorio con su nombre»
- **C7** · Dado A como queda en C5 · Cuando se corre la tarea `bienvenida` otra vez con `ahora = 2026-12-04T12:00:00.000Z`,
  luego con `2026-12-05T06:00:00.000Z` y luego con `2026-12-07T12:00:00.000Z` · Entonces los registros
  `bienvenida_recordatorio` de A siguen siendo 2 y el correo doble no recibió más mensajes con asunto «Tu primer documento en
  Producto Prueba» · **Respuesta:** issue.md §Respuestas RF-33 · P5
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C7 · el recordatorio sale una sola vez»
- **C8** · Dado A sin trabajos y sin recordatorio previo · Cuando la primera corrida de la tarea `bienvenida` es con
  `ahora = 2026-12-05T12:00:00.000Z` (96 h desde la creación) · Entonces los avisos de A tienen exactamente 2 registros
  `bienvenida_recordatorio` con `uid` de Ana · **Respuesta:** issue.md §Respuestas RF-33 · P5
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C8 · si la tarea no corrió el día 3, sale en la siguiente»
- **C9** · Dado A sin trabajos y sin recordatorio previo · Cuando la primera corrida de la tarea `bienvenida` es con
  `ahora = 2026-12-08T12:00:00.000Z` (168 h desde la creación) · Entonces no se agrega ningún registro
  `bienvenida_recordatorio` · **Respuesta:** issue.md §Respuestas RF-33 · P5
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C9 · pasados 7 días no hay recordatorio»
- **C10** · Dado A con un trabajo en `jobs` con `status: "pendiente_revision"` y un elemento en `outputs`, y otra empresa B
  «Otra Empresa» (admin `admin@otra.test`) creada a la misma hora con un trabajo `status: "documentos_cargados"` y `outputs: []`
  · Cuando se corre la tarea `bienvenida` con `ahora = 2026-12-04T12:00:00.000Z` · Entonces A no tiene registros
  `bienvenida_recordatorio` y B tiene exactamente 2 · **Respuesta:** issue.md §Respuestas RF-33 · P3 (= RF-31 · P2)
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C10 · un trabajo con documentos en cualquier estado evita el recordatorio»
- **C11** · Dado A sin trabajos y con su registro de `orgs` con `bienvenida: { primerTrabajoHecho: true }` · Cuando se corre la
  tarea `bienvenida` con `ahora = 2026-12-04T12:00:00.000Z` · Entonces A no tiene registros `bienvenida_recordatorio`
  · **Respuesta:** issue.md §Respuestas RF-33 · P3 e INT-1 · P1
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C11 · la marca de primer trabajo evita el recordatorio»
- **C12** · Dado A con un trabajo con un elemento en `outputs` y con Beto en `users`, y B «Otra Empresa» recién creada sin
  trabajos ni otras personas · Cuando se corre la tarea `bienvenida` con `ahora = 2026-12-02T12:00:00.000Z`; se borran el
  trabajo de A y a Beto; y se corre otra vez con `ahora = 2026-12-04T12:00:00.000Z` · Entonces tras la primera el registro de
  `orgs` de A tiene `bienvenida.equipoHecho: true` y `bienvenida.primerTrabajoHecho: true` y el de B no tiene ninguna de las
  dos marcas; tras la segunda A conserva las dos marcas y no tiene registros `bienvenida_recordatorio`
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C12 · la tarea deja las marcas de los pasos hechos»

*`avisos.emitir` a un admin y `armarTexto`*
- **C13** · Dado A con Ana y Carla admins y Beto editor, y B con su admin · Cuando se llama `app.avisos.emitir(
  "bienvenida_recordatorio", { orgId: A, periodo: "dia3", uid: <id de Carla>, nombre: "Carla Prueba", enlace:
  "https://app.prueba.test/bienvenida" })`; después con `uid: <id de Beto>`; después con `uid: <id del admin de B>` · Entonces
  la primera crea exactamente 2 registros, ambos con `uid` de Carla, y el correo doble recibió 1 mensaje, para
  `carla@prueba.test`; la segunda y la tercera rechazan y no crean registros en los avisos de A ni de B
  · **Respuesta:** issue.md §Respuestas RF-33 · P4
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C13 · un aviso a admins con uid va solo a ese admin»
- **C14** · Dado `TEXTOS_AVISOS` y `armarTexto` de `capabase_core/src/avisos/textos.ts` · Cuando se arma
  `prueba_por_terminar` con `{ dias: 1 }`, con `{ dias: 2 }` y con `{ dias: 3 }` · Entonces los asuntos son «Tu prueba termina
  en 1 día», «Tu prueba termina en 2 días» y «Tu prueba termina en 3 días», y `TEXTOS_AVISOS.prueba_por_terminar.asunto` sigue
  siendo «Tu prueba termina en {dias} días» · **Respuesta:** issue.md §Respuestas RF-33 · P6
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C14 · un día en singular sin cambiar la plantilla»

*Tarea `prueba`*
- **C15** · Dado A con la suscripción en `prueba` y `pruebaHasta: "2026-12-15T12:00:00.000Z"` · Cuando se corre la tarea
  `prueba` con `ahora = 2026-12-12T11:59:59.000Z` y después con `ahora = 2026-12-12T12:00:00.000Z` · Entonces tras la primera no
  hay registros `prueba_por_terminar`; tras la segunda hay exactamente 2 (app y correo), con `uid` de Ana y ninguno de Beto,
  asunto «Tu prueba termina en 3 días» y cuerpo «La prueba de Empresa Prueba en Producto Prueba termina el 15 de diciembre de
  2026. Para seguir generando documentos, elige un plan en https://app.prueba.test/configuracion/plan. Tus datos se
  conservan.»; la suscripción sigue en `prueba` y la tarea devolvió `{ suspendidas: 0 }`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C15 · aviso 3 días antes del fin de la prueba»
- **C16** · Dado A como queda en C15 · Cuando se corre la tarea `prueba` con `ahora = 2026-12-12T12:00:00.000Z`, luego con
  `2026-12-13T12:00:00.000Z` y luego con `2026-12-15T11:59:59.000Z` · Entonces los registros `prueba_por_terminar` de A siguen
  siendo 2, no hay registros `prueba_terminada` y la suscripción sigue en `prueba`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C16 · el aviso previo sale una sola vez»
- **C17** · Dado A en `prueba` con `pruebaHasta: "2026-12-15T12:00:00.000Z"` y sin avisos de prueba · Cuando la primera
  corrida de la tarea `prueba` es con `ahora = 2026-12-14T16:00:00.000Z` (faltan 20 h) · Entonces hay exactamente 2 registros
  `prueba_por_terminar` con asunto «Tu prueba termina en 1 día» y el correo doble recibió un mensaje con ese asunto para
  `ana@prueba.test` · **Respuesta:** issue.md §Respuestas RF-33 · P6
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C17 · a 20 horas del fin el asunto dice 1 día»
- **C18** · Dado A como queda en C16, con un trabajo en `jobs` de A · Cuando se corre la tarea `prueba` con
  `ahora = 2026-12-15T12:00:00.000Z` · Entonces devuelve `{ suspendidas: 1 }`; la suscripción de A queda `estado:
  "suspendida"` con `suspendidaPor: "fin_prueba"`; hay exactamente 2 registros `prueba_terminada` (app y correo) con `uid` de
  Ana, asunto «Tu prueba terminó» y cuerpo «La prueba de Empresa Prueba terminó. Tu cuenta quedó en solo lectura: puedes ver y
  exportar tus datos. Para seguir, elige un plan en https://app.prueba.test/configuracion/plan.»; no hay registros
  `cuenta_suspendida`; `GET account` con la sesión de Ana responde 200 con `estado: "suspendida"` y `motivoSuspension:
  "fin_prueba"`; `jobs` de A sigue con 1 registro · **Respuesta:** issue.md §Respuestas RF-33 · P1 y P2
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C18 · al vencer la prueba la cuenta queda en solo lectura y avisa»
- **C19** · Dado A como queda en C18 · Cuando se corre la tarea `prueba` otra vez con `ahora = 2026-12-15T12:00:00.000Z` y
  después con `2026-12-16T12:00:00.000Z` · Entonces las dos devuelven `{ suspendidas: 0 }`, los registros `prueba_terminada`
  de A siguen siendo 2 y la suscripción sigue `suspendida` con `suspendidaPor: "fin_prueba"`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C19 · el cierre de la prueba no se repite»
- **C20** · Dado A en `prueba` con `pruebaHasta: "2026-12-15T12:00:00.000Z"` y sin avisos de prueba · Cuando la primera
  corrida de la tarea `prueba` es con `ahora = 2026-12-16T12:00:00.000Z` · Entonces A queda `suspendida` con `suspendidaPor:
  "fin_prueba"`, con 2 registros `prueba_terminada` y ningún `prueba_por_terminar`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C20 · si la prueba ya venció no se avisa que va a terminar»
- **C21** · Dado A con la suscripción ya `suspendida` con `suspendidaPor: "fin_prueba"` y `pruebaHasta:
  "2026-12-10T12:00:00.000Z"`, y B «Otra Empresa» igual con `pruebaHasta: "2026-12-08T12:00:00.000Z"`, ambas sin avisos de
  prueba · Cuando se corre la tarea `prueba` con `ahora = 2026-12-16T12:00:00.000Z` y otra vez con el mismo `ahora` · Entonces
  A tiene exactamente 2 registros `prueba_terminada` (6 días después del fin) y B ninguno (8 días después del fin), tras las dos
  corridas · **Respuesta:** issue.md §Respuestas RF-33 · P1
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C21 · prueba_terminada se recupera dentro de 7 días»
- **C22** · Dado cuatro empresas con su admin: B `activa`, C `pago_pendiente` y D `suspendida` con `suspendidaPor:
  "operador"`, las tres con `pruebaHasta: "2026-12-15T12:00:00.000Z"`, y E en `prueba` con `pruebaHasta:
  "2026-12-29T12:00:00.000Z"` · Cuando se corre la tarea `prueba` con `ahora = 2026-12-14T12:00:00.000Z` y con
  `ahora = 2026-12-16T12:00:00.000Z` · Entonces B, C, D y E conservan su `estado` y su `suspendidaPor`, y ninguna tiene
  registros `prueba_por_terminar`, `prueba_terminada` ni `cuenta_suspendida`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C22 · solo las cuentas en prueba reciben la secuencia de prueba»
- **C23** · Dado una empresa F «Empresa Antigua» con su admin insertados en `orgs` y `users` con `createdAt:
  "2026-01-01T12:00:00.000Z"` y sin registro en `suscripciones` · Cuando se corre la tarea `prueba` con
  `ahora = 2026-12-10T12:00:00.000Z` · Entonces F tiene una suscripción en `prueba` con `pruebaHasta:
  "2026-12-24T12:00:00.000Z"` y ningún registro `prueba_por_terminar` ni `prueba_terminada`
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C23 · una empresa sin suscripción no se suspende»

*Conexión y suite*
- **C24** · Dado `CAPABASE_CRON_SECRET` con un valor inventado de prueba, el motor creado con el reloj en
  `2026-12-01T12:00:00.000Z` y A en `prueba` con `pruebaHasta: "2026-12-15T12:00:00.000Z"` · Cuando se pone el reloj en
  `2026-12-16T12:00:00.000Z` y se llama `POST plataforma/tareas` con `Authorization: Bearer <ese valor>` · Entonces responde
  200; su resumen trae la entrada `{ tarea: "prueba", frecuencia: "diaria", estado: "corrida", detalle: { suspendidas: 1 } }`
  y la entrada `bienvenida` con `estado: "corrida"`; A queda `suspendida` con `suspendidaPor: "fin_prueba"` y 2 registros
  `prueba_terminada` · **Respuesta:** issue.md §Respuestas RF-33 · P1
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C24 · POST plataforma/tareas corre prueba y bienvenida»
- **C25** · Dado el cambio construido · Cuando se buscan en `capabase_core/src/bienvenida/secuencia.ts` los textos
  `cerrarPruebas`, `tieneTrabajoGenerado`, `marcarPasosHechos` y `.update(` · Entonces los tres primeros aparecen al menos una
  vez y `.update(` no aparece (un solo cierre de prueba y un solo cálculo, los de RF-28 y RF-31)
  · **Respuesta:** issue.md §Respuestas RF-33 · P1 y P3
  · **Verifica:** `capabase_core/test/bienvenida-secuencia.test.ts` › «C25 · la secuencia reutiliza el cierre y el cálculo» (lee el archivo como texto)
- **C26** · Dado el cambio construido · Cuando se corre `pnpm --filter @capabase/core test` (en la nube, antes:
  `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) y luego
  `git diff origin/dev...HEAD -- capabase_core/test/verificacion.test.ts capabase_core/test/integracion-cuentas.test.ts capabase_core/test/integracion-consola.test.ts ':(exclude).fabrica' | grep -c '^-.*it("'`
  · Entonces la suite termina con código 0 (incluidos `verificacion.test.ts`, `integracion-cuentas.test.ts`,
  `integracion-consola.test.ts`, `avisos-registro.test.ts` y `aislamiento.test.ts`) y el `grep -c` imprime `0` (no se quitó
  ningún caso existente)
  · **Verifica:** los dos comandos de este criterio

No aplica la Regla D ni textos de pantalla: la tanda es solo backend (`issue.md:17`).

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** los correos a personas reales no se pueden retirar. En producción, la primera corrida
  de `prueba` tras desplegar suspende (cierre de RF-28) toda prueba ya vencida; esta RF les manda `prueba_terminada` solo a
  las que vencieron en los últimos 7 días: las más viejas quedan suspendidas sin correo. La primera corrida de `bienvenida`
  manda el recordatorio a toda empresa creada hace entre 3 y 7 días sin documentos, y escribe las marcas en `orgs` de toda
  empresa que ya invitó o generó (no se borran). Conviene que smorales-ia cuente antes cuántas empresas caen en cada grupo.
  Nada se borra (RN-02). Las pruebas usan `MemoryStore`, reloj fijo, datos inventados y el correo doble.
- **Riesgo de seguridad:** sin rutas nuevas. El cambio de `emitir` acota un aviso a un admin de la empresa y rechaza un `uid`
  de otra empresa o de otro rol (C13): ningún aviso cruza empresas (RN-01). Ningún log con el correo de una persona (C4).
  Hoy ningún emisor pasa `uid` a un evento de `admins` (Grep `emitir\(`), así que nada existente cambia.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts` y `capabase_core/src/tareas/tareas.ts`
  (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto` «revisor-riesgo»); la tanda completa ya es alta.
  `bienvenida/**`, `avisos/**` y los tests no lo bajan. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · `bienvenida` se emite en `register`, no en la tarea diaria: RF-33 dice «(al crear la cuenta)». Su `{dias}` sale de
  la suscripción recién creada (días entre `periodoInicio` y `pruebaHasta`, que valen `CAPABASE_DIAS_PRUEBA`), porque
  `diasPrueba()` no está exportada y esta RF no toca `plataforma/suscripciones.ts` (`issue.md:64`). Aceptado por `issue.md:73`.
- **S2** · «3 días antes» = desde `pruebaHasta − 72 h` hasta antes de `pruebaHasta`; `{dias}` = días restantes redondeados
  hacia arriba, como `pruebaDiasRestantes` (`plataforma/cuenta.ts:38`); `{fecha}` = día de `pruebaHasta` en America/Santiago.
  La clave lleva `pruebaHasta`: si el operador extiende la prueba (RF-16), el aviso previo sale para el nuevo fin. Aceptado
  por `issue.md:73`.
- **S3** · Enlaces: `bienvenida` y `bienvenida_recordatorio` → `/bienvenida`; `prueba_*` → `/configuracion/plan` (RF-30
  «los enlaces llevan a la pantalla indicada» y RF-35); `CAPABASE_APP_URL` sin barra final, como `plataforma/acciones.ts:25`.
  Aceptado por `issue.md:73`.
- **S4** · «Una vez por empresa» (`issue.md:68`) se cumple con la clave de RF-25 por admin con período «dia3»: cada admin lo
  recibe a lo más una vez. Un admin que entra después, todavía dentro de los 7 días y sin documentos, lo recibe en la corrida
  siguiente (ver P1).
- **S5** · «`pruebaHasta` en los últimos 7 días» = `ahora − 7 días ≤ pruebaHasta ≤ ahora`; C21 prueba 6 y 8 días, lejos del
  borde. Fuente: `issue.md:64`.
- **S6** · Las pruebas existentes que recorren los correos tras `POST auth/register` y fallarán por el correo nuevo están en
  §4 (medido: `verificacion.test.ts:121,227-229,253`, `integracion-cuentas.test.ts:309,349,394-396`,
  `integracion-consola.test.ts:220`). `avisos-registro.test.ts` vacía `avisos` antes de sembrar (`:270`) e
  `invitaciones.test.ts` y `solo-lectura.test.ts` vacían el doble tras registrar (`:97`, `:140`). Si el gate muestra otra, se
  avisa antes de tocarla (FA-128).

## 7. Preguntas abiertas
- P1 · Un admin que se suma a la empresa entre el día 3 y el día 7, sin documentos, ¿recibe el recordatorio en la corrida
  siguiente (S4) o ya no, porque la empresa lo recibió? · **Bloquea:** no (S4) · **Se resuelve con:** `issue.md:68` («una vez por
  empresa») y `:67`, respuesta de smorales-ia.

## 8. Fuera de la Spec
- Nada del issue queda fuera para RF-33: el issue no agrega comportamiento a la secuencia de bienvenida.
