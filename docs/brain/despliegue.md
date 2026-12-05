# Despliegue de los SaaS (Railway)

Cada nicho es un servicio de Railway construido desde la raíz del monorepo (necesita `capabase_core`). La config de
despliegue de cada app vive en el repo (riesgo alto, skill `stack-app`): `capausuario_nicho_generico/railway.json` y
`capausuario_nicho_juridico/railway.json` (build con el lockfile congelado, `start` que respeta `PORT`, chequeo
`/api/health`).

## Un servicio por nicho

| Ajuste del servicio en Railway | Valor |
|---|---|
| Repositorio y rama | `smorales-ia/SASS` · `main` (producción). Un ambiente por rama protegida si se usan `dev`/`qa` |
| Root directory | `/` (la raíz del monorepo) |
| Config as code (Railway config file path) | `capausuario_nicho_<nicho>/railway.json` |
| Watch paths | `capabase_core/**` y `capausuario_nicho_<nicho>/**` |

## Variables por servicio

Nombres solamente; los valores van en Doppler (o en el panel de Railway), nunca en el repo.

| Variable | Obligatoria | Para qué |
|---|---|---|
| `SESSION_SECRET` | sí | Firma de sesiones (32+ caracteres aleatorios). Sin ella se genera una por disco y se pierden las sesiones al redeplegar sin volumen |
| `DEMO_DISABLED` | sí (`true`) | No crear el usuario de demostración en producción |
| `CAPABASE_ALLOW_SIGNUP` | según venta | `false` = solo por invitación (B2B); `true` = registro abierto |
| `DATABASE_URL` · `DATABASE_SSL` | recomendada | Postgres (Supabase). Sin ella los datos van a archivos JSON en `CAPABASE_DATA_DIR` |
| `DATABASE_SSL_CA` | sí con Postgres | Certificado público de la CA del servidor (Supabase: Project Settings → Database → SSL). Sin él la conexión va cifrada pero sin verificar quién responde |
| `STORAGE_S3_BUCKET` · `STORAGE_S3_ENDPOINT` · `STORAGE_S3_REGION` · `STORAGE_S3_ACCESS_KEY_ID` · `STORAGE_S3_SECRET_ACCESS_KEY` (+ `STORAGE_S3_PREFIX`, `STORAGE_S3_FORCE_PATH_STYLE`) | recomendada | Archivos (subidos, generados y carpeta de la organización) en un bucket compatible con S3 (Supabase Storage, R2, MinIO). Bucket **privado**. Detalle de cada variable en `capabase_core/README.md` |
| `CAPABASE_DATA_DIR` | sí sin Postgres o sin S3 | Carpeta de un **volumen** de Railway (p. ej. `/data`): ahí quedan la base JSON (sin Postgres) y los archivos (sin S3). Sin volumen se pierden en cada despliegue |
| `LLM_BASE_URL` · `LLM_API_KEY` · `LLM_MODEL` (+ `LLM_MODEL_FAST`, `LLM_MODEL_PRECISE`) | para usar IA | Gateway compatible con OpenAI (OpenRouter por defecto). Sin clave funciona el lector local |

Con `DATABASE_URL` y `STORAGE_S3_BUCKET` definidas el servicio no guarda nada en disco y no necesita volumen (fija
`SESSION_SECRET`). Con solo una de las dos, el volumen sigue haciendo falta para la otra mitad.

## Índices de Postgres al desplegar

Los índices de `capabase_entities` se crean solos en la primera operación después de arrancar
(`createSchema` de `capabase_core/src/store/postgres-store.ts`, `create index if not exists`), sin `CONCURRENTLY`:
con la tabla chica tardan milisegundos, pero bloquean las escrituras mientras se construyen. Si la tabla supera ~1 millón
de filas, antes de desplegar una versión que agregue un índice, créalo a mano con el mismo nombre y la misma definición
(`create index concurrently if not exists <mismo nombre> on capabase_entities …`, fuera de una transacción) y comprueba
que quedó válido (`select indisvalid from pg_index where indexrelid = '<mismo nombre>'::regclass` → `true`; si sale
`false`, bórralo con `drop index concurrently` y repítelo). Al arrancar, el código lo encuentra y no hace nada.

## Lo que solo puede hacer el responsable

1. Crear el proyecto en Railway (es de pago según uso) y conectarlo al repo con la app de Railway en GitHub.
2. Pegar los valores secretos: `SESSION_SECRET`, `LLM_API_KEY`, `DATABASE_URL` (+ `DATABASE_SSL_CA`) y las
   credenciales del bucket `STORAGE_S3_ACCESS_KEY_ID` / `STORAGE_S3_SECRET_ACCESS_KEY` (en Doppler o en Railway).
3. Elegir los dominios propios de producción (los `*.up.railway.app` son provisorios).

Todo lo demás (servicios, variables no secretas, volumen, chequeo de salud) lo puede dejar listo una sesión con la
sesión de Railway abierta en el navegador.
