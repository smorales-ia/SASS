---
name: reglas-proyecto
description: Lo propio de Fabrica SaaS documental para los agentes de la fábrica (skill de proyecto de nombre fijo, DF-028). Monorepo núcleo capabase_core + nichos; reglas de dominio y de datos.
---

# reglas-proyecto · Fabrica SaaS documental

Skill de proyecto de nombre fijo: si choca con la spec de una tarea, gana esta skill y se reporta.

## Estructura (ADR-901)
- `capabase_core/` — paquete `@capabase/core`: motor, API (`src/api/handler.ts`), SDK (`src/client.ts`), tipos
  (`src/types.ts`). Sin interfaz. Pruebas: `pnpm --filter @capabase/core test`.
- `capausuario_nicho_generico/` (puerto 3001) y `capausuario_nicho_juridico/` (puerto 3002) — Next.js 15; su dominio
  vive en `lib/pack.ts`; la API completa se monta en `app/api/[...path]/route.ts` (no se edita).
- Un cambio que sirve a más de un nicho va al núcleo, nunca copiado en una app.

## Reglas que todo agente cumple
- Plantilla fija = la IA solo lee; nunca se agrega redacción con IA a una plantilla `fixed` (ADR-902).
- Nada se aprueba, entrega ni envía sin confirmación humana; datos ausentes salen `______` (ADR-903).
- Montos: texto canónico con punto decimal y todas sus cifras; sumas con `sumDecimals`/`equalDecimals`, nunca `Number`.
- La interfaz no nombra modelos ni proveedores de IA.
- `idea_base/` tiene datos personales reales: no se lee para fixtures ni se copia al código; usar `muestras/` (RO-04).
- Textos visibles en español sobrio sin signos de exclamación; código en inglés.

## Qué mira cada agente
- **revisor-seguridad:** sesión y roles en cada ruta nueva del handler; nada de `.data/`, `.env*` ni `idea_base/` en el PR.
- **revisor-codigo:** que el cambio del núcleo tenga prueba en `capabase_core/test/` y que la prueba del jurídico siga en verde.
- **revisor-riesgo:** `capabase_core/src/engine/**`, `src/auth/**` y `src/api/**` son riesgo alto (afectan a todos los nichos).
