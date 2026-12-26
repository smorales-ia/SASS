# Construcción · tarea 67 · bloque 7/8 (RF-44 Lemon Squeezy) · vuelta 3
Estado: LISTA

## Archivos de la vuelta 3
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | Las dos pendientes de la vuelta 2 eran del probador-rojo, y él ya las sumó a `capabase_core/test/cobro-usd.test.ts` en el commit `0cfc32e`. Fijan los arreglos que la vuelta 2 hizo en `suscripciones.ts:194` y `aplicar.ts:88`. Esos dos casos pasan con el código actual, así que esta vuelta no cambia código de producción |

Los archivos de las vueltas 1 y 2 quedan como estaban. Su detalle está en los commits `d903414` (vuelta 1) y `826a534` (vuelta 2).

## Criterios → test que lo cubre
| Cn | Test |
|---|---|
| C1–C10 | `capabase_core/test/cobro-lemonsqueezy.test.ts` › «C1» … «C10» y el describe «RF-44 · Lemon Squeezy» |
| C11 | `capabase_core/test/cobro-contrato-moneda.test.ts` › «C11 · la batería exige la moneda del arnés» |
| C12 | `capabase_core/test/cobro-usd.test.ts` › «C12 · cobro en dólares sin IVA» y «C12 · la devolución en dólares avisa en dólares» (nuevo) |
| C13 | `capabase_core/test/cobro-usd.test.ts` › «C13 · el primer pago calza con el intento y su variante» y «C13 · el cobro de una suscripción vieja no vuelve a su plan» (nuevo) |
| C14–C20 | `capabase_core/test/cobro-usd.test.ts` › «C14» … «C20» |
| C21–C24 | `capa_estructura_sass/src/componentes/plan/precio-usd.test.tsx` |
| C25, C28, C29 | `capa_estructura_sass/src/plataforma/moneda-usd.test.tsx` |
| C26, C27 | `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa-internacional.test.tsx` |
| C30 | `git diff origin/dev...HEAD -- package.json capabase_core/package.json capa_estructura_sass/package.json pnpm-lock.yaml ':(exclude).fabrica'` no muestra cambios (0 líneas) |

Verificado en local en esta vuelta:
- En `capabase_core`: `TZ=UTC pnpm exec vitest run test/cobro-lemonsqueezy.test.ts test/cobro-contrato-moneda.test.ts test/cobro-usd.test.ts test/integracion-cobro-seguro.test.ts test/cobro-morosidad-cierre.test.ts` da 5 archivos y 55 pruebas de 55. Son las 53 de la vuelta 2 más los 2 casos nuevos.
- En `capa_estructura_sass`: los 3 archivos del candado dan 9 de 9.
- `pnpm --filter @capabase/core test` da 121 archivos y 1446 pruebas en verde.
- `pnpm typecheck` sale 0 en los cuatro paquetes.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/67/01-spec.md` sale 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 → 3)
1. **[probador-rojo] cobro-usd.test.ts · «C13 · el cobro de una suscripción vieja no vuelve a su plan».** Lo atendió el probador-rojo (commit `0cfc32e`). El caso pasa con la condición `!(pagado.intento && i.pagado)` de `capabase_core/src/plataforma/suscripciones.ts:194`. El constructor no cambia nada.
2. **[probador-rojo] cobro-usd.test.ts · «C12 · la devolución en dólares avisa en dólares».** Lo atendió el probador-rojo (commit `0cfc32e`). El caso pasa con el `montoAviso(..., cobraEnUsd(proveedorId) ? "USD" : "CLP")` de `capabase_core/src/cobro/aplicar.ts:88`. `grep operador_pago_devuelto` en `cobro-usd.test.ts` encuentra el caso. Los casos CLP de `integracion-cobro-seguro.test.ts` y `cobro-morosidad-cierre.test.ts` siguen en verde.

## Desvíos
- **`capa_estructura_sass/src/plataforma/controlador.ts` sigue fuera de §4.** Viene de la vuelta 1 y C29 lo exige. Según el descarte del aprobador, el director suma esa fila a §4 antes de la auditoría.
- Ningún otro desvío. Esta vuelta no toca código.

## Notas fuera de alcance (FA-128)
- En el modo internacional sigue sin cambiar la descripción «Los usamos para emitir tus facturas» de la tarjeta de facturación. Viene de la vuelta 1.
- Para el responsable, igual que en la vuelta 2: la suscripción vieja sigue viva en Lemon Squeezy, porque la spec excluye `anular` en esa pasarela. Su próximo cobro se registra y avisa con `operador_pago_sin_plan`, sin mover la cuenta. El operador tiene que cancelarla en Lemon Squeezy.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno del candado. De la vuelta 1 sigue abierto el filtro `\blegal` de `capa_estructura_sass/src/paquete.test.ts` C19, que choca con el rótulo «Nombre legal». Lo decide el responsable.
