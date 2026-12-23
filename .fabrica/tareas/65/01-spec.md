# Spec · bloque 5/9 · origen y confianza por dato (tarea 65)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-65 · C1». -->

- **Bloque:** 5/9 · **RF:** RF-65 · **Base:** no

---

<!-- 01-spec-RF-65.md -->
# Spec · tarea 65 · bloque 5 · RF-65 Origen y confianza por dato

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 (tanda, bloque 5 «origen y confianza por dato»)
- **Vuelta de specs:** rehecha con las «Respuestas» de `issue.md` (RF-65 · P1 y P2), 23-dic-2026.

## 1. Objetivo
Cada dato que la app lee de un insumo guarda, además del documento y la cita que ya guarda, la página y un nivel
(alto, medio, bajo) que calcula el núcleo con tres reglas fijas, sin IA. Un dato de nivel bajo exige que una persona lo
confirme. En la revisión del nicho jurídico el editor ve el nivel de cada dato, los de nivel bajo aparecen primero, y al
pulsar el dato el visor abre ese documento en esa página con el fragmento resaltado o, si es una imagen, muestra la imagen.

## 2. Contexto (fuentes)
- Spec §1.13 · **RF-65** (leída por el mapa: `docs/brain/spec-mapa.md`, fila RF-65 → línea 195, sin ⚠).
- Spec §1.13 · **RN-12** (solo muestras ficticias en pruebas) · **RN-11** (nada sale sin aprobación de una persona).
- ADR-009 (la IA solo lee; el nivel sale de reglas, no de la IA) · ADR-010 (nada se inventa; una cita que no está en el
  documento no cuenta como literal; nada se aprueba sin persona) · ADR-045 (el núcleo sin términos del rubro) · ADR-002
  (lo genérico al núcleo; las pantallas del dominio, al nicho).
- RO-99 (`docs/brain/reglas/tests.md`: lo que solo agrega no rompe pruebas viejas) · RO-86 (no leer `idea_base/`).
- Pedido: `issue.md:16` (Notas: supuesto más simple escrito en la spec; los datos guardados abren sin migración; pantallas
  con componentes existentes y a 375 px sin desborde; lo genérico en el núcleo; el nicho genérico sigue igual). Sin adjuntos.
- **Respuestas** (`issue.md` §Respuestas, líneas 25-26):
  - RF-65 · P1: «sí, los textos quedan así» → «Nivel alto», «Nivel medio», «Nivel bajo», «Página N» e «Imagen de {archivo}»
    quedan fijos (C13).
  - RF-65 · P2: «Un dato de nivel bajo exige confirmación de una persona, aunque su confidence sea 0.7 o más» → regla nueva
    en el núcleo (§3 SÍ, C16); reemplaza el supuesto S9 de la vuelta anterior, que dejaba la confirmación igual.
- Código medido (FA-48, 23-dic-2026): RF-65 **no existe**. `capabase_core/src/engine/` solo tiene `capabase.ts`, `data.ts`
  y `values.ts` (no hay `provenance.ts`); `FieldState` no tiene `page` ni `level` (`capabase_core/src/types.ts:65-80`).
  - Ya existe: `FieldState` guarda `sourceFileId`, `sourceName`, `quote` y una `confidence` numérica 0..1; la llenan el
    lector local (`findField`, `capabase_core/src/ai/heuristic.ts:34`) y la IA (`extractFields`,
    `capabase_core/src/engine/capabase.ts:1409`). La confirmación se decide en `capabase.ts:1458`
    (`humanReview`, origen leído con `confidence < 0.7`, o requerido sin valor, solo si el campo está activo) y
    `pendingApproval` (`capabase.ts:1515`) lista los activos con `requiresConfirmation` sin `confirmed`. La pantalla marca
    pendiente todo `requiresConfirmation` (`components/review/field-row.tsx:81-83`, `revision/page.tsx:107`). El visor
    resalta la cita en el texto leído (`findQuote`, `components/review/source-viewer.tsx:20`) y pulsar «Leído de …» abre
    ese archivo (`showSource`, `revision/page.tsx:173`).
  - Falta: la página (el lector de PDF ya marca cada página con `[Página N]`, `capabase_core/src/readers/index.ts:63`,
    pero nadie la guarda); el nivel por reglas; que el nivel bajo pida confirmación; el orden de la revisión (hoy sigue el
    orden del pack, `revision/page.tsx:112-118`); abrir una imagen (hoy el visor dice «No hay texto legible…»,
    `source-viewer.tsx:149`); y un dato que la IA leyó de una imagen queda sin `sourceFileId` porque solo se busca entre
    los documentos con texto (`capabase.ts:1438`).
- Specs hermanas leídas: `01-spec-RF-59.md` (§2 y §6 ya cuentan con RF-65 · P2: un `comprador2.*` sin valor no recibe
  nivel, así que su C3 sigue), `01-spec-RF-63.md` y `01-spec-RF-64.md` (§3 NO de ambas dejan a RF-65 página, fragmento y
  nivel), `01-spec-INT-1.md` (une RF-65 · C1, C2, C4, C5, C14, S4, S5 y S6; esos números no cambian). Grep `→ #65` en
  `.fabrica/tareas/`: nada dejado a RF-65.

## 3. Alcance
**SÍ**
- Núcleo, genérico: tipo `ReadingLevel = "alto" | "medio" | "bajo"` y dos campos opcionales en `FieldState`: `page?: number`
  y `level?: ReadingLevel`. Los registros guardados sin ellos abren igual.
- Núcleo, módulo puro `capabase_core/src/engine/provenance.ts`: `pageOf(text, quote)`, `validFormat(field, value)`,
  `sameValue(field, a, b)` y `readingLevel({ literal, validFormat, agreement })` (formas exactas en §5).
- Al leer (`extractFields`), cada dato leído (origen `ai` o `heuristic` con valor) guarda `page` y `level`:
  - página: la de la marca `[Página N]` previa a la cita en el texto de su documento; en una imagen, 1; sin marcas o sin
    cita encontrada, sin `page`;
  - nivel: cuenta de las tres reglas de RF-65 — coincidencia literal de la cita con el texto de su documento, formato
    válido del valor, y acuerdo entre documentos (ningún otro documento leído da, con el lector local, un valor distinto
    para ese dato): 3 → `alto`, 2 → `medio`, 0 o 1 → `bajo`.
- Al leer, un dato activo con `level` «bajo» queda con `requiresConfirmation: true` aunque su `confidence` sea 0.7 o más;
  las demás causas de confirmación de `capabase.ts:1458` siguen igual y un campo inactivo sigue sin pedirla.
  (Respuesta RF-65 · P2.)
- Un dato que la IA leyó de una imagen guarda el `sourceFileId` de ese archivo (buscado por nombre en los archivos de la
  operación).
- Los datos que no se leyeron (origen `catalog`, `default`, `user`, o sin valor) no reciben `level` ni `page`.
- Nicho jurídico, revisión: cada dato leído muestra su nivel («Nivel alto», «Nivel medio», «Nivel bajo»); los datos se
  ordenan bajo → medio → alto → sin nivel antes de agruparse, así el primer grupo y el primer dato de cada grupo son los de
  nivel más bajo (y «Siguiente pendiente» sigue ese orden). El dato bajo pendiente se ve como cualquier pendiente: la
  pantalla ya marca todo `requiresConfirmation` sin `confirmed`.
- Nicho jurídico, visor: pulsar el dato abre su documento; muestra «Página N» junto a la cita, resalta el fragmento buscándolo
  primero dentro de esa página, «Abrir original» lleva `#page=N` si el archivo es PDF, y un archivo de imagen se muestra
  como imagen (`<img>` con texto alternativo) en vez del aviso de texto ilegible. A 375 px sin desborde.
- Documentar en `capabase_core/docs/CONTRATO-UI.md` (paso 4 «Revisión») `page`, `level` y que `level` «bajo» pide
  confirmación.

**NO**
- IA para calcular el nivel o la página, o cambiar el prompt de lectura (`capabase_core/src/ai/prompts.ts`).
- Cambiar `findField` (`heuristic.ts`), cómo se elige el valor principal de cada dato, la `confidence` numérica, la regla
  `confidence < 0.7` (sigue pidiendo confirmación) o el aviso «Lectura dudosa (…% de seguridad)» de `field-row.tsx` y
  `isDoubtful` de `lib/field-values.ts` (S9).
- Recalcular el nivel o la confirmación por nivel en `reviewFields` o en registros guardados: la regla corre al leer (S11).
- Dibujar el PDF dentro de la app (pdf.js u otra dependencia nueva): el visor sigue mostrando el texto leído.
- Mostrar dos valores de documentos distintos y elegir uno: es RF-64 (→ #65 RF-64, bloque 4 · Spec §1.13; está en el SÍ de
  `01-spec-RF-64.md`).
- Páginas que no se pudieron leer y tipo corregible: es RF-63 (→ #65 RF-63, bloque 3 · Spec §1.13; SÍ de
  `01-spec-RF-63.md`); no se toca `capabase_core/src/readers/index.ts`.
- El origen «mantenedor» de los datos de proyecto y unidad: es RF-61 (→ #65 RF-61, bloque 1 · Spec §1.13; SÍ de
  `01-spec-RF-61.md`).
- Borrar `level` o `page` al corregir un dato a mano (la pantalla ya no los usa, S6), migrar datos guardados, cambiar el
  nicho genérico o `capa_estructura_sass/`, refactor de `FieldRow` o `SourceViewer` más allá de lo de RF-65.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `ReadingLevel`; `FieldState.page?` y `FieldState.level?` |
| `capabase_core/src/engine/provenance.ts` | crear | `pageOf`, `validFormat`, `sameValue`, `readingLevel` (puros, sin dependencias de Node) |
| `capabase_core/src/engine/capabase.ts` | modificar | `extractFields` guarda `page` y `level`; nivel bajo → `requiresConfirmation`; `sourceFileId` de una imagen leída por la IA |
| `capabase_core/src/engine/cross-check.ts` | modificar | solo si hace falta exportar su igualdad por tipo (RF-64) para que `sameValue` la reutilice en vez de duplicarla |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | `page`, `level` y la confirmación del nivel bajo en el paso 4 «Revisión» |
| `capabase_core/test/origen-confianza.test.ts` | crear | C1 a C8 y C16 |
| `capausuario_nicho_juridico/lib/nivel-lectura.ts` | crear | `nivelDe`, `ordenarPorNivel`, `rangoDeCita`, `enlaceOriginal`, `esImagen`, `TEXTOS_NIVEL`, `etiquetaPagina`, `textoImagen` |
| `capausuario_nicho_juridico/lib/nivel-lectura.test.ts` | crear | C9 a C13 |
| `capausuario_nicho_juridico/components/review/field-row.tsx` | modificar | insignia de nivel del dato |
| `capausuario_nicho_juridico/components/review/source-viewer.tsx` | modificar | prop `page`; «Página N»; rango dentro de la página; `#page=N`; imagen |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` | modificar | ordenar con `ordenarPorNivel` antes de agrupar; pasar `page` al visor |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Formas fijadas para que el probador escriba las pruebas antes de construir:
`pageOf(text: string, quote: string | undefined): number | undefined` ·
`validFormat(field: FieldDef, value: FieldValue): boolean` · `sameValue(field: FieldDef, a: string, b: string): boolean` ·
`readingLevel(r: { literal: boolean; validFormat: boolean; agreement: boolean }): ReadingLevel`, todas en
`capabase_core/src/engine/provenance.ts`. Todos los datos de prueba son inventados (RN-12).

Pack de prueba de C4 a C8 y C16: tipos `orden` y `resumen` (keywords iguales al id); campos `cliente.nombre` (text, alias
«Nombre»), `cliente.rut` (rut, etiqueta «RUT del cliente», alias «RUT»), `precio` (money, etiqueta «Precio», `unit` «UF»,
`decimals` 2, alias «Precio»), `tasa` (percent, alias «Tasa»), `tieneFiador` (boolean, alias «Fiador», `defaultValue`
«false») y `fiador.rut` (rut, etiqueta «RUT del fiador», alias «RUT Fiador», `showIf: { key: "tieneFiador", equals: "true" }`);
plantilla `escritura` `fixed`, `review: "required"`, con esos seis campos y `renderBlocks` simple. Sin IA (`LocalGateway`)
salvo en C7 y C16. Los `.txt` llevan las marcas `[Página N]` tal como las escribe el lector de PDF (`readers/index.ts:63`).
Ningún `.txt` de C4 a C8 trae «RUT Fiador», así que `fiador.rut` queda sin valor ni nivel en ellos.

- **C1** · Dado `T = "[Página 1]\nNombre: Ana\n\n[Página 2]\nPrecio: 2.400,00 UF"` · Cuando se llama `pageOf` · Entonces
  `pageOf(T, "Precio: 2.400,00 UF")` es `2`; `pageOf(T, "precio:   2.400,00 uf")` es `2` (sin distinguir mayúsculas ni
  espacios repetidos); `pageOf(T, "Nombre: Ana")` es `1`; `pageOf(T, "Precio: 9.999,00 UF")`, `pageOf(T, undefined)`,
  `pageOf(T, "")` y `pageOf("Precio: 2.400,00 UF", "Precio: 2.400,00 UF")` (texto sin marcas) son `undefined`.
  · **Verifica:** `capabase_core/test/origen-confianza.test.ts` › «C1 · la página sale de la marca previa a la cita»
- **C2** · Dado los campos del pack de prueba y un `enum` con `options` «Soltero(a)», «Casado(a)» y un `date` · Cuando se
  llaman `validFormat` y `sameValue` · Entonces `validFormat` da `true` para rut «12.345.678-5», money «2400.5», percent
  «4.5», date «2026-01-23», enum «Casado(a)», boolean «true» y text «Ana Prueba»; y `false` para rut «12.345.678-9»,
  money «2400 UF», date «fecha por definir», enum «Viudo», boolean «quizá», text «   » y `null`. `sameValue` da `true`
  para rut «12.345.678-5» / «12345678-5», money «2400» / «2400.00» (`equalDecimals`) y text «MARÍA  Pérez» / «maria perez»;
  y `false` para money «2400» / «2450» y date «2026-01-23» / «2026-01-24».
  · **Verifica:** `capabase_core/test/origen-confianza.test.ts` › «C2 · formato válido e igualdad por tipo»
- **C3** · Dado las 8 combinaciones de `{ literal, validFormat, agreement }` · Cuando se llama `readingLevel` · Entonces las
  tres en `true` dan `"alto"`; cada una de las tres con exactamente un `false` da `"medio"`; las que tienen dos o tres
  `false` dan `"bajo"`.
  · **Verifica:** `capabase_core/test/origen-confianza.test.ts` › «C3 · el nivel cuenta las tres reglas»
- **C4** · Dado una operación con `orden.txt` = `"[Página 1]\nRUT: 12.345.678-5\n\n[Página 2]\nPrecio: 2.400,00 UF\nTasa: 4,5%"`
  y `resumen.txt` = `"Nombre: Ana Prueba\nPrecio: 2.400,00 UF"` · Cuando `app.process` termina en `pendiente_revision` ·
  Entonces `job.fields.precio` tiene `value` «2400», `origin` «heuristic», `sourceName` «orden.txt», `quote` «Precio:
  2.400,00 UF», `page` 2 y `level` «alto»; `job.fields["cliente.rut"]` tiene `page` 1 y `level` «alto»;
  `job.fields["cliente.nombre"]` tiene `sourceName` «resumen.txt», `level` «alto» y no tiene `page` (texto sin marcas);
  `job.fields.tieneFiador` (origen `default`) no tiene `level` ni `page`.
  · **Verifica:** `capabase_core/test/origen-confianza.test.ts` › «C4 · cada dato leído guarda documento, página, fragmento y nivel»
- **C5** · Dado la operación de C4 pero con `resumen.txt` = `"Nombre: Ana Prueba\nPrecio: 2.450,00 UF"` · Cuando
  `app.process` termina · Entonces `job.fields.precio` tiene `value` «2400», `sourceName` «orden.txt», `page` 2 y `level`
  «medio» (cita literal y formato válido, pero otro documento da otro valor).
  · **Verifica:** `capabase_core/test/origen-confianza.test.ts` › «C5 · un desacuerdo entre documentos baja a medio»
- **C6** · Dado (a) una operación con `orden.txt` = `"[Página 1]\nRUT: 12.345.678-9"` y `resumen.txt` = `"RUT: 11.111.111-1"`,
  y (b) otra con solo ese `orden.txt` · Cuando `app.process` termina en cada una · Entonces en (a)
  `job.fields["cliente.rut"]` tiene `value` «12.345.678-9», `level` «bajo» (solo cumple la cita literal) y
  `requiresConfirmation: true`; en (b) `level` «medio» (dígito verificador inválido, sin desacuerdo).
  · **Verifica:** `capabase_core/test/origen-confianza.test.ts` › «C6 · formato inválido y desacuerdo dan bajo»
- **C7** · Dado un gateway doble con `configured: true` (como el de `capabase_core/test/archivos-servidos.test.ts:243`) que
  responde `{"fields":{"precio":{"value":"2.400,00","source":"orden.txt","quote":"Precio: 2.400,00 UF","confidence":0.9},"cliente.nombre":{"value":"Ana Prueba","source":"orden.txt","quote":"Nombre: Ana Inventada","confidence":0.9},"cliente.rut":{"value":"12.345.678-5","source":"foto.jpg","quote":"RUT 12.345.678-5","confidence":0.8}}}`,
  y una operación con `orden.txt` = `"[Página 1]\nNombre: Ana Prueba\n\n[Página 2]\nPrecio: 2.400,00 UF"` y `foto.jpg` con
  bytes de firma JPEG válida (como `FIRMA_JPG`, `archivos-servidos.test.ts:22`) · Cuando `app.process` termina · Entonces
  `job.fields.precio` tiene `origin` «ai», `page` 2 y `level` «alto»; `job.fields["cliente.nombre"]` tiene `level` «medio»
  y no tiene `page` (la cita no está en el texto); `job.fields["cliente.rut"]` tiene `sourceFileId` igual al id de
  `foto.jpg`, `page` 1 y `level` «medio» (una imagen no tiene texto para la cita literal).
  · **Verifica:** `capabase_core/test/origen-confianza.test.ts` › «C7 · lectura con IA: página, nivel y la imagen como documento»
- **C8** · Dado una operación guardada en el almacén en `pendiente_revision` cuyos `fields` no tienen `page` ni `level`
  (registro anterior a RF-65) y cuyo `precio` tiene `requiresConfirmation: false` · Cuando se llama `app.getJob` y después
  `app.reviewFields(s, id, { tasa: { value: "5" } })` · Entonces ninguna de las dos lanza, ningún campo gana `level` ni
  `page`, y `precio` sigue con `requiresConfirmation: false`.
  · **Verifica:** `capabase_core/test/origen-confianza.test.ts` › «C8 · los datos guardados abren sin migración»
- **C9** · Dado estados de campo · Cuando se llama `nivelDe(state)` de `lib/nivel-lectura.ts` · Entonces
  `{ origin: "heuristic", value: "2400", level: "bajo" }` → «bajo»; `{ origin: "ai", value: "2400", level: "alto" }` →
  «alto»; `{ origin: "user", value: "2400", level: "bajo" }` → `undefined`; `{ origin: "ai", value: null, level: "bajo" }`
  → `undefined`; `{ origin: "heuristic", value: "2400" }` sin `level` → `undefined`; `undefined` → `undefined` (los demás
  campos de `FieldState` con cualquier valor).
  · **Verifica:** `capausuario_nicho_juridico/lib/nivel-lectura.test.ts` › «C9 · solo un dato leído tiene nivel»
- **C10** · Dado los campos `a`, `b`, `c`, `d`, `e` en ese orden y un `job.fields` con `a` heuristic «alto», `b` catalog
  (sin nivel), `c` heuristic «bajo», `d` ai «medio», `e` ai «bajo» · Cuando se llama `ordenarPorNivel(campos, job)` ·
  Entonces devuelve las claves `["c", "e", "d", "a", "b"]`; con un `job.fields` sin ningún `level` devuelve el mismo orden
  de entrada; y en ambos casos el arreglo de entrada no cambia.
  · **Verifica:** `capausuario_nicho_juridico/lib/nivel-lectura.test.ts` › «C10 · la revisión ordena primero los de nivel bajo»
- **C11** · Dado `T = "[Página 1]\nPrecio: 2.400,00 UF\n\n[Página 2]\nPrecio: 2.400,00 UF"` y `q = "Precio: 2.400,00 UF"` ·
  Cuando se llama `rangoDeCita(T, q, página)` · Entonces con página 2 devuelve `[T.lastIndexOf("Precio"), T.lastIndexOf("Precio") + 19]`;
  con página `undefined` o 3 (inexistente) devuelve `[T.indexOf("Precio"), T.indexOf("Precio") + 19]`; con la cita
  «Precio: 9.999,00 UF» o `undefined`, `null`. Fuera de la página, la búsqueda tolera espacios, saltos de línea y
  mayúsculas como `findQuote` hoy (`source-viewer.tsx:20`).
  · **Verifica:** `capausuario_nicho_juridico/lib/nivel-lectura.test.ts` › «C11 · el fragmento se resalta en su página»
- **C12** · Dado `u = "/api/jobs/job_1/files/fil_1"` · Cuando se llaman `enlaceOriginal` y `esImagen` · Entonces
  `enlaceOriginal(u, "orden.pdf", 2)` y `enlaceOriginal(u, "ORDEN.PDF", 2)` son `u + "#page=2"`;
  `enlaceOriginal(u, "orden.docx", 2)` y `enlaceOriginal(u, "orden.pdf", undefined)` son `u`; `esImagen` es `true` para
  «foto.jpg», «foto.JPEG», «foto.png», «foto.webp» y `false` para «orden.pdf» y «orden.txt».
  · **Verifica:** `capausuario_nicho_juridico/lib/nivel-lectura.test.ts` › «C12 · el original abre en la página y la imagen se reconoce»
- **C13** · Dado `lib/nivel-lectura.ts` · Cuando se leen sus textos · Entonces `TEXTOS_NIVEL` es exactamente
  `{ alto: "Nivel alto", medio: "Nivel medio", bajo: "Nivel bajo" }`, `etiquetaPagina(2)` es «Página 2» y
  `textoImagen("foto.jpg")` es «Imagen de foto.jpg».
  · **Respuesta:** issue.md §Respuestas RF-65 · P1
  · **Verifica:** `capausuario_nicho_juridico/lib/nivel-lectura.test.ts` › «C13 · textos del nivel, la página y la imagen»
- **C14** · Dado la revisión de una operación con datos de nivel bajo, medio y alto, una cita en la página 2 de un PDF y un
  dato leído de una imagen · Cuando la persona la abre y pulsa «Leído de …» en un dato · Entonces cada dato leído muestra la
  insignia de `TEXTOS_NIVEL[nivelDe(state)]` y los demás no muestran insignia de nivel; los grupos y datos salen en el orden
  de `ordenarPorNivel`; el visor muestra `etiquetaPagina(page)` junto a la cita, resalta con `rangoDeCita(texto, cita, page)`,
  «Abrir original» usa `enlaceOriginal(…)`, y un archivo con `esImagen(nombre)` se muestra con `<img>` y `alt`
  `textoImagen(nombre)`.
  · **Verifica:** no se prueba con vitest: el nicho no tiene entorno DOM y agregarlo es una dependencia nueva (§3 NO).
  Comandos: `pnpm --filter capausuario_nicho_juridico typecheck` sin errores; Grep de `nivelDe` y `TEXTOS_NIVEL` en
  `capausuario_nicho_juridico/components/review/field-row.tsx` → al menos una línea cada uno; Grep de `rangoDeCita`,
  `enlaceOriginal`, `esImagen`, `etiquetaPagina`, `textoImagen` y `<img` en
  `capausuario_nicho_juridico/components/review/source-viewer.tsx` → al menos una línea cada uno, y de `function findQuote`
  → 0 líneas (pasa a `rangoDeCita`); Grep de `ordenarPorNivel` y `page=\{` en
  `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` → al menos una línea cada uno. Lo demás lo mira
  el revisor de UI en las capturas.
- **C15** · Dado los archivos tocados de la pantalla · Cuando se busca color fijo o ancho fijo · Entonces Grep de
  `\b(bg|text|border)-(red|green|blue|yellow|gray|slate|zinc|neutral|amber|emerald|rose|white|black)(-\d+)?\b|w-\[\d{3,}px\]`
  en `capausuario_nicho_juridico/components/review/field-row.tsx`, `capausuario_nicho_juridico/components/review/source-viewer.tsx`
  y `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` → sin coincidencias (colores del tema, nada
  que desborde a 375 px; hoy los tres dan 0, medido).
  · **Verifica:** el Grep indicado.
- **C16** · Dado un gateway doble con `configured: true` (como el de C7) que responde
  `{"fields":{"precio":{"value":"2.400,00","source":"orden.txt","quote":"Precio: 2.400,00 UF","confidence":0.9},"cliente.rut":{"value":"12.345.678-9","source":"foto.jpg","quote":"RUT 12.345.678-9","confidence":0.7},"fiador.rut":{"value":"12.345.678-9","source":"foto.jpg","quote":"RUT Fiador 12.345.678-9","confidence":0.9}}}`,
  y una operación con `orden.txt` = `"[Página 1]\nPrecio: 2.400,00 UF"` y `foto.jpg` con bytes de firma JPEG válida
  · Cuando `app.process` termina en `pendiente_revision` · Entonces `job.fields["cliente.rut"]` tiene `confidence` 0.7,
  `level` «bajo» (imagen sin cita literal y dígito verificador inválido), `requiresConfirmation: true` y `confirmed: false`;
  `job.fields.precio` tiene `level` «alto» y `requiresConfirmation: false`; `job.fields["fiador.rut"]` tiene `level` «bajo»
  y `requiresConfirmation: false` (campo inactivo: `tieneFiador` vale «false» por defecto); y `app.pendingApproval(job).unconfirmed`
  contiene «RUT del cliente» y no contiene «Precio» ni «RUT del fiador».
  · **Respuesta:** issue.md §Respuestas RF-65 · P2
  · **Verifica:** `capabase_core/test/origen-confianza.test.ts` › «C16 · un dato de nivel bajo exige confirmación aunque su confidence sea 0.7 o más»
- **C17** · Dado `capabase_core/docs/CONTRATO-UI.md` · Cuando se busca lo nuevo del paso 4 «Revisión» · Entonces Grep de
  `` `page` `` → al menos una línea; Grep de `` `level` `` → al menos una línea; y Grep de
  `` `level`.*bajo.*requiresConfirmation|requiresConfirmation.*`level`.*bajo `` → al menos una línea (hoy los tres dan 0,
  medido el 23-dic-2026).
  · **Verifica:** los tres Grep indicados sobre `capabase_core/docs/CONTRATO-UI.md`; además
  `git diff origin/dev...HEAD -- capabase_core/docs/CONTRATO-UI.md ':(exclude).fabrica'` muestra solo líneas del paso 4.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/**` (skill `reglas-proyecto` §Qué mira cada agente y
  `riesgo.reglas_proyecto` de `factory.config.json`): nunca auto-merge. No toca `src/api/**`, rutas, despliegue,
  `package.json` ni lockfile; nada de este bloque lo sube más (ya es el máximo).
- **Riesgo · datos:** escribe en la base solo dentro del registro de la operación (`page`, `level` y `requiresConfirmation`
  de cada `FieldState`, al leer). Sin orquestador ni correo, sin borrar nada. Los registros viejos abren igual (C8): los
  campos nuevos son opcionales y la regla del nivel no corre sobre lo guardado.
- **Riesgo · funcional (por la respuesta P2):** más datos pasan a pedir confirmación, así que una operación puede tardar
  más en quedar lista para aprobar. Con el lector local un dato bajo con `confidence` ≥ 0.7 es raro (la cita sale del
  propio texto); con la IA aparece cuando la fuente es una imagen y el formato no calza. Si una prueba existente que lista
  pendientes (`capabase_core/test/core.test.ts:268`, `capausuario_nicho_juridico/tests/flujo-escritura.test.ts:69`,
  `tests/informe-final.test.ts:82` y `:164`) cambia, es por esta regla: el constructor lo informa en `03-construccion.md`
  y no la ajusta para esconderlo (RO-99).
- **Riesgo · seguridad:** sin rutas nuevas. La imagen se pide por la ruta que ya existe (`api.fileUrl`, servida `inline`
  solo si los bytes calzan con su tipo, `capabase_core/src/util/file-type.ts:60`); la CSP de la app ya admite `img-src 'self'`.
- **Riesgo · funcional:** «acuerdo entre documentos» con el lector local puede dar desacuerdos falsos si otro documento usa
  el mismo rótulo para otra cosa (más datos en «medio»); un PDF escaneado que solo lee la IA no tiene texto, así que no hay
  página ni cita literal (queda en «medio» o «bajo», y si queda «bajo» pide confirmación).
- **Riesgo · duplicación:** RF-64 (bloque 4) compara valores por tipo en `cross-check.ts`; si al construir este bloque esa
  igualdad ya está exportada, `sameValue` la reutiliza (fila condicional de §4).
- **S1** · Nivel = cuántas de las tres reglas se cumplen: 3 → alto, 2 → medio, 0–1 → bajo · fuente: RF-65 («calculado con
  reglas: coincidencia literal con el texto, formato válido y acuerdo entre documentos», sin fórmula) e `issue.md:16`
  (supuesto más simple).
- **S2** · «Coincidencia literal» = la cita (`quote`) aparece en el texto de su documento sin contar mayúsculas, tildes ni
  espacios repetidos (`normalizeText`); sin cita o sin texto (imagen, escaneado), no se cumple · fuente: RF-65 y la
  verificación anti-invención que ya existe (`capabase.ts:1441`).
- **S3** · «Formato válido» = las mismas comprobaciones de `validate` (`capabase_core/src/engine/data.ts:97-99`: RUT con
  dígito verificador, número canónico) más fecha `AAAA-MM-DD`, booleano `true`/`false`, opción del `enum` y texto no vacío
  · fuente: RF-65 y `data.ts`.
- **S4** · «Acuerdo entre documentos» = ningún otro documento leído da, con el lector local (`findField` documento por
  documento), un valor distinto según `sameValue`; si solo un documento trae el dato, hay acuerdo · fuente: RF-65 y
  ADR-009 (reglas fijas, sin IA).
- **S5** · Página = la marca `[Página N]` que el lector de PDF ya escribe; una imagen es su página 1; Word, planillas y
  texto sin marcas no tienen página y el visor solo resalta el fragmento · fuente: `readers/index.ts:63` y RF-65 («o, en
  una imagen, la página»).
- **S6** · Solo un «dato leído» (origen `ai` o `heuristic` con valor) tiene nivel; uno corregido a mano pasa a `user` y la
  pantalla deja de mostrar su nivel aunque el registro lo conserve · fuente: RF-65 «Cada dato leído».
- **S7** · «Ordena primero los de nivel bajo» = orden estable bajo → medio → alto → sin nivel aplicado antes de agrupar;
  cada grupo aparece donde está su primer dato · fuente: RF-65 y `revision/page.tsx:112-118`.
- **S8** · «Abre el documento en esa página» = el visor de texto que ya existe salta al fragmento dentro de esa página y
  muestra «Página N»; el PDF original se abre con `#page=N` en el visor del navegador · fuente: `source-viewer.tsx` y §3 NO
  (sin dependencia nueva).
- **S9** · El nivel bajo se suma como causa de confirmación; la `confidence` numérica, la regla `< 0.7` y el aviso «Lectura
  dudosa» quedan como están (un dato bajo con `confidence` ≥ 0.7 se ve pendiente y con «Nivel bajo», sin «Lectura dudosa»)
  · fuente: issue.md §Respuestas RF-65 · P2 (solo agrega la exigencia) y `lib/field-values.ts:53-56`.
- **S10** · Los textos de C13 no tienen literal en la Spec; siguen la skill `reglas-proyecto` §Mensajes y el responsable
  los aceptó · fuente: issue.md §Respuestas RF-65 · P1.
- **S11** · La confirmación por nivel se decide al leer (`extractFields`), igual que la de `confidence < 0.7`;
  `reviewFields` no la recalcula (hoy solo recalcula `humanReview`, requerido sin valor y campo inactivo,
  `capabase.ts:1504-1510`), así que confirmar o corregir el dato la resuelve como cualquier otra · fuente: `capabase.ts:1458`
  y `issue.md:16` (supuesto más simple; datos guardados sin migración).

## 7. Preguntas abiertas
- Ninguna. P1 y P2 de la vuelta anterior quedaron respondidas en `issue.md` §Respuestas y aplicadas en C13 y C16.

## 8. Fuera de la Spec
- Nada: lo que el issue pide para RF-65 está en RF-65 y en sus respuestas; las notas generales del issue (datos guardados,
  375 px, núcleo genérico) entran como restricciones citadas en §2.
