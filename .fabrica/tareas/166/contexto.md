# Contexto · tarea 166 (solo punteros)

## Filas de INDICE
- Fila «Colecciones por empresa: se abren solo con `paraEmpresa(...)` …; cada colección nueva se suma a `POR_EMPRESA` de `capabase_core/test/aislamiento.test.ts` (hoy se escribe a mano)…» → `docs/brain/INDICE.md` (fila 29)
- Fila «Pruebas del núcleo: almacenes y correos …» → `docs/brain/INDICE.md` (fila 34), por el ayudante `capabase_core/test/ayudantes/correos.ts`
- Fila «Valores de prueba del núcleo que no son secretos …; una prueba que levanta el núcleo entero usa `MemoryStore`…» → `docs/brain/INDICE.md` (fila 33)
- Fila «Fechas de Chile y guardias del núcleo …» → `docs/brain/INDICE.md` (fila 35): la prueba que lee fuente va sin comentarios (RO-119)

## ADR y RO que aplican
- ADR-034 · Capa estructural propia: «matriz de aislamiento en las pruebas» → `docs/brain/decisiones/ADR-034-capa-estructural-propia.md`
- RO-99 · Un cambio que solo agrega no rompe pruebas viejas → `docs/brain/reglas/tests.md` (línea 5)
- RO-119 · Una prueba que lee el código fuente no se pasa subiendo un número → `docs/brain/reglas/tests.md` (línea 22)

## Tramos de la Spec
- §1.2 Aislamiento entre empresas → `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_2.md`, línea 38, 45 líneas (mapa `docs/brain/spec-mapa.md`)
- RF-01 → línea 42 · RF-03 → línea 44 · RN-01 → línea 28 (§1.1)

## Código que la prueba lee o mide (solo rutas)
- `capabase_core/test/aislamiento.test.ts` (POR_EMPRESA línea 42; aperturasFueraDeDatos líneas 44-60; C10 líneas 673-683)
- `capabase_core/src/datos/para-empresa.ts` (`paraEmpresa`, línea 17)
- `capabase_core/src/plataforma/limites.ts:43` · `capabase_core/src/tareas/carpeta-vigilada.ts:130`

## CLAUDE.md de carpeta que se cargarán
- Ninguno: no hay `CLAUDE.md` en `capabase_core/` ni en `capabase_core/test/` (regla de la skill `reglas-proyecto` / INDICE).
