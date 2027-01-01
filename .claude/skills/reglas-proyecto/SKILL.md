---
name: reglas-proyecto
description: Lo propio de Fabrica SaaS documental para los agentes de la fábrica (skill de proyecto de nombre fijo, DF-028). Monorepo núcleo capabase_core + nichos; reglas de dominio y de datos.
---

# reglas-proyecto · Fabrica SaaS documental

Skill de proyecto de nombre fijo: si choca con la spec de una tarea, gana esta skill y se reporta.

## Estructura (ADR-002)
- `capabase_core/` — paquete `@capabase/core`: motor, API (`src/api/handler.ts`), SDK (`src/client.ts`), tipos
  (`src/types.ts`). Sin interfaz. Pruebas: `pnpm --filter @capabase/core test`.
- `capausuario_nicho_generico/` (puerto 3001) y `capausuario_nicho_juridico/` (puerto 3002) — Next.js 15; su dominio
  vive en `lib/pack.ts`; la API completa se monta en `app/api/[...path]/route.ts` (no se edita).
- Un cambio que sirve a más de un nicho va al núcleo, nunca copiado en una app. Un texto, plazo o constante que el
  núcleo ya define se importa del SDK en la pantalla, y una pieza de una pantalla hermana se exporta: nunca se reescribe.

## Reglas que todo agente cumple
- Plantilla fija = la IA solo lee; nunca se agrega redacción con IA a una plantilla `fixed` (ADR-009).
- Nada se aprueba, entrega ni envía sin confirmación humana; datos ausentes salen `______` (ADR-010).
- Montos: texto canónico con punto decimal y todas sus cifras; sumas con `sumDecimals`/`equalDecimals`, nunca `Number`.
- La interfaz no nombra modelos ni proveedores de IA.
- `idea_base/` tiene datos personales reales: no se lee para fixtures ni se copia al código; usar `muestras/` (RO-86).
- Textos visibles en español sobrio sin signos de exclamación. Nombres del código: en inglés dentro de
  `capabase_core/src/{engine,store,storage,render,readers,ai,util,auth}` y en el contrato del SDK (`types.ts`,
  `client-types.ts`); en español en las demás carpetas del núcleo y en los nichos. Un archivo nuevo sigue a su carpeta;
  uno existente, a los nombres que ya tiene. Los términos chilenos o del negocio sin traducción exacta (rut, uf, matriz,
  mutuaria, cotejo) quedan en español en cualquier carpeta. Nunca se renombra solo por idioma.

## Mensajes
- Literales de la Spec (RN-06 y tablas de textos) o del núcleo; nunca inventados. Español de Chile, tuteo, segunda
  persona singular, sin exclamaciones ni emojis, sin culpar; dicen qué pasó y qué hacer.
- Canónicos del SDK (`capabase_core/src/client.ts`): sin red, «No hay conexión con el servidor. Revisa tu conexión e
  inténtalo de nuevo.»; error sin detalle, «Algo no salió bien. Inténtalo de nuevo.». Ningún texto técnico
  (`SyntaxError`, código interno, mensaje crudo de un proveedor) llega a la pantalla: se usa `mensajeDeError` de
  `capa_estructura_sass/src/comun/use-accion.ts`.
- El resumen de una lista no se deriva de una lista vacía por error («Estás al día.» junto a un error de carga).
- Un texto público o legal (portada, privacidad, términos) solo promete lo que el código hace hoy: cada borrado,
  plazo o tercero que nombra se contrasta con el código que lo cumple antes de dejarlo.

## Regla D · feedback de progreso en mutaciones
- Mientras la acción está en vuelo, el botón queda deshabilitado con su texto en gerundio y «…» (U+2026), p. ej.
  «Guardando…»; doble envío imposible. Con error, vuelve a habilitarse y el mensaje va junto al formulario.
- Excepción: si el éxito cambia de pantalla (entrar, crear cuenta, aceptar invitación), el botón sigue en vuelo hasta
  que la pantalla cambie (`mantenerTrasExito` de `useAccion`); solo un error lo rehabilita.
- Lo que no se puede deshacer pide confirmación antes (ADR-010).

## Qué mira cada agente
- **revisor-seguridad:** sesión y roles en cada ruta nueva del handler; nada de `.data/`, `.env*` ni `idea_base/` en el PR.
- **revisor-codigo:** que el cambio del núcleo tenga prueba en `capabase_core/test/` y que la prueba del jurídico siga en verde;
  que una prueba nueva que muta con cookie mande la cabecera `Origin` (RO-118).
- **revisor-riesgo:** `capabase_core/src/engine/**`, `src/auth/**` y `src/api/**` son riesgo alto (afectan a todos los nichos).
