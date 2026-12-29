# Contexto · tarea 95 (solo punteros)

## Filas del INDICE
- Nicho jurídico: dominio, plantilla, muestras → `capausuario_nicho_juridico/lib/pack.ts` (docs/brain/INDICE.md, fila «Nicho jurídico»)
- Etiquetas derivadas de una plantilla (`derivedTags`, `ESCRITURA_DERIVED_TAGS`) → `capausuario_nicho_juridico/lib/pack.ts` y `capabase_core/src/types.ts:195`
- Núcleo: API, pack, variables → `capabase_core/README.md`
- Núcleo por carpeta (`src/` del núcleo) → `capabase_core/src/index.ts`
- Pantallas comunes → `capa_estructura_sass/src/index.ts` (no aplica a esta tarea salvo que el diff toque una pantalla)
- Reglas de pruebas → `docs/brain/reglas/tests.md` (RO-99)
- Material del cliente y muestras → `docs/brain/reglas/comandos.md` (RO-86)
- Variables y secretos del núcleo → no aplica (sin secretos)

## ADR y RO que aplican
- ADR-002 · núcleo y packs → `docs/brain/decisiones/ADR-002-nucleo-y-packs.md`
- ADR-009 · plantilla fija y dinámica → `docs/brain/decisiones/ADR-009-plantilla-fija-y-dinamica.md`
- ADR-010 · revisión humana sin invención → `docs/brain/decisiones/ADR-010-revision-humana-sin-invencion.md`
- ADR-045 · interfaz genérica v2 (vocabulario) → `docs/brain/decisiones/ADR-045-interfaz-generica-v2.md`
- RO-86 · material del cliente → `docs/brain/reglas/comandos.md`
- RO-99 · un agregado no rompe pruebas viejas → `docs/brain/reglas/tests.md`

## Tramos de la Spec (solo punteros)
- §1.13 · Escritura: matrices, datos e insumos · línea 178 · 20 líneas (incluye RN-10, RN-11, RN-12, RF-58 a RF-66)
- RN-10 · línea 182 · 1 línea
- RN-11 · línea 183 · 1 línea
- RF-60 · línea 190 · 1 línea
- RF-61 · línea 191 · 1 línea

## CLAUDE.md que se cargan
- `CLAUDE.md` raíz (reglas de oro, montos, mensajes). No hay `CLAUDE.md` de carpeta en el núcleo ni en los nichos.

## Skills de proyecto que se cargan
- `reglas-proyecto` (montos con `sumDecimals` y `equalDecimals`; textos en español sin exclamaciones; la lógica común va al núcleo).
- `stack-app` (no aplica salvo que el diff toque una pantalla).
- `plataforma-datos` y `plataforma-automatizacion` (no aplican).
