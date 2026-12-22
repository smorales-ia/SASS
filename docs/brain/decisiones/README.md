# Decisiones del proyecto (ADR)

Una decisión por archivo: `ADR-nnn-<slug>.md`. Las decisiones de la fábrica viven aparte, en
`.fabrica/brain/decisiones/` (DF-nnn), y llegan solas con cada actualización de la fábrica.

**Numeración:** un DF de la fábrica lleva el número de la decisión de la que salió en su proyecto de origen, así que un
ADR propio con ese mismo número se leería como su fuente (el cerebro de la fábrica exigiría una línea «→ DF-nnn» y el
gate fallaría). Por eso las decisiones del proyecto usan solo números **que no son DF** (ver `.fabrica/brain/decisiones/`)
y los más bajos posibles: el verificador del brain avisa por cada número faltante y un rango alto (900+) infla su
salida JSON hasta romper una prueba de la fábrica. El siguiente libre: 053.

| ADR | Decisión | Fecha |
|---|---|---|
| [002](ADR-002-nucleo-y-packs.md) | Un SaaS = núcleo `capabase_core` + pack declarativo + capa visual por nicho | 25-nov-2026 |
| [009](ADR-009-plantilla-fija-y-dinamica.md) | Dos modos de plantilla: fija (la IA solo lee) y dinámica (borrador redactado) | 25-nov-2026 |
| [010](ADR-010-revision-humana-sin-invencion.md) | Revisión humana obligatoria configurable y nada inventado (`______`) | 25-nov-2026 |
| [013](ADR-013-gateway-ia-y-lector-local.md) | Gateway de IA compatible con OpenAI y lector local sin IA de respaldo | 25-nov-2026 |
| [017](ADR-017-adaptadores-de-persistencia.md) | Persistencia, archivos e IA detrás de interfaces intercambiables | 25-nov-2026 |
| [025](ADR-025-adopcion-de-la-fabrica.md) | El proyecto usa la fábrica copiando lo esencial y mantiene su propio cerebro | 25-nov-2026 |
| [029](ADR-029-postgres-store.md) | Persistencia en Postgres/Supabase con una tabla jsonb, elegida por `DATABASE_URL` | 26-nov-2026 |
| [034](ADR-034-capa-estructural-propia.md) | Capa estructural propia (multiempresa, cuentas, consola del operador, cobro con Mercado Pago y manual, Flow y Lemon Squeezy preparados) y pantallas comunes en `@capabase/estructura`, sin comprar un kit | 05-dic-2026 |
| [030](ADR-030-almacenamiento-s3.md) | Archivos en un bucket compatible con S3 (Supabase Storage, R2, AWS S3, MinIO), sin SDK, elegido por `STORAGE_S3_BUCKET` | 26-nov-2026 |
| [045](ADR-045-interfaz-generica-v2.md) | La interfaz del nicho genérico adopta el diseño v2 (barra superior, tema claro único, `/plantillas`, asistente de 4 pasos) con texto 100 % sin nicho | 28-nov-2026 |
| [048](ADR-048-dos-ambientes-en-railway.md) | Hasta el primer cliente: dos ambientes (dev y prd) del nicho jurídico en el Railway ya pagado, con Postgres y bucket de Railway, `juridico.iapro.cl` y correo en `correo.juridico.iapro.cl` | 08-dic-2026 |
| [050](ADR-050-cierre-del-producto.md) | Cierre del producto jurídico en cinco tandas: correo de visto bueno por reenvío, carpeta del cliente por conector, cola en la base y una matriz por mutuaria | 21-dic-2026 |
