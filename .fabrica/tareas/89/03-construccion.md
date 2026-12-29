# Construcción · tarea 89 · vuelta 3
Estado: LISTA

Motivo de la vuelta: el único pendiente de `06-aprobacion.json` (vuelta 2, origen `rev-codigo`). Solo lo atendí a él.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/lib/legal.ts | M | En «Quién más los procesa», quité la frase de #82 «Si llegaste desde nuestro sitio de ventas, también los procesan ese sitio y su sistema de gestión de contactos.» del final del primer párrafo, el de «solo para prestar el servicio». Así ese párrafo vuelve a ser idéntico al Anexo A. La misma frase, literal, quedó como párrafo propio justo después del que empieza con «También intervienen los servicios que tú eliges». No cambié nada más: la versión sigue en `0.2` y la fecha en `2026-12-29`. |

No toqué ningún archivo del candado (`02-pruebas.md`), ni `capausuario_nicho_juridico/lib/legal.test.ts` (test de #82), ni `capabase_core/`.

## Criterios → test que lo cubre
Comandos de esta vuelta:
- `cd capausuario_nicho_juridico && pnpm exec vitest run legal.test.ts lib/legal.test.ts lib/retencion.test.ts venta.test.ts` → 4 archivos, 17 pasados (incluye «tarea 82 · C15 · la política dice el aviso al sitio de ventas»).
- `cd capausuario_nicho_juridico && pnpm exec vitest run` → 44 archivos, 180 pasados.
- `cd capa_estructura_sass && pnpm exec vitest run src/publico/precios.test.tsx src/publico/tarjeta-plan-total.test.tsx src/publico/condiciones.test.tsx src/componentes/plan/precio-iva.test.tsx src/componentes/plan/precio-usd.test.tsx` → 5 archivos, 30 pasados.
- `pnpm typecheck` → los 4 proyectos en verde.

- C1 → `capausuario_nicho_juridico/legal.test.ts` › «C1 · versión 0.2 en borrador» y «C27 · textos de partida en borrador» (verdes)
- C2 → `capausuario_nicho_juridico/legal.test.ts` › «C2 · secciones en orden» (verde); `condiciones.test.tsx` › «C13» (verde)
- C3 → `capausuario_nicho_juridico/legal.test.ts` › «C3 · datos en blanco y sin proveedores» (verde)
- C4, C5 → `capausuario_nicho_juridico/lib/retencion.test.ts` › «RF-77 · C35 …» y «C23 …» (verdes)
- C6 → `capausuario_nicho_juridico/legal.test.ts` › «C6 · atraso en el pago calza con la morosidad» (verde)
- C7 → `capausuario_nicho_juridico/legal.test.ts` › «C7 · la versión nueva pide aceptar otra vez»; `capabase_core/test/terminos.test.ts` › C4 y C5 (verdes)
- C8 → `venta.test.ts` › «C8 …» y `precios.test.tsx` › «C9 · preguntas frecuentes» (verdes)
- C9 → `tarjeta-plan-total.test.tsx` › «C9 · total con IVA en la tarjeta»; `precio-iva.test.tsx` › C25 y `precio-usd.test.tsx` › C21 (verdes)
- C10 → no cambió en esta vuelta (`tarjeta-plan.tsx` no se tocó)
- C11 → el comando de la spec muestra solo 2 líneas, ambas agregadas (`>`), y ninguna `<`. Es lo que acepta el descarte del aprobador:
  ```
  196a197
  >         "Si llegaste desde nuestro sitio de ventas, le avisamos a ese sitio cuando creas la cuenta, …",
  204a206
  >         "Si llegaste desde nuestro sitio de ventas, también los procesan ese sitio y su sistema de gestión de contactos.",
  ```
- C12 → `capausuario_nicho_juridico/legal.test.ts` › «C12 · compromiso de privacidad con el ingreso de soporte» (verde)

Criterios estándar: `node scripts/fabrica/alcance.mjs verificar 89` → CE1 OK (44 archivos, todos en la spec o en la carpeta de la tarea), CE2 OK y CE3 OK. Resultado: «Criterios estándar: CUMPLE». CE3 trae el aviso de tamaño de `.claude/agents/revisor-ux.md`, que ya existía. `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/89/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- [rev-codigo] `capausuario_nicho_juridico/lib/legal.ts:204`: sacar la frase de #82 del primer párrafo de «Quién más los procesa» y dejarla como párrafo propio después del de «También intervienen…». **Hecho, con una sola edición.** El primer párrafo vuelve a ser idéntico al Anexo A y la frase quedó literal en la línea 206. Lo comprobé con el comando de C11, que muestra exactamente 2 líneas `>` y ninguna `<`. La suite de 4 archivos y 17 tests sigue en verde, con «tarea 82 · C15» incluido. Ese test sigue pasando por dos razones: busca `PROCESAN` con `some(p => p.includes(...))` en los párrafos de «Quién más», y ningún párrafo dice «otro fin».

## Desvíos
- Ninguno en esta vuelta. Lo de C11 frente a #82 ya lo resolvió el aprobador en `descartes`. La propuesta queda para el redactor: sumar las dos líneas de #82 al Anexo A, para que el comando vuelva a salir sin salida. Yo no edito la spec.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
