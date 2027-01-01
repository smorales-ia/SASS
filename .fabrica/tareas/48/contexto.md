# Contexto · tarea 48 (solo punteros)

## Filas del INDICE tocadas
- «SDK del navegador: … nada que importe … `src/util/misc.ts` … lo puro va en `src/engine/values.ts` o `src/types.ts`» → [client.ts](../../../capabase_core/src/client.ts)
- «Nombres y rutas de archivo: `safeFileName` (`src/util/misc.ts`) …» → [misc.ts](../../../capabase_core/src/util/misc.ts)
- «Variables de entorno … » no aplica. Sin fila para la fecha de Santiago: ninguna fila del INDICE nombra `diaEnSantiago`.

## ADR y RO que aplican
- Ninguna RO de `docs/brain/reglas/` nombra `diaEnSantiago` ni la ayuda de fecha (Grep de `Santiago` en `docs/brain/reglas` sin coincidencias).
- Fábrica: FA-48 (premisa medida antes de construir), FA-125 (leer y reusar lo que existe), FA-143 (nada propio del proyecto en la fábrica), FA-130 (sin adendas), FA-03 (cambios a reglas o agentes, OK del responsable).
- Decisiones de la fábrica que aplican al chequeo del gate: DF-024 (candado por agente) y DF-107 (llave de tanda; este issue no trae la línea «Llave de tanda»).

## Tramos de la Spec
- No aplican: el pedido no nombra RF ni RN.

## Archivos que existen y se leyeron
- `capabase_core/src/util/chile.ts` (utilidades de localización chilena, sin dependencias)
- `capabase_core/src/util/misc.ts` (usa `node:crypto`)
- Grep de `diaEnSantiago` fuera de `.fabrica/tareas/**`: solo `docs/aprendizajes.md:63,72` y `.fabrica/aprendizajes/registro.json:354`.
- Evidencia citada por el pedido: `.fabrica/tareas/22/aprendizajes/05-revisor-codigo-bloque5-vuelta2.json` (existe).

## CLAUDE.md de carpeta que se cargarán
- Ninguno: el núcleo y los nichos no tienen `CLAUDE.md` (regla de las skills de proyecto).
