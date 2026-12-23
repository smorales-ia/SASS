# Construcción · tarea 65 · bloque 8/9 (RF-21, RF-23) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/suscripciones.ts | M | RF-23 · S2/S5: `canceladaEnPasarela(x)` y `puedeVolverAContratar(x, ahora)`, la única regla que usan `contratar.ts`, `cambios.ts` y `cuenta.ts`. S6: en `pagoConfirmado`, el intento nuevo que reemplaza una pagada cancelada en la pasarela borra `cancelarAlFinal` (la rama de renovación, punto (d), no cambia) |
| capabase_core/src/cobro/cambios.ts | M | RF-23 · (b): los dos literales del 409 (S1) viven aquí (`canceladaHasta(periodoFin)` exportada, `VOLVER_A_CONTRATAR`); `reglaReanudar` responde 409 con la pagada cancelada antes de la regla de hoy, así `reanudarPlan` no llama al proveedor y la regla se vuelve a mirar dentro del `update`. `cerrarCancelacionVencida` usa la función común (la `:114` de antes). Comentario de cabecera al día |
| capabase_core/src/cobro/contratar.ts | M | RF-23: la guarda de la línea 45 deja pasar `puedeVolverAContratar`; `activa` cancelada antes de `periodoFin` → 409 `canceladaHasta`; lo demás, el 409 de hoy. RF-21: `DepsContratar.proveedorElegido`; `anularAnteriores` anula con el elegido aunque el plan vaya por `manual`. Cabecera al día |
| capabase_core/src/engine/capabase.ts | M | RF-21: solo la llamada de `subscribe`, pasa `proveedorElegido: this.cobro.proveedor` |
| capabase_core/src/plataforma/cuenta.ts | M | RF-23: `volverAContratar: true` con `puedeVolverAContratar` |
| capabase_core/src/types.ts | M | RF-23: `Cuenta.volverAContratar?: true` con su comentario |
| capa_estructura_sass/src/contenedores/configuracion-plan.tsx | M | RF-23: `enCurso` es falso con `cuenta.volverAContratar` (elegir abre Contratar, ningún «Tu plan», «Contactar» en el plan sin precio). Sin componentes nuevos |

## Criterios → test que lo cubre
Verde en local: `pnpm exec vitest run test/cobro-cancelada-en-proveedor.test.ts test/cobro-mercadopago.test.ts` (en
`capabase_core/`, 75/75) y `pnpm exec vitest run src/contenedores/configuracion-plan.test.tsx` (en `capa_estructura_sass/`, 27/27).

RF-21 (`capabase_core/test/cobro-mercadopago.test.ts`, describe «#65 RF-21 · …»):
- C1 → «#65 RF-21 · C1 · contratar un plan manual anula el intento sin pagar»
- C2 → «#65 RF-21 · C2 · plan manual con el intento ya cancelado se marca sin PUT»
- C3 → «#65 RF-21 · C3 · plan manual anula solo lo sin pagar de la pasarela elegida»
- C4 → «#65 RF-21 · C4 · desde impago, un plan manual anula también la pagada»
- C5 → «#65 RF-21 · C5 · si falla anular con plan manual, 502 y no se contrata»
- C6 → «#65 RF-21 · C6 · sin pasarela elegida no se anula nada»
- C7 → «#65 RF-21 · C7 · en pago_pendiente con la pagada cancelada, un plan manual anula solo el intento sin pagar»
- C8 → los cinco grep, salida medida: `0`, `1`, `2`, `7`, `0`
- C9 → `pnpm --filter @capabase/core test` (91 archivos, 1097 casos, código 0) · `pnpm typecheck` (4 proyectos, código 0) ·
  `pnpm --filter capausuario_nicho_juridico test` (código 0) · `grep -rl "No pudimos consultar al proveedor de cobro"
  capabase_core/src` → solo `capabase_core/src/cobro/morosidad.ts`

RF-23 (`capabase_core/test/cobro-cancelada-en-proveedor.test.ts`):
- C1 a C11 → «C1 · …» a «C11 · …» de ese archivo, todos verdes
- C12 → `grep -rl "fue cancelada en el proveedor de cobro" capabase_core/src | wc -l` → `1` (`cobro/cambios.ts`)
- C13 → `configuracion-plan.test.tsx` › «#65 RF-23 · C13 · con la suscripción cancelada en el proveedor, elegir un plan contrata»
- C14 → `configuracion-plan.test.tsx` › «#65 RF-23 · C14 · error al volver a contratar y, sin la marca, en mora se sigue cambiando de plan»
- C15 → `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/estructura test`, `pnpm --filter capausuario_nicho_juridico test`
  y `pnpm typecheck` (incluye core y estructura): todos con código 0

Otros: `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/65/01-spec.md` → 0 («SIN PLANTILLAS»);
`pnpm brain:check` → 0 (solo avisos de tamaño previos en `.claude/agents/`, ajenos a la tarea).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `contratar.ts` importa `canceladaHasta` de `cobro/cambios.ts` para que los dos literales del 409 vivan en un solo archivo
  (RF-23 · C12, S1). Es un import más en `contratar.ts`, además de la guarda; los dos archivos están en §4.
- La comprobación de la pagada cancelada va dentro de `reglaReanudar` (no antes, aparte): así el orden de la spec se cumple
  (rol → cancelada → regla de hoy → proveedor) y además se vuelve a mirar dentro del `update` de `deshacerCancelacion`, como
  las demás reglas del estado de ese archivo.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- `cambiarPlan` y `cancelarPlan` sobre una pagada cancelada en la pasarela siguen como hoy (spec RF-23 §3 NO): con
  `cancelarAlFinal` puesto responden «Tu plan tiene una cancelación pendiente…»; sin él (p. ej. `pago_pendiente` sin la
  marca) `cambiarPlan` llamaría a `proveedor.cambiarPlan` sobre una suscripción ya cancelada. Si se quiere cerrar, va en
  otra tarea.
