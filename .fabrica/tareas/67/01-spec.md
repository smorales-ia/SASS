# Spec · bloque 4/8 · trabajo nocturno (tarea 67)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-80 · C1». -->

- **Bloque:** 4/8 · **RF:** RF-80 · **Base:** no

---

<!-- 01-spec-RF-80.md -->
# Spec · tarea 67 · RF-80 · Trabajo nocturno (bloque 4 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Bloque:** 4 «trabajo nocturno»
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas, 26-dic-2026): RF-80 · P1 y P2, INT-1 · P4.

## 1. Objetivo
El operador puede habilitar el trabajo nocturno para una empresa. Esa empresa deja entonces operaciones «Para la noche». Desde las 22:00
(America/Santiago) el servidor las lee, las valida y les deja una vista previa marcada «Borrador sin revisar», que no se
descarga ni llega a la carpeta (RN-11). A las 06:00 lo que quedó pendiente pasa a la cola de día. En la mañana la persona ve
el resultado en Inicio y le llega un correo resumen. Al aprobar, el documento se genera de nuevo desde los datos aprobados.
Lo genérico va al núcleo, sin términos del rubro (ADR-045). El nicho jurídico monta las pantallas y aporta sus insumos exigidos.

## 2. Contexto (fuentes)
- Spec §1.15 · RF-80 (fila completa): apagado por omisión y el operador lo habilita por empresa. La persona marca una o
  varias «Para la noche» (si faltan insumos exigidos no entran y se dice cuáles), las ordena, las quita o las procesa
  «Ahora». Desde las 22:00 se leen, se validan y quedan con la vista previa «Borrador sin revisar» en cada página, sin
  descarga ni carpeta. A las 06:00 lo pendiente pasa a la cola de día. En la mañana, Inicio y un correo resumen muestran lo
  listo, lo que tiene alertas y lo no procesado con su motivo. Al aprobar se genera de nuevo desde los datos aprobados.
  Sin ⚠ en el mapa (fila RF-80).
- Spec §1.13 · RN-11: «Ningún documento llega a la carpeta del cliente ni sale de la app sin la aprobación de una persona con
  rol para aprobar» (el mapa la enuncia también en §1.15). RN-10 (sin matriz vigente no se genera) y RN-12 (solo muestras
  ficticias en las pruebas).
- Spec §1.13 · RF-63 (insumos exigidos por mutuaria; por omisión la ODE) · RF-58 (texto «No hay una matriz vigente para
  {mutuaria} y {proyecto}. Súbela en Plantillas.») · RF-75 (la baja, la purga y la anonimización borran los archivos de la
  operación) · §1.15 · RF-79 (la cola de día, bloque 1 de esta tanda) · RF-77 (el conector de carpeta, bloque 2 de esta tanda).
- Spec RF-16 y RN-04 (acciones del operador con motivo y registro en las dos bitácoras: `capabase_core/src/plataforma/acciones.ts:1-7`)
  · RF-28 (tareas con candado en `tareas_corridas`, revisadas cada hora por el propio servidor) · RF-25, RF-29 y RF-30
  (avisos con texto fijo e idempotencia por período; el rótulo de cada evento en las preferencias es su asunto).
- **Respuestas** (`issue.md` §Respuestas):
  - RF-80 · P1: «sí, los textos quedan así». Los textos que la spec anterior proponía en S7 quedan fijos (C15, C16, C19 a
    C23 y la tabla «Textos» de §5).
  - RF-80 · P2: «a quien marcó cada operación, como en S6». El correo de la mañana va a cada persona que marcó (C16).
  - INT-1 · P4: «sí, se agrega el rótulo "Resultado de la noche"». El evento `resumen_noche` lleva ese rótulo en las
    preferencias de avisos (C26).
  - De otras RF, con efecto aquí: RF-79 · P1 (la cola atiende de a uno por empresa: «Ahora» y el paso de las 06:00
    respetan el orden de la lista, C7 y C15). RF-77 · P2 (la app borra en la carpeta externa solo lo que creó y sigue sin
    cambios; la vista previa nunca llega ahí, C10, y su archivo interno se borra con la baja, C27).
- ADR-050 (cola en la base, tareas revisadas por el propio servidor; lo externo se construye apagado) · ADR-009 (plantilla
  fija: la IA solo lee) · ADR-010 (nada se aprueba ni sale sin una persona) · ADR-045 · ADR-002.
- RO-118 (fila en `RUTAS`, sesión y rol en cada ruta nueva) · RO-110 (cuerpo acotado) · RO-106 (los almacenes cumplen el
  mismo contrato) · RO-99 (un agregado no rompe pruebas viejas), en `docs/brain/reglas/capa-servidor.md` y `tests.md`.
- Plan de cierre (`capa_estructura_sass/06-plan-cierre-tandas.md` §4): «Trabajo nocturno: se construye, apagado, y el
  operador lo habilita: tiene precio aparte»; «Pantallas nuevas: con los componentes existentes, sin pasar por v0».
- issue.md, Notas: «Conectores, trabajo nocturno, Flow y Lemon Squeezy quedan apagados sin sus variables o sin que el
  operador los habilite. Aplica RN-11: ninguna vista previa nocturna sale de la app. Lo que la Spec no dice se resuelve con el
  supuesto más simple, escrito en la spec». Sin dependencias nuevas.
- Código medido (FA-48, 26-dic-2026; ningún bloque de la tanda construido). No existe nada del trabajo nocturno: Grep
  `nocturn|resumen_noche|trabajoNocturno|vistaPrevia` fuera de `.fabrica/` solo da la Spec, su mapa, ADR-050 y el plan.
  - Tareas: son 11 y la última es `resumen_mensual` (`capabase_core/src/tareas/tareas.ts:26-44`). `santiagoDateTime` da
    el día y la hora de Santiago (`tareas.ts:72-76`). Una tarea sin cuerpo en `cuerpos` falla y se reporta (`tareas.ts:137`).
  - Leer y generar: `process` pone `startedAt` y escribe la línea `proceso iniciado` (`capabase_core/src/engine/capabase.ts:2058-2074`).
    `runExtraction` deja `pendiente_revision` con revisión obligatoria (`:2058-2148`). `approve` → `runGeneration` →
    `generateOne` escribe en `salidas/` y, con `deliveryPath`, en la carpeta de entrega (`:2514-2533`, `:2603-2674`).
  - Baja: `deleteJob` → `limpiarTrabajo` borra la carpeta interna del trabajo, `jobDir(j)` (`capabase.ts:1623-1675`, `:1662`).
  - Pantalla: el visor de la app pide los bloques (`api.outputBlocks`, `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx:187`)
    y los pagina (`components/app/document-preview.tsx:23`). `DocBlock` ya tiene `notice` y `pagebreak`
    (`capabase_core/src/types.ts:1405-1411`).
  - Los insumos exigidos se calculan solo en el nicho (`capausuario_nicho_juridico/lib/insumos.ts:29-46`, funciones puras).
  - Avisos: `resumen_mensual` es el modelo de un correo de resumen (`capabase_core/src/tareas/resumen-mensual.ts`,
    `avisos/catalogo.ts:72`, `avisos/textos.ts:128-131`). Los rótulos de las preferencias están en
    `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts:11-33`, que usa `pagina-avisos.tsx:38`.
  - Pruebas que fijan a mano la lista de tareas o de avisos y que `noche` o `resumen_noche` dejarían en rojo (lo midió
    `01-spec-INT-1.md` §2 y §6 y lo confirmé con Grep):
    - tareas: `test/tareas.test.ts:45`, `:212` y `:402`, `test/tareas-hora.test.ts:23`, `test/registro-errores.test.ts:285`,
      `test/respaldo.test.ts:152` y `test/integracion-cierre4.test.ts:329`;
    - avisos: `test/avisos-catalogo.test.ts:38`, `:46` y `:47`, `test/avisos-textos.test.ts:57`,
      `test/avisos-preferencias.test.ts:39`, `:42`, `:130` y `:230`, y `test/integracion-cuentas.test.ts:435` y `:452`.
- Specs hermanas (todas en `.fabrica/tareas/67/`): `01-spec-RF-79.md` §3 NO deja a esta RF el horario nocturno
  («→ #67 RF-80, bloque 4»), y está en el SÍ. `01-spec-RF-76.md` §3 NO, `01-spec-RF-81.md` S3 y `01-spec-RF-82.md` §3 NO
  dejan aquí la vista previa nocturna. `01-spec-INT-1.md` usa la «Forma fijada» de §5 tal cual. Grep `→ #67`: no hay nada
  más para esta RF.

## 3. Alcance
**SÍ**
- Núcleo: marca de empresa `Org.trabajoNocturno` (ausente = apagado). Solo la cambia el operador con la acción nueva
  `POST plataforma/orgs/:id/night-work` (`{ habilitado, motivo }`). El motivo es obligatorio y la acción deja una fila en la
  bitácora de plataforma y otra en la de la empresa (patrón de RF-16). Un admin no la cambia por `PATCH settings`. El detalle
  de la empresa en la consola la muestra. Deshabilitar quita las marcas «Para la noche» de sus operaciones (S4).
- Núcleo: cuatro rutas de empresa nuevas:
  - `GET night`: si está habilitado, la lista ordenada y el resultado de la última noche;
  - `PUT night` (rol editor): reemplaza la lista ordenada, así que marca, ordena y quita en una sola llamada;
  - `POST night/now` (rol editor): procesa ya la lista, en su orden, por el camino de día;
  - `GET jobs/:id/night-preview` (cualquier rol de la empresa): los bloques de la vista previa.

  Con el trabajo nocturno apagado, `PUT night`, `POST night/now` y `GET jobs/:id/night-preview` responden 404 «Ruta no
  encontrada». Con la cuenta suspendida, las mutaciones responden 402, como `POST jobs/:id/process`.
- Núcleo: el pack puede declarar `missingInputs(job, catalogos)`, que devuelve los nombres de los insumos exigidos que
  faltan. Una operación con faltantes no entra a la lista y la respuesta dice cuáles. Si el pack no lo declara, no falta nada.
- Núcleo: tarea horaria `noche` en la lista de RF-28. Entre las 22:00 y las 05:59 de Santiago procesa, en su orden, lo
  marcado de las empresas habilitadas:
  - lee y valida como `process`, y deja una vista previa (`Job.vistaPrevia`) fuera de `job.outputs`, guardada dentro de la
    carpeta interna del trabajo (S8);
  - los bloques llevan el `notice` «Borrador sin revisar» al inicio y después de cada `pagebreak`;
  - no escribe nada en la carpeta de entrega;
  - a cada operación le anota `Job.nocheResultado`: `lista`, `con_alertas` o `no_procesada`, con su motivo.
- Núcleo: en su primera corrida desde las 06:00, la tarea pasa por el camino de día cada operación marcada antes de las 06:00
  de ese día que siga en la lista. Ese camino es `process`, que el bloque 1 hace pasar por la cola de RF-79. La operación
  queda `no_procesada`, con su motivo. Después la tarea emite el aviso `resumen_noche` a cada persona que marcó: solo correo,
  apagable y con período = la noche.
- Paquete: el rótulo «Resultado de la noche» de `resumen_noche` en las preferencias de avisos (Respuesta INT-1 · P4).
- Núcleo: al aprobar, la generación sale de los datos aprobados (camino actual de `approve`) y se borran el campo de la vista
  previa y su archivo. La baja de la operación (`DELETE jobs/:id`) también borra ese archivo (RF-75).
- Paquete `capa_estructura_sass/`, con Regla D y los mensajes canónicos:
  - el panel «Para la noche»: lista con subir, bajar, quitar y «Ahora»;
  - el botón «Para la noche» de una fila;
  - la sección «Resultado de la noche» de Inicio;
  - en el detalle de empresa de la consola, la acción «Habilitar trabajo nocturno» / «Deshabilitar trabajo nocturno», con motivo.
- Nicho jurídico:
  - `missingInputs` en `lib/pack.ts`, con las funciones de `lib/insumos.ts` y sin reescribirlas;
  - monta el panel y el botón en Operaciones, la sección en Inicio y la vista previa en Revisión;
  - `DocumentPreview` acepta una `marca` que pinta en cada página.
- Pruebas que ya fijan a mano la lista de tareas o de avisos (§2): se les agrega `noche` o `resumen_noche` (RO-99). No se
  quita nada de lo que miden. Las que fijan el último lugar o el total pasan a medir que la tarea o el evento está incluido.

**NO**
- La cola persistente, sus reintentos (1 + 3, Respuesta RF-79 · P2), el bloqueo entre servidores y el reparto entre empresas
  quedan en el bloque 1 de esta tanda (RF-79). Aquí solo se llama al camino de día que ese bloque deja.
- El conector de carpeta, el borrado en la carpeta externa (Respuesta RF-77 · P2) y el reintento de 5 veces quedan en el
  bloque 2 de esta tanda (RF-76 y RF-77). Aquí solo se garantiza que la vista previa no lo llama.
- El precio del trabajo nocturno y su cobro (plan §5.A, «decisión comercial»): habilitar no cambia el plan ni crea un cobro.
- Cambiar los estados del trabajo (`JobStatus`), la pantalla de una operación fuera de Revisión, la descarga de las salidas
  aprobadas o el cupo de operaciones del plan (RF-56): una operación procesada de noche cuenta igual que una de día.
- Una ruta para que el operador vea la lista de una empresa, o un horario distinto de 22:00 y 06:00 por empresa.
- Pantallas del nicho genérico. El núcleo y los componentes quedan genéricos, pero el genérico no los monta.
- Refactor de `runExtraction`, `runGeneration`, `generateOne` o `limpiarTrabajo` más allá de lo que necesita la vista
  previa sin entrega.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/noche/noche.ts` | crear | lista «Para la noche» (marcar, ordenar, quitar, faltantes), «Ahora», corrida nocturna, paso a la cola de día, resultado y resumen |
| `capabase_core/src/types.ts` | modificar | `Org.trabajoNocturno`, `Job.noche`, `Job.nocheResultado`, `Job.vistaPrevia`, `Pack.missingInputs`, `DetalleEmpresa.trabajoNocturno`, tipos de `GET night` y `PUT night` |
| `capabase_core/src/engine/capabase.ts` | modificar | métodos de las rutas nuevas, vista previa sin entrega dentro de la carpeta del trabajo, aprobar borra la vista previa, cuerpo de la tarea `noche` |
| `capabase_core/src/tareas/tareas.ts` | modificar | tarea horaria `noche` (al final de `TAREAS`) |
| `capabase_core/src/avisos/catalogo.ts` | modificar | evento `resumen_noche` (usuario, solo correo, apagable) |
| `capabase_core/src/avisos/textos.ts` | modificar | asunto y cuerpo de `resumen_noche` |
| `capabase_core/src/plataforma/acciones.ts` | modificar | acción `trabajoNocturno` del operador con motivo y las dos bitácoras |
| `capabase_core/src/plataforma/consola.ts` | modificar | `trabajoNocturno` en el detalle de la empresa |
| `capabase_core/src/api/rutas.ts` | modificar | filas de `GET night`, `PUT night`, `POST night/now`, `GET jobs/:id/night-preview` y `POST plataforma/orgs/:id/night-work` |
| `capabase_core/src/api/handler.ts` | modificar | casos de las rutas nuevas |
| `capabase_core/src/client.ts` | modificar | métodos del SDK y la constante `BORRADOR_SIN_REVISAR` |
| `capabase_core/test/trabajo-nocturno.test.ts` | crear | pruebas de C1 a C17 y C27 |
| `capabase_core/test/aislamiento.test.ts` | modificar | casos de las 4 rutas de empresa nuevas (lo exige la propia prueba) |
| `capabase_core/test/tareas.test.ts` | modificar | agregar `noche` a las listas esperadas (`:45`, `:212`, `:402`; RO-99) |
| `capabase_core/test/tareas-hora.test.ts` | modificar | agregar `noche` a la lista esperada (`:23`) |
| `capabase_core/test/registro-errores.test.ts` | modificar | agregar `noche` a los cuerpos de C12 (`:285`) |
| `capabase_core/test/respaldo.test.ts` | modificar | excluir `noche` como ya excluye las tareas posteriores a la lista base (`:152`) |
| `capabase_core/test/integracion-cierre4.test.ts` | modificar | `TAREAS.at(-1)` (`:329`) pasa a «`TAREAS` contiene `resumen_mensual`» |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | agregar `resumen_noche` a las listas esperadas (`:38`, `:46`, `:47`) |
| `capabase_core/test/avisos-textos.test.ts` | modificar | agregar `resumen_noche` a la lista esperada (`:57`) |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | agregar `resumen_noche` a las listas (`:39`, `:42`) y sumar 1 a la cuenta de `:230` |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | agregar `resumen_noche` a las listas de apagables y no bloqueados (`:435`, `:452`) |
| `capa_estructura_sass/src/marco/trabajo-nocturno.tsx` | crear | `ParaLaNoche`, `BotonParaLaNoche` y `ResultadoNoche` |
| `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` | crear | pruebas de C19 a C22 |
| `capa_estructura_sass/src/marco/index.ts` | modificar | exportar las tres piezas |
| `capa_estructura_sass/src/plataforma/detalle-empresa.tsx` | modificar | acción habilitar / deshabilitar trabajo nocturno con motivo |
| `capa_estructura_sass/src/plataforma/trabajo-nocturno.test.tsx` | crear | prueba de C23 |
| `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` | modificar | rótulo de `resumen_noche` (C26) |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` | modificar | prueba de C26 |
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
- `Org.trabajoNocturno?: { habilitado: boolean; cambiadoEn: string }`
- `Job.noche?: { orden: number; marcadaPor: string /* id de usuario */; marcadaEn: string }`
- `Job.nocheResultado?: { noche: string /* AAAA-MM-DD de Santiago del día en que empezó la noche */; estado: "lista" |
  "con_alertas" | "no_procesada"; motivo?: string }`
- `Job.vistaPrevia?: { id: string; path: string; createdAt: string; hash: string }`
- `GET night` → `{ habilitado: boolean; cola: { jobId: string; nombre: string; orden: number }[]; ultimaNoche: null | {
  noche: string; listas: { jobId: string; nombre: string }[]; conAlertas: { jobId: string; nombre: string; motivo?: string
  }[]; noProcesadas: { jobId: string; nombre: string; motivo: string }[] } }`
- `PUT night`: cuerpo `{ jobIds: string[] }` → `{ cola; rechazadas: { jobId: string; nombre: string; faltan: string[] }[] }`

**Textos** (Respuesta RF-80 · P1: «sí, los textos quedan así»). Los fija la respuesta: «Habilitar trabajo nocturno»,
«Deshabilitar trabajo nocturno», «Resultado de la noche», «Listas», «Con alertas», «No procesadas», «Subir», «Bajar»,
«Quitar», «Procesando…», «Guardando…», «{nombre} no entra a la noche. Faltan: {lista}.» y «No alcanzó a procesarse en la
noche y pasó a la cola de día.». El correo `resumen_noche` lleva el asunto «Resultado de la noche» y el cuerpo «Esto dejó la
noche del {fecha} en {empresa}: {listas} listas, {alertas} con alertas y {noProcesadas} no procesadas. Revisa el detalle en
{enlace}.». Los literales «Para la noche», «Ahora» y «Borrador sin revisar» son de la Spec (RF-80).

Las horas son de America/Santiago. Marzo de 2027 está en UTC−3, así que 22:05 del 10-mar-2027 es `2027-03-11T01:05:00Z`.
«Pack de prueba» = un pack con una plantilla fija `review: "required"` de `renderBlocks`, con un `pagebreak` y `deliveryPath`
definido, y datos ficticios («Cliente Prueba», RN-12).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado una empresa recién creada (sin `trabajoNocturno`) y una sesión de editor · Cuando pide `GET night` y después
  `PUT night` con `{ jobIds: ["<A>"] }` · Entonces `GET night` responde 200 `{ habilitado: false, cola: [], ultimaNoche: null }`
  y `PUT night` responde 404 `{ error: "Ruta no encontrada" }`. La operación A queda sin `noche`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C1 · apagado por omisión»
- **C2** · Dado la empresa E sin `trabajoNocturno` y una sesión de operador · Cuando llama `POST plataforma/orgs/<E>/night-work`
  con `{ habilitado: true, motivo: "Prueba de habilitación" }` · Entonces:
  - responde 200 y el registro de `orgs` de E queda con `trabajoNocturno.habilitado === true`;
  - `bitacora_plataforma` suma 1 fila con `accion: "night-work"`, `orgId: E` y ese motivo, y la bitácora de E suma 1 fila
    con el motivo;
  - `GET plataforma/orgs/<E>` trae `trabajoNocturno: true`;
  - sin `motivo`, responde lo mismo que `POST plataforma/orgs/<E>/suspend` sin motivo (400, mismo cuerpo) y no escribe nada
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C2 · el operador lo habilita con motivo»
- **C3** · Dado la empresa E sin `trabajoNocturno` y una sesión de admin de E · Cuando llama `PATCH settings` con
  `{ trabajoNocturno: { habilitado: true } }` y también `POST plataforma/orgs/<E>/night-work` · Entonces `GET night` sigue
  en `habilitado: false`. La ruta del operador responde a esa sesión con el mismo status que `POST plataforma/orgs/<E>/suspend`
  con la misma sesión
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C3 · un admin no lo habilita»
- **C4** · Dado E habilitada y las operaciones A y B con archivos y sin faltantes · Cuando un editor llama `PUT night` con
  `{ jobIds: ["<B>", "<A>"] }` y después con `{ jobIds: ["<A>"] }` · Entonces:
  - la primera llamada responde 200 con `cola` = B (orden 1) y A (orden 2) y `rechazadas: []`, y B queda con
    `noche.marcadaPor` = id del editor;
  - tras la segunda, `GET night` trae solo A (orden 1) y B queda sin `noche`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C4 · marcar, ordenar y quitar»
- **C5** · Dado E habilitada y el pack de prueba con `missingInputs`, que devuelve `["Hoja resumen"]` para la operación C y `[]`
  para A · Cuando un editor llama `PUT night` con `{ jobIds: ["<A>", "<C>"] }` · Entonces responde 200 con `cola` = solo A y
  `rechazadas: [{ jobId: "<C>", nombre: "<nombre de C>", faltan: ["Hoja resumen"] }]`. C queda sin `noche`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C5 · con insumos faltantes no entra y dice cuáles»
- **C6** · Dado E habilitada · Cuando una sesión de lector llama `PUT night` y `POST night/now`, y un editor de E con la cuenta
  suspendida llama `PUT night` · Entonces:
  - el lector recibe el mismo status y cuerpo que `POST jobs/<A>/process` con esa sesión (403);
  - el editor de la cuenta suspendida recibe el mismo status y cuerpo que `POST jobs/<A>/process` en ese estado (402);
  - ninguna operación cambia;
  - `PUT night` con un id de otra empresa responde 404, como `GET jobs/<id>` con ese id
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C6 · rol, cuenta suspendida y aislamiento»
- **C7** · Dado E habilitada y la lista B (1), A (2) · Cuando un editor llama `POST night/now` · Entonces responde 200. B y A
  reciben en su historia la línea `proceso iniciado`, primero B y después A, y las dos quedan sin `noche`. `GET night` trae
  `cola: []`. La cola de RF-79 atiende de a uno por empresa (Respuesta RF-79 · P1)
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C7 · Ahora procesa la lista en su orden»
- **C8** · Dado E habilitada, el pack de prueba y A en la lista, con un archivo legible sin avisos de validación · Cuando corre
  la tarea `noche` a las 22:05 del 10-mar-2027 y termina · Entonces A queda:
  - en `pendiente_revision` con sus datos leídos;
  - con `vistaPrevia` definida, `outputs.length === 0` y sin `noche`;
  - con `nocheResultado` = `{ noche: "2027-03-10", estado: "lista" }`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C8 · la noche lee, valida y deja la vista previa»
- **C9** · Dado A tras la corrida de C8 · Cuando un lector de E pide `GET jobs/<A>/night-preview` · Entonces responde 200 con
  bloques cuyo primer bloque es `{ type: "notice", text: "Borrador sin revisar" }` y cuyo bloque siguiente a cada `pagebreak`
  es ese mismo `notice`. Una operación sin `vistaPrevia` responde 404
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C9 · Borrador sin revisar en cada página»
- **C10** · Dado la corrida de C8 con el almacenamiento espiado · Cuando termina y después se pide
  `GET jobs/<A>/outputs/<vistaPrevia.id>?format=pdf`, `?format=docx` y `GET jobs/<A>/outputs/latest?format=docx` ·
  Entonces la corrida no hizo ningún `put` bajo `orgFolderRoot(E)` ni llamó al conector de carpeta de RF-77, y las tres
  respuestas son 404 `{ error: "El documento generado no existe" }` (RN-11)
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C10 · la vista previa no se descarga ni llega a la carpeta»
- **C11** · Dado E habilitada y A en la lista · Cuando corre la tarea `noche` a las 21:30 del 10-mar-2027 · Entonces A no cambia
  (mismo `status`, sigue con `noche`, sin `vistaPrevia`). Y dado F no habilitada, con una marca escrita directo en la base,
  la corrida de las 22:05 no la procesa
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C11 · fuera de la ventana o sin habilitar no procesa»
- **C12** · Dado E habilitada con A y B en la lista · Cuando el operador llama `POST plataforma/orgs/<E>/night-work` con
  `{ habilitado: false, motivo: "Prueba" }` · Entonces A y B quedan sin `noche` y `GET night` responde `{ habilitado: false,
  cola: [] … }`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C12 · deshabilitar quita las marcas»
- **C13** · Dado E habilitada y en la lista G y H. La lectura de G deja 1 aviso de validación. H es de una plantilla con
  `matrixBy` sin matriz vigente · Cuando corre la tarea `noche` a las 22:05 · Entonces:
  - G queda con `nocheResultado.estado: "con_alertas"` y `vistaPrevia` definida;
  - H queda con `estado: "con_alertas"`, sin `vistaPrevia` y con `motivo` igual al texto de RF-58 que arma `sinMatriz`
    (empieza con «No hay una matriz vigente para»)
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C13 · con alertas y su motivo»
- **C14** · Dado E habilitada y en la lista J, cuyo único archivo no se puede leer · Cuando corre la tarea `noche` a las 22:05 ·
  Entonces J queda sin `vistaPrevia` y con `nocheResultado` = `{ estado: "no_procesada", motivo: "No pudimos leer ninguno de
  los archivos. Revisa que no estén dañados o protegidos." }`
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C14 · no procesada con su motivo»
- **C15** · Dado E habilitada, K marcada a las 05:30 del 11-mar-2027 sin una corrida entre medio, y L marcada a las 09:00 de ese
  día · Cuando corre la tarea `noche` a las 06:05 y otra vez a las 10:05 del 11-mar-2027 · Entonces:
  - tras las 06:05, K tiene la línea `proceso iniciado`, queda sin `noche` y con `nocheResultado` = `{ noche: "2027-03-10",
    estado: "no_procesada", motivo: "No alcanzó a procesarse en la noche y pasó a la cola de día." }`;
  - tras las 10:05, L sigue con `noche` y sin cambios
  · **Respuesta:** issue.md §Respuestas RF-80 · P1
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C15 · a las 06:00 lo pendiente pasa a la cola de día»
- **C16** · Dado la noche del 10-mar-2027 con A `lista` y J `no_procesada` (las dos marcadas por la editora U) y G `con_alertas`
  (marcada por el editor V), con E llamada «Empresa Prueba» · Cuando corre la tarea `noche` a las 06:05 del 11-mar-2027 y
  otra vez a las 07:05 · Entonces:
  - se emite `resumen_noche` una vez a U (`listas: 1`, `alertas: 0`, `noProcesadas: 1`) y una vez a V (`alertas: 1`), y a
    nadie más (ni a los admins de E que no marcaron), con período `2027-03-10` y `enlace` terminado en `/inicio`;
  - la segunda corrida no agrega avisos;
  - el catálogo trae `resumen_noche` con `{ destinatarios: "usuario", canales: ["correo"], apagable: true, asunto:
    "Resultado de la noche" }`;
  - el correo de U tiene el asunto «Resultado de la noche» y su cuerpo contiene «en Empresa Prueba: 1 listas, 0 con
    alertas y 1 no procesadas. Revisa el detalle en»
  · **Respuesta:** issue.md §Respuestas RF-80 · P1 y RF-80 · P2
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C16 · correo resumen de la mañana»
- **C17** · Dado la noche de C16 · Cuando U pide `GET night` a las 08:00 del 11-mar-2027 · Entonces `ultimaNoche` =
  `{ noche: "2027-03-10", listas: [A], conAlertas: [G], noProcesadas: [J con su motivo] }`, cada uno con `jobId` y `nombre`.
  Y dado A con `vistaPrevia` y todo confirmado tras corregir un campo a «Valor Corregido» · Cuando un editor llama
  `POST jobs/<A>/approve` y la generación termina · Entonces:
  - `outputs.length === 1` y el texto de esa salida contiene «Valor Corregido»;
  - A queda sin `vistaPrevia` y el archivo de `vistaPrevia.path` ya no existe en el almacenamiento
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C17 · resultado de la noche y al aprobar se genera de nuevo»
- **C18** · Dado el pack jurídico, una mutuaria con `insumosExigidos: "ode,hoja-resumen"` y una operación que solo tiene la
  ODE · Cuando se llama `pack.missingInputs(job, catalogos)` · Entonces devuelve `[<nombre del tipo hoja-resumen del pack>]`.
  Sin mutuaria elegida y sin archivos, devuelve `[<nombre del tipo ode>]`, el que el pack marca obligatorio
  · **Verifica:** `capausuario_nicho_juridico/lib/pack-noche.test.ts` › «C18 · insumos exigidos que faltan»
- **C19** · Dado `GET night` simulado con `{ habilitado: false }` · Cuando se monta `ParaLaNoche` · Entonces no muestra nada.
  Con `{ habilitado: true, cola: [B, A] }` muestra:
  - el título «Para la noche» y los nombres en ese orden;
  - en cada fila, botones con `aria-label` «Subir», «Bajar» y «Quitar».

  Bajar B llama `PUT night` con `{ jobIds: ["<A>", "<B>"] }`
  · **Respuesta:** issue.md §Respuestas RF-80 · P1
  · **Verifica:** `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` › «C19 · panel Para la noche»
- **C20** · Dado `ParaLaNoche` con la cola [B, A] y `POST night/now` simulado pendiente · Cuando se hace clic en «Ahora» ·
  Entonces, mientras espera, el botón queda deshabilitado con el texto «Procesando…» (U+2026). Si la llamada falla sin red,
  el botón vuelve a «Ahora» habilitado y junto a él se lee «No hay conexión con el servidor. Revisa tu conexión e inténtalo
  de nuevo.»
  · **Respuesta:** issue.md §Respuestas RF-80 · P1
  · **Verifica:** `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` › «C20 · Ahora con Regla D y error canónico»
- **C21** · Dado `BotonParaLaNoche` de la operación C, la cola [A] y `PUT night` simulado, que responde `rechazadas: [{ jobId:
  "<C>", nombre: "Cliente Prueba", faltan: ["Hoja resumen", "Certificado"] }]` · Cuando se hace clic en «Para la noche» ·
  Entonces:
  - envía `{ jobIds: ["<A>", "<C>"] }`;
  - mientras espera, el botón queda deshabilitado con «Guardando…»;
  - al responder se lee «Cliente Prueba no entra a la noche. Faltan: Hoja resumen, Certificado.»
  · **Respuesta:** issue.md §Respuestas RF-80 · P1
  · **Verifica:** `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` › «C21 · botón Para la noche y faltantes»
- **C22** · Dado `GET night` simulado con la `ultimaNoche` de C17 · Cuando se monta `ResultadoNoche` · Entonces muestra el
  título «Resultado de la noche» y los grupos «Listas», «Con alertas» y «No procesadas», con el motivo de J bajo su nombre.
  Con `ultimaNoche: null` o `habilitado: false` no muestra nada. Si `GET night` falla, muestra el error con «Reintentar» y
  nunca un texto de lista vacía
  · **Respuesta:** issue.md §Respuestas RF-80 · P1
  · **Verifica:** `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` › «C22 · resultado de la noche en Inicio»
- **C23** · Dado el detalle de empresa de la consola con `trabajoNocturno: false` · Cuando el operador elige «Habilitar
  trabajo nocturno», escribe el motivo «Prueba» y confirma · Entonces:
  - se llama `POST plataforma/orgs/<E>/night-work` con `{ habilitado: true, motivo: "Prueba" }`;
  - mientras espera, el botón de confirmar queda deshabilitado con «Guardando…»;
  - tras el éxito, la acción dice «Deshabilitar trabajo nocturno»;
  - sin motivo, confirmar queda deshabilitado, como en las demás acciones de `DialogoAccion`
  · **Respuesta:** issue.md §Respuestas RF-80 · P1
  · **Verifica:** `capa_estructura_sass/src/plataforma/trabajo-nocturno.test.tsx` › «C23 · el operador habilita desde la consola»
- **C24** · Dado bloques que `paginate` reparte en 3 páginas · Cuando se renderiza `DocumentPreview` con
  `marca="Borrador sin revisar"` · Entonces el HTML trae «Borrador sin revisar» exactamente 3 veces, una por página. Sin
  `marca`, el texto no aparece
  · **Verifica:** `capausuario_nicho_juridico/components/app/document-preview.test.tsx` › «C24 · marca en cada página»
- **C25** · Dado el diff de la tanda · Cuando se buscan los montajes en el nicho con estos cuatro comandos · Entonces cada uno
  de los tres primeros da al menos 1 línea y el último da 0:
  - `grep -c "ResultadoNoche" "capausuario_nicho_juridico/app/(app)/inicio/page.tsx"`
  - `grep -c "ParaLaNoche" "capausuario_nicho_juridico/app/(app)/operaciones/page.tsx"`
  - `grep -c "BORRADOR_SIN_REVISAR" "capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx"`
  - `git diff origin/dev...HEAD -- 'capausuario_nicho_juridico/app/(app)/operaciones/[[]id]/revision/page.tsx' ':(exclude).fabrica' | grep -c '^+.*outputUrl'`
  · **Verifica:** los cuatro comandos. Las páginas del nicho no tienen prueba de pantalla: sus pruebas son de `lib/`
- **C26** · Dado las preferencias de avisos con el evento `resumen_noche` · Cuando se muestran · Entonces su rótulo es
  «Resultado de la noche», y no el nombre legible «Resumen noche»
  · **Respuesta:** issue.md §Respuestas INT-1 · P4
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` › «C26 · rótulo del resultado de la noche»
- **C27** · Dado A con `vistaPrevia` tras la corrida de C8 · Cuando un editor llama `DELETE jobs/<A>` · Entonces responde 200
  `{ ok: true }` y el archivo de `vistaPrevia.path` ya no existe en el almacenamiento (RF-75). Además, `vistaPrevia.path`
  no empieza con `orgFolderRoot(E)` (RN-11)
  · **Verifica:** `capabase_core/test/trabajo-nocturno.test.ts` › «C27 · la baja borra la vista previa»

Camino de error: C1 (404), C2 (400 sin motivo), C3 y C6 (403, 402 y 404 con los textos del núcleo), C13 y C14 (motivos
literales), C20 (sin red, con el mensaje canónico), C22 (error de carga con «Reintentar»). Regla D: C20, C21 y C23.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base: `orgs` (la marca, solo el operador), `jobs` (`noche`, `nocheResultado` y
  `vistaPrevia`, más lo que ya escribe `process`), `bitacora_plataforma`, la bitácora de la empresa, `tareas_corridas` y el
  registro de avisos. En el bucket interno escribe y borra el archivo de la vista previa dentro de la carpeta del trabajo,
  nunca en la carpeta de entrega. No llama al orquestador. **Irreversible:** el correo `resumen_noche` a cada persona que
  marcó (Respuesta RF-80 · P2) es lo único que sale de la app. En las pruebas, el correo es el de consola o va simulado.
- **Riesgo de producto:** una vista previa que llegara a la carpeta o se pudiera descargar rompería RN-11. Lo cubren C9, C10
  y C27.
- **Seguridad:** las 4 rutas de empresa con sesión y rol (RO-118, caso en `aislamiento.test.ts`); la del operador con su
  sesión y su lista de IP (`opr(…, true)`); el cuerpo de `PUT night` acotado (RO-110).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts` y `capabase_core/src/api/**` (skill
  `reglas-proyecto`, «revisor-riesgo»). La tanda ya es alta por los bloques 1, 2, 6 y 7. Sin auto-merge.
- **RO-99:** las pruebas de §4 que fijan listas solo suman `noche` o `resumen_noche`. Las que fijaban el último lugar o el
  total pasan a «contiene», porque otros bloques de la tanda también agregan tareas y avisos (RF-77 y RF-78:
  `01-spec-INT-1.md` §6, que da 28 eventos al cerrar la tanda). Con los bloques en serie, el bloque 4 deja 28 en
  `avisos-preferencias.test.ts:230` si los bloques 2 y 3 ya sumaron los suyos. Si no, suma 1 a lo que encuentre.
- **Comandos sin correr:** este redactor no tiene consola en esta pasada. Los `grep` y `git diff` de C25 siguen la forma de
  los de las specs hermanas (`01-spec-RF-78.md` C22). El probador los corre antes de construir.
- **S1** · Ventana nocturna: corridas con hora de Santiago 22, 23 y de 00 a 05. «La noche» es la fecha de Santiago del día en
  que empezó: las corridas de 00 a 05 cuentan para el día anterior. Fuente: RF-80, «desde las 22:00» y «a las 06:00».
- **S2** · Lo pendiente a las 06:00 es lo marcado antes de las 06:00 de ese día que sigue en la lista. Lo marcado de día
  espera la noche siguiente. Si el servidor estuvo caído a las 06:00, lo hace la primera corrida entre las 06 y las 21.
  Fuente: RF-80 y RF-28 (revisión cada hora).
- **S3** · Resultado. Fuente: RF-80, «lo listo, lo que tiene alertas y lo no procesado con su motivo».
  - `lista`: leída, validada, sin avisos y con vista previa.
  - `con_alertas`: leída con al menos un aviso de validación, o sin vista previa por un error con mensaje para la persona
    (su texto va en `motivo`).
  - `no_procesada`: la lectura falló (el motivo es el error de la operación) o pasó a la cola de día.
- **S4** · Deshabilitar quita las marcas, para que ninguna quede escondida y sin procesar. El resultado de noches anteriores
  se conserva. Es el supuesto más simple (issue.md, Notas).
- **S5** · Puede entrar a la lista cualquier operación que `POST jobs/:id/process` aceptaría. Una sin archivos cae en
  faltantes, por los insumos exigidos (RF-63).
- **S6** · La vista previa se arma con el mismo llenado de la plantilla que `generateOne`, pero se guarda aparte, sin
  `deliveryPath` ni versión de salida: no consume número de versión ni aparece en `outputs`. Fuente: RN-11 y RF-80 («al
  aprobar se genera de nuevo»).
- **S7** · Depende del bloque 1 (RF-79): la corrida nocturna y «Ahora» usan el camino de día que ese bloque deja, de a uno
  por empresa (Respuesta RF-79 · P1). Si el bloque 1 queda PARCIAL, este bloque llama a `process` tal como está hoy y los
  criterios no cambian.
- **S8** · El archivo de la vista previa va dentro de la carpeta interna del trabajo (`jobDir`). Así la baja, la purga y la
  anonimización de RF-75 lo borran con `limpiarTrabajo` (`capabase.ts:1662`), sin código nuevo de limpieza. Fuente: RF-75 y
  RN-11. La Respuesta RF-77 · P2 trata solo la carpeta externa, adonde la vista previa nunca llega (C10).

## 7. Preguntas abiertas
Ninguna. Las dos de la spec anterior (RF-80 · P1, textos; RF-80 · P2, destinatario del correo) y la que INT-1 dejaba a
esta RF (INT-1 · P4, rótulo en las preferencias) están respondidas en `issue.md` §Respuestas y aplicadas en C15, C16, C19 a
C23 y C26.

## 8. Fuera de la Spec
- El precio aparte del trabajo nocturno (plan §4 y §5.A): es una decisión comercial del responsable. No hay cobro ni plan
  ligado a la marca.
