# Spec · bloque 1/7 · archivos y cabeceras (tarea 64)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-45 · C1». -->

- **Bloque:** 1/7 · **RF:** RF-45, RF-46 · **Base:** sí

---

<!-- 01-spec-RF-45.md -->
# Spec · tarea 64 · RF-45 · Archivos servidos sin riesgo (tanda, bloque 1 «archivos y cabeceras», base)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 1/7 «archivos y cabeceras» (base)
- Reescrita con las «Respuestas» del issue (`issue.md:18-51`). Para RF-45 hay una sola: `issue.md:21`, «RF-45 · P1: se
  acepta S4. La apertura de un PDF en Chrome, Firefox y Safari de teléfono la prueba el responsable en dev después del
  merge; si no abre, se ajusta solo ese valor.» La CSP de S4 pasa de supuesto a valor fijado (§5, «La CSP de RF-45») y
  la P1 sale de §7. Las demás respuestas no tocan esta RF (INT-1 · P1 nombra RF-46, RF-47, RF-54 y RF-55, no RF-45).

## 1. Objetivo
Hoy `GET jobs/:id/files/:archivo` responde con el `Content-Type` que declaró el navegador de quien subió el archivo y lo
entrega en línea: un `.txt` subido como `text/html` se abre como página y puede ejecutar código en el origen de la app.
El núcleo pasa a decidir el tipo por la extensión y el contenido (también para lo ya guardado), muestra en línea solo
PDF, PNG, JPG, WEBP y texto plano, y toda respuesta con un archivo lleva `nosniff` y una CSP que no deja ejecutar código.
Afecta a cualquier rol que abre o descarga archivos en los dos nichos.

## 2. Contexto (fuentes)
- Spec §1.11 · RF-45 (leída por el mapa: fila en la línea 159; sin ⚠). RF-46 (misma §, línea 160) fija que «el visor de
  documentos y el paso a la página de pago siguen funcionando»: aquí solo se cita como límite, no se construye.
- Issue #64, notas: «RF-45 corrige un riesgo real: hoy `GET jobs/:id/files/:archivo` entrega en línea el tipo que declaró
  quien subió el archivo» y «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» (`issue.md:16`).
- Respuesta: `issue.md` §Respuestas RF-45 · P1 (`issue.md:21`): se acepta el valor de la CSP (antes S4, hoy «La CSP de
  RF-45» en §5); la prueba en navegador real la hace el responsable en `dev` tras el merge.
- `00-recepcion.md` §Dudas: «RF-45 … supuesto simple: se decide al servir, sin migrar».
- ADR-050 (cierre del producto) · ADR-002 (un cambio que sirve a más de un nicho va al núcleo).
- RO-118 (no se agregan rutas; las 5 que entregan archivos conservan su sesión y rol) · RO-99 (ningún test viejo fija el
  tipo de `files/:archivo` ni de `outputs/:salida`: comprobado con Grep de `content-type` y `content-disposition` en
  `capabase_core/test/`; los que miden factura y exportación siguen valiendo, ver S5).
- Código medido (FA-48, otra vez el 22-dic-2026, mismas líneas): `capabase_core/src/api/handler.ts:375` pasa `f.type` (lo
  declarado) a `addFiles`; `capabase_core/src/engine/capabase.ts:887` lo guarda en `mime`; `handler.ts:383` lo devuelve
  como `Content-Type` en línea; `capabase.ts:1031` lo manda como tipo a la lectura con IA. Las 5 respuestas con archivo
  del handler (líneas 283, 324, 339, 383 y 411) no llevan `X-Content-Type-Options` ni `Content-Security-Policy`. La
  premisa es cierta. (`capabase_core/src/ai/prompts.ts:44`, `type: f.type`, es el tipo de un campo del pack, no de un
  archivo: no se toca.)
- Specs hermanas: `01-spec-RF-46.md` (mismo bloque) deja a esta las cabeceras de las respuestas con archivo (su §3 NO);
  `01-spec-INT-1.md` · C17 une RF-45 · C5 y la CSP de RF-45 con RF-46. Grep `→ #64` en `.fabrica/tareas/`: ninguna línea
  deja algo a RF-45.

## 3. Alcance
**SÍ**
- Una función pura del núcleo decide el tipo de un archivo por su nombre y sus bytes, sin recibir el tipo declarado, y
  dice si se puede mostrar en línea (tabla de S2).
- `GET jobs/:id/files/:archivo` responde con el tipo que da esa función, calculado al servir con los bytes guardados:
  vale igual para archivos ya guardados con un `mime` declarado (sin migrar registros).
- En línea solo PDF, PNG, JPG, WEBP y texto plano, y solo sin `?download=1`; todo lo demás (y todo con `?download=1`)
  sale con `Content-Disposition: attachment`.
- Un archivo cuyo contenido no calza con su extensión de PDF, PNG, JPG o WEBP sale como `application/octet-stream` y
  se descarga.
- Las 5 respuestas con archivo del handler (`GET jobs/:id/files/:archivo`, `GET jobs/:id/outputs/:salida`,
  `GET account/payments/:id/invoice`, `GET org/export`, `GET templates/:id/docx`) llevan
  `X-Content-Type-Options: nosniff` y «La CSP de RF-45» (§5), armadas en un solo lugar.
- `GET jobs/:id/outputs/:salida` aplica la misma regla de «en línea»: `pdf` sigue en línea; `md`, `html` y `docx` se
  descargan.
- Al subir (`POST jobs/:id/files`) y al tomar de la carpeta, el `mime` que se guarda en el registro es el que da la
  función, nunca el declarado; la lectura con IA (`capabase.ts:1031`) usa el tipo que da la función, no el guardado.

**NO**
- Rechazar al subir un archivo cuyo contenido no calza con su extensión: la Spec no lo pide; se sirve como descarga.
- Migrar o reescribir el `mime` de los registros de trabajos ya guardados (S1).
- Cabeceras de seguridad de las páginas de los nichos, `capausuario_nicho_juridico/middleware.ts` y
  `capausuario_nicho_juridico/next.config.ts` (→ #64 RF-46, bloque 1 · Spec §1.11; está en el SÍ de `01-spec-RF-46.md`).
- La prueba conjunta de la CSP de RF-45 con la de los nichos sobre `/api/jobs/:id/files/:archivo` (→ #64 INT-1, bloque 7
  · Spec §1.11 RF-46; es `01-spec-INT-1.md` · C17).
- El tipo del documento a cotejar en `POST jobs/:id/compare` (`capabase.ts:1440`): no se guarda ni se sirve y ya usa la
  extensión, no lo declarado.
- Cambios en pantallas, en `capabase_core/src/client.ts` (`fileUrl`, `outputUrl`), en el visor (`source-viewer.tsx`) o
  en `capabase_core/docs/CONTRATO-UI.md`: las rutas y sus parámetros no cambian.
- Tocar `mimeFromName` de `capabase_core/src/util/misc.ts`, `SUPPORTED_EXTENSIONS` o la lista de formatos que se aceptan
  al subir.
- Refactor vecino del handler (otras rutas, `contentDisposition`, `Cache-Control` de las rutas que hoy no lo traen).
- Dependencias nuevas (la detección de firmas es de unos pocos bytes; no hace falta un paquete).
- Probar la apertura del PDF en un navegador real: la hace el responsable en `dev` tras el merge (`issue.md:21`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/util/file-type.ts` | crear | `detectFileType(name, data)` → `{ mime, inline }` (tabla de S2) y las cabeceras comunes de una respuesta con archivo (`nosniff` y «La CSP de RF-45») |
| `capabase_core/src/api/handler.ts` | modificar | las 5 respuestas con archivo pasan por un único armado de cabeceras; `files/:archivo` usa `detectFileType` con los bytes; `outputs/:salida` aplica la regla de «en línea»; `POST jobs/:id/files` deja de pasar `f.type` |
| `capabase_core/src/engine/capabase.ts` | modificar | `addFiles` e `importFromFolder` guardan el `mime` de `detectFileType`; la lectura con IA (línea 1031) usa `detectFileType` con los bytes leídos |
| `capabase_core/test/archivos-servidos.test.ts` | crear | pruebas de C1 a C10 |
| `capabase_core/test/historial-cobros.test.ts` | modificar | un caso nuevo para C11 (factura con `nosniff` y CSP); los casos existentes no cambian |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/64/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea). Datos inventados; nunca `idea_base/` (RO-86).
Firmas usadas en los «Dado»: PDF = bytes que empiezan con `%PDF-1.7`; PNG = `89 50 4E 47 0D 0A 1A 0A`;
JPG = `FF D8 FF E0`; WEBP = `RIFF` + 4 bytes cualquiera + `WEBP`.

**La CSP de RF-45** (valor literal exacto de la cabecera `Content-Security-Policy` de toda respuesta con archivo; aceptado
en `issue.md` §Respuestas RF-45 · P1):
`script-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`

- **C1** · Dado `detectFileType` importada de `capabase_core/src/util/file-type.ts` · Cuando se llama con cada par
  (nombre, bytes) de esta tabla · Entonces devuelve exactamente:
  `informe.pdf` + firma PDF → `{ mime: "application/pdf", inline: true }` ·
  `foto.png` + firma PNG → `{ mime: "image/png", inline: true }` ·
  `foto.jpg` + firma JPG → `{ mime: "image/jpeg", inline: true }` ·
  `foto.JPEG` + firma JPG → `{ mime: "image/jpeg", inline: true }` ·
  `foto.webp` + firma WEBP → `{ mime: "image/webp", inline: true }` ·
  `nota.txt` + `<script>alert(1)</script>` → `{ mime: "text/plain; charset=utf-8", inline: true }` ·
  `falso.pdf` + `<html><script>alert(1)</script></html>` → `{ mime: "application/octet-stream", inline: false }` ·
  `foto.png` + firma JPG → `{ mime: "application/octet-stream", inline: false }` ·
  `contrato.docx` + bytes `PK\x03\x04` → `{ mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", inline: false }` ·
  `datos.csv` + `a;b` → `{ mime: "text/csv", inline: false }` ·
  `pagina.html` + `<html></html>` → `{ mime: "application/octet-stream", inline: false }` ·
  `sin-extension` + `abc` → `{ mime: "application/octet-stream", inline: false }`
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C1 · el tipo sale del nombre y los bytes»
- **C2** · Dado un trabajo de «Empresa Prueba» donde su admin subió por `POST jobs/:id/files` un `File` llamado
  `nota.txt` con contenido `<script>alert(1)</script>` y tipo declarado `text/html` · Cuando ese admin pide
  `GET jobs/:id/files/:archivo` de ese archivo sin parámetros · Entonces responde 200 con
  `Content-Type: text/plain; charset=utf-8`, `Content-Disposition` que empieza con `inline;`,
  `X-Content-Type-Options: nosniff` y `Content-Security-Policy` igual a «La CSP de RF-45», y el cuerpo es el texto
  subido byte a byte
  · **Respuesta:** issue.md §Respuestas RF-45 · P1
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C2 · un .txt subido como text/html sale como texto plano»
- **C3** · Dado el trabajo de C2 sin archivos · Cuando el admin sube por `POST jobs/:id/files` el mismo `nota.txt`
  declarado `text/html` · Entonces en la respuesta JSON `job.files[0].mime` es `"text/plain; charset=utf-8"` (no
  `"text/html"`)
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C3 · el registro guarda el tipo decidido, no el declarado»
- **C4** · Dado un archivo `nota.txt` ya guardado (contenido `<b>hola</b>`) cuyo registro en el trabajo se reescribió
  directo en el almacén con `mime: "text/html"` (simula un archivo subido antes de este cambio) · Cuando un admin pide
  `GET jobs/:id/files/:archivo` · Entonces `Content-Type` es `text/plain; charset=utf-8` y lleva
  `X-Content-Type-Options: nosniff`
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C4 · lo ya guardado también se sirve por extensión y contenido»
- **C5** · Dado un `informe.pdf` subido con la firma PDF · Cuando se pide `GET jobs/:id/files/:archivo` sin parámetros
  y luego con `?download=1` · Entonces la primera responde `Content-Type: application/pdf` con `Content-Disposition`
  que empieza con `inline;`, y la segunda el mismo tipo con `Content-Disposition` que empieza con `attachment;`; las
  dos llevan `nosniff` y `Content-Security-Policy` igual a «La CSP de RF-45» (sin `sandbox`, `object-src 'none'` ni
  `default-src 'none'`)
  · **Respuesta:** issue.md §Respuestas RF-45 · P1
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C5 · un PDF real se ve en línea y se descarga con download=1»
- **C6** · Dado un `falso.pdf` subido con contenido `<html><script>alert(1)</script></html>` y tipo declarado
  `application/pdf` · Cuando se pide `GET jobs/:id/files/:archivo` sin parámetros · Entonces responde
  `Content-Type: application/octet-stream` y `Content-Disposition` que empieza con `attachment;`
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C6 · un PDF cuyo contenido no es PDF se descarga»
- **C7** · Dado un `contrato.docx` subido · Cuando se pide `GET jobs/:id/files/:archivo` sin parámetros · Entonces
  `Content-Type` es `application/vnd.openxmlformats-officedocument.wordprocessingml.document` y `Content-Disposition`
  empieza con `attachment;`
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C7 · lo que no es de los cinco tipos se descarga aunque no pida download»
- **C8** · Dado un trabajo con una salida generada (plantilla fija de prueba y `LocalGateway`, como
  `capabase_core/test/solo-lectura.test.ts`) · Cuando se pide `GET jobs/:id/outputs/:salida` con `format=pdf`, con
  `format=md` y con `format=html`, los tres sin `download` · Entonces `pdf` responde `Content-Disposition` que empieza
  con `inline;`, `md` y `html` responden con `attachment;`, y las tres llevan `nosniff` y «La CSP de RF-45»
  · **Respuesta:** issue.md §Respuestas RF-45 · P1
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C8 · las salidas: solo el PDF en línea, todas con nosniff y CSP»
- **C9** · Dado un admin con sesión en una empresa con un trabajo y la plantilla `escritura` del pack de prueba ·
  Cuando pide `GET org/export` y `GET templates/escritura/docx` · Entonces las dos respuestas son 200, llevan
  `X-Content-Type-Options: nosniff`, «La CSP de RF-45» y `Content-Disposition` que empieza con `attachment;`
  · **Respuesta:** issue.md §Respuestas RF-45 · P1
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C9 · exportación y plantilla llevan nosniff y CSP»
- **C10** · Dado un trabajo sin el archivo `fil_inexistente` · Cuando un admin pide `GET jobs/:id/files/fil_inexistente`
  · Entonces responde 404 con cuerpo JSON cuyo `error` es «El archivo no existe» y sin cabecera `Content-Disposition`
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C10 · archivo inexistente responde 404 sin cambiar el mensaje»
- **C11** · Dado el mundo de `capabase_core/test/historial-cobros.test.ts` (cobro `cob_a1` con factura) · Cuando el admin
  pide `GET account/payments/cob_a1/invoice` · Entonces la respuesta lleva `X-Content-Type-Options: nosniff` y «La CSP
  de RF-45», y sigue con `Content-Type: application/pdf` y `Content-Disposition` que empieza con `attachment;`
  · **Respuesta:** issue.md §Respuestas RF-45 · P1
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C11 · RF-45 · la factura lleva nosniff y CSP»
- **C12** · Dado el código del núcleo tras el cambio · Cuando se corre `rg -n '"Content-Disposition"' capabase_core/src`
  · Entonces imprime exactamente una línea (el único armado de cabeceras de una respuesta con archivo: una ruta nueva
  con archivo no puede saltarse `nosniff` ni la CSP). Hoy imprime 5 (`handler.ts` 283, 324, 339, 383 y 411)
  · **Verifica:** el comando, con su conteo de líneas; no es un test de vitest porque mide la forma del código, no una respuesta
- **C13** · Dado el código del núcleo tras el cambio · Cuando se corren `rg -n '\b(f|file)\.mime\b' capabase_core/src` y
  `rg -n 'f\.type' capabase_core/src/api/handler.ts` · Entonces los dos no imprimen nada (ni servir ni leer con IA usan el
  tipo guardado o declarado). Hoy el primero imprime 3 líneas (`handler.ts:383`, `capabase.ts:887`, `capabase.ts:1031`) y
  el segundo 1 (`handler.ts:375`)
  · **Verifica:** los dos comandos; grep porque la lectura con IA solo corre con un proveedor configurado y la prueba no usa red

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/api/handler.ts` (`src/api/**`) y
  `capabase_core/src/engine/capabase.ts` (`src/engine/**`), los dos altos por `riesgo.reglas_proyecto` y la skill
  `reglas-proyecto`; nunca auto-merge. Ya es el máximo; sumaría motivos tocar `middleware.ts` o `next.config.ts`, que
  son de RF-46.
- **Riesgo de datos:** ninguna escritura nueva ni irreversible. `addFiles` e `importFromFolder` siguen escribiendo el
  mismo registro del trabajo; solo cambia el valor de `mime`. No hay orquestador ni base de producción en las pruebas.
- **Riesgo de seguridad:** es el arreglo de un XSS almacenado (archivo propio servido como HTML en el origen de la app).
  Sesión y rol de las 5 rutas no cambian (RO-118); las pruebas de aislamiento (`capabase_core/test/aislamiento.test.ts`)
  deben seguir en verde.
- **Riesgo de navegador (aceptado):** las pruebas miran cabeceras, no abren el PDF. Que el PDF se abra en línea en Chrome,
  Firefox y Safari de teléfono con «La CSP de RF-45» lo prueba el responsable en `dev` después del merge; si no abre, se
  ajusta solo ese valor (`issue.md:21`, RF-45 · P1). Por eso la CSP vive en un solo lugar (C12).
- **Riesgo de comportamiento:** `outputs/:salida` con `format=md`, `html` o `docx` sin `download=1` pasa de «en línea» a
  descarga. Ninguna pantalla los abre en línea: los enlaces de las dos apps llevan el atributo `download`
  (`capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx:121-126`) y el genérico no ofrece `html`
  (`capausuario_nicho_generico/lib/jobs.ts:69`).
- **Para INT-1 y RF-46:** `next.config.ts` (RF-46) agrega su CSP a todas las rutas, incluida `/api/`; el navegador aplica
  las dos. `01-spec-INT-1.md` · C17 comprueba que ninguna trae `sandbox`, `object-src 'none'` ni `default-src 'none'`.
- **S1** · Lo ya guardado se corrige al servir (el tipo se calcula con los bytes en cada `GET`), sin migrar registros ·
  Fuente: `00-recepcion.md` §Dudas e `issue.md:16` («supuesto más simple»).
- **S2** · Tabla de tipos: `pdf` con `%PDF-` en los primeros 1024 bytes → `application/pdf`, en línea; `png` con la firma
  PNG → `image/png`, en línea; `jpg`/`jpeg` con `FF D8 FF` al inicio → `image/jpeg`, en línea; `webp` con `RIFF` en 0 y
  `WEBP` en 8 → `image/webp`, en línea; `txt` → `text/plain; charset=utf-8`, en línea, sin mirar el contenido (con
  `nosniff` el navegador no lo reinterpreta); cualquiera de esas cuatro extensiones binarias con otra firma →
  `application/octet-stream`, descarga; `docx`, `xlsx`, `xls`, `csv`, `md`, `json` → el tipo por extensión de
  `mimeFromName`, descarga; cualquier otra extensión → `application/octet-stream`, descarga. La extensión se compara en
  minúsculas · Fuente: RF-45 (cinco tipos en línea, «por su extensión y su contenido») y `SUPPORTED_EXTENSIONS` de
  `capabase_core/src/readers/index.ts:17`; los bytes de firma son los de cada formato.
- **S3** · Las salidas generadas por la app (`outputs/:salida`) conservan el tipo que les da `renderOutput` (no las sube
  nadie), pero la regla de «en línea» de RF-45 vale para ellas porque la Spec dice «toda respuesta con un archivo» ·
  Fuente: RF-45.
- **S4** · `?download=1` conserva su sentido de hoy (fuerza descarga); sin él, decide la tabla de S2 · Fuente:
  `handler.ts:383` y `capabase_core/src/client.ts:187`.
- **S5** · Las rutas que hoy ya fuerzan descarga (factura, exportación, plantilla) siguen con su tipo y `attachment;`; los
  tests que lo miden (`historial-cobros.test.ts:154-156`, `integracion-cobro.test.ts:510`, `privacidad.test.ts:347-348`,
  `solo-lectura.test.ts:275`, y `aislamiento.test.ts:312`, que solo mira si el tipo trae `zip`) siguen valiendo sin
  cambios · Fuente: Grep de `content-type` y `content-disposition` en `capabase_core/test/`.
- La CSP (antes S4) ya no es supuesto: es el valor fijado en §5 por `issue.md` §Respuestas RF-45 · P1. Por qué ese valor:
  sin `sandbox` (Chrome no muestra un PDF servido con `sandbox`) ni `default-src 'none'` (arrastra `object-src 'none'`,
  que puede bloquear el visor de PDF); `script-src 'none'` impide scripts en línea, externos, manejadores de eventos y
  `javascript:` · Fuente: RF-45 («una CSP que no deja ejecutar código») y RF-46 (el visor sigue funcionando).

## 7. Preguntas abiertas
- Ninguna. La única (P1, la CSP en un navegador real) la respondió el responsable: `issue.md:21`, aplicada en §5 y §6.

## 8. Fuera de la Spec
- Nada del issue queda fuera: el issue solo describe el riesgo que RF-45 corrige (`issue.md:16`). Rechazar al subir un
  archivo con contenido que no calza o migrar los registros guardados serían mejoras que la Spec no pide (§3 NO).

---

<!-- 01-spec-RF-46.md -->
# Spec · tarea 64 · RF-46 · Cabeceras de seguridad (tanda «cierre 2», bloque 1)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 1/7 «archivos y cabeceras» (con RF-45)
- **Rehecha con las Respuestas del issue** (`issue.md` §Respuestas: «RF-46 · P1» e «INT-1 · P1»), 22-dic-2026.

## 1. Objetivo
Cada nicho (el jurídico, que se despliega, y el genérico, que es la base de `scripts/nuevo-nicho.mjs`) responde en todas
sus rutas con las cabeceras de seguridad de RF-46. Se arman en un solo lugar del núcleo. Así el navegador no ejecuta código
de orígenes ajenos ni deja incrustar la app en sitios de terceros, y el visor de documentos y el paso a pago siguen andando.

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-46** (leída por el mapa: fila en la línea 160; sin ⚠). Pide `Content-Security-Policy` sin orígenes
  ajenos salvo los que la app usa, con `frame-ancestors 'self'`; `X-Content-Type-Options`;
  `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy` sin cámara, micrófono ni ubicación; y
  `Strict-Transport-Security` solo en producción. El visor de documentos y el paso a la página de pago siguen funcionando.
- Spec §1.11 · RF-45 (mismo bloque, spec propia `01-spec-RF-45.md`): la CSP propia de las respuestas con archivo.
- **Respuestas** (`issue.md` §Respuestas):
  - «RF-46 · P1: no». HSTS queda sin `includeSubDomains` ni `preload`, porque la app vive en un subdominio y no debe
    obligar a los demás sitios del dominio. Se aplica en C1.
  - «INT-1 · P1: sí». C9 mide por nombre los casos que protege y no exige un diff vacío. Se aplica en C9.
- ADR-002 y skill `reglas-proyecto` §Estructura: «un cambio que sirve a más de un nicho va al núcleo, nunca copiado en una app».
- ADR-050 y `capa_estructura_sass/06-plan-cierre-tandas.md` §1 (tanda 2 = issue #64).
- RO-99 (`docs/brain/reglas/tests.md`): un cambio que solo agrega no rompe pruebas viejas.
- Skill `stack-app` §Railway y «Lo propio de este proyecto»: `next.config.ts` es configuración del framework (riesgo alto).
  Los ambientes son `dev` y `production`, los dos servidos por HTTPS en Railway.
- Premisa medida (FA-48, 22-dic-2026): ninguna cabecera de RF-46 existe hoy.
  - `Grep "Content-Security-Policy|nosniff|frame-ancestors|Strict-Transport|securityHeaders"` fuera de `docs/_md/` y
    `.fabrica/` no da resultados.
  - `capausuario_nicho_juridico/next.config.ts` y `capausuario_nicho_generico/next.config.ts` son idénticos (11 líneas) y
    no tienen `headers()`.
  - `capabase_core/src/util/` solo tiene `misc.ts`, `text.ts` y `chile.ts`.
- Orígenes que la app usa hoy, medidos:
  - `Grep "https?://"` en `capa_estructura_sass/src`, `capausuario_nicho_juridico/{app,components,lib}` y
    `capabase_core/src/client.ts` solo encuentra URL de ejemplo dentro de pruebas.
  - El SDK usa `BASE = "/api"` (`capabase_core/src/client.ts:57`).
  - El visor (`capausuario_nicho_juridico/components/review/source-viewer.tsx`) pide el texto con `fetch` al mismo origen.
  - Las descargas usan `URL.createObjectURL` (`blob:`) (`capa_estructura_sass/src/contenedores/configuracion-plan.tsx:48`).
  - El paso a pago navega con `window.location.assign(inicio.url)` (`configuracion-plan.tsx:142` y
    `src/componentes/plan/dialogo-contratar.tsx:91`).
  - Hay estilos en línea (`style={…}`, p. ej. `capa_estructura_sass/src/ui/progress.tsx:26`).
  - No hay `next/font`, `next/script`, `dangerouslySetInnerHTML` ni `eval(` en las dos apps ni en el paquete común.
- Herramienta de prueba medida: `unstable_getResponseFromNextConfig` existe en `next/experimental/testing/server` de la
  versión instalada (Next 15.5.29, `dist/experimental/testing/server/config-testing-utils.d.ts:26`).
- Specs hermanas que tocan lo mismo:
  - `01-spec-RF-48.md` (bloque 6) agrega a `securityHeaders` el parámetro opcional `conexiones` y modifica el
    `next.config.ts` del jurídico (`env` y orígenes de Sentry). Sin `SENTRY_DSN`, su CSP es igual a la de esta spec (su C18).
  - `01-spec-RF-53.md` reescribe `montaje.test.ts` › «C16» del jurídico.
  - `01-spec-RF-57.md` cambia el contenido de «C8» de `configuracion-plan.test.tsx`.
  - Ninguna de las tres renombra los casos que mide C9 (Grep en esas specs, 22-dic-2026).
  - `01-spec-INT-1.md` · C22 mide los mismos casos.
  - Grep `→ #64` en las specs de la tanda: solo `01-spec-RF-48.md` deja algo a esta RF, que es la CSP base y
    `securityHeaders({ production })`. Está en el SÍ.

## 3. Alcance
**SÍ**
- Una función pura del núcleo, `securityHeaders({ production })`, exportada desde `@capabase/core`. Devuelve la lista de
  cabeceras de RF-46 (`{ key, value }[]`). `Strict-Transport-Security` sale solo con `production: true` y vale
  `max-age=31536000`, sin `includeSubDomains` ni `preload` (Respuesta RF-46 · P1).
- La `Content-Security-Policy` de esa función:
  - trae `default-src 'self'` y `frame-ancestors 'self'`;
  - no trae ningún origen ajeno: ni host, ni `*`, ni esquema `http:`, `https:`, `ws:` o `wss:`;
  - no bloquea el `fetch` al mismo origen del visor ni la navegación de nivel superior hacia la página de pago.
- El `next.config.ts` del nicho jurídico y el del genérico agregan `headers()` con fuente `/:path*`. Esa fuente entrega las
  cabeceras en toda ruta: páginas públicas, app, consola `/plataforma` y `/api/**`. Usa
  `production` = `process.env.NODE_ENV === "production"`.
- Lo que ya traen los dos `next.config.ts` (`transpilePackages`, `serverExternalPackages`, `experimental`) queda igual.

**NO**
- La cabecera propia de las respuestas con archivo (`GET jobs/:id/files/:archivo` y las otras 4) (→ #64 RF-45, bloque 1 ·
  Spec §1.11; está en el SÍ de `01-spec-RF-45.md`). Es el tipo por extensión y contenido, `nosniff` y una CSP que no ejecuta
  código. Esta spec no toca `capabase_core/src/api/**`.
- Agregar a la CSP el origen de Sentry (→ #64 RF-48, bloque 6 · Spec §1.11; está en el SÍ de `01-spec-RF-48.md` como
  parámetro `conexiones`).
- Agregar orígenes de Google a la CSP. RF-50 (bloque 3) entra por redirección de nivel superior, que esta CSP no restringe (S3).
- CSP con `nonce` por solicitud (S2). Exige tocar `middleware.ts` (riesgo alto) y render dinámico de todas las páginas.
- Cambiar `middleware.ts`, su `matcher`, `railway.json`, `package.json` o el lockfile; agregar dependencias.
- Cabeceras que RF-46 no nombra (`X-Frame-Options`, `Cross-Origin-*`, `X-XSS-Protection`).
- Refactor de los demás campos de `next.config.ts` o unificar los dos archivos en uno.
- Cambiar los casos viejos de `montaje.test.ts`, `middleware.test.ts` o `configuracion-plan.test.tsx`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/util/security-headers.ts` | crear | `securityHeaders({ production })` pura, sin imports de Node ni de Next |
| `capabase_core/src/index.ts` | modificar | exporta `securityHeaders` (entrada «segura para navegador»: utilidades puras) |
| `capabase_core/test/cabeceras-seguridad.test.ts` | crear | tests de C1 a C4 |
| `capausuario_nicho_juridico/next.config.ts` | modificar | `headers()` con fuente `/:path*` y `securityHeaders` |
| `capausuario_nicho_juridico/cabeceras.test.ts` | crear | tests de C5 y C6 |
| `capausuario_nicho_generico/next.config.ts` | modificar | lo mismo que el jurídico (base de `nuevo-nicho.mjs`) |
| `capausuario_nicho_generico/cabeceras.test.ts` | crear | test de C7 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta RF):
- **C1** · Dado `securityHeaders` importada de `@capabase/core` · Cuando se llama con `{ production: true }` · Entonces
  devuelve exactamente 5 cabeceras, cada `key` una sola vez:
  - `Content-Security-Policy`;
  - `X-Content-Type-Options` con valor `nosniff`;
  - `Referrer-Policy` con valor `strict-origin-when-cross-origin`;
  - `Permissions-Policy` con valor `camera=(), microphone=(), geolocation=()`;
  - `Strict-Transport-Security` con valor exacto `max-age=31536000`, sin `includeSubDomains` ni `preload`.

  · **Respuesta:** issue.md §Respuestas RF-46 · P1
  · **Verifica:** `capabase_core/test/cabeceras-seguridad.test.ts` › «C1 · cabeceras en producción»
- **C2** · Dado `securityHeaders` · Cuando se llama con `{ production: false }` · Entonces devuelve exactamente 4 cabeceras:
  las de C1 sin `Strict-Transport-Security`. `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy` tienen los
  mismos valores de C1
  · **Verifica:** `capabase_core/test/cabeceras-seguridad.test.ts` › «C2 · sin HSTS fuera de producción»
- **C3** · Dado el valor de `Content-Security-Policy` de `securityHeaders({ production: true })`, separado en directivas por
  `;` y en fuentes por espacios · Cuando el test lo recorre · Entonces:
  - trae la directiva `default-src 'self'`;
  - trae la directiva `frame-ancestors 'self'`, con `'self'` como única fuente;
  - toda fuente de toda directiva es `'self'`, `'none'`, `'unsafe-inline'`, `data:` o `blob:` (ningún host, ningún `*`,
    ningún `http:`, `https:`, `ws:` ni `wss:`);
  - el texto no contiene `'unsafe-eval'`.

  · **Verifica:** `capabase_core/test/cabeceras-seguridad.test.ts` › «C3 · CSP sin orígenes ajenos»
- **C4** · Dado el mismo valor de C3 · Cuando el test busca las directivas que tocan el visor y el paso a pago · Entonces
  no hay directiva `form-action` ni `navigate-to`, y la directiva que rige `fetch` incluye `'self'`. Esa directiva es
  `connect-src` si existe; si no, `default-src`
  · **Verifica:** `capabase_core/test/cabeceras-seguridad.test.ts` › «C4 · visor y paso a pago no quedan bloqueados»
- **C5** · Dado `NODE_ENV=production` y `SENTRY_DSN` vacío, con el `next.config` del nicho jurídico recién importado
  (`vi.stubEnv("NODE_ENV", "production")`, `vi.stubEnv("SENTRY_DSN", "")`, `vi.resetModules()` y `import("./next.config")`)
  · Cuando se pasa cada URL `http://localhost/`, `http://localhost/entrar`, `http://localhost/inicio`,
  `http://localhost/configuracion/plan?pago=confirmando`, `http://localhost/plataforma` y `http://localhost/api/health` por
  `unstable_getResponseFromNextConfig` (de `next/experimental/testing/server`) con ese `nextConfig` · Entonces cada
  respuesta trae las 5 cabeceras con los valores exactos de `securityHeaders({ production: true })`
  · **Verifica:** `capausuario_nicho_juridico/cabeceras.test.ts` › «C5 · jurídico en producción: cabeceras en toda ruta»
- **C6** · Dado `NODE_ENV=test` (el valor de vitest) y el `next.config` del nicho jurídico · Cuando se pasan las URL
  `http://localhost/` y `http://localhost/api/health` por `unstable_getResponseFromNextConfig` · Entonces ninguna respuesta
  trae `Strict-Transport-Security`, y las dos traen:
  - `Content-Security-Policy`;
  - `X-Content-Type-Options: nosniff`;
  - `Referrer-Policy: strict-origin-when-cross-origin`;
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`.

  · **Verifica:** `capausuario_nicho_juridico/cabeceras.test.ts` › «C6 · jurídico fuera de producción: sin HSTS»
- **C7** · Dado el `next.config` del nicho genérico · Cuando se repiten C5 y C6 sobre él · Entonces se cumplen los mismos
  resultados de C5 y C6:
  - C5 con `NODE_ENV=production`, `SENTRY_DSN` vacío y las URL `http://localhost/`, `http://localhost/entrar`,
    `http://localhost/inicio` y `http://localhost/api/health`;
  - C6 con `NODE_ENV=test` y la URL `http://localhost/`.

  · **Verifica:** `capausuario_nicho_generico/cabeceras.test.ts` › «C7 · genérico: mismas cabeceras que el jurídico»
- **C8** · Dado el cambio completo · Cuando se corre `pnpm build` en la raíz · Entonces termina con código 0. Eso prueba que
  cada `next.config.ts` carga `@capabase/core` también fuera de vitest
  · **Verifica:** comando `pnpm build` (paso `build` del gate); salida esperada: código 0
- **C9** · Dado el cambio completo (y, en la tanda, lo que los otros bloques cambien en esos archivos) · Cuando se corren
  estos tres comandos:
  - `pnpm --filter capausuario_nicho_juridico exec vitest run montaje.test.ts middleware.test.ts`
  - `pnpm --filter capausuario_nicho_generico exec vitest run montaje.test.ts middleware.test.ts`
  - `pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion-plan.test.tsx`

  y estas seis búsquedas por nombre de caso:
  - `grep -c -F 'it("C2 · transpilePackages"' capausuario_nicho_juridico/montaje.test.ts`
  - `grep -c -F 'it("C2 · transpilePackages"' capausuario_nicho_generico/montaje.test.ts`
  - `grep -c -F 'it("C10 · matcher del jurídico"' capausuario_nicho_juridico/middleware.test.ts`
  - `grep -c -F 'it("C9 · matcher del genérico"' capausuario_nicho_generico/middleware.test.ts`
  - `grep -c -F 'it("C8 · contratar con redirección"' capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`
  - `grep -c -F 'it("C24 · vuelta de la página de pago"' capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`

  · Entonces los tres comandos terminan con código 0 y cada búsqueda imprime `1` (hoy las seis imprimen `1`). Así se prueba
  que siguen en verde, con su nombre, los casos que protegen tres cosas (RO-99):
  - los campos de siempre de `next.config.ts`;
  - el `matcher` del middleware;
  - la redirección a la página de pago y la vuelta desde ella.

  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** los tres comandos (código 0) y las seis búsquedas (salida `1` cada una)

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** `capausuario_nicho_*/next.config.ts` es configuración del framework (tabla de
  `scripts/fabrica/riesgo.mjs` y skill `stack-app`): nunca auto-merge. `capabase_core/src/index.ts` es núcleo pero no
  `src/api|auth|engine`, así que no sube más. No hay escrituras a la base ni al orquestador.
- **Riesgo de funcionamiento:** una CSP más estricta que lo que la app hace rompe pantallas solo en el navegador real. Los
  tests de C5 a C7 miran cabeceras y no ejecutan la página. Lo mitigan C3, C4 y las fotos del robot del PR. Si aparece un
  bloqueo en `dev`, se ajusta la función, no cada nicho.
- **Riesgo con RF-45 (mismo bloque):** `/:path*` también cubre `GET /api/jobs/:id/files/:archivo`. Si RF-45 pone su propia
  CSP en esa respuesta, el navegador aplica las dos y gana la más estricta. Que el original siga abriéndose lo prueba la
  spec de integración (INT-1), no esta.
- **Riesgo de build:** `next.config.ts` importa por primera vez un paquete del monorepo escrito en TypeScript. Lo cubre C8:
  Next 15.5 compila con SWC los `.ts` que importa el config (`next/dist/build/next-config-ts/require-hook.js`). Si el build
  no lo carga, el constructor lo reporta como pendiente y no copia la función en cada nicho.
- **Riesgo con RF-48 (bloque 6):** RF-48 cambia la firma de `securityHeaders` (un parámetro opcional) y el `next.config.ts`
  del jurídico. C1 a C7 siguen valiendo, porque sin `conexiones` y sin `SENTRY_DSN` el resultado es el de esta spec
  (`01-spec-RF-48.md` §3 y C18). Por eso C5 y C7 fijan `SENTRY_DSN` vacío.
- **S1** · «En producción» = `process.env.NODE_ENV === "production"`, que es lo que dejan `next build` y `next start`.
  Cubre también el ambiente `dev` de Railway, que se sirve por HTTPS (skill `stack-app`). En `http://localhost` el
  navegador ignora HSTS. Fuente: RF-46 no define «producción»; issue #64 «Notas»: «Lo que la Spec no dice se resuelve con
  el supuesto más simple».
- **S2** · `script-src` y `style-src` admiten `'unsafe-inline'`, porque Next 15 inserta scripts en línea para hidratar y la
  app usa `style={…}` (§2). Una CSP con `nonce` queda fuera (§3 NO). Fuera de producción, `script-src` puede agregar
  `'unsafe-eval'`, que lo pide el modo de desarrollo de Next; C3 lo prohíbe solo en producción. Fuente: el código medido en
  §2 y el issue #64 «Notas».
- **S3** · La CSP no lleva `form-action` ni `navigate-to`. La página de pago (Mercado Pago) y, más adelante, Google (RF-50)
  se alcanzan por navegación o redirección de nivel superior, que la CSP no bloquea salvo con esas directivas. Además,
  `form-action` bloquea en Chrome la redirección que sigue a enviar un formulario. Fuente: RF-46 «el paso a la página de
  pago sigue funcionando».
- **S4** · `Permissions-Policy: camera=(), microphone=(), geolocation=()` y `max-age=31536000` de HSTS son valores que
  RF-46 no fija; salen del supuesto más simple (issue #64 «Notas»). Que HSTS no lleve `includeSubDomains` ni `preload` ya
  no es supuesto: es la Respuesta RF-46 · P1 (C1).
- **S5** · Las cabeceras se ponen con `headers()` de `next.config.ts` y no en `middleware.ts`, porque el `matcher` del
  middleware excluye la API, las públicas y los estáticos (`capausuario_nicho_juridico/middleware.ts:24-26`). Fuente:
  código medido.
- **S6** · El nicho genérico también se cambia aunque no se despliega (ADR-048): RF-46 dice «los nichos» y
  `scripts/nuevo-nicho.mjs:22` copia el genérico para crear un nicho nuevo.

## 7. Preguntas abiertas
- Ninguna. La P1 anterior (HSTS con `includeSubDomains` y `preload`) la contestó la Respuesta RF-46 · P1, aplicada en C1.

## 8. Fuera de la Spec
- Ninguno: el issue #64 no pide para RF-46 nada distinto de lo que dice la Spec.
