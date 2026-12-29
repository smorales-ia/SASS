# Construcción · tarea 89 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/lib/legal.ts | M | Reemplazo completo por el Anexo A de la spec (versión `0.2`, fecha `2026-12-29`, `preliminar: true`, cinco datos de la empresa en `______`). Escrito con Write y comparado con el comando de C11, sin salida. |
| capausuario_nicho_juridico/lib/pack.ts | M | Solo `branding.tagline`, `branding.venta.titulo` y el tercer ítem de `branding.venta.resguardo` (título y texto), con los literales de C8. Nada más del pack cambia. |
| capausuario_nicho_juridico/components/app/privacidad.tsx | M | El primer `<li>` de los compromisos pasa al literal de C12. |
| capa_estructura_sass/src/publico/preguntas-frecuentes.tsx | M | Respuestas por omisión de «¿Qué pasa al terminar la prueba?» y «¿Cómo pago?» con los literales de C8 (las usan los dos nichos). |
| capa_estructura_sass/src/publico/tarjeta-plan.tsx | M | Bajo «Por mes», la línea «Total con IVA: {formatoCLP(plan.precioTotal)}» solo con precio en pesos y `precioTotal` no vacío; el total sale del servidor (`GET plans`, RF-57), la pantalla no lo calcula. Sin anchos fijos ni `whitespace-nowrap` (C10). La rama en dólares no cambia. |

No toqué ningún archivo del candado (`02-pruebas.md`) ni de `capabase_core/`.

## Criterios → test que lo cubre
Comandos: `cd capausuario_nicho_juridico && pnpm exec vitest run legal.test.ts lib/retencion.test.ts venta.test.ts` → 3 archivos, 16 pasados · `cd capa_estructura_sass && pnpm exec vitest run src/publico/precios.test.tsx src/publico/tarjeta-plan-total.test.tsx src/publico/condiciones.test.tsx src/componentes/plan/precio-iva.test.tsx src/componentes/plan/precio-usd.test.tsx` → 5 archivos, 30 pasados · `cd capabase_core && pnpm exec vitest run test/terminos.test.ts` → 12 pasados · suites completas: jurídico 43 archivos / 179 pasados, `capa_estructura_sass` 65 / 337 pasados · `pnpm typecheck` → los 4 proyectos en verde.

- C1 → `capausuario_nicho_juridico/legal.test.ts` › «C1 · versión 0.2 en borrador» y «C27 · textos de partida en borrador» (verde)
- C2 → `capausuario_nicho_juridico/legal.test.ts` › «C2 · secciones en orden»; `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C13 · …» sin cambios (verde)
- C3 → `capausuario_nicho_juridico/legal.test.ts` › «C3 · datos en blanco y sin proveedores» (verde)
- C4, C5 → `capausuario_nicho_juridico/lib/retencion.test.ts` › «RF-77 · C35 · la política dice qué se borra en la carpeta externa»; «C23 · …» sigue verde
- C6 → `capausuario_nicho_juridico/legal.test.ts` › «C6 · atraso en el pago calza con la morosidad» (verde)
- C7 → `capausuario_nicho_juridico/legal.test.ts` › «C7 · la versión nueva pide aceptar otra vez»; `capabase_core/test/terminos.test.ts` › C4 y C5 sin cambios (verde)
- C8 → `capausuario_nicho_juridico/venta.test.ts` › «C8 · portada sin promesas que el código no cumple» y `capa_estructura_sass/src/publico/precios.test.tsx` › «C9 · preguntas frecuentes» (verdes); el `git grep` de la spec sobre `pack.ts`, `legal.ts` y `preguntas-frecuentes.tsx` sale sin salida. `venta.test.ts` C2 y C3 (sin cifras en la portada) siguen verdes.
- C9 → `capa_estructura_sass/src/publico/tarjeta-plan-total.test.tsx` › «C9 · total con IVA en la tarjeta»; `precio-iva.test.tsx` › C25 y `precio-usd.test.tsx` › C21 sin cambios (verdes)
- C10 → `git grep -n -E 'whitespace-nowrap|min-w-|w-\[' -- capa_estructura_sass/src/publico/tarjeta-plan.tsx` sin salida; las fotos a 375 px quedan para el robot de capturas del PR
- C11 → `diff <(awk '/^```ts$/{f=1;next} /^```$/{f=0} f' .fabrica/tareas/89/01-spec.md) capausuario_nicho_juridico/lib/legal.ts` sin salida
- C12 → `capausuario_nicho_juridico/legal.test.ts` › «C12 · compromiso de privacidad con el ingreso de soporte» (verde); `grep -c "solo los ve tu estudio"` del archivo da 0

Estándar: `node scripts/fabrica/alcance.mjs verificar 89` → CE1, CE2 y CE3 OK, «Criterios estándar: CUMPLE» (CE3 trae un aviso de tamaño de `.claude/agents/revisor-ux.md` que ya existía y no es de esta tarea). `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/89/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. Solo agregué una frase al comentario de cabecera de `TarjetaPlan` («con el total con IVA que entrega el servidor (RF-57)»), para que la documentación del componente diga lo que ahora muestra.

## Notas para el director (fuera de alcance, sin aplicar)
- Las respuestas por omisión de las preguntas frecuentes viven en `capa_estructura_sass/` y cambian también en el nicho genérico; la spec lo da por hecho (§3 «la usan los dos nichos»).
- P1 y P2 de la spec siguen abiertas para el responsable (plazos comerciales de S2 publicados en «Versión preliminar»; exportar con la cuenta suspendida sin pantalla).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
