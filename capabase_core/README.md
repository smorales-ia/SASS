# @capabase/core

Núcleo común de todos los SaaS documentales. Se construye una vez; cada nicho lo usa con su **pack**.

## Entradas del paquete
| Import | Para qué | Dónde corre |
|---|---|---|
| `@capabase/core` | Tipos, utilidades chilenas (RUT, números es-CL, montos en palabras, fechas), `STATUS_LABELS`, `displayValue`, `isFieldActive` | navegador y servidor |
| `@capabase/core/client` | SDK tipado de la API (`api.login`, `api.createJob`, `api.process`, `api.reviewFields`, `api.approve`, `api.compare`…) | navegador |
| `@capabase/core/server` | Motor `Capabase`, `defineCapabase`, `createHandlers`, lectores, renderizadores, adaptadores | servidor |

## Usarlo en una app Next.js
```ts
// lib/capabase.ts
import "server-only";
import { defineCapabase } from "@capabase/core/server";
import { pack } from "./pack";
export const { app, handlers } = defineCapabase({ pack, demo: false });

// app/api/[...path]/route.ts
import { handlers } from "@/lib/capabase";
export const runtime = "nodejs";
export const { GET, POST, PATCH, PUT, DELETE } = handlers;
```
`next.config.ts`: `transpilePackages: ["@capabase/core"]` y `serverExternalPackages: ["pdfkit","unpdf","exceljs","mammoth","docx","docxtemplater","pizzip","pg"]` (instaladas también en la app).

## El pack (`Pack`, ver `src/types.ts`)
- `documentTypes`: tipos de documento de entrada (con `keywords` para clasificarlos; `extract: false` = solo se adjunta).
- `fields`: datos a leer. `aliases` (rótulos en los documentos), `humanReview` (siempre confirmar), `required`, `showIf` (condicional), `fromCatalog` (precarga desde un mantenedor), `unit`, `decimals`.
- `catalogs`: mantenedores con `seed` para organizaciones nuevas. Además de los tipos de `fields`, un campo de
  mantenedor puede ser `refs` (`ref: { catalog }`: ids de ítems de otro mantenedor de la misma empresa, sin repetidos)
  o `rows` (`columns`: lista de filas; la primera columna identifica la fila). Ambos llegan como lista o como su texto
  JSON y se guardan en `data` como texto JSON completo (RF-61).
- `fromCatalog: { catalog, field, readIfMissing? }`: con `readIfMissing: true`, si el ítem elegido no trae el dato, el
  campo se lee de los insumos como uno común; sin él, nunca se lee. `field` puede apuntar a una columna de la fila
  elegida, `"<campo rows>.<columna>"`, y ser una lista de claves: vale la primera que tenga valor en el ítem elegido
  (p. ej. `["unidades.superficie", "superficie"]`: la columna de la fila y, si falta, el campo del ítem).
- `blankOk: true` en un campo: si queda sin valor, no pide confirmación (sale `______` en el documento); con valor se
  confirma como cualquier otro (nivel bajo, `humanReview`, `required`). Sin `blankOk`, un vacío leído pide confirmación.
- `POST jobs` acepta `selectionRows: { "<catálogo>.<campo rows>": "<valor de la primera columna>" }`: la fila elegida
  del ítem elegido (p. ej. la unidad de un proyecto); se guarda en `Job.selectionRows` y al leer sus columnas entran a
  la copia del ítem. Un valor que el ítem no tiene responde 400.
- `templates[].matrixBy: { catalog, optionalCatalog? }` (RF-58): la plantilla fija se genera solo desde la matriz
  Word vigente que la empresa subió para el ítem elegido (rutas `templates/:id/matrices`); `derivedTags` declara las
  etiquetas que arma `prepare` y los campos de los que salen, para la validación de etiquetas al subir.
- `templates`: `mode: "fixed"` (`docxPath` con etiquetas docxtemplater o `renderBlocks`) o `"dynamic"` (`prompt`, `sections`); `review`; `requires`; `prepare` (datos derivados); `fileName`; `deliveryPath`; `companions`.
- `searchFields` y `listFields` (RF-62): campos en que también busca `GET jobs?q=` y campos cuyo valor viaja en
  `JobSummary.listValues` para la lista. Ninguno sale en `PackInfo`.
- `validations`: reglas que devuelven `Issue` (los `error` bloquean la aprobación).
- `compare`: cotejos (campos a verificar y texto de aprobación).

En las plantillas Word cada campo está disponible como `{clave}` (formateado es-CL), `{clave_raw}`,
`{clave_palabras}` (montos, fechas y RUT en palabras: «once millones ciento once mil ciento once guion uno»); los
datos ausentes salen como `______`.

## API REST (prefijo `/api`)
`auth/login|register|logout|me|profile` · `auth/login/totp` y `auth/totp/setup|enable|disable|backup-codes` (segundo
factor, RF-51) · `auth/google`, `auth/google/vuelta` y `auth/google/cuenta` (ingreso con Google, RF-50) · `pack` · `stats` · `jobs` (CRUD, `files`, `folder`, `folder/import`, `process`, `fields`, `approve`, `regenerate`, `cancel`, `feedback`, `compare`, `outputs/:id?format=docx|pdf|md|html|blocks`) · `catalogs/:id` · `templates/:id/docx` · `templates/:id/matrices` · `folder` · `team` · `settings` · `health`.

## Variables de entorno
`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_MODEL_FAST`, `LLM_MODEL_PRECISE`, `LLM_MAX_TOKENS`, `CAPABASE_DATA_DIR`, `SESSION_SECRET`, `CAPABASE_ALLOW_SIGNUP`, `DATABASE_URL`, `DATABASE_SSL`, `DATABASE_SSL_CA`, `STORAGE_S3_BUCKET`, `STORAGE_S3_ENDPOINT`,
`STORAGE_S3_REGION`, `STORAGE_S3_ACCESS_KEY_ID`, `STORAGE_S3_SECRET_ACCESS_KEY`, `STORAGE_S3_PREFIX`,
`STORAGE_S3_FORCE_PATH_STYLE`, `CORREO_PROVEEDOR`, `BREVO_API_KEY`, `CORREO_REMITENTE`, `CORREO_WEBHOOK_URL`,
`CORREO_WEBHOOK_SECRETO`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `CAPABASE_CLAVE_CIFRADO`,
`CARPETA_ONEDRIVE_CLIENT_ID`, `CARPETA_ONEDRIVE_CLIENT_SECRET`, `CARPETA_GOOGLE_CLIENT_ID`, `CARPETA_GOOGLE_CLIENT_SECRET`,
`EMBUDO_URL`, `CONVERSION_HMAC_SECRET`, `EMBUDO_SAAS`.

Lectura con IA (`src/ai/gateway.ts`, `src/ai/lectura.ts`, issue #108): `LLM_MAX_TOKENS` es el tope de salida de cada
llamada (entero positivo; sin ella o inválida, `32000`). Si una lectura llega cortada por largo, se conservan los datos
completos y los que faltan se piden en grupos de 20 (2 intentos por grupo; lo que no se lee sale del lector local con su
aviso). Un documento de más de 60.000 caracteres va entero, en partes, a la lectura, al borrador y al cotejo. Con
OpenRouter (host `openrouter.ai`) cada solicitud lleva `"provider": { "data_collection": "deny", "zdr": true }`: si
ningún proveedor cumple, la llamada falla y no se reenvía sin la exigencia. Un 400 que rechaza `temperature` se reintenta
una vez sin ella. Los errores del gateway dicen solo el status, nunca el cuerpo del proveedor.

Aviso al embudo de venta (`src/embudo/conversion.ts`, issue #82): con `EMBUDO_URL`, `CONVERSION_HMAC_SECRET` y
`EMBUDO_SAAS` (el nombre del SaaS en el embudo), una empresa que llegó con `/crear-cuenta?l=<token>` y aceptó la
privacidad avisa `cuenta_creada`, `plan_contratado` (primer pago que calza) y `cuenta_cancelada` (cancelación cerrada)
con un `POST <EMBUDO_URL>/api/conversion` firmado en `X-Iapro-Firma` (`t=<unix>,v1=<HMAC-SHA256 de "<t>.<cuerpo>">`).
Reintenta 2 veces ante un 5xx o un error de red, nunca ante un 4xx, y no frena el alta ni el pago. Sin una de las tres,
no se envía nada. `CONVERSION_HMAC_SECRET` es secreto: solo en el servidor (Doppler).

Carpeta del cliente (`src/carpeta/`, RF-77): cada empresa guarda en la carpeta interna (`orgs/<org>/carpeta`) o conecta su
OneDrive o su Google Drive desde Empresa. Un proveedor existe solo si `CAPABASE_CLAVE_CIFRADO` y sus dos variables
(`CARPETA_ONEDRIVE_*` o `CARPETA_GOOGLE_*`) tienen texto; se leen en cada petición. Sin ellas, `POST carpeta/conectar`
responde 404 y todas las empresas usan la interna. Son variables aparte de `GOOGLE_CLIENT_*`: el ingreso con Google y la
carpeta se prenden por separado. La URI de vuelta que se registra en los dos proveedores es `CAPABASE_APP_URL` +
`/api/carpeta/vuelta`. `CAPABASE_CLAVE_CIFRADO` cifra el token de renovación de cada conexión; cambiarla deja las conexiones
sin poder leerse (las empresas vuelven a la interna hasta conectar de nuevo). Ella y los dos `*_CLIENT_SECRET` son
secretos: solo en el servidor (Doppler). Lo que se confirma con las cuentas reales está en `POR_CONFIRMAR_ONEDRIVE` y
`POR_CONFIRMAR_GOOGLE_DRIVE`.

Ingreso con Google (`src/auth/google.ts`, RF-50): activo solo si `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` tienen texto
(`ingresoGoogleActivo`); sin ellas, las rutas `auth/google*` responden 404 y las pantallas no muestran el botón. La URI de
vuelta que se registra en Google Cloud es `CAPABASE_APP_URL` + `/api/auth/google/vuelta`. `GOOGLE_CLIENT_SECRET` es secreto:
solo en el servidor (Doppler). Lo que se confirma con la cuenta real está en `POR_CONFIRMAR_GOOGLE`.

Correo (`src/avisos/correo.ts`): `CORREO_PROVEEDOR` elige `consola` (por omisión: no envía y deja una línea en el log),
`brevo` (con `BREVO_API_KEY` y `CORREO_REMITENTE`) o `webhook` (con `CORREO_WEBHOOK_URL` y `CORREO_WEBHOOK_SECRETO`, que
firma cada envío). `BREVO_API_KEY` y `CORREO_WEBHOOK_SECRETO` son secretos: solo en el servidor. En producción
`CORREO_PROVEEDOR` no debe ser `consola`: con ese proveedor no sale ningún correo y el enlace de alta de un operador
queda en el log y en la respuesta.

## Persistencia en Postgres (Supabase)
- `defineCapabase` elige el store así: el `store` explícito manda; si no hay y `DATABASE_URL` está definida, usa
  `PostgresStore` con un pool de `pg`; si tampoco, JSON en disco (`FileStore` en `.data/db`). Ver ADR-029.
- `DATABASE_SSL=true|false`: por defecto `true`, salvo que la URL apunte a localhost. No agregues `sslmode` a la URL.
- `DATABASE_SSL_CA`: el certificado PEM de la CA del servidor (en Supabase: Project Settings → Database → SSL, es
  público; en una variable de una línea sirven los `\n` escapados). Con ella la conexión se cifra **y se verifica**:
  úsala en producción. Sin ella se cifra sin verificar el certificado y el log avisa una vez. En Supabase sirve la
  cadena del pooler (puerto 6543, modo transacción): el adaptador no usa sentencias preparadas con nombre.
- Esquema: una tabla `capabase_entities (collection, id, data jsonb, created_at, updated_at)` con clave
  `(collection, id)`, un índice por colección y dos índices de expresión, `(collection, (data->>'orgId'))` y
  `(collection, (data->>'email'))`, con RLS activado y sin políticas (la API de datos de Supabase no la ve; la conexión
  del servidor, dueña de la tabla, sí). Se crea sola antes de la primera operación (`ensureSchema()`, idempotente;
  también se puede llamar al desplegar); en una base con el esquema anterior agrega los índices que faltan.
- `update` es atómico: transacción con `SELECT ... FOR UPDATE`, así dos cambios simultáneos al mismo trabajo no se pisan.
- Volumen: `find(filtro?, pred?)` y `findOne(filtro, pred?)` aceptan un filtro de igualdad (`{ orgId }`, `{ email }`, …)
  que Postgres resuelve en el `where` (`data->>campo = valor`, con el nombre del campo como parámetro) y el archivo JSON
  en memoria, con el mismo resultado; el predicado de JavaScript, si lo hay, se aplica sobre lo que dejó el filtro.
- Sin `STORAGE_S3_BUCKET` los archivos subidos siguen en `LocalStorage` (`.data/archivos`) y el secreto de sesión, si
  falta `SESSION_SECRET`, en `.data`: con Postgres en un hosting efímero, fija `SESSION_SECRET` y guarda los archivos en
  S3 (sección siguiente) o en un volumen persistente.
- Uso directo: `new PostgresStore(pool)` con un `pg.Pool`, o con `PGlite` (Postgres embebido, lo usan las pruebas).

## Archivos en S3 / Supabase Storage
- `defineCapabase` elige el almacenamiento así: el `storage` explícito manda; si no hay y `STORAGE_S3_BUCKET` está
  definida, usa `S3Storage`; si tampoco, disco local (`LocalStorage` en `.data/archivos`). Ver ADR-030.
- Sirve cualquier servicio compatible con S3: Supabase Storage, Cloudflare R2, AWS S3 o MinIO. Sin dependencias nuevas:
  `fetch` de Node y firma AWS Signature V4 propia.
- Variables:
  - `STORAGE_S3_BUCKET`: nombre del bucket (créalo **privado**; la app sirve los archivos, nunca el bucket directo).
  - `STORAGE_S3_ENDPOINT`: URL del servicio. Supabase: `https://<ref>.storage.supabase.co/storage/v1/s3`; R2:
    `https://<cuenta>.r2.cloudflarestorage.com`; MinIO: `http://localhost:9000`. Si falta, AWS S3 de la región.
  - `STORAGE_S3_REGION`: por defecto `us-east-1`. En Supabase, la región del proyecto que muestra la consola; en R2, `auto`.
  - `STORAGE_S3_ACCESS_KEY_ID` y `STORAGE_S3_SECRET_ACCESS_KEY`: credenciales de acceso. Solo en el servidor.
  - `STORAGE_S3_PREFIX` (opcional): carpeta dentro del bucket, p. ej. `produccion`, para compartir un bucket entre
    ambientes o apps.
  - `STORAGE_S3_FORCE_PATH_STYLE` (opcional): `true` por defecto (`endpoint/bucket/clave`), lo exigen Supabase y MinIO;
    `false` para `bucket.endpoint/clave` (AWS con dominio por bucket).
- Cómo obtenerlas en Supabase: **Storage → Buckets → New bucket** (privado) y luego **Storage → S3 Connection**
  (Project Settings → Storage): ahí están el endpoint y la región; en **S3 Access Keys → New access key** se generan el
  *Access key ID* y el *Secret access key* (el secreto se muestra una sola vez). Estas claves saltan las políticas de
  RLS del bucket: trátalas como la clave de servicio.
- Con bucket definido y sin credenciales, la app falla al arrancar (mejor eso que guardar archivos en un disco efímero).
- S3 no tiene carpetas: una carpeta es un prefijo de clave. `ensureDir` deja un marcador `<carpeta>/.keep` para que una
  carpeta vacía (la de entrega de un trabajo recién creado) exista; `list` oculta los nombres que empiezan con «.».
  `remove` lista todo lo que cuelga del prefijo (con paginación) y lo borra objeto por objeto, de a 8 en paralelo.
- Errores de red o 5xx: un reintento corto; después, `S3StorageError` con la operación, el estado HTTP y el código de S3
  (p. ej. `SignatureDoesNotMatch`, `NoSuchBucket`), sin credenciales ni nombres de archivo. Un archivo inexistente responde
  404 «El archivo ya no está disponible», igual que en disco.
- Con S3 (y Postgres) ya no hace falta un volumen para los archivos; solo para el secreto de sesión si no fijas
  `SESSION_SECRET` (fíjalo y la app queda sin estado en disco).
- Uso directo: `new S3Storage({ endpoint, region, bucket, accessKeyId, secretAccessKey, prefix?, forcePathStyle? })`.

## Respaldo y restauración (RF-49)
- La tarea diaria `respaldo` (RF-28, después de `limpieza`) guarda todas las colecciones con registros en un solo archivo
  `respaldos/respaldo-AAAA-MM-DD.json.gz` del almacenamiento de archivos (disco o bucket; día de America/Santiago). Es
  JSON `{ "version": 1, "creado", "colecciones": { "<nombre>": [registros…] } }` comprimido con gzip. Un segundo
  respaldo del mismo día reemplaza el archivo. No respalda los archivos del almacenamiento ni va cifrado aparte: trae
  hashes de contraseñas y secretos cifrados, así que el bucket es privado y ninguna ruta lo entrega.
- Retención: quedan los 14 más recientes y el más reciente de cada una de las 8 semanas (lunes a domingo) más recientes
  con respaldo; los demás `respaldo-*.json.gz` se borran. Otro archivo de `respaldos/` no se toca.
- La consola (`GET plataforma/summary`, campo `respaldo`) muestra el último respaldo; si pasan más de 48 horas sin uno,
  avisa ahí y por correo a los operadores activos, una vez por día.
- Restaurar lo corre una persona, **antes de arrancar el servicio** y sobre una base vacía (el arranque siembra planes y
  operadores). Con las mismas variables del servicio (`DATABASE_URL`, `STORAGE_S3_*`, `CAPABASE_DATA_DIR`), desde la raíz:

  ```
  pnpm --filter capausuario_nicho_juridico exec tsx ../capabase_core/src/tareas/restaurar-respaldo.ts respaldo-AAAA-MM-DD.json.gz
  ```

  Si la base tiene algún registro, se niega y no cambia nada. Los secretos cifrados del respaldo se leen solo con el
  mismo `SESSION_SECRET`.

## Pruebas
`pnpm test` (vitest).
