# Pruebas · tarea 22 · bloque 6/6 · integración (INT-1)

Estado: LISTA (sin rojo: ver «Observación»)

## Cn → test → falla con
Todos los casos viven en `capabase_core/test/` (skill `reglas-proyecto`, gana sobre los tests co-ubicados de `spec-factory`; la spec ya lo dice en §4).

| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/integracion-cobro.test.ts` | C1 · contratar con Mercado Pago lleva al pago y la vuelta regresa a la app sin activar | no falla: pasa (el cableado ya existe) |
| C2 | `capabase_core/test/integracion-cobro.test.ts` | C2 · el pago llega por notificación, por la tarea y por la consola y se aplica una vez | no falla: pasa |
| C3 | `capabase_core/test/integracion-cobro.test.ts` | C3 · cambio de plan, mora por tareas, suspensión por impago y reactivación | no falla: pasa |
| C4 | `capabase_core/test/integracion-cobro.test.ts` | C4 · cancelar, reanudar y el cierre al fin del período | no falla: pasa |
| C5 | `capabase_core/test/integracion-cobro.test.ts` | C5 · del fin de la prueba al pago manual con factura | no falla: pasa |
| C6 | `capabase_core/test/integracion-cobro.test.ts` | C6 · lo que ve y hace cada rol en las rutas de la tanda | no falla: pasa |
| C7 | `capabase_core/test/integracion-cobro.test.ts` | C7 · con la cuenta suspendida por impago | no falla: pasa |
| C8 | `capabase_core/test/integracion-cobro.test.ts` | C8 · RUTAS final y rutas de máquina | no falla: pasa |
| C9 | `capabase_core/test/integracion-cobro.test.ts` | C9 · perfil incompleto y plan sin precio con Mercado Pago configurado | no falla: pasa |
| C10 | `capabase_core/test/integracion-cobro.test.ts` | C10 · un solo lugar para cada pieza compartida | no falla: pasa |
| C11 | `capabase_core/test/integracion-bienvenida.test.ts` | C11 · la muestra no cuenta como trabajo generado y el recordatorio lleva a la bienvenida | no falla: pasa |
| C12 | `capabase_core/test/integracion-bienvenida.test.ts` | C12 · el fin de la prueba por las tareas suspende y avisa una sola vez | no falla: pasa |
| C13 | `capabase_core/test/integracion-bienvenida.test.ts` | C13 · al arrancar se cierra la prueba vencida una sola vez | no falla: pasa |
| C14 | `capabase_core/test/integracion-bienvenida.test.ts` | C14 · la limpieza borra la invitación anulada y el paso equipo sigue hecho | no falla: pasa |

## Observación (por qué no hay rojo)
INT-1 no agrega comportamiento: prueba juntas piezas que los bloques 1 a 5 ya construyeron y cerraron. Los 14 casos pasan a la primera, así que ninguna pieza estaba sin conectar y las filas condicionales de §4 (`rutas.ts`, `tareas.ts`, `contratar.ts`) no hacen falta: el constructor no debe tocarlas. Esto es lo esperado de una spec de integración (ningún Cn pide código nuevo), no un mock mal armado: los casos hacen las llamadas reales por `createHandlers(app)` y miden estados, avisos, registros de `eventos_cobro`, llamadas al `fetch` simulado y correos del doble.

Desvío respecto de la letra de la spec (reportado): las cookies A1, B1, L1 y la de Dora se obtienen con `POST auth/login` (mismo correo y clave) cuando el reloj simulado avanzó más de 5 días, porque una sesión dura 14 días y C3, C5 a C7 y C12 usan el reloj semanas y hasta 46 días después del registro. Con la cookie del registro esos pasos responderían 401.

## Comandos y resumen
- `pnpm --filter @capabase/core exec vitest run integracion-cobro integracion-bienvenida` → 2 archivos, 14 pasados, 0 fallidos.
- `pnpm --filter @capabase/core exec vitest run aislamiento integracion-consola` (comando de C8) → 2 archivos, 25 pasados, 0 fallidos, código 0.
- `pnpm typecheck` → sin errores (capabase_core, capausuario_nicho_generico, capausuario_nicho_juridico).

## Cn sin test de vitest
- **C15** (suite completa del núcleo, la del jurídico y `pnpm typecheck`): se mide con sus tres comandos, no con un caso. El typecheck ya salió en verde con estos archivos; `pnpm --filter @capabase/core test` y `pnpm --filter capausuario_nicho_juridico test` los corre el gate.
- La parte del comando de C8 va aparte del caso (una prueba no se lanza a sí misma), arriba su resultado.

## Candado
Archivos de test que creé (el constructor no puede editarlos):
- `capabase_core/test/integracion-cobro.test.ts`
- `capabase_core/test/integracion-bienvenida.test.ts`
