# Construcción · tarea 66 · bloque 5/7 (RF-73 · seguimiento por enlace) · vuelta 3
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `capausuario_nicho_juridico/components/app/seguimiento-enlaces.tsx` | M | pendiente [rev-ui]: alto táctil `h-11 sm:h-8` (44 px en el teléfono, 32 px desde `sm`) en «Crear enlace», el campo «Enlace», «Copiar enlace» (antes `h-10`), «Cancelar» y «Anular enlace» del diálogo, igual que «Anular» y las pantallas vecinas del nicho. Sin cambios de textos ni de lógica |

## Criterios → test que lo cubre
- Igual que en las vueltas 1 y 2: C1–C11 → `capabase_core/test/seguimiento.test.ts`; C12 → `capabase_core/test/aislamiento.test.ts`;
  C13–C15 → `capausuario_nicho_juridico/lib/seguimiento.test.ts`; C16 → `capausuario_nicho_juridico/middleware.test.ts`;
  C22 → `capabase_core/test/solo-lectura.test.ts`; C19–C20 → los `grep` de la spec (archivos sin cambios en esta vuelta).
- C17 y C18 (el único archivo cambiado), `grep -c` de la spec medidos en esta vuelta: `api.createTrackingLink` 1 ·
  `canEdit` 3 · `disabled` 3 · `errorMessage` 3 · `navigator.clipboard` 1 · `<Label` 1 · `<table` 0 · `AlertDialog` 22 ·
  `api.revokeTrackingLink` 1. Los textos viven en `lib/seguimiento.ts`, que no cambió.
- C21: `pnpm --filter capausuario_nicho_juridico test` → 35 archivos, **141 pasados / 0 fallidos**. El núcleo no cambió
  en esta vuelta (en la vuelta 2: 1222 pasados / 0 fallidos); la suite completa la repite el gate.
- `pnpm typecheck` → los cuatro paquetes sin errores.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- [rev-ui] `seguimiento-enlaces.tsx:84,99,100,176,177` → `h-11 sm:h-8` en los cinco controles. Verificación pedida:
  `grep -c "h-11 sm:h-8"` = **6** · `grep -c "h-10"` = **0** · greps de C17 y C18 cumplidos (arriba) · suite del
  jurídico sin `failed`.
  - En «Cancelar» y «Anular enlace» la clase va al primitivo de Radix, que `Button asChild` fusiona con su `h-8` por
    defecto sin `tailwind-merge`: quedan las dos clases. Comprobé con el compilador de Tailwind 4.3.5 del nicho que en
    el CSS `.h-11` sale después de `.h-8` y `.sm:h-8` después de ambas, así que manda 44 px en el teléfono y 32 px desde `sm`.

## Desvíos
- Ninguno. Los dos hallazgos `baja` de rev-ui (foco al cerrar el diálogo sin `AlertDialogTrigger`; `aria-describedby`
  por fila) no están en `pendientes` y no los toqué.
- Sigue lo anotado en la vuelta 2 y fuera de este bloque: `alcance.mjs verificar 66` CE1 por tres tests del bloque 4
  (`avisos-textos`, `registro-errores`, `respaldo`) y el aviso de CE3 por `.claude/agents/revisor-ux.md` (61 líneas).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
