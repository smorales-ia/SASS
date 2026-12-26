# Spec · bloque 8/8 · integración (tarea 67)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 8/8 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 67 · INT-1 · Integración de la tanda «cierre 5 · carpeta del cliente, cola nocturna y envíos» (bloque 8)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, paquete `@capabase/estructura` y nicho jurídico) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 (tanda, `· solo INT-1`, bloque 8 de 8)
- **Rehecha con las «Respuestas» del issue** (`· respuestas: issue.md`, DF-047): INT-1 · P1 a P4, y las de las demás RF que
  cambian lo que esta spec une (RF-43 · P0, RF-44 · P0 y P3, RF-77 · P2 y P3, RF-79 · P1 y P2, RF-82 · P2 y P3). Las nueve
  specs de la tanda están `Estado: LISTA`, así que esta versión suma Flow (RF-43) y Lemon Squeezy (RF-44).
- **Esta pasada** se alinea con `01-spec-RF-78.md`, reescrita después de la versión anterior de INT-1: su S7 identifica
  un archivo por proveedor, `id` y `tamano` del listado de RF-77 (S20 y C27, sin fecha de modificación). Eso cierra la
  P1 técnica de la versión anterior. RF-78 conserva su numeración C1–C26, así que las citas de abajo no cambian. Esta
  spec renumera solo su §7.

## 1. Objetivo
Probar juntos, sobre un mismo motor, los caminos que los bloques 1 a 7 construyen por separado. Leer y generar pasan por
la cola. Una carpeta caída o vencida no tumba la generación. La carpeta vigilada lee la interna o OneDrive sin tocar lo
que dejó el cliente, y la noche procesa lo que crea. La vista previa nocturna no sale de la app; al aprobar, el documento
llega a la carpeta conectada y se puede enviar a la notaría. Una corrección repetida se vuelve equivalencia y llega al
documento. La baja y la retención se llevan lo de cada bloque. Con Flow y con Lemon Squeezy, una empresa contrata, paga,
cancela y, según el proveedor, reanuda o no. Lo notan el admin, el editor y el lector de una empresa, y el operador.

## 2. Contexto (fuentes)
- **Specs de la tanda** (todas `Estado: LISTA`, leídas el 26-dic-2026 en su versión rehecha con las respuestas):
  `01-spec-RF-79.md` (bloque 1, base), `01-spec-RF-76.md` y `01-spec-RF-77.md` (bloque 2), `01-spec-RF-78.md` (bloque 3),
  `01-spec-RF-80.md` (bloque 4), `01-spec-RF-81.md` y `01-spec-RF-82.md` (bloque 5), `01-spec-RF-43.md` (bloque 6) y
  `01-spec-RF-44.md` (bloque 7). Cada criterio de abajo cita los que une («RF-xx · Cn»), con la numeración de esas versiones.
- **Respuestas** (`issue.md` §Respuestas) que esta spec aplica:
  - INT-1 · P1: RF-76 · C17 se reescribió como «`TAREAS` no suma ninguna tarea de RF-76»; la lista final de la tanda la
    mide C23.
  - INT-1 · P2: RF-78 · C22 se reescribió como «RF-78 no suma filas a `RUTAS`» más el `git diff` de los `package.json` y
    el lockfile; la lista final de `RUTAS` la mide C23 y las dependencias, C24.
  - INT-1 · P3: con OneDrive conectado, la carpeta de entrada se lee en OneDrive, dentro de la carpeta elegida, solo
    lectura; con Google Drive no se ofrece («La carpeta vigilada todavía no funciona con Google Drive.»); sin carpeta
    externa, la interna. «INT-1 prueba el caso de OneDrive con respuestas simuladas»: C5 y C12.
  - INT-1 · P4: el rótulo «Resultado de la noche» de `resumen_noche` en las preferencias: C21.
  - RF-77 · P2 (la app borra fuera solo lo que creó y nadie cambió) y P3 (las copias de los insumos van a la carpeta
    externa): C5 y C7. RF-79 · P1 y P2 (de a uno por empresa; 1 + 3 corridas): C1 y C3. RF-82 · P2 y P3 (lista y
    «Quitar»; retención de lo no aceptado): C7, C10 y C13. RF-43 · P0 (con Flow no se reanuda): C8, C11 y C20. RF-44 · P0 y
    P3 (cobro en USD sin IVA; precio «US$ {precio} al mes»): C9 y C20.
- **Spec §1.15** (RF-76 a RF-82, filas 216–222) · **§1.10** (RF-43 y RF-44, filas 148–149) · **§1.13** RN-11 (nada llega a
  la carpeta ni sale de la app sin la aprobación de una persona con rol para aprobar, fila 183) y RN-12 (solo datos
  ficticios) · **§1.6** RF-18 (`ProveedorCobro`, rutas `cobro/:proveedor/*`, batería), RF-19 y RF-24 · **§1.4** RF-13
  (cuenta suspendida: 402) · RF-15 (resumen de la consola) · RF-25, RF-29 y RF-30 (avisos con texto fijo) · RF-28 · RF-63 ·
  RF-75. El mapa no marca ⚠ en ninguno (recepción y specs hermanas).
- **Lo que las hermanas dejan a esta** (Grep `INT-1` y `→ #67` en `01-spec-*.md`, 26-dic-2026):
  - `01-spec-RF-81.md` S3: «Lo debe comprobar INT-1: un trabajo con solo la vista previa nocturna responde `sin_aprobar`
    y 409». Va en C14.
  - `01-spec-RF-80.md` §5 «Forma fijada» (`Org.trabajoNocturno`, `Job.noche`, `Job.nocheResultado`, `Job.vistaPrevia` y
    las respuestas de `GET night` y `PUT night`), usada tal cual.
  - `01-spec-RF-82.md` §6 «Efecto en INT-1»: 16 rutas con sesión y 43 mutaciones. Van en C13 y C23.
  - `01-spec-RF-78.md` C22 («la lista final de `RUTAS` la fija INT-1») y S10 (la ronda importa como `via: "folder"` sin
    copiar a la carpeta del cliente). Van en C23 y en C5 con S8.
  - Los `→ #67` de `01-spec-RF-79.md`, `01-spec-RF-43.md` y `01-spec-RF-78.md` apuntan a bloques que los tienen en su SÍ;
    ninguno deja algo a INT-1.
- **Archivos que varios bloques tocan** (de las §4 hermanas; cada uno tiene aquí un criterio que mira los dos o tres
  cambios juntos): `capabase.ts` (`deleteOrg`: RF-79, RF-77, RF-78, RF-82 → C6; `deleteJob`/`limpiarTrabajo`: RF-77, RF-79,
  RF-80 → C5; `purgeExpired`: RF-77, RF-82 → C7) · `pagina-empresa.tsx` (RF-77, RF-78, RF-44) y `seccion-empresa.tsx` (RF-78,
  RF-44) → C12 · `etiquetas-avisos.ts` (RF-77, RF-78, RF-80) → C21 · `plan-actual.tsx` y `configuracion-plan.tsx` (RF-43,
  RF-44) y `plataforma/detalle-empresa.tsx` (RF-80, RF-44) → C20 · `cobro/proveedor.ts`, `cobro/contrato.test-kit.ts` y
  `cobro/mercadopago.ts` (RF-43, RF-44) → C25 · `plataforma/cuenta.ts` (RF-43, RF-44) → C8 y C9 · `plataforma/consola.ts`
  (RF-80, RF-44) → C9 · `solo-lectura.test.ts` (RF-76, RF-81, RF-82) y `aislamiento.test.ts` (RF-76, RF-77, RF-80, RF-82) →
  C13 · `avisos-preferencias.test.ts:230` (RF-77, RF-78, RF-80) → C23 · el `listar` y `leer` de `carpeta/` (RF-77 los
  construye, RF-78 los usa) → C5.
- **Código medido (26-dic-2026; ningún bloque construido):**
  - `capabase_core/test/solo-lectura.test.ts:227` (`GRUPOS` = `jobs`, `catalogs`, `templates`, `team`, `inbox`) y `:239`
    (`toHaveLength(38)`, medido de nuevo en esta pasada); `CUERPO_402` en `:16`. Al cerrar: 38 + 1 (RF-76) + 1 (RF-81 ·
    C19) + 3 (RF-82 · C12, que suma `equivalences` a `GRUPOS`) = **43**.
  - `capabase_core/test/aislamiento.test.ts:425-438` (`PUBLICAS_PERMITIDAS`, 21 rutas, entre ellas las tres
    `cobro/:proveedor/*`), `:554` (C4) y `:561` (C5).
  - `capabase_core/src/tareas/tareas.ts:33-43`: 11 tareas, la última `resumen_mensual` (11 `nombre:` medidos de nuevo).
  - `capabase_core/src/api/handler.ts:279-300`: las rutas `cobro/:proveedor/*` responden 404 «Ruta no encontrada» si
    `:proveedor` no es el elegido o es `manual`; la vuelta redirige con 303 a `enlaceApp("/configuracion/plan?pago=confirmando")`
    (`PANTALLA_PLAN`, `plataforma/acciones.ts:23`). `:460-469`: la notificación valida con el adaptador y aplica.
  - `capabase_core/src/engine/capabase.ts:864-890`: `subscribe`, `cancelPlan` y `resumePlan` piden rol admin (`:830`, 403
    «Tu rol no permite esta acción»). `handler.ts:850`: sin sesión, 401 «Tu sesión terminó. Vuelve a entrar.».
  - Rastro del cobro: `eventos_cobro` (plataforma, id `<proveedor>:<id externo>`, `cobro/aplicar.ts:7` y `:96`), `cobros`
    y `suscripciones` por empresa (`aplicar.ts:108`, `plataforma/suscripciones.ts:76`). Planes sembrados en `planes` y perfil
    por `PUT account/billing-profile`: `capabase_core/test/integracion-cobro.test.ts:196-215`.
  - `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts:36` (`rotuloAviso`, que sin entrada da el
    nombre legible) · `capa_estructura_sass/src/componentes/plan/plan-actual.tsx:76-79` (precio con «+ IVA») y `:113-118`
    («Reanudar plan»).
  - Nicho jurídico: `app/(app)/configuracion/empresa/page.tsx`, `app/(app)/configuracion/plan/page.tsx` (importa
    `@capabase/estructura/rutas/configuracion-plan`), `app/precios/page.tsx` (importa `@capabase/estructura/rutas/precios`),
    `app/(app)/configuracion/documentos/page.tsx`, `app/(app)/inicio/page.tsx` y `app/(app)/mantenedores/page.tsx` existen
    (Glob). Arnés de integración sin DOM: `tests/cierre4-integracion.test.ts`.
- **Precedente de forma:** `.fabrica/tareas/66/01-spec-INT-1.md` (pruebas de integración en `capabase_core/test/` y en
  `capausuario_nicho_juridico/tests/`).
- **Skills:** `reglas-proyecto` (prueba del núcleo en `capabase_core/test/`; mensajes canónicos; `src/engine/**` y
  `src/api/**` riesgo alto) · `plataforma-datos` (no hay tabla de auditoría propia: el rastro es `job.audit`, `org_audit`,
  `avisos`, `tareas_corridas`, `eventos_cobro` y `bitacora_plataforma`; los estados de la suscripción solo los cambia
  `plataforma/suscripciones.ts`) · `stack-app` (Doppler: ningún valor de secreto en pruebas ni informes).
- ADR-002 · ADR-010 · ADR-034 · ADR-045 · ADR-050 · RO-99 · RO-106 · RO-110 · RO-118. Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Cuatro archivos de prueba de integración: dos del núcleo (carpeta, cola, noche y envíos; y cobro con Flow y Lemon
  Squeezy), uno del paquete y uno del nicho jurídico con su pack real.
- **Estados:** C1–C9, C17 y C20. **Permisos:** C10–C13. **Documentos:** C14–C16. **Navegación:** C18 y C19.
  **Coherencia de la tanda:** C21–C25.
- La cola (RF-79) no reintenta una generación que terminó bien aunque la carpeta falle (RF-76), y una falla de la carpeta
  conectada se separa del acceso vencido (RF-76 y RF-77).
- La vista previa nocturna (RF-80) no llega a la carpeta conectada (RF-77), no la toma el reintento horario (RF-76), no se
  envía a la notaría (RF-81 S3); al aprobar, lo generado sí llega y sí se envía.
- La carpeta vigilada (RF-78) crea borradores que no entran a la cola hasta que una persona los procesa o los marca para
  la noche (RF-80), en la interna y en OneDrive, sin escribir, mover ni borrar lo que dejó el cliente, tampoco al dar de
  baja la operación (Respuestas INT-1 · P3 y RF-77 · P2).
- La equivalencia aceptada (RF-82) se aplica en la lectura que corre por la cola (RF-79) y llega al documento que se
  envía (RF-81), con el pack jurídico.
- La baja de la empresa y la retención borran lo de cada bloque sin pisar lo de otro.
- Con Flow (RF-43) y con Lemon Squeezy (RF-44), cada uno en su motor: contratar, la notificación, el cobro y su rastro,
  cancelar, reanudar o su 409, la vuelta del navegador, los roles y lo que la consola y Plan y facturación muestran.

**NO**
- Rehacer un bloque o repetir sus criterios uno por uno: cada bloque los prueba en su archivo. Un criterio de aquí que
  falla por un bloque se informa como de ese bloque (S5).
- Construir aquí lo que falte a un bloque (una ruta, un campo, un texto, un rótulo, un método del conector o del
  adaptador): es un pendiente del bloque que lo tiene en su SÍ.
- Tocar pruebas viejas que fijan listas o cuentas: cada bloque las lista en su §4 (`01-spec-RF-80.md` §4 suma las cinco
  que faltaban; `solo-lectura.test.ts` lo tocan RF-76, RF-81 y RF-82).
- La carpeta vigilada sobre Google Drive (Respuesta INT-1 · P3: «no se ofrece en esta tanda»): aquí solo se mira que la
  pantalla lo diga (C12).
- Pruebas de pantalla con DOM en el nicho (agregar `jsdom` es una dependencia nueva): las pantallas del nicho se miden
  por su fuente (C18).
- Rutas, textos de pantalla, colecciones, eventos de aviso o dependencias nuevas; cambios en `package.json`, lockfile,
  `middleware.ts`, `next.config.ts` o `railway.json`.
- El nicho genérico, editar las specs de los bloques o la Spec (`docs/_md/`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-cierre5.test.ts` | crear | C1–C7, C10, C14, C15 y C23 |
| `capabase_core/test/integracion-cierre5-cobro.test.ts` | crear | C8, C9, C11, C19 y C25 |
| `capa_estructura_sass/src/contenedores/cierre5-integracion.test.tsx` | crear | C12, C20 y C21 |
| `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts` | crear | C16, C17 y C18 |

C13, C22 y C24 se miden con comandos. Si otro archivo hace falta para unir, el constructor lo avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (los de toda la tanda) y de la carpeta de la tarea · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos del núcleo, carpeta, cola, noche y envíos (C1–C7, C10, C14, C15, C23)**, inventados (RN-12):
- **Empresas y personas:** «Empresa Prueba» (E) con `admin@prueba.test` (admin), `editora@prueba.test` (editor),
  `editor2@prueba.test` (editor) y `lector@prueba.test` (lector). Aparte, «Otra Prueba» (B) con `admin-b@prueba.test`, y
  una sesión de operador de la consola como en `01-spec-RF-80.md` C2.
- **Pack de prueba**, sin términos de un rubro. Campos `cliente.nombre` (`text`, alias «Nombre»), `cliente.rut` (`rut`,
  alias «RUT») y `cliente.profesion` (`text`, alias «Profesión»), y `equivalences: { exclude: ["cliente.nombre"] }`.
  Mantenedor `contactos` con «Contacto Uno» (`uno@destino.test`). Plantilla fija `doc` con:
  - `review: "required"` y `renderBlocks` con un `pagebreak`;
  - `deliveryPath`, como `capabase_core/test/encontrar-operacion.test.ts:58`;
  - `intake: { titleField: "cliente.nombre", groupField: "cliente.rut" }`;
  - `send: { catalog: "contactos", emailField: "correo", text: "Texto fijo de prueba." }`.
- **Archivos:** `ficha.txt` con las líneas «Nombre: Cliente Prueba», «RUT: 11.111.111-1» y «Profesión: ING COMERCIAL».
- **Motor:** `MemoryStore` y un almacenamiento sobre `LocalStorage` en un directorio temporal. Ese almacenamiento registra
  cada `put`, `list` y `remove` y, mientras está «caído», rechaza `put` bajo `orgs/<E>/carpeta/` con
  `new Error("ECONNRESET cubo-x")` (`01-spec-RF-76.md` §5). Además, `LocalGateway` (sin IA ni red), el correo doble con
  `proveedor: "brevo"` y `enviar` espiado (`01-spec-RF-81.md` §5), y `vi.spyOn` sobre `app.cola.encolar` y
  `app.cola.soltar`.
- **OneDrive simulado:** `fetch` sin red que guarda los ítems y registra cada petición (método, URL, cabeceras y cuerpo),
  como en `01-spec-RF-77.md` §5. Tokens `rt-prueba-1` y `at-prueba`; `vi.stubEnv` fija con valores de prueba
  `CAPABASE_CLAVE_CIFRADO`, `CARPETA_ONEDRIVE_CLIENT_ID`, `CARPETA_ONEDRIVE_CLIENT_SECRET` y
  `CAPABASE_APP_URL=https://app.ejemplo.cl`. «Conectada a OneDrive» = el registro que deja el camino de RF-77 · C8–C9 con
  la carpeta «Documentos Prueba».
- **Nombres de los pasos:** «Trabajo leído» = trabajo de `doc` con `ficha.txt`, procesado por la editora con
  `POST jobs/:id/process` hasta `pendiente_revision`. «Aprobar» = confirmar lo pendiente y `POST jobs/:id/approve` hasta
  `generada`. «Habilitada» = la acción del operador `POST plataforma/orgs/<E>/night-work` con `{ habilitado: true, motivo:
  "Prueba" }`. «Ronda» = una corrida del cuerpo de la carpeta vigilada (RF-78 · C6).
- **Horas:** de America/Santiago; marzo de 2027 está en UTC−3. «22:05 del 10-mar-2027» = `2027-03-11T01:05:00Z` y
  «06:05 del 11-mar-2027» = `2027-03-11T09:05:00Z`.

*Estados (`capabase_core/test/integracion-cierre5.test.ts`)*
- **C1** · Dado E sin carpeta conectada y un trabajo leído A cuya carpeta interna cae después de subir `ficha.txt` ·
  Cuando la editora aprueba A, después la carpeta se repone y corre `app.tareas.correr(<una hora nueva de Santiago>)` ·
  Entonces:
  - `encolar` se llamó con `tipo` `leer` y después con `tipo` `generar` para A. `soltar` no se llamó para A, y al terminar
    `cola_trabajos` no tiene trabajos de A;
  - tras aprobar, A queda `generada` y su salida tiene `folderError: { reason: "Algo no salió bien. Inténtalo de
    nuevo.", attempts: 0, at: <ISO> }`, sin `deliveredTo`. El `put` de esa salida bajo `orgs/<E>/carpeta/` se intentó una
    sola vez;
  - `job.audit` de A tiene una fila «no se pudo guardar en la carpeta» y ninguna `error_generacion`, y
    `JSON.stringify(A)` no contiene «ECONNRESET»;
  - con A en ese estado, `GET jobs/<A>/send` de la editora responde 200 con `enviable: true`;
  - tras la revisión horaria, la salida tiene `deliveredTo` y no tiene `folderError`, y `job.audit` suma «guardado en la
    carpeta» con `by: "sistema"`.

  · **Integración:** estados — une RF-79 · C8, C14 y C15 con RF-76 · C1, C3 y S3 y RF-81 · C1 (la carpeta caída no es una
  falla del trabajo de la cola: no gasta sus 4 corridas, el documento queda generado y se puede enviar)
  · **Respuesta:** issue.md §Respuestas RF-79 · P2
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C1 · la cola no reintenta una generación que terminó con la carpeta caída»
- **C2** · Dado E conectada a OneDrive y dos trabajos leídos, A1 y A2 · Cuando:
  - (a) el simulador responde 503 a la subida de la salida de A1, la editora aprueba A1, después el simulador responde
    201 y corre una revisión horaria;
  - (b) la editora aprueba A2 con el simulador en 503, y en la revisión horaria siguiente la renovación del token
    responde 400 `{"error":"invalid_grant"}`.

  · Entonces:
  - en (a), tras aprobar, A1 queda `generada` con `folderError.reason` «Algo no salió bien. Inténtalo de nuevo.», sin
    `deliveredTo` ni `deliveredIn`. La conexión sigue `estado: "conectada"`, `avisos` no tiene registros
    `carpeta_vencida` y `soltar` no se llamó;
  - en (a), tras la revisión, la salida tiene `deliveredTo` = `<deliveryPath>/<nombre de la salida>.docx`, `deliveredIn:
    "onedrive"`, el id del ítem que devolvió el simulador en `JSON.stringify(salida)` y no tiene `folderError`. La subida
    apunta a la carpeta raíz «Documentos Prueba»;
  - en (b), tras la revisión, la salida de A2 tiene `deliveredTo`, no tiene `deliveredIn` ni `folderError`, y el archivo
    está en `orgs/<E>/carpeta/<deliveryPath>/`. La conexión queda `estado: "vencida"`, y `avisos` tiene un registro
    `carpeta_vencida` por admin y por canal (`app` y `correo`);
  - ningún registro de la base ni de `avisos` contiene `rt-prueba-1`.

  · **Integración:** estados — une RF-76 · C1, C3, C18 y S7 con RF-77 · C16, C18 y S7 (una falla del proveedor queda
  pendiente y se reintenta por el conector con el id del ítem; el acceso vencido avisa y guarda en la interna)
  · **Respuesta:** issue.md §Respuestas RF-77 · P2
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C2 · la carpeta conectada separa la falla del proveedor del acceso vencido»
- **C3** · Dado E habilitada y conectada a OneDrive, y el trabajo A de `doc` con `ficha.txt`, marcado por la editora con
  `PUT night` `{ jobIds: ["<A>"] }` · Cuando, en este orden: (1) corre la tarea `noche` a las 22:05 del 10-mar-2027;
  (2) corre `app.tareas.correr` a las 23:05; (3) a las 05:30 del 11-mar-2027 la editora marca el trabajo K, de `doc` y con
  `ficha.txt`; (4) corre la tarea `noche` a las 06:05; (5) la editora aprueba A · Entonces:
  - tras (1), A está en `pendiente_revision` con `vistaPrevia`, `outputs.length === 0`, sin `noche` y con
    `nocheResultado` `{ noche: "2027-03-10", estado: "lista" }`. Desde el inicio de (1) y hasta el final de (2), el
    simulador no registra peticiones y el almacenamiento no registra `put` bajo `orgs/<E>/carpeta/`. Al final de (2),
    `cola_trabajos` no tiene trabajos de A;
  - tras (4), `encolar` se llamó con `{ tipo: "leer", jobId: "<K>", … }`. K tiene la línea «proceso iniciado», llega a
    `pendiente_revision` y tiene `nocheResultado` `{ noche: "2027-03-10", estado: "no_procesada", motivo: "No alcanzó a
    procesarse en la noche y pasó a la cola de día." }`;
  - tras (5), A queda `generada`, con `outputs.length === 1` y sin `vistaPrevia`, y el archivo del `vistaPrevia.path`
    anterior ya no existe. Durante (5), las peticiones del simulador con método distinto de `GET` son solo las de la
    subida de esa salida, que queda con `deliveredIn: "onedrive"`.

  · **Integración:** estados — une RF-80 · C8, C10, C15 y C17 con RF-79 · C8, RF-77 · C16 y RF-76 · C3 (la vista previa
  no llega a la carpeta conectada ni la toma el reintento horario; lo pendiente de la mañana va por la cola; lo aprobado
  sí llega) · RN-11
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C3 · la noche no saca nada de la app y lo aprobado llega a OneDrive»
- **C4** · Dado E habilitada, sin carpeta conectada, con `carpetaVigilada` `{ activa: true }` guardada por el admin con
  `PATCH settings` (ruta «Entrada»), y `Entrada/ode-a.txt` en la interna con el contenido de `ficha.txt` · Cuando, en este
  orden: (1) corre una ronda; (2) la editora hace `PUT night` con el id de la operación creada (A); (3) corre la tarea
  `noche` a las 22:05 del 10-mar-2027; (4) aparece `Entrada/anexo-a.txt`, con el mismo nombre y RUT, y corre otra ronda ·
  Entonces:
  - tras (1), hay una sola operación A, de `doc`, con `name` «Cliente Prueba», `status` `borrador` o
    `documentos_cargados`, sin `startedAt` y con `outputs: []`. `encolar` no se llamó y `cola_trabajos` está vacía;
  - tras (2), `PUT night` responde 200 con `cola` = `[{ jobId: "<A>", nombre: "Cliente Prueba", orden: 1 }]` y
    `rechazadas: []`;
  - tras (3), A está en `pendiente_revision` con `vistaPrevia` y `nocheResultado`, y sin `noche`;
  - tras (4), A no tiene ningún archivo `anexo-a.txt`, y hay una segunda operación con `anexo-a.txt`, en `borrador` o
    `documentos_cargados`.

  · **Integración:** estados — une RF-78 · C6, C8 y C11 con RF-80 · C4 y C8 y RF-79 · C8 (lo que crea la carpeta vigilada
  es un borrador que no se lee solo; ya leído de noche, deja de ser un borrador que la carpeta completa) · Spec §1.15
  RF-78 «operaciones en borrador» (S6)
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C4 · la carpeta vigilada interna deja borradores que la noche lee»
- **C5** · Dado E habilitada y conectada a OneDrive, con `carpetaVigilada` `{ activa: true, ruta: "Entrada" }` guardada
  por el admin, y el simulador que, dentro de «Documentos Prueba», lista en `Entrada` el archivo `ode-a.txt` (ítem
  `od-entrada-1`, con su tamaño) y entrega su contenido igual al de `ficha.txt` · Cuando, en este orden: (1) corre una
  ronda; (2) la editora hace `PUT night` con el id de la operación creada (A); (3) corre la tarea `noche` a las 22:05 del
  10-mar-2027; (4) la editora aprueba A; (5) la editora hace `DELETE jobs/<A>` · Entonces:
  - tras (1), hay una sola operación A, de `doc`, con `name` «Cliente Prueba», sin `startedAt`, `outputs: []` y el archivo
    `{ name: "ode-a.txt", via: "folder" }`; `encolar` no se llamó; durante (1), toda petición a `graph.microsoft.com` es
    `GET`;
  - desde el inicio de (2) hasta el final de (3), el simulador no registra peticiones; tras (3), A está en
    `pendiente_revision` con `vistaPrevia` y `outputs.length === 0`;
  - tras (4), A queda `generada` con una salida con `deliveredIn: "onedrive"` y `deliveredTo` =
    `<deliveryPath>/<nombre de la salida>.docx`;
  - tras (5), responde 200, A ya no existe y `cola_trabajos` no tiene trabajos de A. El simulador recibió un solo
    `DELETE`, dirigido al ítem de la salida de (4), y sigue teniendo `od-entrada-1` con los mismos bytes;
  - en ningún paso, una petición con método distinto de `GET` nombra `od-entrada-1` ni la ruta `Entrada`, y el
    almacenamiento interno no registra `put` ni `list` bajo `orgs/<E>/carpeta/Entrada`.

  · **Integración:** estados — une RF-78 · C23, S7 y S10 con RF-77 · C16, C19, C27, C29 y S20, RF-80 · C8 y C27 y RF-79 ·
  C8 y C17 (la carpeta vigilada lee OneDrive solo con lecturas, por el `listar` y `leer` que RF-77 construye; lo leído de
  noche y aprobado llega a OneDrive; la baja de la operación borra fuera solo lo que la app creó, nunca lo que dejó el
  cliente)
  · **Respuesta:** issue.md §Respuestas INT-1 · P3 y RF-77 · P2
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C5 · con OneDrive la carpeta vigilada solo lee y la baja deja lo del cliente»
- **C6** · Dado lo siguiente:
  - en E, la ronda de C4 (1) corrida (registro de vistos con 1 fila); después, E conectada a OneDrive con una salida
    entregada en OneDrive (`deliveredItem` id `od-1`), un trabajo `leer` pendiente en `cola_trabajos` (puesto con
    `app.cola.encolar`) y una equivalencia aceptada (como RF-82 · C4);
  - en B, un trabajo pendiente en `cola_trabajos` y un registro en `equivalencias`.

  · Cuando el admin de E hace `DELETE org` con el nombre exacto · Entonces responde 200, y para E quedan vacíos
  `cola_trabajos` (por `orgId`), `conexiones_carpeta`, el registro de vistos de RF-78 y `equivalencias`. B conserva su
  trabajo en la cola y su equivalencia. Durante la baja, el simulador no registra ninguna petición y sigue teniendo `od-1`.

  · **Integración:** estados — une RF-79 · C17, RF-77 · C14 y S18, RF-78 · C17 y RF-82 · C13 (cuatro bloques tocan
  `deleteOrg`; ninguno pisó lo de otro)
  · **Respuesta:** issue.md §Respuestas RF-82 · P3 («o se dé de baja la empresa»)
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C6 · la baja de la empresa se lleva lo de cada bloque»
- **C7** · Dado E con `retentionDays: 30` y `retentionMode: "borrar"`, conectada a OneDrive; el trabajo T de `doc` en
  `generada`, con su salida entregada en OneDrive (`deliveredItem` id `od-1`, sin cambios en el simulador) y `updatedAt`
  de hace 31 días; y en `equivalencias` de E, puestos directo en la colección, uno `propuesta` y uno `aceptada`, los dos
  con `updatedAt` de hace 31 días · Cuando corre `purgeExpired()` · Entonces T ya no existe, el simulador ya no tiene
  `od-1`, `equivalencias` de E tiene solo el registro `aceptada`, y `org_audit` de E no tiene líneas «archivos dejados en
  la carpeta».

  · **Integración:** estados — une RF-77 · C33 con RF-82 · C25 (dos bloques tocan `purgeExpired`; la purga borra fuera lo
  propio y las equivalencias no aceptadas en la misma corrida)
  · **Respuesta:** issue.md §Respuestas RF-77 · P2 y RF-82 · P3
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C7 · la retención borra fuera lo propio y las equivalencias no aceptadas»

**Datos del cobro (C8, C9, C11, C19, C25)**, inventados (RN-12), sin red, con `fetch` simulado que registra cada petición:
- **Motor:** `Capabase` con `MemoryStore`, `LocalGateway` y el correo doble de arriba, y `cfg.cobro` = el adaptador que se
  prueba. `Date` simulado en `2027-01-10T16:00:00.000Z` cuando se mira el mes de un cobro.
- **Empresa** «Empresa Prueba» (E) registrada por `admin@prueba.test`, con `editora@prueba.test` (editor) y
  `lector@prueba.test` (lector), y una sesión de operador. Planes sembrados en `planes` como en
  `capabase_core/test/integracion-cobro.test.ts:196-203`.
- **Motor Flow:** el adaptador `flow` con `vi.stubEnv` de `CAPABASE_COBRO=flow`, `FLOW_API_URL=https://flow.prueba.test/api`,
  `FLOW_API_KEY=clave-api-prueba`, `FLOW_SECRET_KEY=secreto-prueba` y `CAPABASE_APP_URL=https://app.prueba.test`
  (`01-spec-RF-43.md` §5). Plan `profesional` con `precioMensual` «49000» (total con IVA «58310»). Perfil chileno completo
  por `PUT account/billing-profile`, como en `integracion-cobro.test.ts:214`.
- **Motor Lemon Squeezy:** el adaptador `lemonsqueezy` con `vi.stubEnv` de `CAPABASE_COBRO=lemonsqueezy`,
  `LEMONSQUEEZY_API_KEY=ls_clave_prueba`, `LEMONSQUEEZY_STORE_ID=1234`, `LEMONSQUEEZY_WEBHOOK_SECRET=secreto_prueba` y
  `CAPABASE_APP_URL=https://app.prueba.test` (`01-spec-RF-44.md` §5). Plan `estudio` con `precioMensual` «49000». «Firmado»
  = con `x-signature` igual al HMAC-SHA256 hexadecimal del cuerpo crudo con «secreto_prueba».

*Estados del cobro (`capabase_core/test/integracion-cierre5-cobro.test.ts`)*
- **C8** · Dado el motor Flow, E en `prueba` y el simulador de `01-spec-RF-43.md` C2 y C6 (`plans/get` 400,
  `customer/create` con `customerId` `cus_1`, `customer/register` con `token` `tok_reg_1`, `subscription/create` con
  `subscriptionId` `sus_flow_1`; `payment/getStatus` de `tok_pago_1` en `status` 2 con `flowOrder` 9001 y `amount` 58310,
  y `subscription/get` con `external_subscription_id` = id de E) · Cuando, en este orden: (1) el admin hace
  `POST account/subscribe` `{ planId: "profesional" }`; (2) llega dos veces `POST cobro/flow/notificacion` con el cuerpo
  `token=tok_pago_1`; (3) el admin hace `POST account/cancel`; (4) el admin pide `GET account`; (5) el admin hace
  `POST account/resume`; (6) el operador pide `GET plataforma/summary` · Entonces:
  - (1) responde 200 con `tipo: "redirigir"` y una `url` que termina en `?token=tok_reg_1`;
  - (2) las dos responden 200 `{ ok: true }`. Tras la primera, la suscripción de E queda `estado: "activa"`, `planId:
    "profesional"`, `proveedor: "flow"` y `suscripcionExterna: "sus_flow_1"`; `eventos_cobro` tiene el registro
    `flow:9001`; `cobros` de E tiene un cobro con `monto` «58310», `moneda` «CLP», `neto` e `iva`; y `avisos` tiene un
    `pago_recibido` de E cuyo monto no contiene «US$». La segunda no suma registros a `eventos_cobro`, `cobros` ni
    `avisos`;
  - (3) responde 200, el simulador recibió un `POST …/subscription/cancel` con `subscriptionId=sus_flow_1` y
    `at_period_end=1`, y la suscripción queda con `cancelarAlFinal: true`;
  - (4) el cuerpo trae `sinReanudar: true` y su `plan` no trae `precioUsd`;
  - (5) responde 409 con el `error` que arma `canceladaHasta` de `cobro/cambios.ts` para el `periodoFin` de la suscripción
    (empieza con «Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar.»), el simulador no
    registra peticiones nuevas y la suscripción sigue con `cancelarAlFinal: true`;
  - (6) `equalDecimals(cobrosMes, "58310")` y el cuerpo no trae `cobrosMesUsd`.

  · **Integración:** estados — une RF-43 · C2, C6, C11, C16, C17 y C18 con RF-44 · C12 y C19 (Flow sigue en CLP con IVA) y
  RF-18 (el evento se aplica una vez, con su rastro en `eventos_cobro`)
  · **Respuesta:** issue.md §Respuestas RF-43 · P0 y P2, y RF-44 · P0 («Mercado Pago y Flow no cambian»)
  · **Verifica:** `capabase_core/test/integracion-cierre5-cobro.test.ts` › «C8 · con Flow se contrata, se cobra en CLP, se cancela y no se reanuda»
- **C9** · Dado el motor Lemon Squeezy, E en `prueba` y el simulador de `01-spec-RF-44.md` C3, C5, C7 y C8 (checkout con
  `data.attributes.url`; factura `inv_1` en `status` «paid», `total` 4900 y `currency` «USD»; suscripción `sub_1` con
  `variant_id` 111) · Cuando, en este orden: (1) el operador hace `PATCH plataforma/plans/estudio` con `idsProveedor: {
  lemonsqueezy: "111" }` y `precioUsd: "49.00"`; (2) el admin hace `PUT account/billing-profile` con `pais` «Uruguay»,
  `nombreLegal` «Empresa Prueba LLC», `direccion` «Calle Falsa 123» y `correoFacturacion` «facturas@prueba.test»; (3) el
  admin hace `POST account/subscribe` `{ planId: "estudio" }`; (4) llega `POST cobro/lemonsqueezy/notificacion` con un
  `subscription_payment_success` firmado, `meta.custom_data` `{ org_id: <id de E>, intento: <el
  `checkout_data.custom.intento` que el simulador recibió en (3)> }` y `data.id` «inv_1»; (5) el admin pide `GET account`;
  (6) el admin hace `POST account/cancel`; (7) llega un `subscription_cancelled` firmado de `sub_1`, con la consulta en
  `status` «cancelled»; (8) el admin hace `POST account/resume`; (9) el operador habilita el trabajo nocturno de E y pide
  `GET plataforma/orgs/<E>`; (10) el operador pide `GET plataforma/summary` · Entonces:
  - (1) y (2) responden 200;
  - (3) responde 200 con `tipo: "redirigir"` y la `url` del checkout simulado; la petición del checkout lleva la variante
    «111» y no trae `custom_price`;
  - (4) responde 200 `{ ok: true }`; la suscripción de E queda `estado: "activa"`, `planId: "estudio"`, `proveedor:
    "lemonsqueezy"` y `suscripcionExterna: "sub_1"`; `eventos_cobro` tiene el registro `lemonsqueezy:inv_1`; `cobros` de E
    tiene un cobro con `monto` «49.00», `moneda` «USD» y sin las claves `neto` ni `iva`; el `pago_recibido` de `avisos`
    lleva el monto «US$ 49.00»;
  - (5) el `plan` del cuerpo trae `precioUsd` «49.00» y el cuerpo no trae `sinReanudar`;
  - (6) responde 200, el simulador recibió un `DELETE /v1/subscriptions/sub_1` y la suscripción queda con
    `cancelarAlFinal: true`;
  - (7) responde 200 y la suscripción no cambia;
  - (8) responde 200, el simulador recibió un `PATCH /v1/subscriptions/sub_1` con `data.attributes.cancelled: false` y la
    suscripción queda sin `cancelarAlFinal`;
  - (9) el detalle trae `trabajoNocturno: true` y, en su perfil de facturación, el país «Uruguay» y el nombre legal
    «Empresa Prueba LLC»;
  - (10) `equalDecimals(cobrosMesUsd, "49.00")` y `equalDecimals(ingresoMensualUsd, "49.00")`.

  · **Integración:** estados — une RF-44 · C3, C5, C7, C8, C12, C13, C16, C17, C18 y C19 con RF-43 · C18 (sin
  `sinReanudar`: Lemon Squeezy sí reanuda) y RF-80 · C2 (el detalle de la consola conserva lo de los dos bloques)
  · **Respuesta:** issue.md §Respuestas RF-44 · P0, P2 y P3
  · **Verifica:** `capabase_core/test/integracion-cierre5-cobro.test.ts` › «C9 · con Lemon Squeezy se contrata, se cobra en USD, se cancela y se reanuda»

*Permisos*
- **C10** · Dado E habilitada y conectada a OneDrive con: A `generada` con su salida pendiente en la carpeta (como en C1
  tras aprobar, con la interna ya repuesta); M en `documentos_cargados` con `ficha.txt`; una vista previa nocturna en el
  trabajo N; una propuesta `p` de la editora en `GET equivalences` (como RF-82 · C1); y una equivalencia `q` puesta directo
  en `equivalencias` de E con `status: "aceptada"`. Para la columna «cuenta suspendida» se usa otro motor con los mismos
  datos y la suscripción `suspendida` · Cuando se hacen estas llamadas, primero las que deben rechazarse y después las
  permitidas · Entonces:

  | Llamada | lector | editora | admin de B | sin cookie | cuenta suspendida | permitida |
  |---|---|---|---|---|---|---|
  | `POST jobs/<A>/outputs/<salida>/folder` | 403 | — | 404 | 401 | editora: 402 | editora: 200 |
  | `GET carpeta` | 403 | 403 | 200 sin datos de E | 401 | — | admin: 200 |
  | `POST carpeta/conectar` `{"proveedor":"onedrive","carpeta":"Documentos Prueba"}` | 403 | 403 | — | 401 | admin: 200 | admin: 200 |
  | `DELETE carpeta` | 403 | 403 | 200 y el registro de E intacto | 401 | — | — |
  | `GET night` | — | 200 | — | 401 | — | — |
  | `PUT night` `{ "jobIds": ["<M>"] }` | 403 | — | 404 | 401 | editora: 402 | editora: 200 |
  | `POST night/now` | 403 | — | — | 401 | editora: 402 | — |
  | `GET jobs/<N>/night-preview` | 200 | 200 | 404 | 401 | — | — |
  | `POST plataforma/orgs/<E>/night-work` `{ "habilitado": true, "motivo": "Prueba" }` | — | — | — | — | — | admin de E: mismo status que `POST plataforma/orgs/<E>/suspend` con su sesión; operador: 200 |
  | `GET jobs/<A>/send` | 200 | 200 | 404 | 401 | — | — |
  | `POST jobs/<A>/send` `{ "destinoId": <Contacto Uno>, "texto": "Texto." }` | 403 | — | 404 | 401 | editora: 402 | editora: 200 |
  | `GET equivalences` | 200 `{ "proposals": [] }` | 200 con `p` | — | 401 | — | — |
  | `POST equivalences/<p>/accept` | 403 | — | 404 | 401 | editora: 402 | `editor2`: 404 |
  | `POST equivalences/<p>/dismiss` | 403 | — | 404 | 401 | editora: 402 | `editor2`: 404 |
  | `GET equivalences/accepted` | 200 con `q` | — | 200 sin `q` | 401 | — | — |
  | `DELETE equivalences/<q>` | 403 | — | 404 | 401 | editora: 402 | — |

  - todo 403 trae `{ "error": "Tu rol no permite esta acción" }`, todo 401 trae `{ "error": "Tu sesión terminó. Vuelve a
    entrar." }` y todo 402 trae el cuerpo `CUERPO_402` de `capabase_core/test/solo-lectura.test.ts`;
  - entre las rechazadas y las permitidas: A tiene el mismo `updatedAt`, la misma salida y ningún `envios`, `enviar` no
    se llamó, el simulador no registró peticiones, `conexiones_carpeta` de E no cambió, M sigue sin `noche`, `p` sigue
    `propuesta`, `q` sigue en `equivalencias` y N sigue con su `vistaPrevia`.

  · **Integración:** permisos — une RF-76 · C8, RF-77 · C11 y S11, RF-80 · C3, C6 y C9, RF-81 · C1, C10 y C18 y RF-82 ·
  C10, C11, C22 y C24 con RF-13 (Spec §1.4) y RO-118 (rol antes de buscar; lo ajeno, 404)
  · **Respuesta:** issue.md §Respuestas RF-82 · P2 («para editor o admin»)
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C10 · roles, empresa y cuenta en las rutas de la tanda»
- **C11** · Dado el motor Flow con E `activa`, `proveedor` «flow», `suscripcionExterna` «sus_flow_1», `cancelarAlFinal:
  true` y `periodoFin` futuro, y el motor Lemon Squeezy con E `activa`, `proveedor` «lemonsqueezy», `suscripcionExterna`
  «sub_1» y `cancelarAlFinal: true` · Cuando, en cada motor, la editora, el lector y una petición sin cookie hacen
  `POST account/subscribe` `{ planId: <plan del motor> }`, `POST account/cancel` y `POST account/resume`; y además llegan
  `POST cobro/lemonsqueezy/notificacion` al motor Flow, `POST cobro/flow/notificacion` al motor Lemon Squeezy,
  `POST cobro/flow/notificacion` con el cuerpo `token=` al motor Flow, y `POST cobro/lemonsqueezy/notificacion` con un
  cuerpo válido firmado con otro secreto al motor Lemon Squeezy; y una petición sin cookie pide `GET plans` en cada motor ·
  Entonces:
  - la editora y el lector reciben 403 `{ "error": "Tu rol no permite esta acción" }` y sin cookie, 401 `{ "error": "Tu
    sesión terminó. Vuelve a entrar." }`, en las tres rutas de los dos motores;
  - la notificación de un proveedor que no es el elegido responde 404 `{ "error": "Ruta no encontrada" }`; la de Flow sin
    `token` y la de Lemon Squeezy con otra firma responden 401;
  - en todas las anteriores, el simulador no registra peticiones, la suscripción de E queda igual (mismo
    `JSON.stringify`) y `eventos_cobro` y `cobros` no suman registros;
  - `GET plans` responde 200: en el motor Lemon Squeezy, el plan con variante trae `precioUsd` y ningún plan trae
    `idsProveedor`; en el motor Flow, ningún plan trae `precioUsd`.

  · **Integración:** permisos — une RF-43 · C5 y C16 y RF-44 · C4 y C18 con RF-18 (rutas `cobro/:proveedor/*` solo del
  proveedor elegido, `handler.ts:279-284`) y RF-24 (cambiar, cancelar y reanudar, solo un admin)
  · **Verifica:** `capabase_core/test/integracion-cierre5-cobro.test.ts` › «C11 · roles y notificaciones ajenas con Flow y Lemon Squeezy»
- **C12** · Dado `PaginaEmpresa` con el SDK simulado: `api.pack()` trae una plantilla con `intake`, los ajustes no traen
  `carpetaVigilada` y `api.billingProfile()` responde `internacional: true` con `pais` «Uruguay» · Cuando entra:
  (a) el admin con `api.folderConnection()` = `{ proveedor: "onedrive", estado: "vencida", carpeta: "Documentos Prueba",
  disponibles: ["onedrive"] }`; (b) el admin igual que en (a) con `?carpeta=conectada`; (c) la editora; (d) el admin con
  `api.folderConnection()` que rechaza como el SDK sin red; (e) el admin con `api.folderConnection()` = `{ proveedor:
  "google_drive", estado: "conectada", carpeta: "Documentos Prueba", disponibles: ["google_drive"] }` · Entonces:
  - en (a) se ven «Carpeta de entrega», «El acceso a OneDrive venció. Los documentos se guardan en la carpeta interna
    hasta que la conectes de nuevo.» y el botón «Conectar de nuevo»; en la misma página, «Carpeta vigilada», el
    interruptor «Revisar la carpeta de entrada» habilitado y el campo «Carpeta de entrada» con «Entrada»; y el formulario
    de facturación con «País» y sin «Giro». `api.folderConnection` se llamó una vez;
  - en (b) se ve además «La carpeta quedó conectada.»;
  - en (c) no aparecen «Carpeta de entrega» ni «Carpeta vigilada», y `api.folderConnection` no se llamó;
  - en (d) se ve «No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.», y el nombre de la empresa
    y el bloque «Carpeta vigilada» siguen a la vista;
  - en (e) se ven un texto que contiene «Conectada a Google Drive en la carpeta «Documentos Prueba»» y «La carpeta
    vigilada todavía no funciona con Google Drive.», con el interruptor «Revisar la carpeta de entrada» deshabilitado.

  · **Integración:** permisos — une RF-77 · C23, C24 y C25 con RF-78 · C18 y C26 y RF-44 · C26 (tres bloques suman a la
  misma página, solo para el admin lo de la carpeta, sin que el error de una sección tape las otras)
  · **Respuesta:** issue.md §Respuestas INT-1 · P3 («la pantalla muestra … y no deja activarla»)
  · **Verifica:** `capa_estructura_sass/src/contenedores/cierre5-integracion.test.tsx` › «C12 · carpeta, carpeta vigilada y facturación en la página de la empresa»
- **C13** · Dado la tanda construida · Cuando se corre `pnpm --filter @capabase/core exec vitest run
  test/aislamiento.test.ts test/solo-lectura.test.ts` y después `grep -c "toHaveLength(43)"
  capabase_core/test/solo-lectura.test.ts` · Entonces:
  - el primero termina con código 0, con «C4 · una ruta con sesión sin caso hace fallar la matriz», «C5 · toda ruta con
    sesión pide sesión» y «C1 · C8 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas y equipo
    responde 402» en verde;
  - la tabla de `solo-lectura.test.ts` incluye `POST jobs/:id/outputs/:salida/folder`, `POST jobs/:id/send`,
    `POST equivalences/:id/accept`, `POST equivalences/:id/dismiss` y `DELETE equivalences/:id`;
  - el `grep` imprime `1` (hoy `0`: la línea 239 dice `toHaveLength(38)`).

  · **Integración:** permisos — une RF-76 · C8, RF-77 · C11, RF-80 · C6, RF-81 · C18 y C19 y RF-82 · C11 y C12 con RF-13
  y RO-118 (38 + 1 + 1 + 3 = 43)
  · **Respuesta:** issue.md §Respuestas RF-82 · P2
  · **Verifica:** el comando y el `grep`

*Documentos*
- **C14** · Dado E habilitada, sin carpeta conectada, el trabajo A de `doc` con `ficha.txt` marcado para la noche y la
  tarea `noche` corrida a las 22:05 del 10-mar-2027 (A en `pendiente_revision` con `vistaPrevia` y `outputs: []`) ·
  Cuando la editora pide `GET jobs/<A>/send`, `POST jobs/<A>/send` con `{ "destinoId": <Contacto Uno>, "texto":
  "Texto." }` y `GET jobs/<A>/outputs/<vistaPrevia.id>?format=docx`; después aprueba A y repite el mismo `POST` ·
  Entonces:
  - antes de aprobar, el `GET` responde 200 con `enviable: false`, `motivo: "sin_aprobar"` y `adjunto: null`. El `POST`
    responde 409 `{ "error": "Aprueba los datos y genera el documento antes de enviarlo." }` y la descarga responde 404
    `{ "error": "El documento generado no existe" }`. `enviar` no se llamó y A no tiene `envios`;
  - después de aprobar, el `POST` responde 200 y `enviar` se llamó una vez, con `adjuntos[0].nombre` = `<name de
    outputs[0]>.docx` y el sha256 de `adjuntos[0].contenido` igual a `outputs[0].hash`. `envios[0].salidaId` es
    `outputs[0].id` y A ya no tiene `vistaPrevia`.

  · **Integración:** documentos — une RF-81 · S3, C2, C4, C8 y C12 con RF-80 · C8, C10 y C17 (la vista previa nocturna no
  sale de la app por correo; lo que se envía es lo aprobado y generado, en Word) · RN-11
  · **Respuesta:** issue.md §Respuestas RF-81 · P2
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C14 · la vista previa nocturna no se envía y lo aprobado sí»
- **C15** · Dado el correo doble y estos tres caminos en E, cada uno en su propio motor con los datos de arriba:
  - (a) conectada a OneDrive, la renovación responde `invalid_grant` al aprobar un trabajo (RF-77 · C18);
  - (b) sin carpeta conectada, una ronda asocia `Entrada/ode-a.txt` (RF-78 · C12);
  - (c) habilitada, la noche del 10-mar-2027 deja `lista` un trabajo marcado por la editora, y la tarea `noche` corre a
    las 06:05 del 11-mar-2027 (RF-80 · C16).

  · Cuando se mira cada llamada a `enviar` de esos avisos · Entonces:
  - (a) va a «admin@prueba.test» con asunto «El acceso a tu carpeta venció», y su texto contiene «OneDrive» y una URL que
    termina en «/configuracion/empresa»;
  - (b) va a «admin@prueba.test» con asunto «Llegaron archivos a la carpeta de entrada», su texto contiene una URL que
    termina en «/inicio», y ninguna va a «editora@prueba.test»;
  - (c) va a «editora@prueba.test» con asunto «Resultado de la noche», y su texto contiene una URL que termina en
    «/inicio»;
  - ninguna de esas llamadas trae la clave `adjuntos`, y ninguna contiene `rt-prueba-1`, `invalid_grant`, `11.111.111-1`
    ni «ECONNRESET».

  · **Integración:** documentos — une RF-77 · C18 y C20, RF-78 · C12 y RF-80 · C16 con RF-81 · C15 y C17 (los avisos de
  la tanda salen por el mismo adaptador de correo, al que RF-81 sumó adjuntos, sin adjunto ni datos crudos)
  · **Respuesta:** issue.md §Respuestas RF-77 · P1, RF-78 · P1, RF-80 · P1 y RF-80 · P2
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C15 · los correos de la tanda con sus asuntos y enlaces»

**Datos del nicho (C16–C18)**, con `capausuario_nicho_juridico/lib/pack.ts` real y el arnés de
`tests/cierre4-integracion.test.ts`. El motor es `Capabase` con `MemoryStore`, `LocalStorage` en carpeta temporal,
`LocalGateway` y el correo doble de arriba. La empresa «Empresa Prueba» se registra con `app.register` por
`admin@prueba.test`, y se suma `editora@prueba.test` (editor). Se usan la mutuaria y el proyecto de la semilla, la matriz
`plantillas/escritura-compraventa-mutuo.docx` vigente y los 4 archivos de `muestras/Operación de ejemplo` que no empiezan
con «Borrador» ni «Inscripciones». «Revisión de muestra» = `tests/flujo-escritura.test.ts:58-72`.

*Nicho jurídico (`capausuario_nicho_juridico/tests/cierre5-integracion.test.ts`)*
- **C16** · Dado los datos del nicho · Cuando, en este orden: (1) la editora crea tres operaciones `escritura` con las
  muestras, procesa cada una hasta `pendiente_revision`, aplica la revisión de muestra y la aprueba hasta `generada`;
  (2) pide `GET equivalences` y acepta la propuesta de `comprador.profesion`; (3) crea y procesa una cuarta operación;
  (4) le aplica la revisión de muestra sin `comprador.profesion` y la aprueba; (5) el admin crea en `notarias` el ítem
  «Notaría Prueba» con correo `notaria@destino.test`; (6) la editora pide `GET jobs/<4.ª>/send` y hace `POST` con esa
  notaría y el `texto` del `GET` · Entonces:
  - tras (1), `encolar` se llamó con `leer` y con `generar` para cada operación, y `cola_trabajos` queda vacía;
  - tras (2), la lista trae una propuesta con `field: "comprador.profesion"`, `from` «CONDUCTOR» y `to` «empleada», y
    ninguna de `comprador.nombre`, `operacion.numero` ni de un campo de tipo `number` o `percent`; aceptarla responde 200
    con `status: "aceptada"`, y `GET equivalences/accepted` la lista;
  - tras (3), `fields["comprador.profesion"]` de la cuarta tiene `value` «empleada», `origin: "equivalence"` y
    `equivalence.from` «CONDUCTOR»;
  - tras (4), el texto de su salida, leído como en `tests/flujo-escritura.test.ts:107`, contiene «chilena, soltera,
    empleada»;
  - tras (6), `enviar` se llamó una vez con `para` «notaria@destino.test», un adjunto cuyo nombre termina en «.docx» y el
    texto fijo de la escritura (`01-spec-RF-81.md` S4). La cuarta operación suma un elemento en `envios` con
    `destinoNombre` «Notaría Prueba» y una línea «documento enviado» en `job.audit`.

  · **Integración:** documentos — une RF-79 · C8 con RF-82 · C1, C4, C5, C15, C16 y C22 y RF-81 · C20 y C21 (la
  equivalencia se aplica en la lectura que corre por la cola y llega al documento que se envía a la notaría)
  · **Respuesta:** issue.md §Respuestas RF-81 · P1 y P2, y RF-82 · P1 y P2
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts` › «C16 · la profesión corregida tres veces llega a la escritura que se envía a la notaría»
- **C17** · Dado los datos del nicho, la empresa habilitada por el operador y una operación `escritura` N sin mutuaria y
  sin archivos · Cuando la editora hace `PUT night` con `{ jobIds: ["<N>"] }` · Entonces responde 200 con `cola: []` y
  `rechazadas` = `[{ jobId: "<N>", nombre: <nombre de N>, faltan: [<nombre del tipo de insumo «ode» del pack>] }]`, y N
  queda sin `noche`.

  · **Integración:** estados — une RF-80 · C5 (la ruta) con RF-80 · C18 (`missingInputs` del pack jurídico) y RF-63 (los
  insumos exigidos por omisión)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts` › «C17 · sin la ODE no entra a la noche y dice cuál falta»

*Navegación*
- **C18** · Dado la tanda construida y los enlaces que fijan las specs: `carpeta_vencida` (`/configuracion/empresa`,
  RF-77 · C20), la vuelta de la conexión (`/configuracion/empresa?carpeta=conectada`, RF-77 · C9), `carpeta_vigilada`
  (`/inicio`, RF-78 · C12), `resumen_noche` (`/inicio`, RF-80 · C16), el enlace del diálogo de envío (`/mantenedores`,
  RF-81 · C24) y la vuelta del cobro (`/configuracion/plan`, C19) · Cuando la prueba lee las fuentes con `fs` (el nicho no
  tiene entorno DOM) · Entonces:
  - `app/(app)/configuracion/empresa/page.tsx` importa `@capabase/estructura/rutas/configuracion-empresa`, y
    `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx` contiene `SeccionCarpeta` y
    `carpetaVigilada`;
  - `app/(app)/inicio/page.tsx` contiene `ResultadoNoche`;
  - existe `app/(app)/mantenedores/page.tsx`, y `pack.catalogs` trae `notarias` con nombre «Notarías»;
  - `app/(app)/configuracion/plan/page.tsx` importa `@capabase/estructura/rutas/configuracion-plan` y
    `app/precios/page.tsx` importa `@capabase/estructura/rutas/precios`;
  - `app/(app)/operaciones/page.tsx` contiene `ParaLaNoche` y `BotonParaLaNoche`;
  - `app/(app)/operaciones/[id]/page.tsx` contiene `CarpetaPendiente` y `enviar-documento`;
  - `app/(app)/operaciones/[id]/insumos/page.tsx` contiene `folderCopyError`;
  - `app/(app)/operaciones/[id]/revision/page.tsx` contiene `BORRADOR_SIN_REVISAR` y `equivalence-proposals`;
  - `app/(app)/configuracion/documentos/page.tsx` contiene `equivalencias-guardadas`;
  - `components/review/field-row.tsx` contiene `case "equivalence"`.

  · **Integración:** navegación — une RF-77 · C9, C20 y C25 con RF-78 · C12 y C18, RF-80 · C16 y C25, RF-81 · C23 y C24,
  RF-76 · C15 y C16, RF-82 · C17, C18 y C28 y RF-43 · C19 / RF-44 · C21 y C22 (cada enlace de un correo o de una vuelta
  lleva a una pantalla que existe y monta lo del bloque; las pantallas que tocan dos bloques conservan lo de los dos)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts` › «C18 · los enlaces de la tanda llevan a pantallas que existen y las compartidas conservan cada bloque»
- **C19** · Dado el motor Flow y el motor Lemon Squeezy, con `CAPABASE_APP_URL=https://app.prueba.test` · Cuando, en el
  motor Flow, llegan `GET cobro/flow/vuelta?token=tok_reg_1`, `POST cobro/flow/vuelta` con el cuerpo `token=tok_reg_2` y
  `GET cobro/lemonsqueezy/vuelta`; y en el motor Lemon Squeezy, `GET cobro/lemonsqueezy/vuelta` y `GET cobro/flow/vuelta` ·
  Entonces:
  - las dos vueltas de Flow y la de Lemon Squeezy en su motor responden 303 con `Location`
    `https://app.prueba.test/configuracion/plan?pago=confirmando`;
  - el `GET` de Flow hizo una sola petición, `GET …/customer/getRegisterStatus` con `token=tok_reg_1`; el `POST` de Flow y
    la vuelta de Lemon Squeezy no hicieron ninguna (el handler solo pasa la query, `01-spec-RF-43.md` S1; Lemon Squeezy no
    tiene `procesarVuelta`);
  - la vuelta del proveedor que no es el elegido responde 404 `{ "error": "Ruta no encontrada" }`;
  - ninguna vuelta suma registros a `eventos_cobro` ni a `cobros`.

  · **Integración:** navegación — une RF-43 · C2 (`url_return`) y C8 con RF-44 · C3 (`redirect_url`) y RF-18 (la vuelta
  redirige a Plan y facturación y nunca aplica un pago)
  · **Verifica:** `capabase_core/test/integracion-cierre5-cobro.test.ts` › «C19 · la vuelta de Flow y de Lemon Squeezy lleva a Plan y facturación»

*Pantallas del paquete (`capa_estructura_sass/src/contenedores/cierre5-integracion.test.tsx`)*
- **C20** · Dado `PaginaPlan` (de `contenedores/configuracion-plan.tsx`) con el SDK simulado y el admin, en cuatro casos:
  (a) `api.account` con `estado` «activa», `cancelarAlFinal: true`, `periodoFin` «2027-01-10T15:00:00.000Z», `sinReanudar:
  true` y el plan `profesional` con `precioMensual` «49000» sin `precioUsd`; (b) igual sin `cancelarAlFinal`; (c) igual que
  (a) sin `sinReanudar` y con `precioUsd` «49.00» en el plan; (d) igual que (c) sin `cancelarAlFinal`. Además,
  `DetalleEmpresa` (de `plataforma/detalle-empresa.tsx`) con `trabajoNocturno: false` y el perfil de facturación con
  `pais` «Uruguay» y `nombreLegal` «Empresa Prueba LLC» · Cuando la pantalla carga; en (b) y (d), el admin hace clic en
  «Cancelar plan»; y se dibuja el detalle · Entonces:
  - (a) no hay botón «Reanudar plan», se ve «Podrás contratar de nuevo cuando termine el período pagado.», se ve «+ IVA» y
    no aparece «US$»;
  - (b) el diálogo «Cancelar tu plan» muestra «Con este medio de pago no podrás reanudar el plan. Podrás contratar de
    nuevo cuando termine el período pagado.» antes de confirmar;
  - (c) hay botón «Reanudar plan», se ven «US$ 49.00 al mes» y «Los impuestos de tu país se calculan al pagar.», y no se
    ve «+ IVA»;
  - (d) el diálogo «Cancelar tu plan» no muestra «Con este medio de pago no podrás reanudar el plan.»;
  - el detalle muestra «Habilitar trabajo nocturno», «País» con «Uruguay» y «Nombre legal» con «Empresa Prueba LLC».

  · **Integración:** estados — une RF-43 · C19 y C20 con RF-44 · C22 y C28 y RF-80 · C23 (dos bloques cambian
  `plan-actual.tsx` y `configuracion-plan.tsx`, y otros dos `detalle-empresa.tsx`: la pantalla muestra lo que el servidor
  decide para cada proveedor sin mezclar los dos)
  · **Respuesta:** issue.md §Respuestas RF-43 · P0 y RF-44 · P3
  · **Verifica:** `capa_estructura_sass/src/contenedores/cierre5-integracion.test.tsx` › «C20 · Plan y facturación con Flow y con Lemon Squeezy, y el detalle de la consola»
- **C21** · Dado `rotuloAviso` de `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` con `{ producto:
  "Producto Prueba", empresa: "Empresa Prueba" }` · Cuando se pide el rótulo de `carpeta_vencida`, `carpeta_vigilada` y
  `resumen_noche` · Entonces son, en ese orden, «El acceso a tu carpeta venció», «Llegaron archivos a la carpeta de
  entrada» y «Resultado de la noche» (ninguno es el nombre legible «Carpeta vencida», «Carpeta vigilada» ni «Resumen
  noche»).

  · **Integración:** coherencia — une RF-77 · C20, RF-78 · C21 y RF-80 · C26 (tres bloques suman su rótulo al mismo
  archivo, igual al asunto que C23 mide en el catálogo del núcleo)
  · **Respuesta:** issue.md §Respuestas INT-1 · P4
  · **Verifica:** `capa_estructura_sass/src/contenedores/cierre5-integracion.test.tsx` › «C21 · los rótulos de los avisos nuevos son sus asuntos»

*Coherencia de la tanda*
- **C22** · Dado la tanda construida (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`,
  FA-138) · Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck`,
  `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter capausuario_nicho_juridico test`, `pnpm --filter capausuario_nicho_juridico typecheck`,
  `pnpm --filter capausuario_nicho_generico test` y `pnpm build` · Entonces los ocho terminan con código 0.

  · **Integración:** coherencia — une las suites de los bloques 1–7 con los cuatro archivos de esta spec
  · **Verifica:** los ocho comandos y su código de salida. Diff de la integración para el auditor:
  `git diff origin/dev...HEAD -- capabase_core/test/integracion-cierre5.test.ts capabase_core/test/integracion-cierre5-cobro.test.ts capa_estructura_sass/src/contenedores/cierre5-integracion.test.tsx capausuario_nicho_juridico/tests/cierre5-integracion.test.ts ':(exclude).fabrica'`
- **C23** · Dado `RUTAS`, `TAREAS`, `catalogoAvisos` y el texto de `capabase_core/src/engine/capabase.ts` con la tanda
  construida · Cuando la prueba los lee · Entonces:
  - `RUTAS` trae con `sesion: true` y sin `operador` estas 16 rutas: `POST jobs/:id/outputs/:salida/folder`,
    `GET carpeta`, `POST carpeta/conectar`, `GET carpeta/vuelta`, `DELETE carpeta`, `GET night`, `PUT night`,
    `POST night/now`, `GET jobs/:id/night-preview`, `GET jobs/:id/send`, `POST jobs/:id/send`, `GET equivalences`,
    `POST equivalences/:id/accept`, `POST equivalences/:id/dismiss`, `GET equivalences/accepted` y
    `DELETE equivalences/:id`. Además trae `POST plataforma/orgs/:id/night-work` con `operador: true`, y ninguna fila con
    `vigilad` en su patrón;
  - las rutas con `sesion: false` son exactamente las 21 de `PUBLICAS_PERMITIDAS` de `origin/dev`
    (`capabase_core/test/aislamiento.test.ts:425-438`, copiadas literal en la prueba): la tanda no suma rutas públicas, y
    Flow y Lemon Squeezy usan las tres `cobro/:proveedor/*` que ya existen;
  - los nombres de `TAREAS` son, en orden, `purga`, `prueba`, `cobros`, `morosidad`, `cuota`, `bienvenida`, `avisos`,
    `limpieza`, `respaldo`, `vencimientos`, `resumen_mensual` y `noche`, y `noche` tiene `frecuencia: "horaria"`;
  - `catalogoAvisos` tiene 28 eventos, entre ellos `carpeta_vencida` (asunto «El acceso a tu carpeta venció»),
    `carpeta_vigilada` (asunto «Llegaron archivos a la carpeta de entrada») y `resumen_noche` (asunto «Resultado de la
    noche»), los tres con `apagable: true`;
  - el texto de `capabase.ts` no contiene `createLimiter(` ni `this.launch(`.

  · **Integración:** coherencia — une RF-76 · C17, RF-78 · C22 y S3, RF-79 · C9 y S5 y RF-80 · C16 con RF-77 · C11 y C20,
  RF-78 · C12, RF-81 · C18, RF-82 · C11, RF-43 (NO de rutas) y RF-44 (NO de rutas) (lo que cada bloque suma y lo que dice
  que no suma, medido sobre la tanda entera)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 y P2
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C23 · rutas, tareas y avisos finales de la tanda»
- **C24** · Dado la tanda construida · Cuando se corren, cada uno en su propia llamada,
  `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica'`,
  `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` y
  `git diff origin/dev...HEAD --stat -- package.json capabase_core/package.json capa_estructura_sass/package.json capausuario_nicho_juridico/package.json capausuario_nicho_generico/package.json pnpm-lock.yaml ':(exclude).fabrica'` ·
  Entonces:
  - en la salida del primero, las líneas que empiezan con `+` tienen 0 coincidencias, sin distinguir mayúsculas, de
    `notar[ií]a`, `mutuari`, `conservador`, `abogad`, `comprador`, `deslinde` y `superficie`;
  - el segundo y el tercero no imprimen nada.

  · **Integración:** coherencia — une RF-81 · C22 y RF-82 · C14 (que miden solo sus módulos) sobre todo el núcleo de la
  tanda, cobro incluido (ADR-045), y RF-77 · C26, RF-78 · C22, RF-43 · C21 y RF-44 · C30 con el «Sin dependencias nuevas»
  del pedido
  · **Respuesta:** issue.md §Respuestas INT-1 · P2 (el `git diff` de los `package.json` y el lockfile)
  · **Verifica:** los tres comandos y su salida; el primero filtrado con `grep -E '^\+' | grep -ciE 'notar[ií]a|mutuari|conservador|abogad|comprador|deslinde|superficie'` imprime `0`
- **C25** · Dado `cobroFromEnv` de `capabase_core/src/cobro/proveedor.ts` y `console.warn` espiado · Cuando se llama con:
  (a) `CAPABASE_COBRO=flow` y sus variables de los datos del cobro; (b) `CAPABASE_COBRO=lemonsqueezy` y las suyas;
  (c) `CAPABASE_COBRO=mercadopago` con `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` y `CAPABASE_APP_URL` de prueba;
  (d) `CAPABASE_COBRO=flow` con solo las variables de Lemon Squeezy · Entonces:
  - (a) da `id` «flow» con `sinReanudar: true`; (b) da `id` «lemonsqueezy» y (c) `id` «mercadopago», los dos sin
    `sinReanudar`; en (a), (b) y (c) `console.warn` no se llamó;
  - (d) da `id` «manual» y un solo `console.warn` que contiene «FLOW_API_KEY» y no contiene «ls_clave_prueba» ni
    «secreto_prueba»;
  - `JSON.stringify` de cada proveedor no contiene ningún valor de sus variables.

  · **Integración:** coherencia — une RF-43 · C13 y C15 con RF-44 · C1 y C11 (dos bloques cambian `proveedor.ts`,
  `contrato.test-kit.ts` y las exportaciones de `mercadopago.ts`; Mercado Pago sigue igual, y sus pruebas siguen verdes
  en C22)
  · **Respuesta:** issue.md §Respuestas RF-43 · P0 y RF-44 · P0
  · **Verifica:** `capabase_core/test/integracion-cierre5-cobro.test.ts` › «C25 · cada proveedor se elige por sus variables y solo Flow declara que no reanuda»

Comandos de la integración: `pnpm --filter @capabase/core exec vitest run test/integracion-cierre5.test.ts test/integracion-cierre5-cobro.test.ts`,
`pnpm --filter @capabase/estructura exec vitest run src/contenedores/cierre5-integracion.test.tsx` y
`pnpm --filter capausuario_nicho_juridico exec vitest run tests/cierre5-integracion.test.ts`.

Camino de error: C1 y C2 (carpeta caída y acceso vencido, con el motivo canónico), C8 (409 de reanudar con Flow), C10 y C11
(403, 404, 401 y 402 con los textos del núcleo; notificación ajena o sin firma), C12 (sin red, con el mensaje canónico),
C14 (409 y 404), C19 (404 de la vuelta ajena). Regla D: este bloque no agrega botones; la de cada pantalla la fija su RF
(RF-76 · C12, RF-77 · C22, RF-78 · C19, RF-80 · C20, RF-81 · C25, RF-82 · C19 y C27, RF-43 · C20 y RF-44 · C23 y C26).

## 6. Riesgos y supuestos
- **Riesgo de datos:** las pruebas usan `MemoryStore`, carpeta temporal, `LocalGateway`, `fetch` simulado y el correo
  doble, con datos inventados o de `muestras/`. Nunca tocan la base, el bucket, OneDrive, Google Drive, Brevo, Flow, Lemon
  Squeezy ni un correo reales. **Lo irreversible con código real, en la tanda:**
  - correos a terceros: el envío a la notaría con la escritura adjunta (RF-81), y los avisos `carpeta_vencida`,
    `carpeta_vigilada`, `resumen_noche` y `pago_recibido`;
  - escrituras y, desde la Respuesta RF-77 · P2, borrados en la carpeta externa del cliente (RF-76 y RF-77), acotados a
    los ítems que la app creó y nadie cambió (C5, C7);
  - en Flow y Lemon Squeezy: crear planes, clientes, suscripciones y checkouts, cambiar, cancelar, anular y reanudar
    (RF-43 y RF-44), con las cuentas reales solo en la etapa final del responsable;
  - la cola guarda el correo de quien pidió cada trabajo (RF-79), la carpeta vigilada crea operaciones sin persona (RF-78)
    y la purga borra equivalencias no aceptadas (RF-82).

  Este bloque no escribe nada de eso: solo agrega pruebas. Sin orquestador.
- **Riesgo de seguridad:** C10 fija rol, empresa, sesión y cuenta en las 16 rutas de empresa y en la del operador. C11 fija
  que cambiar, cancelar y reanudar son solo del admin y que una notificación sin firma o de otro proveedor no aplica nada.
  C23 fija que la tanda no suma rutas públicas. C2, C15 y C25 fijan que el token de OneDrive, las claves del cobro y los
  errores crudos no llegan a la base, a los avisos, a los correos ni a un log.
- **Nivel esperado: alto.** Lo suben, en la tanda, `capabase_core/src/engine/**`, `src/api/**`, `src/avisos/**`,
  `src/tareas/**`, `src/cobro/**` y `src/plataforma/suscripciones.ts` (`riesgo.reglas_proyecto` de `factory.config.json`;
  skills `reglas-proyecto` y `plataforma-datos`). Este bloque toca solo pruebas (bajo). Sin auto-merge.
- **S1** · Las pruebas del núcleo van en `capabase_core/test/` y las del nicho en `tests/`. Gana la skill
  `reglas-proyecto` sobre la prueba co-ubicada de `spec-factory`, y se reporta, como en las tandas #65 y #66. La del
  paquete va co-ubicada en `src/contenedores/`, junto a `configuracion-plan.test.tsx`.
- **S2** · El rastro de cada paso es `job.audit`, `org_audit`, `avisos`, `tareas_corridas`, `cola_trabajos`,
  `eventos_cobro` y `bitacora_plataforma` (skill `plataforma-datos`: no hay otra tabla).
- **S3** · Los nombres de campos, rutas y textos son los de las specs hermanas (por ejemplo, la «Forma fijada» de
  `01-spec-RF-80.md` §5 o el campo del país en el detalle de la consola de `01-spec-RF-44.md` C28). Si un bloque construido
  los nombra distinto dentro de lo que su spec permite, el criterio mide el mismo comportamiento con los suyos.
- **S4** · En C3–C5, C8, C9, C14 y C15 se simula solo `Date` cuando hace falta una hora. Los temporizadores siguen reales,
  para que la cola tome y termine los trabajos.
- **S5** · Si un bloque quedó parcial o bloqueado, sus criterios de aquí quedan en rojo y se informan como de ese bloque.
- **S6** · En C4 y C5, «una operación ya leída de noche no se completa» sale del texto de la Spec (RF-78: «crea o completa
  operaciones **en borrador**») y de RF-78 · S6 y C8 (solo sin `startedAt`). La noche lee «como `process`»
  (`01-spec-RF-80.md` §3), que pone `startedAt`.
- **S7** · En C16, la revisión de muestra puede dejar otras propuestas además de la de `comprador.profesion`: C16 solo
  exige que esa esté y que no haya ninguna de un campo excluido.
- **S8** · En C5, la ronda importa el archivo de OneDrive como `via: "folder"` sin copiarlo de vuelta a la carpeta: es lo
  que exigen RF-78 · C23 («toda petición … tiene método `GET`») y RF-78 · S10. Por eso la baja de C5 no tiene una copia
  del insumo que borrar fuera, y lo que dejó el cliente no queda registrado como ítem de la app (RF-77 S6).
- **S9** · En C8, C9 y C11, el motor recibe el adaptador por `cfg.cobro`, como `01-spec-RF-43.md` C16 y
  `01-spec-RF-44.md` C12–C20; `cobroFromEnv` se prueba aparte en C25. Un motor tiene un solo proveedor (RF-18), así que
  Flow y Lemon Squeezy van en motores distintos del mismo archivo.
- **S10** · En C5, la ronda reconoce el archivo por proveedor, `id` del ítem y `tamano` (RF-78 · S7, con la forma de
  `listar` de RF-77 · S20 y C27). El simulador solo necesita dar esos datos; si además diera una fecha de modificación,
  la ronda no la usa.
- **S11** · En C12 (a), el interruptor de la carpeta vigilada queda habilitado con OneDrive `vencida`: RF-78 solo lo
  deshabilita con Google Drive conectado (RF-78 §3 SÍ y C26). Con la conexión vencida, la ronda se salta a la empresa
  (RF-78 · S2 y C25 (c)); la pantalla no lo dice, y eso queda en §8.
- **Comandos sin correr:** este redactor no tiene consola en esta pasada. Los `grep` y `git diff` de C13, C22 y C24 siguen
  la forma de los que ya usan las specs hermanas (`01-spec-RF-77.md` C26, `01-spec-RF-78.md` C22) y la tanda #66, y el
  probador los corre antes de construir. Medido con Grep en esta pasada: `toHaveLength(38)` en
  `solo-lectura.test.ts:239`, `PUBLICAS_PERMITIDAS` en `aislamiento.test.ts:425` y 11 `nombre:` en `tareas.ts`.

## 7. Preguntas abiertas
Ninguna de producto que bloquee esta spec. Las cuatro de la versión anterior las contestó `smorales-ia` (INT-1 · P1 a P4)
y quedan aplicadas en C5, C12, C21, C23 y C24. La P1 técnica de la versión anterior (la fecha de modificación en el
listado) quedó cerrada con `01-spec-RF-78.md` reescrita (S7: proveedor, `id` y `tamano`; S10 de aquí). Quedan dos que ya
están en otras specs:
- P1 · `01-spec-RF-43.md` (§8) y `01-spec-RF-44.md` (§7 P1) construyen con respuestas que cambian el texto vigente de la
  Spec (RF-24 «`POST account/resume` la deshace»; RN-05, RF-15, RF-18 y RF-57 en CLP con IVA). C8, C9, C20 y C25 miden lo
  que dicen las respuestas. · **Bloquea:** no · **Se resuelve con:** el PR a `docs/_md/` de `smorales-ia` que esas dos specs
  ya piden; esta spec no agrega comportamiento.
- P2 · `01-spec-RF-77.md` §7 P1 pregunta si la baja de la empresa también borra fuera lo que la app creó; se construye que
  no (RF-77 S18) y C6 lo mide («el simulador no registra ninguna petición»). Si `smorales-ia` responde que sí, C6 cambia
  con esa respuesta. · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas (RF-77 · P1 de la vuelta siguiente).

## 8. Fuera de la Spec
- Nada nuevo. Las uniones de arriba combinan comportamientos que ya están en el SÍ de cada bloque.
- La carpeta vigilada sobre Google Drive y el permiso de Google que haría falta para eso (Respuesta INT-1 · P3).
- Que la pantalla diga que la carpeta vigilada no corre mientras el acceso a OneDrive está vencido (S11): ninguna spec
  ni la Spec lo piden; el aviso `carpeta_vencida` de RF-77 ya pide reconectar.
- Las claves y cuentas reales de OneDrive, Google Drive, Flow y Lemon Squeezy, y el contraste de sus tablas «por
  confirmar»: quedan para la etapa final del responsable (`capa_estructura_sass/06-plan-cierre-tandas.md` fila 6). Ese
  pedido aún no tiene spec, así que no entra a un «Alcance NO» con su número.
