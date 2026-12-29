# Construcción · tarea 65 · bloque 4/9 (RF-64 validaciones cruzadas) · vuelta 2
Estado: LISTA

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/engine/cross-check.ts | M | `readOne` descarta las lecturas con confianza < 0,5 (mismo umbral de lectura fuerte que `findField`): «Monto Subsidio Base: 500» ya no se lee como `subsidio.total` y no da una diferencia falsa (RF-64 · P2, no se adivina) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | `encolar(fn)` pone un guardado en la cola de la revisión (`queue.current`, `saving`), hace `setJob` y devuelve la promesa (falla si falla el guardado); `save` la usa con su toast de siempre; `<CrossChecks encolar={encolar}>` en lugar de `onChange`; `min-w-0 wrap-anywhere` en el texto de cada aviso |
| capausuario_nicho_juridico/components/review/cross-checks.tsx | M | «Usar este valor» y «Confirmar» pasan por `encolar` (así «Aprobar» los espera, la barra dice «Guardando…» y las respuestas llegan en orden); `h-11 sm:h-7` / `h-11 sm:h-8` en los 5 botones; fila del insumo `flex-col … sm:flex-row`; diálogo `max-h-[90svh] overflow-y-auto`, form `min-w-0 space-y-4`, descripción `wrap-anywhere`; el botón que abre el diálogo va en `<DialogTrigger asChild>` sin `onClick` manual |

Los archivos de la vuelta 1 (tipos, motor, ruta, SDK, pack, `lib/cruces.ts`, caso de aislamiento) no cambian.

## Criterios → test que lo cubre
- C1, C2, C3, C21–C24 → `capabase_core/test/cruces.test.ts` › «RF-64 · cruce puro» (verde)
- C4–C12, C25 → `capabase_core/test/cruces.test.ts` › «RF-64 · en la operación» (verde)
- C14 → `capabase_core/test/cruces.test.ts` › «C14 · el SDK llama la ruta de confirmar» (verde)
- C13 → `capabase_core/test/aislamiento.test.ts` con `casos-cruces.ts` (verde)
- C27 → `capabase_core/test/solo-lectura.test.ts` (verde)
- C15, C16, C26 → `capausuario_nicho_juridico/lib/pack-cruces.test.ts` (verde)
- C17, C18 → `capausuario_nicho_juridico/lib/cruces.test.ts` (verde)
- C19 → `pnpm typecheck` (los 4 paquetes, sin errores); Grep en `cross-checks.tsx`: `TEXTOS_CRUCES\.` 14, `valorParaGuardar` 2,
  `confirmFileIdentity` 1, `errorMessage` 3, `disabled=` 4; `CrossChecks` en `revision/page.tsx` 2
- C20 → `rg` del patrón de la spec en `cross-checks.tsx` y `revision/page.tsx`: sin coincidencias (salida 1)
- Suites completas: `capabase_core` 87 archivos / 1048 pruebas (TZ=UTC); `capausuario_nicho_juridico` 22 / 79; todo verde
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/65/01-spec.md` → 0 («SIN PLANTILLAS»)

## Pendientes del aprobador (vuelta 1) → cómo se atendieron
1. **[rev-codigo] cola de guardados** → `encolar` en `page.tsx` (la forma que propuso el aprobador); `save` la usa por dentro
   con su toast y su `after`. Grep `api.reviewFields\|api.confirmFileIdentity` en `cross-checks.tsx` → solo :79 y :129, las
   dos dentro de `await encolar(() => …)`. Grep `queue.current` en `page.tsx` → :126 y :131 (dentro de `encolar`) y :198
   (`approve`, que ya esperaba la cola). Regla D intacta: «Guardando…»/«Confirmando…» en el botón, error con `errorMessage`
   junto a la diferencia o en el diálogo.
2. **[rev-codigo] lecturas débiles** → `confidence >= 0.5` en `readOne` (`cross-check.ts:76`). `cruces.test.ts` y
   `pack-cruces.test.ts` en verde. Comprobado aparte con una prueba de borrador fuera del repo (no queda en la rama):
   «Monto Subsidio Base: 500» frente a «Total Subsidio: 700» no da entrada `subsidio.total`; «Monto Subsidio: 500» frente a
   «Total Subsidio: 700» sí la da.
   **Caso de prueba que falta, para el probador del bloque de integración (INT-1)** (`cruces.test.ts` está bajo candado):
   con los campos `subsidio.total` (alias «Monto Subsidio», «Total Subsidio», «Subsidio DS19», «Subsidio») y `subsidio.base`
   (alias «Subsidio sin bonos», «Monto Subsidio Base», «Subsidio Base»), los dos `money`, un documento con solo
   «Monto Subsidio Base: 500» y otro con «Total Subsidio: 700», ambos de tipos declarados para los dos campos →
   `crossCheck(...).checks` no trae entrada `subsidio.total`.
3. **[rev-ui] alto de toque** → Grep `h-11 sm:h-` en `cross-checks.tsx` → 5 líneas (Usar este valor, Ir a los insumos,
   Confirmar que corresponde, Cancelar, Confirmar).
4. **[rev-ui] fila apilada** → `<li className="flex flex-col items-stretch gap-2 … sm:flex-row sm:items-center sm:justify-between">`;
   el bloque del texto pasa a `min-w-0 sm:flex-1` (en columna no necesita crecer).
5. **[rev-ui] sin desborde a 375 px** → `wrap-anywhere` en `page.tsx:279` y en `DialogDescription`; `max-h-[90svh]
   overflow-y-auto` en `DialogContent`; `min-w-0 space-y-4` en el `<form>`. `wrap-anywhere` existe en Tailwind 4.3.5 (el
   instalado). C20 sigue en 0.
6. **[rev-ux] DialogTrigger** → Grep `DialogTrigger asChild` → 1; Grep `onClick={() => setAbierto(true)}` → 0. Abrir pasa
   por `onOpenChange`, que limpia el error anterior.

## Desvíos
- Ninguno. La deuda baja de `06-aprobacion.json` (enum, `readCached`, `confirmFileIdentity` sin aviso, `rutsDeLaOperacion`,
  `aria-label`, X del diálogo) no se tocó: no estaba en `pendientes`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas (FA-128)
- Siguen como deuda para INT-1, según los descartes del aprobador: mover `sameValue` a `engine/values.ts`, exportarlo y borrar
  `claveDeValor` de `lib/cruces.ts`; `wrap-anywhere` en el mensaje bajo el dato de `field-row.tsx`.
- Cada guardado de la revisión relee de almacenamiento los textos ya extraídos (uno por archivo) para recalcular los dueños;
  con S3 son N lecturas por guardado (nota de la vuelta 1, sin cambio).
