# Spec · tarea 46 · Que toda ruta que recibe archivos o avisos de internet tenga un tope de tamaño

Estado: LISTA

- **Interfaz:** APP | fabrica-saas-documental (`capabase_core`, sin pantalla) · **Tipo:** test · **Scope:** fabrica-saas-documental · **Issue:** #46

## 1. Objetivo
Cerrar con pruebas la lección `api/cuerpo-sin-tope`: que **cada** ruta del handler del núcleo que recibe un archivo
quede probada con un cuerpo mayor al tope (413 sin leerlo entero) y que una ruta nueva que lea el cuerpo sin tope, o
que reciba un archivo sin sumarse a la prueba, haga fallar la suite. Es para quien cambia `capabase_core/src/api/handler.ts`
(todos los nichos): hoy tres rutas de archivo no tienen esa prueba.

## 2. Contexto (fuentes)
- RO-110 · «Todo cuerpo que llega de internet se acota antes de leerlo» (`docs/brain/reglas/capa-servidor.md:13`): lector
  con tope (`formularioConTope`, `cuerpoDeArchivo`, `textoNotificacion`, todos sobre `bytesConTope`); nunca
  `formData()`, `req.text()` ni `arrayBuffer()` directos; con `content-length` mayor, 413 sin leer nada; sin esa
  cabecera, lectura por trozos cortada al pasar el tope, también 413.
- RO-118 · la sesión y el rol van antes del tope (`docs/brain/reglas/capa-servidor.md:24`).
- Issue #46 (`issue.md:18-22`): «una prueba del handler (capabase_core/test/) que mande a cada ruta que lee formData() o
  el texto del cuerpo un cuerpo mayor al tope y espere el rechazo sin leerlo entero; o un chequeo […] que busque
  formData() y req.text() en capabase_core/src/api/handler.ts sin un tope antes». Esta spec toma las dos ideas dentro
  de `capabase_core/test/` (sin tocar la fábrica).
- Spec del producto: ninguna §. El issue no nombra RF ni RN y no pide comportamiento nuevo. ⚠ El comentario de cabecera
  de `capabase_core/test/topes-cuerpo.test.ts` y de `handler.ts` cita «#63 RF-22», que en el mapa (`docs/brain/spec-mapa.md:75`,
  §1.6) es otra cosa; esta spec no cita RF-22 y no toca esos comentarios.
- Texto del 413 de archivo: `textoTope` (`capabase_core/src/util/misc.ts:97`), con `maxFileBytes` = 1 048 576 →
  «Supera el máximo de 1 MB por archivo».

**Premisa medida (FA-48), 29-dic-2026 en `dev`:** el handler ya acota todo lo que recibe archivos y avisos. Lo que falta
es la prueba de tres rutas y el guardia contra una ruta futura:

| Ruta | Lector (`handler.ts`) | Prueba de tope hoy |
|---|---|---|
| `PUT` y `POST templates/:id/docx` | `formularioConTope` (:505, `subirPlantilla`) | `topes-cuerpo.test.ts` C1 y C3 |
| `POST templates/:id/matrices` | `formularioConTope` (:608) | **ninguna** |
| `POST templates/:id/intake` | `formularioConTope` (:623) | solo `content-length` (`ingreso.test.ts:258`), sin flujo ni `bodyUsed` |
| `POST jobs/:id/files` | `formularioConTope` (:652) | `topes-cuerpo.test.ts` C1, C3, C6, C7 |
| `POST jobs/:id/closing/files` | `formularioConTope` (:694) | **ninguna** |
| `POST jobs/:id/compare` | `formularioConTope` (:707) | `topes-cuerpo.test.ts` C1 y C3 |
| `PUT plataforma/payments/:id/invoice` | `cuerpoDeArchivo` (:835) | `topes-cuerpo.test.ts` C1, C3, C4 |
| `POST cobro/:proveedor/notificacion` | `textoNotificacion` (:474) | `cobro-notificacion-tope.test.ts` C14–C17 |
| `POST entrada/correo/:secreto` | `textoNotificacion` (:485, 1 MB) | `correo-entrada.test.ts:331-346` |

Búsqueda de lecturas directas en `capabase_core/src` (`\b(req|request)\.(formData|text|arrayBuffer|blob)\(`): una sola
coincidencia, `handler.ts:181`, y es un **comentario** (`// como \`req.text()\``). `.formData()` aparece solo en
`handler.ts:212` (`formularioDe`) y `req.body` solo en `handler.ts:151-152` (`bytesConTope`).

## 3. Alcance
**SÍ**
- Probar con `content-length` sobre el tope las tres rutas de archivo sin esa prueba: `POST templates/:id/matrices`,
  `POST templates/:id/intake` y `POST jobs/:id/closing/files` (413, texto del tope, cuerpo sin leer, nada guardado).
- Probar las mismas tres rutas con el cuerpo por trozos sin `content-length` (413, corte antes de leerlo entero, nada guardado).
- Una prueba que lee el código de `capabase_core/src/api/handler.ts` y falla si una línea de código (no un comentario)
  lee el cuerpo de la petición sin tope: `req.formData()`, `req.text()`, `req.arrayBuffer()`, `req.blob()`, un
  `.formData()` fuera de `formularioDe` o un `req.body` fuera de `bytesConTope`.
- Una prueba que cuenta en `handler.ts` los sitios que leen un archivo o un aviso y falla si el número cambia sin que
  cambie la lista de rutas probadas (para que una ruta de archivo nueva entre a la prueba de tope).

**NO**
- Cambiar `capabase_core/src/api/handler.ts` ni otro archivo de `capabase_core/src/`: ya acota (premisa medida); si una
  prueba de esta spec sale roja contra el código actual, es un hallazgo para `<responsable>`, no un cambio de paso.
- El «chequeo del gate» del issue en `scripts/fabrica/**` o `.github/**`: es de la fábrica y ningún agente de la tarea
  lo escribe (referencia §Candado por agente); la prueba de vitest de esta spec cumple la primera opción del issue (`issue.md:22`).
- Corregir RO-110 en `docs/brain/reglas/capa-servidor.md` (punteros `:84` y `handler.ts:149` viejos, «Resto conocido»
  en parte superado por `bodyAcotado`): riesgo alto (`docs/brain/reglas/**`) y lo cuida el bibliotecario; va como
  `dato_brain_falso` en la captura de esta etapa.
- Acotar las rutas JSON que leen con `body()` (`handler.ts:221`, `req.json()`): el issue pide archivos y avisos
  (`issue.md:1`, `:22`), no JSON; RO-110 lo anota como resto conocido y el libro mayor lo lleva como lección aparte
  (`api/json-publico-sin-tope`, sin issue con número).
- El 500 de una subida cortada a mitad (resto conocido de RO-110).
- Renombrar, mover o reescribir los casos C1–C7 de #63 de `topes-cuerpo.test.ts`, ni su comentario de cabecera
  («#63 RF-22»); duplicar ahí las pruebas de los avisos, que ya viven en `cobro-notificacion-tope.test.ts` y
  `correo-entrada.test.ts`.
- Una dependencia nueva o un archivo de ayudantes nuevo en `capabase_core/test/ayudantes/`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/topes-cuerpo.test.ts` | modificar | un `describe` nuevo «#46 · cada ruta que recibe un archivo o un aviso tiene su tope» con C1..C4; el `mundo()` suma una plantilla con `intake` y las tres rutas nuevas, sin cambiar las cinco de #63 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 46`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio** (solo lo propio de esta tarea). Todos en `capabase_core/test/topes-cuerpo.test.ts`, dentro del
`describe` «#46 · cada ruta que recibe un archivo o un aviso tiene su tope», con el mundo de la prueba (base en memoria,
almacenamiento en carpeta temporal, `maxFileBytes` = 1 048 576, cuenta recién creada en prueba por «Ana Prueba», que es
admin; datos inventados, RO-86). Se corren con
`pnpm --filter @capabase/core exec vitest run test/topes-cuerpo.test.ts -t "#46"`: 4 pruebas pasan, 0 fallan.

- **C1** · Dado un trabajo creado por Ana, la plantilla `t` y una segunda plantilla del pack con `intake`
  (`{ titleField, groupField }` inventados) · Cuando, con la cookie de Ana, se manda un multipart con un archivo de
  texto en su campo (`file` para `POST templates/t/matrices` y `POST templates/<plantilla con intake>/intake`; `files`
  para `POST jobs/<id>/closing/files`) y la cabecera `content-length: 1114113` · Entonces las tres responden 413 con el
  cuerpo exacto `{"error":"Supera el máximo de 1 MB por archivo"}`, `req.bodyUsed` es `false` en las tres,
  `app.storage.put` no se llamó y `GET jobs/<id>` devuelve `files: []`
  · **Verifica:** `capabase_core/test/topes-cuerpo.test.ts` › «#46 · …» › «C1 · con content-length sobre el tope matrices, intake y cierre responden 413 sin leer el cuerpo»
- **C2** · Dado el mismo mundo · Cuando a cada una de esas tres rutas se manda, sin `content-length`, un flujo de 64
  trozos de 65 536 bytes que juntos forman un multipart con un solo archivo en su campo · Entonces las tres responden
  413 con `{"error":"Supera el máximo de 1 MB por archivo"}`, el flujo entregó como máximo 24 trozos en cada una (corte
  antes de leerlo entero), `app.storage.put` no se llamó y `GET jobs/<id>` devuelve `files: []`
  · **Verifica:** `capabase_core/test/topes-cuerpo.test.ts` › «#46 · …» › «C2 · sin content-length matrices, intake y cierre cortan el cuerpo al pasar el tope y responden 413»
- **C3** · Dado el texto de `capabase_core/src/api/handler.ts` leído desde la prueba, sin sus comentarios (`// …` y
  `/* … */`) · Cuando la prueba busca lecturas del cuerpo sin tope · Entonces: (a) no hay ninguna llamada
  `req.formData(`, `req.text(`, `req.arrayBuffer(` ni `req.blob(`; (b) `.formData()` aparece una sola vez y es dentro
  de la función `formularioDe`; (c) `req.body` aparece solo dentro de la función `bytesConTope`. Y el mismo buscador,
  aplicado a un texto inventado `const f = await req.formData();`, devuelve 1 hallazgo, y aplicado a
  `// como \`req.text()\``, devuelve 0 (el guardia no es vacío y no confunde el comentario de `handler.ts:181`)
  · **Verifica:** `capabase_core/test/topes-cuerpo.test.ts` › «#46 · …» › «C3 · el handler no lee el cuerpo de una petición sin tope»
- **C4** · Dado el mismo texto sin comentarios · Cuando la prueba cuenta las llamadas
  `await formularioConTope(req, app.maxFileBytes)` más `await cuerpoDeArchivo(req, app.maxFileBytes)` y las llamadas
  `await textoNotificacion(req` · Entonces son 7 y 2; la lista de rutas de archivo que recorren los casos de tope de este
  archivo (las cinco de #63 más las tres de C1) tiene 8 filas, una por ruta de la tabla de §2 con lector de archivo
  (PUT y POST `templates/:id/docx` comparten `subirPlantilla`); y si uno de los dos conteos no coincide, el mensaje de la
  falla dice que una ruta que recibe un archivo o un aviso se agregó o se quitó y que hay que sumarla a la prueba de tope
  · **Verifica:** `capabase_core/test/topes-cuerpo.test.ts` › «#46 · …» › «C4 · cada sitio que lee un archivo o un aviso tiene su ruta en la prueba de tope»

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. Sin escrituras a una base real ni al orquestador: `MemoryStore`, `LocalStorage` en una
  carpeta temporal que se borra en `afterEach`, sin red.
- **Seguridad:** la prueba no imprime cookies ni secretos; el secreto de la app es el fijo de prueba (`"s"`) ya presente.
- **Nivel esperado:** **bajo** (solo un test en `capabase_core/test/`). Lo subiría a **alto** tocar
  `capabase_core/src/api/**` (skill `reglas-proyecto` §Qué mira cada agente) o `docs/brain/reglas/**` (contrato de riesgo).
- **Pruebas en verde desde el inicio:** el código ya cumple (premisa medida en §2), así que C1–C4 se espera que pasen sin
  cambiar `src/`. Es una tarea de tipo test: el valor es el guardia de regresión. Si una sale roja contra el código actual,
  la ruta tiene un hueco real y se informa a `<responsable>` (cambio de riesgo alto, fuera de esta spec).
- **S1** · La cuenta recién creada (estado `prueba`) pasa `exigirCuentaActiva`: `POST jobs/:id/files` ya responde 200
  con ella (`topes-cuerpo.test.ts:208-221`, #63 C7); `matrices`, `intake` y `closing/files` usan la misma comprobación
  (`capabase_core/src/engine/capabase.ts:1623`, `:3117`, `:3855`).
- **S2** · Ana es admin (crear la cuenta da rol `admin`, `capabase.ts:904`), así pasa el rol de matrices (admin) y el de
  intake y cierre (editor) antes del tope (RO-118: rol antes del tope).
- **S3** · `POST templates/:id/intake` exige una plantilla del pack con `intake` antes de leer el archivo
  (`capabase.ts:1622-1627`); `titleField` y `groupField` no se validan antes del tope, así que valores inventados bastan.
- **S4** · `POST jobs/:id/closing/files` llega al tope antes de `addClosingFiles` (`handler.ts:693-694`), así que el
  pack de prueba no necesita una definición de cierre.
- **S5** · Las dos rutas de aviso ya tienen su prueba de tope con y sin `content-length` (`cobro-notificacion-tope.test.ts`
  C14–C17; `correo-entrada.test.ts:331-346`); C4 solo fija que siguen siendo dos.

## 7. Preguntas abiertas
- P1 · ¿Se quiere además el «chequeo del gate» en la fábrica (busca `formData()` y `req.text()` en `handler.ts`)? ·
  **Bloquea:** no · **Se resuelve con:** `issue.md:22` lo da como alternativa («o»); C3 cumple lo mismo como prueba del
  proyecto. Si se quiere en el gate, es una tarea de la fábrica con llave (referencia §Candado por agente, DF-107).
- P2 · ¿Se corrige RO-110 (punteros `:84` → `handler.ts:150`, `handler.ts:149` → `:221`, «Resto conocido» con
  `bodyAcotado`)? · **Bloquea:** no · **Se resuelve con:** el bibliotecario (carril `reglas`), con la captura
  `aprendizajes/01-redactor-spec.json` de esta etapa.

## 8. Fuera de la Spec
- Todo el pedido: es una lección de la fábrica (`api/cuerpo-sin-tope`) sobre RO-110, no un requisito de la Spec del
  producto. No agrega comportamiento: solo pruebas sobre lo que el handler ya hace.
- «Regla propuesta: RO-110» (`issue.md:22`): RO-110 ya existe con ese tema; no se crea otra regla.
