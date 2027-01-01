VEREDICTO: PASA

# Auditoría ciega · tarea 84 · vuelta 1 · commit a0a78ba

Leído: `01-spec.md` de la tarea, `.claude/skills/fabrica/referencia.md`, las 4 skills de proyecto y el código del diff. No se leyó ningún informe 00–07, `contexto.md`, `estado.json`, `issue.md` ni captura ajena.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 84`)

```
CE1 OK · 23 archivos, todos en la spec o en .fabrica/tareas/84/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

CE4 no aplica: el diff no toca `plantillas/produccion/**`. El aviso de tamaño de `revisor-ux.md` viene de la rama de integración, no de este diff (no está en la lista de archivos cambiados).

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `capabase_core/test/correo-entrada.test.ts:776` «C1 · leerAviso decodifica el nombre codificado»; vitest verbose `✓ … C1 … 4ms`. Reproducido con `node -e`: `Borrador+versi%C3%B3n+con+diferencia+-+Pe%C3%B1a+Prueba.pdf` → `Borrador versión con diferencia - Peña Prueba.pdf` |
| C2 | OK | `correo-entrada.test.ts:780-792`: 200, bandeja `[["sin_coincidencia", "Borrador versión - Peña Prueba.txt"]]`, `attachmentPath` = `orgs/<oid>/correos/<id>/Borrador versión - Peña Prueba.txt` y `storage.exists` true; `✓ C2 686ms` |
| C3 | OK | `correo-entrada.test.ts:794-800`: cotejos del job `[LEGIBLE]`; `✓ C3 514ms` |
| C4 | OK | `correo-entrada.test.ts:802-805`: los tres nombres con espacio quedan idénticos, incluido `Plan A+B final.txt` (R1); `✓ C4` |
| C5 | OK | `correo-entrada.test.ts:807-809`: `Informe+final.txt` → `Informe final.txt`, `C%2B%2B+notas.txt` → `C++ notas.txt` (R2); `✓ C5` |
| C6 | OK | `correo-entrada.test.ts:811-814`: `Informe%ZZ+final.txt` y `Avance+100%.txt` quedan como llegaron sin lanzar (R3); `✓ C6`. Reproducido con `node -e`: ambos devuelven el crudo |
| C7 | OK | `correo-entrada.test.ts:816-825`: 200, un registro con el `jobId`, cotejo `[["Informe%ZZ+final.txt", <mailId>]]`; `✓ C7 496ms` |
| C8 | OK | `correo-entrada.test.ts:827-839`: `..%2F..%2Fotra%2Fborrador.txt` decodifica a `../../otra/borrador.txt` (medido con `node -e`), `safeFileName` (`capabase_core/src/util/misc.ts:39`, sin cambios) lo deja en `.._.._otra_borrador.txt`; `attachmentPath` exacto dentro de `orgs/<oid>/correos/<id>/` y `storage.get` devuelve el texto; `✓ C8 486ms` |
| C9 | OK | `correo-entrada.test.ts:841-848`: una sola descarga a `https://api.brevo.com/v3/inbound/attachments/tok-1`, cotejo `["Borrador versión.txt"]`; `✓ C9 514ms` |
| C10 | OK | `correo-entrada.test.ts:850-861`: `datos%2Ezip` → `descargas` vacío, bandeja `[["sin_adjunto", null]]`, más gemelo de presencia; `✓ C10 526ms` |
| C11 | OK | `pnpm --filter @capabase/core test` → `Test Files 123 passed (123) · Tests 1472 passed (1472)`, EXIT=0, sin `FAIL`. Los C1–C21 previos aparecen en el verbose (saltados solo por el filtro `-t "#84"`; corren en la suite completa). `grep -iE "mutuari|comprador|escritura|notar[ií]a|visto bueno|abogad|\bode\b" brevo.ts` → sin coincidencias (C21 vigente) |

## Alcance (archivos del diff fuera de `.fabrica/tareas/84/`)

`git diff origin/dev...HEAD --name-only -- . ':(exclude).fabrica'`:

| Archivo | Alcance |
|---|---|
| `capabase_core/src/entrada/brevo.ts` (+15/−1) | dentro · §4 fila 1 · `nombreAdjunto` (`:54-65`) aplicado en `leerAviso` (`:99`) |
| `capabase_core/test/correo-entrada.test.ts` (+108/−0) | dentro · §4 fila 2 · import de `leerAviso` y `describe("#84 · nombre del adjunto")` nuevo |

Alcance NO, comprobado: `correo-entrada.ts`, `util/misc.ts`, `storage/storage.ts` y `capabase_core/src/api/**` no están en el diff; `package.json` y `pnpm-lock.yaml` sin cambios (sin dependencia nueva); 0 líneas borradas en el test (`grep -c '^-[^-]'` sobre su diff → `0`), así que los casos C1–C21 existentes no cambiaron. `leerAviso` sigue con un solo llamador (`capabase_core/src/api/handler.ts:492`, sin tocar).

## Reglas duras

- `reglas-proyecto`: cambio al núcleo con prueba en `capabase_core/test/` · sin texto visible nuevo (RN-06 no aplica) · sin término de rubro en lo común (C21 verde y grep manual) · sin lectura de `idea_base/` · sin `Number` sobre montos (no aplica) · sin `.data/`, `.env*` en el PR.
- `stack-app`: sin pantalla ni configuración de despliegue tocada (carril `sin-ui`); `railway.json` intacto.
- `plataforma-datos`: no toca estados de la cuenta.
- Spec (`docs/_md/Fabrica_SaaS_documental_Especificacion_v*.md`) y `docs/**` intactos: `git diff --name-only -- docs/` vacío (R4).
- Observación sin FAIL: la nueva función se llama `nombreAdjunto` (español); la skill pide código en inglés, pero todo `brevo.ts` ya usa identificadores en español (`leerAviso`, `bajarAdjunto`, `cabecera`), así que sigue la convención del archivo. Se deja anotado, no se penaliza.

## Comandos que corrí (nube, `node_modules` presentes)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 84` | CE1 OK · CE2 OK · CE3 OK · CUMPLE |
| `pnpm --filter @capabase/core test` | 123 archivos / 1472 tests en verde · EXIT=0 · 136 s |
| `npx vitest run test/correo-entrada.test.ts -t "#84" --reporter=verbose` | 10 passed, 23 skipped (los de RF-69, por el filtro) · EXIT=0 |
| `pnpm test` | core 1472 · capa_estructura_sass 336 · genérico 14 · jurídico 172, todos en verde · EXIT=0 |
| `pnpm typecheck` | 4 paquetes `Done` · EXIT=0 |
| `pnpm --filter @capabase/core lint` | el paquete no tiene script `lint` (no aplica) |
| `pnpm build` | no corrido: el diff no toca páginas ni configuración (solo `src/entrada/brevo.ts` y un test; el `build` del core es `tsc --noEmit`, cubierto por `typecheck`) |

## FAIL

Ninguno.
