# Spec · tarea 66 · RF-75 · Registro y eliminación (bloque 6 de la tanda, con RF-74)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 · **Bloque:** 6 de 7 «reportes, registro y eliminación» (con RF-74)

## 1. Objetivo
La bitácora de la empresa registra además quién vio, descargó o exportó un documento, y un admin la revisa con filtros en
Configuración › Privacidad. Borrar una operación borra también los archivos que la app dejó en su carpeta interna, los
correos asociados y los enlaces de seguimiento. La empresa elige la retención: borrar tras un plazo (24 meses por omisión
en el nicho jurídico), conservar indefinidamente o anonimizar tras el plazo, conservando solo fechas, mutuaria, proyecto y
tiempos. Lo genérico va al núcleo y los nombres del rubro, al pack (ADR-045).

## 2. Contexto (fuentes)
- Spec §1.14 · RF-75 (fila completa). Sin ⚠ en el mapa (`00-recepcion.md`: «Sin ⚠ en el mapa para estos IDs»).
- Spec §1.14 · RF-67 (`Job.stage` y `Job.stageHistory`, que deja el bloque 1: son los «tiempos» que conserva la
  anonimización) · RF-69 (correos recibidos y asociados a una operación, bloque 3) · RF-70 (`envios` del cotejo, dentro
  del registro del trabajo) · RF-73 (enlaces de seguimiento, bloque 5) · RF-74 (exportación a Excel, mismo bloque 6).
- Spec §1.15 · RF-77 («nunca borra ni pisa un archivo que no creó»: la baja solo borra lo que la app escribió).
- Spec §1.12 · RF-56 (borrar una operación procesada no devuelve el cupo: `marcarSiProcesada` sigue igual) · RF-62
  (carpetas distintas por operación, `folderSuffix`; lo archivado sale de la lista y de Inicio).
- Spec §1.13 · RN-12 (solo muestras ficticias) · ADR-010 (lo irreversible pide confirmación: el diálogo de borrar ya
  existe) · ADR-045 · ADR-002.
- `capa_estructura_sass/06-plan-cierre-tandas.md` §4, fila «Retención»: «24 meses por omisión en el nicho jurídico,
  configurable».
- RO-118 (`docs/brain/reglas/capa-servidor.md`: rol antes de buscar, lo ajeno responde 404). Esta RF no agrega rutas.
- Skills de proyecto: `reglas-proyecto` §Mensajes (canónicos del SDK; «un texto público o legal solo promete lo que el
  código hace hoy») y §Regla D; `stack-app` (componentes del paquete, 375 px, tablas como tarjetas).
- Issue #66, Notas (issue.md:16): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec»;
  «Lo genérico va en el núcleo sin términos del rubro»; «Solo muestras ficticias»; «a 375 px sin desborde».
- **Premisa medida (FA-48):**
  - La bitácora unificada ya existe: `audit()` junta `org_audit` y `Job.audit`, solo admin, con `from`, `to`, `limit` y
    `page` (`capabase_core/src/engine/capabase.ts:2254-2277`, `GET audit` en `api/handler.ts:525-528`, `api.audit` en
    `client.ts:374-378`, que ya manda cualquier clave de la consulta). **No existe:** registro de ver ni descargar
    (`fileContent` `capabase.ts:1452`, `fileText` `:1459`, `renderOutput` `:2085`; rutas `handler.ts:604-611` y
    `:634-643`) ni filtro de texto. Exportar los datos ya deja «datos exportados» (`capabase.ts:2285`).
  - Ninguna pantalla muestra la bitácora de la empresa: Privacidad del jurídico solo tiene compromisos y retención
    (`capausuario_nicho_juridico/components/app/privacidad.tsx`); `PaginaPrivacidad` monta lo que le pasa el nicho
    (`capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.tsx`).
  - `deleteJob` borra la carpeta interna del trabajo (`orgs/<org>/trabajos/<id>`) y su registro, no la carpeta de entrega
    (`capabase.ts:1307-1316`). Las salidas guardan su copia en `GeneratedOutput.deliveredTo` (`capabase.ts:2027-2036`);
    la copia de un insumo subido en la carpeta no queda registrada (`capabase.ts:1386`). Solo la app escribe bajo
    `orgs/<org>/carpeta` (Grep `storage.put(` en `capabase.ts`: líneas 1386 y 2035).
  - Retención: `OrgSettings.retentionDays` (0 = indefinida, `types.ts:687-688`), 90 por omisión (`capabase.ts:145`), sin
    validación en `updateSettings` (`capabase.ts:898-923`); `purgeExpired` borra trabajos vencidos por `updatedAt` sin
    tocar la carpeta (`capabase.ts:2362-2373`). No hay modo anonimizar ni plazo por pack.
  - El diálogo de borrar dice «Los archivos que ya están en tu carpeta se mantienen.» (`lib/borrar-operacion.ts:4`) y
    Privacidad «Tu carpeta no se toca.» (`privacidad.tsx:70`): dejarán de ser ciertos.

## 3. Alcance
**SÍ**
- Núcleo, registro de acceso: servir un insumo (`GET jobs/:id/files/:archivo`, `…/text`) o una salida
  (`GET jobs/:id/outputs/:salida`) deja una línea en la bitácora de la empresa: «documento visto» si se muestra en línea
  o en la vista de bloques, «documento descargado» si se descarga; con `by` = correo de la sesión, `detail` = nombre del
  archivo servido y `jobId`. Sin escribir en el registro del trabajo (no cambia `updatedAt`, S3).
- Núcleo, exportar: `GET org/export` sigue dejando «datos exportados»; la exportación a Excel de RF-74 (mismo bloque)
  deja «lista exportada» con el número de filas.
- Núcleo, consulta: `GET audit` admite `q` (texto, sin distinguir mayúsculas, sobre persona, acción, detalle y nombre de
  la operación) y las líneas de acceso salen con `jobId` y el nombre actual de la operación.
- Núcleo, baja de una operación (`deleteJob`): además de lo de hoy borra los archivos que la app dejó en la carpeta
  interna (salidas entregadas, copias de insumos; S5), cada carpeta que quede vacía, los registros de los correos
  asociados y de los enlaces (colecciones de `COLECCIONES_DE_TRABAJO`, S6) y las líneas de acceso de esa operación en la
  bitácora (S4).
- Núcleo, retención: `OrgSettings.retentionMode` (`"borrar"` por omisión, o `"anonimizar"`) junto a `retentionDays`
  (plazo; 0 = indefinida), validados en `PATCH settings` con su línea en la bitácora. El pack puede declarar
  `defaultRetentionDays` (plazo de una empresa nueva) y `anonymizeKeeps` (mantenedores que la anonimización conserva).
- Núcleo, purga (`purgeExpired`, tarea diaria `purga`): con «borrar», una operación vencida se borra con la misma limpieza
  de la baja; con «anonimizar», se reduce a fechas, mantenedores conservados y etapas con sus fechas, y se borra lo demás.
- Paquete `capa_estructura_sass/`: contenedor `BitacoraPrivacidad` (filtros Desde, Hasta y Buscar, lista en tarjetas,
  paginado, vacío y error), exportado en `marco`.
- Nicho jurídico: `defaultRetentionDays: 730` y `anonymizeKeeps: ["mutuarias", "proyectos"]` en el pack; Privacidad con
  las tres opciones de retención y la bitácora solo para un admin; textos del diálogo de borrar y de Privacidad que
  cuentan lo que el código hace.
- `capabase_core/docs/PRIVACIDAD.md` §4 y §5 al día con lo anterior.

**NO**
- La exportación a Excel, sus columnas y la vista mensual (RF-74, mismo bloque 6, su propia spec): aquí solo la línea de
  bitácora que deja.
- Crear los correos recibidos, «Por asociar» o su limpieza a los 30 días (RF-69, bloque 3), ni los enlaces de seguimiento
  y su anulación (RF-73, bloque 5): aquí solo se borran los asociados a la operación que se elimina. Lo no asociado no se
  toca.
- Borrar o tocar la carpeta del cliente en OneDrive o Google Drive (RF-77, tanda 5, issue #67): aquí solo la carpeta
  interna `orgs/<org>/carpeta`.
- Migrar la retención de empresas existentes (S8) · cambiar la baja de la empresa (`deleteOrg`) · la bitácora de
  plataforma · el plazo de 365 días de la bitácora de la empresa.
- La bitácora en la Privacidad del nicho genérico y su sección de retención
  (`capausuario_nicho_generico/components/app/settings/privacy-section.tsx`) · `PaginaPrivacidad` del paquete (el nicho
  monta la bitácora como contenido).
- Registrar en la bitácora la vista de pantallas que no sirven un documento (detalle de la operación, revisión,
  `GET jobs/:id`) · agrupar accesos repetidos (P2).
- Rutas nuevas en el handler o en `RUTAS` · dependencias nuevas · refactor de `capabase.ts` fuera de lo que toca.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `OrgSettings.retentionMode?`; `Pack.defaultRetentionDays?` y `Pack.anonymizeKeeps?`; `StoredFile.folderCopy?`; `Job.anonymizedAt?`; `OrgAuditEvent.jobId?`; `AuditQuery.q?` |
| `capabase_core/src/engine/retencion.ts` | crear | `COLECCIONES_DE_TRABAJO`; función pura que anonimiza un trabajo; rutas de la carpeta que la baja borra (sin términos del rubro) |
| `capabase_core/src/engine/capabase.ts` | modificar | registro de acceso; `folderCopy` en `addFiles`; limpieza común de `deleteJob` y `purgeExpired`; modo anonimizar; validación y etiqueta de los ajustes de retención; plazo del pack al crear la empresa; `audit` con `q`, `jobId` y nombre; línea «lista exportada» de RF-74 |
| `capabase_core/src/api/handler.ts` | modificar | `GET audit` lee `q`; las rutas de insumo y salida registran visto o descargado según sirvan en línea o como descarga |
| `capabase_core/test/registro-eliminacion.test.ts` | crear | C1–C14 |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | §4 (retención, carpeta de entrega, borrar un trabajo) y §5 (`q`, accesos) |
| `capa_estructura_sass/src/marco/bitacora-privacidad.tsx` | crear | contenedor de la bitácora con filtros |
| `capa_estructura_sass/src/marco/bitacora-privacidad.test.tsx` | crear | C16–C18 |
| `capa_estructura_sass/src/marco/index.ts` | modificar | exportar `BitacoraPrivacidad` |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `defaultRetentionDays: 730`, `anonymizeKeeps: ["mutuarias", "proyectos"]` |
| `capausuario_nicho_juridico/lib/retencion.ts` | crear | opciones de retención, paso de ajustes a opción y de opción a ajustes, textos de ayuda |
| `capausuario_nicho_juridico/lib/retencion.test.ts` | crear | C19–C20 |
| `capausuario_nicho_juridico/components/app/privacidad.tsx` | modificar | tres opciones de retención y plazo; `BitacoraPrivacidad` solo con `isAdmin`; texto de ayuda nuevo |
| `capausuario_nicho_juridico/lib/borrar-operacion.ts` | modificar | texto del diálogo (C22) |
| `capausuario_nicho_juridico/lib/borrar-operacion.test.ts` | modificar | el texto base nuevo (C22) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/66/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Forma fijada por esta spec** (el probador escribe contra ella):
```ts
// OrgSettings.retentionMode?: "borrar" | "anonimizar"   (sin la clave = "borrar"; retentionDays 0 = indefinida)
// Pack.defaultRetentionDays?: number   ·   Pack.anonymizeKeeps?: string[]  (ids de mantenedor)
// StoredFile.folderCopy?: string  (ruta de la copia, relativa a la raíz de la carpeta, como deliveredTo)
// Job.anonymizedAt?: string   ·   OrgAuditEvent.jobId?: string   ·   AuditQuery.q?: string
// COLECCIONES_DE_TRABAJO: readonly string[]  (colecciones por empresa cuyos registros llevan jobId)
```

**Datos de las pruebas del núcleo** (inventados, RN-12): pack de prueba con la plantilla dinámica `resumen` y
`deliveryPath: (_d, ctx) => "Entregas/" + ctx.job.name` (como `capabase_core/test/privacidad.test.ts:39`), mantenedores
`categorias` (título `nombre`, ítem «Categoría Prueba») y `clientes` (título `nombre`, ítem «Cliente Prueba»),
`anonymizeKeeps: ["categorias"]`. Empresa «Empresa Prueba» con `admin@prueba.test`, `editora@prueba.test` y
`lector@prueba.test`; otra empresa con `otra@prueba.test`. Operación «Cliente Prueba 11.111.111-1» con el insumo
`acta.txt` (texto inventado) subido, procesada y con su salida entregada. `MemoryStore`, `LocalStorage` temporal,
`LocalGateway`; las rutas se llaman con `createHandlers`.

**Del cambio — núcleo**
- **C1** · Dado la operación y la editora con sesión · Cuando llama `GET jobs/<id>/files/<acta>` · Entonces 200 y
  `org_audit` de la empresa suma exactamente una línea `{ by: "editora@prueba.test", action: "documento visto", detail:
  "acta.txt", jobId: <id> }`. Con `?download=1`, la línea es `"documento descargado"`; con `GET
  jobs/<id>/files/<acta>/text`, `"documento visto"`. El lector deja las mismas líneas con su correo. El trabajo guardado
  conserva su `updatedAt` y su `audit` de antes.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C1 · ver y descargar un insumo queda en la bitácora»
- **C2** · Dado la operación con su salida `<sal>` · Cuando la editora llama `GET jobs/<id>/outputs/<sal>?format=blocks` y
  luego `?format=docx` · Entonces cada una deja una línea: la primera `"documento visto"` y la segunda `"documento
  descargado"`, con `detail` igual al `fileName` servido (`<nombre>.json` y `<nombre>.docx`) y `jobId`. Con
  `?format=pdf` en línea, `"documento visto"`; con `?format=pdf&download=1`, `"documento descargado"`.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C2 · ver y descargar una salida queda en la bitácora»
- **C3** · Dado la operación · Cuando la editora pide un insumo `fil_inventado`, una salida `out_inventada`, o la sesión de
  la otra empresa pide `acta.txt` de esta · Entonces responde 404 («El archivo no existe», «El documento generado no
  existe» y el 404 de lo ajeno) y ninguna bitácora suma líneas.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C3 · un documento que no existe o ajeno no deja registro»
- **C4** · Dado las líneas de C1 y C2 y un «inicio de sesión» · Cuando el admin llama `GET audit?q=DESCARGADO` · Entonces
  200 y `items` trae solo las líneas «documento descargado», cada una con `source: "organizacion"`, `jobId` y `jobName`
  igual al nombre actual de la operación. `q=editora@prueba` trae solo las de la editora; `q=acta` las de `acta.txt`;
  `q=Cliente Prueba` las de la operación (por su nombre); `from`/`to` siguen filtrando como hoy y se combinan con `q`.
  La editora recibe 403 con `{ error: "Tu rol no permite esta acción" }`.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C4 · filtro de texto y operación en la bitácora»
- **C5** · Dado la empresa · Cuando el admin llama `GET org/export` y la editora llama la exportación a Excel de RF-74 con
  un filtro que deja 2 operaciones · Entonces la bitácora suma «datos exportados» (como hoy) y `{ action: "lista
  exportada", detail: "2 filas", by: "editora@prueba.test" }`.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C5 · exportar queda en la bitácora»
- **C6** · Dado la operación A con `acta.txt` subido (su `files[0].folderCopy` es `Entregas/<nombre A>/acta.txt`) y su
  salida en `deliveredTo`, y la operación B de la misma empresa con su propia carpeta · Cuando la editora llama `DELETE
  jobs/<A>` · Entonces 200; el almacenamiento ya no tiene `orgs/<org>/trabajos/<A>`, ni la copia de `acta.txt`, ni el
  archivo de `deliveredTo`, ni la carpeta `Entregas/<nombre A>` (quedó vacía); los archivos de B y su carpeta siguen.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C6 · borrar una operación borra lo que la app dejó en su carpeta»
- **C7** · Dado una operación con un insumo sin `folderCopy` (subido antes de este cambio) y, en su carpeta, `acta.txt`
  con los mismos bytes del insumo y `otro.txt` con el mismo nombre que otro insumo pero distinto contenido · Cuando se
  borra la operación · Entonces `acta.txt` se borra, `otro.txt` sigue y la carpeta sigue (no quedó vacía).
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C7 · lo antiguo solo se borra si es la copia exacta»
- **C8** · Dado, en cada colección de `COLECCIONES_DE_TRABAJO`, un registro con `jobId` = A (con `paths` hacia un archivo
  guardado), uno con `jobId` = B y uno sin `jobId`, y en `org_audit` una línea de acceso de A, una de B y un «inicio de
  sesión» · Cuando se borra A · Entonces en cada colección quedan solo los registros de B y el sin `jobId`, el archivo de
  `paths` ya no existe, y `org_audit` conserva la línea de B y el «inicio de sesión».
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C8 · correos, enlaces y accesos de la operación se borran con ella»
- **C9** · Dado el código de los bloques 3 (RF-69) y 5 (RF-73) ya en la rama · Cuando se lee `COLECCIONES_DE_TRABAJO` ·
  Entonces contiene la colección donde RF-69 guarda los correos recibidos asociados a una operación y la de los enlaces de
  seguimiento de RF-73, y ninguna otra que no lleve `jobId`.
  · **Verifica:** Grep `collection<` en los archivos que crearon los bloques 3 y 5 y lectura de
  `capabase_core/src/engine/retencion.ts`: cada colección con `jobId` de esos archivos está en la lista; INT-1 lo prueba
  de punta a punta.
- **C10** · Dado la operación A · Cuando llama `DELETE jobs/<A>` (a) el lector, (b) la sesión de la otra empresa, (c) la
  editora con la empresa `suspendida` · Entonces (a) 403 `{ error: "Tu rol no permite esta acción" }`, (b) 404, (c) 402
  con código `cuenta_suspendida`; en los tres, los archivos de C6, los registros de C8 y el trabajo siguen.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C10 · sin permiso no se borra nada»
- **C11** · Dado la empresa sin `retentionMode` · Cuando el admin manda `PATCH settings` con `{ retentionMode:
  "anonimizar", retentionDays: 730 }` · Entonces 200, quedan guardados y la bitácora suma «ajustes cambiados» con
  «al vencer la retención: — → anonimizar» y «días de retención: 90 → 730» en el detalle. Con `retentionMode: "otro"`,
  `retentionDays: -1`, `2.5`, `3651` o `"30"` responde 400 `{ error: "Retención no válida" }` sin cambiar los ajustes;
  la editora recibe 403.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C11 · ajustes de retención»
- **C12** · Dado un pack con `defaultRetentionDays: 730` · Cuando se crea una empresa · Entonces su
  `settings.retentionDays` es 730 y no tiene `retentionMode`. Con un pack sin la clave, 90 (como hoy).
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C12 · plazo por omisión del pack»
- **C13** · Dado la empresa con `retentionDays: 30` sin `retentionMode`, la operación A (con lo de C6 y C8) con
  `updatedAt` de hace 31 días, la B con `updatedAt` de hace 29 días y la C de hace 31 días en estado `extrayendo` ·
  Cuando corre `purgeExpired` · Entonces A ya no existe y su limpieza es la de C6 y C8; B y C siguen iguales. Con
  `retentionDays: 0`, ninguna se borra.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C13 · la purga borra con la misma limpieza»
- **C14** · Dado la empresa con `retentionDays: 30` y `retentionMode: "anonimizar"`, y la operación A de C13 con
  `stageHistory` de dos etapas y los mantenedores `categorias` y `clientes` elegidos · Cuando corre `purgeExpired` ·
  Entonces A sigue con el mismo `id`, `orgId`, `templateId`, `status`, `createdAt`, `startedAt`, `finishedAt`, `stage` y
  las fechas y etapas de `stageHistory` (con `by: ""`); `name` = su identificador corto (8 últimos caracteres del `id` en
  mayúsculas); `selections` y `selectionSnapshots` solo con `categorias` (`{ categorias: { nombre: "Categoría Prueba" }
  }`); `files`, `outputs`, `comparisons`, `issues` y `audit` vacíos, `fields` `{}`, `createdBy: ""`, sin `assignee`;
  `anonymizedAt` y `archivedAt` con fecha. `JSON.stringify` del trabajo no contiene «Cliente Prueba», «11.111.111-1»,
  «acta.txt» ni «editora@prueba.test». Los archivos y registros de C6 y C8 se borraron. Una segunda corrida deja el
  trabajo idéntico; `GET jobs?archived=1` lo lista y `GET jobs/<A>` responde 200.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C14 · anonimizar conserva solo fechas, mantenedores y etapas»
- **C15** · Dado el módulo nuevo del núcleo · Cuando se buscan términos del rubro · Entonces no hay ninguno (ADR-045).
  · **Verifica:** `rg -n -i -g '!.fabrica' 'mutuari|proyecto|escritura|conservador|abogad|notar' capabase_core/src/engine/retencion.ts`
  → sin salida

**Del cambio — paquete `capa_estructura_sass/`** (SDK simulado, jsdom, sin red)
- **C16** · Dado `BitacoraPrivacidad` y `api.audit` simulado con `{ items: [2 líneas], total: 2, page: 1, limit: 50 }`
  (una «documento descargado» de `editora@prueba.test` con `detail` «acta.txt» y `jobName` «Operación Prueba», y una
  «inicio de sesión») · Cuando se muestra · Entonces el título es «Bitácora», se lee «2 eventos» y cada línea muestra su
  fecha y hora, la persona, la acción, el detalle y, si tiene, la operación; no hay elemento `table`; `api.audit` se
  llamó una vez con `{ page: 1, limit: 50 }`.
  · **Verifica:** `capa_estructura_sass/src/marco/bitacora-privacidad.test.tsx` › «C16 · lista de la bitácora»
- **C17** · Dado `BitacoraPrivacidad` · Cuando la persona escribe `2027-03-01` en «Desde», `2027-03-31` en «Hasta» y
  `descargado` en «Buscar», y pulsa «Filtrar» · Entonces `api.audit` se llama con `{ from: "2027-03-01", to:
  "2027-03-31", q: "descargado", page: 1, limit: 50 }`. Con `total: 120`, «Siguiente» pide `page: 2` con los mismos
  filtros y «Anterior» está deshabilitado en la página 1. Cada campo tiene su etiqueta visible.
  · **Verifica:** `capa_estructura_sass/src/marco/bitacora-privacidad.test.tsx` › «C17 · filtros y páginas»
- **C18** · Dado `BitacoraPrivacidad` · Cuando `api.audit` responde `items: []` · Entonces se lee «No hay eventos con
  estos filtros.». Cuando rechaza con el error de red del SDK, se lee «No hay conexión con el servidor. Revisa tu
  conexión e inténtalo de nuevo.» con «Reintentar» (`ListaError`) y **no** se lee el texto de lista vacía.
  · **Verifica:** `capa_estructura_sass/src/marco/bitacora-privacidad.test.tsx` › «C18 · vacía y error sin resumen falso»

**Del cambio — nicho jurídico**
- **C19** · Dado `lib/retencion.ts` · Cuando se leen las opciones y se pasan ajustes a opción · Entonces los plazos son,
  en orden, 30 «30 días», 90 «90 días», 365 «12 meses» y 730 «24 meses»; `{ retentionDays: 0 }` da modo `indefinida`;
  `{ retentionDays: 730 }` da `borrar` con 730; `{ retentionDays: 90, retentionMode: "anonimizar" }` da `anonimizar` con
  90. De opción a ajustes: `indefinida` da `{ retentionDays: 0, retentionMode: "borrar" }`, `borrar` con 730 da
  `{ retentionDays: 730, retentionMode: "borrar" }`, `anonimizar` con 365 da `{ retentionDays: 365, retentionMode:
  "anonimizar" }`. Los textos de ayuda de `borrar` y `anonimizar` nombran la carpeta y el de `anonimizar` dice «fechas,
  mutuaria, proyecto y tiempos de cada etapa».
  · **Verifica:** `capausuario_nicho_juridico/lib/retencion.test.ts` › «C19 · opciones y ajustes de retención»
- **C20** · Dado el pack jurídico · Cuando se lee · Entonces `defaultRetentionDays` es 730 y `anonymizeKeeps` es
  `["mutuarias", "proyectos"]`, ids que existen en `pack.catalogs`.
  · **Verifica:** `capausuario_nicho_juridico/lib/retencion.test.ts` › «C20 · retención del pack jurídico»
- **C21** · Dado `components/app/privacidad.tsx` · Cuando se lee · Entonces usa las opciones de `lib/retencion.ts` (modo
  y plazo, el plazo oculto con `indefinida`), monta `BitacoraPrivacidad` solo dentro de una condición sobre `isAdmin`,
  conserva el botón con «Guardando…» deshabilitado en vuelo y ya no dice «Tu carpeta no se toca.».
  · **Verifica:** `rg -n -g '!.fabrica' 'BitacoraPrivacidad|isAdmin|Guardando…|Tu carpeta no se toca|lib/retencion' capausuario_nicho_juridico/components/app/privacidad.tsx`
  → aparecen `BitacoraPrivacidad`, `isAdmin`, «Guardando…» y el import de `lib/retencion`, y no «Tu carpeta no se toca»;
  la condición sobre `isAdmin` se mira leyendo el archivo (este nicho no monta componentes en vitest). El ancho a 375 px
  se mira en las capturas del PR.
- **C22** · Dado `descripcionBorrarOperacion` · Cuando se pide para una operación sin `startedAt` · Entonces devuelve
  «Se borran de la app sus insumos, datos revisados, versiones, cotejos, correos asociados y enlaces de seguimiento, y los
  archivos que la app guardó en su carpeta. Esta acción no se puede deshacer.»; con `startedAt`, el mismo texto más
  « Borrarla no devuelve el cupo del mes.».
  · **Verifica:** `capausuario_nicho_juridico/lib/borrar-operacion.test.ts` (sus casos con el texto base nuevo) y
  `rg -n -g '!.fabrica' 'se mantienen' capausuario_nicho_juridico/lib/borrar-operacion.ts` → sin salida
- **C23** · Dado `capabase_core/docs/PRIVACIDAD.md` · Cuando se lee · Entonces §4 describe la retención con sus tres modos
  y la limpieza de la carpeta interna, y §5 nombra el parámetro `q` y las líneas de acceso.
  · **Verifica:** `rg -n -g '!.fabrica' 'la retención de trabajos no la toca|pero no las copias que ya se' capabase_core/docs/PRIVACIDAD.md`
  → sin salida; `rg -n -g '!.fabrica' 'anonimizar|documento descargado|q=' capabase_core/docs/PRIVACIDAD.md` → al menos una
  línea de cada una

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** la baja y la purga borran archivos de la carpeta interna de entrega, registros de
  correos y enlaces, y la anonimización reescribe el registro de la operación: nada de eso se deshace. La baja sigue
  detrás del diálogo de confirmación que ya existe (ADR-010) y de rol editor y cuenta activa; la purga solo actúa sobre lo
  vencido según el plazo que el admin eligió. Al desplegar, las empresas existentes conservan su plazo guardado (90 días
  en dev) y su purga empieza a borrar también los archivos de la carpeta interna: dev no lleva datos reales (skill
  `stack-app`, «Lo propio de este proyecto»). Las pruebas usan `MemoryStore` y `LocalStorage` temporal; nunca la base ni
  el bucket de un ambiente. Sin orquestador ni correos.
- **Seguridad:** la bitácora sigue solo para admin (`requireRole(s, "admin")`, `capabase.ts:2255`); las líneas de acceso
  guardan el correo de la persona y el nombre del archivo, no el contenido; el 404 de lo ajeno no deja registro (C3).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/**` y `capabase_core/src/api/**` (skill `reglas-proyecto`
  §Qué mira cada agente) y la baja de archivos; el carril queda `completo` (pantallas).
- **S1 · «Ver» y «descargar»:** ver = la respuesta va en línea (`inline`, como decide hoy `detectFileType`/`isInlineMime`)
  o es la vista de bloques; descargar = va como adjunto (`download=1` o tipo solo descargable). Fuente: RF-75 y
  `handler.ts:605-643`.
- **S2 · «Exportar documentos»:** la exportación de datos de la empresa (ya registrada) y la exportación a Excel de RF-74,
  que entra en el mismo bloque 6. Si la spec de RF-74 nombra su ruta distinto, el criterio C5 aplica a esa ruta.
- **S3 · Dónde se registra:** en la bitácora de la empresa con `jobId`, no en `Job.audit`: `patchJob` cambia `updatedAt`
  (`capabase.ts:1125-1130`) y ver un documento renovaría el plazo de retención. Fuente: código medido.
- **S4 · Las líneas de acceso viven y mueren con su operación** (se borran en la baja y la anonimización): es la regla que
  ya rige la bitácora de un trabajo (`capabase.ts:156`, `PRIVACIDAD.md` §4 «Bitácora de un trabajo: lo mismo que el
  trabajo»). Las demás líneas de la empresa no cambian (365 días).
- **S5 · «Sus archivos en la carpeta de la app»** = lo que la app escribió en la carpeta interna de entrega: las salidas
  (`deliveredTo`) y las copias de insumos subidos, que desde ahora guardan `folderCopy`. Lo subido antes se borra solo si
  en la carpeta actual de la operación hay un archivo con el mismo nombre y los mismos bytes. Cada carpeta que queda
  vacía se borra. Fuente: RF-75, RF-77 («nunca borra ni pisa un archivo que no creó»), `capabase.ts:1386` y `:2035`.
- **S6 · Correos y enlaces asociados:** cada registro de las colecciones de `COLECCIONES_DE_TRABAJO` liga su operación en
  `jobId` y, si guarda archivos fuera de `orgs/<org>/trabajos/<id>`, sus rutas en `paths`. Si los bloques 3 o 5 usan otros
  nombres, el bloque 6 usa los suyos y C8–C9 miden el mismo comportamiento; INT-1 lo une. Los `envios` de RF-70 viven en
  el registro del trabajo y salen con él. Fuente: RF-75; `01-spec-RF-70.md` §3.
- **S7 · Retención:** tres modos sobre los ajustes que existen: `retentionDays` = plazo en días desde la última
  modificación (0 = indefinida, como hoy) y `retentionMode` = qué pasa al vencer. 24 meses = 730 días. Topes: entero de 0
  a 3650 (supuesto más simple, issue Notas). Fuente: RF-75, plan §4 «Retención».
- **S8 · Sin migración:** una empresa que ya tiene `retentionDays` guardado lo conserva; el plazo del pack rige para las
  empresas nuevas (el mismo trato que RF-56 da a los planes: «una base que ya tiene planes no cambia»).
- **S9 · Anonimizar** conserva solo fechas, los mantenedores de `anonymizeKeeps` (con su título) y la historia de etapas
  (RF-67) sin personas; queda archivada (sale de la lista y de Inicio, RF-62) y abre con lo que conserva. Fuente: RF-75
  «conserva solo fechas, mutuaria, proyecto y tiempos».
- **S10 · Filtros de la bitácora:** Desde, Hasta (los de hoy) y un texto libre `q`. 50 por página. Fuente: RF-75 «con
  filtros» (no dice cuáles); supuesto más simple.
- **Choque reportado:** el issue pide no dejar preguntas de producto; la skill `reglas-proyecto` §Mensajes prohíbe
  inventar textos que la Spec no fija. Gana la skill: los textos nuevos van como propuesta en P1 (mismo trato que
  `01-spec-RF-72.md` §7 P1).

## 7. Preguntas abiertas
- P1 · ¿Aceptas estos textos nuevos, que la Spec no fija? Bitácora: acciones «documento visto», «documento descargado»,
  «lista exportada» (detalle «{n} filas»); título «Bitácora», «Desde», «Hasta», «Buscar», «Filtrar», «Anterior»,
  «Siguiente», «{n} eventos», «No hay eventos con estos filtros.», «No pudimos cargar la bitácora». Error del servidor
  «Retención no válida»; etiqueta en la bitácora «al vencer la retención». Privacidad: «Qué hacer con las operaciones»,
  «Borrarlas después del plazo», «Anonimizarlas después del plazo», «Conservarlas indefinidamente», «Plazo»; ayuda de
  borrar «Al vencer el plazo, contado desde la última modificación, se borra la operación con sus insumos, documentos,
  correos, enlaces y los archivos que la app guardó en tu carpeta.»; de anonimizar «Al vencer el plazo se borra todo eso y
  se conservan solo fechas, mutuaria, proyecto y tiempos de cada etapa.»; de indefinida «Las operaciones se conservan
  hasta que las borres.»; y el diálogo de borrar de C22. · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas
  RF-75 · P1; skill `reglas-proyecto` §Mensajes.
- P2 · ¿Se registra cada acceso aunque se repita (una imagen que se vuelve a mostrar deja otra línea) o se agrupan los
  repetidos de la misma persona y documento en unos minutos? Hoy, cada uno. · **Bloquea:** no · **Se resuelve con:**
  `issue.md` §Respuestas RF-75 · P2; Spec §1.14 RF-75.
- P3 · ¿Las empresas que ya existen pasan a 24 meses o conservan su plazo (S8)? Hoy lo conservan. · **Bloquea:** no ·
  **Se resuelve con:** `issue.md` §Respuestas RF-75 · P3; plan §4 «Retención».

## 8. Fuera de la Spec
- Borrar en la baja las líneas de acceso de la bitácora (S4): la Spec no lo dice; se toma la regla vigente del núcleo.
- Agrupar accesos repetidos (P2) y otros filtros de la bitácora (por persona o por tipo de acción en listas
  desplegables).
- Avisar antes de que una operación se borre o anonimice por retención: RF-75 no lo pide.
