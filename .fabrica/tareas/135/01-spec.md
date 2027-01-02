# Spec · tarea 135 · Los tres almacenes tratan igual un registro repetido

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #135

## 1. Objetivo
`MemoryStore` (el almacén en memoria de las pruebas del núcleo y del nicho jurídico) rechaza un `insert` con un id que ya
existe en la colección, igual que `FileStore` y `PostgresStore`, en vez de sobrescribirlo en silencio. Una prueba de
contrato corre los mismos casos (insert repetido, `findOne`, `update`) en los tres almacenes y falla si uno se comporta
distinto. Así una prueba en memoria ya no oculta una idempotencia o una unicidad que en producción falla (issue #135).

## 2. Contexto (fuentes)
- RO-106 · `docs/brain/reglas/capa-servidor.md` línea 6: los tres almacenes responden igual a la misma operación; hoy
  `MemoryStore.insert` sobrescribe un id repetido y los otros dos lanzan «Duplicado»; pide una prueba de contrato que
  corra los tres.
- RO-99 · `docs/brain/reglas/tests.md` línea 5: la spec que invierte un comportamiento busca las pruebas que fijan lo
  viejo (ver §6 · S3).
- ADR-029 (Postgres con una tabla jsonb): contexto de `PostgresStore`; en pruebas se usa PGlite embebido, como
  `capabase_core/test/postgres-store.test.ts` y `capabase_core/test/store-colecciones.test.ts` (no hace falta una base
  externa).
- Comportamiento de referencia medido en el código (FA-48):
  - `FileStore.insert` lanza `new Error(\`Duplicado: ${item.id}\`)` y no toca el registro (`capabase_core/src/store/file-store.ts:67`).
  - `PostgresStore.insert` hace `on conflict do nothing` y lanza el mismo `Error` (`capabase_core/src/store/postgres-store.ts:197`).
  - `MemoryStore.insert` hace `m.set(...)` sin mirar si el id existe (`capabase_core/src/store/file-store.ts:164-167`;
    RO-106 cita `:143`, la línea se movió). La premisa del issue es cierta: no está hecho.
  - `update` de un id inexistente: los tres lanzan `HttpError(404, "No encontramos lo que buscas")`
    (`file-store.ts:78`, `file-store.ts:170`, `postgres-store.ts:206`).
- Spec del producto: sin tramo. El issue es una lección a código (origen bibliotecario), no nombra RF ni RN; no se usó
  el mapa.

## 3. Alcance
**SÍ**
- `MemoryStore`: `insert` con un id que ya existe en la misma colección rechaza con un `Error` cuyo mensaje es
  exactamente `Duplicado: <id>` y deja intacto el registro guardado (mismo contrato que `FileStore` y `PostgresStore`).
- `MemoryStore`: `insert` con un id nuevo sigue igual (devuelve una copia del ítem y lo guarda); el mismo id en otra
  colección no choca.
- Prueba de contrato nueva en `capabase_core/test/store-contrato.test.ts` que corre los mismos casos contra
  `MemoryStore`, `FileStore` (carpeta de `mkdtemp`, borrada al terminar) y `PostgresStore` (PGlite): insert nuevo, insert
  con id repetido, `findOne` tras el repetido, `update` (existente e inexistente) y el mismo id en otra colección.

**NO**
- Cambiar `FileStore` o `PostgresStore` (ya cumplen; solo se leen de referencia).
- Cambiar la interfaz `Store`/`Collection` de `capabase_core/src/store/store.ts` ni agregar una clase de error nueva
  (p. ej. un `HttpError(409)`): el contrato es el `Error` con `Duplicado: <id>` que ya lanzan los otros dos.
- Editar RO-106 en `docs/brain/reglas/capa-servidor.md` para cerrarla o corregir su línea `:143`: lo hace el
  bibliotecario en su PR «Aprendizajes · reglas» (la recepción y el issue lo dicen; `docs/brain/reglas/**` es riesgo alto).
- Tocar los módulos que hoy atrapan «Duplicado» (`src/auth/intentos.ts`, `src/avisos/avisos.ts`, `src/cobro/aplicar.ts`,
  `src/entrada/correo-entrada.ts`, `src/plataforma/planes.ts`, `src/plataforma/suscripciones.ts`, `src/tareas/tareas.ts`)
  ni sus comentarios (p. ej. `cobro/aplicar.ts:8`, que nombra solo archivo y Postgres): quitar sus arreglos a mano es otra
  tarea (ver §8).
- Modificar pruebas existentes de `capabase_core/test/` o de `capausuario_nicho_juridico/` (ver §6 · S3).
- `remove`, `get`, `find` y `colecciones()` fuera de lo que los casos de arriba usan para leer: `colecciones()` ya tiene
  su prueba de tres almacenes (`store-colecciones.test.ts`).
- Dependencias nuevas (PGlite ya está en el núcleo).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/store/file-store.ts` | modificar | solo `MemoryStore.insert`: rechazar el id repetido con `Duplicado: <id>` sin tocar el registro |
| `capabase_core/test/store-contrato.test.ts` | crear | prueba de contrato de C1..C6 sobre los tres almacenes |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 135`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea). Cada caso C1..C6 corre una vez por almacén, con el nombre del almacén
en el `describe` o en el título (p. ej. `describe.each` sobre `MemoryStore`, `FileStore`, `PostgresStore`), una colección
propia del caso y datos inventados. Sobre el código de `origin/dev`, C2, C3 y C4 fallan solo en el caso `MemoryStore` y
pasan en los otros dos: esa es la prueba de que el contrato detecta al almacén que se aparta.

- **C1** · Dado un almacén recién creado (cada uno de los tres) con la colección `contrato_insert` vacía · Cuando se
  llama `insert({ id: "x1", name: "Primero", n: 1 })` · Entonces la promesa resuelve con `{ id: "x1", name: "Primero",
  n: 1 }` y `get("x1")` devuelve ese mismo objeto
  · **Verifica:** `capabase_core/test/store-contrato.test.ts` › «C1 · insert de un id nuevo lo guarda»
- **C2** · Dado un almacén (cada uno de los tres) con `{ id: "x1", name: "Primero", n: 1 }` ya insertado en la colección
  `contrato_dup` · Cuando se llama `insert({ id: "x1", name: "Segundo", n: 2 })` · Entonces la promesa rechaza con un
  `Error` cuyo `message` es exactamente `Duplicado: x1`, y después `get("x1")` devuelve `{ id: "x1", name: "Primero",
  n: 1 }` y `find()` devuelve un solo registro
  · **Verifica:** `capabase_core/test/store-contrato.test.ts` › «C2 · insert con id repetido rechaza con Duplicado y no pisa el original»
- **C3** · Dado el mismo estado de C2 después del insert rechazado · Cuando se llama `findOne({ name: "Primero" })` y
  `findOne({ name: "Segundo" })` · Entonces el primero devuelve el registro con `id: "x1"` y `n: 1`, y el segundo devuelve
  `undefined`
  · **Verifica:** `capabase_core/test/store-contrato.test.ts` › «C3 · findOne no ve los datos del insert repetido»
- **C4** · Dado un almacén (cada uno de los tres) con `{ id: "x1", name: "Primero", n: 1 }` insertado en la colección
  `contrato_update` · Cuando se llama `update("x1", (d) => void (d.n = 5))` · Entonces la promesa resuelve con
  `{ id: "x1", name: "Primero", n: 5 }` y `get("x1")` devuelve `n: 5`; y un `insert({ id: "x1", name: "Otro", n: 9 })`
  posterior rechaza con `Duplicado: x1` y deja `n: 5`
  · **Verifica:** `capabase_core/test/store-contrato.test.ts` › «C4 · update cambia el registro y el id sigue ocupado»
- **C5** · Dado un almacén (cada uno de los tres) con la colección `contrato_faltante` vacía · Cuando se llama
  `update("no-existe", (d) => d)` · Entonces la promesa rechaza con `status: 404` y `message: "No encontramos lo que buscas"`
  · **Verifica:** `capabase_core/test/store-contrato.test.ts` › «C5 · update de un id inexistente responde 404»
- **C6** · Dado un almacén (cada uno de los tres) con `{ id: "x1", name: "Primero", n: 1 }` en la colección `contrato_a` ·
  Cuando se llama `insert({ id: "x1", name: "Otra colección", n: 2 })` en la colección `contrato_b` · Entonces la promesa
  resuelve y `collection("contrato_a").get("x1")` sigue con `name: "Primero"`
  · **Verifica:** `capabase_core/test/store-contrato.test.ts` › «C6 · el mismo id en otra colección no choca»
- **C7** · Dado el diff de la rama · Cuando se corre
  `git diff -U0 origin/dev...HEAD -- 'capabase_core/src/store/file-store.ts' ':(exclude).fabrica'` · Entonces cada
  cabecera de tramo `@@ -a,b +c,d @@` tiene `a` mayor o igual que 148 (la línea de `export class MemoryStore` en
  `origin/dev`): `FileCollection` y `FileStore` no cambian
  · **Verifica:** el comando exacto y la lectura de sus líneas `@@`
- **C8** · Dado el arreglo aplicado · Cuando se corren `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` · Entonces los dos salen con código 0, con
  `test/store-contrato.test.ts` incluido (ninguna prueba existente que usa `MemoryStore` se rompe por el cambio)
  · **Verifica:** los dos comandos, exactos (paso `test` del gate)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura a la base real ni al orquestador. `MemoryStore` solo vive en pruebas (se exporta
  en `capabase_core/src/server.ts:13`; ningún código de `src/` lo instancia, medido con Grep). La prueba nueva usa PGlite en
  memoria y una carpeta de `mkdtemp` que borra en `afterAll`.
- **Riesgo de conducta:** el cambio invierte lo que hace `MemoryStore` con un id repetido. Los módulos que dependen de
  «Duplicado» (`intentos.ts:159`, `avisos.ts:190`, `aplicar.ts:169`, `correo-entrada.ts:163` y `:311`,
  `planes.ts:35-38`, `tareas.ts:110`) ya lo atrapan; con el arreglo, sus pruebas en memoria pasan por esa rama, que es la
  de producción.
- **Nivel esperado: alto.** `capabase_core/src/store/**` es `alto` en `riesgo.reglas_proyecto` de `factory.config.json`
  («capa que escribe la base de todos los SaaS»), también por la skill `reglas-proyecto` (el núcleo afecta a todos los
  nichos). La prueba nueva sola sería baja (`excepto_tests`). Nada lo sube más; lo revisa `smorales-ia`. La recepción
  estimó «ni alto ni medio»: no miró esa regla del proyecto.
- **Carril esperado:** `sin-ui` (código de núcleo sin pantalla ni capa `app/api/**`).
- **S1** · Los tres almacenes lanzan un `Error` simple (no `HttpError`) con `Duplicado: <id>`; `MemoryStore` copia ese
  mismo contrato · fuente: `file-store.ts:67`, `postgres-store.ts:197`.
- **S2** · PGlite corre en la nube sin base externa · fuente: `store-colecciones.test.ts` y `postgres-store.test.ts` ya
  lo usan en la suite del núcleo (responde la duda 2 de la recepción: se prueban los tres, sin saltar Postgres).
- **S3** · Ninguna prueba existente depende de que `MemoryStore` sobrescriba un id repetido · fuente: muestreo con Grep
  de los `insert` de `consola.test.ts`, `limites.test.ts`, `planes.test.ts`, `registro-eliminacion.test.ts`,
  `respaldo.test.ts`, `suscripcion.test.ts` y `tareas.test.ts` (la siembra de planes va guardada con `find().length`); no se
  recorrieron los 262 `insert` de 88 archivos del núcleo ni las pruebas del jurídico. Lo cierra C8. Si el gate muestra una
  prueba roja por este cambio, es un defecto real (la misma prueba fallaría sobre `FileStore` o Postgres): el constructor
  la anota como pendiente en su informe y no la edita fuera de §4 (FA-128); la spec se amplía en otra vuelta.

## 7. Preguntas abiertas
- P1 · ¿La prueba de contrato debe cubrir también `remove`, `get` y `find` por separado? · **Bloquea:** no · **Se
  resuelve con:** el issue nombra solo «insert con id repetido, findOne, update»; lo demás queda fuera (§3 NO).

## 8. Fuera de la Spec
- Cerrar RO-106 (quitar «Hoy no» y corregir `:143`) cuando la prueba exista: lo propone el bibliotecario en su PR de
  reglas, no esta tarea (issue #135: «Regla propuesta: RO-106 (PR «Aprendizajes · reglas»)»).
- Quitar los arreglos a mano de contadores e idempotencias que #18 y #22 hicieron módulo por módulo (el issue lo cuenta
  como síntoma, no lo pide).
