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
