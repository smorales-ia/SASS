# Construcción · tarea 95 · vuelta 2
Estado: LISTA

Rama `fabrica/95-escritura-exigir-matriz-numeros`, al día con `origin/dev` (0 commits detrás). Sin commit (lo hace el director).
Los archivos de la vuelta 1 siguen como quedaron (ver el historial de commits); esta vuelta solo atiende los dos pendientes del aprobador.

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | en el map de la sección, las filas de «fuera-de-matriz» reciben `{ ...f, required: false }`: sin asterisco, sin `aria-invalid` por vacío y sin «Dato obligatorio: …» de `FieldRow`. No hay textos nuevos; `humanReview` y `requiresConfirmation` no cambian (C5 igual) |
| capausuario_nicho_juridico/lib/field-values.ts | M | `toEditable`: money y number usan `formatNumber(value, field.decimals, { keepZeros: !!field.keepDecimals })`; percent queda igual. El dividendo «10.02566400» se ve «10,02566400» y «Usar este valor» de un cruce (`valorParaGuardar`) lo guarda con sus ceros (alcance SÍ de `keepDecimals`, ADR-010) |
| capausuario_nicho_juridico/lib/field-values.test.ts | A | 4 casos: el dividendo y el último dividendo del pack con sus ceros; `valorParaGuardar` del dividendo conserva «10,02566400»; sin `keepDecimals` sale como hoy («10,025664», y `credito.monto` no cambia); percent no cambia |

## Criterios → test que lo cubre
- C1–C7 → `capabase_core/test/obligatorios-por-matriz.test.ts` (sin cambios en esta vuelta; el núcleo no se tocó).
- C8–C11 → `capabase_core/test/valores-del-pack.test.ts` (ídem). C8 y C17 en la pantalla: `capausuario_nicho_juridico/lib/field-values.test.ts` (4/4 verdes).
- C12–C21 → `capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts` (verde en la suite del jurídico).
- C19, C24 → `tests/datos-personas.test.ts`, `lib/segundo-comprador.test.ts`, `tests/flujo-escritura.test.ts` (verdes).
- C22 → sin cambios desde la vuelta 1.
- C23 → `lib/revision-grupos.test.ts` verde; `grep -c "Tu matriz no usa estos datos"` y `grep -c "@/lib/revision-grupos"` sobre `revision/page.tsx` imprimen `1` y `1`.
- C24 → `pnpm --filter capausuario_nicho_juridico test`: 49 archivos / 201 pruebas verdes; `pnpm typecheck` 0; el diff de C24 contra `origin/dev` (con lo no commiteado) filtrado con `grep -E '^-[^-]' | grep -v chilen` no imprime nada. La suite del núcleo no se corrió de nuevo: esta vuelta no toca `capabase_core/`.
- Estándar: `node scripts/fabrica/alcance.mjs verificar 95` → CE1, CE2 y CE3 OK, carril `completo`; `base-vigente.mjs revisar --spec` sale 0 (SIN PLANTILLAS).

## Pendientes del aprobador (vuelta 2)
- [rev-ui] page.tsx, filas fuera de la matriz presentadas como obligatorias → `field={group === "fuera-de-matriz" ? { ...f, required: false } : f}` en el `FieldRow` del map (`grep -n 'required: false'` da la línea 398, dentro del map). typecheck y suite del jurídico verdes; C23 sigue en `1` y `1`.
- [rev-ui] field-values.ts, `toEditable` sin `keepZeros` → aplicado para money y number; test nuevo `lib/field-values.test.ts` con `toEditable(credito.dividendo, "10.02566400") === "10,02566400"`, `valorParaGuardar` que conserva «10,02566400» y casos sin `keepDecimals` como hoy. `pnpm exec vitest run lib/field-values.test.ts` verde; CE1 OK (las dos filas ya están en §4); el filtro de C24 no imprime nada.

## Desvíos
- Ninguno.

## Notas fuera del alcance (FA-128, no aplicadas)
- El hallazgo `baja` de rev-ui (page.tsx:167, los datos fuera de la matriz pierden el contexto de su grupo: «Nacionalidad» no dice de quién es) no es pendiente del aprobador y pediría un texto o una agrupación nueva: queda para otra tarea.
- Siguen en pie las notas de la vuelta 1 sobre `capabase_core/README.md` (no documenta `keepDecimals`, `valueMap`, `ValidationRule.fields`, `Job.unusedFields` ni `<clave>_corto`).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
