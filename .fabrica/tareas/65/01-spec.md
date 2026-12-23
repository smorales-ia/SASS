# Spec · bloque 3/9 · insumos completos (tarea 65)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-63 · C1». -->

- **Bloque:** 3/9 · **RF:** RF-63 · **Base:** no

---

<!-- 01-spec-RF-63.md -->
# Spec · tarea 65 · RF-63 · Insumos completos (bloque 3 de la tanda «Escritura»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 · **Bloque:** 3 «insumos completos»
- **Versión:** reescrita con las «Respuestas» del issue (DF-047). Ninguna respuesta es de RF-63 ni cambia este bloque (§2);
  los criterios conservan su número para que `01-spec-INT-1.md` los siga citando igual, y se agrega C27.

## 1. Objetivo
Quien prepara una operación del nicho jurídico (rol editor o admin) sabe al subir qué archivo no sirve y por qué
(dañado o con clave), ve y corrige el tipo de cada insumo, sabe qué página no se pudo leer antes de pasar a la revisión
y ve qué insumos exige la mutuaria de la operación, cuáles llegaron y cuáles faltan, con un correo listo para pedirlos que
la app no envía: lo manda la persona desde su programa de correo. Así la escritura no parte de insumos incompletos sin
que nadie se dé cuenta.

## 2. Contexto (fuentes)
- Spec §1.13 · **RF-63** (leída por el mapa: línea 193, sin ⚠). Sus cinco partes: (a) al subir se rechaza un archivo
  dañado o con clave, con su motivo; (b) cada archivo muestra su tipo, que se puede corregir; (c) si una página no se
  puede leer se indica cuál antes de seguir; (d) cada mutuaria define los insumos exigidos (por omisión, la ODE) y la
  operación muestra recibidos y faltantes; (e) prepara un correo para pedir los que faltan, que solo sale si la persona lo
  confirma.
- Spec §1.13 · RN-11 (nada sale de la app sin una persona) y RN-12 (solo muestras ficticias en pruebas).
- Spec §1.14 · RF-70, solo como precedente de «sin correo configurado se ofrece copiar el texto o abrir el programa de
  correo» (supuesto S7). RF-70 no entra a este bloque.
- ADR-010 (nada se envía sin confirmación humana) · ADR-045 (sin términos del rubro en lo común: lo jurídico va en
  `lib/pack.ts` y en las pantallas del nicho) · ADR-002 (lo que sirve a más de un nicho va al núcleo).
- RO-118 (`docs/brain/reglas/capa-servidor.md`: ruta nueva con su fila en `RUTAS`, su caso de aislamiento y el rol antes
  de escribir) · RO-110 (el cuerpo se acota antes de leerlo) · RO-86 (sin `idea_base/`).
- Issue #65, notas: «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» · «Pantallas con
  los componentes existentes, a 375 px sin desborde» · «Los datos ya guardados siguen abriendo sin migración manual» ·
  «usa solo `capausuario_nicho_juridico/muestras/`».
- **Respuestas del issue** (`issue.md` §Respuestas, 12 líneas): ninguna es «RF-63 · Pn» (la spec anterior no dejó
  preguntas). Revisadas una por una, ninguna cambia este bloque: RF-58 · P1/P2 (matrices), RF-61 · P1 (bancos y
  apoderados solo se mantienen), RF-64 · P1/P2 (cruces y segundo comprador), RF-65 · P1/P2 (nivel bajo exige
  confirmación), RF-66 · P1 (solo el lector local antes de crear: la revisión de C1–C4 también es local, sin IA), RF-66 ·
  P2, RF-21 · P1, RF-23 · P1 y INT-1 · P1 (etiquetas derivadas). Lo que no tocan queda igual (skill `spec-factory`
  §Respuestas).
- Recepción `00-recepcion.md` §Dudas 5 (el correo no depende de la tanda 4).
- Specs hermanas de la tanda leídas: `01-spec-RF-58.md` (C7: la prueba de solo lectura pasa de 24 a 26 rutas; cambia
  `aislamiento.test.ts`), `01-spec-RF-61.md` (mantenedor «Mutuarias» sin campos nuevos, §3 NO; cambia
  `mantenedores/page.tsx` con editores `refs`/`rows`; sin rutas nuevas), `01-spec-RF-64.md` y `01-spec-RF-65.md` (dejan a
  este bloque el tipo corregible y las páginas sin leer), `01-spec-RF-66.md` (§3 NO: al subir a la operación nueva rige lo
  que haga `POST jobs/:id/files`) y `01-spec-INT-1.md` (C1, C3, C4, C5, C13, C14 y C15 citan los C de esta spec por
  número). Grep `→ #65` en `.fabrica/tareas/`: nada se deja a este bloque.
- Código medido (FA-48), 23-dic-2026, ningún bloque construido:
  - `capabase_core/src/engine/capabase.ts:1153-1182` `addFiles` solo rechaza formato y tamaño; un archivo dañado o con
    clave se guarda y falla recién al leer (`readAll`, 1286-1329), con «No pudimos leer este archivo. Puede estar dañado
    o protegido con contraseña.» (`capabase_core/src/readers/index.ts:54`).
  - `StoredFile.documentType` (`capabase_core/src/types.ts`) lo pone el clasificador al leer (`capabase.ts:1311`) y la IA
    lo pisa (`capabase.ts:1386`); no hay ruta para corregirlo (`handler.ts:563-583` solo sube, sirve, lee texto y quita).
  - `readPdf` (`readers/index.ts:58-66`) ya separa el texto por página y usa el umbral de 40 caracteres sin espacios por
    página para `needsVision`; no guarda qué página quedó vacía.
  - `capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx` muestra la tarjeta «Insumos esperados»
    (línea 260) con los tipos de la plantilla (`required` = obligatoria), pasa sola a la revisión al terminar la lectura
    (líneas 43-52), ya muestra el motivo de un rechazo en la subida (`message: rej.reason`, línea 476) y hoy llama
    `api.cancel`, `api.process`, `api.fileUrl`, `api.removeFile`, `api.folderListing`, `api.importFromFolder` y
    `api.uploadFileWithProgress`.
  - El mantenedor «Mutuarias» (`capausuario_nicho_juridico/lib/pack.ts:390-415`) no tiene insumos exigidos; el único
    tipo `required: true` es la ODE (`pack.ts:375`).
  - Pruebas que suben bytes falsos por la ruta: `capabase_core/test/archivos-servidos.test.ts` C5 (`FIRMA_PDF`, línea
    20), C6 (`falso.pdf` con HTML) y C7 (`contrato.docx` con la firma ZIP), e `integracion-acceso-venta.test.ts` C17 (línea
    577). Las del nicho (`tests/flujo-escritura.test.ts:36`, `tests/informe-final.test.ts:46`) suben las muestras reales
    del repo (PDF y `.xlsx` hechos por script).

## 3. Alcance
**SÍ**
- (a) `POST jobs/:id/files` rechaza un `.pdf`, `.docx` o `.xlsx` con clave de apertura o dañado: no lo guarda (ni en las
  fuentes del trabajo ni en la carpeta de entrega) y lo devuelve en `rejected` con su motivo literal; lo demás del lote
  entra igual.
- (a) La pantalla de insumos sigue mostrando ese motivo bajo el archivo («No se subió»).
- (b) Ruta nueva `PATCH jobs/:id/files/:archivo` con `{ documentType }`: guarda el tipo corregido, lo marca como elegido
  por la persona y anota el cambio en la historia del trabajo; la lectura y la IA ya no lo pisan.
- (b) Cada archivo de la pantalla de insumos muestra su tipo en un selector que el editor puede cambiar (Regla D).
- (b) `api.setFileType` en el SDK y su fila en `capabase_core/docs/CONTRATO-UI.md`.
- (c) Al leer un PDF, el núcleo guarda en el archivo los números de las páginas que no se pudieron leer.
- (c) La pantalla muestra bajo el archivo qué páginas no se leyeron y, si hay alguna, no pasa sola a la revisión: muestra
  un aviso con cada archivo y sus páginas.
- (d) Campo «Insumos exigidos» en el mantenedor «Mutuarias», con una casilla por tipo de documento del pack; sin marcar
  ninguno, se exige la ODE.
- (d) La tarjeta lateral «Insumos esperados» pasa a «Insumos exigidos»: los de la mutuaria de la operación, en recibidos y
  faltantes.
- (e) Botón «Pedir los que faltan» que abre un diálogo con el asunto y el cuerpo del correo, «Copiar el texto» y «Abrir
  en mi correo»; la app no envía nada.
- Las pruebas existentes que hoy suben un PDF o un `.docx` falsos por la API pasan a usar archivos válidos o a dejar el
  archivo directo en el almacén (lo ya guardado antes de RF-63), sin cambiar lo que comprueban; las del nicho que suben
  las muestras siguen igual y en verde.

**NO**
- Revisar al tomar archivos de la carpeta (`POST jobs/:id/folder/import`): RF-63 dice «al subir». Queda igual.
- Revisar `.xls`, `.csv`, `.txt`, `.md`, `.json` ni imágenes al subir (supuesto S2). Una imagen con bytes que no calzan
  sigue como hoy (RF-45, `capabase.ts:1322`).
- Usar la lectura con IA para decidir si un archivo se rechaza: la revisión al subir es local.
- Volver a leer sola la operación al corregir un tipo: la persona usa «Volver a leer los datos», como hoy.
- Cambiar el diálogo «No vemos la ODE» ni la regla `required` de los tipos del pack.
- Enviar el correo desde la app, guardarlo o registrarlo; destinatarios: es RF-70 (tanda 4, Spec §1.14), y aquí no se
  construye nada de RF-70.
- Validaciones cruzadas entre documentos e «insumo de otra persona»: es RF-64 (bloque 4 de esta tanda · Spec §1.13).
- Origen y confianza por dato, abrir la página con el fragmento: es RF-65 (bloque 5 de esta tanda · Spec §1.13).
- Crear una operación soltando la ODE o en lote: es RF-66 (bloque 7 de esta tanda · Spec §1.13).
- Matrices por mutuaria y los mantenedores nuevos (bancos alzantes, apoderados), y los editores `refs`/`rows` de la
  pantalla Mantenedores: son RF-58 y RF-61 (bloque 1 de esta tanda · Spec §1.13); este bloque solo agrega un campo a
  «Mutuarias» y su casilla.
- El nicho genérico: sus pantallas no cambian (issue #65, notas). Lo del núcleo (rechazo al subir, ruta del tipo, páginas)
  le llega igual, por ser núcleo.
- Refactor de la pantalla de insumos fuera de lo que nombra esta spec; dependencias nuevas (pdfkit, docx, exceljs ya
  están en `capabase_core/package.json`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/readers/index.ts` | modificar | revisión de apertura al subir (clave o dañado) con sus dos motivos exportados; `readPdf` devuelve las páginas sin leer |
| `capabase_core/src/types.ts` | modificar | `StoredFile.unreadablePages?: number[]` y `StoredFile.documentTypeManual?: boolean` (opcionales: lo guardado abre igual) |
| `capabase_core/src/engine/capabase.ts` | modificar | `addFiles` rechaza con la revisión; método para corregir el tipo; `readAll` guarda las páginas sin leer y no pisa un tipo manual (tampoco la clasificación de la IA) |
| `capabase_core/src/api/handler.ts` | modificar | `PATCH jobs/:id/files/:archivo` |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("PATCH", "jobs/:id/files/:archivo")` |
| `capabase_core/src/client.ts` | modificar | `setFileType(id, fileId, documentType)` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | fila de la ruta nueva en la tabla de trabajos |
| `capabase_core/test/insumos.test.ts` | crear | C1–C10 |
| `capabase_core/test/aislamiento.test.ts` | modificar | caso «ajeno» de la ruta nueva y su clave en `CON_SESION` (RO-118, C11) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | la ruta nueva en `peticiones` y la cuenta de rutas de 26 a 27 (C11) |
| `capabase_core/test/archivos-servidos.test.ts` | modificar | C5 con un PDF válido; C6 y C7 dejan el archivo directo en el almacén (C12) |
| `capabase_core/test/integracion-acceso-venta.test.ts` | modificar | C17 sube un PDF válido (C12) |
| `capausuario_nicho_juridico/lib/insumos.ts` | crear | funciones puras de insumos exigidos, recibidos y faltantes, correo, páginas sin leer y el campo del mantenedor |
| `capausuario_nicho_juridico/lib/insumos.test.ts` | crear | C13–C19 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | campo `insumosExigidos` en el mantenedor `mutuarias` |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx` | modificar | selector de tipo, páginas sin leer, aviso sin pasar sola a la revisión, tarjeta «Insumos exigidos» y diálogo del correo |
| `capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx` | modificar | el campo `insumosExigidos` se edita con una casilla por tipo de documento |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/65/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066). Aquí no aplica: no toca plantillas.

**Del cambio** (datos inventados; PDF hechos con `pdfkit`, Word con `docx`, planillas con `exceljs`, todos ya en el núcleo;
almacén `MemoryStore`, archivos en una carpeta temporal y `LocalGateway` o un doble: nunca red ni base real. Motivos
literales, ver S1):
- `MOTIVO_CLAVE` = «El archivo está protegido con contraseña. Quítale la clave y vuelve a subirlo.»
- `MOTIVO_DANADO` = «El archivo está dañado y no se puede abrir. Revisa el original y vuelve a subirlo.»

*Núcleo: rechazo al subir (a)*
- **C1** · Dado un trabajo sin archivos de «Empresa Prueba» y su admin con sesión · Cuando sube por
  `POST jobs/:id/files` un `resolucion.pdf` hecho con `pdfkit` con `userPassword` (clave de apertura inventada) · Entonces
  responde 200, `rejected` es `[{ "name": "resolucion.pdf", "reason": MOTIVO_CLAVE }]`, `job.files` queda con 0 archivos,
  `job.status` sigue `borrador`, la historia del trabajo no tiene la acción «archivos agregados» y el almacenamiento no
  tiene ningún archivo bajo la carpeta `fuentes` del trabajo
  · **Verifica:** `capabase_core/test/insumos.test.ts` › «C1 · un PDF con clave de apertura se rechaza al subir con su motivo»
- **C2** · Dado el trabajo de C1 · Cuando el admin sube `contrato.docx` cuyos bytes empiezan con la firma de contenedor
  cifrado de Office `D0 CF 11 E0 A1 B1 1A E1` · Entonces `rejected` es `[{ "name": "contrato.docx", "reason": MOTIVO_CLAVE }]`
  y `job.files` queda con 0 archivos
  · **Verifica:** `capabase_core/test/insumos.test.ts` › «C2 · un Word cifrado se rechaza con el motivo de la clave»
- **C3** · Dado el trabajo de C1 · Cuando el admin sube, uno por petición, `falso.pdf` con el texto `<html>inventado</html>`,
  `roto.docx` con los bytes `50 4B 03 04` seguidos de `texto inventado`, y `planilla.xlsx` con el texto `no es una
  planilla` · Entonces cada respuesta trae en `rejected` su nombre con `MOTIVO_DANADO` y `job.files` queda con 0 archivos
  · **Verifica:** `capabase_core/test/insumos.test.ts` › «C3 · un PDF, Word o Excel dañado se rechaza con su motivo»
- **C4** · Dado el trabajo de C1 · Cuando el admin agrega con `app.addFiles` un lote con `ode.xlsx` válido (exceljs),
  `hoja.pdf` válido (pdfkit, una página con texto), `nota.docx` válido (docx), `datos.txt` y `resolucion.pdf` con clave ·
  Entonces `rejected` trae solo `resolucion.pdf` con `MOTIVO_CLAVE`, `job.files` trae los otros 4 nombres y `job.status`
  pasa a `documentos_cargados`
  · **Verifica:** `capabase_core/test/insumos.test.ts` › «C4 · en un lote solo se rechaza lo dañado o con clave»

*Núcleo: tipo corregible (b)*
- **C5** · Dado un trabajo con `nota.txt` subido por un editor y un pack de prueba con los tipos `ode` («Orden de prueba»,
  `required: true`) y `hoja-resumen` («Hoja resumen de prueba») · Cuando el editor llama
  `PATCH jobs/:id/files/:archivo` con `{ "documentType": "hoja-resumen" }` · Entonces responde 200 con el `Job`, ese
  archivo trae `documentType: "hoja-resumen"` y `documentTypeManual: true`, y el último evento de `audit` es
  `{ action: "tipo de archivo corregido", detail: "nota.txt: Hoja resumen de prueba", by: <correo del editor> }`
  · **Verifica:** `capabase_core/test/insumos.test.ts` › «C5 · el editor corrige el tipo de un archivo»
- **C6** · Dado el trabajo de C5 · Cuando el editor manda `{ "documentType": "inexistente" }`; un lector manda
  `{ "documentType": "ode" }`; el editor lo manda sobre `fil_inexistente`; y el editor lo manda con el trabajo en estado
  `extrayendo` · Entonces responden, en ese orden, 400 `{ "error": "Ese tipo de documento no existe." }`, 403
  `{ "error": "Tu rol no permite esta acción" }`, 404 `{ "error": "El archivo no existe" }` y 409
  `{ "error": "Espera a que termine el proceso en curso" }`, y en los cuatro casos el archivo y `audit` quedan iguales
  · **Verifica:** `capabase_core/test/insumos.test.ts` › «C6 · tipo inexistente, lector, archivo inexistente y proceso en curso no cambian nada»
- **C7** · Dado el trabajo de C5 con el tipo corregido a `hoja-resumen` y un orquestador doble (`configured: true`) que
  responde `{"fields":{},"classification":{"nota.txt":"ode"}}` · Cuando se procesa el trabajo (`app.process`) y termina
  la lectura · Entonces `nota.txt` sigue con `documentType: "hoja-resumen"` y `documentTypeManual: true`
  · **Verifica:** `capabase_core/test/insumos.test.ts` › «C7 · la lectura y la IA no pisan un tipo corregido»

*Núcleo: páginas sin leer (c), lo guardado y el SDK*
- **C8** · Dado un trabajo con `escrito.pdf` de 3 páginas hecho con `pdfkit`: las páginas 1 y 3 con 200 caracteres de texto
  cada una y la 2 sin texto, y `LocalGateway` · Cuando se procesa y termina la lectura · Entonces ese archivo trae
  `readStatus: "leido"` y `unreadablePages: [2]`; y un `completo.pdf` de 2 páginas con 200 caracteres cada una, leído en
  el mismo trabajo, no trae `unreadablePages` o lo trae como `[]`
  · **Verifica:** `capabase_core/test/insumos.test.ts` › «C8 · la lectura guarda qué páginas del PDF no se pudieron leer»
- **C9** · Dado un trabajo guardado antes de este cambio, con un archivo sin `unreadablePages` ni `documentTypeManual`
  (escrito directo en el almacén) · Cuando se pide `GET jobs/:id` · Entonces responde 200 con ese archivo igual a como se
  guardó
  · **Verifica:** `capabase_core/test/insumos.test.ts` › «C9 · lo guardado antes abre sin migración»
- **C10** · Dado `api` del SDK con `fetch` simulado que responde 200 con un `Job` · Cuando se llama
  `api.setFileType("job_1", "fil_1", "ode")` · Entonces `fetch` recibe una sola llamada a una URL que termina en
  `/jobs/job_1/files/fil_1`, con método `PATCH` y cuerpo `{"documentType":"ode"}`, y la promesa resuelve ese `Job`
  · **Verifica:** `capabase_core/test/insumos.test.ts` › «C10 · el SDK corrige el tipo con PATCH»
- **C11** · Dado `RUTAS` del núcleo con el bloque 1 ya construido · Cuando corren las pruebas de aislamiento y de solo
  lectura · Entonces `RUTAS` trae `{ metodo: "PATCH", patron: "jobs/:id/files/:archivo", sesion: true }`, la empresa B que
  la llama sobre un archivo de A recibe 404 sin cambios en A, la cuenta suspendida recibe 402 con el mismo cuerpo que las
  demás mutaciones, y `solo-lectura.test.ts` fija `toHaveLength(27)`: las 26 que deja RF-58 · C7 más esta
  · **Verifica:** `pnpm --filter @capabase/core test aislamiento solo-lectura` termina sin fallas, con
  «C1 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas y equipo responde 402» en verde, y
  `rg -n -g '!.fabrica' 'toHaveLength\(27\)|"PATCH jobs/:id/files/:archivo"' capabase_core/test/solo-lectura.test.ts`
  da una línea por cada patrón
- **C12** · Dado el cambio de C1–C4 · Cuando corren las pruebas de RF-45 · Entonces siguen comprobando lo mismo: el PDF
  de C5 de `archivos-servidos.test.ts` y el de C17 de `integracion-acceso-venta.test.ts` se suben válidos (pdfkit) y
  responden en línea; los `falso.pdf` (HTML) y `contrato.docx` (firma ZIP) de C6 y C7 se escriben directo en el almacén y
  el trabajo, como lo ya guardado, y se sirven como descarga
  · **Verifica:** `pnpm --filter @capabase/core test archivos-servidos integracion-acceso-venta` termina sin fallas

*Nicho jurídico: funciones puras (`lib/insumos.ts`)*
- **C13** · Dado `pack.documentTypes` del nicho jurídico filtrado por los tipos de la plantilla `escritura` · Cuando se
  llama `insumosExigidos(valor, tipos)` con `undefined`, con `""`, con `"hoja-resumen,resolucion-subsidio"`, con
  `"inexistente"` y con `"ode,inscripcion-cbr"` · Entonces devuelve los ids, en el orden de `tipos`: `["ode"]`, `["ode"]`,
  `["hoja-resumen","resolucion-subsidio"]`, `["ode"]` y `["ode"]` (un id fuera de la plantilla se ignora; sin ninguno
  válido, vale la ODE)
  · **Verifica:** `capausuario_nicho_juridico/lib/insumos.test.ts` › «C13 · la mutuaria define los insumos exigidos; por omisión, la ODE»
- **C14** · Dado exigidos `ode` y `hoja-resumen` y un trabajo con un archivo `ODE ejemplo.xlsx` sin `documentType` y otro
  `scan.pdf` con `documentType: "certificado"` · Cuando se llama `estadoInsumos(archivos, tipos, exigidos)` · Entonces
  devuelve `recibidos` con el tipo `ode` (reconocido por el nombre, igual que `docTypeOf` de `lib/documents.ts`),
  `faltantes` con `hoja-resumen` y `resumen` igual a «Recibidos: 1 de 2»
  · **Verifica:** `capausuario_nicho_juridico/lib/insumos.test.ts` › «C14 · recibidos y faltantes de la operación»
- **C15** · Dado el nombre de operación «Operación Prueba» y faltantes «Hoja resumen del crédito» y «Resolución del
  subsidio» · Cuando se llama `correoInsumosFaltantes("Operación Prueba", faltantes)` · Entonces `asunto` es «Insumos
  pendientes: Operación Prueba», `cuerpo` es exactamente
  `Hola:\n\nPara preparar la escritura de la operación Operación Prueba faltan estos documentos:\n- Hoja resumen del crédito\n- Resolución del subsidio\n\nPuedes enviarlos respondiendo a este correo.\n\nGracias.`
  y `mailto` es `"mailto:?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(cuerpo)` (sin destinatario)
  · **Verifica:** `capausuario_nicho_juridico/lib/insumos.test.ts` › «C15 · el correo para pedir lo que falta»
- **C16** · Dado páginas sin leer · Cuando se llama `textoPaginasSinLeer` con `[3]`, `[2, 5]` y `[2, 4, 5]` · Entonces
  devuelve «No se pudo leer la página 3.», «No se pudieron leer las páginas 2 y 5.» y «No se pudieron leer las páginas 2, 4
  y 5.»
  · **Verifica:** `capausuario_nicho_juridico/lib/insumos.test.ts` › «C16 · el texto de las páginas sin leer»
- **C17** · Dado una lista de archivos · Cuando se llama `pasarSolaALaRevision(archivos)` · Entonces devuelve `false` si
  algún archivo trae `unreadablePages` con al menos un número, y `true` si ninguno trae o todos traen `[]`
  · **Verifica:** `capausuario_nicho_juridico/lib/insumos.test.ts` › «C17 · con páginas sin leer no pasa sola a la revisión»
- **C18** · Dado el campo del mantenedor · Cuando se llama `escribirInsumosExigidos(["ode","hoja-resumen"])` y
  `leerInsumosExigidos(" ode, hoja-resumen,")` · Entonces devuelven `"ode,hoja-resumen"` y `["ode","hoja-resumen"]`; y
  `CAMPO_INSUMOS_EXIGIDOS` es `"insumosExigidos"`
  · **Verifica:** `capausuario_nicho_juridico/lib/insumos.test.ts` › «C18 · el campo guarda los ids separados por coma»
- **C19** · Dado el pack del nicho jurídico · Cuando se busca el mantenedor `mutuarias` · Entonces su último campo es
  `{ key: "insumosExigidos", label: "Insumos exigidos", type: "text", hint: "Si no marcas ninguno, se exige la ODE." }`,
  sin `required`, y antes de él siguen, en el mismo orden, `nombre`, `rut`, `domicilio`, `representante`,
  `representanteRut`, `personeria` y `correoVistoBueno`
  · **Verifica:** `capausuario_nicho_juridico/lib/insumos.test.ts` › «C19 · Mutuarias trae el campo de insumos exigidos»

*Nicho jurídico: pantallas (el nicho no tiene pruebas de componentes, solo de `lib/` y `tests/`: se miden con `rg`)*
- **C20** · Dado la pantalla de insumos con sesión de editor · Cuando cambia el tipo de un archivo en su selector · Entonces
  la pantalla llama `api.setFileType`, mientras espera el selector queda deshabilitado con el texto «Guardando…» junto a
  él, el selector se nombra «Tipo de documento de {nombre del archivo}» y, con error, se rehabilita con el tipo anterior y
  muestra `errorMessage(e)` en un aviso; un lector ve el tipo como texto, sin selector
  · **Verifica:** `rg -n -g '!.fabrica' 'api\.setFileType\(|Guardando…|Tipo de documento de' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx'`
  da al menos una línea por cada uno de los tres textos
- **C21** · Dado un archivo con `unreadablePages: [2]` y la lectura recién terminada · Cuando la pantalla de insumos recibe
  el trabajo en `pendiente_revision` · Entonces no pasa sola a la revisión (la condición usa `pasarSolaALaRevision`),
  muestra el aviso «Hay páginas que no pudimos leer» con la línea «{archivo}: {textoPaginasSinLeer}» por archivo y el
  texto «Revisa esas páginas o sube una copia legible antes de seguir a la revisión.», y bajo el archivo
  `textoPaginasSinLeer`; el botón «Ir a la revisión» sigue disponible
  · **Verifica:** `rg -n -g '!.fabrica' 'pasarSolaALaRevision\(|Hay páginas que no pudimos leer|sube una copia legible antes de seguir a la revisión|textoPaginasSinLeer\(' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx'`
  da al menos una línea por cada patrón
- **C22** · Dado una operación con mutuaria elegida · Cuando se abre la pantalla de insumos · Entonces la tarjeta lateral
  se titula «Insumos exigidos» (ya no «Insumos esperados»), los calcula con `insumosExigidos` sobre el campo de la
  mutuaria de `job.selections` (cargada con `api.listCatalog("mutuarias")`) y `estadoInsumos`, muestra su `resumen` y dos
  grupos «Recibidos» y «Faltan»; si la carga del mantenedor falla muestra `ErrorState` con el título «No pudimos cargar
  los insumos exigidos» y «Reintentar», sin lista, sin resumen y sin el botón del correo
  · **Verifica:** `rg -n -g '!.fabrica' 'Insumos exigidos|insumosExigidos\(|estadoInsumos\(|listCatalog\("mutuarias"\)|No pudimos cargar los insumos exigidos' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx'`
  da al menos una línea por cada patrón, y `rg -c -g '!.fabrica' 'Insumos esperados' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx'`
  no imprime nada (cero coincidencias)
- **C23** · Dado una operación con al menos un faltante y sesión de editor · Cuando pulsa «Pedir los que faltan» · Entonces
  se abre un diálogo titulado «Correo para pedir los insumos que faltan», con la descripción «La app no envía este correo:
  cópialo o ábrelo en tu programa de correo y envíalo tú.», el asunto y el cuerpo de `correoInsumosFaltantes`, un botón
  «Copiar el texto» (al copiar, aviso «Texto copiado.»; si falla, «Algo no salió bien. Inténtalo de nuevo.») y un enlace
  «Abrir en mi correo» con `href` igual a su `mailto`; el diálogo no llama a la API; sin faltantes o con rol lector, el
  botón no aparece
  · **Verifica:** `rg -n -g '!.fabrica' 'Pedir los que faltan|Correo para pedir los insumos que faltan|La app no envía este correo|Copiar el texto|Abrir en mi correo|correoInsumosFaltantes\(' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx'`
  da al menos una línea por cada patrón, y
  `rg -o -N -g '!.fabrica' 'api\.\w+' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx' | sort -u`
  imprime exactamente nueve líneas: las siete de hoy (`api.cancel`, `api.fileUrl`, `api.folderListing`,
  `api.importFromFolder`, `api.process`, `api.removeFile`, `api.uploadFileWithProgress`) más `api.listCatalog` y
  `api.setFileType` (RN-11, ADR-010: ninguna llamada nueva envía nada)
- **C24** · Dado el mantenedor «Mutuarias» abierto por un editor · Cuando edita una mutuaria · Entonces el campo
  `CAMPO_INSUMOS_EXIGIDOS` se muestra como una casilla (`Checkbox` de `components/ui`) por cada tipo de `pack.documentTypes`
  con su nombre, el texto «Si no marcas ninguno, se exige la ODE.» debajo, y al guardar manda el valor de
  `escribirInsumosExigidos`; con un lector las casillas quedan deshabilitadas
  · **Verifica:** `rg -n -g '!.fabrica' 'CAMPO_INSUMOS_EXIGIDOS|escribirInsumosExigidos\(|leerInsumosExigidos\(' 'capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx'`
  da al menos una línea por cada patrón
- **C25** · Dado las dos pantallas del nicho que cambian · Cuando se revisan sus líneas agregadas · Entonces ninguna trae
  un ancho fijo en px ni una clase de color fuera del tema (skill `stack-app` §Móvil: a 375 px nada se desborda)
  · **Verifica:** `git diff origin/dev...HEAD -- 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx' 'capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx' ':(exclude).fabrica'`
  no trae líneas agregadas que calcen con `w-\[\d+px\]|min-w-\[\d+px\]|(bg|text|border)-(red|green|blue|yellow|gray|slate)-\d`
- **C26** · Dado el contrato de la interfaz · Cuando se busca la ruta nueva · Entonces
  `capabase_core/docs/CONTRATO-UI.md` trae una fila con `PATCH jobs/:id/files/:fileId`, `setFileType`, el rol `editor` y
  la respuesta `Job`
  · **Verifica:** `rg -n -g '!.fabrica' 'PATCH jobs/:id/files/:fileId.*setFileType.*editor.*Job' capabase_core/docs/CONTRATO-UI.md` da 1 línea

*Regresión de las muestras*
- **C27** · Dado las muestras ficticias de `capausuario_nicho_juridico/muestras/Operación de ejemplo/` (PDF y `.xlsx`
  hechos por script, RN-12) · Cuando corren las pruebas del nicho que las suben con `app.addFiles` · Entonces ninguna
  muestra sale en `rejected` y las pruebas siguen en verde
  · **Verifica:** `pnpm --filter capausuario_nicho_juridico test flujo-escritura informe-final` termina sin fallas

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base solo el registro del trabajo (`jobs`: `files[].documentType`,
  `files[].documentTypeManual`, `files[].unreadablePages` y un evento en `audit`). Es reversible (otro cambio de tipo, otra
  lectura). Un archivo rechazado no se escribe en ningún lado. No hay orquestador ni correo: la app no envía nada (RN-11).
- **Riesgo de seguridad:** ruta nueva con sesión: rol editor antes de leer o escribir, cuenta activa (402 si suspendida) y
  lo ajeno 404 (RO-118, C6 y C11). La ruta no lee archivos, solo JSON chico con el lector de cuerpo de siempre (`body`,
  como `PATCH jobs/:id/fields`). Abrir al subir un PDF o un Office ajeno con los lectores que ya se usan al leer no agrega
  superficie nueva; el tope de tamaño sigue antes (RO-110).
- **Riesgo funcional:** un archivo válido que el lector local no abre se rechaza al subir, cuando hoy entraba y fallaba al
  leer. Lo acotan C4 (válidos de los tres formatos entran) y C27 (las muestras del nicho entran). El trabajo de muestra
  (`capabase_core/src/bienvenida/muestra.ts`) sube esas mismas muestras.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/handler.ts`, `capabase_core/src/api/rutas.ts` y
  `capabase_core/src/engine/capabase.ts` (skill `reglas-proyecto` §Qué mira cada agente: `src/engine/**` y `src/api/**`
  son riesgo alto). Además la tanda completa pasa el límite de 400 líneas de `frenos.limite_lineas_riesgo`.
- **Choque dentro de la tanda:** el bloque 1 (RF-58, RF-61) también cambia `capabase_core/test/aislamiento.test.ts`,
  `capabase_core/test/solo-lectura.test.ts`, `capausuario_nicho_juridico/lib/pack.ts` y
  `capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx`; los bloques 4, 5 y 7 tocan después `capabase.ts`,
  `client.ts`, `CONTRATO-UI.md` y la cuenta de solo lectura. Los bloques van en serie: este parte de lo que deje el
  bloque 1 (cuenta 26, RF-58 · C7) y solo agrega lo suyo; los bloques siguientes suben la cuenta desde 27.
- **S1 · Textos nuevos.** La Spec no trae los literales de RF-63; el issue pide el supuesto más simple escrito en la spec y
  la recepción (Dudas) deja los textos al redactor. Los de §5 siguen `reglas-proyecto` §Mensajes (tuteo, qué pasó y qué
  hacer, sin exclamaciones). Los que ya existen se reutilizan: «Tu rol no permite esta acción», «El archivo no existe»,
  «Espera a que termine el proceso en curso» y el genérico «Algo no salió bien. Inténtalo de nuevo.».
- **S2 · Qué se revisa al subir:** `.pdf`, `.docx` y `.xlsx`, los que tienen estructura y clave posibles. `.txt`, `.md`,
  `.json` y `.csv` no tienen clave; `.xls` es un formato antiguo que hoy tampoco abre el lector de planillas
  (`readXlsx` con `exceljs`), y revisarlo lo rechazaría siempre; las imágenes ya tienen su control de RF-45. Fuente:
  `capabase_core/src/readers/index.ts`.
- **S3 · Qué es «con clave»:** un PDF con clave de apertura (el lector de PDF pide la clave) o un `.docx`/`.xlsx` guardado
  como contenedor cifrado de Office (firma `D0 CF 11 E0 A1 B1 1A E1`). Un PDF con clave solo de permisos (se abre sin
  clave) no se rechaza. Un `.doc` antiguo renombrado `.docx` también tiene esa firma y sale con el motivo de la clave:
  igual no se podría leer.
- **S4 · Qué es una página que no se puede leer:** en un PDF que no va entero a la lectura con IA, una página con menos de
  40 caracteres sin espacios, el mismo umbral que hoy usa `readPdf` (`readers/index.ts:65`). Si el PDF entero va a la
  lectura con IA, no se marca ninguna página. Solo PDF: los demás formatos no tienen páginas en el lector.
- **S5 · «Antes de seguir»:** la pantalla no pasa sola a la revisión y avisa con el nombre y las páginas; la persona puede
  seguir igual con «Ir a la revisión» (los datos que falten se completan a mano, como hoy con la ODE que falta). RF-63 no
  dice que bloquee la revisión.
- **S6 · Dónde se definen los insumos exigidos:** un campo del mantenedor «Mutuarias» (la empresa los mantiene ahí, igual
  que su representante y personería; versionado como todo mantenedor). Se guardan los ids de los tipos del pack separados
  por coma. Sin marcar ninguno, o con ninguno que la plantilla acepte, vale lo que el pack marca `required` (la ODE). Sin
  mutuaria elegida, también la ODE.
- **S7 · El correo:** la app no lo envía ni lo guarda; lo prepara (asunto y cuerpo) y la persona lo copia o lo abre en su
  programa de correo, sin destinatario, y lo envía ella: así «solo sale si la persona lo confirma» (RF-63, RN-11). Es lo
  que RF-70 ofrece sin correo configurado; la recepción (Dudas 5) pide no depender de la tanda 4.
- **S8 · Corregir el tipo** no relee la operación; con el tipo manual, la próxima lectura lo respeta (C7). RF-64 compara
  con ese tipo (`01-spec-INT-1.md` C1).

## 7. Preguntas abiertas
Ninguna. Lo que la Spec no dice va como supuesto S1–S8 (issue #65, notas: «no dejes preguntas de producto salvo que
cambien el alcance»). Las «Respuestas» del issue no traen ninguna para RF-63 ni corrigen estos supuestos (§2).

## 8. Fuera de la Spec
- Enviar el correo de insumos faltantes desde la app con destinatario y registro: RF-63 no lo pide (RF-70 lo hace para el
  visto bueno, tanda 4).
- Revisar clave o daño al tomar archivos de la carpeta del comprador.
