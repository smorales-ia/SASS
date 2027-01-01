VEREDICTO: PASA

# Auditoría ciega · tarea 94 · vuelta 2 · commit `a5a7f59bdfed8050d84f8358e55ff5767be2c3bc`

Leído de la carpeta: solo `01-spec.md`. Diff medido con `git fetch origin dev` y
`git diff origin/dev...HEAD -- . ':(exclude).fabrica'`: 4 archivos, +290 / −28.

## Criterios

| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | `pnpm --filter @capabase/core exec vitest run test/lector-local.test.ts --reporter verbose` → `✓ … C1 · una celda de signos se salta y vale la siguiente`. Código: `capabase_core/src/ai/heuristic.ts:101-103` (`while (k < row.length && signsOnly(row[k])) k++`). |
| C2 | OK | `✓ … C2 · un tramo de signos en una línea se salta`; la prueba también llama sin tercer argumento (`buscar(estado, [doc])`). Código: `heuristic.ts:126` (`.split(SEGMENT)…find((s) => !signsOnly(s))`). |
| C3 | OK | `✓ … C3 · el rótulo de resolución no llena un monto`. Código: R2 en `heuristic.ts:56-59` y `:122`. |
| C4 | OK | `✓ … C4 · gana el rótulo más largo en cualquier orden` (`toMatchObject({ value: "9.5", confidence: 0.6 })` en los dos órdenes). |
| C5 | OK | `✓ … C5 · el rótulo extendido hasta los dos puntos no es dato`; `confidence` 0,6 (`EXTENDED_LABEL_CONFIDENCE`, `heuristic.ts:38`, `:145-149`). |
| C6 | OK | `✓ … C6 · un rótulo seguido de otro rótulo deja el campo vacío` (texto con salto, texto con 3+ espacios y planilla). Código: R3 `heuristic.ts:62-68`, `:104`, `:138`. |
| C7 | OK | `✓ … C7 · las lecturas normales siguen igual` (0,7 / 0,7 / 0,75, con y sin `fields`). |
| C8 | OK | `✓ … C8 · el núcleo pasa los campos de la plantilla al lector` (167 ms, `MemoryStore` + `LocalGateway`). Código: `capabase_core/src/engine/capabase.ts:2912` (`findField(f, docs, fields)`). |
| C9 | OK | `✓ … C9 · el rótulo de otro campo no rompe el acuerdo entre documentos` (`level: "alto"`, `sourceName: "a.txt"`). Código: `capabase.ts:2920`, `:2948`, `:2956`. |
| C10 | OK | `✓ … C10 · los cruces no comparan el rótulo de otro campo`; además afirma que una diferencia real (400 vs 500) sigue avisándose. Código: `capabase_core/src/engine/cross-check.ts:41-45`, `:81-82`, `:112`. |
| C11 | OK | `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica' \| grep '^+' \| grep -ciE 'subsidio\|dividendo\|resoluci\|titular\|estado civil\|mutuaria'` → `0`. |
| C12 | OK | `TZ=UTC pnpm test` (= `pnpm -r test`): `capabase_core` 133 archivos / 1571 pruebas OK; `capausuario_nicho_juridico` 46 / 186 OK; `capa_estructura_sass` 69 / 348 OK; `capausuario_nicho_generico` 6 / 14 OK; salida 0. `git diff --stat origin/dev...HEAD -- capausuario_nicho_juridico ':(exclude).fabrica'` → vacío. |

Los diez nombres de prueba coinciden letra a letra con la columna «Verifica» de la spec; la prueba vive en
`capabase_core/test/lector-local.test.ts`, con datos inventados, `MemoryStore`, `LocalGateway` y carpeta temporal de
`os.tmpdir()` (sin red, sin base real, nada dentro del repo).

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 94`)

```
CE1 OK · 30 archivos, todos en la spec o en .fabrica/tareas/94/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

CE4 no aplica (no toca `plantillas/produccion/**`). El aviso `[tamano]` de `revisor-ux.md` es de `dev`, no de este
diff (el diff no toca `.claude/`).

## Alcance

| Archivo del diff | Dentro / fuera | §4 de la spec |
|---|---|---|
| `capabase_core/src/ai/heuristic.ts` | dentro | modificar · `findField` con tercer parámetro y R1–R4 |
| `capabase_core/src/engine/capabase.ts` | dentro | modificar · pasa `fields` en extracción y `provenance` |
| `capabase_core/src/engine/cross-check.ts` | dentro | modificar · `readings`/`readOne` reciben `fields` |
| `capabase_core/test/lector-local.test.ts` | dentro | crear · C1–C10 |

Alcance NO respetado: `cotejo.ts:39` y `propuesta.ts:43,65,72,76` siguen con dos argumentos (Grep `findField\(` en
`capabase_core/src`); `discoverPairs`, `splitSentences` y `localDraft` sin cambios en el diff; `extractFields` con IA
(`capabase.ts:2873-2885`) intacto; ningún archivo de `capausuario_nicho_*` ni de la Spec (`docs/_md/`) en el diff.
Orden de reglas R2 → R1 → R3 → R4 tal como pide la spec, en planilla (`heuristic.ts:99-107`) y en texto (`:122-149`).
S5 (dos alias idénticos no se descartan entre sí): `coveredByOther` exige `e2 - s2 > e - s` (`heuristic.ts:58`).

## Reglas duras

- `reglas-proyecto`: cambio que sirve a todos los nichos hecho en el núcleo, con prueba en `capabase_core/test/`;
  la suite del jurídico sigue en verde (C12). Sin textos visibles, sin mensajes nuevos, sin nombrar modelos ni
  proveedores de IA; código en inglés, comentarios en español. `idea_base/` no se toca ni se cita.
- Riesgo: `capabase_core/src/engine/**` es alto por `riesgo.reglas_proyecto` (la spec ya lo anticipa en §6): el PR
  no entra solo, lo decide el responsable. No es un FAIL de auditoría.
- `plataforma-datos` / `stack-app`: no aplican (sin estados de cuenta, sin pantalla, sin despliegue, sin Sentry).
- Spec (`docs/_md/`) y carpeta de reglas intactas: no aparecen en el diff (R4 de la skill).
- Secretos: CE2 OK; la prueba usa `admin@prueba.test` / `secreta123` / `secret: "s"` como datos de prueba inventados.

## Comandos que corrí (nube, con `node_modules` ya instalado)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 94` | CUMPLE (arriba) |
| `pnpm typecheck` | 4 paquetes `Done`, salida 0 |
| `pnpm lint` | salida 0 · 7 avisos `no-unused-vars` en archivos del jurídico que no están en el diff |
| `TZ=UTC pnpm test` | salida 0 · 254 archivos / 2119 pruebas en verde (detalle en C12) |
| `TZ=UTC pnpm --filter @capabase/core exec vitest run test/lector-local.test.ts --reporter verbose` | 10/10 `✓` |
| `pnpm test:hooks` | `# tests 1052 · # pass 1025 · # fail 0 · # skipped 27` |
| `pnpm spec:check` | `✔ docs/brain/spec-mapa.md al día` · `126 archivos revisados · 0 errores · 0 avisos` |
| comando de C11 | `0` |
| `git diff --stat origin/dev...HEAD -- capausuario_nicho_juridico ':(exclude).fabrica'` | vacío |
| `pnpm build` | no corrido: el diff no toca páginas ni configuración (carril `sin-ui`); `capabase_core` `build` = `tsc --noEmit`, ya cubierto por `typecheck` |

Sonda propia del auditor (fuera del repo, 8 casos con vitest del núcleo): pasan S5, R2 en planilla, R3 con « | », R1
con celdas vacías seguidas de texto, penalidad numérica < 0,5 en «Monto Subsidio Base: 500», R4 no aplica a tres
palabras ni a URL, alias-substring («RUTA 5 RUT: …» da el RUT). El único caso que no calzó con mi expectativa
(`findField(estado, ["Estado civil\nNacionalidad: chilena"])` sin `fields` → «chilena», 0,5) es conducta que la spec
pide expresamente (sin `fields`, R4 rige y R3 no) y que su §6 declara como riesgo con confirmación obligada.

## Observaciones (no son FAIL)

1. Cambio colateral fuera de las cuatro reglas: `sliceAfterAlias` usaba `indexOf` del alias normalizado (substring,
   primera aparición); `sliceAfterNormalized` (`heuristic.ts:166-176`) parte del calce de palabra completa que ya
   exigía `aliasRegex`. En un texto donde el alias aparece antes como parte de otra palabra («RUTA … RUT: …») hoy se lee
   el valor correcto y antes se leía un tramo equivocado. Es una corrección coherente con la regla «ante la duda,
   vacío» y C12 mide que las muestras del jurídico no cambian; lo anoto porque el alcance NO dice «no cambiar `quote`
   ni confianzas de lecturas que ninguna regla toca» y esta lectura cambia de valor.
2. `normalizeValue` de un campo `enum` acepta un texto que no está en `options` (p. ej. «chilena» para `estado`):
   conducta previa a esta tarea, no del diff; vale como pregunta para otra tarea.
