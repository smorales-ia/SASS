# Spec · bloque 1/8 · aislamiento por empresa (tarea 18)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-01 · C1». -->

- **Bloque:** 1/8 · **RF:** RF-01, RF-02, RF-03 · **Base:** sí

---

<!-- 01-spec-RF-01.md -->
# Spec · tarea 18 · RF-01 · Acceso filtrado por empresa (`paraEmpresa`)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 1 «aislamiento por empresa» (RF-01, RF-02, RF-03; base)
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas, primera y segunda ronda): INT-1 · P8 (C9 se mide al cerrar el bloque 1) y «Todas las demás preguntas: se acepta el supuesto» (RF-01 · P1 → S1 queda como regla; RF-03 · P1 → archivos, salidas y plantillas no se vuelven colecciones). La segunda ronda (`issue.md:38-49`) no trae ninguna respuesta para RF-01; RF-16 · P1 (`issue.md:48`) solo precisa qué deja una lectura de plataforma de `cobros` (§3 NO).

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
- Respuestas del responsable (`issue.md` §Respuestas): **INT-1 · P8** (`issue.md:29`): «RF-01 C9 se mide al cerrar el bloque 1. Desde el bloque 2, `capabase.ts` puede crecer solo con cableado» · **«Todas las demás preguntas: se acepta el supuesto (S) que trae cada spec»** (`issue.md:35`): confirma S1 de esta spec (RF-01 · P1) y S1 de `01-spec-RF-03.md` (RF-03 · P1: la matriz cubre archivos, salidas y plantillas por sus rutas; no se vuelven colecciones) · **RF-16 · P1** (`issue.md:48`): `DELETE org` conserva los `cobros` de la empresa y `GET plataforma/payments` los sigue listando con `empresa` vacío (lo construye RF-16) · segunda ronda, «Todas las demás preguntas abiertas» (`issue.md:49`): esta spec no tenía preguntas abiertas.
- Specs hermanas leídas (mismo issue): `01-spec-RF-02.md`, `01-spec-RF-03.md` (lista blanca: `jobs`, `catalog_items`, `org_audit`, `suscripciones`, `cobros`, `avisos`; `orgs` global), `01-spec-RF-11.md`, `01-spec-RF-12.md`, `01-spec-RF-16.md`, `01-spec-RF-25.md`.
- ADR-002 (núcleo y packs: un cambio que sirve a todos los nichos va al núcleo) · skill `reglas-proyecto` (el cambio del núcleo lleva prueba en `capabase_core/test/` y la prueba del jurídico sigue en verde) · RO-26 (solo pnpm desde la raíz) · RO-86 (fixtures inventados, nunca `idea_base/`).

## 3. Alcance
**SÍ**
- `Store` (interfaz de `capabase_core/src/store/store.ts`) gana `paraEmpresa(orgId)`, que devuelve un objeto con `collection<T>(nombre)`; lo implementan `FileStore`, `MemoryStore` y `PostgresStore`, y la lógica del acceso filtrado vive en `capabase_core/src/datos/` (Spec RF-01 · diseño §2, §4.2).
- `insert` por `paraEmpresa(B)`: un ítem sin `orgId` se guarda con `orgId = B`; un ítem con el `orgId` de otra empresa se rechaza y no se guarda (RF-01 «pone `orgId` al insertar» · diseño §4.2).
- `find` y `findOne` por `paraEmpresa(B)` (con o sin predicado) entregan solo registros con `orgId = B` (RF-01 «lo agrega al buscar»).
- `get`, `update` y `remove` por `paraEmpresa(B)` de un id que existe con `orgId = A` dan el mismo resultado que con un id que no existe; `update` rechaza con `HttpError` 404 y ni `update` ni `remove` cambian el registro de A (RF-01 · RN-01).
- El motor (`capabase_core/src/engine/capabase.ts`) abre sus colecciones por empresa que existen hoy —`jobs` (trabajos, con sus archivos y salidas dentro), `catalog_items` (mantenedores) y `org_audit` (bitácora)— solo por `paraEmpresa(...)`, nunca con `store.collection(...)` directo (RF-01 «se usan solo a través de `store.paraEmpresa(orgId)`»).
- Los mensajes y códigos que hoy da el motor ante un id de otra empresa no cambian (404 «No encontramos este documento», 404 «El ítem no existe»): las comprobaciones manuales se conservan (diseño §4.2 · Respuesta `issue.md:35` sobre RF-01 · P1).
- Las tareas del motor que hoy recorren todas las empresas sin sesión (recuperar trabajos interrumpidos en `init`, `exportOrg`, `deleteOrg`, `purgeExpired` con la poda de bitácora por fecha) siguen haciendo lo mismo con el acceso filtrado (C10).
- Al cerrar el bloque 1, `capabase.ts` no tiene más líneas que en la integración (issue «Notas» · Respuesta INT-1 · P8).
- Las tres implementaciones se comportan igual: las pruebas de la colección filtrada corren con `MemoryStore`, `FileStore` y `PostgresStore` (PGlite, como `capabase_core/test/postgres-store.test.ts`).

**NO**
- El parámetro de filtro de igualdad de `Collection.find`/`findOne`, el `where data->>'campo'` y los índices de expresión en `ensureSchema()` (→ #18 RF-02, mismo bloque 1 · Spec §1.2). RF-01 solo exige el resultado observable (solo datos de la empresa); cómo se resuelve en Postgres es de RF-02.
- La matriz de aislamiento por endpoint armada desde el enrutador y la prueba de lista blanca de `store.collection` fuera de `datos/` (→ #18 RF-03, mismo bloque 1 · Spec §1.2).
- Volver colecciones propias los archivos, las salidas o las plantillas: siguen dentro de cada trabajo y en el pack; la matriz de RF-03 los cubre por sus rutas (→ #18 RF-03 · Spec §1.2 · Respuesta `issue.md:35` sobre RF-03 · P1).
- Las colecciones por empresa que aún no existen: `suscripciones` (→ #18 RF-11, bloque 5 · Spec §1.4), `avisos` (→ #18 RF-25, bloque 3 · Spec §1.7) y `cobros` (→ #18 RF-16, bloque 7 · Spec §1.5; `01-spec-RF-16.md` §3 SÍ la abre «solo por `paraEmpresa(orgId)`» y la tanda B la reutiliza), cada una ya por `paraEmpresa`.
- Las lecturas de plataforma que recorren una colección por empresa de todas las empresas, incluidos los `cobros` de una empresa dada de baja que `GET plataforma/payments` sigue listando con `empresa` vacío (→ #18 RF-16, bloque 7 · Spec §1.5; `01-spec-RF-16.md` §3 SÍ «Cobros» · Respuesta RF-16 · P1, `issue.md:48`). Esta spec no agrega a `datos/` un lector entre empresas: si RF-16 lo necesita, lo suma en `datos/` en su bloque (la lista blanca de RF-03 b solo admite `store.collection` ahí).
- El crecimiento de `capabase.ts` en los bloques 2 a 7: solo cableado (líneas que crean o pasan módulos y delegan en ellos, sin lógica propia), lo juzga cada bloque y no lo mide C9 (Respuesta INT-1 · P8, `issue.md:29`).
- Pasar a `paraEmpresa` las aperturas de `users` u `orgs` del motor: Spec RF-01 no las lista y RF-03 trata `orgs` como global (diseño §3: `users` global, correo único por base, RN-08). Un módulo de un bloque posterior que lea `users` de una empresa por `paraEmpresa(orgId)` (los registros traen `orgId`, `01-spec-RF-12.md` §3) no choca con esta spec.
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
| `capabase_core/src/engine/capabase.ts` | modificar | `jobs`, `catalog_items` y `org_audit` solo por `paraEmpresa(...)`; sin crecer en el bloque 1 |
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
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-01 · P1: se conservan los mensajes actuales de 404, S1)
  · **Verifica:** `capabase_core/test/para-empresa.test.ts` › «C7 · el motor responde 404 sin tocar datos de otra empresa»
- **C8** · Dado el código de la rama · Cuando se busca una apertura directa de las colecciones por empresa en el núcleo, fuera de `datos/` · Entonces `grep -rnE 'store\.collection(<[^>]*>)?\("(jobs|catalog_items|org_audit)"' capabase_core/src --exclude-dir=datos` no imprime nada (sale con código 1) y `grep -c 'paraEmpresa(' capabase_core/src/engine/capabase.ts` imprime un número mayor que 0. Hoy el primer grep imprime 3 líneas (`capabase.ts:129`, `:132`, `:135`)
  · **Verifica:** los dos comandos, desde la raíz del repo (grep y no vitest: mide el texto del código; la prueba general con lista blanca es de RF-03)
- **C9** · Dado el bloque 1 de la tanda, cuyo commit de cierre lleva en el mensaje «cierra el bloque 1/8 de #18» · Cuando se cuentan las líneas de `capabase_core/src/engine/capabase.ts` en ese cierre y en la integración · Entonces el número del cierre es menor o igual que el que imprime `git show origin/dev:capabase_core/src/engine/capabase.ts -- . ':(exclude).fabrica' | wc -l`. El número del cierre se toma así: si `git log -1 --format=%H --fixed-strings --grep='cierra el bloque 1/8 de #18'` imprime un sha de 40 caracteres (llámalo S), es lo que imprime `git show S:capabase_core/src/engine/capabase.ts -- . ':(exclude).fabrica' | wc -l` con S reemplazado por ese sha; si no imprime nada (el bloque 1 aún se construye), es lo que imprime `wc -l < capabase_core/src/engine/capabase.ts`. Las líneas que los bloques 2 a 7 agregan después del cierre no cuentan para este criterio
  · **Respuesta:** issue.md §Respuestas INT-1 · P8 («RF-01 C9 se mide al cerrar el bloque 1»)
  · **Verifica:** los comandos, desde la raíz del repo tras `git fetch origin dev` (comandos y no vitest: miden el tamaño del archivo en un commit contra la integración; con `rev:ruta` git muestra solo ese archivo y la exclusión final no cambia la cuenta)
- **C10** · Dado el cambio completo · Cuando se corren `pnpm --filter @capabase/core test` y `pnpm --filter capausuario_nicho_juridico test` · Entonces ambos terminan con código 0 (incluidos `api.test.ts`, `core.test.ts`, `postgres-store.test.ts`, `privacidad.test.ts` y `plantillas.test.ts`: la recuperación de trabajos en `init`, `exportOrg`, `deleteOrg` y `purgeExpired` siguen pasando)
  · **Verifica:** los dos comandos desde la raíz (skill `reglas-proyecto`: «la prueba del jurídico siga en verde»; antes, `test -d node_modules || pnpm install --frozen-lockfile`)

## 6. Riesgos y supuestos
- **Riesgo de datos:** no escribe en una base real ni en el orquestador. Cambia cómo el motor lee y escribe `jobs`, `catalog_items` y `org_audit`: un error en el filtro puede ocultar datos propios (el motor deja de ver trabajos) o dejar pasar datos ajenos. C3–C7 y la prueba de RF-03 lo cubren. Las tareas de sistema que hoy recorren todas las empresas sin sesión (recuperar trabajos interrumpidos en `init` —hoy `capabase.ts:168`, un `find` sobre todos los trabajos—, `purgeExpired` —incluida la poda de bitácora por fecha, `capabase.ts:1390`—, `deleteOrg`, `exportOrg`, procesos en segundo plano) deben seguir haciendo lo mismo (C10), p. ej. recorriendo `orgs` y usando `paraEmpresa(org.id)`; el cómo es del constructor.
- **Riesgo de seguridad:** es la barrera de RN-01; un 404 que revele que el id existe en otra empresa (resultado distinto al de un id inexistente) viola RN-01 (C4–C7).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/**` y `capabase_core/src/datos/**` (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto` §revisor-riesgo). `store/**` y el test no lo suben por sí solos. Sin dependencias nuevas.
- **C9 y la tanda:** el auditor juzga la tanda entera al final; por eso C9 mide el archivo en el commit de cierre del bloque 1 (el mensaje «cierra el bloque k/n de #<id>» lo fija la skill `fabrica` §Tanda y lo busca `scripts/fabrica/estado.mjs`), no en la punta de la rama, donde los bloques 2 a 7 ya sumaron cableado (Respuesta INT-1 · P8). Si el cierre del bloque 1 se hace con otro mensaje, C9 cae en el caso «aún se construye» y mide la punta: daría FALLA falsa.
- **S1** · «responde 404 «no existe»» de RF-01 se lee como «igual que un registro inexistente» (RN-01: «se responde como si no existiera (404)»; diseño §4.2: «igual que si no existiera»), no como un texto nuevo «no existe»: el motor sigue dando sus mensajes actuales de 404. Fuente: Spec §1.1 RN-01 · diseño §4.2 · **confirmado** por la Respuesta `issue.md:35` (RF-01 · P1).
- **S2** · De la lista de RF-01, hoy existen como colección propia solo `jobs` (trabajos), `catalog_items` (mantenedores) y `org_audit` (bitácora); archivos y salidas viven dentro de cada trabajo (`Job.files`, `Job.outputs` en `capabase_core/src/types.ts`) y las plantillas vienen del pack (`Pack.templates`), sin colección por empresa. Fuente: Grep `collection` en `capabase_core/src` (solo `orgs`, `users`, `jobs`, `catalog_items`, `org_audit`, en `capabase.ts:122-136`) · Respuesta `issue.md:35` (RF-03 · P1: se cubren por sus rutas).
- **S3** · Que `insert` rechace un ítem con otro `orgId` (y no lo sobrescriba) sale del diseño §4.2, que el issue da como supuesto; la Spec solo dice «pone `orgId`». Fuente: `issue.md:16` · diseño §4.2.
- **S4** · `paraEmpresa` va en la interfaz `Store` (la Spec escribe `store.paraEmpresa(orgId)`); hoy solo la implementan `FileStore`, `MemoryStore` y `PostgresStore` (Grep `implements Store`), así que ninguna otra implementación se rompe. Premisa medida (FA-48): `capabase_core/src/datos/` no existe y `store.ts` no tiene `paraEmpresa` (Glob y Grep del 5-dic-2026).
- **S5** · `users` sigue global en el motor; que un módulo posterior la lea por `paraEmpresa` (`01-spec-RF-12.md` §2 y §3) funciona porque sus registros traen `orgId` y no exige nada más de esta RF. Fuente: `capabase_core/src/types.ts` (`User.orgId`) · `01-spec-RF-03.md` C9 (la lista blanca no incluye `users`).

## 7. Preguntas abiertas
- Ninguna. La P1 de la primera versión (mensaje del 404) quedó resuelta por la Respuesta `issue.md:35` (se acepta S1); la segunda ronda (`issue.md:38-49`) no trae preguntas de RF-01.

## 8. Fuera de la Spec
- Nada de comportamiento: lo que el issue pide para RF-01 está en Spec §1.2. La regla «`capabase.ts` no crece» sale del issue («Notas») y de la Respuesta INT-1 · P8, no de la Spec, y se mide en C9 al cierre del bloque 1.

---

<!-- 01-spec-RF-02.md -->
# Spec · tarea 18 · RF-02 · Filtro en la base

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 1 (aislamiento por empresa), RF-02
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas, primera y segunda ronda). RF-02 no tiene
  preguntas propias en ninguna ronda. La tocan: INT-1 · P5 (C13), INT-1 · P8 (crecimiento de `capabase.ts`, S4) y, en
  las búsquedas por correo o por empresa que agregan los bloques siguientes (S5), RF-25 · P2, RF-07 · P1, RF-08 · P1 y
  RF-16 · P1 (segunda ronda). Ningún criterio cambió de sentido; la numeración C1..C13 se mantiene (INT-1 cita RF-02 · C13).

## 1. Objetivo
`Collection.find` y `findOne` del núcleo aceptan un filtro de igualdad (`{ orgId, email, … }`) que Postgres resuelve
en SQL con índices de expresión y el archivo JSON resuelve en memoria con el mismo resultado. Sirve a todos los nichos
(capa de datos de `capabase_core`): las búsquedas por empresa o por correo dejan de cargar la colección completa, y es
la base sobre la que RF-01 arma el acceso filtrado por empresa.

## 2. Contexto (fuentes)
- Spec §1.2 · RF-02 (leída por el mapa: `docs/brain/spec-mapa.md`, fila RF-02, def. línea 47; sin ⚠).
- Spec §1.1 · RN-01 (el filtro por `orgId` es la pieza de datos del aislamiento; el 404 lo pone RF-01).
- Diseño de apoyo (no es la Spec; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §4.1
  (firma `find(filtro?, pred?)` / `findOne(filtro, pred?)`, índice `(collection, (data->>'orgId'))` y su par para `email`).
- ADR-002 (un cambio que sirve a todos los nichos va al núcleo) · ADR-029 (`PostgresStore`: ya anunciaba este filtro
  como «punto de cambio» en `PostgresCollection.loadAll`, comentario de `postgres-store.ts` líneas 29–32).
- Skill `reglas-proyecto`: el cambio del núcleo lleva prueba en `capabase_core/test/`; `src/engine/**` es riesgo alto.
- RO-26 (pnpm desde la raíz) · RO-86 (sin datos de `idea_base/`: valores inventados en las pruebas).
- Issue #18 «Notas» (`issue.md:16`): `capabase.ts` delega y no crece · Respuesta INT-1 · P8 (`issue.md:29`): esa
  medida (RF-01 C9) se toma al cerrar el bloque 1, que es el de esta RF.
- Respuesta INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` basta con que pasen en verde.
- Respuestas que agregan búsquedas por correo o por empresa en bloques siguientes (S5): RF-25 · P2 (`issue.md:34`, la
  baja borra `avisos`, `sesiones`, `tokens`, suscripción e invitaciones), RF-07 · P1 (`issue.md:43`, cuenta los tokens
  `recuperacion` de un correo en la hora previa), RF-08 · P1 (`issue.md:44`, crear una invitación anula las vigentes
  con el mismo correo y la misma empresa) y RF-16 · P1 (`issue.md:48`, la baja no borra `cobros` ni
  `bitacora_plataforma`).
- Specs hermanas leídas (5-dic-2026, tras la segunda ronda): `01-spec-RF-01.md` (SÍ líneas 24 y 28: `paraEmpresa` y su
  uso en el motor; NO línea 34 deja aquí el filtro y los índices) y `01-spec-RF-03.md` (SÍ líneas 62–72: matriz y lista
  blanca; NO línea 79 deja aquí el filtro). Con Grep `RF-02` en las demás specs: `01-spec-RF-05.md:72`,
  `01-spec-RF-09.md` (líneas 110, 279–280, 297), `01-spec-RF-15.md:325` y `01-spec-RF-25.md` (líneas 21, 74, 303) usan
  este filtro o repiten este NO; ninguna deja a esta RF algo que no esté en el SÍ.

## 3. Alcance
**SÍ**
- `Collection.find(filtro?, pred?)` y `Collection.findOne(filtro, pred?)` aceptan un objeto de igualdad sobre campos de
  primer nivel; con varios campos, el registro cumple todos; con filtro y predicado, cumple ambos.
- Una llamada con solo un predicado de JavaScript (`find(pred)`, `findOne(pred)`) y `find()` sin argumentos siguen
  devolviendo lo mismo que hoy (las llamadas y pruebas existentes no cambian de sentido).
- `PostgresStore`: el filtro va en el `where` sobre `data->>'campo'` (sin cargar la colección y filtrar en memoria) y el
  nombre del campo nunca se arma dentro del texto SQL sin escapar.
- `PostgresStore.ensureSchema()` crea, de forma idempotente, un índice de expresión sobre `data->>'orgId'` y otro sobre
  `data->>'email'`, también en una base cuya tabla ya existía con el esquema anterior.
- `FileStore` y `MemoryStore`: el mismo filtro en memoria, con los mismos ids y el mismo orden que Postgres.
- `capabase_core/src/engine/capabase.ts`: las 19 búsquedas que hoy filtran por `orgId` o `email` con un predicado
  (líneas 176, 247, 267, 318, 325, 402, 477, 493, 1296, 1300, 1326, 1328, 1338, 1339, 1370, 1373, 1376, 1377, 1395;
  medidas otra vez el 5-dic-2026, tras la segunda ronda, con el grep de C11) pasan ese campo como filtro; lo que no es
  igualdad sigue en el predicado. Sin agregar líneas netas al archivo (issue «Notas» · Respuesta INT-1 · P8).
- `capabase_core/README.md` (línea 59) y el comentario de `capabase_core/src/store/postgres-store.ts` (líneas 29–32)
  dejan de decir que `find`/`findOne` cargan la colección completa; el README nombra los dos índices nuevos.

**NO**
- `store.paraEmpresa(orgId)`, el `orgId` puesto al insertar, el 404 en `get`/`update`/`remove` de otra empresa y el paso
  de `jobs`, `catalog_items` y `org_audit` del motor a ese acceso (→ #18 RF-01 · Spec §1.2; `01-spec-RF-01.md` SÍ
  líneas 24 y 28, mismo bloque 1).
- La matriz de aislamiento por endpoint y la lista blanca de `store.collection` fuera de `capabase_core/src/datos/`
  (→ #18 RF-03 · Spec §1.2; `01-spec-RF-03.md` SÍ líneas 62–72, mismo bloque 1).
- La medida de «`capabase.ts` no crece» (→ #18 RF-01 · Spec §1.2; `01-spec-RF-01.md` SÍ línea 30, C9 medido al cerrar
  el bloque 1 · Respuesta INT-1 · P8).
- Las búsquedas nuevas de los bloques 2–7 (sesiones, tokens, avisos, suscripciones, cobros): las escribe cada bloque con
  este filtro (S5); esta RF no las construye.
- Operadores distintos de la igualdad (rango, `in`, texto parcial), orden, paginación o `limit` en la interfaz
  `Collection`: RF-02 solo pide igualdad. El conteo «en la hora móvil previa» de RF-07 · P1 sigue en el predicado.
- Índices para otros campos (`catalogId`, `status`, `updatedAt`, `hash`, `tipo`, `oid`…): RF-02 nombra solo `orgId` y
  `email` (coincide con `01-spec-RF-09.md` línea 297).
- Seguridad por fila de Postgres por empresa (`set_config('app.org_id', …)`): el diseño §4.4 la deja fuera de la v1.
- Cambiar el mensaje o el código del 404 de `update` («No encontramos lo que buscas»), el `insert` duplicado, el orden
  de `find()` o las copias sin referencias compartidas.
- Editar `docs/brain/decisiones/ADR-029-postgres-store.md` (decisión histórica, ruta de riesgo alto): su nota de volumen
  queda superada y se anota en la captura para el bibliotecario.
- Dependencias nuevas, `package.json`, las apps de nicho y `capausuario_nicho_*/app/api/[...path]/route.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/store/store.ts` | modificar | tipo del filtro de igualdad y firmas de `find` / `findOne` |
| `capabase_core/src/store/file-store.ts` | modificar | filtro en memoria en `FileStore` (`FileCollection`) y `MemoryStore` |
| `capabase_core/src/store/postgres-store.ts` | modificar | filtro en el `where` sobre `data->>'campo'`, índices de `orgId` y `email` en `createSchema`, comentario de volumen (líneas 29–32) |
| `capabase_core/src/engine/capabase.ts` | modificar | las 19 búsquedas por `orgId` o `email` pasan el campo como filtro (sin líneas netas nuevas) |
| `capabase_core/README.md` | modificar | líneas 54–60: esquema con los dos índices nuevos y volumen con el filtro en SQL |
| `capabase_core/test/store-filtro.test.ts` | crear | tests de C1..C10 con `FileStore` (carpeta temporal), `MemoryStore` y `PostgresStore` (PGlite) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/18/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea). Datos de partida comunes a C1–C6 («los 5 docs»): en una colección
`docs` se insertan, en este orden, `d1 { orgId: "org_a", catalogId: "cat_1", email: "ana@example.com", n: 1 }`,
`d2 { orgId: "org_b", catalogId: "cat_1", email: "beto@example.com", n: 1 }`,
`d3 { orgId: "org_a", catalogId: "cat_2", email: "carla@example.com", n: 2 }`,
`d4 { orgId: "org_a", catalogId: "cat_1", email: "dani@example.com", n: 3 }`,
`d5 { orgId: "org_b", catalogId: "cat_2", email: "eva@example.com", n: 5 }`. Cada criterio de C1–C6 se corre con los
tres stores (`FileStore` sobre una carpeta temporal, `MemoryStore` y `PostgresStore` sobre PGlite) y el nombre del caso
lleva el store entre paréntesis.

- **C1** · Dado los 5 docs · Cuando se llama `find({ orgId: "org_a" })` · Entonces devuelve los ids
  `["d1", "d3", "d4"]`, en ese orden, en los tres stores
  · **Verifica:** `capabase_core/test/store-filtro.test.ts` › «C1 · find con filtro de un campo (<store>)»
- **C2** · Dado los 5 docs · Cuando se llama `find({ orgId: "org_a", catalogId: "cat_1" })` · Entonces devuelve
  `["d1", "d4"]`; y `find({ orgId: "org_c" })` devuelve `[]`
  · **Verifica:** `capabase_core/test/store-filtro.test.ts` › «C2 · find con filtro de varios campos (<store>)»
- **C3** · Dado los 5 docs · Cuando se llama `find({ orgId: "org_a" }, (d) => d.n > 1)` · Entonces devuelve
  `["d3", "d4"]`; y `findOne({ orgId: "org_a" }, (d) => d.n === 3)` devuelve el registro `d4` completo
  · **Verifica:** `capabase_core/test/store-filtro.test.ts` › «C3 · filtro y predicado juntos (<store>)»
- **C4** · Dado los 5 docs · Cuando se llama `findOne({ email: "carla@example.com" })` · Entonces devuelve el registro
  `d3` con sus 5 campos; y `findOne({ email: "nadie@example.com" })` devuelve `undefined`
  · **Verifica:** `capabase_core/test/store-filtro.test.ts` › «C4 · findOne por correo (<store>)»
- **C5** · Dado los 5 docs · Cuando se llama `find()`, `find((d) => d.n > 1)` y `findOne((d) => d.email === "eva@example.com")`
  (sin filtro, como hoy) · Entonces devuelven `["d1", "d2", "d3", "d4", "d5"]`, `["d3", "d4", "d5"]` y el registro `d5`
  · **Verifica:** `capabase_core/test/store-filtro.test.ts` › «C5 · llamadas sin filtro siguen igual (<store>)»
- **C6** · Dado los 5 docs · Cuando se llama `find({ "x' or '1'='1": "y" })` · Entonces devuelve `[]` sin lanzar error,
  y a continuación `find()` sigue devolviendo los 5 ids (la clave es solo un nombre de campo inexistente)
  · **Verifica:** `capabase_core/test/store-filtro.test.ts` › «C6 · nombre de campo con comilla no rompe la consulta (<store>)»
- **C7** · Dado un `PostgresStore` sobre un `SqlClient` que envuelve PGlite y anota, por cada consulta, su primer
  parámetro y el número de filas que devolvió, con los 5 docs en la colección `docs` · Cuando se llama
  `find({ orgId: "org_a" })` y después `findOne({ email: "carla@example.com" })` · Entonces ninguna consulta de la primera
  llamada devolvió más de 3 filas y ninguna de la segunda más de 1 fila (hoy `loadAll` devuelve 5 en cada una)
  · **Verifica:** `capabase_core/test/store-filtro.test.ts` › «C7 · Postgres no carga la colección completa»
- **C8** · Dado una base PGlite nueva · Cuando se llama `ensureSchema()` dos veces en un `PostgresStore` y una vez en otro
  `PostgresStore` sobre la misma base · Entonces ninguna llamada lanza error y `select indexdef from pg_indexes where
  tablename = 'capabase_entities'` trae exactamente una fila que contiene `data ->> 'orgId'`, exactamente una que
  contiene `data ->> 'email'` y sigue trayendo `capabase_entities_collection_idx`
  · **Verifica:** `capabase_core/test/store-filtro.test.ts` › «C8 · índices de orgId y email idempotentes»
- **C9** · Dado una base PGlite donde la tabla `capabase_entities` y su índice `capabase_entities_collection_idx` se
  crearon con el SQL del esquema anterior (sin índices de `orgId` ni `email`) y con 2 filas de la colección `docs` ya
  insertadas, una con `orgId: "org_a"` y otra con `orgId: "org_b"` · Cuando un `PostgresStore` nuevo hace su primera
  operación (`find({ orgId: "org_a" })`) · Entonces `pg_indexes` trae los dos índices de C8, la búsqueda devuelve solo
  la fila de `org_a` y `select count(*)` de la tabla sigue en 2
  · **Verifica:** `capabase_core/test/store-filtro.test.ts` › «C9 · base con el esquema anterior recibe los índices»
- **C10** · Dado un `Capabase` sobre el `PostgresStore` espía de C7 (modo local, sin IA), con dos cuentas creadas por
  `register`: «Empresa A» con `ana@example.com` y «Empresa B» con `beto@example.com` (contraseña `secreta123`) · Cuando
  se llama `login("ana@example.com", "secreta123")`, luego `team(sesionA)` y luego `register` con
  `ana@example.com` otra vez · Entonces el login entrega sesión de `ana@example.com`; `team` devuelve solo a
  `ana@example.com`; ninguna consulta cuyo primer parámetro es `"users"` devolvió más de 1 fila; y el último `register`
  falla con 409 «Ya existe una cuenta con ese correo»
  · **Verifica:** `capabase_core/test/store-filtro.test.ts` › «C10 · el motor busca por correo y por empresa con filtro»
- **C11** · Dado el cambio aplicado · Cuando se corre, desde la raíz,
  `grep -rnE '\.(find|findOne)\(\(?\w+\)? => \w+\.(orgId|email) ===' capabase_core/src` · Entonces no imprime nada
  (sale con código 1). Hoy imprime 19 líneas, todas de `capabase_core/src/engine/capabase.ts` (medido el 5-dic-2026).
  No es un test de vitest porque mide la forma de las llamadas del núcleo, no su resultado; vale para todo
  `capabase_core/src`, también lo que agreguen los bloques siguientes (S5).
  · **Verifica:** el comando, sin salida
- **C12** · Dado el cambio aplicado · Cuando se corre `grep -n "cargan la colección completa" capabase_core/README.md
  capabase_core/src/store/postgres-store.ts` · Entonces no imprime nada (hoy imprime `capabase_core/README.md:59` y
  `capabase_core/src/store/postgres-store.ts:29`)
  · **Verifica:** el comando, sin salida
- **C13** · Dado el cambio aplicado · Cuando se corre `pnpm --filter @capabase/core test` · Entonces sale con código 0 y
  las pruebas que ya existían en `capabase_core/test/` (`api.test.ts`, `core.test.ts`, `privacidad.test.ts`,
  `plantillas.test.ts`, `postgres-store.test.ts`, `s3-storage.test.ts`) siguen en verde; para `core.test.ts` y
  `privacidad.test.ts` basta con que pasen, aunque otro bloque de la tanda los cambie a propósito
  · **Respuesta:** issue.md §Respuestas INT-1 · P5
  · **Verifica:** el comando y su resumen de vitest sin «failed»

## 6. Riesgos y supuestos
- **Riesgo de datos:** el cambio no escribe ni borra datos; sí ejecuta DDL en la base de cada ambiente al primer
  arranque tras desplegar (`create index if not exists` sobre `capabase_entities`). Un `create index` sin `concurrently`
  bloquea las escrituras de la tabla mientras se construye: con el volumen actual (miles de filas, ADR-029) dura poco,
  pero corre en producción y no se deshace solo (los índices quedan). Sin orquestador.
- **Riesgo de seguridad:** armar el nombre del campo dentro del SQL abre inyección; C6 lo mide en los tres stores. El
  filtro por `orgId` no es todavía la barrera de aislamiento (eso es RF-01): un llamador puede seguir usando `find()` sin
  filtro.
- **Nivel esperado: alto.** Lo sube `capabase_core/src/engine/capabase.ts` (`capabase_core/src/engine/**` está en
  `riesgo.reglas_proyecto` de `factory.config.json` y en la skill `reglas-proyecto`). Los archivos de `src/store/`, el
  README y el test solos serían bajo; la tanda entera ya es alta por `auth/**`, `api/**` y `datos/**`.
- **S1** · La firma es la del diseño §4.1: `find(filtro?, pred?)` y `findOne(filtro, pred?)`; una función como único
  argumento conserva el sentido de hoy (predicado), para que las llamadas y pruebas existentes no cambien (C5, C13).
  Fuente: `capa_estructura_sass/01-diseno-construccion.md` §4.1 y el código actual (`postgres-store.test.ts:72-73`).
- **S2** · Los valores del filtro son texto (`orgId`, `email`, `catalogId`, `tipo`, `oid`, ids): Postgres compara
  `data->>'campo'` como texto y la memoria con `===`. Un filtro con números o booleanos queda fuera de los criterios.
  Fuente: Spec RF-02 (`{ orgId, email, … }`) y diseño §4.1 («igualdad sobre campos de primer nivel»).
- **S3** · Un índice de expresión por campo para todas las colecciones (`(collection, (data->>'orgId'))` y su par de
  `email`) cubre `users`, `tokens` y `operadores` sin un índice por colección. Fuente: diseño §4.1.
- **S4** · En el bloque 1 el constructor hace RF-01, RF-02 y RF-03 juntos: si RF-01 mueve una de las 19 búsquedas a
  `paraEmpresa` (`01-spec-RF-01.md` SÍ línea 28), C11 sigue valiendo porque mide la forma, no el lugar; y el total de
  líneas de `capabase.ts` lo mide RF-01 C9 al cerrar el bloque 1. Fuente: `00-recepcion.md` §Bloques de la tanda ·
  Respuesta INT-1 · P8 (`issue.md:29`).
- **S5** · C11 recorre todo `capabase_core/src` y el auditor juzga la tanda completa: las búsquedas por `orgId` o
  `email` que agreguen los bloques 2–7 pasan el campo como filtro, o van por `paraEmpresa`, y no como predicado. Las que
  las Respuestas ya fijan: la baja de la empresa que borra `avisos`, `sesiones`, `tokens`, suscripción e invitaciones
  (RF-25 · P2, `issue.md:34`); el conteo de tokens `recuperacion` de un correo (RF-07 · P1, `issue.md:43`: filtro
  `{ tipo, email }` y la hora móvil en el predicado); la anulación de invitaciones vigentes del mismo correo y la misma
  empresa (RF-08 · P1, `issue.md:44`: filtro con `tipo`, `email` y `oid`). La baja no recorre `cobros` ni
  `bitacora_plataforma` (RF-16 · P1, `issue.md:48`): esas no suman búsquedas de borrado. Es lo que pide RF-02 («las
  búsquedas por empresa o por correo ya no cargan la colección completa»). Fuente: Spec §1.2 RF-02.
- **S6** · C10 usa la API pública del motor tal como queda al cerrar el bloque 1 (`register`, `login`, `team`). Si un
  bloque posterior cambia esas firmas (sesiones con `sid`, RF-04; verificación de correo, RF-06, donde las cuentas
  nuevas nacen sin verificar según RF-06 · P1, `issue.md:32`), ese bloque deja C10 en verde sin cambiar lo que mide.
  Fuente: referencia §Tanda (los tests de bloques anteriores no se tocan) y Respuesta INT-1 · P5 (`issue.md:26`, que
  admite cambios a propósito en pruebas por bloques posteriores).

## 7. Preguntas abiertas
Ninguna. RF-02 no tuvo preguntas en ninguna de las dos rondas; las Respuestas que la tocan (INT-1 · P5, INT-1 · P8,
RF-25 · P2, RF-07 · P1, RF-08 · P1, RF-16 · P1) están aplicadas en C13, S4 y S5. Lo técnico (firma, compatibilidad)
está en S1–S3.

## 8. Fuera de la Spec
- «`capabase.ts` delega y no crece» sale del issue («Notas», `issue.md:16`), no de la Spec; lo mide RF-01 C9 al cerrar
  el bloque 1 (Respuesta INT-1 · P8). Aquí solo se aplica a las 19 búsquedas (§3 SÍ).

---

<!-- 01-spec-RF-03.md -->
# Spec · tarea 18 · RF-03 · Pruebas de aislamiento (tanda A, bloque 1)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Bloque:** 1/8 «aislamiento por empresa» (base)
- **Reescrita con las Respuestas del issue, dos rondas** (`issue.md:18-49`). Primera ronda: INT-1 · P1, P3 y P5, y «se
  acepta el supuesto» para RF-03 · P1 y RF-06 · P5. Segunda ronda (`issue.md:38-49`): ninguna respuesta nombra a RF-03;
  RF-16 · P1 (`issue.md:48`) fija una lectura de `cobros` de todas las empresas que esta spec acota con la lista blanca
  (S8, C9) y «se acepta el supuesto» (`issue.md:49`) no cambia nada aquí (esta spec no traía preguntas abiertas).

## 1. Objetivo
El núcleo `capabase_core` gana dos pruebas que demuestran que una empresa no ve, cambia ni borra datos de otra: una
matriz que recorre cada endpoint con sesión de empresa (la lista sale del enrutador, así un endpoint nuevo sin caso la
hace fallar) y un recorrido del código que prohíbe abrir una colección por empresa con `store.collection` fuera de
`capabase_core/src/datos/`. Ambas corren con `FileStore` y con `PostgresStore` (PGlite). Es la red que sostiene al
resto de la tanda; no cambia ninguna pantalla.

## 2. Contexto (fuentes)
- Spec §1.2 · **RF-03** (a) matriz y (b) lista blanca, con `FileStore` y `PostgresStore` (PGlite). Sin ⚠ en el mapa.
- Spec §1.2 · RF-01 (acceso filtrado `store.paraEmpresa(orgId)`, 404 «no existe» y lista de colecciones por empresa) y
  RF-02 (filtro de igualdad): los construye el mismo bloque 1 (`01-spec-RF-01.md`, `01-spec-RF-02.md`); RF-03 los comprueba.
- Spec §1.1 · **RN-01** (un dato de otra empresa responde como si no existiera, 404; nunca se entrega, modifica ni borra).
- ADR-034 (capa estructural propia: «matriz de aislamiento en las pruebas») · ADR-002 (lo común va al núcleo).
- Skill `reglas-proyecto`: cambio del núcleo con prueba en `capabase_core/test/`; `src/api/**` y `src/engine/**` riesgo alto.
- Referencia de la fábrica §Tanda: los tests de un bloque cerrado no se tocan en los bloques siguientes (de ahí los casos
  por archivo, §3), salvo lo que la respuesta INT-1 · P1 abre: la lista permitida de rutas públicas de C1.
- RO-86 (pruebas con datos inventados, nunca `idea_base/`) · RO-45 (`.data/` nunca se sube) · RO-26 (pnpm desde la raíz).
- Diseño de apoyo (no es la Spec; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §3
  (colecciones por empresa) y §4.3.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`):
  - INT-1 · P1 (`issue.md:22`): C1 pasa de «exactamente» a «contiene»; cada bloque que agrega una ruta pública la suma a
    la lista permitida de la prueba en su mismo bloque; toda ruta con sesión de empresa sigue necesitando su caso.
  - INT-1 · P3 (`issue.md:24`): las rutas del operador llevan una marca propia en `RUTAS` (`operador: true`): no son
    públicas ni de sesión de empresa, y la matriz de RF-03 no las cubre.
  - INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` salen del `git diff` de C12; basta con que pasen.
  - INT-1 · P8 (`issue.md:29`): el tope de líneas de `capabase.ts` (RF-01 C9) se mide al cerrar el bloque 1 (S7).
  - `issue.md:35` («Todas las demás preguntas: se acepta el supuesto»): RF-03 · P1 (S1 queda) y RF-06 · P5 (la matriz
    siembra al editor con inserción directa en `users`, S6).
  - RF-16 · P1, segunda ronda (`issue.md:48`): los `cobros` de una empresa dada de baja se conservan y
    `GET plataforma/payments` los sigue listando; esa lectura de todas las empresas va por `capabase_core/src/datos/` (S8).
- Specs hermanas leídas: `01-spec-RF-01.md` (§3 NO: `users` y `orgs` globales; `suscripciones`, `avisos` y `cobros` por
  `paraEmpresa`), `01-spec-RF-04.md`, `01-spec-RF-06.md`, `01-spec-RF-07.md`, `01-spec-RF-08.md`, `01-spec-RF-10.md`,
  `01-spec-RF-11.md`, `01-spec-RF-14.md`, `01-spec-RF-16.md`, `01-spec-RF-25.md`, `01-spec-RF-27.md` y `01-spec-INT-1.md`:
  usan `RUTAS`, `PUBLICAS_PERMITIDAS`, `casos-*.ts` con `casos`/`sembrar`/`fotoA` y la marca `operador` tal como los fija §3.
- Código medido (FA-48): `capabase_core/src/api/rutas.ts`, `capabase_core/src/datos/` y `capabase_core/test/aislamiento*`
  no existen; `handler.ts` decide rutas con 44 líneas `method ===` y responde 404 «Ruta no encontrada» (línea 226) y 401
  «Tu sesión terminó. Vuelve a entrar.» (línea 83); `capabase.ts` abre `orgs`, `users`, `jobs`, `catalog_items` y
  `org_audit` con `store.collection` (líneas 123–135), únicas llamadas `.collection(` de `capabase_core/src/`.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Una tabla de rutas exportada, `RUTAS` en `capabase_core/src/api/rutas.ts`: una entrada `{ metodo, patron, sesion }` por
  endpoint (`metodo` ∈ GET·POST·PATCH·PUT·DELETE; `patron` con segmentos variables `:nombre`; `sesion` booleano) y un
  campo opcional `operador` (`true` = ruta de operador, ni pública ni de sesión de empresa; en este bloque ninguna entrada
  lo trae: lo usa RF-14). Es la «lista de endpoints que sale del enrutador» de RF-03 (a).
- `capabase_core/src/api/handler.ts` resuelve cada petición contra `RUTAS` (una ruta que no está en la tabla responde
  404 «Ruta no encontrada»); conserva lo que hace hoy cada endpoint (cuerpo, código, cabeceras, cookie, CSRF).
- Las 5 rutas públicas de hoy con `sesion: false`: `GET health`, `GET pack`, `POST auth/login`, `POST auth/register`,
  `POST auth/logout`.
- Las 43 rutas con sesión de hoy con `sesion: true`, con estos patrones exactos:
  `GET auth/me` · `PATCH auth/profile` · `GET stats` · `GET team` · `POST team` · `POST team/:id/reset-password` ·
  `PATCH team/:id` · `DELETE team/:id` · `GET org/export` · `DELETE org` · `GET audit` · `GET settings` ·
  `PATCH settings` · `GET templates` · `GET templates/:id/docx` · `PUT templates/:id/docx` · `POST templates/:id/docx` ·
  `DELETE templates/:id/docx` · `GET folder` · `GET catalogs/:catalogo` · `POST catalogs/:catalogo` ·
  `PATCH catalogs/:catalogo/:id` · `PUT catalogs/:catalogo/:id` · `DELETE catalogs/:catalogo/:id` · `GET jobs` ·
  `POST jobs` · `GET jobs/:id` · `PATCH jobs/:id` · `DELETE jobs/:id` · `POST jobs/:id/files` ·
  `GET jobs/:id/files/:archivo` · `GET jobs/:id/files/:archivo/text` · `DELETE jobs/:id/files/:archivo` ·
  `GET jobs/:id/folder` · `POST jobs/:id/folder/import` · `POST jobs/:id/process` · `PATCH jobs/:id/fields` ·
  `POST jobs/:id/approve` · `POST jobs/:id/regenerate` · `POST jobs/:id/cancel` · `POST jobs/:id/feedback` ·
  `POST jobs/:id/compare` · `GET jobs/:id/outputs/:salida`.
- La lista permitida de rutas públicas, `PUBLICAS_PERMITIDAS` en `capabase_core/test/aislamiento.test.ts` (claves
  `"<METODO> <patron>"`; en este bloque, las 5 de hoy). Toda entrada de `RUTAS` con `sesion: false` y sin `operador: true`
  debe estar en ella: una ruta pública que nadie sumó a la lista hace fallar C1. Los bloques 4, 5 y 6 suman sus rutas
  públicas a esta lista en su mismo bloque (respuesta INT-1 · P1).
- La matriz de aislamiento (RF-03 a) en `capabase_core/test/aislamiento.test.ts`: dos empresas A y B, la sesión de B
  contra cada ruta con sesión de empresa (`sesion: true` y sin `operador: true`); 404 con ids de A; ningún listado de B
  con datos de A; A queda igual.
- Los casos de la matriz viven en archivos `capabase_core/test/aislamiento/casos-*.ts`: cada uno exporta `casos` y, si los
  necesita, `sembrar` (datos de partida en A y B) y `fotoA` (lo que suma a la foto de A de C8); la matriz junta todos los
  que encuentra. Este bloque crea `casos-base.ts` con las 43 rutas de hoy. Así un bloque posterior agrega su archivo sin
  tocar los de este (§6 S3).
- La comprobación de completitud: una ruta con sesión de empresa sin caso, o un caso sin ruta, hace fallar la prueba; las
  rutas con `operador: true` no entran en ella (respuesta INT-1 · P3).
- La lista blanca (RF-03 b): un recorrido de los `.ts` de `capabase_core/src/` que falla si una colección por empresa
  (`jobs`, `catalog_items`, `org_audit`, `suscripciones`, `cobros`, `avisos`) se abre con `.collection(` fuera de
  `capabase_core/src/datos/` sin pasar por `paraEmpresa(…)` en la misma expresión, o si fuera de `datos/` se abre una
  colección con un nombre que no es un texto literal (regla exacta en C9).
- (a) y (b) corren dentro de un mismo `describe.each` sobre `FileStore` (carpeta temporal) y `PostgresStore` (PGlite).
- Si la matriz encuentra una fuga en un endpoint de hoy (no responde 404 o muestra datos de A), se corrige en el motor
  en este mismo bloque, sin cambiar el texto de su mensaje.

**NO**
- Construir `store.paraEmpresa` ni mover el motor a él (→ #18 RF-01 · Spec §1.2, mismo bloque 1) ni el filtro de igualdad
  en `Collection`/Postgres (→ #18 RF-02 · Spec §1.2, mismo bloque 1): esta spec solo los prueba.
- Casos de la matriz, datos de partida y rutas públicas que agregan los bloques siguientes de esta tanda: sesiones
  `auth/sessions…` (→ #18 RF-04 · Spec §1.3, bloque 2, `casos-sesiones.ts`), `notifications…` (→ #18 RF-25 y RF-27 ·
  Spec §1.7, bloque 3), verificación, recuperación e invitaciones, con sus rutas públicas (→ #18 RF-06, RF-07 y RF-08 ·
  Spec §1.3, bloque 4), `account` y `GET plans` (→ #18 RF-10 y RF-11 · Spec §1.4, bloque 5). Cada uno agrega su
  `casos-<bloque>.ts` y suma sus públicas a `PUBLICAS_PERMITIDAS` (respuesta INT-1 · P1); la completitud de este bloque
  es la que los obliga.
- Las rutas del operador (`plataforma/…`), su marca `operador: true` en `RUTAS` y cómo las atiende el handler (→ #18 RF-14 ·
  Spec §1.5, bloque 6; respuesta INT-1 · P3): la matriz de RF-03 no las cubre.
- La colección `cobros`, sus casos y la lectura de cobros de todas las empresas para la consola (→ #18 RF-16 · Spec §1.5,
  bloque 7; respuesta RF-16 · P1 de la segunda ronda): la lista blanca ya incluye el nombre `cobros`, pero no se siembra
  ni se prueba por rutas aquí.
- Cambiar el texto de un mensaje de error existente, el cuerpo de una respuesta o renombrar una ruta.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`) o las pruebas existentes de
  `capabase_core/test/` (`api`, `core`, `privacidad`, `plantillas`, `postgres-store`, `s3-storage`).
- La segunda barrera con seguridad por fila de Postgres (diseño §4.4; no está en la Spec).
- Dependencias nuevas: vitest, PGlite y pizzip ya están.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/api/rutas.ts` | crear | `RUTAS`: las 48 rutas de hoy (5 públicas, 43 con sesión) con `metodo`, `patron`, `sesion` y el campo opcional `operador` en el tipo |
| `capabase_core/src/api/handler.ts` | modificar | resolver cada petición contra `RUTAS`; mismo comportamiento por endpoint |
| `capabase_core/src/engine/capabase.ts` | modificar | solo si la matriz encuentra una fuga en un endpoint de hoy: el 404 que falta |
| `capabase_core/test/aislamiento.test.ts` | crear | `PUBLICAS_PERMITIDAS`, matriz (a), completitud, lista blanca (b), con `FileStore` y `PostgresStore` (C1, C3…C11) |
| `capabase_core/test/aislamiento/casos-base.ts` | crear | casos y datos de partida de las 43 rutas con sesión de hoy |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea). Datos inventados: «Empresa Prueba A» con admin `admin-a@ejemplo.cl`,
«Empresa Prueba B» con admin `admin-b@ejemplo.cl`.
- **C1** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` y `PUBLICAS_PERMITIDAS` de la prueba (en este bloque:
  `GET health`, `GET pack`, `POST auth/login`, `POST auth/register`, `POST auth/logout`) · Cuando la prueba importa `RUTAS`
  y llama `publicasFueraDeLista(rutas, permitidas)` (devuelve las claves `"<METODO> <patron>"` de las entradas con
  `sesion: false` y sin `operador: true` que no están en `permitidas`) · Entonces cada entrada trae `metodo` ∈ {GET, POST,
  PATCH, PUT, DELETE}, `patron` (texto sin `/` inicial) y `sesion` booleano; no hay dos entradas con el mismo `metodo` +
  `patron`; las entradas con `sesion: false` **contienen** las 5 públicas de hoy; las 43 rutas con sesión de §3 están con
  `sesion: true`; `publicasFueraDeLista(RUTAS, PUBLICAS_PERMITIDAS)` devuelve `[]`; con `RUTAS` más
  `{ metodo: "POST", patron: "nueva-publica", sesion: false }` devuelve `["POST nueva-publica"]`; y con `RUTAS` más
  `{ metodo: "GET", patron: "plataforma/x", sesion: false, operador: true }` devuelve `[]`
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 y P3
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera de la lista»
- **C2** · Dado `capabase_core/src/api/handler.ts` tras el cambio (hoy tiene 44 líneas con `method ===`) · Cuando se
  cuenta la comparación de método fuera de la tabla · Entonces `grep -c "method ===" capabase_core/src/api/handler.ts`
  imprime `0` (el enrutador no decide rutas por fuera de `RUTAS`).
  · **Verifica:** el comando `grep -c "method ===" capabase_core/src/api/handler.ts` desde la raíz → `0` (grep y no
  vitest: mide el texto del enrutador; hoy imprime `44`)
- **C3** · Dado un admin de B con sesión (cookie de `POST auth/login`) · Cuando llama `POST stats`, `GET settings/otra`
  y `GET jobs/<id de un trabajo de B>/desconocido` (ninguna está en `RUTAS`) · Entonces cada una responde 404 con cuerpo
  `{"error":"Ruta no encontrada"}`.
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C3 · una ruta fuera de RUTAS responde 404 Ruta no encontrada»
- **C4** · Dado `RUTAS` y los casos de todos los archivos `capabase_core/test/aislamiento/casos-*.ts` · Cuando la prueba
  llama `rutasSinCaso(rutas, casos)` (devuelve las claves `"<METODO> <patron>"` de las rutas con `sesion: true` y sin
  `operador: true` que no tienen caso, y de los casos sin ruta) · Entonces con la tabla real devuelve `[]`; con la tabla
  real más `{ metodo: "GET", patron: "nueva/:id", sesion: true }` devuelve `["GET nueva/:id"]`; y con la tabla real más
  `{ metodo: "GET", patron: "plataforma/x", sesion: true, operador: true }` devuelve `[]`
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C4 · una ruta con sesión sin caso hace fallar la matriz»
- **C5** · Dado cada ruta de `RUTAS` con `sesion: true` y sin `operador: true` · Cuando se llama sin cookie ni
  `Authorization` · Entonces responde 401 con cuerpo `{"error":"Tu sesión terminó. Vuelve a entrar."}`.
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C5 · toda ruta con sesión pide sesión»
- **C6** · Dado dos empresas creadas con `POST auth/register` (A y B de arriba), un pack de prueba con un mantenedor, una
  plantilla fija y un tipo de cotejo, y en cada empresa: un editor más insertado directo en `users` (con el `orgId` de su
  empresa, `role: "editor"` y `passwordHash` de `hashPassword`), un trabajo con un archivo subido y procesado hasta
  `generada` (con salida), un ítem de mantenedor y eventos de bitácora · Cuando el admin de B llama cada caso cuya ruta
  lleva un id de A (`team/:id…` con el editor de A, `catalogs/:catalogo/:id` con el ítem de A, `jobs/:id…` con el
  trabajo, el archivo y la salida de A) · Entonces cada respuesta es 404 y su cuerpo no contiene el id de la empresa A,
  «Empresa Prueba A», `admin-a@ejemplo.cl`, el correo del editor de A ni el id del trabajo de A
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta el supuesto de RF-06 · P5, sembrar con inserción directa)
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C6 · B recibe 404 con cada id de A»
- **C7** · Dado las mismas empresas de C6 y una copia Word propia de A para la plantilla fija (B sin copia propia) ·
  Cuando el admin de B llama cada caso de lectura sin id de A (`GET auth/me`, `GET stats`, `GET team`, `GET org/export`,
  `GET audit`, `GET settings`, `GET templates`, `GET templates/:id/docx`, `GET folder`, `GET catalogs/:catalogo`,
  `GET jobs`) · Entonces ninguna respuesta contiene los marcadores de A de C6 (en `GET org/export`, el contenido de cada
  entrada del zip leída con pizzip); `GET stats` trae `total` igual al número de trabajos de B; y
  `GET templates/:id/docx` de la plantilla fija responde con la cabecera `X-Template-Custom: false` o con 404, nunca con
  los bytes de la copia de A.
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C7 · ningún listado de B contiene datos de A»
- **C8** · Dado una foto de A tomada antes de la matriz (su registro en `orgs`, sus `users`, `jobs`, `catalog_items` y
  `org_audit`, los bytes de su copia Word de la plantilla fija y lo que sume el `fotoA` de cada `casos-*.ts`) · Cuando la
  sesión de B corrió todos los casos, incluidas las mutaciones sin id de A (`PATCH auth/profile`, `POST team`,
  `PATCH settings`, `POST catalogs/:catalogo`, `POST jobs`, `PUT`/`POST`/`DELETE templates/:id/docx`) y al final
  `DELETE org` de B · Entonces la foto de A es igual (`toEqual`) a la de antes.
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C8 · A queda igual después de la matriz» (RN-01)
- **C9** · Dado la función `aperturasFueraDeDatos(archivos)` de la prueba (recibe `{ ruta, texto }[]` y devuelve
  `"<ruta>:<línea>"` de cada violación; regla: en un archivo cuya ruta no empieza con `capabase_core/src/datos/`, cada
  llamada `.collection(` o `.collection<…>(` es una violación si su primer argumento es un texto literal de la lista
  `jobs`, `catalog_items`, `org_audit`, `suscripciones`, `cobros`, `avisos`, o si no es un texto literal, salvo que
  `paraEmpresa(` aparezca en la misma expresión, entre el `;`, `{` o `}` anterior y esa llamada; la línea informada es la
  de `.collection`) · Cuando recibe estos textos · Entonces:
  `this.store.collection<Job>("jobs")` en `capabase_core/src/engine/x.ts` → 1 violación;
  lo mismo en `capabase_core/src/datos/x.ts` → 0;
  `this.store.paraEmpresa(s.org.id).collection<Job>("jobs")` en `capabase_core/src/engine/x.ts` → 0;
  `this.store\n      .paraEmpresa(orgId)\n      .collection("avisos")` (una cadena en tres líneas) en `capabase_core/src/avisos/x.ts` → 0;
  `const c = this.store.paraEmpresa(orgId);\nc.collection("jobs")` en `capabase_core/src/engine/x.ts` → 1 (otra expresión, línea 2);
  `this.store.collection<Org>("orgs")` en `capabase_core/src/engine/x.ts` → 0 (colección global);
  `this.store.collection("tokens")` en `capabase_core/src/cuentas/x.ts` → 0 (colección global);
  `this.store.collection("cobros")` en `capabase_core/src/plataforma/x.ts` → 1, y lo mismo en `capabase_core/src/datos/cobros.ts` → 0;
  `this.store.collection(nombre)` en `capabase_core/src/engine/x.ts` → 1 (nombre que no se puede comprobar).
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C9 · la lista blanca detecta store.collection fuera de datos»
- **C10** · Dado todos los `.ts` de `capabase_core/src/` leídos del disco · Cuando la prueba les pasa
  `aperturasFueraDeDatos` · Entonces devuelve `[]` (con RF-01 construido: hoy `capabase.ts` abre `jobs`,
  `catalog_items` y `org_audit` con `store.collection` en sus líneas 128–136).
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C10 · ninguna colección por empresa se abre fuera de datos»
- **C11** · Dado la prueba completa · Cuando corre `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose`
  desde la raíz (antes, `test -d node_modules || pnpm install --frozen-lockfile`) · Entonces sale con código 0 y cada caso
  C1 y C3…C10 aparece dos veces, una con «FileStore» y otra con «PostgresStore» en su título.
  · **Verifica:** ese comando: código 0 y los títulos de cada caso con los dos stores en la salida
- **C12** · Dado las pruebas existentes del núcleo · Cuando corre `pnpm --filter @capabase/core test` desde la raíz y
  después `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'`
  · Entonces el primero sale con código 0 (incluidas `core.test.ts` y `privacidad.test.ts`, que solo tienen que pasar) y
  el segundo no imprime nada (el enrutador con tabla no rompe ningún endpoint de hoy)
  · **Respuesta:** issue.md §Respuestas INT-1 · P5
  · **Verifica:** los dos comandos desde la raíz, tras `git fetch origin dev`: el primero con código 0, el segundo sin salida

Camino de error y Regla D: el camino de error son los 404 y 401 de C3, C5 y C6 con sus mensajes de hoy. No hay
pantalla ni mutación desde una interfaz en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura a una base real ni al orquestador: la matriz usa una carpeta temporal y PGlite
  en memoria, con datos inventados («Empresa Prueba A/B», `@ejemplo.cl`). Nada de `idea_base/` ni `.data/` (RO-86, RO-45).
- **Riesgo de seguridad:** el cambio de `handler.ts` toca cada ruta de la API: un error en la tabla deja un endpoint sin
  sesión o sin la comprobación CSRF. Lo cubren C1 (ninguna pública fuera de la lista permitida), C5 y C12.
- **Nivel esperado: alto.** `capabase_core/src/api/**` y `capabase_core/src/engine/**` son alto en
  `riesgo.reglas_proyecto` y en la skill `reglas-proyecto`; el bloque 1 suma `capabase_core/src/datos/**` (RF-01). Ya es
  el máximo; nada lo baja. Nunca auto-merge.
- **S1** · Las colecciones por empresa que hoy existen en el store son `jobs`, `catalog_items` y `org_audit`; archivos
  y salidas viven dentro de `jobs` (`files`, `outputs`) y las plantillas propias en el almacenamiento de archivos, no en
  una colección (medido en `capabase_core/src/engine/capabase.ts` líneas 122–136). La matriz las cubre por sus rutas. Los
  nombres `suscripciones`, `cobros` y `avisos` salen del diseño §3 y de RF-01. Fuente: respuesta `issue.md:35` (se acepta
  el supuesto de RF-03 · P1).
- **S2** · `GET stats` y `GET health` hoy responden a cualquier método y `settings`/`folder` ignoran segmentos extra
  (`handler.ts` líneas 63, 97–98, 122–125, 140–142). Con la tabla quedan solo en GET y con su patrón exacto (C3). Medido:
  el SDK (`capabase_core/src/client.ts`) los llama así, los nichos no hacen `fetch` directo a `/api/` y el chequeo de
  salud de Railway es `GET /api/health` (`capausuario_nicho_*/railway.json`).
- **S3** · La referencia de la fábrica §Tanda dice que los tests de un bloque cerrado no se tocan: por eso los casos van
  en un archivo por bloque (`casos-*.ts`) y la matriz los junta. La única excepción es `PUBLICAS_PERMITIDAS`, que los
  bloques 4, 5 y 6 amplían en su mismo bloque por la respuesta INT-1 · P1 (`issue.md:22`); `01-spec-RF-08.md` §4 además
  quita `POST team/:id/reset-password` de la lista de C1 y su caso de `casos-base.ts` cuando la reemplaza (Spec §1.3 RF-08),
  y `01-spec-RF-06.md` §4 puede dejar verificado al admin en la siembra.
- **S4** · C10 queda en verde solo cuando RF-01 movió el motor a `store.paraEmpresa` / `capabase_core/src/datos/`: RF-01
  y RF-03 se construyen juntos en el bloque 1 (recepción §Bloques de la tanda).
- **S5** · (b) es un recorrido del código: no depende del store, pero corre dentro del mismo `describe.each` para cumplir
  «ambas corren con `FileStore` y con `PostgresStore`» (RF-03) tal cual.
- **S6** · El editor de cada empresa se siembra con inserción directa en `users`, no con `POST team`: desde el bloque 4 una
  cuenta nueva nace sin verificar y no puede invitar (respuesta RF-06 · P1, `issue.md:32`), y la invitación deja de
  devolver contraseña temporal (Spec §1.3 RF-08). Así la siembra no cambia entre bloques. Fuente: respuesta `issue.md:35`
  (se acepta lo propuesto en RF-06 · P5). Los admins siguen naciendo con `POST auth/register`.
- **S7** · `capabase.ts` solo cambia aquí si C6–C8 hallan una fuga: el tope de líneas de RF-01 C9 se mide al cerrar el
  bloque 1 (respuesta INT-1 · P8, `issue.md:29`).
- **S8** · La respuesta RF-16 · P1 de la segunda ronda (`issue.md:48`) conserva los `cobros` de una empresa dada de baja y
  pide listarlos en `GET plataforma/payments`: recorrer `orgs` con `paraEmpresa` ya no los alcanza. Por RF-03 (b), una
  lectura de `cobros` (o de otra colección por empresa) de todas las empresas solo puede vivir en `capabase_core/src/datos/`
  (C9: `cobros` fuera de `datos/` sin `paraEmpresa` es violación; dentro, no). Lo construye RF-16 en el bloque 7; esta spec
  solo fija la regla que lo mide.
- **S9** · La regla de C9 obliga, fuera de `datos/`, a abrir una colección global con su nombre literal (`"orgs"`,
  `"users"`, `"tokens"`, `"sesiones"`, `"intentos"`, `"planes"`…) y una por empresa encadenada a `paraEmpresa(…)` en la misma
  expresión (con el nombre literal o en una constante). Las implementaciones de `Store` delegan `paraEmpresa` en
  `datos/para-empresa.ts` (`01-spec-RF-01.md` §4), así que no necesitan `.collection(variable)` fuera de `datos/`. Fuente:
  RF-03 (b) «lista blanca explícita» · `01-spec-RF-01.md` §3 NO (`users` y `orgs` globales) · `01-spec-RF-25.md` §5
  (avisos por `paraEmpresa` con el nombre en una constante).
- **Nota para una hermana:** `01-spec-RF-12.md` §2 dice que `users` es colección por empresa medida por la lista blanca;
  `01-spec-RF-01.md` §3 NO la deja global (Spec RF-01 no la lista; RN-08) y C9 no la incluye. El criterio de RF-12 (la
  lista blanca sigue en verde) se cumple igual; la frase de su §2 no es una regla de esta prueba.

## 7. Preguntas abiertas
Ninguna. RF-03 · P1 quedó resuelta con el supuesto S1 (`issue.md:35`) y la segunda ronda (`issue.md:38-49`) no trae
preguntas de esta spec.

## 8. Fuera de la Spec
- La segunda barrera con seguridad por fila de Postgres (`set_config('app.org_id', …)`): diseño §4.4, «no entra en la
  v1»; la Spec no la pide.
