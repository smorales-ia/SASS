# Construcción · tarea 65 · bloque 5/9 (RF-65 origen y confianza por dato) · vuelta 1
Estado: LISTA

## Archivos (vuelta 1)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | `ReadingLevel = "alto" \| "medio" \| "bajo"`; `FieldState.page?` y `FieldState.level?` (opcionales: lo guardado abre igual) |
| capabase_core/src/engine/provenance.ts | A | Puro, sin Node: `pageOf` (marca `[Página N]` previa a la cita, tolerante a mayúsculas, tildes y espacios), `validFormat` (RUT con DV, número canónico en money/number/percent, fecha `AAAA-MM-DD` real, `true`/`false`, opción del enum, texto no vacío), `readingLevel` (3 → alto, 2 → medio, 0–1 → bajo), `quoteInText` (cita literal) y `sameValue` **reexportado** de `cross-check.ts` (RF-64), no copiado |
| capabase_core/src/engine/capabase.ts | M | `extractFields`: un dato que la IA leyó de una imagen (o de un escaneado) guarda el `sourceFileId` buscado por nombre en `job.files` (:1631); cada dato `ai`/`heuristic` con valor pasa por el nuevo `provenance()` (:1663) que pone `page` y `level`; la confirmación suma `level === "bajo"` dentro de la misma condición de `confidence < 0.7` (:1650), así no aplica a `user` ni `catalog` y un campo inactivo sigue sin pedirla. `sameValue` se importa con alias `sameReadValue` porque el motor ya tiene un `sameValue` local del cotejo (:2274+, firma distinta) |
| capabase_core/docs/CONTRATO-UI.md | M | Paso 4 «Revisión»: `sourceFileId`, `page`, `level`, que un `level` «bajo» deja `requiresConfirmation: true` y que lo guardado abre sin ellos (5 líneas, solo en el paso 4) |
| capausuario_nicho_juridico/lib/nivel-lectura.ts | A | `nivelDe`, `ordenarPorNivel` (orden estable bajo → medio → alto → sin nivel, copia), `rangoDeCita` (busca primero en el tramo de la página y si no, en todo el texto, con la tolerancia del antiguo `findQuote`), `enlaceOriginal` (`#page=N` solo en PDF), `esImagen`, `TEXTOS_NIVEL`, `TONO_NIVEL` (tonos del tema), `etiquetaPagina`, `textoImagen` |
| capausuario_nicho_juridico/components/review/field-row.tsx | M | Insignia `ToneBadge` (la existente) con `TEXTOS_NIVEL[nivelDe(state)]` junto al origen; sin nivel, sin insignia |
| capausuario_nicho_juridico/components/review/source-viewer.tsx | M | Prop `page`; `findQuote` pasa a `rangoDeCita` de la lib; «· Página N» junto al rótulo de la cita; «Abrir original» con `enlaceOriginal`; un archivo `esImagen` se muestra con `<img alt={textoImagen(nombre)} class="max-w-full h-auto">` (servido por `api.fileUrl`, la ruta que ya existe) en vez del aviso de texto ilegible, y no muestra «La cita no aparece literal…» |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | `activeFields = ordenarPorNivel(...)` antes de agrupar y de calcular `pendingKeys` (grupos, datos y «Siguiente pendiente» salen bajo primero); `page={…}` al visor con la misma condición que `quote` |

`cross-check.ts` no se tocó: su `sameValue` ya estaba exportado (fila condicional de §4).

## Criterios → test que lo cubre
- C1, C2, C3, C4, C5, C6, C7, C8, C16 → `capabase_core/test/origen-confianza.test.ts` (9/9 verde: `pnpm exec vitest run test/origen-confianza.test.ts`)
- C9, C10, C11, C12, C13 → `capausuario_nicho_juridico/lib/nivel-lectura.test.ts` (5/5 verde)
- C14 → `pnpm typecheck` (4 paquetes, sin errores); Grep: `field-row.tsx` `nivelDe` 2 · `TEXTOS_NIVEL` 2; `source-viewer.tsx`
  `rangoDeCita` 2 · `enlaceOriginal` 2 · `esImagen` 2 · `etiquetaPagina` 2 · `textoImagen` 2 · `<img` 1 · `function findQuote` 0;
  `revision/page.tsx` `ordenarPorNivel` 2 · `page={` 1. `eslint` sobre los 3 archivos de pantalla y la lib: sin avisos.
- C15 → Grep del patrón de la spec en los 3 archivos de pantalla: sin coincidencias (salida 1).
- C17 → Grep en `CONTRATO-UI.md`: `` `page` `` 1 · `` `level` `` 2 · `` `level`.*bajo.*requiresConfirmation `` 1; el diff del archivo
  solo agrega 5 líneas en el paso 4.
- Suites completas: `capabase_core` 88 archivos / 1057 pruebas (TZ=UTC); `capausuario_nicho_juridico` 23 / 84. Todo verde:
  ninguna prueba existente que lista pendientes cambió por la regla del nivel bajo (riesgo funcional de §6).
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/65/01-spec.md` → 0 («SIN PLANTILLAS»).

## Pendientes del aprobador
- No aplica (vuelta 1).

## Desvíos
- **Acuerdo entre documentos (S4):** además de `findField` documento por documento, una lectura de confianza < 0,5 no
  cuenta como «otro valor». Es el mismo umbral de lectura fuerte que fijó RF-64 en `readOne` (`cross-check.ts:76`, pendiente
  del aprobador del bloque 4): sin él, «Monto Subsidio Base: 500» bajaría a «medio» un `subsidio.total` por un desacuerdo
  falso. No cambia ningún criterio (C5 y C6 usan lecturas de 0,7).
- **`quoteInText`:** export extra de `provenance.ts` (las formas fijadas de §5 siguen iguales); es la regla «cita literal» de S2.
- **Página de un escaneado leído por la IA:** sin texto no hay página (S5); solo los archivos `.png/.jpg/.jpeg/.webp` sin texto
  son «página 1».

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas (FA-128)
- El cálculo del acuerdo corre `findField` una vez por dato leído y por cada otro documento; con operaciones grandes son
  N×M lecturas de texto ya en memoria (sin red ni almacenamiento).
- Siguen como deuda para INT-1 (descartes del bloque 4): mover `sameValue` a `engine/values.ts`; si se mueve, basta cambiar
  el reexport de `provenance.ts`.
