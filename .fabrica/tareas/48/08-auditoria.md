VEREDICTO: PASA

# Auditoría ciega · tarea 48 · vuelta 1

Commit auditado: `a5d6283` (rama `fabrica/48-calculo-dia-santiago-unico`). Diff medido contra `origin/dev`
(`git fetch origin dev` · `git diff origin/dev...HEAD -- . ':(exclude).fabrica'`): **1 archivo, 161 líneas agregadas**,
`capabase_core/test/dia-santiago-unico.test.ts` (nuevo). Leí solo `01-spec.md`, la skill de referencia, las RO de tests y el código.

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 · el día de Santiago vive solo en util/chile.ts | OK | `dia-santiago-unico.test.ts:121-124`: `expect(buscarCopias(fuente)).toEqual([])` sobre todos los `.ts` de `src` (`leerFuente`, líneas 99-112, recorrido recursivo) y gemelo de presencia `toMatch(SENALES.formateador)` / `toMatch(SENALES.zona)` sobre `sinComentarios(fuente["util/chile.ts"])`. Premisa medida por mí: Grep `Intl\.DateTimeFormat\|timeZone` en `capabase_core/src` → solo `util/chile.ts:307` y `:313`; Grep `diaEnSantiago` en `capabase_core/` → solo el test nuevo. Caso en verde (salida verbosa abajo). |
| C2 · encuentra otra definición de diaEnSantiago | OK | `:127-134`: mapa `{ [PERMITIDO]: fuente[PERMITIDO], "cobro/copia.ts": COPIA_FN, "avisos/alias.ts": "const diaEnSantiago = …" }` → `toEqual(["avisos/alias.ts", "cobro/copia.ts"])`. `COPIA_FN` (`:114-115`) es el texto literal de la spec §5. Verde. |
| C3 · encuentra un formateador de zona horaria con otro nombre | OK | `:136-143`: los tres textos de la spec (`tareas/hora.ts`, `plataforma/dia.ts`, `cobro/limpio.ts`) → `toEqual(["plataforma/dia.ts", "tareas/hora.ts"])`. Verde. |
| C4 · no cuenta comentarios ni util/chile.ts | OK | `:145-160`: `// COPIA_FN`, `/* COPIA_FN */` y `"util/chile.ts": "export " + COPIA_FN` → `toEqual([])`. Agrega un gemelo extra (cadenas, plantillas y regex con `//` o `/*` dentro no esconden código) que la spec no pedía pero no la contradice. Verde. |
| C5 · el comando del paso `test` limitado al archivo termina en 0 con C1..C4 pasados | OK | `TZ=UTC pnpm --filter @capabase/core test -- dia-santiago-unico` → `Test Files 1 passed (1) · Tests 4 passed (4)` · `EXIT=0`. Con `--reporter=verbose`: las cuatro líneas `✓ test/dia-santiago-unico.test.ts > … > C1/C2/C3/C4 …`, 0 fallidos. |

Reglas de pruebas citadas por la spec: **RO-99** OK (las tres señales salen de la única constante `SENALES`, `:13-17`;
`PERMITIDO`, `:11`, es la única mención de la ruta permitida); **RO-119** OK (`sinComentarios`, `:23-86`, quita `//` y
`/* */` antes de buscar; ningún número suelto en la prueba).

### Sonda propia del buscador (falsos negativos)
Reproduje `sinComentarios`/`buscarCopias` en un script del scratchpad y lo corrí sobre `capabase_core/src` real (113 `.ts`):
- copias hoy: `[]` (coincide con C1);
- «piezas perdidas: 0»: todo `export function|const|class|type|interface X` y toda línea plana (> 12 caracteres, sin comillas
  ni `/` ni `*`) del original sobrevive al quitado de comentarios en los 113 archivos → el quitador no se traga código;
- «copias no detectadas: 0»: `COPIA_FN` pegada al inicio, al final y tras la cabecera de cada uno de los 112 archivos no
  permitidos (336 inyecciones) se detecta siempre → la guardia muerde sobre archivos reales, no solo sobre textos mínimos;
- casos límite (`b / c` antes de la copia, regex `/'/g`, apóstrofe en `/** */` y en `//`, `toLocaleString(…, { timeZone: "UTC" })`): todos detectados.
`find capabase_core/src -type f ! -name '*.ts'` → 0: el recorrido solo-`.ts` cubre toda la fuente.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 48`, salida literal)
```
CE1 OK · 22 archivos, todos en la spec o en .fabrica/tareas/48/
CE2 OK · ninguna línea agregada con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```
CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso `[tamano]` de CE3 es de un archivo de `.claude/` que el
diff no toca (aviso, no error; `verificar-brain` lo reporta en `dev`).

## Alcance
| Archivo del diff (sin `.fabrica`) | Dentro / fuera |
|---|---|
| `capabase_core/test/dia-santiago-unico.test.ts` (nuevo) | dentro · única fila de §4 |

Alcance NO comprobado intacto: `git diff origin/dev...HEAD --stat` sobre `capabase_core/src`, `capabase_core/test/dia-santiago.test.ts`,
`capabase_core/test/integracion-cobro.test.ts`, `.github`, `.claude`, `scripts`, `factory.config.json`, `package.json`,
`pnpm-lock.yaml`, `docs/_md`, `docs/brain` y todo `CLAUDE.md` → vacío. Sin dependencias nuevas. Ningún alias `diaEnSantiago` en `src`.

## Reglas duras
- Spec (`docs/_md/**`), brain, RO, `CLAUDE.md`: intactos (R4). Sin `.env*`, `.data/` ni `idea_base/` en el diff; textos de prueba inventados.
- Sin red ni escritura: la prueba solo hace `readFileSync` sobre el repo (`:99-112`).
- Sin mensajes a pantalla, sin Regla D ni componentes (no aplica: no hay UI).
- Identificadores en español en la prueba: consistente con toda la suite de `capabase_core/test/` (`llamar`, `mundo`, `armar`, `sinComentarios` en `topes-cuerpo.test.ts:235`); no lo cuento como FAIL.

## Comandos que corrí (FA-138: `node_modules` ya presente)
| Comando | Resultado |
|---|---|
| `TZ=UTC pnpm --filter @capabase/core test -- dia-santiago-unico` | 1 archivo, 4 pruebas pasadas, exit 0 |
| `TZ=UTC npx vitest run dia-santiago-unico --reporter=verbose` (en `capabase_core/`) | ✓ C1 · ✓ C2 · ✓ C3 · ✓ C4 |
| `TZ=UTC pnpm test` | core 134 archivos / 1575 pruebas · capa_estructura_sass 69 / 348 · genérico 6 / 14 · jurídico 46 / 186, todo pasado, `EXIT=0` |
| `pnpm typecheck` | los 4 paquetes `Done`, exit 0 |
| `pnpm lint` | exit 0; 7 advertencias preexistentes en archivos del jurídico ajenos al diff |
| `node scripts/fabrica/alcance.mjs verificar 48` | CE1–CE3 OK, CUMPLE |
| `pnpm build` | no corrido: el diff no toca páginas ni configuración (solo una prueba del núcleo) |

## Observaciones (no son FAIL)
- `capabase_core/test/` tiene ahora dos quitadores de comentarios distintos: `topes-cuerpo.test.ts:235` (regex de una pieza, #46) y
  `dia-santiago-unico.test.ts:23` (autómata carácter a carácter). La spec §3 pidió expresamente «un buscador propio del archivo», así que
  está dentro del alcance; queda como lección para un ayudante común en `capabase_core/test/ayudantes/` cuando aparezca la tercera guardia sobre la fuente.
- El pedido hablaba de «un chequeo del gate»: se cumple vía el paso `test` (`package.json:9` → `capabase_core/package.json` `vitest run`), sin tocar rutas altas, como fija S1.
