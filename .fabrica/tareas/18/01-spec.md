# Spec · bloque 5/8 · planes, límites y estado (tarea 18)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-10 · C1». -->

- **Bloque:** 5/8 · **RF:** RF-10, RF-11, RF-12, RF-13 · **Base:** no

---

<!-- 01-spec-RF-10.md -->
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

---

<!-- 01-spec-RF-11.md -->
# Spec · tarea 18 · RF-11 Suscripción y estados (bloque 5 · planes, límites y estado)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-11`, reescrita con `· respuestas: issue.md`, primera y segunda ronda)

## 1. Objetivo
Cada empresa pasa a tener una suscripción (colección por empresa `suscripciones`) con su estado; crear cuenta la deja
en `prueba` por los días y con el plan que fijan las variables de entorno. Una ruta nueva `GET account` entrega a
cualquier persona con sesión el estado de su cuenta, su plan, período, días de prueba restantes, uso, límites y las
franjas que su interfaz debe mostrar; dar de baja la empresa borra también su suscripción. Solo núcleo (motor, API y
pruebas): las franjas en pantalla son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.4 · **RF-11** (leída por el mapa: línea 66, 1 línea). Sin ⚠ en el mapa.
- Spec §1.4 · RF-10 (catálogo `planes` y su semilla: `inicial` 30/3, `profesional` 150/10, `empresa` 1.000/50), RF-12
  (cómo se cuenta el uso: trabajos creados en el mes calendario de America/Santiago; miembros = personas + invitaciones
  pendientes) y RF-13 (texto literal de la cuenta suspendida). Mismo bloque 5, specs aparte.
- Spec §1.1 · RN-01 (un dato de otra empresa no se entrega) · RN-02 (suspendida = solo lectura, nada se borra) · RN-07
  (planes, límites y días de prueba son datos o variables, no constantes) · RN-06 (textos fijos sobrios).
- Spec §1.2 · RF-01 (las suscripciones se usan solo por `store.paraEmpresa(orgId)`; `01-spec-RF-01.md` §3 NO lo deja a
  esta RF: «`suscripciones` (→ #18 RF-11, bloque 5 · Spec §1.4) … ya por `paraEmpresa`») · RF-03 (matriz por ruta con un
  archivo `casos-*.ts` por bloque y lista blanca que ya incluye `suscripciones`: `01-spec-RF-03.md` §3 SÍ y NO, su C4 y
  su C10).
- Spec §1.3 · RF-06 y RF-08 (bloque 4, antes que este): correo sin verificar e invitaciones pendientes (no aceptadas, no
  anuladas, no vencidas: `01-spec-RF-08.md` §3 SÍ).
- Spec §1.9 · RF-40 (tanda C): las franjas de cuenta son prueba, pago pendiente, suspendida, correo sin verificar, sesión
  de soporte y cuota ≥ 80 %; consumidor de `GET account`.
- **Respuestas de smorales-ia, primera ronda** (`issue.md` §Respuestas) que tocan esta RF:
  - RF-25 · P2 (`issue.md:34`): «dar de baja la empresa borra también sus `avisos`, `sesiones`, `tokens`, suscripción e
    invitaciones (Responde también … RF-11 P5 en lo que toca a la baja)» → C16.
  - «Todas las demás preguntas: se acepta el supuesto (S) que trae cada spec» (`issue.md:35`) → P1 (S3, C12), P2, P3, P4,
    P6 y la parte «export» de P5 de la primera versión quedan como esa spec las dejaba (§6 S3, S8–S11).
  - RF-06 · P1 (`issue.md:32`): las personas que ya existen al desplegar quedan verificadas → S5 y C8 (sin la clave =
    verificada, como `01-spec-RF-06.md` §3).
  - INT-1 · P1 (`issue.md:22`): toda ruta con sesión de empresa necesita su caso en la matriz → C13.
  - INT-1 · P4 (`issue.md:25`): las franjas pueden repetir frases cortas fuera de `avisos/textos.ts` → «Confirma tu correo»
    y «No pudimos cobrar tu plan» viven en `plataforma/cuenta.ts`.
  - INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` salen de los diff de «sin cambios»; RF-06 y RF-08 los
    cambian a propósito → C15 (también `casos-base.ts`, que RF-06 y RF-08 tocan en su §4).
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado → §4.
- **Respuestas de smorales-ia, segunda ronda** (`issue.md:38-49`): ninguna nombra RF-11 ni cambia un Cn de esta spec
  (la versión anterior no tenía preguntas abiertas). Dos fijan bordes de esta RF:
  - RF-16 · P1 (`issue.md:48`): `DELETE org` no borra los `cobros` de la empresa ni las filas de `bitacora_plataforma` que
    la nombran → §3 NO (C16 mide solo `suscripciones`).
  - RF-05 · P1 (`issue.md:39`) y «RF-08 · PRIVACIDAD» (`issue.md:40`), con RF-16 · P1 (`issue.md:48`): nombran quién edita
    `capabase_core/docs/PRIVACIDAD.md` (RF-04, RF-05, RF-08, RF-25 y RF-16; «INT-1 no toca `PRIVACIDAD.md`»); RF-11 no está
    en esa lista → §3 NO, S12 y P1.
  - «Todas las demás preguntas abiertas de esta segunda ronda: se acepta el supuesto» (`issue.md:49`): sin efecto aquí.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §2 (carpeta `plataforma/`), §3 (campos de `suscripciones`: `orgId, planId, estado, pruebaHasta, periodoInicio,
  periodoFin, suspendidaPor`), §6 línea 182 (franja «Confirma tu correo»), §7.2 (franjas por estado: «Te quedan N días de
  prueba · Elegir plan», «No pudimos cobrar tu plan · Actualizar medio de pago»), §14 (`GET account` con sesión de usuario),
  §15 (`CAPABASE_DIAS_PRUEBA` 14 y `CAPABASE_PLAN_PRUEBA` `profesional` por omisión).
- `capa_estructura_sass/04-prompts-v0.md` líneas 68–72 (tipos `EstadoCuenta`, `MotivoSuspension`, `Franja`, `Cuenta`).
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (sin `idea_base/`).
- Skill `reglas-proyecto`: `src/engine/**` y `src/api/**` son riesgo alto; el cambio del núcleo lleva prueba en
  `capabase_core/test/` y la prueba del jurídico sigue en verde.
- Issue #18, Notas (`issue.md:16`): «Solo backend: API, motor y pruebas» · «capabase.ts delega … y no crece» · «Sin
  dependencias nuevas».
- Código medido (FA-48, 05-dic-2026): no existe `capabase_core/src/plataforma/` ni `capabase_core/src/api/rutas.ts` (lo
  crea RF-03, bloque 1) ni `capabase_core/test/aislamiento/`; Grep de `suscripciones` en `capabase_core/src` sin
  coincidencias; `createAccount` (`capabase.ts:243`) lo llaman `register` (`:240`) y la cuenta demo del arranque (`:177`);
  `deleteOrg` (`capabase.ts:1363`) borra `users`, `orgs`, `jobs`, `catalog_items` y `org_audit`; el 401 sin sesión es
  `handler.ts:83`.

## 3. Alcance
**SÍ**
- Colección por empresa `suscripciones`, abierta solo por `store.paraEmpresa(orgId)` y solo desde un módulo nuevo
  `capabase_core/src/plataforma/suscripciones.ts`. Cada registro lleva `orgId`, `planId`, `estado` (`prueba`, `activa`,
  `pago_pendiente` o `suspendida`), `pruebaHasta`, `periodoInicio`, `periodoFin` y, si está suspendida, `suspendidaPor`
  (`fin_prueba`, `impago`, `operador` o `cancelacion`).
- Crear cuenta (`POST auth/register` y la cuenta demo que crea el motor al arrancar, ambas por `createAccount`) crea la
  suscripción en `prueba`, con `planId` = `CAPABASE_PLAN_PRUEBA` (`profesional` si no está) y `pruebaHasta` = alta +
  `CAPABASE_DIAS_PRUEBA` días (14 si no está). `periodoInicio` = alta y `periodoFin` = `pruebaHasta`.
- Una empresa sin suscripción (creada antes de este cambio) recibe la suya en `prueba`, con las mismas variables y
  contando desde ese momento, la primera vez que se lee su suscripción; nunca queda con dos (S3, aceptado por
  `issue.md:35`).
- `GET account` (cualquier rol con sesión) responde 200 con: `estado`; `motivoSuspension` (solo si `suspendida`); `plan`
  (el registro de `planes` de RF-10 de su `planId`); `periodoInicio` y `periodoFin`; `pruebaDiasRestantes` (solo en
  `prueba`, nunca menor que 0); `uso { trabajosMes, miembros }` contado como dice RF-12; `limites { trabajosMes, miembros }`
  = los del plan; y `franjas`, una lista de `{ tipo, texto, accion? }`.
- Franjas que entrega esta RF:
  - `prueba` → texto «Te quedan {n} días de prueba» y acción «Elegir plan» a `/configuracion/plan`;
  - `pago_pendiente` → texto «No pudimos cobrar tu plan» y acción «Actualizar medio de pago» a `/configuracion/plan`;
  - `suspendida` → texto «Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.»;
  - `correo_sin_verificar` → texto «Confirma tu correo», cuando la persona de la sesión tiene `correoVerificado: false`;
  - `activa` sin correo pendiente → ninguna franja.
- `GET account` está en `RUTAS` (`capabase_core/src/api/rutas.ts`) con `sesion: true` (sin `operador`) y tiene su caso en
  la matriz de aislamiento (`capabase_core/test/aislamiento/casos-cuenta.ts`).
- Sin sesión, `GET account` responde 401 «Tu sesión terminó. Vuelve a entrar.».
- `DELETE org` (baja de la empresa) borra también la suscripción de esa empresa; la de otra empresa queda igual
  (Respuesta RF-25 · P2, `issue.md:34`).
- Los tipos `EstadoCuenta`, `MotivoSuspension`, `Suscripcion`, `Franja` y `Cuenta` en `capabase_core/src/types.ts`.

**NO**
- La colección `planes`, su semilla y `GET plans` (→ #18 RF-10 · Spec §1.4, bloque 5, `01-spec-RF-10.md` §3 SÍ): esta RF
  solo lee el plan por su id.
- Los 402 `limite_trabajos` y `limite_miembros` y la función de conteo en `plataforma/limites.ts` (→ #18 RF-12 · Spec
  §1.4, bloque 5, `01-spec-RF-12.md` §3 SÍ y §4) y la regla de solo lectura 402 `cuenta_suspendida` con su texto en
  `plataforma/solo-lectura.ts` (→ #18 RF-13 · Spec §1.4, bloque 5, `01-spec-RF-13.md` §3 SÍ y §4). Esta RF entrega el uso
  y el estado que ellas leen.
- Cambiar de estado: el fin de la prueba lo aplica la tarea `prueba` (Spec §1.7 RF-28 → tanda B sin número · recepción
  «Pedidos hermanos»); `activa` y `pago_pendiente` los aplica el cobro (Spec §1.6 RF-18…RF-24 → tanda B); suspender,
  reactivar, cambiar plan y extender la prueba desde la consola (→ #18 RF-16 · Spec §1.5, bloque 7, `01-spec-RF-16.md`
  §4 `plataforma/suscripciones.ts`). `GET account` no escribe el estado (las pruebas lo fijan directo en la colección).
- La franja `soporte` (→ #18 RF-17 · Spec §1.5, bloque 7, `01-spec-RF-17.md` §4 `plataforma/cuenta.ts`) y la franja
  `cuota` ≥ 80 % (sin texto en la Spec ni en el diseño; S8).
- La acción «Reenviar» de la franja de correo y `POST auth/verify/resend` (→ #18 RF-06 · Spec §1.3, bloque 4,
  `01-spec-RF-06.md` §3 SÍ).
- Avisos `prueba_por_terminar`, `prueba_terminada`, `cuenta_suspendida` (Spec §1.7 RF-30 y §1.8 RF-33 → tanda B).
- Campos de `Cuenta` de `04-prompts-v0.md` que la Spec no pide en RF-11: `cancelarAlFinal` y `ultimoErrorPago` (tanda B,
  Spec §1.6 RF-23 y RF-24) y `correoVerificado` (§8).
- Pantallas, `<FranjaCuenta/>` y la pantalla Plan (Spec §1.9 RF-39, RF-40 → tanda C sin número · recepción «Pedidos
  hermanos»).
- Métodos del SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` (§8).
- `capabase_core/docs/PRIVACIDAD.md`: las Respuestas de la segunda ronda (`issue.md:39-40` y `:48`) reparten ese archivo
  entre RF-04, RF-05, RF-08, RF-25 y RF-16 y no nombran a RF-11 (S12 · P1).
- Incluir la suscripción en `GET org/export` (S11: la respuesta RF-25 · P2 solo cubre la baja).
- Borrar en `DELETE org` las demás colecciones nuevas: `sesiones` (→ #18 RF-04 · Spec §1.3, `01-spec-RF-04.md` §3 SÍ),
  invitaciones y tokens (→ #18 RF-08 y RF-09 · Spec §1.3, `01-spec-RF-08.md` §3 SÍ y `01-spec-RF-09.md` §3 SÍ) y `avisos`
  (→ #18 RF-25 · Spec §1.7, `01-spec-RF-25.md` §3 SÍ). Aquí solo la suscripción.
- Borrar en `DELETE org` los `cobros` de la empresa o las filas de `bitacora_plataforma` que la nombran: se conservan
  (Respuesta RF-16 · P1, `issue.md:48`).
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts`, los tests existentes (incluidos los de bloques cerrados y
  `casos-base.ts`), dependencias nuevas, lógica nueva dentro de `capabase.ts` o refactor de otras funciones suyas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/suscripciones.ts` | crear | crear la suscripción de prueba (variables de entorno), obtener la de una empresa creando la faltante (una sola), borrar la de una empresa; única puerta a `suscripciones` |
| `capabase_core/src/plataforma/cuenta.ts` | crear | arma la respuesta de `GET account`: plan, período, días restantes, uso (por la función de RF-12), límites y franjas |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado (Respuesta INT-1 · P8): `createAccount` llama a `suscripciones.ts`, un método `account(s)` delega en `cuenta.ts` y `deleteOrg` llama al borrado de `suscripciones.ts` |
| `capabase_core/src/api/handler.ts` | modificar | ruta `GET account` con sesión |
| `capabase_core/src/api/rutas.ts` | modificar | entrada `{ metodo: "GET", patron: "account", sesion: true }` en `RUTAS` |
| `capabase_core/src/types.ts` | modificar | `EstadoCuenta`, `MotivoSuspension`, `Suscripcion`, `Franja`, `Cuenta` |
| `capabase_core/test/suscripcion.test.ts` | crear | pruebas de C1…C12 y C16 |
| `capabase_core/test/aislamiento/casos-cuenta.ts` | crear | caso de la matriz de aislamiento para `GET account` (C13) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-11). Datos de prueba comunes: `Capabase` con `MemoryStore`, `secret: "s"`, hora fijada con
`vi.setSystemTime` en T = `2026-12-01T12:00:00.000Z` (09:00 del 1 de diciembre en America/Santiago); `CAPABASE_DIAS_PRUEBA`
y `CAPABASE_PLAN_PRUEBA` sin valor salvo que el caso diga otra cosa (con `vi.stubEnv` antes de construir `Capabase`);
planes sembrados por RF-10. Cuenta «Estudio Prueba» creada con `POST auth/register` (`ana@example.com` / `secreta123`);
«la suscripción de Ana» = el único registro de `app.store.paraEmpresa(<id de su empresa>).collection("suscripciones").find()`.
Las llamadas van por `createHandlers(app)` con `Request` estándar. «Ana verificada» = su registro de `users` con
`correoVerificado: true` puesto directo en la colección. D = 86 400 000 ms.

- **C1** · Dado ningún registro en `suscripciones` · Cuando `POST auth/register` de Ana a la hora T · Entonces responde 201,
  `app.store.collection("suscripciones").find()` trae exactamente un registro, con `orgId` = id de la empresa de Ana,
  `estado` = `"prueba"`, `planId` = `"profesional"`, `new Date(pruebaHasta).getTime()` = T + 14·D,
  `new Date(periodoInicio).getTime()` = T y `new Date(periodoFin).getTime()` = T + 14·D
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C1 · crear cuenta deja la suscripción en prueba»
- **C2** · Dado el registro de C1 y Ana verificada · Cuando `GET account` con la cookie de Ana a la hora T · Entonces responde
  200 con `estado` = `"prueba"`, sin la clave `motivoSuspension`, `plan.id` = `"profesional"`, `plan.nombre` = «Profesional»,
  `limites` = `{ trabajosMes: 150, miembros: 10 }`, `uso` = `{ trabajosMes: 0, miembros: 1 }`, `pruebaDiasRestantes` = 14,
  `new Date(periodoFin).getTime()` = T + 14·D, y `franjas` igual (`toEqual`) a
  `[{ tipo: "prueba", texto: "Te quedan 14 días de prueba", accion: { etiqueta: "Elegir plan", href: "/configuracion/plan" } }]`
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C2 · GET account de una cuenta nueva»
- **C3** · Dado `CAPABASE_DIAS_PRUEBA` = `"7"` y `CAPABASE_PLAN_PRUEBA` = `"inicial"` · Cuando `POST auth/register` de Ana a la
  hora T y luego `GET account` con su cookie (Ana verificada) · Entonces la suscripción de Ana tiene `planId` = `"inicial"` y
  `new Date(pruebaHasta).getTime()` = T + 7·D, y la respuesta trae `limites` = `{ trabajosMes: 30, miembros: 3 }`,
  `pruebaDiasRestantes` = 7 y una franja `prueba` con texto «Te quedan 7 días de prueba»
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C3 · días y plan de prueba salen de las variables»
- **C4** · Dado Ana registrada a la hora T y verificada · Cuando `GET account` a T + 3·D y luego a T + 14·D + 60 000 ms
  · Entonces el primero trae `pruebaDiasRestantes` = 11 y el segundo `pruebaDiasRestantes` = 0 y `estado` = `"prueba"`
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C4 · días de prueba restantes»
- **C5** · Dado Ana verificada y su suscripción cambiada directo en la colección a `estado: "activa"` y `planId: "inicial"`
  · Cuando `GET account` · Entonces responde 200 con `estado` = `"activa"`, `plan.id` = `"inicial"`,
  `limites` = `{ trabajosMes: 30, miembros: 3 }`, sin la clave `pruebaDiasRestantes` y con `franjas` = `[]`
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C5 · cuenta activa sin franjas»
- **C6** · Dado Ana verificada y su suscripción cambiada directo a `estado: "pago_pendiente"` · Cuando `GET account`
  · Entonces `estado` = `"pago_pendiente"` y `franjas` igual a
  `[{ tipo: "pago_pendiente", texto: "No pudimos cobrar tu plan", accion: { etiqueta: "Actualizar medio de pago", href: "/configuracion/plan" } }]`
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C6 · franja de pago pendiente»
- **C7** · Dado Ana verificada y, en cada caso, su suscripción cambiada directo a `estado: "suspendida"` con `suspendidaPor`
  = `"fin_prueba"`, `"impago"`, `"operador"` y `"cancelacion"` (un caso por motivo) · Cuando `GET account` · Entonces
  responde 200, `estado` = `"suspendida"`, `motivoSuspension` = el motivo del caso, `franjas` tiene un solo ítem, con
  `tipo` = `"suspendida"` y `texto` = «Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.»
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C7 · cuenta suspendida con su motivo»
- **C8** · Dado la suscripción de Ana en `activa` y tres variantes de su registro de `users`: `correoVerificado: false`,
  `correoVerificado: true` y sin la clave `correoVerificado` · Cuando `GET account` en cada variante · Entonces con `false`
  `franjas` tiene un solo ítem, con `tipo` = `"correo_sin_verificar"` y `texto` = «Confirma tu correo» (una `accion`, si la
  trae, la prueba no la mide), y con `true` y sin la clave `franjas` = `[]`
  · **Respuesta:** issue.md §Respuestas RF-06 · P1 (quien existía al desplegar cuenta como verificada)
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C8 · franja de correo sin verificar»
- **C9** · Dado la empresa de Ana y la de Carla (`carla@example.com`, registrada aparte) y, insertados con
  `app.store.paraEmpresa(<empresa>).collection("jobs").insert(...)` con `createdAt`: en la de Ana `2026-11-15T12:00:00.000Z`,
  `2026-12-01T02:00:00.000Z` (30 de noviembre en Santiago), `2026-12-01T04:00:00.000Z` y `2026-12-01T11:00:00.000Z`; en la de
  Carla `2026-12-01T10:00:00.000Z` · Cuando `GET account` con la cookie de Ana a la hora T · Entonces `uso.trabajosMes` = 2
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C9 · uso del mes en hora de Santiago»
- **C10** · Dado Ana verificada, Beto (`beto@example.com`, rol `editor`) insertado directo en `users` de su empresa y una
  invitación a `dani@example.com` con rol `lector` creada por Ana con `POST team` a la hora T · Cuando `GET account` con la
  cookie de Ana a T + D y luego a T + 8·D · Entonces el primero trae `uso.miembros` = 3 y el segundo `uso.miembros` = 2 (la
  invitación venció a los 7 días: ya no es pendiente, `01-spec-RF-08.md` §3)
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C10 · miembros cuenta personas e invitaciones pendientes»
- **C11** · Dado Beto (`editor`) y Eva (`lector`) de la empresa de Ana, insertados directo en `users` con `hashPassword` y con
  sesión por `POST auth/login`; y aparte ninguna cookie ni `Authorization` · Cuando cada uno llama `GET account`, y luego la
  llamada sin sesión · Entonces Beto y Eva reciben 200 con el mismo `estado` y `plan.id` que Ana, y la llamada sin sesión
  responde 401 con cuerpo `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C11 · cualquier rol ve su cuenta; sin sesión 401»
- **C12** · Dado una empresa «Empresa Antigua» y su admin `admin-antigua@example.com` insertados directo en `orgs` y `users`
  (con `hashPassword("secreta123")`) y ningún registro suyo en `suscripciones` · Cuando entra con `POST auth/login` y llama dos
  veces `GET account` a la vez (`Promise.all`) a la hora T · Entonces las dos responden 200 con `estado` = `"prueba"`,
  `plan.id` = `"profesional"` y `pruebaDiasRestantes` = 14, y `paraEmpresa(<su id>).collection("suscripciones").find()` trae
  exactamente un registro, con `new Date(pruebaHasta).getTime()` = T + 14·D
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-11 · P1: se acepta S3, la prueba cuenta desde ese momento)
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C12 · una empresa sin suscripción recibe una sola»
- **C13** · Dado las empresas A y B de la matriz de aislamiento de RF-03 · Cuando la sesión de B corre el caso de
  `capabase_core/test/aislamiento/casos-cuenta.ts` (`GET account`) · Entonces responde 200, su cuerpo no contiene los
  marcadores de A de la matriz ni el id de la suscripción de A, y la suscripción de A queda igual (`toEqual`) a antes; y
  `RUTAS` trae `{ metodo: "GET", patron: "account", sesion: true }` sin `operador`, de modo que la completitud de RF-03
  (su C4) no lista ninguna ruta sin caso
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 (toda ruta con sesión de empresa lleva su caso en la matriz)
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` desde la raíz (antes,
  `test -d node_modules || pnpm install --frozen-lockfile`): código 0, con FileStore y PostgresStore (sin el caso, la
  completitud de RF-03 C4 falla)
- **C14** · Dado el cambio construido · Cuando se corre `grep -rlE "[\"']suscripciones[\"']" capabase_core/src` desde la raíz
  · Entonces la salida es exactamente la línea `capabase_core/src/plataforma/suscripciones.ts` (la colección se abre en un solo
  módulo; `capabase.ts`, `handler.ts` y `cuenta.ts` delegan en él), y la lista blanca de RF-03 (`aislamiento.test.ts` › C10)
  sigue en verde
  · **Verifica:** el comando, con salida de una sola línea (hoy no hay coincidencias: medido con Grep sobre `capabase_core/src`)
- **C15** · Dado el cambio construido · Cuando se corren desde la raíz `pnpm --filter @capabase/core test`,
  `pnpm --filter capausuario_nicho_juridico test` y
  `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'`
  · Entonces los dos primeros salen con código 0 (incluidos `core.test.ts`, `privacidad.test.ts` y `casos-base.ts` en verde)
  y el tercero no imprime nada
  · **Respuesta:** issue.md §Respuestas INT-1 · P5 (`core.test.ts` y `privacidad.test.ts` solo deben pasar en verde: RF-06 y
  RF-08 los cambian a propósito; lo mismo `casos-base.ts`, que ambos tienen en su §4)
  · **Verifica:** los tres comandos: los dos primeros con código 0, el tercero sin salida
- **C16** · Dado Ana (admin de «Estudio Prueba») y Carla (empresa aparte) registradas, cada una con su suscripción ·
  Cuando `DELETE org { confirmacion: "Estudio Prueba" }` con la cookie de Ana · Entonces responde 200,
  `app.store.collection("suscripciones").find()` trae exactamente un registro, con `orgId` = id de la empresa de Carla, y
  ese registro es igual (`toEqual`) al de antes de la baja
  · **Respuesta:** issue.md §Respuestas RF-25 · P2 (la baja borra también la suscripción; responde RF-11 · P5 en lo que toca a la baja)
  · **Verifica:** `capabase_core/test/suscripcion.test.ts` › «C16 · la baja de la empresa borra su suscripción»

Camino de error y Regla D: el camino de error es el 401 de C11 con su mensaje de hoy (`handler.ts:83`). No hay pantalla
ni mutación desde una interfaz en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base una colección nueva `suscripciones`: un `insert` por cada cuenta creada y, en
  producción, uno por cada empresa existente la primera vez que se lee su suscripción (C12; también por la consola de
  RF-15 o la regla de RF-13, que leen por el mismo módulo). Esa primera escritura fija el día en que termina la prueba de
  las empresas que ya existen (S3, aceptado). La baja de una empresa borra su suscripción (C16): irreversible, igual que el
  resto de la baja de hoy, y solo tras la confirmación con el nombre exacto que ya pide `deleteOrg`. No toca `cobros` ni
  `bitacora_plataforma` en la baja (Respuesta RF-16 · P1). No modifica datos existentes de otras colecciones. No escribe
  en ningún orquestador.
- **Concurrencia:** C12 exige una sola suscripción con dos lecturas a la vez en un solo proceso (`MemoryStore`). Con varios
  servidores sobre Postgres la Spec no pide atomicidad; queda como riesgo anotado, no como criterio.
- **Seguridad:** `GET account` de B no entrega nada de A (C13, RN-01); la colección se abre solo por `paraEmpresa` y en un
  solo módulo (C14). No expone datos de tarjeta ni de cobro (RN-03).
- **Nivel esperado: alto.** Toca `capabase_core/src/engine/**`, `capabase_core/src/api/**` y crea
  `capabase_core/src/plataforma/**` (`riesgo.reglas_proyecto` de `factory.config.json` y skill `reglas-proyecto`). Ya es el
  máximo; nunca auto-merge.
- **Dependencia de bloques:** C10 usa `POST team` de RF-08 y la verificación de RF-06 (bloque 4); C2 usa la semilla de
  `planes` de RF-10 y C9–C10 la función de conteo de RF-12 (mismo bloque); C13 usa la matriz y `RUTAS` de RF-03 (bloque 1).
  Si el bloque 4 queda PARCIAL, C8 y C10 se apoyan en campos que no existen. RF-13 cambia `cuenta.ts` en el mismo bloque
  para que el texto de la franja `suspendida` se importe de `solo-lectura.ts` (`01-spec-RF-13.md` §4): C7 sigue igual.
  RF-16 y RF-17 (bloque 7) modifican después `suscripciones.ts` y `cuenta.ts` (`01-spec-RF-16.md` §4, `01-spec-RF-17.md`
  §4); RF-17 deja fuera las franjas de esta RF y la forma de `GET account` (`01-spec-RF-17.md` §3 NO).
- **S1** · Nombres de campos del registro (`orgId, planId, estado, pruebaHasta, periodoInicio, periodoFin, suspendidaPor`):
  diseño §3. El formato de fecha (ISO o milisegundos) lo elige el constructor; los criterios lo leen con `new Date(...)`.
- **S2** · Claves de la respuesta (`estado`, `motivoSuspension`, `plan`, `pruebaDiasRestantes`, `periodoFin`, `uso`,
  `franjas`) y forma de `Franja` `{ tipo, texto, accion?: { etiqueta, href } }`: `04-prompts-v0.md` líneas 68–72, tipos que
  consume la tanda C. `periodoInicio` y `limites` se suman porque RF-11 pide «período» y «límites».
- **S3** · Empresa sin suscripción: se le crea en `prueba` contando desde ese momento (C12). Fuente: RF-11 «cada empresa
  tiene una suscripción»; aceptado por smorales-ia (`issue.md:35`, «Todas las demás preguntas: se acepta el supuesto»).
- **S4** · Textos y acciones de las franjas `prueba` y `pago_pendiente`: diseño §7.2 (lo anterior al «·» es el texto, lo
  posterior la etiqueta de la acción); la franja `suspendida` usa el literal de RF-13; la de correo, diseño §6 línea 182.
  El destino `/configuracion/plan` sale de la lista de rutas comunes de RF-35 y de la vuelta del cobro de RF-18
  (`/configuracion/plan?pago=confirmando`).
- **S5** · La franja de correo sale solo con `correoVerificado === false` explícito: quien existía antes del bloque 4 no
  tiene la clave y cuenta como verificado (Respuesta RF-06 · P1, `issue.md:32`; `01-spec-RF-06.md` §3).
- **S6** · `GET account` no cambia el estado de la suscripción (C4: a T + 14·D + 1 min sigue en `prueba` con 0 días): el
  fin de la prueba lo aplica la tarea `prueba` (Spec §1.7 RF-28, tanda B).
- **S7** · El conteo del uso (`trabajosMes`, `miembros`) es el de RF-12 y vive en `capabase_core/src/plataforma/limites.ts`
  (`01-spec-RF-12.md` §4); `cuenta.ts` lo llama, no lo repite.
- **S8** · La franja `cuota` ≥ 80 % no entra: no tiene texto en la Spec ni en el diseño (aceptado tal cual, `issue.md:35`).
- **S9** · El texto de la franja `prueba` es «Te quedan {n} días de prueba» con el número de días restantes; ningún criterio
  fija el texto con 1 o 0 días ni el redondeo entre dos fechas (los Cn miden días enteros). Aceptado tal cual (`issue.md:35`).
- **S10** · El orden de las franjas cuando hay varias no se fija: ningún criterio tiene más de una (aceptado, `issue.md:35`).
- **S11** · `GET org/export` no incluye la suscripción; ningún criterio fija qué pasa con `CAPABASE_PLAN_PRUEBA` inexistente o
  `CAPABASE_DIAS_PRUEBA` no entero (aceptado tal cual, `issue.md:35`).
- **S12** · RF-11 no edita `capabase_core/docs/PRIVACIDAD.md`: las Respuestas de la segunda ronda (`issue.md:39-40` y `:48`)
  reparten ese archivo sin nombrar a RF-11, y su §4 ya dice «Todo lo de la organización | se borra completo con la baja
  (§7)» (línea 64, medido). La suscripción guarda plan, estado y fechas de la empresa, sin datos de personas. Ver P1.

## 7. Preguntas abiertas
- P1 · Tras la tanda, `capabase_core/docs/PRIVACIDAD.md` nombrará `sesiones` (RF-04), `intentos` (RF-05), `avisos`
  (RF-25) y los cobros y la bitácora de plataforma (RF-16, `issue.md:48`), y su §7 dirá que la baja borra las sesiones y
  los avisos, pero ninguna spec suma `suscripciones` (RF-11 no está en el reparto de `issue.md:39-40`). ¿RF-11 suma a §2
  una fila de la colección `suscripciones` y a §7 que la baja borra la suscripción, como RF-04 y RF-25, o basta la línea
  general de §4 (S12)? · **Bloquea:** no (un `.md` y un criterio de grep; ningún Cn de código cambia) · **Se resuelve
  con:** Respuestas RF-05 · P1, «RF-08 · PRIVACIDAD» y RF-16 · P1 (`issue.md:39-40`, `:48`) y `01-spec-RF-25.md` S13
  («`PRIVACIDAD.md` describe lo que el núcleo guarda y lo que borra la baja»).

## 8. Fuera de la Spec
- Métodos del SDK (`capabase_core/src/client.ts`) para `GET account`, su entrada en `capabase_core/docs/CONTRATO-UI.md` y
  las variables en `capabase_core/README.md`: los pide el diseño §14 y §15, no la Spec; el issue acota la tanda a «API,
  motor y pruebas».
- Los campos `cancelarAlFinal`, `correoVerificado` y `ultimoErrorPago` del tipo `Cuenta` de `04-prompts-v0.md` línea 72:
  RF-11 no los nombra en `GET account`.
- Una fila de bitácora al crear o borrar la suscripción: la Spec no la pide.
- Que `PRIVACIDAD.md` describa la colección `suscripciones`: la Spec §1.4 RF-11 no nombra ese documento (P1).

---

<!-- 01-spec-RF-12.md -->
# Spec · tarea 18 · RF-12 · Límites del plan (tanda A, bloque 5)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-12`, reescrita con `· respuestas: issue.md`) · **Tanda:** bloque 5/8 «planes, límites y estado» (RF-10, RF-11, RF-12, RF-13)
- **Reescrita con las dos rondas de Respuestas** (`issue.md:18-49`). Primera ronda: «se acepta el supuesto»
  (`issue.md:35`) para RF-12 · P1 (S1 → C11), P2 (S4 → C12), P3 (S8, sin atomicidad), P4 (S5 → C13) y P5 (supuesto S3
  de `01-spec-RF-11.md` → C14); INT-1 · P8 (`issue.md:29`, `capabase.ts` solo con cableado → C9). Segunda ronda: RF-12
  no tenía preguntas abiertas (`issue.md:49`); la respuesta RF-08 · P1 (`issue.md:44`, una invitación de otra empresa
  no anula ni cambia la de A) se aplica en C15. La numeración C1…C14 se conserva: `01-spec-INT-1.md` C9 cita RF-12 C6,
  C7 y C10, y su línea 352 cita RF-12 §4.

## 1. Objetivo
El núcleo aplica los dos límites del plan de cada empresa: crear un trabajo por sobre `trabajosMes` (contados en el mes
calendario de America/Santiago) e invitar por sobre `miembros` (personas más invitaciones pendientes) responden 402 con
su código y su mensaje fijo. Afecta a quien crea trabajos o invita en todos los nichos; solo núcleo y API, sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.4 · **RF-12** (fila del mapa: línea 67, sin ⚠): `trabajosMes` = trabajos creados en el mes calendario de
  America/Santiago; por sobre él, 402 `limite_trabajos` con su mensaje; `miembros` = personas + invitaciones pendientes;
  invitar por sobre él, 402 `limite_miembros` con su mensaje (los dos literales, en C1 y C6).
- Spec §1.4 · RF-10 (colección `planes` con `limites { trabajosMes, miembros }`; si no está vacía al arrancar no se
  siembra) y `01-spec-RF-10.md` §3 y C2. Spec §1.4 · RF-11 (la suscripción de cada empresa; crear cuenta deja `prueba`
  con los límites del plan `CAPABASE_PLAN_PRUEBA`) y `01-spec-RF-11.md` §3 y §4 (única puerta a `suscripciones` en
  `capabase_core/src/plataforma/suscripciones.ts`, su C14; la empresa sin suscripción recibe una en `prueba`, su S3; el
  uso de `GET account` se cuenta con la función de RF-12, su S7 y sus C9–C10). Mismo bloque 5.
- Spec §1.3 · RF-08 y `01-spec-RF-08.md` §3 (`POST team { email, name?, role }` → 201; `GET team` → `{ miembros,
  invitaciones }`; pendiente = no aceptada, no anulada, no vencida; vence a los 7 días; `DELETE team/invitations/:id` la
  anula y responde `{ ok: true }`, su S3) · RF-09 y `01-spec-RF-09.md` §3 (las invitaciones son registros `tipo:
  "invitacion"` con `oid` en la colección global `tokens`; `listTokens(store, { tipo: "invitacion", oid })` entrega las
  vigentes; solo `capabase_core/src/auth/tokens.ts` abre `tokens`, su C13 y S6, que nombra a RF-12 como usuaria) · RF-06
  y `01-spec-RF-06.md` §3 (sin correo verificado `POST team` responde 403: las pruebas de aquí invitan con un admin
  verificado). Bloque 4.
- `01-spec-RF-13.md` §3 NO (línea 104: el orden entre el 402 `cuenta_suspendida` y los 402 de RF-12 no se fija).
- Spec §1.1 · **RN-07** (planes y límites son datos, no constantes del código) · **RN-06** (textos fijos en español
  sobrio) · **RN-01** (un dato de una empresa no afecta a otra) · **RN-08** (un correo, una sola cuenta).
- Spec §1.2 · RF-01, RF-02 y RF-03 (b): `jobs` es colección por empresa y se abre solo encadenada a `paraEmpresa`
  (`01-spec-RF-03.md` C9 y S9); `users` sigue global con `orgId` en cada registro (`01-spec-RF-01.md` §3 NO y S5;
  `01-spec-RF-03.md` línea 259, «Nota para una hermana», que corrige lo que la versión anterior de esta spec decía de
  `users`); una búsqueda por `orgId` va con el filtro de igualdad o por `paraEmpresa`, nunca con un predicado
  `(u) => u.orgId === …` (`01-spec-RF-02.md` C11 y S5, que mide todo `capabase_core/src`).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto; si choca, manda la Spec):
  `capa_estructura_sass/01-diseno-construccion.md` §2 (`plataforma/` guarda los límites), §3 (`suscripciones` con
  `planId`), §7.3 («trabajos **creados**»; «al llegar al límite»).
- Código actual medido (FA-48, 5-dic-2026): no hay nada de RF-12 (Grep de `limite_trabajos|limite_miembros|Tu plan
  permite|Llegaste al límite|trabajosMes` en `capabase_core/` sin resultados; `capabase_core/src/plataforma/` no existe).
  Crear trabajo: `Capabase.createJob` (`capabase_core/src/engine/capabase.ts:520-559`, `requireRole` en 521 y único
  `jobs.insert` en 554). Borrar trabajo: `Capabase.deleteJob` (`capabase.ts:576-582`, quita el registro de `jobs`), ruta
  `DELETE jobs/:id` (`capabase_core/src/api/handler.ts:172`). Invitar: `Capabase.invite` (`capabase.ts:321`), llamado por
  `POST team` (`handler.ts:101`). Un `HttpError(status, mensaje, code)` (`capabase_core/src/util/misc.ts:76-77`) ya sale
  como `{ error, code }` con su status (`handler.ts:228`). `capabase_core/src/util/chile.ts` no tiene ninguna función de
  mes ni de zona horaria.
- Issue #18, «Notas» (`issue.md:16`): solo backend; módulos nuevos en `capabase_core/src/plataforma/`; sin dependencias
  nuevas.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`):
  - `issue.md:35` («Todas las demás preguntas: se acepta el supuesto (S) que trae cada spec»): RF-12 · P1 → S1 (un
    trabajo borrado deja de contar, C11); P2 → S4 (pendiente = lo que `GET team` lista; la vencida no cuenta, C12); P3 →
    S8 (sin atomicidad); P4 → S5 (`{n}` sin separador de miles, C13); P5 → el supuesto S3 de `01-spec-RF-11.md` (la
    empresa sin suscripción recibe una en `prueba` con `CAPABASE_PLAN_PRUEBA`, C14).
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado (líneas que crean o pasan
    módulos y delegan, sin lógica propia) → §3 SÍ y C9.
  - RF-08 · P1 (`issue.md:44`): una invitación de otra empresa al mismo correo nunca anula ni cambia la de A, que A sigue
    viendo en `GET team` → sigue pendiente y cuenta para `miembros` de A (C15).
  - Segunda ronda, `issue.md:49`: el resto de las preguntas quedan con su supuesto; RF-12 no tenía ninguna.
- ADR-002 (lo común va al núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos
  inventados, nunca `idea_base/`) · RO-45 (`.data/` nunca se sube).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill
  `spec-factory`; se reporta); `src/engine/**` es riesgo alto; código en inglés salvo los nombres que fija la Spec.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Crear un trabajo (`POST jobs` → `Capabase.createJob`) cuando la empresa ya tiene `trabajosMes` trabajos creados en el
  mes calendario de America/Santiago en curso responde 402 con `code: "limite_trabajos"` y el mensaje de RF-12 con
  `{n}` = `trabajosMes`, y no crea el trabajo.
- El mes se mide en la hora de America/Santiago (con su cambio de horario), no en UTC: un trabajo creado a las 23:30
  del último día del mes en Santiago cuenta para ese mes aunque en UTC ya sea el mes siguiente.
- Los trabajos que cuentan son los registros de `jobs` de la empresa con `createdAt` en ese mes: borrar uno
  (`DELETE jobs/:id`) libera su cupo (S1).
- Invitar (`POST team` → `Capabase.invite`) cuando personas de la empresa + invitaciones pendientes ya suman `miembros`
  responde 402 con `code: "limite_miembros"` y el mensaje de RF-12 con `{n}` = `miembros`, y no crea la invitación ni
  envía correo.
- Invitaciones pendientes = las que `GET team` lista en `invitaciones` (RF-08: no aceptadas, no anuladas, no vencidas):
  anular una, quitar a una persona o que una invitación venza libera un cupo de `miembros` (S4). Una invitación de otra
  empresa al mismo correo no cambia el conteo de A (respuesta RF-08 · P1).
- `{n}` se escribe como número entero sin separador de miles («1000», no «1.000») (S5).
- Los límites salen del plan de la suscripción de la empresa, leído de la colección `planes` (RN-07: el código no fija
  números de límite); la suscripción se obtiene por `capabase_core/src/plataforma/suscripciones.ts` de RF-11. Una
  empresa sin suscripción recibe la de `prueba` con `CAPABASE_PLAN_PRUEBA` y se le aplican sus límites (S3 de RF-11).
- Los trabajos, personas e invitaciones de otra empresa no cuentan (RN-01). `jobs` se lee por `paraEmpresa`; `users`
  por el filtro de igualdad `{ orgId }` (o por `paraEmpresa`); las invitaciones por las funciones de
  `capabase_core/src/auth/tokens.ts` (RF-09) o de `capabase_core/src/cuentas/invitaciones.ts` (RF-08). `limites.ts` no
  abre `tokens` ni `suscripciones` ni busca por `orgId` con un predicado.
- La lógica (conteo, comparación, los dos mensajes y los dos códigos) vive en `capabase_core/src/plataforma/limites.ts`,
  que exporta también el conteo de uso del mes y de miembros para `GET account` (`01-spec-RF-11.md` S7). `createJob` e
  `invite` de `capabase.ts` solo la llaman, antes de escribir nada: líneas de cableado, sin lógica propia (respuesta
  INT-1 · P8).

**NO**
- La colección `planes`, su semilla y `GET plans` (→ #18 RF-10 · Spec §1.4 · `01-spec-RF-10.md` §3 SÍ, mismo bloque 5).
- La suscripción, sus estados, `CAPABASE_PLAN_PRUEBA` / `CAPABASE_DIAS_PRUEBA`, crear la suscripción faltante y
  `GET account` con uso y límites (→ #18 RF-11 · Spec §1.4 · `01-spec-RF-11.md` §3 SÍ, mismo bloque 5). Aquí solo se
  usan; `capabase_core/src/plataforma/cuenta.ts` (de RF-11) importa el conteo de `limites.ts`, pero ese archivo es de RF-11.
- El 402 `cuenta_suspendida` de la solo lectura (→ #18 RF-13 · Spec §1.4 · `01-spec-RF-13.md` §3 SÍ, mismo bloque 5).
- La invitación por enlace, `GET team` con `invitaciones`, `DELETE team/invitations/:id`, reenviar, aceptar y la regla
  de un solo enlace vigente por correo y empresa (→ #18 RF-08 · Spec §1.3 · `01-spec-RF-08.md` §3 SÍ, bloque 4); la
  colección `tokens` y `listTokens` (→ #18 RF-09 · Spec §1.3 · `01-spec-RF-09.md` §3 SÍ, bloque 4); el 403 de correo
  sin verificar (→ #18 RF-06 · Spec §1.3 · `01-spec-RF-06.md` §3 SÍ, bloque 4).
- Las franjas de cuota del 80 % y el 100 % y sus avisos `cuota_80` / `cuota_100` (diseño §7.3; Spec §1.7 tabla de
  textos y §1.9: avisos de cuota de la tanda B y pantallas de la tanda C, sin número de issue, recepción «Pedidos
  hermanos»).
- Cambiar de plan o contratar (Spec §1.6, tanda B sin número de issue); límites por empresa distintos de los del plan.
- Un candado o transacción para que dos creaciones simultáneas no pasen el límite (S8).
- Entradas de bitácora nuevas, métodos del SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`,
  pantallas de los nichos, `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`),
  `capabase_core/src/api/handler.ts` y `capabase_core/src/api/rutas.ts` (el 402 ya sale por `handler.ts:228`; no hay
  rutas nuevas), `capabase_core/src/cuentas/invitaciones.ts` (de RF-08), `capabase_core/src/auth/tokens.ts` (de RF-09),
  `capabase_core/src/plataforma/suscripciones.ts` y `capabase_core/src/plataforma/planes.ts` (de RF-11 y RF-10),
  dependencias nuevas, refactor vecino.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/limites.ts` | crear | límites del plan de la empresa; contar trabajos creados en el mes de America/Santiago y personas + invitaciones pendientes (funciones exportadas, las usa RF-11); lanzar los dos 402 con su código y su mensaje |
| `capabase_core/src/util/chile.ts` | modificar | (si el constructor la pone aquí) función sin dependencias del inicio y fin del mes calendario de America/Santiago para una fecha (`Intl` con `timeZone`) |
| `capabase_core/src/engine/capabase.ts` | modificar | solo el cableado: `createJob` e `invite` llaman a `plataforma/limites.ts` antes de escribir |
| `capabase_core/test/limites.test.ts` | crear | pruebas de C1…C8 y C11…C15 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos de prueba comunes (inventados): `Capabase` armado como en `capabase_core/test/api.test.ts` (pack
de prueba con una plantilla, carpeta temporal, `LocalStorage`, `LocalGateway`, `secret: "s"`) sobre un `MemoryStore`
cuya colección `planes` se llena **antes** de crear el `Capabase` (así no se siembra, `01-spec-RF-10.md` C2) con
`{ id: "inicial", nombre: "Inicial", descripcion: "", precioMensual: "", limites: { trabajosMes: 3, miembros: 10 },
visible: true, orden: 1 }` y `{ id: "profesional", nombre: "Profesional", descripcion: "", precioMensual: "",
limites: <según el criterio>, visible: true, orden: 2 }`; `vi.stubEnv("CAPABASE_PLAN_PRUEBA", "profesional")` antes de
crear el `Capabase`, salvo que el criterio diga otra cosa; el doble de correo de `01-spec-RF-08.md` (inyectado por
`CapabaseConfig.correo`, RF-26), que guarda cada llamada `{ para, asunto, texto, html }`; reloj con
`vi.useFakeTimers({ toFake: ["Date"] })` y `vi.setSystemTime`. Rutas por `createHandlers(app)` con
`new Request("http://localhost/api/<ruta>")`. «Registrar la empresa A» = `POST /api/auth/register { orgName: "Empresa
Prueba A", name: "Ana", email: "ana@example.com", password: "secreta123" }` (B igual con «Empresa Prueba B», «Beto» y
`beto@example.com`); «crear un trabajo» = `POST /api/jobs { templateId: <id de la plantilla del pack>, name: "Trabajo
Prueba" }` con la cookie de la empresa; «verificar a Ana» (o a Beto) = `store.collection("users").update(<id>, (u) => {
u.correoVerificado = true })`; «agregar a X a A» = `store.collection("users").insert({ id, orgId: <id de A>, email,
name, role: "editor", passwordHash: "x", createdAt })` (inserción directa en `users`, como `01-spec-RF-03.md` S6).

- **C1** · Dado `profesional` con `limites { trabajosMes: 2, miembros: 10 }`, la empresa A registrada y el reloj en
  `2026-12-10T15:00:00.000Z` · Cuando crea un trabajo tres veces · Entonces las dos primeras responden 201 y la tercera
  402 con cuerpo `{ "error": "Llegaste al límite de 2 trabajos de tu plan este mes. Puedes cambiar de plan o esperar al
  próximo mes.", "code": "limite_trabajos" }`; y `GET /api/jobs` con la cookie de A lista exactamente 2 trabajos (los
  ids de las dos primeras respuestas)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C1 · crear por sobre trabajosMes responde 402 y no crea»
- **C2** · Dado `profesional` con `trabajosMes: 2`, la empresa A registrada y dos trabajos creados con el reloj en
  `2026-11-15T15:00:00.000Z` y en `2026-12-01T02:30:00.000Z` (30 de noviembre a las 23:30 en Santiago, UTC−3) · Cuando
  crea un trabajo con el reloj en `2026-12-01T02:45:00.000Z` y otro con el reloj en `2026-12-01T03:30:00.000Z` (1 de
  diciembre a las 00:30 en Santiago) · Entonces el primero responde 402 con `code` = `"limite_trabajos"` y el segundo 201
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C2 · el mes es el de Santiago en horario de verano»
- **C3** · Dado `profesional` con `trabajosMes: 2`, la empresa A registrada y dos trabajos creados con el reloj en
  `2026-06-15T15:00:00.000Z` y en `2026-07-01T03:30:00.000Z` (30 de junio a las 23:30 en Santiago, UTC−4) · Cuando crea
  un trabajo con el reloj en `2026-07-01T03:45:00.000Z` y otro con el reloj en `2026-07-01T04:30:00.000Z` (1 de julio a
  las 00:30 en Santiago) · Entonces el primero responde 402 con `code` = `"limite_trabajos"` y el segundo 201
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C3 · el mes es el de Santiago en horario de invierno»
- **C4** · Dado `vi.stubEnv("CAPABASE_PLAN_PRUEBA", "inicial")` (`inicial` con `trabajosMes: 3`), `profesional` con
  `trabajosMes: 2`, la empresa A registrada y el reloj en `2026-12-10T15:00:00.000Z` · Cuando crea un trabajo cuatro
  veces · Entonces las tres primeras responden 201 y la cuarta 402 con `error` = «Llegaste al límite de 3 trabajos de tu
  plan este mes. Puedes cambiar de plan o esperar al próximo mes.» (el límite sale del plan de la suscripción, RN-07)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C4 · el límite sale del plan de la empresa»
- **C5** · Dado `profesional` con `limites { trabajosMes: 2, miembros: 2 }`, las empresas A y B registradas, el reloj en
  `2026-12-10T15:00:00.000Z`, dos trabajos creados por A y `pia@example.com` y `quique@example.com` agregados a B (B
  tiene 3 personas) · Cuando B crea un trabajo y, con Ana verificada, A invita con `POST /api/team { email:
  "dario@example.com", role: "editor" }` · Entonces el trabajo de B responde 201 y la invitación de A responde 201 (lo
  de una empresa no cuenta para la otra)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C5 · trabajos y personas de otra empresa no cuentan»
- **C6** · Dado `profesional` con `limites { trabajosMes: 50, miembros: 3 }`, la empresa A registrada y Ana verificada ·
  Cuando A llama `POST /api/team` con `{ email: "bruno@example.com", role: "editor" }`, luego con `carla@example.com` y
  luego con `dario@example.com` · Entonces las dos primeras responden 201 y la tercera 402 con cuerpo `{ "error": "Tu plan
  permite 3 personas. Cambia de plan o quita a alguien para invitar.", "code": "limite_miembros" }`; el texto del cuerpo
  de `GET /api/team` con la cookie de A no contiene `dario@example.com`, y el doble de correo no guardó ninguna llamada con
  `para` = `dario@example.com`
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C6 · invitar por sobre miembros responde 402 y no invita»
- **C7** · Dado el estado final de C6 (Ana + 2 invitaciones pendientes) · Cuando A anula la invitación de
  `carla@example.com` con `DELETE /api/team/invitations/<id>` (id tomado de `invitaciones` de `GET /api/team`) y vuelve a
  llamar `POST /api/team { email: "dario@example.com", role: "editor" }` · Entonces la anulación responde 200 y la
  invitación responde 201
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C7 · anular una invitación libera un cupo»
- **C8** · Dado `profesional` con `limites { trabajosMes: 50, miembros: 3 }`, la empresa A registrada, Ana verificada y
  `pia@example.com` y `quique@example.com` agregados a A (3 personas, 0 invitaciones) · Cuando A llama
  `POST /api/team { email: "dario@example.com", role: "editor" }`, después `DELETE /api/team/<id de quique>` y después
  repite el mismo `POST /api/team` · Entonces el primer `POST` responde 402 con `code` = `"limite_miembros"`, el `DELETE`
  responde 200 y el segundo `POST` responde 201
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C8 · las personas cuentan y quitar a una libera un cupo»
- **C9** · Dado el cambio construido · Cuando se corre desde la raíz `git grep -l -e limite_trabajos -e limite_miembros
  -e "Tu plan permite" -e "Llegaste al límite" -- capabase_core/src` · Entonces imprime exactamente una línea,
  `capabase_core/src/plataforma/limites.ts` (hoy no imprime nada: medido el 5-dic-2026 con Grep de esos cuatro textos en
  `capabase_core/`, sin resultados)
  · **Respuesta:** issue.md §Respuestas INT-1 · P8 (`capabase.ts` solo cablea)
  · **Verifica:** el comando (grep y no vitest: mide que la regla y sus textos viven en un solo módulo y que
  `capabase.ts` solo delega)
- **C10** · Dado el cambio completo del bloque 5 · Cuando se corren `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` · Entonces ambos terminan con código 0 (ninguna prueba existente supera
  los límites de `profesional` sembrados, 150 trabajos y 10 miembros, y la lista blanca de RF-03 en
  `capabase_core/test/aislamiento.test.ts` sigue en verde con `limites.ts` leyendo `jobs` por `paraEmpresa`)
  · **Verifica:** los dos comandos desde la raíz (skill `reglas-proyecto`; antes,
  `test -d node_modules || pnpm install --frozen-lockfile`)
- **C11** · Dado `profesional` con `limites { trabajosMes: 2, miembros: 10 }`, la empresa A registrada, el reloj en
  `2026-12-10T15:00:00.000Z` y dos trabajos creados (ids J1 y J2) · Cuando crea un tercer trabajo, después llama
  `DELETE /api/jobs/<J1>` con la cookie de A y después crea otro trabajo · Entonces el tercero responde 402 con `code` =
  `"limite_trabajos"`, el `DELETE` responde 200 y el último responde 201
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta S1 de RF-12 · P1, el trabajo borrado deja de contar)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C11 · borrar un trabajo del mes libera un cupo»
- **C12** · Dado `profesional` con `limites { trabajosMes: 50, miembros: 2 }`, la empresa A registrada, Ana verificada
  y el reloj en `2026-12-01T12:00:00.000Z` (T) · Cuando A llama `POST /api/team { email: "bruno@example.com", role:
  "editor" }`, luego `POST /api/team { email: "carla@example.com", role: "editor" }`, mueve el reloj a T + 8 días
  (`2026-12-09T12:00:00.000Z`) y repite el `POST` de `carla@example.com` · Entonces el primero responde 201, el segundo
  402 con `code` = `"limite_miembros"` y el tercero 201 (la invitación de Bruno venció a los 7 días y ya no es pendiente)
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta S4 de RF-12 · P2, pendiente = lo que lista `GET team`)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C12 · una invitación vencida no cuenta para miembros»
- **C13** · Dado `profesional` con `limites { trabajosMes: 1000, miembros: 10 }`, la empresa A registrada, el reloj en
  `2026-12-10T15:00:00.000Z` y 1000 registros insertados con `store.paraEmpresa(<id de A>).collection("jobs").insert({
  id: "job_prueba_<i>", orgId: <id de A>, createdAt: "2026-12-05T15:00:00.000Z" })` (i de 1 a 1000) · Cuando A crea un
  trabajo · Entonces responde 402 con cuerpo `{ "error": "Llegaste al límite de 1000 trabajos de tu plan este mes. Puedes
  cambiar de plan o esperar al próximo mes.", "code": "limite_trabajos" }`
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta S5 de RF-12 · P4, `{n}` sin separador de miles)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C13 · el límite se escribe sin separador de miles»
- **C14** · Dado `profesional` con `limites { trabajosMes: 2, miembros: 10 }`, la empresa A registrada, el reloj en
  `2026-12-10T15:00:00.000Z` y después su registro de suscripción quitado con
  `store.paraEmpresa(<id de A>).collection("suscripciones").remove(<id de ese registro>)` (empresa sin suscripción, como
  las anteriores a esta tanda) · Cuando crea un trabajo tres veces · Entonces las dos primeras responden 201 y la tercera
  402 con `error` = «Llegaste al límite de 2 trabajos de tu plan este mes. Puedes cambiar de plan o esperar al próximo
  mes.» (se le aplican los límites de `CAPABASE_PLAN_PRUEBA`; ninguna responde 500)
  · **Respuesta:** issue.md §Respuestas (línea 35: RF-12 · P5 queda con el supuesto S3 de `01-spec-RF-11.md`)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C14 · una empresa sin suscripción usa el plan de prueba»
- **C15** · Dado `profesional` con `limites { trabajosMes: 50, miembros: 2 }`, las empresas A y B registradas, Ana y
  Beto verificados, el reloj en `2026-12-10T15:00:00.000Z` y `POST /api/team { email: "comun@example.com", role:
  "editor" }` de A respondido 201 · Cuando B llama `POST /api/team { email: "comun@example.com", role: "editor" }` y
  después A llama `POST /api/team { email: "otro@example.com", role: "editor" }` · Entonces la de B responde 201 y la
  segunda de A responde 402 con `code` = `"limite_miembros"` (la invitación de A a `comun@example.com` sigue pendiente y
  cuenta: Ana + 1 = 2), y `invitaciones` de `GET /api/team` con la cookie de A sigue trayendo `comun@example.com`
  · **Respuesta:** issue.md §Respuestas RF-08 · P1 (`issue.md:44`: una invitación de otra empresa nunca anula ni cambia
  la de A)
  · **Verifica:** `capabase_core/test/limites.test.ts` › «C15 · la invitación de otra empresa al mismo correo no libera cupo en A»
- **C16** · Dado el cambio construido · Cuando se corre desde la raíz
  `grep -nE "[\"'](tokens|suscripciones)[\"']|\.(find|findOne)\(\(?\w+\)? => \w+\.(orgId|email) ===" capabase_core/src/plataforma/limites.ts`
  · Entonces no imprime nada (sale con código 1): `limites.ts` no abre `tokens` ni `suscripciones` (las abren solo
  `auth/tokens.ts` y `plataforma/suscripciones.ts`, `01-spec-RF-09.md` C13 y `01-spec-RF-11.md` C14) y no busca por
  `orgId` con un predicado (`01-spec-RF-02.md` C11). Hoy el archivo no existe (grep sale con código 2)
  · **Verifica:** el comando (grep y no vitest: mide por dónde lee el módulo, no un comportamiento)

Camino de error y Regla D: el camino de error son los dos 402 con su mensaje literal (C1, C6, C13). No hay pantalla en
esta RF (issue «Solo backend»): el feedback de progreso no aplica; mostrar el 402 es de la tanda C.

## 6. Riesgos y supuestos
- **Riesgo de datos:** RF-12 no escribe nada nuevo por sí misma: solo impide escrituras (`jobs.insert`, la invitación y
  su correo) que hoy ocurren. La única escritura que puede disparar es la de RF-11 (crear la suscripción faltante de
  una empresa antigua, C14), que es de RF-11. Sin escrituras al orquestador ni correos nuevos. Las pruebas usan
  `MemoryStore`, carpeta temporal, el doble de correo y datos inventados (RO-86, RO-45).
- **Riesgo de negocio:** un fallo en el conteo deja a una empresa sin poder crear trabajos (402 indebido); C2 y C3 fijan
  el borde del mes en Santiago con y sin horario de verano. Como borrar libera cupo (C11), una empresa puede crear,
  borrar y volver a crear: es lo que aceptó el responsable (S1).
- **Riesgo de concurrencia:** dos `POST jobs` simultáneos con un cupo libre pueden pasar los dos (conteo y luego
  inserción, sin candado). Aceptado (S8); ningún Cn lo fija.
- **Nivel esperado: alto.** Lo sube `capabase_core/src/engine/capabase.ts` (`src/engine/**`) y
  `capabase_core/src/plataforma/limites.ts` (`src/plataforma/**`, `riesgo.reglas_proyecto` de `factory.config.json`;
  skill `reglas-proyecto` §revisor-riesgo). Ya es el máximo; nunca auto-merge.
- **Dependencia de bloques:** C6–C8, C12 y C15 usan `POST team`, `GET team` y `DELETE team/invitations/:id` de RF-08,
  las invitaciones en `tokens` de RF-09 y la verificación de RF-06 (bloque 4); C4 y C14 usan la suscripción de RF-11;
  C13 y C14, `paraEmpresa` de RF-01 (bloque 1). Si el bloque 4 queda PARCIAL, C6–C8, C12 y C15 no tienen las rutas que
  llaman. C15 depende además de que RF-09 aplique la respuesta RF-08 · P1 (anular por correo **y** empresa en
  `invitacion`; su S11 anterior anulaba entre empresas).
- **S1** · «Trabajos creados en el mes» = registros de `jobs` de la empresa cuyo `createdAt` cae en el mes calendario
  de Santiago en curso (diseño §7.3 «creados»); un trabajo borrado deja de contar (C11). Fuente: `issue.md:35`.
- **S2** · «Por sobre» el límite = cuando el conteo ya es igual a `trabajosMes` o `miembros`, la acción siguiente
  responde 402 (diseño §7.3 «al llegar al límite»): con límite 2 se crean 2 y el 3.º falla. Fuente: `issue.md:35`.
- **S3** · El plan de la empresa es el `planId` de su suscripción (diseño §3, `01-spec-RF-11.md` §3), que RF-11 crea al
  registrar con `CAPABASE_PLAN_PRUEBA`; los límites se leen de `planes` (RF-10, RN-07). Por eso los Dado llenan `planes`
  antes de registrar la empresa.
- **S4** · «Invitaciones pendientes» = las que `GET team` lista en `invitaciones` (`01-spec-RF-08.md` §3: no aceptadas,
  no anuladas, no vencidas): una vencida no cuenta (C12), igual que en el uso de `GET account` (`01-spec-RF-11.md` C10);
  la de otra empresa al mismo correo no la cambia (C15). Fuente: `issue.md:35` y `issue.md:44`.
- **S5** · `{n}` se escribe como entero sin separador de miles (C13). Fuente: `issue.md:35`.
- **S6** · El 402 se lanza antes de escribir nada y después de las comprobaciones de rol de hoy (`requireRole`,
  `capabase.ts:521`); el orden frente al 403 de correo sin verificar (RF-06), al 409 de correo con cuenta (RF-08) y al
  402 `cuenta_suspendida` (RF-13) no se fija: los Dado usan un admin verificado, correos nuevos y cuentas en `prueba`.
  Fuente: `issue.md:35` y `01-spec-RF-13.md` §3 NO.
- **S7** · `Capabase.invite` sigue siendo la entrada de `POST team` después de RF-08 (`handler.ts:101`;
  `01-spec-RF-08.md` §4 la hace delegar en `cuentas/invitaciones.ts`): la comprobación de `miembros` se llama desde
  `invite` en `capabase.ts`, antes de delegar, y no desde `cuentas/invitaciones.ts`, que no está en §4.
- **S8** · No se exige atomicidad entre contar y escribir (la Spec no la pide). Fuente: `issue.md:35` (RF-12 · P3).
- **S9** · `users` es global con `orgId` en cada registro (`01-spec-RF-01.md` §3 NO y S5); las personas de una empresa
  se cuentan con `find({ orgId })` o por `paraEmpresa(orgId).collection("users")`. Fuente: `01-spec-RF-03.md` S9 y línea
  259 · `01-spec-RF-02.md` S5.

## 7. Preguntas abiertas
Ninguna: RF-12 · P1…P5 quedaron resueltas por `issue.md:35` (S1, S4, S8, S5 y el S3 de `01-spec-RF-11.md`; C11…C14) y
la segunda ronda no trae preguntas de esta spec (`issue.md:49`); su respuesta RF-08 · P1 está en C15.

## 8. Fuera de la Spec
- Nada: el issue pide RF-12 tal como está en la Spec §1.4. Las franjas del 80 % y el 100 % (diseño §7.3) son de las
  pantallas y avisos de otras tandas.

---

<!-- 01-spec-RF-13.md -->
# Spec · tarea 18 · RF-13 · Solo lectura en cuenta suspendida (tanda A, bloque 5)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-13`, reescrita con `· respuestas: issue.md`: primera ronda `issue.md:18-35` y segunda ronda `issue.md:38-49`) · **Tanda:** bloque 5/8 «planes, límites y estado» (RF-10, RF-11, RF-12, RF-13)

## 1. Objetivo
Cuando la suscripción de una empresa está `suspendida`, el motor rechaza con 402 `cuenta_suspendida` toda mutación de
trabajos, mantenedores, plantillas y equipo (salvo quitar personas y anular invitaciones), y deja disponible ver,
descargar, exportar, ajustes y lo demás. Así una cuenta impaga o con la prueba vencida no pierde nada y puede llevarse sus
datos (RN-02), y la regla vive en un solo lugar del núcleo. Solo motor y pruebas: la franja en pantalla es de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.4 · **RF-13** (fila del mapa: línea 68, 1 línea; sin ⚠): 402 `cuenta_suspendida` con su texto literal en toda
  mutación de trabajos, mantenedores, plantillas y equipo (salvo quitar miembros); ver, descargar, exportar, ajustes,
  perfil de facturación y plan siguen disponibles; «la regla se aplica en un solo lugar del motor».
- Spec §1.1 · **RN-02** (nada se borra por falta de pago ni por fin de la prueba; suspendida = solo lectura, puede ver,
  descargar y exportar todo) · **RN-01** (dato de otra empresa: 404) · **RN-06** (textos fijos, sobrios).
- Spec §1.4 · **RF-11** (estados `prueba`, `activa`, `pago_pendiente`, `suspendida` con motivo) y su spec hermana
  `01-spec-RF-11.md` §3 (colección `suscripciones` con `estado` y `suspendidaPor`; única puerta
  `capabase_core/src/plataforma/suscripciones.ts`, su C14; franja `suspendida` con el mismo literal, su C7; su §6 ya
  prevé que esta RF cambie `plataforma/cuenta.ts` para importar el texto) · **RF-12** (`miembros` = «personas +
  invitaciones pendientes»; `01-spec-RF-12.md` cita el S5 de esta spec para el orden de los 402). Mismo bloque 5.
- Spec §1.3 · **RF-08** y su spec `01-spec-RF-08.md` §3 NO: deja a esta RF «el 402 `cuenta_suspendida` en mutaciones de
  equipo (→ #18 RF-13 · Spec §1.4, bloque 5)». Rutas de equipo tras el bloque 4 (su §4, fila `rutas.ts`): `POST team`,
  `PATCH team/:id`, `DELETE team/:id`, `POST team/:id/reset-link`, `POST team/invitations/:id/resend`,
  `DELETE team/invitations/:id`; `POST team/:id/reset-password` deja de existir. Su lógica vive en
  `capabase_core/src/cuentas/invitaciones.ts` y `capabase.ts` solo cablea.
- Spec §1.2 · **RF-03** y `01-spec-RF-03.md` §3: tabla `RUTAS` de `capabase_core/src/api/rutas.ts` (`metodo`, `patron` sin
  `/` inicial, `sesion`, `operador?`) y matriz con un `casos-*.ts` por bloque. Esta RF no agrega rutas: no suma casos ni
  públicas.
- Spec §1.7 · **RF-27** y `01-spec-RF-27.md` §3 (`PUT notifications/preferences` con `{ correo: { <evento>: boolean } }`)
  y su S6 (con la cuenta suspendida las preferencias siguen editables: esta spec lo mide en C4).
- Grep `→ #18 RF-13` en las demás specs: `01-spec-RF-08.md` §3 NO, `01-spec-RF-10.md` §3 NO, `01-spec-RF-11.md` §3 NO,
  `01-spec-RF-12.md` §3 NO, `01-spec-RF-17.md` §3 NO y `01-spec-RF-27.md` §3 NO dejan la regla de solo lectura a esta RF:
  está en el SÍ. `01-spec-INT-1.md` cita C1, C3, C6, C8, C9 y C10 de esta spec: la numeración se conserva.
- **Respuestas** del responsable (`issue.md` §Respuestas), que mandan sobre la versión anterior de esta spec:
  - `issue.md:35`, «Todas las demás preguntas: se acepta el supuesto (S) que trae cada spec»: RF-13 **P1** (anular una
    invitación pendiente sigue disponible: C4), **P2** y **P3** (el orden frente al 403 de rol y a los 402 de RF-12 no se
    fija: §3 NO y S5) y **P4** (borrar un trabajo suelto también responde 402: C1).
  - INT-1 · P3 (`issue.md:24`): las rutas del operador llevan la marca `operador: true` en `RUTAS`; C1 las deja fuera.
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado, sin lógica propia: C10.
  - INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` solo tienen que pasar en verde (C9 mide solo eso).
  - RF-06 · P1 (`issue.md:32`): las cuentas nuevas nacen sin verificar; por eso la partida «E» marca al admin verificado.
  - RF-25 · P2 (`issue.md:34`): dar de baja la empresa borra también su suscripción; lo construye la baja (RF-11, RF-25),
    no esta RF: C5 solo mide que la baja sigue disponible estando suspendida.
  - Segunda ronda, RF-27 · P1 (`issue.md:42`): `trabajo_listo` es `apagable: true`; el `PUT` de C4 que lo apaga es válido.
  - Segunda ronda, RF-08 · P1 (`issue.md:44`): invitaciones por correo y empresa; no cambia esta RF (la partida E usa una
    sola empresa).
  - Segunda ronda, `issue.md:49` («se acepta el supuesto» para las demás): esta spec no tenía preguntas en esa ronda.
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto; si choca, manda la Spec):
  `capa_estructura_sass/01-diseno-construccion.md` §7.2 (tabla de estados: `suspendida` = «ver, descargar y exportar;
  ajustes, equipo (solo quitar) y plan»; «toda mutación de `jobs`, `catalogs`, `templates` y `team` (salvo quitar
  miembros) responde 402») y §16 (línea 624, «Exportar y borrar siguen funcionando también en cuentas suspendidas»:
  borrar un trabajo suelto queda bloqueado por la Spec y la Respuesta P4; la baja completa sigue, C5).
- Código medido (FA-48, esta vuelta; la tanda está en fase de specs y nada se construyó): `capabase_core/src/plataforma/`
  no existe (Glob de `capabase_core/src/**/*.ts`: sin `plataforma/`, `cuentas/`, `datos/` ni `avisos/`); Grep de
  `suspendida|HttpError\(402|Tu cuenta está suspendida` sobre `capabase_core/src`: sin coincidencias.
  `capabase_core/src/util/misc.ts:76-80` (`HttpError(status, message, code)`), `capabase_core/src/api/handler.ts:228` (un
  `HttpError` sale como `{ error, code }` con su status) y `capabase_core/src/engine/capabase.ts`, donde cada mutación
  de los cuatro grupos es un método del motor: `invite` 321, `setRole` 334, `resetMemberPassword` 346 (RF-08 lo
  reemplaza por `reset-link`), `createCatalogItem` 419, `updateCatalogItem` 427, `deleteCatalogItem` 443, `createJob`
  520, `updateJob` 561, `deleteJob` 576, `addFiles` 613, `removeFile` 643, `importFromFolder` 692, `process` 784,
  `reviewFields` 916, `approve` 974, `regenerate` 995, `cancel` 1014, `feedback` 1161, `compare` 1168, `setTemplateDocx`
  1261, `resetTemplateDocx` 1278; `updateProfile` 299, `removeMember` 357, `updateSettings` 366 y `deleteOrg` 1363
  siguen libres. En `handler.ts:132-136` y `:207-212` el handler lee el formulario (y responde 400 si falta el archivo)
  antes de llamar al motor.
- ADR-002 (lo común va al núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos
  inventados, nunca `idea_base/`) · RO-45 (`.data/` nunca se sube).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill
  `spec-factory`; se reporta); `src/engine/**` y `src/api/**` son riesgo alto.
- Issue #18, Notas (`issue.md:16`): «Solo backend: API, motor y pruebas» · «capabase.ts delega … y no crece».
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Con la suscripción de la empresa de la sesión en `estado: "suspendida"` (cualquier `suspendidaPor`), estas
  mutaciones responden 402 con cuerpo `{ "error": "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir
  generando documentos, activa un plan.", "code": "cuenta_suspendida" }` y no cambian nada:
  - trabajos: toda ruta de `RUTAS` con método distinto de GET cuyo patrón empieza por `jobs` (hoy 13: `POST jobs`,
    `PATCH jobs/:id`, `DELETE jobs/:id`, `POST jobs/:id/files`, `DELETE jobs/:id/files/:archivo`,
    `POST jobs/:id/folder/import`, `POST jobs/:id/process`, `PATCH jobs/:id/fields`, `POST jobs/:id/approve`,
    `POST jobs/:id/regenerate`, `POST jobs/:id/cancel`, `POST jobs/:id/feedback`, `POST jobs/:id/compare`); incluye
    borrar un trabajo suelto (`DELETE jobs/:id`) y `feedback` y `compare`, que escriben en el trabajo
    (Respuesta RF-13 · P4, se acepta S3);
  - mantenedores: las de `catalogs` (`POST catalogs/:catalogo`, `PATCH` y `PUT catalogs/:catalogo/:id`,
    `DELETE catalogs/:catalogo/:id`);
  - plantillas: las de `templates` (`PUT`, `POST` y `DELETE templates/:id/docx`);
  - equipo: las de `team` salvo `DELETE team/:id` y `DELETE team/invitations/:id` (`POST team`, `PATCH team/:id`,
    `POST team/:id/reset-link`, `POST team/invitations/:id/resend`).
- El 402 sale con la sesión válida y un rol que alcanza para la acción, sin importar el estado del trabajo (p. ej. un
  trabajo ya `generada`) ni el contenido del cuerpo, salvo lo que el handler ya lee antes del motor (el archivo de un
  formulario).
- Una mutación rechazada no envía correos ni avisos (`reset-link`, `resend` y `POST team` no llaman a `Correo.enviar`).
- Con la cuenta `suspendida` siguen respondiendo como hoy: toda ruta GET (ver, descargar archivos y salidas,
  `GET org/export`, `GET account`, `GET plans`), `PATCH settings` (ajustes), `PATCH auth/profile`,
  `PUT notifications/preferences`, `DELETE team/:id` (quitar a una persona), `DELETE team/invitations/:id` (anular una
  invitación pendiente: cuenta como «quitar miembros», Respuesta RF-13 · P1) y `DELETE org`.
- Con la suscripción en `prueba`, `activa` o `pago_pendiente`, ninguna de esas mutaciones responde 402
  `cuenta_suspendida`; al volver de `suspendida` a `activa` la siguiente mutación funciona sin reiniciar (el estado se lee
  en cada mutación).
- La regla vive en el motor, no en el handler: llamar al método del motor directamente (sin pasar por `createHandlers`)
  con una sesión de una empresa suspendida rechaza igual.
- La regla y su texto están en un solo lugar: un módulo nuevo `capabase_core/src/plataforma/solo-lectura.ts` que lee el
  estado por la puerta de RF-11 (`capabase_core/src/plataforma/suscripciones.ts`, sin abrir la colección él mismo) y que
  las mutaciones de los cuatro grupos llaman; el texto literal aparece una sola vez en `capabase_core/src` (la franja
  `suspendida` de RF-11 lo importa en vez de repetirlo); `capabase.ts` solo agrega la llamada al empezar cada método, sin
  comparar el estado ni lanzar el 402 él mismo (Respuesta INT-1 · P8).

**NO**
- La colección `suscripciones`, sus estados, `GET account` y la franja `suspendida` (→ #18 RF-11 · Spec §1.4,
  `01-spec-RF-11.md` §3 SÍ, mismo bloque 5): aquí solo se lee el estado.
- Cambiar el estado de una cuenta: suspender o reactivar desde la consola (→ #18 RF-16 · Spec §1.5 · `01-spec-RF-16.md`
  §3 SÍ, bloque 7); fin de prueba, impago y cancelación (Spec §1.6 RF-18…RF-24 y §1.7 RF-28, tanda B sin número de issue,
  recepción «Pedidos hermanos»). Las pruebas fijan el estado directo en la colección.
- Los 402 `limite_trabajos` y `limite_miembros` (→ #18 RF-12 · Spec §1.4 · `01-spec-RF-12.md` §3 SÍ, mismo bloque 5) y el
  403 «Confirma tu correo para continuar» (→ #18 RF-06 · Spec §1.3, `01-spec-RF-06.md` §3 SÍ, bloque 4).
- Fijar el orden entre el 402 `cuenta_suspendida`, el 403 de rol, el 403 de correo sin verificar y los 402 de RF-12 cuando
  se cumplen a la vez: ningún Cn lo fija y las pruebas usan un rol que alcanza, un admin verificado y una empresa bajo sus
  límites (Respuesta RF-13 · P2 y P3: se acepta el supuesto, S5).
- La sesión de soporte de solo lectura (→ #18 RF-17 · Spec §1.5 · `01-spec-RF-17.md` §3 SÍ, bloque 7): es otra regla (rol
  efectivo lector), no esta.
- Rutas de perfil de facturación y de plan (`account/billing-profile`, `account/subscribe`, `account/change-plan`…: Spec
  §1.6, tanda B sin número de issue): no existen aún; como no son de los cuatro grupos, esta regla no las toca.
- Detener los procesos de un trabajo que ya estaban en curso al suspender, ni la purga de retención actual (no son una
  petición de la persona; la purga no es «por falta de pago»).
- Que `DELETE org` borre la suscripción y lo demás de la empresa (Respuesta RF-25 · P2; lo construyen RF-11 y RF-25).
- Pantallas: la franja y el manejo del 402 en la app de cada nicho (Spec §1.9 RF-40, tanda C sin número; el issue pide
  «Solo backend»). Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md` (§8).
- Rutas nuevas o cambios en `capabase_core/src/api/rutas.ts`, `capabase_core/src/api/handler.ts` y los `casos-*.ts` de la
  matriz: el handler ya serializa `{ error, code }` con el status del `HttpError` y esta RF no agrega rutas.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), los tests existentes (incluidos los
  de bloques cerrados), dependencias nuevas o refactor de otras funciones de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/solo-lectura.ts` | crear | el texto literal, el código `cuenta_suspendida` y la función que, con la sesión, lee el estado (por `plataforma/suscripciones.ts`) y lanza el `HttpError(402, …)` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: cada método de mutación de trabajos, mantenedores, plantillas y equipo (salvo quitar persona y anular invitación) llama a esa función al empezar; sin lógica de estado aquí |
| `capabase_core/src/cuentas/invitaciones.ts` | modificar | (lo crea RF-08, bloque 4) solo si `POST team`, `reset-link` o `resend` no pasan por un método de `capabase.ts`: la misma llamada al empezar |
| `capabase_core/src/plataforma/cuenta.ts` | modificar | (lo crea RF-11, mismo bloque) solo para importar el texto de `solo-lectura.ts` en la franja `suspendida` en vez de repetirlo |
| `capabase_core/test/solo-lectura.test.ts` | crear | pruebas de C1…C7 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (datos inventados). Partida común «E»: `Capabase` armado como la matriz de RF-03
(`capabase_core/test/aislamiento.test.ts`: pack de prueba con un mantenedor, una plantilla fija y un tipo de cotejo,
carpeta temporal, `LocalStorage`, `LocalGateway`, `secret: "s"`) con `MemoryStore` y un doble de `Correo.enviar`
(`CapabaseConfig.correo`, RF-26) que cuenta sus llamadas. Mientras la suscripción está en `prueba`: «Empresa Prueba»
creada con `POST /api/auth/register` (admin `admin@prueba.test`, con `correoVerificado: true` puesto directo en `users`,
porque las cuentas nuevas nacen sin verificar: Respuesta RF-06 · P1); un editor `editor@prueba.test` (insertado en `users`
con `hashPassword`); una invitación pendiente a `pendiente@prueba.test` creada con `POST /api/team`; un trabajo con un
archivo subido y procesado hasta `generada` (con una salida); un ítem del mantenedor; y una copia Word propia de la
plantilla fija subida con `PUT templates/:id/docx`.
«Suspender» = `app.store.paraEmpresa(<id de la empresa>).collection("suscripciones").update(<id>, (x) => { x.estado =
"suspendida"; x.suspendidaPor = "operador"; })`. Sesiones por `POST /api/auth/login`; llamadas por `createHandlers(app)`
con `Request` estándar. «402 de RF-13» = status 402 y cuerpo JSON igual (`toEqual`) a
`{ "error": "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.", "code": "cuenta_suspendida" }`.
«Foto de E» = los registros de la empresa en `jobs`, `catalog_items` y `users`, sus invitaciones pendientes (`GET team`
→ `invitaciones`) y los bytes de `GET templates/:id/docx`.

- **C1** · Dado E suspendida, la sesión del admin y la foto de E · Cuando la prueba toma de `RUTAS` cada entrada con
  `sesion: true`, sin `operador: true`, `metodo` ≠ `GET`, primer segmento del `patron` en `jobs`, `catalogs`, `templates`
  o `team`, salvo `DELETE team/:id` y `DELETE team/invitations/:id`, y la llama con los ids de E (el trabajo, su archivo,
  el ítem, la plantilla fija, el editor, la invitación) y un cuerpo válido (JSON o el formulario con un `.docx` donde la
  ruta pide archivo) · Entonces cada una responde el 402 de RF-13, también `DELETE /api/jobs/<id del trabajo>`,
  `POST /api/jobs/<id>/feedback` y `POST /api/jobs/<id>/compare`; la lista llamada incluye las 24 rutas de §3 SÍ (con los
  bloques 1 y 4 construidos); una ruta de esa lista para la que la prueba no tiene ids ni cuerpo hace fallar la prueba; la
  foto de E es igual (`toEqual`) a la de antes (el trabajo sigue en `jobs`); y el doble de correo no se llamó
  · **Respuesta:** issue.md §Respuestas RF-13 · P4 (`issue.md:35`: se acepta S3) e INT-1 · P3 (`issue.md:24`)
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C1 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas y equipo responde 402»
- **C2** · Dado E suspendida y la sesión de `editor@prueba.test` · Cuando llama `POST /api/jobs` con
  `{ "templateId": "<la plantilla fija>" }` y `POST /api/catalogs/<mantenedor>` con un ítem válido · Entonces ambas
  responden el 402 de RF-13 y la empresa sigue con 1 trabajo y 1 ítem
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C2 · el editor también recibe 402»
- **C3** · Dado E suspendida y la sesión del admin · Cuando llama `GET /api/jobs`, `GET /api/jobs/<id>`,
  `GET /api/jobs/<id>/files/<archivo>?download=1`, `GET /api/jobs/<id>/outputs/<salida>?format=docx&download=1`,
  `GET /api/org/export`, `GET /api/catalogs/<mantenedor>`, `GET /api/templates`, `GET /api/templates/<id>/docx`,
  `GET /api/team`, `GET /api/settings`, `GET /api/account` y `GET /api/plans` · Entonces cada una responde 200; la del
  archivo trae los mismos bytes que se subieron, la de la salida un cuerpo no vacío, `GET /api/org/export` un zip
  (`Content-Type: application/zip`) y `GET /api/account` `estado: "suspendida"`
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C3 · cuenta suspendida: ver, descargar y exportar siguen»
- **C4** · Dado E suspendida y la sesión del admin · Cuando llama, en este orden, `PATCH /api/settings` con
  `{ "orgName": "Empresa Prueba Dos" }`, `PATCH /api/auth/profile` con `{ "name": "Admin Prueba" }`,
  `PUT /api/notifications/preferences` con `{ "correo": { "trabajo_listo": false } }`,
  `DELETE /api/team/invitations/<id de la invitación>` y `DELETE /api/team/<id del editor>` · Entonces las cinco
  responden 200 (ninguna con `code: "cuenta_suspendida"`); después `GET /api/settings` trae `name: "Empresa Prueba Dos"`
  y `GET /api/team` ya no trae al editor en `miembros` ni a `pendiente@prueba.test` en `invitaciones`
  · **Respuesta:** issue.md §Respuestas RF-13 · P1 (`issue.md:35`: se acepta S2, anular una invitación es «quitar
  miembros») y RF-27 · P1 (`issue.md:42`: `trabajo_listo` se puede apagar)
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C4 · ajustes, perfil, avisos y quitar personas siguen»
- **C5** · Dado E suspendida y la sesión del admin · Cuando llama `DELETE /api/org` con
  `{ "confirmacion": "Empresa Prueba" }` · Entonces responde 200 `{ "ok": true }` y `orgs` ya no tiene la empresa
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C5 · dar de baja la empresa sigue disponible»
- **C6** · Dado E con la suscripción fijada directo, un caso por estado, en `prueba`, `activa` y `pago_pendiente`, y la
  sesión del admin · Cuando llama `POST /api/jobs` con `{ "templateId": "<la plantilla fija>" }` y
  `POST /api/catalogs/<mantenedor>` con un ítem válido · Entonces ambas responden 201 en los tres estados; y dado E
  suspendida, tras un `POST /api/jobs` que responde el 402 de RF-13, cuando la suscripción pasa a `activa` directo en la
  colección, el siguiente `POST /api/jobs` responde 201 sin crear un `Capabase` nuevo
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C6 · solo el estado suspendida bloquea y se lee en cada mutación»
- **C7** · Dado E suspendida y `session` = la sesión del admin que devuelve `await app.login("admin@prueba.test", <su
  contraseña>)` · Cuando se llama directo al motor `app.createJob(session, { templateId: "<la plantilla fija>" })` y
  `app.createCatalogItem(session, "<mantenedor>", <ítem válido>)` · Entonces ambas promesas rechazan con un `HttpError`
  de `status` 402, `code` `"cuenta_suspendida"` y `message` igual al texto del 402 de RF-13, y la empresa sigue con 1
  trabajo y 1 ítem
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C7 · la regla está en el motor, no en el handler»
- **C8** · Dado el cambio construido (bloque 5 completo, con RF-11) · Cuando se corre desde la raíz
  `grep -rn "Tu cuenta está suspendida: puedes ver y exportar tus datos" capabase_core/src | wc -l` · Entonces imprime
  `1`, y `grep -rln "Tu cuenta está suspendida: puedes ver y exportar tus datos" capabase_core/src` imprime solo
  `capabase_core/src/plataforma/solo-lectura.ts` (hoy ambos no encuentran nada: medido con Grep sobre `capabase_core/src`)
  · **Verifica:** los dos comandos (grep y no vitest: mide que la regla y su texto viven en un solo lugar, RF-13)
- **C9** · Dado el cambio completo · Cuando se corren `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` desde la raíz · Entonces ambos terminan con código 0 (las cuentas de las
  pruebas existentes quedan en `prueba` y siguen pudiendo mutar)
  · **Respuesta:** issue.md §Respuestas INT-1 · P5 (`issue.md:26`: `core.test.ts` y `privacidad.test.ts` solo deben pasar en verde)
  · **Verifica:** los dos comandos (antes, `test -d node_modules || pnpm install --frozen-lockfile`; skill `reglas-proyecto`)
- **C10** · Dado el cambio construido · Cuando se corre desde la raíz
  `grep -cE "HttpError\(402|[\"']suspendida[\"']" capabase_core/src/engine/capabase.ts` · Entonces imprime `0`
  (`capabase.ts` no compara el estado ni lanza el 402: solo llama a `plataforma/solo-lectura.ts`; hoy también imprime `0`,
  medido con Grep sobre `capabase_core/src`)
  · **Respuesta:** issue.md §Respuestas INT-1 · P8 (`issue.md:29`: `capabase.ts` crece solo con cableado)
  · **Verifica:** el comando (grep y no vitest: mide dónde vive la lógica, no un comportamiento)

Camino de error y Regla D: el camino de error es el 402 de RF-13 con su texto literal (C1, C2, C7). No hay pantalla en
esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** esta RF no escribe en la base: solo lee el estado de la suscripción en cada mutación de los cuatro
  grupos. Una lectura por `plataforma/suscripciones.ts` de una empresa sin suscripción la crea en `prueba` (RF-11 C12, S3
  de `01-spec-RF-11.md`): esa escritura es de RF-11, y en producción ocurre en la primera mutación de cada empresa
  existente si antes nadie pidió `GET account`. No escribe en ningún orquestador. Ninguna prueba escribe en una base real
  ni llama al orquestador: `MemoryStore`, carpeta temporal y correo doble, con datos inventados (RO-86, RO-45).
- **Riesgo de servicio:** un error en la regla deja a todas las empresas sin poder crear trabajos (402 o 500 en cada
  mutación). En esta tanda ninguna empresa real queda `suspendida` (solo la consola de RF-16 o la tanda B cambian el
  estado), y C6 y C9 comprueban que `prueba`, `activa` y `pago_pendiente` siguen mutando.
- **Riesgo de seguridad:** el 402 no revela datos (cuerpo fijo); con la cuenta suspendida una sesión de B que pide una
  mutación con un id de A puede recibir 402 en vez de 404, lo que tampoco dice si ese id existe (RN-01).
- **Nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` y crea `capabase_core/src/plataforma/**`
  (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto` §revisor-riesgo); `cuentas/**` también es
  alto. Ya es el máximo; nunca auto-merge.
- **Dependencia de bloques:** C1 llama las rutas de equipo de RF-08 (bloque 4) y C4 la de preferencias de RF-27
  (bloque 3); si uno quedó PARCIAL, la lista de C1 sale de `RUTAS` igual y C4 usa solo las rutas que existen. C3, C6 y
  C8 dependen de RF-11 en el mismo bloque (`GET account`, la colección y la franja); C1 depende de la marca `operador`
  del tipo de `RUTAS` (RF-03, bloque 1).
- **Choque a cuidar en el bloque 5:** la franja `suspendida` de RF-11 (su C7) usa el mismo texto; C8 exige que esté
  escrito una sola vez, así que `plataforma/cuenta.ts` lo importa de `solo-lectura.ts` (`01-spec-RF-11.md` §6 ya lo
  prevé). No cambia ningún criterio de RF-11. `solo-lectura.ts` no abre `suscripciones` directo (RF-11 C14).
- **S1** · Campos del registro de suscripción `estado` y `suspendidaPor`: `01-spec-RF-11.md` §3 SÍ y diseño §3.
- **S2** · Lo que no es de los cuatro grupos sigue sin cambios (sesiones, contraseña, verificación, avisos, ajustes,
  perfil, `DELETE org`) y anular una invitación cuenta como «quitar miembros»: RF-13 nombra solo esos cuatro grupos y
  lista «ajustes, perfil de facturación y plan» entre lo que sigue; aceptado (`issue.md:35`, RF-13 · P1).
- **S3** · El 402 no depende del estado del trabajo ni del cuerpo (§3 SÍ), y borrar un trabajo suelto también responde
  402: RF-13 dice «toda mutación … responde 402» sin excepciones; aceptado (`issue.md:35`, RF-13 · P4).
- **S4** · Solo `estado: "suspendida"` bloquea; `prueba` con `pruebaHasta` ya pasado sigue mutando hasta que la tarea
  `prueba` de la tanda B la suspenda (`01-spec-RF-11.md` S6).
- **S5** · El orden entre el 402 `cuenta_suspendida`, el 403 de rol, el 403 de correo sin verificar y los 402 de RF-12 no
  se fija (ningún Cn lo mide); aceptado (`issue.md:35`, RF-13 · P2 y P3). `01-spec-RF-12.md` cita este supuesto.

## 7. Preguntas abiertas
- Ninguna. Las cuatro de la primera versión (P1 anular invitación, P2 orden frente al 403 de rol, P3 orden frente a
  `limite_trabajos`, P4 borrar un trabajo suelto) quedaron respondidas en `issue.md` §Respuestas, línea 35 («se acepta el
  supuesto»), y están aplicadas en C4, C1, §3 NO y S2, S3 y S5. La segunda ronda (`issue.md:38-49`) no traía preguntas de
  esta RF; RF-27 · P1 (`issue.md:42`) confirma el evento que usa C4.

## 8. Fuera de la Spec
- Una fila de bitácora por cada mutación rechazada: la Spec no la pide.
- Que el SDK (`capabase_core/src/client.ts`) exponga el `code` del error y el contrato de interfaz lo documente: lo pide
  el diseño §14 para las pantallas, no la Spec; el issue acota la tanda a «API, motor y pruebas».
