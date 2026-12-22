# Spec · tarea 64 · RF-45 · Archivos servidos sin riesgo (tanda, bloque 1 «archivos y cabeceras», base)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 1/7 «archivos y cabeceras» (base)
- Sin «Respuestas» en el issue (la sección viene vacía, `issue.md:18-19`).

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
- `00-recepcion.md` §Dudas: «RF-45 … supuesto simple: se decide al servir, sin migrar».
- ADR-050 (cierre del producto) · ADR-002 (un cambio que sirve a más de un nicho va al núcleo).
- RO-118 (no se agregan rutas; las 5 que entregan archivos conservan su sesión y rol) · RO-99 (ningún test viejo fija el
  tipo ni la disposición de `files/:archivo` ni de `outputs/:salida`: comprobado con Grep de `content-type` y
  `content-disposition` en `capabase_core/test/`; los que miden factura y exportación siguen valiendo, ver S6).
- Código medido (FA-48): `capabase_core/src/api/handler.ts:375` pasa `f.type` (lo declarado) a `addFiles`;
  `capabase_core/src/engine/capabase.ts:887` lo guarda en `mime`; `handler.ts:383` lo devuelve como `Content-Type` en
  línea; `capabase.ts:1031` lo manda como tipo a la lectura con IA. Las 5 respuestas con archivo del handler (líneas 283,
  324, 339, 383 y 411) no llevan `X-Content-Type-Options` ni `Content-Security-Policy`. La premisa es cierta.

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
  `X-Content-Type-Options: nosniff` y la `Content-Security-Policy` de S4, armadas en un solo lugar.
- `GET jobs/:id/outputs/:salida` aplica la misma regla de «en línea»: `pdf` sigue en línea; `md`, `html` y `docx` se
  descargan.
- Al subir (`POST jobs/:id/files`) y al tomar de la carpeta, el `mime` que se guarda en el registro es el que da la
  función, nunca el declarado; la lectura con IA (`capabase.ts:1031`) usa el tipo que da la función, no el guardado.

**NO**
- Rechazar al subir un archivo cuyo contenido no calza con su extensión: la Spec no lo pide; se sirve como descarga.
- Migrar o reescribir el `mime` de los registros de trabajos ya guardados (S1).
- Cabeceras de seguridad de las páginas de los nichos, `capausuario_nicho_juridico/middleware.ts` y
  `capausuario_nicho_juridico/next.config.ts` (RF-46, bloque 1 de esta misma tanda #64 · Spec §1.11; spec
  `01-spec-RF-46.md`).
- El tipo del documento a cotejar en `POST jobs/:id/compare` (`capabase.ts:1440`): no se guarda ni se sirve y ya usa la
  extensión, no lo declarado.
- Cambios en pantallas, en `capabase_core/src/client.ts` (`fileUrl`, `outputUrl`), en el visor (`source-viewer.tsx`) o
  en `capabase_core/docs/CONTRATO-UI.md`: las rutas y sus parámetros no cambian.
- Tocar `mimeFromName` de `capabase_core/src/util/misc.ts`, `SUPPORTED_EXTENSIONS` o la lista de formatos que se aceptan
  al subir.
- Refactor vecino del handler (otras rutas, `contentDisposition`, `Cache-Control` de las rutas que hoy no lo traen).
- Dependencias nuevas (la detección de firmas es de unos pocos bytes; no hace falta un paquete).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/util/file-type.ts` | crear | `detectFileType(name, data)` → `{ mime, inline }` (tabla de S2) y las cabeceras comunes de una respuesta con archivo (S4) |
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
JPG = `FF D8 FF E0`; WEBP = `RIFF` + 4 bytes cualquiera + `WEBP`. «La CSP de S4» = el valor literal de S4.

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
  `X-Content-Type-Options: nosniff` y `Content-Security-Policy` igual a la CSP de S4, y el cuerpo es el texto subido
  byte a byte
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
  dos llevan `nosniff` y la CSP de S4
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
  con `inline;`, `md` y `html` responden con `attachment;`, y las tres llevan `nosniff` y la CSP de S4
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C8 · las salidas: solo el PDF en línea, todas con nosniff y CSP»
- **C9** · Dado un admin con sesión en una empresa con un trabajo y la plantilla `escritura` del pack de prueba ·
  Cuando pide `GET org/export` y `GET templates/escritura/docx` · Entonces las dos respuestas son 200, llevan
  `X-Content-Type-Options: nosniff`, la CSP de S4 y `Content-Disposition` que empieza con `attachment;`
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C9 · exportación y plantilla llevan nosniff y CSP»
- **C10** · Dado un trabajo sin el archivo `fil_inexistente` · Cuando un admin pide `GET jobs/:id/files/fil_inexistente`
  · Entonces responde 404 con cuerpo JSON cuyo `error` es «El archivo no existe» y sin cabecera `Content-Disposition`
  · **Verifica:** `capabase_core/test/archivos-servidos.test.ts` › «C10 · archivo inexistente responde 404 sin cambiar el mensaje»
- **C11** · Dado el mundo de `capabase_core/test/historial-cobros.test.ts` (cobro `cob_a1` con factura) · Cuando el admin
  pide `GET account/payments/cob_a1/invoice` · Entonces la respuesta lleva `X-Content-Type-Options: nosniff` y la CSP
  de S4, y sigue con `Content-Type: application/pdf` y `Content-Disposition` que empieza con `attachment;`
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
- **Riesgo de comportamiento:** `outputs/:salida` con `format=md`, `html` o `docx` sin `download=1` pasa de «en línea» a
  descarga. Ninguna pantalla los abre en línea: los enlaces de las dos apps llevan el atributo `download`
  (`capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx:121-126`) y el genérico no ofrece `html`
  (`capausuario_nicho_generico/lib/jobs.ts:69`).
- **Para INT-1 y RF-46:** si `next.config.ts` (RF-46) agrega una CSP a todas las rutas, incluida `/api/`, no debe pisar
  ni duplicar la de S4 en las respuestas con archivo; que el visor y el PDF en línea sigan abriéndose es justo lo que
  RF-46 pide.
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
- **S4** · Valor exacto de la CSP de toda respuesta con archivo:
  `script-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`. Sin `sandbox` ni `default-src 'none'`:
  Chrome no muestra un PDF servido con `sandbox`, y `default-src 'none'` arrastra `object-src 'none'`, que puede
  bloquear su visor de PDF; RF-46 exige que el visor siga funcionando. `script-src 'none'` impide scripts en línea,
  externos, manejadores de eventos y `javascript:` · Fuente: RF-45 («una CSP que no deja ejecutar código») y RF-46
  (visor). Confirmarlo en un navegador real es P1.
- **S5** · `?download=1` conserva su sentido de hoy (fuerza descarga); sin él, decide la tabla de S2 · Fuente:
  `handler.ts:383` y `capabase_core/src/client.ts:187`.
- **S6** · Las rutas que hoy ya fuerzan descarga (factura, exportación, plantilla) siguen con su tipo y `attachment;`; los
  tests que lo miden (`historial-cobros.test.ts:154-156`, `privacidad.test.ts:347-348`, `solo-lectura.test.ts:275`)
  siguen valiendo sin cambios · Fuente: Grep en `capabase_core/test/`.

## 7. Preguntas abiertas
- P1 · ¿Un PDF servido con la CSP de S4 se abre en línea en Chrome, Firefox y Safari de teléfono? · **Bloquea:** no ·
  **Se resuelve con:** abrir un PDF de un trabajo en `dev` tras el merge (RF-46: «el visor de documentos … sigue
  funcionando»; `capa_estructura_sass/06-plan-cierre-tandas.md` §5 E, revisión externa de seguridad). Si no se abre, se
  ajusta solo el valor de S4.

## 8. Fuera de la Spec
- Nada del issue queda fuera: el issue solo describe el riesgo que RF-45 corrige (`issue.md:16`). Rechazar al subir un
  archivo con contenido que no calza o migrar los registros guardados serían mejoras que la Spec no pide (§3 NO).
