# Construcción · tarea 65 · bloque 4/9 (RF-64 validaciones cruzadas) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | `CrossCheckConfig` (con `people`), `Pack.crossCheck?`, `CrossCheck`, `Job.crossChecks?`, `StoredFile.identityValue?` e `identityConfirmed?`, `Issue.fileId?` (forma fijada en §5). Todos opcionales: los registros viejos abren igual |
| capabase_core/src/engine/cross-check.ts | A | `crossCheck(config, fields, docs, values)` puro: lectura por documento con `findField` línea por línea (sin IA), lectura ambigua si las de mayor confianza difieren, dueño por RUT de identidad, aportes (principal, persona adicional mapeada, sin dueño sin datos de persona si hay segunda persona, otra persona nada) e igualdad (`equalDecimals`, RUT limpio, `normalizeText`). `crossCheckIssues` arma los avisos `cruce` y `otra-persona` con los literales de C4/C6; `sameReadings` para conservar elecciones |
| capabase_core/src/engine/data.ts | M | `validate` agrega `crossCheckIssues` al final |
| capabase_core/src/engine/capabase.ts | M | tras leer (con el tipo final de cada archivo, S8) `applyCrossCheck`; `reviewFields` recalcula y marca `chosen` de los datos guardados; `removeFile` recalcula y revalida; `confirmFileIdentity` (cuenta activa → editor → 404 archivo → 400 motivo; recorta a 500; evento en `job.audit`). Recalcular relee los textos ya guardados (`readCached`), nunca la IA, y solo en operaciones leídas con RF-64 (`crossChecks` definido: C12 b) |
| capabase_core/src/api/handler.ts | M | `POST jobs/:id/files/:archivo/confirm-identity` |
| capabase_core/src/api/rutas.ts | M | fila `emp("POST", "jobs/:id/files/:archivo/confirm-identity")` |
| capabase_core/src/client.ts | M | `api.confirmFileIdentity(id, fileId, reason)` |
| capabase_core/src/server.ts | M | exporta `crossCheck` |
| capabase_core/docs/CONTRATO-UI.md | M | fila de la ruta nueva y `crossChecks` / avisos en el paso 4 «Revisión» |
| capabase_core/test/aislamiento/casos-cruces.ts | A | caso `ajeno` de la ruta nueva (C13; lo dejó al constructor el probador, 02-pruebas.md §Sin test mío) |
| capausuario_nicho_juridico/lib/pack.ts | M | `crossCheck` del nicho con `people` del segundo comprador (C15) |
| capausuario_nicho_juridico/lib/cruces.ts | A | `TEXTOS_CRUCES`, `diferenciasPendientes`, `valorParaGuardar`, `insumosDeOtraPersona`; importaciones relativas o del paquete (sin `@/`) |
| capausuario_nicho_juridico/components/review/cross-checks.tsx | A | secciones «Diferencias entre documentos» e «Insumos de otra persona»: Regla D por diferencia y en el diálogo, error con `errorMessage` junto a la diferencia o en el diálogo, sin botones con `canEdit` falso, colores del tema, `flex-wrap`/`min-w-0`/`break-words` para 375 px |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | monta `<CrossChecks>` arriba de los grupos de datos (2 líneas) |

## Criterios → test que lo cubre
- C1, C2, C3, C21, C22, C23, C24 → `capabase_core/test/cruces.test.ts` › «RF-64 · cruce puro» (verde)
- C4 (y «los documentos que comparten un valor…»), C5, C6, C7, C8, C9, C10, C11, C12, C25 → `capabase_core/test/cruces.test.ts` › «RF-64 · en la operación» (verde)
- C14 → `capabase_core/test/cruces.test.ts` › «C14 · el SDK llama la ruta de confirmar» (verde)
- C13 → `pnpm exec vitest run test/aislamiento.test.ts` (verde, con `casos-cruces.ts`)
- C27 → `pnpm exec vitest run test/solo-lectura.test.ts` (verde: 402 con la cuenta suspendida)
- C15, C16, C26 → `capausuario_nicho_juridico/lib/pack-cruces.test.ts` (verde)
- C17, C18 → `capausuario_nicho_juridico/lib/cruces.test.ts` (verde)
- C19 → typecheck del jurídico sin errores en mis archivos (solo los 4 de `@sentry/nextjs` sin instalar en el contenedor, ajenos y previos); Grep en `cross-checks.tsx`: `TEXTOS_CRUCES\.` 12, `valorParaGuardar` 2, `confirmFileIdentity` 1, `errorMessage` 3, `disabled=` 4; `CrossChecks` en `revision/page.tsx` 2
- C20 → Grep de colores y anchos fijos en `cross-checks.tsx` y `revision/page.tsx`: sin coincidencias
- Suites completas: `capabase_core` 87 archivos / 1048 pruebas en verde; `capausuario_nicho_juridico` 22 / 79 en verde (incluye `flujo-escritura.test.ts`, que aprueba la operación de muestra con el cruce activo)
- `node scripts/fabrica/base-vigente.mjs revisar --spec …/01-spec.md` → 0 («SIN PLANTILLAS»)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Lectura por documento sin tocar `ai/heuristic.ts` (no está en §4): `cross-check.ts` llama `findField` sobre cada línea
  (o fila de planilla) del documento para tener todas las lecturas con su confianza; el caso «rótulo y valor en la línea
  siguiente» se toma solo si la cita parte en esa línea. `extractFields` no cambia (§3 NO).
- «Ir a los insumos» también se oculta con `canEdit` falso (C19: «con `canEdit` falso no hay botones»).
- `alcance.mjs verificar 65` marca CE1 por `.gitleaksignore`: viene del bloque 1 (ya cerrado y commiteado), no de este
  bloque.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas (FA-128)
- Cada guardado de la revisión relee de almacenamiento los textos ya extraídos de la operación (uno por archivo) para
  recalcular los dueños (§6 «Riesgo · recálculo en la revisión» deja la elección al constructor). Con S3 son N lecturas
  por guardado; si pesa, guardar las lecturas por documento al leer sería otro cambio de `types.ts`.
