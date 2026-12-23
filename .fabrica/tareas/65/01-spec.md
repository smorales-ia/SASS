# Spec · bloque 6/9 · lista, búsqueda y archivo (tarea 65)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-62 · C1». -->

- **Bloque:** 6/9 · **RF:** RF-62 · **Base:** no

---

<!-- 01-spec-RF-62.md -->
# Spec · tarea 65 · RF-62 · Encontrar una operación (bloque 6 «lista, búsqueda y archivo» de la tanda «Escritura»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 (tanda, `· solo RF-62`, bloque 6 de 9)
- **Rehecha con las Respuestas del issue** (`issue.md:19-31`, DF-047): ninguna es de RF-62 y ninguna cambia un criterio
  de esta spec; las que tocan su borde están en §2 («Respuestas»). Los números C1–C24 no cambian (los cita
  `01-spec-INT-1.md`).

## 1. Objetivo
Quien trabaja en el nicho jurídico (lector, editor o admin) encuentra una operación sin abrirla una por una: Inicio y la
lista de operaciones muestran identificador, comprador, mutuaria, proyecto y estado; la lista filtra por mutuaria,
proyecto, estado y fechas y busca por identificador, nombre, RUT, proyecto, mutuaria, rol o fojas. Un editor puede
archivar una operación para sacarla de la vista y recuperarla después. Dos operaciones del mismo comprador y proyecto
quedan en carpetas distintas y ningún archivo de la carpeta se pisa.

## 2. Contexto (fuentes)
- Spec §1.13 · **RF-62** (mapa: línea 192, sin ⚠). Sus cuatro partes: (a) Inicio y la lista muestran identificador,
  comprador, mutuaria, proyecto y estado; (b) filtros por mutuaria, proyecto, estado y fechas, y búsqueda por
  identificador, nombre, RUT, proyecto, mutuaria, rol o fojas; (c) archivar y recuperar; (d) dos operaciones del mismo
  comprador y proyecto usan carpetas distintas y nunca se pisan archivos.
- Spec §1.13 · RN-12 (pruebas solo con datos ficticios) · Spec §1.12 · RF-56 (el cupo cuenta operaciones: archivar no
  lo cambia).
- Spec §1.15 · RF-77 solo como límite: la carpeta `interna` es «la actual»; las carpetas del cliente (OneDrive, Google
  Drive) son de la tanda 5. Recepción `00-recepcion.md` §Dudas 4: «carpetas distintas» = la carpeta interna de la app.
- ADR-002 y ADR-045 (lo que sirve a cualquier nicho va al núcleo, sin términos del rubro; lo jurídico, en `lib/pack.ts` y
  las pantallas del nicho) · ADR-010 (lo que no se puede deshacer pide confirmación: archivar se deshace, no la pide).
- RO-118 (`docs/brain/reglas/capa-servidor.md`: rol antes de escribir; lo ajeno 404) · RO-99
  (`docs/brain/reglas/tests.md`: no se fijan conteos ni cuerpos enteros) · RO-86 (sin `idea_base/`).
- Issue #65, notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» ·
  «Los datos ya guardados siguen abriendo sin migración manual» · «Pantallas con los componentes existentes, a 375 px
  sin desborde» · «El nicho genérico sigue igual».
- **Respuestas** (`issue.md` §Respuestas). Ninguna pregunta era de RF-62; estas tocan su borde:
  - RF-61 · P1 (`issue.md:22`): «en esta tanda solo se mantienen; no se eligen en la operación». Bancos alzantes y
    Apoderados no entran a `job.selections`, así que no son filtros de la lista ni aparecen en `selectionTitles`: los
    filtros son solo «Mutuaria» y «Proyecto» (C3, C18; S2).
  - RF-64 · P2 (`issue.md:24`): comparar el segundo comprador entre documentos es de RF-64 (bloque 4); aquí el segundo
    comprador solo se busca y se muestra (S3, S4), como ya decía esta spec.
  - Las demás (RF-58, RF-65, RF-66, RF-21, RF-23 e INT-1) no tocan la lista, la búsqueda, el archivo ni la carpeta de
    entrega.
- Código medido (FA-48, 23-dic-2026, de nuevo al rehacer: sin cambios). La premisa es cierta salvo el filtro de fechas,
  que ya existe:
  - `capabase_core/src/engine/capabase.ts:989-1006` `summary` no trae identificador corto, mutuaria ni proyecto;
    `:1008-1024` `listJobs` busca solo en `j.name` y filtra por estado, plantilla y fechas de creación (`from`/`to`, ya
    hecho); `:1026-1037` `stats` cuenta todos los trabajos.
  - `capabase_core/src/api/handler.ts:545-558` `GET jobs` lee `q`, `status`, `template`, `from`, `to`, `page`,
    `pageSize`; `:561` `PATCH jobs/:id` pasa el cuerpo entero a `updateJob` (`capabase.ts:1097-1111`, rol editor,
    evento «editado»). No hay campo de archivo en `Job` (`capabase_core/src/types.ts:467-493`).
  - `capabase_core/src/client.ts:108-116` `JobListQuery` y `:188-192` `listJobs` serializan cada clave con `String(v)`.
  - Carpeta de entrega: `deliveryPath` del pack jurídico = `[mutuaria, proyecto, "Operaciones individuales",
    job.name]` (`capausuario_nicho_juridico/lib/pack.ts:471,484,505`), y `job.name` es el «Nombre del comprador»
    (`app/(app)/operaciones/nueva/page.tsx:136-139`). Dos operaciones del mismo comprador y proyecto comparten carpeta:
    `addFiles` copia cada insumo con su nombre y lo pisa (`capabase.ts:1174`), y la generación usa `(v{versión})` si el
    nombre existe, que también puede pisar (`capabase.ts:1674-1676`). `deleteJob` borra la carpeta interna del trabajo y
    no la de entrega (`capabase.ts:1113-1122`). La carpeta interna de cada trabajo (`orgs/<empresa>/trabajos/<id>`) ya
    es propia.
  - `storage.exists` responde verdadero para una carpeta con contenido en `LocalStorage` y `S3Storage`
    (`capabase_core/src/storage/storage.ts:70-77`, `s3-storage.ts:302-311`).
  - Pantallas: `app/(app)/operaciones/page.tsx:124-131` busca «por comprador», filtros Tipo, Estado, Desde y Hasta;
    `:231-237` columnas Comprador, Tipo, Estado, Creada, Actualizada, Por confirmar. `app/(app)/inicio/page.tsx:23` pide
    las 5 recientes y `:126-160` muestra nombre, fecha, plantilla y estado.
  - El «N° de operación» de la ODE es `operacion.numero` (`pack.ts:23`); las fojas son `cbr.<inscripción>.fojas`
    (`pack.ts:113-143`); el rol, `inmueble.rol` (`pack.ts:61`).
- Specs hermanas (leídas al rehacer):
  - `01-spec-RF-59.md` §3 NO: «Mostrar o buscar el segundo comprador en la lista, la búsqueda o Inicio (→ #65 RF-62 ·
    Spec §1.13; `01-spec-RF-62.md` §3 SÍ (b))»: lo recibe esta spec (§3 SÍ, S3 y S4); sus claves `comprador2.tiene`,
    `.nombre` y `.rut` son las de su C1.
  - `01-spec-RF-61.md` §2 y §3 NO: filtrar los proyectos por las mutuarias asociadas no lo pide la Spec en ninguna
    pantalla; ni RF-61 ni esta spec lo hacen (§3 NO), y no es alcance sin dueño. RF-61 guarda la unidad elegida en
    `Job.selectionRows`, no en `selections`: `selectionTitles` no la ve.
  - `01-spec-RF-66.md` §6: la creación en lote usa la misma creación y recibe el sufijo de carpeta de este bloque.
  - `01-spec-INT-1.md` une RF-62 · C1, C4, C5, C7, C8, C14, C15 y S6 en sus C4, C7, C8, C10 y C13.
  - Grep `→ #65` en `.fabrica/tareas/`: lo único dejado a RF-62 es lo de RF-59 (arriba).

## 3. Alcance
**SÍ**
- (a) `JobSummary` trae `code` (identificador corto: los 8 últimos caracteres del `id` en mayúsculas, S1),
  `selectionTitles` (título de cada ítem de mantenedor elegido, `{ <catálogo>: <título> }`, S2), `listValues` (valores
  de los campos que el pack nombra en `listFields`, S3) y `archivedAt` cuando la operación está archivada.
- (a) La lista muestra las columnas «Identificador», «Comprador», «Mutuaria», «Proyecto» y «Estado» (y en las tarjetas
  de 375 px, los mismos datos); Inicio muestra los mismos datos en cada operación reciente. Con segundo comprador, el
  comprador se muestra como «{comprador} y {segundo comprador}» (recibido de RF-59).
- (b) `GET jobs` filtra por el ítem elegido de cualquier mantenedor (`sel.<catálogo>=<itemId>`, se combinan con «y») y
  busca, además de en el nombre, en el identificador, el `id`, los títulos de los mantenedores elegidos y los campos que
  el pack nombra en `searchFields`, sin distinguir mayúsculas, tildes, puntos, guiones ni espacios (S4).
- (b) Pack jurídico: `searchFields` con N° de operación, nombre y RUT del comprador (y del segundo comprador), rol y las
  fojas de las cuatro inscripciones; `listFields` con los dos datos del segundo comprador (S3).
- (b) La lista agrega los filtros «Mutuaria» y «Proyecto» (con los ítems de cada mantenedor) y la búsqueda dice qué
  busca; los filtros de estado, tipo y fechas siguen como hoy.
- (c) `PATCH jobs/:id` con `{ "archived": true | false }` archiva o recupera (rol editor), con su evento en la historia;
  `GET jobs` deja fuera lo archivado salvo con `archived=1`, que muestra solo lo archivado; `GET stats` no cuenta lo
  archivado; el cupo del mes no cambia.
- (c) La lista agrega «Mostrar» («Activas» / «Archivadas»), el botón «Archivar» en las activas y «Recuperar» en las
  archivadas, solo para quien puede editar (Regla D).
- (d) Al crear una operación, o al cambiarle nombre o mantenedores, si su carpeta de entrega ya existe, la operación
  queda con `folderSuffix` = su `code` y su carpeta es «{carpeta} ({code})» (S5).
- (d) Ningún archivo de la carpeta de entrega se pisa: la copia de un insumo y el documento generado toman «{nombre}
  (2).{ext}», «(3)»… si el nombre ya existe (S6).
- SDK: `JobListQuery` con `selections` y `archived`; `updateJob` acepta `archived`. `CONTRATO-UI.md` y el README del
  núcleo lo documentan.

**NO**
- Exportar la lista a Excel: es RF-74 (Spec §1.14), fuera de esta tanda; el plan de cierre lo pone en la tanda 4
  (`capa_estructura_sass/06-plan-cierre-tandas.md:14`).
- Etapas de la operación, filtro por etapa y los grupos de Inicio «Vistos buenos pendientes» e «Informes por cerrar»: es
  RF-67 (Spec §1.14), tanda 4 (plan de cierre:14).
- Carpetas del cliente en OneDrive o Google Drive y su estructura: es RF-77 (Spec §1.15), tanda 5 (plan de cierre:15).
  Aquí solo la carpeta interna actual.
- Borrar la carpeta de entrega al eliminar una operación: es RF-75 (Spec §1.14), tanda 4.
- Mover o renombrar carpetas o archivos que ya existen: las operaciones guardadas conservan su carpeta (sin migración).
- Bloquear acciones en una operación archivada: archivar solo la saca de la lista, de Inicio y del resumen (S7).
- Cambiar la vista previa «Carpeta del comprador» de «Nueva operación» (`nueva/page.tsx:173-176`): la carpeta real con
  su sufijo se ve en la operación (`GET jobs/:id/folder`).
- Filtrar los proyectos por la mutuaria elegida (mutuarias asociadas de RF-61): la Spec §1.13 no lo pide en ninguna
  pantalla y `01-spec-RF-61.md` §3 NO tampoco lo hace.
- Filtrar o mostrar bancos alzantes o apoderados: no se eligen en la operación (Respuesta RF-61 · P1, `issue.md:22`).
- Mostrar o buscar por `comprador.nombre` leído en lugar del nombre que la persona escribió al crear (S3); el leído se
  busca, pero no reemplaza al mostrado.
- Ruta nueva, cambios en `capabase_core/src/api/rutas.ts`, en las pruebas de aislamiento o de solo lectura (no hay ruta
  nueva), en el nicho genérico o en `capa_estructura_sass/`; dependencias nuevas; refactor de las pantallas fuera de lo
  que nombra esta spec.
- Cambiar el orden (más reciente primero), el tamaño de página (15) o la eliminación de una operación.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `Job.archivedAt?`, `Job.folderSuffix?`; `JobSummary.code`, `.selectionTitles`, `.listValues`, `.archivedAt?`; `Pack.searchFields?`, `Pack.listFields?` |
| `capabase_core/src/engine/capabase.ts` | modificar | `summary`, `listJobs` (búsqueda, `selections`, `archived`), `stats` sin archivadas, `updateJob` con `archived`, sufijo de carpeta en `createJob`/`updateJob`/`deliveryFolder`/generación, nombre libre en `addFiles` y en la generación |
| `capabase_core/src/util/misc.ts` | modificar | `jobCode(id)` y el ayudante del nombre libre (si el constructor los pone aquí) |
| `capabase_core/src/api/handler.ts` | modificar | `GET jobs` lee `sel.<catálogo>` y `archived` |
| `capabase_core/src/client.ts` | modificar | `JobListQuery.selections` y `.archived`; `updateJob` acepta `archived` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | filas de `GET jobs` y `PATCH jobs/:id` |
| `capabase_core/README.md` | modificar | línea de `searchFields` y `listFields` del pack |
| `capabase_core/test/encontrar-operacion.test.ts` | crear | C1–C13 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `searchFields` y `listFields` |
| `capausuario_nicho_juridico/lib/lista-operaciones.ts` | crear | `filaOperacion`, `consultaOperaciones`, `accionArchivo` |
| `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` | crear | C14–C17 |
| `capausuario_nicho_juridico/app/(app)/operaciones/page.tsx` | modificar | columnas, filtros «Mutuaria», «Proyecto» y «Mostrar», búsqueda, archivar y recuperar |
| `capausuario_nicho_juridico/app/(app)/inicio/page.tsx` | modificar | identificador, comprador, mutuaria y proyecto en las recientes |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de las pruebas del núcleo** (todos inventados, RN-12; cada criterio arma los suyos): `Capabase` con
`MemoryStore`, `LocalStorage` en una carpeta temporal y `LocalGateway`; «Empresa Prueba» con su admin, un editor y un
lector; un pack de prueba con los mantenedores `entidades` y `proyectos` (`titleField: "nombre"`), los campos
`persona.nombre`, `persona.rut`, `bien.rol`, `registro.fojas` y `bien.direccion` (texto), `searchFields:
["persona.nombre", "persona.rut", "bien.rol", "registro.fojas"]`, `listFields: ["persona.nombre"]` y una plantilla fija
`t` (`review: "none"`, `renderBlocks`, `fileName` «Documento {nombre del trabajo}», `requires` de los dos mantenedores
y `deliveryPath` = `{entidad}/{proyecto}/{nombre del trabajo}`). Ítems: entidades «Entidad Uno» y «Entidad Dos»;
proyectos «Proyecto Norte» y «Proyecto Sur». Las peticiones van por `createHandlers(app)` con la cookie de la sesión.
«Escrito directo en el almacén» = el registro del trabajo actualizado en la colección `jobs` de la empresa, sin pasar por
el motor. Las respuestas se comparan por los campos que cada criterio nombra (RO-99).

**Del cambio** (todos citan Spec §1.13 RF-62):
- **C1** · Dado el trabajo J1 «Cliente Prueba» con «Entidad Uno» y «Proyecto Norte» y su campo `persona.nombre` «ANA
  PRUEBA SOTO» escrito directo en el almacén · Cuando el lector pide `GET jobs` · Entonces responde 200 y el ítem de J1
  trae `code` igual a `J1.id.slice(-8).toUpperCase()`, `selectionTitles` igual a `{ "entidades": "Entidad Uno",
  "proyectos": "Proyecto Norte" }`, `listValues` igual a `{ "persona.nombre": "ANA PRUEBA SOTO" }`, `name` «Cliente
  Prueba», `status` «borrador» y no trae `archivedAt`
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C1 · el resumen trae identificador, mantenedores y datos de la lista»
- **C2** · Dado J1 con `selectionSnapshots.entidades = { nombre: "Entidad Antigua" }` escrito directo en el almacén y J2
  «Otra Persona» con «Proyecto Sur», cuyo ítem se borró después con `DELETE catalogs/proyectos/:id`, sin
  `selectionSnapshots` ni campos · Cuando se pide `GET jobs` · Entonces J1 trae `selectionTitles.entidades` «Entidad
  Antigua», `selectionTitles` de J2 no tiene la clave `proyectos` y `listValues` de J2 es `{}`
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C2 · el título sale de la versión usada y falta si el ítem ya no existe»
- **C3** · Dado J1 (Entidad Uno, Proyecto Norte), J2 (Entidad Uno, Proyecto Sur) y J3 (Entidad Dos, Proyecto Norte) ·
  Cuando se pide `GET jobs?sel.entidades=<id de Entidad Uno>`, `GET jobs?sel.entidades=<Uno>&sel.proyectos=<Norte>`,
  `GET jobs?sel.proyectos=<Norte>&status=borrador` y `GET jobs?sel.entidades=item_inexistente` · Entonces los `id` de
  `items` son, en ese orden, {J1, J2} con `total` 2, {J1} con `total` 1, {J1, J3} con `total` 2, y `items` vacío con
  `total` 0
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C3 · filtra por el ítem de cada mantenedor»
- **C4** · Dado solo J1 «Cliente Prueba» (Entidad Uno, Proyecto Norte) con `persona.nombre` «ANA PRUEBA SOTO»,
  `persona.rut` «11.111.111-1», `bien.rol` «123-456», `registro.fojas` «456789» y `bien.direccion` «Calle Buscada 1»
  escritos directo en el almacén, y J2 «Otra Persona» (Entidad Dos, Proyecto Sur) sin campos · Cuando se pide
  `GET jobs?q=` con cada uno de: el `code` de J1 en minúsculas, el `id` de J1, `ana prueba`, `Ána Prueba`, `111111111`,
  `11.111.111-1`, `123456`, `123-456`, `456789`, `entidad uno`, `NORTE` y `cliente prueba` · Entonces cada respuesta
  trae `total` 1 y el único ítem es J1; y con `q=calle buscada` (campo fuera de `searchFields`) y con `q=zzz`, `total` 0
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C4 · busca por identificador, nombre, RUT, mantenedores, rol y fojas»
- **C5** · Dado J1 y J2 activos y el editor con sesión · Cuando el editor pide `PATCH jobs/<J1>` con
  `{ "archived": true }` · Entonces responde 200 con el `Job` y `archivedAt` como fecha ISO; su `audit` tiene un solo
  evento más que antes y es `{ action: "archivada", by: <correo del editor> }`; `GET jobs` trae solo J2 (`total` 1);
  `GET jobs?archived=1` trae solo J1 con `archivedAt`; `GET stats` da `total` 1; y `GET account` da el mismo
  `uso.trabajosMes` que antes de archivar (RF-56)
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C5 · archivar saca la operación de la lista y del resumen, no del cupo»
- **C6** · Dado J1 archivado como en C5 · Cuando el editor pide `PATCH jobs/<J1>` con `{ "archived": false }` y después
  repite el mismo cuerpo · Entonces la primera responde 200 con un `Job` sin `archivedAt`, un único evento nuevo
  `{ action: "recuperada", by: <correo del editor> }` y `GET jobs` vuelve a traer J1 (`total` 2); la segunda responde 200
  y `audit` queda con el mismo largo; y `{ "archived": true }` mandado dos veces deja después de la segunda el mismo
  `archivedAt` y el mismo largo de `audit` que después de la primera
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C6 · recuperar devuelve la operación y repetir no cambia nada»
- **C7** · Dado J1 activo de «Empresa Prueba» · Cuando el lector pide `PATCH jobs/<J1>` con `{ "archived": true }`; el
  editor de otra empresa «Empresa B» pide lo mismo; y el editor lo pide con la cuenta de «Empresa Prueba» suspendida ·
  Entonces responden, en ese orden, 403 `{ "error": "Tu rol no permite esta acción" }`, 404 `{ "error": "No encontramos
  este documento" }` y 402, y en los tres casos J1 queda sin `archivedAt` y con el mismo `audit`
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C7 · lector, empresa ajena y cuenta suspendida no archivan»
- **C8** · Dado J1 «Cliente Prueba» con Entidad Uno y Proyecto Norte · Cuando se crea J2 con el mismo nombre y los
  mismos ítems y J3 con el mismo nombre y Proyecto Sur, se leen sus carpetas, y después se borra J1 con
  `DELETE jobs/<J1>` y se crea J4 igual a J1 · Entonces `GET jobs/<id>/folder` da `folder` «Entidad Uno/Proyecto
  Norte/Cliente Prueba» para J1, «Entidad Uno/Proyecto Norte/Cliente Prueba ({code de J2})» para J2, «Entidad
  Uno/Proyecto Sur/Cliente Prueba» para J3 y «Entidad Uno/Proyecto Norte/Cliente Prueba ({code de J4})» para J4; J2 y J4
  traen `folderSuffix` igual a su `code`, y J1 y J3 no lo traen
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C8 · el mismo comprador y proyecto usan carpetas distintas»
- **C9** · Dado J1 sin sufijo en «Entidad Uno/Proyecto Norte/Cliente Prueba» y J5 «Otro Cliente» con Entidad Uno y
  Proyecto Norte · Cuando el editor pide `PATCH jobs/<J5>` con `{ "name": "Cliente Prueba" }` · Entonces J5 queda con
  `folderSuffix` igual a su `code` y su `GET jobs/<J5>/folder` da «Entidad Uno/Proyecto Norte/Cliente Prueba ({code de
  J5})»; y un `PATCH` de J1 con `{ "archived": true }` no le agrega `folderSuffix`
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C9 · cambiar el nombre hacia una carpeta ocupada también separa»
- **C10** · Dado J1 y J2 creados como en C8 (mismo nombre y mismos ítems, J2 con sufijo) · Cuando el editor sube por
  `POST jobs/:id/files`, uno por petición, `ficha.txt` con «texto uno» a J1, `ficha.txt` con «texto dos» a J2 y
  `ficha.txt` con «texto tres» a J1 · Entonces en el almacenamiento la carpeta de J1 tiene `ficha.txt` con «texto uno» y
  `ficha (2).txt` con «texto tres», la de J2 tiene `ficha.txt` con «texto dos», y las dos copias internas de J1
  (`GET jobs/<J1>/files/:archivo`) dan «texto uno» y «texto tres»
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C10 · subir un insumo con un nombre que ya está no pisa la carpeta»
- **C11** · Dado J6 y J7 «Cliente Legado» con Entidad Dos y Proyecto Sur, escritos directo en el almacén sin
  `folderSuffix` (como lo guardado antes de este cambio: comparten carpeta) · Cuando el editor sube `ficha.txt` con
  «texto seis» a J6 y luego `ficha.txt` con «texto siete» a J7 · Entonces `GET jobs/<J6>` y `GET jobs/<J7>` responden 200
  sin `folderSuffix`, y la carpeta «Entidad Dos/Proyecto Sur/Cliente Legado» tiene `ficha.txt` con «texto seis» y
  `ficha (2).txt` con «texto siete»
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C11 · lo guardado antes abre igual y tampoco se pisa»
- **C12** · Dado J6 de C11 (con su `ficha.txt`) y en su carpeta `Documento Cliente Legado.docx` y `Documento Cliente
  Legado (v1).docx` con los bytes «previo» · Cuando se procesa J6 hasta `generada` · Entonces
  `job.outputs[0].deliveredTo` termina en «Cliente Legado/Documento Cliente Legado (v1) (2).docx» y los dos archivos
  anteriores siguen con los bytes «previo»
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C12 · el documento generado no pisa uno anterior»
- **C13** · Dado `api` del SDK con `fetch` simulado que responde 200 · Cuando se llama
  `api.listJobs({ q: "ana", selections: { mutuarias: "cat_1", proyectos: "cat_2" }, archived: true })`,
  `api.listJobs({ archived: false })` y `api.updateJob("job_1", { archived: true })` · Entonces la primera URL contiene
  `/jobs?` con los parámetros `q=ana`, `sel.mutuarias=cat_1`, `sel.proyectos=cat_2` y `archived=1`, y no contiene
  `selections` ni `object`; la segunda no lleva `archived`; y la tercera es `PATCH` a una URL que termina en
  `/jobs/job_1` con cuerpo `{"archived":true}`
  · **Verifica:** `capabase_core/test/encontrar-operacion.test.ts` › «C13 · el SDK manda filtros, archivo y recuperación»
- **C14** · Dado el pack del nicho jurídico · Cuando se leen `pack.searchFields` y `pack.listFields` · Entonces
  `searchFields` trae `operacion.numero`, `comprador.nombre`, `comprador.rut`, `inmueble.rol`, `cbr.dominio.fojas`,
  `cbr.hipoteca.fojas`, `cbr.prohibicionAcreedor.fojas` y `cbr.prohibicionServiu.fojas`, y además `comprador2.nombre` y
  `comprador2.rut` si existen en `pack.fields` (RF-59, bloque 2); `listFields` es `["comprador2.tiene",
  "comprador2.nombre"]` si esas dos claves existen en `pack.fields`, o `[]`; y toda clave de las dos listas está en
  `pack.fields`
  · **Verifica:** `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` › «C14 · el pack dice dónde se busca y qué va a la lista»
- **C15** · Dado un `JobSummary` con `code` «AB12CD34», `name` «Cliente Prueba», `selectionTitles` `{ mutuarias:
  "Mutuaria Prueba", proyectos: "Proyecto Prueba" }` y `listValues` `{}` · Cuando se llama `filaOperacion` con él, con
  `listValues` `{ "comprador2.tiene": "true", "comprador2.nombre": "Pedro Prueba" }`, con `{ "comprador2.tiene":
  "false", "comprador2.nombre": "Pedro Prueba" }` y con `selectionTitles` `{}` · Entonces devuelve
  `{ identificador: "AB12CD34", comprador: "Cliente Prueba", mutuaria: "Mutuaria Prueba", proyecto: "Proyecto Prueba" }`;
  luego `comprador` «Cliente Prueba y Pedro Prueba»; luego «Cliente Prueba»; y con `{}`, `mutuaria` y `proyecto`
  «Sin dato»
  · **Verifica:** `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` › «C15 · la fila de una operación»
- **C16** · Dado los filtros de la pantalla · Cuando se llama `consultaOperaciones` con `{ q: "ana", status: "todos",
  template: "todas", mutuaria: "todas", proyecto: "todos", from: "", to: "", page: 1, ver: "activas" }` y con
  `{ q: "rol", status: "generada", template: "escritura", mutuaria: "cat_1", proyecto: "cat_2", from: "2026-01-01",
  to: "2026-01-31", page: 2, ver: "archivadas" }` · Entonces, comparado con `toEqual`, devuelve
  `{ q: "ana", page: 1, pageSize: 15 }` y `{ q: "rol", status: "generada", template: "escritura", from: "2026-01-01",
  to: "2026-01-31", page: 2, pageSize: 15, selections: { mutuarias: "cat_1", proyectos: "cat_2" }, archived: true }`
  · **Verifica:** `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` › «C16 · los filtros arman la consulta»
- **C17** · Dado un `JobSummary` de «Cliente Prueba» sin `archivedAt` y otro con `archivedAt` · Cuando se llama
  `accionArchivo` con cada uno · Entonces devuelve `{ archived: true, etiqueta: "Archivar", enCurso: "Archivando…",
  aria: "Archivar la operación de Cliente Prueba", aviso: "Archivaste la operación de Cliente Prueba." }` y
  `{ archived: false, etiqueta: "Recuperar", enCurso: "Recuperando…", aria: "Recuperar la operación de Cliente Prueba",
  aviso: "Recuperaste la operación de Cliente Prueba." }`, con «…» U+2026
  · **Verifica:** `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` › «C17 · los textos de archivar y recuperar»
- **C18** · Dado la lista de operaciones con datos · Cuando se abre · Entonces la tabla tiene los encabezados
  «Identificador», «Comprador», «Mutuaria», «Proyecto» y «Estado», cada fila y cada tarjeta móvil usan `filaOperacion`, la
  consulta sale de `consultaOperaciones`, la búsqueda se rotula «Buscar por identificador, nombre, RUT, proyecto,
  mutuaria, rol o fojas» y hay los filtros «Mutuaria» («Todas las mutuarias», con los ítems de
  `api.listCatalog("mutuarias")`), «Proyecto» («Todos los proyectos», con los de `api.listCatalog("proyectos")`) y
  «Mostrar» («Activas», «Archivadas»); no hay filtro de bancos alzantes ni de apoderados
  · **Respuesta:** issue.md §Respuestas RF-61 · P1 (solo la última parte: no se eligen en la operación)
  · **Verifica:** `rg -n -g '!.fabrica' 'Identificador|filaOperacion\(|consultaOperaciones\(|Buscar por identificador, nombre, RUT, proyecto, mutuaria, rol o fojas|Todas las mutuarias|Todos los proyectos|listCatalog\("mutuarias"\)|listCatalog\("proyectos"\)|Mostrar|Archivadas' 'capausuario_nicho_juridico/app/(app)/operaciones/page.tsx'`
  da al menos una línea por cada patrón, y `rg -n -g '!.fabrica' 'bancos-alzantes|apoderados' 'capausuario_nicho_juridico/app/(app)/operaciones/page.tsx'`
  no da ninguna (no se prueba con vitest: el nicho no tiene pruebas de componentes, solo de `lib/`)
- **C19** · Dado un editor en la lista · Cuando pulsa «Archivar» (o «Recuperar» en «Archivadas») · Entonces la pantalla
  llama `api.updateJob(<id>, { archived: <accionArchivo(j).archived> })`; mientras espera, ese botón queda deshabilitado
  con el texto `enCurso` («Archivando…» o «Recuperando…»); con éxito muestra `toast.success` con `aviso` y recarga la
  lista; con error muestra `toast.error(errorMessage(e))` y el botón vuelve a habilitarse con su `etiqueta`; un lector no
  ve el botón
  · **Verifica:** `rg -n -g '!.fabrica' 'accionArchivo\(|api\.updateJob\(|enCurso|archived' 'capausuario_nicho_juridico/app/(app)/operaciones/page.tsx'`
  da al menos una línea por cada patrón, y quien audita lee que el botón está dentro de un bloque condicionado a
  `canEdit` (por qué grep: como C18)
- **C20** · Dado la lista con la carga de los mantenedores fallida · Cuando se abre · Entonces los filtros «Mutuaria» y
  «Proyecto» quedan deshabilitados, se muestra «No pudimos cargar las mutuarias y los proyectos para filtrar.» con un
  botón «Reintentar» que vuelve a pedirlos, y la lista de operaciones se carga igual; y en «Archivadas» sin resultados ni
  búsqueda se muestra «No hay operaciones archivadas» con «Las operaciones que archives quedan aquí y puedes
  recuperarlas cuando quieras.»
  · **Verifica:** `rg -n -g '!.fabrica' 'No pudimos cargar las mutuarias y los proyectos para filtrar\.|Reintentar|No hay operaciones archivadas|Las operaciones que archives quedan aquí y puedes recuperarlas cuando quieras\.' 'capausuario_nicho_juridico/app/(app)/operaciones/page.tsx'`
  da al menos una línea por cada patrón (por qué grep: como C18)
- **C21** · Dado Inicio con operaciones recientes · Cuando se abre · Entonces cada operación reciente muestra
  `identificador`, `comprador`, `mutuaria` y `proyecto` de `filaOperacion` junto al `StatusBadge`, y la llamada a
  `api.listJobs` de Inicio no pasa `archived` (las archivadas no salen)
  · **Verifica:** `rg -n -g '!.fabrica' 'filaOperacion\(' 'capausuario_nicho_juridico/app/(app)/inicio/page.tsx'` da al menos una línea
  y `rg -n -g '!.fabrica' 'archived' 'capausuario_nicho_juridico/app/(app)/inicio/page.tsx'` no da ninguna (por qué grep: como C18)
- **C22** · Dado las dos pantallas del nicho que cambian · Cuando se revisan sus líneas agregadas · Entonces ninguna trae
  un ancho fijo en px ni una clase de color fuera del tema (skill `stack-app` §Móvil: a 375 px nada se desborda; bajo
  `md` siguen las tarjetas en lugar de la tabla)
  · **Verifica:** `git diff origin/dev...HEAD -- 'capausuario_nicho_juridico/app/(app)/operaciones/page.tsx' 'capausuario_nicho_juridico/app/(app)/inicio/page.tsx' ':(exclude).fabrica'`
  no trae líneas agregadas que calcen con `w-\[\d+px\]|min-w-\[\d+px\]|(bg|text|border)-(red|green|blue|yellow|gray|slate)-\d`
- **C23** · Dado el contrato de la interfaz · Cuando se buscan las rutas que cambian · Entonces
  `capabase_core/docs/CONTRATO-UI.md` trae una fila de `GET jobs` que nombra `sel.<catálogo>` y `archived`, y una de
  `PATCH jobs/:id` que nombra `archived`
  · **Verifica:** `rg -n -g '!.fabrica' 'GET jobs\?.*sel\..*archived' capabase_core/docs/CONTRATO-UI.md` da 1 línea y
  `rg -n -g '!.fabrica' 'PATCH.*archived' capabase_core/docs/CONTRATO-UI.md` da al menos 1
- **C24** · Dado el cambio terminado · Cuando corren, sin cambiarlas desde este bloque, las pruebas que ya fijan
  carpetas, listados y entregas · Entonces `pnpm --filter @capabase/core test test/core.test.ts test/s3-storage.test.ts
  test/aislamiento.test.ts test/para-empresa.test.ts` y `pnpm --filter capausuario_nicho_juridico exec vitest run
  tests/flujo-escritura.test.ts tests/informe-final.test.ts` terminan con código 0
  · **Verifica:** los dos comandos y su salida.

Camino de error: C7 (403, 404 y 402 con los textos del núcleo), C19 y C20 (aviso con `errorMessage` y «Reintentar»).
Regla D: C19 (botón deshabilitado con «Archivando…» o «Recuperando…» y vuelta a su etiqueta con error).

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base solo el registro del trabajo (`jobs`: `archivedAt`, `folderSuffix` y un evento
  en `audit`); archivar se deshace con recuperar. En el almacenamiento solo agrega archivos con un nombre libre; nunca
  borra, mueve ni renombra lo que ya está. No hay orquestador ni correo. Las pruebas usan `MemoryStore`, una carpeta
  temporal y datos inventados.
- **Riesgo de seguridad:** sin ruta nueva. `PATCH jobs/:id` ya exige cuenta activa, rol editor y responde 404 a lo ajeno
  (C7, RO-118). La búsqueda corre solo sobre los trabajos de la empresa de la sesión (`this.jobs(s.org.id)`), y
  `listValues` solo devuelve los campos que el pack nombra en `listFields` (en el nicho jurídico, ningún RUT).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts` y `capabase_core/src/api/handler.ts`
  (skill `reglas-proyecto` §Qué mira cada agente: `src/engine/**` y `src/api/**` son riesgo alto). La tanda completa pasa
  además el límite de líneas.
- **Carrera al crear:** si dos personas crean a la vez la misma operación, las dos pueden ver la carpeta libre y quedar
  sin sufijo; la regla del nombre libre (S6) evita igual que se pise un archivo.
- **Copia con otro nombre:** si un insumo se copia como «ficha (2).txt», `GET jobs/:id/folder` lo marca
  `alreadyAdded: false` (compara por nombre, `capabase.ts:1223`): la persona lo vería como no agregado. Queda igual.
- **Choque dentro de la tanda:** los bloques 1, 2, 3, 4 y 7 también cambian `capabase.ts`, `types.ts`, `client.ts`,
  `CONTRATO-UI.md`, `README.md` o `pack.ts`; los bloques van en serie y este parte de lo que dejen. C14 depende de RF-59
  solo si su bloque dejó los campos `comprador2.*`. RF-58 y RF-60 cambian `tests/flujo-escritura.test.ts` en sus
  bloques: C24 lo corre tal como lo dejaron, sin cambiarlo desde este bloque. La creación en lote de RF-66 (bloque 7) usa
  la misma creación y recibe el sufijo sin cambios (`01-spec-INT-1.md` C13 lo prueba).
- **S1 · Identificador:** la Spec no dice cuál es. Se usa un código corto que toda operación tiene sin migración: los 8
  últimos caracteres del `id` en mayúsculas (hexadecimales al azar en los `id` que genera `newId`,
  `capabase_core/src/util/misc.ts:3-7`). Es también el sufijo de la carpeta (S5), así la carpeta y la lista dicen lo
  mismo. El «N° de operación» de la ODE (`operacion.numero`) se busca, pero no reemplaza al identificador porque falta
  antes de leer.
- **S2 · Mutuaria y proyecto mostrados:** el título del ítem en la versión que usó la operación (`selectionSnapshots`) o,
  si no hay, el ítem actual; si el ítem ya no existe, «Sin dato» (texto que ya usa la revisión,
  `components/review/field-row.tsx`). Solo entran los mantenedores de `job.selections`: bancos alzantes y apoderados no
  se eligen en la operación (Respuesta RF-61 · P1) y la unidad de RF-61 va en `selectionRows`.
- **S3 · Comprador:** el nombre que la persona escribe al crear («Nombre del comprador», que también nombra la carpeta);
  con segundo comprador confirmado (`comprador2.tiene` «true» y nombre), «{comprador} y {segundo comprador}». El núcleo
  no conoce «comprador»: el pack nombra los campos de la lista en `listFields`.
- **S4 · Búsqueda:** coincide si el texto buscado, sin tildes, en minúsculas y sin puntos, guiones ni espacios, está
  dentro de alguno de: el nombre, el `code`, el `id`, el título de cada mantenedor elegido o el valor de un campo de
  `searchFields`, tratados igual. Así «111111111» encuentra «11.111.111-1» y «123456» encuentra el rol «123-456». Un
  texto que queda vacío al quitar eso no filtra. «Nombre» y «RUT» incluyen al segundo comprador (recibido de RF-59).
- **S5 · Carpetas distintas:** «carpeta» es la carpeta de entrega interna (recepción, Dudas 4). Si al crear, o al cambiar
  el nombre o los mantenedores, la carpeta calculada ya existe en el almacenamiento (de otra operación viva o de una
  borrada), la operación guarda `folderSuffix` = su `code` y su carpeta pasa a «{carpeta} ({code})». La primera conserva
  el nombre limpio; un sufijo ya puesto no se quita; lo guardado antes no cambia (sin migración). El núcleo agrega el
  sufijo, así sirve a cualquier nicho y a todas sus plantillas.
- **S6 · Nunca se pisa:** al copiar un insumo o entregar un documento, si el nombre ya existe en la carpeta se usa
  «{base} (2).{ext}», «(3)»… hasta uno libre; en la generación, primero la regla actual de `(v{versión})`
  (`capabase.ts:1674-1675`) y después esta.
- **S7 · Archivar:** solo la saca de la lista por omisión, de Inicio y de `GET stats`; se sigue abriendo por su dirección
  y todo funciona igual. No pide confirmación porque se deshace (ADR-010). Lo puede hacer quien edita, como cambiar el
  nombre. Sigue contando en el cupo del mes (RF-56). Un cuerpo con `archived` igual al estado actual no cambia nada.
- **S8 · Textos nuevos:** la Spec no trae literales de RF-62. Los de §5 siguen `reglas-proyecto` §Mensajes (tuteo, qué
  pasó y qué hacer, sin exclamaciones). Se reutilizan los del núcleo: «Tu rol no permite esta acción», «No encontramos
  este documento», «Reintentar» de `ErrorState` y «No hay resultados con estos filtros» de la lista actual.

## 7. Preguntas abiertas
- Ninguna. Lo que la Spec no dice va como supuesto (S1–S8), como pide el issue («no dejes preguntas de producto salvo que
  cambien el alcance»), y las Respuestas del issue no corrigieron ninguno. `smorales-ia` los corrige en la revisión si
  hace falta; el más visible es S1 (qué se muestra como identificador).

## 8. Fuera de la Spec
- Mostrar el «N° de operación» de la ODE como columna propia: RF-62 no lo pide (S1).
- Avisar en «Nueva operación» que la carpeta llevará sufijo: RF-62 no lo pide; la carpeta real se ve en la operación.
