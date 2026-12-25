# Spec · tarea 67 · RF-79 · Cola persistente (bloque 1 «cola persistente», base)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 (tanda, `· solo RF-79`, bloque 1 de 8, base)

## 1. Objetivo
Leer y generar (documento principal y cierre) dejan de correr en una fila en memoria del proceso y pasan por una cola
guardada en la base: un reinicio retoma lo pendiente, dos servidores no toman el mismo trabajo, cada trabajo se
reintenta hasta 3 veces y una empresa no ocupa toda la capacidad. Sirve a todas las empresas de todos los nichos (núcleo)
y no cambia ninguna pantalla ni estado; hoy un reinicio deja el trabajo en error («El proceso se interrumpió…»).

## 2. Contexto (fuentes)
- Spec §1.15 · **RF-79** (fila 219, leída por el mapa: `| RF-79 |` «Def.» 219 (§1.15); sin ⚠). Fuente de todo el SÍ.
- Spec §1.15 · RF-76 (fila 216: reintento de la carpeta, «hasta 5 veces») y RF-80 (fila 220: «A las 06:00 lo pendiente
  pasa a la cola de día»): otros bloques de esta tanda; aquí solo se separan (NO).
- ADR-050 · «Cola en la base, sin servicio nuevo»: se resuelve con el Postgres que ya existe; «las tareas las revisa el
  propio servidor, sin depender de un programador externo».
- RO-106 (los tres almacenes responden igual: la cola se prueba en `MemoryStore`, `FileStore` y `PostgresStore`; la
  exclusión no se apoya en que `insert` lance «Duplicado», que `MemoryStore` no hace) · RO-118 (no hay ruta nueva) ·
  RO-99 (pruebas que simulan `setInterval` con el motor, listadas en §4) · RO-86 (datos inventados).
- Recepción `00-recepcion.md` §Dudas: «RF-76 reintenta el guardado en carpeta hasta 5 veces; RF-79 reintenta cada trabajo
  de la cola hasta 3»; «en `postgres-store.ts` con bloqueo de fila; en `file-store.ts` y en memoria, con exclusión dentro
  del proceso».
- Issue #67, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec: no
  dejes preguntas de producto salvo que cambien el alcance. Sin dependencias nuevas. Lo genérico va en el núcleo sin
  términos del rubro (ADR-045).» Pedido: sin adjuntos.
- Código medido (FA-48, esta vuelta): la cola no existe (Grep «cola» en `capabase_core/src`: 0 resultados).
  - `capabase_core/src/engine/capabase.ts:252` `private limit = createLimiter(2)` (fila en memoria de
    `util/misc.ts:108`, capacidad 2) y `launch()` (`:430`), llamado por `process` (`:2072`, `runExtraction`),
    `processClosing` (`:2371`), `approveClosing` (`:2447`), `approve` (`:2531`) y `regenerate` (`:2552`)
    (`runGeneration`); `runExtraction` llama a `runGeneration` dentro de la misma corrida si la plantilla no exige revisión.
  - `init()` (`:451-470`): todo documento en `extrayendo`/`generando` (y todo cierre igual) pasa a
    `error_extraccion`/`error_generacion` con `PROCESO_INTERRUMPIDO` (`:205`, «El proceso se interrumpió. Tus archivos
    están a salvo; puedes reintentar.»).
  - `failJob` (`:2703`) y `mensajeDeFalla` (`:209-212`): «No pudimos leer los datos de tus archivos. Tus archivos están a
    salvo.» / «No pudimos generar el documento. Tus datos y archivos están a salvo.»; un `UserFacingError` deja su propio
    mensaje; `CancelError` (`:3135`) no deja nada. `cancel` (`:2556`), `deleteJob` (`:1623`) y `deleteOrg` (`:3066`, que
    espera hasta `DELETE_WAIT_MS` = 20 s a las corridas en curso de la empresa, `:3091`).
  - `readAll` (`:1949-1994`): `storage.get(<ruta del texto>)` va dentro de `try` (`readCached`, `:1925`), pero
    `storage.get(f.path)` (`:1957`) no: si lanza, la corrida termina en `failJob`. El `check` de una validación va dentro
    de `try` (`engine/data.ts:108`) y no sirve para provocar una falla.
  - Revisión de tareas cada hora con `setInterval(...).unref()` (`:395`); candado de dos servidores en `tareas_corridas`
    (`tareas/tareas.ts:157`, con `get` + `insert`).
  - `PostgresStore.update` (`store/postgres-store.ts:201-213`) hace `select … for update` dentro de una transacción: dos
    `update` del mismo id, aun desde dos servidores, corren en orden. `FileStore.update` está serializado por colección
    (`file-store.ts:74`) y `MemoryStore.update` no espera nada entre leer y escribir (`file-store.ts:168`). Con eso se
    arma la toma sin cambiar el contrato `Store` (supuesto S2).
  - `capabase_core/test/aislamiento.test.ts:41-59`: un `.collection("<literal>")` fuera de `src/datos/` solo falla si el
    literal está en `POR_EMPRESA`; una colección global nueva con literal pasa.
  - `capa_estructura_sass/01-diseno-construccion.md` §3 (líneas 89-103): tabla de colecciones (`tareas_corridas` ahí).
- Skills: `reglas-proyecto` (prueba del núcleo en `capabase_core/test/`; `src/engine/**` riesgo alto; §Mensajes: se
  reutilizan los textos existentes) · `plataforma-datos` (sin tabla de auditoría propia: el rastro de cada paso sigue
  siendo `job.audit`).
- Specs hermanas: ninguna de la tanda escrita aún (`tanda.md`: todas «falta»); Grep `→ #67` en `.fabrica/tareas/`: 0
  resultados. Sin pedidos hermanos con algo para esta RF (recepción: #68 solo recibe claves reales y salida a producción).

## 3. Alcance
**SÍ**
- Módulo nuevo `capabase_core/src/cola/cola.ts` con la colección global `cola_trabajos` (abierta solo ahí, con ese
  literal) y la clase `Cola` (`new Cola({ store, servidor })`): `encolar`, `tomar`, `renovar`, `terminar`, `soltar`,
  `quitarDeTrabajo` y `quitarDeEmpresa`; constantes exportadas `CAPACIDAD_POR_SERVIDOR = 2`, `MAX_REINTENTOS = 3` y
  `PLAZO_TOMA_MS` (supuesto S4).
- Un trabajo de la cola: `{ id, tipo, orgId, jobId, por, estado, intentos, servidor?, vence?, creado }` con `tipo` ∈
  `leer` · `generar` · `leer_cierre` · `generar_cierre`, `estado` ∈ `pendiente` · `en_curso`, `id = "<tipo>:<jobId>"`
  (determinista: encolar dos veces lo mismo deja un solo registro) y `por` = correo de quien lo pidió (el `by` de hoy).
- Tomar: el `pendiente` más antiguo (por `creado`, luego `id`) o un `en_curso` cuyo `vence` ya pasó, saltando las
  empresas que ya tienen un trabajo `en_curso` con `vence` vigente (una empresa, un trabajo en curso a la vez: S1). La
  toma pasa a `en_curso`, pone `servidor`, `vence = ahora + PLAZO_TOMA_MS` y suma 1 a `intentos`, en un solo `update`
  que vuelve a comprobar que el trabajo sigue libre: con dos `Cola` sobre la misma base, un trabajo lo toma una sola.
- Reintentos: un trabajo corre a lo más 1 + `MAX_REINTENTOS` = 4 veces. `soltar` (falla inesperada) lo devuelve a
  `pendiente` mientras `intentos` < 4 y responde `"reintentar"`; con `intentos` = 4 lo quita y responde `"agotado"`. Un
  `en_curso` vencido con `intentos` ≥ 4 se toma con `agotado: true` (sin correr otra vez).
- El motor (`capabase.ts`) usa la cola en lugar de `createLimiter(2)` y `launch`: las 5 acciones de hoy encolan su
  trabajo (`process` → `leer`, `processClosing` → `leer_cierre`, `approveClosing` → `generar_cierre`, `approve` y
  `regenerate` → `generar`) y responden lo mismo que hoy; cada motor corre a la vez a lo más `CAPACIDAD_POR_SERVIDOR`
  trabajos y toma apenas se encola o termina uno (sin esperar la revisión periódica), al quedar listo el arranque y en una
  revisión periódica propia (S5); mientras corre, renueva `vence` en cada paso (`step`); al terminar (bien, con
  `UserFacingError` o con `CancelError`) quita el trabajo.
- Una falla inesperada (no `UserFacingError` ni `CancelError`) se reintenta sin pasar el documento a error; agotada, el
  documento queda en el error y con el mensaje que hoy deja `failJob`. Un `UserFacingError` no se reintenta (S3).
- Un trabajo que al tomarse ya no existe o cuyo documento no está en el estado que lo encoló (`extrayendo`/`generando`,
  o el del cierre) se quita sin correr.
- Reinicio: `init()` ya no pasa a error un documento `extrayendo`/`generando` (ni un cierre) que tiene su trabajo en la
  cola; el que no lo tiene (quedó de antes de este cambio) sigue pasando a error con `PROCESO_INTERRUMPIDO`. Un trabajo
  `agotado` deja el documento (o el cierre) en `error_extraccion`/`error_generacion` con `PROCESO_INTERRUMPIDO`.
- `cancel` quita el trabajo pendiente del documento; `deleteJob` quita los del documento y `deleteOrg` los de la empresa.
- `Capabase` expone `readonly cola: Cola` (para medir; ninguna ruta la usa).
- Fila `cola_trabajos` (plataforma) en la tabla de §3 de `capa_estructura_sass/01-diseno-construccion.md`.

**NO**
- Pantallas, estados del documento o del cierre (`JobStatus` de `types.ts`), respuestas de la API, el SDK
  (`capabase_core/src/client.ts`), `api/handler.ts` y `api/rutas.ts`: RF-79 «Las pantallas y los estados actuales no
  cambian». Ningún estado nuevo («en cola», «encolado»), ninguna ruta ni fila nueva en `RUTAS`.
- Cambiar el contrato `Store`/`Collection` o los almacenes (`store/*.ts`), un índice o una tabla nueva en Postgres: la
  toma se arma con `update` (S2).
- Una entrada nueva en `TAREAS` de `tareas/tareas.ts` (la revisión de la cola es propia, S5; `tareas-hora.test.ts` C5
  compara exactos los ids de `tareas_corridas`).
- El reintento de guardar en la carpeta, «hasta 5 veces» (→ #67 RF-76, bloque 2 · Spec §1.15 RF-76).
- El trabajo nocturno, la marca «Para la noche», la vista previa y el paso de lo pendiente «a la cola de día» a las 06:00
  (→ #67 RF-80, bloque 4 · Spec §1.15 RF-80). Esta RF no agrega prioridades ni horarios a la cola.
- La carpeta vigilada (→ #67 RF-78, bloque 3 · Spec §1.15 RF-78).
- Encolar otras acciones (cotejo, informe, correo, exportar, tareas programadas): RF-79 nombra solo «leer y generar».
- Un aviso nuevo a Sentry o un correo por un trabajo agotado; cambiar los textos de error existentes.
- Una dependencia nueva (issue: «Sin dependencias nuevas») o cambios en `package.json`, el lockfile o `railway.json`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cola/cola.ts` | crear | `Cola`, `TrabajoCola`, `TipoTrabajo`, `CAPACIDAD_POR_SERVIDOR`, `MAX_REINTENTOS`, `PLAZO_TOMA_MS`; única apertura de `"cola_trabajos"` |
| `capabase_core/src/engine/capabase.ts` | modificar | las 5 acciones encolan; corrida con capacidad 2 por motor; reintento y agotado; `init()` respeta la cola; `cancel`, `deleteJob`, `deleteOrg` quitan trabajos; `readonly cola`; sin `createLimiter` ni `launch` |
| `capa_estructura_sass/01-diseno-construccion.md` | modificar | fila `cola_trabajos` en la tabla de §3 |
| `capabase_core/test/cola.test.ts` | crear | C1–C7 (los tres almacenes) |
| `capabase_core/test/cola-motor.test.ts` | crear | C8–C17 |
| `capabase_core/test/tareas-hora.test.ts` | modificar | solo si falla por la revisión periódica de la cola (simula `setInterval`, `:60`): ajustar sin quitar lo que mide (RO-99) |
| `capabase_core/test/integracion-cobro-seguro.test.ts` | modificar | ídem: simula `setInterval` con un motor (`:322`) (RO-99) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos inventados (RO-86): empresas «Empresa A», «Empresa B» y «Empresa C» (`org_a`, `org_b`, `org_c`
en las pruebas de `Cola`), personas `admin@a.prueba.test`, `admin@b.prueba.test`, `admin@c.prueba.test`; documentos de
`capausuario_nicho_juridico/muestras/` o armados en la prueba; `LocalGateway`, `MemoryStore` y un almacenamiento sobre
`LocalStorage` en un directorio temporal salvo que el criterio diga otra cosa. «Almacenamiento colgado» = envoltura de
ese `LocalStorage` cuyo `get(f.path)` del archivo subido devuelve una promesa que no se resuelve hasta que la prueba llama
`liberar()` (los demás `get`, `put`, `list` y `remove` pasan al `LocalStorage`). «Los tres almacenes» = `MemoryStore`,
`FileStore` en un directorio temporal y `PostgresStore` sobre PGlite en memoria. `T0` = `2026-12-26T15:00:00.000Z`.

*Cola (unidad, en los tres almacenes)*
- **C1** · Dado cada uno de los tres almacenes vacío y `new Cola({ store, servidor: "s1" })` · Cuando se llama
  `encolar({ tipo: "leer", orgId: "org_a", jobId: "job_1", por: "admin@a.prueba.test" }, T0)` dos veces · Entonces
  `store.collection("cola_trabajos").find()` trae un solo registro con `id: "leer:job_1"`, `tipo: "leer"`,
  `orgId: "org_a"`, `jobId: "job_1"`, `por: "admin@a.prueba.test"`, `estado: "pendiente"`, `intentos: 0` y
  `creado` = `T0` en ISO, igual en los tres
  · **Verifica:** `capabase_core/test/cola.test.ts` › «C1 · encolar es idempotente en los tres almacenes»
- **C2** · Dado cada almacén con 5 trabajos `leer` pendientes de 5 empresas distintas (`org_1`…`org_5`, uno por
  empresa) y dos colas sobre la misma base (`servidor: "s1"` y `"s2"`; en Postgres, dos `PostgresStore` sobre el mismo
  PGlite) · Cuando se lanzan juntas (`Promise.all`) 5 llamadas `tomar(T0)` de cada cola · Entonces 5 respuestas son
  trabajos y 5 son `undefined`; los 5 `id` devueltos son distintos; cada trabajo queda `en_curso` con `servidor` igual
  al de la cola que lo devolvió e `intentos: 1`, igual en los tres
  · **Verifica:** `capabase_core/test/cola.test.ts` › «C2 · dos servidores no toman el mismo trabajo»
- **C3** · Dado cada almacén con, en este orden de `creado`, 3 trabajos pendientes de `org_a` (`job_a1`, `job_a2`,
  `job_a3`) y 1 de `org_b` (`job_b1`), y una cola `s1` · Cuando se llama `tomar(T0)` tres veces y después
  `terminar("leer:job_a1")` y `tomar(T0)` · Entonces las tres primeras devuelven `leer:job_a1`, `leer:job_b1` y
  `undefined`, y la cuarta `leer:job_a2`; `leer:job_a1` ya no está en `cola_trabajos`; igual en los tres
  · **Verifica:** `capabase_core/test/cola.test.ts` › «C3 · una empresa no ocupa toda la capacidad»
- **C4** · Dado cada almacén con un trabajo `leer:job_1` pendiente y una cola `s1` · Cuando se repite 4 veces
  `tomar(T0)` seguido de `soltar("leer:job_1", T0)` · Entonces las tomas devuelven `intentos` 1, 2, 3 y 4; las tres
  primeras `soltar` responden `"reintentar"` y dejan el trabajo `pendiente` sin `servidor` ni `vence`; la cuarta responde
  `"agotado"` y el trabajo ya no está en `cola_trabajos`; igual en los tres
  · **Verifica:** `capabase_core/test/cola.test.ts` › «C4 · hasta 3 reintentos»
- **C5** · Dado cada almacén con un trabajo tomado por `s1` en `T0` (`vence` = `T0 + PLAZO_TOMA_MS`) · Cuando una cola
  `s2` llama `tomar` en `T0 + PLAZO_TOMA_MS − 1 ms` y luego en `T0 + PLAZO_TOMA_MS + 1 ms` · Entonces la primera
  devuelve `undefined` y la segunda el mismo `id` con `servidor: "s2"`, `intentos: 2` y sin `agotado`; y en un caso
  aparte, si `s1` llamó `renovar(id, T0 + 60 000 ms)`, la toma de `s2` en `T0 + PLAZO_TOMA_MS + 1 ms` devuelve
  `undefined`; igual en los tres
  · **Verifica:** `capabase_core/test/cola.test.ts` › «C5 · un trabajo vencido se retoma y uno renovado no»
- **C6** · Dado cada almacén con un trabajo `en_curso` de `s1` con `intentos: 4` y `vence` = `T0` · Cuando `s2` llama
  `tomar(T0 + 1 ms)` · Entonces devuelve ese trabajo con `agotado: true`, `servidor: "s2"` e `intentos: 5`; igual en los
  tres
  · **Verifica:** `capabase_core/test/cola.test.ts` › «C6 · vencido sin reintentos queda agotado»
- **C7** · Dado cada almacén con `leer:job_a1` y `generar:job_a2` de `org_a` y `leer:job_b1` de `org_b` · Cuando se
  llama `quitarDeTrabajo("org_a", "job_a1")` y después `quitarDeEmpresa("org_a")` · Entonces la primera responde 1 y
  deja `generar:job_a2` y `leer:job_b1`; la segunda responde 1 y deja solo `leer:job_b1`; igual en los tres; y el literal
  `"cola_trabajos"` aparece, dentro de `capabase_core/src`, solo en `capabase_core/src/cola/cola.ts`
  · **Verifica:** `capabase_core/test/cola.test.ts` › «C7 · quitar los trabajos de un documento y de una empresa» (el
  literal, recorriendo con `fs` los `.ts` de `capabase_core/src` dentro de la prueba)

*Motor (leer y generar pasan por la cola)*
- **C8** · Dado `vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] })` antes de crear el motor, «Empresa A»
  con su admin con sesión, un documento con un archivo y `vi.spyOn(app.cola, "encolar")` · Cuando se llama `process`
  sin avanzar los temporizadores simulados · Entonces la respuesta trae `status: "extrayendo"` y `progress: 2` (como
  hoy); `encolar` se llamó una vez con `{ tipo: "leer", orgId: <id de Empresa A>, jobId: <id del documento>,
  por: "admin@a.prueba.test" }`; el documento llega a `pendiente_revision` (la toma no espera la revisión periódica) y
  después `cola_trabajos` no tiene trabajos de él; tras confirmar sus datos, `approve` encola `{ tipo: "generar", … }`,
  el documento llega a `generada` y la cola vuelve a quedar sin trabajos de él
  · **Verifica:** `capabase_core/test/cola-motor.test.ts` › «C8 · leer y generar pasan por la cola»
- **C9** · Dado el texto de `capabase_core/src/engine/capabase.ts` · Cuando se busca `createLimiter(`, `this.launch(`,
  `"leer_cierre"` y `"generar_cierre"` · Entonces los dos primeros no aparecen y los dos últimos sí
  · **Verifica:** `capabase_core/test/cola-motor.test.ts` › «C9 · ninguna corrida fuera de la cola» (con `fs.readFile`
  dentro de la prueba)
- **C10** · Dado un motor A con almacenamiento colgado y un documento con un archivo en cada una de «Empresa A»,
  «Empresa B» y «Empresa C» · Cuando sus admins llaman `process`, en ese orden · Entonces `cola_trabajos` tiene
  exactamente 2 trabajos `en_curso` (los de A y B) con el mismo `servidor` y 1 `pendiente` (el de C), y los tres
  documentos siguen en `extrayendo`
  · **Verifica:** `capabase_core/test/cola-motor.test.ts` › «C10 · dos trabajos a la vez por servidor»
- **C11** · Dado C10 (motor A colgado, con 2 en curso y 1 pendiente) · Cuando se crea un motor B sobre el mismo
  `MemoryStore`, con un almacenamiento sano sobre el mismo directorio, y se espera `whenReady()` sin mover el reloj ·
  Entonces el documento de C llega a `pendiente_revision`, los de A y B siguen en `extrayendo` (ninguno en
  `error_extraccion`) y sus trabajos siguen `en_curso` con el `servidor` de A
  · **Verifica:** `capabase_core/test/cola-motor.test.ts` › «C11 · un reinicio retoma lo pendiente y no roba lo vigente»
- **C12** · Dado C11 · Cuando `Date` (simulado) pasa a `PLAZO_TOMA_MS + 1 ms` después de la toma y se crea un motor C
  sobre el mismo almacén, con almacenamiento sano, y se espera `whenReady()` · Entonces los documentos de A y B llegan a
  `pendiente_revision` y `cola_trabajos` queda vacía
  · **Verifica:** `capabase_core/test/cola-motor.test.ts` › «C12 · lo interrumpido se retoma al vencer su plazo»
- **C13** · Dado un almacén con un documento en `extrayendo` **sin** trabajo en `cola_trabajos` (quedó de antes de este
  cambio) y otro en `generando` con su cierre en `extrayendo`, también sin trabajos · Cuando se crea un motor sobre ese
  almacén y se espera `whenReady()` · Entonces el primero queda `error_extraccion`, el segundo `error_generacion` y su
  cierre `error_extraccion`, los tres con el error «El proceso se interrumpió. Tus archivos están a salvo; puedes
  reintentar.» (como hoy)
  · **Verifica:** `capabase_core/test/cola-motor.test.ts` › «C13 · lo de antes de la cola sigue quedando interrumpido»
- **C14** · Dado un almacenamiento cuyo `get(f.path)` del archivo subido lanza `Error("falla de prueba")` en sus 2
  primeras llamadas y después responde el archivo · Cuando el admin de «Empresa A» llama `process` · Entonces el
  documento llega a `pendiente_revision`, ninguna línea de su `audit` tiene `action: "error_extraccion"` y `get(f.path)`
  se llamó 3 veces
  · **Verifica:** `capabase_core/test/cola-motor.test.ts` › «C14 · una falla inesperada se reintenta»
- **C15** · Dado un almacenamiento cuyo `get(f.path)` del archivo subido lanza siempre `Error("falla de prueba")` ·
  Cuando se llama `process` · Entonces `get(f.path)` se llamó exactamente 4 veces (1 + 3 reintentos), el documento queda
  `error_extraccion` con el error «No pudimos leer los datos de tus archivos. Tus archivos están a salvo.», el cuerpo de
  `GET jobs/<id>` no contiene «falla de prueba» y `cola_trabajos` no tiene trabajos de ese documento
  · **Verifica:** `capabase_core/test/cola-motor.test.ts` › «C15 · agotados los reintentos queda el error de hoy»
- **C16** · Dado (a) un documento cuyo único archivo es ilegible (la lectura termina en el `UserFacingError`
  `NINGUN_ARCHIVO_LEIDO` de hoy) y (b) en otro almacén, un documento en `generando` con un trabajo `generar` `en_curso`
  vencido con `intentos: 4` · Cuando (a) se llama `process` y (b) se crea un motor sobre ese almacén y se espera
  `whenReady()` · Entonces (a) el documento queda `error_extraccion` con el mensaje de `NINGUN_ARCHIVO_LEIDO`,
  `get(f.path)` se llamó una sola vez y `app.cola.soltar` no se llamó; (b) el documento queda `error_generacion` con «El
  proceso se interrumpió. Tus archivos están a salvo; puedes reintentar.», `outputs` no gana salidas y `cola_trabajos`
  queda vacía
  · **Verifica:** `capabase_core/test/cola-motor.test.ts` › «C16 · un error para la persona no se reintenta y un
  agotado queda interrumpido»
- **C17** · Dado C10 (A y B en curso, C pendiente) · Cuando el admin de «Empresa C» llama `cancel` sobre su documento,
  el de «Empresa B» llama `deleteJob` sobre el suyo, la prueba llama `liberar()` del almacenamiento colgado y el admin de
  «Empresa A» da de baja su empresa (`deleteOrg` con el nombre exacto) · Entonces tras `cancel` el documento de C queda
  `documentos_cargados` y `cola_trabajos` no tiene `leer:<su id>`; tras `deleteJob` no hay trabajos con el `jobId` de B;
  tras `deleteOrg` no hay trabajos con el `orgId` de A; y tras `liberar()` el documento de C sigue en
  `documentos_cargados`
  · **Verifica:** `capabase_core/test/cola-motor.test.ts` › «C17 · cancelar y borrar sacan los trabajos de la cola»
- **C18** · Dado el repositorio con el cambio · Cuando se corre `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` · Entonces los dos terminan con código 0 (las pruebas que esperan un
  documento en `pendiente_revision`, `generada` o `error_*` siguen verdes: los estados no cambian)
  · **Verifica:** los dos comandos y su código de salida (los corre el gate; no es un test de vitest propio)

## 6. Riesgos y supuestos
- **Riesgo de datos:** la cola escribe en la base real (`capabase_entities`, colección `cola_trabajos`, en dev y
  producción) un registro por trabajo con el correo de quien lo pidió (`por`); se quita al terminar y con `deleteJob` /
  `deleteOrg` (C17), así que no queda un dato personal fuera del documento. Cambia el comportamiento ante un reinicio: lo
  que antes quedaba en error ahora se vuelve a leer o generar, hasta 4 veces por trabajo; si la lectura usa el proveedor
  de IA, cada reintento es otro llamado pagado. Al desplegar, un documento que quedó `extrayendo` sin trabajo pasa a
  error como hoy (C13). No hay orquestador ni correo.
- **Riesgo de seguridad:** la cola es global (no por empresa) y la recorre el servidor; ninguna ruta la expone (NO). El
  trabajo se corre con el documento leído de nuevo con su `orgId`, no con lo guardado en la cola.
- **Nivel esperado: alto** — `capabase_core/src/engine/capabase.ts` (`src/engine/**`, alto por `reglas-proyecto` y
  `riesgo.reglas_proyecto`). `capabase_core/src/cola/` no está en la lista de alto. Lo subiría más tocar `store/**`,
  `api/**` o `package.json` (todos en el NO).
- **Volumen:** `tomar` lee los trabajos de la colección (`find` con filtro de igualdad, sin índice nuevo): pensado para
  pocos clientes (ADR-048). Si crece, un índice es otra tarea.
- **Archivos compartidos con otros bloques de la tanda:** `capabase.ts` (casi todos los bloques) y la cola (RF-80 la
  usará «a las 06:00»); este bloque es base y va primero.
- **S1** · «Ninguna empresa ocupa toda la capacidad» = una empresa tiene a lo más **un** trabajo `en_curso` (con `vence`
  vigente) en toda la cola, aunque nadie más espere; la capacidad de cada motor sigue en 2, la de hoy
  (`createLimiter(2)`). Es el supuesto más simple que cumple la frase al pie de la letra (issue: «el supuesto más simple,
  escrito en la spec»). Costo: una empresa sola procesa de a un documento por vez (hoy, dos). Ver P1.
- **S2** · La toma entre servidores se apoya en `update` (en Postgres `select … for update` en una transacción,
  `postgres-store.ts:205`; en `FileStore` serializado; en `MemoryStore` sin espera interna), no en un método nuevo del
  almacén ni en que `insert` lance «Duplicado» (RO-106). `FileStore` solo excluye dentro de un proceso (recepción
  §Dudas).
- **S3** · Se reintenta toda falla que no sea `UserFacingError` (lo que la persona tiene que arreglar: sin archivos
  legibles, sin matriz…) ni `CancelError`, y toda corrida interrumpida (plazo vencido). Repetir un `UserFacingError` da el
  mismo resultado y gastaría lecturas · RF-79 «cada uno se reintenta hasta 3 veces».
- **S4** · «Se reintenta hasta 3 veces» = 1 intento + 3 reintentos (4 corridas como máximo), lectura literal de RF-79.
  `PLAZO_TOMA_MS` = 15 minutos, renovado en cada paso de la corrida: un paso de más de 15 minutos podría retomarlo otro
  servidor (hoy hay uno solo en Railway, `stack-app` §Lo propio de este proyecto).
- **S5** · La cola se revisa sola cada minuto con un temporizador propio con `.unref()` (como la revisión de tareas,
  `capabase.ts:395`), además de al encolar, al terminar un trabajo y al quedar listo el arranque (`whenReady`). Sin
  servicio ni programador externo (ADR-050).
- **S6** · El reintento vuelve a correr el trabajo entero desde su primer paso (la lectura relee los archivos); los pasos
  del documento vuelven a `en_curso` sin un estado nuevo · RF-79 «los estados actuales no cambian».

## 7. Preguntas abiertas
- P1 · ¿Una empresa sola puede usar los 2 lugares de un servidor cuando ninguna otra espera, o siempre de a uno (S1)? ·
  **Bloquea:** no · **Se resuelve con:** Spec §1.15 RF-79 («ninguna empresa ocupa toda la capacidad»); se construye S1.
- P2 · ¿«Se reintenta hasta 3 veces» son 3 corridas en total o 1 + 3 (S4)? · **Bloquea:** no · **Se resuelve con:**
  Spec §1.15 RF-79; se construye 1 + 3.

## 8. Fuera de la Spec
- Ver la cola o su largo en una pantalla (de la empresa o de la consola): RF-79 dice que las pantallas no cambian.
- Prioridades entre trabajos o empresas por plan, y avisar a la persona cuando un trabajo se agota.
