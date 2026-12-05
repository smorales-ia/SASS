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
