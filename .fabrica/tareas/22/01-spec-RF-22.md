# Spec · tarea 22 · RF-22 Historial y facturas (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22

## 1. Objetivo
Las personas de una empresa con sesión pueden ver el historial de cobros de su cuenta (fecha, período, monto, estado,
folio) y descargar el PDF de la factura que subió el operador. Además queda en el núcleo la interfaz `EmisorDte` con su
implementación `manual`, para enchufar más adelante un emisor de factura electrónica sin tocar las rutas.

## 2. Contexto (fuentes)
- Spec RF-22 (§1.6): `GET account/payments` (fecha, período, monto, estado, folio), `GET account/payments/:id/invoice`
  (PDF que subió el operador), interfaz `EmisorDte` con implementación `manual` (el operador registra folio y PDF). Sin ⚠ en el mapa.
- Spec RF-16 (§1.5): el operador ya registra la factura con `PUT plataforma/payments/:id/invoice` (folio y PDF). Hoy lo
  hace `CobrosPlataforma.guardarFactura` (`capabase_core/src/plataforma/cobros.ts`), que guarda `factura { folio, archivo }` en el cobro.
- Spec RF-13 (§1.4): con la cuenta `suspendida`, ver, descargar y el plan siguen disponibles · RN-02.
- Spec RN-01 · RF-01 · RF-03 (§1.1, §1.2): lo de otra empresa responde 404 como si no existiera; `cobros` se abre solo
  con `store.paraEmpresa(orgId)`; la matriz de aislamiento exige un caso por cada ruta con sesión.
- Spec RN-05 (§1.1): montos CLP en texto canónico.
- ADR-034 · Consecuencias: la factura electrónica automática queda fuera de la v1. ADR-002: el cambio va al núcleo.
- Diseño de referencia (no normativo): `capa_estructura_sass/01-diseno-construccion.md` §9.9 (forma de `EmisorDte`) y la
  tabla de rutas «Con sesión de usuario» de §14.
- Skill `reglas-proyecto`: `capabase_core/src/api/**` es riesgo alto; el cambio del núcleo lleva su prueba en `capabase_core/test/`.

## 3. Alcance
**SÍ**
- Dos rutas nuevas con sesión de empresa en la tabla `RUTAS`: `GET account/payments` y `GET account/payments/:id/invoice`.
- `GET account/payments` responde `{ items }` con los cobros de la empresa de la sesión, del más nuevo al más viejo.
  Cada ítem trae `id`, `fecha`, `periodo`, `monto`, `estado` y `folio`, este último solo si el cobro tiene factura.
- `GET account/payments/:id/invoice` entrega el PDF guardado en `factura.archivo` del cobro de la propia empresa.
- Cobro de otra empresa o inexistente: 404 «El cobro no existe», con la misma respuesta en los dos casos. Cobro propio
  sin factura: 404 «El cobro no tiene factura».
- Las dos rutas responden igual con la cuenta suspendida (RF-13) y para los tres roles (S1).
- Casos de las dos rutas en la matriz de aislamiento (RF-03).
- Interfaz `EmisorDte` con su implementación `emisorDteManual`, exportadas desde `@capabase/core/server`. La manual no
  emite nada: deja el folio y el PDF al operador.

**NO**
- Pantalla de historial y botón «Descargar factura» (RF-39, Spec §1.9): el issue pide «Solo backend».
- Métodos del SDK (`capabase_core/src/client.ts`) y `capabase_core/docs/CONTRATO-UI.md`: RF-22 no los pide.
- Cambiar cómo el operador registra o anula un cobro o su factura (RF-16 ya construido): `plataforma/cobros.ts` y
  `datos/cobros-plataforma.ts` no se modifican; `CobrosPlataforma.deEmpresa` se reutiliza tal cual.
- Conectar `EmisorDte` al motor (`CapabaseConfig`, `engine/capabase.ts`) o llamarlo al confirmar un pago: un emisor real es
  una tarea aparte (ADR-034 · Consecuencias; diseño §9.9).
- Campos fuera de RF-22 en el ítem (`tieneFactura` del v0, `moneda`, `proveedor`, `medio`, `registradoPor`, `factura.archivo`, `orgId`).
- Filtros o paginación del historial.
- Morosidad, cambiar, cancelar y reanudar (RF-23, RF-24): tienen su propia spec en esta tanda.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/historial.ts` | crear | historial de la empresa (mapea `CobrosPlataforma.deEmpresa` a los campos de RF-22) y lectura de la factura por `paraEmpresa(orgId)` + `storage.get` |
| `capabase_core/src/cobro/emisor-dte.ts` | crear | interfaz `EmisorDte` y `emisorDteManual` |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("GET", "account/payments")` y `emp("GET", "account/payments/:id/invoice")` |
| `capabase_core/src/api/handler.ts` | modificar | acciones de las dos rutas en `conSesion` (JSON y respuesta PDF) |
| `capabase_core/src/types.ts` | modificar | tipo del ítem del historial (`CobroHistorial`) |
| `capabase_core/src/server.ts` | modificar | exporta `EmisorDte` y `emisorDteManual` |
| `capabase_core/test/historial-cobros.test.ts` | crear | pruebas de C1..C9 |
| `capabase_core/test/aislamiento/casos-historial-cobros.ts` | crear | casos de la matriz RF-03 para las dos rutas (siembra un cobro con factura en A); C10 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea). Datos inventados de las pruebas: empresa A «Empresa Prueba A» con
`cob_a1` (`fecha` "2026-10-05", `periodo` "2026-10", `monto` "129000", `estado` "pagado", proveedor `manual`) y
`cob_a2` (`fecha` "2026-11-05", `periodo` "2026-11", `monto` "129000", `estado` "pendiente"); a `cob_a1` el operador le
subió la factura con `CobrosPlataforma.guardarFactura` (folio "F-1001", PDF = los bytes de `"%PDF-1.4\n% factura de prueba\n"`).
Empresa B «Empresa Prueba B» sin cobros.

- **C1** · Dado la tabla `RUTAS` · Cuando se buscan `GET account/payments` y `GET account/payments/:id/invoice` · Entonces
  las dos están con `sesion: true` y sin `operador`, y una llamada a cada una sin cookie ni `Authorization` responde 401
  con el cuerpo `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C1 · las dos rutas están en RUTAS con sesión de empresa»
- **C2** · Dado la empresa A con `cob_a1` y `cob_a2` y la sesión de su admin · Cuando llama `GET account/payments` ·
  Entonces responde 200 y el JSON es igual (`toEqual`) a
  `{ "items": [ { "id": "cob_a2", "fecha": "2026-11-05", "periodo": "2026-11", "monto": "129000", "estado": "pendiente" }, { "id": "cob_a1", "fecha": "2026-10-05", "periodo": "2026-10", "monto": "129000", "estado": "pagado", "folio": "F-1001" } ] }`:
  el más nuevo primero, `monto` es un string y ningún ítem trae las claves `orgId`, `moneda`, `proveedor`, `medio`,
  `registradoPor` ni `factura`
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C2 · el historial trae fecha, período, monto, estado y folio»
- **C3** · Dado la empresa B sin cobros y la sesión de su admin · Cuando llama `GET account/payments` · Entonces responde
  200 con `{ "items": [] }`
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C3 · una empresa sin cobros recibe la lista vacía»
- **C4** · Dado la sesión de un admin de A · Cuando llama `GET account/payments/cob_a1/invoice` · Entonces responde 200,
  `Content-Type` es `application/pdf`, `Content-Disposition` empieza con `attachment;`, `Cache-Control` es
  `private, no-store` y el cuerpo es byte a byte el PDF que subió el operador
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C4 · descarga el PDF de la factura que subió el operador»
- **C5** · Dado la sesión de un admin de A · Cuando llama `GET account/payments/cob_a2/invoice` (cobro propio sin factura) ·
  Entonces responde 404 con el cuerpo `{"error":"El cobro no tiene factura"}`
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C5 · un cobro sin factura responde 404»
- **C6** · Dado la sesión del admin de B · Cuando llama `GET account/payments/cob_a1/invoice` (cobro de A) y después
  `GET account/payments/cob_no_existe/invoice` · Entonces las dos responden 404 con el mismo cuerpo
  `{"error":"El cobro no existe"}`, y `GET account/payments` de B no contiene `cob_a1` ni `F-1001`
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C6 · el cobro de otra empresa responde como si no existiera»
- **C7** · Dado un editor y un lector de A, cada uno con su sesión · Cuando cada uno llama `GET account/payments` y
  `GET account/payments/cob_a1/invoice` · Entonces las cuatro respuestas son 200 (la lista es la de C2 y el PDF el de C4)
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C7 · editor y lector ven el historial y descargan la factura»
- **C8** · Dado la suscripción de A con `estado` "suspendida" y `suspendidaPor` "impago" · Cuando su admin llama
  `GET account/payments` y `GET account/payments/cob_a1/invoice` · Entonces responden 200 con la misma lista de C2 y el
  mismo PDF de C4 (RF-13), no 402
  · **Verifica:** `capabase_core/test/historial-cobros.test.ts` › «C8 · con la cuenta suspendida el historial sigue disponible»
- **C9** · Dado `emisorDteManual` importado de `../src/server` y asignado a una variable de tipo `EmisorDte` · Cuando se
  llama `emitir(cob_a2, perfil)` con un perfil de facturación inventado · Entonces la promesa resuelve `null`, el
  cobro `cob_a2` leído del store sigue sin `factura` y `storage.exists("plataforma/facturas/cob_a2.pdf")` es `false`;
  y `pnpm --filter @capabase/core typecheck` termina con código 0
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
  va al orquestador. Las pruebas usan un `FileStore`/PGlite y un `LocalStorage` en una carpeta temporal, con datos inventados.
- **Riesgo de seguridad:** que una empresa lea el cobro o la factura de otra (RN-01): lo cubren C6 y C10. La ruta de
  `factura.archivo` en el almacenamiento no sale en la respuesta (C2).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/rutas.ts` y `capabase_core/src/api/handler.ts`
  (`riesgo.reglas_proyecto` y skill `reglas-proyecto`) y `capabase_core/src/cobro/**` (`riesgo.reglas_proyecto`). Nunca auto-merge.
- **S1** · Las dos rutas valen para los tres roles (admin, editor, lector). Fuente: RF-22 no restringe el rol, mientras
  RF-19 y RF-08 dicen «Solo admins» cuando lo restringen; RF-13 mantiene ver y descargar. Ver P1.
- **S2** · El ítem trae exactamente los cinco campos de RF-22 más `id` (necesario para llamar a `:id/invoice`); `folio`
  sale de `factura.folio` y falta si el cobro no tiene factura. Fuente: RF-22 y el tipo `Cobro` de `capabase_core/src/types.ts`.
- **S3** · Orden del más nuevo al más viejo por `fecha`: el que ya da `CobrosPlataforma.deEmpresa`
  (`capabase_core/src/plataforma/cobros.ts`), y el que muestra el v0 de RF-39
  (`capa_estructura_sass/v0/plan/components/estructura/plan/historial-de-cobros.tsx`, «del más reciente al más antiguo»).
- **S4** · «El cobro no existe» es el texto que ya usa el núcleo para un cobro inexistente (`plataforma/cobros.ts`,
  `COBRO_NO_EXISTE`); «El cobro no tiene factura» es nuevo y técnico: la Spec no fija esos textos (P2).
- **S5** · `EmisorDte` tiene `emitir(cobro, perfil)` como en el diseño §9.9; como la manual no emite, la firma es
  `Promise<{ folio: string; pdf: Buffer } | null>` y `null` significa «lo registra el operador». Fuente: RF-22 y diseño §9.9.
- **S6** · El bloque 1 de esta tanda (RF-18) crea también archivos en `capabase_core/src/cobro/`; los de esta spec tienen
  nombres propios (`historial.ts`, `emisor-dte.ts`) y no dependen de él.

## 7. Preguntas abiertas
- P1 · ¿El historial de cobros y la descarga de factura son solo para admins, como los datos de facturación (RF-19)?
  La spec sigue el texto de RF-22, que no restringe el rol (S1, C7) · **Bloquea:** no · **Se resuelve con:** Spec RF-22
  (agregar «Solo admins» si así se quiere; C7 pasaría a 403 «Tu rol no permite esta acción» para editor y lector).
- P2 · ¿El 404 de un cobro propio sin factura dice «El cobro no tiene factura»? · **Bloquea:** no · **Se resuelve con:**
  Spec RF-22 (hoy no fija el texto).

## 8. Fuera de la Spec
- Nada del issue queda fuera: el pedido nombra RF-22 sin detalles extra. El campo `tieneFactura` del v0
  (`capa_estructura_sass/v0/plan/components/estructura/plan/historial-de-cobros.tsx`) no está en RF-22; la pantalla de
  RF-39 puede deducirlo de `folio`.
