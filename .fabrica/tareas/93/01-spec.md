# Spec · tarea 93 · Escritura: no cortar textos largos ni generar sin una persona de la operación

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #93

## 1. Objetivo
Dos arreglos del núcleo que usa la escritura del nicho jurídico. (a) Un dato `longtext` deja de cortarse en silencio
a 4.000 caracteres: acepta hasta 30.000; lo que escribe una persona y se pasa recibe un 400 que nombra el campo, el
largo y el máximo, sin perder lo escrito en la revisión; lo leído de un documento que se pasa queda entero y por
confirmar, con su aviso. (b) Si la operación tiene una persona que el pack declara que no puede faltar (fiador, segundo
comprador, mandatario) y la matriz que se va a usar no trae su etiqueta de nombre, la revisión lo avisa, aprobar se
rechaza y la generación no crea ningún documento. Lo usan quien revisa y aprueba (editor) y quien mantiene los
mantenedores; el nicho genérico no cambia.

## 2. Contexto (fuentes)
- Spec §1.13 (leída por el mapa): **RN-10** (la escritura sale solo de la matriz vigente que corresponde), **RF-58**
  (matrices; al subir se informan las etiquetas que faltan), **RF-59** (segundo comprador: la plantilla lo considera),
  **RF-60** (fiador y mandatario «con su texto en la escritura»), **RF-61** (mantenedores: el proyecto guarda sus
  antecedentes, de donde sale el texto largo del caso). ⚠ del mapa: RF-58 figura «retirada»; es el falso positivo ya
  documentado en `.fabrica/tareas/65/01-spec-RF-58.md` §2 (la palabra es un estado de la matriz), se trata como vigente.
- La Spec **no** fija un largo para `longtext` ni dice que una persona sin su etiqueta impida generar: lo fija el
  responsable en el issue (`issue.md:25-28`, «Qué se pide», con el texto literal del aviso del fiador en `issue.md:26`) y
  sus criterios C1–C6 (`issue.md:32-37`). Las «Notas» (`issue.md:43`) piden resolver lo no dicho con el supuesto más
  simple, escrito aquí, sin preguntas que bloqueen (igual que #65). Queda como pendiente para la Spec en la captura.
- ADR-045 (lo común sin términos del rubro: el nicho declara en su pack qué personas no pueden faltar, `issue.md:28`) ·
  ADR-002 (lo genérico en el núcleo, el dominio en `lib/pack.ts`) · ADR-050 (una matriz por mutuaria) · ADR-009 (la
  plantilla fija no se redacta con IA) · ADR-010 (nada sin persona).
- RO-99 (`docs/brain/reglas/tests.md`: lo que solo agrega no rompe pruebas viejas) · RO-110 y RO-118
  (`docs/brain/reglas/capa-servidor.md`): no hay rutas nuevas; los 400 salen del motor por las rutas que ya existen.
- Skills de proyecto: `reglas-proyecto` (§Mensajes: el error va junto al formulario; §Regla D; el cambio del núcleo
  con prueba en `capabase_core/test/` y la del jurídico en verde), `stack-app` (sin dependencias nuevas).
- Código medido (FA-48, 29-dic-2026, sobre la rama de la tarea):
  - `capabase_core/src/engine/values.ts:45-46`: `case "longtext": return s.slice(0, 4000);`. `normalizeValue` lo usan
    la lectura (`capabase.ts:2851` del mantenedor, `:2854` de la IA; `ai/heuristic.ts:51,87` del lector local), la
    revisión (`reviewFields`, `capabase.ts:2931`) y el guardado de un ítem de mantenedor (`cleanCatalogData`,
    `capabase.ts:1383`). Ni `requiredPeople` ni un máximo de 30.000 existen en el repo (Grep: 0 coincidencias).
  - La revisión (`app/(app)/operaciones/[id]/revision/page.tsx:179-201`) y los datos del informe
    (`informe-final/page.tsx:322-342`) borran el borrador del dato en un `.finally(() => after?.())`: con un error, lo
    escrito se pierde y el mensaje sale solo como aviso flotante (`toast.error`).
  - El formulario del mantenedor (`app/(app)/mantenedores/page.tsx:240-261, 317-321`) ya conserva `data` y muestra el
    error dentro del formulario: no cambia.
  - Generar con matriz: `matrixDocx` (`capabase.ts:3535-3549`) usa `matrices.elegir` (`plantillas/matrices.ts:249-262`),
    que devuelve los bytes de la matriz vigente; `etiquetasDeWord` (`matrices.ts:56-78`) lee sus etiquetas.
  - Aprobar (`approve`, `capabase.ts:3311-3334`) rechaza con 409 `revision_incompleta` si `job.issues` tiene errores
    (`pendingApproval` y `revisionIncompleta`, `capabase.ts:320-322, 3301-3308`). La revisión ya lista `job.issues` de
    nivel `error` y deshabilita «Aprobar y generar» mientras haya alguno (`revision/page.tsx:263, 305-333, 436`).
  - En el pack jurídico, la escritura (`lib/pack.ts:709-727`) tiene entre sus campos `comprador2.nombre`, `fiador.nombre`
    y `mandatario.nombre`; `fiador.nombre` y `comprador2.nombre` dependen de `fiador.tiene` / `comprador2.tiene`
    (`showIf`), `mandatario.nombre` no tiene `showIf` (`pack.ts:63-107`). La plantilla de ejemplo trae las tres
    etiquetas (`scripts/construir-plantilla.mjs:36, 60, 89`).
- Specs hermanas: ninguna; la recepción no nombra pedidos hermanos y Grep `→ #93` en `.fabrica/tareas` no da resultados.
  Se leyó `.fabrica/tareas/65/01-spec-RF-58.md` (S4: lo que falta en una matriz solo se informa al subir; esta tarea no
  lo cambia: actúa al revisar, aprobar y generar).

## 3. Alcance
**SÍ**
- Núcleo: un dato `longtext` nunca se corta. Máximo 30.000 caracteres (contados con `.length` sobre el texto ya sin
  espacios al inicio ni al final, como hoy `normalizeValue`).
- Núcleo: `PATCH jobs/:id/fields` con un `longtext` de más de 30.000 responde 400 con el texto de S1 y no guarda ningún
  cambio de esa petición.
- Núcleo: `POST catalogs/:catalogo` y `PATCH catalogs/:catalogo/:id` con un `longtext` de más de 30.000 responden 400 con
  el texto de S1 y no crean ni cambian el ítem.
- Núcleo: un `longtext` leído de un documento (IA o lector local) de más de 30.000 queda entero, pide confirmación
  (`requiresConfirmation: true`, `confirmed: false`) y lleva en `note` el texto de S2.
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
- `capabase_core/docs/CONTRATO-UI.md`: el 400 del máximo en las filas de `PATCH jobs/:id/fields` y de `catalogs`, y el
  409 por persona sin etiqueta en `POST jobs/:id/approve`.
- Los trabajos, ítems y matrices guardados antes abren y se usan sin migración.

**NO**
- Cambiar el corte de los demás tipos (`text` a 300, `enum` a 80, fecha a 120: `values.ts:22, 43, 48`).
- Rechazar, cambiar o recalcular algo al subir una matriz o al dejarla vigente: lo que falta se sigue solo informando
  (RF-58; `.fabrica/tareas/65/01-spec-RF-58.md` S4).
- Exigir personas en otra plantilla que no sea `escritura` (informe final, cierre) o en el cotejo.
- El modelo de ejemplo del trabajo de muestra (`docxPath`, sin matriz subida): no se compara (trae las tres etiquetas).
- Un `maxLength` o un contador de caracteres en los campos de la pantalla; tocar la página de mantenedores
  (`mantenedores/page.tsx`), que ya conserva lo escrito.
- Cambiar «Usar este valor» de los cruces (`components/review/cross-checks.tsx`) o los avisos flotantes de éxito.
- Acotar el cuerpo JSON de las rutas con sesión (`body()` sin tope es el resto conocido de RO-110, otro issue).
- Tocar `capabase_core/src/api/**` (no hay rutas nuevas), el nicho genérico, `capa_estructura_sass/`, un
  `package.json` o agregar una dependencia.
- Refactor de `reviewFields`, `approve`, `generateOne`, `matrixDocx` o `validate` más allá de lo que piden los criterios.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `OutputTemplate.requiredPeople?: Array<{ field: string; message: string }>` |
| `capabase_core/src/engine/values.ts` | modificar | `longtext` sin corte; constante del máximo (30.000) |
| `capabase_core/src/engine/capabase.ts` | modificar | 400 en `reviewFields` y `cleanCatalogData`; lectura larga por confirmar con su `note`; aviso de persona al leer, al revisar, al aprobar y al generar |
| `capabase_core/src/plantillas/matrices.ts` | modificar | saber si la matriz elegida para un trabajo trae una etiqueta (lee sus etiquetas con `etiquetasDeWord`) |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | filas de `PATCH jobs/:id/fields`, `catalogs` y `POST jobs/:id/approve` |
| `capabase_core/test/texto-largo.test.ts` | crear | C1–C5, C13 |
| `capabase_core/test/personas-en-matriz.test.ts` | crear | C6–C12 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `requiredPeople` de la plantilla `escritura` |
| `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` | crear | C14–C18 |
| `capausuario_nicho_juridico/components/review/field-row.tsx` | modificar | prop `saveError` mostrada en la fila del dato |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` | modificar | conserva el borrador si guardar falla y pasa el error a la fila |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx` | modificar | lo mismo en los datos del informe |
| `capausuario_nicho_juridico/tests/revision-conserva-borrador.test.ts` | crear | C19 |

RO-99: ninguna prueba fija hoy el corte a 4.000 (Grep `4000|4\.000` en los `*.test.*` de los paquetes: solo
`capa_estructura_sass/src/publico/contacto.test.tsx:73`, que es el formulario de contacto y no cambia). Las pruebas del
jurídico que generan con matriz (`tests/flujo-escritura.test.ts`, `tests/cierre4-integracion.test.ts`,
`tests/cierre5-integracion.test.ts`, `tests/envio-notaria.test.ts`, `tests/informe-final-misma-operacion.test.ts`) suben
`plantillas/escritura-compraventa-mutuo.docx`, que trae las tres etiquetas: deben seguir en verde **sin tocarlas**.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 93`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos de prueba del núcleo (inventados, sin términos de un rubro): `MemoryStore`, carpeta temporal y,
salvo en C5, `LocalGateway`. Pack de `texto-largo.test.ts`: campos `nombre` «Nombre» (text, alias «Nombre»), `notas`
«Notas» (longtext) y `detalle` «Detalle» (longtext, `fromCatalog: { catalog: "lugares", field: "detalle" }`); mantenedor
`lugares` («Lugar», título `nombre`) con `nombre` «Nombre» (text, obligatorio) y `detalle` «Detalle» (longtext);
plantilla fija `doc` con `review: "required"`, `requires: [{ catalog: "lugares", label: "Lugar" }]`, campos
`["nombre","detalle","notas"]` y un modelo `docxPath` con el texto «{detalle}|{notas}». Las rutas se llaman por el
handler con cookie y `Origin`. `TEXTO(n, fin)` = n caracteres de «a» seguidos de la marca `fin` (largo total n).

*Texto largo (núcleo)*
- **C1** · Dado el ítem «Lugar Uno» guardado con `detalle` = `TEXTO(12000, "FIN-DETALLE")` · Cuando se crea un trabajo de
  `doc` con ese lugar, se lee una muestra «Nombre: Ana», se confirma lo pendiente, se aprueba y se espera `generada` ·
  Entonces `data.detalle` del ítem mide 12.000, `job.fields.detalle.value` mide 12.000 y la salida en `md` contiene el
  texto entero de `detalle`, con «FIN-DETALLE»
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C1 · un longtext de 12.000 llega entero al documento»
- **C2** · Dado `normalizeValue` · Cuando recibe un campo `longtext` con `TEXTO(30001, "Z")` y otro con `TEXTO(50000, "Z")`
  · Entonces devuelve textos de 30.001 y 50.000 caracteres que terminan en «Z»; y un campo `text` con 301 caracteres sigue
  devolviendo 300
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C2 · normalizeValue no corta un longtext»
- **C3** · Dado la sesión de un editor · Cuando hace `POST catalogs/lugares` con `{ nombre: "Lugar Dos", detalle: TEXTO(30001, "Z") }`
  y `PATCH catalogs/lugares/<id de Lugar Uno>` con `{ detalle: TEXTO(30001, "Z") }` · Entonces las dos responden 400 con
  `error` = «Detalle: el texto tiene 30.001 caracteres y el máximo es 30.000. Acórtalo y vuelve a guardar.»; no existe
  ningún ítem «Lugar Dos» y «Lugar Uno» conserva su `detalle` y su `version`. Con `TEXTO(30000, "Z")` las mismas llamadas
  responden 201 y 200 y guardan los 30.000 caracteres
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C3 · el mantenedor rechaza más de 30.000 sin guardar»
- **C4** · Dado un trabajo de `doc` en `pendiente_revision` con `notas` = «Nota corta» · Cuando el editor hace
  `PATCH jobs/<id>/fields` con `{ changes: { nombre: { value: "Beatriz" }, notas: { value: TEXTO(30001, "Z") } } }` ·
  Entonces responde 400 con `error` = «Notas: el texto tiene 30.001 caracteres y el máximo es 30.000. Acórtalo y vuelve a
  guardar.»; `GET jobs/<id>` sigue con `nombre` y `notas` como antes y sin entradas nuevas en su `history`. Con
  `TEXTO(30000, "Z")` responde 200 y `notas` mide 30.000
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C4 · la revisión rechaza más de 30.000 sin guardar nada»
- **C5** · Dado un `gateway` de prueba con `configured: true` cuyo `chat` responde `{"fields":{"notas":{"value":<TEXTO(30001,"Z")>,"confidence":0.95}}}`
  (sin red) · Cuando se lee el trabajo · Entonces `job.fields.notas.value` mide 30.001, `requiresConfirmation` es `true`,
  `confirmed` es `false`, `note` = «El texto leído tiene 30.001 caracteres, más que el máximo de 30.000. Revísalo completo
  antes de confirmar.» y `app.pendingApproval(job).unconfirmed` contiene «Notas»; con un valor leído de 29.999, `note` no
  trae ese texto
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C5 · lo leído que se pasa queda entero y por confirmar»

*Personas en la matriz (núcleo).* Pack de `personas-en-matriz.test.ts`: campos `nombre` «Nombre» (alias «Nombre»),
`invitado.tiene` (boolean, por omisión «false»), `invitado.nombre` «Nombre del invitado» (text, `showIf` `invitado.tiene`
= «true») y `apoyo.nombre` «Nombre del apoyo» (text, alias «Apoyo»); mantenedor `emisores` («Emisor Uno»); plantilla fija
`doc` con `review: "required"`, `matrixBy: { catalog: "emisores" }`, campos `["nombre","invitado.tiene","invitado.nombre","apoyo.nombre"]`
y `requiredPeople: [{ field: "invitado.nombre", message: "Mensaje de prueba: falta el invitado" }, { field: "apoyo.nombre", message: "Mensaje de prueba: falta el apoyo" }]`;
y `doc-libre`, igual pero con `review: "optional"`. Las matrices se suben y se dejan vigentes por las rutas de RF-58.
- **C6** · Dado la vigente «{nombre} {apoyo.nombre}» de «Emisor Uno» y un trabajo de `doc` leído · Cuando el editor guarda
  `invitado.tiene` = «true», `invitado.nombre` = «Luis Ejemplo» y `apoyo.nombre` = «Ana Ejemplo» · Entonces `job.issues`
  trae `{ level: "error", field: "invitado.nombre", message: "Mensaje de prueba: falta el invitado" }`, ninguno con
  «Mensaje de prueba: falta el apoyo», y `app.pendingApproval(job).errors` contiene «Mensaje de prueba: falta el invitado»
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C6 · la revisión avisa la persona que la matriz no trae»
- **C7** · Dado el trabajo de C6 con todo lo demás confirmado · Cuando el editor hace `POST jobs/<id>/approve` · Entonces
  responde 409 con `code` «revision_incompleta» y un `error` que contiene «Mensaje de prueba: falta el invitado»; el
  trabajo sigue `pendiente_revision` y `outputs` vacío
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C7 · aprobar se rechaza y no genera»
- **C8** · Dado el trabajo de C7 · Cuando el admin sube «{nombre} {#invitado.tiene}{invitado.nombre}{/invitado.tiene} {apoyo.nombre}»
  para «Emisor Uno», la deja vigente y el editor hace `POST jobs/<id>/approve` sin guardar nada antes · Entonces responde 200,
  el trabajo llega a `generada` y la salida en `md` contiene «Luis Ejemplo» y «Ana Ejemplo»
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C8 · aprobar compara con la matriz vigente de ese momento»
- **C9** · Dado un trabajo revisado sin avisos con la vigente «{nombre} {invitado.nombre} {apoyo.nombre}» y `apoyo.nombre`
  = «Ana Ejemplo» · Cuando el admin deja vigente otra matriz de «Emisor Uno», «{nombre} {invitado.nombre}», y el editor
  aprueba · Entonces responde 409 con un `error` que contiene «Mensaje de prueba: falta el apoyo» y `outputs` sigue vacío
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C9 · el cambio de matriz después de revisar también se detecta»
- **C10** · Dado la vigente «{nombre}» de «Emisor Uno» y un trabajo de `doc-libre` cuya muestra dice «Nombre: Ana» y
  «Apoyo: Ana Ejemplo» · Cuando se procesa · Entonces termina en `error_generacion` con `error` = «Mensaje de prueba: falta
  el apoyo» y `outputs` vacío
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C10 · generar sin revisión tampoco crea el documento»
- **C11** · Dado la vigente «{nombre}» · Cuando se aprueba (a) un trabajo con `invitado.tiene` = «false» e
  `invitado.nombre` = «Luis Ejemplo» guardado de antes y `apoyo.nombre` vacío · Entonces no hay aviso de persona y llega a
  `generada`; y (b) con la vigente «{nombre} {#invitado.tiene}{invitado.nombre}{/invitado.tiene} {apoyo.nombre}» y las dos
  personas presentes, también llega a `generada` sin avisos de persona
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C11 · sin la persona o con su etiqueta se genera como hoy»
- **C12** · Dado `doc` sin ninguna matriz vigente y las dos personas presentes · Cuando se aprueba · Entonces termina en
  `error_generacion` con el texto de RF-58 («No hay una matriz vigente para Emisor Uno. Súbela en Plantillas.») y no con un
  mensaje de persona; y `pnpm --filter @capabase/core test -- matrices integracion-escritura` sigue en verde sin cambiar
  esos dos archivos
  · **Verifica:** `capabase_core/test/personas-en-matriz.test.ts` › «C12 · sin matriz vigente manda RF-58» y ese comando

*Lo guardado antes (núcleo)*
- **C13** · Dado un trabajo insertado directo en la colección `jobs` con la forma de hoy (sin propiedades nuevas, `issues: []`,
  `notas` de 4.000 caracteres) y un ítem de `lugares` insertado con `detalle` de 4.000 · Cuando se pide `GET jobs/<id>`, se
  confirma `nombre` con `PATCH jobs/<id>/fields` y se cambia el `nombre` del ítem con `PATCH catalogs/lugares/<id>` ·
  Entonces las tres responden 200, `notas` y `detalle` siguen midiendo 4.000 y el trabajo y el ítem no traen ninguna
  propiedad que antes no tenían salvo las que esas dos llamadas ya cambiaban hoy (`fields.nombre`, `issues`, `version`,
  `updatedAt`)
  · **Verifica:** `capabase_core/test/texto-largo.test.ts` › «C13 · lo guardado antes abre sin migración» · **Issue:** `issue.md:37` (C6)

*Nicho jurídico* (pack real, `MemoryStore`, carpeta temporal, `LocalGateway`; la operación de `muestras/Operación de
ejemplo` revisada como en `tests/flujo-escritura.test.ts`, con datos inventados para las personas)
- **C14** · Dado `capausuario_nicho_juridico/lib/pack.ts` · Cuando se importa `pack` · Entonces la plantilla `escritura` trae
  `requiredPeople` igual a, en este orden: `fiador.nombre` → «La operación tiene fiador, pero la matriz no lo incluye. Sube
  una matriz con su cláusula o quita al fiador.»; `comprador2.nombre` → «La operación tiene segundo comprador, pero la
  matriz no lo incluye. Sube una matriz con su cláusula o quita al segundo comprador.»; `mandatario.nombre` → «La operación
  tiene mandatario, pero la matriz no lo incluye. Sube una matriz con su cláusula o quita al mandatario.»; cada `field`
  está en `fields` de `escritura`; y ninguna otra plantilla trae `requiredPeople`
  · **Verifica:** `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` › «C14 · la escritura declara las personas que no pueden faltar»
- **C15** · Dado la vigente de la mutuaria de la operación = Word «{comprador.nombre} {comprador2.nombre} {mandatario.nombre}»
  y la operación con `fiador.tiene` = «true» y `fiador.nombre` = «Luis Ejemplo» · Cuando se guarda en la revisión y luego se
  aprueba · Entonces `job.issues` trae el error de `fiador.nombre` con el texto de C14, aprobar responde 409 con un `error`
  que lo contiene y `outputs` sigue vacío
  · **Verifica:** `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` › «C15 · fiador sin su etiqueta: aviso y sin documento» · **Issue:** `issue.md:34` (C3)
- **C16** · Dado lo de C15 pero (a) con `comprador2.tiene` = «true», `comprador2.nombre` = «Pedro Ejemplo» y la vigente
  «{comprador.nombre} {fiador.nombre} {mandatario.nombre}», y (b) con `mandatario.nombre` = «Marta Ejemplo» y la vigente
  «{comprador.nombre} {fiador.nombre} {comprador2.nombre}» · Cuando se guarda y se aprueba · Entonces (a) avisa y rechaza
  con el texto del segundo comprador y (b) con el del mandatario, en los dos casos sin salida
  · **Verifica:** `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` › «C16 · segundo comprador y mandatario se comportan igual» · **Issue:** `issue.md:35` (C4)
- **C17** · Dado la vigente = `plantillas/escritura-compraventa-mutuo.docx` y la operación con un fiador completo
  (`fiador.nombre` = «Luis Ejemplo», con los demás datos obligatorios del fiador inventados) · Cuando se aprueba · Entonces
  llega a `generada`, sin avisos de persona, y la escritura en `md` contiene «FIANZA Y CODEUDA SOLIDARIA» y «Luis Ejemplo»;
  y `tests/flujo-escritura.test.ts` (operación sin fiador) sigue en verde sin cambiarlo
  · **Verifica:** `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` › «C17 · con la etiqueta o sin la persona se genera como hoy» y `pnpm --filter capausuario_nicho_juridico test -- flujo-escritura` en verde · **Issue:** `issue.md:36` (C5)
- **C18** · Dado el proyecto de ejemplo «Condominio Los Aromos Etapa 1» con `antecedentes` = 12.000 caracteres inventados que
  terminan en «FIN DE ANTECEDENTES DE PRUEBA» (guardado con `updateCatalogItem`) y la vigente de C17 · Cuando se procesa,
  revisa y aprueba la operación de muestras con ese proyecto · Entonces la escritura en `md` contiene esos 12.000
  caracteres enteros, con la marca final
  · **Verifica:** `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` › «C18 · los antecedentes largos salen completos» · **Issue:** `issue.md:32` (C1)

*Pantalla de revisión* (sin DOM: el nicho no tiene jsdom y agregarlo es una dependencia nueva; se comprueba la fuente,
como `.fabrica/tareas/65/01-spec-RF-58.md` C26)
- **C19** · Dado las fuentes de `components/review/field-row.tsx`, `app/(app)/operaciones/[id]/revision/page.tsx` e
  `app/(app)/operaciones/[id]/informe-final/page.tsx` · Cuando se leen · Entonces `FieldRowProps` declara
  `saveError?: string` y `FieldRow` lo pinta dentro del elemento con `id={descId}`; las dos páginas pasan `saveError=` a
  `<FieldRow` y ninguna contiene `.finally(() => after?.())` (el borrador se limpia solo cuando `api.reviewFields`
  resuelve); y la fuente de `revision/page.tsx` sigue conteniendo «Guardando…» y «Aprobando…» (Regla D sin cambios)
  · **Verifica:** `capausuario_nicho_juridico/tests/revision-conserva-borrador.test.ts` › «C19 · un error al guardar deja el borrador y el mensaje en la fila del dato» · **Issue:** `issue.md:25, 33` (C2)

*Documentos y límites*
- **C20** · Dado la rama · Cuando se busca en `capabase_core/docs/CONTRATO-UI.md` · Entonces `30.000` aparece 2 o más veces
  (fila de `PATCH jobs/:id/fields` y fila de `catalogs`) y `requiredPeople` 1 o más (fila de `POST jobs/:id/approve`); hoy
  los dos dan 0 (Grep, 29-dic-2026)
  · **Verifica:** `grep -c "30.000" capabase_core/docs/CONTRATO-UI.md` y `grep -c "requiredPeople" capabase_core/docs/CONTRATO-UI.md`
- **C21** · Dado la rama · Cuando se corre `grep -rniE "fiador|mandatari|segundo comprador|comprador2" capabase_core/src --include=*.ts`
  · Entonces la única línea es el comentario que ya existía, `capabase_core/src/render/docx.ts:83` (ADR-045: el rubro vive
  en el pack)
  · **Verifica:** ese comando
- **C22** · Dado la rama · Cuando se corre `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'`
  · Entonces la salida está vacía (`issue.md:28`: el nicho genérico sigue igual)
  · **Verifica:** ese comando

Camino de error: C3 y C4 (400 literal), C5 (aviso de lectura), C7, C9, C15 y C16 (409 con el aviso), C10 y C12
(`error_generacion`), C19 (error junto al dato). Regla D: no hay botón nuevo; la revisión conserva «Guardando…» y
«Aprobando…» (C19) y el formulario del mantenedor ya deshabilita «Guardar» con «Guardando…» (`mantenedores/page.tsx:327-329`).

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Lo suben `capabase_core/src/engine/values.ts`, `capabase_core/src/engine/capabase.ts`
  (`riesgo.reglas_proyecto` `capabase_core/src/engine/**`) y `capabase_core/src/plantillas/matrices.ts`
  (`capabase_core/src/plantillas/**`): afectan a todos los nichos. Nunca auto-merge. Si el constructor tocara
  `capabase_core/src/api/**` (no debería: no hay rutas nuevas), seguiría alto.
- **Riesgo de datos:** sin colección nueva ni migración. Las escrituras son las de hoy (`jobs`: `fields`, `issues`,
  `status`, `error`; `catalog_items`: `data`, `version`); el 400 impide escribir. Sin orquestador. Desde este cambio, una
  operación con fiador, segundo comprador o mandatario cuya matriz vigente no trae su etiqueta deja de generar: es lo que
  pide el issue, y en `dev` las matrices son ficticias (ADR-048).
- **Riesgo de seguridad:** el 400 no repite el texto recibido (solo el rótulo del campo, el largo y el máximo). El cuerpo
  JSON de esas rutas sigue sin tope propio (resto conocido de RO-110); 30.000 caracteres caben en lo de hoy.
- **S1** · Texto del 400 (patrón «{rótulo}: …» de los 400 del núcleo, `capabase.ts:1363, 1370`): «{rótulo del campo}: el
  texto tiene {largo} caracteres y el máximo es 30.000. Acórtalo y vuelve a guardar.», con el largo en miles con punto
  (es-CL). Si una petición trae varios campos que se pasan, el 400 nombra el primero en el orden de la petición · el issue
  pide «el nombre del campo, el largo y el máximo» sin texto literal (`issue.md:25`); P1.
- **S2** · Texto de `note` de una lectura que se pasa: «El texto leído tiene {largo} caracteres, más que el máximo de
  30.000. Revísalo completo antes de confirmar.» El valor queda entero (no se corta) y la persona puede confirmarlo tal
  cual; si lo edita, vale el 400 de S1 · `issue.md:25` («queda para revisión con su aviso, no recortado»); P1, P4.
- **S3** · Los textos del segundo comprador y del mandatario siguen el literal del fiador cambiando solo la persona ·
  `issue.md:26` (literal del fiador) y `issue.md:35` («se comporta igual»).
- **S4** · Persona presente = su campo de nombre está activo (`isFieldActive`) y tiene valor; así el fiador y el segundo
  comprador dependen de su interruptor y el mandatario de tener nombre, sin un interruptor nuevo · `lib/pack.ts:63-107`.
- **S5** · «Trae su etiqueta» = el Word de la matriz elegida tiene una etiqueta igual al campo, leída de sus bytes (no de
  `missingTags`: ahí `tieneMandatario` da por presente a `mandatario.nombre`, `lib/pack.ts:340`, y el issue pide la
  etiqueta de nombre, `issue.md:26`). Así sirve igual para las matrices subidas antes (C13 / `issue.md:37`).
- **S6** · La comparación se hace solo con una matriz subida y vigente que `matrices.elegir` elige para el trabajo. Sin
  matriz manda el error de RF-58 (C12); el modelo de ejemplo de la muestra no se compara (trae las tres etiquetas,
  `construir-plantilla.mjs:36, 60, 89`).
- **S7** · El aviso se guarda en `job.issues` con nivel `error`: la revisión ya lo muestra en «Avisos de los cruces de
  datos» y en la fila del dato, y deshabilita «Aprobar y generar» (`revision/page.tsx:263, 305-333, 378, 436`); por eso la
  pantalla no necesita otro cambio para C3 del issue. Se recalcula al terminar la lectura, en cada guardado de la revisión
  y al aprobar; si la matriz cambia después de revisar, la pantalla lo refleja en el siguiente guardado (P2).
- **S8** · Sin la persona declarada, una plantilla sin `requiredPeople` o un pack sin él (el genérico) se comporta como hoy.
- **Comandos sin correr:** esta sesión no tuvo terminal; los conteos de C20–C21 y la premisa se midieron con Grep
  (equivalente) y C22 queda para el auditor. Quien construya corre C21 y C22 antes de cerrar.

## 7. Preguntas abiertas
- P1 · ¿Los textos de S1 (400) y S2 (aviso de lectura larga) quedan así? · **Bloquea:** no · **Se resuelve con:** el
  responsable en el issue; mientras, valen S1 y S2 (`issue.md:43`, «supuesto más simple»).
- P2 · ¿El aviso de persona debe recalcularse también al abrir la revisión (sin guardar nada), para que un cambio de matriz
  hecho después se vea de inmediato? · **Bloquea:** no · **Se resuelve con:** el responsable; hoy aprobar sí compara con la
  matriz del momento (C8, C9) y el aviso se pone al día con cualquier guardado.
- P3 · El issue junta dos arreglos (texto largo y personas en la matriz) y cita RF-59, RF-61 y RN-10: se construyen juntos
  como pide el issue. ¿Prefieres partirlo en dos tareas? · **Bloquea:** no · **Se resuelve con:** el responsable
  (recepción, «Dudas» 5).
- P4 · Una lectura de más de 30.000 queda entera y confirmable (S2). ¿Debe en cambio obligar a acortarla antes de aprobar?
  · **Bloquea:** no · **Se resuelve con:** el responsable; el issue solo dice «queda para revisión con su aviso, no
  recortado» (`issue.md:25`).

## 8. Fuera de la Spec
- El máximo de 30.000 caracteres para `longtext`, el 400 al pasarlo y el aviso de una lectura larga: la Spec no fija largo
  alguno; entran al alcance porque los fija el responsable en el issue (`issue.md:25`). Queda pendiente escribirlo en la Spec
  (captura de esta etapa).
- Que una persona presente sin su etiqueta impida aprobar y generar: la Spec solo pide informar lo que falta al subir
  (RF-58) y que la escritura considere al segundo comprador, al fiador y al mandatario (RF-59, RF-60); la regla de bloqueo
  y su texto vienen del issue (`issue.md:26-28`). Queda pendiente para la Spec (captura).
- Un contador de caracteres o un tope en los campos de la pantalla: el issue no lo pide.
