# Construcción · tarea 91 · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | Los 3 pendientes de la vuelta 1 eran de pruebas y del gate, no de código. Las dos pruebas las corrigió el probador-rojo en `1bda5aa` (C5 libera los candados del arranque; `tareas.test.ts` con `LISTA` en el orden nuevo, ya en §4). El código de la vuelta 1 (`99973a7`) queda sin cambios. |

Lo que cambió la vuelta 1 en el código está en `git show 99973a7` (10 archivos de §4: `morosidad.ts`, `aplicar.ts`,
`proveedor.ts`, `mercadopago.ts`, `flow.ts`, `lemonsqueezy.ts`, `tareas.ts`, `types.ts`, `etiquetas.ts`, `insignias.tsx`).

## Criterios → test que lo cubre
Comando: en `capabase_core/`, `pnpm exec vitest run test/cobro-pagos-perdidos.test.ts test/cobro-mercadopago-paginas.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/tareas-hora.test.ts test/carpeta-volver-a-guardar.test.ts test/integracion-cierre5.test.ts test/respaldo.test.ts test/cobro-mercadopago.test.ts test/cobro-mercadopago-cierre.test.ts test/tareas.test.ts` → **11 archivos, 195 pasados, 0 fallidos**. En `capa_estructura_sass/`, `pnpm exec vitest run src/plataforma/cobro-devuelto.test.tsx` → 2 pasados.
- C1, C2, C3 → cobro-pagos-perdidos › «C1», «C2», «C3» (verdes)
- C4 → tareas-hora.test.ts, integracion-cierre5.test.ts, respaldo.test.ts, carpeta-volver-a-guardar.test.ts y tareas.test.ts (verdes)
- C5 → cobro-pagos-perdidos › «C5 · quien paga el último día de prueba…» (verde con la prueba corregida)
- C6 a C13 → cobro-pagos-perdidos › «C6» … «C13» (verdes)
- C14, C16, C17 → cobro-mercadopago-paginas › «C14», «C16», «C17» (verdes)
- C15 → cobro-flow › «#91 · C15…» y cobro-lemonsqueezy › «#91 · C15…» (verdes)
- C18 → cobro-pagos-perdidos › «C18» (verde)
- C19, C20 → cobro-devuelto.test.tsx › «C19», «C20» (verdes)
- C21 → `pnpm --filter @capabase/core test`: **126 archivos, 1507 pasados, 0 fallidos** · `pnpm typecheck` (raíz): los 4 paquetes `Done`, sin errores. El gate completo (lint, jurídico, build) es de la etapa 4.
- CE1–CE3 → `node scripts/fabrica/alcance.mjs verificar 91`: CUMPLE (CE1 OK, 38 archivos en la spec o en la carpeta de la tarea; carril completo). `base-vigente.mjs revisar --spec`: SIN PLANTILLAS, salida 0.

## Pendientes del aprobador (vuelta 1 → 2)
1. **[probador-rojo] C5, `cobro-pagos-perdidos.test.ts:238`** → atendido por el probador-rojo en `1bda5aa` (libera `cobros:2026-12-15` y `prueba:2026-12-15` antes de `correr`, aserciones sin cambio). Verificado: el archivo pasa entero, 0 fallidos.
2. **[probador-rojo] `tareas.test.ts:36-37`, `LISTA` con `cobros` antes que `prueba`** → atendido en `1bda5aa`; §4 de `01-spec.md` ya lleva la fila (línea 122). Verificado: `tareas.test.ts` en verde dentro del comando de arriba y `alcance.mjs verificar 91` CUMPLE.
3. **[gate] repetir el gate y correr los 4 revisores** → no es del constructor: el código queda listo para la etapa 4 (suite del núcleo y typecheck ya en verde aquí).

## Desvíos
- Ninguno. No toqué código ni pruebas en esta vuelta.

## Tests que creo mal
- Ninguno.
