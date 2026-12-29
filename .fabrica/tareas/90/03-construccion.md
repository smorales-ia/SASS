# Construcción · tarea 90 · vuelta 2
Estado: LISTA

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx | M | Los tres pendientes de rev-ui: `AlertDialogContent` con `max-h-[calc(100dvh-2rem)] overflow-y-auto` (patrón de `dialogo-invitar.tsx:87`); el nombre a la vista con `break-words` en vez de `break-all`; blanco de toque de 44 px en el teléfono para los cuatro botones (`h-11 … sm:h-10`) |

Lo construido en la vuelta 1 no cambia (núcleo `cobro/baja.ts` y `engine/capabase.ts`, `PRIVACIDAD.md` §7, `componentes/configuracion/index.ts`, `contenedores/configuracion/pagina-privacidad.tsx`); está en el commit 4f57222.

## Criterios → test que lo cubre
- C1–C8 → `capabase_core/test/baja-cobro.test.ts` (sin cambios en esta vuelta; verdes en la vuelta 1 y en el gate)
- C9 → comando de la spec sobre el núcleo (esta vuelta no toca el núcleo)
- C10–C15 → `pagina-privacidad-tus-datos.test.tsx`, verdes. C15: «un nombre largo no desborda el diálogo» sigue verde con `break-words`, y los dos `grep` de la spec sobre `seccion-tus-datos.tsx` salen vacíos (código 1 los dos)
- C16 → `pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion src/integracion/permisos.test.tsx src/rutas/configuracion.test.tsx`: 11 archivos, 81 pruebas, código 0
- C17 → `PRIVACIDAD.md` sin cambios en esta vuelta

Otros: `pnpm typecheck` limpio en los 4 paquetes (código 0); `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/90/01-spec.md` → «SIN PLANTILLAS», código 0; `node scripts/fabrica/alcance.mjs verificar 90` → CE1, CE2 y CE3 OK, «CUMPLE».

## Pendientes del aprobador
1. **Alto máximo del diálogo** (l. 96): `AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto data-[size=default]:sm:max-w-lg"`. Verificación: `grep -n 'max-h-\[calc(100dvh-2rem)\] overflow-y-auto'` imprime la línea 96; los dos `grep` de C15 sin salida; C16 código 0.
2. **`break-words` en el nombre** (l. 112). Verificación: `grep -n 'break-all'` no imprime nada (código 1); «C15 · un nombre largo no desborda el diálogo» verde.
3. **44 px en el teléfono**: «Descargar datos» y «Dar de baja» con `h-11 w-full shrink-0 sm:h-10 sm:w-auto`; «Cancelar» con `h-11 sm:h-10`; el `BotonAccion` de envío con `h-11 w-full sm:h-10 sm:w-auto` (su `h-10 w-full` por defecto se pisa con `cn`, `comun/piezas.tsx:21`). Verificación: `grep -c 'h-11'` da 4; `grep -n '"h-10 '` no imprime nada (código 1); C16 código 0.

## Desvíos
- Ninguno.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para el aprobador (FA-128)
- El hallazgo `baja` de rev-ui («las operaciones» en el genérico) sigue como pregunta P3 de la spec: es texto literal y no lo cambié.
- `brain:check` avisa `[tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)`: no es de esta rama ni error; queda para el responsable.
- Siguen abiertas las notas de la vuelta 1: la lista vieja de §7 de `PRIVACIDAD.md` solo se renumeró, y el riesgo de un segundo `DELETE` de Lemon Squeezy sobre una suscripción ya cancelada (spec §6).
