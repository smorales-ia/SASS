# Construcción · tarea 67 · bloque 4/8 · RF-80 trabajo nocturno · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/noche/noche.ts | A | `TrabajoNocturno`: `estado` (GET night), `guardar` (PUT night: valida ids, 404 ajeno sin escribir, `pack.missingInputs`, conserva `marcadaPor`/`marcadaEn`), `ordenadas`, `correr` (cuerpo de la tarea: de 22 a 05 procesa por empresa y orden; de 06 a 21 pasa lo marcado antes de las 06 a la cola de día y emite `resumen_noche`). Puros: `momentoNoche` (S1), `marcadaAntesDelDia` (S2), `conMarca` (notice al inicio y tras cada `pagebreak`), `quitarMarcasDeNoche` (S4) |
| capabase_core/src/types.ts | M | Forma fijada: `Org.trabajoNocturno`, `Job.noche`, `Job.nocheResultado`, `Job.vistaPrevia`, `Pack.missingInputs`, `DetalleEmpresa.trabajoNocturno` (opcional en el tipo para no romper fixtures; el núcleo siempre lo envía), `EstadoTrabajoNocturno`, `ListaNocheGuardada`, `ItemNoche`, `EstadoNoche` y `BORRADOR_SIN_REVISAR` |
| capabase_core/src/engine/capabase.ts | M | `process` → `iniciarLectura` (mismo camino; además saca la operación de la lista; con detalle `trabajo nocturno` para el paso de las 06:00). Métodos `night`, `exigirListaNoche`, `saveNight`, `nightNow`, `nightPreview`. `procesarDeNoche` (toma con `patchJob`, `runExtraction` con `soloLeer`, `failJob` y resultado S3). `guardarVistaPrevia` en `jobDir/vista-previa/` (S8). `llenarPlantilla`: el llenado que `generateOne` ya hacía, extraído para que la vista previa use el mismo (S6) sin entrega ni versión. `approve` borra `vistaPrevia` y su archivo. `updateSettings` ignora `trabajoNocturno`. Cuerpo `noche` de la tarea y `quitarMarcasNoche` para la acción |
| capabase_core/src/tareas/tareas.ts | M | `noche` horaria al final de `TAREAS` y en `NombreTarea` |
| capabase_core/src/avisos/catalogo.ts | M | `resumen_noche`: usuario, solo correo, apagable |
| capabase_core/src/avisos/textos.ts | M | Asunto y cuerpo literales de §5 «Textos» |
| capabase_core/src/plataforma/acciones.ts | M | `trabajoNocturno(op, orgId, input)`: motivo (400 igual que suspend) → empresa (404) → cambio → al deshabilitar quita marcas → bitácora de plataforma (`accion: "night-work"`) y de la empresa |
| capabase_core/src/plataforma/consola.ts | M | `trabajoNocturno` en el detalle |
| capabase_core/src/api/rutas.ts | M | `GET night`, `PUT night`, `POST night/now`, `GET jobs/:id/night-preview` (emp) y `POST plataforma/orgs/:id/night-work` (opr, con sesión) |
| capabase_core/src/api/handler.ts | M | Casos nuevos; `PUT night` exige cuenta, rol y habilitado antes de leer el cuerpo con `bodyAcotado` (RO-110, RO-118) |
| capabase_core/src/client.ts | M | `api.night`, `saveNight`, `nightNow`, `nightPreview`, `api.plataforma.nightWork` y reexporta `BORRADOR_SIN_REVISAR` |
| capa_estructura_sass/src/marco/trabajo-nocturno.tsx | A | `ParaLaNoche`, `BotonParaLaNoche`, `ResultadoNoche`; una lectura compartida en vuelo y un evento de ventana para que las piezas montadas a la vez vean la misma lista |
| capa_estructura_sass/src/marco/index.ts | M | Exporta las tres piezas |
| capa_estructura_sass/src/plataforma/detalle-empresa.tsx | M | Ítem del menú «Habilitar/Deshabilitar trabajo nocturno» con `DialogoAccion` (motivo, «Guardando…»), por el SDK; cambia el rótulo tras el éxito |
| capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts | M | Rótulo «Resultado de la noche» |
| capausuario_nicho_juridico/lib/pack.ts | M | `missingInputs` con `insumosExigidos` y `estadoInsumos` de `lib/insumos.ts`, con los tipos de la plantilla como en la pantalla de insumos |
| capausuario_nicho_juridico/components/app/document-preview.tsx | M | Prop `marca` pintada una vez arriba de cada hoja (colores del tema), sin import de valor nuevo |
| capausuario_nicho_juridico/app/(app)/operaciones/page.tsx | M | `ParaLaNoche` bajo el encabezado y `BotonParaLaNoche` en las acciones de cada fila (editor; no en lo que se está leyendo o generando) |
| capausuario_nicho_juridico/app/(app)/inicio/page.tsx | M | `ResultadoNoche` antes de «Próximos vencimientos» |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | `VistaPreviaNoche`: `api.nightPreview` → `DocumentPreview` con `marca={BORRADOR_SIN_REVISAR}`, sin enlaces de descarga; quita los `notice` del núcleo para que la marca salga una vez por hoja; 404 no muestra nada |

## Criterios → test que lo cubre
Comandos: `cd capabase_core && TZ=UTC pnpm exec vitest run test/trabajo-nocturno.test.ts` → **18/18 verde**;
`cd capa_estructura_sass && pnpm exec vitest run src/marco/trabajo-nocturno.test.tsx src/plataforma/ src/contenedores/configuracion/pagina-avisos.test.tsx` → verde;
`cd capausuario_nicho_juridico && pnpm exec vitest run lib/pack-noche.test.ts components/app/document-preview.test.tsx` → 2/2 verde.
- C1 a C17 y C27 → `capabase_core/test/trabajo-nocturno.test.ts` › un caso por Cn (verde)
- C18 → `capausuario_nicho_juridico/lib/pack-noche.test.ts` › «C18 · insumos exigidos que faltan» (verde)
- C19 a C22 → `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` (verde)
- C23 → `capa_estructura_sass/src/plataforma/trabajo-nocturno.test.tsx` (verde)
- C24 → `capausuario_nicho_juridico/components/app/document-preview.test.tsx` (verde)
- C25 → los cuatro comandos: `2`, `3`, `4` y `0` (los tres primeros ≥ 1; el último 0)
- C26 → `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` › «C26 · …» (verde)
- RO-99 y aislamiento: `aislamiento`, `registro-errores`, `respaldo`, `integracion-cierre4`, `tareas-resumen-mensual`, `avisos-preferencias` e `integracion-cuentas` en verde. Siete casos siguen en rojo por el propio test (abajo).

Suites completas: núcleo **1348 verde · 7 rojo** (los 7 de abajo); `capa_estructura_sass` 322/322; jurídico 165/165.
`pnpm typecheck` verde en los 4 paquetes. `pnpm brain:check` sin errores. `base-vigente.mjs revisar` → 0 (sin plantillas).
`alcance.mjs verificar 67` → CE1 marca solo `capabase_core/test/tareas-resumen-mensual.test.ts`, que cambió el probador (ya avisado en `02-pruebas.md`); CE2 y CE3 OK.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- **La corrida nocturna no pasa por la cola de RF-79** (S7 la pide «de a uno por empresa»): la cola solo conoce `leer`/`generar`, y `leer` genera y entrega si la plantilla no exige revisión; `cola/cola.ts` no está en §4. La tarea la corre ella misma, empresa por empresa y en el orden de la lista (de a uno por empresa igual), con la lectura de la cola (`runExtraction` con `soloLeer`) y una toma atómica en el `update`. «Ahora» y el paso de las 06:00 sí van por la cola (`process` / `iniciarLectura`; C7 lo mide con el espía de `cola.encolar`).
- **Quién marcó, después de la noche:** `nocheResultado` tiene forma fijada (C8, C14 y C15 la miden con `toEqual`) y `noche` se borra al procesar, así que el destinatario del resumen sale de la línea `proceso iniciado` que la noche y el paso de las 06:00 escriben con `by` = correo de quien marcó y `detail: "trabajo nocturno"`. Sin colección nueva.
- `PUT night` con un cuerpo sin `jobIds` en lista responde 400 con el canónico «Algo no salió bien. Inténtalo de nuevo.» (no vacía la lista por un cuerpo ilegible).
- `night-work` con `habilitado` distinto de `true` deshabilita (lo conservador), sin texto de error nuevo.
- `iniciarLectura` (el `process` de siempre) saca la operación de la lista «Para la noche»: una leída de día no se vuelve a leer de noche.

## Notas fuera de alcance (FA-128)
- Volver a leer de día una operación que tiene `vistaPrevia` deja la vista previa vieja hasta aprobar o dar de baja; borrarla también ahí sería un cambio fuera del SÍ.
- `capabase_core/README.md` no lista las rutas nuevas (no está en §4).
- En Operaciones, «Ahora» no recarga la lista de operaciones (sus estados cambian al volver a la pantalla).

## Tests que creo mal (no los toqué: decide el aprobador)
Los siete siguen en rojo con la spec cumplida: el probador sumó `noche`/`resumen_noche` a las listas pero no a estas aserciones, que dan por hecho que `avisos` es la única tarea horaria o no conocen el evento nuevo.
- `capabase_core/test/tareas.test.ts:238` (C4) · a las 16:10 espera todo «saltada» salvo `avisos`; `noche` es horaria (la misma `LISTA` del test la declara `horaria`, `:46`) y corre cada hora · propongo filtrar por `frecuencia !== "horaria"` y esperar `cuerpos.noche` una vez.
- `capabase_core/test/tareas.test.ts:350` (C11) · igual: `n === "avisos" ? "corrida" : "saltada"` · propongo `["avisos", "noche"].includes(n)`.
- `capabase_core/test/tareas-hora.test.ts:121` (C5) · `final` mide `DIARIAS.length + 2` (dos horas de `avisos`); con `noche` son 4 registros horarios · propongo `+ 4` o contar solo los `avisos:*`.
- `capabase_core/test/tareas-hora.test.ts:130` (C6) · la lista esperada de ids no trae los `noche:<día>T<HH>` · propongo sumar los de `noche` como los de `avisos`.
- `capabase_core/test/tareas-hora.test.ts:178` (C10) · espera 1 llamada salvo `avisos` · propongo `n === "avisos" || n === "noche" ? 2 : 1`.
- `capabase_core/test/avisos-catalogo.test.ts:81` (C2) · la lista `usuario` no trae `resumen_noche`, que la spec (C16, Respuesta RF-80 · P2) y `trabajo-nocturno.test.ts:554` fijan `destinatarios: "usuario"` · propongo sumarlo a esa lista.
- `capabase_core/test/avisos-textos.test.ts:176` (C2) · `ESPERADO` no trae `resumen_noche` · propongo excluirlo como `carpeta_vigilada` (su texto lo mide literal `trabajo-nocturno.test.ts` › C16) o agregar su `ESPERADO`.
