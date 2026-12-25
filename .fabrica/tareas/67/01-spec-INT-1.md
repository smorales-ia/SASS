# Spec · tarea 67 · INT-1 · Integración de la tanda «cierre 5 · carpeta del cliente, cola nocturna y envíos» (bloque 8)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, paquete `@capabase/estructura` y nicho jurídico) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 (tanda, `· solo INT-1`, bloque 8 de 8)

## 1. Objetivo
Probar juntos, sobre un mismo motor, los caminos que los bloques 1 a 5 construyen por separado. Leer y generar pasan por
la cola. Una carpeta caída o vencida no tumba la generación. La noche deja una vista previa que no sale de la app y, al
aprobar, el documento llega a la carpeta conectada y se puede enviar a la notaría. La carpeta vigilada crea borradores
que la noche procesa. Una corrección repetida se vuelve equivalencia y se aplica en la lectura por la cola. La baja de la
empresa se lleva todo lo nuevo. Lo notan el admin, el editor y el lector de una empresa, y el operador de la consola.
Flow (RF-43) y Lemon Squeezy (RF-44) quedan fuera mientras sus specs sigan bloqueadas.

## 2. Contexto (fuentes)
- **Specs de la tanda** (leídas completas el 25-dic-2026):
  - `Estado: LISTA`: `01-spec-RF-79.md` (bloque 1, base), `01-spec-RF-76.md` y `01-spec-RF-77.md` (bloque 2),
    `01-spec-RF-78.md` (bloque 3), `01-spec-RF-80.md` (bloque 4), `01-spec-RF-81.md` y `01-spec-RF-82.md` (bloque 5).
    Cada criterio de abajo cita los que une («RF-xx · Cn»), con la numeración de esas versiones.
  - `BLOQUEADO`: `01-spec-RF-43.md` (bloque 6, cómo se reanuda con Flow) y `01-spec-RF-44.md` (bloque 7, moneda del cobro
    de Lemon Squeezy). Esta spec no los une (§3 NO).
- **Spec §1.15** (por el mapa: línea 212, 12 líneas; RF-76 a RF-82 en 216–222, sin ⚠). **Spec §1.13**: RN-11 (nada llega
  a la carpeta ni sale de la app sin la aprobación de una persona con rol para aprobar, línea 183) y RN-12 (solo datos
  ficticios). **Spec §1.4** RF-13 (cuenta suspendida, solo lectura: 402). RF-28 (tareas del propio servidor). RF-25,
  RF-29 y RF-30 (avisos con texto fijo). RF-63 (insumos exigidos por omisión).
- **Lo que las hermanas dejan a esta** (Grep `INT-1` y `→ #67` en `01-spec-RF-*.md`, 25-dic-2026):
  - `01-spec-RF-81.md` S3: «Lo debe comprobar INT-1: un trabajo con solo la vista previa nocturna responde `sin_aprobar`
    y 409». Va en C9.
  - `01-spec-RF-80.md` §5 «Forma fijada»: los campos `Org.trabajoNocturno`, `Job.noche`, `Job.nocheResultado`,
    `Job.vistaPrevia` y las respuestas de `GET night` y `PUT night` que usa esta spec tal cual.
  - Los `→ #67` de `01-spec-RF-79.md` §3 NO (RF-76, RF-78 y RF-80) apuntan a bloques que los tienen en su SÍ. Ninguno deja
    algo a INT-1.
- **Costuras medidas entre specs** (FA-48, 25-dic-2026; técnicas, para el director, detalle en §6 y §7):
  - `01-spec-RF-76.md` C17 (`git diff … tareas.ts` vacío) choca con `01-spec-RF-80.md` §4 (suma `noche` a `TAREAS`).
  - `01-spec-RF-78.md` C22 (`git diff … capabase_core/src/api` vacío) choca con RF-76, RF-77, RF-80, RF-81 y RF-82, que
    tocan `capabase_core/src/api/`.
  - `01-spec-RF-80.md` §4 no lista cinco pruebas que fijan `TAREAS` o el catálogo de avisos a mano.
  - `01-spec-RF-78.md` S2 lista la carpeta de entrada «por el conector de RF-77», pero el contrato de RF-77 solo trae
    `guardar` y `existe` (`01-spec-RF-77.md` §4 y §3 NO).
- **Código medido (25-dic-2026; ningún bloque construido):**
  - `capabase_core/test/solo-lectura.test.ts:227` (`GRUPOS` = `jobs`, `catalogs`, `templates`, `team`, `inbox`) y `:239`
    (`toHaveLength(38)`). Al cerrar la tanda: 38 + 1 (RF-76, `POST jobs/:id/outputs/:salida/folder`) + 1 (RF-81 · C19) +
    2 (RF-82 · C12, que suma `equivalences` a `GRUPOS`) = **42**. Las rutas de RF-77 (`carpeta`) y RF-80 (`night`) no
    entran en `GRUPOS`.
  - `capabase_core/test/aislamiento.test.ts:425-438` (`PUBLICAS_PERMITIDAS`, 21 rutas), `:554-569` (C4: toda ruta con
    sesión tiene caso; C5: sin sesión responde 401 «Tu sesión terminó. Vuelve a entrar.»).
  - `capabase_core/src/tareas/tareas.ts:32-44`: 11 tareas, la última `resumen_mensual`. Fijan la lista a mano:
    `test/tareas.test.ts:45`, `test/tareas-hora.test.ts:23`, `test/registro-errores.test.ts:285`,
    `test/respaldo.test.ts:152` y `test/integracion-cierre4.test.ts:329` (`TAREAS.at(-1)` = `resumen_mensual`).
  - `capabase_core/test/avisos-preferencias.test.ts:128`, `:230` (`toHaveLength(25)`) y `:232`, y
    `capabase_core/test/integracion-cuentas.test.ts:435` y `:452`: listas exactas de eventos y apagables.
  - `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts:11-33`: rótulo de cada evento en las
    preferencias.
  - `capausuario_nicho_juridico/app/(app)/configuracion/empresa/page.tsx:1` monta
    `@capabase/estructura/rutas/configuracion-empresa`, que exporta `PaginaEmpresa`
    (`capa_estructura_sass/src/rutas/configuracion-empresa.tsx:1-4`). Existen `app/(app)/inicio/page.tsx`,
    `app/(app)/mantenedores/page.tsx`, `app/(app)/operaciones/page.tsx`, `app/(app)/operaciones/[id]/page.tsx`,
    `app/(app)/operaciones/[id]/insumos/page.tsx` y `app/(app)/operaciones/[id]/revision/page.tsx`.
  - `capabase_core/src/engine/capabase.ts:2069`: `process` pone `startedAt`.
  - `capausuario_nicho_juridico/tests/flujo-escritura.test.ts:59` y `:70` (la revisión de muestra cambia
    `comprador.profesion` de «CONDUCTOR» a «empleada») y `:107` (el texto generado contiene «chilena, soltera,
    empleada»). El arnés del nicho es el de `tests/cierre4-integracion.test.ts` (sin entorno DOM).
- **Precedente de forma:** `.fabrica/tareas/66/01-spec-INT-1.md` (pruebas de integración en `capabase_core/test/` y en
  `capausuario_nicho_juridico/tests/`, filas condicionales para pruebas que fijan cuentas).
- **Skills:** `reglas-proyecto` (prueba del núcleo en `capabase_core/test/`; mensajes canónicos; `src/engine/**` y
  `src/api/**` riesgo alto) · `plataforma-datos` (no hay tabla de auditoría propia: el rastro es `job.audit`, la bitácora
  de la empresa, `avisos` y `tareas_corridas`) · `stack-app` (Doppler: ningún valor de secreto en pruebas ni informes).
- ADR-002 · ADR-010 · ADR-045 · ADR-050 · RO-99 · RO-106 · RO-110 · RO-118. Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Tres archivos de prueba de integración: uno del núcleo (pack de prueba sin términos de un rubro), uno del paquete
  (`PaginaEmpresa` con las dos secciones nuevas) y uno del nicho jurídico con su pack real.
- **Estados:** C1–C5, C12. **Permisos:** C6–C8. **Documentos:** C9–C11. **Navegación:** C13. **Coherencia de la tanda:**
  C14–C16.
- Probar que la cola (RF-79) no reintenta una generación que terminó bien aunque la carpeta falle (RF-76), y que una
  falla de la carpeta conectada se separa del acceso vencido (RF-76 y RF-77).
- Probar que la vista previa nocturna (RF-80) no llega a la carpeta conectada (RF-77), no la toma el reintento horario
  (RF-76), no se envía a la notaría (RF-81 S3) y que, al aprobar, lo generado sí llega y sí se envía.
- Probar que lo que crea la carpeta vigilada (RF-78) no entra a la cola hasta que una persona lo procesa o lo marca para
  la noche (RF-80), y que una operación ya leída de noche no se completa con archivos nuevos.
- Probar que la equivalencia aceptada (RF-82) se aplica en la lectura que corre por la cola (RF-79) y llega al documento
  que se envía (RF-81), con el pack jurídico.
- Probar que la baja de la empresa borra lo de cada bloque (cola, conexión, registro de vistos y equivalencias).
- Dejar en verde las pruebas viejas que fijan a mano `TAREAS`, el catálogo de avisos o la cuenta de mutaciones, si al
  llegar aquí siguen en rojo por lo que la tanda agregó (filas condicionales de §4; RO-99: solo se agrega).

**NO**
- Rehacer un bloque o repetir sus criterios uno por uno: cada bloque los prueba en su archivo. Un criterio de aquí que
  falla por un bloque se informa como de ese bloque (S5), salvo las filas condicionales de §4.
- Construir aquí lo que falte a un bloque (una ruta, un campo, un texto, un rótulo, un método del conector): es un
  pendiente del bloque que lo tiene en su SÍ.
- Flow (RF-43) y Lemon Squeezy (RF-44): sus specs están `BLOQUEADO` (§2). Si `smorales-ia` responde y se construyen, esta
  spec se rehace con `· respuestas: issue.md` y suma sus criterios de cobro.
- La carpeta vigilada sobre una carpeta externa (OneDrive o Google Drive): ninguna spec de la tanda la construye (P3).
- Pruebas de pantalla con DOM en el nicho (agregar `jsdom` es una dependencia nueva): las pantallas del nicho se miden
  por su fuente (C13).
- Rutas, textos de pantalla, colecciones, eventos de aviso o dependencias nuevas; cambios en `package.json`, lockfile,
  `middleware.ts`, `next.config.ts` o `railway.json`.
- El nicho genérico, editar las specs de los bloques o la Spec (`docs/_md/`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-cierre5.test.ts` | crear | C1–C6, C9, C10 y C15 |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa-cierre5.test.tsx` | crear | C7 |
| `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts` | crear | C11–C13 |
| `capabase_core/test/solo-lectura.test.ts` | modificar | solo si al llegar aquí no dice `toHaveLength(42)` o le falta en su tabla una de las 4 mutaciones de C8 (S6) |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | solo si sigue en rojo por `resumen_noche`: el largo del catálogo (28), `APAGABLES` y la cuenta de no bloqueados (S6) |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | solo si sigue en rojo por `resumen_noche`: las listas exactas de `:435` y `:452` (S6) |
| `capabase_core/test/integracion-cierre4.test.ts` | modificar | solo si sigue en rojo por `noche`: `:329` deja de fijar el último lugar de `TAREAS` y mide que `resumen_mensual` siga en la lista (S6) |
| `capabase_core/test/registro-errores.test.ts` | modificar | solo si sigue en rojo por `noche`: la lista de `:285` suma `noche` (S6) |
| `capabase_core/test/respaldo.test.ts` | modificar | solo si sigue en rojo por `noche`: el filtro de `:152` también excluye `noche` (S6) |

C8, C14 y C16 se miden con comandos. Si otro archivo hace falta para unir, el constructor lo avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (los de toda la tanda) y de la carpeta de la tarea · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos del núcleo (C1–C6, C9, C10, C15)**, inventados (RN-12):
- **Empresas y personas:** «Empresa Prueba» (E) con `admin@prueba.test` (admin), `editora@prueba.test` (editor),
  `editor2@prueba.test` (editor) y `lector@prueba.test` (lector). Aparte, «Otra Prueba» (B) con `admin-b@prueba.test`, y
  una sesión de operador de la consola como en `01-spec-RF-80.md` C2.
- **Pack de prueba**, sin términos de un rubro. Tiene los campos `cliente.nombre` (`text`, alias «Nombre»),
  `cliente.rut` (`rut`, alias «RUT») y `cliente.profesion` (`text`, alias «Profesión»), y `equivalences: { exclude:
  ["cliente.nombre"] }`. Tiene el mantenedor `contactos` con «Contacto Uno» (`uno@destino.test`). Su plantilla fija `doc`
  tiene:
  - `review: "required"` y `renderBlocks` con un `pagebreak`;
  - `deliveryPath`, como `capabase_core/test/encontrar-operacion.test.ts:58`;
  - `intake: { titleField: "cliente.nombre", groupField: "cliente.rut" }`;
  - `send: { catalog: "contactos", emailField: "correo", text: "Texto fijo de prueba." }`.
- **Archivos:** `ficha.txt` con las líneas «Nombre: Cliente Prueba», «RUT: 11.111.111-1» y «Profesión: ING COMERCIAL».
- **Motor:** `MemoryStore` (PGlite solo donde se dice) y un almacenamiento sobre `LocalStorage` en un directorio
  temporal. Ese almacenamiento registra cada `put` y, mientras está «caída», rechaza `put` bajo `orgs/<E>/carpeta/` con
  `new Error("ECONNRESET cubo-x")` (`01-spec-RF-76.md` §5). Además, `LocalGateway` (sin IA ni red), el correo doble con
  `proveedor: "brevo"` y `enviar` espiado (`01-spec-RF-81.md` §5), y `vi.spyOn` sobre `app.cola.encolar` y
  `app.cola.soltar`.
- **OneDrive simulado:** `fetch` sin red (`01-spec-RF-77.md` §5). Los tokens son `rt-prueba-1` y `at-prueba`, y
  `vi.stubEnv` fija con valores de prueba `CAPABASE_CLAVE_CIFRADO`, `CARPETA_ONEDRIVE_CLIENT_ID`,
  `CARPETA_ONEDRIVE_CLIENT_SECRET` y `CAPABASE_APP_URL=https://app.ejemplo.cl`. «Conectada a OneDrive» = el registro
  que deja el camino de RF-77 · C8–C9 con la carpeta «Documentos Prueba».
- **Nombres de los pasos:** «Trabajo leído» = trabajo de `doc` con `ficha.txt`, procesado por la editora con
  `POST jobs/:id/process` hasta `pendiente_revision`. «Aprobar» = confirmar lo pendiente y `POST jobs/:id/approve` hasta
  `generada`. «Habilitada» = la acción del operador `POST plataforma/orgs/<E>/night-work` con `{ habilitado: true, motivo:
  "Prueba" }`.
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

  · **Integración:** estados — une RF-79 · C8, C14 y C15 con RF-76 · C1, C3 y S3 y RF-81 · C1 (la carpeta caída no es
  una falla del trabajo de la cola: no se reintenta 4 veces, el documento queda generado y se puede enviar)
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C1 · la cola no reintenta una generación que terminó con la carpeta caída»
- **C2** · Dado E conectada a OneDrive y dos trabajos leídos, A1 y A2 · Cuando:
  - (a) el simulador responde 503 a la subida de la salida de A1, la editora aprueba A1, después el simulador responde
    200 y corre una revisión horaria;
  - (b) la editora aprueba A2 con el simulador en 503, y en la revisión horaria siguiente la renovación del token
    responde 400 `{"error":"invalid_grant"}`.

  · Entonces:
  - en (a), tras aprobar, A1 queda `generada` con `folderError.reason` «Algo no salió bien. Inténtalo de nuevo.», sin
    `deliveredTo` ni `deliveredIn`. La conexión sigue `estado: "conectada"`, `avisos` no tiene registros
    `carpeta_vencida` y `soltar` no se llamó;
  - en (a), tras la revisión, la salida tiene `deliveredTo` = `<deliveryPath>/<nombre de la salida>.docx`, `deliveredIn:
    "onedrive"` y no tiene `folderError`. La subida del simulador apunta a la carpeta raíz «Documentos Prueba»;
  - en (b), tras la revisión, la salida de A2 tiene `deliveredTo`, no tiene `deliveredIn` ni `folderError`, y el archivo
    está en `orgs/<E>/carpeta/<deliveryPath>/`. La conexión queda `estado: "vencida"`, y `avisos` tiene un registro
    `carpeta_vencida` por admin y por canal (`app` y `correo`);
  - ningún registro de la base ni de `avisos` contiene `rt-prueba-1`.

  · **Integración:** estados — une RF-76 · C1, C3 y S3 con RF-77 · C16, C18 y S7 (una falla del proveedor queda pendiente
  y se reintenta por el conector; el acceso vencido avisa y guarda en la interna)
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
    anterior ya no existe. Durante (5), el simulador recibe una sola subida, la de esa salida, que trae
    `deliveredIn: "onedrive"`.

  · **Integración:** estados — une RF-80 · C8, C10, C15 y C17 con RF-79 · C8, RF-77 · C16 y RF-76 · C3 (la vista previa
  no llega a la carpeta conectada ni la toma el reintento horario; lo pendiente de la mañana va por la cola; lo aprobado
  sí llega) · RN-11
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C3 · la noche no saca nada de la app y lo aprobado llega a OneDrive»
- **C4** · Dado E habilitada, sin carpeta conectada, con `carpetaVigilada` `{ activa: true }` guardada por el admin con
  `PATCH settings` (ruta «Entrada»), y `Entrada/ode-a.txt` con el contenido de `ficha.txt` · Cuando, en este orden:
  (1) corre una ronda de RF-78 (su cuerpo, como en RF-78 · C6); (2) la editora hace `PUT night` con el id de la
  operación creada (A); (3) corre la tarea `noche` a las 22:05 del 10-mar-2027; (4) aparece `Entrada/anexo-a.txt`, con el
  mismo nombre y RUT, y corre otra ronda · Entonces:
  - tras (1), hay una sola operación A, de `doc`, con `name` «Cliente Prueba», `status` `borrador` o
    `documentos_cargados`, sin `startedAt` y con `outputs: []`. `encolar` no se llamó y `cola_trabajos` está vacía;
  - tras (2), `PUT night` responde 200 con `cola` = `[{ jobId: "<A>", nombre: "Cliente Prueba", orden: 1 }]` y
    `rechazadas: []`;
  - tras (3), A está en `pendiente_revision` con `vistaPrevia` y `nocheResultado`, y sin `noche`;
  - tras (4), A no tiene ningún archivo `anexo-a.txt`, y hay una segunda operación con `anexo-a.txt`, en `borrador` o
    `documentos_cargados`.

  · **Integración:** estados — une RF-78 · C6, C8 y C11 con RF-80 · C4 y C8 y RF-79 · C8 (lo que crea la carpeta vigilada
  es un borrador que no se lee solo; ya leído de noche, deja de ser un borrador que la carpeta completa) · Spec §1.15
  RF-78 «operaciones en borrador» (S7)
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C4 · la carpeta vigilada deja borradores que la noche lee»
- **C5** · Dado lo siguiente:
  - en E, la ronda de C4 (1) corrida (registro de vistos con 1 fila); después, E conectada a OneDrive, con un trabajo
    `leer` pendiente en `cola_trabajos` (puesto con `app.cola.encolar`) y una equivalencia aceptada (como RF-82 · C4);
  - en B, un trabajo pendiente en `cola_trabajos` y un registro en `equivalencias`.

  · Cuando el admin de E hace `DELETE org` con el nombre exacto · Entonces responde 200, y para E quedan vacíos
  `cola_trabajos` (por `orgId`), `conexiones_carpeta`, el registro de vistos de RF-78 y `equivalencias`. B conserva su
  trabajo en la cola y su equivalencia. Durante la baja, el simulador no registra ninguna petición `DELETE`.

  · **Integración:** estados — une RF-79 · C17, RF-77 · C14 y S6, RF-78 · C17 y RF-82 · C13 (cuatro bloques tocan
  `deleteOrg`; ninguno pisó lo de otro)
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C5 · la baja de la empresa se lleva lo de cada bloque»

*Permisos*
- **C6** · Dado E habilitada, con A `generada` (de C1, con su salida pendiente en la carpeta), una vista previa nocturna
  en el trabajo N y una propuesta `p` de la editora en `GET equivalences` (como RF-82 · C1). Para la columna «cuenta
  suspendida» se usa otro motor con los mismos datos y la suscripción `suspendida` · Cuando se hacen estas llamadas,
  primero las que deben rechazarse y después las permitidas · Entonces:

  | Llamada | lector | editora | admin de B | sin cookie | cuenta suspendida | permitida |
  |---|---|---|---|---|---|---|
  | `POST jobs/<A>/outputs/<salida>/folder` | 403 | — | 404 | 401 | editora: 402 | editora: 200 |
  | `GET carpeta` | 403 | 403 | 200 sin datos de E | 401 | — | admin: 200 |
  | `POST carpeta/conectar` `{"proveedor":"onedrive","carpeta":"Documentos Prueba"}` | 403 | 403 | — | 401 | admin: 200 | admin: 200 |
  | `DELETE carpeta` | 403 | 403 | 200 y el registro de E intacto | 401 | — | — |
  | `GET night` | — | 200 | — | 401 | — | — |
  | `PUT night` `{ "jobIds": ["<A>"] }` | 403 | — | 404 | 401 | editora: 402 | editora: 200 |
  | `POST night/now` | 403 | — | — | 401 | editora: 402 | — |
  | `GET jobs/<N>/night-preview` | 200 | 200 | 404 | 401 | — | — |
  | `POST plataforma/orgs/<E>/night-work` `{ "habilitado": true, "motivo": "Prueba" }` | — | — | — | — | — | admin de E: mismo status que `POST plataforma/orgs/<E>/suspend` con su sesión; operador: 200 |
  | `GET jobs/<A>/send` | 200 | 200 | 404 | 401 | — | — |
  | `POST jobs/<A>/send` `{ "destinoId": <Contacto Uno>, "texto": "Texto." }` | 403 | — | 404 | 401 | editora: 402 | editora: 200 |
  | `GET equivalences` | 200 `{ "proposals": [] }` | 200 con `p` | — | 401 | — | — |
  | `POST equivalences/<p>/accept` | 403 | — | 404 | 401 | editora: 402 | `editor2`: 404 |
  | `POST equivalences/<p>/dismiss` | 403 | — | 404 | 401 | editora: 402 | `editor2`: 404 |

  - todo 403 trae `{ "error": "Tu rol no permite esta acción" }`, todo 401 trae `{ "error": "Tu sesión terminó. Vuelve a
    entrar." }` y todo 402 trae el cuerpo `CUERPO_402` de `capabase_core/test/solo-lectura.test.ts`;
  - entre las rechazadas y las permitidas: A tiene el mismo `updatedAt`, la misma salida y ningún `envios`, `enviar` no
    se llamó, el simulador no registró peticiones, `conexiones_carpeta` de E no cambió, `p` sigue `propuesta` y N sigue
    con su `vistaPrevia`.

  · **Integración:** permisos — une RF-76 · C8, RF-77 · C11 y S11, RF-80 · C3, C6 y C9, RF-81 · C1, C10 y C18 y RF-82 ·
  C10 y C11 con RF-13 (Spec §1.4) y RO-118 (rol antes de buscar; lo ajeno, 404)
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C6 · roles, empresa y cuenta en las rutas de la tanda»
- **C7** · Dado `PaginaEmpresa` con el SDK simulado. `api.pack()` trae una plantilla con `intake`, `api.folderConnection()`
  responde `{ proveedor: "onedrive", estado: "vencida", carpeta: "Documentos Prueba", disponibles: ["onedrive"] }` y los
  ajustes no traen `carpetaVigilada` · Cuando entra el admin, entra el admin con `?carpeta=conectada`, entra la editora,
  y entra el admin con `api.folderConnection()` que rechaza como el SDK sin red · Entonces:
  - con el admin se ven «Carpeta de entrega», «El acceso a OneDrive venció. Los documentos se guardan en la carpeta
    interna hasta que la conectes de nuevo.» y el botón «Conectar de nuevo». También se ven, en la misma página,
    «Carpeta vigilada», el interruptor «Revisar la carpeta de entrada» y el campo «Carpeta de entrada» con «Entrada», y
    `api.folderConnection` se llamó una vez;
  - con `?carpeta=conectada` se ve además «La carpeta quedó conectada.»;
  - con la editora no aparecen «Carpeta de entrega» ni «Carpeta vigilada», y `api.folderConnection` no se llamó;
  - sin red se ve «No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.», y el nombre de la empresa
    y el bloque «Carpeta vigilada» siguen a la vista.

  · **Integración:** permisos — une RF-77 · C24 y C25 con RF-78 · C18 (las dos secciones que suman los bloques 2 y 3 a la
  misma página, solo para el admin, sin que el error de una tape la otra)
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa-cierre5.test.tsx` › «C7 · las dos carpetas en la página de la empresa, solo para el admin»
- **C8** · Dado la tanda construida · Cuando se corre `pnpm --filter @capabase/core exec vitest run
  test/aislamiento.test.ts test/solo-lectura.test.ts` y después `grep -c "toHaveLength(42)"
  capabase_core/test/solo-lectura.test.ts` · Entonces:
  - el primero termina con código 0, con «C4 · una ruta con sesión sin caso hace fallar la matriz», «C5 · toda ruta con
    sesión pide sesión» y «C1 · C8 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas y equipo
    responde 402» en verde;
  - la tabla de `solo-lectura.test.ts` incluye `POST jobs/:id/outputs/:salida/folder`, `POST jobs/:id/send`,
    `POST equivalences/:id/accept` y `POST equivalences/:id/dismiss`;
  - el `grep` imprime `1` (hoy `0`: la línea 239 dice `toHaveLength(38)`).

  · **Integración:** permisos — une RF-76 · C8, RF-77 · C11, RF-80 · C6, RF-81 · C18 y C19 y RF-82 · C11 y C12 con RF-13
  y RO-118 (38 + 1 + 1 + 2 = 42)
  · **Verifica:** el comando y el `grep`

*Documentos*
- **C9** · Dado E habilitada, sin carpeta conectada, el trabajo A de `doc` con `ficha.txt` marcado para la noche y la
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
  sale de la app por correo; lo que se envía es lo aprobado y generado) · RN-11
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C9 · la vista previa nocturna no se envía y lo aprobado sí»
- **C10** · Dado el correo doble y estos tres caminos en E, cada uno en su propio motor con los datos de arriba:
  - (a) conectada a OneDrive, la renovación responde `invalid_grant` al aprobar un trabajo (RF-77 · C18);
  - (b) sin carpeta conectada, una ronda de la carpeta vigilada asocia `Entrada/ode-a.txt` (RF-78 · C12);
  - (c) habilitada, la noche del 10-mar-2027 deja `lista` un trabajo marcado por la editora, y la tarea `noche` corre a
    las 06:05 del 11-mar-2027 (RF-80 · C16).

  · Cuando se mira cada llamada a `enviar` de esos avisos · Entonces:
  - (a) va a «admin@prueba.test» con asunto «El acceso a tu carpeta venció», y su texto contiene «OneDrive» y una URL que
    termina en «/configuracion/empresa»;
  - (b) va a «admin@prueba.test» con asunto «Llegaron archivos a la carpeta de entrada», y ninguna va a
    «editora@prueba.test»;
  - (c) va a «editora@prueba.test» con asunto «Resultado de la noche», y su texto contiene una URL que termina en
    «/inicio»;
  - ninguna de esas llamadas trae la clave `adjuntos`, y ninguna contiene `rt-prueba-1`, `invalid_grant`, `11.111.111-1`
    ni «ECONNRESET».

  · **Integración:** documentos — une RF-77 · C18 y C20, RF-78 · C12 y RF-80 · C16 con RF-81 · C15 y C17 (los avisos de
  la tanda salen por el mismo adaptador de correo, al que RF-81 sumó adjuntos, sin adjunto ni datos crudos)
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C10 · los correos de la tanda con sus asuntos y enlaces»

**Datos del nicho (C11–C13)**, con `capausuario_nicho_juridico/lib/pack.ts` real y el arnés de
`tests/cierre4-integracion.test.ts`. El motor es `Capabase` con `MemoryStore`, `LocalStorage` en carpeta temporal,
`LocalGateway` y el correo doble de arriba. La empresa «Empresa Prueba» se registra con `app.register` por
`admin@prueba.test`, y se suma `editora@prueba.test` (editor). Se usan la mutuaria y el proyecto de la semilla, la matriz
`plantillas/escritura-compraventa-mutuo.docx` vigente y los 4 archivos de `muestras/Operación de ejemplo` que no empiezan
con «Borrador» ni «Inscripciones». «Revisión de muestra» = `tests/flujo-escritura.test.ts:58-72`.

*Nicho jurídico (`capausuario_nicho_juridico/tests/cierre5-integracion.test.ts`)*
- **C11** · Dado los datos del nicho · Cuando, en este orden: (1) la editora crea tres operaciones `escritura` con las
  muestras, procesa cada una hasta `pendiente_revision`, aplica la revisión de muestra y la aprueba hasta `generada`;
  (2) pide `GET equivalences` y acepta la propuesta de `comprador.profesion`; (3) crea y procesa una cuarta operación;
  (4) le aplica la revisión de muestra sin `comprador.profesion` y la aprueba; (5) el admin crea en `notarias` el ítem
  «Notaría Prueba» con correo `notaria@destino.test`; (6) la editora pide `GET jobs/<4.ª>/send` y hace `POST` con esa
  notaría y el `texto` del `GET` · Entonces:
  - tras (1), `encolar` se llamó con `leer` y con `generar` para cada operación, y `cola_trabajos` queda vacía;
  - tras (2), la lista trae una propuesta con `field: "comprador.profesion"`, `from` «CONDUCTOR» y `to` «empleada», y
    aceptarla responde 200 con `status: "aceptada"`;
  - tras (3), `fields["comprador.profesion"]` de la cuarta tiene `value` «empleada», `origin: "equivalence"` y
    `equivalence.from` «CONDUCTOR»;
  - tras (4), el texto de su salida, leído como en `tests/flujo-escritura.test.ts:107`, contiene «chilena, soltera,
    empleada»;
  - tras (6), `enviar` se llamó una vez con `para` «notaria@destino.test», un adjunto cuyo nombre termina en «.docx» y el
    texto fijo de la escritura (`01-spec-RF-81.md` S4). La cuarta operación suma un elemento en `envios` con
    `destinoNombre` «Notaría Prueba» y una línea «documento enviado» en `job.audit`.

  · **Integración:** documentos — une RF-79 · C8 con RF-82 · C1, C4, C5 y C16 y RF-81 · C20 y C21 (la equivalencia se
  aplica en la lectura que corre por la cola y llega al documento que se envía a la notaría)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts` › «C11 · la profesión corregida tres veces llega a la escritura que se envía a la notaría»
- **C12** · Dado los datos del nicho, la empresa habilitada por el operador y una operación `escritura` N sin mutuaria y
  sin archivos · Cuando la editora hace `PUT night` con `{ jobIds: ["<N>"] }` · Entonces responde 200 con `cola: []` y
  `rechazadas` = `[{ jobId: "<N>", nombre: <nombre de N>, faltan: [<nombre del tipo de insumo «ode» del pack>] }]`, y N
  queda sin `noche`.

  · **Integración:** estados — une RF-80 · C5 (la ruta) con RF-80 · C18 (`missingInputs` del pack jurídico) y RF-63 (los
  insumos exigidos por omisión)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts` › «C12 · sin la ODE no entra a la noche y dice cuál falta»

*Navegación*
- **C13** · Dado la tanda construida y los enlaces fijados por las specs: `carpeta_vencida` (`/configuracion/empresa`,
  RF-77 · C20), la vuelta de la conexión (`/configuracion/empresa?carpeta=conectada`, RF-77 · C9), `resumen_noche`
  (`/inicio`, RF-80 · C16) y el enlace del diálogo de envío (`/mantenedores`, RF-81 · C24) · Cuando la prueba lee las
  fuentes con `fs` (el nicho no tiene entorno DOM) · Entonces:
  - `app/(app)/configuracion/empresa/page.tsx` importa `@capabase/estructura/rutas/configuracion-empresa`, y
    `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx` contiene `SeccionCarpeta` y
    `carpetaVigilada`;
  - `app/(app)/inicio/page.tsx` contiene `ResultadoNoche`;
  - existe `app/(app)/mantenedores/page.tsx`, y `pack.catalogs` trae `notarias` con nombre «Notarías»;
  - `app/(app)/operaciones/page.tsx` contiene `ParaLaNoche` y `BotonParaLaNoche`;
  - `app/(app)/operaciones/[id]/page.tsx` contiene `CarpetaPendiente` y `enviar-documento`;
  - `app/(app)/operaciones/[id]/insumos/page.tsx` contiene `folderCopyError`;
  - `app/(app)/operaciones/[id]/revision/page.tsx` contiene `BORRADOR_SIN_REVISAR` y `equivalence-proposals`;
  - `components/review/field-row.tsx` contiene `case "equivalence"`.

  · **Integración:** navegación — une RF-77 · C9, C20 y C25 con RF-78 · C18, RF-80 · C16 y C25, RF-81 · C23 y C24,
  RF-76 · C15 y C16 y RF-82 · C17 y C18 (cada enlace de un correo o de una vuelta lleva a una pantalla que existe y monta
  lo del bloque; las pantallas que tocan dos bloques conservan lo de los dos)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts` › «C13 · los enlaces de la tanda llevan a pantallas que existen y las compartidas conservan cada bloque»

*Coherencia de la tanda*
- **C14** · Dado la tanda construida (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`,
  FA-138) · Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck`,
  `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter capausuario_nicho_juridico test`, `pnpm --filter capausuario_nicho_juridico typecheck`,
  `pnpm --filter capausuario_nicho_generico test` y `pnpm build` · Entonces los ocho terminan con código 0.

  · **Integración:** coherencia — une las suites de los bloques 1–5 con los tres archivos de esta spec
  · **Verifica:** los ocho comandos y su código de salida. Diff de la integración para el auditor:
  `git diff origin/dev...HEAD -- capabase_core/test/integracion-cierre5.test.ts capausuario_nicho_juridico/tests/cierre5-integracion.test.ts capa_estructura_sass/src/contenedores/configuracion/pagina-empresa-cierre5.test.tsx ':(exclude).fabrica'`
- **C15** · Dado `RUTAS`, `TAREAS`, `catalogoAvisos` y el texto de `capabase_core/src/engine/capabase.ts` con la tanda
  construida · Cuando la prueba los lee · Entonces:
  - `RUTAS` trae con `sesion: true` y sin `operador` estas 14 rutas: `POST jobs/:id/outputs/:salida/folder`,
    `GET carpeta`, `POST carpeta/conectar`, `GET carpeta/vuelta`, `DELETE carpeta`, `GET night`, `PUT night`,
    `POST night/now`, `GET jobs/:id/night-preview`, `GET jobs/:id/send`, `POST jobs/:id/send`, `GET equivalences`,
    `POST equivalences/:id/accept` y `POST equivalences/:id/dismiss`. Además trae `POST plataforma/orgs/:id/night-work`
    con `operador: true`;
  - las rutas con `sesion: false` son exactamente las 21 de `PUBLICAS_PERMITIDAS` de `origin/dev`
    (`capabase_core/test/aislamiento.test.ts:425-438`, copiadas literal en la prueba): la tanda no suma rutas públicas;
  - los nombres de `TAREAS` son, en orden, `purga`, `prueba`, `cobros`, `morosidad`, `cuota`, `bienvenida`, `avisos`,
    `limpieza`, `respaldo`, `vencimientos`, `resumen_mensual` y `noche`, y `noche` tiene `frecuencia: "horaria"`;
  - `catalogoAvisos` tiene 28 eventos, entre ellos `carpeta_vencida`, `carpeta_vigilada` y `resumen_noche`, los tres con
    `apagable: true`;
  - el texto de `capabase.ts` no contiene `createLimiter(` ni `this.launch(`.

  · **Integración:** coherencia — une RF-76 · S2 y su NO de `TAREAS`, RF-78 · S3 y su NO de rutas, RF-79 · C9 y S5 y
  RF-80 · C16 y S1 con RF-77 · C20, RF-78 · C12, RF-81 · C18 y RF-82 · C11 (lo que cada bloque suma y lo que dice que no
  suma, medido sobre la tanda entera; reemplaza la lectura de RF-76 · C17 y RF-78 · C22, ver P1 y P2)
  · **Verifica:** `capabase_core/test/integracion-cierre5.test.ts` › «C15 · rutas, tareas y avisos finales de la tanda»
- **C16** · Dado la tanda construida · Cuando se corren, cada uno en su propia llamada,
  `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica'`,
  `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` y
  `git diff origin/dev...HEAD --stat -- package.json capabase_core/package.json capa_estructura_sass/package.json capausuario_nicho_juridico/package.json capausuario_nicho_generico/package.json pnpm-lock.yaml ':(exclude).fabrica'` ·
  Entonces:
  - en la salida del primero, las líneas que empiezan con `+` tienen 0 coincidencias, sin distinguir mayúsculas, de
    `notar[ií]a`, `mutuari`, `conservador`, `abogad`, `comprador`, `deslinde` y `superficie`;
  - el segundo y el tercero no imprimen nada.

  · **Integración:** coherencia — une RF-81 · C22 y RF-82 · C14 (que miden solo sus módulos) sobre todo el núcleo de la
  tanda (ADR-045), y RF-77 · C26 con el «Sin dependencias nuevas» del pedido
  · **Verifica:** los tres comandos y su salida

Comandos de la integración: `pnpm --filter @capabase/core exec vitest run test/integracion-cierre5.test.ts`,
`pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion/pagina-empresa-cierre5.test.tsx` y
`pnpm --filter capausuario_nicho_juridico exec vitest run tests/cierre5-integracion.test.ts`.

Camino de error: C1 y C2 (carpeta caída y acceso vencido, con el motivo canónico), C6 (403, 404, 401 y 402 con los textos
del núcleo), C7 (sin red, con el mensaje canónico), C9 (409 y 404). Regla D: este bloque no agrega botones; la de cada
pantalla la fija su RF (RF-76 · C12, RF-77 · C22, RF-78 · C19, RF-80 · C20, RF-81 · C25 y RF-82 · C19).

## 6. Riesgos y supuestos
- **Riesgo de datos:** las pruebas usan `MemoryStore`, PGlite, carpeta temporal, `LocalGateway`, `fetch` simulado y el
  correo doble, con datos inventados o de `muestras/`. Nunca tocan la base, el bucket, OneDrive, Google Drive, Brevo ni
  un correo reales. **Lo irreversible con código real, en la tanda:**
  - correos a terceros: el envío a la notaría con la escritura adjunta (RF-81), y los avisos `carpeta_vencida`,
    `carpeta_vigilada` y `resumen_noche`;
  - escrituras en la carpeta externa del cliente, que la app no borra (RF-76 y RF-77);
  - la cola guarda el correo de quien pidió cada trabajo (RF-79), y la carpeta vigilada crea operaciones sin persona
    (RF-78).

  Este bloque no escribe nada de eso: solo agrega pruebas. Sin orquestador.
- **Riesgo de seguridad:** C6 fija rol, empresa, sesión y cuenta en las 14 rutas de empresa y en la del operador. C15
  fija que la tanda no suma rutas públicas. C2 y C10 fijan que el token de OneDrive y los errores crudos no llegan a la
  base, a los avisos ni a los correos.
- **Nivel esperado: alto.** Lo suben, en la tanda, `capabase_core/src/engine/**`, `src/api/**`, `src/avisos/**` y
  `src/tareas/**` (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto`). Este bloque toca solo
  pruebas (bajo). Sin auto-merge.
- **Reparto entre hermanas** (para el director; técnico, no de producto):
  - `01-spec-RF-80.md` §4 no lista `capabase_core/test/avisos-preferencias.test.ts` (`:128`, `:230`, `:232`),
    `capabase_core/test/integracion-cuentas.test.ts` (`:435`, `:452`), `capabase_core/test/integracion-cierre4.test.ts`
    (`:329`), `capabase_core/test/registro-errores.test.ts` (`:285`) ni `capabase_core/test/respaldo.test.ts` (`:152`).
    Con `noche` y `resumen_noche`, esas cinco pruebas quedan en rojo y el gate del bloque 4 no pasa. Conviene sumarlas a
    la §4 de RF-80 antes de construir el bloque 4. Las filas condicionales de §4 de esta spec son la red si no se hace.
  - Cuenta de mutaciones en serie: el bloque 2 deja 39 (RF-76) y el bloque 5 deja 42 (RF-81 +1, RF-82 +2). RF-77 y RF-80
    no suman, porque `carpeta` y `night` no están en `GRUPOS`.
  - RF-77 y RF-78 cambian las dos `capabase_core/test/avisos-preferencias.test.ts:230` («hoy 25»). En serie, el bloque 2
    deja 26, el 3 deja 27 y el 4 deja 28.
- **S1** · Las pruebas del núcleo van en `capabase_core/test/` y las del nicho en `tests/`. Gana la skill
  `reglas-proyecto` sobre la prueba co-ubicada de `spec-factory`, y se reporta, como en las tandas #65 y #66. La del
  paquete va co-ubicada, como las de `pagina-empresa.test.tsx`.
- **S2** · El rastro de cada paso es `job.audit`, la bitácora de la empresa, `avisos`, `tareas_corridas` y
  `cola_trabajos` (skill `plataforma-datos`: no hay otra tabla).
- **S3** · Los nombres de campos, rutas y textos son los de las specs hermanas (por ejemplo, la «Forma fijada» de
  `01-spec-RF-80.md` §5). Si un bloque construido los nombra distinto dentro de lo que su spec permite, el criterio mide
  el mismo comportamiento con los suyos.
- **S4** · En C3, C4, C9 y C10 se simula solo `Date` cuando hace falta una hora de Santiago. Los temporizadores siguen
  reales, para que la cola tome y termine los trabajos.
- **S5** · Si un bloque quedó parcial o bloqueado, sus criterios de aquí quedan en rojo y se informan como de ese bloque.
  Este bloque solo construye las filas condicionales de §4.
- **S6** · Las filas condicionales de §4 solo suman a una lista o a una cuenta fija lo que la tanda agregó (RO-99), o
  dejan de fijar un último lugar que la tanda cambió. No quitan nada de lo que miden. Si el candado niega tocarlas, quedan
  como pendiente para `smorales-ia`.
- **S7** · En C4, «una operación ya leída de noche no se completa» sale del texto de la Spec (RF-78: «crea o completa
  operaciones **en borrador**») y de RF-78 · S6 y C8 (solo sin `startedAt`). La noche lee «como `process`»
  (`01-spec-RF-80.md` §3), que hoy pone `startedAt` (`capabase_core/src/engine/capabase.ts:2069`). Si la noche no lo
  pusiera, C4 queda en rojo y es un pendiente de RF-80 o RF-78, no una regla nueva.
- **S8** · En C11, la revisión de muestra puede dejar otras propuestas además de la de `comprador.profesion`: C11 solo
  exige que esa esté.
- **S9** · En C5 y C10 (b), la carpeta vigilada corre sin carpeta externa conectada, por el supuesto de P3.
- **Comandos sin correr:** este redactor no tiene consola en esta pasada. Los `grep` y `git diff` de C8, C14 y C16 siguen
  la forma de los que ya usan las specs hermanas (`01-spec-RF-77.md` C26, `01-spec-RF-78.md` C22) y la tanda #66, y el
  probador los corre antes de construir. Medido con Grep: `toHaveLength(38)` en `solo-lectura.test.ts:239` y
  `toHaveLength(25)` en `avisos-preferencias.test.ts:230`.

## 7. Preguntas abiertas
Ninguna de producto que bloquee esta spec (el pedido: «no dejes preguntas de producto salvo que cambien el alcance»).
Tres son técnicas, para el director, y una va a `smorales-ia`:
- P1 · `01-spec-RF-76.md` C17 exige que `git diff origin/dev...HEAD -- capabase_core/src/tareas/tareas.ts` salga
  vacío, pero `01-spec-RF-80.md` §4 suma `noche` a ese archivo en el mismo PR: el auditor lo marcaría FALLA. ¿Se reescribe
  RF-76 · C17 como «`TAREAS` no suma ninguna tarea de RF-76», que C15 de aquí ya mide? · **Bloquea:** no · **Se resuelve
  con:** el director relanza el redactor de RF-76, o el auditor lee RF-76 · C17 por C15 (técnico; Spec §1.15 RF-76 no
  pide nada de `TAREAS`).
- P2 · `01-spec-RF-78.md` C22 exige que `git diff origin/dev...HEAD -- … 'capabase_core/src/api'` salga vacío, pero RF-76,
  RF-77, RF-80, RF-81 y RF-82 tocan `capabase_core/src/api/` en el mismo PR. ¿Se reescribe RF-78 · C22 como «RF-78 no suma
  filas a `RUTAS`» (C15 de aquí fija la lista final) más el `git diff` de los `package.json` y el lockfile? · **Bloquea:**
  no · **Se resuelve con:** el director relanza el redactor de RF-78 (técnico).
- P3 · Con la empresa conectada a OneDrive o Google Drive, ¿la carpeta de entrada de RF-78 se lee en esa carpeta externa o
  en la interna? `01-spec-RF-78.md` S2 la lista «por el conector de RF-77», pero el contrato de RF-77 solo escribe y
  consulta un nombre, y su §3 NO deja el listado a RF-78. Además, el permiso de Google `drive.file` (`01-spec-RF-77.md` S4,
  «permiso mínimo») no ve los archivos que deja el cliente. Supuesto de la tanda: la carpeta vigilada lee la interna (las
  pruebas de RF-78 solo usan `interna`), y esta spec no la prueba con una carpeta externa (§3 NO) · **Bloquea:** no ·
  **Se resuelve con:** «Respuestas» del issue #67; Spec §1.15 RF-77 («permiso mínimo») y RF-78 («la carpeta de entrada
  elegida»).
- P4 · `01-spec-RF-80.md` no suma el rótulo de `resumen_noche` a
  `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts`. Las preferencias lo mostrarían como «Resumen
  noche», y no con su asunto «Resultado de la noche» como los demás eventos (RF-77 y RF-78 sí lo suman). ¿Se agrega a la
  spec de RF-80? · **Bloquea:** no · **Se resuelve con:** el director relanza el redactor de RF-80 (técnico; Spec RF-30:
  texto fijo de cada aviso).

## 8. Fuera de la Spec
- Nada nuevo. Las uniones de arriba combinan comportamientos que ya están en el SÍ de cada bloque.
- La carpeta vigilada sobre una carpeta externa y el permiso de Google que haría falta para eso (P3).
- Flow y Lemon Squeezy, y las claves y cuentas reales de OneDrive, Google Drive, Flow y Lemon Squeezy: quedan para la
  etapa final del responsable (`capa_estructura_sass/06-plan-cierre-tandas.md` fila 6). Ese pedido aún no tiene spec,
  así que no entra a un «Alcance NO» con su número.
