# Spec · bloque 4/6 · historial y topes de cuerpo (tarea 63)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-22 · C1». -->

- **Bloque:** 4/6 · **RF:** RF-22 · **Base:** no

---

<!-- 01-spec-RF-22.md -->
# Spec · tarea 63 · RF-22 Historial y facturas: topes del cuerpo (bloque 4 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63
- **Tanda:** bloque 4 «historial y topes de cuerpo» (RF-22) · reescrita con las «Respuestas» del issue (`issue.md:36-54`;
  la que toca a esta spec es RF-22 · P1, `issue.md:51`).

## 1. Objetivo
Toda ruta con sesión que recibe un archivo de internet (la factura que sube el operador para el historial de RF-22, la
plantilla Word, las fuentes de un trabajo y el documento a cotejar) rechaza con 413 un cuerpo mayor a su tope sin leerlo
entero, venga o no con `content-length`. Hoy responde 400 y solo corta si viene esa cabecera; `POST jobs/:id/files` ni
siquiera corta. Protege la memoria del servidor de todos los nichos.

## 2. Contexto (fuentes)
- Spec RF-22 (§1.6): `GET account/payments` y `GET account/payments/:id/invoice` (PDF que subió el operador), con
  `EmisorDte` `manual`. Sin ⚠ en el mapa. Premisa medida (FA-48, 22-dic-2026): las dos rutas
  (`capabase_core/src/api/handler.ts:215-219`), `capabase_core/src/cobro/historial.ts` y `emisor-dte.ts` ya existen y el
  issue no les pide cambios; el PDF entra por `PUT plataforma/payments/:id/invoice` (RF-16), que hoy corta con 400 solo
  por `content-length` y se traga cualquier error de lectura con `.catch(() => null)` (`handler.ts:408-416`).
- Issue #63 «Topes (#46)» (`issue.md:28`): «toda ruta que recibe archivos o avisos de internet rechaza con 413 un cuerpo
  mayor al tope sin leerlo entero». Orden sugerido (`issue.md:15`): bloque «topes de tamaño del cuerpo (RF-18, RF-22)».
  La tabla de bloques de la recepción (`00-recepcion.md` §Bloques de la tanda y Duda 2) deja aquí, con RF-22, el tope de
  las rutas que reciben archivos, y en el bloque 2 (RF-18 · RF-21) el 413 de la notificación pública de cobro.
- **Respuesta RF-22 · P1** (`issue.md:51`): «no hace falta. Se acepta S1: un archivo por petición, como hacen hoy las
  pantallas». `POST jobs/:id/files` tiene el tope de un archivo más el sobre, aunque la petición traiga varios (C6).
- Código medido: `exigirLargo` (`handler.ts:81-84`, 400 con `textoTope`) la llaman `subirPlantilla` (`handler.ts:196-202`,
  `PUT`/`POST templates/:id/docx` en 280-281), `POST jobs/:id/compare` (335-342) y la factura (408-416);
  `POST jobs/:id/files` (307-317) lee `formData()` sin tope. `MARGEN_MULTIPART` = 64 KiB (`handler.ts:72`).
- RO-110 (`docs/brain/reglas/capa-servidor.md:13`): una ruta que lee `formData()` o un archivo exige primero su tope,
  `exigirLargo(req, app.maxFileBytes)`; el corte por `content-length` no cubre un envío sin esa cabecera y
  `POST jobs/:id/files` lee `formData()` sin tope.
- RO-118 (`docs/brain/reglas/capa-servidor.md:20`): la sesión se pide antes que nada; sin sesión, 401 «Tu sesión terminó.
  Vuelve a entrar.».
- RO-99 (`docs/brain/reglas/tests.md`): la prueba vieja que fija el 400 se lista en §4.
- Texto del error: el del núcleo, `textoTope(maxBytes)` de `capabase_core/src/util/misc.ts:77` («Supera el máximo de N MB
  por archivo»); skill `reglas-proyecto` §Mensajes (literales del núcleo, nunca inventados).
- ADR-002 (el cambio va al núcleo) · ADR-034 (`api/**` de riesgo alto) · skill `reglas-proyecto` §Qué mira cada agente.
- Specs hermanas: `01-spec-RF-18.md` de esta tanda tiene en su SÍ el 413 de `POST cobro/:proveedor/notificacion` y en
  su NO deja a este bloque `exigirLargo` y `POST jobs/:id/files`; `01-spec-RF-28.md` deja aquí «tope 413 de las demás
  rutas que reciben archivos o avisos» (→ #63 RF-22). Grep `-n "req\.(text|arrayBuffer|blob|body)|formData\(\)"` en
  `capabase_core/src`: fuera de la notificación, las únicas rutas que leen un cuerpo que no es JSON son las cinco de §3.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Tope del cuerpo de cada ruta que lee un archivo con `formData()`: `PUT templates/:id/docx`, `POST templates/:id/docx`,
  `POST jobs/:id/files`, `POST jobs/:id/compare` y `PUT plataforma/payments/:id/invoice`. El tope es el de hoy:
  `app.maxFileBytes` más el sobre multipart de 64 KiB (`MARGEN_MULTIPART`). `POST jobs/:id/files` lo gana (hoy no tiene).
- `POST jobs/:id/files` acepta un archivo por petición: el tope es el de un archivo más el sobre aunque el cuerpo traiga
  varios archivos (Respuesta RF-22 · P1).
- Un cuerpo mayor a ese tope responde **413** con `{"error": textoTope(app.maxFileBytes)}` (hoy 400), sin tocar el
  cuerpo cuando `content-length` lo anuncia, y sin escribir nada en el almacenamiento ni en la base.
- Sin `content-length` (envío por partes), la ruta deja de leer el cuerpo apenas pasa el tope y responde el mismo 413:
  nunca lo lee entero.
- Un cuerpo dentro del tope, con o sin `content-length`, llega íntegro a la ruta (la factura se guarda byte a byte; el
  archivo de un trabajo se agrega).
- La sesión se sigue mirando antes que el tope: sin sesión, 401 sin leer el cuerpo.
- Actualizar la prueba vieja que fija 400 para la factura sobre el tope (`capabase_core/test/consola-catalogo.test.ts`).

**NO**
- El 413 de `POST cobro/:proveedor/notificacion` antes de validar la firma (→ #63 RF-18, bloque 2 · Spec §1.6 RF-18 ·
  `01-spec-RF-18.md` §3 SÍ «Tope de la notificación»); si el bloque 2 dejó un ayudante para cortar un cuerpo, se
  reutiliza (FA-125).
- Las rutas que leen JSON con `body(req)` (`req.json()`): no reciben archivos ni avisos; quedan en §8.
- El control por archivo después de leer: `exigirTamanoFactura` (`capabase_core/src/plataforma/cobros.ts:47-49`, 400) y
  el `rejected` por archivo de `addFiles` (`capabase_core/src/engine/capabase.ts:848-850`) no cambian.
- `app.maxFileBytes`, `MARGEN_MULTIPART` y el texto de `textoTope` no cambian.
- El historial y la factura de la empresa (`capabase_core/src/cobro/historial.ts`, `emisor-dte.ts`, sus rutas GET): ya
  construidos, sin cambio pedido.
- El SDK (`capabase_core/src/client.ts`, también `uploadFiles`), `capabase_core/docs/CONTRATO-UI.md` y las interfaces: el
  SDK ya muestra el `error` del JSON sea cual sea el código; ninguna pantalla mira el 400 (grep `status === 400` sin
  resultados en `capa_estructura_sass/src` y `capausuario_nicho_*`) y las dos suben un archivo por petición.
- Actualizar RO-110 en `docs/brain/reglas/`: lo hace el bibliotecario.
- Cualquier otro punto del issue (cobro, morosidad, tareas, salud, nicho nuevo, alta de operador): bloques 1, 2, 3 y 5 de
  esta tanda (`00-recepcion.md` §Bloques de la tanda).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/api/handler.ts` | modificar | `exigirLargo` responde 413; lectura del cuerpo de las cinco rutas de archivo con tope que corta el flujo al pasarlo (también sin `content-length`); `POST jobs/:id/files` pasa por el tope; la factura no se traga el error del tope (`.catch(() => null)` de hoy) |
| `capabase_core/test/topes-cuerpo.test.ts` | crear | pruebas de C1 y C3–C7 |
| `capabase_core/test/consola-catalogo.test.ts` | modificar | C2: la prueba «una factura con content-length sobre el tope se corta sin leer el cuerpo» espera 413 |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §Qué mira cada agente, revisor-codigo); gana
sobre la regla de pruebas co-ubicadas de `spec-factory` y se reporta.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos inventados de las pruebas (RO-86): un `Capabase` con `MemoryStore`, `LocalStorage` en una carpeta
temporal y `maxFileBytes: 1048576` (1 MiB; el tope del cuerpo queda en 1 048 576 + 65 536 = 1 114 112 bytes y el texto
es «Supera el máximo de 1 MB por archivo»); un pack con una plantilla fija `t`; la empresa «Empresa Prueba A» con su
admin «Ana Prueba», un trabajo suyo `job` creado con `POST jobs`, y un cobro `pagado` de A registrado por la operadora
«Olga Prueba» (sesión de operador desde una IP permitida). Las cinco rutas de archivo son: `PUT templates/t/docx`,
`POST templates/t/docx`, `POST jobs/<job>/files`, `POST jobs/<job>/compare` (con la sesión de Ana) y
`PUT plataforma/payments/<cobro>/invoice` (con la sesión de Olga). «Sin leer el cuerpo» se observa con
`req.bodyUsed === false` después de la respuesta. Un cuerpo «por flujo» es un `ReadableStream` con `pull` enviado con
`duplex: "half"`, sin `content-length` y con `content-type: multipart/form-data; boundary=----prueba`.

- **C1** · Dado cada una de las cinco rutas de archivo, con su sesión, y una petición con cabecera `content-length:
  1114113` y un cuerpo multipart cualquiera, con un espía en `app.storage.put` · Cuando se llama a la ruta · Entonces
  responde 413 con el cuerpo `{"error":"Supera el máximo de 1 MB por archivo"}`, `req.bodyUsed` es `false` y
  `app.storage.put` no se llamó (las cinco)
  · **Verifica:** `capabase_core/test/topes-cuerpo.test.ts` › «C1 · con content-length sobre el tope las cinco rutas responden 413 sin leer el cuerpo»
- **C2** · Dado la prueba existente de la factura sobre el tope de `capabase_core/test/consola-catalogo.test.ts` (tope
  por omisión de 25 MB) · Cuando se corre · Entonces la petición con `content-length` = `maxFileBytes + 64 * 1024 + 1`
  responde 413 (ya no 400) con «Supera el máximo de 25 MB por archivo», `req.bodyUsed` es `false`, el cobro sigue sin
  `factura` y la bitácora de plataforma no cambia; y la de `content-length` = `maxFileBytes + 1024` responde 200 y el
  cobro queda con `factura.folio` «F-100» (la prueba deja de exigir que se llame `req.formData`: el cuerpo puede leerse
  por flujo)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «una factura con content-length sobre el tope se corta sin leer el cuerpo»
- **C3** · Dado cada una de las cinco rutas de archivo, con su sesión, y un cuerpo por flujo que entrega 64 trozos de
  65 536 bytes (4 MiB en total), uno por cada `pull`, y cuenta los trozos entregados, con un espía en `app.storage.put` ·
  Cuando se llama a la ruta · Entonces responde 413 con el cuerpo `{"error":"Supera el máximo de 1 MB por archivo"}`,
  el flujo entregó 24 trozos o menos (no se leyó entero) y `app.storage.put` no se llamó (las cinco)
  · **Verifica:** `capabase_core/test/topes-cuerpo.test.ts` › «C3 · sin content-length las cinco rutas cortan el cuerpo al pasar el tope y responden 413»
- **C4** · Dado la sesión de Olga y un cuerpo multipart con `folio` «F-200» y `file` = un PDF inventado de 524 288 bytes
  (empieza con `%PDF-1.4`), enviado por flujo en trozos de 65 536 bytes · Cuando llama
  `PUT plataforma/payments/<cobro>/invoice` · Entonces responde 200, el cobro queda con `factura.folio` «F-200» y los
  bytes guardados en `factura.archivo` son iguales byte a byte al PDF enviado
  · **Verifica:** `capabase_core/test/topes-cuerpo.test.ts` › «C4 · un cuerpo dentro del tope sin content-length llega entero a la factura»
- **C5** · Dado una petición a `POST jobs/<job>/files` sin cookie ni `Authorization` y con `content-length: 1114113` ·
  Cuando se llama a la ruta · Entonces responde 401 con el cuerpo `{"error":"Tu sesión terminó. Vuelve a entrar."}` (la
  sesión antes que el tope, RO-118) y `req.bodyUsed` es `false`
  · **Verifica:** `capabase_core/test/topes-cuerpo.test.ts` › «C5 · sin sesión responde 401 antes del tope y sin leer el cuerpo»
- **C6** · Dado la sesión de Ana, un espía en `app.storage.put` y un `FormData` con dos archivos `files`, `a.txt` y
  `b.txt`, de 614 400 bytes cada uno (cada uno bajo `maxFileBytes`; juntos, más que el tope de 1 114 112), enviado como
  los bytes de `new Response(fd)` con su `content-type`, una vez con `content-length` igual a su largo y otra por flujo ·
  Cuando se llama `POST jobs/<job>/files` · Entonces las dos responden 413 con `{"error":"Supera el máximo de 1 MB por
  archivo"}` (hoy, 200 con los dos agregados), `app.storage.put` no se llamó y `GET jobs/<job>` devuelve `files` vacío
  · **Respuesta:** issue.md §Respuestas RF-22 · P1
  · **Verifica:** `capabase_core/test/topes-cuerpo.test.ts` › «C6 · varios archivos que juntos pasan el tope de uno responden 413»
- **C7** · Dado la sesión de Ana y un `FormData` con un archivo `files` `nota.txt` de 524 288 bytes (texto inventado),
  enviado por flujo en trozos de 65 536 bytes · Cuando se llama `POST jobs/<job>/files` · Entonces responde 200 con
  `rejected` igual a `[]` y `job.files` con un solo archivo de `name` «nota.txt» y `size` 524288
  · **Verifica:** `capabase_core/test/topes-cuerpo.test.ts` › «C7 · un archivo dentro del tope sin content-length se agrega al trabajo»
- **C8** · Dado el cambio construido (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`,
  FA-138) · Cuando corren `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck` y `pnpm --filter
  capausuario_nicho_juridico test` desde la raíz · Entonces los tres salen con código 0
  · **Verifica:** esos tres comandos y su código de salida

No aplican la Regla D ni textos de pantalla: el issue pide «Solo backend y scripts; ninguna pantalla» (`issue.md:34`).

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura nueva en la base ni en un orquestador; el cambio evita escrituras (un cuerpo
  sobre el tope no llega a `storage.put`). Pruebas con `MemoryStore` y carpeta temporal, datos inventados, sin red.
- **Riesgo de seguridad:** un cuerpo enorme sin `content-length` que hoy se lee entero en memoria (C3). Que el corte
  quede antes de la sesión y deje probar rutas sin sesión: C5. Que la factura se trague el error del tope y responda otro
  400 con algo guardado: C3 (ruta de la factura) y C4.
- **Nivel esperado: alto.** Lo sube `capabase_core/src/api/handler.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json`, `capabase_core/src/api/**`; ADR-034; skill `reglas-proyecto` §revisor-riesgo). Nunca
  auto-merge. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **Comportamiento que cambia para el cliente:** las cinco rutas pasan de 400 a 413 con el mismo texto; en
  `POST jobs/:id/files`, un lote de varios archivos que juntos pasan `maxFileBytes` + 64 KiB, que hoy da 200, pasa a 413
  (aceptado en la Respuesta RF-22 · P1). El método `api.uploadFiles` del SDK, que hoy ninguna pantalla usa, queda sujeto
  a ese tope.
- **S1** · El código es 413 y el texto, el de `textoTope`: el issue fija el código (`issue.md:28`) y no un texto; el
  texto sale del núcleo, como pide la skill `reglas-proyecto` §Mensajes (recepción, Duda 3).
- **S2** · El 413 de la notificación de cobro lo construye el bloque 2 (se construye antes que este,
  `01-spec-RF-18.md` §3 SÍ). Si al llegar aquí el bloque 2 no lo dejó, no se agrega en este bloque: lo verá la spec de
  integración (`01-spec-INT-1.md`).
- **S3** · «Sin leerlo entero» se mide como en C3: con un flujo de 4 MiB y un tope de 1 114 112 bytes, a lo más 24 trozos
  de 64 KiB (1,5 MiB) entregados, lo que deja margen a los búferes del flujo.
- **S4** · Con `content-length` presente y dentro del tope, el servidor HTTP no entrega más bytes que los anunciados, así
  que la ruta puede leer el cuerpo sin el contador; el contador es obligatorio solo sin esa cabecera (C3, C6). Fuente:
  RO-110.

## 7. Preguntas abiertas
Ninguna. La única (P1, varios archivos en `POST jobs/:id/files`) la respondió smorales-ia (`issue.md:51`) y queda
aplicada en C6.

## 8. Fuera de la Spec
- La Spec no fija ningún tope de tamaño ni el código 413 (grep de «413», «MB» y «demasiado grande» sin resultados en la
  Spec): el 413 sale del issue (#46, `issue.md:28`) y de RO-110, y «un archivo por petición» de la Respuesta RF-22 · P1.
  Queda para quien mantenga la Spec; esta tarea no toca `docs/_md/`.
- Tope de las rutas JSON (`body(req)` con `req.json()`, también públicas como `POST auth/login`): RO-110 nombra solo
  `formData()`, `req.text()` y archivos, y el issue solo «archivos o avisos». Queda fuera de esta tanda.
