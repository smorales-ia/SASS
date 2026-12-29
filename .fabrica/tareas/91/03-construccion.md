# Construcción · tarea 91 · vuelta 3
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `capabase_core/src/cobro/aplicar.ts` | M | `aplicar` envuelve los efectos de cada evento (y la marca `terminado: true`) en try/catch dentro del bucle: guarda el primer error, deja ese registro en `terminado: false`, sigue con los demás eventos del lote y relanza el error guardado al salir. Los efectos por tipo pasan a un método privado `efectos` (mismo código que estaba en el bucle). Comentario de `aplicar` actualizado. Pendiente 2 del aprobador. |

El resto del código es el de la vuelta 1 (`99973a7`), sin cambios.

## Criterios → test que lo cubre
Comando: en `capabase_core/`, `pnpm exec vitest run test/cobro-pagos-perdidos.test.ts test/cobro-mercadopago-paginas.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/tareas-hora.test.ts test/carpeta-volver-a-guardar.test.ts test/integracion-cierre5.test.ts test/respaldo.test.ts test/cobro-mercadopago.test.ts test/cobro-mercadopago-cierre.test.ts test/tareas.test.ts` → **11 archivos, 196 pasados, 0 fallidos**. En `capa_estructura_sass/`, `pnpm exec vitest run src/plataforma/cobro-devuelto.test.tsx` → 2 pasados.
- C1, C2, C3 → cobro-pagos-perdidos › «C1», «C2», «C3» (verdes)
- C4 → tareas-hora.test.ts, integracion-cierre5.test.ts, respaldo.test.ts, carpeta-volver-a-guardar.test.ts y tareas.test.ts (verdes)
- C5 → cobro-pagos-perdidos › «C5 · quien paga el último día de prueba…» (verde)
- C6 a C13 → cobro-pagos-perdidos › «C6» … «C13» (verdes), más «C7 · un efecto que siempre falla no frena a los demás eventos del lote» (§5 último párrafo; rojo de la vuelta 3 → verde)
- C14, C16, C17 → cobro-mercadopago-paginas › «C14», «C16», «C17» (verdes)
- C15 → cobro-flow › «#91 · C15…» y cobro-lemonsqueezy › «#91 · C15…» (verdes)
- C18 → cobro-pagos-perdidos › «C18» (verde: la respuesta 500/200 de la notificación no cambia)
- C19, C20 → cobro-devuelto.test.tsx › «C19», «C20» (verdes)
- C21 → `pnpm --filter @capabase/core test`: **126 archivos, 1508 pasados, 0 fallidos** · `pnpm typecheck` (raíz): los 4 paquetes `Done`. El gate completo (lint, jurídico, build) es de la etapa 4.
- CE1–CE3 → `node scripts/fabrica/alcance.mjs verificar 91`: CUMPLE (CE1 OK, 50 archivos; carril completo). `base-vigente.mjs revisar --spec`: SIN PLANTILLAS, salida 0.

## Pendientes del aprobador (vuelta 2 → 3)
1. **[probador-rojo] caso nuevo en `cobro-pagos-perdidos.test.ts` (§5 último párrafo)** → lo escribió el probador-rojo en `0273ada` («C7 · un efecto que siempre falla no frena a los demás eventos del lote»). Estaba en rojo sobre el código de la vuelta 2; con el cambio de esta vuelta, verde: las dos llamadas rechazan con «corte de prueba», `ensayo:pago-90` sigue `terminado: false`, `ensayo:pago-91` queda `terminado: true` desde la primera y B tiene 1 solo cobro `pago-91`.
2. **[rev-codigo] `aplicar.ts:84-98`, un evento que falla siempre frena al resto del lote** → atendido como pide el pendiente: try/catch por evento, primer error guardado, ese evento sin marcar terminado, el bucle sigue y se relanza al salir. `aplicar` sigue rechazando, así C7, C8 y la respuesta de la notificación no cambian. Verificado: C6–C9 y C18 en verde y `pnpm --filter @capabase/core test` con 0 fallidos.

## Desvíos
- Ninguno. El `registrar` (lectura e inserción en `eventos_cobro`) queda fuera del try/catch, como pedía el pendiente («los efectos de cada evento»): si el store falla al registrar, el lote se corta igual que antes, porque no hay registro que reaplicar.

## Tests que creo mal
- Ninguno.
