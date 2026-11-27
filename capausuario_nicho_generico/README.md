# Generador de documentos (nicho genérico)

Interfaz web del SaaS que convierte uno o varios documentos fuente en un documento nuevo (resumen ejecutivo, tabla comparativa, acta, informe, documento formal, lista de verificación o uno descrito desde cero). Usa el núcleo común `@capabase/core` del monorepo: la API REST vive en `app/api/[...path]/route.ts` y las plantillas del nicho en `lib/pack.ts`.

## Cómo correrla

Desde la raíz del monorepo (`C:\proyectos\GitHub\SASS`):

```bash
pnpm install
pnpm --filter capausuario_nicho_generico dev      # http://localhost:3001
pnpm --filter capausuario_nicho_generico typecheck
pnpm --filter capausuario_nicho_generico build
pnpm --filter capausuario_nicho_generico start    # producción, puerto 3001
```

Para configurar variables, copia `.env.example` a `.env.local` y ajusta lo que necesites.

## Usuario de demostración (solo desarrollo)

Al arrancar, el motor crea una organización de prueba con este acceso:

- Correo: `demo@generador.local`
- Contraseña: `demo12345`

En desarrollo la portada muestra estos datos con un botón para completarlos. También puedes crear una cuenta nueva desde "Crear una cuenta".

## Variables de entorno (`.env.example`)

| Variable | Para qué sirve |
| --- | --- |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_MODEL_FAST`, `LLM_MODEL_PRECISE` | Redacción asistida (opcional). Sin ellas funciona el lector local, que arma el borrador con frases de los propios documentos. |
| `DATABASE_URL`, `DATABASE_SSL` | Base de datos Postgres/Supabase (opcional). Sin ella se usa JSON en disco. La tabla se crea sola; `DATABASE_SSL` por defecto `true` salvo en localhost. |
| `CAPABASE_DATA_DIR` | Carpeta de la base de datos y los archivos. Por defecto `./.data` (ignorada por git). |
| `SESSION_SECRET` | Secreto para firmar sesiones. Si falta, se genera y guarda en la carpeta de datos. |
| `CAPABASE_ALLOW_SIGNUP` | `false` cierra el registro público (solo por invitación). |
| `DEMO_EMAIL`, `DEMO_PASSWORD`, `DEMO_DISABLED` | Usuario de demostración. Usa `DEMO_DISABLED=true` en producción. |

## Pantallas

- `/` portada con acceso, registro y recuperación de acceso.
- `/dashboard` resumen y documentos recientes.
- `/nuevo` asistente de 3 pasos (archivos, plantilla, parámetros). El borrador queda en la URL (`?paso=2&id=...`).
- `/trabajos/[id]/proceso` avance en vivo, cancelación y reintento.
- `/trabajos/[id]` vista previa, descargas (Word, PDF, Markdown), versiones, regenerar y valoración.
- `/historial` búsqueda, filtros y paginación.
- `/configuracion` perfil, equipo y preferencias de la organización.

El inicio y el historial aceptan `?estado=vacio` o `?estado=error` para revisar esos estados.

## Datos de ejecución

Todo lo que se sube y genera queda en `.data/`. Para empezar de cero, detén el servidor y borra esa carpeta.
