# Spec · bloque 9/9 · integración (tarea 65)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 9/9 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 65 · INT-1 · Integración de la tanda «cierre 3 · escritura con matrices por mutuaria» (bloque 9)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, paquete `@capabase/estructura` y nicho jurídico) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #65 (tanda, `· solo INT-1`, bloque 9 de 9)
- **Rehecha con las Respuestas del issue** (`issue.md` §Respuestas, DF-047) y con las specs de los bloques 1–8 ya rehechas
  con ellas. Reemplaza entera a la versión de la fase «solo specs». Los criterios conservan su número (las hermanas los
  citan: RF-58 cita C11 y C18; RF-61, C19; RF-62, C4, C7, C8, C10 y C13; RF-63, C1); se agrega C20.

## 1. Objetivo
Probar juntos, sobre un mismo motor y con el pack jurídico real, los caminos que los bloques 1 a 8 construyen por
separado: una operación creada desde la ODE con proyecto y unidad del mantenedor, leída con origen y nivel por dato,
cruzada entre documentos (también los del segundo comprador), revisada con segundo comprador y tipo de cédula, generada
desde la matriz vigente de su mutuaria en una carpeta propia, encontrada en la lista y archivada; la matriz que se sube
con las etiquetas nuevas sin faltantes falsos; y el cobro que, con la suscripción cancelada en la pasarela, responde lo
mismo al reanudar y al contratar. Une además lo que ningún bloque une (§3 SÍ). Lo notan los abogados (editor y admin) del
nicho jurídico y el admin que paga.

## 2. Contexto (fuentes)
- **Specs de la tanda** (todas `Estado: LISTA`, rehechas con las Respuestas y leídas completas el 23-dic-2026):
  `01-spec-RF-58.md` y `01-spec-RF-61.md` (bloque 1), `01-spec-RF-59.md` y `01-spec-RF-60.md` (bloque 2),
  `01-spec-RF-63.md` (3), `01-spec-RF-64.md` (4), `01-spec-RF-65.md` (5), `01-spec-RF-62.md` (6), `01-spec-RF-66.md` (7),
  `01-spec-RF-21.md` y `01-spec-RF-23.md` (8). Cada criterio de abajo cita los que une («RF-xx · Cn»).
- **Spec §1.13** (por el mapa: línea 178, 20 líneas; el ⚠ de RF-58 «retirada» es un falso positivo, ver
  `01-spec-RF-58.md` §2): RN-10, RN-11, RN-12 y RF-58 a RF-66. **Spec §1.6** (línea 73): RF-21 y RF-23. **Spec §1.4**
  RF-13 (línea 62): «toda mutación de trabajos, mantenedores, plantillas y equipo … responde 402» (C5).
- **Pedido:** `issue.md:16` (Notas: supuesto más simple escrito en la spec; solo `muestras/` y datos ficticios; lo
  genérico en el núcleo; el nicho genérico sigue igual; los datos guardados abren sin migración; 375 px) y `issue.md:17`
  (cobro (a)–(d)). Sin adjuntos.
- **Respuestas** (`issue.md:19-31`), cada una con dónde manda aquí:
  - **INT-1 · P1** (`issue.md:31`): «Una etiqueta derivada da por presente el campo del que sale y no aparece como
    faltante» → S4, C11 y C20 (reemplaza la S4 anterior, que dejaba `comprador.tipoCedula` como faltante).
  - **RF-64 · P2** (`issue.md:24`): se comparan RUT, nombre y estado civil del segundo comprador; lo que las reglas fijas no
    distinguen no se avisa → C9 (antes estaba en el NO).
  - **RF-23 · P1** (`issue.md:30`): en `pago_pendiente` con la suscripción cancelada en la pasarela se contrata de
    inmediato; en `activa` se espera hasta `periodoFin` con un 409 que dice la fecha → C6 (b) y (c) (antes estaba en el NO).
  - **RF-21 · P1** (`issue.md:29`): al contratar un plan manual desde `suspendida (impago)` se anula también la pagada →
    C6 (a).
  - **RF-65 · P2** (`issue.md:26`): un dato de nivel bajo exige confirmación aunque su `confidence` sea 0.7 o más → C7 (4).
  - **RF-66 · P1** (`issue.md:27`): solo el lector local antes de crear la operación → C7 (1), C12 y C13 usan
    `proposeFromFile`, que no llama al `gateway`.
  - **RF-61 · P1** (`issue.md:22`): bancos alzantes y apoderados solo se mantienen → §3 NO.
  - RF-58 · P1/P2, RF-64 · P1, RF-65 · P1 y RF-66 · P2 fijan textos que esta spec usa tal cual (C4, C9, C13); no cambian
    nada más aquí.
- **Lo que las hermanas dejan a esta** (Grep `INT-1` y `→ #65` en `01-spec-RF-*.md`, 23-dic-2026):
  - `01-spec-RF-60.md` §3 NO (líneas 74-76): «la regla de "faltan" que da por presente el campo de origen de una etiqueta
    derivada (→ #65 RF-58, bloque 1, e INT-1, bloque 9 …)»; §6 deja la tabla de etiquetas y su campo de origen.
  - `01-spec-RF-58.md` §3 NO (líneas 75-77): no declara en `derivedTags` las `*.cedulaTexto` ni las `comprador2.*`; §6
    «Para el bloque 2 y la integración (INT-1)» pide sumarlas a `derivedTags` de `escritura`.
  - `01-spec-RF-59.md` §6 (líneas 256-259): «una etiqueta derivada que arma este bloque … da por presente el campo del que
    sale; cómo calza lo prueba INT-1».
  - Ninguna de las tres tiene en su SÍ el registro de esas etiquetas en `derivedTags`: entra al SÍ de esta (C20, fila de
    `lib/pack.ts` en §4). No es «alcance sin dueño»: RF-60 lo deja con nombre a INT-1 y la Respuesta INT-1 · P1 lo pide.
  - `01-spec-RF-21.md` y `01-spec-RF-23.md` se reparten (a)/(c) y (b)/(d) de `issue.md:17` y la guarda de `contratar.ts`
    (RF-23 · P1); nada queda sin dueño.
  - `01-spec-RF-64.md` ya trae la fila de `solo-lectura.test.ts` y el 402 de su ruta (C27, S9) y `01-spec-RF-59.md` la
    cédula del segundo comprador en la plantilla (§3 SÍ, C15): las filas condicionales que la versión anterior ponía aquí
    para eso salen de §4.
- **Código medido (FA-48), 23-dic-2026.** Ningún bloque construido (fase de specs):
  - `capabase_core/test/solo-lectura.test.ts:217` fija `toHaveLength(24)` y arma la lista desde `RUTAS`
    (mutaciones con sesión de `jobs`, `catalogs`, `templates` y `team`). Suman RF-58 · C8 (2), RF-63 · C11 (1), RF-64 · C27
    (1) y RF-66 · C7 (1): la cuenta final es 29. `PATCH jobs/:id` (archivar, RF-62) ya existe (`rutas.ts:109`).
  - `capabase_core/src/engine/capabase.ts`: acciones de la bitácora del trabajo «creado», «archivos agregados», «proceso
    iniciado», «datos leídos», «revisión», «aprobado» y «generado».
  - `capausuario_nicho_juridico/tests/flujo-escritura.test.ts:58-67`: las correcciones de la revisión de muestra; `:69-72`
    confirma todo lo pendiente.
  - `capausuario_nicho_juridico/lib/pack.ts:28,31`: `comprador.rut` (alias «RUT») y `comprador.estadoCivil` (alias
    «Estado Civil»); `:378`: tipo `certificado` con keywords «certificado», «matrimonio», «nacimiento».
  - `capausuario_nicho_juridico/scripts/generar-muestras.mjs:26-28`: todas las muestras salen de un solo `MUESTRA`
    (comprador «CAMILA ANDREA ROJAS MUÑOZ», RUT 15.678.234-3): son coherentes entre sí.
  - `capabase_core/test/cobro-mercadopago.test.ts`: reloj fijo `T` = `2026-12-05T15:00:00.000Z` (`:68`, `:278-281`), base
    simulada «MP» = `https://mp.ejemplo.test` (`:70`) y los ayudantes `mundo`, `fijarSub`, `intento`, `preEn`, `putOk`,
    `subDe`, `subscribe` (`:211-276`).
  - `capausuario_nicho_juridico/middleware.ts`: todo lo que no es público pide sesión.
  - El nicho no tiene entorno DOM (`package.json` sin `jsdom`); sí `docx`, `exceljs` y `pdfkit`. Arneses de referencia:
    `capausuario_nicho_juridico/tests/flujo-escritura.test.ts` y `capausuario_nicho_juridico/cierre2-integracion.test.ts`.
- **Skills:** `reglas-proyecto` (pruebas del núcleo en `capabase_core/test/`; mensajes canónicos; `src/engine/**` y
  `src/api/**` riesgo alto) · `stack-app` (375 px, primitivas y tema) · `plataforma-datos` y `plataforma-automatizacion`
  vacías: el rastro de cada paso es `job.audit` (S2).
- ADR-002 · ADR-009 · ADR-010 · ADR-045 · RO-86 · RO-99 · RO-118.

## 3. Alcance
**SÍ**
- Tres archivos de prueba de integración: uno nuevo del núcleo (pack de prueba sin términos de un rubro), un `describe`
  nuevo en la prueba de Mercado Pago que ya usa el bloque 8, y uno nuevo del nicho jurídico con su pack real.
- **Estados:** C1–C3, C6, C7, C9, C10, C12, C13. **Permisos:** C4, C5, C16. **Navegación:** C15. **Documentos:** C8, C11,
  C14, C20. **Coherencia de la tanda:** C17–C19.
- **Unir RF-58 con RF-59 y RF-60 (Respuesta INT-1 · P1):** la plantilla `escritura` declara en `derivedTags` las
  etiquetas derivadas que agregan los bloques 2 (`*.cedulaTexto`, el régimen en `fiador.estadoCivilTexto` y los gemelos
  `comprador2.*` de las derivadas del primer comprador), así al subir una matriz su campo de origen no sale en «faltan»
  (C11, C20).
- **Unir RF-58 con RF-60 en «sobran»:** las etiquetas `<campo rut>_palabras` que arma el núcleo no salen en `extraTags` al
  subir una matriz (C11; fila condicional de `matrices.ts` en §4).
- **Unir RF-64 · P2 con el pack real:** los certificados del segundo comprador se cruzan entre sí con la etiqueta de
  RF-59 y se resuelven al elegir (C9).
- **Unir RF-21 con RF-23 · P1 en el mismo motor de Mercado Pago:** reanudar y contratar responden lo mismo en cada estado
  con la suscripción cancelada en la pasarela (C6).

**NO**
- Rehacer un bloque o repetir sus criterios uno por uno: cada bloque los prueba en su archivo. Un criterio de aquí que
  falla por un bloque se informa como de ese bloque (S6), salvo lo del SÍ de arriba.
- Rutas, textos, colecciones o dependencias nuevas; cambios de `package.json`, lockfile, `middleware.ts` o `next.config.ts`.
- Cambiar la regla genérica de «faltan» y «sobran» de `matrices.ts` (es de RF-58 · S4); aquí solo se declaran las
  etiquetas del nicho y, si hiciera falta, se reconocen las `_palabras` de un campo `rut`.
- Elegir bancos alzantes o apoderados en la operación (Respuesta RF-61 · P1, `issue.md:22`).
- Leer con IA antes de crear la operación (Respuesta RF-66 · P1, `issue.md:27`).
- Pruebas de pantalla con DOM en el nicho (sin `jsdom`; agregarlo es una dependencia nueva): las pantallas se miden por
  su fuente (C15) y su lógica ya está en los `lib/*.test.ts` de cada bloque.
- Matrices reales del cliente (RN-12; plan `capa_estructura_sass/06-plan-cierre-tandas.md` §5 C).
- El nicho genérico, editar las specs de los bloques o la Spec (`docs/_md/`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-escritura.test.ts` | crear | C1–C5 |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | `describe` «#65 INT-1» con C6 (usa los ayudantes de las líneas 211-276) |
| `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` | crear | C7–C16 y C20 |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `derivedTags` de `escritura` suma las derivadas de RF-59 y RF-60 (C11, C20); si el bloque 2 ya las dejó, no cambia |
| `capabase_core/src/plantillas/matrices.ts` | modificar | solo si `{<campo rut>_palabras}` sale en `extraTags` al subir una matriz (C11; RF-58 S4 con RF-60 §6) |

C17–C19 se miden con comandos. Si otro archivo hace falta para unir, el constructor lo avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 65`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (los de toda la tanda) y de la carpeta de la tarea · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (la plantilla del nicho no es copia de producción).

**Datos del núcleo (C1–C5)**, todos inventados (RO-86): `Capabase` con `MemoryStore`, `LocalStorage` en una carpeta
temporal y `LocalGateway`. Pack de prueba sin términos de un rubro = el de `01-spec-RF-64.md` §5 completo (tipos `orden`,
`resumen`, `certificado` y `otro`, con keywords iguales al id y nombres «Orden de prueba», «Resumen de prueba»,
«Certificado de prueba» y «Otro de prueba»; sus campos `cliente.nombre`, `cliente.rut`, `fiador.rut`, `precio`, `tasa`,
`estadoCivil`, `cliente2.tiene`, `cliente2.nombre`, `cliente2.rut` y `cliente2.estadoCivil`; su `crossCheck` con
`identityField: "cliente.rut"` y `people`) más los mantenedores `emisores` (título `nombre`; campos `nombre` y `rut`) con
«Emisor Uno» (`rut` 76.543.210-3) y `lugares` (título `nombre`) con «Lugar Uno», y una plantilla fija `doc`
(`review: "required"`, todos esos campos, `requires` de los dos mantenedores con rótulos «Emisor» y «Lugar»,
`matrixBy: { catalog: "emisores", optionalCatalog: "lugares" }`, `intake: { titleField: "cliente.nombre", groupField:
"cliente.rut" }` y `renderBlocks` simple). Empresa A «Empresa Prueba» con `admin@prueba.test`, `editor@prueba.test` y
`lector@prueba.test`; empresa B «Otra Prueba» con `admin-b@prueba.test` y `editor-b@prueba.test`. Todo trabajo se crea con
«Emisor Uno» y «Lugar Uno». Las rutas se llaman por `createHandlers(app)` con la cookie de la sesión y `Origin`. «Sin
cookie» responde 401 `{ "error": "Tu sesión terminó. Vuelve a entrar." }`.

*Núcleo*
- **C1** · Dado un trabajo de A con `orden.txt` = «Orden\nPrecio: 2.400,00 UF» y `notas.txt` = «Precio: 2.450,00 UF»,
  agregados por el editor y procesados hasta `pendiente_revision` · Cuando el editor pide
  `PATCH jobs/:id/files/<id de notas.txt>` con `{ "documentType": "resumen" }` y vuelve a procesar
  (`POST jobs/:id/process`) hasta `pendiente_revision` · Entonces:
  - antes del `PATCH`, `job.crossChecks` es `[]` y ningún aviso tiene `code` «cruce»;
  - después, `notas.txt` tiene `documentType: "resumen"` y `documentTypeManual: true`; `job.crossChecks` tiene una sola
    entrada, `field: "precio"`, con los valores «2400» de `orden.txt` y «2450» de `notas.txt`; `job.issues` trae un aviso
    `level: "error"`, `code: "cruce"`, `field: "precio"`;
  - `job.audit` trae «tipo de archivo corregido» con `detail` «notas.txt: Resumen de prueba» y, después, «proceso iniciado».

  · **Integración:** estados — une RF-63 · C5 y C7 con RF-64 · C1, C4 y S8 (el tipo corregido a mano es el que cruza)
  · **Verifica:** `capabase_core/test/integracion-escritura.test.ts` › «C1 · el tipo corregido a mano entra al cruce de documentos»
- **C2** · Dado (a) un trabajo de A con los dos archivos de `01-spec-RF-64.md` C2 (`orden.txt` con «Precio: 2.400 UF»,
  «Nombre: MARÍA PÉREZ SOTO», «RUT: 12.345.678-5», «Tasa: 4,5%»; `resumen.txt` con «Precio: 2.400,00 UF», «Nombre:
  María  Pérez Soto», «RUT: 12345678-5», «Tasa: 4,50%») y (b) otro igual con «Precio: 2.450,00 UF» en `resumen.txt` ·
  Cuando cada uno se procesa hasta `pendiente_revision` y, en (b), el editor pide `PATCH jobs/:id/fields` con
  `{ "changes": { "precio": { "value": "2450" } } }` · Entonces:
  - en (a) `job.crossChecks` es `[]` y `precio`, `cliente.nombre`, `cliente.rut` y `tasa` tienen `level: "alto"`;
  - en (b), antes de elegir, `job.crossChecks` tiene solo la entrada `precio`, `job.fields.precio.level` es «medio»,
    `job.fields["cliente.rut"].level` es «alto» y hay un aviso `code: "cruce"`;
  - en (b), después de elegir, `job.fields.precio` tiene `value` «2450» y `origin: "user"`, la entrada `precio` de
    `crossChecks` tiene `chosen.value` «2450» y `chosen.by` «editor@prueba.test», y ningún aviso tiene `code` «cruce».

  · **Integración:** estados — une RF-64 · C2, C4 y C5 con RF-65 · C2, C4, C5 y S4 (lo que el cruce da por igual, el
  nivel lo da por acuerdo, y al revés)
  · **Verifica:** `capabase_core/test/integracion-escritura.test.ts` › «C2 · cruce y nivel usan la misma igualdad»
- **C3** · Dado un trabajo de A sin archivos e `informe.pdf` de 3 páginas hecho con `pdfkit`: la página 1 con «Nombre: Ana
  Prueba» y la página 3 con «Precio: 2.400,00 UF», cada una seguida tres veces de la línea «Texto de relleno inventado
  para esta prueba.», y la página 2 sin texto · Cuando el editor lo sube por `POST jobs/:id/files` y se procesa hasta
  `pendiente_revision` · Entonces la subida responde 200 con `rejected` vacío; el archivo queda con `readStatus: "leido"`
  y `unreadablePages: [2]`; `job.fields.precio` tiene `value` «2400», `sourceName` «informe.pdf», `page` 3 y `level`
  «alto»; y `job.fields["cliente.nombre"]` tiene `page` 1
  · **Integración:** estados — une RF-63 · C1 y C8 con RF-65 · C1, C4 y S5 (los dos cambian la lectura de PDF: RF-63 en
  `readers/index.ts`, RF-65 con sus marcas `[Página N]`)
  · **Verifica:** `capabase_core/test/integracion-escritura.test.ts` › «C3 · la página sin leer y la página del dato salen del mismo PDF»
- **C4** · Dado en A una matriz `borrador` M1 de `doc` para «Emisor Uno» subida por su admin, y un trabajo J en
  `pendiente_revision` con los dos archivos de `01-spec-RF-64.md` C6 (`orden.txt` con «RUT: 12.345.678-5» y
  `certificado.txt` con «RUT: 11.111.111-1»: el certificado queda como insumo de otra persona) · Cuando se hacen estas
  llamadas, primero las que deben rechazarse y después las permitidas · Entonces:

  | Llamada | lector A | editor A | admin o editor de B | sin cookie | permitida |
  |---|---|---|---|---|---|
  | `GET templates/doc/matrices` | 200 con M1 | 200 con M1 | admin B: 200 sin M1 | 401 | — |
  | `POST templates/doc/matrices` (Word válido, `emisores` = «Emisor Uno») | 403 | 403 | — | 401 | — |
  | `PATCH templates/doc/matrices/<M1>` `{ "status": "vigente" }` | 403 | 403 | admin B: 404 | 401 | admin A: 2xx |
  | `PATCH jobs/<J>/files/<orden.txt>` `{ "documentType": "orden" }` | 403 | — | editor B: 404 | 401 | editor A: 200 |
  | `POST jobs/<J>/files/<certificado.txt>/confirm-identity` `{ "reason": "Motivo de prueba" }` | 403 | — | editor B: 404 | 401 | editor A: 2xx |
  | `PATCH jobs/<J>` `{ "archived": true }` | 403 | — | editor B: 404 | 401 | editor A: 200 |
  | `POST templates/doc/intake` (`file` = `orden.txt`) | 403 | — | — | 401 | editor A: 200 |

  - todo 403 trae `{ "error": "Tu rol no permite esta acción" }`;
  - después de las rechazadas y antes de las permitidas: M1 sigue `borrador`, `GET templates/doc/matrices` de A trae
    las mismas matrices, J no tiene `archivedAt`, `certificado.txt` no tiene `identityConfirmed`, `orden.txt` no tiene
    `documentTypeManual` y `J.audit` tiene el mismo largo;
  - después de las permitidas: M1 está `vigente`, `certificado.txt` tiene `identityConfirmed.by` «editor@prueba.test» y
    J tiene `archivedAt`.

  · **Integración:** permisos — une RF-58 · C4 y C7, RF-63 · C6 y C11, RF-64 · C9 y C13, RF-62 · C7 y RF-66 · C6 y C8
  · **Respuesta:** issue.md §Respuestas RF-64 · P1 (el 403 de `confirm-identity` es el de C9 de RF-64)
  · **Verifica:** `capabase_core/test/integracion-escritura.test.ts` › «C4 · roles y empresa en las rutas nuevas de la tanda»
- **C5** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` con la tanda construida · Cuando se filtran las que tienen
  `sesion`, y se corre `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts test/solo-lectura.test.ts` ·
  Entonces:
  - las de `sesion` contienen, sin `operador`, `GET templates/:id/matrices`, `POST templates/:id/matrices`,
    `PATCH templates/:id/matrices/:matriz`, `PATCH jobs/:id/files/:archivo`, `POST jobs/:id/files/:archivo/confirm-identity`
    y `POST templates/:id/intake`;
  - el comando termina con código 0, con «C1 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas y
    equipo responde 402» en verde;
  - `grep -c "toHaveLength(29)" capabase_core/test/solo-lectura.test.ts` imprime `1` y
    `grep -c '"POST jobs/:id/files/:archivo/confirm-identity"' capabase_core/test/solo-lectura.test.ts` imprime `1`
    (hoy `0` y `0`).

  · **Integración:** permisos — une RF-58 · C7 y C8, RF-63 · C11, RF-64 · C13 y C27 y RF-66 · C7 y C8 con RF-13 (Spec
  §1.4) y RO-118 (las cuatro sumas a la cuenta de solo lectura dan 24 + 2 + 1 + 1 + 1)
  · **Verifica:** `capabase_core/test/integracion-escritura.test.ts` › «C5 · RUTAS final de la tanda», el comando y los dos `grep`

*Cobro* (en `capabase_core/test/cobro-mercadopago.test.ts`, con sus ayudantes `mundo`, `fijarSub`, `intento`,
`simular`, `preEn`, `putOk`, `subDe`, `subscribe` y `llamar`; reloj fijo `T`; base simulada «MP»; «Reanudar» = `POST
/api/account/resume` y «Cuenta» = `GET /api/account`, con la cookie de Ana. Textos de `01-spec-RF-23.md` §5:
`VOLVER` = `{"error":"Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar. Vuelve a contratar
un plan."}` y `HASTA(f)` = `{"error":"Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar.
Podrás contratar un plan desde el ` + f + `."}`)
- **C6** · Dado el Motor MP con A en tres casos, todos con `proveedor: "mercadopago"`, `suscripcionExterna: "pre-P"` y
  `suscripcionExternaCancelada: "pre-P"`:
  - (a) `mundo({ estado: "suspendida", suspendidaPor: "impago" })` con `intentos: [intento("pre-A", "inicial")]` y
    `simular` con «pre-P cancelada», «pre-A pendiente» y «PUT pre-A ok»;
  - (b) `mundo({ estado: "pago_pendiente" })` con `morosaDesde: "2026-12-03T12:00:00.000Z"` e `intentos:
    [intento("pre-P", "inicial", { pagado: true }), intento("pre-A", "inicial")]`, y `simular` con «pre-A pendiente» y
    «PUT pre-A ok» (sin rutas para `pre-P`);
  - (c) `mundo()` con `estado: "activa"`, `cancelarAlFinal: true`, `periodoInicio: "2026-12-01T12:00:00.000Z"`,
    `periodoFin: "2027-01-10T12:00:00.000Z"` e `intentos: [intento("pre-A", "inicial")]`, y `simular` con «pre-A
    pendiente» y «PUT pre-A ok».

  · Cuando Ana pide, en ese orden, Cuenta, Reanudar y `POST /api/account/subscribe { "planId": "empresa" }` · Entonces:
  - en (a), Reanudar responde 409 con el cuerpo igual a `VOLVER` y `fetch` no recibió ninguna llamada hasta ahí;
    `subscribe` responde 200 con `tipo: "instrucciones"`, entre sus llamadas a `fetch` están `GET MP/preapproval/pre-A` y
    `PUT MP/preapproval/pre-A` con `{ "status": "canceled" }` y no hay ningún `PUT MP/preapproval/pre-P` ni
    `POST MP/preapproval`; `subDe(w)` queda `estado: "suspendida"`, `suspendidaPor: "impago"`, `planProximo: "empresa"`, y
    `pre-A` tiene `anulado: true`;
  - en (b), Cuenta responde 200 con `volverAContratar: true`; Reanudar responde 409 con el cuerpo igual a `VOLVER` y
    `fetch` no recibió ninguna llamada hasta ahí; `subscribe` responde 200 con `tipo: "instrucciones"`, las llamadas a
    `fetch` son exactamente `GET MP/preapproval/pre-A` y `PUT MP/preapproval/pre-A`, ninguna URL contiene `pre-P`, y
    `subDe(w)` queda con `planProximo: "empresa"`, `suscripcionExternaCancelada: "pre-P"` y `pre-A` con `anulado: true`;
  - en (c), Cuenta responde 200 sin la clave `volverAContratar`; Reanudar y `subscribe` responden los dos 409 con el
    cuerpo igual a `HASTA("10 de enero de 2027")`; `fetch` no recibió ninguna llamada; `subDe(w)` sigue `estado:
    "activa"` sin `planProximo` y `pre-A` sin `anulado`.

  · **Integración:** estados — une RF-23 · C1, C2, C5, C6, C7 y C9 con RF-21 · C1, C4 y C7 (el 409 de reanudar y el de
  contratar dicen lo mismo en cada estado, y cuando se puede contratar un plan manual se anula lo vivo sin tocar otra vez
  la suscripción ya cancelada)
  · **Respuesta:** issue.md §Respuestas RF-23 · P1 ((b) y (c)) y RF-21 · P1 ((a))
  · **Pedido:** `issue.md:17` (a) y (b)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#65 INT-1 · C6 · con la suscripción cancelada en el proveedor, reanudar y contratar responden lo mismo en impago, en mora y activa»

**Datos del nicho (C7–C16 y C20)**, con `capausuario_nicho_juridico/lib/pack.ts` real: `Capabase` con `MemoryStore`,
`LocalStorage` temporal y `LocalGateway` (sin IA ni red); «Empresa Prueba» registrada con `app.register` por su admin
`admin@prueba.test`. **M** = la mutuaria de la semilla («Administradora de Mutuos Ejemplo S.A.»). **P** = el proyecto de
la semilla («Condominio Los Aromos Etapa 1») editado por el admin (`PATCH catalogs/proyectos/:id` o el método del
motor) con `vendedor` «Inmobiliaria Prueba SpA», `vendedorRut` «76.111.111-6» y `unidades`
`[{ "unidad": "Lote 55", "direccion": "Pasaje Prueba 123", "rol": "999-55" }]` (RF-61 · C14). **M1** = la matriz que
el admin sube con `capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx` (la regenerada por los
bloques 1 y 2) para M sin proyecto y deja `vigente` (RF-58 · C25; por `POST templates/escritura/matrices` o el método
del motor). **Muestras** = los 4 archivos de `muestras/Operación de ejemplo` que no empiezan con «Borrador» ni
«Inscripciones». **Revisión de muestra** = las correcciones de `tests/flujo-escritura.test.ts:58-67` salvo
`inmueble.unidad`, más `comprador.tipoCedula` «Nacional», y después confirmar todo lo pendiente. **P2** = el segundo
comprador de `01-spec-RF-59.md` §5 (`comprador2.tiene` «true», `.nombre` «PEDRO PRUEBA DOS», `.rut` «12.345.678-5»,
`.genero` «Masculino», `.nacionalidad` «chileno», `.estadoCivil` «Soltero(a)», `.profesion` «profesor», `.domicilio`
«Calle Inventada 123», `.comuna` «Rancagua») más `.tipoCedula` «De extranjería». `MOTIVO_CLAVE` = «El archivo está
protegido con contraseña. Quítale la clave y vuelve a subirlo.» Las rutas, por `createHandlers(app)` con la cookie del
admin, o el método del motor que las atiende.

*Nicho jurídico*
- **C7** · Dado M, P y M1 · Cuando el admin (1) llama `app.proposeFromFile(s, "escritura", <ODE de muestra>)`; (2) crea la
  operación con `name` = `title` de la propuesta, `selections` `{ mutuarias: M, proyectos: P }` y `selectionRows`
  `{ "proyectos.unidades": "Lote 55" }`; (3) agrega las muestras con `app.addFiles`; (4) procesa hasta
  `pendiente_revision`; (5) aplica la revisión de muestra; (6) aprueba y espera `generada`; (7) archiva con
  `PATCH jobs/:id` `{ "archived": true }` · Entonces:
  - (1) la propuesta trae `group` «15.678.234-3», `title` «CAMILA ANDREA ROJAS MUÑOZ» y `selections` `{}`;
  - (3) `rejected` es `[]` y `job.files` tiene 4 archivos;
  - (4) `vendedor.nombre` «Inmobiliaria Prueba SpA», `inmueble.direccion` «Pasaje Prueba 123» e `inmueble.rol` «999-55»
    tienen `origin: "catalog"` y no tienen `level` ni `page`; todo campo con `origin: "heuristic"` y valor no nulo tiene
    `level` «alto», «medio» o «bajo»; todo campo con `level` «bajo» y `requiresConfirmation: false` es un campo con
    `showIf` en `pack.fields` cuyo `job.fields[showIf.key].value` no es `showIf.equals` (inactivo); `job.crossChecks` es
    `[]` y ningún aviso tiene `code` «cruce» ni «otra-persona»;
  - (5) `app.pendingApproval(job)` es `{ unconfirmed: [], errors: [] }`;
  - (6) `job.outputs[0].matrix` es `{ id: <id de M1>, version: 1, hash: <hash de M1> }`; `job.outputs[0].deliveredTo`
    termina en «/Operaciones individuales/CAMILA ANDREA ROJAS MUÑOZ/Compraventa CAMILA ANDREA ROJAS MUÑOZ.docx»; y el
    Markdown de la escritura contiene «Inmobiliaria Prueba SpA», «Pasaje Prueba 123», «999-55» y «empleada, cédula
    nacional de identidad número 15.678.234-3»;
  - (7) `GET jobs` no la trae, `GET jobs?archived=1` sí, y las acciones de `job.audit` contienen, en este orden y no
    necesariamente seguidas, «creado», «archivos agregados», «proceso iniciado», «datos leídos», «revisión», «aprobado»,
    «generado» y «archivada».

  · **Integración:** estados — une RF-66 · C13 con RF-61 · C6, C7 y C14, RF-65 · C4, C16 y S6, RF-64 · C15 y C16, RF-60 ·
  C5, RF-58 · C9 y C25 y RF-62 · C5 y C8 (las muestras, coherentes entre sí, no dan cruces falsos: S7)
  · **Respuesta:** issue.md §Respuestas RF-65 · P2 ((4): el dato bajo activo pide confirmación) y RF-66 · P1 ((1): solo el
  lector local)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C7 · de la ODE a la escritura archivada»
- **C8** · Dado el motor de C7 (con la de C7 ya generada y archivada) · Cuando el admin crea otra operación con el mismo
  `name` «CAMILA ANDREA ROJAS MUÑOZ», M y P, sin `selectionRows`, le agrega las muestras, la procesa, aplica la revisión
  de muestra con `comprador.tipoCedula` «De extranjería» y P2, confirma lo pendiente y la aprueba hasta `generada` ·
  Entonces:
  - la operación tiene `folderSuffix` igual a su `code` y `outputs[0].deliveredTo` termina en «/CAMILA ANDREA ROJAS MUÑOZ
    (<code>)/Compraventa CAMILA ANDREA ROJAS MUÑOZ y PEDRO PRUEBA DOS.docx»; el archivo que dejó C7 en su carpeta sigue
    con los mismos bytes;
  - `outputs[0].matrix.id` es el de M1;
  - el Markdown de la escritura contiene «empleada, cédula de identidad para extranjeros número 15.678.234-3» y su
    párrafo que contiene «ante mí» contiene «PEDRO PRUEBA DOS» y «cédula de identidad para extranjeros número
    12.345.678-5»;
  - el borrador del informe (`outputs[1]`, formato «md») contiene «I. Deudores» y «PEDRO PRUEBA DOS», y el `fileName` de
    `app.renderOutput` empieza con «Informe final (borrador) CAMILA ANDREA ROJAS MUÑOZ y PEDRO PRUEBA DOS».

  · **Integración:** documentos — une RF-58 · C9, RF-59 · C5, C10, C11 y C15, RF-60 · C2 y C5 y RF-62 · C8 y S6 (S3)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C8 · la segunda escritura del mismo comprador sale con los dos compradores en su carpeta»
- **C9** · Dado M, P y una operación de M y P con las muestras y, agregados después de ellas, `Certificado de matrimonio
  prueba.txt` = «Certificado de matrimonio\nRUT: 12.345.678-5\nEstado Civil: Casado(a)» y `Certificado de nacimiento
  prueba.txt` = «Certificado de nacimiento\nRUT: 12.345.678-5\nEstado Civil: Soltero(a)», procesada hasta
  `pendiente_revision` · Cuando el admin (1) revisa `comprador2.tiene` «true», `comprador2.nombre` «PEDRO PRUEBA DOS» y
  `comprador2.rut` «12.345.678-5» y (2) después revisa `comprador2.estadoCivil` «Soltero(a)» · Entonces:
  - antes de (1), los dos certificados tienen `documentType` «certificado» e `identityValue` «12.345.678-5»; `job.issues`
    trae dos avisos `code: "otra-persona"`, uno con el `fileId` de cada certificado; `job.crossChecks` no tiene entrada
    `comprador.estadoCivil` ni `comprador2.estadoCivil`;
  - después de (1), ningún aviso tiene `code` «otra-persona» y ningún certificado tiene `identityConfirmed` (no hizo falta
    confirmarlos); `job.crossChecks` sigue sin `comprador.estadoCivil` y tiene la entrada `comprador2.estadoCivil`, sin
    `chosen`, con los valores «Casado(a)» y «Soltero(a)»; y `app.pendingApproval(job).errors` contiene «Estado civil del
    segundo comprador: los documentos no coinciden (Casado(a) en Certificado de matrimonio prueba.txt; Soltero(a) en
    Certificado de nacimiento prueba.txt). Elige el valor que corresponde.»;
  - después de (2), la entrada `comprador2.estadoCivil` tiene `chosen.value` «Soltero(a)» y `chosen.by`
    «admin@prueba.test», y ningún aviso tiene `code` «cruce».

  · **Integración:** estados — une RF-59 · C1 (el RUT del segundo comprador es un campo `rut` y su etiqueta dice «del
  segundo comprador») con RF-64 · C6, C15, C25, C26 y S5 (los documentos del segundo comprador dejan de ser de otra
  persona y cruzan sus propios datos)
  · **Respuesta:** issue.md §Respuestas RF-64 · P2 y RF-64 · P1 (texto del aviso)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C9 · los certificados del segundo comprador se cruzan entre sí y no son de otra persona»
- **C10** · Dado el motor de C7 y C8 (la de C7 archivada y la de C8 generada con P2) · Cuando el admin pide
  `GET jobs?q=123456785`, `GET jobs?q=pedro prueba` y `GET jobs?q=<code de la de C8>` (o `app.listJobs` con esos `q`) ·
  Entonces cada respuesta trae `total` 1 y el único ítem es la de C8, con `listValues`
  `{ "comprador2.tiene": "true", "comprador2.nombre": "PEDRO PRUEBA DOS" }` y `selectionTitles`
  `{ "mutuarias": "Administradora de Mutuos Ejemplo S.A.", "proyectos": "Condominio Los Aromos Etapa 1" }`; y
  `filaOperacion(<ese ítem>)` de `lib/lista-operaciones.ts` da `comprador` «CAMILA ANDREA ROJAS MUÑOZ y PEDRO PRUEBA DOS»,
  `mutuaria` «Administradora de Mutuos Ejemplo S.A.», `proyecto` «Condominio Los Aromos Etapa 1» e `identificador` igual
  a su `code`
  · **Integración:** estados — une RF-59 · C1 con RF-62 · C1, C4, C5, C14 y C15 (el servidor busca y resume; la lista
  muestra)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C10 · el segundo comprador se busca y se muestra en la lista»
- **C11** · Dado M · Cuando el admin sube como matriz de M (a) `plantillas/escritura-compraventa-mutuo.docx` y (b) un
  Word armado en la prueba con `docx` cuyo único párrafo es «{comprador.cedulaTexto} {comprador.rut_palabras}
  {comprador2.nombre} {comprador2.cedulaTexto} {comprador2.rut_palabras} {fiador.regimen} {fiador.conyugeRut_palabras}
  {mandatario.cedulaTexto}» · Entonces las dos responden 201 con `extraTags: []`;
  - en (a) `missingTags` no contiene `comprador.tipoCedula`, `comprador.conyugeTipoCedula`, `fiador.tipoCedula`,
    `fiador.regimen`, `mandatario.tipoCedula`, `comprador2.tipoCedula`, `comprador2.genero` ni `comprador2.estadoCivil`;
  - en (b) `missingTags` no contiene `comprador.tipoCedula`, `comprador.rut`, `comprador2.nombre`, `comprador2.rut`,
    `comprador2.tipoCedula`, `fiador.regimen`, `fiador.conyugeRut` ni `mandatario.tipoCedula`, y sí contiene
    `comprador.nombre` (que ninguna etiqueta del Word cubre).

  · **Integración:** documentos — une RF-58 · C1, C5, C27 y S4 con RF-59 · C1, C9 y C15 y RF-60 · C2, C4, C6, C9, C10 y §6
  «Para el bloque 1» (S4)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C11 · las etiquetas nuevas de la escritura no faltan ni sobran al subir una matriz»
- **C12** · Dado M y P y dos ODE ficticias armadas con `exceljs`: (a) filas `Nombre | Persona Prueba`, `RUT |
  12.345.678-5`, `RUT Vendedor | 76.111.111-6`; (b) filas `Nombre | Persona Prueba`, `RUT | 12.345.678-5`, `Unidad |
  Lote 55` · Cuando el admin llama `app.proposeFromFile(s, "escritura", …)` con cada una · Entonces las dos traen `group`
  «12.345.678-5» y `title` «Persona Prueba»; (a) trae `selections` `{ "proyectos": <id de P> }` (P se reconoce por el
  campo `rut` que le suma RF-61) y (b) `selections` `{}` (una unidad no identifica al proyecto: solo el título y los
  campos `rut`)
  · **Integración:** estados — une RF-61 · C10 y C14 con RF-66 · C2, C14 y S2
  · **Respuesta:** issue.md §Respuestas RF-66 · P1 (lector local)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C12 · la propuesta reconoce el proyecto por el RUT del vendedor»
- **C13** · Dado M y P, una operación «Persona Prueba Uno» de M y P con `ficha.txt` ya agregado, y las lecturas que arma
  la pantalla del lote (`app.proposeFromFile` de cada archivo, como en RF-66 · C15) de `ode-a.xlsx` (con `exceljs`:
  `Nombre | Persona Prueba Uno`, `RUT | 11.111.111-1`, `Mutuaria | Administradora de Mutuos Ejemplo S.A.`, `Proyecto |
  Condominio Los Aromos Etapa 1`) y de `cifrado.docx` (los bytes `D0 CF 11 E0 A1 B1 1A E1` seguidos de 100 bytes `00`) ·
  Cuando se llama `crearLote({ templateId: "escritura", grupos: agruparLote(lecturas).grupos, archivos, api })` de
  `lib/lote.ts` con un `api` que pasa `createJob` a `app.createJob(s, …)` y `uploadFiles` a `app.addFiles(s, …)`
  (devuelve su `rejected`), y después el admin agrega `cifrado.docx` a mano a la operación creada · Entonces:
  - `agruparLote` da un solo grupo (`rut` «11.111.111-1», `nombre` «Persona Prueba Uno», `selections` con M y P) y
    `sinAsociar` `[{ "archivo": "cifrado.docx", "motivo": "No pudimos leer este archivo." }]`;
  - `crearLote` devuelve `{ creadas: [{ rut: "11.111.111-1", jobId: <id>, noSubidos: [] }], error: null }`; esa operación
    tiene un solo archivo, `ode-a.xlsx`, `folderSuffix` igual a su `code` y, en `job.audit`, «creado» y después
    «archivos agregados»;
  - agregarla a mano devuelve `rejected` `[{ "name": "cifrado.docx", "reason": MOTIVO_CLAVE }]` y la operación sigue con
    un archivo.

  · **Integración:** estados — une RF-66 · C4, C15, C18 y S3 con RF-63 · C2 y RF-62 · C8 y §6 («la creación en lote
  recibe el sufijo»)
  · **Respuesta:** issue.md §Respuestas RF-66 · P2 (motivo «No pudimos leer este archivo.»)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C13 · el lote crea en una carpeta propia y lo ilegible queda fuera»
- **C14** · Dado M editada por el admin con `insumosExigidos` «ode,hoja-resumen,resolucion-subsidio» (queda con `version`
  2) y una operación de M y P con `ODE ejemplo - Rojas Muñoz.xlsx` de las muestras y `documento.txt` = «Texto de prueba
  sin tipo» · Cuando el admin corrige `documento.txt` con `PATCH jobs/:id/files/:archivo` `{ "documentType":
  "hoja-resumen" }` y se calculan, con `lib/insumos.ts`, `estadoInsumos(job.files, tipos, insumosExigidos(<campo de M>,
  tipos))` (`tipos` = los de `pack.documentTypes` de la plantilla `escritura`) y `correoInsumosFaltantes(job.name, <nombres
  de los faltantes>)` · Entonces `recibidos` son `ode` y `hoja-resumen`, `faltantes` solo `resolucion-subsidio` y
  `resumen` «Recibidos: 2 de 3»; el `asunto` es «Insumos pendientes: <nombre de la operación>», el `cuerpo` contiene
  «- Resolución del subsidio» y no contiene «Hoja resumen del crédito», y `mailto` empieza con «mailto:?subject=» (la
  app no envía nada: RN-11)
  · **Integración:** documentos — une RF-63 · C5, C13, C14, C15 y C19 con el mantenedor «Mutuarias» que también cambia
  RF-61 (bloque 1)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C14 · el correo de insumos sale de la mutuaria y del tipo corregido»
- **C15** · Dado la tanda construida · Cuando la prueba lee las fuentes de `capausuario_nicho_juridico/` (por la fuente:
  el nicho no tiene entorno DOM) · Entonces:
  - `app/(app)/operaciones/nueva/page.tsx` contiene `/operaciones/lote` y existe `app/(app)/operaciones/lote/page.tsx`,
    que contiene `"/operaciones"` (destino tras crear el lote);
  - `components/review/cross-checks.tsx` contiene `/insumos` (destino de «Ir a los insumos») y existe
    `app/(app)/operaciones/[id]/insumos/page.tsx`, que contiene `/revision` (destino de «Ir a la revisión») y existe
    `app/(app)/operaciones/[id]/revision/page.tsx`;
  - `app/(app)/plantillas/page.tsx` (adonde manda «Súbela en Plantillas.», RN-10) contiene
    `@capabase/estructura/rutas/matrices` y `{comprador.cedulaTexto}`;
  - las pantallas que cambian dos bloques conservan los dos: `revision/page.tsx` contiene `CrossChecks`,
    `ordenarPorNivel(` y `page={`; `nueva/page.tsx` contiene `rowChoices(`, `selectionRows`, `proposeFromFile(` y
    `aplicarPropuesta(`; `app/(app)/mantenedores/page.tsx` contiene `CatalogRowsField`, `tableColumns` y
    `CAMPO_INSUMOS_EXIGIDOS`.

  · **Integración:** navegación — une RF-66 · C21 y C22, RF-64 · C19, RF-63 · C21 y C24, RF-58 · C26 y RF-60 · C11 con
  RF-61 · C19 y C20 y RF-65 · C14
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C15 · los enlaces de la tanda llevan a pantallas que existen»
- **C16** · Dado `config` y `middleware` de `capausuario_nicho_juridico/middleware.ts` · Cuando se prueban con
  `unstable_doesMiddlewareMatch` `/operaciones/lote`, `/operaciones/nueva`, `/operaciones`, `/operaciones/abc/insumos`,
  `/operaciones/abc/revision`, `/mantenedores`, `/plantillas` e `/inicio`, y sin cookie
  `middleware(new NextRequest("http://localhost/operaciones/lote"))` · Entonces todas se interceptan y la última responde
  con una `location` de ruta `/entrar` y consulta `volver=/operaciones/lote`
  · **Integración:** permisos — une RF-66 · C22 (pantalla nueva) con las que cambian RF-58, RF-61, RF-62, RF-63, RF-64 y
  RF-65 (los roles dentro de cada pantalla los fija C4 en el servidor)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C16 · las pantallas de la tanda piden sesión»

*Coherencia de la tanda (comandos)*
- **C17** · Dado la tanda construida (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) ·
  Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck`,
  `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter capausuario_nicho_juridico test`, `pnpm --filter capausuario_nicho_juridico typecheck`,
  `pnpm --filter capausuario_nicho_generico test` y `pnpm build` · Entonces los ocho terminan con código 0
  · **Integración:** coherencia — une las suites de los bloques 1–8 con los tres archivos de esta spec
  · **Verifica:** los ocho comandos y su código de salida. Diff de la integración para el auditor:
  `git diff origin/dev...HEAD -- capabase_core/test/integracion-escritura.test.ts capausuario_nicho_juridico/tests/cierre3-integracion.test.ts ':(exclude).fabrica'`
- **C18** · Dado la tanda construida · Cuando se corren
  `rg -n -i -g '!.fabrica' 'mutuari|proyecto|comprador|escritura|notar[ií]a|vendedor|fiador|inmueble|\bode\b' capabase_core/src/plantillas/matrices.ts capabase_core/src/engine/cross-check.ts capabase_core/src/engine/provenance.ts capabase_core/src/ingreso/propuesta.ts capa_estructura_sass/src/rutas/matrices.tsx`
  y `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` · Entonces los dos no imprimen
  nada
  · **Integración:** coherencia — une RF-58 · C29 y C30, RF-66 · C10 y C24 con los módulos nuevos de RF-64 y RF-65 (ADR-045)
  · **Verifica:** los dos comandos y su salida vacía
- **C19** · Dado la tanda construida · Cuando se corren
  `git diff origin/dev...HEAD -- capausuario_nicho_juridico/tests/flujo-escritura.test.ts ':(exclude).fabrica' | grep -cE '^-[^-].*expect\('`
  y `git diff origin/dev...HEAD --stat -- capausuario_nicho_juridico/tests/informe-final.test.ts ':(exclude).fabrica'` ·
  Entonces el primero imprime `0` (RF-58 · C25 y RF-60 §4 agregan pasos a esa prueba, pero ninguna comprobación vieja se
  quita) y el segundo no imprime nada
  · **Integración:** coherencia — une RF-58 · C25, RF-60 §4 (`flujo-escritura.test.ts`), RF-59 · C14 y RF-61 · C15 (RO-99),
  medido sobre la tanda entera y no solo al cerrar el bloque 1
  · **Verifica:** los dos comandos y su salida

*Nicho jurídico: etiquetas derivadas (Respuesta INT-1 · P1)*
- **C20** · Dado `pack` de `capausuario_nicho_juridico/lib/pack.ts` y D'' de `01-spec-RF-59.md` §5 C11 más
  `comprador2.tipoCedula` «De extranjería», `comprador2.estadoCivil` «Casado(a)», `comprador2.regimen` «Sociedad
  conyugal» y `comprador2.conyugeTipoCedula` «Nacional» · Cuando se lee `derivedTags` de la plantilla `escritura` y se
  llama su `prepare` con ese dato · Entonces:
  - `derivedTags["comprador.cedulaTexto"]` contiene `comprador.tipoCedula`; `["comprador.conyugeCedulaTexto"]`,
    `comprador.conyugeTipoCedula`; `["fiador.cedulaTexto"]`, `fiador.tipoCedula`; `["mandatario.cedulaTexto"]`,
    `mandatario.tipoCedula`; y `["fiador.estadoCivilTexto"]`, `fiador.estadoCivil` y `fiador.regimen` (la tabla de
    `01-spec-RF-60.md` §6);
  - por cada clave `comprador.X` de `derivedTags` para la que el resultado de `prepare` trae un valor en la ruta
    `comprador2.X`, `derivedTags["comprador2.X"]` existe y es la lista de `derivedTags["comprador.X"]` con cada
    `comprador.` inicial cambiado por `comprador2.`; entre ellas está `comprador2.cedulaTexto` con `comprador2.tipoCedula`;
  - toda clave de campo nombrada en `derivedTags` está en `fields` de `escritura`.

  · **Integración:** documentos — une RF-58 · C5, C24 y S11 con RF-60 §3 SÍ y §6 «Para el bloque 1 (RF-58) y la
  integración (INT-1)» y RF-59 §3 SÍ (`prepareEscritura` del segundo comprador) y C15
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C20 · la escritura declara las etiquetas derivadas de los dos compradores, el fiador y el mandatario»

Comando de la integración: `pnpm --filter @capabase/core exec vitest run test/integracion-escritura.test.ts test/cobro-mercadopago.test.ts`
y `pnpm --filter capausuario_nicho_juridico exec vitest run tests/cierre3-integracion.test.ts`.

Camino de error: C4 (403, 404 y 401 con los textos del núcleo), C6 (los 409 `VOLVER` y `HASTA` de RF-23), C9 (aviso de
cruce de RF-64), C13 (`MOTIVO_CLAVE` y «No pudimos leer este archivo.»). Regla D: este bloque no agrega botones; la de cada
pantalla la fija su RF.

## 6. Riesgos y supuestos
- **Riesgo de datos:** las pruebas usan `MemoryStore`, carpeta temporal, `LocalGateway`, `fetch` simulado (solo la base
  «MP» de `cobro-mercadopago.test.ts`) y datos inventados o de `muestras/`; nunca la base, el correo ni Mercado Pago
  reales. Con código real, la tanda escribe en `jobs` (`crossChecks`, `archivedAt`, `folderSuffix`, tipos, páginas y
  niveles), `catalog_items` (bancos, apoderados, proyectos, insumos exigidos), `matrices` y el almacén (un `.docx` por
  matriz; nunca pisa un archivo de la carpeta). **Irreversible, fuera del repo:** contratar un plan manual con Mercado Pago
  elegido hace `PUT /preapproval/{id}` `{ status: "canceled" }` en la pasarela, también sobre la pagada desde
  `suspendida (impago)` (RF-21 §6, Respuesta RF-21 · P1); contratar desde `pago_pendiente` con la pagada cancelada crea
  una suscripción nueva en la pasarela (RF-23 §6, Respuesta RF-23 · P1); un lote crea hasta 30 operaciones (se borran una
  a una). Este bloque no agrega escrituras: solo declara etiquetas en el pack (C20) y, si hiciera falta, reconoce las
  `_palabras` de un RUT al validar una matriz (C11). Sin orquestador.
- **Riesgo de seguridad:** C4 y C5 fijan rol, empresa, sesión y cuenta suspendida en las seis rutas nuevas; C16, que las
  pantallas nuevas piden sesión; C6, que con 409 no se llama a la pasarela. Los 409 de cobro son literales fijos.
- **Nivel esperado: alto.** Lo suben, en la tanda, `capabase_core/src/{api,engine}/**` (skill `reglas-proyecto`),
  `capabase_core/src/cobro/**`, `capabase_core/src/plataforma/**` y `capausuario_nicho_juridico/plantillas/**`
  (`riesgo.reglas_proyecto`). Este bloque toca pruebas, `lib/pack.ts` (bajo) y, si hace falta,
  `capabase_core/src/plantillas/matrices.ts` (núcleo común). Nada de `.claude/`, `.github/` ni `*.check.mjs`. Sin
  auto-merge.
- **Reparto entre hermanas (para el director; no es de producto):** `01-spec-RF-58.md` §3 NO y `01-spec-RF-60.md` §3 NO se
  dejan una a la otra el registro de las etiquetas derivadas de los bloques 2 en `derivedTags`; RF-60 lo deja con nombre
  a INT-1 y la Respuesta INT-1 · P1 lo pide, así que entra aquí (C20). Si al construir el bloque 2 ya quedó hecho, la fila
  de `lib/pack.ts` no cambia nada y C20 solo lo comprueba.
- **S1** · Las pruebas del núcleo van en `capabase_core/test/` (gana la skill `reglas-proyecto` sobre la prueba
  co-ubicada de `spec-factory`; se reporta); las del nicho en `tests/`, como `flujo-escritura.test.ts`, porque usan el
  motor con el pack real.
- **S2** · El rastro de cada paso es `job.audit` (acciones de `capabase.ts` y las nuevas «tipo de archivo corregido»,
  «insumo de otra persona confirmado» y «archivada» de RF-63 · C5, RF-64 · C8 y RF-62 · C5). La skill `plataforma-datos`
  no define otro para este proyecto (se reporta).
- **S3** · La comparecencia del segundo comprador escribe su texto de cédula como la del primero:
  `{comprador2.cedulaTexto} número {comprador2.rut}` (`01-spec-RF-59.md` §3 SÍ y C15; RF-60 §6 «el segundo comprador lleva
  su propio `tipoCedula`»). Lo construye el bloque 2; C8 lo prueba con la matriz subida.
- **S4** · Al subir una matriz rige RF-58 · S4 con la Respuesta INT-1 · P1: una etiqueta declarada en `derivedTags` nunca
  sobra y da por presente su campo de origen en «faltan»; las `<campo rut>_palabras` cubren su campo por la regla de
  prefijo `<clave>_` y no sobran porque el núcleo las arma (RF-60 · C9). Para que valga con las etiquetas de los bloques 2,
  la plantilla `escritura` las declara (C20): las `*.cedulaTexto` con su `tipoCedula`, el régimen del fiador en
  `fiador.estadoCivilTexto`, y cada derivada del primer comprador con su gemela `comprador2.*` (RF-59: «lo mismo que para
  el primero»). Una `comprador2.*` que la matriz no usa sigue saliendo en «faltan» (solo informa, no impide subir).
- **S5** · `POST jobs/:id/files/:archivo/confirm-identity` es una mutación de trabajos: con la cuenta suspendida responde
  402 como las demás (Spec RF-13; lo construye RF-64 · C27). La cuenta final de `solo-lectura.test.ts` es 29.
- **S6** · Si un bloque quedó parcial o bloqueado, sus criterios de aquí quedan en rojo y se informan como de ese bloque;
  este bloque solo construye las filas de `lib/pack.ts` y `matrices.ts` de §4.
- **S7** · Las muestras salen de un solo `MUESTRA` (`generar-muestras.mjs:26-28`): un aviso `cruce` u `otra-persona` en
  C7 es un falso aviso del bloque 4 (`cross-check.ts` o `pack.crossCheck`) y se arregla ahí.
- **S8** · En C9 se supone, como `01-spec-RF-64.md` C6, que el lector local toma el RUT del comprador del primer
  documento que lo trae (la ODE, agregada antes que los certificados), y que el valor de un `enum` se muestra tal cual en
  el aviso (como «Casado(a)» en `01-spec-RF-64.md` C25).
- **S9** · En C6 (c) el día de `periodoFin` (`2027-01-10T12:00:00.000Z`) en America/Santiago es «10 de enero de 2027»
  (`01-spec-RF-23.md` S4) y queda después del reloj fijo `T` de la prueba (`2026-12-05`), así que vale `HASTA`.
- **Comandos sin correr:** este redactor no tiene consola en esta pasada; los `grep`, `rg` y `git diff` de C5, C17–C19
  siguen la forma de los que ya corren en las specs hermanas (`01-spec-RF-21.md` C8, `01-spec-RF-58.md` C29) y el
  probador los corre antes de construir.

## 7. Preguntas abiertas
- Ninguna. La P1 de la versión anterior la contestó `issue.md:31` (Respuesta INT-1 · P1) y está aplicada en S4, C11 y C20.
  Las respuestas a las preguntas de los bloques que tocan la integración están aplicadas en C4, C6, C7, C9, C12 y C13.

## 8. Fuera de la Spec
- Lo de cobro (a)–(d) sale del pedido (`issue.md:17`) y de las Respuestas RF-21 · P1 y RF-23 · P1; ya está anotado en
  `01-spec-RF-21.md` §8 y `01-spec-RF-23.md` §8. La regla de etiquetas derivadas en «faltan» sale de la Respuesta
  INT-1 · P1 (RF-58 no la define); anotada en `01-spec-RF-58.md` §2 y S4. Esta spec no agrega nada más fuera de la Spec.
