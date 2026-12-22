# Spec · bloque 4/7 · operaciones como unidad e IVA (tarea 64)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-56 · C1». -->

- **Bloque:** 4/7 · **RF:** RF-56, RF-57 · **Base:** no

---

<!-- 01-spec-RF-56.md -->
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

---

<!-- 01-spec-RF-57.md -->
# Spec · tarea 64 · RF-57 · Precio e IVA (bloque 4 «operaciones como unidad e IVA»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, bloque 4 de 7)
- **Vuelta de respuestas:** reescrita entera con `issue.md` §Respuestas (RF-57 · P1 y P2, 22-dic-2026).

## 1. Objetivo
`precioMensual` de cada plan pasa a ser un precio neto. Las pantallas lo muestran con «+ IVA», el diálogo de
contratar muestra neto, IVA y total, y al proveedor de cobro se le pide el total (neto + `CAPABASE_IVA` %, 19 por
omisión, redondeado al peso con aritmética decimal del núcleo). Cada cobro guarda su neto y su IVA junto al total, y la
consola propone el total con IVA al registrar un pago manual. Afecta al admin de la empresa (pantalla Plan), al operador
(consola) y a la batería de contrato de las pasarelas de todos los nichos.

## 2. Contexto (fuentes)
- Spec §1.12 · **RF-57** (fila de la tabla; el mapa no la marca con ⚠): `precioMensual` neto; «{precio} + IVA»; al
  contratar, neto, IVA y total; al proveedor se le pide el total con `CAPABASE_IVA` (19 por omisión) redondeado al peso con
  las funciones decimales del núcleo; el cobro guarda neto, IVA y total; las suscripciones vigentes conservan su monto
  hasta el próximo cambio de plan.
- Spec §1.4 · RF-10 (`precioMensual` texto CLP o vacío) · §1.1 · RN-05 (montos CLP en texto canónico, `sumDecimals` /
  `equalDecimals`) · RN-07 (sin precio = «A convenir», solo cobro manual).
- Spec §1.6 · RF-18 (batería de contrato que todo adaptador pasa, con `fetch` simulado) · RF-20 (pago manual registrado
  por un operador) · RF-21 (`POST /preapproval` con `auto_recurring.transaction_amount`) · RF-24 (cambio de plan con
  `PUT /preapproval/{id}` y nuevo `transaction_amount`; el cambio rige cuando se cobra su precio).
- Spec §1.9 · RF-39 (pantalla Plan) · RF-41 (consola: planes y detalle de empresa) · RF-42 (`/precios` ya muestra «+ IVA»).
- ADR-002 (lo común va al núcleo) · ADR-010 (dato ausente = `______`) · RO-99 (las pruebas viejas que fijan montos se
  listan en §4) · RO-106 (los tres almacenes guardan el registro en `jsonb`: campos nuevos sin cambio de esquema).
- `capa_estructura_sass/06-plan-cierre-tandas.md` §4: «Precio · neto en la consola; se cobra con IVA».
- Issue #64, Notas (`issue.md:16`): supuesto más simple escrito en la spec; «Mercado Pago: el monto cobrado cambia por el
  IVA; amplía la batería de contrato»; sin precios reales (los montos de abajo son inventados).
- **Respuestas** (`issue.md` §Respuestas, líneas 34–35):
  - RF-57 · P1: se acepta el desglose desde el total pagado con la tasa vigente (antes S3) → C3, C10, C11.
  - RF-57 · P2: la consola propone el total con IVA al registrar un pago manual y el operador lo puede cambiar → C22–C24.
- Código medido (FA-48, 22-dic-2026, de nuevo en esta vuelta):
  - `capabase_core/src/cobro/mercadopago.ts:241` y `:260`: `iniciar` y `cambiarPlan` mandan `montoJson(plan.precioMensual)`
    (el neto); no hay IVA en ninguna parte del núcleo (Grep `IVA` en `capabase_core/src`: sin resultados).
  - `capabase_core/src/cobro/contratar.ts:54`: el intento se anota con `monto: plan.precioMensual`.
  - `capabase_core/src/cobro/aplicar.ts:109` y `:116-117`: el cobro se guarda solo con `monto`; `precioDe` devuelve el
    `precioMensual` del plan, y `plataforma/suscripciones.ts:153-156` lo compara con el monto pagado para pasar a
    `planProximo`.
  - `capabase_core/src/plataforma/cobros.ts:75` (`registrarPago`): cobro manual solo con `monto`.
  - `capabase_core/src/plataforma/planes.ts:38-54` (`planPublico`, `planesVisibles`, `GET plans`): solo los 7 campos del plan.
  - `capabase_core/src/plataforma/consola.ts:104` (`detalle`, `GET plataforma/orgs/:id`): `plan` sale de `planPorId`, con
    los mismos 7 campos. `capa_estructura_sass/src/plataforma/controlador.ts:138,154`: la consola relee ese detalle tras
    cada acción.
  - `capa_estructura_sass/src/plataforma/detalle-empresa.tsx:66-69` (`pagoInicial`): el campo «Monto en CLP» del diálogo
    «Registrar pago manual» parte con `plan?.precioMensual` (el neto); `:161` lo valida con `/^0*[1-9]\d*$/`; `:385-392` el
    campo es editable.
  - `capabase_core/src/util/chile.ts`: hay `sumDecimals` y `equalDecimals` (BigInt), no hay multiplicación ni redondeo.
  - `capabase_core/src/cobro/contrato.test-kit.ts`: seis casos; `PeticionCobro` solo con método y URL, sin monto.
  - Pantallas: `capa_estructura_sass/src/publico/tarjeta-plan.tsx:35` ya muestra «+ IVA» (RF-42; la prueba
    `publico/precios.test.tsx:134,149` lo fija); no lo muestran `componentes/plan/selector-de-planes.tsx:127`,
    `plan-actual.tsx:76`, `dialogo-cambiar-plan.tsx:35`, `dialogo-contratar.tsx:166-169` («Monto mensual»),
    `plataforma/lista-planes.tsx:59` y `:143`, ni `plataforma/detalle-empresa.tsx:229` y `:343`.
  - `capa_estructura_sass/01-diseno-construccion.md` §15 no tiene `CAPABASE_IVA` (Grep: 0 apariciones).
- Specs hermanas:
  - `01-spec-RF-56.md` (mismo bloque 4): cambia la semilla de `planes.ts` y la unidad («operaciones») en
    `selector-de-planes.tsx`, `dialogo-contratar.tsx`, `dialogo-cambiar-plan.tsx`, `tarjeta-plan.tsx`, `detalle-empresa.tsx`
    y `lista-planes.tsx`; deja a esta el precio neto, «+ IVA» y el total (su §3 NO). El constructor junta los dos cambios.
  - `01-spec-RF-53.md` §3 NO: «ni el texto "+ IVA" o el precio (→ #64 RF-57, bloque 4 · Spec §1.12): `TarjetaPlan` no se toca
    aquí» → entra al SÍ de esta (C25: ya cumple, se fija con una prueba).
  - `01-spec-INT-1.md` C19 une RF-56 · C1 con RF-57 · C5, C6 y C8: esos números no cambian en esta vuelta.
  - Grep `→ #64` en `.fabrica/tareas/`: ninguna otra línea deja algo a RF-57.

## 3. Alcance
**SÍ**
- Cálculo único del IVA en el núcleo: tasa de `CAPABASE_IVA` (por omisión o si no es válida, 19), IVA y total desde un
  neto, y neto e IVA desde un total; montos en texto canónico, redondeo al peso con aritmética decimal (sin `Number`).
- `GET plans` entrega en cada plan `precioIva` y `precioTotal` (texto canónico; `""` si el plan no tiene precio), sin
  guardarlos en la colección `planes`.
- `GET plataforma/orgs/:id` entrega su `plan` con `precioIva` y `precioTotal` (mismas reglas), sin guardarlos.
- Mercado Pago pide el total: `POST /preapproval` al contratar y `PUT /preapproval/{id}` al cambiar de plan llevan el
  total en `auto_recurring.transaction_amount`.
- El intento de cobro se anota con el total, y una renovación pasa a `planProximo` cuando se cobra el total de ese plan.
- Cada cobro nuevo (de pasarela y manual de la consola) guarda `neto` e `iva`; `monto` sigue siendo el total pagado. El
  desglose sale siempre del total pagado con la tasa vigente: `neto` = total × 100 / (100 + tasa) redondeado al peso,
  `iva` = total − `neto` (Respuesta RF-57 · P1).
- Una suscripción vigente que sigue cobrando su monto anterior se renueva sin que nada le pida otro monto al proveedor.
- La batería de contrato de RF-18 exige, en sus casos de contratar y de cambiar, que el adaptador pida el total con IVA
  (siguen siendo seis casos con los mismos nombres); el arnés de Mercado Pago la pasa.
- Pantalla Plan: «+ IVA» junto a cada precio (selector de planes, plan actual, diálogo de cambiar plan); el diálogo de
  contratar muestra neto, IVA y total.
- Consola: «+ IVA» junto al precio en la lista de planes, en su ayuda de precio y en el detalle de empresa.
- Consola, «Registrar pago manual»: el campo «Monto en CLP» parte con el `precioTotal` del plan de la empresa (el total
  con IVA) y el operador lo puede cambiar antes de registrar (Respuesta RF-57 · P2).
- `/precios` y la portada de venta (`TarjetaPlan`) siguen mostrando «{precio} + IVA»: ya lo hacen y esta RF no cambia
  `tarjeta-plan.tsx`; se fija con una prueba (lo deja aquí `01-spec-RF-53.md` §3 NO).
- `CAPABASE_IVA` anotada en `capa_estructura_sass/01-diseno-construccion.md` §15.

**NO**
- La semilla de planes y el cambio de «trabajos» a «operaciones» en los textos, también en `tarjeta-plan.tsx`
  (→ #64 RF-56, bloque 4 · Spec §1.12; está en el SÍ de `01-spec-RF-56.md`).
- `GET account` (`plan`, `planProximo`), `GET plataforma/plans`, `GET account/payments` y el historial de cobros: no ganan
  campos ni cambian textos; el historial sigue mostrando `monto` (lo pagado).
- El rótulo «Monto en CLP», su ayuda y su validación en el pago manual: no cambian; la pantalla no calcula el total (lo
  entrega el servidor).
- «Ingreso mensual recurrente» de la consola (suma de netos): no cambia.
- Pedirle a Mercado Pago que cambie el monto de las suscripciones vigentes, migrar cobros viejos o completar su
  desglose: no se hace.
- Cambiar la firma de `ProveedorCobro` (`iniciar`, `cambiarPlan`), el adaptador `manual`, Flow o Lemon Squeezy (tanda 5 ·
  #67 · `capa_estructura_sass/06-plan-cierre-tandas.md` §1 y §4; esa tanda aún no tiene carpeta ni spec, y nada de eso lo
  pide RF-57).
- Entradas nuevas en `POR_CONFIRMAR_MP`, rutas nuevas, `capabase_core/src/api/**`, `app/api/[...path]/route.ts`,
  dependencias nuevas y la carpeta `capa_estructura_sass/v0/`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/iva.ts` | crear | `tasaIva()` (lee `process.env.CAPABASE_IVA` en cada llamada), `conIva(neto)` → `{ neto, iva, total }`, `desgloseDeTotal(total)` → `{ neto, iva, total }` |
| `capabase_core/src/util/chile.ts` | modificar | solo si hace falta una operación decimal nueva (producto por tasa y división con redondeo al entero, con BigInt) |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | `iniciar` y `cambiarPlan` mandan el total de `conIva(plan.precioMensual)` |
| `capabase_core/src/cobro/contratar.ts` | modificar | intento con `monto` = total |
| `capabase_core/src/cobro/aplicar.ts` | modificar | cobro con `neto` e `iva` (`desgloseDeTotal`); `precioDe` devuelve el total del plan |
| `capabase_core/src/cobro/contrato.test-kit.ts` | modificar | `PeticionCobro.monto?`; los casos «contratar redirige» y «cambiar, cancelar y reanudar llaman al proveedor» exigen el total con IVA |
| `capabase_core/src/plataforma/cobros.ts` | modificar | `registrarPago` guarda `neto` e `iva` |
| `capabase_core/src/plataforma/planes.ts` | modificar | `planesVisibles` agrega `precioIva` y `precioTotal` a la respuesta, sin escribirlos en `planes` |
| `capabase_core/src/plataforma/consola.ts` | modificar | `detalle`: el `plan` de la respuesta agrega `precioIva` y `precioTotal` |
| `capabase_core/src/types.ts` | modificar | `Cobro.neto?`, `Cobro.iva?`; `Plan.precioIva?`, `Plan.precioTotal?` (solo en respuestas) |
| `capabase_core/src/client.ts` | modificar | solo si el tipo de `plans()` o de `org()` necesita cambiar |
| `capa_estructura_sass/src/componentes/plan/selector-de-planes.tsx` | modificar | «+ IVA» junto al precio |
| `capa_estructura_sass/src/componentes/plan/plan-actual.tsx` | modificar | «+ IVA» junto al precio |
| `capa_estructura_sass/src/componentes/plan/dialogo-cambiar-plan.tsx` | modificar | «{precio} + IVA al mes» |
| `capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx` | modificar | filas «Neto mensual», «IVA» y «Total mensual» en vez de «Monto mensual» |
| `capa_estructura_sass/src/plataforma/lista-planes.tsx` | modificar | celda y ayuda de precio con «+ IVA» |
| `capa_estructura_sass/src/plataforma/detalle-empresa.tsx` | modificar | línea «Plan» y opciones de «Nuevo plan» con «+ IVA»; `pagoInicial` parte con `plan.precioTotal` |
| `capa_estructura_sass/01-diseno-construccion.md` | modificar | §15: fila de `CAPABASE_IVA` |
| `capabase_core/test/iva.test.ts` | crear | C1–C3, C5–C11, C22 |
| `capabase_core/test/cobro-contrato.test.ts` | modificar | arnés de ensayo: anota el monto de cada petición, defectos «pide el neto» en contratar y en cambiar; C12 |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | arnés: anota `transaction_amount` como `monto`; C13; montos esperados viejos (`transaction_amount` 29900 y 49900) pasan a su total |
| `capabase_core/test/cobro-cambios.test.ts` | modificar | solo los montos esperados que pasan del neto al total (línea 295 y cuotas de la línea 513) |
| `capabase_core/test/cobro-plan-pagado.test.ts` | modificar | solo los montos pagados que deben calzar con el total del plan próximo |
| `capabase_core/test/cobro-mercadopago-cierre.test.ts` | modificar | solo si cae: montos esperados del neto al total |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | solo si cae: montos esperados del neto al total |
| `capabase_core/test/integracion-cobro-seguro.test.ts` | modificar | solo si cae: montos esperados del neto al total |
| `capabase_core/test/planes.test.ts` | modificar | C5: la lista de claves de `GET plans` suma `precioIva` y `precioTotal` |
| `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` | modificar | C8: «Monto mensual» pasa a las tres filas; los planes simulados traen `precioIva` y `precioTotal` |
| `capa_estructura_sass/src/plataforma/empresas.test.tsx` | modificar | C29: «Profesional · $49.000 + IVA al mes» |
| `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx` | crear | C14–C18, C25 |
| `capa_estructura_sass/src/plataforma/precio-iva.test.tsx` | crear | C19, C20, C23, C24 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (montos inventados; `CAPABASE_IVA` sin valor salvo que el criterio diga otra cosa, con `vi.stubEnv`. La
única mutación en pantalla que toca esta RF es «Registrar pago manual» (C24), con su Regla D de siempre; la de
«Continuar al pago» / «Preparando el pago…» no cambia):
- **C1** · Dado `CAPABASE_IVA` sin valor · Cuando se llama `conIva("49000")`, `conIva("12350")` y `conIva("10001")` ·
  Entonces devuelven `{ neto: "49000", iva: "9310", total: "58310" }`, `{ neto: "12350", iva: "2347", total: "14697" }`
  (2346,5 sube) y `{ neto: "10001", iva: "1900", total: "11901" }` (1900,19 baja), todos como texto
  · **Verifica:** `capabase_core/test/iva.test.ts` › «C1 · IVA de 19 por omisión, redondeado al peso»
- **C2** · Dado `CAPABASE_IVA` = `"10"`, luego `"10.5"`, luego `"0"` · Cuando se llama `conIva("49000")` con cada valor ·
  Entonces el total es `"53900"`, `"54145"` y `"49000"` (con IVA `"0"`); y con `CAPABASE_IVA` = `"abc"`, `"-5"` o `"19,5"`
  el resultado es el de 19 (`iva: "9310"`, `total: "58310"`) y `tasaIva()` devuelve `"19"`
  · **Verifica:** `capabase_core/test/iva.test.ts` › «C2 · la tasa sale de CAPABASE_IVA y una inválida vale 19»
- **C3** · Dado `CAPABASE_IVA` sin valor · Cuando se llama `desgloseDeTotal("58310")`, `desgloseDeTotal("14697")` y
  `desgloseDeTotal("49000")` · Entonces devuelven `{ neto: "49000", iva: "9310", total: "58310" }`,
  `{ neto: "12350", iva: "2347", total: "14697" }` y `{ neto: "41176", iva: "7824", total: "49000" }`
  · **Respuesta:** issue.md §Respuestas RF-57 · P1
  · **Verifica:** `capabase_core/test/iva.test.ts` › «C3 · neto e IVA desde un total»
- **C4** · Dado la rama terminada · Cuando se corre `grep -nE 'Number\(|parseFloat|parseInt|toFixed|Math\.' capabase_core/src/cobro/iva.ts`
  · Entonces no imprime nada (los montos no pasan por punto flotante: RN-05; es un `grep` porque mide el código, no un
  comportamiento) · **Verifica:** el comando y su salida vacía.
- **C5** · Dado la colección `planes` con `b` (`precioMensual: "49000"`, visible) y `c` (`precioMensual: ""`, visible) ·
  Cuando se llama `GET /api/plans` sin sesión · Entonces `b` trae `precioIva: "9310"` y `precioTotal: "58310"`, `c` trae
  `precioIva: ""` y `precioTotal: ""`, y los registros de `store.collection("planes")` no tienen las claves `precioIva` ni
  `precioTotal` · **Verifica:** `capabase_core/test/iva.test.ts` › «C5 · GET plans entrega IVA y total sin guardarlos»
- **C6** · Dado una empresa en `prueba` con perfil de facturación completo, el plan `inicial` con `precioMensual: "49000"`
  y el adaptador de Mercado Pago con variables de prueba inventadas y `fetch` simulado · Cuando el admin llama
  `POST /api/account/subscribe { planId: "inicial" }` · Entonces el cuerpo de `POST /preapproval` lleva
  `auto_recurring.transaction_amount` = `58310` y el intento anotado en la suscripción tiene `monto: "58310"`
  · **Verifica:** `capabase_core/test/iva.test.ts` › «C6 · contratar pide el total a Mercado Pago»
- **C7** · Dado una cuenta `activa` con Mercado Pago, `suscripcionExterna: "pre-1"` y el plan `profesional` con
  `precioMensual: "99000"` · Cuando el admin llama `POST /api/account/change-plan { planId: "profesional" }` · Entonces se
  hace un `PUT /preapproval/pre-1` con cuerpo `{ auto_recurring: { transaction_amount: 117810, currency_id: "CLP" } }`
  · **Verifica:** `capabase_core/test/iva.test.ts` › «C7 · cambiar de plan pide el total»
- **C8** · Dado el estado de C6 tras contratar (intento `pre-1`, `monto: "58310"`) · Cuando se aplica un `pago_confirmado`
  de `mercadopago` con `monto: "58310"` y `suscripcionExterna: "pre-1"` · Entonces la cuenta queda `activa` con
  `planId: "inicial"` y la colección `cobros` de la empresa tiene un cobro con `monto: "58310"`, `neto: "49000"` e
  `iva: "9310"` · **Verifica:** `capabase_core/test/iva.test.ts` › «C8 · el cobro guarda neto, IVA y total»
- **C9** · Dado una cuenta `activa` con `suscripcionExterna: "pre-1"`, `planId: "inicial"` y `planProximo: "profesional"`
  (`precioMensual: "99000"`) · Cuando se aplica un pago confirmado de `pre-1` por `"117810"` y, en otra cuenta igual, uno
  por `"99000"` · Entonces la primera queda con `planId: "profesional"` y sin `planProximo`, y la segunda sigue con
  `planId: "inicial"` y `planProximo: "profesional"` (el cambio rige cuando se cobra el total: RF-24)
  · **Verifica:** `capabase_core/test/iva.test.ts` › «C9 · el plan próximo rige al cobrarse su total»
- **C10** · Dado una cuenta `activa` con `suscripcionExterna: "pre-1"` contratada antes de este cambio (intento `pre-1`
  con `monto: "49000"` y `pagado: true`), sin `planProximo` · Cuando se aplica un pago confirmado de `pre-1` por `"49000"`
  · Entonces la cuenta queda `activa` con un período nuevo y el mismo `planId`, el cobro guardado tiene `monto: "49000"`,
  `neto: "41176"` e `iva: "7824"` (desglose desde el total con la tasa vigente), y el `fetch` simulado no recibió ningún
  `PUT` (la suscripción vigente conserva su monto)
  · **Respuesta:** issue.md §Respuestas RF-57 · P1
  · **Verifica:** `capabase_core/test/iva.test.ts` › «C10 · una suscripción vigente conserva su monto»
- **C11** · Dado un operador con sesión en la consola y una empresa con suscripción · Cuando llama
  `POST /api/plataforma/orgs/:id/payments` con un cuerpo válido de pago manual y `monto: "58310"`, y en otra empresa igual
  con `monto: "50000"` · Entonces las dos responden 201; el primer cobro guardado tiene `monto: "58310"`, `neto: "49000"` e
  `iva: "9310"`, y el segundo `monto: "50000"`, `neto: "42017"` e `iva: "7983"` (desglose desde el total con la tasa
  vigente, aunque no salga de un precio con IVA)
  · **Respuesta:** issue.md §Respuestas RF-57 · P1
  · **Verifica:** `capabase_core/test/iva.test.ts` › «C11 · el pago manual guarda neto e IVA»
- **C12** · Dado el arnés de ensayo de `cobro-contrato.test.ts` (plan `precioMensual: "49000"`) con un adaptador cuyo
  `iniciar` pide `"49000"`, y otro cuyo `cambiarPlan` pide `"49000"` · Cuando se corren los casos «contratar redirige» y
  «cambiar, cancelar y reanudar llaman al proveedor» · Entonces cada caso rechaza con un mensaje que contiene «total con
  IVA»; con el adaptador que pide `"58310"` los dos pasan; y `casosContrato(...)` sigue dando los mismos seis nombres
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «RF-57 · C12 · la batería exige el total con IVA»
- **C13** · Dado el arnés de Mercado Pago de `cobro-mercadopago.test.ts` (plan `precioMensual: "29900"`) · Cuando se
  corren los seis casos de `casosContrato` · Entonces pasan todos, y las peticiones `POST /preapproval` y
  `PUT /preapproval/pre-1` llevan `transaction_amount` = `35581`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «RF-57 · C13 · Mercado Pago pasa la batería con el total»
- **C14** · Dado `SelectorDePlanes` con «Empresa» (`precioMensual: "190000"`) e «Inicial» (`precioMensual: ""`) · Cuando
  se renderiza · Entonces la tarjeta de Empresa tiene un elemento con el texto exacto «+ IVA» después de «$190.000» y
  antes de «al mes» (orden en el documento), y la de Inicial muestra «A convenir» sin «+ IVA»
  · **Verifica:** `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx` › «C14 · selector con + IVA»
- **C15** · Dado `PlanActual` con una cuenta `activa` en el plan Profesional (`precioMensual: "49000"`) · Cuando se
  renderiza · Entonces muestra «$49.000», un elemento «+ IVA» y «al mes», en ese orden; con un plan sin precio muestra
  «A convenir» sin «+ IVA» · **Verifica:** `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx` › «C15 · plan actual con + IVA»
- **C16** · Dado `DialogoCambiarPlan` abierto con plan actual Profesional (`"49000"`) y plan nuevo Empresa (`"190000"`) ·
  Cuando se renderiza · Entonces muestra los textos «$49.000 + IVA al mes» y «$190.000 + IVA al mes»; con un plan nuevo
  sin precio, su resumen dice «A convenir» y no contiene «+ IVA»
  · **Verifica:** `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx` › «C16 · cambiar plan con + IVA»
- **C17** · Dado `DialogoContratar` abierto con perfil completo y el plan Profesional con `precioMensual: "49000"`,
  `precioIva: "9310"` y `precioTotal: "58310"` · Cuando se renderiza · Entonces muestra las filas «Neto mensual» «$49.000»,
  «IVA» «$9.310» y «Total mensual» «$58.310», y no muestra «Monto mensual»
  · **Verifica:** `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx` › «C17 · contratar muestra neto, IVA y total»
- **C18** · Dado el mismo diálogo con un plan con `precioMensual: "49000"` que no trae `precioIva` ni `precioTotal` ·
  Cuando se renderiza · Entonces «Neto mensual» muestra «$49.000» y las filas «IVA» y «Total mensual» muestran «______»
  (ADR-010: nunca se calcula en la pantalla ni se inventa)
  · **Verifica:** `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx` › «C18 · sin IVA ni total, ______»
- **C19** · Dado `ListaPlanes` con Profesional (`"49000"`) y Básico (`""`) · Cuando se renderiza y se abre la edición de
  Profesional · Entonces la lista muestra «$49.000 + IVA» y «A convenir» (sin «+ IVA» en Básico), y la ayuda del campo de
  precio dice «Se mostrará como $49.000 + IVA.»
  · **Verifica:** `capa_estructura_sass/src/plataforma/precio-iva.test.tsx` › «C19 · consola: planes con + IVA»
- **C20** · Dado `DetalleEmpresa` de una empresa en el plan Profesional (`"49000"`) · Cuando se renderiza el resumen y se
  abre la acción «Cambiar plan» · Entonces el dato «Plan» dice «Profesional · $49.000 + IVA al mes» y la opción de
  Profesional en «Nuevo plan» contiene «Profesional · $49.000 + IVA»; un plan sin precio sigue diciendo «A convenir»
  · **Verifica:** `capa_estructura_sass/src/plataforma/precio-iva.test.tsx` › «C20 · consola: detalle de empresa con + IVA»
- **C21** · Dado la rama terminada · Cuando se corre `grep -c -F 'CAPABASE_IVA' capa_estructura_sass/01-diseno-construccion.md`
  · Entonces imprime un número ≥ 1 (hoy imprime 0; es un `.md`, por eso un `grep`)
  · **Verifica:** el comando y su salida.
- **C22** · Dado un operador con sesión, una empresa `A` en el plan `profesional` (`precioMensual: "49000"`) y una empresa
  `B` en el plan `inicial` (`precioMensual: ""`) · Cuando el operador llama `GET /api/plataforma/orgs/:id` de `A` y de `B` ·
  Entonces la de `A` responde 200 con `plan.precioMensual: "49000"`, `plan.precioIva: "9310"` y `plan.precioTotal: "58310"`;
  la de `B`, `plan.precioIva: ""` y `plan.precioTotal: ""`; y los registros de `store.collection("planes")` no tienen las
  claves `precioIva` ni `precioTotal`
  · **Respuesta:** issue.md §Respuestas RF-57 · P2
  · **Verifica:** `capabase_core/test/iva.test.ts` › «C22 · el detalle de la consola entrega el total del plan»
- **C23** · Dado `DetalleEmpresa` de una empresa activa con `plan` Profesional (`precioMensual: "49000"`,
  `precioIva: "9310"`, `precioTotal: "58310"`) · Cuando se abre la acción «Registrar pago manual» · Entonces el campo
  «Monto en CLP» vale `"58310"` y su ayuda dice «$58.310». Con un `plan` con `precioMensual: "49000"` sin `precioTotal`, con
  un plan con `precioTotal: ""` o con `plan: null`, el campo abre vacío (`""`, nunca `"49000"` ni un total calculado en la
  pantalla) y el botón «Registrar pago» está deshabilitado
  · **Respuesta:** issue.md §Respuestas RF-57 · P2
  · **Verifica:** `capa_estructura_sass/src/plataforma/precio-iva.test.tsx` › «C23 · el pago manual propone el total con IVA»
- **C24** · Dado el diálogo de C23 abierto con «Monto en CLP» en `"58310"` y `onRegistrarPago` que no resuelve hasta que
  la prueba lo decide · Cuando el operador borra el monto, escribe `60000`, escribe el motivo «Pago recibido» y hace clic en
  «Registrar pago» · Entonces `onRegistrarPago` se llama una vez con `monto: "60000"` y `motivo: "Pago recibido"`; mientras
  no resuelve, el botón dice «Registrando…», está deshabilitado y un segundo clic no hace otra llamada; si rechaza con
  `Error("Revisa el pago")`, el diálogo sigue abierto, muestra «Revisa el pago» en un `role="alert"` y el botón vuelve a
  «Registrar pago» habilitado (Regla D)
  · **Respuesta:** issue.md §Respuestas RF-57 · P2
  · **Verifica:** `capa_estructura_sass/src/plataforma/precio-iva.test.tsx` › «C24 · el operador cambia el monto propuesto»
- **C25** · Dado `TarjetaPlan` con un plan de `precioMensual: "49000"` y otro con `precioMensual: ""` · Cuando se
  renderiza cada uno · Entonces el primero muestra «$49.000» seguido de un elemento con el texto exacto «+ IVA», y el
  segundo muestra «A convenir» sin «+ IVA» (es la tarjeta de `/precios` y de la portada de venta; `tarjeta-plan.tsx` no
  cambia por esta RF)
  · **Verifica:** `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx` › «C25 · la tarjeta pública sigue con + IVA»

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en las colecciones por empresa `cobros` (dos campos nuevos en cobros nuevos) y
  `suscripciones` (el `monto` de los intentos nuevos); nada al orquestador. Con `CAPABASE_COBRO=mercadopago` y
  credenciales reales, **cada contratación y cada cambio de plan nuevos cobran un 19 % más**: un cobro hecho no se deshace
  desde el repo. El pago manual propuesto también sube un 19 % (C23): el operador lo revisa antes de registrar. Dev no
  tiene datos reales (skill `stack-app`, ADR-048) y los precios siguen sin decidir.
- **Riesgo de pruebas (RO-99):** con 19 % por omisión, las pruebas viejas que esperan el neto en `transaction_amount` o
  que pagan el neto para calzar con un intento o un plan próximo cambian de resultado. Están en §4 con «solo los montos
  esperados»: ajustarlas es parte de la etapa 2 (probador), nunca cambiar lo que miden. Si cae otra no listada, el
  constructor lo avisa como pendiente. `empresas.test.tsx` › «C32 · formularios de las acciones» sigue en verde sin cambio:
  su plan simulado no trae `precioTotal`, el campo abre vacío y la prueba escribe `49000`.
- **Mismo bloque que RF-56:** `planes.ts`, `selector-de-planes.tsx`, `dialogo-contratar.tsx`, `dialogo-cambiar-plan.tsx`,
  `detalle-empresa.tsx`, `lista-planes.tsx`, `planes.test.ts` y `empresas.test.tsx` los cambian las dos RF; el constructor
  junta los dos cambios en el mismo archivo.
- **Nivel esperado: alto** — `capabase_core/src/cobro/**` y `capabase_core/src/plataforma/**` son alto en
  `riesgo.reglas_proyecto` de `factory.config.json`. Nada lo baja; tocar `capabase_core/src/api/**` o `package.json`
  (fuera de alcance) lo dejaría igual.
- **S1** · La tasa se lee de `process.env.CAPABASE_IVA` en cada cálculo (como `CAPABASE_DIAS_PRUEBA`): vale un número
  canónico ≥ 0 con punto decimal («19», «10.5», «0»); vacío o cualquier otro valor → 19, sin aviso. El adaptador y
  `contratar` usan la misma función, así el monto pedido y el del intento coinciden · Fuente: RF-57 · `suscripciones.ts:24`
  · `issue.md:16`.
- **S2** · Redondeo al peso: medio peso o más sube. El total es `neto + iva`, con `iva` = neto × tasa / 100 redondeado ·
  Fuente: RF-57 («redondeado al peso») · `issue.md:16`.
- **S3** · «Las pantallas» son todas las que muestran `precioMensual`: pantalla Plan, `/precios` y la portada (ya cumplen)
  y consola. El IVA y el total los calcula el servidor; la pantalla nunca hace aritmética de montos · Fuente: RF-57 ·
  `CLAUDE.md` (montos con precisión decimal) · ADR-010.
- **S4** · El adaptador de Mercado Pago calcula el total con `conIva` sin cambiar la firma de `ProveedorCobro` (cambiarla
  rompería unas 45 llamadas de pruebas viejas) · Fuente: Grep `iniciar(|cambiarPlan(` en `capabase_core`.
- **S5** · `POR_CONFIRMAR_MP` no gana entradas: Mercado Pago cobra el `transaction_amount` entero en CLP; lo que se compruebe
  con la cuenta real lo anota el responsable en la etapa C del plan de cierre · Fuente: RF-21 · `06-plan-cierre-tandas.md` §5.
- **S6** · El total que propone la consola sale del `plan` de `GET plataforma/orgs/:id` (el plan vigente de la empresa,
  `datos.plan`, como hoy el neto), no de `GET plataforma/plans` ni del `planProximo` · Fuente: `detalle-empresa.tsx:66-69,146`
  · `consola.ts:104` · Respuesta RF-57 · P2 («la consola propone el total con IVA, que es lo que la empresa debe pagar»).

## 7. Preguntas abiertas
Ninguna. Las dos de la vuelta anterior (P1 desglose, P2 monto propuesto) las contestó `issue.md` §Respuestas y están
aplicadas en C3, C10, C11 y C22–C24.

## 8. Fuera de la Spec
- La ampliación de la batería de contrato la pide el issue (`issue.md:16`), no RF-18. Entra al alcance porque solo
  comprueba en las pasarelas lo que RF-57 ya exige («al proveedor de cobro se le pide el total»), sin agregar casos.
- Que la consola proponga el total con IVA en el pago manual no lo dice RF-20 ni RF-41: entra por la Respuesta RF-57 · P2
  de `issue.md`. Conviene que la Spec lo recoja en RF-57 o RF-41 en su próxima versión (no se toca aquí).
- El desglose desde el total con la tasa vigente (Respuesta RF-57 · P1) tampoco está en la Spec; misma nota.
