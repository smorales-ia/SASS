# Spec · tarea 67 · RF-76 · Volver a depositar en la carpeta

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Bloque:** 2 (con RF-77)
- **Reescrita con las «Respuestas» del issue** (DF-047): INT-1 · P1 rehace C17; RF-77 · P2 suma C18 y C19; RF-77 · P3
  amplía C9. Ninguna respuesta va dirigida a RF-76 por su nombre; las tres la tocan por el bloque que comparte con RF-77.

## 1. Objetivo
Hoy, si la carpeta de entrega rechaza el documento generado, la generación entera falla (`error_generacion`) y el
documento no queda; y una falla al copiar un insumo a la carpeta se calla (`.catch(() => undefined)`). Con este cambio
el documento queda generado y descargable, la operación avisa «No se pudo guardar en la carpeta» con el motivo y un
botón «Volver a guardar» para el editor o admin, y la app reintenta sola hasta 5 veces, por la carpeta que la empresa
tenga (interna, OneDrive o Google Drive). La falla al copiar un insumo también se informa. Es para quien trabaja la
operación (editor, admin; el lector solo ve el aviso).

## 2. Contexto (fuentes)
- **Spec §1.15 · RF-76** (requisito y textos literales «No se pudo guardar en la carpeta» y «Volver a guardar»).
- Spec §1.15 · RF-77: la carpeta pasa a ser un conector por empresa (`interna`, `onedrive`, `google_drive`); `interna`
  es la actual. Misma tanda y mismo bloque 2: RF-76 vale para cualquiera de ellas.
- Spec §1.15 · RF-79: los 3 reintentos de un trabajo de la cola son otra cosa (recepción, «Dudas»: «Dos reintentos
  distintos»).
- Spec §1.13 · RN-11: solo llega a la carpeta lo aprobado; volver a guardar repite la entrega de una salida ya aprobada.
- Spec §1.14 · RF-71: el definitivo del cierre reemplaza al borrador en la carpeta (marca `replacedBy`).
- Spec §1.14 · RF-75: la baja y la retención borran lo que la app dejó en la carpeta (`deliveredTo`, `folderCopy`).
- **Respuestas** (`issue.md` §Respuestas):
  - RF-77 · P2: en OneDrive o Google Drive la app borra solo lo que creó y sigue sin cambios, identificado por el id
    que guardó al crearlo; lo cambiado, lo ajeno y lo que quedó en una carpeta desconectada o vencida se deja. Para
    RF-76: lo vuelto a guardar es «lo que la app creó» igual que lo entregado al generar (C18, C19).
  - RF-77 · P3: las copias de los insumos también van a la carpeta externa (C9).
  - INT-1 · P1: C17 pasa a medir que `TAREAS` no suma ninguna tarea de RF-76 (en el mismo PR, RF-80 suma `noche`).
- ADR-050 (carpeta separada del almacenamiento; las tareas las revisa el propio servidor) · ADR-030 · ADR-010 (nada sin
  una persona) · ADR-045 (pantalla común sin términos de rubro).
- RO-118 (sesión y rol en la ruta nueva, fila en `RUTAS`, caso de aislamiento) · RO-99 (un agregado no rompe pruebas
  viejas) · RO-106 (los tres almacenes).
- RF-28 (revisión de tareas cada hora dentro del proceso, `capabase_core/src/tareas/tareas.ts:2-4` y
  `capabase_core/src/engine/capabase.ts:393-395`).
- Spec hermana: `01-spec-RF-77.md` (conector, `deliveredIn`, acceso vencido) y `01-spec-INT-1.md` C2 (la carpeta
  conectada separa la falla del proveedor del acceso vencido; cita RF-76 · C1, C3 y S3).
- Skills de proyecto: `reglas-proyecto` §Mensajes (canónicos del SDK, `mensajeDeError`) y §Regla D; `stack-app`
  (primitivas de `capa_estructura_sass/src/ui/`, colores del tema, 375 px).
- Sin ⚠ en el mapa para RF-76.

## 3. Alcance
**SÍ**
- Falla al guardar en la carpeta una salida generada (principal, acompañante o del cierre, solo plantillas con
  `deliveryPath`): la generación termina igual (estado `generada`, la salida en `job.outputs`, descargable) y la salida
  queda marcada con el motivo y la cuenta de reintentos; la bitácora del trabajo lo registra.
- El motivo nunca es texto técnico: el mensaje de un `UserFacingError` o un `HttpError`; cualquier otro error da el
  canónico «Algo no salió bien. Inténtalo de nuevo.».
- Reintento automático: en cada revisión horaria de tareas se reintenta una vez cada salida pendiente, hasta 5
  reintentos; con éxito queda `deliveredTo` y se quita la marca; tras el 5.º fallido deja de reintentar sola (el aviso y
  el botón siguen). Nunca se pisa un archivo (mismo nombre que la generación y, si existe, el primero libre).
- El reintento y el botón entregan por la misma vía que la generación: la carpeta que la empresa tiene en ese momento
  (RF-77). Con OneDrive o Google Drive conectado, la salida queda con los mismos campos que una entregada al generar
  (`deliveredTo`, `deliveredIn` y el id del archivo que devolvió el proveedor), así que la baja y la retención la borran
  igual (Respuesta RF-77 · P2). Con el acceso vencido rige RF-77 (se guarda en la interna).
- Ruta `POST jobs/:id/outputs/:salida/folder` («Volver a guardar»): editor o admin con la cuenta activa; un intento;
  devuelve el trabajo. Fila en `RUTAS`, caso de aislamiento y de solo lectura.
- SDK: `api.saveOutputToFolder(jobId, outputId)` y las constantes del texto y del tope de reintentos.
- Pantalla común `CarpetaPendiente` (`capa_estructura_sass/src/marco/`): el aviso «No se pudo guardar en la carpeta»
  con el nombre y el motivo de cada salida pendiente y, con permiso, el botón «Volver a guardar» con Regla D.
- La página de la operación del nicho jurídico la monta.
- Falla al copiar un insumo subido a la carpeta (interna o externa, Respuesta RF-77 · P3): el insumo queda guardado como
  hoy, con el motivo en el archivo y una fila de bitácora; la lista de insumos del nicho jurídico muestra «No se pudo
  guardar en la carpeta» y el motivo.

**NO**
- La interfaz de conectores, OneDrive, Google Drive, conectar o desconectar una cuenta, la vuelta a la interna cuando
  vence el acceso y el borrado en la carpeta externa (RF-77 · Spec §1.15, misma tanda, bloque 2: su spec es
  `01-spec-RF-77.md`). Aquí solo se exige que lo vuelto a guardar quede igual que lo entregado al generar.
- La cola persistente y sus 3 reintentos por trabajo (RF-79 · Spec §1.15, misma tanda, bloque 1).
- Reintentar sola la copia de un insumo o darle botón: RF-76 solo pide informarla (S4).
- Sumar una tarea a `TAREAS` o tocar `capabase_core/src/tareas/tareas.ts` por RF-76: cinco pruebas viejas fijan esa
  lista a mano (`capabase_core/test/tareas.test.ts:45`, `tareas-hora.test.ts:23`, `registro-errores.test.ts:285`,
  `respaldo.test.ts:152`, `integracion-cierre4.test.ts:329`; RO-99). El reintento va dentro del cuerpo horario que ya
  existe (S2). La tarea `noche` de RF-80 (bloque 4) sí entra a esa lista y no es de esta spec.
- Volver a guardar una vista previa nocturna: nunca llega a la carpeta (RF-80 · RN-11, misma tanda, bloque 4).
- La copia «desde mi carpeta» (`POST jobs/:id/folder/import`): copia de la carpeta hacia adentro, no hacia la carpeta.
- El nicho genérico: ninguna de sus plantillas tiene `deliveryPath` (`Grep deliveryPath` solo da
  `capausuario_nicho_juridico/lib/pack.ts`).
- Cambiar textos existentes de la página de la operación, `capabase_core/docs/` o el README del núcleo; la frase nueva
  de la política de privacidad (Respuesta RF-77 · P2) no es de RF-76.
- Dependencias nuevas (issue: «Sin dependencias nuevas»).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `GeneratedOutput.folderError?: { reason: string; attempts: number; at: string }`; `StoredFile.folderCopyError?: string`; constantes `NO_SE_PUDO_GUARDAR_EN_CARPETA = "No se pudo guardar en la carpeta"`, `VOLVER_A_GUARDAR = "Volver a guardar"` y `MAX_REINTENTOS_CARPETA = 5` |
| `capabase_core/src/client.ts` | modificar | reexporta las 3 constantes; `saveOutputToFolder(id, outputId)` → `POST /jobs/:id/outputs/:salida/folder`, devuelve `Job` |
| `capabase_core/src/engine/capabase.ts` | modificar | entrega a la carpeta sin tumbar la generación; motivo saneado; `acceptUploads` registra la falla de la copia; método de un intento (ruta) y reintento automático dentro del cuerpo horario `avisos` (después de `avisos.reintentar`, sin lanzar); el reintento y la ruta usan la misma entrega por la carpeta de la empresa que `generateOne` (RF-77) |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("POST", "jobs/:id/outputs/:salida/folder")` |
| `capabase_core/src/api/handler.ts` | modificar | manejador de la ruta nueva |
| `capabase_core/test/carpeta-volver-a-guardar.test.ts` | crear | pruebas de C1 a C10 y de C17 a C19 |
| `capabase_core/test/aislamiento.test.ts` | modificar | caso `ajeno` de la ruta nueva y su clave en `CON_SESION` |
| `capabase_core/test/solo-lectura.test.ts` | modificar | la ruta nueva en `peticiones` y la cuenta fija de rutas +1 |
| `capa_estructura_sass/src/marco/carpeta-pendiente.tsx` | crear | `CarpetaPendiente({ job, puedeEditar, onJob })` |
| `capa_estructura_sass/src/marco/carpeta-pendiente.test.tsx` | crear | pruebas de C11 a C14 |
| `capa_estructura_sass/src/marco/index.ts` | modificar | exporta `CarpetaPendiente` y su tipo de props |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx` | modificar | monta `CarpetaPendiente` en el resultado (C15) |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx` | modificar | muestra la falla de la copia de un insumo (C16) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/67/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Montaje común de C1 a C10: `MemoryStore`, `LocalGateway`, un pack de prueba con una plantilla fija con
`deliveryPath` (como `capabase_core/test/encontrar-operacion.test.ts:58`) y un `FileStorage` de prueba que envuelve un
`LocalStorage` temporal y, mientras está «caído», rechaza `put` en toda ruta bajo `orgs/<org>/carpeta/`. Datos
inventados («Cliente Prueba»). Bitácora = `job.audit`, buscada por `action` (RO-99). Montaje de C18 y C19 y de la
variante externa de C9: la empresa conectada a OneDrive como en `01-spec-RF-77.md` C9 (variables de prueba con
`vi.stubEnv`, `fetch` simulado sin red, token inventado `rt-prueba-1`).

- **C1** · Dado un trabajo en `pendiente_revision` sin pendientes y la carpeta caída con `new Error("ECONNRESET cubo-x")`
  · Cuando un editor llama `POST jobs/:id/approve` y la generación termina · Entonces el trabajo queda `status:
  "generada"`, su salida está en `outputs` sin `deliveredTo` y con `folderError: { reason: "Algo no salió bien.
  Inténtalo de nuevo.", attempts: 0, at: <ISO> }`, `GET jobs/:id/outputs/<salida>?format=docx` responde 200, y
  `job.audit` trae una fila `action: "no se pudo guardar en la carpeta"` cuyo `detail` contiene el nombre de la salida;
  el texto «ECONNRESET» no aparece en `JSON.stringify(job)`
  · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C1 · la generación sigue con la carpeta caída»
- **C2** · Dado lo de C1 pero la carpeta rechaza con `new HttpError(400, "Ruta no permitida")` (y, en otro caso, con
  un `UserFacingError("La carpeta no acepta el archivo")`) · Cuando termina la generación · Entonces
  `folderError.reason` es ese mismo texto literal
  · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C2 · el motivo de un error para la pantalla pasa tal cual»
- **C3** · Dado una salida con `folderError.attempts: 0` y la carpeta ya repuesta · Cuando corre `app.tareas.correr(<una
  hora nueva de Santiago>)` · Entonces la salida queda con `deliveredTo` (ruta relativa a la raíz de la carpeta) y sin
  `folderError`, el archivo en la carpeta tiene los mismos bytes que la salida interna (`out.path`), y `job.audit` trae
  `action: "guardado en la carpeta"` con `by: "sistema"`
  · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C3 · la revisión horaria vuelve a guardar»
- **C4** · Dado una salida pendiente y la carpeta caída siempre · Cuando corren 6 revisiones horarias en 6 horas
  distintas · Entonces tras las 5 primeras `folderError.attempts` vale 1, 2, 3, 4 y 5, y la 6.ª no llama `put` en la
  carpeta y deja `attempts: 5`; la entrada `avisos` del resumen de cada revisión no queda `estado: "error"`
  · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C4 · hasta 5 reintentos automáticos»
- **C5** · Dado una salida pendiente de nombre «Escritura — Cliente Prueba» (versión 1) y, en su carpeta, ya un archivo
  «Escritura — Cliente Prueba.docx» que la app no creó · Cuando se vuelve a guardar · Entonces el archivo previo
  conserva sus bytes y la salida queda en otro nombre libre (`deliveredTo` no termina en
  «/Escritura — Cliente Prueba.docx») · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C5 · volver a guardar nunca pisa un archivo»
- **C6** · Dado una salida pendiente con `replacedBy` (el definitivo del cierre la reemplazó, RF-71) · Cuando corre la
  revisión horaria · Entonces no se llama `put` para esa salida y sigue sin `deliveredTo`
  · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C6 · una salida reemplazada no vuelve a la carpeta»
- **C7** · Dado una salida pendiente con `attempts: 5` y la carpeta repuesta · Cuando un editor llama `POST
  jobs/:id/outputs/<salida>/folder` · Entonces responde 200 con el trabajo, la salida tiene `deliveredTo` y no tiene
  `folderError`, y `job.audit` trae `action: "guardado en la carpeta"` con `by` = el correo del editor. Con la carpeta
  aún caída, responde 200, la salida sigue con `folderError` (motivo nuevo, `attempts` sin cambio) y `job.audit` suma
  una fila `"no se pudo guardar en la carpeta"`. Una salida ya guardada responde 200 sin llamar `put`
  · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C7 · volver a guardar a mano»
- **C8** · Dado la ruta nueva · Cuando la llama un lector · Entonces 403 «Tu rol no permite esta acción», sin `put` en
  la carpeta ni escritura del trabajo antes; con un id de salida inexistente, 404 «El documento generado no existe»;
  con el trabajo de otra empresa, 404 (caso `ajeno`); con la cuenta suspendida, 402; sin sesión, 401
  · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C8 · permisos de volver a guardar» ·
  `capabase_core/test/aislamiento.test.ts` (caso de `POST jobs/:id/outputs/:salida/folder`) ·
  `capabase_core/test/solo-lectura.test.ts` › «C1 · C8 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas y equipo responde 402»
- **C9** · Dado un trabajo con carpeta de entrega y la carpeta caída con `new Error("EACCES interno")` · Cuando un
  editor sube «ficha.txt» con `POST jobs/:id/files` · Entonces responde 200, el archivo está en `job.files` con su
  `path` interno legible, sin `folderCopy` y con `folderCopyError: "Algo no salió bien. Inténtalo de nuevo."`, no está
  en `rejected`, y `job.audit` trae `action: "no se pudo guardar en la carpeta"` con `detail` que contiene «ficha.txt»;
  «EACCES» no aparece en la respuesta. Lo mismo, con la empresa conectada a OneDrive y el simulador respondiendo 503 a la
  subida de la copia: el archivo queda con `folderCopyError` igual, sin `folderCopy` ni `folderCopyIn`
  · **Respuesta:** issue.md §Respuestas RF-77 · P3
  · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C9 · la falla al copiar un insumo se informa»
- **C10** · Dado una plantilla sin `deliveryPath` · Cuando se genera con la carpeta caída · Entonces la salida no tiene
  `folderError` y la revisión horaria no llama `put` en la carpeta
  · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C10 · sin carpeta de entrega no hay pendiente»
- **C11** · Dado `<CarpetaPendiente job={…} puedeEditar onJob={fn} />` con el SDK simulado y un trabajo `job_prueba` con
  una salida `{ id: "out_prueba", name: "Documento Prueba", folderError: { reason: "Ruta no permitida", attempts: 2 } }`
  · Cuando se monta · Entonces se ve «No se pudo guardar en la carpeta», «Documento Prueba: Ruta no permitida» y el
  botón «Volver a guardar»; con ninguna salida con `folderError` (o solo con `replacedBy`) no pinta nada
  · **Verifica:** `capa_estructura_sass/src/marco/carpeta-pendiente.test.tsx` › «C11 · aviso con el motivo»
- **C12** · Dado lo de C11 con `api.saveOutputToFolder` sin resolver · Cuando se hace clic en «Volver a guardar» ·
  Entonces el botón dice «Guardando…» y está deshabilitado, un segundo clic no llama de nuevo
  (`toHaveBeenCalledTimes(1)`, con `("job_prueba", "out_prueba")`); al resolver con el trabajo sin `folderError`,
  `onJob` recibe ese trabajo · **Verifica:** `capa_estructura_sass/src/marco/carpeta-pendiente.test.tsx` › «C12 · volver a guardar con progreso»
- **C13** · Dado lo de C11 y `api.saveOutputToFolder` rechaza con `new ApiError(0, "No hay conexión con el servidor.
  Revisa tu conexión e inténtalo de nuevo.")` (lo que da el SDK sin red) · Cuando se hace clic en «Volver a guardar» ·
  Entonces junto al botón se ve ese texto literal y el botón vuelve a «Volver a guardar» habilitado; con
  `new ApiError(403, "Tu rol no permite esta acción")` se ve «Tu rol no permite esta acción». El mensaje sale de
  `mensajeDeError` de `capa_estructura_sass/src/comun/use-accion.ts` (skill `reglas-proyecto` §Mensajes)
  · **Verifica:** `capa_estructura_sass/src/marco/carpeta-pendiente.test.tsx` › «C13 · error al volver a guardar»
- **C14** · Dado lo de C11 con `puedeEditar={false}` · Cuando se monta · Entonces se ven el aviso y el motivo y no hay
  botón «Volver a guardar» · **Verifica:** `capa_estructura_sass/src/marco/carpeta-pendiente.test.tsx` › «C14 · el lector solo ve el aviso»
- **C15** · Dado la página de la operación del nicho jurídico · Cuando se busca el montaje · Entonces el archivo importa
  `CarpetaPendiente` de `@capabase/estructura/marco` y la monta con `puedeEditar={canEdit}`. Ese nicho no tiene pruebas
  de componentes (solo `lib/*.test.ts` en node), por eso grep
  · **Verifica:** `grep -nE "CarpetaPendiente|puedeEditar=\{canEdit\}" 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx'`
  → al menos una línea con el import de `CarpetaPendiente` desde `@capabase/estructura/marco` y una con
  `<CarpetaPendiente` (hoy: 0 líneas con `CarpetaPendiente`)
- **C16** · Dado la lista de insumos del nicho jurídico · Cuando se busca la falla de la copia · Entonces el archivo
  importa `NO_SE_PUDO_GUARDAR_EN_CARPETA` de `@capabase/core/client` y pinta `f.folderCopyError` junto al archivo
  (el texto no se reescribe en la pantalla) · **Verifica:**
  `grep -nE "NO_SE_PUDO_GUARDAR_EN_CARPETA|folderCopyError" 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx'`
  → al menos una línea con cada uno, y `grep -c "No se pudo guardar en la carpeta" 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx'` → `0`
- **C17** · Dado `TAREAS` de `capabase_core/src/tareas/tareas.ts` con la rama construida · Cuando la prueba lee sus
  nombres · Entonces, quitando `noche` (de RF-80, bloque 4, si ya está), son exactamente y en este orden `purga`,
  `prueba`, `cobros`, `morosidad`, `cuota`, `bienvenida`, `avisos`, `limpieza`, `respaldo`, `vencimientos` y
  `resumen_mensual` (los de `origin/dev`), y ningún nombre contiene `carpeta`: RF-76 no suma ninguna tarea (S2)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 (la lista final de la tanda la mide `01-spec-INT-1.md` C15)
  · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C17 · RF-76 no suma tareas»
- **C18** · Dado la empresa conectada a OneDrive, un trabajo aprobado con el simulador respondiendo 503 a la subida (la
  salida queda con `folderError`, como en C1) y después el simulador respondiendo 201 con el id `item-prueba-1` ·
  Cuando corre `app.tareas.correr(<una hora nueva de Santiago>)` · Entonces la salida tiene `deliveredTo` =
  `<deliveryPath>/<nombre de la salida>.docx`, `deliveredIn: "onedrive"`, no tiene `folderError`, y
  `JSON.stringify(salida)` contiene `item-prueba-1` (el id del archivo que la entrega de RF-77 guarda para saber qué
  creó la app). Lo mismo si, en vez de la revisión, un editor llama `POST jobs/:id/outputs/<salida>/folder`
  · **Respuesta:** issue.md §Respuestas RF-77 · P2
  · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C18 · lo vuelto a guardar en OneDrive guarda el id del archivo»
- **C19** · Dado la salida de C18 y el simulador informando que `item-prueba-1` no cambió desde que la app lo creó (la
  señal que fija RF-77) · Cuando un editor llama `DELETE jobs/:id` · Entonces el simulador recibe una petición de
  borrado dirigida a `item-prueba-1` y ninguna dirigida a otro ítem. Con el simulador informando que el archivo sí
  cambió, el simulador no recibe ninguna petición de borrado
  · **Respuesta:** issue.md §Respuestas RF-77 · P2
  · **Verifica:** `capabase_core/test/carpeta-volver-a-guardar.test.ts` › «C19 · lo vuelto a guardar se borra igual que lo entregado al generar»

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base (campos nuevos de `jobs`: `outputs[].folderError`, `files[].folderCopyError`,
  filas de `audit`) y en la carpeta del cliente, que con RF-77 puede ser una cuenta externa: una escritura ahí no se
  deshace desde la app, salvo el borrado de lo que la app creó y nadie cambió (Respuesta RF-77 · P2, lo construye RF-77).
  Mitigación: solo salidas ya aprobadas (RN-11), nunca pisa (C5), nunca reentrega una reemplazada (C6), y lo vuelto a
  guardar queda con el id del proveedor como lo entregado al generar (C18), así la baja y la retención lo alcanzan
  (C19). En la interna se sigue borrando por `deliveredTo` (RF-75); una salida pendiente no tiene ruta que borrar.
  Sin orquestador.
- **Riesgo de seguridad:** ruta nueva con sesión, rol y cuenta activa (RO-118); el motivo nunca lleva el error crudo de
  un proveedor (skill `reglas-proyecto` §Mensajes) ni el token de la conexión (las pruebas usan solo el simulador).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts` y `capabase_core/src/api/**` (skill
  `reglas-proyecto`, «revisor-riesgo»). Nada del candado.
- **S1** · «reintenta sola hasta 5 veces» = 5 reintentos después de la primera falla; el botón no cuenta para el tope
  ni lo reinicia. Fuente: RF-76 (texto) y el issue («el supuesto más simple, escrito en la spec»).
- **S2** · La cadencia es la revisión horaria que ya existe (RF-28; `capabase.ts:393-395`), una vez por salida y por
  revisión, dentro del cuerpo horario `avisos` (como `limpieza` suma los contactos, `capabase.ts:370-376`): su candado
  `avisos:<día>T<HH>` impide que dos servidores reintenten lo mismo en la misma hora y la marca guardada sobrevive a un
  reinicio. Un reintento que falla no hace fallar la tarea `avisos`. Fuente: RF-76 no fija el intervalo; ADR-050 («las
  tareas las revisa el propio servidor»); Respuesta INT-1 · P1 (RF-76 no suma tareas).
- **S3** · El motivo es el mensaje de un `UserFacingError` o `HttpError`; otro error, el canónico «Algo no salió bien.
  Inténtalo de nuevo.» (`capabase_core/src/client.ts:111`). Los conectores de RF-77 lanzan con uno de esos dos su
  motivo para la pantalla. Fuente: skill `reglas-proyecto` §Mensajes; `mensajeDeFalla` (`capabase.ts:209`).
- **S4** · «Una falla al copiar un insumo también se informa» = se informa (campo, bitácora y lista de insumos), sin
  reintento ni botón; se usa el mismo literal de RF-76, también cuando la copia va a la carpeta externa. Fuente: RF-76
  (texto); Respuesta RF-77 · P3.
- **S5** · Las filas de bitácora «no se pudo guardar en la carpeta» y «guardado en la carpeta» siguen el estilo de las
  existentes («cierre no generado», `capabase.ts:2501`); `by` es `"sistema"` (`engine/stages.ts:11`) en el reintento
  automático. Fuente: código actual.
- **S6** · La pantalla común va en `capa_estructura_sass/src/marco/` como `PlazosOperacion` (#66 RF-72), sin términos
  del rubro («carpeta» y «documento» son genéricos, ADR-045). Fuente: skill `stack-app`.
- **S7** · El reintento y el botón usan la carpeta que la empresa tiene al momento de reintentar, no la del primer
  intento: si entretanto desconectó OneDrive, la salida va a la interna; si el acceso venció, rige RF-77 (interna y
  aviso), como mide `01-spec-INT-1.md` C2 (b). Fuente: Spec RF-77 («elegida por empresa», «sigue guardando en la
  interna»); issue («el supuesto más simple»).
- La cola de RF-79 (bloque 1) puede cambiar cómo se lanza la generación; este bloque se construye después y solo toca
  la parte de entrega a la carpeta de `generateOne` (`capabase.ts:2662-2672`) y la copia de `acceptUploads`
  (`capabase.ts:1770-1778`), que RF-77 también pasa por el conector en el mismo bloque.
- Las pruebas viejas `aislamiento.test.ts` y `solo-lectura.test.ts` fijan a mano la lista y la cuenta de rutas
  (`solo-lectura.test.ts:239`, `toHaveLength(38)`): RF-77 en el mismo bloque también suma rutas, así que la cuenta
  final la fija el bloque entero.
- C18 y C19 dependen de cómo RF-77 nombre el campo del id y la señal de «sin cambios» (su spec rehecha con la Respuesta
  RF-77 · P2): por eso miden el id en `JSON.stringify(salida)` y el borrado en el simulador, sin fijar el nombre.

## 7. Preguntas abiertas
- Ninguna. Las respuestas del issue no contradicen la Spec ni un ADR.

## 8. Fuera de la Spec
- Avisar por correo o en la campana que un documento no llegó a la carpeta: RF-76 pide mostrarlo en la operación; no
  se agrega un aviso nuevo al catálogo.
