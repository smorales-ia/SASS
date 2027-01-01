# Pruebas en rojo · tarea 123

## Criterio → test
| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | capabase_core/test/cobro-contratar-viva.test.ts | «C1 · desde impago tras un pago manual se anula la suscripción viva antes de crear la nueva» | `expected [ Array(1) ] to deeply equal [ …(3) ]` (solo el `POST /preapproval`; faltan `GET` y `PUT` de `pre-1`) |
| C2 | capabase_core/test/cobro-contratar-viva.test.ts | «C2 · si falla la anulación, 502 sin crear la nueva y el reintento la completa» | `expected 200 to be 502` |
| C3 | capabase_core/test/cobro-contratar-viva.test.ts | «C3 · pasarela desconocida o distinta de la elegida responde 409 sin efectos» | `a: desconocida: expected 200 to be 409` · igual en `b: distinta` y `c: elegida manual` |
| C4 | capabase_core/test/cobro-contratar-viva.test.ts | «C4 · sin suscripción externa no hay anulaciones» | pasa hoy (guarda de lo que no debe cambiar) |
| C5 | capabase_core/test/cobro-contratar-viva.test.ts | «C5 · lo ya cancelado o anulado no se vuelve a anular» | pasa hoy (guarda); su gemelo de presencia es C1 |

## Comando corrido
`pnpm --filter @capabase/core exec vitest run test/cobro-contratar-viva.test.ts` → 2 pasados · 3 fallidos (C1, C2 y C3 fallan por la aserción, no por imports ni typos; C4 y C5 pasan, como se espera de una guarda)

`pnpm typecheck` → `capabase_core` (incluye `test/`) sin errores. Falla `capausuario_nicho_juridico` con `TS2307: Cannot find module '@sentry/nextjs'` en 4 archivos de la app que no son de esta tarea: el paquete está en su `package.json` y en el lockfile, pero no en `node_modules` de esta máquina (instalación vieja). Antes del gate: `pnpm install --frozen-lockfile`.

## Criterios sin test
- C6 · `pnpm --filter @capabase/core exec vitest run test/cobro-contrato.test.ts test/cobro-contrato-moneda.test.ts test/cobro-mercadopago.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/cobro-manual.test.ts test/integracion-cobro-seguro.test.ts test/cobro-suscripcion-viva.test.ts test/cobro-contratar-viva.test.ts` · es correr pruebas que ya existen (no lo corrí: incluye el archivo nuevo, hoy en rojo); lo corren el gate y el auditor.

## Notas para el constructor
- C3 usa `expect.soft`: informa las tres variantes aunque falle la primera.
- El 409 va como literal en la prueba (la constante aún no existe).

## Candado (el constructor no puede editarlos)
- capabase_core/test/cobro-contratar-viva.test.ts
