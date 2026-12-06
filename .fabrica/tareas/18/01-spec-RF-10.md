# Spec · tarea 18 · RF-10 · Catálogo de planes (tanda A, bloque 5)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 5/8 «planes, límites y estado» (RF-10, RF-11, RF-12, RF-13)
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas, dos rondas). Primera ronda (`issue.md:18-35`):
  INT-1 · P1 (responde RF-10 · P1), INT-1 · P3 (marca `operador`), INT-1 · P8 y «se acepta el supuesto» (`issue.md:35`)
  para RF-10 · P2 (S2) y RF-10 · P3 (S5). Segunda ronda (`issue.md:38-49`): ninguna respuesta nombra RF-10 ni cambia
  `planes` o `GET plans`; RF-16 · P1 (`issue.md:48`, baja de la empresa) deja `planes` fuera de la baja, como ya decía S6;
  `issue.md:49` acepta los supuestos restantes. Esta spec no tenía preguntas abiertas en la segunda ronda.

## 1. Objetivo
El núcleo gana el catálogo de planes como datos: una colección global `planes` que se siembra con tres planes de
partida solo si está vacía al arrancar, y una ruta pública `GET plans` que entrega los planes visibles ordenados. Así
nombres, precios y límites quedan en la base (los cambia el operador después) y no en el código (RN-07). Es la pieza
que RF-11 y RF-12 leen para los límites. Solo núcleo y API, sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.4 · **RF-10** (fila del mapa: línea 65, sin ⚠): colección `planes` con `id`, `nombre`, `descripcion`,
  `precioMensual` (texto CLP o vacío), `limites { trabajosMes, miembros }`, `visible`, `orden`; siembra si está vacía al
  arrancar (`inicial` «Inicial» 30/3, `profesional` «Profesional» 150/10, `empresa` «Empresa» 1.000/50, precio vacío,
  visibles); `GET plans` pública entrega los visibles ordenados.
- Spec §1.1 · **RN-07** (planes, precios y límites son datos, no constantes del código; un plan sin precio se muestra
  «A convenir») · **RN-05** (montos CLP en texto canónico sin decimales).
- Spec §1.4 · RF-11 (plan de prueba `CAPABASE_PLAN_PRUEBA`), RF-12 (límites `trabajosMes`, `miembros`), RF-13: mismo
  bloque 5, leen este catálogo; aquí solo se nombran para el NO. Spec §1.5 · RF-16 (`GET/POST plataforma/plans`,
  `PATCH plataforma/plans/:id`): bloque 7. Spec §1.9 · RF-42 (`/precios`, «A convenir»): tanda C.
- Spec §1.2 · RF-03 y su spec hermana `01-spec-RF-03.md` §3 y §5 C1: la tabla `RUTAS` de `capabase_core/src/api/rutas.ts`
  (con `sesion` por ruta y la marca `operador: true` para las rutas del operador) y la lista `PUBLICAS_PERMITIDAS` de
  `capabase_core/test/aislamiento.test.ts`; `publicasFueraDeLista` cuenta las entradas con `sesion: false` y sin
  `operador: true`; la matriz exige caso solo para las rutas con sesión de empresa.
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto; si choca, manda la Spec):
  `capa_estructura_sass/01-diseno-construccion.md` §2 (`plataforma/` guarda los planes), §3 (`planes` es global),
  §7.1 (semilla «si `planes` está vacía»; el responsable pone los valores definitivos en la consola) y §14 (`GET plans`
  pública, «para `/precios`»); `capa_estructura_sass/04-prompts-v0.md` línea 70 (`interface Plan` con los 7 campos).
- Issue #18, «Notas» (`issue.md:16`): solo backend; módulos nuevos en `capabase_core/src/plataforma/`; `capabase.ts`
  delega; sin dependencias nuevas.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`):
  - INT-1 · P1 (`issue.md:22`, responde también RF-10 · P1): RF-03 C1 pasa de «exactamente» a «contiene»; cada bloque que
    agrega una ruta pública la suma a la lista permitida de esa prueba **en su mismo bloque** → C11.
  - INT-1 · P3 (`issue.md:24`): las rutas del operador llevan una marca propia en `RUTAS` (`operador: true`); `GET plans`
    no es del operador → C10 (sin la marca).
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado (crear o pasar módulos y delegar,
    sin lógica propia) → §3 SÍ, C12 y S7.
  - `issue.md:35` («Todas las demás preguntas: se acepta el supuesto»): RF-10 · P2 (S2, descripción vacía en la semilla) y
    RF-10 · P3 (S5, empate de `orden` sin fijar).
  - RF-25 · P2 (`issue.md:34`) y RF-16 · P1 (`issue.md:48`): la baja de la empresa borra sus datos por empresa y conserva
    cobros y bitácora de plataforma; ninguna nombra `planes`, que es global → S6.
- ADR-002 (lo común va al núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos
  inventados, nunca `idea_base/`) · RO-45 (`.data/` nunca se sube).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill
  `spec-factory`; se reporta); `src/api/**` y `src/engine/**` son riesgo alto; código en inglés salvo los nombres de
  campo que fija la Spec.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Tipo `Plan` en `capabase_core/src/types.ts` con exactamente los campos de RF-10: `id`, `nombre`, `descripcion`
  (texto), `precioMensual` (texto: CLP sin decimales o `""`), `limites { trabajosMes: number, miembros: number }`,
  `visible` (booleano) y `orden` (número).
- Colección global `planes` en el store (no pasa por `paraEmpresa`: no tiene `orgId`).
- Al arrancar (`Capabase.init`, antes de que `whenReady()` resuelva), si `planes` no tiene ningún registro, se insertan
  tres: `inicial` «Inicial» (30, 3), `profesional` «Profesional» (150, 10) y `empresa` «Empresa» (1000, 50), con
  `precioMensual: ""`, `descripcion: ""`, `visible: true` y `orden` creciente en ese orden (S2).
- Si `planes` ya tiene al menos un registro, el arranque no inserta ni modifica nada en `planes` (lo que el operador
  editó, ocultó o quitó se conserva).
- Dos arranques a la vez sobre la misma base vacía terminan con los tres planes una sola vez y sin que `whenReady()`
  rechace (S4).
- Los valores de la semilla viven en un solo archivo, `capabase_core/src/plataforma/planes.ts` (RN-07: el código solo
  los usa para sembrar). En `capabase.ts` solo el cableado: la llamada a la siembra desde `init` (respuesta INT-1 · P8).
- `GET plans`, pública (con o sin cookie de sesión): responde 200 `{ items }` con los planes de `visible: true`,
  ordenados por `orden` ascendente numérico; cada ítem trae solo los 7 campos de RF-10 y `precioMensual` como texto,
  tal cual está guardado (RN-05).
- `GET plans` entra en `RUTAS` (`capabase_core/src/api/rutas.ts`, de RF-03) con `sesion: false` y sin `operador: true`
  (respuesta INT-1 · P3).
- `"GET plans"` se suma a `PUBLICAS_PERMITIDAS` de `capabase_core/test/aislamiento.test.ts` en este bloque, sin tocar
  nada más de esa prueba (respuesta INT-1 · P1).
- Camino de error: si leer `planes` falla, `GET plans` responde 500 con el mensaje genérico de hoy del handler.

**NO**
- La suscripción, sus estados, `GET account` y el plan de prueba `CAPABASE_PLAN_PRUEBA` (→ #18 RF-11 · Spec §1.4,
  `01-spec-RF-11.md` §3, mismo bloque 5).
- Aplicar los límites `trabajosMes` y `miembros` (402 `limite_trabajos` / `limite_miembros`) (→ #18 RF-12 · Spec §1.4,
  `01-spec-RF-12.md` §3, mismo bloque 5) y la solo lectura de cuenta suspendida (→ #18 RF-13 · Spec §1.4,
  `01-spec-RF-13.md` §3, mismo bloque 5).
- Crear, editar u ocultar planes desde la consola (`GET/POST plataforma/plans`, `PATCH plataforma/plans/:id`, «nunca
  borrar un plan con suscripciones») (→ #18 RF-16 · Spec §1.5, `01-spec-RF-16.md` §3 y §4 `plataforma/planes.ts`, bloque 7).
- Mostrar «A convenir» y la página `/precios` (Spec §1.9 RF-42; tanda C, sin número de issue, recepción «Pedidos
  hermanos»; el issue #18 pide «Solo backend»): la API entrega `precioMensual: ""` y la pantalla decide el texto.
- Contratar un plan, cobro manual o con proveedor (RN-07 segunda parte · Spec §1.6, tanda B sin número de issue).
- Campos `idsProveedor` y `precioUsd` del diseño §3 (no están en RF-10; ver §8).
- Una variable de entorno para los planes; cambiar el `orden` o el contenido de planes existentes al arrancar.
- Borrar o tocar `planes` al dar de baja una empresa (`DELETE org`): `planes` es global (S6).
- Métodos del SDK `capabase_core/src/client.ts` y cambios a `capabase_core/docs/CONTRATO-UI.md` (ver §8).
- Un archivo de casos de la matriz de aislamiento (`capabase_core/test/aislamiento/casos-*.ts`) para `GET plans`: es
  pública y `planes` no es por empresa (RF-03 a pide casos solo para rutas con sesión). Tampoco se toca
  `capabase_core/test/aislamiento/casos-base.ts` ni otra parte de `aislamiento.test.ts` que no sea `PUBLICAS_PERMITIDAS`.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), pantallas de los nichos,
  dependencias nuevas (`package.json` igual) o refactor vecino de `capabase.ts` o del enrutador.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/planes.ts` | crear | valores de la semilla; sembrar si `planes` está vacía (tolera el arranque doble); listar los visibles ordenados |
| `capabase_core/src/types.ts` | modificar | `interface Plan` con los 7 campos de RF-10 |
| `capabase_core/src/engine/capabase.ts` | modificar | solo el cableado: `init` llama a la siembra de `plataforma/planes.ts`; sin datos ni lógica de planes aquí |
| `capabase_core/src/api/handler.ts` | modificar | `GET plans` en la zona pública |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03, bloque 1) entrada `{ metodo: "GET", patron: "plans", sesion: false }` |
| `capabase_core/test/aislamiento.test.ts` | modificar | (lo crea RF-03, bloque 1) solo sumar `"GET plans"` a `PUBLICAS_PERMITIDAS` (C11) |
| `capabase_core/test/planes.test.ts` | crear | pruebas de C1…C10 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (datos inventados; `Capabase` armado como en `capabase_core/test/api.test.ts`: pack de prueba, carpeta
temporal, `LocalStorage`, `LocalGateway`, `secret: "s"`; las rutas se llaman con `createHandlers(app)` y
`new Request("http://localhost/api/<ruta>")`; «leer `planes`» = `store.collection("planes").find()`):

- **C1** · Dado un `MemoryStore` vacío · Cuando se crea `new Capabase({ …, store })` y se espera `app.whenReady()` ·
  Entonces `planes` tiene exactamente 3 registros: `{ id: "inicial", nombre: "Inicial", descripcion: "",
  precioMensual: "", limites: { trabajosMes: 30, miembros: 3 }, visible: true }`, `{ id: "profesional", nombre:
  "Profesional", descripcion: "", precioMensual: "", limites: { trabajosMes: 150, miembros: 10 }, visible: true }` y
  `{ id: "empresa", nombre: "Empresa", descripcion: "", precioMensual: "", limites: { trabajosMes: 1000, miembros: 50 },
  visible: true }` (comparados con `toMatchObject`); los tres tienen `orden` de tipo `number`, con
  `orden(inicial) < orden(profesional) < orden(empresa)`
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta S2 de RF-10 · P2, descripción vacía)
  · **Verifica:** `capabase_core/test/planes.test.ts` › «C1 · al arrancar con planes vacía se siembran los tres»
- **C2** · Dado un `MemoryStore` cuya colección `planes` ya tiene un solo registro `{ id: "a_medida", nombre: "A medida",
  descripcion: "", precioMensual: "", limites: { trabajosMes: 5, miembros: 1 }, visible: false, orden: 9 }` · Cuando se
  crea el `Capabase` y se espera `whenReady()` · Entonces `planes` tiene exactamente 1 registro, igual (`toEqual`) al
  de partida
  · **Verifica:** `capabase_core/test/planes.test.ts` › «C2 · con planes no vacía no se siembra nada»
- **C3** · Dado un primer `Capabase` con `FileStore` en una carpeta temporal, ya listo (C1), y después, con
  `store.collection("planes")`, `update("profesional", (p) => { p.nombre = "Profesional Plus"; p.visible = false; })` y
  `remove("inicial")` · Cuando se crea un segundo `Capabase` con un `FileStore` nuevo sobre la misma carpeta y se espera
  `whenReady()` · Entonces `planes` tiene exactamente 2 registros (`profesional` y `empresa`), `profesional` sigue con
  `nombre: "Profesional Plus"` y `visible: false`, y no hay registro `inicial`
  · **Verifica:** `capabase_core/test/planes.test.ts` › «C3 · reiniciar no vuelve a sembrar ni pisa lo editado»
- **C4** · Dado un store vacío compartido, una vez con `MemoryStore` y otra con `PostgresStore` sobre PGlite (como
  `capabase_core/test/postgres-store.test.ts`) · Cuando se crean dos `Capabase` sobre ese mismo store sin esperar entre
  ellos y se espera `Promise.all([a.whenReady(), b.whenReady()])` · Entonces la promesa se cumple (no rechaza) y
  `planes` tiene exactamente 3 registros, de ids `inicial`, `profesional` y `empresa`
  · **Verifica:** `capabase_core/test/planes.test.ts` › «C4 · dos arranques a la vez siembran una sola vez» (un caso
  por store, con «MemoryStore» o «PostgresStore» en el título)
- **C5** · Dado un `Capabase` listo sobre un `MemoryStore` vacío (semilla de C1) · Cuando se llama `GET /api/plans` sin
  cookie ni `Authorization` · Entonces responde 200 y el cuerpo JSON es `{ items }` con `items.map((p) => p.id)` igual a
  `["inicial", "profesional", "empresa"]`, y `Object.keys(item).sort()` de cada ítem es exactamente
  `["descripcion", "id", "limites", "nombre", "orden", "precioMensual", "visible"]`
  · **Verifica:** `capabase_core/test/planes.test.ts` › «C5 · GET plans sin sesión entrega los planes sembrados»
- **C6** · Dado un `MemoryStore` con estos planes insertados en este orden antes de arrancar (todos con
  `descripcion: ""` y `limites: { trabajosMes: 1, miembros: 1 }`): `{ id: "a", nombre: "Plan A", orden: 10,
  visible: true, precioMensual: "" }`, `{ id: "b", nombre: "Plan B", orden: 2, visible: true, precioMensual: "49000" }`,
  `{ id: "oculto", nombre: "Plan Oculto", orden: 0, visible: false, precioMensual: "" }` y `{ id: "c", nombre: "Plan C",
  orden: 1, visible: true, precioMensual: "" }` · Cuando se llama `GET /api/plans` · Entonces `items.map((p) => p.id)`
  es `["c", "b", "a"]` (orden numérico: 10 va después de 2), ningún ítem tiene `id: "oculto"` y el ítem `b` tiene
  `precioMensual` estrictamente igual (`===`) al texto `"49000"`
  · **Verifica:** `capabase_core/test/planes.test.ts` › «C6 · solo los visibles, por orden, con el precio como texto»
- **C7** · Dado el `Capabase` de C5 con una cuenta creada por `POST /api/auth/register` («Empresa Prueba»,
  `admin@prueba.test`) y su cookie de sesión · Cuando se llama `GET /api/plans` con esa cookie · Entonces responde 200 y
  el cuerpo es igual (`toEqual`) al de la llamada sin cookie de C5
  · **Verifica:** `capabase_core/test/planes.test.ts` › «C7 · GET plans con sesión entrega lo mismo»
- **C8** · Dado un `MemoryStore` cuyo único plan es `{ id: "solo", nombre: "Solo", descripcion: "", precioMensual: "",
  limites: { trabajosMes: 1, miembros: 1 }, visible: false, orden: 1 }` · Cuando se llama `GET /api/plans` · Entonces
  responde 200 con cuerpo `{ "items": [] }`
  · **Verifica:** `capabase_core/test/planes.test.ts` › «C8 · sin planes visibles la lista está vacía»
- **C9** · Dado un `Capabase` listo sobre un store que delega en un `MemoryStore` y, después de `whenReady()`, hace
  rechazar `find` y `findOne` de la colección `planes` con `new Error("fallo de prueba")` · Cuando se llama
  `GET /api/plans` · Entonces responde 500 con cuerpo `{ "error": "Algo no salió bien. Inténtalo de nuevo en unos
  segundos." }` y el cuerpo no contiene «fallo de prueba»
  · **Verifica:** `capabase_core/test/planes.test.ts` › «C9 · si falla la lectura responde el error genérico»
- **C10** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba filtra las entradas con
  `patron === "plans"` · Entonces hay exactamente una, con `metodo: "GET"`, `sesion: false` y sin `operador: true`
  · **Respuesta:** issue.md §Respuestas INT-1 · P3 (la marca `operador` es solo de las rutas del operador)
  · **Verifica:** `capabase_core/test/planes.test.ts` › «C10 · GET plans está en RUTAS sin sesión»
- **C11** · Dado `RUTAS` con la entrada de C10 y `PUBLICAS_PERMITIDAS` de `capabase_core/test/aislamiento.test.ts` con
  `"GET plans"` sumada en este bloque · Cuando corre
  `pnpm --filter @capabase/core exec vitest run aislamiento -t "C1 ·" --reporter=verbose` desde la raíz (antes,
  `test -d node_modules || pnpm install --frozen-lockfile`) · Entonces sale con código 0 y el caso «C1 · RUTAS contiene
  las rutas de hoy y ninguna pública fuera de la lista» de RF-03 pasa con «FileStore» y con «PostgresStore» (con
  `GET plans` en `RUTAS` y fuera de la lista, `publicasFueraDeLista` devolvería `["GET plans"]` y ese caso fallaría)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 (responde RF-10 · P1)
  · **Verifica:** ese comando: código 0 y los dos títulos de C1 en la salida (comando y no un test nuevo: la prueba es la
  de RF-03 C1, que este bloque solo alimenta)
- **C12** · Dado el código de la rama · Cuando se buscan los nombres de la semilla en el núcleo · Entonces
  `grep -rlE '"(Inicial|Profesional|Empresa)"' capabase_core/src` imprime una sola línea,
  `capabase_core/src/plataforma/planes.ts` (hoy no imprime nada: ningún archivo de `capabase_core/src` tiene esos
  textos entre comillas dobles; medido el 05-12)
  · **Respuesta:** issue.md §Respuestas INT-1 · P8 (`capabase.ts` solo cablea)
  · **Verifica:** el comando desde la raíz del repo (grep y no vitest: mide dónde vive la semilla, RN-07)
- **C13** · Dado el cambio completo · Cuando se corren `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` · Entonces ambos terminan con código 0 (las pruebas existentes de
  `capabase_core/test/` y las de los bloques 1–4 siguen pasando con la siembra en `init`)
  · **Verifica:** los dos comandos desde la raíz (skill `reglas-proyecto`; antes,
  `test -d node_modules || pnpm install --frozen-lockfile`)

Camino de error y Regla D: el camino de error es el 500 de C9 con el mensaje genérico de hoy del handler
(`handler.ts:230`). No hay pantalla ni mutación desde una interfaz en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** el primer arranque de cada ambiente con la base vacía de planes **escribe** 3 registros en
  `planes` (dev, qa y producción, por la integración de despliegue): es persistente, pero solo ocurre con la colección
  vacía y no toca datos de empresas. Las pruebas usan `MemoryStore`, carpeta temporal y PGlite, con datos inventados
  (RO-86, RO-45); ninguna escribe en una base real ni llama al orquestador.
- **Riesgo de arranque:** hoy `insert` con un id repetido rechaza («Duplicado: <id>», `file-store.ts:65` y
  `postgres-store.ts:173`); si la siembra no lo tolera, dos réplicas que arrancan juntas dejan `whenReady()` rechazado
  y toda la API en 500. C4 lo cubre.
- **Riesgo de seguridad:** `GET plans` es pública: un campo interno agregado después a `Plan` (p. ej. ids del
  proveedor de cobro) saldría a cualquiera si se entregara el registro entero; C5 fija los 7 campos. Sumar `GET plans` a
  `PUBLICAS_PERMITIDAS` es la única ruta pública nueva de esta RF (C10, C11).
- **Nivel esperado: alto.** Toca `capabase_core/src/api/handler.ts`, `capabase_core/src/api/rutas.ts`,
  `capabase_core/src/engine/capabase.ts` y crea `capabase_core/src/plataforma/**` (`riesgo.reglas_proyecto` de
  `factory.config.json`; skill `reglas-proyecto` §revisor-riesgo). Ya es el máximo; nunca auto-merge.
- **Dependencia de la tanda:** `rutas.ts` y `aislamiento.test.ts` los crea el bloque 1 (RF-03; hoy no existen en la
  rama, medido con Glob el 05-12); si el bloque 1 queda PARCIAL, C10 y C11 no tienen dónde medirse. La siembra en `init`
  corre en todas las pruebas que arman un `Capabase`: RF-11 y RF-12 (mismo bloque) cuentan con ella (`01-spec-RF-11.md`,
  `01-spec-RF-12.md` llenan `planes` antes de crear el `Capabase` cuando no la quieren, C2). RF-16 (bloque 7) modifica
  `capabase_core/src/plataforma/planes.ts` después (`01-spec-RF-16.md` §4).
- **S1** · Forma de la respuesta: `{ items: Plan[] }`, como `GET jobs` (`client.ts:94`) y `GET notifications`
  (`01-spec-RF-25.md`). RF-10 solo dice «entrega los visibles ordenados». Fuente: `issue.md:35`.
- **S2** · La semilla lleva `descripcion: ""` y `orden` creciente en el orden en que RF-10 nombra los planes
  (Inicial, Profesional, Empresa): RF-10 no fija descripción ni orden, y el diseño §7.1 dice que el responsable pone
  los valores definitivos en la consola (RF-16). C1 no fija los números del `orden`, solo su relación. Fuente:
  `issue.md:35` (se acepta el supuesto de RF-10 · P2).
- **S3** · Cada ítem de `GET plans` trae solo los 7 campos de RF-10 (C5): la Spec no nombra otros, y
  `04-prompts-v0.md` línea 70 define `Plan` con esos 7. Fuente: `issue.md:35`.
- **S4** · «Si está vacía al arrancar se siembra» incluye que el arranque no falle si otro proceso sembró al mismo
  tiempo: el despliegue puede tener más de un servidor sobre la misma base (RF-05 pide «vale con varios servidores»
  para `intentos`; el diseño §3 deja todo en el mismo store). Cómo se tolera (ignorar el «Duplicado» de esos tres ids,
  volver a leer…) es del constructor. Fuente: `issue.md:35`.
- **S5** · «Ordenados» = por `orden` ascendente numérico. Con dos planes visibles de igual `orden`, el orden entre ellos
  no se fija y ningún Cn lo mide. Fuente: `issue.md:35` (se acepta el supuesto de RF-10 · P3).
- **S6** · `planes` es global (diseño §3) y no por empresa: no cae en la lista blanca de RF-03 (b) ni pasa por
  `paraEmpresa` (RF-01 no la lista). Dar de baja una empresa no toca `planes`: las respuestas RF-25 · P2
  (`issue.md:34`) y RF-16 · P1 (`issue.md:48`) nombran lo que se borra y lo que se conserva, y `planes` no está en
  ninguna de las dos listas.
- **S7** · El arranque es `Capabase.init` (`capabase.ts:165`), que ya corre antes de cada petición por
  `app.whenReady()` (`handler.ts:53`); la siembra va ahí como una llamada a `plataforma/planes.ts`. Por la respuesta
  INT-1 · P8 (`issue.md:29`), `capabase.ts` puede crecer en este bloque solo con esa línea de cableado.

## 7. Preguntas abiertas
Ninguna: RF-10 · P1 quedó resuelta por la respuesta INT-1 · P1 (`issue.md:22`, C11) y P2 y P3 por sus supuestos S2 y S5
(`issue.md:35`). La segunda ronda (`issue.md:38-49`) no trae preguntas de RF-10.

## 8. Fuera de la Spec
- Los campos `idsProveedor { flow?, lemonsqueezy? }` y `precioUsd` de `planes` (diseño §3): la Spec RF-10 no los
  nombra; si entran, será con el cobro (tanda B) y sin salir por `GET plans`.
- Un método tipado del SDK por endpoint y las rutas nuevas en `capabase_core/docs/CONTRATO-UI.md`: los pide el diseño
  §14, no la Spec.
- «Contactar» como texto de un plan sin precio (diseño §7.1) frente a «A convenir» (Spec RN-07, RF-42): es de la
  pantalla de la tanda C; si choca, manda la Spec.
