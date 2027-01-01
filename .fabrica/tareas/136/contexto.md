# Contexto · tarea #136 (solo punteros)

## Filas del INDICE
- Reglas de pruebas: un agregado no rompe pruebas viejas → `docs/brain/reglas/tests.md`
- Fila de núcleo (tests y valores de prueba): `capabase_core/test/`
- Fila de la capa de servidor (rutas): `docs/brain/reglas/capa-servidor.md`

## ADR y RO que aplican
- RO-99 · Un cambio que solo agrega no rompe pruebas viejas → `docs/brain/reglas/tests.md` (línea 5)
- RO-119 · Una prueba que lee el código fuente no se pasa subiendo un número → `docs/brain/reglas/tests.md` (línea 19)
- RO-120 · Una prueba que corre las tareas diarias mueve el reloj → `docs/brain/reglas/tests.md` (línea 27)
- ADR: ninguno propio de pruebas aplica.

## Tramos de la Spec
- No aplica: la tarea es de pruebas del núcleo, sin RF ni RN.

## CLAUDE.md de carpeta
- No hay CLAUDE.md en `capabase_core/` ni en los nichos (lo propio va en las skills de proyecto).

## Punteros de código
- `capabase_core/src/api/rutas.ts` (tabla `RUTAS`, línea 23; `resolverRuta` línea 230)
- `capabase_core/test/` (archivos que cuentan rutas o leen correos por posición)
