# Pruebas en rojo · tarea 67 · bloque 7/8 (RF-44 Lemon Squeezy)

## Aviso para el director (FA-128): falta un archivo en §4 de la spec
`capa_estructura_sass/src/plataforma/controlador.ts` no está en «Archivos a tocar». `guardarPlan` (línea 190) arma los
campos uno a uno y `BorradorPlan` (línea 34) no tiene variante ni precio en dólares: sin tocarlo, lo que el operador
escribe no llega a `updatePlan` / `createPlan`. El caso C29 lo exige (C17 y C29 no se cumplen de punta a punta sin él).
Hay que agregarlo a §4 antes de construir.

## Cn → test

Núcleo en `capabase_core/test/`; pantallas en `capa_estructura_sass/src/`.

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `cobro-lemonsqueezy.test.ts` | C1 · se elige con sus variables y sin ellas cae a manual | `expected 'manual' to be 'lemonsqueezy'` |
| C2 | `cobro-lemonsqueezy.test.ts` | describe «RF-44 · Lemon Squeezy» (6 `it`) y C2 · la batería en USD trae sus seis casos | `iniciar con un plan con precio debe redirigir a la pasarela` |
| C3 | `cobro-lemonsqueezy.test.ts` | C3 · contratar crea un checkout con la variante y la empresa | `cobroFromEnv no eligió lemonsqueezy` |
| C4 | `cobro-lemonsqueezy.test.ts` | C4 · firma inválida 401 sin consultar | `cobroFromEnv no eligió lemonsqueezy` |
| C5 | `cobro-lemonsqueezy.test.ts` | C5 · un pago se confirma consultando y queda en USD | `cobroFromEnv no eligió lemonsqueezy` |
| C6 | `cobro-lemonsqueezy.test.ts` | C6 · rechazo y devolución | `cobroFromEnv no eligió lemonsqueezy` |
| C7 | `cobro-lemonsqueezy.test.ts` | C7 · cancelada se puede reanudar; expirada se informa | `cobroFromEnv no eligió lemonsqueezy` |
| C8 | `cobro-lemonsqueezy.test.ts` | C8 · cambiar, cancelar y reanudar | `cobroFromEnv no eligió lemonsqueezy` |
| C9 | `cobro-lemonsqueezy.test.ts` | C9 · sincronizar recupera un pago perdido | `cobroFromEnv no eligió lemonsqueezy` |
| C10 | `cobro-lemonsqueezy.test.ts` | C10 · un error dice solo el status | `cobroFromEnv no eligió lemonsqueezy` |
| C11 | `cobro-contrato-moneda.test.ts` | C11 · la batería exige la moneda del arnés | `iniciar debe pedir al proveedor el total con IVA del plan` |
| C12 | `cobro-usd.test.ts` | C12 · cobro en dólares sin IVA | el cobro no sale `moneda: 'USD'` |
| C13 | `cobro-usd.test.ts` | C13 · el primer pago calza con el intento y su variante | `expected 'instrucciones' to be 'redirigir'` |
| C14 | `cobro-usd.test.ts` | C14 · la renovación pasa al plan próximo por su variante | `expected 'estudio' to be 'profesional'` |
| C15 | `cobro-usd.test.ts` | C15 · sin precio o sin variante se cobra a mano | `expected 'instrucciones' to be 'redirigir'` |
| C16 | `cobro-usd.test.ts` | C16 · perfil internacional | el perfil leído no trae `pais` ni `nombreLegal` |
| C17 | `cobro-usd.test.ts` | C17 · el plan guarda variante y precio en dólares | el plan leído no trae `idsProveedor` ni `precioUsd` |
| C18 | `cobro-usd.test.ts` | C18 · el precio en dólares sale solo con Lemon Squeezy | `expected undefined to be '49.00'` |
| C19 | `cobro-usd.test.ts` | C19 · el resumen suma cada moneda aparte | `expected '98000' to be '49000'` |
| C20 | `cobro-usd.test.ts` | C20 · el historial dice la moneda | los ítems no traen `moneda` |
| C21 | `componentes/plan/precio-usd.test.tsx` | C21 · precios en dólares | la tarjeta muestra `$49.000 + IVA` |
| C22 | `componentes/plan/precio-usd.test.tsx` | C22 · Plan y facturación en dólares | `plan actual:` no muestra `US$ 49.00 al mes` |
| C23 | `componentes/plan/precio-usd.test.tsx` | C23 · contratar en dólares | sigue la fila `Neto mensual` |
| C24 | `componentes/plan/precio-usd.test.tsx` | C24 · historial con dos monedas | no hay `US$ 49.00` |
| C25 | `plataforma/moneda-usd.test.tsx` | C25 · consola con dos monedas | indicador `$49.000` sin `· US$ 49.00` |
| C26 | `contenedores/configuracion/pagina-empresa-internacional.test.tsx` | C26 · formulario internacional | sigue el campo `RUT` |
| C27 | `contenedores/configuracion/pagina-empresa-internacional.test.tsx` | C27 · el perfil internacional deja contratar | no sale el resumen («Revisa el resumen antes de continuar.») |
| C28 | `plataforma/moneda-usd.test.tsx` | C28 · detalle con perfil internacional | no hay `País` |
| C29 | `plataforma/moneda-usd.test.tsx` | C29 · la consola edita variante y precio en dólares | no existe el campo «Id de la variante en Lemon Squeezy» |

## Comandos y resumen
- En `capabase_core`: `pnpm exec vitest run test/cobro-lemonsqueezy.test.ts test/cobro-contrato-moneda.test.ts test/cobro-usd.test.ts`
  → 0 pasados, 26 fallidos (3 archivos).
- En `capa_estructura_sass`: `pnpm exec vitest run src/componentes/plan/precio-usd.test.tsx src/contenedores/configuracion/pagina-empresa-internacional.test.tsx src/plataforma/moneda-usd.test.tsx`
  → 0 pasados, 9 fallidos (3 archivos).
- `pnpm exec tsc --noEmit` en los dos paquetes: código 0.

Los simuladores no se probaron contra una implementación desechable: se revisaron a mano.

## Sin test
- **C30** (sin dependencias nuevas): no es de vitest. Verificación: `git diff origin/dev...HEAD -- package.json
  capabase_core/package.json capa_estructura_sass/package.json pnpm-lock.yaml ':(exclude).fabrica'` con salida vacía.

## Lo que los tests fijan y la spec no dice
- C17 edita el plan `basico` (sin valores sembrados) en vez de `estudio`, para ver que los dos datos se guardan.
- C26: el botón sigue siendo «Guardar datos».
- C29: `BorradorPlan` entrega `idsProveedor: { lemonsqueezy }` y `precioUsd`, y `updatePlan` los recibe igual.
- C8: `variant_id` va como número (222).
- El adaptador se arma en los tests con `cobroFromEnv`; el único acceso a `lemonsqueezy.ts` es la lectura de C4
  (`timingSafeEqual`).

## Vuelta 3 · pendientes [probador-rojo] de `06-aprobacion.json`

Dos casos sobre arreglos que el código ya trae: pasan con el código actual (no son un rojo para el constructor) y
fallan si se quita el arreglo que fijan.

| Cn | Archivo de test | Caso | Falla con (sin el arreglo) |
|---|---|---|---|
| C13 | `capabase_core/test/cobro-usd.test.ts` | C13 · el cobro de una suscripción vieja no vuelve a su plan | sin la condición de `suscripciones.ts:194`: recibe `planId: "estudio"`, `suscripcionExterna: "sub_1"` |
| C12 | `capabase_core/test/cobro-usd.test.ts` | C12 · la devolución en dólares avisa en dólares | con `"CLP"` fijo en `aplicar.ts:88`: recibe `monto: "$49"` |

- En `capabase_core`: `TZ=UTC pnpm exec vitest run test/cobro-usd.test.ts` → 11 pasados, 0 fallidos.
- Mutación (plugin de vite en el temporal de la sesión, sin tocar el código, con `--no-fsModuleCache --no-cache`):
  cada una deja 1 fallido (su caso) y 10 pasados.
- `pnpm --filter @capabase/core test` → 1446 pasados (121 archivos). `pnpm typecheck` en la raíz: sin errores.

## Candado
- `capabase_core/test/cobro-lemonsqueezy.test.ts`
- `capabase_core/test/cobro-contrato-moneda.test.ts`
- `capabase_core/test/cobro-usd.test.ts`
- `capa_estructura_sass/src/componentes/plan/precio-usd.test.tsx`
- `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa-internacional.test.tsx`
- `capa_estructura_sass/src/plataforma/moneda-usd.test.tsx`
