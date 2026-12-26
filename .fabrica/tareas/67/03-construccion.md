# Construcción · tarea 67 · bloque 7/8 (RF-44 Lemon Squeezy) · vuelta 2
Estado: LISTA

## Archivos de la vuelta 2
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/suscripciones.ts | M | `pagoConfirmado`: con `pagado.intento`, el `find` del intento suma `&& !(pagado.intento && i.pagado)`. El cobro de una suscripción vieja de Lemon Squeezy, cuyo intento ya está pagado, queda con `calzo = false`. No devuelve la cuenta a su plan ni pisa `suscripcionExterna`. Se actualizó el comentario de la función. (pendiente 1) |
| capabase_core/src/cobro/aplicar.ts | M | `rechazado` recibe `proveedorId`. El aviso `operador_pago_devuelto` arma el monto con `montoAviso(importe, cobraEnUsd(proveedorId) ? "USD" : "CLP")`. Sin importe sigue `undefined` (sale `______`). No se tocó el evento. (pendiente 2) |
| capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx | M | Prop opcional `internacional` (por defecto `false`). Con ella, el diálogo del perfil incompleto no muestra el párrafo «Necesitamos la razón social, el RUT, el giro…». Quedan el título y «Completa los datos de facturación de tu empresa para contratar.». No hay texto nuevo. (pendiente 3) |
| capa_estructura_sass/src/contenedores/configuracion-plan.tsx | M | Pasa `internacional={perfil.estado.tipo === "listo" && perfil.estado.datos.internacional === true}` al diálogo. (pendiente 3) |
| capa_estructura_sass/src/plataforma/resumen-plataforma.tsx | M | `dosMonedas` devuelve cada monto en un `<span className="whitespace-nowrap">`, con « · » entre ellos. El `textContent` no cambia. `Indicador.valor` pasa a `ReactNode`. En los dos `dd` de montos, `break-all` pasa a `break-words`: en una tarjeta angosta el corte cae en « · ». No hay clases de color. (pendiente 4) |

Los archivos de la vuelta 1 siguen como quedaron. Su detalle está en el commit `d903414`: adaptador `cobro/lemonsqueezy.ts`, `proveedor.ts`, `contratar.ts`, `planes.ts`, `consola.ts`, `facturacion.ts`, `types.ts`, `client.ts`, pantallas de plan, empresa y consola, y `plataforma/controlador.ts`, que está fuera de §4.

## Criterios → test que lo cubre
Sin cambios respecto de la vuelta 1:

| Cn | Test |
|---|---|
| C1–C10 | `capabase_core/test/cobro-lemonsqueezy.test.ts` › «C1» … «C10» y el describe «RF-44 · Lemon Squeezy» |
| C11 | `capabase_core/test/cobro-contrato-moneda.test.ts` › «C11 · la batería exige la moneda del arnés» |
| C12–C20 | `capabase_core/test/cobro-usd.test.ts` › «C12» … «C20». C13 y C14 cubren el calce por intento y por variante de la pendiente 1 |
| C21–C24 | `capa_estructura_sass/src/componentes/plan/precio-usd.test.tsx` |
| C25, C28, C29 | `capa_estructura_sass/src/plataforma/moneda-usd.test.tsx`. C25 lee el `textContent` del indicador («$49.000 · US$ 49.00»), así que cubre la pendiente 4 |
| C26, C27 | `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa-internacional.test.tsx` |
| C30 | `git diff origin/dev...HEAD -- package.json capabase_core/package.json capa_estructura_sass/package.json pnpm-lock.yaml ':(exclude).fabrica'` da salida vacía. Esta vuelta no toca esos archivos |

Verificado en local en esta vuelta:
- `capabase_core`: `pnpm exec vitest run test/cobro-lemonsqueezy.test.ts test/cobro-contrato-moneda.test.ts test/cobro-usd.test.ts test/integracion-cobro-seguro.test.ts test/cobro-morosidad-cierre.test.ts` da 5 archivos y 53 de 53.
- `capa_estructura_sass`: los 3 archivos del candado dan 9 de 9.
- Suites completas: núcleo 121 archivos y 1444 pruebas; paquete 63 y 333; jurídico 42 y 169. Todo en verde.
- `pnpm typecheck` sale 0 en los cuatro paquetes.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/67/01-spec.md` sale 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 1 → 2)
1. **[rev-codigo] suscripciones.ts:192.** Hecho. `grep i.pagado` da la condición nueva en la línea 194. C13 y C14 de `cobro-usd.test.ts` y la suite del núcleo siguen en verde.
   **Para el responsable:** la suscripción vieja sigue viva en Lemon Squeezy, porque la spec excluye `anular` para esta pasarela. Su próximo cobro queda registrado y avisa `operador_pago_sin_plan`, sin mover la cuenta. Para que no se vuelva a cobrar, el operador tiene que cancelarla en Lemon Squeezy.
2. **[rev-codigo] aplicar.ts:87.** Hecho. `grep formatNumber(importe)` no da resultados. Un cobro USD devuelto avisa «US$ 49.00»; uno CLP sigue con `$` y miles. `test/integracion-cobro-seguro.test.ts` y `test/cobro-morosidad-cierre.test.ts` siguen en verde.
3. **[rev-ux · rev-ui · rev-codigo] dialogo-contratar.tsx:130.** Hecho. La prop `internacional` sale del contenedor (`configuracion-plan.tsx`, donde está `<DialogoContratar>`). Sin la prop, el párrafo de hoy no cambia. Los tests `precio-usd.test.tsx` y `pagina-empresa-internacional.test.tsx` y la suite del paquete siguen en verde.
4. **[rev-ui] resumen-plataforma.tsx:35.** Hecho. `grep break-all` en el archivo no da resultados. C25 sigue en verde.

## Desvíos
- **controlador.ts sigue fuera de §4.** Viene de la vuelta 1 y C29 lo exige. Según el descarte del aprobador, la fila la suma el director a §4 antes de la auditoría, junto con `contenedor.tsx` y `tareas-resumen-mensual.test.ts` de bloques anteriores.
- **Sin tests propios para las pendientes 1 y 2.** Un archivo de test nuevo quedaría fuera de §4 (CE1). No hay test que fije el caso «suscripción vieja con intento ya pagado» ni el monto del aviso `operador_pago_devuelto` en USD. Si el aprobador lo pide, va en un archivo propio que se suma a §4.
- Esta vuelta no cambia `CLAUDE.md` ni las reglas.

## Notas fuera de alcance (FA-128)
- La descripción «Los usamos para emitir tus facturas» de la tarjeta de facturación no cambia en el modo internacional (viene de la vuelta 1).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno del candado. Sigue abierto, de la vuelta 1, el filtro `\blegal` de `capa_estructura_sass/src/paquete.test.ts` C19, que choca con el rótulo «Nombre legal». Por eso el rótulo vive en el SDK (`ROTULOS_PERFIL_INTERNACIONAL`). Lo decide el responsable.
