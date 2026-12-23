# Spec · bloque 7/9 · crear desde insumos y en lote (tarea 65)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-66 · C1». -->

- **Bloque:** 7/9 · **RF:** RF-66 · **Base:** no

---

<!-- 01-spec-RF-66.md -->
# Spec · tarea 65 · RF-66 · Crear desde insumos y en lote (bloque 7 de la tanda «Escritura»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 · **Bloque:** 7 «crear desde insumos y en lote»
- **Rehecha con las Respuestas del issue** (`issue.md:19-31`, DF-047): aplica «RF-66 · P1» (`issue.md:27`) y «RF-66 · P2»
  (`issue.md:28`). Las demás respuestas no tocan este bloque; «RF-61 · P1» (`issue.md:22`) confirma que la operación no
  elige bancos ni apoderados, así que los `requires` de `escritura` siguen siendo mutuaria y proyecto.

## 1. Objetivo
Quien crea operaciones en el nicho jurídico (rol editor o admin) puede soltar la ODE en «Nueva operación» y la app le
propone el comprador, la mutuaria y el proyecto, que la persona confirma o corrige antes de crear. En una pantalla de lote
suelta los archivos de varios compradores, la app los agrupa por el RUT del comprador, muestra los grupos y lo que no pudo
asociar, y tras la confirmación crea hasta 30 operaciones con sus archivos. Así se ahorra la carga a mano sin que la app
adivine: lo que no se reconoce con certeza queda vacío o a la vista.

## 2. Contexto (fuentes)
- Spec §1.13 · **RF-66** (leída por el mapa: línea 196, sin ⚠; el mapa la enlaza con §1.15 porque RF-78, carpeta vigilada,
  reutiliza su asociación). Sus partes: (a) crear soltando la ODE: mutuaria, proyecto y comprador se proponen y la persona
  confirma; (b) en lote se sueltan archivos de varios compradores y la app los agrupa por RUT; (c) muestra los grupos y crea
  hasta 30 operaciones tras la confirmación; (d) lo que no se pudo asociar queda a la vista, sin adivinar.
- Spec §1.13 · RN-12 (solo muestras ficticias en el repo y en las pruebas) · RN-10 y RN-11 no cambian aquí.
- ADR-002 y ADR-045 (lo genérico va al núcleo sin términos del rubro; lo jurídico en `lib/pack.ts` y en las pantallas del
  nicho) · ADR-010 (nada se inventa; lo irreversible pide confirmación) · ADR-009 (la IA solo lee).
- RO-110 (cuerpo acotado antes de leerlo) y RO-118 (fila en `RUTAS`, caso de aislamiento, rol antes de escribir) en
  `docs/brain/reglas/capa-servidor.md` · RO-86 (sin `idea_base/`; usar `muestras/`).
- Issue #65, notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» ·
  «Lo genérico va en el núcleo sin términos del rubro (ADR-045)» · «El nicho genérico sigue igual» · «Pantallas con los
  componentes existentes, a 375 px sin desborde» · solo `muestras/` y datos ficticios.
- **Respuestas** (`issue.md` §Respuestas):
  - RF-66 · P1 (`issue.md:27`): «no. Solo el lector local, sin IA antes de crear la operación.» → C4 y §3 NO.
  - RF-66 · P2 (`issue.md:28`): «sí, los textos quedan así.» → los textos nuevos de C6, C15–C17 y C20–C22.
- Skills de proyecto: `reglas-proyecto` (§Mensajes, §Regla D), `stack-app` (tablas → tarjetas a 375 px, etiqueta en cada
  campo, teclado).
- Código medido (FA-48, 23-dic-2026; ningún bloque de la tanda está construido, `estado.json` en fase specs). **RF-66 no
  está hecho**: Grep `proposeFromFile|intake|agruparLote|operaciones/lote` fuera de `.fabrica/` no da resultados.
  - `capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx`: formulario con «Nombre del comprador» (`:136`),
    un `Select` por cada `requires` (`:143-159`), `api.createJob` (`:76`), error con `errorMessage` de `@/lib/format`
    junto al formulario (`:80`), aviso de solo lectura (`:92`), el botón «Crear y entregar insumos» (`:221`) y su estado
    «Creando la operación…» (`:217`), que sigue en vuelo hasta cambiar de pantalla. Ninguna lectura de archivos antes de
    crear.
  - `capabase_core/src/engine/capabase.ts`: `createJob` (editor, cuenta activa, cupo, `requires`); `addFiles` (formato y
    tamaño; motivo «Este formato no está soportado. Usa PDF, Word, Excel, imágenes o texto.»); `packInfo` (sin `intake`);
    `readAll` (`:1286-1328`) solo usa la IA si `this.gateway.configured`; `LlmGateway` = `{ provider, configured, chat }`
    (`capabase_core/src/ai/gateway.ts:36-40`).
  - `capabase_core/src/ai/heuristic.ts` `findField` (lector local por rótulos; dos lecturas fuertes distintas bajan la
    confianza) · `capabase_core/src/readers/index.ts` `readDocument` (local; imágenes y PDF escaneados con
    `needsVision`) · `capabase_core/src/util/chile.ts` `cleanRut`, `isValidRut`, `formatRut`.
  - `capabase_core/src/api/handler.ts:563-574`: `POST jobs/:id/files` lee el formulario con `formularioConTope` (campo
    `files`) y responde 400 «No llegó ningún archivo» sin archivos.
  - `capabase_core/src/client.ts:193` `createJob`, `:198-201` `uploadFiles` (resuelve `{ job, rejected }`), `:260`
    `listCatalog`.
  - `capabase_core/test/solo-lectura.test.ts:179-217` arma las mutaciones de `jobs`, `catalogs`, `templates` y `team` y
    afirma su cuenta (hoy 24); `capabase_core/test/aislamiento.test.ts` descubre los casos de
    `test/aislamiento/casos-*.ts`.
  - La ODE de muestra (`capausuario_nicho_juridico/scripts/generar-muestras.mjs:31-85`) trae «Nombre» y «RUT» del
    comprador y no trae mutuaria ni proyecto.
  - El nicho no tiene entorno DOM de pruebas (solo `lib/*.test.ts` y `tests/*.test.ts`): la lógica de pantalla va a
    `lib/lote.ts` con prueba y las páginas se miden con grep, como en las specs hermanas.
- Specs hermanas leídas: `01-spec-RF-61.md` (rehecha: selector «Unidad» y `selectionRows` en `nueva/page.tsx`; proyectos
  con `vendedorRut` de tipo `rut`), `01-spec-RF-58.md`, `01-spec-RF-62.md` (sufijo de carpeta por operación),
  `01-spec-RF-63.md` (rechazo en `POST jobs/:id/files`), `01-spec-RF-64.md` y `01-spec-INT-1.md` (cita de esta spec C2,
  C4, C6–C8, C10, C13–C15, C18, C21, C22, C24, S2 y S3; avisa que el `ODE` de C10 calzaba con «code» o «node»: corregido
  aquí). Grep `→ #65` en las specs de las tareas: nada se deja a este bloque.

## 3. Alcance
**SÍ**
- Núcleo, genérico: una plantilla puede declarar `intake: { titleField, groupField }` (clave del campo que da el nombre de
  la operación y del que agrupa). `packInfo` lo expone.
- Ruta nueva `POST templates/:id/intake` (multipart, un archivo `file`, rol editor, cuenta activa): lee el archivo **solo
  con el lector local** (sin llamar al `gateway` de IA, aunque esté configurado) y responde una propuesta
  `IntakeProposal = { fileName, group, title, selections, unmatched? }` **sin escribir nada** (ni base, ni almacenamiento,
  ni bitácora).
  - `group`: el RUT leído con los rótulos de `groupField`, válido y escrito como `formatRut`; `null` si no se pudo leer el
    archivo con el lector local (`unmatched: "unreadable"`), si no trae ese RUT válido (`"missing"`) o si trae dos
    distintos (`"ambiguous"`).
  - `title`: el valor leído con los rótulos de `titleField`, o `null`.
  - `selections`: por cada mantenedor de `requires`, el id del único ítem de la empresa cuyo campo título o alguno de sus
    campos de tipo `rut` aparece en el texto; con ninguno o con varios, el mantenedor no va.
- SDK `api.proposeFromFile(templateId, file)`, la fila en `capabase_core/docs/CONTRATO-UI.md`, la fila en `RUTAS`, su
  caso de aislamiento y su línea en la prueba de solo lectura.
- Nicho jurídico, `lib/pack.ts`: la plantilla `escritura` declara `intake: { titleField: "comprador.nombre", groupField:
  "comprador.rut" }`.
- «Nueva operación», con una plantilla que tiene `intake`: zona «Crear desde la ODE» (soltar o elegir el archivo); al leer
  propone el nombre del comprador, la mutuaria y el proyecto en los campos actuales, dice qué no encontró y la persona
  confirma con «Crear y entregar insumos»; al crear se sube esa ODE a la operación nueva. Enlace «Crear varias en lote».
  El selector «Unidad» y `selectionRows` de RF-61 se conservan.
- Pantalla nueva `/operaciones/lote`: soltar o elegir varios archivos; leerlos uno por uno; mostrar los grupos por RUT (en
  tarjetas, con nombre editable, mutuaria y proyecto elegibles con la propuesta puesta y sus archivos) y «Sin asociar» con
  el motivo de cada archivo; «Crear N operaciones» solo con 1 a 30 grupos completos; crear una a una con sus archivos y
  mostrar el resultado, también si se detiene a mitad de camino.
- `capausuario_nicho_juridico/lib/lote.ts`: agrupar, textos, reglas del botón, aplicar la propuesta y crear el lote con el
  SDK inyectado, con su prueba.

**NO**
- Lectura con IA en la propuesta, también con la IA configurada: una ODE escaneada o una imagen quedan «Sin asociar» o sin
  propuesta y se cargan a mano (Respuesta `issue.md:27`, RF-66 · P1).
- Ruta de creación en lote en el servidor, o guardar archivos antes de crear: se crean con `POST jobs` y
  `POST jobs/:id/files`, que ya existen (S6).
- Quitar un archivo o un grupo del lote antes de crear, o deshacer un lote creado (borrar una operación ya existe).
- Elegir la unidad del proyecto en el lote (→ #65 RF-61 · Spec §1.13; `01-spec-RF-61.md` §3 SÍ «selector Unidad» en
  Nueva operación): en el lote sus datos se leen de los insumos (S7). En «Nueva operación» el selector «Unidad» sigue igual.
- Rechazar un archivo dañado o con clave (→ #65 RF-63 · Spec §1.13; `01-spec-RF-63.md` §3 SÍ): al subirlos a la operación
  nueva rige lo que `POST jobs/:id/files` haga, y lo rechazado se muestra (C19).
- Lista, búsqueda, archivo y carpetas distintas por operación (→ #65 RF-62 · Spec §1.13; `01-spec-RF-62.md` §3 SÍ).
- Carpeta vigilada que crea operaciones sola (RF-78, Spec §1.15): otra RF, no pedida en esta tanda (`issue.md:14`).
- Elegir bancos alzantes o apoderados al crear (Respuesta `issue.md:22`, RF-61 · P1).
- Tocar el nicho genérico, `capa_estructura_sass/`, `package.json` de ninguna carpeta o agregar una dependencia.
- Refactor de «Nueva operación» o de `createJob`/`addFiles` más allá de lo que piden los criterios.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `OutputTemplate.intake?`; tipo `IntakeProposal`; `intake` en `PackInfo.templates` |
| `capabase_core/src/ingreso/propuesta.ts` | crear | función pura que arma la propuesta desde el texto leído, los campos y los ítems de los mantenedores |
| `capabase_core/src/engine/capabase.ts` | modificar | `proposeFromFile(s, templateId, file)` (cuenta activa, editor, lectura local sin `gateway`, sin escribir); `packInfo` expone `intake` |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("POST", "templates/:id/intake")` |
| `capabase_core/src/api/handler.ts` | modificar | caso de la ruta con `formularioConTope` |
| `capabase_core/src/client.ts` | modificar | `proposeFromFile(templateId, file)` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | fila de la ruta nueva |
| `capabase_core/test/ingreso.test.ts` | crear | C1–C6, C8 a C10 |
| `capabase_core/test/aislamiento/casos-ingreso.ts` | crear | caso `propio` de la ruta nueva (C8) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | la ruta nueva en `peticiones` y la cuenta sube en 1 (C7) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `intake` en la plantilla `escritura` |
| `capausuario_nicho_juridico/lib/lote.ts` | crear | `agruparLote`, `grupoListo`, `puedeCrearLote`, `LIMITE_LOTE`, textos, `aplicarPropuesta`, `pendientesPropuesta`, `crearLote` |
| `capausuario_nicho_juridico/lib/lote.test.ts` | crear | C15–C20 |
| `capausuario_nicho_juridico/tests/crear-desde-insumos.test.ts` | crear | C12–C14 |
| `capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx` | modificar | zona «Crear desde la ODE», propuesta en los campos, subida de la ODE al crear, enlace al lote |
| `capausuario_nicho_juridico/app/(app)/operaciones/lote/page.tsx` | crear | pantalla del lote |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de las pruebas del núcleo (C1–C10, inventados):** `MemoryStore`, `LocalStorage` en una carpeta temporal,
`LocalGateway`. Pack de prueba sin términos de un rubro: campos `cliente.nombre` (text, aliases `["Nombre"]`) y
`cliente.rut` (rut, aliases `["RUT"]`); mantenedores `emisores` (título `nombre`; campos `nombre` text, `rut` rut) con
«Emisor Uno» (`rut` 76.543.210-3) y «Emisor Dos» (`rut` 96.555.555-2), y `lugares` (título `nombre`) con «Lugar Uno» y
«Lugar Dos»; plantilla `doc` con `requires` de los dos mantenedores (rótulos «Emisor» y «Lugar») e `intake: { titleField:
"cliente.nombre", groupField: "cliente.rut" }`; plantilla `informe` sin `intake`. Empresa «Empresa Prueba» con su admin,
un editor y un lector. Las rutas se llaman por el handler con cookie y `Origin`, con el archivo en el campo `file`.

*Núcleo: la propuesta*
- **C1** · Dado la sesión del editor · Cuando hace `POST templates/doc/intake` con `orden.txt` =
  `Nombre: Persona Prueba Uno\nRUT: 12.345.678-5\nEmisor: EMISOR UNO\nLugar: lugar dos` · Entonces responde 200 con
  `{ fileName: "orden.txt", group: "12.345.678-5", title: "Persona Prueba Uno", selections: { emisores: <id Emisor Uno>,
  lugares: <id Lugar Dos> } }` y sin la clave `unmatched`
  · **Verifica:** `capabase_core/test/ingreso.test.ts` › «C1 · propone nombre, RUT y los ítems que aparecen en el texto»
- **C2** · Dado lo de C1 · Cuando sube `orden2.txt` = `Nombre: Persona Prueba Dos\nRUT: 12345678-5\nEmisor 96555555-2` ·
  Entonces `group` es «12.345.678-5» (el RUT se escribe con puntos y guion), `title` «Persona Prueba Dos» y `selections`
  es `{ emisores: <id Emisor Dos> }` (reconocido por su RUT; `lugares` no va)
  · **Verifica:** `capabase_core/test/ingreso.test.ts` › «C2 · el ítem se reconoce por su RUT y el RUT se normaliza»
- **C3** · Dado lo de C1 · Cuando sube `orden3.txt` = `Nombre: Persona Prueba Tres\nRUT: 22.222.222-2\nLugar Uno y Lugar
  Dos` · Entonces `selections` es `{}`: `lugares` no va porque calzan dos ítems y `emisores` no va porque no calza ninguno
  · **Verifica:** `capabase_core/test/ingreso.test.ts` › «C3 · con ninguno o con varios ítems no se propone nada»
- **C4** · Dado lo de C1, con la app armada con un `gateway` simulado `{ provider: "prueba", configured: true, chat }`
  (`chat` = `vi.fn()` que resolvería `"{}"`) · Cuando el editor sube, uno por petición: (a) `sin-rut.txt` = `Nombre:
  Persona Prueba Cuatro`; (b) `rut-malo.txt` = `RUT: 11.111.111-2`; (c) `dos-rut.txt` = `RUT: 11.111.111-1\nRUT:
  22.222.222-2`; (d) `falso.pdf` con el texto `<html>inventado</html>`; (e) `foto.png` con 10 bytes cualesquiera ·
  Entonces las cinco responden 200 con `group: null` y `selections: {}`, y `unmatched` es, en ese orden, `"missing"`,
  `"missing"`, `"ambiguous"`, `"unreadable"` y `"unreadable"`; en (a) `title` es «Persona Prueba Cuatro»; y `chat` tiene
  0 llamadas tras las cinco (la imagen y el PDF sin texto no se leen con IA aunque esté configurada)
  · **Respuesta:** issue.md §Respuestas RF-66 · P1 («Solo el lector local, sin IA antes de crear la operación.»)
  · **Verifica:** `capabase_core/test/ingreso.test.ts` › «C4 · lo que no se puede asociar sale con su motivo, sin adivinar ni usar la IA»
- **C5** · Dado la empresa sin operaciones · Cuando el editor hace las llamadas de C1–C4 · Entonces la colección `jobs`
  de la empresa sigue con 0 registros, el listado recursivo de la carpeta temporal del almacenamiento es igual al de antes
  de las llamadas y `app.audit(s)` trae los mismos eventos que antes
  · **Verifica:** `capabase_core/test/ingreso.test.ts` › «C5 · proponer no escribe nada»
- **C6** · Dado la empresa de C1 · Cuando (a) el lector sube `orden.txt`; (b) el editor manda el formulario sin `file`;
  (c) sube `datos.zip`; (d) llama `POST templates/otra/intake`; (e) llama `POST templates/informe/intake` con `orden.txt`;
  (f) manda una petición con `content-length` mayor que `maxFileBytes` más el sobre · Entonces responden, en ese orden,
  403 `{ "error": "Tu rol no permite esta acción" }`, 400 `{ "error": "No llegó ningún archivo" }`, 400 `{ "error": "Este
  formato no está soportado. Usa PDF, Word, Excel, imágenes o texto." }`, 404 `{ "error": "La plantilla no existe" }`,
  400 `{ "error": "Esta plantilla no admite crear desde un documento." }` y 413; y `jobs` sigue con 0 registros
  · **Respuesta:** issue.md §Respuestas RF-66 · P2 («sí, los textos quedan así»: el texto de (e))
  · **Verifica:** `capabase_core/test/ingreso.test.ts` › «C6 · rol, archivo, formato, plantilla y tope»
- **C7** · Dado una empresa en solo lectura (la de `solo-lectura.test.ts`) · Cuando corre la prueba de solo lectura ·
  Entonces `peticiones` trae `"POST templates/:id/intake"` con un formulario `file` = `orden.txt`, esa ruta responde 402
  con el mismo cuerpo que las demás mutaciones, y la cuenta de rutas de la prueba es 1 más que la que dejaron los bloques
  1 a 6 de esta tanda
  · **Verifica:** `pnpm --filter @capabase/core test solo-lectura` termina sin fallas, con «C1 · cuenta suspendida: toda
  mutación de trabajos, mantenedores, plantillas y equipo responde 402» en verde
- **C8** · Dado las empresas A y B con el mismo pack y en A un ítem «Emisor Exclusivo A» que no existe en B · Cuando el
  editor de B sube `orden.txt` = `Nombre: Persona Prueba\nRUT: 12.345.678-5\nEmisor: Emisor Exclusivo A` · Entonces
  `selections` es `{}` (nunca un id de A); y `RUTAS` trae `{ metodo: "POST", patron: "templates/:id/intake", sesion: true }`
  con su caso `propio` en `capabase_core/test/aislamiento/casos-ingreso.ts`
  · **Verifica:** `capabase_core/test/ingreso.test.ts` › «C8 · la propuesta solo usa ítems de la propia empresa» y
  `pnpm --filter @capabase/core test aislamiento` termina sin fallas
- **C9** · Dado el pack de prueba · Cuando se pide `GET pack`; y con `fetch` simulado se llama
  `api.proposeFromFile("doc", archivo)` · Entonces la plantilla `doc` trae `intake: { titleField: "cliente.nombre",
  groupField: "cliente.rut" }` e `informe` no trae `intake`; y `fetch` recibe una sola llamada a una URL que termina en
  `/templates/doc/intake`, con método `POST` y un `FormData` cuyo campo `file` es ese archivo, y la promesa resuelve la
  propuesta
  · **Verifica:** `capabase_core/test/ingreso.test.ts` › «C9 · packInfo y SDK»
- **C10** · Dado `capabase_core/src/ingreso/propuesta.ts` · Cuando la prueba lee su fuente y busca
  `/mutuari|proyecto|comprador|escritura|notar[ií]a|\bode\b/i` · Entonces no hay coincidencias (ADR-045; `\bode\b` y
  `notar[ií]a` para no calzar con «code», «node» ni «anotar»)
  · **Verifica:** `capabase_core/test/ingreso.test.ts` › «C10 · sin términos del rubro en lo común»
- **C11** · Dado el contrato de la interfaz · Cuando se busca la ruta nueva · Entonces `capabase_core/docs/CONTRATO-UI.md`
  trae una fila con `POST templates/:id/intake`, `proposeFromFile`, el rol `editor` e `IntakeProposal`
  · **Verifica:** `rg -n -g '!.fabrica' 'POST templates/:id/intake.*proposeFromFile.*editor.*IntakeProposal' capabase_core/docs/CONTRATO-UI.md`
  da 1 línea (hoy 0)

*Nicho jurídico: el pack y la ODE de muestra* (app con el pack del nicho, `MemoryStore`, `LocalStorage` temporal,
`LocalGateway`, empresa recién registrada con las semillas «Administradora de Mutuos Ejemplo S.A.» y «Condominio Los
Aromos Etapa 1»)
- **C12** · Dado `capausuario_nicho_juridico/lib/pack.ts` · Cuando se importa `pack` · Entonces la plantilla `escritura`
  trae `intake: { titleField: "comprador.nombre", groupField: "comprador.rut" }` e `informe-final` e
  `informe-final-cierre` no traen `intake`
  · **Verifica:** `capausuario_nicho_juridico/tests/crear-desde-insumos.test.ts` › «C12 · la escritura se puede crear desde la ODE»
- **C13** · Dado `muestras/Operación de ejemplo/ODE ejemplo - Rojas Muñoz.xlsx` · Cuando el admin llama
  `app.proposeFromFile(s, "escritura", { name, data })` con ese archivo · Entonces la propuesta trae `group`
  «15.678.234-3», `title` «CAMILA ANDREA ROJAS MUÑOZ» y `selections` `{}` (la ODE de muestra no nombra mutuaria ni
  proyecto: no se propone ninguno)
  · **Verifica:** `capausuario_nicho_juridico/tests/crear-desde-insumos.test.ts` › «C13 · la ODE de muestra propone el comprador y nada que no traiga»
- **C14** · Dado una ODE ficticia armada en la prueba con `exceljs` (filas `Nombre | Persona Prueba`, `RUT | 12.345.678-5`,
  `Mutuaria | Administradora de Mutuos Ejemplo S.A.`, `Proyecto | Condominio Los Aromos Etapa 1`) · Cuando se llama
  `app.proposeFromFile` como en C13 · Entonces `selections` es `{ mutuarias: <id de la semilla>, proyectos: <id de la
  semilla> }`, `title` «Persona Prueba» y `group` «12.345.678-5»
  · **Verifica:** `capausuario_nicho_juridico/tests/crear-desde-insumos.test.ts` › «C14 · mutuaria y proyecto que la ODE nombra se proponen»

*Nicho jurídico: `lib/lote.ts`* (puro; sin DOM; `requires` = los de la plantilla `escritura` del pack)
- **C15** · Dado cinco lecturas en este orden: `ode-a.xlsx` (`group` «11.111.111-1», `title` «Persona Prueba Uno»,
  `selections` `{ mutuarias: "m1", proyectos: "p1" }`), `hoja-b.pdf` («22.222.222-2», «Persona Prueba Dos»,
  `{ mutuarias: "m1" }`), `resolucion-a.pdf` («11.111.111-1», `title` null, `{ mutuarias: "m2" }`), `foto.jpg` (`group`
  null, `unmatched` `"unreadable"`) y `raro.docx` (error «Este formato no está soportado. Usa PDF, Word, Excel, imágenes o
  texto.») · Cuando se llama `agruparLote(lecturas)` · Entonces `grupos` es `[{ rut: "11.111.111-1", nombre: "Persona
  Prueba Uno", selections: { proyectos: "p1" }, archivos: ["ode-a.xlsx", "resolucion-a.pdf"] }, { rut: "22.222.222-2",
  nombre: "Persona Prueba Dos", selections: { mutuarias: "m1" }, archivos: ["hoja-b.pdf"] }]` (la mutuaria del primero no
  va porque sus archivos no coinciden) y `sinAsociar` es `[{ archivo: "foto.jpg", motivo: "No pudimos leer este archivo." },
  { archivo: "raro.docx", motivo: "Este formato no está soportado. Usa PDF, Word, Excel, imágenes o texto." }]`
  · **Respuesta:** issue.md §Respuestas RF-66 · P2 (texto del motivo «No pudimos leer este archivo.»)
  · **Verifica:** `capausuario_nicho_juridico/lib/lote.test.ts` › «C15 · agrupa por RUT y deja a la vista lo que no asocia»
- **C16** · Dado `LIMITE_LOTE` · Cuando se llaman `grupoListo` y `puedeCrearLote` · Entonces `LIMITE_LOTE` es 30;
  `grupoListo` es `false` con `nombre` «A» o sin `mutuarias` o sin `proyectos`, y `true` con nombre de 2 o más letras y las
  dos elecciones; `puedeCrearLote` es `false` con 0 grupos, con 31 grupos listos o con algún grupo no listo, y `true` con 1
  y con 30 grupos listos; y `textoExcesoLote(31)` es «Puedes crear hasta 30 operaciones por lote y este trae 31
  compradores. Empieza de nuevo con menos archivos.»
  · **Respuesta:** issue.md §Respuestas RF-66 · P2 («sí, los textos quedan así»)
  · **Verifica:** `capausuario_nicho_juridico/lib/lote.test.ts` › «C16 · hasta 30 grupos completos»
- **C17** · Dado los textos del lote · Cuando se llaman · Entonces `textoMotivo("unreadable")` es «No pudimos leer este
  archivo.», `textoMotivo("missing")` «No encontramos el RUT del comprador.», `textoMotivo("ambiguous")` «Trae más de un
  RUT de comprador y no sabemos a cuál corresponde.»; `textoBotonCrear(1)` «Crear 1 operación» y `textoBotonCrear(3)`
  «Crear 3 operaciones»; `textoLeyendo(2, 5)` «Leyendo 2 de 5 archivos…»; `textoResultadoLote(3, 3)` «Se crearon 3
  operaciones.», `textoResultadoLote(1, 1)` «Se creó 1 operación.», `textoResultadoLote(2, 5)` «Se crearon 2 de 5
  operaciones.», `textoResultadoLote(1, 5)` «Se creó 1 de 5 operaciones.» y `textoResultadoLote(0, 5)` «No se creó ninguna
  operación.»
  · **Respuesta:** issue.md §Respuestas RF-66 · P2 («sí, los textos quedan así»)
  · **Verifica:** `capausuario_nicho_juridico/lib/lote.test.ts` › «C17 · textos del lote»
- **C18** · Dado dos grupos listos de C15 (con `mutuarias` y `proyectos` elegidos), sus `File` por nombre y un `api`
  simulado cuyo `createJob` resuelve `{ id: "job_1" }` y `{ id: "job_2" }` y cuyo `uploadFiles` resuelve
  `{ rejected: [] }` · Cuando se llama `crearLote({ templateId: "escritura", grupos, archivos, api })` · Entonces las
  llamadas son, en este orden, `createJob({ templateId: "escritura", name: "Persona Prueba Uno", selections })`,
  `uploadFiles("job_1", [ode-a.xlsx])`, `uploadFiles("job_1", [resolucion-a.pdf])`, `createJob(<grupo 2>)` y
  `uploadFiles("job_2", [hoja-b.pdf])` (un archivo por llamada), y el resultado es `{ creadas: [{ rut: "11.111.111-1",
  jobId: "job_1", noSubidos: [] }, { rut: "22.222.222-2", jobId: "job_2", noSubidos: [] }], error: null }`
  · **Verifica:** `capausuario_nicho_juridico/lib/lote.test.ts` › «C18 · crea una a una y sube cada archivo a su operación»
- **C19** · Dado lo de C18 · Cuando (a) el segundo `createJob` rechaza con `new ApiError(402, "Llegaste al límite de 10
  operaciones de tu plan este mes. Puedes cambiar de plan o esperar al próximo mes.")`; (b) `uploadFiles` de
  `resolucion-a.pdf` resuelve `{ rejected: [{ name: "resolucion-a.pdf", reason: "Motivo de prueba" }] }`; (c) `uploadFiles`
  de `ode-a.xlsx` rechaza con `new ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de
  nuevo.")` · Entonces (a) `creadas` trae solo `job_1`, `error` es ese texto de límite y no hay ninguna llamada para el
  grupo 2 después del rechazo; (b) `creadas` trae los dos grupos, el primero con `noSubidos` `[{ archivo:
  "resolucion-a.pdf", motivo: "Motivo de prueba" }]`, y `error` es `null`; (c) `creadas` trae solo `job_1` con `noSubidos`
  `[{ archivo: "ode-a.xlsx", motivo: <texto de conexión> }, { archivo: "resolucion-a.pdf", motivo: <texto de conexión> }]`,
  `error` es el texto de conexión y `createJob` se llamó una sola vez
  · **Verifica:** `capausuario_nicho_juridico/lib/lote.test.ts` › «C19 · se detiene en el primer error y dice qué quedó sin subir»
- **C20** · Dado la propuesta `{ fileName: "ODE prueba.xlsx", group: "12.345.678-5", title: "Persona Prueba",
  selections: { mutuarias: "m1", proyectos: "p9" } }` y mantenedores cargados con `mutuarias` = [m1] y `proyectos` = [p1]
  · Cuando se llaman `aplicarPropuesta(propuesta, requires, catalogos)`, `pendientesPropuesta(propuesta, requires,
  catalogos)` y `textoPendientesPropuesta` · Entonces `aplicarPropuesta` da `{ name: "Persona Prueba", selections: {
  mutuarias: "m1" } }` (un id que no está en la lista cargada no se usa); `pendientesPropuesta` da `["Proyecto"]` y, con
  `title` null y `selections` `{}`, `["Nombre del comprador", "Mutuaria", "Proyecto"]`; `textoPendientesPropuesta` da
  «Completa a mano lo que no encontramos en la ODE: Proyecto.», «Completa a mano lo que no encontramos en la ODE: Nombre del
  comprador, Mutuaria y Proyecto.» y `null` con la lista vacía
  · **Respuesta:** issue.md §Respuestas RF-66 · P2 («sí, los textos quedan así»)
  · **Verifica:** `capausuario_nicho_juridico/lib/lote.test.ts` › «C20 · la propuesta de la ODE en el formulario»

*Pantallas* (grep: el nicho no tiene entorno DOM de pruebas; la lógica está en C15–C20)
- **C21** · Dado «Nueva operación» con sesión de editor y la plantilla `escritura` elegida · Cuando suelta o elige la ODE
  en la zona «Crear desde la ODE» · Entonces la página llama `api.proposeFromFile`; mientras lee, la zona queda
  deshabilitada con «Leyendo la ODE…»; con éxito pone `aplicarPropuesta` en «Nombre del comprador» y en los selectores y
  muestra `textoPendientesPropuesta` si hay pendientes; con error rehabilita la zona y muestra `errorMessage(e)` junto a
  ella; la zona tiene un campo de archivo con etiqueta «Suelta aquí la ODE o elígela» (teclado); el botón sigue diciendo
  «Crear y entregar insumos»; al crear, tras `api.createJob`, sube la ODE con `api.uploadFiles` y, si esa subida falla,
  avisa «La operación se creó, pero la ODE no se subió. Súbela en Insumos.» y pasa igual a Insumos; hay un enlace «Crear
  varias en lote» a `/operaciones/lote`; y el selector «Unidad» de RF-61 sigue (`rowChoices(` y `selectionRows`)
  · **Respuesta:** issue.md §Respuestas RF-66 · P2 («sí, los textos quedan así»)
  · **Verifica:** `rg -n -g '!.fabrica' 'api\.proposeFromFile\(|Crear desde la ODE|Leyendo la ODE…|aplicarPropuesta\(|textoPendientesPropuesta\(|Suelta aquí la ODE o elígela|Crear y entregar insumos|api\.uploadFiles\(|La operación se creó, pero la ODE no se subió\. Súbela en Insumos\.|/operaciones/lote|Crear varias en lote|intake|rowChoices\(|selectionRows' 'capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx'`
  da al menos una línea por cada patrón (hoy solo «Crear y entregar insumos», en `:221`; `rowChoices(` y `selectionRows`
  los deja el bloque 1; los demás, este bloque)
- **C22** · Dado `/operaciones/lote` con sesión de editor · Cuando suelta o elige varios archivos · Entonces la página los
  lee uno por uno con `api.proposeFromFile`, muestra `textoLeyendo` mientras lee, agrupa con `agruparLote` y muestra cada
  grupo con su RUT, su nombre editable, los selectores de mutuaria y proyecto con la propuesta puesta y sus archivos, y la
  sección «Sin asociar» con el texto «Estos archivos no se suben a ninguna operación. Agrégalos a mano en los insumos de la
  que corresponda.» y el motivo de cada uno; el botón dice `textoBotonCrear`, se habilita solo con `puedeCrearLote` y, con
  más de 30 grupos, se muestra `textoExcesoLote`; al pulsarlo llama `crearLote` y queda deshabilitado con «Creando
  operaciones…»; con todo creado avisa `textoResultadoLote` y pasa a `/operaciones`; con `error` muestra
  `textoResultadoLote` y el error junto al botón, marca «Creada» cada grupo creado y vuelve a habilitar el botón para los
  que faltan; «Empezar de nuevo» vacía el lote; un lector ve «Tu rol es de solo lectura: puedes ver las operaciones, pero no
  crear nuevas. Pide a la persona administradora que cambie tu rol.» y ninguna zona para soltar archivos
  · **Respuesta:** issue.md §Respuestas RF-66 · P2 («sí, los textos quedan así»)
  · **Verifica:** `rg -n -g '!.fabrica' 'api\.proposeFromFile\(|textoLeyendo\(|agruparLote\(|Sin asociar|Estos archivos no se suben a ninguna operación|textoBotonCrear\(|puedeCrearLote\(|textoExcesoLote\(|crearLote\(|Creando operaciones…|textoResultadoLote\(|Creada|Empezar de nuevo|Tu rol es de solo lectura|"/operaciones"' 'capausuario_nicho_juridico/app/(app)/operaciones/lote/page.tsx'`
  da al menos una línea por cada patrón
- **C23** · Dado las dos pantallas · Cuando se revisan · Entonces `lote/page.tsx` no usa `<Table` (los grupos van en
  tarjetas apiladas para 375 px) ni llama otro método de `api.` que `proposeFromFile`, `listCatalog`, `createJob` y
  `uploadFiles`; y ninguna línea agregada en las dos trae un ancho fijo en px ni una clase de color fuera del tema
  · **Verifica:** `rg -c -g '!.fabrica' '<Table' 'capausuario_nicho_juridico/app/(app)/operaciones/lote/page.tsx'` no
  imprime nada (0 coincidencias; sale con código 1);
  `rg -o -g '!.fabrica' 'api\.[a-zA-Z]+' 'capausuario_nicho_juridico/app/(app)/operaciones/lote/page.tsx'` no da otros
  nombres que esos cuatro; y `git diff origin/dev...HEAD -- 'capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx' 'capausuario_nicho_juridico/app/(app)/operaciones/lote/page.tsx' ':(exclude).fabrica'`
  no trae líneas agregadas que calcen con `w-\[\d+px\]|min-w-\[\d+px\]|(bg|text|border)-(red|green|blue|yellow|gray|slate)-\d`
- **C24** · Dado la rama · Cuando se corre `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'`
  · Entonces la salida está vacía (el nicho genérico sigue igual; sus plantillas no declaran `intake`)
  · **Verifica:** ese comando

Camino de error: C4, C6 y C19 (mensajes literales del núcleo o de las Respuestas); en pantalla, `errorMessage` junto a la
zona o al botón (C21, C22). Regla D: «Leyendo la ODE…», «Leyendo {k} de {n} archivos…» y «Creando operaciones…» con el
control deshabilitado; «Creando la operación…» de «Nueva operación» sigue en vuelo hasta cambiar de pantalla, como hoy.

## 6. Riesgos y supuestos
- **Riesgo de datos:** la ruta nueva no escribe nada (C5) ni llama a un proveedor de IA (C4). Crear desde la ODE o en lote
  escribe con las rutas que ya existen: operaciones nuevas (`jobs`, con su evento «creado»), archivos en el almacenamiento
  y en la carpeta de entrega, hasta 30 por lote. Se pueden borrar una por una (borrar operación ya existe); un lote no se
  deshace de una vez. Sin orquestador ni correo. Las pruebas usan solo `muestras/` y datos inventados (RN-12).
- **Riesgo de seguridad:** ruta nueva con sesión: cuenta activa (402), rol editor (403), tope de un archivo antes de leer
  (RO-110, `formularioConTope`) y propuestas solo con ítems de la propia empresa (C8, RO-118). El archivo se lee con los
  mismos lectores locales que ya usa la lectura de una operación, sin enviarlo a un proveedor; la respuesta trae solo
  nombre, RUT e ids, no el texto.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/handler.ts`, `capabase_core/src/api/rutas.ts` y
  `capabase_core/src/engine/capabase.ts` (skill `reglas-proyecto`: `src/engine/**` y `src/api/**` afectan a todos los
  nichos). La tanda completa pasa además el límite de líneas.
- **Mismos archivos que otros bloques:** `nueva/page.tsx` (RF-61, bloque 1: selector «Unidad» y `selectionRows`),
  `types.ts`, `capabase.ts`, `client.ts`, `CONTRATO-UI.md`, `solo-lectura.test.ts` (bloques 1, 3 y 4) y `lib/pack.ts`.
  Los bloques van en serie: este parte de lo que dejaron los anteriores y solo agrega lo suyo; la cuenta de C7 sube en 1
  sobre la de ellos.
- **Carpetas:** el nombre de la operación da nombre a su carpeta de entrega (`deliveryPath` de `escritura`); que dos
  operaciones del mismo comprador y proyecto no compartan carpeta es RF-62 (bloque 6), que va antes que este.
- **Respuesta RF-66 · P1** (`issue.md:27`; antes S1): la propuesta usa solo el lector local (`readDocument` + `findField`)
  y nunca el `gateway`, aunque la IA esté configurada; una ODE escaneada o una imagen quedan sin propuesta o «Sin asociar»
  y se cargan a mano (C4).
- **Respuesta RF-66 · P2** (`issue.md:28`; antes S8): los textos nuevos de C6 («Esta plantilla no admite crear desde un
  documento.»), C15–C17, C20, C21 y C22 quedan así. Se reutilizan «Tu rol no permite esta acción», «No llegó ningún
  archivo», «La plantilla no existe», el motivo de formato de `addFiles`, el aviso de solo lectura de «Nueva operación» y
  los canónicos del SDK.
- Los supuestos conservan su número (S2–S7, S9) porque `01-spec-INT-1.md` los cita; S1 y S8 pasaron a las Respuestas.
- **S2 · Proponer mutuaria y proyecto:** se propone el único ítem de la empresa cuyo campo título o alguno de sus campos de
  tipo `rut` aparece en el texto (sin distinguir mayúsculas, tildes ni espacios repetidos; un RUT por su forma limpia). Con
  ninguno o con varios, no se propone y la persona elige. Fuente: RF-66 «sin adivinar»; issue #65 «supuesto más simple»
  (`issue.md:16`).
- **S3 · Agrupar por RUT:** el RUT es el del comprador, leído con los rótulos de `comprador.rut`; un archivo sin ese RUT
  válido, con dos distintos o ilegible queda «Sin asociar» y no se sube a ninguna operación. Una ODE con dos compradores
  que repite el rótulo «RUT» queda «ambiguous» y se crea desde «Nueva operación». Fuente: RF-66 («agrupa por RUT», «sin
  adivinar»).
- **S4 · Nombre de la operación:** el nombre del comprador leído (en un grupo, el del primer archivo, en el orden en que se
  soltaron, que lo trae); se puede corregir antes de crear, como hoy. Mutuaria y proyecto de un grupo: los que proponen
  todos sus archivos que proponen uno; si no coinciden, ninguno. Fuente: RF-66 «la persona confirma», «sin adivinar».
- **S5 · «Hasta 30»:** 30 grupos por lote; con más, no se crea ninguno y se pide empezar con menos archivos (C16). Fuente:
  RF-66 «crea hasta 30 operaciones».
- **S6 · Crear el lote:** desde la pantalla, una operación a la vez con `POST jobs` y un archivo por petición con
  `POST jobs/:id/files` (el tope de #63 RF-22); al primer error se detiene y muestra lo creado y lo que no se subió; lo
  creado queda. La confirmación es el clic en «Crear N operaciones» o en «Crear y entregar insumos»: crear se puede deshacer
  borrando la operación, por eso no pide un diálogo extra (ADR-010 pide confirmación para lo irreversible). Fuente: RF-66
  «tras la confirmación»; ADR-010.
- **S7 · Plantilla y unidad del lote:** el lote usa la primera plantilla visible con `intake` (hoy `escritura`) y no elige
  unidad: los datos de la unidad se leen de los insumos (`readIfMissing` de `01-spec-RF-61.md`). Fuente: issue #65
  «supuesto más simple» (`issue.md:16`).
- **S9 · La ODE de «Nueva operación»** se sube a la operación nueva justo después de crearla; si la subida falla, la
  operación queda creada, se avisa y se pasa a Insumos (C21). Fuente: RF-66 «crear una operación soltando la ODE».

## 7. Preguntas abiertas
- Ninguna. P1 y P2 las contestó `<responsable>` en el issue (`issue.md:27-28`) y están aplicadas en C4, C6, C15–C17 y
  C20–C22.

## 8. Fuera de la Spec
- Avisar que un comprador del lote ya tiene otra operación en la empresa: RF-66 no lo pide.
- Quitar archivos o grupos del lote antes de crear y deshacer un lote completo.
