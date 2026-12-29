# Spec · tarea 93 · Escritura: no cortar textos largos ni generar sin una persona de la operación

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #93 · **Rehecha** con el
  agregado del 29-dic-2026 del issue (`issue.md:45-49`, texto corto), que manda sobre la spec anterior.

## 1. Objetivo
Dos arreglos del núcleo que usa la escritura del nicho jurídico. (a) Ningún dato de texto se corta en silencio: un
`longtext` acepta hasta 30.000 caracteres (hoy se corta a 4.000) y un `text` sigue con un máximo de 300 (hoy se corta a
300). Lo que escribe una persona y se pasa recibe un 400 que nombra el campo, el largo y el máximo, sin perder lo escrito;
lo leído de un documento que se pasa queda entero y por confirmar, con su aviso. (b) Si la operación tiene una persona
que el pack declara que no puede faltar (fiador, segundo comprador, mandatario) y la matriz que se va a usar no trae su
etiqueta de nombre, la revisión lo avisa, aprobar se rechaza y la generación no crea ningún documento. Lo usan quien
revisa y aprueba (editor) y quien mantiene los mantenedores; el nicho genérico no cambia.

## 2. Contexto (fuentes)
- Spec §1.13 (leída por el mapa): **RN-10** (la escritura sale solo de la matriz vigente que corresponde), **RF-58**
  (matrices; al subir se informan las etiquetas que faltan; el texto «No hay una matriz vigente para …»), **RF-59**
  (segundo comprador: la plantilla lo considera), **RF-60** (fiador y mandatario «con su texto en la escritura»),
  **RF-61** (mantenedores: el proyecto guarda sus antecedentes y sus unidades, de donde salen el texto largo del caso y
  las columnas de texto de una lista). ⚠ del mapa: RF-58 figura «retirada»; es el falso positivo ya documentado en
  `.fabrica/tareas/65/01-spec-RF-58.md` §2 (la palabra es un estado de la matriz), se trata como vigente.
- La Spec **no** fija un largo para `longtext` ni para `text`, ni dice que una persona sin su etiqueta impida generar: lo
  fija el responsable en el issue (`issue.md:25-28`, «Qué se pide», con el texto literal del aviso del fiador en
  `issue.md:26`), sus criterios C1–C6 (`issue.md:32-37`) y el agregado (`issue.md:45-49`: «La misma regla vale para los
  campos de texto corto, que hoy se cortan a los 300 caracteres sin aviso: nunca se corta en silencio. El máximo puede
  seguir en 300, con el mismo error claro», con su C7). Las «Notas» (`issue.md:43`) piden resolver lo no dicho con el
  supuesto más simple, escrito aquí, sin preguntas que bloqueen. Queda como pendiente para la Spec en la captura.
- **Respuestas:** el prompt dice `respuestas: issue.md`, pero el issue no trae una sección «Respuestas»: trae «Agregado el
  29-dic-2026» (`issue.md:45-49`). Se aplica como respuesta: manda sobre la línea del NO de la spec anterior que dejaba
  el corte de `text` a 300 fuera del alcance. Las preguntas P1–P4 anteriores no tienen respuesta y siguen en §7.
- ADR-045 (lo común sin términos del rubro: el nicho declara en su pack qué personas no pueden faltar, `issue.md:28`) ·
  ADR-002 (lo genérico en el núcleo, el dominio en `lib/pack.ts`) · ADR-050 (una matriz por mutuaria) · ADR-009 (la
  plantilla fija no se redacta con IA) · ADR-010 (nada sin persona).
- RO-99 (`docs/brain/reglas/tests.md`: lo que solo agrega no rompe pruebas viejas) · RO-110 y RO-118
  (`docs/brain/reglas/capa-servidor.md`): no hay rutas nuevas; los 400 salen del motor por las rutas que ya existen.
- Skills de proyecto: `reglas-proyecto` (§Mensajes: el error va junto al formulario; §Regla D; el cambio del núcleo
  con prueba en `capabase_core/test/` y la del jurídico en verde), `stack-app` (sin dependencias nuevas).
- Código medido (FA-48, 29-dic-2026, sobre la rama de la tarea, después de que entraran #82 y #89–#92):
  - `capabase_core/src/engine/values.ts:45-48`: `case "longtext": return s.slice(0, 4000);` y `default: return s.slice(0, 300);`.
    El `default` solo lo alcanza el tipo `text` (los demás tipos de `FieldType`, `types.ts:12-22`, tienen su `case`).
    `normalizeValue` lo usan la lectura (`capabase.ts:2851` del mantenedor, `:2854` de la IA; `ai/heuristic.ts:51,87`
    del lector local), la revisión (`reviewFields`, `capabase.ts:2931`, que también recibe las claves del cierre,
    `:2918`), el guardado de un ítem de mantenedor (`cleanCatalogData`, `capabase.ts:1383`) y las columnas de una lista
    `rows` (`rowsFrom`, `values.ts:85`, llamado en `capabase.ts:1369`). Ni `requiredPeople` ni un máximo de 30.000
    existen en el repo (Grep: 0 coincidencias).
  - Las semillas de un mantenedor se insertan directo (`seedCatalogs`, `capabase.ts:1330-1336`), sin `cleanCatalogData`:
    el 400 no las alcanza.
  - La revisión (`app/(app)/operaciones/[id]/revision/page.tsx:179-201`) y los datos del informe
    (`informe-final/page.tsx:322-342`) borran el borrador del dato en un `.finally(() => after?.())`: con un error, lo
    escrito se pierde y el mensaje sale solo como aviso flotante (`toast.error`).
  - El formulario del mantenedor (`app/(app)/mantenedores/page.tsx:240-261, 317-321`) y el de la carátula
    (`informe-final/page.tsx:108-163`) ya conservan lo escrito y muestran el error dentro del formulario: no cambian.
  - Generar con matriz: `matrixDocx` (`capabase.ts:3535-3549`) usa `matrices.elegir` (`plantillas/matrices.ts:249-262`),
    que devuelve los bytes de la matriz vigente; `etiquetasDeWord` (`matrices.ts:56-78`) lee sus etiquetas.
  - Aprobar (`approve`, `capabase.ts:3311-3334`) rechaza con 409 `revision_incompleta` si `job.issues` tiene errores
    (`pendingApproval` y `revisionIncompleta`, `capabase.ts:320-322, 3301-3308`). La revisión ya lista `job.issues` de
    nivel `error` y deshabilita «Aprobar y generar» mientras haya alguno (`revision/page.tsx:263, 305-333, 436`).
  - En el pack jurídico, la escritura (`lib/pack.ts:709-727`) tiene entre sus campos `comprador2.nombre`, `fiador.nombre`
    y `mandatario.nombre`; `fiador.nombre` depende de `fiador.tiene` (`showIf`, `pack.ts:93`) y `comprador2.nombre` de
    `comprador2.tiene`; `mandatario.nombre` no tiene `showIf` (`pack.ts:107`). La plantilla de ejemplo trae las tres
    etiquetas (`scripts/construir-plantilla.mjs:36, 60, 89`). El mantenedor de proyectos tiene `antecedentes` (longtext,
    `pack.ts:631`) y la lista `unidades` con columnas `text` (`pack.ts:642-651`).
- Specs hermanas: ninguna; la recepción no nombra pedidos hermanos y Grep `→ #93` en `.fabrica/tareas` solo encuentra
  esta spec. Se leyó `.fabrica/tareas/65/01-spec-RF-58.md` (S4: lo que falta en una matriz solo se informa al subir; esta
  tarea no lo cambia: actúa al revisar, aprobar y generar) y las lecciones de #66 sobre el corte a 300 de
  `cleanCatalogData` (la lista de claves de un cotejo, `capabase.ts:1374-1381`, ya se guarda sin `normalizeValue`).

## 3. Alcance
**SÍ**
- Núcleo: ningún dato `longtext` ni `text` se corta. Máximos: 30.000 caracteres para `longtext` y 300 para `text`
  (contados con `.length` sobre el texto ya sin espacios al inicio ni al final, como hoy `normalizeValue`).
- Núcleo: `PATCH jobs/:id/fields` (claves de la plantilla y del cierre) con un `longtext` de más de 30.000 o un `text` de
  más de 300 responde 400 con el texto de S1 y no guarda ningún cambio de esa petición.
- Núcleo: `POST catalogs/:catalogo` y `PATCH catalogs/:catalogo/:id` con un `longtext` de más de 30.000, un `text` de más
  de 300 o una columna `text` de una lista `rows` de más de 300 responden 400 con el texto de S1 y no crean ni cambian el ítem.
- Núcleo: un `longtext` o un `text` que no escribió la persona (leído con IA, con el lector local o tomado del
  mantenedor) y se pasa de su máximo queda entero, pide confirmación (`requiresConfirmation: true`, `confirmed: false`) y
  lleva en `note` el texto de S2.
- Núcleo genérico: una plantilla puede declarar `requiredPeople: Array<{ field: string; message: string }>` (clave del
  campo de nombre de la persona y el mensaje literal que el pack fija). Una persona está presente cuando su campo está
  activo (`showIf`) y tiene valor. La matriz «trae su etiqueta» cuando su Word tiene una etiqueta igual a `field`
  (también dentro de una sección `{#…}…{/…}`).
- Núcleo: con una matriz vigente elegida para el trabajo, cada persona presente sin su etiqueta agrega a `job.issues` un
  aviso `{ level: "error", field: <field>, message: <message> }` al terminar la lectura y al guardar en la revisión.
- Núcleo: aprobar vuelve a comparar con la matriz vigente de ese momento antes de decidir: con una persona sin etiqueta
  responde 409 `revision_incompleta` con el mensaje y no encola la generación; si la matriz ahora la trae, aprueba
  aunque el aviso siguiera guardado.
- Núcleo: generar (también sin revisión obligatoria) con una persona presente sin su etiqueta termina en
  `error_generacion` con `error` = el mensaje y sin ninguna salida nueva.
- Nicho jurídico: la escritura declara `requiredPeople` para `fiador.nombre`, `comprador2.nombre` y `mandatario.nombre`
  con los tres textos de S3.
- Revisión y datos del informe (nicho jurídico): si guardar un dato falla, su borrador queda en el campo y el mensaje
  del error se ve en la fila de ese dato; si se guarda, el borrador se limpia como hoy.
- `capabase_core/docs/CONTRATO-UI.md`: los 400 de los máximos (30.000 y 300) en las filas de `PATCH jobs/:id/fields` y de
  `catalogs`, y el 409 por persona sin etiqueta en `POST jobs/:id/approve`.
- Los trabajos, ítems y matrices guardados antes abren y se usan sin migración.

**NO**
- Cambiar el corte de los demás tipos: el `enum` que no calza con una opción (80, `values.ts:43`) y la fecha en texto
  libre (120, `values.ts:22`). El agregado nombra solo «los campos de texto corto» (`issue.md:47`).
- Cambiar el guardado de la lista de claves de un cotejo (`fieldsBy`, `capabase.ts:1374-1381`, #66): no pasa por
  `normalizeValue` ni se corta.
- Validar las semillas de un mantenedor (`seedCatalogs`): las escribe el pack, no una persona.
- Rechazar, cambiar o recalcular algo al subir una matriz o al dejarla vigente: lo que falta se sigue solo informando
  (RF-58; `.fabrica/tareas/65/01-spec-RF-58.md` S4).
- Exigir personas en otra plantilla que no sea `escritura` (informe final, cierre) o en el cotejo.
- El modelo de ejemplo del trabajo de muestra (`docxPath`, sin matriz subida): no se compara (trae las tres etiquetas).
- Un `maxLength` o un contador de caracteres en los campos de la pantalla; tocar la página de mantenedores
  (`mantenedores/page.tsx`) o el formulario de la carátula, que ya conservan lo escrito.
- Cambiar «Usar este valor» de los cruces (`components/review/cross-checks.tsx`) o los avisos flotantes de éxito.
- Acotar el cuerpo JSON de las rutas con sesión (`body()` sin tope es el resto conocido de RO-110, otro issue).
- Tocar `capabase_core/src/api/**` (no hay rutas nuevas), `capabase_core/src/ai/heuristic.ts` (recibe el valor entero de
  `normalizeValue` sin cambios), el nicho genérico, `capa_estructura_sass/`, un `package.json` o agregar una dependencia.
- Refactor de `reviewFields`, `cleanCatalogData`, `rowsFrom`, `approve`, `generateOne`, `matrixDocx` o `validate` más
  allá de lo que piden los criterios.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `OutputTemplate.requiredPeople?: Array<{ field: string; message: string }>` |
| `capabase_core/src/engine/values.ts` | modificar | `longtext` y `text` sin corte; constantes de los máximos (30.000 y 300); `rowsFrom` informa la columna que se pasa |
| `capabase_core/src/engine/capabase.ts` | modificar | 400 en `reviewFields` y `cleanCatalogData` (campos y columnas de `rows`); lectura larga por confirmar con su `note`; aviso de persona al leer, al revisar, al aprobar y al generar |
| `capabase_core/src/plantillas/matrices.ts` | modificar | saber si la matriz elegida para un trabajo trae una etiqueta (lee sus etiquetas con `etiquetasDeWord`) |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | filas de `PATCH jobs/:id/fields`, `catalogs` y `POST jobs/:id/approve` |
| `capabase_core/test/texto-largo.test.ts` | crear | C1–C9 |
| `capabase_core/test/personas-en-matriz.test.ts` | crear | C10–C16 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `requiredPeople` de la plantilla `escritura` |
| `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` | crear | C17–C21 |
| `capausuario_nicho_juridico/components/review/field-row.tsx` | modificar | prop `saveError` mostrada en la fila del dato |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` | modificar | conserva el borrador si guardar falla y pasa el error a la fila |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx` | modificar | lo mismo en los datos del informe (la carátula no cambia) |
| `capausuario_nicho_juridico/tests/revision-conserva-borrador.test.ts` | crear | C22 |

RO-99: ninguna prueba fija hoy el corte a 4.000 ni a 300 (Grep `4000|4\.000` y `repeat\((3\d\d|\d{4,})\)|slice\(0, 300\)`
en los `*.test.*` de los paquetes: solo `capa_estructura_sass/src/publico/contacto.test.tsx:73`, formulario de contacto
que no cambia, y `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts:138`, que recorta el mensaje de una
aserción). Las pruebas del jurídico que generan con matriz (`tests/flujo-escritura.test.ts`,
`tests/cierre4-integracion.test.ts`, `tests/cierre5-integracion.test.ts`, `tests/envio-notaria.test.ts`,
`tests/informe-final-misma-operacion.test.ts`) suben `plantillas/escritura-compraventa-mutuo.docx`, que trae las tres
etiquetas: deben seguir en verde **sin tocarlas**.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 93`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos de prueba del núcleo (inventados, sin términos de un rubro): `MemoryStore`, carpeta temporal y,
salvo en C7, `LocalGateway`. Pack de `texto-largo.test.ts`: campos `nombre` «Nombre» (text, alias «Nombre»), `notas`
«Notas» (longtext) y `detalle` «Detalle» (longtext, `fromCatalog: { catalog: "lugares", field: "detalle" }`); mantenedor
`lugares` («Lugar», título `nombre`) con `nombre` «Nombre» (text, obligatorio), `detalle` «Detalle» (longtext) y `tramos`
«Tramos» (rows, columna `unidad` «Unidad», text); plantilla fija `doc` con `review: "required"`,
`requires: [{ catalog: "lugares", label: "Lugar" }]`, campos `["nombre","detalle","notas"]` y un modelo `docxPath` con el
texto «{nombre}|{detalle}|{notas}». Las rutas se llaman por el handler con cookie y `Origin`. `TEXTO(n, fin)` = n
caracteres de «a» seguidos de la marca `fin` (largo total n).

*Texto largo y corto (núcleo)*
- **C1** · Dado el ítem «Lugar Uno» guardado con `detalle` = `TEXTO(12000, "FIN-DETALLE")` · Cuando se crea un trabajo de
  `doc` con ese lugar, se lee una muestra «Nombre: Ana», se confirma lo pendiente, se aprueba y se espera `generada` ·
  Entonces `data.detalle` del ítem mide 12.000, `job.fields.detalle.value` mide 12.000 y la salida en `md` contiene el
  texto entero de `detalle`, con «FIN-DETALLE»
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C1 · un longtext de 12.000 llega entero al documento» · **Issue:** `issue.md:32` (C1)
- **C2** · Dado `normalizeValue` · Cuando recibe un campo `longtext` con `TEXTO(30001, "Z")` y con `TEXTO(50000, "Z")`, y
  un campo `text` con `TEXTO(301, "Z")` · Entonces devuelve textos de 30.001, 50.000 y 301 caracteres que terminan en «Z»;
  y un `enum` con opciones `["Uno"]` que recibe `TEXTO(81, "Z")` sigue devolviendo 80 caracteres
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C2 · normalizeValue no corta un longtext ni un text» · **Respuesta:** issue.md §Agregado el 29-dic-2026
- **C3** · Dado la sesión de un editor · Cuando hace `POST catalogs/lugares` con `{ nombre: "Lugar Dos", detalle: TEXTO(30001, "Z") }`
  y `PATCH catalogs/lugares/<id de Lugar Uno>` con `{ detalle: TEXTO(30001, "Z") }` · Entonces las dos responden 400 con
  `error` = «Detalle: el texto tiene 30.001 caracteres y el máximo es 30.000. Acórtalo y vuelve a guardar.»; no existe
  ningún ítem «Lugar Dos» y «Lugar Uno» conserva su `detalle` y su `version`. Con `TEXTO(30000, "Z")` las mismas llamadas
  responden 201 y 200 y guardan los 30.000 caracteres
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C3 · el mantenedor rechaza un longtext de más de 30.000 sin guardar»
- **C4** · Dado la sesión de un editor y «Lugar Uno» con `nombre` = «Lugar Uno» · Cuando hace (a) `POST catalogs/lugares`
  con `{ nombre: TEXTO(301, "Z") }` y (b) `PATCH catalogs/lugares/<id de Lugar Uno>` con `{ tramos: [{ unidad: TEXTO(301, "Z") }] }`
  · Entonces (a) responde 400 con `error` = «Nombre: el texto tiene 301 caracteres y el máximo es 300. Acórtalo y vuelve a
  guardar.» y no se crea ningún ítem; (b) responde 400 con `error` = «Unidad: el texto tiene 301 caracteres y el máximo es
  300. Acórtalo y vuelve a guardar.» y «Lugar Uno» conserva su `data` y su `version`. Con `TEXTO(300, "Z")` las dos llamadas
  responden 201 y 200 y guardan los 300 caracteres
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C4 · el mantenedor rechaza un text de más de 300 sin guardar» · **Respuesta:** issue.md §Agregado el 29-dic-2026 (C7)
- **C5** · Dado un trabajo de `doc` en `pendiente_revision` con `notas` = «Nota corta» · Cuando el editor hace
  `PATCH jobs/<id>/fields` con `{ changes: { nombre: { value: "Beatriz" }, notas: { value: TEXTO(30001, "Z") } } }` ·
  Entonces responde 400 con `error` = «Notas: el texto tiene 30.001 caracteres y el máximo es 30.000. Acórtalo y vuelve a
  guardar.»; `GET jobs/<id>` sigue con `nombre` y `notas` como antes y sin entradas nuevas en su `history`. Con
  `TEXTO(30000, "Z")` responde 200 y `notas` mide 30.000
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C5 · la revisión rechaza un longtext de más de 30.000 sin guardar nada» · **Issue:** `issue.md:33` (C2)
- **C6** · Dado el trabajo de C5 con `nombre` = «Ana» · Cuando el editor hace `PATCH jobs/<id>/fields` con
  `{ changes: { notas: { value: "Otra nota" }, nombre: { value: TEXTO(301, "Z") } } }` · Entonces responde 400 con `error` =
  «Nombre: el texto tiene 301 caracteres y el máximo es 300. Acórtalo y vuelve a guardar.»; `GET jobs/<id>` sigue con
  `nombre` = «Ana», `notas` como antes y sin entradas nuevas en su `history`. Con `TEXTO(300, "Z")` responde 200 y
  `nombre` mide 300
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C6 · la revisión rechaza un text de más de 300 sin guardar nada» · **Respuesta:** issue.md §Agregado el 29-dic-2026 (C7)
- **C7** · Dado un `gateway` de prueba con `configured: true` cuyo `chat` responde `{"fields":{"notas":{"value":<TEXTO(30001,"Z")>,"confidence":0.95}}}`
  (sin red) · Cuando se lee el trabajo · Entonces `job.fields.notas.value` mide 30.001, `requiresConfirmation` es `true`,
  `confirmed` es `false`, `note` = «El texto leído tiene 30.001 caracteres, más que el máximo de 30.000. Revísalo completo
  antes de confirmar.» y `app.pendingApproval(job).unconfirmed` contiene «Notas»; con un valor leído de 29.999, `note` no
  trae ese texto
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C7 · un longtext leído que se pasa queda entero y por confirmar»
- **C8** · Dado `LocalGateway` y una muestra cuya línea dice «Nombre: » seguido de `TEXTO(301, "Z")` · Cuando se lee el
  trabajo · Entonces `job.fields.nombre.value` mide 301 y termina en «Z», `requiresConfirmation` es `true`, `confirmed` es
  `false` y `note` = «El texto leído tiene 301 caracteres, más que el máximo de 300. Revísalo completo antes de
  confirmar.»; con una línea «Nombre: » + `TEXTO(300, "Z")`, `note` no trae ese texto
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C8 · un text leído que se pasa queda entero y por confirmar» · **Respuesta:** issue.md §Agregado el 29-dic-2026
- **C9** · Dado un trabajo insertado directo en la colección `jobs` con la forma de hoy (sin propiedades nuevas,
  `issues: []`, `notas` de 4.000 caracteres, `nombre` de 300) y un ítem de `lugares` insertado con `detalle` de 4.000 y
  `nombre` de 300 · Cuando se pide `GET jobs/<id>`, se confirma `nombre` con `PATCH jobs/<id>/fields` y se cambia el
  `detalle` del ítem a «Detalle nuevo» con `PATCH catalogs/lugares/<id>` · Entonces las tres responden 200, `notas` sigue
  midiendo 4.000, los dos `nombre` siguen midiendo 300 y el trabajo y el ítem no traen ninguna propiedad que antes no
  tenían salvo las que esas dos llamadas ya cambiaban hoy (`fields.nombre`, `issues`, `version`, `updatedAt`, `data.detalle`)
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C9 · lo guardado antes abre sin migración» · **Issue:** `issue.md:37` (C6)

*Personas en la matriz (núcleo).* Pack de `personas-en-matriz.test.ts`: campos `nombre` «Nombre» (alias «Nombre»),
`invitado.tiene` (boolean, por omisión «false»), `invitado.nombre` «Nombre del invitado» (text, `showIf` `invitado.tiene`
= «true») y `apoyo.nombre` «Nombre del apoyo» (text, alias «Apoyo»); mantenedor `emisores` («Emisor Uno»); plantilla fija
`doc` con `review: "required"`, `matrixBy: { catalog: "emisores" }`, campos `["nombre","invitado.tiene","invitado.nombre","apoyo.nombre"]`
y `requiredPeople: [{ field: "invitado.nombre", message: "Mensaje de prueba: falta el invitado" }, { field: "apoyo.nombre", message: "Mensaje de prueba: falta el apoyo" }]`;
y `doc-libre`, igual pero con `review: "optional"`. Las matrices se suben y se dejan vigentes por las rutas de RF-58.
- **C10** · Dado la vigente «{nombre} {apoyo.nombre}» de «Emisor Uno» y un trabajo de `doc` leído · Cuando el editor guarda
  `invitado.tiene` = «true», `invitado.nombre` = «Luis Ejemplo» y `apoyo.nombre` = «Ana Ejemplo» · Entonces `job.issues`
  trae `{ level: "error", field: "invitado.nombre", message: "Mensaje de prueba: falta el invitado" }`, ninguno con
  «Mensaje de prueba: falta el apoyo», y `app.pendingApproval(job).errors` contiene «Mensaje de prueba: falta el invitado»
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C10 · la revisión avisa la persona que la matriz no trae»
- **C11** · Dado el trabajo de C10 con todo lo demás confirmado · Cuando el editor hace `POST jobs/<id>/approve` · Entonces
  responde 409 con `code` «revision_incompleta» y un `error` que contiene «Mensaje de prueba: falta el invitado»; el
  trabajo sigue `pendiente_revision` y `outputs` vacío
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C11 · aprobar se rechaza y no genera»
- **C12** · Dado el trabajo de C11 · Cuando el admin sube «{nombre} {#invitado.tiene}{invitado.nombre}{/invitado.tiene} {apoyo.nombre}»
  para «Emisor Uno», la deja vigente y el editor hace `POST jobs/<id>/approve` sin guardar nada antes · Entonces responde 200,
  el trabajo llega a `generada` y la salida en `md` contiene «Luis Ejemplo» y «Ana Ejemplo»
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C12 · aprobar compara con la matriz vigente de ese momento»
- **C13** · Dado un trabajo revisado sin avisos con la vigente «{nombre} {invitado.nombre} {apoyo.nombre}» y `apoyo.nombre`
  = «Ana Ejemplo» · Cuando el admin deja vigente otra matriz de «Emisor Uno», «{nombre} {invitado.nombre}», y el editor
  aprueba · Entonces responde 409 con un `error` que contiene «Mensaje de prueba: falta el apoyo» y `outputs` sigue vacío
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C13 · el cambio de matriz después de revisar también se detecta»
- **C14** · Dado la vigente «{nombre}» de «Emisor Uno» y un trabajo de `doc-libre` cuya muestra dice «Nombre: Ana» y
  «Apoyo: Ana Ejemplo» · Cuando se procesa · Entonces termina en `error_generacion` con `error` = «Mensaje de prueba: falta
  el apoyo» y `outputs` vacío
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C14 · generar sin revisión tampoco crea el documento»
- **C15** · Dado la vigente «{nombre}» · Cuando se aprueba (a) un trabajo con `invitado.tiene` = «false» e
  `invitado.nombre` = «Luis Ejemplo» guardado de antes y `apoyo.nombre` vacío · Entonces no hay aviso de persona y llega a
  `generada`; y (b) con la vigente «{nombre} {#invitado.tiene}{invitado.nombre}{/invitado.tiene} {apoyo.nombre}» y las dos
  personas presentes, también llega a `generada` sin avisos de persona
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C15 · sin la persona o con su etiqueta se genera como hoy»
- **C16** · Dado `doc` sin ninguna matriz vigente y las dos personas presentes · Cuando se aprueba · Entonces termina en
  `error_generacion` con el texto de RF-58 («No hay una matriz vigente para Emisor Uno. Súbela en Plantillas.») y no con un
  mensaje de persona; y `pnpm --filter @capabase/core test -- matrices integracion-escritura` sigue en verde sin cambiar
  esos dos archivos
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C16 · sin matriz vigente manda RF-58» y ese comando

*Nicho jurídico* (pack real, `MemoryStore`, carpeta temporal, `LocalGateway`; la operación de `muestras/Operación de
ejemplo` revisada como en `tests/flujo-escritura.test.ts`, con datos inventados para las personas)
- **C17** · Dado `capausuario_nicho_juridico/lib/pack.ts` · Cuando se importa `pack` · Entonces la plantilla `escritura` trae
  `requiredPeople` igual a, en este orden: `fiador.nombre` → «La operación tiene fiador, pero la matriz no lo incluye. Sube
  una matriz con su cláusula o quita al fiador.»; `comprador2.nombre` → «La operación tiene segundo comprador, pero la
  matriz no lo incluye. Sube una matriz con su cláusula o quita al segundo comprador.»; `mandatario.nombre` → «La operación
  tiene mandatario, pero la matriz no lo incluye. Sube una matriz con su cláusula o quita al mandatario.»; cada `field`
  está en `fields` de `escritura`; y ninguna otra plantilla trae `requiredPeople`
  · **Verifica:** `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` › «C17 · la escritura declara las personas que no pueden faltar» · **Issue:** `issue.md:26` (literal del fiador)
- **C18** · Dado la vigente de la mutuaria de la operación = Word «{comprador.nombre} {comprador2.nombre} {mandatario.nombre}»
  y la operación con `fiador.tiene` = «true» y `fiador.nombre` = «Luis Ejemplo» · Cuando se guarda en la revisión y luego se
  aprueba · Entonces `job.issues` trae el error de `fiador.nombre` con el texto de C17, aprobar responde 409 con un `error`
  que lo contiene y `outputs` sigue vacío
  · **Verifica:** `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` › «C18 · fiador sin su etiqueta: aviso y sin documento» · **Issue:** `issue.md:34` (C3)
- **C19** · Dado lo de C18 pero (a) con `comprador2.tiene` = «true», `comprador2.nombre` = «Pedro Ejemplo» y la vigente
  «{comprador.nombre} {fiador.nombre} {mandatario.nombre}», y (b) con `mandatario.nombre` = «Marta Ejemplo» y la vigente
  «{comprador.nombre} {fiador.nombre} {comprador2.nombre}» · Cuando se guarda y se aprueba · Entonces (a) avisa y rechaza
  con el texto del segundo comprador y (b) con el del mandatario, en los dos casos sin salida
  · **Verifica:** `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` › «C19 · segundo comprador y mandatario se comportan igual» · **Issue:** `issue.md:35` (C4)
- **C20** · Dado la vigente = `plantillas/escritura-compraventa-mutuo.docx` y la operación con un fiador completo
  (`fiador.nombre` = «Luis Ejemplo», con los demás datos obligatorios del fiador inventados) · Cuando se aprueba · Entonces
  llega a `generada`, sin avisos de persona, y la escritura en `md` contiene «FIANZA Y CODEUDA SOLIDARIA» y «Luis Ejemplo»;
  y `tests/flujo-escritura.test.ts` (operación sin fiador) sigue en verde sin cambiarlo
  · **Verifica:** `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` › «C20 · con la etiqueta o sin la persona se genera como hoy» y `pnpm --filter capausuario_nicho_juridico test -- flujo-escritura` en verde · **Issue:** `issue.md:36` (C5)
- **C21** · Dado el proyecto de ejemplo «Condominio Los Aromos Etapa 1» con `antecedentes` = 12.000 caracteres inventados que
  terminan en «FIN DE ANTECEDENTES DE PRUEBA» (guardado con `updateCatalogItem`) y la vigente de C20 · Cuando se procesa,
  revisa y aprueba la operación de muestras con ese proyecto · Entonces la escritura en `md` contiene esos 12.000
  caracteres enteros, con la marca final
  · **Verifica:** `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` › «C21 · los antecedentes largos salen completos» · **Issue:** `issue.md:32` (C1)

*Pantalla de revisión* (sin DOM: el nicho no tiene jsdom y agregarlo es una dependencia nueva; se comprueba la fuente,
como `.fabrica/tareas/65/01-spec-RF-58.md` C26)
- **C22** · Dado las fuentes de `components/review/field-row.tsx`, `app/(app)/operaciones/[id]/revision/page.tsx` e
  `app/(app)/operaciones/[id]/informe-final/page.tsx` · Cuando se leen · Entonces `FieldRowProps` declara
  `saveError?: string` y `FieldRow` lo pinta dentro del elemento con `id={descId}`; las dos páginas pasan `saveError=` a
  `<FieldRow` y ninguna contiene `.finally(() => after?.())` (el borrador se limpia solo cuando `api.reviewFields`
  resuelve); y la fuente de `revision/page.tsx` sigue conteniendo «Guardando…» y «Aprobando…» (Regla D sin cambios)
  · **Verifica:** `capausuario_nicho_juridico/tests/revision-conserva-borrador.test.ts` › «C22 · un error al guardar deja el borrador y el mensaje en la fila del dato» · **Issue:** `issue.md:25, 33` (C2) · **Respuesta:** issue.md §Agregado el 29-dic-2026 (C7: «el formulario conserva lo escrito»)

*Documentos y límites*
- **C23** · Dado la rama · Cuando se busca en `capabase_core/docs/CONTRATO-UI.md` · Entonces `30.000` aparece 2 o más veces
  (fila de `PATCH jobs/:id/fields` y fila de `catalogs`), la palabra `300` 2 o más (las mismas filas) y `requiredPeople` 1
  o más (fila de `POST jobs/:id/approve`); hoy los tres dan 0 (Grep, 29-dic-2026)
  · **Verifica:** `grep -c "30.000" capabase_core/docs/CONTRATO-UI.md`, `grep -cw "300" capabase_core/docs/CONTRATO-UI.md` y `grep -c "requiredPeople" capabase_core/docs/CONTRATO-UI.md`
- **C24** · Dado la rama · Cuando se corre `grep -rniE "fiador|mandatari|segundo comprador|comprador2" capabase_core/src --include=*.ts`
  · Entonces la única línea es el comentario que ya existía, `capabase_core/src/render/docx.ts:83` (ADR-045: el rubro vive
  en el pack)
  · **Verifica:** ese comando
- **C25** · Dado la rama · Cuando se corre `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'`
  · Entonces la salida está vacía (`issue.md:28`: el nicho genérico sigue igual)
  · **Verifica:** ese comando

Camino de error: C3–C6 (400 literal), C7 y C8 (aviso de lectura), C11, C13, C18 y C19 (409 con el aviso), C14 y C16
(`error_generacion`), C22 (error junto al dato). Regla D: no hay botón nuevo; la revisión conserva «Guardando…» y
«Aprobando…» (C22) y el formulario del mantenedor ya deshabilita «Guardar» con «Guardando…» (`mantenedores/page.tsx:327-329`).

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Lo suben `capabase_core/src/engine/values.ts`, `capabase_core/src/engine/capabase.ts`
  (`riesgo.reglas_proyecto` `capabase_core/src/engine/**`, `factory.config.json:152`) y
  `capabase_core/src/plantillas/matrices.ts` (`capabase_core/src/plantillas/**`, `factory.config.json:230`): afectan a todos
  los nichos. Nunca auto-merge. Si el constructor tocara `capabase_core/src/api/**` (no debería: no hay rutas nuevas),
  seguiría alto.
- **Riesgo de datos:** sin colección nueva ni migración. Las escrituras son las de hoy (`jobs`: `fields`, `issues`,
  `status`, `error`; `catalog_items`: `data`, `version`); el 400 impide escribir. Sin orquestador. Desde este cambio, una
  operación con fiador, segundo comprador o mandatario cuya matriz vigente no trae su etiqueta deja de generar, y un texto
  corto de más de 300 que antes se guardaba cortado ahora se rechaza: es lo que pide el issue, y en `dev` las matrices son
  ficticias (ADR-048).
- **Riesgo de seguridad:** el 400 no repite el texto recibido (solo el rótulo del campo, el largo y el máximo). El corte a
  300 era la única cota del tipo `text` (lo señaló la revisión de seguridad de #66): lo escrito por una persona sigue
  acotado por el 400; lo leído de un documento queda acotado por el tamaño del documento subido. El cuerpo JSON de esas
  rutas sigue sin tope propio (resto conocido de RO-110); 30.000 caracteres caben en lo de hoy.
- **Riesgo de pruebas:** un `text` leído por el lector local de una línea larga de las muestras ya no se corta y pasa a
  pedir confirmación (C8). Quien construya corre la suite completa del jurídico: si una prueba vieja cambia por eso, es
  hallazgo, no se edita la prueba (RO-99).
- **S1** · Texto del 400 (patrón «{rótulo}: …» de los 400 del núcleo, `capabase.ts:1363, 1370`): «{rótulo del campo o de
  la columna}: el texto tiene {largo} caracteres y el máximo es {máximo}. Acórtalo y vuelve a guardar.», con el largo y el
  máximo en miles con punto (es-CL): 30.000 para `longtext`, 300 para `text`. Si una petición trae varios campos que se
  pasan, el 400 nombra el primero en el orden de la petición · el issue pide «el nombre del campo, el largo y el máximo»
  sin texto literal (`issue.md:25`) y «el mismo error claro» para el texto corto (`issue.md:47`); P1.
- **S2** · Texto de `note` de una lectura que se pasa: «El texto leído tiene {largo} caracteres, más que el máximo de
  {máximo}. Revísalo completo antes de confirmar.» El valor queda entero (no se corta) y la persona puede confirmarlo tal
  cual; si lo edita, vale el 400 de S1 · `issue.md:25` («queda para revisión con su aviso, no recortado») y `issue.md:47`
  («la misma regla vale para los campos de texto corto»); P1, P4.
- **S3** · Los textos del segundo comprador y del mandatario siguen el literal del fiador cambiando solo la persona ·
  `issue.md:26` (literal del fiador) y `issue.md:35` («se comporta igual»).
- **S4** · Persona presente = su campo de nombre está activo (`isFieldActive`) y tiene valor; así el fiador y el segundo
  comprador dependen de su interruptor y el mandatario de tener nombre, sin un interruptor nuevo · `lib/pack.ts:93, 107`.
- **S5** · «Trae su etiqueta» = el Word de la matriz elegida tiene una etiqueta igual al campo, leída de sus bytes (no de
  `missingTags`: ahí `tieneMandatario` da por presente a `mandatario.nombre`, `lib/pack.ts:340`, y el issue pide la
  etiqueta de nombre, `issue.md:26`). Así sirve igual para las matrices subidas antes (C9 / `issue.md:37`).
- **S6** · La comparación se hace solo con una matriz subida y vigente que `matrices.elegir` elige para el trabajo. Sin
  matriz manda el error de RF-58 (C16); el modelo de ejemplo de la muestra no se compara (trae las tres etiquetas,
  `construir-plantilla.mjs:36, 60, 89`).
- **S7** · El aviso se guarda en `job.issues` con nivel `error`: la revisión ya lo muestra en «Avisos de los cruces de
  datos» y en la fila del dato, y deshabilita «Aprobar y generar» (`revision/page.tsx:263, 305-333, 378, 436`); por eso la
  pantalla no necesita otro cambio para C3 del issue. Se recalcula al terminar la lectura, en cada guardado de la revisión
  y al aprobar; si la matriz cambia después de revisar, la pantalla lo refleja en el siguiente guardado (P2).
- **S8** · Sin la persona declarada, una plantilla sin `requiredPeople` o un pack sin él (el genérico) se comporta como hoy.
- **S9** · «Campos de texto corto» = el tipo `text` (el único que cae en el corte a 300, `values.ts:47-48`), también como
  columna de una lista `rows`; el `enum` (80) y la fecha libre (120) no son texto corto y quedan en el NO · `issue.md:47`.
- **Comandos sin correr:** esta sesión no tuvo terminal; los conteos de C23–C24 y la premisa se midieron con Grep
  (equivalente) y C25 queda para el auditor. Quien construya corre C24 y C25 antes de cerrar.

## 7. Preguntas abiertas
- P1 · ¿Los textos de S1 (400) y S2 (aviso de lectura larga) quedan así, para los dos máximos? · **Bloquea:** no ·
  **Se resuelve con:** el responsable en el issue; mientras, valen S1 y S2 (`issue.md:43`, «supuesto más simple»).
- P2 · ¿El aviso de persona debe recalcularse también al abrir la revisión (sin guardar nada), para que un cambio de matriz
  hecho después se vea de inmediato? · **Bloquea:** no · **Se resuelve con:** el responsable; hoy aprobar sí compara con la
  matriz del momento (C12, C13) y el aviso se pone al día con cualquier guardado.
- P3 · El issue junta dos arreglos (texto sin corte y personas en la matriz) y cita RF-59, RF-61 y RN-10: se construyen
  juntos como pide el issue. ¿Prefieres partirlo en dos tareas? · **Bloquea:** no · **Se resuelve con:** el responsable
  (recepción, «Dudas» 5).
- P4 · Una lectura que se pasa de su máximo queda entera y confirmable (S2). ¿Debe en cambio obligar a acortarla antes de
  aprobar? · **Bloquea:** no · **Se resuelve con:** el responsable; el issue solo dice «queda para revisión con su aviso, no
  recortado» (`issue.md:25`).

## 8. Fuera de la Spec
- Los máximos de 30.000 (`longtext`) y 300 (`text`), el 400 al pasarlos y el aviso de una lectura larga: la Spec no fija
  largo alguno; entran al alcance porque los fija el responsable en el issue (`issue.md:25, 45-49`). Queda pendiente
  escribirlo en la Spec (captura de esta etapa).
- Que una persona presente sin su etiqueta impida aprobar y generar: la Spec solo pide informar lo que falta al subir
  (RF-58) y que la escritura considere al segundo comprador, al fiador y al mandatario (RF-59, RF-60); la regla de bloqueo
  y su texto vienen del issue (`issue.md:26-28`). Queda pendiente para la Spec (captura).
- Un contador de caracteres o un tope en los campos de la pantalla: el issue no lo pide.
