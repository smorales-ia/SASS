# Spec · tarea 18 · RF-01 · Acceso filtrado por empresa (`paraEmpresa`)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 1 «aislamiento por empresa» (RF-01, RF-02, RF-03; base)

## 1. Objetivo
El núcleo gana una puerta única a las colecciones por empresa: `store.paraEmpresa(orgId)`, que pone el `orgId` al
insertar, solo entrega registros de esa empresa al buscar y trata un registro de otra empresa como inexistente. El
motor (`capabase.ts`) pasa a usarla para sus colecciones por empresa, de modo que una función nueva que olvide la
comprobación manual no deje ver datos de otra empresa (RN-01). Sirve a todos los nichos; no cambia ninguna pantalla.

## 2. Contexto (fuentes)
- Spec §1.2 · **RF-01** (acceso filtrado por empresa) · **RN-01** (Spec §1.1: un dato de otra empresa se responde como si no existiera, 404). Leídas por el mapa; RF-01 sin ⚠.
- Spec §1.2 · RF-02 (filtro de igualdad en la base) y RF-03 (pruebas de aislamiento): mismo bloque 1, specs aparte; aquí solo se nombran para el NO.
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §2 (carpeta `datos/`), §3 (alcance «por empresa» de cada colección), §4.2 (`ScopedStore`: insert pone y rechaza otro `orgId`; get/update/remove «no existe» con `HttpError 404`; las comprobaciones manuales se conservan).
- Issue #18, «Notas» (`issue.md:16`): módulos nuevos en `capabase_core/src/datos/`; `capabase.ts` delega y no crece; sin dependencias nuevas.
- ADR-002 (núcleo y packs: un cambio que sirve a todos los nichos va al núcleo) · skill `reglas-proyecto` (el cambio del núcleo lleva prueba en `capabase_core/test/` y la prueba del jurídico sigue en verde) · RO-26 (solo pnpm desde la raíz) · RO-86 (fixtures inventados, nunca `idea_base/`).

## 3. Alcance
**SÍ**
- `Store` (interfaz de `capabase_core/src/store/store.ts`) gana `paraEmpresa(orgId)`, que devuelve un objeto con `collection<T>(nombre)`; lo implementan `FileStore`, `MemoryStore` y `PostgresStore`, y la lógica del acceso filtrado vive en `capabase_core/src/datos/` (Spec RF-01 · diseño §2, §4.2).
- `insert` por `paraEmpresa(B)`: un ítem sin `orgId` se guarda con `orgId = B`; un ítem con el `orgId` de otra empresa se rechaza y no se guarda (RF-01 «pone `orgId` al insertar» · diseño §4.2).
- `find` y `findOne` por `paraEmpresa(B)` (con o sin predicado) entregan solo registros con `orgId = B` (RF-01 «lo agrega al buscar»).
- `get`, `update` y `remove` por `paraEmpresa(B)` de un id que existe con `orgId = A` dan el mismo resultado que con un id que no existe; `update` rechaza con `HttpError` 404 y ni `update` ni `remove` cambian el registro de A (RF-01 · RN-01).
- El motor (`capabase_core/src/engine/capabase.ts`) abre sus colecciones por empresa que existen hoy —`jobs` (trabajos, con sus archivos y salidas dentro), `catalog_items` (mantenedores) y `org_audit` (bitácora)— solo por `paraEmpresa(...)`, nunca con `store.collection(...)` directo (RF-01 «se usan solo a través de `store.paraEmpresa(orgId)`»).
- Los mensajes y códigos que hoy da el motor ante un id de otra empresa no cambian (404 «No encontramos este documento», 404 «El ítem no existe»): las comprobaciones manuales se conservan (diseño §4.2).
- Las tres implementaciones se comportan igual: las pruebas de la colección filtrada corren con `MemoryStore`, `FileStore` y `PostgresStore` (PGlite, como `capabase_core/test/postgres-store.test.ts`).

**NO**
- El parámetro de filtro de igualdad de `Collection.find`/`findOne`, el `where data->>'campo'` y los índices de expresión en `ensureSchema()` (→ #18 RF-02, mismo bloque 1 · Spec §1.2). RF-01 solo exige el resultado observable (solo datos de la empresa); cómo se resuelve en Postgres es de RF-02.
- La matriz de aislamiento por endpoint armada desde el enrutador y la prueba de lista blanca de `store.collection` fuera de `datos/` (→ #18 RF-03, mismo bloque 1 · Spec §1.2).
- Las colecciones por empresa que aún no existen (`suscripciones`, `cobros`, `avisos`): las crean RF-11 (→ #18 bloque 5 · Spec §1.4), el cobro de la tanda B (Spec §1.6) y RF-25 (→ #18 bloque 3 · Spec §1.7), cada una ya por `paraEmpresa`.
- Pasar `users` u `orgs` a `paraEmpresa`: son colecciones globales (Spec RF-01 no las lista; diseño §3: `users` global, correo único por base, RN-08).
- Quitar las comprobaciones manuales `orgId !== s.org.id` del motor (diseño §4.2: se conservan) o cambiar sus mensajes.
- Seguridad por fila de Postgres (`set_config('app.org_id', …)`): diseño §4.4, fuera de la v1.
- Tocar `capabase_core/src/api/handler.ts`, rutas, pantallas de los nichos o `app/api/[...path]/route.ts` (no se edita, skill `reglas-proyecto`).
- Refactor vecino de `capabase.ts` (renombrar métodos, mover funciones a otros módulos), cambiar aserciones de las pruebas existentes, ni dependencias nuevas (`package.json` igual; issue «Notas»).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/datos/para-empresa.ts` | crear | colección filtrada por empresa: insert pone/rechaza `orgId`; find/findOne solo de la empresa; get/update/remove de otra empresa = inexistente |
| `capabase_core/src/store/store.ts` | modificar | `paraEmpresa(orgId)` en la interfaz `Store` |
| `capabase_core/src/store/file-store.ts` | modificar | `FileStore` y `MemoryStore` implementan `paraEmpresa` delegando en `datos/para-empresa.ts` |
| `capabase_core/src/store/postgres-store.ts` | modificar | `PostgresStore` implementa `paraEmpresa` delegando en `datos/para-empresa.ts` |
| `capabase_core/src/engine/capabase.ts` | modificar | `jobs`, `catalog_items` y `org_audit` solo por `paraEmpresa(...)`; sin crecer |
| `capabase_core/test/para-empresa.test.ts` | crear | pruebas de C1..C7 con `MemoryStore`, `FileStore` y `PostgresStore` (PGlite) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/18/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea). Datos inventados: empresas `org_a` y `org_b`, colección `jobs` con
registros `{ id: "job_a1", orgId: "org_a", name: "Trabajo A" }` y `{ id: "job_b1", orgId: "org_b", name: "Trabajo B" }`
insertados con `store.collection("jobs")`. Cada caso de C1..C6 corre una vez por implementación (`MemoryStore`,
`FileStore` en carpeta temporal, `PostgresStore` sobre PGlite), con el nombre de la implementación en el título del caso.

- **C1** · Dado un store vacío · Cuando se llama `store.paraEmpresa("org_b").collection("jobs").insert({ id: "job_b2", name: "Nuevo" })` · Entonces `store.collection("jobs").get("job_b2")` devuelve un registro con `orgId: "org_b"` y `name: "Nuevo"`
  · **Verifica:** `capabase_core/test/para-empresa.test.ts` › «C1 · insert pone el orgId de la empresa»
- **C2** · Dado un store vacío · Cuando se llama `store.paraEmpresa("org_b").collection("jobs").insert({ id: "job_x", orgId: "org_a", name: "Ajeno" })` · Entonces la promesa se rechaza y `store.collection("jobs").get("job_x")` devuelve `undefined`
  · **Verifica:** `capabase_core/test/para-empresa.test.ts` › «C2 · insert rechaza un ítem con orgId de otra empresa»
- **C3** · Dado `job_a1` y `job_b1` en `jobs` · Cuando se llama `store.paraEmpresa("org_b").collection("jobs").find()`, luego `.find(() => true)` y luego `.findOne((j) => j.name === "Trabajo A")` · Entonces los dos `find` devuelven exactamente un registro, de id `"job_b1"`, y el `findOne` devuelve `undefined`
  · **Verifica:** `capabase_core/test/para-empresa.test.ts` › «C3 · find y findOne solo entregan la empresa»
- **C4** · Dado `job_a1` en `jobs` · Cuando se llama `store.paraEmpresa("org_b").collection("jobs").get("job_a1")` y, aparte, `.get("job_no_existe")` · Entonces ambos resultados son iguales: los dos devuelven `undefined`, o los dos rechazan con un `HttpError` de `status` 404 y el mismo `message`; en ningún caso se entrega `job_a1`
  · **Verifica:** `capabase_core/test/para-empresa.test.ts` › «C4 · get de otra empresa igual que inexistente»
- **C5** · Dado `job_a1` con `name: "Trabajo A"` · Cuando se llama `store.paraEmpresa("org_b").collection("jobs").update("job_a1", (j) => { j.name = "Cambiado"; })` · Entonces la promesa se rechaza con `{ status: 404 }` y el mismo `message` que `update("job_no_existe", …)` sobre esa colección, y `store.collection("jobs").get("job_a1")` sigue con `name: "Trabajo A"`
  · **Verifica:** `capabase_core/test/para-empresa.test.ts` › «C5 · update de otra empresa responde 404 y no modifica»
- **C6** · Dado `job_a1` en `jobs` · Cuando se llama `store.paraEmpresa("org_b").collection("jobs").remove("job_a1")` y, aparte, `.remove("job_no_existe")` · Entonces ambos resultados son iguales (los dos devuelven `false`, o los dos rechazan con `HttpError` 404 y el mismo `message`) y `store.collection("jobs").get("job_a1")` sigue devolviendo el registro
  · **Verifica:** `capabase_core/test/para-empresa.test.ts` › «C6 · remove de otra empresa no borra»
- **C7** · Dado un `Capabase` con `MemoryStore` y un pack de prueba con un mantenedor, la empresa A con un trabajo `jobA` y un ítem de ese mantenedor `itemA`, y la sesión `sB` de un admin de la empresa B · Cuando `sB` llama `getJob(sB, jobA.id)`, `deleteJob(sB, jobA.id)` y `deleteCatalogItem(sB, <id del mantenedor>, itemA.id)` · Entonces las tres rechazan con `status` 404 y los mensajes «No encontramos este documento», «No encontramos este documento» y «El ítem no existe»; después, `getJob(sA, jobA.id)` devuelve el trabajo y `listCatalog(sA, <id del mantenedor>)` contiene `itemA`; y `listJobs(sB).items` y `audit(sB).items` no traen ningún registro de A (ni `jobA.id` ni eventos de A)
  · **Verifica:** `capabase_core/test/para-empresa.test.ts` › «C7 · el motor responde 404 sin tocar datos de otra empresa»
- **C8** · Dado el código de la rama · Cuando se busca una apertura directa de las colecciones por empresa en el núcleo, fuera de `datos/` · Entonces `grep -rnE 'store\.collection(<[^>]*>)?\("(jobs|catalog_items|org_audit)"' capabase_core/src --exclude-dir=datos` no imprime nada (sale con código 1) y `grep -c 'paraEmpresa(' capabase_core/src/engine/capabase.ts` imprime un número mayor que 0. Hoy el primer grep imprime 3 líneas (`capabase.ts:129`, `:132`, `:135`)
  · **Verifica:** los dos comandos, desde la raíz del repo (grep y no vitest: mide el texto del código; la prueba general con lista blanca es de RF-03)
- **C9** · Dado el código de la rama, con sus cambios commiteados · Cuando se comparan las líneas agregadas y quitadas de `capabase_core/src/engine/capabase.ts` respecto de la integración · Entonces `git diff --numstat origin/dev...HEAD -- capabase_core/src/engine/capabase.ts ':(exclude).fabrica' | awk '$1 > $2 { crece = 1 } END { if (!crece) print "NO_CRECE" }'` imprime `NO_CRECE` (agregadas ≤ quitadas; sin salida de `git diff` también imprime `NO_CRECE`) (issue «Notas»: `capabase.ts` delega y no crece)
  · **Verifica:** el comando, desde la raíz del repo tras `git fetch origin dev` (comando y no vitest: mide el tamaño del archivo contra la integración)
- **C10** · Dado el cambio completo · Cuando se corren `pnpm --filter @capabase/core test` y `pnpm --filter capausuario_nicho_juridico test` · Entonces ambos terminan con código 0 (incluidos `api.test.ts`, `core.test.ts`, `postgres-store.test.ts`, `privacidad.test.ts` y `plantillas.test.ts`: la recuperación de trabajos en `init`, `exportOrg`, `deleteOrg` y `purgeExpired` siguen pasando)
  · **Verifica:** los dos comandos desde la raíz (skill `reglas-proyecto`: «la prueba del jurídico siga en verde»; antes, `test -d node_modules || pnpm install --frozen-lockfile`)

## 6. Riesgos y supuestos
- **Riesgo de datos:** no escribe en una base real ni en el orquestador. Cambia cómo el motor lee y escribe `jobs`, `catalog_items` y `org_audit`: un error en el filtro puede ocultar datos propios (el motor deja de ver trabajos) o dejar pasar datos ajenos. C3–C7 y la prueba de RF-03 lo cubren. Ojo con las tareas de sistema que hoy recorren todas las empresas sin sesión (recuperar trabajos interrumpidos en `init`, `purgeExpired` —incluida la poda de bitácora por fecha—, `deleteOrg`, procesos en segundo plano): deben seguir haciendo lo mismo (C10), p. ej. recorriendo `orgs` y usando `paraEmpresa(org.id)`; el cómo es del constructor.
- **Riesgo de seguridad:** es la barrera de RN-01; un 404 que revele que el id existe en otra empresa (resultado distinto al de un id inexistente) viola RN-01 (C4–C7).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/**` y `capabase_core/src/datos/**` (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto` §revisor-riesgo). `store/**` y el test no lo suben por sí solos. Sin dependencias nuevas.
- **S1** · «responde 404 «no existe»» de RF-01 se lee como «igual que un registro inexistente» (RN-01: «se responde como si no existiera (404)»; diseño §4.2: «igual que si no existiera»), no como un texto nuevo «no existe»: el motor sigue dando sus mensajes actuales de 404. Fuente: Spec §1.1 RN-01 · diseño §4.2.
- **S2** · De la lista de RF-01, hoy existen como colección propia solo `jobs` (trabajos), `catalog_items` (mantenedores) y `org_audit` (bitácora); archivos y salidas viven dentro de cada trabajo (`Job.files`, `Job.outputs` en `capabase_core/src/types.ts`) y las plantillas vienen del pack (`Pack.templates`), sin colección por empresa. Fuente: Grep `collection` en `capabase_core/src` (solo `orgs`, `users`, `jobs`, `catalog_items`, `org_audit`).
- **S3** · Que `insert` rechace un ítem con otro `orgId` (y no lo sobrescriba) sale del diseño §4.2, que el issue da como supuesto; la Spec solo dice «pone `orgId`». Fuente: `issue.md:16` · diseño §4.2.
- **S4** · `paraEmpresa` va en la interfaz `Store` (la Spec escribe `store.paraEmpresa(orgId)`); hoy solo la implementan `FileStore`, `MemoryStore` y `PostgresStore` (Grep `implements Store`), así que ninguna otra implementación se rompe.

## 7. Preguntas abiertas
- P1 · ¿El mensaje del 404 de RF-01 es el literal «no existe» o «como si no existiera» con el mensaje actual de cada endpoint? · **Bloquea:** no · **Se resuelve con:** Spec §1.1 RN-01 y diseño §4.2 (ver S1: se conservan los mensajes actuales).

## 8. Fuera de la Spec
- Nada de comportamiento: lo que el issue pide para RF-01 está en Spec §1.2. La regla «`capabase.ts` no crece» sale del issue («Notas»), no de la Spec, y se mide en C9.
