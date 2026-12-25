# Spec · tarea 66 · RF-75 · Registro y eliminación (bloque 6 de la tanda, con RF-74)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 · **Bloque:** 6 de 7 «reportes, registro y eliminación» (con RF-74)
- **Rehecha con las Respuestas del issue** (`issue.md` §Respuestas: RF-75 · P1, P2, P3 e INT-1 · P2; RF-74 · P2 fija quién
  exporta). Cada criterio que cambia por una respuesta lo dice con `**Respuesta:**`. Alineada con las hermanas rehechas en
  la misma pasada: `01-spec-RF-73.md` (los enlaces pasan a una colección **por empresa** y su §3 NO deja aquí sumarla a
  `COLECCIONES_DE_TRABAJO`) y `01-spec-RF-69.md` (fija el campo `attachmentPath` del correo).
- **Numeración:** C1–C24 conservan el número de la fase «solo specs», porque `01-spec-RF-74.md` (§3 NO y S11: «RF-75 · C5»,
  la línea «lista exportada») y `01-spec-INT-1.md` (RF-75 · C2, C4, C5, C6, C8, C9, C11, C14, C15 y C20) los citan así. La
  agrupación de vistas que trae la Respuesta P2 va al final, como C25.

## 1. Objetivo
La bitácora de la empresa registra además quién vio, descargó o exportó un documento (las vistas repetidas de la misma
persona y documento en menos de 10 minutos dejan una sola línea), y un admin la revisa con filtros en Configuración ›
Privacidad. Borrar una operación borra también los archivos que la app dejó en su carpeta interna, los correos asociados
y los enlaces de seguimiento. La empresa elige la retención: borrar tras un plazo (24 meses por omisión en las empresas
nuevas del nicho jurídico), conservar indefinidamente o anonimizar tras el plazo, conservando solo fechas, mutuaria,
proyecto y tiempos. Lo genérico va al núcleo y los nombres del rubro, al pack (ADR-045).

## 2. Contexto (fuentes)
- Spec §1.14 · RF-75 (fila completa, línea 210). Sin ⚠ en el mapa (`00-recepcion.md`: «Sin ⚠ en el mapa para estos IDs»).
- Spec §1.14 · RF-67 (`Job.stage`, `Job.stageHistory` `{ stage, at, by }` y `Job.assignee`, `01-spec-RF-67.md` §5 forma
  fijada: las etapas con sus fechas son los «tiempos» que conserva la anonimización; el responsable no) · RF-69 (correos
  recibidos en la colección por empresa `correos_entrada`, con `jobId` y la ruta interna del adjunto en `attachmentPath`,
  `01-spec-RF-69.md` §3 SÍ; su §3 NO deja aquí «Borrar los correos asociados al eliminar una operación») · RF-70 (`envios`
  dentro del cotejo del trabajo, `01-spec-RF-70.md` §3 NO: «salen con la operación») · RF-72 (`Job.plazos`;
  `01-spec-RF-72.md` §3 NO deja aquí «borrar los plazos al eliminar una operación: viven en el registro de la operación y
  salen con él») · RF-73 (colección **por empresa** `enlaces_seguimiento` con `orgId` y `jobId`, abierta con
  `paraEmpresa`; el bloque 5 ya la borra en `deleteJob` y `deleteOrg`, `01-spec-RF-73.md` §3 SÍ y S6; su §3 NO deja aquí
  «Agregar `enlaces_seguimiento` a `COLECCIONES_DE_TRABAJO` ni crear `capabase_core/src/engine/retencion.ts` … la purga y
  la anonimización») · RF-74 (exportación a Excel `GET jobs/export`, mismo bloque 6; su §3 NO y S11 remiten aquí la línea
  de bitácora).
- Spec §1.15 · RF-77 («nunca borra ni pisa un archivo que no creó»: la baja solo borra lo que la app escribió).
- Spec §1.12 · RF-56 (borrar una operación procesada no devuelve el cupo: `marcarSiProcesada` sigue igual) · RF-62
  (carpetas distintas por operación, `folderSuffix`; identificador corto; lo archivado sale de la lista y de Inicio).
- Spec §1.13 · RN-12 (solo muestras ficticias) · ADR-010 (lo irreversible pide confirmación: el diálogo de borrar ya
  existe) · ADR-045 · ADR-002.
- `capa_estructura_sass/06-plan-cierre-tandas.md` §4, fila «Retención»: «24 meses por omisión en el nicho jurídico,
  configurable».
- RO-118 (`docs/brain/reglas/capa-servidor.md`: rol antes de buscar, lo ajeno responde 404). Esta RF no agrega rutas.
- Skills de proyecto: `reglas-proyecto` §Mensajes («un texto público o legal solo promete lo que el código hace hoy»;
  canónicos del SDK) y §Regla D; `stack-app` (componentes del paquete, 375 px, tablas como tarjetas); `plataforma-datos`
  (sin tabla de auditoría propia: el rastro es la bitácora de la empresa y `job.audit`).
- Issue #66, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec»;
  «Lo genérico va en el núcleo sin términos del rubro»; «Solo muestras ficticias»; «a 375 px sin desborde».
- **Respuestas** (`issue.md:18-35`):
  - RF-75 · P1 (`issue.md:30`): «sí, los textos quedan así» → los textos propuestos son literales (C1, C2, C5, C11,
    C16–C19, C22).
  - RF-75 · P2 (`issue.md:31`): «se agrupan. Ver el mismo documento por la misma persona dentro de 10 minutos deja una sola
    línea. Descargar y exportar se registran siempre» → C25.
  - RF-75 · P3 (`issue.md:32`): «conservan su plazo, como en S8» → C12.
  - INT-1 · P2 (`issue.md:34`): «"lista exportada", una sola línea por exportación» → C5. RF-74 · P1 remite a esta
    respuesta la línea de bitácora de la exportación (`issue.md:27`); RF-74 · P2 («Exportar exige rol editor o admin»,
    `issue.md:28`) fija que en C5 la dispara la editora.
  - Las demás (RF-68, RF-69 · S2, RF-72, RF-73, RF-74 · P3, INT-1 · P1 y P3) no cambian esta RF: la anonimización conserva
    la etapa que dejen los hechos de INT-1 · P1 tal como quedó, y el `assignee` de INT-1 · P3 sale con lo demás.
- **Premisa medida (FA-48, 24-dic-2026; ningún bloque de la tanda está construido):**
  - La bitácora unificada ya existe: `audit()` junta `org_audit` y `Job.audit`, solo admin, con `from`, `to`, `limit` y
    `page` (`capabase_core/src/engine/capabase.ts:2254-2277`, `GET audit` en `api/handler.ts`, `api.audit` en
    `client.ts`). **No existe:** registro de ver ni descargar (`fileContent` `capabase.ts:1452`, `fileText` `:1459`,
    `renderOutput` `:2085`; rutas `handler.ts:604-611` y `:634-643`) ni filtro de texto. Exportar los datos ya deja
    «datos exportados» (`capabase.ts:2285`). Un `.txt` se sirve en línea (`util/file-type.ts`).
  - Ninguna pantalla muestra la bitácora de la empresa: Privacidad del jurídico solo tiene compromisos y retención con
    30, 90 e «Indefinidamente» (`capausuario_nicho_juridico/components/app/privacidad.tsx:65-70`).
  - `deleteJob` (`capabase.ts:1307`) borra la carpeta interna del trabajo y su registro, no la carpeta de entrega. Las
    salidas guardan su copia en `GeneratedOutput.deliveredTo`; la copia de un insumo subido no queda registrada
    (`addFiles`, `capabase.ts:1359`).
  - Retención: `OrgSettings.retentionDays` (0 = indefinida, `types.ts`), 90 por omisión, sin validación en
    `updateSettings` (`capabase.ts:898`); `purgeExpired` borra trabajos vencidos por `updatedAt`, salvo los `extrayendo` y
    `generando`, sin tocar la carpeta (`capabase.ts:2362-2373`). No hay modo anonimizar ni plazo por pack.
  - Textos que dejarán de ser ciertos: diálogo de borrar «Los archivos que ya están en tu carpeta se mantienen.»
    (`lib/borrar-operacion.ts:4`), Privacidad «Tu carpeta no se toca.» (`privacidad.tsx:70`), política de privacidad
    «Las copias que quedan en la carpeta de entrega se mantienen mientras exista la cuenta.» (`lib/legal.ts:90`), portada
    del pack «Las copias de la carpeta de entrega se mantienen mientras exista la cuenta.» (`lib/pack.ts:482`) y
    `capabase_core/docs/PRIVACIDAD.md:86` y `:96`.

## 3. Alcance
**SÍ**
- Núcleo, registro de acceso: servir un insumo (`GET jobs/:id/files/:archivo`, `…/text`) o una salida
  (`GET jobs/:id/outputs/:salida`) deja una línea en la bitácora de la empresa: «documento visto» si se muestra en línea,
  como texto o en la vista de bloques; «documento descargado» si va como adjunto. Con `by` = correo de la sesión,
  `detail` = nombre del archivo servido, `jobId` y `docId` (id del insumo o de la salida). Sin escribir en el registro del
  trabajo (no cambia `updatedAt`, S3).
- Núcleo, agrupar vistas (**Respuesta** RF-75 · P2): una vista no deja línea si ya hay una «documento visto» de la misma
  persona, operación y documento (`docId`) registrada hace menos de 10 minutos. Las descargas siempre dejan línea.
- Núcleo, exportar (**Respuesta** INT-1 · P2): `GET org/export` sigue dejando «datos exportados»; la exportación a Excel
  de RF-74 deja una línea «lista exportada» por exportación, con «{n} filas» / «1 fila» (la misma y única línea que fija
  `01-spec-RF-74.md` S11: un solo punto de `capabase.ts` la escribe).
- Núcleo, consulta: `GET audit` admite `q` (texto, sin distinguir mayúsculas, sobre persona, acción, detalle y nombre de
  la operación) y las líneas de acceso salen con `jobId` y el nombre actual de la operación.
- Núcleo, baja de una operación (`deleteJob`): además de lo de hoy, borra los archivos que la app dejó en la carpeta
  interna (salidas entregadas, copias de insumos; S5), cada carpeta que quede vacía, los registros con ese `jobId` de cada
  colección por empresa de `COLECCIONES_DE_TRABAJO` (`correos_entrada` con su `attachmentPath` y `enlaces_seguimiento`,
  S6) con sus archivos, y las líneas de acceso de esa operación en la bitácora (S4). Una sola limpieza común para la
  baja, la purga y la anonimización; reemplaza al borrado de enlaces que deja el bloque 5 en `deleteJob` (mismo resultado).
- Núcleo, retención: `OrgSettings.retentionMode` (`"borrar"` por omisión, o `"anonimizar"`) junto a `retentionDays`
  (plazo; 0 = indefinida), validados en `PATCH settings` con su línea en la bitácora. El pack puede declarar
  `defaultRetentionDays` (plazo de una empresa nueva) y `anonymizeKeeps` (mantenedores que la anonimización conserva).
  Las empresas existentes conservan su plazo (**Respuesta** RF-75 · P3).
- Núcleo, purga (`purgeExpired`, tarea diaria `purga`): con «borrar», una operación vencida se borra con la limpieza
  común; con «anonimizar», se reduce a fechas, mantenedores conservados y etapas con sus fechas, y se borra lo demás.
- Paquete `capa_estructura_sass/`: contenedor `BitacoraPrivacidad` (filtros Desde, Hasta y Buscar, lista en tarjetas,
  paginado, vacío y error), exportado en `marco`.
- Nicho jurídico: `defaultRetentionDays: 730` y `anonymizeKeeps: ["mutuarias", "proyectos"]` en el pack; Privacidad con
  las tres opciones de retención y la bitácora solo para un admin; textos del diálogo de borrar, de Privacidad, de la
  política de privacidad (`lib/legal.ts`) y de la portada (`lib/pack.ts`) que cuentan lo que el código hace (S11).
- `capabase_core/docs/PRIVACIDAD.md` §4 y §5 al día con lo anterior.

**NO**
- La exportación a Excel, su ruta, sus columnas, su rol y la vista mensual (→ #66 RF-74, mismo bloque 6 · Spec §1.14;
  están en el §3 SÍ de `01-spec-RF-74.md`): aquí solo la línea de bitácora que deja.
- Crear los correos recibidos, «Por asociar», su descarte o su limpieza a los 30 días (→ #66 RF-69, bloque 3 · Spec §1.14,
  `01-spec-RF-69.md` §3 SÍ), ni crear, listar o anular enlaces de seguimiento, ni crear su colección o su borrado en
  `deleteOrg` (→ #66 RF-73, bloque 5 · Spec §1.14, `01-spec-RF-73.md` §3 SÍ y S6): aquí solo se reúnen en la limpieza
  común de una operación. Lo no asociado a una operación no se toca.
- Borrar o tocar la carpeta del cliente en OneDrive o Google Drive (RF-77, Spec §1.15; no está en los requisitos del issue,
  `issue.md:14`): aquí solo la carpeta interna `orgs/<org>/carpeta`.
- Migrar la retención de empresas existentes (Respuesta P3) · cambiar la baja de la empresa (`deleteOrg`) más allá del
  bloque 5 · la bitácora de plataforma · el plazo de 365 días de la bitácora de la empresa.
- La bitácora en la Privacidad del nicho genérico y su sección de retención
  (`capausuario_nicho_generico/components/app/settings/privacy-section.tsx`) · `PaginaPrivacidad` del paquete (el nicho
  monta la bitácora como contenido).
- Registrar la vista de pantallas que no sirven un documento (detalle de la operación, revisión, `GET jobs/:id`) · agrupar
  descargas o exportaciones (Respuesta P2: se registran siempre).
- Rutas nuevas en el handler o en `RUTAS` · dependencias nuevas · refactor de `capabase.ts` fuera de lo que toca.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `OrgSettings.retentionMode?`; `Pack.defaultRetentionDays?` y `Pack.anonymizeKeeps?`; `StoredFile.folderCopy?`; `Job.anonymizedAt?`; `OrgAuditEvent.jobId?` y `OrgAuditEvent.docId?`; `AuditQuery.q?` |
| `capabase_core/src/engine/retencion.ts` | crear | `COLECCIONES_DE_TRABAJO`; función pura que anonimiza un trabajo; rutas de la carpeta que la baja borra; regla de agrupar vistas (`VENTANA_VISTA_MS`), sin términos del rubro |
| `capabase_core/src/engine/capabase.ts` | modificar | registro de acceso con agrupación; `folderCopy` en `addFiles`; limpieza común de `deleteJob` y `purgeExpired`; modo anonimizar; validación y etiqueta de los ajustes de retención; plazo del pack al crear la empresa; `audit` con `q`, `jobId` y nombre; línea «lista exportada» de RF-74 |
| `capabase_core/src/api/handler.ts` | modificar | `GET audit` lee `q`; las rutas de insumo y salida registran visto o descargado según sirvan en línea o como descarga |
| `capabase_core/test/registro-eliminacion.test.ts` | crear | C1–C14 y C25 |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | §4 (retención, carpeta de entrega, borrar un trabajo) y §5 (`q`, accesos, agrupación) |
| `capa_estructura_sass/src/marco/bitacora-privacidad.tsx` | crear | contenedor de la bitácora con filtros |
| `capa_estructura_sass/src/marco/bitacora-privacidad.test.tsx` | crear | C16–C18 |
| `capa_estructura_sass/src/marco/index.ts` | modificar | exportar `BitacoraPrivacidad` |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `defaultRetentionDays: 730`, `anonymizeKeeps: ["mutuarias", "proyectos"]`; texto de la portada «Tú decides cuánto se guardan» (C23) |
| `capausuario_nicho_juridico/lib/legal.ts` | modificar | párrafo de «Cuánto tiempo los guardamos» (C23) |
| `capausuario_nicho_juridico/lib/retencion.ts` | crear | opciones de retención, paso de ajustes a opción y de opción a ajustes, textos de ayuda |
| `capausuario_nicho_juridico/lib/retencion.test.ts` | crear | C19, C20 y C23 |
| `capausuario_nicho_juridico/components/app/privacidad.tsx` | modificar | tres opciones de retención y plazo; `BitacoraPrivacidad` solo con `isAdmin`; texto de ayuda nuevo |
| `capausuario_nicho_juridico/lib/borrar-operacion.ts` | modificar | texto del diálogo (C22) |
| `capausuario_nicho_juridico/lib/borrar-operacion.test.ts` | modificar | el texto base nuevo (C22) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Forma fijada por esta spec** (el probador escribe contra ella):
```ts
// OrgSettings.retentionMode?: "borrar" | "anonimizar"   (sin la clave = "borrar"; retentionDays 0 = indefinida)
// Pack.defaultRetentionDays?: number   ·   Pack.anonymizeKeeps?: string[]  (ids de mantenedor)
// StoredFile.folderCopy?: string  (ruta de la copia, relativa a la raíz de la carpeta, como deliveredTo)
// Job.anonymizedAt?: string   ·   OrgAuditEvent.jobId?: string   ·   OrgAuditEvent.docId?: string   ·   AuditQuery.q?: string
// COLECCIONES_DE_TRABAJO: readonly { coleccion: string; rutas: readonly string[] }[]
//   (colecciones por empresa, abiertas con paraEmpresa, cuyos registros llevan jobId; `rutas` = campos con rutas
//   internas de archivos). Contenido exacto en este bloque 6:
//   [{ coleccion: "correos_entrada", rutas: ["attachmentPath"] }, { coleccion: "enlaces_seguimiento", rutas: [] }]
// VENTANA_VISTA_MS = 600_000  (10 minutos, exportada de engine/retencion.ts)
```

**Datos de las pruebas del núcleo** (inventados, RN-12): pack de prueba con la plantilla dinámica `resumen` y
`deliveryPath: (_d, ctx) => "Entregas/" + ctx.job.name` (como `capabase_core/test/privacidad.test.ts:39`), mantenedores
`categorias` (título `nombre`, ítem «Categoría Prueba») y `clientes` (título `nombre`, ítem «Cliente Prueba»),
`anonymizeKeeps: ["categorias"]`. Empresa «Empresa Prueba» con `admin@prueba.test`, `editora@prueba.test` y
`lector@prueba.test`; otra empresa con `otra@prueba.test`. Operación «Cliente Prueba 11.111.111-1» con el insumo
`acta.txt` (texto inventado) subido, procesada y con su salida entregada. `MemoryStore`, `LocalStorage` temporal,
`LocalGateway`; las rutas se llaman con `createHandlers`; el reloj se fija con `vi.useFakeTimers` / `vi.setSystemTime`.
Los registros de `correos_entrada` y `enlaces_seguimiento` se siembran directo con `store.paraEmpresa(orgId)`.
Salvo C25, cada criterio deja pasar al menos 10 minutos de reloj entre dos vistas del mismo documento por la misma
persona, para que la agrupación no cambie sus cuentas.

**Del cambio — núcleo**
- **C1** · Dado la operación y la editora con sesión · Cuando llama `GET jobs/<id>/files/<acta>` y luego
  `GET jobs/<id>/files/<acta>?download=1` · Entonces las dos responden 200 y `org_audit` de la empresa suma exactamente
  dos líneas: `{ by: "editora@prueba.test", action: "documento visto", detail: "acta.txt", jobId: <id>, docId: <acta> }`
  y la misma con `action: "documento descargado"`. Si en vez de la primera llama `GET jobs/<id>/files/<acta>/text`, la
  línea es también «documento visto». El lector deja las mismas líneas con su correo. El trabajo guardado conserva su
  `updatedAt` y su `audit` de antes.
  · **Respuesta:** issue.md §Respuestas RF-75 · P1
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C1 · ver y descargar un insumo queda en la bitácora»
- **C2** · Dado la operación con su salida `<sal>` · Cuando la editora llama `GET jobs/<id>/outputs/<sal>?format=blocks` y
  luego `?format=docx` · Entonces cada una deja una línea con `docId: <sal>` y `jobId`: la primera «documento visto» y la
  segunda «documento descargado», con `detail` igual al `fileName` servido. Para el lector: `?format=pdf` en línea deja
  «documento visto»; `?format=pdf&download=1`, «documento descargado».
  · **Respuesta:** issue.md §Respuestas RF-75 · P1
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
- **C5** · Dado la empresa con 3 operaciones · Cuando la editora llama `GET jobs/export` (RF-74) con un filtro que deja 2,
  y luego otra vez con un filtro que deja 1 · Entonces la bitácora suma exactamente dos líneas, sin `jobId`:
  `{ by: "editora@prueba.test", action: "lista exportada", detail: "2 filas" }` y la misma con `detail: "1 fila"`; ninguna
  línea con acción «reporte exportado».
  · **Respuesta:** issue.md §Respuestas INT-1 · P2, RF-75 · P1 y RF-74 · P2
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C5 · cada exportación a Excel deja una línea»
- **C6** · Dado la operación A con `acta.txt` subido (su `files[0].folderCopy` es `Entregas/<nombre A>/acta.txt`) y su
  salida en `deliveredTo`, y la operación B de la misma empresa con su propia carpeta · Cuando la editora llama `DELETE
  jobs/<A>` · Entonces 200; el almacenamiento ya no tiene `orgs/<org>/trabajos/<A>`, ni la copia de `acta.txt`, ni el
  archivo de `deliveredTo`, ni la carpeta `Entregas/<nombre A>` (quedó vacía); los archivos de B y su carpeta siguen.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C6 · borrar una operación borra lo que la app dejó en su carpeta»
- **C7** · Dado una operación con un insumo sin `folderCopy` (subido antes de este cambio) y, en su carpeta, `acta.txt`
  con los mismos bytes del insumo y `otro.txt` con el mismo nombre que otro insumo pero distinto contenido · Cuando se
  borra la operación · Entonces `acta.txt` se borra, `otro.txt` sigue y la carpeta sigue (no quedó vacía).
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C7 · lo antiguo solo se borra si es la copia exacta»
- **C8** · Dado, en `correos_entrada` de la empresa, un correo con `jobId` = A y un archivo guardado en su
  `attachmentPath`, uno con `jobId` = B y uno `por_asociar` sin `jobId`; en `enlaces_seguimiento` de la empresa un enlace
  de A y uno de B; y en `org_audit` una línea de acceso de A, una de B y un «inicio de sesión» · Cuando la editora borra A
  · Entonces `correos_entrada` queda solo con el de B y el sin `jobId`, el archivo del `attachmentPath` de A ya no existe,
  `enlaces_seguimiento` queda solo con el de B, y `org_audit` conserva la línea de B y el «inicio de sesión».
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C8 · correos, enlaces y accesos de la operación se borran con ella»
- **C9** · Dado `capabase_core/src/engine/retencion.ts` · Cuando se lee `COLECCIONES_DE_TRABAJO` · Entonces es
  exactamente `[{ coleccion: "correos_entrada", rutas: ["attachmentPath"] }, { coleccion: "enlaces_seguimiento", rutas: []
  }]` (en ese orden), y cada nombre es el que usa el código de los bloques 3 y 5 al abrir su colección.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C9 · la limpieza conoce los correos y los enlaces de
  la operación», y `rg -n -g '!.fabrica' '"correos_entrada"|"enlaces_seguimiento"|attachmentPath' capabase_core/src` →
  los dos nombres y `attachmentPath` aparecen en el código de los bloques 3 y 5, además de en `engine/retencion.ts`
- **C10** · Dado la operación A · Cuando llama `DELETE jobs/<A>` (a) el lector, (b) la sesión de la otra empresa, (c) la
  editora con la empresa `suspendida` · Entonces (a) 403 `{ error: "Tu rol no permite esta acción" }`, (b) 404, (c) 402
  con código `cuenta_suspendida`; en los tres, los archivos de C6, los registros de C8 y el trabajo siguen.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C10 · sin permiso no se borra nada»
- **C11** · Dado la empresa sin `retentionMode` y con `retentionDays: 90` · Cuando el admin manda `PATCH settings` con
  `{ retentionMode: "anonimizar", retentionDays: 730 }` · Entonces 200, quedan guardados y la bitácora suma «ajustes
  cambiados» con «al vencer la retención: — → anonimizar» y «días de retención: 90 → 730» en el detalle. Con
  `retentionMode: "otro"`, `retentionDays: -1`, `2.5`, `3651` o `"30"` responde 400 `{ error: "Retención no válida" }` sin
  cambiar los ajustes; la editora recibe 403.
  · **Respuesta:** issue.md §Respuestas RF-75 · P1
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C11 · ajustes de retención»
- **C12** · Dado un pack con `defaultRetentionDays: 730` · Cuando se crea una empresa · Entonces su
  `settings.retentionDays` es 730 y no tiene `retentionMode`. Con un pack sin la clave, 90 (como hoy). Y dado una empresa
  creada con el pack sin la clave (90) en un `MemoryStore` · Cuando se arma otro motor sobre el mismo almacén con el pack
  de 730 y corre `purgeExpired` · Entonces esa empresa sigue con `retentionDays: 90`.
  · **Respuesta:** issue.md §Respuestas RF-75 · P3
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C12 · plazo por omisión del pack sin migrar lo existente»
- **C13** · Dado la empresa con `retentionDays: 30` sin `retentionMode`, la operación A (con lo de C6 y C8) con
  `updatedAt` de hace 31 días, la B con `updatedAt` de hace 29 días y la C de hace 31 días en estado `extrayendo` ·
  Cuando corre `purgeExpired` · Entonces A ya no existe y su limpieza es la de C6 y C8 (incluido su correo con su adjunto
  y su enlace); B y C siguen iguales. Con `retentionDays: 0`, ninguna se borra.
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C13 · la purga borra con la misma limpieza»
- **C14** · Dado la empresa con `retentionDays: 30` y `retentionMode: "anonimizar"`, y la operación A de C13 con
  `stageHistory` de dos etapas, un `assignee` y los mantenedores `categorias` y `clientes` elegidos · Cuando corre
  `purgeExpired` · Entonces A sigue y sus claves son exactamente `id`, `orgId`, `createdBy`, `name`, `templateId`,
  `status`, `params`, `selections`, `selectionSnapshots`, `files`, `fields`, `issues`, `outputs`, `comparisons`, `steps`,
  `progress`, `audit`, `createdAt`, `updatedAt`, `archivedAt`, `anonymizedAt` y, si los tenía, `startedAt`, `finishedAt`,
  `stage` y `stageHistory`: `id`, `orgId`, `templateId`, `status`, `progress`, las cuatro fechas y `stage` iguales a antes;
  `stageHistory` con las mismas etapas y fechas y `by: ""`; `name` = su identificador corto (8 últimos caracteres del `id`
  en mayúsculas); `selections` y `selectionSnapshots` solo con `categorias` (`{ categorias: { nombre: "Categoría Prueba" }
  }`); `files`, `issues`, `outputs`, `comparisons`, `steps` y `audit` vacíos, `fields` y `params` `{}`, `createdBy: ""`;
  `anonymizedAt` y `archivedAt` con fecha; sin `assignee`. `JSON.stringify` del trabajo no contiene «Cliente Prueba»,
  «11.111.111-1», «acta.txt» ni «editora@prueba.test». Los archivos y registros de C6 y C8 se borraron. Una segunda
  corrida deja el trabajo idéntico; `GET jobs?archived=1` lo lista y `GET jobs/<A>` responde 200.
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
  · **Respuesta:** issue.md §Respuestas RF-75 · P1
  · **Verifica:** `capa_estructura_sass/src/marco/bitacora-privacidad.test.tsx` › «C16 · lista de la bitácora»
- **C17** · Dado `BitacoraPrivacidad` · Cuando la persona escribe `2027-03-01` en «Desde», `2027-03-31` en «Hasta» y
  `descargado` en «Buscar», y pulsa «Filtrar» · Entonces `api.audit` se llama con `{ from: "2027-03-01", to:
  "2027-03-31", q: "descargado", page: 1, limit: 50 }`. Con `total: 120`, «Siguiente» pide `page: 2` con los mismos
  filtros y «Anterior» está deshabilitado en la página 1. Cada campo tiene su etiqueta visible.
  · **Respuesta:** issue.md §Respuestas RF-75 · P1
  · **Verifica:** `capa_estructura_sass/src/marco/bitacora-privacidad.test.tsx` › «C17 · filtros y páginas»
- **C18** · Dado `BitacoraPrivacidad` · Cuando `api.audit` responde `items: []` · Entonces se lee «No hay eventos con
  estos filtros.». Cuando rechaza con el error de red del SDK, se leen «No pudimos cargar la bitácora» y «No hay conexión
  con el servidor. Revisa tu conexión e inténtalo de nuevo.» con «Reintentar» (`ListaError` con `titulo`) y **no** se lee
  el texto de lista vacía.
  · **Respuesta:** issue.md §Respuestas RF-75 · P1
  · **Verifica:** `capa_estructura_sass/src/marco/bitacora-privacidad.test.tsx` › «C18 · vacía y error sin resumen falso»

**Del cambio — nicho jurídico**
- **C19** · Dado `lib/retencion.ts` · Cuando se leen las opciones y se pasan ajustes a opción · Entonces los modos son, en
  orden, `borrar` «Borrarlas después del plazo», `anonimizar` «Anonimizarlas después del plazo» e `indefinida`
  «Conservarlas indefinidamente», con la etiqueta «Qué hacer con las operaciones»; los plazos, con la etiqueta «Plazo»,
  son en orden 30 «30 días», 90 «90 días», 365 «12 meses» y 730 «24 meses». `{ retentionDays: 0 }` da `indefinida`;
  `{ retentionDays: 730 }` da `borrar` con 730; `{ retentionDays: 90, retentionMode: "anonimizar" }` da `anonimizar` con
  90. De opción a ajustes: `indefinida` da `{ retentionDays: 0, retentionMode: "borrar" }`, `borrar` con 730 da
  `{ retentionDays: 730, retentionMode: "borrar" }`, `anonimizar` con 365 da `{ retentionDays: 365, retentionMode:
  "anonimizar" }`. Las ayudas son, literales: `borrar` «Al vencer el plazo, contado desde la última modificación, se borra
  la operación con sus insumos, documentos, correos, enlaces y los archivos que la app guardó en tu carpeta.»,
  `anonimizar` «Al vencer el plazo se borra todo eso y se conservan solo fechas, mutuaria, proyecto y tiempos de cada
  etapa.» e `indefinida` «Las operaciones se conservan hasta que las borres.».
  · **Respuesta:** issue.md §Respuestas RF-75 · P1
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
  · **Respuesta:** issue.md §Respuestas RF-75 · P1
  · **Verifica:** `capausuario_nicho_juridico/lib/borrar-operacion.test.ts` (sus casos con el texto base nuevo) y
  `rg -n -g '!.fabrica' 'se mantienen' capausuario_nicho_juridico/lib/borrar-operacion.ts` → sin salida
- **C23** · Dado la política de privacidad (`lib/legal.ts`, sección «Cuánto tiempo los guardamos») y la portada del pack
  (`lib/pack.ts`, «Tú decides cuánto se guardan») · Cuando se leen · Entonces ninguna dice que las copias de la carpeta de
  entrega se mantienen, y las dos nombran la anonimización y que los archivos de la carpeta se borran con la operación
  (S11).
  · **Verifica:** `capausuario_nicho_juridico/lib/retencion.test.ts` › «C23 · los textos públicos cuentan lo que hace la
  retención» (lee el párrafo de `TEXTOS_LEGALES` y el `texto` de la portada: sin «se mantienen mientras exista la
  cuenta», con «anonimiz» y con «carpeta»), y
  `rg -n -g '!.fabrica' 'se mantienen mientras exista la cuenta' capausuario_nicho_juridico/lib` → sin salida
- **C24** · Dado `capabase_core/docs/PRIVACIDAD.md` · Cuando se lee · Entonces §4 describe la retención con sus tres modos
  y la limpieza de la carpeta interna, y §5 nombra el parámetro `q`, las líneas de acceso y que las vistas repetidas en
  10 minutos dejan una línea.
  · **Verifica:** `rg -n -g '!.fabrica' 'la retención de trabajos no la toca|pero no las copias que ya se' capabase_core/docs/PRIVACIDAD.md`
  → sin salida (hoy da las líneas 86 y 96); `rg -n -g '!.fabrica' 'anonimizar|documento descargado|q=|10 minutos' capabase_core/docs/PRIVACIDAD.md`
  → al menos una línea de cada una (hoy, ninguna)

**Del cambio — núcleo, agrupar vistas** (al final para no mover los números que citan RF-74 e INT-1)
- **C25** · Dado el reloj en 2027-03-01T10:00:00Z y la editora · Cuando ve `acta.txt` a las 10:00:00, 10:09:59 (por
  `…/text`), 10:10:00 y 10:15:00, y la descarga a las 10:01 y a las 10:02 · Entonces `org_audit` suma 2 líneas «documento
  visto» de la editora para `acta.txt` (con `at` 10:00:00 y 10:10:00) y 2 «documento descargado» (10:01 y 10:02). Si a las
  10:05 el lector ve `acta.txt` y la editora ve la salida `<sal>`, cada una suma su propia línea «documento visto». Dos
  `GET org/export` del admin seguidos dejan 2 líneas «datos exportados».
  · **Respuesta:** issue.md §Respuestas RF-75 · P2
  · **Verifica:** `capabase_core/test/registro-eliminacion.test.ts` › «C25 · las vistas repetidas en 10 minutos dejan una línea»

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** la baja y la purga borran archivos de la carpeta interna de entrega, registros de
  correos y enlaces, y la anonimización reescribe el registro de la operación: nada de eso se deshace. La baja sigue
  detrás del diálogo de confirmación que ya existe (ADR-010) y de rol editor y cuenta activa; la purga solo actúa sobre lo
  vencido según el plazo que el admin eligió. Al desplegar, las empresas existentes conservan su plazo guardado (90 días
  en dev; Respuesta P3) y su purga empieza a borrar también los archivos de la carpeta interna: dev no lleva datos reales
  (skill `stack-app`, «Lo propio de este proyecto»). Las pruebas usan `MemoryStore` y `LocalStorage` temporal; nunca la
  base ni el bucket de un ambiente. Sin orquestador ni correos.
- **Seguridad:** la bitácora sigue solo para admin (`requireRole(s, "admin")`, `capabase.ts:2255`); las líneas de acceso
  guardan el correo de la persona, el nombre del archivo y los ids, no el contenido; el 404 de lo ajeno no deja registro
  (C3). Las colecciones de `COLECCIONES_DE_TRABAJO` se abren con `paraEmpresa` (la prueba de aislamiento lo exige).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/**` y `capabase_core/src/api/**` (skill `reglas-proyecto`
  §Qué mira cada agente); además borra archivos (medio en `riesgo.mjs`). El carril queda `completo` (pantallas).
- **S1 · «Ver» y «descargar»:** ver = la respuesta va en línea (`inline`, como decide hoy `detectFileType`/`isInlineMime`),
  es el texto del insumo (`…/text`) o es la vista de bloques; descargar = va como adjunto (`download=1` o tipo solo
  descargable). Fuente: RF-75 y `handler.ts:604-643`.
- **S2 · Agrupar vistas (Respuesta P2):** «el mismo documento» = la misma operación y el mismo `docId` (id del insumo o de
  la salida, sin importar el formato); «dentro de 10 minutos» = menos de 600 000 ms desde la última línea «documento
  visto» registrada con esa persona, operación y documento. Una vista agrupada no cambia la línea que ya existe. Dos
  pedidos simultáneos pueden dejar dos líneas: se acepta (sin candado). Fuente: `issue.md:31`.
- **S3 · Dónde se registra:** en la bitácora de la empresa con `jobId`, no en `Job.audit`: `patchJob` cambia `updatedAt`
  y ver un documento renovaría el plazo de retención. Fuente: código medido.
- **S4 · Las líneas de acceso viven y mueren con su operación** (se borran en la baja y la anonimización): es la regla que
  ya rige la bitácora de un trabajo (`PRIVACIDAD.md` §4 «Bitácora de un trabajo: lo mismo que el trabajo»). Las demás
  líneas de la empresa (incluidas «lista exportada» y «datos exportados») no cambian (365 días).
- **S5 · «Sus archivos en la carpeta de la app»** = lo que la app escribió en la carpeta interna de entrega: las salidas
  (`deliveredTo`) y las copias de insumos subidos, que desde ahora guardan `folderCopy`. Lo subido antes se borra solo si
  en la carpeta actual de la operación hay un archivo con el mismo nombre y los mismos bytes. Cada carpeta que queda
  vacía se borra. Fuente: RF-75, RF-77 y `addFiles` (`capabase.ts:1359`).
- **S6 · Correos y enlaces asociados:** los correos viven en `correos_entrada` (por empresa, con `jobId` y el adjunto en
  `attachmentPath`; `01-spec-RF-69.md` §3 SÍ) y los enlaces en `enlaces_seguimiento` (por empresa, con `orgId` y
  `jobId`; `01-spec-RF-73.md` §3 SÍ), así que los dos entran a `COLECCIONES_DE_TRABAJO`; RF-73 lo deja aquí (§3 NO) y
  su S6 acepta que la limpieza común reemplace su borrado en `deleteJob` (el resultado que mide su C10 no cambia). Los
  correos `por_asociar` sin `jobId` no se tocan. Los `envios` de RF-70 viven en el cotejo (`comparisons`) y los plazos
  de RF-72 en `Job.plazos`: salen con el registro del trabajo. Si el bloque 3 o el 5 queda parcial, C8, C9 y C13 se
  informan como de ese bloque (mismo trato que `01-spec-INT-1.md` S5).
- **S7 · Retención:** tres modos sobre los ajustes que existen: `retentionDays` = plazo en días desde la última
  modificación (0 = indefinida, como hoy) y `retentionMode` = qué pasa al vencer. 24 meses = 730 días. Topes: entero de 0
  a 3650 (supuesto más simple, issue Notas). Fuente: RF-75, plan §4 «Retención».
- **S8 · Sin migración (Respuesta P3):** una empresa que ya tiene `retentionDays` guardado lo conserva; el plazo del pack
  rige para las empresas nuevas. Fuente: `issue.md:32`.
- **S9 · Anonimizar** conserva solo fechas, los mantenedores de `anonymizeKeeps` (con su título) y la historia de etapas
  (RF-67) sin personas; todo lo demás del registro (también lo que agreguen los bloques 1–5: `assignee`, `plazos`,
  cotejos con sus `envios`) sale. Queda archivada (sale de la lista y de Inicio, RF-62) y abre con lo que conserva. En
  modo «anonimizar» la purga salta lo ya anonimizado; si el admin cambia luego a «borrar», lo anonimizado vencido se
  borra. Fuente: RF-75 «conserva solo fechas, mutuaria, proyecto y tiempos».
- **S10 · Filtros de la bitácora:** Desde, Hasta (los de hoy) y un texto libre `q`. 50 por página. Fuente: RF-75 «con
  filtros» (no dice cuáles); supuesto más simple; textos aceptados en la Respuesta P1.
- **S11 · Textos públicos:** la skill `reglas-proyecto` §Mensajes exige que la política y la portada solo prometan lo que
  el código hace; con esta RF dejan de ser ciertas sus frases sobre la carpeta de entrega (`legal.ts:90`, `pack.ts:482`).
  Supuesto más simple, armado con los textos ya aceptados (Respuesta P1): en `legal.ts:90`, «Las operaciones, con sus
  documentos, se conservan el plazo que elige el administrador de tu estudio; al vencer, se borran con los archivos que la
  app guardó en tu carpeta o, si así lo elige, se anonimizan y se conservan solo fechas, mutuaria, proyecto y tiempos de
  cada etapa.»; en `pack.ts:482`, «El administrador elige por cuánto tiempo se conservan las operaciones; al vencer el
  plazo se borran con los archivos que la app guardó en tu carpeta, o se anonimizan.». C23 mide el contenido, no la frase
  exacta. Ver P1.
- **Choque reportado:** el issue pide no dejar preguntas de producto (`issue.md:16`) y la skill `reglas-proyecto`
  §Mensajes prohíbe inventar textos; gana la skill: los dos textos públicos de S11 van como P1 (Bloquea: no). La
  Respuesta RF-75 · P1 aceptó la lista de textos de la fase specs (`tanda.md`, «Preguntas»), que no traía estos dos.

## 7. Preguntas abiertas
- P1 · ¿Aceptas los dos textos públicos de S11 (política de privacidad y portada), que reemplazan las frases que dicen que
  la carpeta de entrega se mantiene? · **Bloquea:** no (C23 mide el contenido, no la frase) · **Se resuelve con:** skill
  `reglas-proyecto` §Mensajes («un texto público o legal solo promete lo que el código hace hoy»); Spec §1.14 RF-75.

## 8. Fuera de la Spec
- Borrar en la baja las líneas de acceso de la bitácora (S4): la Spec no lo dice; se toma la regla vigente del núcleo.
- Otros filtros de la bitácora (por persona o por tipo de acción en listas desplegables).
- Avisar antes de que una operación se borre o anonimice por retención: RF-75 no lo pide.
