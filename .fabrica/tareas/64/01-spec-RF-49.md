# Spec · tarea 64 · RF-49 · Respaldo diario (bloque 6 «errores y respaldo»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, `· solo RF-49`, bloque 6 de 7)
- **Vuelta de respuestas:** reescrita con `issue.md` §Respuestas RF-49 · P1, P2 y P3 (las tres aceptan lo que la spec
  suponía: textos de S7, semanas de S2 y aviso de S1). Numeración de criterios y de S3–S6 sin cambios: INT-1 los cita.

## 1. Objetivo
Una tarea diaria `respaldo` guarda todas las colecciones de la base, comprimidas, en `respaldos/` del almacenamiento de
archivos y aplica la retención (14 diarios y 8 semanales). Los operadores ven en el resumen de la consola la fecha y el
tamaño del último respaldo, con un aviso si pasan 48 horas sin uno, y reciben ese aviso por correo; un comando restaura un
respaldo solo sobre una base vacía. Hoy no existe ningún respaldo propio del servicio.

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-49** (fila 163, leída por el mapa: `| RF-49 |` «Def.» 163 (§1.11); sin ⚠). Fuente de todo el SÍ.
- Spec §1.11, párrafo inicial (153-155): lo que depende de una cuenta externa se prueba con respuestas simuladas.
- Spec §1.7 · RF-28 (fila 92: tareas con candado en `tareas_corridas`, las diarias corren al arrancar) · RF-25 / RF-29 /
  RF-30 (avisos, catálogo y textos; destinatario `operadores` como `operador_pago_manual`, fila 115) · RF-15 / RF-41
  (resumen de la consola `GET plataforma/summary`, fila 136).
- **Respuestas:** `issue.md` §Respuestas (líneas 46-48):
  - RF-49 · P1: «se aceptan los textos de S7» → C9, C13, C14, C15, C17, C18.
  - RF-49 · P2: «se acepta S2: las 8 semanas más recientes, que pueden coincidir con los diarios» → C4.
  - RF-49 · P3: «correo a los operadores y aviso en el resumen de la consola (S1); no hace falta en la lista «Avisos»» →
    C6, C7, C18 y la línea del NO sobre «Avisos».
- Plan `capa_estructura_sass/06-plan-cierre-tandas.md` §5.E: «restaurar un respaldo en una base vacía» es un paso del
  responsable en la salida a producción (no de esta tarea).
- Código medido (FA-48, esta vuelta): no hay tarea ni archivo de respaldo (Grep «respald» en `capabase_core/src`: solo un
  comentario de `store/store.ts:3`, `plataforma/operadores.ts` y `client.ts`, ajenos a esta RF; `capabase_core/src/datos/`
  tiene solo `cobros-plataforma.ts` y `para-empresa.ts`).
  - `capabase_core/src/tareas/tareas.ts:22-34`: `NombreTarea` y `TAREAS` con 8 tareas; el motor conecta los cuerpos en
    `capabase_core/src/engine/capabase.ts`; el almacenamiento es `this.storage` (`LocalStorage` o `S3Storage` según
    `server.ts`), con `list()` que entrega `size` y `modifiedAt` (`storage/storage.ts`, `s3-storage.ts`).
  - `capabase_core/src/store/store.ts`: `Store` no sabe listar sus colecciones (Grep `colecciones`: 0); hay tres almacenes
    (`file-store.ts` `FileStore` y `MemoryStore`, `postgres-store.ts` `PostgresStore`, tabla única `capabase_entities` con
    columna `collection`).
  - `capabase_core/test/aislamiento.test.ts`: un `.collection(<variable>)` fuera de `capabase_core/src/datos/` es falla; la
    lectura y escritura de todas las colecciones tiene que vivir en `src/datos/`.
  - Rutas de empresa con ruta de archivo: `GET folder`, `GET jobs/:id/folder`, `POST jobs/:id/folder/import`
    (`api/handler.ts`), todas bajo `orgs/<orgId>/carpeta` y con `joinRel`, que responde 400 «Ruta no permitida» ante `..`.
  - Avisos: `Avisos.emitir` exige `orgId` y `periodo`, y la clave evento+empresa+destinatario+período evita repetir
    (`avisos/avisos.ts`); los eventos de operadores, `avisos/catalogo.ts` y `avisos/textos.ts`; enlace
    `enlaceApp("/plataforma")` (`cobro/contratar.ts`).
  - Consola: `plataforma/consola.ts` (`resumen`), tipo `ResumenPlataforma` en `types.ts`, pantalla
    `capa_estructura_sass/src/plataforma/resumen-plataforma.tsx`; `capa_estructura_sass/src/lib/formato.ts` tiene
    `formatoFechaHora` y no tiene `formatoTamano`.
  - Variables de arranque que el comando repite: `server.ts` (`CAPABASE_DATA_DIR`, `DATABASE_URL`, `STORAGE_S3_BUCKET`);
    `tsx` está en `capausuario_nicho_juridico/package.json`.
- RO-106 (los tres almacenes, mismo contrato: `colecciones()` se prueba en los tres) · RO-118 (no hay ruta nueva) · RO-99
  (pruebas que cuentan tareas, eventos o comparan el resumen entero, listadas en §4) · RO-86 (datos inventados).
- ADR-002 (todo en el núcleo; el nicho no cambia) · ADR-010 (nada destructivo sin una persona: la restauración la corre
  una persona) · `capabase_core/docs/PRIVACIDAD.md` §8 («El anexo debe fijar el plazo en que esos respaldos vencen»).
- Issue #64, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec»;
  «Única dependencia nueva permitida: el SDK oficial de Sentry» (aquí ninguna). Pedido: sin adjuntos.
- Skills: `reglas-proyecto` (prueba del núcleo en `capabase_core/test/`; §Mensajes; `src/engine/**` riesgo alto) ·
  `stack-app` (primitivas y colores del tema; 375 px).
- Specs hermanas: `01-spec-RF-48.md` (mismo bloque) deja a esta, en su NO, «La tarea `respaldo` y su aviso de 48 horas
  (→ #64 RF-49, bloque 6 · Spec §1.11)»: está en el SÍ de abajo. RF-48 tiene en su SÍ el aviso a Sentry de toda tarea que
  `Tareas` deja en `error` (`{ origen: "tarea", ruta: "tarea <nombre>" }`), también `respaldo`. `01-spec-INT-1.md` cita
  RF-49 · C1, C6, C9, C10 y S3 (C8, C18, C20 de INT-1). Grep `→ #64` en las demás specs: nada más para RF-49.

## 3. Alcance
**SÍ**
- Tarea `respaldo` (diaria) agregada a `TAREAS` de RF-28, después de `limpieza`: corre con su candado
  `respaldo:<AAAA-MM-DD>`, al arrancar con las diarias y en la revisión de cada hora (RF-49 «diaria, RF-28»).
- El cuerpo guarda **todas** las colecciones con registros en un solo archivo `respaldos/respaldo-<AAAA-MM-DD>.json.gz`
  del almacenamiento de archivos del motor (`AAAA-MM-DD` = día de America/Santiago de `ahora`): JSON
  `{ "version": 1, "creado": <ISO>, "colecciones": { "<nombre>": [registros…] } }` comprimido con gzip de `node:zlib`
  (sin dependencia nueva). Un segundo respaldo del mismo día reemplaza el archivo.
- `Store` suma `colecciones(): Promise<string[]>` (nombres con al menos un registro) en `MemoryStore`, `FileStore` y
  `PostgresStore`, con la misma respuesta en los tres (RO-106). Leer y escribir todas las colecciones vive en
  `capabase_core/src/datos/` (aislamiento).
- Retención tras cada respaldo: entre los archivos `respaldos/respaldo-AAAA-MM-DD.json.gz` se conservan los 14 más
  recientes y el más reciente de cada una de las 8 semanas (lunes a domingo, por la fecha del nombre) más recientes que
  tienen respaldo, que pueden coincidir con los 14 diarios (Respuesta RF-49 · P2); los demás de ese patrón se borran.
  Otro archivo de `respaldos/` no se toca.
- Detalle de la tarea en el resumen de `POST plataforma/tareas`: `{ archivo, bytes, borrados }`.
- Ninguna ruta de empresa entrega un respaldo: no hay ruta nueva y las rutas de carpeta siguen rechazando `..` con 400.
- Consola: `GET plataforma/summary` suma `respaldo: { ultimo: { archivo, fecha, bytes } | null, atrasado }` (`ultimo` =
  el de fecha de nombre más reciente; `fecha` = su `modifiedAt` del almacenamiento; `atrasado` = sin respaldo o
  `ahora − fecha` > 48 h). La pantalla Resumen muestra «Último respaldo» con fecha y hora, tamaño, y el aviso «Pasaron
  más de 48 horas sin un respaldo.» cuando `atrasado` (Respuestas RF-49 · P1 y P3).
- Aviso por correo a los operadores (Respuesta RF-49 · P3): si al terminar el cuerpo de `respaldo` (salga bien o mal) el
  estado es `atrasado`, se emite el evento nuevo `operador_respaldo_atrasado` (destinatarios `operadores`, solo correo, no
  apagable) una vez por día de Santiago; si el respaldo falló, la tarea sigue quedando `error` (y se reintenta en la hora
  siguiente, RF-28).
- Comando de restauración (`capabase_core/src/tareas/restaurar-respaldo.ts`): toma el nombre del archivo, arma la base y
  el almacenamiento con las mismas variables que `server.ts` (sin arrancar el motor), se niega si `colecciones()` no está
  vacío y, si está vacía, inserta cada registro del respaldo en su colección. Se corre con
  `pnpm --filter capausuario_nicho_juridico exec tsx ../capabase_core/src/tareas/restaurar-respaldo.ts <archivo>`,
  escrito en `capabase_core/README.md`.
- `capabase_core/docs/PRIVACIDAD.md`: §4 suma la fila «Respaldos de la base» (hasta 14 días los diarios y 8 semanas los
  semanales) y §8 deja de pedir que el anexo fije ese plazo para los respaldos del servicio.
- `capa_estructura_sass/01-diseno-construccion.md`: fila `respaldo` en la tabla de tareas (junto a `limpieza`).

**NO**
- Enviar a Sentry el error de la tarea `respaldo` (→ #64 RF-48, bloque 6 · Spec §1.11 RF-48: «los de las tareas
  programadas»; `01-spec-RF-48.md` lo tiene en su SÍ). Aquí solo `console.error`, como hoy en `tareas.ts`.
- Respaldar los archivos del almacenamiento (documentos, carpetas, facturas): RF-49 dice «todas las colecciones».
- Cifrar el respaldo, mandarlo fuera del almacenamiento del motor o borrarlo desde la consola.
- Una ruta nueva (descargar, listar o restaurar desde la consola o desde una empresa) o una fila nueva en `RUTAS`.
- Una colección nueva para registrar los respaldos: el estado se lee del listado de `respaldos/`.
- Que la restauración corra desde el motor, al arrancar, o sobre una base con datos (ni con una opción de «forzar»).
- Cambiar `package.json`, el lockfile, `railway.json`, `capausuario_nicho_*/` o la configuración del despliegue.
- Mostrar el aviso de respaldo en la lista «Avisos» de la consola (Respuesta RF-49 · P3: «no hace falta») o reintentarlo
  en la tarea horaria `avisos` (S4).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/tareas/respaldo.ts` | crear | cuerpo `respaldar`, retención, `estadoRespaldo` (último y `atrasado`), aviso del día, `restaurar` |
| `capabase_core/src/tareas/restaurar-respaldo.ts` | crear | comando: `main(argv, env)` con código de salida y textos; arma base y almacenamiento como `server.ts` |
| `capabase_core/src/datos/todas-las-colecciones.ts` | crear | volcar todas las colecciones y cargarlas en una base vacía (único lugar con `.collection(<variable>)`) |
| `capabase_core/src/tareas/tareas.ts` | modificar | `respaldo` en `NombreTarea` y en `TAREAS` (diaria, después de `limpieza`); comentario de la lista |
| `capabase_core/src/store/store.ts` | modificar | `colecciones(): Promise<string[]>` en `Store` |
| `capabase_core/src/store/file-store.ts` | modificar | `colecciones()` en `FileStore` y `MemoryStore` |
| `capabase_core/src/store/postgres-store.ts` | modificar | `colecciones()` con `select distinct collection` |
| `capabase_core/src/engine/capabase.ts` | modificar | cuerpo `respaldo` en `Tareas`; `Consola` recibe el estado del respaldo |
| `capabase_core/src/plataforma/consola.ts` | modificar | `resumen` suma `respaldo` |
| `capabase_core/src/types.ts` | modificar | `ResumenPlataforma.respaldo` y su tipo |
| `capabase_core/src/avisos/textos.ts` | modificar | texto de `operador_respaldo_atrasado` |
| `capabase_core/src/avisos/catalogo.ts` | modificar | entrada `operador_respaldo_atrasado` (operadores, solo correo, no apagable) |
| `capabase_core/README.md` | modificar | sección «Respaldo y restauración» con el comando |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | §4 fila «Respaldos de la base»; §8 línea de respaldos |
| `capa_estructura_sass/01-diseno-construccion.md` | modificar | fila `respaldo` en la tabla de tareas |
| `capabase_core/test/respaldo.test.ts` | crear | C1–C8, C11, C12 |
| `capabase_core/test/restaurar-respaldo.test.ts` | crear | C13–C15 |
| `capabase_core/test/store-colecciones.test.ts` | crear | C16 (tres almacenes) |
| `capabase_core/test/tareas.test.ts` | modificar | lista `LISTA` y conteos de 8 tareas / 7 diarias, mejor derivados de `TAREAS` (RO-99) |
| `capabase_core/test/tareas-hora.test.ts` | modificar | `NOMBRES` y el conteo de tareas, RO-99 |
| `capabase_core/test/planes.test.ts` | modificar | el `Store` de prueba suma `colecciones` (typecheck) |
| `capabase_core/test/consola.test.ts` | modificar | C10; el resumen se compara por campos, RO-99 |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | C9; listas de eventos y de solo correo con `operador_respaldo_atrasado`, RO-99 |
| `capabase_core/test/avisos-textos.test.ts` | modificar | lista de eventos y texto del evento nuevo, RO-99 |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | conteo del catálogo +1, RO-99 |
| `capa_estructura_sass/src/plataforma/resumen-plataforma.tsx` | modificar | fila «Último respaldo» y aviso de atraso |
| `capa_estructura_sass/src/lib/formato.ts` | modificar | `formatoTamano(bytes)` («512 B», «2,4 KB», «1,5 MB») |
| `capa_estructura_sass/src/plataforma/consola.test.tsx` | modificar | C17, C18 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos inventados (RO-86): empresa «Estudio Prueba» con `admin@prueba.test`; operadores
`op1@prueba.test` y `op2@prueba.test` activos y `op3@prueba.test` inactivo; correo doble (nunca red), `MemoryStore` y
`LocalStorage` en un directorio temporal salvo que el criterio diga otra cosa. «Santiago» = America/Santiago (UTC−3 en
diciembre).

- **C1** · Dado `TAREAS` de `capabase_core/src/tareas/tareas.ts` · Cuando se lee · Entonces
  `{ nombre: "respaldo", frecuencia: "diaria" }` aparece una sola vez, después de `limpieza`, y las 8 tareas de RF-28
  siguen en su orden; con `CAPABASE_CRON_SECRET` definido, `POST plataforma/tareas` con su Bearer en
  `2026-12-11T15:00:00Z` responde 200 con una entrada `tarea: "respaldo"`, `estado: "corrida"` y `detalle` con
  `archivo: "respaldo-2026-12-11.json.gz"`, `bytes` > 0 y `borrados` numérico; y `tareas_corridas` tiene el id
  `respaldo:2026-12-11`
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C1 · respaldo es una tarea diaria de RF-28»
- **C2** · Dado un motor con «Estudio Prueba», su admin y un trabajo, y reloj en `2026-12-11T15:00:00Z` · Cuando corre la
  tarea `respaldo` · Entonces existe `respaldos/respaldo-2026-12-11.json.gz` en el almacenamiento; `gunzipSync` + `JSON.parse`
  da `version: 1`, `creado` ISO y `colecciones` con una clave por cada nombre de `store.colecciones()`, y
  `colecciones.users` contiene el registro de `admin@prueba.test` igual al de `store.collection("users").get(<id>)`
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C2 · el archivo trae todas las colecciones comprimidas»
- **C3** · Dado C2 · Cuando la tarea vuelve a correr el mismo día de Santiago tras borrar su candado · Entonces sigue
  habiendo un solo archivo `respaldo-2026-12-11.json.gz` en `respaldos/` (reemplazado)
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C3 · un día, un archivo»
- **C4** · Dado `respaldos/` con un archivo `respaldo-<día>.json.gz` por cada día de `2026-10-01` a `2026-12-10` (71) y
  además `respaldos/notas.txt` · Cuando corre la tarea con reloj `2026-12-11T15:00:00Z` · Entonces en `respaldos/` quedan
  exactamente `notas.txt` y estos 19: `respaldo-2026-10-25`, `-11-01`, `-11-08`, `-11-15`, `-11-22` y del `-11-28` al
  `-12-11` (todos `.json.gz`), y `detalle.borrados` es 53 (los semanales de las semanas del 7, del 30-nov y del 23-nov
  coinciden con diarios: `-12-11`, `-12-06` y `-11-29`)
  · **Respuesta:** issue.md §Respuestas RF-49 · P2 («las 8 semanas más recientes, que pueden coincidir con los diarios»)
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C4 · retención de 14 diarios y 8 semanales»
- **C5** · Dado un respaldo guardado en `respaldos/respaldo-2026-12-11.json.gz` y la sesión de `admin@prueba.test` ·
  Cuando llama `GET folder?path=../../../respaldos` y `POST jobs/<su trabajo>/folder/import` con
  `{ "paths": ["../../../respaldos/respaldo-2026-12-11.json.gz"] }` · Entonces las dos responden 400 `{"error":"Ruta no
  permitida"}` y el trabajo no suma archivos; y el texto de `capabase_core/src/api/rutas.ts` no contiene «respald»
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C5 · ninguna ruta de empresa entrega un respaldo» (el texto
  de `rutas.ts`, con `fs.readFile` dentro de la prueba)
- **C6** · Dado `respaldos/respaldo-2026-12-09.json.gz` con fecha de modificación `2026-12-09T03:00:00Z`, un almacenamiento
  cuyo `put` rechaza toda ruta que empieza con `respaldos/` y reloj `2026-12-11T04:00:00Z` (49 h después) · Cuando corre la
  tarea `respaldo` · Entonces su entrada queda `estado: "error"`; el correo doble recibe exactamente 2 correos con asunto
  «Sin respaldo hace más de 48 horas», uno a `op1@prueba.test` y otro a `op2@prueba.test` (ninguno a `op3@prueba.test`), y
  su cuerpo contiene `/plataforma`
  · **Respuesta:** issue.md §Respuestas RF-49 · P3 («correo a los operadores»)
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C6 · 48 horas sin respaldo avisa a los operadores»
- **C7** · Dado C6 · Cuando la tarea vuelve a correr a las `2026-12-11T05:00:00Z` (sigue fallando) y otra vez a las
  `2026-12-12T05:00:00Z` · Entonces la de las 05:00 del día 11 no suma correos con ese asunto y la del día 12 suma 2 más
  (uno por operador activo)
  · **Respuesta:** issue.md §Respuestas RF-49 · P3 («correo a los operadores»)
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C7 · un aviso por día»
- **C8** · Dado el mismo almacenamiento que falla pero el último respaldo con fecha `2026-12-10T03:00:00Z` (25 h antes) ·
  Cuando corre la tarea a las `2026-12-11T04:00:00Z` · Entonces queda `estado: "error"` y el correo doble no recibe
  ningún correo con asunto «Sin respaldo hace más de 48 horas»; y con almacenamiento sano a la misma hora y el último de
  hace 49 h, la tarea queda `corrida` y tampoco hay ese correo
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C8 · sin atraso no hay aviso»
- **C9** · Dado el catálogo de avisos · Cuando se lee `operador_respaldo_atrasado` · Entonces es `{ destinatarios:
  "operadores", canales: ["correo"], apagable: false, asunto: "Sin respaldo hace más de 48 horas", cuerpo: "{producto}
  lleva más de 48 horas sin un respaldo nuevo. Último respaldo: {fecha}. Revisa la consola: {enlace}." }`
  · **Respuesta:** issue.md §Respuestas RF-49 · P1 («se aceptan los textos de S7») y P3 (solo correo)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «RF-49 · C9 · operador_respaldo_atrasado»
- **C10** · Dado un operador con sesión y un respaldo hecho por la tarea a las `2026-12-11T15:00:00Z` · Cuando llama
  `GET plataforma/summary` · Entonces responde 200 con `respaldo.ultimo.archivo === "respaldo-2026-12-11.json.gz"`,
  `respaldo.ultimo.bytes` igual al `size` de ese archivo en `storage.list("respaldos")`, `respaldo.ultimo.fecha` texto ISO y
  `respaldo.atrasado === false`; tras borrar todo `respaldos/`, la misma llamada trae `respaldo: { ultimo: null, atrasado:
  true }`; los demás campos del resumen siguen iguales
  · **Verifica:** `capabase_core/test/consola.test.ts` › «RF-49 · C10 · el resumen trae el último respaldo»
- **C11** · Dado `respaldos/respaldo-2026-12-09.json.gz` con fecha de modificación `2026-12-09T03:00:00Z` y ningún otro ·
  Cuando se calcula el estado a las `2026-12-11T03:00:01Z` y a las `2026-12-11T02:59:59Z` · Entonces el primero da
  `atrasado: true` y el segundo `atrasado: false`
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C11 · el límite de 48 horas»
- **C12** · Dado un respaldo hecho desde un `MemoryStore` A con 1 registro en `orgs`, 2 en `users` y 1 en `jobs`, y un
  `MemoryStore` B vacío · Cuando se llama `restaurar` sobre B con ese archivo · Entonces B tiene en `orgs`, `users` y `jobs`
  los mismos registros que A (`toEqual`, ordenados por id) y el resultado es `{ colecciones: 3, registros: 4 }`
  · **Verifica:** `capabase_core/test/respaldo.test.ts` › «C12 · restaurar sobre una base vacía»
- **C13** · Dado un directorio temporal como `CAPABASE_DATA_DIR`, sin `DATABASE_URL` ni `STORAGE_S3_BUCKET`, con
  `archivos/respaldos/respaldo-2026-12-11.json.gz` (de C12) y `db/` vacío · Cuando se llama
  `main(["respaldo-2026-12-11.json.gz"], env)` de `restaurar-respaldo.ts` · Entonces devuelve código 0, escribe en la salida
  «Restauramos 4 registros de 3 colecciones desde respaldos/respaldo-2026-12-11.json.gz.» y `db/users.json` trae los 2
  registros
  · **Respuesta:** issue.md §Respuestas RF-49 · P1 («se aceptan los textos de S7»)
  · **Verifica:** `capabase_core/test/restaurar-respaldo.test.ts` › «C13 · el comando restaura en una base vacía»
- **C14** · Dado C13 pero con `db/planes.json` que ya trae 1 registro · Cuando se llama `main` con el mismo archivo ·
  Entonces devuelve código 1, escribe en la salida de error «La base tiene datos: la restauración solo corre sobre una
  base vacía. No se cambió nada.» y `db/` sigue con solo `planes.json`, con su mismo contenido
  · **Respuesta:** issue.md §Respuestas RF-49 · P1 («se aceptan los textos de S7»)
  · **Verifica:** `capabase_core/test/restaurar-respaldo.test.ts` › «C14 · se niega si la base tiene datos»
- **C15** · Dado C13 · Cuando se llama `main([], env)` y `main(["respaldo-2020-01-01.json.gz"], env)` · Entonces las dos
  devuelven código 1; la primera escribe «Indica el archivo del respaldo, por ejemplo respaldo-2026-12-11.json.gz.» y la
  segunda «No encontramos el respaldo respaldos/respaldo-2020-01-01.json.gz.»; `db/` no cambia; y el texto de
  `capabase_core/README.md` contiene `restaurar-respaldo.ts`
  · **Respuesta:** issue.md §Respuestas RF-49 · P1 («se aceptan los textos de S7»)
  · **Verifica:** `capabase_core/test/restaurar-respaldo.test.ts` › «C15 · sin archivo o archivo inexistente»
- **C16** · Dado cada almacén (`MemoryStore`, `FileStore` en un directorio temporal y `PostgresStore` sobre PGlite) ·
  Cuando está vacío y cuando se insertan 1 registro en `orgs` y 2 en `users` · Entonces `colecciones()` devuelve `[]` y
  luego, ordenado, `["orgs", "users"]` en los tres; tras borrar el registro de `orgs`, devuelve `["users"]` en los tres
  · **Verifica:** `capabase_core/test/store-colecciones.test.ts` › «C16 · colecciones() igual en los tres almacenes»
- **C17** · Dado Resumen de la consola con `api.plataforma.summary` que resuelve el resumen de C27 (de `consola.test.tsx`)
  más `respaldo: { ultimo: { archivo: "respaldo-2026-12-11.json.gz", fecha: "2026-12-11T15:00:00.000Z", bytes: 1572864 },
  atrasado: false }` · Cuando se dibuja · Entonces se ven «Último respaldo», el texto de
  `formatoFechaHora("2026-12-11T15:00:00.000Z")` y «1,5 MB», y no se ve «Pasaron más de 48 horas sin un respaldo.»; con
  `bytes: 2457` se ve «2,4 KB»; con un resumen sin `respaldo` (el de C27) no se ve «Último respaldo»
  · **Respuesta:** issue.md §Respuestas RF-49 · P1 («se aceptan los textos de S7»)
  · **Verifica:** `capa_estructura_sass/src/plataforma/consola.test.tsx` › «RF-49 · C17 · último respaldo en el resumen»
- **C18** · Dado Resumen con `respaldo: { ultimo: null, atrasado: true }` · Cuando se dibuja · Entonces se ven «Último
  respaldo», «Sin respaldos» y «Pasaron más de 48 horas sin un respaldo.»; a 375 px la fila no tiene desborde horizontal
  (lo miran el revisor-ui y las fotos del PR)
  · **Respuesta:** issue.md §Respuestas RF-49 · P1 (textos de S7) y P3 («aviso en el resumen de la consola»)
  · **Verifica:** `capa_estructura_sass/src/plataforma/consola.test.tsx` › «RF-49 · C18 · sin respaldos y atrasado»

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe y **borra** archivos en `respaldos/` del almacenamiento real (bucket en dev y producción):
  un error en la retención borra respaldos buenos sin vuelta atrás (C4 lo fija con fechas concretas). La restauración
  escribe en la base: solo sobre una vacía (C14) y la corre una persona (ADR-010; plan §5.E). El aviso manda correos
  reales a los operadores si hay proveedor de correo (en pruebas, doble). No hay orquestador.
- **Riesgo de seguridad:** el respaldo trae todo lo de la base (hashes de contraseñas, secretos TOTP cifrados, sesiones):
  queda solo en el almacenamiento privado del motor y ninguna ruta lo entrega (C5). No va cifrado aparte (NO). Los
  secretos cifrados se leen tras restaurar solo con el mismo `SESSION_SECRET`. El comando no imprime variables de entorno.
- **Nivel esperado: alto** — `capabase_core/src/engine/capabase.ts` (`src/engine/**`, alto por la skill `reglas-proyecto`).
  Lo subiría más tocar `package.json` (prohibido en NO) o la configuración del despliegue. En la tanda, el bloque 6 suma
  además lo alto de RF-48 (`package.json`, lockfile, `next.config.ts`).
- **Archivos compartidos con otros bloques de la tanda:** `avisos/catalogo.ts`, `avisos/textos.ts` y sus pruebas (RF-51,
  RF-54 suman eventos), `tareas.ts` y `capabase.ts` (RF-48), `tareas.test.ts` (RF-56). Por eso los conteos de tareas y de
  eventos se derivan de `TAREAS` y del catálogo (RO-99), no se fijan a mano.
- **Volumen:** el respaldo se arma en memoria (una base de pocos clientes, ADR-048); si crece, es otra tarea.
- **Resueltos por las Respuestas** (ya no son supuestos; sus números no se reusan): S1 (aviso por correo a los operadores
  activos y en el resumen de la consola, no en «Avisos»: RF-49 · P3 → C6, C7, C18), S2 (semana lunes a domingo por la
  fecha del nombre; 8 semanas más recientes con respaldo, que pueden coincidir con los diarios: RF-49 · P2 → C4) y S7
  (textos del correo, de la consola y del comando: RF-49 · P1 → C9, C13–C15, C17, C18).
- **S3** · Sin ningún respaldo cuenta como atrasado (consola y aviso) · RF-49 «si pasan 48 horas sin uno».
- **S4** · El aviso pasa por `avisos.emitir` con un id de empresa fijo de plataforma (p. ej. `plataforma`) y período = día
  de Santiago, para no repetirse en el día (C7); por eso no aparece en «Avisos» de la consola ni se reintenta en la tarea
  horaria, que recorren las empresas (`avisos/avisos.ts`). Coincide con Respuesta RF-49 · P3.
- **S5** · La revisión de las 48 h corre al final del cuerpo de `respaldo`: si el respaldo falla, la tarea se reintenta
  cada hora (RF-28) y revisa en cada intento; con el proceso caído no hay aviso posible · RF-28 (reintento).
- **S6** · «Base vacía» = `colecciones()` vacío. La restauración se corre antes de arrancar el servicio sobre esa base:
  el arranque del motor siembra planes y operadores y la base deja de estar vacía · RF-49 «se niega si tiene datos».

## 7. Preguntas abiertas
Ninguna. P1, P2 y P3 de la vuelta anterior las resolvió `issue.md` §Respuestas RF-49 y están aplicadas en C4, C6, C7,
C9, C13–C15, C17 y C18.

## 8. Fuera de la Spec
- Respaldo de los archivos del almacenamiento (documentos y carpetas) y cifrado propio del respaldo.
- Restaurar desde la consola, descargar un respaldo o restaurar sobre una base con datos.
