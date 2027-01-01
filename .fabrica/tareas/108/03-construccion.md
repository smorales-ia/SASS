# Construcción · tarea 108 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/ai/gateway.ts | M | `DEFAULT_MAX_TOKENS` = 32000 y `GatewayConfig.maxTokens`; `gatewayFromEnv` lee `LLM_MAX_TOKENS` (solo dígitos, > 0; si no, 32000). `TruncatedResponseError` exportada (mensaje fijo sin `partial`; `partial` no enumerable para que `util.inspect` no la muestre en un registro) cuando `json` y `finish_reason: "length"`. Reintento único sin `temperature` ante un 400 que la nombra. `provider: { data_collection: "deny", zdr: true }` con host `openrouter.ai` (también en reintentos, porque va en el mismo `body`). Un 4xx lanza `ProviderStatusError` («El servicio de IA respondió <status>», sin cuerpo) y, con la respuesta cortada, ya no pasa por el reintento del `catch`; el fallo de `res.json()` se cambia por un mensaje fijo (un `SyntaxError` de Node cita el cuerpo). Reintento por 429/5xx, red y tiempo de espera: sin cambios |
| capabase_core/src/ai/lectura.ts | A | Funciones puras: `splitText` (partes de 60.000 como máximo, cortadas tras un salto de línea, S5), `rescueComplete` (los datos completos de `"fields"` en una respuesta cortada, sin lanzar), `groupKeys` (grupos de 20) y `readInGroups` (grupos uno tras otro, 2 intentos, cada intento pide solo lo pendiente, un intento cortado conserva lo completo, la clasificación sale de la primera respuesta completa que la trae) |
| capabase_core/src/ai/prompts.ts | M | `docsXml` deja de truncar: un documento de más de 60.000 va en bloques `<documento nombre="…" parte="k de n">`; uno de 60.000 o menos queda igual. `compareMessages` acepta `part` para mandar una sola parte |
| capabase_core/src/engine/capabase.ts | M | `extractFields`: ante `TruncatedResponseError` llama a `readInGroups`; las claves que agotan sus intentos (`localKeys`) salen del lector local con la nota de hoy; otra falla de la primera llamada sigue como hoy (todo local con la nota). `compareRead`: con más de una parte, una llamada por parte que pide solo lo no encontrado; cualquier falla (también cortada) deja `aiFound = null` y el lector local coteja el texto completo, como hoy. Borrador sin `maxTokens: 12000` |
| docs/brain/despliegue.md | M | Fila de `LLM_MAX_TOKENS` (32000 por omisión, panel de Railway, no secreta) y la exigencia `data_collection`/`zdr` de OpenRouter en la fila de `LLM_*` |
| capabase_core/README.md | M | `LLM_MAX_TOKENS` en «Variables de entorno» y un párrafo de la lectura con IA (grupos, partes, privacidad con OpenRouter, errores sin cuerpo) |

Sin escrituras nuevas a la base (la lectura sigue guardando `fields` en el `update` de hoy), sin dependencias nuevas, sin texto visible nuevo.

## Criterios → test que lo cubre
Verde en local: `cd capabase_core && pnpm exec vitest run test/lectura-ia.test.ts` → 18/18. Suite del núcleo completa
`pnpm exec vitest run` → 134 archivos, 1589 pruebas en verde; jurídico `pnpm --filter capausuario_nicho_juridico test` →
186 en verde; `pnpm typecheck` (todo el espacio de trabajo) sin errores.
- C1 → `lectura-ia.test.ts` › «C1 · LLM_MAX_TOKENS fija el tope de salida»
- C2 → `grep -n "maxTokens" capabase_core/src/engine/capabase.ts` → salida vacía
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
- C17 → `grep -n "LLM_MAX_TOKENS" docs/brain/despliegue.md capabase_core/README.md` (despliegue.md:47 con `32000`; README.md:58 y :65) y `grep -n "zdr" docs/brain/despliegue.md` (línea 46, con `data_collection`)
- CE1–CE3 → `node scripts/fabrica/alcance.mjs verificar 108` → «Criterios estándar: CUMPLE» (carril sin-ui). CE4: `base-vigente.mjs revisar` → «SIN PLANTILLAS», salida 0

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno de alcance. Dos decisiones técnicas dentro del alcance SÍ: (1) la respuesta con cuerpo no JSON (`res.json()` falla)
  sigue reintentándose como hoy, pero con un mensaje fijo, porque el `SyntaxError` de Node cita el cuerpo del proveedor
  (spec §3 «nunca el cuerpo»); (2) el mensaje por 429/5xx («Servicio de IA no disponible (<status>)») se deja como está:
  ya no lleva cuerpo y el reintento por 429/5xx está en §3 NO.
- En el cotejo por partes, los documentos `vision` se adjuntan a cada llamada de parte (no se parten ni se reducen, §3 NO).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Nota del probador (02-pruebas.md): C10 usa `11.111.111-1` como RUT aprobado en vez del `1111111-1` de la
  spec, porque el par de la spec no calza por `cotejo.ts`; lo comparto, el criterio queda cubierto igual.
