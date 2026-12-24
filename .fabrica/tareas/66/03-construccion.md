# Construcción · tarea 66 · bloque 4/7 (RF-72) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `capabase_core/src/types.ts` | M | `Pack.plazos` y `PackInfo.plazos` (`PackPlazos` = `{ tipos: PlazoTipo[], enlace }`), `PlazoOperacion`, `Job.plazos`, `VencimientoProximo`, `OrgSettings.diasAvisoVencimiento`, `DIAS_AVISO_VENCIMIENTO_OMISION` (`[7, 1]`), `diasAvisoVencimiento(settings)` y `normalizarDiasAviso(v)` (de 1 a 4 enteros distintos entre 1 y 90, de mayor a menor; la usan el servidor y la pantalla) |
| `capabase_core/src/plazos/plazos.ts` | A | reglas puras: `vistaPlazos` (tipos del pack en orden + agregadas), `aplicarPlazos` (valida y reemplaza la lista; la agregada conserva su `id` si llega con él o, sin él, si había una con el mismo nombre: C3 literal), `cambiosPlazos` (líneas «Nombre: antes → después»), `proximosPlazos` (0 a 14 días), `diaDeAviso` (menor `d` con faltan ≤ `d` y faltan ≥ 1), `esFechaValida`, `diasEntre`, `PLAZOS_NO_VALIDOS` |
| `capabase_core/src/tareas/vencimientos.ts` | A | `tareaVencimientos`: por empresa, trabajos no archivados, cada fecha con `diaDeAviso`; destinatario `responsibleUserId(job)` (RF-67); persona fuera de la empresa → `console.error` con el id del trabajo, sin correo ni nombre; período de la clave `<jobId>:<plazoId>:<fecha>:<d>`; colecciones por `paraEmpresa` (aislamiento C10) |
| `capabase_core/src/tareas/tareas.ts` | M | `vencimientos` (diaria) después de `respaldo` en `TAREAS` y en `NombreTarea` |
| `capabase_core/src/engine/capabase.ts` | M | cuerpo de la tarea conectado; `jobPlazos`, `saveJobPlazos` (cuenta activa y rol editor antes de buscar, 404 «Ruta no encontrada» sin `pack.plazos`, 400 sin escribir, sin cambios no escribe, «plazos editados» con `patchJob`), `proximosVencimientos`; `updateSettings` valida `diasAvisoVencimiento` (400 «Días de aviso no válidos»), lo guarda normalizado y compara arreglos por su texto (repetir no suma línea); etiqueta «días de aviso de vencimientos»; `plazos` en `packInfo()` solo si el pack lo declara |
| `capabase_core/src/api/handler.ts` | M | `GET jobs/:id/plazos`, `PUT jobs/:id/plazos`, `GET plazos/proximos` |
| `capabase_core/src/api/rutas.ts` | M | sus 3 filas `emp` (con sesión) |
| `capabase_core/src/client.ts` | M | `api.jobPlazos`, `api.saveJobPlazos(id, lista)`, `api.proximosVencimientos`; exporta `DIAS_AVISO_VENCIMIENTO_OMISION`, `diasAvisoVencimiento`, `normalizarDiasAviso`; tipos por `client-types` |
| `capabase_core/src/index.ts` | M | exporta las mismas tres (la prueba C7 importa `diasAvisoVencimiento` de `src/index`; 02-pruebas lo avisa). CE1 no lo marca: la ruta está en la §4 de otra spec de la tanda |
| `capabase_core/src/avisos/textos.ts` | M | `vencimiento_proximo`: asunto «Una fecha de vencimiento se acerca», cuerpo «La fecha «{plazo}» de «{trabajo}» vence el {fecha}, en {dias} días. Revisa los próximos vencimientos en {enlace}.» (`armarTexto` ya pone «1 día») |
| `capabase_core/src/avisos/catalogo.ts` | M | `vencimiento_proximo`: `usuario`, app y correo, apagable |
| `capa_estructura_sass/src/marco/plazos-operacion.tsx` | A | `PlazosOperacion({ jobId, puedeEditar })`: carga, `ListaError` con «Reintentar», formulario con un campo fecha por tipo, «Agregar fecha» / «Quitar», «Guardar plazos» → «Guardando…», `toast.success("Plazos guardados")`, error junto al formulario; sin permiso, `dl` con la fecha larga o «______» |
| `capa_estructura_sass/src/marco/proximos-vencimientos.tsx` | A | `ProximosVencimientos({ hrefOperacion })`: tarjetas enlazadas («Vence hoy», «Vence el … · en N día(s)»), vacía y error con título y «Reintentar» (sin el texto de vacía) |
| `capa_estructura_sass/src/marco/index.ts` | M | exporta los dos contenedores |
| `capa_estructura_sass/src/componentes/configuracion/seccion-empresa.tsx` | M | bloque «Avisos de vencimiento» (`diasAviso`, `onGuardarDiasAviso`): campo «Días de aviso», ayuda, error de formato junto al campo, «Guardar» → «Guardando…», «Días de aviso guardados»; valida con `normalizarDiasAviso` del SDK |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx` | M | pasa `diasAvisoVencimiento(sesion.org.settings)` y el guardado solo a un admin con `pack.plazos` |
| `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` | M | rótulo de `vencimiento_proximo` |
| `capausuario_nicho_juridico/lib/pack.ts` | M | `plazos`: «Certificados del Conservador», «Resolución del subsidio», «Personerías», `enlace: "/inicio"` |
| `capausuario_nicho_juridico/app/(app)/inicio/page.tsx` | M | monta `ProximosVencimientos` con `/operaciones/<id>` |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx` | M | monta `PlazosOperacion` con `puedeEditar={canEdit}` en todo estado (debajo de «Tiempo en cada etapa») |

## Criterios → test que lo cubre
- C1–C7, C21 → `capabase_core/test/plazos.test.ts`: verde (8/8).
- C8–C12 → `capabase_core/test/tareas-vencimientos.test.ts`: verde (5/5).
- C5 (tabla de cuenta suspendida, 36) → `capabase_core/test/solo-lectura.test.ts`: verde; `grep -c "plazos" …solo-lectura.test.ts` = 1.
- C11 (Grep) → `grep -c "responsibleUserId" capabase_core/src/tareas/vencimientos.ts` = 3.
- C21 (Grep) → `grep -riE 'Conservador|subsidio|personer|escritura|mutuaria' capabase_core/src/plazos/ capabase_core/src/tareas/vencimientos.ts` → vacío, salida 1.
- C22 → `capabase_core/test/aislamiento.test.ts`: verde (C1, C4–C8 y C10, también la lista blanca de colecciones).
- C13–C16 → `capa_estructura_sass/src/marco/plazos-operacion.test.tsx`: verde (4/4).
- C17–C18 → `capa_estructura_sass/src/marco/proximos-vencimientos.test.tsx`: verde (2/2).
- C19–C20 → `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx`: verde (6/6 con C11–C14 de RF-38).
- C23 → `capausuario_nicho_juridico/lib/pack-plazos.test.ts`: verde; Grep `ProximosVencimientos` en `inicio/page.tsx` = 2 y `PlazosOperacion` en `operaciones/[id]/page.tsx` = 2.
- C24 → `grep -cE 'vencimiento_proximo.*Una fecha de vencimiento se acerca' capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` = 1.
- Listas fijas puestas al día por el probador: `tareas-hora`, `respaldo`, `registro-errores`, `avisos-catalogo`, `avisos-preferencias`, `avisos-textos`: verdes.

Comandos corridos:
- `cd capabase_core && pnpm exec vitest run` (suite completa) → 99 archivos, 1207 pasados, **2 fallidos** (los dos de «Tests que creo mal»).
- `cd capa_estructura_sass && pnpm exec vitest run` → 55 archivos, 299 pasados.
- `cd capausuario_nicho_juridico && pnpm exec vitest run` → 34 archivos, 137 pasados · `capausuario_nicho_generico` → 6 archivos, 14 pasados.
- `pnpm typecheck` → `capabase_core`, `capa_estructura_sass` y `capausuario_nicho_generico` sin errores; `capausuario_nicho_juridico` solo los 4 `TS2307 '@sentry/nextjs'` que ya traía el contenedor (02-pruebas los anota; no son de este bloque).
- `node scripts/fabrica/alcance.mjs verificar 66 --sin-brain` → CE2 OK; **CE1 FALLA** por `capabase_core/test/avisos-textos.test.ts`, `registro-errores.test.ts` y `respaldo.test.ts`, tests del candado que el probador-rojo cambió fuera de la §4 (lo avisa en 02-pruebas «Fuera de §4»). Ningún archivo mío queda fuera de la §4 de la tanda.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → sale 0 (sin plantillas).

## Pendientes del aprobador
- No aplica (vuelta 1).

## Desvíos
- `capabase_core/src/index.ts` no está en la §4 de RF-72 pero la prueba C7 importa de ahí (02-pruebas lo pide). CE1 no lo marca porque otra spec de la tanda lo nombra.
- `PUT jobs/:id/plazos` con un pack sin `plazos` responde 404 «Ruta no encontrada» después de la cuenta activa y el rol (así la cuenta suspendida sigue en 402 y el rol en 403): la spec dice «sin esa declaración nada de RF-72 aparece» y no fija el código. El `GET` responde `{ plazos: [] }` (C1).
- Supuestos del cuerpo del `PUT` que la spec no fija (el más simple): reemplaza la lista entera (un tipo omitido queda sin fecha); una agregada exige nombre **y** fecha válida (sin fecha → el 400 de C4, cuyo texto ya dice «fecha no válida»); un tipo repetido en el mismo cuerpo es 400. Un cambio de nombre de una agregada deja «Nombre anterior → nuevo: antes → después» en la historia.
- Textos de las pantallas comunes con «operación» (C13, C19): son literales de la spec aprobados por `smorales-ia` (Respuesta RF-72 · P1) y los fijan las pruebas. La skill `stack-app` pide no usar términos de un rubro en lo común (ADR-045, `jobNoun`); «operación» no está en la lista de C21, pero lo anoto por si el aprobador quiere `jobNoun`.

## Notas fuera de alcance (FA-128)
- El rótulo de `vencimiento_proximo` en `etiquetas-avisos.ts` repite el asunto del núcleo, como los demás rótulos de esa tabla (C24 lo pide ahí). Si se quiere una sola fuente, el núcleo podría exportar los asuntos por el SDK.
- La tarea revisa todas las operaciones de todas las empresas cada día; con muchas operaciones convendría un índice por fecha. Hoy no hace falta.

## Tests que creo mal (no los toqué: decide el aprobador)
- `capabase_core/test/tareas.test.ts` › «C3 · la primera corrida corre todo y deja el candado» (líneas 208-210): la lista de ids de `tareas_corridas` está escrita a mano y no trae `vencimientos:2026-11-20`; falla con `expected [ 'avisos:2026-11-20T12', …(9) ] to deeply equal [ …(8) ]`. El probador sumó `vencimientos` a `LISTA` (línea 44) y al caso de arranque (línea 401), pero no a este. Propongo sumar `"vencimientos:2026-11-20"` a esa lista o, mejor (RO-99), armarla desde `LISTA` con `claveCandado`.
- `capabase_core/test/integracion-cuentas.test.ts` › «C7 · catálogo, textos y preferencias dicen lo mismo» (línea 435): la lista de apagables del catálogo está escrita a mano sin `vencimiento_proximo`; falla con `+ "vencimiento_proximo"`. El probador cambió la línea 452 del mismo caso (las preferencias), no la 435. Propongo sumar `"vencimiento_proximo"` a la lista ordenada de la línea 435. C12 de la spec exige `apagable: true`, así que el código no puede cambiar.
