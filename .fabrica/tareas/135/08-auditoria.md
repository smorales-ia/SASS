VEREDICTO: PASA

# Auditoría ciega · tarea 135 · vuelta 1

Auditor ciego (modo factory). Commit auditado: `5508775` en `fabrica/135-almacenes-registro-repetido`; base `origin/dev`
(fetch del 2027-01-01). De la carpeta de la tarea leí solo `01-spec.md`. Todo lo de abajo lo medí yo en esta sesión.

## Criterios de la spec

| Criterio | OK / FAIL | Evidencia (ruta:línea o comando) |
|---|---|---|
| C1 · insert de un id nuevo lo guarda | OK | `capabase_core/test/store-contrato.test.ts:49-55` · vitest verbose: «contrato de MemoryStore › C1», «contrato de FileStore › C1», «contrato de PostgresStore › C1» ✓ |
| C2 · insert con id repetido rechaza con `Duplicado: x1` y no pisa el original | OK | `store-contrato.test.ts:57-68` (`toBe("Duplicado: x1")`, `get` = original, `find` = `[primero()]`) · código: `capabase_core/src/store/file-store.ts:166` `if (m.has(item.id)) throw new Error(\`Duplicado: ${item.id}\`)` antes del `m.set` · 3 almacenes ✓ |
| C3 · findOne no ve los datos del insert repetido | OK | `store-contrato.test.ts:70-78` · 3 almacenes ✓. Nota: usa su colección propia `contrato_findone` y reproduce el estado de C2 (insert + insert rechazado), como pide el preámbulo de §5 («una colección propia del caso») |
| C4 · update cambia el registro y el id sigue ocupado | OK | `store-contrato.test.ts:80-91` (`update` → `n: 5`, `insert` posterior → `Duplicado: x1`, `get` sigue `n: 5`) · 3 almacenes ✓ |
| C5 · update de un id inexistente responde 404 | OK | `store-contrato.test.ts:93-101` `rejects.toMatchObject({ status: 404, message: "No encontramos lo que buscas" })` · 3 almacenes ✓ |
| C6 · el mismo id en otra colección no choca | OK | `store-contrato.test.ts:103-110` (`contrato_b.insert` resuelve; `contrato_a.get("x1")` sigue `name: "Primero"`) · 3 almacenes ✓ |
| C7 · `FileCollection` y `FileStore` no cambian | OK | `git diff -U0 origin/dev...HEAD -- 'capabase_core/src/store/file-store.ts' ':(exclude).fabrica' \| grep '^@@'` → una sola cabecera `@@ -164,0 +165,2 @@ export class MemoryStore implements Store {`; `a = 164 ≥ 148` (`git show origin/dev:capabase_core/src/store/file-store.ts \| grep -n 'export class MemoryStore'` → `148:`) |
| C8 · las dos suites salen 0 con la prueba nueva incluida | OK | `TZ=UTC pnpm --filter @capabase/core test` → exit 0, `Test Files 139 passed (139)`, `Tests 1625 passed (1625)` (en `origin/dev` hay 138 `*.test.ts` en `capabase_core/test/`; en HEAD 139: el nuevo es el que suma) · `TZ=UTC pnpm --filter capausuario_nicho_juridico test` → exit 0, `Test Files 51 passed (51)`, `Tests 226 passed (226)` |

Salida literal de la prueba de contrato sola (`pnpm --filter @capabase/core exec vitest run test/store-contrato.test.ts --reporter=verbose`):
`Test Files 1 passed (1) · Tests 18 passed (18)`, con los 6 títulos C1..C6 exactos de la spec bajo «#135 · contrato de
MemoryStore», «… de FileStore» y «… de PostgresStore» (`describe.each` en `store-contrato.test.ts:44`).

Premisa «sobre `origin/dev` C2, C3 y C4 fallan solo en `MemoryStore`»: comprobada por lectura, no ejecutada (no creo
worktrees). En `origin/dev` `MemoryStore.insert` es `m.set(item.id, structuredClone(item)); return structuredClone(item);`
sin condición (`git show origin/dev:capabase_core/src/store/file-store.ts`, líneas 164-167): C2 recibiría `null` en
`rechazo(...)` (`toBeInstanceOf(Error)` falla), C3 vería «Segundo» en `findOne`, C4 recibiría `undefined` en
`error?.message`. `FileStore` (`file-store.ts:67`) y `PostgresStore` (`postgres-store.ts:197`, `on conflict do nothing`)
no cambian en el diff y pasan en HEAD, así que pasaban igual en `dev`.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 135`, salida literal)

```
CE1 OK · 23 archivos, todos en la spec o en .fabrica/tareas/135/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

CE4 no aplica (el diff no toca `plantillas/produccion/**`). Los avisos `[tamano]` de `brain:check` son de archivos de
`.claude/agents/` que no están en el diff: previos a la tarea.

## Alcance

`git diff --stat origin/dev...HEAD -- . ':(exclude).fabrica'`:

| Archivo del diff | Dentro / fuera | Por qué |
|---|---|---|
| `capabase_core/src/store/file-store.ts` (+2) | dentro | §4 fila 1; solo `MemoryStore.insert` (C7) |
| `capabase_core/test/store-contrato.test.ts` (nuevo, +113) | dentro | §4 fila 2 |

Alcance NO respetado, medido con `git diff --name-only origin/dev...HEAD`: `capabase_core/src/store/store.ts`,
`postgres-store.ts`, los siete módulos que atrapan «Duplicado», `docs/brain/reglas/capa-servidor.md`, `package.json`,
`pnpm-lock.yaml` y las pruebas existentes de `capabase_core/test/` y `capausuario_nicho_juridico/` no aparecen. No hay
clase de error nueva: el `Error` con `Duplicado: <id>` es el mismo que `file-store.ts:67` y `postgres-store.ts:197`.

## Reglas duras

| Regla | OK / FAIL | Evidencia |
|---|---|---|
| Spec (`docs/_md/**`), `docs/brain/reglas/**`, `docs/brain/decisiones/**`, `.claude/`, `.github/`, `package.json`, lockfile intactos (R4) | OK | `git diff --name-only origin/dev...HEAD -- docs/_md docs/brain/reglas docs/brain/decisiones .claude .github package.json pnpm-lock.yaml \| wc -l` → `0` |
| `reglas-proyecto` · el cambio del núcleo trae prueba en `capabase_core/test/` y la suite del jurídico sigue verde | OK | `capabase_core/test/store-contrato.test.ts` · jurídico 226/226 |
| `reglas-proyecto` · un cambio que sirve a más de un nicho va al núcleo, no a una app | OK | el diff está solo en `capabase_core/` |
| Secretos, `.env*`, `.data/`, `idea_base/` en el PR | OK | CE2 OK · ningún archivo con esas rutas en el diff; la prueba usa datos inventados (`x1`, «Primero») |
| Mensajes de pantalla / componentes prohibidos (`stack-app`) | No aplica | sin pantallas ni textos visibles; carril `sin-ui` |
| `plataforma-datos` · estados de la cuenta | No aplica | el diff no toca `suscripciones.ts` ni marcas |
| `MemoryStore` solo vive en pruebas (S1 de la spec) | OK | `grep -rn 'new MemoryStore\|MemoryStore(' capabase_core/src/` sin resultados fuera de `file-store.ts` |

## Comandos del gate que corrí (todos en esta sesión, sobre `5508775`)

| Comando | Resultado |
|---|---|
| `TZ=UTC pnpm test` | exit 0 · core 139/1625 · capa_estructura_sass 69/348 · genérico 6/14 · jurídico 51/226 |
| `pnpm typecheck` | exit 0 · 4 paquetes `Done` |
| `pnpm lint` | exit 0 · `0 errors, 7 warnings` (todas en archivos del jurídico que no están en el diff) |
| `pnpm test:hooks` | exit 0 · `tests 1052 · pass 1025 · fail 0 · skipped 27` |
| `pnpm brain:check` | exit 0 (avisos `[tamano]` previos en `.claude/agents/`) |
| `pnpm spec:check` | exit 0 · `spec-mapa.md al día` · `127 archivos revisados · 0 errores · 0 avisos` |
| `pnpm build` | no corrido: el diff no toca páginas, configuración ni dependencias |

## FAIL

Ninguno.

## Observaciones (no bloquean)

- La spec fija el nivel de riesgo esperado en `alto` (`capabase_core/src/store/**` en `riesgo.reglas_proyecto`): aunque
  esta auditoría es PASA, el PR lo mergea el responsable, no el workflow.
- El comentario nuevo en `file-store.ts:165` está en español, igual que los comentarios existentes de
  `postgres-store.ts:58,84,87`; la regla «código en inglés» la leo sobre identificadores, que siguen en inglés.
