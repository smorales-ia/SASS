VEREDICTO: PASA

# Auditoría ciega · tarea 108 · vuelta 2

Base del diff: `git fetch origin dev` y `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` (HEAD = `b43bf85`).
Leí solo `01-spec.md`, el diff, el código vigente y los documentos del brain; ningún informe 00–07 ni `estado.json`.

## Criterios del cambio

| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | `npx vitest run test/lectura-ia.test.ts --reporter=verbose` (en `capabase_core/`): «✓ C1 · LLM_MAX_TOKENS fija el tope de salida». Código: `capabase_core/src/ai/gateway.ts:78-83` (`parseMaxTokens`: solo `^\d+$`, entero seguro > 0, si no 32000), `:113` (`maxTokens: parseMaxTokens(env.LLM_MAX_TOKENS)`), `:133` (`max_tokens: opts.maxTokens ?? this.cfg.maxTokens ?? DEFAULT_MAX_TOKENS`) |
| C2 | OK | `grep -n "maxTokens" capabase_core/src/engine/capabase.ts` → sin salida, exit 1. El borrador llama `chat(…, { level, temperature: 0.2 })` sin `maxTokens` (diff de `capabase.ts`, bloque `@@ -3584`) |
| C3 | OK | «✓ C3 · respuesta cortada en modo JSON». `gateway.ts:179`: `if (opts.json && choice?.finish_reason === "length") throw new TruncatedResponseError(typeof content === "string" ? content : "")`; `:184` la relanza sin reintento. Sin `json`, `:180-181` devuelve el contenido |
| C4 | OK | «✓ C4 · se pide solo lo que falta y todo queda leído con IA» (y el extra «un dato ausente en una respuesta completa queda nulo con origen ai»). `lectura.ts:276-308` `readInGroups`; `capabase.ts` `extractFields` bloque `@@ -2865` |
| C5 | OK | «✓ C5 · un grupo fallido pasa solo sus datos al lector local» (4 llamadas `[keys, d01–d20, d21–d25, d21–d25]`) y el extra del intento cortado. `lectura.ts:160-162` (`GROUP_SIZE = 20`, `GROUP_ATTEMPTS = 2`); `capabase.ts` `localKeys` excluye de `aiValues` y pone `localNote` |
| C6 | OK | «✓ C6 · otra falla de la primera llamada no pide grupos». `capabase.ts` `extractFields`: `if (e instanceof TruncatedResponseError) {…} else aiNote = localNote` |
| C7 | OK | «✓ C7 · un documento largo va entero por partes». `lectura.ts:168-180` `splitText` (partes ≤ 60.000, corte tras salto de línea, concatenación = texto); `prompts.ts` `docsXml`/`docBlock` con `parte="k de n"`, sin «[…texto truncado…]» |
| C8 | OK | «✓ C8 · la lectura encuentra el dato al final de un documento largo» |
| C9 | OK | «✓ C9 · el cotejo mira todas las partes» y «✓ C9 · si la llamada de una parte falla, coteja el lector local sobre el texto completo». `capabase.ts:3885-3908`: `splitText(r.text)` con `doc.text = r.text` (`:3871`), una llamada por parte con `pending`, `catch` → `aiFound = null` (lector local) |
| C10 | OK | «✓ C10 · lo no encontrado en ninguna parte queda para revisar». `:3913`: `aiFound[e.key] ?? { found: null }` → `compareItem` deja `unreadable` (RF-68) |
| C11 | OK | «✓ C11 · reintento sin temperature». `gateway.ts:167-170`: 400 cuyo cuerpo nombra `temperature` → `delete body.temperature; continue`; otro 400 → `ProviderStatusError` en el mismo intento |
| C12 | OK | «✓ C12 · OpenRouter exige cero retención y no entrenar». `gateway.ts:55` `OPENROUTER_PRIVACY`, `:85-92` `isOpenRouter` (host `openrouter.ai` o subdominio), `:137` se fija en `body` una vez y viaja en todos los reintentos; `:107` `baseUrl` por omisión es OpenRouter |
| C13 | OK | «✓ C13 · sin proveedor que cumpla, falla y no se envía a otro». `:154-158` solo 429/5xx reintentan; `:172` cualquier otro no-OK lanza `ProviderStatusError(status)`, `:184` lo relanza sin más intentos |
| C14 | OK | «✓ C14 · el error no trae el texto del documento ni la clave». `:71-76` `ProviderStatusError` solo con `El servicio de IA respondió ${status}`; el cuerpo (`txt`) se usa solo para las dos regex y nunca entra a un mensaje. El antiguo `${txt.slice(0, 300)}` desapareció del diff |
| C15 | OK | «✓ C15 · la respuesta cortada no llega al registro». `:61-68` `partial` no enumerable y fuera del `message`; `grep -n "console\." capabase_core/src/ai/lectura.ts capabase_core/src/ai/gateway.ts` → sin salida |
| C16 | OK | «✓ C16 · sin clave, el lector local como hoy». `:105` sin `LLM_API_KEY` → `LocalGateway` (`configured: false`) |
| C17 | OK | `grep -n "LLM_MAX_TOKENS" docs/brain/despliegue.md capabase_core/README.md` → `despliegue.md:47` (contiene `32000`), `README.md:58` y `:65`. `grep -n "zdr" docs/brain/despliegue.md` → `:46`, contiene `data_collection` |

Resultado del archivo nuevo: `Test Files 1 passed (1) · Tests 18 passed (18)`.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 108`)

```
CE1 OK · 33 archivos, todos en la spec o en .fabrica/tareas/108/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

CE4 no aplica: el diff no toca ninguna plantilla de `rutas.plantillas_produccion`. El aviso de tamaño de `revisor-ux.md` es previo a la rama y no la frena (el script lo da por OK).

## Alcance (`git diff origin/dev...HEAD --stat -- . ':(exclude).fabrica'`)

| Archivo | §4 | Dentro |
|---|---|---|
| `capabase_core/README.md` | modificar | sí |
| `capabase_core/src/ai/gateway.ts` | modificar | sí |
| `capabase_core/src/ai/lectura.ts` | crear (opcional) | sí |
| `capabase_core/src/ai/prompts.ts` | modificar | sí |
| `capabase_core/src/engine/capabase.ts` | modificar | sí |
| `capabase_core/test/lectura-ia.test.ts` | crear | sí |
| `docs/brain/despliegue.md` | modificar | sí |

Siete archivos, los siete de §4; ninguno fuera. Alcance NO respetado: sin `.env*`, sin cambios en `server.ts` (`grep -n TruncatedResponseError capabase_core/src/server.ts` → vacío), sin `heuristic.ts`, `cotejo.ts`, pantallas ni `/api/health`; `vision` no se parte; `parseJsonLoose` y el reintento 429/5xx quedan como estaban.

## Reglas duras

- Spec (`docs/_md/…`), `docs/brain/reglas`, `docs/brain/decisiones`, `.github`, `.claude`, `scripts`: `git diff --stat` sobre esas rutas → vacío, intactos (R4).
- `reglas-proyecto`: el cambio va al núcleo y sirve a los dos nichos; prueba nueva en `capabase_core/test/`; el único aviso visible es el literal ya existente («La lectura con IA falló; se usó el lector local. Revisa con más cuidado.»); ningún texto nuevo en pantalla, ningún nombre de modelo ni proveedor en la interfaz; datos inventados en las pruebas (RO-86).
- `stack-app` §Doppler / §Sentry: sin `.env*`, sin secretos en líneas agregadas (CE2); los errores del gateway dicen solo el status (RF-48) y el cuerpo del proveedor ya no viaja en ningún `Error`.
- Mensajes internos nuevos del gateway («La respuesta del servicio de IA llegó cortada», «La respuesta del servicio de IA no se pudo leer») no llegan a pantalla: el motor los atrapa en `extractFields`/`compareRead` y el borrador sigue con `mensajeDeFalla`.

## Comandos que corrí

| Comando | Resultado |
|---|---|
| `pnpm typecheck` | exit 0 · 4 paquetes `Done` |
| `pnpm test` | exit 0 · `capabase_core` 134 archivos / 1589 tests · `capa_estructura_sass` 69 / 348 · `capausuario_nicho_generico` 6 / 14 · `capausuario_nicho_juridico` 46 / 186 |
| `npx vitest run test/lectura-ia.test.ts --reporter=verbose` (en `capabase_core/`) | 18 passed (18) |
| `node scripts/fabrica/alcance.mjs verificar 108` | `Criterios estándar: CUMPLE` |
| `grep -n "maxTokens" capabase_core/src/engine/capabase.ts` | sin salida (C2) |
| `grep -n "LLM_MAX_TOKENS" docs/brain/despliegue.md capabase_core/README.md` · `grep -n "zdr" docs/brain/despliegue.md` | ver C17 |
| `pnpm build` | no corrido: el diff no toca páginas ni configuración (solo `capabase_core/src`, su test y dos `.md`) |

## Observaciones (no son FAIL)

1. `capabase.ts:3896` llama `seguirEnCurso(j.id, false)` antes de cada parte del cotejo y `:3907` relanza `CancelError`: si la corrida de la cola pierde su toma a mitad de un cotejo largo, el cotejo se detiene en vez de caer al lector local. La spec solo cubre «si una llamada de una parte falla»; perder la toma no es una falla de la llamada y el comportamiento es coherente con `step()`. Lo anoto para que quede dicho.
2. `lectura.ts:173-174`: si el único salto de línea de una ventana está justo en `pos`, la parte es `"\n"` (1 carácter). La concatenación sigue siendo el texto completo (C7), solo cuesta una llamada más en ese caso límite.
