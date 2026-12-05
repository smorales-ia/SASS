# Construcción · tarea 18 · bloque 1/8 · vuelta 1
Estado: LISTA

Bloque 1 «aislamiento por empresa» (RF-01, RF-02, RF-03), vuelta 1. Sin pendientes de aprobador (primera vuelta).

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/datos/para-empresa.ts | A | RF-01: `paraEmpresa(store, orgId)` arma la colección filtrada. `insert` pone el `orgId` y rechaza otro; `find`/`findOne` suman `{ orgId }` al filtro (y devuelven vacío si la llamada pide otra empresa); `get` y `remove` de lo ajeno se comportan igual que con un id inexistente (`undefined`/`false`); `update` revisa dentro de la lectura-modificación-escritura del store y lanza el mismo `HttpError` 404 «No encontramos lo que buscas» que da un id inexistente, sin escribir nada; un `mutate` que cambia el `orgId` se rechaza. Es el único lugar con `store.collection(variable)` |
| capabase_core/src/store/store.ts | M | RF-02: tipos `Filtro` y `Predicado`; firmas `find(filtro?, pred?)` y `findOne(filtro, pred?)` (una función sola sigue siendo predicado); helpers `partirConsulta` y `cumpleFiltro`. RF-01: `paraEmpresa(orgId)` en `Store` (tipo `ColeccionesDeEmpresa`) |
| capabase_core/src/store/file-store.ts | M | `FileCollection` y `MemoryStore` filtran en memoria (mismo orden de inserción); `FileStore` y `MemoryStore` delegan `paraEmpresa` en `datos/para-empresa.ts` |
| capabase_core/src/store/postgres-store.ts | M | `loadAll` → `select(filtro)`: `where collection = $1 and data->>($n::text) = $m::text`, con nombre y valor como parámetros (C6, sin inyección). Índices `capabase_entities_org_idx (collection, (data->>'orgId'))` y `capabase_entities_email_idx (collection, (data->>'email'))` con `create index if not exists` (también en una base con el esquema anterior). Comentario de volumen reescrito (C12). `paraEmpresa` delega en `datos/` |
| capabase_core/src/engine/capabase.ts | M | `jobs`, `catalogItems` y `orgAudit` pasan de getter a método `(orgId)` sobre `store.paraEmpresa(orgId)`. Las búsquedas por `email`/`orgId` de `users` usan filtro. `patchJob`, `step`, `runExtraction`, `runGeneration` y `failJob` reciben `JobRef` (`id` + `orgId`) en vez del id suelto. `init` (trabajos interrumpidos) y `purgeExpired` (bitácora por fecha y trabajos vencidos) recorren `orgs` y usan `paraEmpresa(o.id)`. Se conservan las comprobaciones manuales `orgId !== s.org.id` y sus mensajes. **1492 líneas, las mismas que `origin/dev`** |
| capabase_core/src/api/rutas.ts | A | RF-03: `RUTAS` (48: 5 públicas, 43 con sesión), tipo `Ruta` con `operador?`, `claveRuta` y `resolverRuta`, que calza método y segmentos y prefiere el patrón con más segmentos fijos |
| capabase_core/src/api/handler.ts | M | Enrutador con la tabla: dos mapas de acciones (`publicas` y `conSesion`) indexados por `"<METODO> <patron>"`. Al crear los handlers se comprueba que la tabla y los mapas calcen (si no, error al arrancar). Mismo orden de antes: pública → sesión (401) → CSRF → 404 «Ruta no encontrada». Cada acción conserva cuerpo, código, cabeceras y cookie de hoy. `grep -c "method ==="` = 0 |
| capabase_core/README.md | M | Esquema con los dos índices nuevos y volumen con el filtro en SQL (C12) |

## Criterios → test que lo cubre
Verde en local: `pnpm --filter @capabase/core exec vitest run para-empresa store-filtro aislamiento` (3 archivos, 59/59), `pnpm --filter @capabase/core test` (9 archivos, 106/106), `pnpm --filter capausuario_nicho_juridico test` (2 archivos, 3/3), `pnpm typecheck` (los 3 paquetes) y `pnpm brain:check` (0 errores).

- RF-01 · C1–C6 → `capabase_core/test/para-empresa.test.ts` › «C1…C6 · … (<store>)», con MemoryStore, FileStore y PostgresStore
- RF-01 · C7 → `para-empresa.test.ts` › «C7 · el motor responde 404 sin tocar datos de otra empresa»
- RF-01 · C8 → el primer grep no imprime nada (sale con código 1); `grep -c 'paraEmpresa(' capabase_core/src/engine/capabase.ts` = 3
- RF-01 · C9 → `wc -l` del archivo = 1492, igual que `git show origin/dev:capabase_core/src/engine/capabase.ts | wc -l` = 1492. El cierre del bloque necesita el mensaje «cierra el bloque 1/8 de #18» (lo pone el director)
- RF-01 · C10 → la suite de core (106) y la de jurídico (3) en verde
- RF-02 · C1–C6 → `capabase_core/test/store-filtro.test.ts` › «C1…C6 · … (<store>)»
- RF-02 · C7–C10 → `store-filtro.test.ts` › «C7 · Postgres no carga la colección completa», «C8 · índices…», «C9 · base con el esquema anterior…», «C10 · el motor busca por correo y por empresa con filtro»
- RF-02 · C11 → el grep no imprime nada (sale con código 1)
- RF-02 · C12 → el grep «cargan la colección completa» no imprime nada (sale con código 1)
- RF-02 · C13 → `pnpm --filter @capabase/core test`: 106 pasados, sin «failed»
- RF-03 · C1, C3–C10 → `capabase_core/test/aislamiento.test.ts` (describe.each FileStore / PostgresStore)
- RF-03 · C2 → `grep -c "method ===" capabase_core/src/api/handler.ts` = 0
- RF-03 · C11 → vitest de aislamiento en verde con los dos stores
- RF-03 · C12 → suite de core en verde; no toqué `api`, `plantillas`, `postgres-store` ni `s3-storage` (el diff con `origin/dev` de la rama solo agrega los 3 tests de la etapa 2)
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/18/01-spec.md` → «SIN PLANTILLAS», sale con 0

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: es la vuelta 1.

## Desvíos
- **`capabase_core/test/aislamiento/casos-base.ts` no se crea.** Los 43 casos viven en `aislamiento.test.ts` (`casosBase`) porque el candado del probador no le dejó escribir el helper (02-pruebas.md §Desviación avisada). Si lo creara, duplicaría lo que el test ya tiene, y el test ignora un caso con la misma clave. La matriz sigue descubriendo `casos-*.ts`, así que los bloques siguientes suman el suyo.
- **Rutas más estrictas (RF-03 · S2, previsto por la spec):** `health` y `stats` quedan solo en GET; `settings`, `folder`, `team/:id`, `templates/:id/docx` y `catalogs/...` ya no aceptan segmentos extra. Una ruta así responde 404 «Ruta no encontrada» con sesión, o 401 sin ella. Las suites de core y jurídico siguen en verde.
- **Tareas del sistema sobre empresas que existen:** `init` (recuperar trabajos interrumpidos) y `purgeExpired` (poda de bitácora por fecha) ahora recorren `orgs` y abren cada empresa con `paraEmpresa`. Un trabajo o evento huérfano, de una empresa ya borrada, deja de alcanzarse. `deleteOrg` ya los borra todos, así que hoy no queda ninguno. La spec RF-01 §6 deja el cómo al constructor y no agrega a `datos/` un lector entre empresas.

## Notas fuera de alcance (FA-128, no aplicadas)
- El README no describe `store.paraEmpresa` ni la regla «colecciones por empresa solo desde `datos/`». RF-01 no lista el README; lo sumaría el bloque de integración o una tarea de docs.
- `docs/brain/decisiones/ADR-029-postgres-store.md`: su nota de volumen («cargan la colección completa») queda superada por RF-02. Es ruta de riesgo alto y está fuera de alcance (RF-02 §3 NO). Va para el bibliotecario.
- `findOne` con filtro y sin predicado en Postgres trae todas las filas que calzan y entrega la primera, sin `limit 1`. Con `email` único da 1 fila (C7 y C10), y RF-02 §3 NO deja fuera `limit` en la interfaz.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
