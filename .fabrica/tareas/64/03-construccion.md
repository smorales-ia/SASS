# Construcción · tarea 64 · bloque 4/7 «operaciones como unidad e IVA» (RF-56, RF-57) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/cobro/iva.ts | A | RF-57: `tasaIva()` (lee `CAPABASE_IVA` en cada llamada; inválida → «19»), `conIva`, `desgloseDeTotal` con `bigint` y redondeo al peso (medio sube); `precioConIva` (para respuestas, `""` sin precio) y `netoEIva` (desglose de un cobro; `{}` si el monto no es canónico) |
| capabase_core/src/types.ts | M | `JobSummary.startedAt?`, `Plan.precioIva?`/`precioTotal?` (solo respuestas), `Cobro.neto?`/`iva?` |
| capabase_core/src/plataforma/planes.ts | M | RF-56: `SEMILLA` de cuatro planes; RF-57: `planesVisibles` agrega IVA y total con `conPrecioTotal` (no escribe en `planes`) |
| capabase_core/src/plataforma/limites.ts | M | RF-56: `unidadCupo(pack)`, marcas `operaciones_borradas` (`marcarSiProcesada`, `borrarMarcasDe`, abiertas solo con `paraEmpresa`), `trabajosDelMes` = vivos + marcas del mes, 402 con la unidad |
| capabase_core/src/plataforma/cuenta.ts | M | franja `cuota` con la unidad y «más {unidad}» (S4) |
| capabase_core/src/avisos/textos.ts | M | cuerpo de `cuota_80`/`cuota_100` con `{unidad}` |
| capabase_core/src/tareas/cuota.ts | M | pasa `unidad` al aviso |
| capabase_core/src/engine/capabase.ts | M | `deleteJob` deja la marca antes de borrar si `startedAt`; `deleteOrg` borra marcas; unidad del pack a cuenta, cupo y tarea `cuota`; `summary()` con `startedAt` solo si existe |
| capabase_core/src/plataforma/consola.ts | M | RF-57: `detalle` entrega `plan` con `precioIva`/`precioTotal` |
| capabase_core/src/plataforma/cobros.ts | M | RF-57: el pago manual guarda `neto` e `iva` |
| capabase_core/src/cobro/aplicar.ts | M | RF-57: el cobro de pasarela guarda `neto` e `iva`; `precioDe` = total con IVA del plan |
| capabase_core/src/cobro/contratar.ts | M | RF-57: el intento se anota con el total |
| capabase_core/src/cobro/mercadopago.ts | M | RF-57: `iniciar` y `cambiarPlan` piden el total (`totalJson`); firma de `ProveedorCobro` sin cambios (S4) |
| capabase_core/src/cobro/contrato.test-kit.ts | M | `PeticionCobro.monto?`; «contratar redirige» y «cambiar, cancelar y reanudar…» exigen «el total con IVA» (mismos seis casos) |
| capabase_core/test/aislamiento/casos-cambios-plan.ts · casos-contratar.ts | M | `inicial` → `estudio` (pendiente 1 de 02-pruebas) |
| capa_estructura_sass/src/componentes/plan/uso-del-plan.tsx | M | prop `jobNounPlural` (por omisión «trabajos»): barra y aviso de límite |
| capa_estructura_sass/src/componentes/plan/selector-de-planes.tsx | M | unidad en la tarjeta; «+ IVA» entre precio y «al mes» |
| capa_estructura_sass/src/componentes/plan/plan-actual.tsx | M | «+ IVA» entre precio y «al mes» |
| capa_estructura_sass/src/componentes/plan/dialogo-cambiar-plan.tsx | M | unidad; «{precio} + IVA al mes» |
| capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx | M | unidad; filas «Neto mensual», «IVA», «Total mensual» con lo que entrega el servidor (`______` si falta; sin precio, «A convenir») |
| capa_estructura_sass/src/contenedores/configuracion-plan.tsx | M | lee `pack.branding.jobNoun.plural` y lo pasa a uso, selector y diálogos |
| capa_estructura_sass/src/publico/{tarjeta-plan,pagina-precios,precios-conectada}.tsx · cargar-precios.ts | M | la unidad del pack llega a la tarjeta (`jobNounPlural` `undefined` si el pack no la trae, así `precios.test` C2 con `toEqual` sigue igual) |
| capa_estructura_sass/src/plataforma/lista-planes.tsx | M | columna y campo «{Unidad} por mes»; celda y ayuda «$X + IVA»; exporta `precioNeto` |
| capa_estructura_sass/src/plataforma/detalle-empresa.tsx | M | barra «{Unidad} este mes»; «Plan» y opciones con «+ IVA»; `pagoInicial` parte con `plan.precioTotal` (vacío si falta) |
| capa_estructura_sass/src/plataforma/controlador.ts · contenedor.tsx | M | `cargarUnidad()`; la consola la lee una vez (`useUnidad` en `Consola`) y la pasa a detalle y catálogo |
| capa_estructura_sass/01-diseno-construccion.md | M | §15: fila `CAPABASE_IVA` |
| capausuario_nicho_juridico/lib/borrar-operacion.ts | A | `descripcionBorrarOperacion(job)` |
| capausuario_nicho_juridico/app/(app)/operaciones/page.tsx | M | `AlertDialogDescription` usa el ayudante |

## Criterios → test que lo cubre
Corridas: `pnpm --filter @capabase/core exec vitest run` → 918 de 920 (fallan RF-56 · C10 y planes.test C9, ver abajo) ·
`pnpm --filter @capabase/estructura exec vitest run` → 242 de 244 (fallan RF-56 · C16 y RF-57 · C19, ver abajo) ·
`pnpm --filter ./capausuario_nicho_juridico exec vitest run` 19/19 · genérico 13/13 · `pnpm typecheck` sin errores.
- RF-56 · C1–C9, C11, C18 → `capabase_core/test/operaciones.test.ts` (verdes)
- RF-56 · C10 → `operaciones.test.ts` › «C10» (rojo por la prueba, ver «Tests que creo mal»). Mismo caso con el motor arrancado el 15-nov: verde (prueba temporal, borrada). La unidad en `cuota_80` también la cubren `tareas.test.ts` y `avisos-textos.test.ts` (verdes)
- RF-56 · C12–C14 → `componentes/plan/operaciones.test.tsx` (verdes) · C15 → `publico/precios-operaciones.test.tsx` (verde)
- RF-56 · C16 → `plataforma/operaciones.test.tsx` › «C16» (rojo por `ResizeObserver`, ver abajo); C17 verde
- RF-56 · C19 → `capausuario_nicho_juridico/lib/borrar-operacion.test.ts` (verde)
- RF-56 · C20 → `grep -c "descripcionBorrarOperacion" …/operaciones/page.tsx` = 2 · `grep -c "Los archivos que ya están en tu carpeta se mantienen" …` = 0
- RF-57 · C1–C3, C5–C11, C22 → `capabase_core/test/iva.test.ts` (verdes)
- RF-57 · C4 → `grep -nE 'Number\(|parseFloat|parseInt|toFixed|Math\.' capabase_core/src/cobro/iva.ts`: salida vacía
- RF-57 · C12 → `cobro-contrato.test.ts` › «RF-57 · C12» · C13 → `cobro-mercadopago.test.ts` › «RF-57 · C13» (verdes)
- RF-57 · C14–C18, C25 → `componentes/plan/precio-iva.test.tsx` (verdes)
- RF-57 · C19 → `plataforma/precio-iva.test.tsx` › «C19» (rojo por `ResizeObserver`, ver abajo); C20, C23, C24 verdes
- RF-57 · C21 → `grep -c -F 'CAPABASE_IVA' capa_estructura_sass/01-diseno-construccion.md` = 1
- Con un `ResizeObserver` simulado (como `catalogo.test.tsx`), copias temporales de `plataforma/operaciones.test.tsx` y `plataforma/precio-iva.test.tsx` pasan 6/6 (borradas).

## Pendientes del aprobador (vuelta 2 o 3)
- Vuelta 1: no hay.

## Pendientes de 02-pruebas.md
- 1 · `casos-cambios-plan.ts` y `casos-contratar.ts` → `estudio`; `aislamiento.test.ts` verde.
- 2 · `{unidad}` y `jobNounPlural`: así quedaron.
- 3 · `POST jobs` responde 201: sin cambio.
- 5 · Ninguna prueba vieja cae por montos; las únicas rojas son las cuatro de abajo.

## Desvíos
- `util/chile.ts` y `client.ts` no se tocaron (la §4 los deja «solo si hace falta»): el cálculo entero vive en `iva.ts`.
- La mayúscula inicial de la unidad («Operaciones este mes») va en línea en `uso-del-plan.tsx`, `lista-planes.tsx` y
  `detalle-empresa.tsx`: un ayudante común en `lib/formato.ts` estaría fuera de §4 (FA-128; nota para una tarea futura).
- La consola hace una segunda lectura de `api.pack()` (`cargarUnidad`) para no cambiar `cargarProducto`, que fija
  `controlador.test.ts`.
- CE1 de `alcance.mjs verificar 64` falla por pruebas de bloques anteriores ya commiteadas (`bienvenida-secuencia`,
  `invitaciones`, `sesiones`, `solo-lectura`, `verificacion`); este bloque no toca archivos fuera de §4.
- Dos archivos temporales de diagnóstico se armaron con `awk` en la terminal (copias de las pruebas de consola con el
  `ResizeObserver` simulado) y se borraron enseguida; no quedan en la rama. Las demás escrituras van con Write o Edit.

## Tests que creo mal (no los toqué: decide el aprobador)
- `capabase_core/test/operaciones.test.ts` › «C10 · aviso de cuota con la unidad del pack»: arma el motor con el reloj
  ya en 2026-11-16, y `whenReady()` corre las diarias de ese día (`runDailyOnStart`), así que el candado `cuota:2026-11-16`
  queda tomado y `app.tareas.correr(2026-11-16)` devuelve `cuota: saltada` (medido). Propongo arrancar el motor el
  2026-11-15 (`enHora` antes de `armar`) y correr la tarea el 16, como hace `tareas.test.ts`.
- `capabase_core/test/planes.test.ts` › «C9 · si falla la lectura responde el error genérico» (línea 233): sigue en
  `toHaveLength(3)` con la semilla de cuatro planes. Propongo `toHaveLength(4)` (RO-99, la semilla de RF-56 · C1).
- `capa_estructura_sass/src/plataforma/operaciones.test.tsx` › «C16» y `plataforma/precio-iva.test.tsx` › «C19»: abren
  el diálogo de editar plan, cuyo `Switch` de radix usa `ResizeObserver`, que jsdom no trae («ReferenceError:
  ResizeObserver is not defined»). Propongo el mismo simulado de `catalogo.test.tsx:84` en su `beforeAll`.
