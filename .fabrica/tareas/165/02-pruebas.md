# Pruebas · tarea 165 · vuelta 0

Rutas relativas a `capabase_core/`.

| Cn | Archivo de test | Nombre del caso | Falla con (antes del cambio) |
|---|---|---|---|
| C2 | `test/cobro-mercadopago.test.ts` | `#165 · C2 · la tabla manda cancelled con dos eles` | `expected 'canceled' to be 'cancelled'` |
| C3 | `test/cobro-mercadopago.test.ts` | `#165 · C3 · anular manda status cancelled` | el único `PUT` trae `{ status: "canceled" }` |
| C4 | `test/cobro-mercadopago.test.ts` | `#165 · C4 · cerrarCancelacion manda status cancelled` | el `PUT` de cierre trae `{ status: "canceled" }` |
| C7 | `test/cobro-mercadopago.test.ts` | `#165 · C7 · anular rechazado por la API dice solo el status` | pasa ya (no regresión, ver abajo) |
| C8 | `test/integracion-cobro-seguro.test.ts` | `#165 · C8 · el doble rechaza un status que la API no admite` | pasa ya: prueba el doble, que se cambió en esta etapa |

## Casos existentes actualizados (C10; rojos hoy)
- `cobro-mercadopago.test.ts`: «#63 RF-21 · C4, C6, C7, C8, C9», «#65 RF-21 · C1, C4», «RF-24 · C2», «#65 INT-1 · C6»
  (`expected { status: 'canceled' } to deeply equal { status: 'cancelled' }` o su forma en lista).
- `cobro-cambios.test.ts`: «C16» y «RF-24 · C9».
- `cobro-baja-viva.test.ts` «C22», `cobro-contratar-viva.test.ts` «C1», `cobro-suscripcion-viva.test.ts` «C8».
- `integracion-cobro.test.ts` «C4»: la secuencia de estados termina en `canceled`.
- `integracion-cobro-seguro.test.ts` «C1» a «C13» del describe `#63 INT-1`: `expected 502 to be 200`. El doble ya
  responde 400 a `canceled`, igual que la API, así que la anulación falla y el motor responde 502.

## Comando y resumen
Desde `capabase_core/`:

```
pnpm exec vitest run test/cobro-mercadopago.test.ts test/cobro-cambios.test.ts test/cobro-baja-viva.test.ts test/cobro-contratar-viva.test.ts test/cobro-suscripcion-viva.test.ts test/integracion-cobro.test.ts test/integracion-cobro-seguro.test.ts
```

Resultado: 7 archivos fallidos · 31 casos fallidos · 117 pasados (148). Todos los fallos son `AssertionError` por el
valor con una ele (directo, o como 502 porque el doble lo rechaza).

`pnpm typecheck` (raíz): sin errores.

## Cn sin caso de vitest
La spec los verifica con comandos. Medidos hoy sobre `dev`, desde la raíz:

| Cn | Comando (`F=capabase_core/src/cobro/mercadopago.ts`) | Hoy | Esperado |
|---|---|---|---|
| C1 | `grep -c 'POR_CONFIRMAR_MP.estadoAnulacion' $F` · `grep -n 'status: "cancel' $F` | `1` · línea 300 | `2` · nada |
| C5 | `grep -n -B6 'estadoAnulacion: "cancelled"' $F` | sin salida | comentario con la URL oficial |
| C6 | `grep -rn '"canceled"' capabase_core/src/cobro/` · `grep -nE '"cancell?ed"' $F` | líneas 80 y 300 · 3 líneas | nada · 2 líneas |
| C9 | `grep -rn '"canceled"' capabase_core/test/` | cumple ya: `cuota: "canceled"` y el caso «#165 · C8» | igual |
| C8 (comando) | `grep -n '"canceled" ?' capabase_core/test/integracion-cobro-seguro.test.ts` | cumple ya: sin salida | sin salida |
| C10 | `pnpm --filter @capabase/core test` | rojo (los casos de arriba) | código 0 |

No se corrió la suite completa del paquete: solo los 7 archivos tocados.

## Notas
- C7 pasa antes del cambio: el mensaje «Mercado Pago respondió 400» ya lo da `llamar`. Queda como prueba del camino de error.

## Candado
El constructor no puede editar estos archivos:
- `capabase_core/test/cobro-mercadopago.test.ts`
- `capabase_core/test/cobro-cambios.test.ts`
- `capabase_core/test/cobro-baja-viva.test.ts`
- `capabase_core/test/cobro-contratar-viva.test.ts`
- `capabase_core/test/cobro-suscripcion-viva.test.ts`
- `capabase_core/test/integracion-cobro.test.ts`
- `capabase_core/test/integracion-cobro-seguro.test.ts`
