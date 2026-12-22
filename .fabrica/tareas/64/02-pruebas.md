# Pruebas en rojo · tarea 64 · bloque 4/7 «operaciones como unidad e IVA» (RF-56, RF-57)

Vuelta 0. Ninguna spec pide `*.check.mjs`. Gana la skill `reglas-proyecto`: las del núcleo van en `capabase_core/test/`.

## Pendientes para el constructor (leer antes de construir)

1. **Dos archivos de §4 que el candado no me dejó tocar** (no son `*.test.ts`):
   `capabase_core/test/aislamiento/casos-cambios-plan.ts` y `casos-contratar.ts`. Cambiar `planId: "inicial"` por
   `planId: "estudio"` (mismos límites, 30 y 3). Hoy `aislamiento.test.ts` está en verde; con la semilla nueva esos casos
   piden un plan que no existe.
2. **Contrato de nombre que fijan las pruebas:** la variable del texto de cuota es `{unidad}`
   (`avisos-textos.test.ts` pasa `V.unidad = "operaciones"`). La prop de las pantallas es `jobNounPlural` (spec §4).
3. **Spec frente al código:** RF-56 · C6 dice que `POST jobs` responde 200; hoy y en `limites.test.ts` responde 201 y
   esta RF no lo cambia. La prueba afirma 201.
4. **Planes en las pruebas viejas (RO-99):** en vez de renombrar ids, cada archivo que dependía de la semilla inserta
   `inicial` (30, 3), `profesional` (150, 10) y `empresa` (1000, 50) antes de crear el motor. Miden lo mismo que antes.
   `integracion-cuentas` C9 usa `estudio`.
5. **Riesgo no medido:** sin implementación no puedo comprobar que las pruebas viejas con montos nuevos queden en verde.
   Si cae una prueba no listada o una de estas por un monto, va como pendiente en `03-construccion.md`.

## RF-56 · Cn → test

| Cn | Archivo · caso | Falla con |
|---|---|---|
| C1 | `capabase_core/test/operaciones.test.ts` · C1 · semilla de cuatro planes por operación | `expected [ …(3) ] to deeply equal [ [ 'independiente', …(4) ], …(3) ]` |
| C2 | idem · C2 · base con planes no cambia | **pasa hoy** (guarda de «no cambia») |
| C3 | idem · C3 · 402 con la unidad del pack | mensaje con «trabajos»: `expected { …(2) } to deeply equal { …(2) }` |
| C4 | idem · C4 · cotejar no suma | **pasa hoy** (la spec: «queda con prueba») |
| C5 | idem · C5 · borrar una procesada no devuelve el cupo | `expected 1 to be 2` |
| C6 | idem · C6 · borrar una sin procesar libera el cupo | **pasa hoy** (guarda; su gemelo 402 sí se mide) |
| C7 | idem · C7 · la marca guarda solo id, empresa y fecha | `expected [] to deeply equal [ { …(3) } ]` |
| C8 | idem · C8 · la marca cuenta solo en su mes | `expected +0 to be 1` (en noviembre) |
| C9 | idem · C9 · la baja borra las marcas | `expected [ { id: 'job_a', …(2) } ] to deeply equal []` |
| C10 | idem · C10 · aviso de cuota con la unidad del pack | `expected [] to deeply equal [ 'app', 'correo' ]` (no existe `independiente`) |
| C11 | idem · C11 · franja de cuota con la unidad del pack | `expected undefined to be 'Usaste 8 de 10 operaciones…'` |
| C12 | `capa_estructura_sass/src/componentes/plan/operaciones.test.tsx` · C12 · uso del plan con la unidad | `to contain 'Operaciones este mes'` |
| C13 | idem · C13 · tarjetas y diálogos con la unidad | `to contain '30 operaciones al mes'` |
| C14 | idem · C14 · el contenedor toma la unidad del pack | `to contain 'Operaciones este mes'` |
| C15 | `capa_estructura_sass/src/publico/precios-operaciones.test.tsx` · C15 · precios con la unidad del pack | `'…30 trabajos…' to contain '30 operaciones al mes'` |
| C16 | `capa_estructura_sass/src/plataforma/operaciones.test.tsx` · C16 · consola con la unidad | `to contain 'Operaciones este mes'` |
| C17 | idem · C17 · la consola toma la unidad del pack | `Unable to find role="columnheader" and name "Operaciones por mes"` |
| C18 | `capabase_core/test/operaciones.test.ts` · C18 · la lista dice qué operación se procesó | `expected undefined to be '2026-12-15T15:00:00.000Z'` |
| C19 | `capausuario_nicho_juridico/lib/borrar-operacion.test.ts` · C19 · el diálogo avisa el cupo solo si… | no existe `./borrar-operacion` (la spec lo crea) |

## RF-57 · Cn → test

| Cn | Archivo · caso | Falla con |
|---|---|---|
| C1 a C3 | `capabase_core/test/iva.test.ts` · C1 · …, C2 · …, C3 · … | `Cannot find module '/src/cobro/iva'` (la spec lo crea) |
| C5 | idem · C5 · GET plans entrega IVA y total sin guardarlos | `expected [ [ 'b', undefined, undefined ], …] to deeply equal [ [ 'b', '9310', '58310' ], …]` |
| C6 | idem · C6 · contratar pide el total a Mercado Pago | `expected 49000 to be 58310` |
| C7 | idem · C7 · cambiar de plan pide el total | el `PUT` lleva el neto |
| C8 | idem · C8 · el cobro guarda neto, IVA y total | el pago de 58310 no calza con el intento neto |
| C9 | idem · C9 · el plan próximo rige al cobrarse su total | `expected 'inicial' to be 'profesional'` |
| C10 | idem · C10 · una suscripción vigente conserva su monto | el cobro no trae `neto` ni `iva` |
| C11 | idem · C11 · el pago manual guarda neto e IVA | `to match object { monto: '58310', neto: '49000', … }` |
| C12 | `capabase_core/test/cobro-contrato.test.ts` · RF-57 · C12 · la batería exige el total con IVA | `r: expected [] to deeply equal [ 'contratar redirige' ]` |
| C13 | `capabase_core/test/cobro-mercadopago.test.ts` · RF-57 · C13 · Mercado Pago pasa la batería con el total | montos pedidos 29900, no 35581 |
| C14 | `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx` · C14 · selector con + IVA | `Unable to find … + IVA` |
| C15 | idem · C15 · plan actual con + IVA | `Unable to find … + IVA` |
| C16 | idem · C16 · cambiar plan con + IVA | `to contain '$49.000 + IVA al mes'` |
| C17, C18 | idem · C17 · contratar muestra neto, IVA y total · C18 · sin IVA ni total, ______ | `Unable to find … Neto mensual` |
| C19 | `capa_estructura_sass/src/plataforma/precio-iva.test.tsx` · C19 · consola: planes con + IVA | `to contain '$49.000 + IVA'` |
| C20 | idem · C20 · consola: detalle de empresa con + IVA | `to contain 'Profesional · $49.000 + IVA al mes'` |
| C22 | `capabase_core/test/iva.test.ts` · C22 · el detalle de la consola entrega el total del plan | `to match object { precioMensual: '49000', … }` |
| C23 | `capa_estructura_sass/src/plataforma/precio-iva.test.tsx` · C23 · el pago manual propone el total con IVA | `expected '49000' to be '58310'` |
| C24 | idem · C24 · el operador cambia el monto propuesto | `expected '49000' to be '58310'` |
| C25 | `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx` · C25 · la tarjeta pública sigue con + IVA | **pasa hoy** (la spec: se fija con prueba) |

## Cn sin test de vitest

| Cn | Verificación | Motivo | Hoy |
|---|---|---|---|
| RF-56 · C20 | `grep -c "descripcionBorrarOperacion" 'capausuario_nicho_juridico/app/(app)/operaciones/page.tsx'` (≥ 2) y `grep -c "Los archivos que ya están en tu carpeta se mantienen" '<mismo>'` (0) | el nicho jurídico no tiene entorno de pantallas | 0 y 1 |
| RF-57 · C4 | `grep -nE 'Number\(\|parseFloat\|parseInt\|toFixed\|Math\.' capabase_core/src/cobro/iva.ts` (vacío) | mide el código | el archivo no existe |
| RF-57 · C21 | `grep -c -F 'CAPABASE_IVA' capa_estructura_sass/01-diseno-construccion.md` (≥ 1) | es un `.md` | 0 |

## Corrida

| Comando | Resultado |
|---|---|
| `pnpm --filter @capabase/core exec vitest run` (toda la suite del núcleo) | 16 archivos fallan y 58 pasan · 60 pruebas fallan, 860 pasan |
| `pnpm --filter @capabase/estructura exec vitest run src/componentes/plan/operaciones.test.tsx src/componentes/plan/precio-iva.test.tsx src/publico/precios-operaciones.test.tsx src/plataforma/operaciones.test.tsx src/plataforma/precio-iva.test.tsx src/plataforma/empresas.test.tsx src/contenedores/configuracion-plan.test.tsx` | 7 archivos fallan · 17 fallan, 30 pasan |
| `pnpm --filter ./capausuario_nicho_juridico exec vitest run lib/borrar-operacion.test.ts` | 1 archivo falla al importar el módulo que falta |
| `pnpm typecheck` y `typecheck` por paquete | solo errores de mis archivos por lo que falta: `../src/cobro/iva`, `./borrar-operacion` y la prop `jobNounPlural`; desaparecen al construir |

## Candado (el constructor no los edita)

Nuevos:
- `capabase_core/test/operaciones.test.ts`
- `capabase_core/test/iva.test.ts`
- `capa_estructura_sass/src/componentes/plan/operaciones.test.tsx`
- `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx`
- `capa_estructura_sass/src/publico/precios-operaciones.test.tsx`
- `capa_estructura_sass/src/plataforma/operaciones.test.tsx`
- `capa_estructura_sass/src/plataforma/precio-iva.test.tsx`
- `capausuario_nicho_juridico/lib/borrar-operacion.test.ts`

Modificados:
- `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`
- `capa_estructura_sass/src/plataforma/empresas.test.tsx`
- `capabase_core/test/avisos-textos.test.ts`
- `capabase_core/test/cobro-cambios.test.ts`
- `capabase_core/test/cobro-contrato.test.ts`
- `capabase_core/test/cobro-manual.test.ts`
- `capabase_core/test/cobro-mercadopago-cierre.test.ts`
- `capabase_core/test/cobro-mercadopago.test.ts`
- `capabase_core/test/cobro-morosidad-cierre.test.ts`
- `capabase_core/test/cobro-morosidad.test.ts`
- `capabase_core/test/cobro-plan-pagado.test.ts`
- `capabase_core/test/cobro-proveedor.test.ts`
- `capabase_core/test/consola-acciones.test.ts`
- `capabase_core/test/consola-catalogo.test.ts`
- `capabase_core/test/consola.test.ts`
- `capabase_core/test/cuenta-cuota.test.ts`
- `capabase_core/test/facturacion.test.ts`
- `capabase_core/test/integracion-cobro-seguro.test.ts`
- `capabase_core/test/integracion-cobro.test.ts`
- `capabase_core/test/integracion-cuentas.test.ts`
- `capabase_core/test/limites.test.ts`
- `capabase_core/test/muestra.test.ts`
- `capabase_core/test/planes-dias-prueba.test.ts`
- `capabase_core/test/planes.test.ts`
- `capabase_core/test/suscripcion.test.ts`
- `capabase_core/test/tareas.test.ts`

## Vuelta 2 · pendientes `[probador-rojo]` de `06-aprobacion.json`

Son arreglos de las pruebas, con la construcción de la vuelta 1 ya puesta: se espera verde, no rojo. Los fallos de la
columna «Fallaba con» son los que anota el aprobador; no los volví a reproducir.

| Cn | Archivo · caso | Fallaba con | Arreglo |
|---|---|---|---|
| RF-56 · C10 | `capabase_core/test/operaciones.test.ts` · C10 | las diarias del arranque tomaban `cuota:2026-11-16`; la corrida salía «saltada», sin avisos | el motor arranca el 15 y el reloj pasa al 16 antes de `correr` |
| RF-10 · C9 | `capabase_core/test/planes.test.ts` · C9 | `toHaveLength(3)` con 4 planes en la semilla | `toHaveLength(4)` |
| RF-56 · C16 | `capa_estructura_sass/src/plataforma/operaciones.test.tsx` | `ResizeObserver is not defined` | simulado en `beforeAll` |
| RF-57 · C19 | `capa_estructura_sass/src/plataforma/precio-iva.test.tsx` | `ResizeObserver is not defined` | simulado en el `beforeAll` existente |

| Comando | Resultado |
|---|---|
| `pnpm --filter @capabase/core exec vitest run test/operaciones.test.ts test/planes.test.ts` | 2 archivos · 23 pasan, 0 fallan |
| `pnpm --filter @capabase/estructura exec vitest run src/plataforma/operaciones.test.tsx src/plataforma/precio-iva.test.tsx` | 2 archivos · 6 pasan, 0 fallan |
| `pnpm typecheck` | los 4 paquetes sin errores |

No corrí las suites completas: el pendiente `[gate]` (cuentas de los cuatro paquetes) queda para el gate. El candado
no cambia: los cuatro archivos ya estaban en la lista.
