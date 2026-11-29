# Generador de documentos (nicho genérico)

Interfaz web del SaaS que convierte uno o varios documentos fuente en un documento nuevo (resumen ejecutivo, tabla comparativa, acta, informe, documento formal, lista de verificación o uno descrito desde cero). Sirve a cualquier empresa o profesión: todo el texto sale de `lib/pack.ts` (`branding`) y habla de documentos, archivos y organizaciones. Usa el núcleo común `@capabase/core` del monorepo: la API REST vive en `app/api/[...path]/route.ts` y las plantillas en `lib/pack.ts`. Las reglas que cumple la interfaz están en `capabase_core/docs/CONTRATO-UI.md`; la decisión de diseño, en `docs/brain/decisiones/ADR-045-interfaz-generica-v2.md`.

## Cómo correrla

Desde la raíz del monorepo (`C:\proyectos\GitHub\SASS`):

```bash
pnpm install
pnpm --filter capausuario_nicho_generico dev      # http://localhost:3001
pnpm --filter capausuario_nicho_generico typecheck
pnpm --filter capausuario_nicho_generico lint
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
- `/dashboard` inicio: resumen (generados, en proceso, este mes), documentos recientes y sugerencia.
- `/plantillas` catálogo de plantillas con filtros por categoría, búsqueda y detalle de cada una. «Usar esta plantilla» abre el asistente con ella elegida.
- `/nuevo` asistente de 4 pasos (plantilla, archivos, procesamiento, entrega). El borrador queda en la URL (`?paso=2&id=...`); `?plantilla=<id>` preselecciona la plantilla.
- `/trabajos/[id]/proceso` avance en vivo (sondeo cada 1,5 s), cancelación y reintento.
- `/trabajos/[id]` vista previa como hoja, descargas (Word, PDF, Markdown), versiones, regenerar, envío por correo y valoración.
- `/historial` búsqueda, filtros por plantilla, estado y fechas, y paginación.
- `/configuracion` perfil, equipo (miembros y roles) y preferencias de la organización.

El inicio y el historial aceptan `?estado=vacio` o `?estado=error` para revisar esos estados.

## Diseño

Barra superior, tema claro único (fondo cálido, primario azul) y primitivas `radix-ui` con el estilo `nova` de shadcn. Las fuentes son la pila del sistema; `--font-heading`, `--font-serif` y `--font-mono` en `app/globals.css` permiten cambiarlas en un solo lugar. Todo resultado se presenta como borrador que una persona revisa antes de usarlo, y lo que no está en los archivos queda en blanco.

## Datos de ejecución

Todo lo que se sube y genera queda en `.data/`. Para empezar de cero, detén el servidor y borra esa carpeta.
