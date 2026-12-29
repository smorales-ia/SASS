# Contexto · tarea #84 (solo punteros)

## Filas del INDICE
- El INDICE (`docs/brain/INDICE.md`) no tiene fila para correo de entrada ni para Brevo como tema propio. La fila más cercana: «Ambientes de la app … Brevo» → `docs/brain/puesta-en-marcha.md §Ambientes de la app` (solo para la configuración de Brevo; no aplica al código).

## ADR y RO que aplican
- ADR-050 · Cierre del producto jurídico: correo de visto bueno por reenvío → `docs/brain/decisiones/ADR-050-cierre-del-producto.md`.
- ADR-048 · Correo de Brevo en `correo.juridico.iapro.cl` (solo contexto de configuración) → `docs/brain/decisiones/ADR-048-dos-ambientes-en-railway.md`.
- RO-110 · Todo cuerpo que llega de internet se acota antes de leerlo → `docs/brain/reglas/capa-servidor.md`.
- RO-99 · Un cambio que solo agrega no rompe pruebas viejas → `docs/brain/reglas/tests.md`.

## Tramos de la Spec
- RF-69 · línea 204 (1 línea, §1.14, sección desde línea 198, 14 líneas) → `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md`.
- RF-70 · línea 205 (1 línea, §1.14) → solo si el redactor toca el cotejo o la respuesta.
- RN-06 · línea 31 (§1.1) → solo si se añade un texto visible.

## Código
- `capabase_core/src/entrada/brevo.ts` (`leerAviso`, línea 67; adjuntos línea 83–86).
- `capabase_core/src/entrada/correo-entrada.ts` (líneas 264–268 y 283).
- `capabase_core/src/util/misc.ts` (`safeFileName`, línea 39).
- `capabase_core/test/correo-entrada.test.ts` (pruebas existentes).

## CLAUDE.md de carpeta que se cargarán
- Ninguno en `capabase_core/` (`find` por el patrón del mapa no lo encontró en la ruta del issue). Se revisa en la construcción.
