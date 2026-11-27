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
| `CAPABASE_DATA_DIR` | sí sin Postgres | Carpeta de un **volumen** de Railway (p. ej. `/data`): ahí quedan archivos subidos, salidas y la carpeta de la organización. Sin volumen se pierden en cada despliegue |
| `LLM_BASE_URL` · `LLM_API_KEY` · `LLM_MODEL` (+ `LLM_MODEL_FAST`, `LLM_MODEL_PRECISE`) | para usar IA | Gateway compatible con OpenAI (OpenRouter por defecto). Sin clave funciona el lector local |

Los archivos (subidos, generados y la carpeta de la organización) siempre van al almacenamiento de archivos
(`FileStorage`, hoy disco local): con Postgres igual hace falta el volumen hasta que exista un adaptador de
almacenamiento externo (S3/Supabase Storage/OneDrive).

## Lo que solo puede hacer el responsable

1. Crear el proyecto en Railway (es de pago según uso) y conectarlo al repo con la app de Railway en GitHub.
2. Pegar los valores secretos: `SESSION_SECRET`, `LLM_API_KEY` y `DATABASE_URL` (en Doppler o en Railway).
3. Elegir los dominios propios de producción (los `*.up.railway.app` son provisorios).

Todo lo demás (servicios, variables no secretas, volumen, chequeo de salud) lo puede dejar listo una sesión con la
sesión de Railway abierta en el navegador.
