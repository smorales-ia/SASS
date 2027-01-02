# Despliegue de los SaaS (Railway)

Cada nicho es un servicio de Railway construido desde la raíz del monorepo (necesita `capabase_core`). Hasta el primer
cliente hay **un solo nicho desplegado (jurídico) en dos ambientes, `dev` y `production`**, dentro del proyecto `sass`
del workspace de Railway que ya se paga (ADR-048). Los identificadores de cada pieza están en
[puesta-en-marcha.md](puesta-en-marcha.md) §Ambientes de la app.

## El servicio `juridico`

| Ajuste del servicio en Railway | Valor |
|---|---|
| Repositorio y rama | `smorales-ia/SASS` · `main` en `production`, `dev` en `dev` · «Wait for CI» encendido (despliega solo si el `gate` pasa) |
| Root directory | `/` (la raíz del monorepo) |
| Build command | `pnpm install --frozen-lockfile && pnpm --filter capausuario_nicho_juridico build` |
| Start command | `pnpm --filter capausuario_nicho_juridico start` (`next start` respeta `PORT`; Railway publica el 8080) |
| Healthcheck | `/api/health` |
| Watch paths | `/capabase_core/**`, `/capausuario_nicho_juridico/**`, `/capa_estructura_sass/**`, `/pnpm-lock.yaml`, `/package.json` |
| Región | US East (Virginia), igual que su Postgres y su bucket |

**Config as Code no se usa.** Railway lo dejó obsoleto: un servicio que nunca lo usó no puede activarlo desde el
28-ago-2026 y los que lo usan dejan de leerlo el 1-ene-2027. Por eso build, arranque, chequeo y watch paths se fijan en
el panel. `capausuario_nicho_<nicho>/railway.json` queda en el repo solo como referencia de esos valores: cambiarlo
no cambia el despliegue. Un nicho nuevo copia esta tabla en su servicio.

## Variables por servicio

Nombres solamente; los valores secretos van en Doppler (proyecto `sass-juridico`, configs `dev` y `prd`), que los
sincroniza con Railway. Las que no son secretas y las de referencia (`${{…}}`) viven en el panel de Railway.

| Variable | Obligatoria | Para qué | Valor en dev / prd |
|---|---|---|---|
| `SESSION_SECRET` | sí | Firma de sesiones (32+ caracteres aleatorios). Sin ella se genera una por disco y se pierden las sesiones en cada despliegue | Doppler, distinta en cada ambiente |
| `DEMO_DISABLED` | sí en prd | No crear el usuario de demostración | `false` / `true` |
| `CAPABASE_APP_URL` | sí | URL pública para enlaces de correos y vueltas de pago | `https://${{RAILWAY_PUBLIC_DOMAIN}}` / `https://juridico.iapro.cl` |
| `CAPABASE_ALLOW_SIGNUP` | según venta | `false` = solo por invitación (B2B); `true` = registro abierto | sin definir (abierto) |
| `DATABASE_URL` · `DATABASE_SSL` | recomendada | Postgres. Sin ella los datos van a archivos JSON en `CAPABASE_DATA_DIR` | `${{Postgres.DATABASE_URL}}` · `false` (red privada de Railway, ADR-048) |
| `DATABASE_SSL_CA` | con Postgres fuera de Railway | Certificado público de la CA del servidor (Supabase: Project Settings → Database → SSL). Sin él la conexión va cifrada pero sin verificar quién responde | no se usa |
| `STORAGE_S3_BUCKET` · `STORAGE_S3_ENDPOINT` · `STORAGE_S3_REGION` · `STORAGE_S3_ACCESS_KEY_ID` · `STORAGE_S3_SECRET_ACCESS_KEY` (+ `STORAGE_S3_PREFIX`, `STORAGE_S3_FORCE_PATH_STYLE`) | recomendada | Archivos (subidos, generados y carpeta de la organización) en un bucket **privado** compatible con S3. Detalle en `capabase_core/README.md` | referencias al bucket del ambiente (`${{shelved-lockerbox.BUCKET}}`, …) · prefijo `juridico` · path style `false` |
| `CAPABASE_DATA_DIR` | sí sin Postgres o sin S3 | Carpeta de un **volumen** de Railway (p. ej. `/data`) | no se usa (hay Postgres y bucket) |
| `CORREO_PROVEEDOR` · `CORREO_REMITENTE` · `BREVO_API_KEY` | para enviar correos | Brevo. Sin clave o sin remitente los avisos quedan en la consola (RN-09) | `brevo` · `no-responder@correo.juridico.iapro.cl` · Doppler |
| `CAPABASE_COBRO` · `MP_ACCESS_TOKEN` · `MP_WEBHOOK_SECRET` | para cobrar | Mercado Pago. Sin credenciales el cobro queda manual y cada arranque deja un aviso en el log | `mercadopago` · Doppler: credenciales de prueba en dev, de producción solo en prd |
| `CAPABASE_CRON_SECRET` | para tareas programadas | Protege las rutas que corre el reloj (avisos de prueba, gracia y suspensión) | Doppler |
| `CAPABASE_OPERADOR_EMAIL` · `CAPABASE_OPERADOR_IPS` | para la consola `/plataforma` | Alta del operador (al arrancar sin operadores, envía el enlace de alta a ese correo) y las IP desde donde entra (sin lista, todas) | correo en Doppler, el mismo en los dos · IP sin definir |
| `SENTRY_DSN` | para el registro de errores | Errores 500 de la API, de las tareas programadas y de las pantallas a Sentry (RF-48), filtrados antes de salir. Sin ella solo queda el log. Los dos ambientes envían y se separan por el nombre de `RAILWAY_ENVIRONMENT_NAME`; `RAILWAY_GIT_COMMIT_SHA` es la versión. El navegador la recibe al construir (`NEXT_PUBLIC_SENTRY_DSN`): un cambio pide un despliegue nuevo | Doppler en `dev` y en `prd` |
| `EMBUDO_URL` · `CONVERSION_HMAC_SECRET` · `EMBUDO_SAAS` | para avisar al embudo de venta | Aviso firmado al sitio de ventas cuando una cuenta que llegó desde él se crea, contrata su primer plan o cierra su cancelación (`capabase_core/README.md`). Sin una de las tres no se envía nada | URL y nombre del SaaS en el panel de Railway · `CONVERSION_HMAC_SECRET` en Doppler, la misma que tiene el embudo |
| `LLM_BASE_URL` · `LLM_API_KEY` · `LLM_MODEL` (+ `LLM_MODEL_FAST`, `LLM_MODEL_PRECISE`) | para usar IA | Gateway compatible con OpenAI. Sin clave funciona el lector local (`/api/health` responde `"ai":"local"`). Con OpenRouter (el `LLM_BASE_URL` por omisión) cada solicitud exige proveedores sin retención ni entrenamiento, `"provider": { "data_collection": "deny", "zdr": true }`: si ninguno cumple, la llamada falla sin enviarse a otro y la lectura cae al lector local con su aviso. Con otro proveedor esa exigencia depende de su cuenta | sin definir |
| `LLM_MAX_TOKENS` | no | Tope de salida de cada llamada a la IA (entero positivo). Sin ella o con un valor inválido vale `32000`. Si el modelo no admite ese tope, la lectura cae al lector local: se baja aquí. No es secreta | panel de Railway, sin definir (`32000`) |
| `LLM_COTEJO_MAX_PARTES` | no | Partes de un documento que coteja la IA como máximo (entero positivo, validado como `LLM_MAX_TOKENS`). Sin ella o con un valor inválido vale `10`. El cotejo parte el documento en partes de 60.000 caracteres y cada parte cotejada es una llamada de máxima precisión: el costo de un cotejo crece con este tope (con `10`, hasta 10 llamadas más la del correo de observaciones). Lo que la IA no halló en esas partes lo coteja el lector local sobre el texto completo, y el resultado lo marca con `localReader: "size"`. Un tope bajo deja más datos al lector local, que no lee tablas en columnas ni escaneados. No es secreta | panel de Railway, sin definir (`10`) |

Con `DATABASE_URL` y `STORAGE_S3_BUCKET` definidas el servicio no guarda nada en disco y no necesita volumen (fija
`SESSION_SECRET`). Con solo una de las dos, el volumen sigue haciendo falta para la otra mitad.

**Doppler y Railway.** La sincronización de Doppler necesita un token de Railway de cuenta o de workspace (uno de
proyecto no sirve). Cada config apunta a un servicio concreto (no a «Shared across all services»). Doppler escribe solo
sus propias claves (más `DOPPLER_CONFIG`, `DOPPLER_ENVIRONMENT` y `DOPPLER_PROJECT`) y deja intactas las de referencia
y las no secretas que ya estaban en Railway. Cada cambio en Doppler redespliega el servicio.

## Índices de Postgres al desplegar

Los índices de `capabase_entities` se crean solos en la primera operación después de arrancar
(`createSchema` de `capabase_core/src/store/postgres-store.ts`, `create index if not exists`), sin `CONCURRENTLY`:
con la tabla chica tardan milisegundos, pero bloquean las escrituras mientras se construyen. Si la tabla supera ~1 millón
de filas, antes de desplegar una versión que agregue un índice, créalo a mano con el mismo nombre y la misma definición
(`create index concurrently if not exists <mismo nombre> on capabase_entities …`, fuera de una transacción) y comprueba
que quedó válido (`select indisvalid from pg_index where indexrelid = '<mismo nombre>'::regclass` → `true`; si sale
`false`, bórralo con `drop index concurrently` y repítelo). Al arrancar, el código lo encuentra y no hace nada.

## Lo que solo puede hacer el responsable

1. Crear tokens y pegar los valores secretos en Doppler (`SESSION_SECRET`, `CAPABASE_CRON_SECRET`, `BREVO_API_KEY`,
   `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `LLM_API_KEY` si se usa IA). La lista con el botón de cada paso está en
   [puesta-en-marcha.md](puesta-en-marcha.md) §Ambientes de la app.
2. Aceptar términos o activar planes de pago (crear la aplicación de Mercado Pago, por ejemplo).
3. Mergear los PR a `dev` y a `main`.

Todo lo demás (servicios, variables no secretas, dominios, DNS, chequeo de salud) lo puede dejar listo una sesión con la
sesión de cada herramienta abierta en el navegador.
