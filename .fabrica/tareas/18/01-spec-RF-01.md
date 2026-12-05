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
