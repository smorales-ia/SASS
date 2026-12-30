# Pruebas en rojo · tarea 91

Vuelta 0. Sin código de la app tocado.

## Cn → test

| Cn | Archivo de test | Nombre del caso | Falla con (hoy) |
|---|---|---|---|
| C1 | `capabase_core/test/cobro-pagos-perdidos.test.ts` | C1 · cobros recupera el pago de una cuenta suspendida por fin de prueba | `expected "vi.fn()" to be called 1 times, but got 0 times` |
| C2 | ídem | C2 · cobros recupera el pago de una cuenta suspendida por cancelación | `expected 'suspendida' to be 'activa'` |
| C3 | ídem | C3 · sin intento pendiente u otra suspensión no se sincroniza | pasa hoy (guardia) |
| C4 | `capabase_core/test/tareas-hora.test.ts` e `integracion-cierre5.test.ts` | C8 · POST plataforma/tareas… / C23 · rutas, tareas y avisos… (además `respaldo.test.ts` C1 y `carpeta-volver-a-guardar.test.ts` C17) | `['purga','prueba','cobros',…] to deeply equal ['purga','cobros','prueba',…]` |
| C5 | `cobro-pagos-perdidos.test.ts` | C5 · quien paga el último día de prueba no pasa por suspendida | `expected 2 to be less than 1` |
| C6 | ídem | C6 · el registro de un evento aplicado queda terminado | `to match object { terminado: true }` |
| C7 | ídem | C7 · un evento cortado se termina con el reintento sin duplicar | `to match object { terminado: false }` |
| C8 | ídem | C8 · la sincronización termina un evento cortado | `to match object { terminado: false }` |
| C9 | ídem | C9 · un registro guardado antes cuenta como terminado | pasa hoy (guardia) |
| C10 | ídem | C10 · el rechazo de otra suscripción no deja en mora | `to match object { terminado: true }` (después comprueba que la suscripción no cambie) |
| C11 | ídem | C11 · el rechazo de la suscripción pagada o sin suscripción sigue la regla de hoy | pasa hoy (guardia) |
| C12 | ídem | C12 · la devolución de la suscripción pagada marca el cobro y abre la mora | el cobro sigue `pagado`, se espera `devuelto` |
| C13 | ídem | C13 · la devolución de otra suscripción marca el cobro y no cambia la cuenta | el cobro sigue `pagado`, se espera `devuelto` |
| C14 | `capabase_core/test/cobro-mercadopago-paginas.test.ts` | C14 · el rechazo y la devolución dicen su suscripción | falta `suscripcionExterna` |
| C15 | `capabase_core/test/cobro-flow.test.ts` | #91 · C15 · el rechazo, la devolución y el vencido dicen su suscripción | falta `suscripcionExterna` |
| C15 | `capabase_core/test/cobro-lemonsqueezy.test.ts` | #91 · C15 · el rechazo y la devolución dicen su suscripción | falta `suscripcionExterna` |
| C16 | `cobro-mercadopago-paginas.test.ts` | C16 · sincronizar recorre todas las páginas | `to have a length of 3 but got 1` |
| C17 | ídem | C17 · la paginación se corta en 50 páginas y lo avisa en el log | `to have a length of 50 but got 1` |
| C18 | `cobro-pagos-perdidos.test.ts` | C18 · el pago de una empresa inexistente avisa a los operadores | `correo sano: … to match object { terminado: true }` |
| C19 | `capa_estructura_sass/src/plataforma/cobro-devuelto.test.tsx` | C19 · el historial del cliente muestra Devuelto | el texto no contiene «Devuelto» |
| C20 | ídem | C20 · la consola muestra Devuelto | la fila dice `devuelto`, se espera «Devuelto» |

Pruebas viejas que cambian solo en lo que dice §4 (RO-99): el orden de `TAREAS` en 4 archivos y `suscripcionExterna`
en `cobro-mercadopago.test.ts` y `cobro-mercadopago-cierre.test.ts` (fallan hoy por eso).

## Comandos y resumen

En `capabase_core/`:

```
pnpm exec vitest run test/cobro-pagos-perdidos.test.ts test/cobro-mercadopago-paginas.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/tareas-hora.test.ts test/carpeta-volver-a-guardar.test.ts test/integracion-cierre5.test.ts test/respaldo.test.ts test/cobro-mercadopago.test.ts test/cobro-mercadopago-cierre.test.ts
```

10 archivos fallidos · 21 casos fallidos, 150 pasados (171).

En `capa_estructura_sass/`: `pnpm exec vitest run src/plataforma/cobro-devuelto.test.tsx` → 2 fallidos, 0 pasados.

`pnpm typecheck` (raíz): `capabase_core`, `capa_estructura_sass` y el nicho genérico en verde.
`capausuario_nicho_juridico` falla con `TS2307: Cannot find module '@sentry/nextjs'` en 4 archivos de la app que esta
etapa no toca (parece dependencia no instalada en este contenedor; no se comprobó contra `dev`).

## Vuelta 2 (pendientes del aprobador)

Ya con el código de la vuelta 1 (`99973a7`): los dos cambios corrigen las pruebas, no piden conducta nueva. La tabla de
arriba sigue valiendo como registro del rojo de la vuelta 0.

| Cn | Archivo | Cambio | Antes → ahora |
|---|---|---|---|
| C5 | `capabase_core/test/cobro-pagos-perdidos.test.ts` | libera los candados `cobros:2026-12-15` y `prueba:2026-12-15` antes de `correr` (el arranque los deja); aserciones sin cambio | rojo por la prueba (todo `saltada`) → pasa |
| C4 · C21 | `capabase_core/test/tareas.test.ts` | `LISTA` con `cobros` antes que `prueba` (RO-99; fila agregada a §4) | 5 casos en rojo según `03-construccion.md` → pasa |

Comandos:
- En `capabase_core/`, `pnpm exec vitest run` con los 9 archivos de arriba más `cobro-mercadopago-cierre.test.ts` y
  `tareas.test.ts` (11 en total): 11 pasados · 195 casos pasados, 0 fallidos.
- En `capa_estructura_sass/`, `pnpm exec vitest run src/plataforma/cobro-devuelto.test.tsx`: 2 pasados.
- `pnpm typecheck` (raíz): los 4 paquetes en verde.
- `node scripts/fabrica/alcance.mjs verificar 91`: CUMPLE (CE1–CE3).

## Vuelta 3 (pendiente del aprobador)

Un caso nuevo en rojo; los demás sin cambio. Cubre el último párrafo de §5 de la spec (un efecto que falla deja el
registro en `terminado: false` y `aplicar` rechaza) sin frenar al resto del lote.

| Cn | Archivo de test | Nombre del caso | Falla con (hoy) |
|---|---|---|---|
| C7 (§5) | `capabase_core/test/cobro-pagos-perdidos.test.ts` | C7 · un efecto que siempre falla no frena a los demás eventos del lote | `expected undefined to match object { terminado: true }` (registro `ensayo:pago-91`: el bucle corta en `pago-90`) |

- En `capabase_core/`, `pnpm exec vitest run test/cobro-pagos-perdidos.test.ts`: 13 pasados, 1 fallido (14).
- `pnpm typecheck` (raíz): los 4 paquetes en verde.

## Cn sin test

- **C21**: es correr los cuatro comandos de la spec y mirar su código de salida (y los dos `git diff` para el auditor);
  no es un caso de vitest.

## Notas para el constructor

- En `cobro-pagos-perdidos.test.ts` la empresa B queda en `prueba` sin plan próximo, para que C1 pueda exigir una sola
  llamada a `sincronizar`.
- C7 espía `app.suscripciones.pagoConfirmado` en la instancia: `aplicar` debe seguir llamando a ese método.
- C20 suma un cobro manual pagado como gemelo de presencia de los botones.

## Candado

- `capabase_core/test/cobro-pagos-perdidos.test.ts` (nuevo)
- `capabase_core/test/cobro-mercadopago-paginas.test.ts` (nuevo)
- `capa_estructura_sass/src/plataforma/cobro-devuelto.test.tsx` (nuevo)
- `capabase_core/test/cobro-flow.test.ts`
- `capabase_core/test/cobro-lemonsqueezy.test.ts`
- `capabase_core/test/tareas-hora.test.ts`
- `capabase_core/test/carpeta-volver-a-guardar.test.ts`
- `capabase_core/test/integracion-cierre5.test.ts`
- `capabase_core/test/respaldo.test.ts`
- `capabase_core/test/cobro-mercadopago.test.ts`
- `capabase_core/test/cobro-mercadopago-cierre.test.ts`
- `capabase_core/test/tareas.test.ts` (vuelta 2)
