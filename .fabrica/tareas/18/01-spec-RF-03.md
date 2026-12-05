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
