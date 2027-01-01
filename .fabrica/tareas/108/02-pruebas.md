# Pruebas en rojo · tarea 108

Archivo único: `capabase_core/test/lectura-ia.test.ts` (18 casos; `fetch` y gateway simulados, MemoryStore, sin red).

## Cn → test → falla con

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | `lectura-ia.test.ts` | `C1 · LLM_MAX_TOKENS fija el tope de salida` | envía `max_tokens` 8000 y se espera 20000 / 32000 |
| C2 | sin vitest | comando (abajo) | hoy imprime la línea 3587 (`maxTokens: 12000`) |
| C3 | ídem | `C3 · respuesta cortada en modo JSON` | `gateway.ts exporta TruncatedResponseError: expected undefined to be type of 'function'` |
| C4 | ídem | `C4 · se pide solo lo que falta…` y `C4 · un dato ausente en una respuesta completa…` | falta `TruncatedResponseError` |
| C5 | ídem | `C5 · un grupo fallido pasa solo sus datos…` y `C5 · un intento cortado conserva lo completo…` | falta `TruncatedResponseError` |
| C6 | ídem | `C6 · otra falla de la primera llamada no pide grupos` | pasa hoy (comportamiento que se conserva) |
| C7 | ídem | `C7 · un documento largo va entero por partes` | el mensaje contiene «texto truncado» |
| C8 | ídem | `C8 · la lectura encuentra el dato al final…` | `expected null not to be null` |
| C9 | ídem | `C9 · el cotejo mira todas las partes` y `C9 · si la llamada de una parte falla…` | 1 llamada de cotejo; se esperan 2 o más |
| C10 | ídem | `C10 · lo no encontrado en ninguna parte…` | `expected 1 to be greater than or equal to 2` |
| C11 | ídem | `C11 · reintento sin temperature` | el segundo cuerpo aún trae `temperature` |
| C12 | ídem | `C12 · OpenRouter exige cero retención…` | `provider` es `undefined` |
| C13 | ídem | `C13 · sin proveedor que cumpla, falla…` | resuelve en vez de rechazar: el `catch` actual reintenta también un 4xx y el segundo intento responde 200 (C11, C13 y C14 piden que no se reintente) |
| C14 | ídem | `C14 · el error no trae el texto…` | el `message` incluye el cuerpo del proveedor y la clave |
| C15 | ídem | `C15 · la respuesta cortada no llega al registro` | falta `TruncatedResponseError` |
| C16 | ídem | `C16 · sin clave, el lector local como hoy` | pasa hoy (comportamiento que se conserva) |
| C17 | sin vitest | comandos (abajo) | hoy los `grep` salen vacíos |

## Comandos
`cd capabase_core && pnpm exec vitest run test/lectura-ia.test.ts` → **16 fallidos, 2 pasados** (C6 y C16).

`cd capabase_core && pnpm typecheck` → un solo error, esperado porque la spec crea el símbolo:
`test/lectura-ia.test.ts(12,51): error TS2305: … has no exported member 'TruncatedResponseError'`.

## Cn sin test
- **C2:** la prueba del borrador no ve el cuerpo HTTP. Verificar con `grep -n "maxTokens" capabase_core/src/engine/capabase.ts` (salida vacía).
- **C17:** es documentación. Verificar con `grep -n "LLM_MAX_TOKENS" docs/brain/despliegue.md capabase_core/README.md` (una línea o más por archivo; la de `despliegue.md` con `32000`) y `grep -n "zdr" docs/brain/despliegue.md` (línea que también trae `data_collection`).

## Desvío de la spec en los datos de C10 (para el director)
C10 dice `cliente.rut` aprobado en `1111111-1` y un documento con «RUT 11.111.111-1», y espera `match`. Son RUT
distintos (`cotejo.test.ts` C3 fija que uno dentro del otro no calza): como está escrito es imposible sin tocar
`cotejo.ts`, que la spec excluye. El test aprueba `11.111.111-1`; el resto del criterio queda igual.

## Candado
- `capabase_core/test/lectura-ia.test.ts`
