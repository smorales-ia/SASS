# Spec · tarea 66 · RF-74 · Reportes (tanda cierre 4, bloque 6)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 (tanda, bloque 6 «reportes, registro y eliminación»)

## 1. Objetivo
Desde la lista de operaciones del nicho jurídico, quien edita descarga un Excel con lo filtrado (identificador, comprador,
mutuaria, proyecto, etapas y fechas), protegido contra fórmulas. Una vista mensual muestra las operaciones por mutuaria y
etapa, el tiempo por etapa y los datos corregidos por campo. El día 1 de cada mes los admins reciben un resumen por correo.
El mecanismo vive en el núcleo sin términos del rubro; las columnas, el agrupador y la ruta de la vista, en el pack.

## 2. Contexto (fuentes)
- Spec §1.14 · **RF-74** (fila completa: exportar a Excel lo filtrado desde la lista con sus 6 datos, protegido contra
  fórmulas; vista mensual por mutuaria y etapa, tiempo por etapa y datos corregidos por campo; resumen por correo el día 1
  a los admins que lo tengan activo). Sin ⚠ en el mapa (`docs/brain/spec-mapa.md`, fila RF-74).
- Spec §1.14 · RF-67 (etapa, historia de etapas y tiempo en cada etapa: los construye el bloque 1 de esta tanda,
  `.fabrica/tareas/66/01-spec-RF-67.md`; su §3 NO deja aquí «tiempo por etapa en la vista mensual o en el Excel →
  #66 RF-74»).
- Spec §1.14 · RF-72 (su §3 NO deja aquí «el resumen mensual del día 1 y la exportación (RF-74, bloque 6)»,
  `.fabrica/tareas/66/01-spec-RF-72.md`; agrega antes la tarea `vencimientos` y el evento `vencimiento_proximo`).
- Spec §1.13 · RF-62 (filtros de la lista, `lib/lista-operaciones.ts`; lo archivado sale de la lista por omisión y sigue
  contando en el cupo, `capabase_core/src/types.ts:613`) · RN-12 (solo muestras ficticias).
- Spec §1.7 · RF-25 (clave de idempotencia de un aviso), RF-27 (solo seguridad y cobro no se apagan; sin la clave la
  persona lo recibe, `types.ts:724`), RF-28 (tareas con candado en `tareas_corridas`), RF-29 / RF-30 (catálogo y texto
  fijo de cada evento).
- ADR-045 (núcleo y pantallas comunes sin términos del rubro) · ADR-002 (el núcleo hace el trabajo, el nicho aporta
  `lib/pack.ts`) · ADR-010 (lo que falta no se inventa).
- RO-118 (`docs/brain/reglas/capa-servidor.md`: fila en `RUTAS`, rol antes de buscar; «las GET que entregan todo
  (exportar, bitácora) exigen rol»; la sesión de soporte es lector) · RO-110 (las dos rutas son GET sin cuerpo).
- Skill `reglas-proyecto` §Mensajes y §Regla D · skill `stack-app` §Innegociables y §Móvil (a 375 px las tablas pasan a
  tarjetas apiladas).
- Issue #66, Notas: «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec», «Lo genérico va
  en el núcleo sin términos del rubro (ADR-045)», «Pantallas con los componentes existentes, a 375 px sin desborde».
- Código medido (FA-48): no existe exportación de la lista ni vista mensual ni resumen (Grep `Exportar a Excel|/reportes|
  resumen_mensual|jobs/export|reports/monthly` fuera de `docs/` y `.fabrica/`: sin coincidencias). `exceljs` ya es
  dependencia del núcleo (`capabase_core/package.json:23`, `serverExternalPackages` del README). Toda respuesta con
  archivo pasa por `conArchivo` (`capabase_core/src/api/handler.ts:224`). `listJobs` filtra y pagina en
  `capabase_core/src/engine/capabase.ts:1073`. Una corrección queda en `FieldState.history` con `from` y `to`
  (`reviewFields`, `capabase.ts:1834`). La bitácora de la empresa ya registra exportaciones (`types.ts:562`,
  «datos exportados» en `capabase.ts:2285`). El motor de tareas es interno (`capabase_core/src/tareas/tareas.ts`).
  `createJob` recorta el nombre y fija `createdAt` (`capabase.ts:1205`).

## 3. Alcance
**SÍ**
- Núcleo: el pack puede declarar `reports` (`groupBy`: id del mantenedor por el que se agrupa; `path`: ruta de la vista
  mensual en la app; `columns`: lista ordenada de `{ header, value(JobSummary) }`). No sale en `PackInfo`. Sin esa
  declaración nada de RF-74 aparece (el nicho genérico queda igual).
- Núcleo: `GET jobs/export` acepta los mismos parámetros de filtro que `GET jobs` (sin paginar) y entrega un `.xlsx` con
  las columnas del pack, «Etapa», «Creada» y una columna por etapa del pack con la fecha en que la operación entró por
  primera vez a ella. Rol editor o admin; funciona también con la cuenta suspendida (solo lectura). Cada exportación deja
  una línea en la bitácora de la empresa.
- Núcleo: protección contra fórmulas en toda celda de texto del Excel (también los encabezados): ninguna celda es fórmula
  y un texto que empieza con `=`, `+`, `-`, `@`, tabulación o retorno de carro se escribe con un apóstrofo delante.
- Núcleo: `GET reports/monthly?month=AAAA-MM` entrega, de las operaciones creadas ese mes (America/Santiago, archivadas
  incluidas): el conteo por grupo y etapa, el tiempo promedio por etapa y los datos corregidos por campo.
- Núcleo: tarea diaria `resumen_mensual` (después de `vencimientos`) que, solo el día 1 de Santiago, emite el evento
  `resumen_mensual` (a los admins, solo correo, apagable) del mes anterior a cada empresa que creó al menos una operación
  ese mes.
- SDK: `api.exportJobs(q)` (Blob) y `api.monthlyReport(month?)`.
- Rótulo de `resumen_mensual` en las preferencias de avisos (`etiquetas-avisos.ts`).
- Nicho jurídico: `reports` en `lib/pack.ts` (agrupa por `mutuarias`, vista en `/reportes`, columnas «Identificador»,
  «Comprador», «Mutuaria» y «Proyecto» con los mismos valores que la lista, `filaOperacion`).
- Nicho jurídico: botón «Exportar a Excel» en Operaciones (editor y admin, con Regla D) que descarga lo filtrado; página
  `/reportes` con la vista mensual y su selector de mes; entrada «Reportes» en el menú lateral.

**NO**
- La etapa, la historia de etapas, el responsable y el filtro `stage` de `GET jobs`: son de RF-67 (→ #66 RF-67, bloque 1 ·
  Spec §1.14); aquí solo se leen (S10).
- Registrar en la bitácora ver y descargar documentos, la vista de Privacidad con filtros, borrar archivos, correos y
  enlaces al eliminar y la retención: son RF-75, el otro requisito de este mismo bloque 6 (tabla de bloques de
  `00-recepcion.md`; su spec se escribe en esta misma fase). Aquí solo la línea de bitácora de la exportación a Excel.
- Mover al núcleo el cálculo de «tiempo en cada etapa» de una operación que RF-67 deja en `lib/etapas.ts` del nicho, o
  cambiarlo: la vista mensual hace su propio promedio con la misma regla (S6).
- Tiempo por etapa o datos corregidos dentro del Excel (RF-74 nombra para el Excel solo identificador, comprador,
  mutuaria, proyecto, etapas y fechas).
- Exportar a CSV u otro formato, gráficos, una dependencia nueva, tocar el nicho genérico o `capa_estructura_sass/` más
  allá del rótulo de avisos, cambiar `GET jobs`, `GET stats` o las tarjetas de Inicio.
- Recuperar un día 1 perdido (S8) · un resumen con el detalle por etapa dentro del correo (S8).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `ReportColumn`, `Pack.reports`, `MonthlyReport` (forma de §5) |
| `capabase_core/src/reportes/exportar.ts` | crear | arma el `.xlsx` con `exceljs` y la protección contra fórmulas |
| `capabase_core/src/reportes/mensual.ts` | crear | funciones puras de la vista mensual: operaciones del mes, conteo por grupo y etapa, tiempo por etapa, datos corregidos |
| `capabase_core/src/tareas/resumen-mensual.ts` | crear | cuerpo de la tarea `resumen_mensual` |
| `capabase_core/src/tareas/tareas.ts` | modificar | `resumen_mensual` (diaria) al final de `TAREAS` y en `NombreTarea` |
| `capabase_core/src/engine/capabase.ts` | modificar | `exportJobs` y `monthlyReport` (rol, filtro compartido con `listJobs` sin paginar, bitácora) y el cuerpo de la tarea |
| `capabase_core/src/api/handler.ts` | modificar | `GET jobs/export` (por `conArchivo`) y `GET reports/monthly` |
| `capabase_core/src/api/rutas.ts` | modificar | sus 2 filas con sesión |
| `capabase_core/src/client.ts` | modificar | `api.exportJobs`, `api.monthlyReport`; exportar `MonthlyReport` |
| `capabase_core/src/avisos/textos.ts` | modificar | texto de `resumen_mensual` |
| `capabase_core/src/avisos/catalogo.ts` | modificar | entrada `resumen_mensual` |
| `capabase_core/test/reportes.test.ts` | crear | C1–C10 |
| `capabase_core/test/tareas-resumen-mensual.test.ts` | crear | C11–C13 |
| `capabase_core/test/client-reportes.test.ts` | crear | C15 |
| `capabase_core/test/tareas.test.ts` | modificar | la lista de tareas suma `resumen_mensual` |
| `capabase_core/test/tareas-hora.test.ts` | modificar | la lista de nombres suma `resumen_mensual` |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | el catálogo suma un evento (C14) |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | catálogo y apagables suman uno (C14) |
| `capabase_core/test/aislamiento.test.ts` | modificar | las 2 rutas en `CON_SESION` (C16) |
| `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` | modificar | rótulo de `resumen_mensual` |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `reports` con `groupBy`, `path` y las 4 columnas |
| `capausuario_nicho_juridico/lib/reportes.ts` | crear | funciones puras: consulta de la exportación, mes inicial, filas de la vista mensual, textos de Regla D |
| `capausuario_nicho_juridico/lib/reportes.test.ts` | crear | C18–C22 |
| `capausuario_nicho_juridico/app/(app)/operaciones/page.tsx` | modificar | botón «Exportar a Excel» |
| `capausuario_nicho_juridico/app/(app)/reportes/page.tsx` | crear | vista mensual |
| `capausuario_nicho_juridico/components/app/app-sidebar.tsx` | modificar | entrada «Reportes» en `WORK_LINKS` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/66/` · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Forma fijada por esta spec** (el probador escribe contra ella; nombres de código en inglés):
```ts
interface ReportColumn { header: string; value: (j: JobSummary) => string }
// Pack.reports?: { groupBy: string; path: string; columns: ReportColumn[] }   (no sale en PackInfo)
interface MonthlyReport {
  month: string;                                   // "AAAA-MM"
  total: number;
  byGroup: { group: string | null; total: number; counts: Record<string, number> }[]; // counts: toda etapa del pack, también en 0
  stageTimes: { stage: string; averageDays: number | null; jobs: number }[];         // en el orden de pack.stages
  corrections: { field: string; label: string; jobs: number }[];
}
// GET jobs/export?<los parámetros de GET jobs, sin page ni pageSize>  ·  GET reports/monthly?month=AAAA-MM
// api.exportJobs(q: Omit<JobListQuery, "page" | "pageSize">): Promise<Blob>  ·  api.monthlyReport(month?: string): Promise<MonthlyReport>
```

**Pack de prueba del núcleo** (`capabase_core/test/reportes.test.ts` y `tareas-resumen-mensual.test.ts`):
`branding.jobNoun` `{ singular: "caso", plural: "casos" }`; mantenedor `grupos` (`titleField: "nombre"`); campos `a`
«Campo A» y `b` «Campo B»; etapas (forma de RF-67) `uno` «Uno», `dos` «Dos», `tres` «Tres»; `reports: { groupBy: "grupos",
path: "/reportes", columns: [{ header: "Código", value: (j) => j.code }, { header: "Nombre", value: (j) => j.name },
{ header: "Grupo", value: (j) => j.selectionTitles.grupos ?? "" }] }`. Empresa «Empresa Prueba» con admin
`admin@example.com`, editor `editor@example.com` y lector `lector@example.com`; otra empresa con su admin
`otra@example.com`. `MemoryStore`, correo simulado, reloj fijado con `vi.setSystemTime`; datos inventados (RN-12). Los casos
con `createdAt`, `stageHistory`, `history` o nombre fijados se guardan directo en el almacén (como C10 de RF-67), porque
`createJob` recorta el nombre y fija la fecha. Para leer el Excel, la prueba lo carga con `exceljs`.

**Del cambio — núcleo**
- **C1** · Dado reloj en `2027-03-01T15:00:00Z`, dos casos activos «Caso Uno» (grupo «Grupo A», `stageHistory`
  `[{ uno, 2027-02-01T12:00Z }, { dos, 2027-02-03T12:00Z }]`) y «Caso Dos» (sin grupo, sin `stageHistory`, `stage`
  calculado `uno`) y un tercero archivado · Cuando el editor llama `GET jobs/export` sin parámetros · Entonces responde 200
  con `Content-Type` `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `Content-Disposition` que
  empieza con `attachment` y trae `casos-2027-03-01.xlsx`, `Cache-Control` `private, no-store` y
  `X-Content-Type-Options: nosniff`; el libro tiene una hoja «Casos» cuya fila 1 es `Código, Nombre, Grupo, Etapa, Creada,
  Uno, Dos, Tres` y siguen 2 filas, en el mismo orden que `GET jobs`; la de «Caso Uno» trae «Grupo A», «Dos», su
  `createdAt` como `AAAA-MM-DD` de Santiago, `2027-02-01` en «Uno», `2027-02-03` en «Dos» y «Tres» vacía; la de «Caso
  Dos», «Grupo» vacía, «Uno» en «Etapa» y las tres columnas de etapa vacías.
  · **Verifica:** `capabase_core/test/reportes.test.ts` › «C1 · el Excel trae las columnas del pack, la etapa y sus fechas»
- **C2** · Dado 25 casos activos del grupo «Grupo A» en la etapa `dos`, 3 del grupo «Grupo B» y 2 archivados de «Grupo A»
  en `dos` · Cuando el editor llama `GET jobs/export?sel.grupos=<id de Grupo A>&stage=dos` y, aparte, `…&archived=1` ·
  Entonces el primero trae 25 filas de datos (más que una página de `GET jobs`) con los mismos ids, en el mismo orden, que
  recorrer todas las páginas de `GET jobs` con esos parámetros; el segundo trae solo los 2 archivados.
  · **Verifica:** `capabase_core/test/reportes.test.ts` › «C2 · exporta lo filtrado, sin paginar»
- **C3** · Dado casos guardados directo en el almacén con nombre `=HYPERLINK("https://ejemplo.test","x")`, `-1+2`, `+12`,
  `@SUMA(A1)`, `\tTab`, `\rRetorno` y `Caso normal`, y un grupo de título `=1+1` · Cuando el editor exporta · Entonces cada
  una de esas celdas se lee como texto con un `'` delante (`'=HYPERLINK("https://ejemplo.test","x")`, `'-1+2`, `'+12`,
  `'@SUMA(A1)`, `'\tTab`, `'\rRetorno`, `'=1+1`), «Caso normal» queda igual y ninguna celda del libro tiene fórmula
  (`cell.formula` es `undefined` y `cell.type` es `ExcelJS.ValueType.String` o `ExcelJS.ValueType.Null`).
  · **Verifica:** `capabase_core/test/reportes.test.ts` › «C3 · protegido contra fórmulas»
- **C4** · Dado la empresa de C1 · Cuando el editor exporta 2 filas · Entonces `GET audit` del admin trae una entrada
  `{ source: "organizacion", by: "editor@example.com", action: "reporte exportado", detail: "2 filas" }` (P1); con 1 fila,
  `detail` es «1 fila».
  · **Verifica:** `capabase_core/test/reportes.test.ts` › «C4 · la exportación queda en la bitácora»
- **C5** · Dado casos en la empresa del editor y en la otra · Cuando llaman `GET jobs/export` (a) el lector, (b) una sesión
  de soporte, (c) el admin de la otra empresa, (d) sin sesión, (e) el editor con la empresa `suspendida` · Entonces (a) y
  (b) responden 403 «Tu rol no permite esta acción» y la bitácora no suma la línea de C4; (c) responde 200 con solo las
  filas de su empresa; (d) responde 401; (e) responde 200 con el Excel (la cuenta suspendida puede exportar sus datos).
  · **Verifica:** `capabase_core/test/reportes.test.ts` › «C5 · rol, empresa ajena, sin sesión y cuenta suspendida»
- **C6** · Dado un pack sin `reports` · Cuando el editor llama `GET jobs/export` y el lector `GET reports/monthly` ·
  Entonces los dos responden 404 «Ruta no encontrada» y la bitácora no suma nada.
  · **Verifica:** `capabase_core/test/reportes.test.ts` › «C6 · sin reports en el pack no hay reportes»
- **C7** · Dado, en la empresa, casos creados (Santiago) el `2027-02-03` («Grupo A», etapa `uno`), el `2027-02-10`
  («Grupo A», `dos`), el `2027-02-20` («Grupo A», `dos`, archivado), el `2027-03-01T02:30:00Z` (= 28 de febrero 23:30 de
  Santiago, «Grupo B», `tres`), el `2027-02-05` (sin grupo, `uno`), el `2027-01-31` y el `2027-03-01T12:00:00Z`, y uno de
  febrero en la otra empresa · Cuando el lector llama `GET reports/monthly?month=2027-02` · Entonces responde 200 con
  `month: "2027-02"`, `total: 5` y `byGroup` igual a `[{ group: "Grupo A", total: 3, counts: { uno: 1, dos: 2, tres: 0 } },
  { group: "Grupo B", total: 1, counts: { uno: 0, dos: 0, tres: 1 } }, { group: null, total: 1, counts: { uno: 1, dos: 0,
  tres: 0 } }]` (por `total` de mayor a menor, luego por nombre, y el grupo `null` al final).
  · **Verifica:** `capabase_core/test/reportes.test.ts` › «C7 · operaciones del mes por grupo y etapa»
- **C8** · Dado reloj en `2027-03-15T12:00:00Z` y dos casos de febrero con `stageHistory` A `[{ uno, 2027-02-01T00:00Z },
  { dos, 2027-02-03T12:00Z }, { tres, 2027-02-04T12:00Z }]` y B `[{ uno, 2027-02-02T00:00Z }, { dos, 2027-02-03T00:00Z },
  { tres, 2027-02-04T00:00Z }]`, y un tercero de febrero sin `stageHistory` · Cuando se pide el reporte de `2027-02` ·
  Entonces `stageTimes` es `[{ stage: "uno", averageDays: 1.8, jobs: 2 }, { stage: "dos", averageDays: 1, jobs: 2 },
  { stage: "tres", averageDays: 39.3, jobs: 2 }]` (la etapa actual cuenta hasta ahora; promedio redondeado a un decimal,
  la mitad hacia arriba); con un mes sin historias, cada etapa trae `averageDays: null, jobs: 0`.
  · **Verifica:** `capabase_core/test/reportes.test.ts` › «C8 · tiempo promedio por etapa»
- **C9** · Dado casos de febrero X (campo `a` con `history` `[{ from: "1", to: "2" }]` y `b` con `[{ from: null, to: "x" }]`),
  Y (`a` con `[{ from: "3", to: "4" }, { from: "4", to: "5" }]`) y uno de enero Z (`b` con `[{ from: "p", to: "q" }]`) ·
  Cuando se pide el reporte de `2027-02` · Entonces `corrections` es `[{ field: "a", label: "Campo A", jobs: 2 }]`: `b` no
  entra (completar un dato vacío no es corregirlo y Z es de otro mes) y cada caso cuenta una vez por campo. El orden es
  `jobs` de mayor a menor y luego `label`.
  · **Verifica:** `capabase_core/test/reportes.test.ts` › «C9 · datos corregidos por campo»
- **C10** · Dado reloj en `2027-03-15T12:00:00Z` · Cuando el lector llama `GET reports/monthly` sin `month`, con
  `month=2027-13`, `month=27-02` y `month=abc` · Entonces el primero responde 200 con `month: "2027-03"` y los otros tres,
  400 `{ error: "Mes no válido" }` (P1); una sesión de soporte recibe 200; sin sesión, 401.
  · **Verifica:** `capabase_core/test/reportes.test.ts` › «C10 · mes por omisión, mes no válido y acceso»
- **C11** · Dado el motor con su lista de tareas · Cuando se lee `TAREAS` y se llama `POST plataforma/tareas` con el
  Bearer del secreto con el reloj en `2027-03-01` · Entonces el último elemento de `TAREAS` es
  `{ nombre: "resumen_mensual", frecuencia: "diaria" }`, el resumen trae su entrada `corrida` y `tareas_corridas` tiene el
  id `resumen_mensual:2027-03-01`; una segunda llamada ese día la deja `saltada`.
  · **Verifica:** `capabase_core/test/tareas-resumen-mensual.test.ts` › «C11 · resumen_mensual es una tarea diaria con candado»
- **C12** · Dado «Empresa Prueba» con el admin `admin@example.com`, un segundo admin con `resumen_mensual: false` en sus
  preferencias y el editor; 3 casos creados en febrero de 2027 (uno archivado) y 1 en marzo; `CAPABASE_APP_URL` =
  `https://app.ejemplo.test` · Cuando corre el cuerpo de la tarea con `ahora` = `2027-03-01T15:00:00Z` · Entonces la
  colección `avisos` suma 1 registro `resumen_mensual`, canal `correo`, para `admin@example.com`, con asunto «Tu resumen
  mensual» y cuerpo «Este es el resumen de febrero de 2027 de Empresa Prueba. Total de casos del mes: 3. Revisa el detalle
  en https://app.ejemplo.test/reportes?mes=2027-02.» (P1); el correo simulado se llama 1 vez; el segundo admin y el editor
  no tienen registro. Correr el cuerpo otra vez con el mismo `ahora` no suma registros (clave de RF-25 con período
  `2027-02`).
  · **Verifica:** `capabase_core/test/tareas-resumen-mensual.test.ts` › «C12 · el día 1 avisa el mes anterior a los admins»
- **C13** · Dado la empresa de C12 y otra empresa sin casos en febrero · Cuando corre el cuerpo con `ahora` =
  `2027-03-02T15:00:00Z`, y aparte con `2027-03-01T15:00:00Z` · Entonces el día 2 no se crea ningún aviso; el día 1 la
  empresa sin casos en febrero no recibe aviso; con un pack sin `reports`, el cuerpo no crea avisos y la entrada de la
  tarea en el resumen queda `corrida`.
  · **Verifica:** `capabase_core/test/tareas-resumen-mensual.test.ts` › «C13 · otro día, empresa sin casos y pack sin reports»
- **C14** · Dado el catálogo · Cuando se lee `catalogoAvisos.resumen_mensual` y `GET notifications/preferences` de un admin
  · Entonces la entrada es `{ destinatarios: "admins", canales: ["correo"], apagable: true }` con el asunto y el cuerpo de
  C12; el catálogo tiene un evento más que antes del bloque (25 con `vencimiento_proximo` de RF-72); las preferencias
  listan `resumen_mensual` con `bloqueado: false`; `rotuloAviso("resumen_mensual", …)` da «Tu resumen mensual».
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` y `capabase_core/test/avisos-preferencias.test.ts` con sus
  conteos al día; y Grep `resumen_mensual` en `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts`
  (1 coincidencia o más).
- **C15** · Dado `fetch` simulado · Cuando se llaman `api.exportJobs({ q: "ana", stage: "dos", selections: { grupos: "g1" },
  archived: true })` y `api.monthlyReport("2027-02")` · Entonces la primera llamada va a
  `/api/jobs/export?q=ana&stage=dos&sel.grupos=g1&archived=1` con `GET`, sin `page` ni `pageSize`, y devuelve un `Blob`;
  la segunda va a `/api/reports/monthly?month=2027-02`; `api.monthlyReport()` va a `/api/reports/monthly` sin parámetro;
  con un 403 del servidor, `api.exportJobs` rechaza con un `ApiError` de status 403 y el mensaje del servidor.
  · **Verifica:** `capabase_core/test/client-reportes.test.ts` › «C15 · SDK de reportes»
- **C16** · Dado `RUTAS` · Cuando corre la prueba de aislamiento · Entonces `GET jobs/export` y `GET reports/monthly` tienen
  fila con `sesion: true`.
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera de la lista»
- **C17** · Dado el código del núcleo agregado · Cuando se busca un término del rubro · Entonces Grep
  `conservador|subsidio|personer|escritura|mutuaria|comprador|visto bueno` (sin distinguir mayúsculas) en
  `capabase_core/src/reportes/` y en `capabase_core/src/tareas/resumen-mensual.ts` no da coincidencias (ADR-045).
  · **Verifica:** el Grep indicado; salida esperada: sin coincidencias.

**Del cambio — nicho jurídico** (funciones puras y pack; datos inventados, «Ana Prueba»)
- **C18** · Dado el pack del nicho · Cuando se lee `pack.reports` · Entonces `groupBy` es `mutuarias`, `path` es
  `/reportes` y los `header` de `columns` son, en orden, «Identificador», «Comprador», «Mutuaria» y «Proyecto»; con un
  `JobSummary` de comprador «Ana Prueba», segundo comprador confirmado «Luis Prueba» y sin mutuaria ni proyecto, los
  `value` dan su `code`, «Ana Prueba y Luis Prueba», «Sin dato» y «Sin dato» (lo mismo que `filaOperacion`).
  · **Verifica:** `capausuario_nicho_juridico/lib/reportes.test.ts` › «C18 · columnas del Excel en el pack»
- **C19** · Dados los filtros de la lista con `q: "ana"`, `mutuaria: "m1"`, `ver: "archivadas"` y `page: 3` · Cuando se
  llama `consultaExportacion` · Entonces devuelve lo mismo que `consultaOperaciones` con esos filtros pero sin `page` ni
  `pageSize`; con todos los filtros en «todos»/«todas», un objeto sin claves de filtro.
  · **Verifica:** `capausuario_nicho_juridico/lib/reportes.test.ts` › «C19 · la exportación usa los filtros de la lista»
- **C20** · Dado `?mes=2027-02` (y en otros casos `?mes=2027-13`, `?mes=` y sin `mes`) con «ahora» `2027-03-15T12:00:00Z`
  · Cuando se llama `mesInicial` · Entonces da `2027-02` en el primero y `2027-03` (mes de Santiago de «ahora») en los
  demás.
  · **Verifica:** `capausuario_nicho_juridico/lib/reportes.test.ts` › «C20 · mes inicial de la vista»
- **C21** · Dado el `MonthlyReport` de C7 a C9 con las etapas del pack de prueba · Cuando se llama `vistaMensual` ·
  Entonces los grupos salen con nombre «Grupo A», «Grupo B» y «Sin dato» y, en cada uno, las etapas con su rótulo y su
  cantidad; los tiempos dan «Uno: 1,8 días», «Dos: 1 día» y «Tres: 39,3 días» y una etapa con `averageDays: null` da
  «Sin dato»; los corregidos dan «Campo A» con `2`; con `total: 0`, `vacia` es `true`.
  · **Verifica:** `capausuario_nicho_juridico/lib/reportes.test.ts` › «C21 · filas de la vista mensual»
- **C22** · Dado el botón de exportar · Cuando se piden sus textos · Entonces la etiqueta es «Exportar a Excel» y el texto
  en vuelo «Exportando…» (con U+2026).
  · **Verifica:** `capausuario_nicho_juridico/lib/reportes.test.ts` › «C22 · textos de Regla D del botón»

**Del cambio — pantallas** (el nicho no tiene pruebas de componentes `*.test.tsx`: se verifican con Grep sobre el archivo
y con las fotos del robot de capturas del PR, DF-038; la lógica está probada en C18–C22). Hoy cada patrón da 0
(medido con Grep el 24-dic-2026; `reportes/page.tsx` aún no existe).
- **C23** · Dado un editor o admin en Operaciones · Cuando pulsa «Exportar a Excel» · Entonces, mientras
  `api.exportJobs(consultaExportacion(filtros))` está en vuelo, el botón queda deshabilitado con «Exportando…»; al
  responder se descarga el archivo; con error, el botón vuelve a habilitarse y junto a él aparece el mensaje de
  `errorMessage` de `lib/format.ts`. Un lector no ve el botón.
  · **Verifica:** Grep en `capausuario_nicho_juridico/app/(app)/operaciones/page.tsx`: `exportJobs` ≥ 1 ·
  `consultaExportacion` ≥ 1 · `Exportar a Excel|textoExportar|etiquetaExportar` ≥ 1 · `Exportando|enCursoExportar` ≥ 1
- **C24** · Dado cualquier rol en `/reportes` · Cuando carga la vista · Entonces ve el campo «Mes» (`<Label>` asociado a un
  `input` de tipo `month`) y las secciones «Operaciones por mutuaria y etapa», «Tiempo por etapa» y «Datos corregidos por
  campo»; con un mes sin operaciones, «No hay operaciones creadas en este mes.»; si `api.monthlyReport` falla, el
  `ErrorState` «No pudimos cargar el reporte» y ningún conteo ni el texto de mes vacío; a 375 px los grupos son tarjetas
  apiladas (`md:hidden`).
  · **Verifica:** Grep en `capausuario_nicho_juridico/app/(app)/reportes/page.tsx`: `monthlyReport` ≥ 1 ·
  `type="month"` ≥ 1 · `<Label` ≥ 1 · `Operaciones por mutuaria y etapa` = 1 · `Tiempo por etapa` ≥ 1 ·
  `Datos corregidos por campo` = 1 · `No hay operaciones creadas en este mes.` = 1 · `No pudimos cargar el reporte` = 1 ·
  `md:hidden` ≥ 1 · `vistaMensual` ≥ 1 · `mesInicial` ≥ 1
- **C25** · Dado cualquier rol en la app · Cuando abre el menú lateral · Entonces ve «Reportes», que lleva a `/reportes`.
  · **Verifica:** Grep `href: "/reportes", label: "Reportes"` en `capausuario_nicho_juridico/components/app/app-sidebar.tsx`
  (1 coincidencia).
- **C26** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/core test`, `pnpm --filter
  capausuario_nicho_juridico test` y `pnpm --filter @capabase/estructura test` · Entonces las tres suites terminan en verde
  (incluidas las de tareas, avisos y `lib/lista-operaciones.test.ts`).
  · **Verifica:** los tres comandos; salida sin `failed`.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** `capabase_core/src/engine/capabase.ts` (`capabase_core/src/engine/**`) y
  `capabase_core/src/api/**` son riesgo alto (skill `reglas-proyecto` §Qué mira cada agente): nunca auto-merge. El carril
  es `completo` (pantallas). Nada lo baja.
- **Riesgo · datos:** escribe una línea en la bitácora de la empresa por exportación, registros en `avisos` y el candado
  en `tareas_corridas`. Con el proveedor de correo real (dev y producción) la tarea envía correos de verdad el día 1: es
  la escritura irreversible. Las pruebas usan el correo simulado y `MemoryStore`, nunca la base de un ambiente. Sin
  orquestador. Ninguna escritura en `jobs`.
- **Riesgo · seguridad:** el Excel saca de la app nombres de compradores de la empresa: rol editor o admin antes de leer
  (RO-118), solo la empresa de la sesión, respuesta por `conArchivo` con `nosniff`, `private, no-store` y la protección
  contra fórmulas. `GET reports/monthly` entrega solo conteos, promedios y títulos de mantenedores de la empresa.
- **S1** · Exportar exige rol editor o admin; el lector y la sesión de soporte reciben 403. Fuente: RO-118 («las GET que
  entregan todo (exportar, bitácora) exigen rol»; la sesión de soporte es lector) · issue Notas («supuesto más simple»).
  Ver P2.
- **S2** · La exportación funciona con la cuenta suspendida o la prueba terminada. Fuente: textos de `prueba_terminada` y
  `cuenta_suspendida` («puedes ver y exportar tus datos», `capabase_core/src/avisos/textos.ts:61` y `:73`).
- **S3** · «Etapas y fechas» del Excel = «Etapa» (rótulo de la etapa actual de RF-67), «Creada» (día de creación) y una
  columna por etapa del pack con el día en que la operación entró por primera vez a ella; vacía si nunca entró o si es
  anterior a RF-67. Fechas como texto `AAAA-MM-DD` del día de America/Santiago. Sin tope de filas (el plan mayor crea 400
  operaciones al mes, RF-56). Fuente: RF-74 y issue Notas.
- **S4** · Protección contra fórmulas: los seis caracteres iniciales de C3 llevan un apóstrofo delante y ninguna celda se
  escribe como fórmula. Fuente: RF-74 «protegido contra fórmulas» (no da la regla) · supuesto más simple.
- **S5** · Vista mensual = operaciones creadas en ese mes de Santiago, archivadas incluidas (archivar no la saca del cupo,
  `types.ts:613`, y un mes pasado no pierde lo que se archivó después); las borradas ya no existen. La etapa de cada una es
  la actual. Fuente: RF-74 · RF-62 · supuesto más simple.
- **S6** · Tiempo por etapa = la regla de RF-67 S6 (suma de las veces en esa etapa; la etapa actual cuenta hasta ahora),
  promediada entre las operaciones del mes que estuvieron en ella, en días con un decimal. Fuente:
  `.fabrica/tareas/66/01-spec-RF-67.md` S6 · supuesto más simple.
- **S7** · Un dato está «corregido» en una operación si su `history` tiene al menos un cambio con `from` distinto de
  `null` (una persona cambió un valor que ya había); completar un dato vacío no cuenta. Cada operación cuenta una vez por
  campo; el rótulo es el `label` del campo en el pack (o su clave si ya no está). Fuente: `reviewFields`
  (`capabase.ts:1834`) · RF-74.
- **S8** · El resumen sale solo el día 1 de Santiago, del mes anterior, a los admins de cada empresa que creó al menos una
  operación ese mes; «que lo tengan activo» = que no lo apagaron en sus preferencias (RF-27: sin la clave, lo recibe,
  `types.ts:724`). Solo correo, con el total y el enlace a la vista; un día 1 perdido no se recupera. Fuente: RF-74 ·
  RF-27 · supuesto más simple. Ver P3.
- **S9** · Sin `reports` en el pack, las dos rutas responden 404 «Ruta no encontrada» y la tarea no avisa: el nicho
  genérico no cambia. Fuente: RF-74 está en §1.14 (nicho jurídico) · ADR-045.
- **S10** · La etapa, `stageHistory` y el filtro `stage` los deja el bloque 1 (RF-67). Si ese bloque queda parcial, C1
  (columnas de etapa), C2 (`stage`), C7 y C8 se prueban en INT-1. El conteo de C14 (25) supone el bloque 4 (RF-72) ya
  construido; si quedó parcial, es 24.
- **Choque reportado (skill contra issue):** el issue pide no dejar preguntas de producto; la skill `reglas-proyecto`
  §Mensajes prohíbe inventar textos que la Spec no fija (RF-29 exige el texto fijo de RF-30). Gana la skill: los textos
  nuevos van como propuesta en P1, igual que en `01-spec-RF-72.md` §7 P1.
- **Choque reportado (skill contra código):** la skill pide `mensajeDeError` de
  `capa_estructura_sass/src/comun/use-accion.ts`, pero las pantallas del jurídico usan `errorMessage` de `lib/format.ts`,
  con el mismo canónico «Algo no salió bien. Inténtalo de nuevo.» (mismo trato que `01-spec-RF-67.md` §6). C23 usa
  `errorMessage`.

## 7. Preguntas abiertas
- P1 · ¿Aceptas estos textos nuevos, que la Spec no fija? Aviso `resumen_mensual`: asunto «Tu resumen mensual» (también su
  rótulo en preferencias), cuerpo «Este es el resumen de {mes} de {empresa}. Total de {unidad} del mes: {total}. Revisa el
  detalle en {enlace}.». Error «Mes no válido». Bitácora «reporte exportado» con «{n} filas» / «1 fila». Lista: «Exportar a
  Excel» / «Exportando…». Vista: título «Reportes», campo «Mes», secciones «Operaciones por mutuaria y etapa», «Tiempo por
  etapa» y «Datos corregidos por campo», vacío «No hay operaciones creadas en este mes.», error «No pudimos cargar el
  reporte», tiempos «{n} días» / «1 día». Menú: «Reportes».
  · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-74 · P1; Spec §1.7 RF-29/RF-30; skill
  `reglas-proyecto` §Mensajes.
- P2 · ¿El lector también puede exportar a Excel (S1)? Hoy no. · **Bloquea:** no · **Se resuelve con:** `issue.md`
  §Respuestas RF-74 · P2; Spec §1.14 RF-74 (no dice quién exporta) · RO-118.
- P3 · ¿El resumen mensual llega por omisión y cada admin lo apaga (S8), o solo a quien lo encienda? · **Bloquea:** no ·
  **Se resuelve con:** `issue.md` §Respuestas RF-74 · P3; Spec §1.14 RF-74 «a los admins que lo tengan activo» · RF-27.

## 8. Fuera de la Spec
- Nada del issue queda fuera para RF-74: «Pantallas con los componentes existentes, a 375 px sin desborde» entra como C24 y
  «Lo genérico va en el núcleo sin términos del rubro» como C17.
