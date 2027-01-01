# Construcción · tarea 108 · vuelta 2
Estado: LISTA

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/ai/lectura.ts | M | `readInGroups` recibe `beforeAsk?: () => Promise<void>` opcional y lo espera antes de cada intento, **fuera del try** (el catch se traga los errores de la llamada; el de la comprobación corta la lectura). Sin `beforeAsk`, igual que en la vuelta 1 (pendiente 1) |
| capabase_core/src/engine/capabase.ts | M | Método privado `seguirEnCurso(jobId, cancelable)`, junto a `step()`, con sus dos primeras comprobaciones: con `cancelable`, `cancelled.has(jobId)` → `CancelError`; si la corrida de la cola es de este trabajo y `cola.renovar(...)` da `false` → `CancelError`. `extractFields` lo pasa como `beforeAsk` a `readInGroups`; `compareRead` lo llama antes de cada parte y su catch relanza `CancelError` (el resto de fallas sigue dejando `aiFound = null`) (pendiente 1). `aiValues` pasa a `Record<string, AiValue> \| null`, con `AiValue` importado de `../ai/lectura` (pendiente 2) |

Lo de la vuelta 1 (gateway.ts, prompts.ts, README, despliegue.md) no cambia. Sin escrituras nuevas a la base, sin
dependencias, sin texto visible.

## Criterios → test que lo cubre
Verde en local: `cd capabase_core && pnpm exec vitest run` → 134 archivos, 1589 pruebas (lectura-ia.test.ts 18/18);
jurídico `pnpm --filter capausuario_nicho_juridico test` → 46 archivos, 186 pruebas; `pnpm typecheck` sin errores.
- C1 → `lectura-ia.test.ts` › «C1 · LLM_MAX_TOKENS fija el tope de salida»
- C2 → `grep -n "maxTokens" capabase_core/src/engine/capabase.ts` → salida vacía (salida 1)
- C3 → «C3 · respuesta cortada en modo JSON»
- C4 → «C4 · se pide solo lo que falta y todo queda leído con IA» y «C4 · un dato ausente en una respuesta completa…»
- C5 → «C5 · un grupo fallido pasa solo sus datos al lector local» y «C5 · un intento cortado conserva lo completo…»
- C6 → «C6 · otra falla de la primera llamada no pide grupos»
- C7 → «C7 · un documento largo va entero por partes»
- C8 → «C8 · la lectura encuentra el dato al final de un documento largo»
- C9 → «C9 · el cotejo mira todas las partes» y «C9 · si la llamada de una parte falla…»
- C10 → «C10 · lo no encontrado en ninguna parte queda para revisar»
- C11 → «C11 · reintento sin temperature»
- C12 → «C12 · OpenRouter exige cero retención y no entrenar»
- C13 → «C13 · sin proveedor que cumpla, falla y no se envía a otro»
- C14 → «C14 · el error no trae el texto del documento ni la clave»
- C15 → «C15 · la respuesta cortada no llega al registro»
- C16 → «C16 · sin clave, el lector local como hoy»
- C17 → sin cambios desde la vuelta 1: `grep -n "LLM_MAX_TOKENS"` en despliegue.md (con `32000`) y README.md; `grep -n "zdr" docs/brain/despliegue.md` con `data_collection`
- CE1–CE3 → `node scripts/fabrica/alcance.mjs verificar 108` → «Criterios estándar: CUMPLE» (carril sin-ui). CE4 → `base-vigente.mjs revisar` → «SIN PLANTILLAS», salida 0

## Pendientes del aprobador (vuelta 1)
1. **Toma de la cola y cancelación en la lectura por grupos y el cotejo por partes** → atendido.
   - `grep -n "beforeAsk" capabase_core/src/ai/lectura.ts capabase_core/src/engine/capabase.ts` → lectura.ts:130
     (parámetro), lectura.ts:141 (`await opts.beforeAsk?.();`, antes del `try`), capabase.ts:2909 (paso desde `extractFields`).
   - `grep -n "CancelError" capabase_core/src/engine/capabase.ts` → capabase.ts:2807 y 2809 (el método nuevo) y
     capabase.ts:3907 (`if (e instanceof CancelError) throw e;` en el catch de `compareRead`).
   - Comprobación aparte (archivo temporal fuera del repo, no queda en el diff): con 25 claves, un `beforeAsk` que lanza en
     su 2.ª llamada corta `readInGroups` tras 1 sola llamada a `ask`, y el error sale tal cual; sin `beforeAsk` lee igual.
   - Suite del núcleo en verde (lectura-ia.test.ts 18/18).
2. **`aiValues` con `AiValue`** → atendido. `grep -n "aiValues: Record<string, AiValue>"` → capabase.ts:2880;
   `grep -n "value: string | null; source?: string | null" capabase_core/src/engine/capabase.ts` → sin salida; `pnpm typecheck` sin errores.

## Desvíos
- **La cancelación no se mira en el cierre ni en el cotejo** (el método lleva `cancelable`; la renovación de la toma sí
  corre siempre que la corrida de la cola sea de este trabajo). Causa: el pendiente pedía copiar las dos comprobaciones de
  `step()`, pero `step()` solo corre en la lectura y la generación del documento principal. `cancel` dice «cancelar no
  toca el cierre» y `correrTrabajo` (capabase.ts:699) no trata como cancelado un cierre con el id en `cancelled`. Con la
  comprobación completa, (a) un cierre de una operación cancelada antes terminaría en `CancelError` y quedaría «extrayendo»
  sin marca, y (b) el cotejo que pide una persona por la API (`compare`, fuera de la cola) respondería 500 si la operación
  se canceló alguna vez. Por eso `extractFields` pasa `cancelable = false` cuando corre dentro de un trabajo `leer_cierre`
  de esa operación, y `compareRead` siempre `false`. Un documento borrado sí se detiene en el cierre: `deleteJob` quita su
  trabajo de la cola y `renovar` da `false`.
- Los dos hallazgos `baja` del revisor de código (mensaje de 429/5xx y el intento que consume el reintento sin
  `temperature`) y los dos `baja` de seguridad no estaban en los pendientes: no se tocan.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. No agregué un archivo de prueba para `beforeAsk`: §4 de la spec solo nombra `lectura-ia.test.ts` (del candado) y
  un archivo nuevo rompería CE1. Si el aprobador quiere esa prueba en el repo, va con una fila nueva en §4.
