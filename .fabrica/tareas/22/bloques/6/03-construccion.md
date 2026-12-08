# Construcción · tarea 22 · bloque 6/6 (INT-1) · vuelta 1
Estado: LISTA

INT-1 no agrega comportamiento (spec §1 y §3 NO). Antes de construir medí los 14 casos de la etapa 2 (FA-48, FA-111): pasan
todos con el código que dejaron los bloques 1 a 5. Por eso ninguna fila condicional de §4 hace falta y no toqué código.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `.fabrica/tareas/22/03-construccion.md` | A | este informe |
| `.fabrica/tareas/22/aprendizajes/03-constructor-bloque6-vuelta1.json` | A | captura |
| `capabase_core/src/api/rutas.ts` | — | sin cambios: C8 pasa, no falta ninguna entrada ni marca de la tanda |
| `capabase_core/src/tareas/tareas.ts` | — | sin cambios: C2, C3, C4, C5, C11, C12, C13 y C14 pasan, cada entrada ya llama al cuerpo de su bloque |
| `capabase_core/src/cobro/contratar.ts` | — | sin cambios: C1 y C9 pasan (usa el proveedor de `proveedorPara(plan)` y pasa a `iniciar` el perfil guardado) |

Los dos archivos de test de §4 los creó el probador (están en el candado; no los toqué).

## Criterios → test que lo cubre
Todos en verde en local con `pnpm --filter @capabase/core exec vitest run integracion-cobro integracion-bienvenida`
→ 2 archivos, 14 pasados, 0 fallidos.
- INT-1 · C1 → `capabase_core/test/integracion-cobro.test.ts` › «C1 · contratar con Mercado Pago lleva al pago y la vuelta regresa a la app sin activar»
- INT-1 · C2 → `capabase_core/test/integracion-cobro.test.ts` › «C2 · el pago llega por notificación, por la tarea y por la consola y se aplica una vez»
- INT-1 · C3 → `capabase_core/test/integracion-cobro.test.ts` › «C3 · cambio de plan, mora por tareas, suspensión por impago y reactivación»
- INT-1 · C4 → `capabase_core/test/integracion-cobro.test.ts` › «C4 · cancelar, reanudar y el cierre al fin del período»
- INT-1 · C5 → `capabase_core/test/integracion-cobro.test.ts` › «C5 · del fin de la prueba al pago manual con factura»
- INT-1 · C6 → `capabase_core/test/integracion-cobro.test.ts` › «C6 · lo que ve y hace cada rol en las rutas de la tanda»
- INT-1 · C7 → `capabase_core/test/integracion-cobro.test.ts` › «C7 · con la cuenta suspendida por impago»
- INT-1 · C8 → `capabase_core/test/integracion-cobro.test.ts` › «C8 · RUTAS final y rutas de máquina»; su comando aparte
  `pnpm --filter @capabase/core exec vitest run integracion-cuentas integracion-consola aislamiento` → 3 archivos, 39 pasados
- INT-1 · C9 → `capabase_core/test/integracion-cobro.test.ts` › «C9 · perfil incompleto y plan sin precio con Mercado Pago configurado»
- INT-1 · C10 → `capabase_core/test/integracion-cobro.test.ts` › «C10 · un solo lugar para cada pieza compartida»
- INT-1 · C11 → `capabase_core/test/integracion-bienvenida.test.ts` › «C11 · la muestra no cuenta como trabajo generado y el recordatorio lleva a la bienvenida»
- INT-1 · C12 → `capabase_core/test/integracion-bienvenida.test.ts` › «C12 · el fin de la prueba por las tareas suspende y avisa una sola vez»
- INT-1 · C13 → `capabase_core/test/integracion-bienvenida.test.ts` › «C13 · al arrancar se cierra la prueba vencida una sola vez»
- INT-1 · C14 → `capabase_core/test/integracion-bienvenida.test.ts` › «C14 · la limpieza borra la invitación anulada y el paso equipo sigue hecho»
- INT-1 · C15 → sus tres comandos, medidos en este turno:
  - `pnpm --filter @capabase/core test` → código 0 · 46 archivos, 681 pasados (los 46 `test/*.test.ts` incluyen
    `integracion-cobro`, `integracion-bienvenida`, `integracion-cuentas`, `integracion-consola` y `aislamiento`; ningún «failed»)
  - `pnpm --filter capausuario_nicho_juridico test` → código 0 · 3 archivos, 4 pasados
  - `pnpm typecheck` → código 0 (capabase_core, capausuario_nicho_generico, capausuario_nicho_juridico)

Además: `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/22/01-spec.md` → 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- Ninguno en el código. El desvío de los tests (las cookies se renuevan con `POST auth/login` cuando el reloj simulado pasa
  los 14 días de sesión) es del probador y está reportado en `02-pruebas.md`; lo revisé y es coherente con la duración real de
  la sesión, no oculta un fallo de cableado.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- Ninguna.
