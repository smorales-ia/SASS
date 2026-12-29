# Spec · tarea 64 · RF-56 · El límite cuenta operaciones (bloque 4 «operaciones como unidad e IVA»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, bloque 4 de 7)
- Reescrita con las «Respuestas» del issue (`issue.md:18-51`): aplica **RF-56 · P1** (`issue.md:33`) en C18–C20.

## 1. Objetivo
El cupo mensual del plan (`trabajosMes`) pasa a contar operaciones: un trabajo con sus cotejos y sus salidas es una sola,
y borrar una operación que ya se procesó no devuelve el cupo; el diálogo de borrar de una operación procesada lo avisa.
Los textos del límite, del aviso de cuota y de las pantallas de plan, precios y consola nombran la unidad con
`pack.branding.jobNoun` («operaciones» en el nicho jurídico). La semilla del catálogo cambia a los cuatro planes de RF-56.
Afecta a admins y editores de cada empresa, a la página pública de precios y a los operadores de la consola.

## 2. Contexto (fuentes)
- Spec §1.12 · **RF-56** (fila 175, sin ⚠ en el mapa): `trabajosMes` cuenta operaciones; escritura, cotejos e informe
  final (RF-71) son una sola; borrar una operación ya procesada no devuelve el cupo; los textos de RF-12, RF-30 y de las
  pantallas dicen `pack.branding.jobNoun` («operaciones»); semilla nueva `independiente` «Independiente» (10, 1),
  `estudio` «Estudio» (30, 3), `profesional` «Profesional» (100, 10), `empresa` «Empresa» (400, 50), sin precio; una base
  que ya tiene planes no cambia.
- **Respuesta RF-56 · P1** (`issue.md:33`): «sí, solo si la operación ya se procesó. El diálogo agrega «Borrarla no
  devuelve el cupo del mes.».». Manda sobre la línea del NO y la P1 de la spec anterior (el diálogo no cambiaba).
- Spec §1.4 · **RF-10** (catálogo y semilla de partida; RF-56 reemplaza explícitamente su semilla, no es un ⚠) ·
  **RF-11** (`CAPABASE_PLAN_PRUEBA`, `profesional` por omisión: sigue existiendo en la semilla nueva) · **RF-12** (402
  `limite_trabajos`, mes calendario de America/Santiago, texto «Llegaste al límite de {n} trabajos de tu plan este mes.
  Puedes cambiar de plan o esperar al próximo mes.»).
- Spec §1.7 · **RF-30**, tabla «Textos de avisos»: `cuota_80` · `cuota_100`, cuerpo «{empresa} usó {usados} de {limite}
  trabajos del plan {plan} este mes. Puedes cambiar de plan en {enlace}.».
- Spec §1.9 · RF-40 (franja `cuota`; su texto vive en `capabase_core/src/plataforma/cuenta.ts:67-70`) · RF-42
  (`/precios`) · Spec §1.14 · RF-71 (informe final «vive en la misma operación de la escritura»).
- Spec §1.1 · RN-06 (textos fijos) · RN-07 (planes y límites son datos).
- ADR-002 (lo común va al núcleo) · ADR-045 (sin términos de rubro en pantallas comunes: la unidad sale del pack) ·
  ADR-048 (solo se despliega el nicho jurídico; skill `stack-app` §Lo propio) · ADR-050 y
  `capa_estructura_sass/06-plan-cierre-tandas.md` §4 («Límite del plan: cuenta operaciones; borrar una ya procesada no
  devuelve el cupo») · RO-99 (pruebas viejas) · RO-106 (tres almacenes, mismo contrato).
- Precedente de género: `.fabrica/tareas/27/01-spec-RF-37.md:31` (RF-37 · P2): sin artículo ni adjetivo con género
  pegado al sustantivo del pack.
- Issue #64, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec».
- Código medido (FA-48, 22-dic-2026; ningún bloque de la tanda está construido):
  - `capabase_core/src/plataforma/planes.ts:13-17`: `SEMILLA` con `inicial` (30, 3), `profesional` (150, 10), `empresa`
    (1000, 50); `sembrarPlanes` no toca una colección con registros.
  - `capabase_core/src/plataforma/limites.ts:27-31`: `trabajosDelMes` = `jobs` de la empresa con `createdAt` en el mes de
    Santiago; un trabajo borrado deja de contar (lo que RF-56 cambia). Mensaje con «trabajos» fijo en `:52`.
  - Los cotejos ya viven dentro del trabajo (`Job.comparisons`, `types.ts:430`; `compare` no crea trabajo): la premisa
    «escritura y cotejos son una sola» ya se cumple; falta el borrado.
  - `capabase.ts:827-834` `deleteJob` borra el registro; `:1050` `process` es el único que pone `startedAt`; `deleteOrg`
    borra las colecciones de la empresa.
  - `capabase.ts:705-720` `summary()` arma el `JobSummary` de `GET jobs` sin `startedAt` (`types.ts:443-455`): la lista
    de operaciones hoy no sabe si una se procesó.
  - `capausuario_nicho_juridico/app/(app)/operaciones/page.tsx:348-361`: diálogo «¿Eliminar la operación de {nombre}?»
    con la descripción fija «Se borran de la app sus insumos, datos revisados, versiones y cotejos. Esta acción no se
    puede deshacer. Los archivos que ya están en tu carpeta se mantienen.». Es el único diálogo de borrar del jurídico
    (Grep `deleteJob(` fuera de `.fabrica`: solo esta página y `capausuario_nicho_generico/components/app/job-actions.tsx`).
  - `trabajosDelMes` lo usan `cuenta.ts:35` (`GET account`), `consola.ts:89,112` y `tareas/cuota.ts:43`.
  - Textos con «trabajos»: `avisos/textos.ts:22`; `cuenta.ts:69-70` (franja, con «trabajos nuevos»); pantallas
    `componentes/plan/uso-del-plan.tsx:75,78`, `selector-de-planes.tsx:134`, `dialogo-contratar.tsx:163`,
    `dialogo-cambiar-plan.tsx:39`, `publico/tarjeta-plan.tsx:44`, `plataforma/detalle-empresa.tsx:250`,
    `plataforma/lista-planes.tsx:60,154`.
  - Los `mock.pack` de las pruebas de pantallas no traen `jobNoun` (p. ej. `contenedores/configuracion-plan.test.tsx:124`):
    con el respaldo «trabajos» siguen en verde.
  - 25 pruebas del núcleo dependen de la semilla vieja (`inicial`, 150, 1000) o de los textos con «trabajos» (Grep
    `"inicial"` y `\b(150|1000|1\.000)\b` en `capabase_core/test`): se listan en §4 (RO-99).
  - Hoy el informe final es otro trabajo de la misma operación (`capausuario_nicho_juridico/tests/informe-final.test.ts:3`);
    moverlo dentro de la operación es RF-71.
- Specs hermanas: `01-spec-RF-57.md` (mismo bloque 4) toca tarjetas y diálogos de plan (precio + IVA) y `types.ts`.
  Grep `→ #64` en `.fabrica/tareas/`: `01-spec-RF-53.md:100` deja a esta RF «trabajos al mes» de `TarjetaPlan` (está en
  el SÍ, C15); nada más. #66 (tanda 4, RF-67 a RF-75, «informe final en la misma operación»:
  `capa_estructura_sass/06-plan-cierre-tandas.md:14`; `00-recepcion.md` «Pedidos hermanos») aún no tiene spec.

## 3. Alcance
**SÍ**
- Semilla de `planes` en base vacía: los cuatro planes de RF-56 (S1); una base con planes no cambia.
- `trabajosMes` (uso de `GET account`, consola, tarea `cuota` y el 402 de `POST jobs`) cuenta los trabajos vivos creados
  en el mes de Santiago **más** los trabajos procesados (S2) y borrados con `DELETE jobs/:id` que se crearon en ese mes.
- Borrar un trabajo procesado deja una marca en la colección por empresa `operaciones_borradas` con solo `id` (el del
  trabajo), `orgId` y `createdAt` (el del trabajo); se abre con `store.paraEmpresa(orgId)`. Borrar uno nunca procesado
  no deja marca y libera el cupo.
- Cotejar (`POST jobs/:id/compare`) no suma al conteo (ya hoy; queda con prueba).
- La baja de la empresa (`DELETE org`) borra sus marcas.
- Mensaje 402 `limite_trabajos`, cuerpo de `cuota_80`/`cuota_100` y franja `cuota` con `jobNoun.plural` en lugar de
  «trabajos»; en la franja «trabajos nuevos» pasa a «más {plural}» (S4).
- Pantallas de plan (`/configuracion/plan`), `/precios` (incluida la tarjeta que `01-spec-RF-53.md:100` deja aquí) y
  consola (detalle de empresa y catálogo de planes) con la unidad del pack; sin `jobNoun` en el pack, «trabajos» (S5).
- `GET jobs` entrega `startedAt` en cada ítem de una operación procesada (S2), para que la lista sepa cuál se procesó.
- Diálogo de borrar del nicho jurídico (`/operaciones`): si la operación ya se procesó, la descripción termina con
  «Borrarla no devuelve el cupo del mes.»; si no, queda como hoy (respuesta RF-56 · P1).
- Pruebas viejas del núcleo adaptadas a la semilla y a los textos nuevos, sin cambiar lo que miden (RO-99).

**NO**
- Construir el informe final dentro de la operación (RF-71, Spec §1.14): es de la tanda 4 (→ #66 · Spec §1.14 ·
  `capa_estructura_sass/06-plan-cierre-tandas.md:14`, «informe final en la misma operación»); #66 aún no tiene spec.
  Cuando viva en el mismo trabajo, C4 ya lo cubre. Hoy el informe final es otro trabajo y cuenta aparte.
- Precio neto, «+ IVA» y total al contratar (RF-57, mismo bloque 4 de #64 · Spec §1.12; está en el SÍ de
  `01-spec-RF-57.md`): aquí solo cambia la unidad de los límites en esas tarjetas y diálogos.
- Cambiar planes de una base que ya los tiene (dev o producción): lo hace el responsable en la consola (plan de cierre §5 A).
- El texto `trabajo_listo` de RF-30 («El trabajo «{trabajo}»…»), roles («Crea y revisa trabajos.»), suspensión y equipo:
  no hablan del cupo (S3).
- El título, el botón y el resto de la descripción del diálogo de borrar del jurídico, y su comportamiento al confirmar
  (cierra el diálogo, borra y avisa con `toast`): no cambian.
- El diálogo de borrar del nicho genérico (`capausuario_nicho_generico/components/app/job-actions.tsx`): no cambia (S7).
- Borrado por retención (`purgeExpired`): no deja marca (S6).
- Rutas nuevas, cambios en `rutas.ts`, `handler.ts`, `app/api/[...path]/route.ts`, en los almacenes o dependencias nuevas.
- `capausuario_nicho_juridico/lib/pack.ts` ya dice «operación» / «operaciones»: no se toca.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/planes.ts` | modificar | `SEMILLA` de RF-56 |
| `capabase_core/src/plataforma/limites.ts` | modificar | conteo con marcas de borrados procesados; mensaje 402 con el plural del pack |
| `capabase_core/src/plataforma/cuenta.ts` | modificar | franja `cuota` con el plural del pack (S4) |
| `capabase_core/src/avisos/textos.ts` | modificar | cuerpo de `cuota_80`/`cuota_100` con la unidad del pack |
| `capabase_core/src/tareas/cuota.ts` | modificar | pasa la unidad al aviso |
| `capabase_core/src/engine/capabase.ts` | modificar | `deleteJob` deja la marca si `startedAt`; `deleteOrg` borra marcas; pasa el pack a límites, cuenta y cuota; `summary()` agrega `startedAt` |
| `capabase_core/src/types.ts` | modificar | `JobSummary.startedAt?: string` |
| `capabase_core/test/operaciones.test.ts` | crear | C1–C11, C18 |
| `capabase_core/test/aislamiento/casos-cambios-plan.ts` | modificar | plan de la semilla nueva (RO-99) |
| `capabase_core/test/aislamiento/casos-contratar.ts` | modificar | ídem |
| `capabase_core/test/avisos-textos.test.ts` | modificar | cuerpo de cuota nuevo |
| `capabase_core/test/cobro-cambios.test.ts` | modificar | semilla nueva |
| `capabase_core/test/cobro-contrato.test.ts` | modificar | semilla nueva |
| `capabase_core/test/cobro-manual.test.ts` | modificar | semilla nueva |
| `capabase_core/test/cobro-mercadopago-cierre.test.ts` | modificar | semilla nueva |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | semilla nueva |
| `capabase_core/test/cobro-morosidad-cierre.test.ts` | modificar | semilla nueva |
| `capabase_core/test/cobro-morosidad.test.ts` | modificar | semilla nueva |
| `capabase_core/test/cobro-plan-pagado.test.ts` | modificar | semilla nueva |
| `capabase_core/test/cobro-proveedor.test.ts` | modificar | semilla nueva |
| `capabase_core/test/consola-acciones.test.ts` | modificar | semilla nueva |
| `capabase_core/test/consola-catalogo.test.ts` | modificar | semilla nueva |
| `capabase_core/test/consola.test.ts` | modificar | semilla nueva |
| `capabase_core/test/cuenta-cuota.test.ts` | modificar | semilla y texto de franja nuevos |
| `capabase_core/test/facturacion.test.ts` | modificar | semilla nueva |
| `capabase_core/test/integracion-cobro-seguro.test.ts` | modificar | semilla nueva |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | semilla nueva |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | semilla nueva |
| `capabase_core/test/limites.test.ts` | modificar | mensaje 402 con la unidad del pack |
| `capabase_core/test/muestra.test.ts` | modificar | mensaje 402 con la unidad del pack |
| `capabase_core/test/planes-dias-prueba.test.ts` | modificar | ids de la semilla nueva |
| `capabase_core/test/planes.test.ts` | modificar | semilla nueva |
| `capabase_core/test/suscripcion.test.ts` | modificar | semilla nueva |
| `capabase_core/test/tareas.test.ts` | modificar | semilla y cuerpo de cuota nuevos |
| `capa_estructura_sass/src/componentes/plan/uso-del-plan.tsx` | modificar | prop `jobNounPlural` (por omisión «trabajos») |
| `capa_estructura_sass/src/componentes/plan/selector-de-planes.tsx` | modificar | ídem |
| `capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx` | modificar | ídem |
| `capa_estructura_sass/src/componentes/plan/dialogo-cambiar-plan.tsx` | modificar | ídem |
| `capa_estructura_sass/src/componentes/plan/operaciones.test.tsx` | crear | C12–C14 |
| `capa_estructura_sass/src/contenedores/configuracion-plan.tsx` | modificar | lee `pack.branding.jobNoun.plural` y lo pasa |
| `capa_estructura_sass/src/publico/tarjeta-plan.tsx` | modificar | prop `jobNounPlural` |
| `capa_estructura_sass/src/publico/pagina-precios.tsx` | modificar | pasa `jobNounPlural` a cada tarjeta |
| `capa_estructura_sass/src/publico/cargar-precios.ts` | modificar | devuelve el plural del pack |
| `capa_estructura_sass/src/publico/precios-conectada.tsx` | modificar | lo pasa a la página |
| `capa_estructura_sass/src/publico/precios-operaciones.test.tsx` | crear | C15 |
| `capa_estructura_sass/src/plataforma/detalle-empresa.tsx` | modificar | prop `jobNounPlural` |
| `capa_estructura_sass/src/plataforma/lista-planes.tsx` | modificar | prop `jobNounPlural` |
| `capa_estructura_sass/src/plataforma/controlador.ts` | modificar | lee el plural del pack |
| `capa_estructura_sass/src/plataforma/contenedor.tsx` | modificar | lo pasa a detalle y catálogo |
| `capa_estructura_sass/src/plataforma/operaciones.test.tsx` | crear | C16–C17 |
| `capausuario_nicho_juridico/lib/borrar-operacion.ts` | crear | `descripcionBorrarOperacion(job: Pick<JobSummary, "startedAt">)`: el texto del diálogo, con la frase del cupo si `startedAt` |
| `capausuario_nicho_juridico/lib/borrar-operacion.test.ts` | crear | C19 |
| `capausuario_nicho_juridico/app/(app)/operaciones/page.tsx` | modificar | `AlertDialogDescription` usa `descripcionBorrarOperacion(job)` (C20) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

Datos de las pruebas del núcleo, salvo que el criterio diga otro: pack con `jobNoun: { singular: "operación", plural:
"operaciones" }`, empresa «Empresa Prueba» con admin `admin@prueba.test`, MemoryStore, fecha fija 2026-12-15T15:00:00Z.

**Del cambio:**
- **C1** · Dado un almacén con `planes` vacía · Cuando arranca la app y se llama `GET plans` · Entonces `items` trae, en
  este orden, `independiente` «Independiente» `{ trabajosMes: 10, miembros: 1 }`, `estudio` «Estudio» `{ 30, 3 }`,
  `profesional` «Profesional» `{ 100, 10 }` y `empresa` «Empresa» `{ 400, 50 }`, los cuatro con `precioMensual: ""`
  · **Verifica:** `capabase_core/test/operaciones.test.ts` › «C1 · semilla de cuatro planes por operación»
- **C2** · Dado un almacén cuya `planes` ya tiene un solo plan `propio` «Propio» (5, 2) · Cuando arranca la app ·
  Entonces `planes` sigue con ese único registro, sin cambios · **Verifica:** `capabase_core/test/operaciones.test.ts` ›
  «C2 · base con planes no cambia»
- **C3** · Dado un plan con `trabajosMes: 2` y la empresa con 1 trabajo creado este mes · Cuando crea un 2.º trabajo ·
  Entonces `GET account` responde `uso.trabajosMes: 2` y un 3.er `POST jobs` responde 402 con código `limite_trabajos` y
  mensaje «Llegaste al límite de 2 operaciones de tu plan este mes. Puedes cambiar de plan o esperar al próximo mes.»
  · **Verifica:** `capabase_core/test/operaciones.test.ts` › «C3 · 402 con la unidad del pack»
- **C4** · Dado un trabajo de este mes con datos aprobados y `uso.trabajosMes: 1` · Cuando se llama `POST
  jobs/:id/compare` con un documento de texto · Entonces `GET account` sigue en `uso.trabajosMes: 1` y la empresa tiene 1
  registro en `jobs` · **Verifica:** `capabase_core/test/operaciones.test.ts` › «C4 · cotejar no suma»
- **C5** · Dado un plan con `trabajosMes: 2`, el trabajo A creado este mes con un archivo y `POST jobs/A/process`
  llamado, y el trabajo B creado este mes · Cuando se llama `DELETE jobs/A` · Entonces `GET account` sigue en
  `uso.trabajosMes: 2`, `GET jobs` ya no lista A y `POST jobs` responde 402 `limite_trabajos` · **Verifica:**
  `capabase_core/test/operaciones.test.ts` › «C5 · borrar una procesada no devuelve el cupo»
- **C6** · Dado un plan con `trabajosMes: 2` y dos trabajos de este mes sin procesar (sin `startedAt`) · Cuando se borra
  uno con `DELETE jobs/:id` · Entonces `GET account` responde `uso.trabajosMes: 1`, `POST jobs` responde 200 y
  `operaciones_borradas` no tiene registros de la empresa · **Verifica:** `capabase_core/test/operaciones.test.ts` › «C6 ·
  borrar una sin procesar libera el cupo»
- **C7** · Dado C5 recién hecho · Cuando se lee `store.paraEmpresa(orgId).collection("operaciones_borradas").find()` ·
  Entonces hay 1 registro y sus claves son exactamente `id` (= id de A), `orgId` y `createdAt` (= `createdAt` de A); y
  Grep `collection.*"operaciones_borradas"` en `capabase_core/src` solo encuentra líneas con `paraEmpresa(` ·
  **Verifica:** `capabase_core/test/operaciones.test.ts` › «C7 · la marca guarda solo id, empresa y fecha»
- **C8** · Dado un trabajo creado el 2026-11-10 (Santiago), procesado y borrado · Cuando el 2026-12-15 se llama `GET
  account` · Entonces `uso.trabajosMes` no lo cuenta (0 si no hay otros trabajos de diciembre) · **Verifica:**
  `capabase_core/test/operaciones.test.ts` › «C8 · la marca cuenta solo en su mes»
- **C9** · Dadas las empresas A y B, cada una con una marca en `operaciones_borradas` · Cuando A se da de baja con
  `DELETE org` y su nombre exacto · Entonces `store.collection("operaciones_borradas").find((r) => r.orgId === A)` está
  vacío y la marca de B sigue · **Verifica:** `capabase_core/test/operaciones.test.ts` › «C9 · la baja borra las marcas»
- **C10** · Dado el plan `independiente` (límite 10) y 8 trabajos de la empresa en noviembre de 2026 · Cuando corre la
  tarea `cuota` el 2026-11-16 · Entonces los avisos `cuota_80` (app y correo) llevan el cuerpo «Empresa Prueba usó 8 de 10
  operaciones del plan Independiente este mes. Puedes cambiar de plan en `<APP_URL>`/configuracion/plan.» · **Verifica:**
  `capabase_core/test/operaciones.test.ts` › «C10 · aviso de cuota con la unidad del pack»
- **C11** · Dado el plan `independiente` (límite 10) y 8 trabajos este mes (2026-12-15) · Cuando se llama `GET account` ·
  Entonces la franja `cuota` dice «Usaste 8 de 10 operaciones de este mes. Al llegar al límite no podrás iniciar más
  operaciones hasta el 1 de enero.»; con 10 trabajos, «Llegaste al límite de 10 operaciones de este mes. Podrás iniciar
  más operaciones el 1 de enero o al cambiar de plan.» · **Verifica:** `capabase_core/test/operaciones.test.ts` › «C11 ·
  franja de cuota con la unidad del pack»
- **C12** · Dado `UsoDelPlan` con `jobNounPlural="operaciones"`, `uso.trabajosMes: 10` y `limites.trabajosMes: 10` ·
  Cuando se dibuja · Entonces muestra «Operaciones este mes» y «Llegaste al límite de operaciones del mes. Cambia de plan o
  espera al próximo período.»; sin la prop, «Trabajos este mes» · **Verifica:**
  `capa_estructura_sass/src/componentes/plan/operaciones.test.tsx` › «C12 · uso del plan con la unidad»
- **C13** · Dado un plan (30, 3) y `jobNounPlural="operaciones"` · Cuando se dibujan `SelectorDePlanes`,
  `DialogoContratar` abierto y `DialogoCambiarPlan` abierto · Entonces se leen «30 operaciones al mes», «30 operaciones al
  mes, hasta 3 personas» y «30 operaciones · 3 personas» respectivamente · **Verifica:**
  `capa_estructura_sass/src/componentes/plan/operaciones.test.tsx` › «C13 · tarjetas y diálogos con la unidad»
- **C14** · Dado el SDK simulado con `pack.branding.jobNoun.plural: "operaciones"`, un admin y una cuenta con límites
  (30, 3) · Cuando se abre `PaginaPlan` · Entonces se ve «Operaciones este mes»; con un pack sin `jobNoun`, «Trabajos este
  mes» · **Verifica:** `capa_estructura_sass/src/componentes/plan/operaciones.test.tsx` › «C14 · el contenedor toma la
  unidad del pack»
- **C15** · Dado el SDK simulado con `pack.branding.jobNoun.plural: "operaciones"` y un plan visible (30, 3) · Cuando se
  dibuja `PaginaPreciosConectada` · Entonces la tarjeta del plan muestra «30 operaciones al mes» · **Verifica:**
  `capa_estructura_sass/src/publico/precios-operaciones.test.tsx` › «C15 · precios con la unidad del pack»
- **C16** · Dado `DetalleEmpresa` y `ListaPlanes` con `jobNounPlural="operaciones"` · Cuando se dibujan · Entonces el
  detalle muestra la barra «Operaciones este mes» y el catálogo la columna y el campo «Operaciones por mes»; sin la prop,
  «Trabajos este mes» y «Trabajos por mes» · **Verifica:** `capa_estructura_sass/src/plataforma/operaciones.test.tsx` ›
  «C16 · consola con la unidad»
- **C17** · Dado `ContenedorPlataforma` con el SDK simulado (`pack.branding.jobNoun.plural: "operaciones"`, operador con
  sesión) · Cuando abre la pantalla de planes · Entonces la tabla tiene el encabezado «Operaciones por mes» ·
  **Verifica:** `capa_estructura_sass/src/plataforma/operaciones.test.tsx` › «C17 · la consola toma la unidad del pack»
- **C18** · Dado el trabajo A de este mes con un archivo y `POST jobs/A/process` llamado, y el trabajo B de este mes sin
  procesar · Cuando un editor llama `GET jobs` · Entonces el ítem de A trae `startedAt` igual al `startedAt` del registro
  de A en `jobs`, y el ítem de B no tiene la clave `startedAt` · **Respuesta:** issue.md §Respuestas RF-56 · P1 ·
  **Verifica:** `capabase_core/test/operaciones.test.ts` › «C18 · la lista dice qué operación se procesó»
- **C19** · Dado `descripcionBorrarOperacion` · Cuando se llama con `{ startedAt: "2026-12-15T15:00:00.000Z" }` y luego
  con `{}` · Entonces la primera devuelve exactamente «Se borran de la app sus insumos, datos revisados, versiones y
  cotejos. Esta acción no se puede deshacer. Los archivos que ya están en tu carpeta se mantienen. Borrarla no devuelve el
  cupo del mes.» y la segunda exactamente «Se borran de la app sus insumos, datos revisados, versiones y cotejos. Esta
  acción no se puede deshacer. Los archivos que ya están en tu carpeta se mantienen.» (sin «cupo») · **Respuesta:**
  issue.md §Respuestas RF-56 · P1 · **Verifica:** `capausuario_nicho_juridico/lib/borrar-operacion.test.ts` › «C19 · el
  diálogo avisa el cupo solo si la operación se procesó»
- **C20** · Dado la rama terminada · Cuando se corre `grep -c "descripcionBorrarOperacion" 'capausuario_nicho_juridico/app/(app)/operaciones/page.tsx'`
  y `grep -c "Los archivos que ya están en tu carpeta se mantienen" 'capausuario_nicho_juridico/app/(app)/operaciones/page.tsx'`
  · Entonces el primero imprime un número ≥ 2 (import y uso en `AlertDialogDescription`; hoy 0) y el segundo imprime `0`
  (el texto vive solo en el ayudante; hoy 1) · **Respuesta:** issue.md §Respuestas RF-56 · P1 · **Verifica:** los dos
  comandos y su salida (es un `grep` porque el nicho jurídico no tiene entorno de pruebas de pantallas: sin `jsdom` ni
  Testing Library en `capausuario_nicho_juridico/package.json`, y esta spec no agrega dependencias).

Camino de error: C3 (402 literal) y C5. Regla D: esta RF no agrega botones ni mutaciones en pantalla; el diálogo de
borrar ya pide confirmación antes de lo irreversible (ADR-010) y conserva su comportamiento al confirmar.

## 6. Riesgos y supuestos
- **Riesgo de datos:** `DELETE jobs/:id` de un trabajo procesado escribe una marca en `operaciones_borradas` (sin nombre,
  archivos ni datos personales); `DELETE org` las borra. La semilla nueva solo escribe en una base sin planes: dev y
  producción ya tienen planes y no cambian (el responsable los edita en la consola). `GET jobs` agrega una fecha que el
  registro ya tenía (sin datos personales). Sin escrituras al orquestador.
- **Nivel esperado: alto.** `capabase_core/src/engine/capabase.ts` es riesgo alto por la skill `reglas-proyecto`; el
  resto (plataforma, avisos, tareas, tipos, pantallas comunes, `lib/` y la página `/operaciones` del jurídico, pruebas)
  es bajo. Lo subiría igual tocar `src/api/**` o `src/auth/**` (fuera de alcance).
- **Pruebas viejas (RO-99):** la semilla nueva quita `inicial` y cambia 150/1000; 25 pruebas del núcleo se adaptan (§4)
  creando o usando los planes nuevos sin cambiar lo que miden. Las pruebas de pantallas siguen en verde por el respaldo
  «trabajos». `JobSummary.startedAt` es opcional: ninguna prueba compara las claves exactas de un ítem de `GET jobs`
  (Grep `outputsCount` en el repo: solo `capabase.ts` y `types.ts`). Si otra prueba falla, el constructor lo anota en
  `03-construccion.md` antes de tocarla (FA-128).
- **Mismo bloque que RF-57:** tarjetas y diálogos de plan y `types.ts` los cambian las dos RF; el constructor junta ambos
  cambios. Los criterios de `01-spec-RF-57.md` usan un plan `inicial` que la semilla nueva ya no crea: sus pruebas lo
  insertan ellas mismas.
- **S1** · La semilla nueva queda visible, con `descripcion: ""` y `orden` 1 a 4 en el orden de RF-56, como la actual
  (RF-10 · `planes.ts:13-17`).
- **S2** · «Ya se procesó» = el trabajo tiene `startedAt`, que solo pone `POST jobs/:id/process` (`capabase.ts:1050`).
  Vale igual para el servidor (marca al borrar) y para el diálogo (C18, C19): los dos miran el mismo campo.
- **S3** · «Los textos de RF-30» = los que nombran el cupo (`cuota_80`, `cuota_100`); `trabajo_listo` no habla del límite.
- **S4** · Para no pegar un adjetivo con género al sustantivo del pack, «trabajos nuevos» de la franja pasa a «más
  {plural}» (precedente RF-37 · P2 en `.fabrica/tareas/27/01-spec-RF-37.md:31`); en pantallas la unidad empieza con
  mayúscula cuando abre la frase («Operaciones este mes»).
- **S5** · Sin `jobNoun` en el pack (pruebas viejas, mocks), las pantallas dicen «trabajos» como hoy.
- **S6** · El borrado por retención (`purgeExpired`) no deja marca: borra trabajos de meses anteriores.
- **S7** · La frase de la respuesta RF-56 · P1 va solo en el diálogo del jurídico: «Borrarla» concuerda con «operación»
  (`issue.md:33`), el diálogo del genérico habla de «documento» (`capausuario_nicho_generico/lib/pack.ts:14`) y ese nicho
  no tiene servicio desplegado (skill `stack-app` §Lo propio, ADR-048). La frase va al final de la descripción actual,
  separada por un espacio.

## 7. Preguntas abiertas
- Ninguna. La P1 de la spec anterior la contestó el responsable (`issue.md:33`) y está aplicada en C18–C20.

## 8. Fuera de la Spec
- Migrar planes ya guardados a la semilla nueva: RF-56 lo prohíbe («una base que ya tiene planes no cambia»).
- El aviso del cupo en el diálogo de borrar no está en la Spec: entra por la respuesta RF-56 · P1 (`issue.md:33`), que
  manda sobre la spec de la tarea; no se escribe en la Spec desde aquí.
