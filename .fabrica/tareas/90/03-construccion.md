# Construcción · tarea 90 · vuelta 3
Estado: LISTA

## Archivos (vuelta 3)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx | M | Pendiente de rev-ui (l. 97): el `<form>` del diálogo pasa de `grid min-w-0 gap-4` a `grid min-w-0 grid-cols-1 gap-4`. Sin `grid-cols`, la columna implícita es `auto` y crece con el ancho mínimo del nombre de 60 «a» aunque tenga `break-words`; `grid-cols-1` en Tailwind 4 es `repeat(1, minmax(0, 1fr))` y deja que el texto se corte dentro del ancho del diálogo. `break-words` sigue en la l. 112 |

Lo construido en las vueltas 1 y 2 no cambia (núcleo `cobro/baja.ts` y `engine/capabase.ts`, `PRIVACIDAD.md` §7, `componentes/configuracion/index.ts`, `contenedores/configuracion/pagina-privacidad.tsx`; alto máximo del diálogo, `break-words` y 44 px de la vuelta 2).

## Criterios → test que lo cubre
- C1–C8 → `capabase_core/test/baja-cobro.test.ts` (sin cambios en esta vuelta; el núcleo no se toca)
- C9 → comando de la spec sobre el núcleo (esta vuelta no toca el núcleo)
- C10–C14 → `pagina-privacidad-tus-datos.test.tsx`, verdes
- C15 → «C15 · un nombre largo no desborda el diálogo», verde (`break-words` en la l. 112); los dos `grep` de la spec sobre `seccion-tus-datos.tsx` salen vacíos (código 1 los dos). La vista a 375 px la mira el revisor de UI (jsdom no mide anchos)
- C16 → `pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion src/integracion/permisos.test.tsx src/rutas/configuracion.test.tsx`: 11 archivos, 81 pruebas, código 0
- C17 → `PRIVACIDAD.md` sin cambios en esta vuelta

Otros: `pnpm typecheck` limpio en los 4 paquetes (código 0); `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/90/01-spec.md` → «SIN PLANTILLAS», código 0; `node scripts/fabrica/alcance.mjs verificar 90` → CE1, CE2 y CE3 OK, «CUMPLE».

## Pendientes del aprobador
1. **Columna `minmax(0,1fr)` en el form** (rev-ui, l. 97): `className="grid min-w-0 grid-cols-1 gap-4"`. Verificación:
   - `grep -n 'grid min-w-0 grid-cols-1 gap-4'` → `97:        <form onSubmit={confirmar} noValidate className="grid min-w-0 grid-cols-1 gap-4">`
   - `grep -n 'break-all'` → sin salida (código 1)
   - los dos `grep` de C15 → sin salida (código 1)
   - comando de C16 → código 0 (81/81)

## Desvíos
- Ninguno.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para el aprobador (FA-128)
- No medí la vista a 375 px en un navegador: en esta vuelta no armé la réplica en Chrome. Que lo confirme el revisor de UI.
- El hallazgo `baja` de rev-ui («las operaciones» en el genérico) sigue como pregunta P3 de la spec: es texto literal y no lo cambié.
- `brain:check` avisa `[tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)`: no viene de esta rama ni es un error; queda para el responsable.
- Siguen abiertas las notas de la vuelta 1: la lista vieja de §7 de `PRIVACIDAD.md` solo se renumeró, y queda el riesgo de un segundo `DELETE` de Lemon Squeezy sobre una suscripción ya cancelada (spec §6).
- La captura de la vuelta 2 (`03-constructor-vuelta2.json`) puso `FA-125` en `reglas_relacionadas`, y el patrón del schema no acepta `FA-nn`. En la vuelta 3 la regla va solo en el resumen.
