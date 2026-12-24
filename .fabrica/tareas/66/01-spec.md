# Spec · bloque 4/7 · plazos y vencimientos (tarea 66)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-72 · C1». -->

- **Bloque:** 4/7 · **RF:** RF-72 · **Base:** no

---

<!-- 01-spec-RF-72.md -->
# Spec · tarea 66 · RF-72 · Plazos y vencimientos (bloque 4 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 · **Bloque:** 4 «plazos y vencimientos»
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas RF-72 · P1, P2 y P3, e INT-1 · P3): los textos, los topes
  y la regla «solo antes del vencimiento» quedan confirmados; ninguna pregunta sigue abierta. Ajustada a las costuras de
  `01-spec-INT-1.md` §2 y §6: la cuenta de mutaciones de la cuenta suspendida sube 1 sobre lo que deja el bloque anterior
  (no «29 → 30») y el destinatario sale de `responsibleUserId` de RF-67.

## 1. Objetivo
Cada operación guarda sus fechas con vencimiento: los tipos que declara el pack del nicho y las que agregue la persona.
La empresa elige con cuántos días de anticipación se avisa (7 y 1 por omisión). Una tarea diaria `vencimientos` avisa
en la app y por correo al responsable, e Inicio muestra lo que vence en los próximos 14 días. Así nadie pierde una fecha
del Conservador, de la resolución o de una personería. Lo genérico va al núcleo y los tipos del rubro, al pack (ADR-045).

## 2. Contexto (fuentes)
- Spec §1.14 · RF-72 (fila completa: fechas por operación, días de aviso por empresa con 7 y 1 por omisión, tarea diaria
  `vencimientos`, aviso en la app y por correo al responsable, Inicio con los próximos 14 días, «una fecha que no está en
  los documentos queda vacía»). Sin ⚠ en el mapa (`docs/brain/spec-mapa.md`, fila RF-72).
- Spec §1.14 · RF-67: «responsable asignado» de la operación. Lo construye el bloque 1 (base) de esta tanda como
  `Job.assignee` y la función `responsibleUserId(job)` = `job.assignee ?? job.createdBy` en
  `capabase_core/src/engine/stages.ts`, exportada desde `@capabase/core` (`01-spec-RF-67.md` §4 y §5 «Forma fijada»). Una
  operación nueva nace con su creador de responsable y una anterior al cambio no lo tiene.
- Spec §1.7 · RF-25 (registro de avisos con clave de idempotencia), RF-27 (solo los de seguridad y de cobro no se
  pueden apagar), RF-28 (tareas con candado en `tareas_corridas`), RF-29 / RF-30 (catálogo y texto fijo de cada evento).
- Spec §1.11 · RF-52 (modelo de un ajuste de empresa con valor por omisión: `plazoInactividad`, `capabase_core/src/types.ts:710`).
- Spec §1.12 · RF-62 (lo archivado sale de Inicio).
- Spec §1.13 · RN-12 (solo muestras ficticias en pruebas).
- ADR-010 (sin invención: lo que falta sale `______`) · ADR-045 (núcleo sin términos del rubro) · ADR-002 (el núcleo
  hace el trabajo, el nicho aporta `lib/pack.ts`).
- RO-118 (`docs/brain/reglas/capa-servidor.md`: fila en `RUTAS`, rol antes de buscar, lo ajeno responde 404) · RO-106
  (idempotencia con id determinista y lectura que confirma: la ya usada por `capabase_core/src/avisos/avisos.ts`).
- **Respuestas** (`issue.md` §Respuestas): RF-72 · P1 «sí, los textos quedan así» (todos los textos nuevos de esta spec);
  RF-72 · P2 «sí, los topes quedan así» (S4 y S8); RF-72 · P3 «no. Solo se avisa antes del vencimiento, como en S5»;
  INT-1 · P3 «al responsable asignado de RF-67; si no hay, a quien creó la operación» (la misma regla de S3 de esta spec).
- Código medido (FA-48, 24-dic-2026; ningún bloque construido): no existe nada de plazos ni la tarea `vencimientos` (Grep
  `vencimiento|plazos` en `capabase_core/src`: solo el comentario de RF-52 en `capabase.ts:900` y `auth/google.ts`). El
  motor de tareas es interno (`capabase_core/src/tareas/tareas.ts:29-39`, 9 tareas, la última `respaldo`). El catálogo
  tiene 23 eventos, 6 apagables (`capabase_core/test/avisos-catalogo.test.ts:19-44`,
  `avisos-preferencias.test.ts:125-126,226`); la prueba de cuenta suspendida fija hoy `toHaveLength(29)`
  (`capabase_core/test/solo-lectura.test.ts:222`, grupos `jobs`, `catalogs`, `templates` y `team` en `:210`).
  `santiagoDay` está en `capabase_core/src/util/chile.ts:329` y `enlaceApp` en `capabase_core/src/plataforma/acciones.ts:26`.
- Specs hermanas: `01-spec-RF-67.md` §3 NO deja aquí «Avisos al responsable y próximos 14 días en Inicio (→ #66 RF-72,
  bloque 4)»: está en el SÍ. `01-spec-RF-74.md` agrega después la tarea `resumen_mensual` y el evento `resumen_mensual`.
  `01-spec-INT-1.md` §2 «Costuras» y §6 «Reparto entre hermanas»: esta spec no fija el último lugar de `TAREAS` ni el total
  del catálogo (C8, C12) y la cuenta de `solo-lectura.test.ts` sube 1 sobre la que deja el bloque 3 (35 → 36 si los
  bloques 1 a 3 quedaron listos; C5). `01-spec-RF-73.md` §3 NO excluye los plazos de la vista pública (Respuesta RF-73 · P2).
- issue.md Notas: «lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» y «Pantallas con los
  componentes existentes, a 375 px sin desborde».

## 3. Alcance
**SÍ**
- Núcleo: el pack puede declarar `plazos` (tipos `{ id, nombre }` y la ruta de la app a la que lleva el aviso). Sin esa
  declaración nada de RF-72 aparece (el nicho genérico queda igual).
- Núcleo: la operación guarda `plazos` (los tipos del pack con su fecha o vacía, más las fechas que agregue la persona con
  nombre y fecha, hasta 20). Nunca se propone ni se calcula una fecha desde los documentos: sin fecha escrita por una
  persona, queda vacía (S2).
- Rutas `GET jobs/:id/plazos`, `PUT jobs/:id/plazos` y `GET plazos/proximos`, con sus filas en `RUTAS`; el `PUT` responde
  402 con la cuenta suspendida, como las demás mutaciones de `jobs`.
- Ajuste de empresa `diasAvisoVencimiento` (por omisión `[7, 1]`; de 1 a 4 enteros distintos entre 1 y 90), editable solo
  por un admin en `PATCH settings`, con validación y su línea en la bitácora de la empresa.
- Tarea diaria `vencimientos` (después de `respaldo` en la lista de tareas) y evento de aviso `vencimiento_proximo` (app y
  correo, destinatario `responsibleUserId(job)` de RF-67: el responsable asignado o, si no hay, quien creó la operación;
  apagable por correo). Solo avisa antes del día del vencimiento.
- Registro en la historia de la operación de cada cambio de plazos.
- Pantallas: sección «Plazos y vencimientos» en la operación del nicho jurídico, «Próximos vencimientos» en Inicio y el
  bloque «Avisos de vencimiento» en Configuración › Empresa (solo admin, solo si el pack declara plazos). Componentes del
  paquete `capa_estructura_sass/` por props y contenedor, montados por el nicho; el rótulo del evento en las preferencias.
- Nicho jurídico: tres tipos de plazo en `lib/pack.ts`: «Certificados del Conservador», «Resolución del subsidio» y
  «Personerías» (RF-72 los nombra), con la ruta `/inicio`.
- Las pruebas del núcleo que comparan listas exactas suman lo de este bloque: `EVENTOS` y `APAGABLES` con
  `vencimiento_proximo`, la tabla de mutaciones con `PUT jobs/:id/plazos` (la cuenta sube 1), las listas de tareas con
  `vencimientos` y las rutas en `CON_SESION`.

**NO**
- Leer fechas de vencimiento desde los documentos o calcularlas (fecha de emisión más vigencia): ningún campo de
  `capausuario_nicho_juridico/lib/pack.ts` lee una fecha de vencimiento (`resolucion.fecha` es la de emisión), y RF-72 pide
  que lo que no está en los documentos quede vacío.
- Tomar la `vigencia` del mantenedor Apoderados del pack como plazo de la operación.
- Crear el campo responsable asignado, `responsibleUserId` o las etapas: es RF-67 (→ #66 RF-67, bloque 1 · Spec §1.14).
  Aquí solo se leen `Job.assignee` y `responsibleUserId`; `capabase_core/src/engine/stages.ts` no se modifica.
- El resumen mensual del día 1 y la exportación (→ #66 RF-74, bloque 6 · Spec §1.14) · borrar los plazos al eliminar una
  operación: viven en el registro de la operación y salen con él (→ #66 RF-75, bloque 6 · Spec §1.14; sin código aquí).
- Mostrar los plazos en el enlace de seguimiento (→ #66 RF-73, bloque 5 · Spec §1.14; Respuesta RF-73 · P2: no).
- Avisos el mismo día del vencimiento o de fechas ya vencidas (Respuesta RF-72 · P3) · cambiar
  `capabase_core/src/avisos/correo.ts` (el botón por omisión «Abrir {producto}» sirve) · tocar el nicho genérico · una
  dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `Pack.plazos`, `PackInfo.plazos`, `PlazoOperacion`, `Job.plazos`, `OrgSettings.diasAvisoVencimiento`, `DIAS_AVISO_VENCIMIENTO_OMISION` y `diasAvisoVencimiento(settings)`, `VencimientoProximo` |
| `capabase_core/src/plazos/plazos.ts` | crear | reglas puras: armar la lista (tipos del pack + guardados + agregados), validar, comparar para la historia, próximos 14 días, elegir el día de aviso |
| `capabase_core/src/tareas/vencimientos.ts` | crear | cuerpo de la tarea `vencimientos`; el destinatario con `responsibleUserId` de `capabase_core/src/engine/stages.ts` (RF-67) |
| `capabase_core/src/tareas/tareas.ts` | modificar | `vencimientos` (diaria) después de `respaldo` en `TAREAS` y en `NombreTarea` |
| `capabase_core/src/engine/capabase.ts` | modificar | conectar el cuerpo de la tarea, métodos de las 3 rutas, validación y etiqueta del ajuste en `updateSettings`, `plazos` en `packInfo()` |
| `capabase_core/src/api/handler.ts` | modificar | las 3 rutas |
| `capabase_core/src/api/rutas.ts` | modificar | sus 3 filas con sesión |
| `capabase_core/src/client.ts` | modificar | `api.jobPlazos`, `api.saveJobPlazos`, `api.proximosVencimientos`; exportar tipos y `diasAvisoVencimiento` |
| `capabase_core/src/avisos/textos.ts` | modificar | texto de `vencimiento_proximo` |
| `capabase_core/src/avisos/catalogo.ts` | modificar | entrada `vencimiento_proximo` |
| `capabase_core/test/plazos.test.ts` | crear | C1–C7, C21 |
| `capabase_core/test/tareas-vencimientos.test.ts` | crear | C8–C12 |
| `capabase_core/test/tareas.test.ts` | modificar | la lista de tareas suma `vencimientos` |
| `capabase_core/test/tareas-hora.test.ts` | modificar | la lista de nombres suma `vencimientos` |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | el catálogo suma 1 evento y los apagables suman 1 |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | `EVENTOS` y `APAGABLES` suman `vencimiento_proximo` |
| `capabase_core/test/solo-lectura.test.ts` | modificar | `PUT jobs/:id/plazos` en la tabla de peticiones; el número de `toHaveLength` sube exactamente 1 sobre el que trae la rama (C5) |
| `capabase_core/test/aislamiento.test.ts` | modificar | las 3 rutas en `CON_SESION` y su caso de ajeno (C22) |
| `capa_estructura_sass/src/marco/plazos-operacion.tsx` | crear | contenedor de la sección de plazos de una operación |
| `capa_estructura_sass/src/marco/plazos-operacion.test.tsx` | crear | C13–C16 |
| `capa_estructura_sass/src/marco/proximos-vencimientos.tsx` | crear | contenedor de «Próximos vencimientos» |
| `capa_estructura_sass/src/marco/proximos-vencimientos.test.tsx` | crear | C17–C18 |
| `capa_estructura_sass/src/marco/index.ts` | modificar | exportar los dos contenedores |
| `capa_estructura_sass/src/componentes/configuracion/seccion-empresa.tsx` | modificar | bloque «Avisos de vencimiento» |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx` | modificar | pasar días y guardado solo a un admin con `pack.plazos` |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` | modificar | C19–C20 |
| `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` | modificar | rótulo de `vencimiento_proximo` en las preferencias |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `plazos` con los 3 tipos y la ruta `/inicio` |
| `capausuario_nicho_juridico/lib/pack-plazos.test.ts` | crear | C23 |
| `capausuario_nicho_juridico/app/(app)/inicio/page.tsx` | modificar | montar `ProximosVencimientos` |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx` | modificar | montar `PlazosOperacion` en todo estado de la operación |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

Datos de las pruebas: empresa «Empresa Prueba», operación «Operación Prueba», personas inventadas con correos
`@example.com` (RN-12). «Hoy» = el día de America/Santiago del `ahora` que se pasa (`santiagoDay`,
`capabase_core/src/util/chile.ts:329`). Pack de prueba con
`plazos: { tipos: [{ id: "tipo-a", nombre: "Tipo A" }, { id: "tipo-b", nombre: "Tipo B" }, { id: "tipo-c", nombre: "Tipo C" }], enlace: "/inicio" }`.

**Del cambio**
- **C1** · Dado una operación del pack de prueba que nunca guardó plazos y cuyo campo de tipo fecha tiene valor
  `2027-03-01` · Cuando un lector llama `GET jobs/:id/plazos` · Entonces responde 200 con
  `{ plazos: [{ id: "tipo-a", tipo: "tipo-a", nombre: "Tipo A", fecha: null }, …tipo-b, …tipo-c] }`, en el orden del
  pack y con las tres fechas en `null` (ninguna sale de los campos leídos). Con un pack sin `plazos`, responde
  `{ plazos: [] }` y `packInfo().plazos` no trae tipos.
  · **Verifica:** `capabase_core/test/plazos.test.ts` › «C1 · sin fechas guardadas, los tipos del pack salen vacíos»
- **C2** · Dado esa operación y un editor · Cuando llama `PUT jobs/:id/plazos` con
  `{ plazos: [{ tipo: "tipo-b", fecha: "2027-03-10" }, { nombre: "Póliza de prueba", fecha: "2027-04-01" }] }` ·
  Entonces responde 200 con 4 filas (los 3 tipos, `tipo-b` con `2027-03-10`, y la agregada con un `id` propio, sin
  `tipo`); `GET jobs/:id/plazos` devuelve lo mismo; el último evento de `Job.audit` es
  `{ by: <correo del editor>, action: "plazos editados" }` y su `detail` contiene «Tipo B: — → 2027-03-10» y
  «Póliza de prueba: — → 2027-04-01».
  · **Respuesta:** issue.md §Respuestas RF-72 · P1 (acción «plazos editados»)
  · **Verifica:** `capabase_core/test/plazos.test.ts` › «C2 · guardar plazos los deja en la operación y en su historia»
- **C3** · Dado la operación de C2 · Cuando el editor repite el mismo `PUT` · Entonces responde 200, `Job.audit` no suma
  eventos y `Job.updatedAt` no cambia. Con la agregada enviada con su `id` y otra fecha, el `detail` dice
  «Póliza de prueba: 2027-04-01 → 2027-04-02»; omitida del cuerpo, la agregada se borra y el `detail` dice
  «Póliza de prueba: 2027-04-01 → —».
  · **Verifica:** `capabase_core/test/plazos.test.ts` › «C3 · sin cambios no hay evento; editar y quitar una agregada»
- **C4** · Dado la operación de C2 · Cuando el editor envía `PUT jobs/:id/plazos` con, en casos separados, `fecha:
  "2027-02-30"`, `fecha: "10-03-2027"`, una agregada con `nombre: "  "`, una agregada con nombre de 81 caracteres,
  `tipo: "no-existe"` o 21 agregadas · Entonces cada uno responde 400 con
  `{ error: "Revisa los plazos: hay una fecha no válida o una fecha agregada sin nombre." }` y la operación queda igual a
  C2 (mismo `updatedAt`). Con 20 agregadas y nombres de 80 caracteres responde 200.
  · **Respuesta:** issue.md §Respuestas RF-72 · P1 (texto) y P2 (topes de 20 fechas y 80 caracteres)
  · **Verifica:** `capabase_core/test/plazos.test.ts` › «C4 · un plazo no válido responde 400 sin escribir»
- **C5** · Dado la operación de C2 · Cuando llama `PUT jobs/:id/plazos` (a) un lector, (b) una sesión de soporte, (c) un
  editor de otra empresa, (d) un editor con la empresa `suspendida` · Entonces (a) y (b) responden 403 sin leer ni
  escribir la operación; (c) responde 404 `{ error: "No encontramos este documento" }`, igual que con un id inexistente,
  y `GET jobs/:id/plazos` de otra empresa también 404; (d) responde 402 con código `cuenta_suspendida`
  (`capabase_core/src/plataforma/solo-lectura.ts:16`). En los cuatro, la operación queda igual. La prueba de cuenta
  suspendida de RF-13 incluye `PUT jobs/:id/plazos` en su tabla de peticiones y el número de su `toHaveLength` sube
  exactamente 1 respecto del que traía la rama al empezar el bloque (36 si los bloques 1 a 3 quedaron listos con 35;
  `01-spec-INT-1.md` §6).
  · **Verifica:** `capabase_core/test/plazos.test.ts` › «C5 · rol, empresa ajena y cuenta suspendida»; y
  `capabase_core/test/solo-lectura.test.ts` › «C1 · C8 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas y equipo responde 402»;
  y `grep -c "plazos" capabase_core/test/solo-lectura.test.ts` ≥ 1
- **C6** · Dado hoy `2027-03-01` y, en la empresa, plazos con fecha `2027-02-28`, `2027-03-01`, `2027-03-15` y
  `2027-03-16` en operaciones activas, `2027-03-05` en una operación archivada y `2027-03-02` en otra empresa · Cuando un
  lector llama `GET plazos/proximos` · Entonces responde 200 con `items` de 2 entradas, en orden de fecha:
  `{ jobId, trabajo: "Operación Prueba", plazoId, nombre, fecha: "2027-03-01", dias: 0 }` y la de `2027-03-15` con
  `dias: 14`.
  · **Verifica:** `capabase_core/test/plazos.test.ts` › «C6 · próximos 14 días, sin archivadas ni otra empresa»
- **C7** · Dado una empresa sin la clave `diasAvisoVencimiento` · Cuando se evalúa `diasAvisoVencimiento(settings)` ·
  Entonces da `[7, 1]`. Cuando un admin manda `PATCH settings` con `{ diasAvisoVencimiento: [3, 10] }`, responde 200 y
  guarda `[10, 3]` (sin repetir, de mayor a menor), y la bitácora de la empresa suma «ajustes cambiados» con
  «días de aviso de vencimientos» en el detalle; repetir `[10, 3]` no suma otra línea; `[90, 30, 7, 1]` responde 200. Con
  `[0]`, `[91]`, `[]`, `[5, 5]`, `[1, 2, 3, 4, 5]`, `[2.5]` o `"7"` responde 400 `{ error: "Días de aviso no válidos" }`
  sin cambiar el ajuste; un editor recibe 403.
  · **Respuesta:** issue.md §Respuestas RF-72 · P1 (textos) y P2 (de 1 a 4 días, entre 1 y 90)
  · **Verifica:** `capabase_core/test/plazos.test.ts` › «C7 · días de aviso por empresa»
- **C8** · Dado el motor con su lista de tareas · Cuando se lee `TAREAS` y se llama `POST plataforma/tareas` con el
  Bearer del secreto el `2027-03-01` · Entonces `TAREAS` contiene `{ nombre: "vencimientos", frecuencia: "diaria" }` en
  una posición posterior a la de `respaldo`, el resumen trae su entrada `corrida` y `tareas_corridas` tiene el id
  `vencimientos:2027-03-01`; una segunda llamada ese día la deja `saltada`.
  · **Verifica:** `capabase_core/test/tareas-vencimientos.test.ts` › «C8 · vencimientos es una tarea diaria con candado»
- **C9** · Dado una empresa con días por omisión, una operación creada por una editora inventada (`Job.createdBy` = su
  id), sin `Job.assignee` (operación anterior a RF-67), con el plazo «Tipo B» en `2027-03-08`, `CAPABASE_APP_URL` =
  `https://app.ejemplo.test` y el correo simulado · Cuando corre la tarea con `ahora` = `2027-03-01` a mediodía de
  Santiago · Entonces la colección `avisos` de la empresa suma 2 registros `vencimiento_proximo` para el `uid` de la
  editora (canal `app` y `correo`) con asunto «Una fecha de vencimiento se acerca» y cuerpo
  «La fecha «Tipo B» de «Operación Prueba» vence el 8 de marzo de 2027, en 7 días. Revisa los próximos vencimientos en https://app.ejemplo.test/inicio.»,
  y el correo simulado se llama 1 vez a su correo.
  · **Respuesta:** issue.md §Respuestas RF-72 · P1 (asunto y cuerpo) e INT-1 · P3 (sin responsable asignado, a quien creó la operación)
  · **Verifica:** `capabase_core/test/tareas-vencimientos.test.ts` › «C9 · avisa a 7 días en la app y por correo»
- **C10** · Dado la operación de C9 y días `[7, 1]` · Cuando la tarea corre cada día desde `2027-03-01` hasta
  `2027-03-09` · Entonces hay exactamente un aviso por canal el `03-01` («en 7 días») y otro el `03-07`
  («en 1 día»); ninguno del `03-02` al `03-06`, ni el `03-08` (vence hoy) ni el `03-09` (vencida). Si la primera
  corrida es el `03-02` (se perdió el `03-01`), el aviso sale ese día con «en 6 días» y no se repite hasta el `03-07`.
  Regla: se avisa con el menor día configurado `d` tal que faltan ≤ `d` y faltan ≥ 1, una vez por plazo, fecha y `d`
  (período de la clave de RF-25 = `<jobId>:<plazoId>:<fecha>:<d>`).
  · **Respuesta:** issue.md §Respuestas RF-72 · P3 (solo antes del vencimiento) y P1 («en 1 día» en singular)
  · **Verifica:** `capabase_core/test/tareas-vencimientos.test.ts` › «C10 · una vez por día de aviso, sin vencidas»
- **C11** · Dado, en la misma empresa y todos a 7 días: un plazo con `fecha: null`; uno en una operación archivada; uno en
  una operación creada por la editora cuyo `Job.assignee` es otra persona activa de la empresa; y uno en una operación sin
  `Job.assignee` cuyo creador ya no está en la empresa · Cuando corre la tarea · Entonces no hay avisos de los dos
  primeros; el tercero va al `uid` del responsable asignado y ninguno al de la editora; el cuarto no crea avisos, deja
  una línea en `console.error` sin correos ni datos de la persona, y los demás se avisan igual; la entrada de la tarea en
  el resumen queda `corrida`. `capabase_core/src/tareas/vencimientos.ts` importa `responsibleUserId` (Grep
  `responsibleUserId` en ese archivo: una coincidencia o más).
  · **Respuesta:** issue.md §Respuestas INT-1 · P3 (responsable asignado de RF-67; si no hay, quien creó la operación)
  · **Verifica:** `capabase_core/test/tareas-vencimientos.test.ts` › «C11 · vacías, archivadas, responsable y persona ausente»;
  y `grep -c "responsibleUserId" capabase_core/src/tareas/vencimientos.ts` ≥ 1
- **C12** · Dado la persona de C9 con `vencimiento_proximo: false` en sus preferencias · Cuando corre la tarea a 7 días ·
  Entonces se crea solo el registro de canal `app`. `GET notifications/preferences` lista `vencimiento_proximo` con
  `bloqueado: false`; `catalogoAvisos.vencimiento_proximo` existe con `apagable: true` y canales `app` y `correo`.
  · **Verifica:** `capabase_core/test/tareas-vencimientos.test.ts` › «C12 · el correo de vencimiento se puede apagar»
- **C13** · Dado `PlazosOperacion` con `puedeEditar` y `api.jobPlazos` simulado con los 3 tipos vacíos · Cuando la persona
  escribe `2027-03-10` en el campo con etiqueta «Tipo B» y pulsa «Guardar plazos» · Entonces la sección muestra el título
  «Plazos y vencimientos» y la descripción «Fechas con vencimiento de esta operación. Una fecha que no está en los
  documentos queda vacía.»; mientras `api.saveJobPlazos` no responde, el botón está deshabilitado y dice «Guardando…»
  (U+2026); se llamó una vez con el id de la operación y la lista con `tipo-b` en `2027-03-10`; al responder, aparece
  «Plazos guardados» (sonner) y el botón vuelve a «Guardar plazos» habilitado.
  · **Respuesta:** issue.md §Respuestas RF-72 · P1
  · **Verifica:** `capa_estructura_sass/src/marco/plazos-operacion.test.tsx` › «C13 · guardar plazos con progreso»
- **C14** · Dado `PlazosOperacion` con `puedeEditar` · Cuando `api.saveJobPlazos` rechaza con el error de red del SDK ·
  Entonces junto al formulario se lee «No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.» y el
  botón vuelve a habilitarse. Cuando `api.jobPlazos` rechaza al cargar, se ve ese mensaje con el botón «Reintentar»
  (`ListaError`) y ningún campo.
  · **Verifica:** `capa_estructura_sass/src/marco/plazos-operacion.test.tsx` › «C14 · error al guardar y al cargar»
- **C15** · Dado `PlazosOperacion` con `puedeEditar` · Cuando la persona pulsa «Agregar fecha» · Entonces aparece una fila
  con los campos con etiqueta «Nombre de la fecha» y «Fecha» y el botón «Quitar»; pulsar «Quitar» la saca de la lista.
  Las filas de los tipos del pack no tienen «Quitar».
  · **Respuesta:** issue.md §Respuestas RF-72 · P1
  · **Verifica:** `capa_estructura_sass/src/marco/plazos-operacion.test.tsx` › «C15 · agregar y quitar una fecha»
- **C16** · Dado `PlazosOperacion` sin `puedeEditar` y plazos «Tipo A» vacío y «Tipo B» en `2027-03-10` · Cuando se
  muestra · Entonces no hay campos ni botones; «Tipo A» muestra «______» y «Tipo B», «10 de marzo de 2027»; el
  componente no tiene ningún elemento `table`.
  · **Verifica:** `capa_estructura_sass/src/marco/plazos-operacion.test.tsx` › «C16 · solo lectura»
- **C17** · Dado `ProximosVencimientos` con `hrefOperacion={(id) => "/op/" + id}` y `api.proximosVencimientos`
  simulado con 3 entradas (`dias` 0, 1 y 14; la de 14 con fecha `2027-03-15`) · Cuando se muestra · Entonces el título es
  «Próximos vencimientos» con la descripción «Fechas que vencen en los próximos 14 días.»; cada entrada muestra su nombre,
  el nombre de la operación y «Vence hoy», «Vence el <fecha larga> · en 1 día» y «Vence el 15 de marzo de 2027 · en 14
  días»; cada una enlaza a `/op/<jobId>`; no hay elemento `table`.
  · **Respuesta:** issue.md §Respuestas RF-72 · P1
  · **Verifica:** `capa_estructura_sass/src/marco/proximos-vencimientos.test.tsx` › «C17 · lista de los próximos 14 días»
- **C18** · Dado `ProximosVencimientos` · Cuando la API responde `items: []` · Entonces se lee «No hay fechas que venzan
  en los próximos 14 días.». Cuando rechaza con el error de red del SDK, se lee el título «No pudimos cargar los
  vencimientos», el mensaje de red del SDK y «Reintentar», y **no** se lee el texto de lista vacía.
  · **Respuesta:** issue.md §Respuestas RF-72 · P1
  · **Verifica:** `capa_estructura_sass/src/marco/proximos-vencimientos.test.tsx` › «C18 · vacía y error sin resumen falso»
- **C19** · Dado `PaginaEmpresa` con sesión de admin, `api.pack()` con `plazos` y `org.settings` sin la clave · Cuando se
  muestra · Entonces el bloque «Avisos de vencimiento» trae la descripción «Cuántos días antes de cada vencimiento avisamos
  al responsable de la operación.», el campo «Días de aviso» con «7, 1» y la ayuda «Separados por coma, por ejemplo 7,
  1.». Al escribir «10, 3» y pulsar su «Guardar», el botón queda deshabilitado con «Guardando…», `api.updateSettings` se
  llama con `{ diasAvisoVencimiento: [10, 3] }` y al responder aparece «Días de aviso guardados»; con «0» se lee junto al
  campo «Escribe de uno a cuatro números entre 1 y 90, separados por coma.» y `api.updateSettings` no se llama; si
  `api.updateSettings` rechaza, su mensaje sale junto al formulario y el botón se rehabilita.
  · **Respuesta:** issue.md §Respuestas RF-72 · P1 (textos) y P2 (de uno a cuatro números entre 1 y 90)
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C19 · días de aviso de la empresa»
- **C20** · Dado `PaginaEmpresa` (a) con un admin y `api.pack()` sin `plazos`, (b) con un editor y el pack con `plazos` ·
  Cuando se muestra · Entonces en ninguno aparece «Avisos de vencimiento».
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C20 · sin plazos o sin admin no hay bloque»
- **C21** · Dado el código del núcleo agregado · Cuando se busca un término del rubro · Entonces Grep
  `Conservador|subsidio|personer|escritura|mutuaria` (sin distinguir mayúsculas) en `capabase_core/src/plazos/` y
  `capabase_core/src/tareas/vencimientos.ts` no da coincidencias (ADR-045).
  · **Verifica:** el Grep indicado (`grep -riE 'Conservador|subsidio|personer|escritura|mutuaria' capabase_core/src/plazos/ capabase_core/src/tareas/vencimientos.ts`); salida esperada: vacía, código de salida 1.
- **C22** · Dado `RUTAS` · Cuando corre la prueba de aislamiento · Entonces `GET jobs/:id/plazos`, `PUT jobs/:id/plazos`
  y `GET plazos/proximos` tienen fila con `sesion: true`, y el `GET`/`PUT` de plazos de una operación de A con la sesión
  de B responde 404.
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera de la lista» y el caso de ajeno de las dos rutas de plazos
- **C23** · Dado el pack del nicho jurídico · Cuando se lee `pack.plazos` · Entonces `tipos` es, en este orden,
  «Certificados del Conservador», «Resolución del subsidio» y «Personerías», con ids distintos, y `enlace` es `/inicio`.
  `app/(app)/inicio/page.tsx` monta `ProximosVencimientos` con `hrefOperacion` a `/operaciones/<id>` y
  `app/(app)/operaciones/[id]/page.tsx` monta `PlazosOperacion` con `puedeEditar` = `canEdit`.
  · **Verifica:** `capausuario_nicho_juridico/lib/pack-plazos.test.ts` › «C23 · tipos de plazo del nicho jurídico»; y
  Grep `ProximosVencimientos` en `capausuario_nicho_juridico/app/(app)/inicio/page.tsx` y `PlazosOperacion` en
  `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx` (una coincidencia o más en cada uno).
- **C24** · Dado las preferencias de avisos de una persona · Cuando se muestra la lista de eventos · Entonces
  `vencimiento_proximo` se rotula «Una fecha de vencimiento se acerca» (el asunto del aviso).
  · **Respuesta:** issue.md §Respuestas RF-72 · P1 («el rótulo en preferencias es el asunto»)
  · **Verifica:** Grep `vencimiento_proximo.*Una fecha de vencimiento se acerca` en
  `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts`; salida esperada: una coincidencia.

## 6. Riesgos y supuestos
- **Riesgo · datos:** escribe en `jobs` (`plazos` y `audit`), en `orgs` (`settings.diasAvisoVencimiento` y la bitácora),
  en `avisos` y en `tareas_corridas`. Con el proveedor de correo real (Brevo en dev y producción), la tarea envía
  correos de verdad: es la escritura irreversible. Las pruebas usan el correo simulado y `MemoryStore`/`FileStore`, nunca
  la base de un ambiente. Sin orquestador. El aviso es interno de la empresa (al responsable), no a un tercero: no choca
  con ADR-010 (no aprueba, entrega ni envía un documento).
- **Riesgo · seguridad:** tres rutas nuevas con sesión; el rol antes de buscar (RO-118); `GET plazos/proximos` entrega
  solo nombre de la operación, nombre del plazo y fecha, de la empresa de la sesión.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts`, `capabase_core/src/api/**`,
  `capabase_core/src/tareas/**` y `capabase_core/src/avisos/**` (skill `reglas-proyecto` §Qué mira cada agente: riesgo
  alto; `01-spec-INT-1.md` §6) y el carril queda `completo` (pantallas). Más de `frenos.limite_lineas_riesgo` líneas de
  código lo dejaría al menos en medio por sí solo.
- **S1** · Los tipos de plazo del rubro viven en el pack y el núcleo solo conoce `{ id, nombre }` (ADR-045, ADR-002).
- **S2** · «Una fecha que no está en los documentos queda vacía» (RF-72) se cumple sin leer nada: ninguna fecha se
  propone ni se calcula; la escribe una persona. Fuente: `capausuario_nicho_juridico/lib/pack.ts` no tiene campo que lea
  un vencimiento (Grep `vigencia|vencimiento`: solo `credito.primerVencimiento` del dividendo y la vigencia del
  mantenedor Apoderados); issue Notas, «supuesto más simple».
- **S3** · «El responsable» = `responsibleUserId(job)` de RF-67 (`job.assignee ?? job.createdBy`,
  `01-spec-RF-67.md` §5 «Forma fijada»): el responsable asignado o, si la operación no lo tiene (creada antes de RF-67),
  quien la creó (`Job.createdBy`, `capabase_core/src/engine/capabase.ts:1204`). Si esa persona ya no está en la empresa,
  no hay aviso y queda una línea en `console.error` (C11). Fuente: Respuesta INT-1 · P3; RF-67 (bloque 1 es base: si no
  queda listo, la tanda se detiene antes de este bloque, `referencia.md` §Tanda).
- **S4** · Días de aviso: de 1 a 4 números enteros distintos entre 1 y 90, guardados de mayor a menor; los cambia solo
  un admin (`updateSettings`, `capabase.ts:898`). Fuente: RF-72 «configurables por empresa», el modelo de RF-52 y la
  Respuesta RF-72 · P2.
- **S5** · No se avisa el mismo día ni después del vencimiento, y un día perdido se recupera al siguiente (C10). Inicio
  sí muestra lo que vence hoy (`dias: 0`) y no lo vencido. Fuente: RF-72 «Inicio muestra los próximos 14 días»;
  Respuesta RF-72 · P3.
- **S6** · Las operaciones archivadas no avisan ni salen en Inicio (RF-62: lo archivado sale de Inicio).
- **S7** · `vencimiento_proximo` es apagable por correo (RF-27: solo seguridad y cobro no se apagan) y va por app y
  correo (RF-72). Su `{enlace}` es `CAPABASE_APP_URL` + `pack.plazos.enlace` (`enlaceApp`,
  `capabase_core/src/plataforma/acciones.ts:26`).
- **S8** · Hasta 20 fechas agregadas por operación y nombre de 1 a 80 caracteres. Fuente: Respuesta RF-72 · P2.
- **S9** · Textos nuevos que la Spec no fija (RF-29 exige el texto fijo de RF-30; skill `reglas-proyecto` §Mensajes): los
  aprobó `smorales-ia` en la Respuesta RF-72 · P1 y van literales en C2, C4, C7, C9, C10, C13, C15, C17, C18, C19 y C24.
- **Costuras con las hermanas (técnicas):**
  - RF-74 (bloque 6) suma después `resumen_mensual` a `TAREAS` y al catálogo; C8 y C12 no fijan la última posición ni el
    total, así que siguen en verde (`01-spec-INT-1.md` §2). La cuenta de `avisos-preferencias.test.ts` (24 eventos y 7
    apagables al cerrar este bloque, si ningún bloque anterior sumó eventos) la vuelve a cambiar RF-74.
  - `solo-lectura.test.ts`: RF-71, RF-69 y RF-70 la suben antes (29 → 35 en serie) y RF-73 después; este bloque suma 1
    a lo que encuentra (C5). La fila condicional de `01-spec-INT-1.md` §4 la deja en 38 al final.

## 7. Preguntas abiertas
Ninguna. Las tres de la fase «solo specs» (RF-72 · P1, P2 y P3) están respondidas en `issue.md` §Respuestas y aplicadas
en C2, C4, C7, C9, C10, C13, C15, C17, C18, C19, C24, S4, S5, S8 y S9; INT-1 · P3, en C9, C11 y S3.

## 8. Fuera de la Spec
- Leer o proponer fechas de vencimiento desde los documentos (S2): RF-72 no lo pide expresamente y el pack no tiene un
  campo que las lea. Si se quiere, la Spec debería decir qué documento y qué dato da cada vencimiento.
- Avisos el día del vencimiento o de fechas vencidas: descartado por la Respuesta RF-72 · P3.
