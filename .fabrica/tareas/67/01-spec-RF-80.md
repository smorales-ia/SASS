# Spec · tarea 67 · RF-80 · Trabajo nocturno (bloque 4 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Bloque:** 4 «trabajo nocturno»

## 1. Objetivo
Una empresa a la que el operador le habilitó el trabajo nocturno puede dejar operaciones «Para la noche». Desde las 22:00
(America/Santiago) el servidor las lee, las valida y les deja una vista previa marcada «Borrador sin revisar», que no se
descarga ni llega a la carpeta (RN-11). A las 06:00 lo que quedó pendiente pasa a la cola de día. En la mañana la persona ve
el resultado en Inicio y le llega un correo resumen. Al aprobar, el documento se genera de nuevo desde los datos aprobados.
Lo genérico va al núcleo, sin términos del rubro (ADR-045). El nicho jurídico monta las pantallas y aporta sus insumos exigidos.

## 2. Contexto (fuentes)
- Spec §1.15 · RF-80 (fila completa): apagado por omisión, el operador lo habilita por empresa; marcar una o varias
  «Para la noche» (si faltan insumos exigidos no entran y se dice cuáles), ordenarlas, quitarlas, procesarlas «Ahora»; desde
  las 22:00 se leen, validan y quedan con vista previa «Borrador sin revisar» en cada página, sin descarga ni carpeta; a las
  06:00 lo pendiente pasa a la cola de día; en la mañana, Inicio y un correo resumen con lo listo, lo que tiene alertas y lo
  no procesado con su motivo; al aprobar se genera de nuevo desde los datos aprobados. Sin ⚠ en el mapa (fila RF-80).
- Spec §1.13 · RN-11: «Ningún documento llega a la carpeta del cliente ni sale de la app sin la aprobación de una persona con
  rol para aprobar» (el mapa la enuncia también en §1.15). RN-10 (sin matriz vigente no se genera) y RN-12 (solo muestras
  ficticias en las pruebas).
- Spec §1.13 · RF-63 (insumos exigidos por mutuaria; por omisión la ODE) · RF-58 (texto «No hay una matriz vigente para
  {mutuaria} y {proyecto}. Súbela en Plantillas.») · §1.15 · RF-79 (la cola de día, bloque 1 de esta tanda) · RF-77 (el
  conector de carpeta, bloque 2 de esta tanda).
- Spec RF-16 y RN-04 (acciones del operador con motivo y registro en las dos bitácoras: `capabase_core/src/plataforma/acciones.ts:1-7`)
  · RF-28 (tareas con candado en `tareas_corridas`, revisadas cada hora por el propio servidor) · RF-25, RF-29 y RF-30
  (avisos con texto fijo e idempotencia por período).
- ADR-050 (cola en la base, tareas revisadas por el propio servidor; lo externo se construye apagado) · ADR-009 (plantilla
  fija: la IA solo lee) · ADR-010 (nada se aprueba ni sale sin una persona) · ADR-045 · ADR-002.
- RO-118 (fila en `RUTAS`, sesión y rol en cada ruta nueva) · RO-110 (cuerpo acotado) · RO-106 (los almacenes cumplen el
  mismo contrato) · RO-99 (un agregado no rompe pruebas viejas), en `docs/brain/reglas/capa-servidor.md` y `tests.md`.
- Plan de cierre (`capa_estructura_sass/06-plan-cierre-tandas.md` §4): «Trabajo nocturno: se construye, apagado, y el
  operador lo habilita: tiene precio aparte»; «Pantallas nuevas: con los componentes existentes, sin pasar por v0».
- issue.md, Notas: «Conectores, trabajo nocturno, Flow y Lemon Squeezy quedan apagados sin sus variables o sin que el
  operador los habilite. Aplica RN-11: ninguna vista previa nocturna sale de la app. Lo que la Spec no dice se resuelve con el
  supuesto más simple, escrito en la spec». Sin dependencias nuevas.
- Código medido (FA-48, 25-dic-2026; ningún bloque de la tanda construido): no existe nada del trabajo nocturno (Grep
  `RF-80|noche|nocturn` en `capabase_core/src`, `capa_estructura_sass/src` y `capausuario_nicho_juridico`: sin resultados).
  Las tareas son 11, la última `resumen_mensual` (`capabase_core/src/tareas/tareas.ts:26-44`), y `santiagoDateTime` da día y
  hora de Santiago (`tareas.ts:72-76`). `process` → `runExtraction` deja `pendiente_revision` con revisión obligatoria
  (`capabase_core/src/engine/capabase.ts:2058-2148`); `approve` → `runGeneration` → `generateOne` escribe en `salidas/` y,
  con `deliveryPath`, en la carpeta de entrega (`capabase.ts:2514-2533`, `:2603-2674`). El visor de la app pide los bloques
  (`api.outputBlocks`, `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx:187`) y los pagina
  (`components/app/document-preview.tsx:23`); `DocBlock` ya tiene `notice` y `pagebreak` (`capabase_core/src/types.ts:1405-1411`).
  Los insumos exigidos se calculan solo en el nicho (`capausuario_nicho_juridico/lib/insumos.ts:29-46`, funciones puras).
  El aviso `resumen_mensual` es el modelo de un correo de resumen (`capabase_core/src/tareas/resumen-mensual.ts`,
  `avisos/catalogo.ts:72`, `avisos/textos.ts:128-131`).
- Specs hermanas: ninguna spec de la tanda existe aún (`tanda.md`, «falta» en las 10). Grep `→ #67` en `.fabrica/tareas`:
  sin resultados.

## 3. Alcance
**SÍ**
- Núcleo: marca de empresa `Org.trabajoNocturno` (ausente = apagado). Solo la cambia el operador con la acción nueva
  `POST plataforma/orgs/:id/night-work` (`{ habilitado, motivo }`), con motivo obligatorio y una fila en la bitácora de
  plataforma y otra en la de la empresa (patrón de RF-16). Un admin no la cambia por `PATCH settings`. El detalle de la
  empresa en la consola la muestra. Deshabilitar quita las marcas «Para la noche» de sus operaciones (S4).
- Núcleo: rutas de empresa `GET night` (habilitado, la lista ordenada y el resultado de la última noche), `PUT night`
  (reemplaza la lista ordenada: marca, ordena y quita en una sola llamada; rol editor), `POST night/now` (procesa ya la
  lista, en su orden, por el camino de día; rol editor) y `GET jobs/:id/night-preview` (los bloques de la vista previa;
  cualquier rol de la empresa). Con el trabajo nocturno apagado, `PUT night`, `POST night/now` y `GET jobs/:id/night-preview`
  responden 404 «Ruta no encontrada». Las mutaciones responden 402 con la cuenta suspendida, como `POST jobs/:id/process`.
- Núcleo: el pack puede declarar `missingInputs(job, catalogos)` (los nombres de los insumos exigidos que faltan). Una
  operación con faltantes no entra a la lista y la respuesta dice cuáles. Sin la declaración, ninguna falta.
- Núcleo: tarea horaria `noche` en la lista de RF-28. Entre las 22:00 y las 05:59 de Santiago procesa, en su orden, lo
  marcado de las empresas habilitadas: lee y valida, como `process`, y deja una vista previa (`Job.vistaPrevia`) fuera de
  `job.outputs`. Bloques con `notice` «Borrador sin revisar» al inicio y después de cada `pagebreak`. Ninguna escritura
  en la carpeta de entrega. A cada operación le anota `Job.nocheResultado`: `lista`, `con_alertas` o `no_procesada`, con
  su motivo.
- Núcleo: en su primera corrida desde las 06:00, la tarea pasa por el camino de día (`process`, que el bloque 1 hace pasar
  por la cola de RF-79) cada operación marcada antes de las 06:00 de ese día que siga en la lista, con `no_procesada` y
  motivo. Después emite el aviso `resumen_noche` a cada persona que marcó: solo correo y apagable, con período = la noche.
- Núcleo: al aprobar, la generación sale de los datos aprobados (camino actual de `approve`) y la vista previa se borra:
  el campo y su archivo.
- Paquete `capa_estructura_sass/`: el panel «Para la noche» (lista con subir, bajar, quitar y «Ahora»), el botón «Para la
  noche» de una fila, la sección «Resultado de la noche» de Inicio y, en el detalle de empresa de la consola, la acción
  «Habilitar trabajo nocturno» / «Deshabilitar trabajo nocturno» con motivo. Todo con Regla D y los mensajes canónicos.
- Nicho jurídico: `missingInputs` en `lib/pack.ts` con las funciones de `lib/insumos.ts`, sin reescribirlas. Monta el panel
  y el botón en Operaciones, la sección en Inicio y la vista previa en Revisión. `DocumentPreview` acepta una `marca` que
  pinta en cada página.

**NO**
- La cola persistente, sus 3 reintentos, el bloqueo entre servidores y el reparto entre empresas (bloque 1 de esta tanda,
  RF-79). Aquí solo se llama al camino de día que ese bloque deja.
- El conector de carpeta y el reintento de 5 veces (bloque 2 de esta tanda, RF-76 y RF-77). Aquí solo se garantiza que la
  vista previa no lo llama.
- El precio del trabajo nocturno y su cobro (plan §5.A, «decisión comercial»): habilitar no cambia el plan ni crea un cobro.
- Cambiar los estados del trabajo (`JobStatus`), la pantalla de una operación fuera de Revisión, la descarga de las salidas
  aprobadas o el cupo de operaciones del plan (RF-56): una operación procesada de noche cuenta igual que una de día.
- Una ruta para que el operador vea la lista de una empresa, o un horario distinto de 22:00 y 06:00 por empresa.
- Pantallas del nicho genérico. El núcleo y los componentes quedan genéricos, pero el genérico no los monta.
- Refactor de `runExtraction`, `runGeneration` o `generateOne` más allá de lo que necesita la vista previa sin entrega.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/noche/noche.ts` | crear | lista «Para la noche» (marcar, ordenar, quitar, faltantes), «Ahora», corrida nocturna, paso a la cola de día, resultado y resumen |
| `capabase_core/src/types.ts` | modificar | `Org.trabajoNocturno`, `Job.noche`, `Job.nocheResultado`, `Job.vistaPrevia`, `Pack.missingInputs`, `DetalleEmpresa.trabajoNocturno`, tipos de `GET night` y `PUT night` |
| `capabase_core/src/engine/capabase.ts` | modificar | métodos de las rutas nuevas, vista previa sin entrega, aprobar borra la vista previa, cuerpo de la tarea `noche` |
| `capabase_core/src/tareas/tareas.ts` | modificar | tarea horaria `noche` (al final de `TAREAS`) |
| `capabase_core/src/avisos/catalogo.ts` | modificar | evento `resumen_noche` (usuario, solo correo, apagable) |
| `capabase_core/src/avisos/textos.ts` | modificar | asunto y cuerpo de `resumen_noche` |
| `capabase_core/src/plataforma/acciones.ts` | modificar | acción `trabajoNocturno` del operador con motivo y las dos bitácoras |
| `capabase_core/src/plataforma/consola.ts` | modificar | `trabajoNocturno` en el detalle de la empresa |
| `capabase_core/src/api/rutas.ts` | modificar | filas de `GET night`, `PUT night`, `POST night/now`, `GET jobs/:id/night-preview` y `POST plataforma/orgs/:id/night-work` |
| `capabase_core/src/api/handler.ts` | modificar | casos de las rutas nuevas |
| `capabase_core/src/client.ts` | modificar | métodos del SDK y la constante `BORRADOR_SIN_REVISAR` |
| `capabase_core/test/trabajo-nocturno.test.ts` | crear | pruebas de C1 a C17 |
| `capabase_core/test/aislamiento.test.ts` | modificar | casos de las 4 rutas de empresa nuevas (lo exige la propia prueba) |
| `capabase_core/test/tareas.test.ts` | modificar | agregar `noche` a la lista esperada (RO-99: solo se agrega) |
| `capabase_core/test/tareas-hora.test.ts` | modificar | agregar `noche` a la lista esperada |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | agregar `resumen_noche` a las listas esperadas |
| `capabase_core/test/avisos-textos.test.ts` | modificar | agregar `resumen_noche` a la lista esperada |
| `capa_estructura_sass/src/marco/trabajo-nocturno.tsx` | crear | `ParaLaNoche`, `BotonParaLaNoche` y `ResultadoNoche` |
| `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` | crear | pruebas de C19 a C22 |
| `capa_estructura_sass/src/marco/index.ts` | modificar | exportar las tres piezas |
| `capa_estructura_sass/src/plataforma/detalle-empresa.tsx` | modificar | acción habilitar / deshabilitar trabajo nocturno con motivo |
| `capa_estructura_sass/src/plataforma/trabajo-nocturno.test.tsx` | crear | prueba de C23 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `missingInputs` con `lib/insumos.ts` |
| `capausuario_nicho_juridico/lib/pack-noche.test.ts` | crear | prueba de C18 |
| `capausuario_nicho_juridico/components/app/document-preview.tsx` | modificar | prop `marca` en cada página |
| `capausuario_nicho_juridico/components/app/document-preview.test.tsx` | crear | prueba de C24 |
| `capausuario_nicho_juridico/app/(app)/operaciones/page.tsx` | modificar | montar `ParaLaNoche` y `BotonParaLaNoche` |
| `capausuario_nicho_juridico/app/(app)/inicio/page.tsx` | modificar | montar `ResultadoNoche` |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` | modificar | vista previa nocturna con `marca`, sin enlaces de descarga |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/67/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Forma fijada** (para que INT-1 y los otros bloques la usen tal cual):
`Org.trabajoNocturno?: { habilitado: boolean; cambiadoEn: string }` · `Job.noche?: { orden: number; marcadaPor: string
/* id de usuario */; marcadaEn: string }` · `Job.nocheResultado?: { noche: string /* AAAA-MM-DD de Santiago del día en que
empezó la noche */; estado: "lista" | "con_alertas" | "no_procesada"; motivo?: string }` · `Job.vistaPrevia?: { id: string;
path: string; createdAt: string; hash: string }` · `GET night` → `{ habilitado: boolean; cola: { jobId: string; nombre:
string; orden: number }[]; ultimaNoche: null | { noche: string; listas: { jobId: string; nombre: string }[]; conAlertas: {
jobId: string; nombre: string; motivo?: string }[]; noProcesadas: { jobId: string; nombre: string; motivo: string }[] } }` ·
`PUT night` cuerpo `{ jobIds: string[] }` → `{ cola; rechazadas: { jobId: string; nombre: string; faltan: string[] }[] }`.

Las horas son de America/Santiago. Marzo de 2027 está en UTC−3, así que 22:05 del 10-mar-2027 es `2027-03-11T01:05:00Z`.
«Pack de prueba» = un pack con una plantilla fija `review: "required"` de `renderBlocks` con un `pagebreak` y `deliveryPath`
definido, y datos ficticios («Cliente Prueba», RN-12).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado una empresa recién creada (sin `trabajoNocturno`) y una sesión de editor · Cuando pide `GET night` y después
  `PUT night` con `{ jobIds: ["<A>"] }` · Entonces `GET night` responde 200 `{ habilitado: false, cola: [], ultimaNoche: null }`
  y `PUT night` responde 404 `{ error: "Ruta no encontrada" }`; la operación A queda sin `noche`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C1 · apagado por omisión»
- **C2** · Dado la empresa E sin `trabajoNocturno` y una sesión de operador · Cuando llama `POST plataforma/orgs/<E>/night-work`
  con `{ habilitado: true, motivo: "Prueba de habilitación" }` · Entonces responde 200; el registro de `orgs` de E queda con
  `trabajoNocturno.habilitado === true`; `bitacora_plataforma` suma 1 fila con `accion: "night-work"`, `orgId: E` y ese
  motivo, y la bitácora de E suma 1 fila con el motivo; `GET plataforma/orgs/<E>` trae `trabajoNocturno: true`. Sin
  `motivo`, responde lo mismo que `POST plataforma/orgs/<E>/suspend` sin motivo (400, mismo cuerpo) y no escribe nada
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C2 · el operador lo habilita con motivo»
- **C3** · Dado la empresa E sin `trabajoNocturno` y una sesión de admin de E · Cuando llama `PATCH settings` con
  `{ trabajoNocturno: { habilitado: true } }` y también `POST plataforma/orgs/<E>/night-work` · Entonces `GET night` sigue
  en `habilitado: false`. La ruta del operador responde a esa sesión con el mismo status que `POST plataforma/orgs/<E>/suspend`
  con la misma sesión
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C3 · un admin no lo habilita»
- **C4** · Dado E habilitada y las operaciones A y B con archivos y sin faltantes · Cuando un editor llama `PUT night` con
  `{ jobIds: ["<B>", "<A>"] }` y después con `{ jobIds: ["<A>"] }` · Entonces la primera responde 200 con `cola` = B (orden 1)
  y A (orden 2), `rechazadas: []`, y B queda con `noche.marcadaPor` = id del editor; tras la segunda, `GET night` trae solo A
  (orden 1) y B queda sin `noche`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C4 · marcar, ordenar y quitar»
- **C5** · Dado E habilitada, el pack de prueba con `missingInputs` que devuelve `["Hoja resumen"]` para la operación C y `[]`
  para A · Cuando un editor llama `PUT night` con `{ jobIds: ["<A>", "<C>"] }` · Entonces responde 200 con `cola` = solo A y
  `rechazadas: [{ jobId: "<C>", nombre: "<nombre de C>", faltan: ["Hoja resumen"] }]`; C queda sin `noche`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C5 · con insumos faltantes no entra y dice cuáles»
- **C6** · Dado E habilitada · Cuando una sesión de lector llama `PUT night` y `POST night/now`, y un editor de E con la cuenta
  suspendida llama `PUT night` · Entonces el lector recibe el mismo status y cuerpo que `POST jobs/<A>/process` con esa sesión
  (403); el de la cuenta suspendida, el mismo que `POST jobs/<A>/process` en ese estado (402); ninguna operación cambia.
  `PUT night` con un id de otra empresa responde 404, como `GET jobs/<id>` con ese id
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C6 · rol, cuenta suspendida y aislamiento»
- **C7** · Dado E habilitada y la lista B (1), A (2) · Cuando un editor llama `POST night/now` · Entonces responde 200; B y A
  reciben en su historia la línea `proceso iniciado`, primero B y después A; las dos quedan sin `noche`; `GET night` trae `cola: []`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C7 · Ahora procesa la lista en su orden»
- **C8** · Dado E habilitada, el pack de prueba y A en la lista con un archivo legible sin avisos de validación · Cuando corre
  la tarea `noche` a las 22:05 del 10-mar-2027 y termina · Entonces A queda en `pendiente_revision` con sus datos leídos,
  `vistaPrevia` definida, `outputs.length === 0`, sin `noche`, y `nocheResultado` = `{ noche: "2027-03-10", estado: "lista" }`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C8 · la noche lee, valida y deja la vista previa»
- **C9** · Dado A tras la corrida de C8 · Cuando un lector de E pide `GET jobs/<A>/night-preview` · Entonces responde 200 con
  bloques cuyo primer bloque es `{ type: "notice", text: "Borrador sin revisar" }` y cuyo bloque siguiente a cada `pagebreak`
  es ese mismo `notice`. Una operación sin `vistaPrevia` responde 404
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C9 · Borrador sin revisar en cada página»
- **C10** · Dado la corrida de C8 con el almacenamiento espiado · Cuando termina y luego se pide
  `GET jobs/<A>/outputs/<vistaPrevia.id>?format=pdf`, `?format=docx` y `GET jobs/<A>/outputs/latest?format=docx` ·
  Entonces la corrida no hizo ningún `put` bajo `orgFolderRoot(E)` ni llamó al conector de carpeta de RF-77, y las tres
  respuestas son 404 `{ error: "El documento generado no existe" }` (RN-11)
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C10 · la vista previa no se descarga ni llega a la carpeta»
- **C11** · Dado E habilitada y A en la lista · Cuando corre la tarea `noche` a las 21:30 del 10-mar-2027 · Entonces A no cambia
  (mismo `status`, sigue con `noche`, sin `vistaPrevia`). Y dado F no habilitada con una marca escrita directo en la base,
  la corrida de las 22:05 no la procesa
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C11 · fuera de la ventana o sin habilitar no procesa»
- **C12** · Dado E habilitada con A y B en la lista · Cuando el operador llama `POST plataforma/orgs/<E>/night-work` con
  `{ habilitado: false, motivo: "Prueba" }` · Entonces A y B quedan sin `noche` y `GET night` responde `{ habilitado: false,
  cola: [] … }`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C12 · deshabilitar quita las marcas»
- **C13** · Dado E habilitada y en la lista G, cuya lectura deja 1 aviso de validación, y H, de una plantilla con `matrixBy` sin
  matriz vigente · Cuando corre la tarea `noche` a las 22:05 · Entonces G queda con `nocheResultado.estado: "con_alertas"`
  y `vistaPrevia` definida. H queda con `estado: "con_alertas"`, sin `vistaPrevia` y con `motivo` igual al texto de RF-58
  que arma `sinMatriz` (empieza con «No hay una matriz vigente para»)
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C13 · con alertas y su motivo»
- **C14** · Dado E habilitada y en la lista J, cuyo único archivo no se puede leer · Cuando corre la tarea `noche` a las 22:05 ·
  Entonces J queda con `nocheResultado` = `{ estado: "no_procesada", motivo: "No pudimos leer ninguno de los archivos. Revisa
  que no estén dañados o protegidos." }` y sin `vistaPrevia`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C14 · no procesada con su motivo»
- **C15** · Dado E habilitada, K marcada a las 05:30 del 11-mar-2027 sin una corrida entre medio, y L marcada a las 09:00 de ese
  día · Cuando corre la tarea `noche` a las 06:05 y otra vez a las 10:05 del 11-mar-2027 · Entonces, tras las 06:05, K tiene
  la línea `proceso iniciado`, queda sin `noche` y con `nocheResultado` = `{ noche: "2027-03-10", estado: "no_procesada",
  motivo: "No alcanzó a procesarse en la noche y pasó a la cola de día." }`. Tras las 10:05, L sigue con `noche` y sin cambios
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C15 · a las 06:00 lo pendiente pasa a la cola de día»
- **C16** · Dado la noche del 10-mar-2027 con A `lista` y J `no_procesada` (ambas marcadas por la editora U) y G `con_alertas`
  (marcada por el editor V) · Cuando corre la tarea `noche` a las 06:05 del 11-mar-2027 y otra vez a las 07:05 · Entonces se
  emite `resumen_noche` una vez a U (`listas: 1`, `alertas: 0`, `noProcesadas: 1`) y una vez a V (`alertas: 1`), con período
  `2027-03-10` y `enlace` terminado en `/inicio`. La segunda corrida no agrega avisos. El catálogo trae `resumen_noche` con
  `{ destinatarios: "usuario", canales: ["correo"], apagable: true, asunto: "Resultado de la noche" }`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C16 · correo resumen de la mañana»
- **C17** · Dado la noche de C16 · Cuando U pide `GET night` a las 08:00 del 11-mar-2027 · Entonces `ultimaNoche` =
  `{ noche: "2027-03-10", listas: [A], conAlertas: [G], noProcesadas: [J con su motivo] }` (cada uno con `jobId` y `nombre`).
  Y dado A con `vistaPrevia` y todo confirmado tras corregir un campo a «Valor Corregido», cuando un editor llama
  `POST jobs/<A>/approve` y la generación termina, entonces `outputs.length === 1`, el texto de esa salida contiene «Valor
  Corregido», A queda sin `vistaPrevia` y el archivo de `vistaPrevia.path` ya no existe en el almacenamiento
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C17 · resultado de la noche y al aprobar se genera de nuevo»
- **C18** · Dado el pack jurídico, una mutuaria con `insumosExigidos: "ode,hoja-resumen"` y una operación que solo tiene la
  ODE · Cuando se llama `pack.missingInputs(job, catalogos)` · Entonces devuelve `[<nombre del tipo hoja-resumen del pack>]`.
  Sin mutuaria elegida y sin archivos, devuelve `[<nombre del tipo ode>]`, el que el pack marca obligatorio
  · **Verifica:** `capausuario_nicho_juridico/lib/pack-noche.test.ts` › «C18 · insumos exigidos que faltan»
- **C19** · Dado `GET night` simulado con `{ habilitado: false }` · Cuando se monta `ParaLaNoche` · Entonces no muestra nada.
  Con `{ habilitado: true, cola: [B, A] }` muestra el título «Para la noche», los nombres en ese orden y, por fila, botones con
  `aria-label` «Subir», «Bajar» y «Quitar». Bajar B llama `PUT night` con `{ jobIds: ["<A>", "<B>"] }`
  · **Verifica:** `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` › «C19 · panel Para la noche»
- **C20** · Dado `ParaLaNoche` con cola [B, A] y `POST night/now` simulado pendiente · Cuando se hace clic en «Ahora» ·
  Entonces, mientras espera, el botón queda deshabilitado con el texto «Procesando…» (U+2026). Si la llamada falla sin red,
  el botón vuelve a «Ahora» habilitado y junto a él se lee «No hay conexión con el servidor. Revisa tu conexión e inténtalo
  de nuevo.»
  · **Verifica:** `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` › «C20 · Ahora con Regla D y error canónico»
- **C21** · Dado `BotonParaLaNoche` de la operación C, la cola [A] y `PUT night` simulado que responde `rechazadas: [{ jobId:
  "<C>", nombre: "Cliente Prueba", faltan: ["Hoja resumen", "Certificado"] }]` · Cuando se hace clic en «Para la noche» ·
  Entonces envía `{ jobIds: ["<A>", "<C>"] }`. En vuelo el botón queda deshabilitado con «Guardando…». Al responder se lee
  «Cliente Prueba no entra a la noche. Faltan: Hoja resumen, Certificado.»
  · **Verifica:** `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` › «C21 · botón Para la noche y faltantes»
- **C22** · Dado `GET night` simulado con la `ultimaNoche` de C17 · Cuando se monta `ResultadoNoche` · Entonces muestra el
  título «Resultado de la noche» y los grupos «Listas», «Con alertas» y «No procesadas», con el motivo de J bajo su nombre.
  Con `ultimaNoche: null` o `habilitado: false` no muestra nada. Si `GET night` falla, muestra el error con «Reintentar» y
  nunca un texto de lista vacía
  · **Verifica:** `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` › «C22 · resultado de la noche en Inicio»
- **C23** · Dado el detalle de empresa de la consola con `trabajoNocturno: false` · Cuando el operador elige «Habilitar
  trabajo nocturno», escribe el motivo «Prueba» y confirma · Entonces se llama `POST plataforma/orgs/<E>/night-work` con
  `{ habilitado: true, motivo: "Prueba" }`. En vuelo el botón de confirmar queda deshabilitado con «Guardando…». Tras el
  éxito, la acción dice «Deshabilitar trabajo nocturno». Sin motivo, confirmar queda deshabilitado, como en las demás
  acciones de `DialogoAccion`
  · **Verifica:** `capa_estructura_sass/src/plataforma/trabajo-nocturno.test.tsx` › «C23 · el operador habilita desde la consola»
- **C24** · Dado bloques que `paginate` reparte en 3 páginas · Cuando se renderiza `DocumentPreview` con
  `marca="Borrador sin revisar"` · Entonces el HTML trae «Borrador sin revisar» exactamente 3 veces, una por página. Sin
  `marca`, el texto no aparece
  · **Verifica:** `capausuario_nicho_juridico/components/app/document-preview.test.tsx` › «C24 · marca en cada página»
- **C25** · Dado el diff de la tanda · Cuando se buscan los montajes en el nicho · Entonces cada comando da al menos 1 línea, y
  el último da 0:
  `grep -c "ResultadoNoche" "capausuario_nicho_juridico/app/(app)/inicio/page.tsx"` ·
  `grep -c "ParaLaNoche" "capausuario_nicho_juridico/app/(app)/operaciones/page.tsx"` ·
  `grep -c "BORRADOR_SIN_REVISAR" "capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx"` ·
  `git diff origin/dev...HEAD -- 'capausuario_nicho_juridico/app/(app)/operaciones/[[]id]/revision/page.tsx' ':(exclude).fabrica' | grep -c '^+.*outputUrl'`
  · **Verifica:** los cuatro comandos (no hay prueba de pantalla de las páginas del nicho: sus pruebas son de `lib/`)

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base: `orgs` (la marca, solo el operador), `jobs` (`noche`, `nocheResultado` y
  `vistaPrevia`, más lo que ya escribe `process`), `bitacora_plataforma`, la bitácora de la empresa, `tareas_corridas` y el
  registro de avisos. En el bucket interno escribe y borra el archivo de la vista previa bajo la carpeta de la operación,
  nunca en la carpeta de entrega. No llama al orquestador. Un correo real sale solo por el aviso `resumen_noche`. En las
  pruebas, el correo es el de consola o va simulado.
- **Riesgo de producto:** una vista previa que llegara a la carpeta o se pudiera descargar rompería RN-11. Lo cubren C9 y C10.
- **Seguridad:** las 4 rutas de empresa con sesión y rol (RO-118, caso en `aislamiento.test.ts`); la del operador con su
  sesión y su lista de IP (`opr(…, true)`); el cuerpo de `PUT night` acotado (RO-110).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts` y `capabase_core/src/api/**` (skill
  `reglas-proyecto`, «revisor-riesgo»). La tanda ya es alta por los bloques 1, 2, 6 y 7.
- **RO-99:** `tareas.test.ts`, `tareas-hora.test.ts`, `avisos-catalogo.test.ts` y `avisos-textos.test.ts` fijan las listas
  completas. Solo se les agrega `noche` o `resumen_noche`, sin fijar el último lugar ni el total, porque otros bloques de la
  tanda (RF-78, carpeta vigilada) también agregan tareas.
- **S1** · Ventana nocturna: corridas con hora de Santiago 22, 23 y 00 a 05. «La noche» = la fecha de Santiago del día en que
  empezó (las corridas de 00 a 05 cuentan para el día anterior). Fuente: RF-80 «desde las 22:00» y «a las 06:00».
- **S2** · Lo pendiente a las 06:00 = lo marcado antes de las 06:00 de ese día que sigue en la lista. Lo marcado de día espera
  la noche siguiente. Si el servidor estuvo caído a las 06:00, lo hace la primera corrida entre 06 y 21. Fuente: RF-80 y RF-28
  (revisión cada hora).
- **S3** · Resultado: `lista` = leída, validada, sin avisos y con vista previa; `con_alertas` = leída con al menos un aviso
  de validación, o sin vista previa por un error con mensaje para la persona (su texto va en `motivo`); `no_procesada` =
  la lectura falló (motivo = el error de la operación) o pasó a la cola de día. Fuente: RF-80 («lo listo, lo que tiene
  alertas y lo no procesado con su motivo»).
- **S4** · Deshabilitar quita las marcas, para que ninguna quede escondida y sin procesar. El resultado de noches anteriores
  se conserva. Es el supuesto más simple (issue.md, Notas).
- **S5** · Puede entrar a la lista cualquier operación que `POST jobs/:id/process` aceptaría. Una sin archivos cae en
  faltantes, por los insumos exigidos (RF-63).
- **S6** · El correo va a quien marcó cada operación (RF-80, «la persona marca»), con un aviso por persona y noche. Enlace a
  `/inicio`. Sin marcas esa noche, no hay correo.
- **S7** · Textos nuevos que la Spec no fija (se corrigen en la revisión, como pide el issue): «Habilitar trabajo nocturno»,
  «Deshabilitar trabajo nocturno», «Resultado de la noche», «Listas», «Con alertas», «No procesadas», «Subir», «Bajar»,
  «Quitar», «Procesando…», «Guardando…», «{nombre} no entra a la noche. Faltan: {lista}.», «No alcanzó a procesarse en la
  noche y pasó a la cola de día.». También el correo: asunto «Resultado de la noche» y cuerpo «Esto dejó la noche del {fecha}
  en {empresa}: {listas} listas, {alertas} con alertas y {noProcesadas} no procesadas. Revisa el detalle en {enlace}.».
  Literales de la Spec: «Para la noche», «Ahora» y «Borrador sin revisar».
- **S8** · La vista previa se arma con el mismo llenado de la plantilla que `generateOne`, pero se guarda aparte, sin
  `deliveryPath` ni versión de salida: no consume número de versión ni aparece en `outputs`. Fuente: RN-11 y RF-80 («al
  aprobar se genera de nuevo»).
- **S9** · Depende del bloque 1 (RF-79): la corrida nocturna y «Ahora» usan el camino de día que ese bloque deja. Si el
  bloque 1 queda PARCIAL, este bloque llama a `process` tal como está hoy y los criterios no cambian.

## 7. Preguntas abiertas
- P1 · ¿Los textos de S7 quedan así? · **Bloquea:** no · **Se resuelve con:** el responsable en la revisión del PR
  (issue.md, Notas: «se resuelve con el supuesto más simple, escrito en la spec»).
- P2 · ¿El correo de la mañana va a quien marcó cada operación (S6) o a los admins de la empresa, como el resumen mensual? ·
  **Bloquea:** no · **Se resuelve con:** Spec RF-80 (no lo dice); queda S6.

## 8. Fuera de la Spec
- El precio aparte del trabajo nocturno (plan §4 y §5.A): es una decisión comercial del responsable. No hay cobro ni plan
  ligado a la marca.
