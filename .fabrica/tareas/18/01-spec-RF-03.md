# Spec · tarea 18 · RF-03 · Pruebas de aislamiento (tanda A, bloque 1)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Bloque:** 1/8 «aislamiento por empresa» (base)

## 1. Objetivo
El núcleo `capabase_core` gana dos pruebas que demuestran que una empresa no ve, cambia ni borra datos de otra: una
matriz que recorre cada endpoint con sesión (la lista sale del enrutador, así un endpoint nuevo sin caso la hace fallar)
y un recorrido del código que prohíbe abrir una colección por empresa con `store.collection` fuera de
`capabase_core/src/datos/`. Ambas corren con `FileStore` y con `PostgresStore` (PGlite). Es la red que sostiene al
resto de la tanda.

## 2. Contexto (fuentes)
- Spec §1.2 · **RF-03** (a) matriz y (b) lista blanca, con `FileStore` y `PostgresStore` (PGlite). Sin ⚠ en el mapa.
- Spec §1.2 · RF-01 (acceso filtrado `store.paraEmpresa(orgId)`, 404 «no existe» y lista de colecciones por empresa) y
  RF-02 (filtro de igualdad): los construye el mismo bloque 1; RF-03 los comprueba.
- Spec §1.1 · **RN-01** (un dato de otra empresa responde como si no existiera, 404; nunca se entrega, modifica ni borra).
- ADR-034 (capa estructural propia: «matriz de aislamiento en las pruebas») · ADR-002 (lo común va al núcleo).
- Skill `reglas-proyecto`: cambio del núcleo con prueba en `capabase_core/test/`; `src/api/**` y `src/engine/**` riesgo alto.
- Referencia de la fábrica §Tanda: los tests de un bloque cerrado no se tocan en los bloques siguientes (de ahí §3, casos por archivo).
- RO-86 (pruebas con datos inventados, nunca `idea_base/`) · RO-45 (`.data/` nunca se sube) · RO-26 (pnpm desde la raíz).
- Diseño de apoyo (no es la Spec; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §3
  (colecciones por empresa) y §4.3.
- Pedido: sin adjuntos. Respuestas: el issue trae la sección vacía.

## 3. Alcance
**SÍ**
- Una tabla de rutas exportada, `RUTAS` en `capabase_core/src/api/rutas.ts`: una entrada `{ metodo, patron, sesion }` por
  endpoint (`metodo` ∈ GET·POST·PATCH·PUT·DELETE; `patron` con segmentos variables `:nombre`; `sesion` booleano). Es la
  «lista de endpoints que sale del enrutador» de RF-03 (a).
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
- La matriz de aislamiento (RF-03 a) en `capabase_core/test/aislamiento.test.ts`: dos empresas A y B, la sesión de B
  contra cada ruta con sesión; 404 con ids de A; ningún listado de B con datos de A; A queda igual.
- Los casos de la matriz viven en archivos `capabase_core/test/aislamiento/casos-*.ts` (cada uno exporta sus casos y,
  si los necesita, los datos de partida que siembra en A y B); la matriz junta todos los que encuentra. Este bloque crea
  `casos-base.ts` con las 43 rutas de hoy. Así un bloque posterior agrega su archivo sin tocar los de este (§6 S3).
- La comprobación de completitud: una ruta con sesión sin caso, o un caso sin ruta, hace fallar la prueba.
- La lista blanca (RF-03 b): un recorrido de los `.ts` de `capabase_core/src/` que falla si una colección por empresa
  se abre con `.collection(` fuera de `capabase_core/src/datos/` sin pasar por `paraEmpresa(…)`.
- (a) y (b) corren dentro de un mismo `describe.each` sobre `FileStore` (carpeta temporal) y `PostgresStore` (PGlite).
- Si la matriz encuentra una fuga en un endpoint de hoy (no responde 404 o muestra datos de A), se corrige en el motor
  en este mismo bloque, sin cambiar el texto de su mensaje.

**NO**
- Construir `store.paraEmpresa` ni mover el motor a él (RF-01 · Spec §1.2, mismo bloque 1) ni el filtro de igualdad en
  `Collection`/Postgres (RF-02 · Spec §1.2, mismo bloque 1): esta spec solo los prueba.
- Casos de la matriz y datos de partida de los endpoints y colecciones que agregan los bloques siguientes de esta tanda:
  sesiones `auth/sessions…` (RF-04 · Spec §1.3, bloque 2), `avisos` y sus rutas (RF-25…RF-30 · Spec §1.7, bloque 3),
  verificación, recuperación e invitaciones (RF-06…RF-09 · Spec §1.3, bloque 4), `suscripciones` y planes
  (RF-10…RF-13 · Spec §1.4, bloque 5), operadores y consola (RF-14…RF-17 · Spec §1.5, bloques 6 y 7). Cada uno agrega su
  `casos-<bloque>.ts`; la completitud de este bloque es la que los obliga.
- La colección `cobros` y sus casos (RF-18…RF-24 · Spec §1.6, tanda B, sin número de issue): la lista blanca ya incluye
  el nombre `cobros`, pero no se siembra ni se prueba aquí.
- Cambiar el texto de un mensaje de error existente, el cuerpo de una respuesta o renombrar una ruta.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`) o las pruebas existentes de `capabase_core/test/`.
- La segunda barrera con seguridad por fila de Postgres (diseño §4.4; no está en la Spec).
- Dependencias nuevas: vitest, PGlite y pizzip ya están.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/api/rutas.ts` | crear | `RUTAS`: las 48 rutas de hoy (5 públicas, 43 con sesión) con `metodo`, `patron`, `sesion` |
| `capabase_core/src/api/handler.ts` | modificar | resolver cada petición contra `RUTAS`; mismo comportamiento por endpoint |
| `capabase_core/src/engine/capabase.ts` | modificar | solo si la matriz encuentra una fuga en un endpoint de hoy: el 404 que falta |
| `capabase_core/test/aislamiento.test.ts` | crear | matriz (a), completitud, lista blanca (b), con `FileStore` y `PostgresStore` (C1, C3…C11) |
| `capabase_core/test/aislamiento/casos-base.ts` | crear | casos y datos de partida de las 43 rutas con sesión de hoy |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado el módulo `capabase_core/src/api/rutas.ts` · Cuando la prueba importa `RUTAS` · Entonces cada entrada
  trae `metodo` ∈ {GET, POST, PATCH, PUT, DELETE}, `patron` (texto sin `/` inicial) y `sesion` booleano; no hay dos
  entradas con el mismo `metodo` + `patron`; las de `sesion: false` son exactamente `GET health`, `GET pack`,
  `POST auth/login`, `POST auth/register` y `POST auth/logout`; y las 43 rutas con sesión de §3 están con `sesion: true`.
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C1 · RUTAS lista las rutas públicas y con sesión de hoy»
- **C2** · Dado `capabase_core/src/api/handler.ts` tras el cambio (hoy tiene 44 líneas con `method ===`) · Cuando se
  cuenta la comparación de método fuera de la tabla · Entonces `grep -c "method ===" capabase_core/src/api/handler.ts`
  imprime `0` (el enrutador no decide rutas por fuera de `RUTAS`).
  · **Verifica:** el comando `grep -c "method ===" capabase_core/src/api/handler.ts` desde la raíz → `0`
- **C3** · Dado un admin de B con sesión (cookie de `POST auth/login`) · Cuando llama `POST stats`, `GET settings/otra`
  y `GET jobs/<id de un trabajo de B>/desconocido` (ninguna está en `RUTAS`) · Entonces cada una responde 404 con cuerpo
  `{"error":"Ruta no encontrada"}`.
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C3 · una ruta fuera de RUTAS responde 404 Ruta no encontrada»
- **C4** · Dado `RUTAS` y los casos de todos los archivos `capabase_core/test/aislamiento/casos-*.ts` · Cuando la prueba
  llama `rutasSinCaso(rutas, casos)` (devuelve las claves `"<METODO> <patron>"` de las rutas con sesión sin caso y de
  los casos sin ruta) · Entonces con la tabla real devuelve `[]`, y con la tabla real más
  `{ metodo: "GET", patron: "nueva/:id", sesion: true }` devuelve `["GET nueva/:id"]`.
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C4 · una ruta con sesión sin caso hace fallar la matriz»
- **C5** · Dado cada ruta con `sesion: true` de `RUTAS` · Cuando se llama sin cookie ni `Authorization` · Entonces
  responde 401 con cuerpo `{"error":"Tu sesión terminó. Vuelve a entrar."}`.
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C5 · toda ruta con sesión pide sesión»
- **C6** · Dado dos empresas creadas con `POST auth/register` («Empresa Prueba A», admin `admin-a@ejemplo.cl`;
  «Empresa Prueba B», admin `admin-b@ejemplo.cl`), un pack de prueba con un mantenedor, una plantilla fija y un tipo de
  cotejo, y en cada empresa: un editor más, un trabajo con un archivo subido y procesado hasta `generada` (con salida),
  un ítem de mantenedor y eventos de bitácora · Cuando el admin de B llama cada caso cuya ruta lleva un id de A
  (`team/:id…` con el editor de A, `catalogs/:catalogo/:id` con el ítem de A, `jobs/:id…` con el trabajo, el archivo y
  la salida de A) · Entonces cada respuesta es 404 y su cuerpo no contiene el id de la empresa A, «Empresa Prueba A»,
  `admin-a@ejemplo.cl`, el correo del editor de A ni el id del trabajo de A.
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
  `org_audit`, y los bytes de su copia Word de la plantilla fija) · Cuando la sesión de B corrió todos los casos,
  incluidas las mutaciones sin id de A (`PATCH auth/profile`, `POST team`, `PATCH settings`, `POST catalogs/:catalogo`,
  `POST jobs`, `PUT`/`POST`/`DELETE templates/:id/docx`) y al final `DELETE org` de B · Entonces la foto de A es igual
  (`toEqual`) a la de antes.
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C8 · A queda igual después de la matriz» (RN-01)
- **C9** · Dado la función `aperturasFueraDeDatos(archivos)` de la prueba (recibe `{ ruta, texto }[]`, devuelve
  `"<ruta>:<línea>"` de cada violación; colecciones por empresa: `jobs`, `catalog_items`, `org_audit`,
  `suscripciones`, `cobros`, `avisos`) · Cuando recibe estos textos · Entonces:
  `this.store.collection<Job>("jobs")` en `capabase_core/src/engine/x.ts` → 1 violación;
  lo mismo en `capabase_core/src/datos/x.ts` → 0;
  `this.store.paraEmpresa(s.org.id).collection<Job>("jobs")` en `capabase_core/src/engine/x.ts` → 0;
  `this.store.collection<Org>("orgs")` en `capabase_core/src/engine/x.ts` → 0 (colección global);
  `this.store.collection(nombre)` en `capabase_core/src/engine/x.ts` → 1 (nombre que no se puede comprobar).
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C9 · la lista blanca detecta store.collection fuera de datos»
- **C10** · Dado todos los `.ts` de `capabase_core/src/` leídos del disco · Cuando la prueba les pasa
  `aperturasFueraDeDatos` · Entonces devuelve `[]` (con RF-01 construido: hoy `capabase.ts` abre `jobs`,
  `catalog_items` y `org_audit` con `store.collection` en sus líneas 128–136).
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C10 · ninguna colección por empresa se abre fuera de datos»
- **C11** · Dado la prueba completa · Cuando corre `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose`
  desde la raíz · Entonces sale con código 0 y cada caso C1 y C3…C10 aparece dos veces, una con «FileStore» y otra con
  «PostgresStore» en su título.
  · **Verifica:** ese comando: código 0 y los títulos de cada caso con los dos stores en la salida
- **C12** · Dado las pruebas existentes del núcleo · Cuando corre `pnpm --filter @capabase/core test` · Entonces
  pasan todas, y `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/core.test.ts capabase_core/test/privacidad.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'`
  no imprime nada (el enrutador con tabla no rompe ningún endpoint de hoy).
  · **Verifica:** los dos comandos: el primero con código 0, el segundo sin salida

Camino de error y Regla D: el camino de error son los 404 y 401 de C3, C5 y C6 con sus mensajes de hoy. No hay
pantalla ni mutación desde una interfaz en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura a una base real ni al orquestador: la matriz usa una carpeta temporal y PGlite
  en memoria, con datos inventados («Empresa Prueba A/B», `@ejemplo.cl`). Nada de `idea_base/` ni `.data/` (RO-86, RO-45).
- **Riesgo de seguridad:** el cambio de `handler.ts` toca cada ruta de la API: un error en la tabla deja un endpoint sin
  sesión o sin la comprobación CSRF. Lo cubren C1, C5 y C12.
- **Nivel esperado: alto.** `capabase_core/src/api/**` y `capabase_core/src/engine/**` son alto en
  `riesgo.reglas_proyecto` y en la skill `reglas-proyecto`; el bloque 1 suma `capabase_core/src/datos/**` (RF-01). Ya es
  el máximo; nada lo baja.
- **S1** · Las colecciones por empresa que hoy existen en el store son `jobs`, `catalog_items` y `org_audit`; archivos
  y salidas viven dentro de `jobs` (`files`, `outputs`) y las plantillas propias en el almacenamiento de archivos, no en
  una colección (medido en `capabase_core/src/engine/capabase.ts` líneas 122–136, 655–659 y 1252–1258). La matriz las
  cubre por sus rutas. Los nombres `suscripciones`, `cobros` y `avisos` salen del diseño §3.
- **S2** · `GET stats` y `GET health` hoy responden a cualquier método y `settings`/`folder` ignoran segmentos extra
  (`handler.ts` líneas 63, 97–98, 122–125, 140–142). Con la tabla quedan solo en GET y con su patrón exacto (C3). Medido:
  el SDK (`capabase_core/src/client.ts` líneas 88, 133, 174–175) los llama así, los nichos no hacen `fetch` directo a
  `/api/` (Grep sin resultados en `capausuario_nicho_*`) y el chequeo de salud de Railway es `GET /api/health`
  (`capausuario_nicho_*/railway.json`).
- **S3** · La referencia de la fábrica §Tanda dice que los tests de un bloque cerrado no se tocan: por eso los casos van
  en un archivo por bloque (`casos-*.ts`) y la matriz los junta. Si un bloque posterior agrega una ruta con sesión sin su
  archivo de casos, C4 falla en ese bloque: es lo que pide RF-03 («un endpoint sin caso hace fallar la prueba»).
- **S4** · C10 queda en verde solo cuando RF-01 movió el motor a `store.paraEmpresa` / `capabase_core/src/datos/`: RF-01
  y RF-03 se construyen juntos en el bloque 1 (recepción §Bloques de la tanda).
- **S5** · (b) es un recorrido del código: no depende del store, pero corre dentro del mismo `describe.each` para cumplir
  «ambas corren con `FileStore` y con `PostgresStore`» (RF-03) tal cual.

## 7. Preguntas abiertas
- P1 · RF-01 nombra «plantillas, archivos, salidas» como colecciones con `orgId`; en el código no son colecciones del
  store (S1). ¿Basta con que la matriz las cubra por sus rutas? · **Bloquea:** no · **Se resuelve con:** RF-03 (a) mide
  por endpoints y RN-01 por lo que ve la sesión; RF-01 decide si se vuelven colecciones (mismo bloque).

## 8. Fuera de la Spec
- La segunda barrera con seguridad por fila de Postgres (`set_config('app.org_id', …)`): diseño §4.4, «no entra en la
  v1»; la Spec no la pide.
