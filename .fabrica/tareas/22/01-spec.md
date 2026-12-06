# Spec · bloque 3/6 · historial, morosidad y cambios (tarea 22)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-22 · C1». -->

- **Bloque:** 3/6 · **RF:** RF-22, RF-23, RF-24 · **Base:** no

---

<!-- 01-spec-RF-22.md -->
# Spec · tarea 22 · RF-22 Historial y facturas (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22

## 1. Objetivo
El admin de una empresa puede ver el historial de cobros de su cuenta (fecha, período, monto, estado, folio) y descargar
el PDF de la factura que subió el operador, también con la cuenta suspendida; los demás roles y la sesión de soporte no.
Además queda en el núcleo la interfaz `EmisorDte` con su implementación `manual`, para enchufar más adelante un emisor de
factura electrónica sin tocar las rutas.

## 2. Contexto (fuentes)
- Spec RF-22 (§1.6): `GET account/payments` (fecha, período, monto, estado, folio), `GET account/payments/:id/invoice`
  (PDF que subió el operador), interfaz `EmisorDte` con implementación `manual` (el folio y el PDF los registra el
  operador). Sin ⚠ en el mapa.
- Respuestas del responsable (issue.md §Respuestas): **RF-22 · P1** (solo admins; 403 «Tu rol no permite esta acción» a
  editor, lector y sesión de soporte antes de buscar el cobro; el admin sigue con 200 con la cuenta suspendida) y
  **RF-22 · P2** (cobro propio sin factura → 404 «El cobro no tiene factura»; ajeno o inexistente → 404 «El cobro no
  existe», mismo cuerpo).
- Spec RF-16 (§1.5): el operador registra la factura con `PUT plataforma/payments/:id/invoice` (folio y PDF). Hoy lo
  hace `CobrosPlataforma.guardarFactura` (`capabase_core/src/plataforma/cobros.ts`), que guarda el PDF en
  `plataforma/facturas/<id>.pdf` y `factura { folio, archivo }` en el cobro.
- Spec RF-17 (§1.5): la sesión de soporte es de rol efectivo lector (`sesionDeSoporte` en `plataforma/soporte.ts` arma
  `role: "lector"`), así que el control de rol admin la alcanza.
- Spec RF-13 (§1.4) · RN-02: con la cuenta `suspendida`, ver, descargar y el plan siguen disponibles.
- Spec RN-01 · RF-01 · RF-03 (§1.1, §1.2): lo de otra empresa responde 404 como si no existiera; `cobros` se abre solo
  con `store.paraEmpresa(orgId)`; la matriz de aislamiento exige un caso por cada ruta con sesión.
- Spec RN-05 (§1.1): montos CLP en texto canónico.
- ADR-034 · Consecuencias: la factura electrónica automática queda fuera de la v1. ADR-002: el cambio va al núcleo.
- Diseño de referencia (no normativo): `capa_estructura_sass/01-diseno-construccion.md` §9.9 (forma de `EmisorDte`; «el
  admin la descarga desde Plan»).
- Skill `reglas-proyecto`: `capabase_core/src/api/**` es riesgo alto; el cambio del núcleo lleva su prueba en `capabase_core/test/`.

## 3. Alcance
**SÍ**
- Dos rutas nuevas con sesión de empresa en la tabla `RUTAS`: `GET account/payments` y `GET account/payments/:id/invoice`.
- Solo el rol admin: editor, lector y la sesión de soporte reciben 403 «Tu rol no permite esta acción» en las dos rutas,
  antes de buscar el cobro (un id inexistente también da 403 a ellos). · Respuesta RF-22 · P1
- `GET account/payments` responde `{ items }` con los cobros de la empresa de la sesión, del más nuevo al más viejo.
  Cada ítem trae `id`, `fecha`, `periodo`, `monto`, `estado` y `folio`, este último solo si el cobro tiene factura.
- `GET account/payments/:id/invoice` entrega el PDF guardado en `factura.archivo` del cobro de la propia empresa.
- Cobro de otra empresa o inexistente: 404 «El cobro no existe», con el mismo cuerpo en los dos casos. Cobro propio
  sin factura: 404 «El cobro no tiene factura». · Respuesta RF-22 · P2
- Las dos rutas responden 200 al admin con la cuenta suspendida (RF-13), nunca 402.
- Casos de las dos rutas en la matriz de aislamiento (RF-03).
- Interfaz `EmisorDte` con su implementación `emisorDteManual`, exportadas desde `@capabase/core/server`. La manual no
  emite nada: deja el folio y el PDF al operador.

**NO**
- Pantalla de historial y botón «Descargar factura» (RF-39, Spec §1.9): el issue pide «Solo backend».
- Métodos del SDK (`capabase_core/src/client.ts`) y `capabase_core/docs/CONTRATO-UI.md`: RF-22 no los pide.
- Cambiar cómo el operador registra o anula un cobro o su factura (RF-16 ya construido): `plataforma/cobros.ts` y
  `datos/cobros-plataforma.ts` no se modifican; `CobrosPlataforma.deEmpresa` se reutiliza tal cual.
- Tocar el motor (`capabase_core/src/engine/capabase.ts`): el control de rol usa el `requireRole` que ya existe.
- Conectar `EmisorDte` al motor (`CapabaseConfig`) o llamarlo al confirmar un pago: un emisor real es una tarea aparte
  (ADR-034 · Consecuencias; diseño §9.9).
- Campos fuera de RF-22 en el ítem (`tieneFactura` del v0, `moneda`, `proveedor`, `medio`, `registradoPor`, `factura.archivo`, `orgId`).
- Filtros o paginación del historial.
- Cambiar la regla general de la sesión de soporte en `handler.ts` (403 a toda ruta que no es GET): el 403 de estas dos
  rutas GET sale del control de rol admin.
- Morosidad, cambiar, cancelar y reanudar (RF-23, RF-24) y la tabla de permisos de integración (INT-1): tienen su propia
  spec en esta misma tanda (`01-spec-RF-23.md`, `01-spec-RF-24.md`, `01-spec-INT-1.md`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/historial.ts` | crear | historial de la empresa (mapea `CobrosPlataforma.deEmpresa` a los campos de RF-22) y lectura de la factura por `paraEmpresa(orgId)` + `storage.get`; textos de los dos 404 |
| `capabase_core/src/cobro/emisor-dte.ts` | crear | interfaz `EmisorDte` y `emisorDteManual` |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("GET", "account/payments")` y `emp("GET", "account/payments/:id/invoice")` |
| `capabase_core/src/api/handler.ts` | modificar | acciones de las dos rutas en `conSesion`: `app.requireRole(s, "admin")` primero, después JSON o respuesta PDF |
| `capabase_core/src/types.ts` | modificar | tipo del ítem del historial (`CobroHistorial`) |
| `capabase_core/src/server.ts` | modificar | exporta `EmisorDte` y `emisorDteManual` |
| `capabase_core/test/historial-cobros.test.ts` | crear | pruebas de C1..C9 |
| `capabase_core/test/aislamiento/casos-historial-cobros.ts` | crear | casos de la matriz RF-03 para las dos rutas (siembra un cobro con factura en A); C10 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea). Datos inventados de las pruebas: empresa A «Empresa Prueba A» con su admin
«Ana Prueba», un editor «Beto Prueba» y un lector «Lía Prueba», y los cobros `cob_a1` (`fecha` "2026-10-05", `periodo`
"2026-10", `monto` "129000", `estado` "pagado", proveedor `manual`) y `cob_a2` (`fecha` "2026-11-05", `periodo` "2026-11",
`monto` "129000", `estado` "pendiente"); a `cob_a1` el operador le subió la factura con `CobrosPlataforma.guardarFactura`
(folio "F-1001", PDF = los bytes de `"%PDF-1.4\n% factura de prueba\n"`). Empresa B «Empresa Prueba B» sin cobros, con su admin.

- **C1** · Dado la tabla `RUTAS` · Cuando se buscan `GET account/payments` y `GET account/payments/:id/invoice` · Entonces
  las dos están con `sesion: true` y sin `operador`, y una llamada a cada una sin cookie ni `Authorization` responde 401
  con el cuerpo `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C1 · las dos rutas están en RUTAS con sesión de empresa»
- **C2** · Dado la empresa A con `cob_a1` y `cob_a2` y la sesión de Ana (admin) · Cuando llama `GET account/payments` ·
  Entonces responde 200 y el JSON es igual (`toEqual`) a
  `{ "items": [ { "id": "cob_a2", "fecha": "2026-11-05", "periodo": "2026-11", "monto": "129000", "estado": "pendiente" }, { "id": "cob_a1", "fecha": "2026-10-05", "periodo": "2026-10", "monto": "129000", "estado": "pagado", "folio": "F-1001" } ] }`:
  el más nuevo primero, `monto` es un string y ningún ítem trae las claves `orgId`, `moneda`, `proveedor`, `medio`,
  `registradoPor` ni `factura`
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C2 · el historial trae fecha, período, monto, estado y folio»
- **C3** · Dado la empresa B sin cobros y la sesión de su admin · Cuando llama `GET account/payments` · Entonces responde
  200 con `{ "items": [] }`
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C3 · una empresa sin cobros recibe la lista vacía»
- **C4** · Dado la sesión de Ana (admin de A) · Cuando llama `GET account/payments/cob_a1/invoice` · Entonces responde 200,
  `Content-Type` es `application/pdf`, `Content-Disposition` empieza con `attachment;`, `Cache-Control` es
  `private, no-store` y el cuerpo es byte a byte el PDF que subió el operador
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C4 · descarga el PDF de la factura que subió el operador»
- **C5** · Dado la sesión de Ana (admin de A) · Cuando llama `GET account/payments/cob_a2/invoice` (cobro propio sin
  factura) · Entonces responde 404 con el cuerpo `{"error":"El cobro no tiene factura"}`
  · **Respuesta:** issue.md §Respuestas RF-22 · P2
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C5 · un cobro sin factura responde 404»
- **C6** · Dado la sesión del admin de B · Cuando llama `GET account/payments/cob_a1/invoice` (cobro de A) y después
  `GET account/payments/cob_no_existe/invoice` · Entonces las dos responden 404 con el mismo cuerpo
  `{"error":"El cobro no existe"}` (los dos textos de respuesta son iguales byte a byte), y `GET account/payments` de B no
  contiene `cob_a1` ni `F-1001`
  · **Respuesta:** issue.md §Respuestas RF-22 · P2
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C6 · el cobro de otra empresa responde como si no existiera»
- **C7** · Dado Beto (editor de A), Lía (lectora de A) y una sesión de soporte de A creada por un operador con
  `POST plataforma/orgs/<id de A>/impersonate { "motivo": "Revisar cobros" }`, cada uno con su cookie · Cuando cada uno
  llama `GET account/payments`, `GET account/payments/cob_a1/invoice` y `GET account/payments/cob_no_existe/invoice` ·
  Entonces las nueve respuestas son 403 con el cuerpo `{"error":"Tu rol no permite esta acción"}` (también la del cobro
  inexistente: el rol se mira antes de buscar el cobro), y ninguna trae `cob_a1`, `F-1001` ni bytes `%PDF-`
  · **Respuesta:** issue.md §Respuestas RF-22 · P1
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C7 · editor, lector y soporte reciben 403 en el historial y la factura»
- **C8** · Dado la suscripción de A con `estado` "suspendida" y `suspendidaPor` "impago" · Cuando Ana (admin) llama
  `GET account/payments` y `GET account/payments/cob_a1/invoice` · Entonces las dos responden 200 (no 402) con la misma
  lista de C2 y el mismo PDF de C4
  · **Respuesta:** issue.md §Respuestas RF-22 · P1
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C8 · con la cuenta suspendida el admin sigue viendo el historial»
- **C9** · Dado `emisorDteManual` importado de `../src/server` y asignado a una variable de tipo `EmisorDte` · Cuando se
  llama `emitir(cob_a2, perfil)` con un perfil de facturación inventado (razón social «Empresa Prueba A», RUT
  `11.111.111-1`) · Entonces la promesa resuelve `null`, el cobro `cob_a2` leído del store sigue sin `factura` y
  `storage.exists("plataforma/facturas/cob_a2.pdf")` es `false`; y `pnpm --filter @capabase/core typecheck` termina con código 0
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C9 · el emisor manual no emite: el folio y el PDF los registra el operador» y el comando de typecheck
- **C10** · Dado `capabase_core/test/aislamiento/casos-historial-cobros.ts` con un caso `propio` y `lectura: true` para
  `GET account/payments` y un caso `ajeno` para `GET account/payments/:id/invoice` con el id de un cobro de A con factura
  sembrado por su `sembrar` · Cuando se corre `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` ·
  Entonces termina con código 0, con sus casos C4 (ninguna ruta con sesión sin caso), C6, C7, C8 y C10 (ninguna
  colección `cobros` abierta fuera de `datos/` sin `paraEmpresa`) en verde, con `FileStore` y con `PostgresStore`
  · **Verifica:** el comando de este criterio (salida sin `FAIL`)

No aplica la Regla D ni textos de pantalla: la tanda es solo backend (issue #22 «Notas»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura. Las dos rutas solo leen `cobros` (por `paraEmpresa`) y el almacenamiento; nada
  va al orquestador ni a Mercado Pago. Las pruebas usan un `FileStore`/PGlite y un `LocalStorage` en una carpeta
  temporal, con datos inventados.
- **Riesgo de seguridad:** que una empresa lea el cobro o la factura de otra (RN-01): lo cubren C6 y C10. Que un rol
  distinto de admin o la sesión de soporte vea montos o facturas: C7. La ruta de `factura.archivo` en el
  almacenamiento no sale en la respuesta (C2).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/rutas.ts` y `capabase_core/src/api/handler.ts`
  (`riesgo.reglas_proyecto` y skill `reglas-proyecto`) y `capabase_core/src/cobro/**` (`riesgo.reglas_proyecto`). Nunca auto-merge.
- **S1** · El ítem trae exactamente los cinco campos de RF-22 más `id` (necesario para llamar a `:id/invoice`); `folio`
  sale de `factura.folio` y falta si el cobro no tiene factura. Fuente: RF-22 y el tipo `Cobro` de `capabase_core/src/types.ts`.
- **S2** · Orden del más nuevo al más viejo por `fecha`: el que ya da `CobrosPlataforma.deEmpresa`
  (`capabase_core/src/plataforma/cobros.ts`), y el que muestra el v0 de RF-39
  (`capa_estructura_sass/v0/plan/components/estructura/plan/historial-de-cobros.tsx`, «del más reciente al más antiguo»).
- **S3** · `EmisorDte` tiene `emitir(cobro, perfil)` como en el diseño §9.9; como la manual no emite, la firma es
  `Promise<{ folio: string; pdf: Buffer } | null>` y `null` significa «lo registra el operador». Fuente: RF-22 y diseño §9.9.
- **S4** · El 403 de la sesión de soporte sale del mismo control de rol: su rol efectivo es lector (RF-17;
  `sesionDeSoporte` en `capabase_core/src/plataforma/soporte.ts`). Fuente: código actual y Respuesta RF-22 · P1.
- **S5** · El bloque 1 de esta tanda (RF-18) crea también archivos en `capabase_core/src/cobro/`; los de esta spec tienen
  nombres propios (`historial.ts`, `emisor-dte.ts`) y no dependen de él.
- **Aviso a la integración:** la fila `GET account/payments` · `GET account/payments/:id/invoice` de INT-1 C6 queda
  200 · 403 · 403 · 403 · 401 (Ana · Beto · Lía · soporte · sin sesión), como fija la Respuesta RF-22 · P1; la reescribe
  `01-spec-INT-1.md` en esta misma vuelta.

## 7. Preguntas abiertas
- Ninguna. RF-22 · P1 y P2 quedaron resueltas en issue.md §Respuestas y están aplicadas en C5, C6, C7 y C8.

## 8. Fuera de la Spec
- Nada del issue queda fuera: el pedido nombra RF-22 sin detalles extra. El campo `tieneFactura` del v0
  (`capa_estructura_sass/v0/plan/components/estructura/plan/historial-de-cobros.tsx`) no está en RF-22; la pantalla de
  RF-39 puede deducirlo de `folio`.
- Que RF-22 diga «Solo admins» en la Spec (hoy lo fija solo la Respuesta RF-22 · P1): queda para quien mantenga la Spec;
  esta tarea no toca `docs/_md/`.

---

<!-- 01-spec-RF-23.md -->
# Spec · tarea 22 · RF-23 · Morosidad (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Versión:** rehecha con las «Respuestas» de smorales-ia (`issue.md` §Respuestas, 06-12): RF-23 · P1–P5, RF-18 · P3 y
  P4, INT-1 · P3. Las cinco preguntas que traía esta spec quedan respondidas y salen de §7.

## 1. Objetivo
Cuando un cobro falla, la cuenta de la empresa entra en mora: guarda desde cuándo (`morosaDesde`) y por qué, avisa a los
admins los días 0, 3 y 7 y, al cumplirse los días de gracia sin pago, queda suspendida por impago con su aviso
`cuenta_suspendida`. Un pago confirmado la saca de la mora. La tarea diaria `cobros` abre la mora de un período manual
vencido y sincroniza con el proveedor; el operador puede sincronizar una empresa desde la consola con la misma función.
Es lógica del núcleo; la notan los admins de la empresa (avisos y estado de cuenta) y el operador (consola).

## 2. Contexto (fuentes)
- **RF-23** (Spec §1.6, Morosidad): el requisito de esta spec. Sin ⚠ en el mapa.
- **Respuestas** (`issue.md` §Respuestas): regla común («impago, cancelación y operador emiten `cuenta_suspendida` a los
  admins»); **RF-23 · P1** (`cuenta_suspendida` al suspender por impago, `{motivo}` «falta de pago», período =
  `morosaDesde`); **RF-23 · P2** (motivo manual «no recibimos el pago del período», guardado y repetido los días 3 y 7);
  **RF-23 · P3** (`cobro/aplicar.ts` es el punto único); **RF-23 · P4** (qué sincroniza la tarea `cobros`); **RF-23 · P5**
  (`suscripcion_cancelada` en mora no cambia estado ni motivo); **RF-18 · P3** (un rechazo nunca saca de `suspendida`; la
  suspensión del operador manda; `cuenta_reactivada` al salir de `impago` o `cancelacion`); **RF-18 · P4**
  (`POST plataforma/orgs/:id/sync` con la misma función por empresa que la tarea `cobros`, «se construye en el bloque 3»);
  **INT-1 · P3** (`{plan}` de `pago_fallido` = el plan próximo mientras exista).
- **RF-11** (Spec §1.4): estados `prueba`, `activa`, `pago_pendiente`, `suspendida` y el motivo `impago`.
- **RF-13** (Spec §1.4) y **RN-02** (Spec §1.1): suspendida = solo lectura; nada se borra por falta de pago.
- **RF-14 · RF-16** (Spec §1.5): acción `sync` de la consola, con sesión de operador, motivo obligatorio (RN-04) y
  registro en las dos bitácoras.
- **RF-18** (Spec §1.6): eventos normalizados aplicados en un solo lugar y una sola vez; `sincronizar` es método de
  `ProveedorCobro`; «un plan sin precio usa siempre `manual`». Lo construye el bloque 1 (`01-spec-RF-18.md` §3 SÍ:
  `app.cobro.proveedor`, `app.cobro.aplicar(proveedorId, eventos)`, `Suscripcion.proveedor?`, `manual` si falta).
- **RF-25 · RF-29 · RF-30** (Spec §1.7): `avisos.emitir` con clave evento + empresa + usuario + período; textos de
  `pago_fallido` («admins (día 0, 3 y 7)»), `cuenta_suspendida` y `cuenta_reactivada`. Ya están en
  `capabase_core/src/avisos/catalogo.ts:49-51` y `avisos/textos.ts:63-74` (medido).
- **RF-28** (Spec §1.7): las tareas diarias `cobros` y `morosidad` existen; su endpoint y su candado son de RF-28.
- **RN-09** (Spec §1.1): sin proveedor de pago configurado el cobro es manual. **RN-07**: plan sin precio → manual.
- **ADR-034** (capa estructural propia), **ADR-002** (todo en el núcleo), **ADR-010** (dato ausente sale `______`).
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §7.2, §9.1, §9.2,
  §9.7 y §12 (filas `cobros` y `morosidad`).
- Código medido (FA-48), 06-dic-2026: no existe `capabase_core/src/cobro/` (Glob: lo crea el bloque 1); `Suscripcion`
  (`capabase_core/src/types.ts:580-590`) no tiene `morosaDesde`; `CAPABASE_DIAS_GRACIA` no aparece en el código (Grep);
  `Suscripciones` cambia el estado en un solo `update` (`plataforma/suscripciones.ts:107-110`); la acción `sync` de la
  consola hoy solo anota «cobro manual: sin cambios» (`plataforma/acciones.ts:93-98`); `AccionesConsola` se instancia en
  `engine/capabase.ts:182` sin el cobro; el aviso `cuenta_suspendida` del operador usa `CAPABASE_APP_URL` +
  `/configuracion/plan` (`plataforma/acciones.ts:21-25, 63`); `emitir(evento, { orgId, periodo, … })`
  (`avisos/avisos.ts:116-132`); `GET account` entrega `motivoSuspension` (`plataforma/cuenta.ts:37`); el detalle de la
  bitácora de la empresa es `<detalle>. Motivo: <motivo>` (`plataforma/bitacora.ts:64`).
- Specs hermanas leídas: `01-spec-RF-18.md` (NO, líneas 116-119: le deja a esta la mora, `cuenta_reactivada`, el efecto de
  `suscripcion_cancelada` y la tarea `cobros`), `01-spec-RF-24.md` (§3 SÍ y §4: suma a `cobro/morosidad.ts` el cierre de
  las cancelaciones vencidas), `01-spec-RF-28.md` (NO, líneas 88-89: llama a las dos funciones de esta).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Entrar en mora: cuando la suscripción pasa de `activa` o `prueba` a `pago_pendiente` (por un `pago_rechazado` aplicado o
  por un período manual vencido) guarda `morosaDesde` (instante ISO en UTC) y `motivoMora` (el `motivo` del rechazo, o
  «no recibimos el pago del período» con cobro manual) y emite `pago_fallido` a los admins: el aviso del día 0.
  · Respuesta RF-23 · P2.
- `{plan}` de cada `pago_fallido` (días 0, 3 y 7) = nombre de `planProximo` si la suscripción lo tiene; si no, de `planId`.
  `{motivo}` = `motivoMora`; `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan`; `{fecha}` = día de `morosaDesde` +
  `CAPABASE_DIAS_GRACIA` en America/Santiago, en letras (S3). · Respuesta INT-1 · P3.
- Un `pago_rechazado` con la cuenta ya en `pago_pendiente` no cambia `morosaDesde` ni `motivoMora` ni emite otro
  `pago_fallido`.
- Un `pago_rechazado` con la cuenta `suspendida` (cualquier `suspendidaPor`) no cambia la suscripción ni emite
  `pago_fallido`. · Respuesta RF-18 · P3.
- Tarea `morosidad` (función del núcleo, sin ruta; solo mira suscripciones `pago_pendiente`): emite `pago_fallido` el día 3
  y el día 7 contados desde `morosaDesde`, una sola vez cada uno aunque la tarea corra varias veces.
- Tarea `morosidad`: al cumplirse `CAPABASE_DIAS_GRACIA` días (10 si falta o no es un entero positivo) desde `morosaDesde`
  sin pago, la suscripción pasa a `suspendida` con `suspendidaPor: "impago"` y emite `cuenta_suspendida` a los admins con
  `{motivo}` «falta de pago», `{enlace}` como arriba y período = `morosaDesde`: no se repite en otra corrida y una mora
  nueva vuelve a avisar. · Respuesta RF-23 · P1.
- Salir de la mora con `pago_confirmado`: desde `pago_pendiente` o `suspendida (impago)` la cuenta queda `activa`, sin
  `morosaDesde`, `motivoMora` ni `suspendidaPor`. Desde `suspendida (impago)` o `suspendida (cancelacion)` emite además
  `cuenta_reactivada` a los admins; desde `pago_pendiente` o `suspendida (fin_prueba)`, no. Con `suspendida (operador)` la
  cuenta sigue `suspendida` con `suspendidaPor: "operador"` y no se emite `cuenta_reactivada`. · Respuesta RF-18 · P3.
- `suscripcion_cancelada` con la cuenta en mora (`pago_pendiente`): queda registrada sin cambiar estado, `morosaDesde` ni
  `motivoMora`; la mora sigue hasta `suspendida (impago)` con su `cuenta_suspendida` («falta de pago»).
  · Respuesta RF-23 · P5.
- Tarea `cobros` (función del núcleo, sin ruta):
  - si el proveedor elegido (`app.cobro.proveedor`) no es `manual`, llama a `sincronizar` de cada suscripción `activa`,
    `pago_pendiente` o `prueba` con `planProximo`, nunca de una `suspendida` ni de una `prueba` sin `planProximo`, y aplica
    lo que devuelve por `app.cobro.aplicar`. · Respuesta RF-23 · P4.
  - con cobro manual (el `proveedor` de la suscripción es `manual` o falta, S5), una suscripción `activa` cuyo
    `periodoFin` ya pasó entra en mora con el motivo manual.
  - un error al sincronizar una empresa no detiene a las demás y deja una línea en `console.error`.
- Sincronizar una empresa es una sola función, que usan la tarea `cobros` y la acción de consola
  `POST plataforma/orgs/:id/sync` · Respuesta RF-18 · P4:
  - con proveedor elegido distinto de `manual`, la consola llama a su `sincronizar` con la suscripción de la empresa en
    cualquier estado y aplica lo que devuelve con `app.cobro.aplicar`; las dos bitácoras guardan «<proveedor>: <n> eventos
    nuevos» (n = eventos que no estaban en `eventos_cobro`).
  - con `manual`, queda como hoy: «cobro manual: sin cambios».
  - si `sincronizar` lanza: 502 «No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos.», sin
    bitácora ni cambios.
- `morosaDesde?: string` y `motivoMora?: string` en el tipo `Suscripcion`.

**NO**
- El endpoint `POST plataforma/tareas`, el candado en `tareas_corridas`, la lista de tareas, el resumen por tarea y la
  corrida al arrancar el servidor (→ #22 RF-28, bloque 4 · Spec §1.7 · `01-spec-RF-28.md` §3 SÍ). Aquí quedan las dos
  funciones listas para que RF-28 las llame.
- La interfaz `ProveedorCobro`, la colección `eventos_cobro`, el cobro pagado, el período nuevo, el campo `proveedor` y el
  aviso `pago_recibido` de un `pago_confirmado` (→ #22 RF-18, bloque 1 · Spec §1.6 · `01-spec-RF-18.md` §3 SÍ). Aquí solo
  se agrega lo de la mora al punto único que deja RF-18; no se crea otro.
- `Suscripcion.planProximo?` y su paso a `planId` en `aplicar` (→ #22 RF-20, bloque 1 · Spec §1.6 · `issue.md:31`
  RF-20 · P1: «nacen en el bloque 1 y RF-24 los reutiliza»). Aquí solo se lee `planProximo`.
- El `sincronizar` de Mercado Pago (`GET /preapproval/search`) (→ #22 RF-21, bloque 2 · Spec §1.6 · `01-spec-RF-21.md`).
- Cancelar al final del período, `suspendida (cancelacion)`, cerrar la cancelación en la tarea `cobros` y su
  `cuenta_suspendida` («plan cancelado») (→ #22 RF-24, bloque 3 · Spec §1.6 · `01-spec-RF-24.md` §3 SÍ y §4;
  `issue.md:48` RF-24 · P4).
- Los avisos y la suspensión de la prueba (`prueba_por_terminar`, `prueba_terminada`, `fin_prueba`) (→ #22 RF-28 tarea
  `prueba` y RF-33 · Spec §1.7–§1.8 · `01-spec-RF-28.md` y `01-spec-RF-33.md`).
- Pantallas, franjas y textos visibles: la franja `pago_pendiente` de `GET account` ya existe (`plataforma/cuenta.ts:42`)
  y no cambia; `GET account` no entrega `morosaDesde` ni `motivoMora` (`issue.md:17` «Solo backend»).
- Las otras acciones del operador (`suspend`, `reactivate`, `change-plan`, `extend-trial`, `payments`), los textos o el
  catálogo de avisos, `plataforma/cobros.ts`, `datos/cobros-plataforma.ts`, el SDK y `capabase_core/README.md`.
- Rutas nuevas en `capabase_core/src/api/**`: RF-23 no tiene ruta propia y `POST plataforma/orgs/:id/sync` ya existe.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/morosidad.ts` | crear | Entrar en mora; tarea `morosidad` (avisos día 3 y 7, suspensión por impago y su `cuenta_suspendida`); tarea `cobros` (manual vencido, `sincronizar` por estado); la función que sincroniza una empresa; días de gracia de `CAPABASE_DIAS_GRACIA` |
| `capabase_core/src/cobro/aplicar.ts` | modificar | (creado por RF-18) `pago_rechazado` entra en mora por `morosidad.ts` y no toca una `suspendida`; `pago_confirmado` sale de la mora y emite `cuenta_reactivada` según el motivo; `suscripcion_cancelada` no cambia una cuenta en mora; devuelve cuántos eventos fueron nuevos |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | Cambios de estado de la mora en un solo `update` cada uno (pasar a `pago_pendiente` con `morosaDesde` y `motivoMora`, suspender por impago solo si sigue en `pago_pendiente`, salir de la mora) |
| `capabase_core/src/plataforma/acciones.ts` | modificar | Acción `sync`: la función por empresa de `morosidad.ts`, su texto de bitácora y el 502 |
| `capabase_core/src/types.ts` | modificar | `morosaDesde?: string` y `motivoMora?: string` en `Suscripcion` |
| `capabase_core/src/engine/capabase.ts` | modificar | Pasar a `AccionesConsola` y a `morosidad.ts` el cobro y los avisos que ya instancia el motor; nada más |
| `capabase_core/test/cobro-morosidad.test.ts` | crear | Pruebas de C1..C17 (store en archivo o en memoria en carpeta temporal, reloj fijo, proveedor de cobro simulado `ensayo`, correo `consola`, sin red) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/22/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes de prueba: empresa A «Empresa Prueba» con una admin (`admin@prueba.test`) y un miembro no
admin (`miembro@prueba.test`); empresa B «Otra Empresa» con su admin; planes del catálogo `inicial` «Inicial» y
`profesional` «Profesional»; `CAPABASE_APP_URL=https://app.prueba.test`; sin `CAPABASE_DIAS_GRACIA` salvo donde se dice;
proveedor elegido `manual` salvo donde se dice «motor con `ensayo`» (`CapabaseConfig.cobro` = un proveedor simulado con
`id: "ensayo"` y `sincronizar` espía). «Aplicar» = `app.cobro.aplicar(<proveedor>, [evento])`. «Avisos de A» = la colección
`avisos` de A (`store.paraEmpresa(A)`); cada conteo es del admin, ninguno del miembro. «El `pago_confirmado` de C9» =
`{ tipo: "pago_confirmado", orgId: A, idExterno: <el que se diga>, monto: "49000", moneda: "CLP", fecha: "2026-12-21",
periodo: "2026-12" }`.

- **C1** · Dado A `activa`, plan `inicial`, sin `morosaDesde`, y el reloj en `2026-12-10T12:00:00.000Z` · Cuando se
  aplica `{ tipo: "pago_rechazado", orgId: A, idExterno: "pago-1", motivo: "Tarjeta rechazada de prueba" }` · Entonces la
  suscripción de A queda `estado: "pago_pendiente"`, `morosaDesde: "2026-12-10T12:00:00.000Z"` y `motivoMora: "Tarjeta
  rechazada de prueba"`; los avisos de A tienen exactamente 2 `pago_fallido` (canal `app` y `correo`) con asunto «No
  pudimos cobrar tu plan» y un cuerpo que contiene «No pudimos cobrar el plan Inicial de Empresa Prueba: Tarjeta rechazada
  de prueba.» y «https://app.prueba.test/configuracion/plan antes del 20 de diciembre de 2026»; los avisos de B no cambian
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C1 · un rechazo abre la mora y avisa el día 0»
- **C2** · Dado A como queda en C1 y el reloj en `2026-12-12T12:00:00.000Z` · Cuando se aplica `pago_rechazado` con
  `idExterno: "pago-2"` y `motivo: "Otro motivo de prueba"` · Entonces `morosaDesde` sigue `"2026-12-10T12:00:00.000Z"`,
  `motivoMora` sigue «Tarjeta rechazada de prueba», el estado sigue `pago_pendiente` y los `pago_fallido` de A siguen 2
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C2 · un segundo rechazo no reinicia la mora»
- **C3** · Dado A como queda en C1 · Cuando se corre la tarea `morosidad` con `ahora = 2026-12-13T12:00:00.000Z` ·
  Entonces se agregan 2 `pago_fallido` (total 4) cuyo cuerpo contiene «Tarjeta rechazada de prueba» y «antes del 20 de
  diciembre de 2026», y el estado sigue `pago_pendiente`
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C3 · aviso del día 3»
- **C4** · Dado A como queda en C3 · Cuando se corre la tarea `morosidad` otra vez con `ahora = 2026-12-13T12:00:00.000Z`
  y después con `ahora = 2026-12-15T12:00:00.000Z` · Entonces los `pago_fallido` de A siguen 4
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C4 · la tarea repetida no duplica avisos»
- **C5** · Dado A como queda en C4 · Cuando se corre la tarea `morosidad` con `ahora = 2026-12-17T12:00:00.000Z` y después
  con `ahora = 2026-12-18T12:00:00.000Z` · Entonces los `pago_fallido` de A son 6 (3 por canal) y el estado sigue
  `pago_pendiente`
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C5 · aviso del día 7»
- **C6** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"`, `motivoMora` «Tarjeta rechazada de
  prueba» y sin `CAPABASE_DIAS_GRACIA` · Cuando se corre la tarea `morosidad` con `ahora = 2026-12-19T12:00:00.000Z`,
  después con `2026-12-20T12:00:00.000Z` y después con `2026-12-21T12:00:00.000Z` · Entonces tras la primera el estado es
  `pago_pendiente` y no hay `cuenta_suspendida`; tras la segunda es `suspendida` con `suspendidaPor: "impago"` y los avisos
  de A tienen exactamente 2 `cuenta_suspendida` (app y correo) con asunto «Tu cuenta quedó suspendida» y un cuerpo que
  contiene «quedó suspendida (falta de pago)» y «activa un plan en https://app.prueba.test/configuracion/plan»; tras la
  tercera siguen 2; `GET account` con la sesión de la admin de A responde 200 con `estado: "suspendida"` y
  `motivoSuspension: "impago"`; los avisos de B no cambian · **Respuesta:** issue.md §Respuestas RF-23 · P1
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C6 · día 10 sin pago suspende por impago y avisa»
- **C7** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` · Cuando se corre la tarea `morosidad`
  con `CAPABASE_DIAS_GRACIA=5` y `ahora = 2026-12-14T12:00:00.000Z`, y luego con `ahora = 2026-12-15T12:00:00.000Z`; y en
  otro caso con `CAPABASE_DIAS_GRACIA=abc` y `ahora = 2026-12-19T12:00:00.000Z` · Entonces con 5 la cuenta sigue
  `pago_pendiente` el 14 y queda `suspendida (impago)` el 15; con `abc` sigue `pago_pendiente` el 19 (vale 10)
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C7 · días de gracia por variable»
- **C8** · Dado cuatro casos de A `suspendida` con `suspendidaPor` `"impago"`, `"operador"`, `"cancelacion"` y
  `"fin_prueba"` · Cuando en cada uno se aplica `pago_rechazado` con `idExterno: "pago-9-<motivo>"` · Entonces en los cuatro
  la suscripción de A queda igual a la de antes (mismo `estado`, `suspendidaPor` y `morosaDesde`) y no se agrega ningún
  `pago_fallido` · **Respuesta:** issue.md §Respuestas RF-18 · P3
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C8 · un rechazo no saca de ninguna suspensión»
- **C9** · Dado dos casos de A `suspendida`, uno con `suspendidaPor: "impago"`, `morosaDesde` y `motivoMora`, y otro con
  `suspendidaPor: "cancelacion"` · Cuando en cada uno se aplica el `pago_confirmado` de C9 con `idExterno:
  "pago-10-<motivo>"` · Entonces en los dos A queda `activa`, sin `suspendidaPor`, `morosaDesde` ni `motivoMora`, y los
  avisos de A tienen 2 `cuenta_reactivada` (app y correo) con asunto «Tu cuenta está activa»
  · **Respuesta:** issue.md §Respuestas RF-18 · P3
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C9 · un pago reactiva la cuenta suspendida por impago o cancelación y avisa»
- **C10** · Dado dos casos de A `suspendida`, uno con `suspendidaPor: "operador"` y otro con `suspendidaPor:
  "fin_prueba"` · Cuando en cada uno se aplica el `pago_confirmado` de C9 con `idExterno: "pago-11-<motivo>"` · Entonces
  con `operador` A sigue `suspendida` con `suspendidaPor: "operador"`; con `fin_prueba` queda `activa` sin
  `suspendidaPor`; en ninguno de los dos hay `cuenta_reactivada` en los avisos de A
  · **Respuesta:** issue.md §Respuestas RF-18 · P3
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C10 · la suspensión del operador manda y el fin de prueba no avisa reactivación»
- **C11** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` · Cuando se aplica el
  `pago_confirmado` de C9 con `idExterno: "pago-12"` y después se corre la tarea `morosidad` con `ahora =
  2026-12-20T12:00:00.000Z` · Entonces A queda `activa` sin `morosaDesde` ni `motivoMora`, la tarea no la suspende y los
  avisos de A no tienen `pago_fallido`, `cuenta_suspendida` ni `cuenta_reactivada` nuevos
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C11 · un pago cierra la mora»
- **C12** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` y `motivoMora` «Tarjeta rechazada de
  prueba» · Cuando se aplica `{ tipo: "suscripcion_cancelada", orgId: A }` y después se corre la tarea `morosidad` con
  `ahora = 2026-12-20T12:00:00.000Z` · Entonces tras el evento A sigue `pago_pendiente` con el mismo `morosaDesde` y
  `motivoMora`; tras la tarea queda `suspendida` con `suspendidaPor: "impago"` y hay 2 `cuenta_suspendida` cuyo cuerpo
  contiene «quedó suspendida (falta de pago)» · **Respuesta:** issue.md §Respuestas RF-23 · P5
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C12 · la cancelación del proveedor no corta la mora»
- **C13** · Dado A como queda tras la segunda corrida de C6 (`suspendida (impago)`, 2 `cuenta_suspendida`) · Cuando se
  aplica el `pago_confirmado` de C9 con `idExterno: "pago-13"`, el reloj pasa a `2027-01-05T12:00:00.000Z`, se aplica
  `pago_rechazado` (`idExterno: "pago-14"`, `motivo: "Fondos insuficientes de prueba"`) y se corre la tarea `morosidad`
  con `ahora = 2027-01-15T12:00:00.000Z` · Entonces tras el rechazo `morosaDesde` es `"2027-01-05T12:00:00.000Z"`; tras la
  tarea A queda `suspendida (impago)` y los avisos de A tienen 4 `cuenta_suspendida`
  · **Respuesta:** issue.md §Respuestas RF-23 · P1 («una mora nueva vuelve a avisar»)
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C13 · una mora nueva vuelve a avisar la suspensión»
- **C14** · Dado A `activa`, `planId: "profesional"` y `planProximo: "inicial"`, y el reloj en
  `2026-12-10T12:00:00.000Z` · Cuando se aplica `pago_rechazado` (`idExterno: "pago-15"`, `motivo: "Tarjeta rechazada de
  prueba"`) y se corre la tarea `morosidad` con `ahora = 2026-12-13T12:00:00.000Z` · Entonces hay 4 `pago_fallido` y el
  cuerpo de los 4 contiene «No pudimos cobrar el plan Inicial de Empresa Prueba:» y ninguno contiene «Profesional»
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C14 · el aviso de mora nombra el plan próximo»
- **C15** · Dado proveedor elegido `manual` y tres empresas sin `proveedor` en la suscripción: A `activa` con `periodoFin:
  "2026-12-01T12:00:00.000Z"`, B `activa` con `periodoFin: "2027-01-01T12:00:00.000Z"` y C en `prueba` con `periodoFin:
  "2026-12-01T12:00:00.000Z"` · Cuando se corre la tarea `cobros` con `ahora = 2026-12-02T12:00:00.000Z` dos veces y
  después la tarea `morosidad` con `ahora = 2026-12-05T12:00:00.000Z` · Entonces A queda `pago_pendiente` con `morosaDesde:
  "2026-12-02T12:00:00.000Z"` y `motivoMora: "no recibimos el pago del período"`; tras `cobros` A tiene exactamente 2
  `pago_fallido` cuyo cuerpo contiene «No pudimos cobrar el plan Inicial de Empresa Prueba: no recibimos el pago del
  período.» y «antes del 12 de diciembre de 2026»; tras `morosidad` tiene 4 y los 2 nuevos contienen el mismo texto; B y C
  no cambian de estado ni reciben avisos · **Respuesta:** issue.md §Respuestas RF-23 · P2
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C15 · manual: período vencido sin pago abre la mora con su motivo»
- **C16** · Dado un motor con `ensayo` y siete empresas, todas con `proveedor: "ensayo"` y `periodoFin:
  "2027-01-01T12:00:00.000Z"`: A `activa` (su `sincronizar` devuelve `[{ tipo: "pago_rechazado", orgId: A, idExterno:
  "pago-20", motivo: "Fondos insuficientes de prueba" }]`), B `activa` (su `sincronizar` lanza `new Error("Proveedor
  respondió 503")`), D `activa` (devuelve `[]`), E `suspendida (impago)`, F en `pago_pendiente` con `morosaDesde:
  "2026-12-05T12:00:00.000Z"` (devuelve el `pago_confirmado` de C9 con `orgId: F` e `idExterno: "pago-21"`), G en
  `prueba` con `planProximo: "inicial"` (devuelve `[]`) y H en `prueba` sin `planProximo` · Cuando se corre la tarea
  `cobros` con `ahora = 2026-12-10T12:00:00.000Z` · Entonces `sincronizar` se llamó exactamente una vez con la suscripción
  de cada una de A, B, D, F y G y ninguna con la de E ni la de H; la tarea termina sin lanzar y `console.error` se llamó al
  menos una vez; A queda `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` y 2 `pago_fallido` cuyo cuerpo
  contiene «Fondos insuficientes de prueba»; F queda `activa` sin `morosaDesde`; B, D, E, G y H no cambian de estado
  · **Respuesta:** issue.md §Respuestas RF-23 · P4
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C16 · cobros sincroniza activas, pendientes y pruebas con plan próximo»
- **C17** · Dado un motor con `ensayo`, un operador con sesión de consola y A `suspendida (impago)` cuyo `sincronizar`
  devuelve `[<el pago_confirmado de C9 con idExterno "pago-30">]` · Cuando el operador llama
  `POST plataforma/orgs/<A>/sync` con `{ "motivo": "Revisión de prueba" }` dos veces; y en otro caso el `sincronizar` lanza
  `new Error("Proveedor respondió 503")`; y en otro el proveedor elegido es `manual` · Entonces la primera llamada responde
  200, A queda `activa`, la última fila de la bitácora de plataforma tiene `accion: "sync"` y `detalle: "ensayo: 1 eventos
  nuevos"` y la última de la empresa un `detail` que contiene «ensayo: 1 eventos nuevos»; la segunda responde 200 y su fila
  de plataforma tiene `detalle: "ensayo: 0 eventos nuevos"`; con el error responde 502 `{ "error": "No pudimos consultar
  al proveedor de cobro. Vuelve a intentar en unos minutos." }` y la suscripción, la bitácora de plataforma y la de la
  empresa quedan iguales; con `manual` responde 200, su fila de plataforma tiene `detalle: "cobro manual: sin cambios"` y
  el espía de `sincronizar` de `ensayo` no se llamó · **Respuesta:** issue.md §Respuestas RF-18 · P4
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C17 · la consola sincroniza una empresa con la misma función»

Comando del bloque: `pnpm --filter @capabase/core test -- cobro-morosidad` (en la nube, antes:
`test -d node_modules || pnpm install --frozen-lockfile`, FA-138). La suite completa del núcleo sigue en verde
(`pnpm --filter @capabase/core test`), en especial `consola-acciones.test.ts` («C13 · sincronizar con cobro manual no cambia
nada y queda en bitácora») y `aislamiento.test.ts` (ninguna colección por empresa abierta con `store.collection` fuera de
`capabase_core/src/datos/`, RF-03).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la tarea `morosidad` suspende cuentas y la acción `sync` aplica pagos (escrituras en `suscripciones`,
  `cobros`, `eventos_cobro`, bitácoras y avisos por correo a los admins): un error de fechas suspende a una empresa que
  pagó. Mitigación: C6, C7, C11 y C12 fijan los bordes; el paso a `suspendida (impago)` es un solo `update` que comprueba
  que la suscripción sigue en `pago_pendiente` (un pago que llega entre la lectura y la escritura gana). Todas las pruebas
  usan reloj fijo, datos inventados, correo `consola` y proveedor simulado; nunca la base, el correo ni Mercado Pago
  reales. Nada se borra (RN-02).
- **Riesgo de seguridad:** sin rutas nuevas; `POST plataforma/orgs/:id/sync` conserva su sesión de operador, su regla de IP
  y su motivo obligatorio (RF-14, RF-16). El 502 no lleva el mensaje del proveedor. Cada lectura y escritura por empresa va
  por `paraEmpresa` (RF-01); recorrer las empresas se hace por la colección global `orgs` (como `plataforma/consola.ts`).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/cobro/**`, `capabase_core/src/plataforma/**` y
  `capabase_core/src/engine/**` (`riesgo.reglas_proyecto` de `factory.config.json`, líneas 149-197; skill
  `reglas-proyecto` §revisor-riesgo). Nada de `.claude/`, `.github/` ni `*.check.mjs`. Sin auto-merge: lo revisa
  smorales-ia.
- **S1** · El bloque 1 deja `app.cobro.proveedor`, `app.cobro.aplicar(proveedorId, eventos)` en
  `capabase_core/src/cobro/aplicar.ts`, `Suscripcion.proveedor?`, `Suscripcion.planProximo?` y `CapabaseConfig.cobro`
  (para el simulado `ensayo`). Fuente: `issue.md` §Respuestas RF-23 · P3 y RF-20 · P1; `01-spec-RF-18.md` §3 SÍ (líneas
  68-87).
- **S2** · `morosaDesde` se fija al entrar en `pago_pendiente` y no se reinicia con otro rechazo mientras dure la mora (C2).
  Fuente: RF-23 y diseño §9.7 (la gracia «coincide con la ventana de reintentos de Mercado Pago»).
- **S3** · Los días se cuentan como períodos completos de 24 h desde `morosaDesde` (día 3 = `ahora ≥ morosaDesde + 72 h`;
  suspensión = `ahora ≥ morosaDesde + CAPABASE_DIAS_GRACIA × 24 h`). `{fecha}` = día de `morosaDesde +
  CAPABASE_DIAS_GRACIA` en America/Santiago con `formatDateLong` («20 de diciembre de 2026»), como
  `avisos/contrasena.ts:21`. Fuente: RF-23, RF-30 y el código citado.
- **S4** · `cuenta_reactivada` no se emite al salir de `pago_pendiente` (la cuenta no estaba suspendida; el aviso de ese
  pago es `pago_recibido` de RF-18) ni de `suspendida (fin_prueba)`. Fuente: `issue.md` §Respuestas RF-18 · P3 (nombra solo
  `impago` y `cancelacion`) y RF-30 («está activa otra vez»).
- **S5** · «Cobro manual» de una suscripción = su campo `proveedor` vale `manual` o falta (RN-09; `01-spec-RF-18.md` §3 SÍ,
  línea 86). Así una empresa con un plan sin precio, que siempre paga en manual (RF-18, RN-07), también entra en mora por
  período vencido cuando el proveedor elegido es otro. Fuente: RF-23 («Con cobro manual, un período vencido sin pago pasa a
  `pago_pendiente`») y RF-18. Ver P1.
- **S6** · Las dos tareas reciben `ahora` como parámetro y devuelven un resumen que RF-28 usa; su forma la fija RF-28
  (`01-spec-RF-28.md` S9).

## 7. Preguntas abiertas
- P1 · Con el proveedor elegido distinto de `manual`, ¿una empresa cuyo `proveedor` es `manual` (plan sin precio) entra en
  mora por período vencido como dice S5, y una con `proveedor` de pasarela cuando el elegido pasó a ser `manual` (se
  quitaron sus variables) queda sin mora por período vencido? · **Bloquea:** no (S5) · **Se resuelve con:** RF-23, RF-18 y
  RN-09, respuesta de smorales-ia.

## 8. Fuera de la Spec
- `POST plataforma/orgs/:id/sync` conectado a `sincronizar` no lo pide RF-23 ni RF-16 (que solo nombra `sync`): entra al
  SÍ solo por `issue.md` §Respuestas RF-18 · P4, que lo asigna al bloque 3 con la función de la tarea `cobros`.

---

<!-- 01-spec-RF-24.md -->
# Spec · tarea 22 · RF-24 · Cambiar, cancelar y reanudar (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22 (tanda, `· solo RF-24`)
- **Versión:** rehecha con las «Respuestas» de smorales-ia (`issue.md` §Respuestas, 06-12): RF-24 · P1–P6, y las que tocan
  a esta RF: RF-20 · P1 y P3, RF-21 · P2, RF-23 · P1, INT-1 · P2 y P3. Las seis preguntas que traía quedan respondidas y
  salen de §7; los criterios C1..C18 conservan su número (los cita `01-spec-INT-1.md`) y C19..C24 son nuevos.

## 1. Objetivo
El admin de una empresa con un plan en curso puede cambiar de plan (rige desde el próximo período, sin prorrateo y sin
bajar a un plan con menos miembros que los actuales), cancelar (deja de cobrar y conserva el acceso hasta el fin del
período pagado) y reanudar antes de que venza. Al llegar a `periodoFin`, la tarea diaria `cobros` cierra la cancelación,
la cuenta queda `suspendida (cancelacion)` y los admins reciben `cuenta_suspendida`. `GET account` muestra la cancelación
pendiente y el plan próximo. Es lógica del núcleo con tres rutas nuevas; la pantalla Plan (RF-39) es de otra tanda.

## 2. Contexto (fuentes)
- **RF-24** (Spec §1.6): el requisito de esta spec (`POST account/change-plan { planId }`, `POST account/cancel`,
  `POST account/resume`, las llamadas a Mercado Pago, el cierre por la tarea al llegar a `periodoFin` y el mensaje «Quita
  personas antes de cambiar a este plan»). Sin ⚠ en el mapa.
- **Respuestas** (`issue.md` §Respuestas, líneas 19-73): regla común (línea 21: «impago, cancelación y operador emiten
  `cuenta_suspendida` a los admins»); **RF-24 · P1** (solo admins, 403 antes de todo, línea 45); **RF-24 · P2** (textos de
  los 409, línea 46); **RF-24 · P3** (plan oculto, cancelación pendiente, plan sin precio con Mercado Pago y el orden de las
  comprobaciones, línea 47); **RF-24 · P4** (`cuenta_suspendida` «plan cancelado» al cerrar, línea 48); **RF-24 · P5**
  (`GET account` con `cancelarAlFinal` y `planProximo`, línea 49); **RF-24 · P6** (sin correo confirmado, línea 50);
  **RF-20 · P1** (`planProximo` y su paso en `aplicar` nacen en el bloque 1; la regla de miembros con su texto en un solo
  lugar, línea 31); **RF-20 · P3** (plan oculto → 400, línea 33); **RF-21 · P2** (falla de Mercado Pago → 500 con el
  mensaje genérico; corte a los 10 s, línea 35); **RF-23 · P1** (mismo `{enlace}`; responde también RF-24 · P4, línea 40);
  **INT-1 · P2** («exactamente 1 `PUT`»; el `fetch` simulado responde la búsqueda; no se guarda el id, manda RF-21, línea
  71); **INT-1 · P3** (`{plan}` de `pago_recibido` = el plan nuevo, línea 72).
- **RF-11** (Spec §1.4): estados `prueba`, `activa`, `pago_pendiente`, `suspendida` y el motivo `cancelacion`; `GET account`.
- **RF-12** (Spec §1.4): «miembros» = personas + invitaciones pendientes (`plataforma/limites.ts:34` · `miembrosDe`).
- **RF-13** (Spec §1.4) y **RN-02** (Spec §1.1): con la cuenta suspendida el plan sigue disponible; nada se borra.
- **RF-17** (Spec §1.5): la sesión de soporte es de solo lectura (`api/handler.ts:388` ya responde 403 a todo lo que no es GET).
- **RF-18** (Spec §1.6): `ProveedorCobro` (`cambiarPlan`, `cancelar`, `reanudar`), punto único `app.cobro.aplicar`,
  `Suscripcion.proveedor?` (`manual` si falta); lo construye el bloque 1 (`01-spec-RF-18.md` §3 SÍ, líneas 59-87).
  **RF-21** (Spec §1.6): adaptador `mercadopago`; su `cambiarPlan`, `cancelar` y `reanudar` ubican la preaprobación con
  `GET /preapproval/search?external_reference=<id de la empresa>` y hacen el `PUT` (`01-spec-RF-21.md` líneas 86-92); lo
  construye el bloque 2. **RF-23** (Spec §1.6): tarea diaria `cobros` en `cobro/morosidad.ts`; su spec deja a esta el
  cierre de la cancelación y su `cuenta_suspendida` (`01-spec-RF-23.md` §3 NO, líneas 104-106).
- **RF-28** (Spec §1.7): `cobros` es diaria; el endpoint y el candado son de RF-28.
- **RF-30** (Spec §1.7, tabla «Textos de avisos»): `cuenta_suspendida` y `pago_recibido`; ya están en
  `avisos/catalogo.ts:50` y `avisos/textos.ts`.
- **RF-39** (Spec §1.9): la pantalla Plan «según `v0/plan`»: «Cambiar» y «Cancelar» con la cuenta `activa` o
  `pago_pendiente` (`capa_estructura_sass/v0/plan/components/estructura/plan/plan-actual.tsx:62`).
- **RN-05** (Spec §1.1): montos CLP en texto canónico. **RN-07**: un plan sin precio se contrata solo con cobro manual.
- **ADR-034** (capa estructural propia), **ADR-002** (todo en el núcleo), **ADR-010** (nada sin una persona).
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §5 (campo
  `cancelarAlFinal`), §9.3 (filas Cambiar plan, Cancelar, Reanudar) y §9.8;
  `capa_estructura_sass/referencias/mercadopago-suscripciones.md` filas «Cambiar monto», «Pausar», «Reactivar», «Cancelar».
- Código medido (FA-48), 06-dic-2026: no existe `capabase_core/src/cobro/` (Glob vacío: lo crean los bloques 1 y 2);
  `api/rutas.ts` solo tiene `emp("GET", "account")` (línea 38) y ninguna de las tres rutas; `Suscripcion`
  (`types.ts:580-590`) no tiene `cancelarAlFinal` ni `planProximo`; `Cuenta` (`types.ts:600-614`) no tiene
  `cancelarAlFinal` ni `planProximo`; `cuentaDe` (`plataforma/cuenta.ts:24-48`) arma `GET account`; el texto «Quita personas
  antes de cambiar a este plan» no aparece en `capabase_core` (Grep); un error no `HttpError` sale como 500 «Algo no salió
  bien. Inténtalo de nuevo en unos segundos.» (`api/handler.ts:395-398`). Nada de RF-24 está hecho.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Tres rutas nuevas con sesión de empresa en `RUTAS`: `POST account/change-plan`, `POST account/cancel`,
  `POST account/resume`, con su caso en la matriz de aislamiento (RF-03). Las tres responden 200 `{"ok":true}` (S8).
- Solo un admin: editor, lector y sesión de soporte → 403 «Tu rol no permite esta acción» en las tres, antes de toda otra
  comprobación y sin llamar al proveedor. · Respuesta RF-24 · P1.
- Ninguna de las tres exige el correo confirmado. · Respuesta RF-24 · P6.
- `change-plan { planId }`, orden fijo de comprobaciones (Respuesta RF-24 · P3): rol (403) → plan (400 «El plan no
  existe»: sin `planId`, inexistente u oculto con `visible: false` y distinto del `planId` actual) → estado (409 «Tu cuenta
  no tiene un plan en curso» si la cuenta no está `activa` ni `pago_pendiente`) → cancelación pendiente (409 «Tu plan
  tiene una cancelación pendiente. Reanúdalo para cambiar de plan.» con `cancelarAlFinal: true`, con cualquier proveedor)
  → miembros (409 «Quita personas antes de cambiar a este plan» si `limites.miembros` del plan pedido < miembros actuales,
  RF-12) → plan sin precio (409 «Este plan es a convenir. Escríbenos para coordinar el cambio.» solo si el proveedor de la
  suscripción es `mercadopago` y el plan pedido tiene `precioMensual` vacío; con `manual` se permite) → proveedor →
  cambio local: guarda el plan pedido en `planProximo` sin tocar `planId`, estado ni período.
- La regla de miembros y su texto viven en un solo lugar, que usan `change-plan` y `POST account/subscribe`.
  · Respuesta RF-20 · P1.
- El plan próximo entra al abrir el período siguiente: el `pago_confirmado` aplicado por `app.cobro.aplicar` deja
  `planId` = `planProximo`, borra `planProximo` y el `{plan}` de `pago_recibido` es el plan nuevo. Nace en el bloque 1
  (Respuesta RF-20 · P1 e INT-1 · P3); aquí se comprueba unido a `change-plan` (C2) y solo se agrega si el bloque 1 no lo dejó.
- `cancel`: rol → estado (409 «Tu cuenta no tiene un plan en curso» fuera de `activa` y `pago_pendiente`) → 409 «Tu plan ya
  tiene una cancelación pendiente» si `cancelarAlFinal` ya es `true` → proveedor → marca `cancelarAlFinal: true`; el estado
  y `periodoFin` no cambian. · Respuesta RF-24 · P2.
- `resume`: rol → con `cancelarAlFinal: true` y `ahora < periodoFin` → proveedor → borra `cancelarAlFinal`; si no, 409
  «Tu plan no tiene una cancelación pendiente». · Respuesta RF-24 · P2.
- Proveedor = el de la suscripción (`Suscripcion.proveedor`, `manual` si falta, RF-18): con `manual`, ninguna llamada
  externa; con `mercadopago`, `cambiarPlan`, `cancelar` y `reanudar` del adaptador de RF-21 (un `PUT /preapproval/{id}` cada
  uno, con el nuevo `auto_recurring.transaction_amount`, `status: "paused"` y `status: "authorized"`). Primero el proveedor
  y después el cambio local: si el proveedor falla, la ruta responde 500 «Algo no salió bien. Inténtalo de nuevo en unos
  segundos.» y la suscripción queda igual. · Respuesta RF-21 · P2.
- Cierre al fin del período, dentro de la tarea diaria `cobros` (`cobro/morosidad.ts` de RF-23) y antes de la mora manual
  y del `sincronizar`: cada suscripción `activa` o `pago_pendiente` con `cancelarAlFinal: true` y `periodoFin ≤ ahora`; con
  `mercadopago`, un `PUT /preapproval/{id}` con `status: "canceled"` (método opcional del proveedor, S7); después queda
  `suspendida` con `suspendidaPor: "cancelacion"`, sin `cancelarAlFinal`, `planProximo` ni `morosaDesde`, y se emite
  `cuenta_suspendida` a los admins con `{motivo}` «plan cancelado», `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan`
  y período = el `periodoFin` cerrado. Un error del proveedor deja esa suscripción igual y sin aviso (se reintenta en la
  próxima corrida) y no detiene a las demás. · Respuesta RF-24 · P4.
- `GET account`, para cualquier rol: `cancelarAlFinal` (booleano, siempre presente) y `planProximo` (el plan, con la misma
  forma que `plan`, solo si la suscripción lo tiene). · Respuesta RF-24 · P5.
- Tipos: `Suscripcion.cancelarAlFinal?: boolean`; `Cuenta.cancelarAlFinal: boolean` y `Cuenta.planProximo?: Plan`
  (`Suscripcion.planProximo?` lo deja el bloque 1, RF-20 · P1).

**NO**
- La interfaz `ProveedorCobro`, el selector de proveedor, `eventos_cobro`, el cobro pagado, el período nuevo y el aviso
  `pago_recibido` de un `pago_confirmado` (→ #22 RF-18, bloque 1 · Spec §1.6 · `01-spec-RF-18.md` §3 SÍ, líneas 59-87).
- `POST account/subscribe`, su orden de comprobaciones y su uso de la regla de miembros (→ #22 RF-20, bloque 1 · Spec §1.6
  · `issue.md:30-31`, RF-19 · P5 y RF-20 · P1). Aquí solo se deja la regla en un solo lugar (C24).
- `cambiarPlan`, `cancelar`, `reanudar` y `sincronizar` del adaptador de Mercado Pago, la búsqueda por `external_reference`,
  el corte a los 10 s y `POR_CONFIRMAR_MP` (→ #22 RF-21, bloque 2 · Spec §1.6 · `01-spec-RF-21.md` líneas 86-92). Aquí solo
  se agrega el cierre con `status: "canceled"`.
- La mora, sus avisos, la suspensión por impago, el `sincronizar` de la tarea `cobros`, `cuenta_reactivada` al pagar desde
  `suspendida (cancelacion)` y `POST plataforma/orgs/:id/sync` (→ #22 RF-23, bloque 3 · Spec §1.6 · `01-spec-RF-23.md` §3 SÍ,
  líneas 55-94).
- El endpoint `POST plataforma/tareas`, el candado en `tareas_corridas` y la corrida al arrancar (→ #22 RF-28, bloque 4 ·
  Spec §1.7 · `01-spec-RF-28.md` §3 SÍ).
- `POST plataforma/orgs/:id/change-plan` del operador (RF-16): sigue rigiendo desde ya; `Suscripciones.cambiarPlan` no cambia.
- Prorrateo o cobro de diferencias; comprobar `trabajosMes` al cambiar de plan (RF-24 solo nombra miembros).
- `change-plan` con el `planId` actual: ningún criterio lo fija (S9, P1).
- Filas de bitácora de la empresa por cambiar, cancelar o reanudar: RF-24 no las pide.
- Guardar el id de la preaprobación de Mercado Pago en `suscripciones` (Respuesta INT-1 · P2: manda RF-21).
- Pantallas, el SDK (`capabase_core/src/client.ts`) y `capabase_core/docs/CONTRATO-UI.md`: la tanda es solo backend
  (`issue.md:17`); la pantalla Plan es RF-39 (Spec §1.9).
- Flow y Lemon Squeezy (RF-43, RF-44, Spec §1.10): fuera de esta tanda (`issue.md:17`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/cambios.ts` | crear | `change-plan`, `cancel` y `resume` de la empresa (rol, plan, estado, cancelación pendiente, miembros, plan sin precio, proveedor, cambio local) y el cierre de una cancelación vencida con su `cuenta_suspendida` |
| `capabase_core/src/cobro/morosidad.ts` | modificar | (creado por RF-23) la tarea `cobros` llama primero al cierre de las cancelaciones vencidas de `cambios.ts` |
| `capabase_core/src/cobro/proveedor.ts` | modificar | (creado por RF-18) miembro opcional `cerrarCancelacion?` de `ProveedorCobro` (S7) |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | (creado por RF-21) `cerrarCancelacion`: ubica la preaprobación como sus otros métodos y hace `PUT /preapproval/{id}` con `status: "canceled"` |
| `capabase_core/src/cobro/aplicar.ts` | modificar | (creado por RF-18) solo si el bloque 1 no dejó el paso `planProximo` → `planId` (RF-20 · P1) |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | Cambios de RF-24 en un solo `update` cada uno (plan próximo, marcar y deshacer la cancelación, cerrarla con `suspendida (cancelacion)`) |
| `capabase_core/src/plataforma/limites.ts` | modificar | La regla de miembros para un plan pedido con su texto, junto a `miembrosDe`; solo si el bloque 1 no la dejó en otro archivo (si la dejó, `cambios.ts` la importa de ahí) |
| `capabase_core/src/plataforma/cuenta.ts` | modificar | `cuentaDe` entrega `cancelarAlFinal` y `planProximo` |
| `capabase_core/src/types.ts` | modificar | `Suscripcion.cancelarAlFinal?: boolean`; `Cuenta.cancelarAlFinal: boolean` y `Cuenta.planProximo?: Plan` |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("POST", "account/change-plan")`, `emp("POST", "account/cancel")`, `emp("POST", "account/resume")` |
| `capabase_core/src/api/handler.ts` | modificar | los tres casos en `conSesion`, que llaman al motor |
| `capabase_core/src/engine/capabase.ts` | modificar | instanciar `cobro/cambios.ts` y exponer los tres métodos que usa el handler |
| `capabase_core/test/cobro-cambios.test.ts` | crear | pruebas de C1..C17 y C19..C23 (store en archivo o en memoria en carpeta temporal, reloj fijo, `fetch` simulado, sin red) |
| `capabase_core/test/aislamiento/casos-cambios-plan.ts` | crear | casos de la matriz RF-03 para las tres rutas (C18) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes de prueba (inventados): empresa A «Empresa Prueba» con tres personas (admin
`admin@prueba.test` con `correoVerificado: true`, editor y lector) y ninguna invitación pendiente; empresa B «Otra Empresa»
con su admin; planes `inicial` «Inicial» (`precioMensual: "29000"`, `limites { trabajosMes: 30, miembros: 3 }`, visible),
`profesional` «Profesional» (`"49000"`, `{ 150, 10 }`, visible), `oculto` «Plan Oculto» (`"19000"`, `{ 150, 10 }`,
`visible: false`) y `convenio` «Convenio» (`precioMensual: ""`, `{ 1000, 3 }`, visible); suscripción de A `activa`,
`planId: "profesional"`, `periodoInicio: "2026-12-01T03:00:00.000Z"`, `periodoFin: "2027-01-01T03:00:00.000Z"`,
`proveedor: "manual"`; reloj en `2026-12-10T12:00:00.000Z`; `CAPABASE_APP_URL=https://app.prueba.test`; `fetch` global
simulado (espía). «A con Mercado Pago» = la misma suscripción con `proveedor: "mercadopago"`, `CAPABASE_COBRO=mercadopago`,
`MP_API_URL=https://mp.prueba.test`, las dos variables de RF-21 con valores inventados (`MP_ACCESS_TOKEN` =
`token-de-prueba`), y el `fetch` simulado que responde 200 a `GET https://mp.prueba.test/preapproval/search?external_reference=<id
de A>` con la preaprobación `pre-123` no cancelada (en la forma que lee el adaptador de RF-21) y 200 a todo `PUT`.
«Avisos de A» = la colección `avisos` de A (`store.paraEmpresa(A)`).

- **C1** · Dado A · Cuando el admin llama `POST account/change-plan` con `{ "planId": "inicial" }` · Entonces responde 200
  con `{"ok":true}`; la suscripción de A queda con `planId: "profesional"`, `planProximo: "inicial"`, `estado: "activa"` y
  el mismo `periodoFin`; `GET account` con la sesión del admin y con la del lector trae `plan.id` `"profesional"`,
  `limites` `{ trabajosMes: 150, miembros: 10 }`, `planProximo.id` `"inicial"`, `planProximo.nombre` `"Inicial"` y
  `cancelarAlFinal: false` (antes del cambio, `cancelarAlFinal: false` y sin la clave `planProximo`); el `fetch` simulado no
  recibe llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P5
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C1 · el cambio de plan queda para el próximo período»
- **C2** · Dado A como queda en C1 · Cuando se llama `app.cobro.aplicar("manual", [{ tipo: "pago_confirmado", orgId: A,
  idExterno: "pago-30", monto: "29000", moneda: "CLP", fecha: "2027-01-01", periodo: "2027-01" }])` · Entonces la
  suscripción queda con `planId: "inicial"` y sin `planProximo`; `GET account` trae `plan.id` `"inicial"`, `limites`
  `{ trabajosMes: 30, miembros: 3 }` y no trae la clave `planProximo`; los avisos de A tienen `pago_recibido` cuyo cuerpo
  contiene «por el plan Inicial de Empresa Prueba, período enero de 2027» y ninguno contiene «Profesional»
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 e INT-1 · P3
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C2 · el plan próximo entra con el período nuevo»
- **C3** · Dado A con una invitación pendiente (3 personas + 1 = 4 miembros) · Cuando el admin llama `POST
  account/change-plan { "planId": "inicial" }` · Entonces responde 409 con `{"error":"Quita personas antes de cambiar a
  este plan"}` y la suscripción de A queda igual (sin `planProximo`, `planId: "profesional"`); sin la invitación (3
  miembros, como C1) el mismo pedido responde 200
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C3 · no se baja a un plan con menos miembros que los actuales»
- **C4** · Dado A con Mercado Pago · Cuando el admin llama `POST account/change-plan { "planId": "inicial" }` · Entonces el
  `fetch` simulado recibe exactamente 1 `PUT`: URL `https://mp.prueba.test/preapproval/pre-123`, cabecera `Authorization`
  `Bearer token-de-prueba` y un cuerpo JSON cuyo `auto_recurring.transaction_amount` es `29000`; responde 200 y la
  suscripción queda con `planProximo: "inicial"` y `planId: "profesional"` · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C4 · Mercado Pago: cambiar plan actualiza el monto»
- **C5** · Dado A · Cuando el admin llama `POST account/cancel` · Entonces responde 200 con `{"ok":true}`; la suscripción
  queda con `cancelarAlFinal: true`, `estado: "activa"` y el mismo `periodoFin`; `GET account` trae `estado` `"activa"`,
  `cancelarAlFinal: true` y ninguna franja `suspendida`; el `fetch` simulado no recibe llamadas
  · **Respuesta:** issue.md §Respuestas RF-24 · P5
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C5 · cancelar mantiene el acceso hasta el fin del período»
- **C6** · Dado A con Mercado Pago · Cuando el admin llama `POST account/cancel` y después `POST account/resume` · Entonces
  el `fetch` simulado recibe exactamente 2 `PUT` a `https://mp.prueba.test/preapproval/pre-123`: el primero con cuerpo
  `status` `"paused"` y el segundo con `status` `"authorized"`; las dos rutas responden 200 y al final la suscripción no
  tiene `cancelarAlFinal` · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C6 · Mercado Pago: cancelar pausa y reanudar autoriza»
- **C7** · Dado A con `cancelarAlFinal: true` · Cuando el admin llama `POST account/resume` · Entonces responde 200 con
  `{"ok":true}`, la suscripción queda `activa` sin `cancelarAlFinal`, `GET account` trae `cancelarAlFinal: false` y el
  `fetch` simulado no recibe llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P5
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C7 · reanudar deshace la cancelación antes de que venza»
- **C8** · Dado A con Mercado Pago y un `fetch` simulado que responde 200 a la búsqueda y 500 a todo `PUT` · Cuando el
  admin llama `POST account/change-plan { "planId": "inicial" }`, después `POST account/cancel`, y (con la suscripción
  sembrada con `cancelarAlFinal: true`) `POST account/resume` · Entonces las tres responden 500 con `{"error":"Algo no salió
  bien. Inténtalo de nuevo en unos segundos."}`; tras la primera la suscripción no tiene `planProximo`, tras la segunda no
  tiene `cancelarAlFinal`, y tras la tercera sigue con `cancelarAlFinal: true`
  · **Respuesta:** issue.md §Respuestas RF-21 · P2 e INT-1 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C8 · si el proveedor falla, la suscripción queda igual»
- **C9** · Dado A con `cancelarAlFinal: true` y el reloj en `2027-01-02T12:00:00.000Z` (después de `periodoFin`, sin que
  haya corrido la tarea); y en otro caso A sin `cancelarAlFinal` con el reloj de siempre · Cuando el admin llama `POST
  account/resume` · Entonces las dos responden 409 con `{"error":"Tu plan no tiene una cancelación pendiente"}`, la
  suscripción queda igual y el `fetch` simulado no recibe llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C9 · no se reanuda una cancelación vencida ni inexistente»
- **C10** · Dado A con `cancelarAlFinal: true` · Cuando el admin llama `POST account/cancel` · Entonces responde 409 con
  `{"error":"Tu plan ya tiene una cancelación pendiente"}`, la suscripción queda igual y el `fetch` simulado no recibe
  llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C10 · cancelar dos veces»
- **C11** · Dado A en `prueba` y, en otro caso, A `suspendida` con `suspendidaPor: "impago"` · Cuando el admin llama `POST
  account/change-plan { "planId": "inicial" }` y `POST account/cancel` · Entonces las cuatro respuestas son 409 con
  `{"error":"Tu cuenta no tiene un plan en curso"}` (ninguna 402 `cuenta_suspendida`) y la suscripción queda igual
  · **Respuesta:** issue.md §Respuestas RF-24 · P2
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C11 · sin plan en curso no se cambia ni se cancela»
- **C12** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-05T12:00:00.000Z"` · Cuando el admin llama `POST
  account/change-plan { "planId": "inicial" }` y después `POST account/cancel` · Entonces las dos responden 200, la
  suscripción queda con `planProximo: "inicial"`, `cancelarAlFinal: true`, `estado: "pago_pendiente"` y el mismo `morosaDesde`
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C12 · con pago pendiente se puede cambiar y cancelar»
- **C13** · Dado A con Mercado Pago y tres sesiones de A: editor, lector y una sesión de soporte (RF-17) · Cuando cada una
  llama `POST account/change-plan { "planId": "inicial" }`, `POST account/cancel` y `POST account/resume` · Entonces las
  nueve respuestas son 403 con `{"error":"Tu rol no permite esta acción"}`, la suscripción queda igual y el `fetch` simulado
  no recibe llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P1
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C13 · solo un admin cambia, cancela o reanuda»
- **C14** · Dado A · Cuando el admin llama `POST account/change-plan` con `{ "planId": "no_existe" }` y luego con `{}` ·
  Entonces las dos responden 400 con `{"error":"El plan no existe"}` y la suscripción queda igual
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C14 · plan inexistente»
- **C15** · Dado A `activa` con `cancelarAlFinal: true` y `planProximo: "inicial"`, y B `activa`, manual, con
  `cancelarAlFinal: true` y `periodoFin: "2027-02-01T03:00:00.000Z"` · Cuando se corre la tarea `cobros` con `ahora =
  2027-01-02T12:00:00.000Z`, dos veces · Entonces A queda `suspendida` con `suspendidaPor: "cancelacion"`, sin
  `cancelarAlFinal`, `planProximo` ni `morosaDesde`; los avisos de A tienen 0 `pago_fallido` y exactamente 2
  `cuenta_suspendida` del admin (canal `app` y `correo`; siguen 2 tras la segunda corrida) con asunto «Tu cuenta quedó
  suspendida» y un cuerpo que contiene «quedó suspendida (plan cancelado)» y «https://app.prueba.test/configuracion/plan»;
  `GET account` del admin de A responde 200 con `estado` `"suspendida"`, `motivoSuspension` `"cancelacion"` y
  `cancelarAlFinal: false`; B no cambia y sus avisos no tienen `cuenta_suspendida` · **Respuesta:** issue.md §Respuestas
  RF-24 · P4
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C15 · al fin del período la cancelación suspende la cuenta y avisa»
- **C16** · Dado A con Mercado Pago, `cancelarAlFinal: true` y `periodoFin: "2027-01-01T03:00:00.000Z"` · Cuando se corre
  la tarea `cobros` con `ahora = 2027-01-02T12:00:00.000Z`, dos veces · Entonces entre las dos corridas el `fetch` simulado
  recibe exactamente 1 `PUT`, a `https://mp.prueba.test/preapproval/pre-123` con cuerpo `status` `"canceled"`; A queda
  `suspendida` con `suspendidaPor: "cancelacion"` y sus avisos tienen exactamente 2 `cuenta_suspendida`
  · **Respuesta:** issue.md §Respuestas INT-1 · P2 y RF-24 · P4
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C16 · Mercado Pago: la tarea cancela la preaprobación»
- **C17** · Dado A con Mercado Pago, `cancelarAlFinal: true` y `periodoFin` vencido, un `fetch` simulado que responde 200 a
  la búsqueda y 500 a todo `PUT`, y la empresa D manual `activa` con `cancelarAlFinal: true` y `periodoFin:
  "2027-01-01T03:00:00.000Z"` · Cuando se corre la tarea `cobros` con `ahora = 2027-01-02T12:00:00.000Z` · Entonces la tarea
  termina sin lanzar; A sigue `activa` con `cancelarAlFinal: true` y 0 `cuenta_suspendida` en sus avisos; D queda
  `suspendida` con `suspendidaPor: "cancelacion"` y 2 `cuenta_suspendida` · **Respuesta:** issue.md §Respuestas RF-24 · P4
  («solo si el cierre se completa»)
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C17 · un error del proveedor no suspende, no avisa ni detiene a las demás»
- **C18** · Dado `RUTAS` con las tres rutas nuevas y `capabase_core/test/aislamiento/casos-cambios-plan.ts` con un caso por
  cada una · Cuando se corre `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` · Entonces termina con
  código 0 («C4 · una ruta con sesión sin caso hace fallar la matriz», «C5 · toda ruta con sesión pide sesión» y «C8 · A
  queda igual después de la matriz» en verde), `RUTAS` tiene `{ metodo: "POST", patron: "account/change-plan", sesion:
  true }`, lo mismo con `account/cancel` y `account/resume`, sin `operador`, y cada una sin cookie responde 401 con
  `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** el comando (salida sin `FAIL`) y `git diff origin/dev...HEAD -- 'capabase_core/src/api/rutas.ts' ':(exclude).fabrica'`
  muestra las tres líneas agregadas `emp("POST", "account/change-plan"),`, `emp("POST", "account/cancel"),` y
  `emp("POST", "account/resume"),`
- **C19** · Dado A con Mercado Pago · Cuando el admin llama `POST account/change-plan { "planId": "oculto" }` · Entonces
  responde 400 con `{"error":"El plan no existe"}`, la suscripción queda igual y el `fetch` simulado no recibe llamadas
  · **Respuesta:** issue.md §Respuestas RF-24 · P3 (a) y RF-20 · P3
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C19 · no se cambia a un plan oculto»
- **C20** · Dado A con `cancelarAlFinal: true` y, en otro caso, A con Mercado Pago y `cancelarAlFinal: true` · Cuando el
  admin llama `POST account/change-plan { "planId": "inicial" }` · Entonces las dos responden 409 con `{"error":"Tu plan
  tiene una cancelación pendiente. Reanúdalo para cambiar de plan."}`, la suscripción queda igual (sin `planProximo`, con
  `cancelarAlFinal: true`) y el `fetch` simulado no recibe llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P3 (b)
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C20 · con una cancelación pendiente no se cambia de plan»
- **C21** · Dado A con Mercado Pago y, en otro caso, A (manual) · Cuando el admin llama `POST account/change-plan
  { "planId": "convenio" }` · Entonces con Mercado Pago responde 409 con `{"error":"Este plan es a convenir. Escríbenos
  para coordinar el cambio."}`, la suscripción queda igual y el `fetch` simulado no recibe llamadas; con `manual` responde
  200, la suscripción queda con `planProximo: "convenio"` y `planId: "profesional"`, y el `fetch` simulado no recibe
  llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P3 (c)
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C21 · un plan a convenir no se cambia con Mercado Pago»
- **C22** · Dado cinco casos: (a) A, sesión del editor, `{ "planId": "no_existe" }`; (b) A en `prueba`, admin,
  `{ "planId": "oculto" }`; (c) A en `prueba` con una invitación pendiente (4 miembros), admin, `{ "planId": "inicial" }`;
  (d) A con Mercado Pago, `cancelarAlFinal: true` y una invitación pendiente, admin, `{ "planId": "inicial" }`; (e) A con
  Mercado Pago y una invitación pendiente, admin, `{ "planId": "convenio" }` · Cuando cada uno llama `POST
  account/change-plan` · Entonces responden (a) 403 «Tu rol no permite esta acción», (b) 400 «El plan no existe», (c) 409
  «Tu cuenta no tiene un plan en curso», (d) 409 «Tu plan tiene una cancelación pendiente. Reanúdalo para cambiar de
  plan.» y (e) 409 «Quita personas antes de cambiar a este plan» (en `{"error": …}`); en los cinco la suscripción queda
  igual y el `fetch` simulado no recibe llamadas · **Respuesta:** issue.md §Respuestas RF-24 · P3 (orden) y P1
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C22 · orden de las comprobaciones al cambiar de plan»
- **C23** · Dado A cuyo admin tiene `correoVerificado: false` · Cuando el admin llama `POST account/change-plan
  { "planId": "inicial" }`, después `POST account/cancel` y después `POST account/resume` · Entonces las tres responden 200
  con `{"ok":true}` y la suscripción queda con `planProximo: "inicial"` y sin `cancelarAlFinal`
  · **Respuesta:** issue.md §Respuestas RF-24 · P6
  · **Verifica:** `capabase_core/test/cobro-cambios.test.ts` › «C23 · cambiar, cancelar y reanudar no exigen correo confirmado»
- **C24** · Dado la rama del bloque 3 construida · Cuando se corre `grep -rn "Quita personas antes de cambiar a este plan"
  capabase_core/src | wc -l` · Entonces imprime `1` (el texto está en un solo lugar del código, que usan `change-plan` y
  `POST account/subscribe`) · **Respuesta:** issue.md §Respuestas RF-20 · P1 («texto en un solo lugar»)
  · **Verifica:** el comando y su salida `1` (no es un caso de vitest: mide el código fuente, no un comportamiento)

Comando del bloque: `pnpm --filter @capabase/core test -- cobro-cambios` (en la nube, antes:
`test -d node_modules || pnpm install --frozen-lockfile`, FA-138). La suite completa del núcleo sigue en verde
(`pnpm --filter @capabase/core test`), en especial `cobro-morosidad.test.ts` de RF-23 (C15 y C16: la mora manual y el
`sincronizar` no cambian para las suscripciones sin `cancelarAlFinal`), `cobro-mercadopago.test.ts` de RF-21 y
`consola-acciones.test.ts` (el `change-plan` del operador sigue rigiendo desde ya).

No aplica la Regla D ni textos de pantalla: la tanda es solo backend (issue #22 «Notas»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** las tres rutas y la tarea escriben en `suscripciones`; la tarea suspende cuentas y manda
  `cuenta_suspendida` por correo a los admins. Con Mercado Pago en un ambiente real, `PUT /preapproval/{id}` con `paused` o
  `canceled` deja de cobrar al cliente y `canceled` no se deshace (irreversible en el proveedor). Mitigación: primero el
  proveedor y después el cambio local (C8, C17); el aviso sale solo si el cierre se completa (C17); todas las pruebas usan
  `fetch` simulado, reloj fijo, datos inventados, correo `consola` y la base en archivo o en memoria; nunca Mercado Pago, el
  correo ni la base reales. Nada se borra (RN-02).
- **Riesgo de seguridad:** tres rutas nuevas con sesión de empresa: el revisor-seguridad mira rol admin y soporte de solo
  lectura (C13, C22 a) y aislamiento (C18). `MP_ACCESS_TOKEN` es secreto: en las pruebas va un valor inventado y nunca se
  escribe en un log, un error ni una respuesta (el 500 lleva el mensaje genérico, C8).
- **Mismo bloque que RF-23:** su tarea `cobros` abre la mora de un período manual vencido (`01-spec-RF-23.md` C15); el
  cierre de esta spec corre antes dentro de la misma tarea, así una suscripción con la cancelación vencida queda
  `suspendida (cancelacion)` y no entra en mora (C15: 0 `pago_fallido`). Se construyen juntas en el bloque 3.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**`, `capabase_core/src/engine/**`,
  `capabase_core/src/cobro/**` y `capabase_core/src/plataforma/**` (`riesgo.reglas_proyecto` de `factory.config.json`;
  skill `reglas-proyecto` §revisor-riesgo). Sin auto-merge: lo revisa smorales-ia. Nada de `.claude/`, `.github/` ni
  `*.check.mjs`.
- **S1** · Los bloques 1 y 2 dejan: `app.cobro.aplicar` en `capabase_core/src/cobro/aplicar.ts` con el paso
  `planProximo` → `planId`, `Suscripcion.planProximo?` y `Suscripcion.proveedor?` (RF-18, RF-20 · P1); la interfaz en
  `cobro/proveedor.ts` (RF-21 · P1); el adaptador `manual` en `cobro/manual.ts` con `cambiarPlan`, `cancelar` y `reanudar`
  sin llamadas (`01-spec-RF-18.md` líneas 71-73), y el de Mercado Pago en `cobro/mercadopago.ts`, que ubica la preaprobación
  por `external_reference` sin guardar su id (`01-spec-RF-21.md` líneas 86-89 · Respuesta INT-1 · P2). RF-23 deja la tarea
  `cobros` en `cobro/morosidad.ts` (`01-spec-RF-23.md` §4). Si un bloque anterior eligió otro archivo, se corrige la fila de
  §4 antes de construir este bloque.
- **S2** · «Rige desde el próximo período» = el plan pedido se guarda en `planProximo` y pasa a `planId` cuando el
  `pago_confirmado` abre el período nuevo. Con Mercado Pago el monto nuevo se cobra en ese mismo cobro (`PUT` de C4).
  Fuente: RF-24, RF-18, Respuesta RF-20 · P1 y diseño §9.3 («Rige desde el próximo cobro»).
- **S3** · Solo un admin, sin exigir correo confirmado. Fuente: Respuestas RF-24 · P1 y P6; convención del motor
  (`engine/capabase.ts:422` y siguientes: ajustes de la empresa con `requireRole(s, "admin")`).
- **S4** · Estados: `change-plan` y `cancel` en `activa` o `pago_pendiente`; `resume` con `cancelarAlFinal: true` y
  `ahora < periodoFin`. Fuente: RF-39 «según `v0/plan`» (`plan-actual.tsx:62`) y RF-24 («antes de que venza»); textos de
  Respuesta RF-24 · P2. «El plan no existe» es el texto que ya usa el núcleo (`plataforma/acciones.ts:75`).
- **S5** · Miembros actuales = personas + invitaciones pendientes, como RF-12 (`miembrosDe`, `plataforma/limites.ts:34`); la
  comparación es «`limites.miembros` del plan pedido < miembros actuales» (3 miembros y plan de 3 → se permite, C3 y C21).
- **S6** · Orden de `change-plan`: rol → plan → estado → cancelación pendiente → miembros → plan sin precio → proveedor →
  cambio local (Respuesta RF-24 · P3). Un error del proveedor no se atrapa en la ruta: lo responde el manejador general del
  handler con 500 y el mensaje genérico (`api/handler.ts:395-398`), como pide Respuesta RF-21 · P2.
- **S7** · El cierre de la cancelación lo hace la tarea diaria `cobros` (RF-28 la lista como diaria; RF-24 dice «la
  tarea»), antes de la mora manual y del `sincronizar` de RF-23. `ProveedorCobro` (RF-18) no trae un método para el cierre:
  se agrega uno **opcional** (`cerrarCancelacion?`; con `mercadopago` hace el `PUT` con `canceled`; `manual`, Flow y Lemon
  Squeezy no lo necesitan: RF-43 `at_period_end=1`, RF-44 «vence al final del período»), así la batería de contrato y los
  adaptadores futuros no cambian. Es un paso propio de la tarea, aparte de la función por empresa que comparte con
  `POST plataforma/orgs/:id/sync` (`01-spec-RF-23.md` líneas 86-93): sincronizar desde la consola no cierra cancelaciones.
- **S8** · Las tres rutas responden `{"ok":true}`, como las demás mutaciones sin cuerpo propio del handler
  (`api/handler.ts:161,170,183`); la Spec no fija la respuesta.
- **S9** · `change-plan` con el `planId` actual (visible u oculto) pasa la comprobación de plan, como contratar (Respuesta
  RF-20 · P3: «salvo que sea el `planId` actual»), y deja la suscripción sin `planProximo`, como contratar el plan actual
  (Respuesta RF-20 · P1: «si es el `planId` actual, sin `planProximo`»). Ningún criterio lo fija (P1).

## 7. Preguntas abiertas
- P1 · `change-plan` con el `planId` actual cuando hay un `planProximo` pendiente, ¿borra el plan próximo (vuelve al plan
  actual) y, con Mercado Pago, hace el `PUT` con el monto del plan actual (S9)? · **Bloquea:** no (S9; ningún criterio lo
  fija) · **Se resuelve con:** Spec RF-24 y Respuestas RF-20 · P1 y P3, respuesta de smorales-ia.

## 8. Fuera de la Spec
- `cancelarAlFinal` y `planProximo` en `GET account`: RF-11 no los lista; entran al SÍ solo por Respuesta RF-24 · P5
  (`issue.md:49`). Los usa el v0 de la pantalla Plan (`plan-actual.tsx:32,63`).
- Los textos de los 409 de RF-24 (salvo «Quita personas antes de cambiar a este plan») y el `cuenta_suspendida` «plan
  cancelado» al cerrar: la Spec no los fija; salen de Respuestas RF-24 · P2, P3 y P4.
- El texto «El cambio rige desde tu próximo período (…). No se cobran diferencias.» del v0
  (`dialogo-cambiar-plan.tsx:80-82`) es de la pantalla (RF-39), no de esta tanda.
