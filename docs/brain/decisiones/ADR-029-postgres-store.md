# ADR-029 · Persistencia en Postgres (Supabase) con una tabla jsonb

- **Fecha:** 26-nov-2026 · **Decidió:** el equipo técnico (criterio delegado por el responsable) · **Estado:** vigente

**Decisión.** El núcleo trae `PostgresStore`, un adaptador de `Store` (ADR-017) sobre una interfaz mínima de cliente SQL
que cumplen `pg.Pool` (producción, Supabase) y `PGlite` (pruebas, Postgres embebido sin Docker). Guarda todas las
colecciones en una sola tabla `capabase_entities (collection, id, data jsonb, created_at, updated_at)` con clave
`(collection, id)`, índice por colección y RLS activado sin políticas. El esquema se crea solo, de forma perezosa e
idempotente, antes de la primera operación. `update` corre en una transacción con `SELECT ... FOR UPDATE`. `defineCapabase`
lo usa cuando `DATABASE_URL` está definida y no se pasa un `store` explícito (`DATABASE_SSL=true|false`, por defecto SSL
salvo en localhost); sin `DATABASE_URL` todo sigue en JSON en disco. En producción se define `DATABASE_SSL_CA` (la CA
pública del servidor) para que el certificado se verifique; sin ella la conexión va cifrada sin verificar y el log avisa.

**Consecuencias.** Pasar a Supabase es definir dos variables, sin migraciones ni cambios en el motor ni en los packs.
`find`/`findOne` cargan la colección completa y filtran en JavaScript: sirve para el volumen actual; cuando crezca se
agrega un filtro declarativo a `Collection` y se traduce a SQL en `PostgresCollection.loadAll`. El SSL cifra sin verificar
el certificado. Los archivos siguen en disco local (`FileStorage`), así que en un hosting efímero hace falta un volumen o
un adaptador de archivos aparte, y fijar `SESSION_SECRET`. `pg` va en `serverExternalPackages` y como dependencia de
cada app.
