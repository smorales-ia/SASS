# Spec · tarea 64 · RF-56 · El límite cuenta operaciones (bloque 4 «operaciones como unidad e IVA»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, bloque 4 de 7)

## 1. Objetivo
El cupo mensual del plan (`trabajosMes`) pasa a contar operaciones: un trabajo con sus cotejos y sus salidas es una sola,
y borrar una operación que ya se procesó no devuelve el cupo. Los textos del límite, del aviso de cuota y de las pantallas
de plan, precios y consola nombran la unidad con `pack.branding.jobNoun` («operaciones» en el nicho jurídico). La semilla
del catálogo cambia a los cuatro planes de RF-56. Afecta a admins y editores de cada empresa, a la página pública de
precios y a los operadores de la consola.

## 2. Contexto (fuentes)
- Spec §1.12 · **RF-56** (fila 175, sin ⚠ en el mapa): `trabajosMes` cuenta operaciones; escritura, cotejos e informe
  final (RF-71) son una sola; borrar una operación ya procesada no devuelve el cupo; los textos de RF-12, RF-30 y de las
  pantallas dicen `pack.branding.jobNoun` («operaciones»); semilla nueva `independiente` «Independiente» (10, 1),
  `estudio` «Estudio» (30, 3), `profesional` «Profesional» (100, 10), `empresa` «Empresa» (400, 50), sin precio; una base
  que ya tiene planes no cambia.
- Spec §1.4 · **RF-10** (catálogo y semilla de partida; RF-56 reemplaza explícitamente su semilla, no es un ⚠) ·
  **RF-11** (`CAPABASE_PLAN_PRUEBA`, `profesional` por omisión: sigue existiendo en la semilla nueva) · **RF-12** (402
  `limite_trabajos`, mes calendario de America/Santiago, texto «Llegaste al límite de {n} trabajos de tu plan este mes.
  Puedes cambiar de plan o esperar al próximo mes.»).
- Spec §1.7 · **RF-30**, tabla «Textos de avisos» (línea 112): `cuota_80` · `cuota_100`, cuerpo «{empresa} usó {usados}
  de {limite} trabajos del plan {plan} este mes. Puedes cambiar de plan en {enlace}.».
- Spec §1.9 · RF-40 (franja `cuota`; su texto vive en `capabase_core/src/plataforma/cuenta.ts:67-70`, de una respuesta
  RF-40 · P1) · RF-42 (`/precios`) · Spec §1.14 · RF-71 (informe final «vive en la misma operación de la escritura»).
- Spec §1.1 · RN-06 (textos fijos) · RN-07 (planes y límites son datos).
- ADR-002 (lo común va al núcleo) · ADR-045 (sin términos de rubro en pantallas comunes: la unidad sale del pack) ·
  ADR-050 y `capa_estructura_sass/06-plan-cierre-tandas.md` §4 («Límite del plan: cuenta operaciones; borrar una ya
  procesada no devuelve el cupo») · RO-99 (pruebas viejas) · RO-106 (tres almacenes, mismo contrato).
- Precedente de género: `.fabrica/tareas/27/01-spec-RF-37.md:31` (RF-37 · P2): sin artículo ni adjetivo con género
  pegado al sustantivo del pack.
- Issue #64, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec».
- Código medido (FA-48, 22-dic-2026):
  - `capabase_core/src/plataforma/planes.ts:13-17`: `SEMILLA` con `inicial` (30, 3), `profesional` (150, 10), `empresa`
    (1000, 50); `sembrarPlanes` ya no toca una colección con registros (`capabase.ts:305`).
  - `capabase_core/src/plataforma/limites.ts:27-31`: `trabajosDelMes` = `jobs` de la empresa con `createdAt` en el mes de
    Santiago; un trabajo borrado deja de contar (lo que RF-56 cambia). Mensaje con «trabajos» fijo en `:52`.
  - Los cotejos ya viven dentro del trabajo (`Job.comparisons`, `types.ts:430`; `capabase.ts:1429` `compare` no crea
    trabajo): la premisa «escritura y cotejos son una sola» ya se cumple; falta el borrado.
  - `capabase.ts:827-834` `deleteJob` borra el registro; `:1039-1052` `process` es el único que pone `startedAt`;
    `:1628-1655` `deleteOrg` borra las colecciones de la empresa.
  - `trabajosDelMes` lo usan `cuenta.ts:35` (`GET account`), `consola.ts:89,112` y `tareas/cuota.ts:43`.
  - Textos con «trabajos»: `avisos/textos.ts:22`; `cuenta.ts:69-70` (franja, con «trabajos nuevos»); pantallas
    `componentes/plan/uso-del-plan.tsx:75,78`, `selector-de-planes.tsx:134`, `dialogo-contratar.tsx:163`,
    `dialogo-cambiar-plan.tsx:39`, `publico/tarjeta-plan.tsx:44`, `plataforma/detalle-empresa.tsx:250`,
    `plataforma/lista-planes.tsx:60,154`.
  - Los `mock.pack` de las pruebas de pantallas no traen `jobNoun` (p. ej. `contenedores/configuracion-plan.test.tsx:124`):
    con el respaldo «trabajos» siguen en verde.
  - 25 pruebas del núcleo dependen de la semilla vieja (`inicial`, 150, 1000) o de los textos con «trabajos» (Grep
    `"inicial"` y `\b(150|1000|1\.000)\b` en `capabase_core/test`): se listan en §4 (RO-99).
- Specs hermanas: RF-57 (mismo bloque 4) aún no tiene spec; toca las mismas tarjetas y diálogos de plan (precio + IVA).
  Grep `→ #64` en `.fabrica/tareas/`: nada deja a RF-56.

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
- Pantallas de plan (`/configuracion/plan`), `/precios` y consola (detalle de empresa y catálogo de planes) con la unidad
  del pack; sin `jobNoun` en el pack, «trabajos» (S5).
- Pruebas viejas del núcleo adaptadas a la semilla y a los textos nuevos, sin cambiar lo que miden (RO-99).

**NO**
- Construir el informe final de RF-71 (Spec §1.14): es otra RF y no está en esta tanda (`00-recepcion.md`, tabla de
  bloques); si vive en el mismo trabajo, C4 ya lo cubre.
- Precio neto, «+ IVA» y total al contratar (RF-57, mismo bloque 4 de #64 · Spec §1.12): aquí solo cambia la unidad de
  los límites en esas tarjetas y diálogos.
- Cambiar planes de una base que ya los tiene (dev o producción): lo hace el responsable en la consola (plan de cierre §5 A).
- El texto `trabajo_listo` de RF-30 («El trabajo «{trabajo}»…»), roles («Crea y revisa trabajos.»), suspensión y equipo:
  no hablan del cupo (S3).
- El diálogo de borrar un trabajo no cambia su texto (ver §8).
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
| `capabase_core/src/engine/capabase.ts` | modificar | `deleteJob` deja la marca si `startedAt`; `deleteOrg` borra marcas; pasa el pack a límites, cuenta y cuota |
| `capabase_core/test/operaciones.test.ts` | crear | C1–C11 |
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

Camino de error: C3 (402 literal) y C5. Regla D: esta RF no agrega botones ni mutaciones en pantalla; los botones
existentes conservan su feedback.

## 6. Riesgos y supuestos
- **Riesgo de datos:** `DELETE jobs/:id` de un trabajo procesado escribe una marca en `operaciones_borradas` (sin nombre,
  archivos ni datos personales); `DELETE org` las borra. La semilla nueva solo escribe en una base sin planes: dev y
  producción ya tienen planes y no cambian (el responsable los edita en la consola). Sin escrituras al orquestador.
- **Nivel esperado: alto.** `capabase_core/src/engine/capabase.ts` es riesgo alto por la skill `reglas-proyecto`; el
  resto (plataforma, avisos, tareas, pantallas, pruebas) es bajo. Lo subiría más tocar `src/api/**` o `src/auth/**`.
- **Pruebas viejas (RO-99):** la semilla nueva quita `inicial` y cambia 150/1000; 25 pruebas del núcleo se adaptan (§4)
  creando o usando los planes nuevos sin cambiar lo que miden. Las pruebas de pantallas siguen en verde por el respaldo
  «trabajos». Si otra prueba falla por la semilla, el constructor lo anota en `03-construccion.md` antes de tocarla (FA-128).
- **Mismo bloque que RF-57:** tarjetas y diálogos de plan los cambian las dos RF; el constructor junta ambos cambios.
- **S1** · La semilla nueva queda visible, con `descripcion: ""` y `orden` 1 a 4 en el orden de RF-56, como la actual
  (RF-10 · `planes.ts:13-17`).
- **S2** · «Ya se procesó» = el trabajo tiene `startedAt`, que solo pone `POST jobs/:id/process` (`capabase.ts:1050`).
- **S3** · «Los textos de RF-30» = los que nombran el cupo (`cuota_80`, `cuota_100`); `trabajo_listo` no habla del límite.
- **S4** · Para no pegar un adjetivo con género al sustantivo del pack, «trabajos nuevos» de la franja pasa a «más
  {plural}» (precedente RF-37 · P2 en `.fabrica/tareas/27/01-spec-RF-37.md:31`); en pantallas la unidad empieza con
  mayúscula cuando abre la frase («Operaciones este mes»).
- **S5** · Sin `jobNoun` en el pack (pruebas viejas, mocks), las pantallas dicen «trabajos» como hoy.
- **S6** · El borrado por retención (`purgeExpired`) no deja marca: borra trabajos de meses anteriores.

## 7. Preguntas abiertas
- P1 · ¿El diálogo de borrar una operación procesada avisa que no devuelve el cupo? · **Bloquea:** no · **Se resuelve
  con:** Spec §1.12 RF-56 no lo pide; queda fuera (§8).

## 8. Fuera de la Spec
- Un aviso en el diálogo de borrar sobre el cupo: la Spec no lo pide.
- Migrar planes ya guardados a la semilla nueva: RF-56 lo prohíbe («una base que ya tiene planes no cambia»).
