# Contexto · tarea 64 (tanda: cierre 2 · seguridad, acceso y venta)

## Filas del INDICE
- Núcleo: API, pack, variables → `capabase_core/README.md`
- Núcleo por carpeta (estados, planes, cobros, proveedores de cobro, almacenes, rutas) → `capabase_core/src/`
- Variables de entorno nuevas y dónde se anota un secreto → `docs/brain/` diseño §15 (`capa_estructura_sass/01-diseno-construccion.md`)
- Pantallas comunes → `capa_estructura_sass/src/`
- Contrato para construir una interfaz → `capabase_core/docs/CONTRATO-UI.md`
- Nicho jurídico: dominio y pack → `capausuario_nicho_juridico/lib/pack.ts`
- Plan de cierre de tandas (ADR-050) → `capa_estructura_sass/06-plan-cierre-tandas.md`
- Privacidad → `capabase_core/docs/PRIVACIDAD.md`

## ADR y RO que aplican
- ADR-050 · Cierre del producto jurídico → `docs/brain/decisiones/ADR-050-cierre-del-producto.md`
- RO-106 · Tres almacenes, mismo contrato → `docs/brain/reglas/capa-servidor.md`
- RO-110 · Cuerpo acotado antes de leerlo → `docs/brain/reglas/capa-servidor.md`
- RO-118 · Sesión y rol en cada ruta del handler → `docs/brain/reglas/capa-servidor.md`
- RO-86 · Material del cliente, sin datos reales → `docs/brain/reglas/comandos.md`
- RO-99 · Un cambio que solo agrega no rompe pruebas viejas → `docs/brain/reglas/tests.md`

## Tramos de la Spec (solo punteros)
- §1.11 Seguridad y operación → línea 151, 17 líneas (RF-45 a RF-52, filas en 159 a 166)
- §1.12 Venta y planes por operación → línea 168, 10 líneas (RF-53 a RF-57, filas en 172 a 176)
- Referencias citadas por los RF: RF-05 (mapa línea 49), RF-14 (68), RF-28 (92), RF-42 (137), RF-71 (206), RN-08 (33)

## CLAUDE.md que se cargan
- `CLAUDE.md` (raíz) · sin `CLAUDE.md` de carpeta relevante para esta tanda.
- Skills de proyecto: `reglas-proyecto`, `stack-app` (Sentry, Railway, Doppler), `plataforma-datos` y `plataforma-automatizacion` (sin contenido aún).
