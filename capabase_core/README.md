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
- `catalogs`: mantenedores con `seed` para organizaciones nuevas.
- `templates`: `mode: "fixed"` (`docxPath` con etiquetas docxtemplater o `renderBlocks`) o `"dynamic"` (`prompt`, `sections`); `review`; `requires`; `prepare` (datos derivados); `fileName`; `deliveryPath`; `companions`.
- `validations`: reglas que devuelven `Issue` (los `error` bloquean la aprobación).
- `compare`: cotejos (campos a verificar y texto de aprobación).

En las plantillas Word cada campo está disponible como `{clave}` (formateado es-CL), `{clave_raw}`,
`{clave_palabras}` (montos y fechas en palabras); los datos ausentes salen como `______`.

## API REST (prefijo `/api`)
`auth/login|register|logout|me|profile` · `pack` · `stats` · `jobs` (CRUD, `files`, `folder`, `folder/import`, `process`, `fields`, `approve`, `regenerate`, `cancel`, `feedback`, `compare`, `outputs/:id?format=docx|pdf|md|html|blocks`) · `catalogs/:id` · `templates/:id/docx` · `folder` · `team` · `settings` · `health`.

## Variables de entorno
`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_MODEL_FAST`, `LLM_MODEL_PRECISE`, `CAPABASE_DATA_DIR`, `SESSION_SECRET`, `CAPABASE_ALLOW_SIGNUP`, `DATABASE_URL`, `DATABASE_SSL`, `DATABASE_SSL_CA`.

## Persistencia en Postgres (Supabase)
- `defineCapabase` elige el store así: el `store` explícito manda; si no hay y `DATABASE_URL` está definida, usa
  `PostgresStore` con un pool de `pg`; si tampoco, JSON en disco (`FileStore` en `.data/db`). Ver ADR-029.
- `DATABASE_SSL=true|false`: por defecto `true`, salvo que la URL apunte a localhost. No agregues `sslmode` a la URL.
- `DATABASE_SSL_CA`: el certificado PEM de la CA del servidor (en Supabase: Project Settings → Database → SSL, es
  público; en una variable de una línea sirven los `\n` escapados). Con ella la conexión se cifra **y se verifica**:
  úsala en producción. Sin ella se cifra sin verificar el certificado y el log avisa una vez. En Supabase sirve la
  cadena del pooler (puerto 6543, modo transacción): el adaptador no usa sentencias preparadas con nombre.
- Esquema: una tabla `capabase_entities (collection, id, data jsonb, created_at, updated_at)` con clave
  `(collection, id)` y un índice por colección, con RLS activado y sin políticas (la API de datos de Supabase no la ve;
  la conexión del servidor, dueña de la tabla, sí). Se crea sola antes de la primera operación (`ensureSchema()`,
  idempotente; también se puede llamar al desplegar).
- `update` es atómico: transacción con `SELECT ... FOR UPDATE`, así dos cambios simultáneos al mismo trabajo no se pisan.
- Volumen: `find`/`findOne` reciben un predicado de JavaScript y cargan la colección completa; alcanza para miles de filas
  por colección. Cuando no alcance, el punto de cambio es `PostgresCollection.loadAll` (filtro declarativo traducido a SQL).
- Los archivos subidos siguen en `LocalStorage` (`.data/archivos`) y el secreto de sesión, si falta `SESSION_SECRET`, en
  `.data`: con Postgres en un hosting efímero, fija `SESSION_SECRET` y un volumen persistente para los archivos.
- Uso directo: `new PostgresStore(pool)` con un `pg.Pool`, o con `PGlite` (Postgres embebido, lo usan las pruebas).

## Pruebas
`pnpm test` (vitest).
