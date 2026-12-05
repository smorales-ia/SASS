# Spec · tarea 22 · RF-18 · Proveedor de cobro (bloque 1 · proveedor, contrato y facturación)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 1 «proveedor, contrato y facturación» (RF-18, RF-19, RF-20; base) · esta spec cubre solo RF-18.

## 1. Objetivo
El núcleo gana la pieza común del cobro: la interfaz `ProveedorCobro`, la elección del proveedor por `CAPABASE_COBRO`
(con `manual` de respaldo), el punto único que aplica los eventos de pago una sola vez, las rutas públicas de
notificación y de vuelta del navegador, y la batería de contrato que todo adaptador de pasarela debe pasar. La usan
RF-20 (manual), RF-21 (Mercado Pago), RF-23 (morosidad) y, más adelante, RF-43 y RF-44, sin tocar el núcleo otra vez.
Quienes lo notan: los admins de cada empresa (estado de cuenta y avisos de pago) y el proveedor que notifica.

## 2. Contexto (fuentes)
- **Spec §1.6 · RF-18** (mapa: def. línea 83, §1.6; citada también en §1.10 ×3; sin ⚠): requisito completo de esta spec.
- Spec §1.1 · **RN-05** (montos CLP en texto canónico; `sumDecimals`/`equalDecimals`) · **RN-07** (plan sin precio →
  solo manual) · **RN-09** (sin proveedor de pago configurado, el cobro es manual) · RN-01 (aislamiento).
- Spec §1.4 · RF-11 (estados `prueba`, `activa`, `pago_pendiente`, `suspendida`; `periodoInicio`, `periodoFin`).
  RF-10 (`precioMensual` vacío = sin precio).
- Spec §1.7 · RF-25 (`avisos.emitir` con clave evento + empresa + usuario + período) · RF-30 (textos de `pago_recibido`
  y `pago_fallido`, «admins»).
- Spec §1.6 · RF-20, RF-21, RF-23, RF-24 y §1.10 · RF-43, RF-44: solo para trazar el NO y la batería.
- RF-03 (Spec §1.2): toda ruta pública debe estar en la lista permitida de `capabase_core/test/aislamiento.test.ts:344-348`
  (su «C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera de la lista», línea 391) y ninguna colección por
  empresa se abre fuera de `paraEmpresa` (su «C10», línea 499).
- ADR-034 (capa estructural propia; módulo `cobro` en `capabase_core`; Mercado Pago primero, Flow y Lemon Squeezy
  preparados) · ADR-002 (el cambio va al núcleo) · ADR-010 (dato ausente sale `______`).
- Issue #22 «Notas» (`issue.md:16`): «Flow (RF-43) y Lemon Squeezy (RF-44) NO entran en esta tanda: solo deben poder
  enchufarse después pasando la batería de contrato» · «todas las pruebas simulan fetch, como las de S3» · «Módulos nuevos
  en capabase_core/src/{cobro,…}/» · «Montos con sumDecimals y equalDecimals» · «Solo backend».
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §3 (líneas 97-103:
  `suscripciones.proveedor`, `cobros.idExterno`, `eventos_cobro`), §9.1 (líneas 286-317: `ProveedorCobro`, `EventoCobro`,
  `cobro/aplicar.ts`, batería), §14 (líneas 544-545: rutas `cobro/:proveedor/*`, «`GET` o `POST` … vuelta»), §15 (línea
  597: `CAPABASE_COBRO`, por omisión `manual`). Referencia de Mercado Pago
  (`capa_estructura_sass/referencias/mercadopago-suscripciones.md`, línea 52): «espera 200 o 201 en menos de 22
  segundos; si no, reintenta».
- Specs hermanas de esta tanda (leídas): `01-spec-RF-20.md` (NO, líneas 57-60, y S5: el pago del operador se aplica como
  `pago_confirmado` con `idExterno` = id del cobro ya creado, sin un segundo cobro), `01-spec-RF-21.md` (S1: interfaz y
  selector en `capabase_core/src/cobro/proveedor.ts`; S6: la firma inválida llega como `HttpError(401)`; P2: qué responde
  la ruta si la consulta falla «lo decide RF-18»), `01-spec-RF-23.md` (NO, líneas 58-60; S1: punto único en
  `cobro/aplicar.ts` y campo de proveedor en la suscripción, `manual` si falta). Todo lo que esas specs dejan a RF-18 está
  en el SÍ de abajo.
- Código medido (FA-48), el 05-dic-2026: no existe `capabase_core/src/cobro/` (Glob); `Suscripcion` no tiene `proveedor`
  (`capabase_core/src/types.ts:580-590`) y `Cobro` no tiene `idExterno` (`types.ts:619-635`); nada escribe
  `eventos_cobro` (Grep). Rutas públicas en `capabase_core/src/api/rutas.ts:24-35` y su despacho en
  `capabase_core/src/api/handler.ts:112-146` y `:377-378`; un `HttpError` sale con su status y otro error como 500
  «Algo no salió bien. Inténtalo de nuevo en unos segundos.» (`handler.ts:395-398`); ruta inexistente → 404
  «Ruta no encontrada» (`handler.ts:393`). Patrón de adaptador elegido por variables y pasado por config:
  `correoFromEnv` (`capabase_core/src/avisos/correo.ts:34-46`) y `CapabaseConfig.correo` (`engine/capabase.ts:96-97`,
  `:172`). `insert` con un id repetido lanza «Duplicado» en los dos stores (`store/file-store.ts:67`,
  `store/postgres-store.ts:189`). Cambios de la suscripción en un solo `update` (`plataforma/suscripciones.ts:107-110`).
  Enlace a la pantalla del plan: `CAPABASE_APP_URL` + `/configuracion/plan` (`plataforma/acciones.ts:22-25`). Una variable
  sin valor en un aviso sale `______` (`avisos/textos.ts:18`).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Tipos en `capabase_core/src/cobro/proveedor.ts`: `ProveedorCobro` con `id` y los seis métodos de RF-18 (`iniciar`,
  `cambiarPlan`, `cancelar`, `reanudar`, `procesarNotificacion`, `sincronizar`); `procesarNotificacion` recibe
  `{ cabeceras, query, cuerpo }` (cuerpo crudo como texto) y, como `sincronizar`, devuelve `EventoCobro[]`. `EventoCobro`
  = `pago_confirmado` (`orgId`, `idExterno`, `monto` texto CLP canónico, `moneda: "CLP"`, `fecha`, `periodo` `AAAA-MM`),
  `pago_rechazado` (`orgId`, `idExterno`, `motivo`) o `suscripcion_cancelada` (`orgId`).
- Elección del proveedor: `cobroFromEnv(env)` en `proveedor.ts`. Sin `CAPABASE_COBRO` o con `manual` → `manual`, sin
  log (S8). Con otro valor cuyo adaptador no existe o no tiene sus variables → `manual` y una sola línea
  `console.warn` que nombra `CAPABASE_COBRO` y `manual`, nunca un valor de variable (RF-18 · RN-09 · skill `stack-app`
  §Doppler). En este bloque ningún otro adaptador existe: RF-21 suma el caso `mercadopago`.
- `CapabaseConfig.cobro?: ProveedorCobro`: si viene, manda sobre las variables (S9). El motor expone `app.cobro` con:
  `proveedor` (el elegido), `proveedorPara(plan)` (un plan con `precioMensual` vacío → siempre `manual`, RN-07) y
  `aplicar(proveedorId, eventos)` (el punto único). Esa es la superficie que usan las pruebas y RF-20, RF-21 y RF-23.
- Adaptador `manual` en `capabase_core/src/cobro/manual.ts` (archivo compartido con RF-20, que fija su `iniciar`):
  `sincronizar` devuelve `[]`, `procesarNotificacion` devuelve `[]`, y `cambiarPlan`, `cancelar` y `reanudar` se cumplen
  sin llamar a `fetch` (no hay pasarela que avisar, RN-09).
- Punto único `capabase_core/src/cobro/aplicar.ts`: cada evento se registra primero en la colección de plataforma
  `eventos_cobro` con id `<proveedorId>:<idExterno>` (para `suscripcion_cancelada`, la clave que le ponga el adaptador);
  si ese id ya existe, el evento no se vuelve a aplicar, también con dos llamadas a la vez (el `insert` atómico de los dos
  stores). La colección se abre solo en ese archivo.
- `pago_confirmado` aplicado: un cobro en `cobros` de la empresa (por `paraEmpresa`) con `estado: "pagado"`,
  `proveedor` = `proveedorId`, `monto`, `moneda: "CLP"`, `fecha`, `periodo` e `idExterno`, salvo que la empresa ya tenga
  un cobro cuyo `id` es ese `idExterno` (el que registró el operador, RF-20 S5): entonces no se crea otro (S11); la
  suscripción queda `estado: "activa"`, sin `suspendidaPor`, con `proveedor` = `proveedorId` y período nuevo (S2); aviso
  `pago_recibido` a los admins (S3).
- `pago_rechazado` aplicado: la suscripción queda `estado: "pago_pendiente"` y aviso `pago_fallido` a los admins con
  `{plan}`, `{empresa}`, `{motivo}` y `{enlace}` (S3); no se crea cobro.
- Montos: el aplicador no convierte `monto` a número; se guarda el texto tal como lo trae el evento (RN-05).
- Campos nuevos opcionales en `capabase_core/src/types.ts`: `Suscripcion.proveedor?: string` (sin valor se lee `manual`,
  RN-09) y `Cobro.idExterno?: string`.
- Rutas públicas en `RUTAS`: `POST cobro/:proveedor/notificacion`, `GET cobro/:proveedor/vuelta` y
  `POST cobro/:proveedor/vuelta` (S7), sin sesión ni comprobación de origen.
- `POST cobro/:proveedor/notificacion`: si `:proveedor` no es el `id` del proveedor elegido, o es `manual` → 404
  «Ruta no encontrada» sin llamar a nadie (S6). Si lo es: pasa a `procesarNotificacion` las cabeceras (claves en
  minúsculas), la query y el cuerpo crudo; aplica lo que devuelve con `app.cobro.aplicar`; responde 200. Un `HttpError`
  del adaptador sale con su status y su mensaje (401 para la firma inválida, S5) y otro error, como 500 con el mensaje
  genérico, para que el proveedor reintente; en ambos casos sin efectos.
- `GET` y `POST cobro/:proveedor/vuelta` con el proveedor elegido (no `manual`): 303 con `Location` =
  `CAPABASE_APP_URL` (sin barra final) + `/configuracion/plan?pago=confirmando`, sin cambiar la suscripción ni llamar al
  proveedor; con otro `:proveedor`, 404 «Ruta no encontrada».
- Batería de contrato `capabase_core/src/cobro/contrato.test-kit.ts` (no la recoge vitest como prueba propia: no termina
  en `.test.ts`). Exporta `casosContrato(arnes)` (los seis casos, en este orden y con estos nombres: «contratar
  redirige», «firma inválida se rechaza sin efectos», «notificación válida se confirma consultando y se aplica una vez»,
  «rechazo produce pago_rechazado», «cambiar, cancelar y reanudar llaman al proveedor», «sincronizar recupera un pago
  perdido»; cada uno `{ nombre, correr }`, y `correr()` rechaza si el adaptador no cumple) y `probarContrato(titulo,
  arnes)`, que registra un `describe` con un `it` por caso. Durante cada caso `globalThis.fetch` es el simulador del arnés,
  que anota cada petición, y al terminar vuelve el anterior. Qué revisa cada caso: S10.
- La batería no se importa desde el código que corre en producción: ningún otro archivo de `capabase_core/src` la importa
  ni importa `vitest`.

**NO**
- `iniciar` del manual (`{ tipo: "instrucciones", texto }`), `POST account/subscribe`, el aviso `operador_pago_manual`
  y que `POST plataforma/orgs/:id/payments` llame a `app.cobro.aplicar` (→ #22 RF-20 · Spec §1.6, mismo bloque 1; su
  spec lo tiene en su SÍ).
- `GET/PUT account/billing-profile` y el 400 «Completa los datos de facturación de tu empresa» (→ #22 RF-19 · Spec §1.6,
  mismo bloque 1).
- El adaptador `mercadopago` (firma `x-signature`, `POST /preapproval`, consultas, `MP_*`), su caso en `cobroFromEnv` y
  la consulta del recurso en la vuelta (`procesarVuelta`) (→ #22 RF-21 · Spec §1.6, bloque 2; su spec lo tiene en su SÍ).
- `morosaDesde`, el `{fecha}` de `pago_fallido`, que un segundo rechazo no reinicie la mora ni repita el aviso del día 0,
  los avisos de los días 3 y 7, la suspensión por impago, `cuenta_reactivada`, el efecto de `suscripcion_cancelada` y la
  tarea `cobros` que llama a `sincronizar` (→ #22 RF-23 · Spec §1.6, bloque 3; su spec lo tiene en su SÍ y modifica
  `cobro/aplicar.ts`). Aquí `suscripcion_cancelada` solo queda registrado en `eventos_cobro`.
- `account/change-plan`, `account/cancel`, `account/resume` y sus estados (→ #22 RF-24 · Spec §1.6, bloque 3).
- `POST plataforma/tareas` y el arranque de las diarias (→ #22 RF-28 · Spec §1.7, bloque 4).
- Adaptadores `flow` y `lemonsqueezy`, moneda USD y `precioUsd` (Spec §1.10 RF-43, RF-44; `issue.md:16`).
- Conectar `POST plataforma/orgs/:id/sync` (RF-16, hoy «cobro manual: sin cambios», `plataforma/acciones.ts:93-97`) a
  `sincronizar`: ver P4.
- Crear un cobro `rechazado` al aplicar `pago_rechazado`; comparar el monto con el precio del plan.
- Pantallas, el SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`, `capabase_core/README.md`:
  la tanda es solo backend (`issue.md:16`).
- Tocar `plataforma/cobros.ts`, `plataforma/acciones.ts`, `datos/cobros-plataforma.ts`, los textos o el catálogo de
  avisos, `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`); dependencias nuevas; refactor
  vecino del enrutador o del motor.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/proveedor.ts` | crear | `ProveedorCobro`, `EventoCobro`, el tipo de la notificación, `cobroFromEnv` y `proveedorPara` |
| `capabase_core/src/cobro/manual.ts` | crear | adaptador `manual`: `sincronizar`, `procesarNotificacion`, `cambiarPlan`, `cancelar`, `reanudar` (su `iniciar` lo fija RF-20 en el mismo bloque) |
| `capabase_core/src/cobro/aplicar.ts` | crear | punto único: `eventos_cobro`, cobro pagado, estado, período nuevo, proveedor y avisos |
| `capabase_core/src/cobro/contrato.test-kit.ts` | crear | batería de contrato: `casosContrato` y `probarContrato` |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | dos cambios en un solo `update` cada uno: pago confirmado (activa, período, proveedor) y pago pendiente |
| `capabase_core/src/types.ts` | modificar | `Suscripcion.proveedor?` y `Cobro.idExterno?` |
| `capabase_core/src/engine/capabase.ts` | modificar | `CapabaseConfig.cobro?`; instanciar y exponer `app.cobro` (`proveedor`, `proveedorPara`, `aplicar`) |
| `capabase_core/src/api/rutas.ts` | modificar | las tres rutas públicas `cobro/:proveedor/*` |
| `capabase_core/src/api/handler.ts` | modificar | acciones de la notificación y de la vuelta |
| `capabase_core/test/cobro-proveedor.test.ts` | crear | pruebas de C1–C15 y C19 |
| `capabase_core/test/cobro-contrato.test.ts` | crear | pruebas de C16–C18 (adaptador simulado bueno y defectuosos, sin red) |
| `capabase_core/test/aislamiento.test.ts` | modificar | `PUBLICAS_PERMITIDAS` suma las tres rutas `cobro/:proveedor/*` (C15) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo); gana sobre la regla de
pruebas co-ubicadas de `spec-factory` y se reporta.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes (inventados, RO-86): empresa A «Empresa Prueba» con un admin (`admin@prueba.test`) y un
editor (`editor@prueba.test`); empresa B «Otra Empresa» con su admin; plan `inicial` «Inicial» con `precioMensual:
"49000"` y plan `empresa` con `precioMensual: ""`; `CAPABASE_APP_URL=https://app.prueba.test`; reloj fijo en
`2026-12-21T15:00:00.000Z`; `Correo` simulado (nunca un envío real); «el simulado» = un `ProveedorCobro` de prueba con
`id: "ensayo"` cuyos métodos son espías, pasado como `CapabaseConfig.cobro`. Eventos: **E1** = `{ tipo:
"pago_confirmado", orgId: <A>, idExterno: "pago-1", monto: "49000", moneda: "CLP", fecha: "2026-12-21", periodo:
"2026-12" }` · **E2** = `{ tipo: "pago_rechazado", orgId: <A>, idExterno: "pago-2", motivo: "Tarjeta rechazada de
prueba" }`. «Avisos de A» = la colección `avisos` de A por `paraEmpresa`.

- **C1** · Dado `cobroFromEnv({})` y `cobroFromEnv({ CAPABASE_COBRO: "manual" })` con `console.warn` espiado · Cuando se
  llaman · Entonces los dos devuelven un proveedor con `id: "manual"` y `console.warn` no se llamó
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C1 · sin proveedor configurado el cobro es manual»
- **C2** · Dado `console.warn` espiado · Cuando se llama `cobroFromEnv` con `{ CAPABASE_COBRO: "mercadopago" }` (sin
  ninguna variable `MP_*`), con `{ CAPABASE_COBRO: "flow" }` y con `{ CAPABASE_COBRO: "otro" }`, y después se crea un
  motor con `CAPABASE_COBRO=mercadopago` (sin `MP_*` ni `CapabaseConfig.cobro`) y se llama
  `app.cobro.proveedorPara(<plan inicial>)` tres veces · Entonces cada una de las tres primeras llamadas devuelve `id:
  "manual"` y deja exactamente una llamada nueva a `console.warn` cuyo texto contiene «CAPABASE_COBRO» y «manual»; el
  motor deja una sola llamada nueva a `console.warn` en total y las tres llamadas a `proveedorPara` devuelven `id: "manual"`
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C2 · sin sus variables se usa manual y el log avisa una vez»
- **C3** · Dado un motor con el simulado y `CAPABASE_COBRO=manual` en el entorno, con `console.warn` espiado · Cuando se
  leen `app.cobro.proveedor.id`, `app.cobro.proveedorPara(<plan inicial>).id` y `app.cobro.proveedorPara(<plan
  empresa>).id` · Entonces valen `"ensayo"`, `"ensayo"` y `"manual"`, y `console.warn` no se llamó
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C3 · un plan sin precio usa siempre manual»
- **C4** · Dado A con suscripción `prueba` (plan `inicial`, `pruebaHasta: "2026-12-30T00:00:00.000Z"`) y sin cobros, y
  B con suscripción `prueba` · Cuando se llama `app.cobro.aplicar("ensayo", [E1])` · Entonces los cobros de A son
  exactamente uno, con `estado: "pagado"`, `proveedor: "ensayo"`, `monto: "49000"`, `moneda: "CLP"`, `fecha:
  "2026-12-21"`, `periodo: "2026-12"` e `idExterno: "pago-1"`; la suscripción de A queda con `estado: "activa"`,
  `proveedor: "ensayo"`, `periodoInicio: "2026-12-21T15:00:00.000Z"`, `periodoFin: "2027-01-21T15:00:00.000Z"`, sin
  `suspendidaPor` y con el mismo `pruebaHasta`; la colección `eventos_cobro` tiene el registro con id `ensayo:pago-1`; los
  avisos de A tienen exactamente 2 registros `pago_recibido` (canal `app` y `correo`), los dos del admin y ninguno del
  editor, con asunto «Recibimos tu pago» y cuerpo «Recibimos el pago de $49.000 por el plan Inicial de Empresa Prueba,
  período 2026-12. Gracias.»; la suscripción, los cobros y los avisos de B no cambian
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C4 · un pago confirmado activa la cuenta con período nuevo y avisa»
- **C5** · Dado A como en C4, en un motor con `FileStore` (carpeta temporal) y en otro con `PostgresStore` (PGlite) ·
  Cuando se llama `app.cobro.aplicar("ensayo", [E1])` dos veces seguidas y después dos veces a la vez (`Promise.all`) con
  el mismo E1 · Entonces, en los dos stores, los cobros de A son exactamente uno, `eventos_cobro` tiene un solo registro
  con id `ensayo:pago-1` y los avisos `pago_recibido` de A son exactamente 2
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C5 · un evento repetido se aplica una sola vez»
- **C6** · Dado A en `prueba` con un cobro ya guardado `{ id: "cob_manual1", estado: "pagado", proveedor: "manual",
  monto: "49000", fecha: "2026-12-20", periodo: "2026-12" }` · Cuando se llama `app.cobro.aplicar("manual", [{ tipo:
  "pago_confirmado", orgId: <A>, idExterno: "cob_manual1", monto: "49000", moneda: "CLP", fecha: "2026-12-20", periodo:
  "2026-12" }])` · Entonces los cobros de A siguen siendo exactamente uno (`cob_manual1`, `estado: "pagado"`), la
  suscripción queda `activa` con `proveedor: "manual"` y `eventos_cobro` tiene el id `manual:cob_manual1`
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C6 · el pago que registró el operador no se duplica»
- **C7** · Dado A en `pago_pendiente` · Cuando se llama `app.cobro.aplicar("ensayo", [E1])` · Entonces la suscripción de
  A queda `activa` con `periodoFin: "2027-01-21T15:00:00.000Z"`
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C7 · un pago confirmado saca de pago pendiente»
- **C8** · Dado A en `activa` (plan `inicial`) y sin cobros · Cuando se llama `app.cobro.aplicar("ensayo", [E2])` y
  después otra vez con el mismo E2 · Entonces la suscripción de A queda `estado: "pago_pendiente"`; los cobros de A siguen
  vacíos; `eventos_cobro` tiene un solo registro con id `ensayo:pago-2`; los avisos de A tienen exactamente 2 registros
  `pago_fallido` (canal `app` y `correo`), del admin y ninguno del editor, con asunto «No pudimos cobrar tu plan» y un
  cuerpo que contiene «No pudimos cobrar el plan Inicial de Empresa Prueba: Tarjeta rechazada de prueba.» y
  «https://app.prueba.test/configuracion/plan»
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C8 · un rechazo deja pago pendiente y avisa»
- **C9** · Dado el cambio construido · Cuando una prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  el texto `"eventos_cobro"` (entre comillas dobles) aparece solo en `capabase_core/src/cobro/aplicar.ts`; y en
  `capabase_core/src/cobro/aplicar.ts` y `capabase_core/src/cobro/proveedor.ts` ninguna línea contiene `parseFloat(` ni
  `parseInt(`, ni una línea contiene a la vez `monto` y `Number(` (RN-05)
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C9 · un solo lugar aplica los eventos y los montos siguen en texto»
- **C10** · Dado un motor con el simulado, A en `prueba`, y `procesarNotificacion` del simulado que devuelve `[E1]` ·
  Cuando se hace `POST /api/cobro/ensayo/notificacion?topic=pago&id=pago-1`, sin cookie ni `Authorization`, con la
  cabecera `x-firma: valida` y el cuerpo crudo `{"data":{"id":"pago-1"}}`, y después la misma petición otra vez ·
  Entonces las dos respuestas son 200; `procesarNotificacion` recibió en cada llamada `cuerpo` igual a
  `{"data":{"id":"pago-1"}}`, `cabeceras["x-firma"]` igual a `"valida"` y `query` igual a `{ topic: "pago", id: "pago-1" }`;
  los cobros de A son exactamente uno y la suscripción de A está `activa`
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C10 · la notificación se procesa y se aplica una vez»
- **C11** · Dado el motor de C10 con A en `prueba` y `procesarNotificacion` del simulado que lanza `new HttpError(401,
  "Firma inválida")` · Cuando se hace `POST /api/cobro/ensayo/notificacion` con cualquier cuerpo · Entonces responde 401 con
  `{"error":"Firma inválida"}`; `eventos_cobro` sigue vacía; los cobros de A siguen vacíos; la suscripción de A es igual
  (`toEqual`) a la de antes; los avisos de A no cambian
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C11 · firma inválida: rechazo sin efectos»
- **C12** · Dado el motor de C10 con A en `prueba` y `procesarNotificacion` del simulado que la primera vez lanza
  `new Error("Proveedor respondió 503")` y la segunda devuelve `[E1]` · Cuando se hace la petición de C10 dos veces ·
  Entonces la primera responde 500 con `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}` y sin
  registros en `eventos_cobro` ni cobros de A; la segunda responde 200 y deja exactamente un cobro en A
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C12 · si la consulta falla, el proveedor puede reintentar»
- **C13** · Dado un motor con el simulado y otro sin `CapabaseConfig.cobro` ni `CAPABASE_COBRO` · Cuando se hace `POST`
  a `/api/cobro/manual/notificacion` y `/api/cobro/otro/notificacion` en el primero, y a
  `/api/cobro/mercadopago/notificacion` en el segundo · Entonces las tres responden 404 con `{"error":"Ruta no
  encontrada"}` y ningún método del simulado se llamó
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C13 · un proveedor que no es el elegido no existe»
- **C14** · Dado un motor con el simulado y A en `prueba` · Cuando se hace `GET /api/cobro/ensayo/vuelta?ref=abc` y `POST
  /api/cobro/ensayo/vuelta`, sin cookie; luego `GET /api/cobro/otro/vuelta`; y, en otro motor igual sin
  `CAPABASE_APP_URL`, `GET /api/cobro/ensayo/vuelta` · Entonces las dos primeras responden 303 con la cabecera `Location`
  igual a `https://app.prueba.test/configuracion/plan?pago=confirmando`, la suscripción de A es igual (`toEqual`) a la de
  antes y ningún método del simulado se llamó; la tercera responde 404 con `{"error":"Ruta no encontrada"}`; la cuarta
  responde 303 con `Location` igual a `/configuracion/plan?pago=confirmando`
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C14 · la vuelta redirige y no activa nada»
- **C15** · Dado `RUTAS` con las tres rutas nuevas y `PUBLICAS_PERMITIDAS` de `capabase_core/test/aislamiento.test.ts`
  con `"POST cobro/:proveedor/notificacion"`, `"GET cobro/:proveedor/vuelta"` y `"POST cobro/:proveedor/vuelta"` · Cuando
  corre `pnpm --filter @capabase/core exec vitest run aislamiento` · Entonces termina con 0 fallos; en `RUTAS` las tres
  tienen `sesion: false` y no tienen `operador`
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera
  de la lista» y «C10 · ninguna colección por empresa se abre fuera de datos»; `capabase_core/test/cobro-proveedor.test.ts`
  › «C15 · las rutas de cobro son públicas»
- **C16** · Dado en `capabase_core/test/cobro-contrato.test.ts` un adaptador de prueba «ensayo bueno» (firma HMAC-SHA256
  con un secreto inventado, consulta cada pago con `fetch` a `https://proveedor.prueba.test/…` y devuelve montos CLP
  canónicos) y su arnés · Cuando la prueba llama `probarContrato("ensayo bueno", arnes)` y, aparte, corre cada `correr()` de
  `casosContrato(arnes)` · Entonces la salida de vitest lista bajo «ensayo bueno» seis pruebas aprobadas con los seis
  nombres de §3 en ese orden, los seis `correr()` se cumplen, y después de la batería `globalThis.fetch` es la misma función
  que antes de correrla
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «C16 · un adaptador que cumple pasa los seis casos»
- **C17** · Dado el «ensayo bueno» de C16 con un solo defecto por variante · Cuando se corre el caso indicado de
  `casosContrato` con cada variante · Entonces el `correr()` de ese caso rechaza: (a) `iniciar` devuelve `{ tipo:
  "instrucciones", texto: "x" }` → «contratar redirige»; (b) acepta la notificación con firma inválida y devuelve un
  `pago_confirmado` → «firma inválida se rechaza sin efectos»; (c) devuelve `pago_confirmado` sin llamar a `fetch` →
  «notificación válida se confirma consultando y se aplica una vez»; (d) devuelve `monto: "49000.0"` → el mismo caso;
  (e) devuelve un `idExterno` distinto en cada llamada → el mismo caso; (f) la notificación de rechazo devuelve `[]` →
  «rechazo produce pago_rechazado»; (g) `cancelar` no hace ninguna petición → «cambiar, cancelar y reanudar llaman al
  proveedor»; (h) `sincronizar` devuelve `[]` → «sincronizar recupera un pago perdido»
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «C17 · la batería detecta cada defecto»
- **C18** · Dado el cambio construido · Cuando una prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  solo `capabase_core/src/cobro/contrato.test-kit.ts` tiene un `import` o `export … from` cuyo módulo contiene `vitest`, y
  ningún archivo tiene un `import`, `import(` o `export … from` cuyo módulo contiene `test-kit`
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «C18 · la batería no entra al código de producción»
- **C19** · Dado `globalThis.fetch` reemplazado por un espía y el adaptador `manual` · Cuando se llaman
  `sincronizar(<suscripción de A>)`, `procesarNotificacion({ cabeceras: {}, query: {}, cuerpo: "" })`,
  `cambiarPlan(<suscripción de A>, <plan inicial>)`, `cancelar(<suscripción de A>)` y `reanudar(<suscripción de A>)` ·
  Entonces las dos primeras devuelven `[]`, las otras tres se cumplen sin lanzar y el espía de `fetch` no se llamó
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C19 · el manual no llama a ninguna pasarela»
- **C20** · Dado el cambio construido (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`,
  FA-138) · Cuando corren `pnpm --filter @capabase/core test` y `pnpm --filter @capabase/core typecheck` desde la raíz ·
  Entonces los dos salen con código 0
  · **Verifica:** esos dos comandos y su código de salida

Regla D (botón en vuelo, gerundio) y mensajes de pantalla: no aplican, la tanda no trae pantallas (issue «Notas»: «Solo
backend»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** `aplicar` escribe en `cobros`, `suscripciones`, `eventos_cobro` y `avisos` (y el aviso por correo
  sale con un proveedor de correo real): un evento mal aplicado activa una cuenta sin pago o la deja en `pago_pendiente`,
  y un correo enviado no se deshace. Las pruebas usan `Correo` simulado, stores en memoria, en carpeta temporal o PGlite, y
  `fetch` simulado; nunca la base ni una pasarela reales. El registro en `eventos_cobro` va antes de los efectos: si un
  efecto falla después, el evento queda marcado y no se reaplica solo (lo recupera el operador o `sincronizar`); el
  constructor lo deja dicho en un comentario de `aplicar.ts`.
- **Riesgo de seguridad:** tres rutas públicas nuevas. En este bloque el único proveedor real es `manual`, así que la
  notificación responde 404 en todo ambiente hasta RF-21 (C13). La firma y la consulta al proveedor son del adaptador
  (RF-21) y la batería las exige (C17 b y c). El log de la elección nombra variables, nunca valores (skill `stack-app`
  §Doppler). El revisor-seguridad mira que ninguna ruta `cobro/*` lea sesión ni devuelva datos de una empresa.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**`, `capabase_core/src/engine/**`,
  `capabase_core/src/cobro/**` y `capabase_core/src/plataforma/**` (`factory.config.json` → `riesgo.reglas_proyecto`;
  skill `reglas-proyecto` §revisor-riesgo). Sin auto-merge. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · Archivos alineados con las specs hermanas: interfaz y selector en `cobro/proveedor.ts` (RF-21 S1), punto único
  en `cobro/aplicar.ts` (RF-23 S1, diseño §9.1), batería en `cobro/contrato.test-kit.ts` (Spec RF-18), `cobro/manual.ts`
  compartido con RF-20.
- **S2** · «Período nuevo» (RF-18) = `periodoInicio` el instante en que se aplica el evento y `periodoFin` un mes
  calendario después (mismo día y hora en UTC): los planes son mensuales (`precioMensual`, RF-10) y Mercado Pago cobra cada
  mes desde el pago (RF-21 `frequency: 1, frequency_type: "months"`). Un día que no existe en el mes siguiente (31 de enero)
  no lo fija ningún criterio. Ver P1.
- **S3** · Variables de los avisos: `{monto}` = «$» + `formatNumber` de `util/chile.ts` («$49.000»); `{periodo}` = el
  `periodo` del evento («2026-12»), que también es el período de la clave de idempotencia de `pago_recibido` (RF-25);
  `{plan}` = `nombre` del plan de la suscripción; `{empresa}` = `org.name`; `{enlace}` = `CAPABASE_APP_URL` +
  `/configuracion/plan` (`plataforma/acciones.ts:22-25`); `{fecha}` de `pago_fallido` sale `______` hasta RF-23
  (`avisos/textos.ts:18`). Ver P2.
- **S4** · `pago_confirmado` deja la cuenta `activa` desde cualquier estado (literal de RF-18); que además avise
  `cuenta_reactivada` desde `suspendida (impago)` es de RF-23. Ver P3 para una suspensión del operador.
- **S5** · Firma inválida → 401: el status lo fija RF-21 («si no, 401 sin efectos») y el adaptador lo lanza como
  `HttpError` (RF-21 S6). Un error que no es `HttpError` (la consulta al proveedor falló) → 500, para que el proveedor
  reintente (referencia de Mercado Pago, línea 52); responde a RF-21 P2.
- **S6** · Una notificación o vuelta para un `:proveedor` que no es el elegido, o para `manual`, responde como una ruta
  inexistente (404 «Ruta no encontrada», `handler.ts:393`): `manual` no recibe notificaciones (RF-20) y RF-18 no pide
  aceptar las de un proveedor no configurado.
- **S7** · La vuelta acepta `GET` y `POST` (diseño §14, línea 545; Flow devuelve el navegador con `token`, RF-43) y
  responde 303 (el navegador sigue con `GET` en los dos casos). Sin `CAPABASE_APP_URL`, `Location` es la ruta relativa.
- **S8** · Sin `CAPABASE_COBRO` no se avisa en el log: RN-09 hace del manual el caso normal y el diseño §15 lo da por
  omisión; el aviso de RF-18 es para un proveedor pedido «sin sus variables».
- **S9** · Un `ProveedorCobro` pasado en `CapabaseConfig.cobro` manda sobre las variables, como `correo`
  (`engine/capabase.ts:96-97`, `:172`): así las pruebas usan un proveedor simulado y un nicho podría enchufar uno propio.
- **S10** · Qué revisa cada caso de la batería (Spec RF-18): 1) `iniciar` con un plan con precio devuelve `{ tipo:
  "redirigir", url }` con `url` que empieza con `https://`; 2) la notificación con firma inválida rechaza con status 401,
  sin peticiones y sin eventos; 3) la notificación válida hace al menos una petición al simulador, devuelve un
  `pago_confirmado` con `monto` canónico (`^[1-9][0-9]*$`) igual (`equalDecimals`) al que informó el simulador, y aplicado
  dos veces con el aplicador sobre un store en memoria deja un solo cobro; 4) la notificación de un pago rechazado devuelve
  un `pago_rechazado`; 5) `cambiarPlan`, `cancelar` y `reanudar` hacen cada uno la petición (método y parte de la URL) que
  el arnés declara; 6) con el simulador informando un pago que no se notificó, `sincronizar` devuelve su `pago_confirmado`.
  El arnés trae el adaptador armado sobre el simulador, la empresa, el plan, la suscripción, las tres notificaciones de
  ejemplo y las peticiones esperadas; su forma exacta la fijan la batería y su prueba. El manual no pasa por la batería:
  RF-20 no lo pide y contratar con él da instrucciones (RF-21, RF-43 y RF-44 sí dicen «Pasa la batería»).
- **S11** · Un `pago_confirmado` cuyo `idExterno` es el `id` de un cobro de esa empresa no crea otro: es el pago que ya
  registró el operador (RF-20 S5 y su C10, «un solo cobro»).
- **S12** · `Suscripcion.proveedor` lo escribe el pago confirmado; sin valor se lee `manual` (RN-09). Lo necesita la tarea
  `cobros` de RF-23 (su S1) y lo trae el modelo del diseño §3.

## 7. Preguntas abiertas
- P1 · El «período nuevo» de un pago confirmado, ¿empieza el día del pago (S2) o sigue desde el fin del período o de la
  prueba vigente (quien paga en el día 5 de 14 de prueba perdería 9 días)? · **Bloquea:** no (S2) · **Se resuelve con:**
  Spec RF-18 («período nuevo»), respuesta de smorales-ia.
- P2 · En «Recibimos el pago de {monto} … período {periodo}», ¿el monto va «$49.000» y el período «2026-12», o el período
  como «diciembre de 2026»? · **Bloquea:** no (S3) · **Se resuelve con:** Spec RF-30, respuesta de smorales-ia.
- P3 · Un pago confirmado con la cuenta `suspendida` por el operador (`suspendidaPor: "operador"`), ¿la reactiva como dice
  RF-18 o la suspensión del operador manda? · **Bloquea:** no (S4) · **Se resuelve con:** Spec RF-18 y RF-16,
  respuesta de smorales-ia.
- P4 · `POST plataforma/orgs/:id/sync` (RF-16) sigue en «cobro manual: sin cambios»; RF-20 y RF-21 lo dejan como está y
  RF-18 no lo nombra. ¿Debe llamar a `sincronizar` del proveedor de la empresa y aplicar lo que devuelva? · **Bloquea:**
  no · **Se resuelve con:** Spec RF-16 («sync») y diseño §9.1 («botón Sincronizar de la consola»), respuesta de smorales-ia.

## 8. Fuera de la Spec
- Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md` para las rutas de cobro (diseño §14,
  líneas 583-584); documentar `CAPABASE_COBRO` en `capabase_core/README.md` y `docs/brain/despliegue.md` (diseño §15,
  líneas 606-607): la Spec RF-18 no los pide.
- Un cobro `rechazado` en `cobros` al aplicar `pago_rechazado` (el diseño §3 trae ese estado; RF-18 solo pide
  `pago_pendiente` y aviso).
- Comparar el monto pagado con el precio del plan: la Spec no lo pide.
- Conectar el botón «Sincronizar» de la consola al proveedor (P4).
