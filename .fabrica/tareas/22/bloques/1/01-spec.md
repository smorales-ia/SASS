# Spec · bloque 1/6 · proveedor, contrato y facturación (tarea 22)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-18 · C1». -->

- **Bloque:** 1/6 · **RF:** RF-18, RF-19, RF-20 · **Base:** sí

---

<!-- 01-spec-RF-18.md -->
# Spec · tarea 22 · RF-18 · Proveedor de cobro (bloque 1 · proveedor, contrato y facturación)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 1 «proveedor, contrato y facturación» (RF-18, RF-19, RF-20; base) · esta spec cubre solo RF-18.
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas, DF-047): RF-18 · P1, P2, P3 y P4; además RF-20 · P1,
  RF-21 · P1 y P2, RF-23 · P3 e INT-1 · P3, que fijan piezas de `cobro/aplicar.ts` y `cobro/proveedor.ts`.

## 1. Objetivo
El núcleo gana la pieza común del cobro: la interfaz `ProveedorCobro`, la elección del proveedor por `CAPABASE_COBRO`
(con `manual` de respaldo), el punto único que aplica los eventos de pago una sola vez (período nuevo, plan próximo,
estado y avisos), las rutas públicas de notificación y de vuelta del navegador, y la batería de contrato que todo
adaptador de pasarela debe pasar. La usan RF-20, RF-21, RF-23 y RF-24 y, más adelante, RF-43 y RF-44, sin tocar el núcleo
otra vez. Quienes lo notan: los admins de cada empresa (estado de cuenta y avisos de pago) y el proveedor que notifica.

## 2. Contexto (fuentes)
- **Spec §1.6 · RF-18** (mapa: def. línea 83, §1.6; citada también en §1.10 ×3; sin ⚠): requisito completo de esta spec.
- Spec §1.1 · **RN-05** (montos CLP en texto canónico; `sumDecimals`/`equalDecimals`) · **RN-07** (plan sin precio →
  solo manual) · **RN-09** (sin proveedor de pago configurado, el cobro es manual) · RN-01 (aislamiento).
- Spec §1.4 · RF-11 (estados `prueba`, `activa`, `pago_pendiente`, `suspendida`; `periodoInicio`, `periodoFin`).
  RF-10 (`precioMensual` vacío = sin precio). Spec §1.5 · RF-16 (`reactivate` de la consola).
- Spec §1.7 · RF-25 (`avisos.emitir`; clave evento + empresa + usuario + período) · RF-30 (textos de `pago_recibido`,
  `pago_fallido` y `cuenta_reactivada`, destinatarios «admins»).
- Spec §1.6 · RF-20, RF-21, RF-23, RF-24 y §1.10 · RF-43, RF-44: para trazar el NO y la batería.
- RF-03 (Spec §1.2): toda ruta pública debe estar en la lista permitida de `capabase_core/test/aislamiento.test.ts:344`
  (su «C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera de la lista», línea 391) y ninguna colección por
  empresa se abre fuera de `paraEmpresa` (su «C10», línea 499).
- ADR-034 (capa estructural propia; módulo `cobro` en `capabase_core`; Mercado Pago primero, Flow y Lemon Squeezy
  preparados) · ADR-002 (el cambio va al núcleo) · ADR-010 (dato ausente sale `______`).
- Issue #22 «Notas» (`issue.md:17`): «Flow (RF-43) y Lemon Squeezy (RF-44) NO entran en esta tanda: solo deben poder
  enchufarse después pasando la batería de contrato» · «todas las pruebas simulan fetch» · «Módulos nuevos en
  capabase_core/src/{cobro,…}/» · «Montos con sumDecimals y equalDecimals» · «Solo backend».
- **Respuestas** (`issue.md` §Respuestas): RF-18 · P1 (`:22`, período nuevo por proveedor y fin de mes) · RF-18 · P2
  (`:23`, `{monto}` «$49.000», `{periodo}` con el nombre del mes, clave y cobro en `2026-12`) · RF-18 · P3 (`:24`, la
  suspensión del operador manda; `cuenta_reactivada` al salir de `impago` o `cancelacion`; un rechazo nunca saca de
  `suspendida`) · RF-18 · P4 (`:25`, `sync` de la consola: bloque 3) · RF-20 · P1 (`:31`, `planProximo` y su paso en
  `aplicar` nacen en el bloque 1) · RF-21 · P1 (`:34`, `proveedor.ts`) · RF-21 · P2 (`:35`, 500 si la consulta falla) ·
  RF-23 · P3 (`:42`, `aplicar.ts` punto único) · INT-1 · P3 (`:72`, `{plan}` = plan pagado; con `planProximo`, también en
  `pago_fallido`).
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §3 (líneas 97-103),
  §9.1 (líneas 286-317), §14 (líneas 544-545), §15 (línea 597). Referencia de Mercado Pago
  (`capa_estructura_sass/referencias/mercadopago-suscripciones.md`, línea 52): «espera 200 o 201 en menos de 22
  segundos; si no, reintenta».
- Specs hermanas de esta tanda (leídas, versión previa a las Respuestas): `01-spec-RF-20.md` (S5: el pago del operador se
  aplica como `pago_confirmado` con `idExterno` = id del cobro ya creado), `01-spec-RF-21.md` (S1, S6: firma inválida
  como `HttpError(401)`), `01-spec-RF-23.md` (S1: punto único en `cobro/aplicar.ts`; C8 y C9), `01-spec-RF-24.md`
  (`planProximo`, `suspendida (cancelacion)`). Con Grep `→ #22 RF-18` no hay más que lo que está en el SÍ.
- Código medido (FA-48), el 06-dic-2026: no existe `capabase_core/src/cobro/` (Glob); `Suscripcion` no tiene `proveedor`
  ni `planProximo` (`capabase_core/src/types.ts:580-590`); `MotivoSuspension` ya trae `fin_prueba`, `impago`,
  `operador` y `cancelacion` (`types.ts:577`); `Cobro` no tiene `idExterno` (`types.ts:619-635`). `reactivar` vuelve a
  `activa` «con el mismo período» (`plataforma/suscripciones.ts:83-90`). `emitir` usa `datos.periodo` a la vez como
  período de la clave y como `{periodo}` del texto (`avisos/avisos.ts:120`, `:124`, `:132`); la clave se guarda en el
  aviso (`clave`, `avisos.ts:147`) y es `sha256` hex de `util/misc.ts:13`. Nombres de mes en `MONTHS`
  (`util/chile.ts:237`, sin exportar). Rutas públicas en `capabase_core/src/api/rutas.ts`; ruta inexistente → 404
  «Ruta no encontrada» (`api/handler.ts:393`); otro error → 500 «Algo no salió bien. Inténtalo de nuevo en unos
  segundos.» (`handler.ts:398`). Patrón de adaptador por variables: `correoFromEnv` (`avisos/correo.ts`) y
  `CapabaseConfig.correo` (`engine/capabase.ts`). `insert` con id repetido lanza «Duplicado» en los dos stores. Enlace a
  la pantalla del plan: `CAPABASE_APP_URL` + `/configuracion/plan` (`plataforma/acciones.ts:22-25`). Variable sin valor
  en un aviso → `______` (`avisos/textos.ts:105`).
- Choque anotado: `#18 01-spec-RF-25.md:339-341` (S4) dio por hecho que `{periodo}` del texto y el período de la clave
  «son el mismo dato»; la Respuesta RF-18 · P2 los separa para `pago_recibido`. La Spec RF-25 solo fija la composición de
  la clave, que no cambia: manda la Respuesta.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Tipos en `capabase_core/src/cobro/proveedor.ts` (Respuesta RF-21 · P1): `ProveedorCobro` con `id` y los seis métodos
  de RF-18 (`iniciar`, `cambiarPlan`, `cancelar`, `reanudar`, `procesarNotificacion`, `sincronizar`);
  `procesarNotificacion` recibe `{ cabeceras, query, cuerpo }` (cuerpo crudo como texto) y, como `sincronizar`, devuelve
  `EventoCobro[]`. `EventoCobro` = `pago_confirmado` (`orgId`, `idExterno`, `monto` texto CLP canónico, `moneda: "CLP"`,
  `fecha`, `periodo` `AAAA-MM`), `pago_rechazado` (`orgId`, `idExterno`, `motivo`) o `suscripcion_cancelada` (`orgId`).
- Elección del proveedor: `cobroFromEnv(env)` y `proveedorPara` en `proveedor.ts`. Sin `CAPABASE_COBRO` o con `manual` →
  `manual`, sin log (S6). Con otro valor cuyo adaptador no existe o no tiene sus variables → `manual` y una sola línea
  `console.warn` que nombra `CAPABASE_COBRO` y `manual`, nunca un valor de variable (RF-18 · RN-09 · skill `stack-app`
  §Doppler). En este bloque ningún otro adaptador existe: RF-21 suma el caso `mercadopago`.
- `CapabaseConfig.cobro?: ProveedorCobro`: si viene, manda sobre las variables (S7). El motor expone `app.cobro` con
  `proveedor` (el elegido), `proveedorPara(plan)` (plan con `precioMensual` vacío → siempre `manual`, RN-07) y
  `aplicar(proveedorId, eventos)` (el punto único, Respuesta RF-23 · P3).
- Adaptador `manual` en `capabase_core/src/cobro/manual.ts` (archivo compartido con RF-20, que fija su `iniciar`):
  `sincronizar` y `procesarNotificacion` devuelven `[]`; `cambiarPlan`, `cancelar` y `reanudar` se cumplen sin `fetch`.
- Punto único `capabase_core/src/cobro/aplicar.ts`: cada evento se registra primero en la colección de plataforma
  `eventos_cobro` con id `<proveedorId>:<idExterno>` (para `suscripcion_cancelada`, la clave que le ponga el adaptador);
  si ese id ya existe, el evento no se vuelve a aplicar, también con dos llamadas a la vez. La colección se abre solo ahí.
- `pago_confirmado` aplicado:
  - un cobro en `cobros` de la empresa (por `paraEmpresa`) con `estado: "pagado"`, `proveedor` = `proveedorId`, `monto`,
    `moneda: "CLP"`, `fecha`, `periodo` e `idExterno`, salvo que la empresa ya tenga un cobro cuyo `id` es ese
    `idExterno` (el que registró el operador, S8);
  - período nuevo (Respuesta RF-18 · P1): con un proveedor distinto de `manual`, `periodoInicio` = el instante en que se
    aplica; con `manual`, el más tardío entre ese instante y el `periodoFin` vigente (en `prueba`, `pruebaHasta`) (S1);
    `periodoFin` = `periodoInicio` + 1 mes calendario a la misma hora UTC y, si ese día no existe, el último día de ese mes;
  - `proveedor` = `proveedorId`; si hay `planProximo`, pasa a `planId` y se borra (Respuesta RF-20 · P1);
  - estado: desde `prueba`, `activa`, `pago_pendiente` o `suspendida` por `fin_prueba`, `impago` o `cancelacion` queda
    `activa` sin `suspendidaPor`; desde `suspendida` por `operador` sigue `suspendida` con `suspendidaPor: "operador"`
    (Respuesta RF-18 · P3);
  - avisos: `pago_recibido` a los admins, con el `{plan}` ya pasado de `planProximo` (Respuesta INT-1 · P3), `{monto}`
    «$» + miles con punto, `{periodo}` «<mes> de <año>» y período de la clave = `periodo` del evento (`2026-12`)
    (Respuesta RF-18 · P2); además `cuenta_reactivada` a los admins si la cuenta salió de `suspendida` por `impago` o
    `cancelacion` (Respuesta RF-18 · P3); nunca `cuenta_reactivada` si sigue suspendida por el operador.
- `pago_rechazado` aplicado: con la cuenta `suspendida` (cualquier motivo) no cambia la suscripción (Respuesta RF-18 · P3)
  ni avisa (S4); si no, queda `estado: "pago_pendiente"` y aviso `pago_fallido` a los admins con `{plan}` (el de
  `planProximo` si existe, Respuesta INT-1 · P3), `{empresa}`, `{motivo}` y `{enlace}`; no se crea cobro.
- La suspensión del operador solo la levanta `POST plataforma/orgs/:id/reactivate` (RF-16), que conserva el período que
  dejó el pago (Respuesta RF-18 · P3; hoy `reactivar` ya conserva el período: se comprueba, no se cambia).
- `avisos.emitir` permite que la variable `{periodo}` del texto lleve un valor distinto del período de la clave; sin ese
  valor aparte, todo evento sigue como hoy (Respuesta RF-18 · P2).
- Un `AAAA-MM` se escribe «<mes> de <año>» con los nombres de `MONTHS` de `util/chile.ts` («2026-12» → «diciembre de
  2026»), sin otra lista de meses.
- Montos: el aplicador no convierte `monto` a número; se guarda el texto tal como lo trae el evento (RN-05).
- Campos nuevos opcionales en `capabase_core/src/types.ts`: `Suscripcion.proveedor?: string` (sin valor se lee `manual`,
  RN-09), `Suscripcion.planProximo?: string` (Respuesta RF-20 · P1) y `Cobro.idExterno?: string`.
- Rutas públicas en `RUTAS`: `POST cobro/:proveedor/notificacion`, `GET cobro/:proveedor/vuelta` y
  `POST cobro/:proveedor/vuelta` (S5), sin sesión ni comprobación de origen.
- `POST cobro/:proveedor/notificacion`: si `:proveedor` no es el `id` del proveedor elegido, o es `manual` → 404
  «Ruta no encontrada» sin llamar a nadie. Si lo es: pasa a `procesarNotificacion` las cabeceras (claves en minúsculas),
  la query y el cuerpo crudo; aplica lo que devuelve con `app.cobro.aplicar`; responde 200. Un `HttpError` del adaptador
  sale con su status y su mensaje (401 para la firma inválida) y otro error, como 500 con el mensaje genérico, para que
  el proveedor reintente (Respuesta RF-21 · P2); en ambos casos sin efectos.
- `GET` y `POST cobro/:proveedor/vuelta` con el proveedor elegido (no `manual`): 303 con `Location` =
  `CAPABASE_APP_URL` (sin barra final) + `/configuracion/plan?pago=confirmando`, sin cambiar la suscripción ni llamar al
  proveedor; con otro `:proveedor`, 404 «Ruta no encontrada».
- Batería de contrato `capabase_core/src/cobro/contrato.test-kit.ts` (vitest no la recoge como prueba propia). Exporta
  `casosContrato(arnes)` (seis casos, en este orden y con estos nombres: «contratar redirige», «firma inválida se rechaza
  sin efectos», «notificación válida se confirma consultando y se aplica una vez», «rechazo produce pago_rechazado»,
  «cambiar, cancelar y reanudar llaman al proveedor», «sincronizar recupera un pago perdido»; cada uno `{ nombre, correr }`,
  y `correr()` rechaza si el adaptador no cumple) y `probarContrato(titulo, arnes)`, que registra un `describe` con un
  `it` por caso. Durante cada caso `globalThis.fetch` es el simulador del arnés, que anota cada petición, y al terminar
  vuelve el anterior. Qué revisa cada caso: S9.
- Ningún otro archivo de `capabase_core/src` importa la batería ni `vitest`.

**NO**
- `iniciar` del manual, `POST account/subscribe` (y que deje el plan pedido en `planProximo`), el aviso
  `operador_pago_manual` y que `POST plataforma/orgs/:id/payments` llame a `app.cobro.aplicar` (→ #22 RF-20 · Spec §1.6,
  mismo bloque 1; su spec lo tiene en su SÍ y la Respuesta RF-20 · P1 lo pide con palabras, `issue.md:31`).
- `GET/PUT account/billing-profile` y el 400 «Completa los datos de facturación de tu empresa» (→ #22 RF-19 · Spec §1.6,
  mismo bloque 1).
- El adaptador `mercadopago`, su caso en `cobroFromEnv`, el corte de 10 s y la consulta del recurso en la vuelta
  (→ #22 RF-21 · Spec §1.6, bloque 2; su spec lo tiene en su SÍ).
- Conectar `POST plataforma/orgs/:id/sync` a `sincronizar` (bitácoras «<proveedor>: <n> eventos nuevos», 502 «No pudimos
  consultar al proveedor de cobro. Vuelve a intentar en unos minutos.») (→ #22 bloque 3, RF-23 · Spec §1.6: la
  Respuesta RF-18 · P4 dice «Se construye en el bloque 3 con la misma función por empresa que usa la tarea `cobros`»,
  `issue.md:25`). Aquí `sync` sigue como hoy (`plataforma/acciones.ts:93-97`).
- `morosaDesde`, el `{fecha}` de `pago_fallido`, los avisos de los días 3 y 7, la suspensión por impago y su
  `cuenta_suspendida`, el efecto de `suscripcion_cancelada` y la tarea `cobros` (→ #22 RF-23 · Spec §1.6, bloque 3; su spec
  lo tiene en su SÍ). Aquí `suscripcion_cancelada` solo queda registrado en `eventos_cobro`.
- `account/change-plan`, `account/cancel`, `account/resume`, `cancelarAlFinal` y el cierre de la cancelación (→ #22 RF-24 ·
  Spec §1.6, bloque 3).
- `POST plataforma/tareas` y el arranque de las diarias (→ #22 RF-28 · Spec §1.7, bloque 4).
- Adaptadores `flow` y `lemonsqueezy`, moneda USD y `precioUsd` (Spec §1.10 RF-43, RF-44; `issue.md:17`).
- Crear un cobro `rechazado` al aplicar `pago_rechazado`; comparar el monto con el precio del plan.
- Pantallas, el SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`, `capabase_core/README.md`:
  la tanda es solo backend (`issue.md:17`).
- Tocar `plataforma/cobros.ts`, `plataforma/acciones.ts`, `datos/cobros-plataforma.ts`, los textos o el catálogo de
  avisos (`avisos/textos.ts`, `avisos/catalogo.ts`), `capausuario_nicho_*/app/api/[...path]/route.ts` (skill
  `reglas-proyecto`); dependencias nuevas; refactor vecino del enrutador, del motor o de `avisos.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/proveedor.ts` | crear | `ProveedorCobro`, `EventoCobro`, el tipo de la notificación, `cobroFromEnv` y `proveedorPara` |
| `capabase_core/src/cobro/manual.ts` | crear | adaptador `manual`: `sincronizar`, `procesarNotificacion`, `cambiarPlan`, `cancelar`, `reanudar` (su `iniciar` lo fija RF-20 en el mismo bloque) |
| `capabase_core/src/cobro/aplicar.ts` | crear | punto único: `eventos_cobro`, cobro pagado, período nuevo, plan próximo, estado, proveedor y avisos |
| `capabase_core/src/cobro/contrato.test-kit.ts` | crear | batería de contrato: `casosContrato` y `probarContrato` |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | dos cambios en un solo `update` cada uno: pago confirmado (período, proveedor, plan próximo, estado según la suspensión) y pago pendiente (no desde `suspendida`) |
| `capabase_core/src/types.ts` | modificar | `Suscripcion.proveedor?`, `Suscripcion.planProximo?` y `Cobro.idExterno?` |
| `capabase_core/src/avisos/avisos.ts` | modificar | `emitir`: `{periodo}` del texto puede ir distinto del período de la clave |
| `capabase_core/src/util/chile.ts` | modificar | `AAAA-MM` → «<mes> de <año>» con el `MONTHS` que ya existe |
| `capabase_core/src/engine/capabase.ts` | modificar | `CapabaseConfig.cobro?`; instanciar y exponer `app.cobro` (`proveedor`, `proveedorPara`, `aplicar`) |
| `capabase_core/src/api/rutas.ts` | modificar | las tres rutas públicas `cobro/:proveedor/*` |
| `capabase_core/src/api/handler.ts` | modificar | acciones de la notificación y de la vuelta |
| `capabase_core/test/cobro-proveedor.test.ts` | crear | pruebas de C1–C21 y C26 |
| `capabase_core/test/cobro-contrato.test.ts` | crear | pruebas de C23–C25 (adaptador simulado bueno y defectuosos, sin red) |
| `capabase_core/test/aislamiento.test.ts` | modificar | `PUBLICAS_PERMITIDAS` suma las tres rutas `cobro/:proveedor/*` (C22) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo); gana sobre la regla de
pruebas co-ubicadas de `spec-factory` y se reporta.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes (inventados, RO-86): empresa A «Empresa Prueba» con un admin (`admin@prueba.test`) y un
editor (`editor@prueba.test`); empresa B «Otra Empresa» con su admin; planes `inicial` «Inicial» (`precioMensual:
"49000"`), `profesional` «Profesional» (`precioMensual: "99000"`) y `empresa` (`precioMensual: ""`);
`CAPABASE_APP_URL=https://app.prueba.test`; reloj fijo en `2026-12-21T15:00:00.000Z` salvo que el criterio diga otro;
`Correo` simulado (nunca un envío real); «el simulado» = un `ProveedorCobro` de prueba con `id: "ensayo"` cuyos métodos
son espías, pasado como `CapabaseConfig.cobro`. Salvo que se diga otra cosa, la suscripción de A tiene `planId:
"inicial"`. Eventos: **E1** = `{ tipo: "pago_confirmado", orgId: <A>, idExterno: "pago-1", monto: "49000", moneda:
"CLP", fecha: "2026-12-21", periodo: "2026-12" }` · **E2** = `{ tipo: "pago_rechazado", orgId: <A>, idExterno: "pago-2",
motivo: "Tarjeta rechazada de prueba" }` · **M(id)** = E1 con `idExterno: <id>`. «Avisos de A» = la colección `avisos`
de A por `paraEmpresa`. «Recibo de diciembre» = cuerpo «Recibimos el pago de $49.000 por el plan Inicial de Empresa
Prueba, período diciembre de 2026. Gracias.».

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
- **C4** · Dado A con suscripción `prueba` (`pruebaHasta` y `periodoFin` `"2026-12-30T00:00:00.000Z"`) y sin cobros, y B
  con suscripción `prueba` · Cuando se llama `app.cobro.aplicar("ensayo", [E1])` · Entonces los cobros de A son
  exactamente uno, con `estado: "pagado"`, `proveedor: "ensayo"`, `monto: "49000"`, `moneda: "CLP"`, `fecha:
  "2026-12-21"`, `periodo: "2026-12"` e `idExterno: "pago-1"`; la suscripción de A queda con `estado: "activa"`,
  `proveedor: "ensayo"`, `periodoInicio: "2026-12-21T15:00:00.000Z"`, `periodoFin: "2027-01-21T15:00:00.000Z"`, sin
  `suspendidaPor` y con el mismo `pruebaHasta`; `eventos_cobro` tiene el registro con id `ensayo:pago-1`; los avisos de A
  tienen exactamente 2 registros `pago_recibido` (canal `app` y `correo`), los dos del admin y ninguno del editor, con
  asunto «Recibimos tu pago» y el «recibo de diciembre» como cuerpo, y el `clave` de cada uno igual a `sha256` (hex, de
  `util/misc.ts`) de `pago_recibido|<id de A>|<id del admin>|2026-12`; la suscripción, los cobros y los avisos de B no cambian
  · **Respuesta:** issue.md §Respuestas RF-18 · P1 y P2
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C4 · un pago confirmado activa la cuenta con período nuevo y avisa»
- **C5** · Dado A como en C4, en un motor con `FileStore` (carpeta temporal) y en otro con `PostgresStore` (PGlite) ·
  Cuando se llama `app.cobro.aplicar("ensayo", [E1])` dos veces seguidas y después dos veces a la vez (`Promise.all`) con
  el mismo E1 · Entonces, en los dos stores, los cobros de A son exactamente uno, `eventos_cobro` tiene un solo registro
  con id `ensayo:pago-1` y los avisos `pago_recibido` de A son exactamente 2
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C5 · un evento repetido se aplica una sola vez»
- **C6** · Dado A en `prueba` con `pruebaHasta` y `periodoFin` `"2026-12-30T00:00:00.000Z"` y un cobro ya guardado
  `{ id: "cob_manual1", estado: "pagado", proveedor: "manual", monto: "49000", moneda: "CLP", fecha: "2026-12-21",
  periodo: "2026-12" }` · Cuando se llama `app.cobro.aplicar("manual", [M("cob_manual1")])` · Entonces los cobros de A
  siguen siendo exactamente uno (`cob_manual1`, `estado: "pagado"`); la suscripción queda `activa` con `proveedor:
  "manual"`, `periodoInicio: "2026-12-30T00:00:00.000Z"` y `periodoFin: "2027-01-30T00:00:00.000Z"`; `eventos_cobro`
  tiene el id `manual:cob_manual1`
  · **Respuesta:** issue.md §Respuestas RF-18 · P1
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C6 · el pago manual en prueba empieza al fin de la prueba y no se duplica»
- **C7** · Dado A `activa` con `proveedor: "manual"`, `periodoInicio: "2026-11-25T00:00:00.000Z"` y `periodoFin:
  "2026-12-25T00:00:00.000Z"` · Cuando se llama `app.cobro.aplicar("manual", [M("cob_manual2")])` · Entonces la
  suscripción queda `activa` con `periodoInicio: "2026-12-25T00:00:00.000Z"` y `periodoFin: "2027-01-25T00:00:00.000Z"`,
  y los avisos de A no tienen `cuenta_reactivada`
  · **Respuesta:** issue.md §Respuestas RF-18 · P1
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C7 · el pago manual adelantado sigue desde el fin del período»
- **C8** · Dado A en `pago_pendiente` con `periodoFin: "2026-12-10T00:00:00.000Z"` · Cuando se llama
  `app.cobro.aplicar("manual", [M("cob_manual3")])` · Entonces la suscripción queda `activa` con `periodoInicio:
  "2026-12-21T15:00:00.000Z"` y `periodoFin: "2027-01-21T15:00:00.000Z"`
  · **Respuesta:** issue.md §Respuestas RF-18 · P1 (con S1)
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C8 · el pago manual atrasado empieza al aplicarse»
- **C9** · Dado A `activa` con el reloj en `2027-01-31T15:00:00.000Z` y, en otro caso, en `2028-01-31T15:00:00.000Z` ·
  Cuando se llama `app.cobro.aplicar("ensayo", [M("pago-3")])` · Entonces `periodoInicio` es el instante del reloj y
  `periodoFin` es `"2027-02-28T15:00:00.000Z"` en el primer caso y `"2028-02-29T15:00:00.000Z"` en el segundo
  · **Respuesta:** issue.md §Respuestas RF-18 · P1
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C9 · un día que no existe cierra el último día del mes»
- **C10** · Dado A en `pago_pendiente` con `periodoFin: "2027-01-05T00:00:00.000Z"` · Cuando se llama
  `app.cobro.aplicar("ensayo", [E1])` · Entonces la suscripción queda `activa` con `periodoInicio:
  "2026-12-21T15:00:00.000Z"` y `periodoFin: "2027-01-21T15:00:00.000Z"` (con un proveedor que no es `manual`, el
  `periodoFin` vigente no cuenta)
  · **Respuesta:** issue.md §Respuestas RF-18 · P1
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C10 · con proveedor propio el período empieza al aplicarse»
- **C11** · Dado A `suspendida` con `suspendidaPor: "operador"` y `periodoFin: "2026-12-01T00:00:00.000Z"`, y un operador
  con sesión en la consola · Cuando se llama `app.cobro.aplicar("ensayo", [E1])` y después el operador hace `POST
  /api/plataforma/orgs/<id de A>/reactivate` con `{ "motivo": "Pago verificado" }` · Entonces tras el pago: la
  suscripción sigue `estado: "suspendida"` con `suspendidaPor: "operador"`, `proveedor: "ensayo"`, `periodoInicio:
  "2026-12-21T15:00:00.000Z"` y `periodoFin: "2027-01-21T15:00:00.000Z"`; los cobros de A son exactamente uno; los avisos
  de A tienen 2 `pago_recibido` y ningún `cuenta_reactivada`. Tras el `reactivate`: responde 200 y la suscripción queda
  `activa`, sin `suspendidaPor`, con los mismos `periodoInicio` y `periodoFin`
  · **Respuesta:** issue.md §Respuestas RF-18 · P3
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C11 · la suspensión del operador manda sobre el pago»
- **C12** · Dado A `suspendida` en tres casos aparte, con `suspendidaPor` `"impago"`, `"cancelacion"` y `"fin_prueba"` ·
  Cuando se llama `app.cobro.aplicar("ensayo", [E1])` en cada caso · Entonces en los tres la suscripción queda `activa`
  sin `suspendidaPor` y los avisos de A tienen 2 `pago_recibido`; con `impago` y con `cancelacion` los avisos de A tienen
  además exactamente 2 `cuenta_reactivada` (canal `app` y `correo`), del admin y ninguno del editor, con asunto «Tu cuenta
  está activa»; con `fin_prueba`, ningún `cuenta_reactivada`
  · **Respuesta:** issue.md §Respuestas RF-18 · P3 (con S3)
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C12 · salir de impago o cancelación avisa la reactivación»
- **C13** · Dado A en `activa` y sin cobros · Cuando se llama `app.cobro.aplicar("ensayo", [E2])` y después otra vez con
  el mismo E2 · Entonces la suscripción de A queda `estado: "pago_pendiente"`; los cobros de A siguen vacíos;
  `eventos_cobro` tiene un solo registro con id `ensayo:pago-2`; los avisos de A tienen exactamente 2 registros
  `pago_fallido` (canal `app` y `correo`), del admin y ninguno del editor, con asunto «No pudimos cobrar tu plan» y un
  cuerpo que contiene «No pudimos cobrar el plan Inicial de Empresa Prueba: Tarjeta rechazada de prueba.» y
  «https://app.prueba.test/configuracion/plan»
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C13 · un rechazo deja pago pendiente y avisa»
- **C14** · Dado A `suspendida` en cuatro casos aparte, con `suspendidaPor` `"operador"`, `"impago"`, `"cancelacion"` y
  `"fin_prueba"` · Cuando se llama `app.cobro.aplicar("ensayo", [E2])` en cada caso · Entonces en los cuatro la
  suscripción es igual (`toEqual`) a la de antes, `eventos_cobro` tiene el registro `ensayo:pago-2`, los cobros de A
  siguen vacíos y los avisos de A no tienen `pago_fallido`
  · **Respuesta:** issue.md §Respuestas RF-18 · P3 (con S4)
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C14 · un rechazo nunca saca de la suspensión»
- **C15** · Dado A en `prueba` con `planId: "profesional"` y `planProximo: "inicial"` y, en otro caso, A `activa` con
  `planId: "profesional"` y `planProximo: "inicial"` · Cuando se aplica E1 en el primer caso y E2 en el segundo, con el
  simulado · Entonces en el primero la suscripción queda con `planId: "inicial"` y sin `planProximo`, y el cuerpo de los 2
  `pago_recibido` es el «recibo de diciembre»; en el segundo la suscripción queda con `planId: "profesional"` y
  `planProximo: "inicial"`, y el cuerpo de los 2 `pago_fallido` contiene «No pudimos cobrar el plan Inicial de Empresa
  Prueba:»
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 e INT-1 · P3
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C15 · el pago abre el plan próximo y el aviso lo nombra»
- **C16** · Dado el cambio construido · Cuando una prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  el texto `"eventos_cobro"` (entre comillas dobles) aparece solo en `capabase_core/src/cobro/aplicar.ts`; en
  `capabase_core/src/cobro/aplicar.ts` y `capabase_core/src/cobro/proveedor.ts` ninguna línea contiene `parseFloat(` ni
  `parseInt(`, ni una línea contiene a la vez `monto` y `Number(` (RN-05); y la palabra `"diciembre"` entre comillas dobles
  aparece solo en `capabase_core/src/util/chile.ts`
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C16 · un solo lugar aplica los eventos y los montos siguen en texto»
- **C17** · Dado un motor con el simulado, A en `prueba`, y `procesarNotificacion` del simulado que devuelve `[E1]` ·
  Cuando se hace `POST /api/cobro/ensayo/notificacion?topic=pago&id=pago-1`, sin cookie ni `Authorization`, con la
  cabecera `x-firma: valida` y el cuerpo crudo `{"data":{"id":"pago-1"}}`, y después la misma petición otra vez ·
  Entonces las dos respuestas son 200; `procesarNotificacion` recibió en cada llamada `cuerpo` igual a
  `{"data":{"id":"pago-1"}}`, `cabeceras["x-firma"]` igual a `"valida"` y `query` igual a `{ topic: "pago", id: "pago-1" }`;
  los cobros de A son exactamente uno y la suscripción de A está `activa`
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C17 · la notificación se procesa y se aplica una vez»
- **C18** · Dado el motor de C17 con A en `prueba` y `procesarNotificacion` del simulado que lanza `new HttpError(401,
  "Firma inválida")` · Cuando se hace `POST /api/cobro/ensayo/notificacion` con cualquier cuerpo · Entonces responde 401 con
  `{"error":"Firma inválida"}`; `eventos_cobro` sigue vacía; los cobros de A siguen vacíos; la suscripción de A es igual
  (`toEqual`) a la de antes; los avisos de A no cambian
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C18 · firma inválida: rechazo sin efectos»
- **C19** · Dado el motor de C17 con A en `prueba` y `procesarNotificacion` del simulado que la primera vez lanza
  `new Error("Proveedor respondió 503")` y la segunda devuelve `[E1]` · Cuando se hace la petición de C17 dos veces ·
  Entonces la primera responde 500 con `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}` y sin
  registros en `eventos_cobro` ni cobros de A; la segunda responde 200 y deja exactamente un cobro en A
  · **Respuesta:** issue.md §Respuestas RF-21 · P2
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C19 · si la consulta falla, el proveedor puede reintentar»
- **C20** · Dado un motor con el simulado y otro sin `CapabaseConfig.cobro` ni `CAPABASE_COBRO` · Cuando se hace `POST`
  a `/api/cobro/manual/notificacion` y `/api/cobro/otro/notificacion` en el primero, y a
  `/api/cobro/mercadopago/notificacion` en el segundo · Entonces las tres responden 404 con `{"error":"Ruta no
  encontrada"}` y ningún método del simulado se llamó
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C20 · un proveedor que no es el elegido no existe»
- **C21** · Dado un motor con el simulado y A en `prueba` · Cuando se hace `GET /api/cobro/ensayo/vuelta?ref=abc` y `POST
  /api/cobro/ensayo/vuelta`, sin cookie; luego `GET /api/cobro/otro/vuelta`; y, en otro motor igual sin
  `CAPABASE_APP_URL`, `GET /api/cobro/ensayo/vuelta` · Entonces las dos primeras responden 303 con la cabecera `Location`
  igual a `https://app.prueba.test/configuracion/plan?pago=confirmando`, la suscripción de A es igual (`toEqual`) a la de
  antes y ningún método del simulado se llamó; la tercera responde 404 con `{"error":"Ruta no encontrada"}`; la cuarta
  responde 303 con `Location` igual a `/configuracion/plan?pago=confirmando`
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C21 · la vuelta redirige y no activa nada»
- **C22** · Dado `RUTAS` con las tres rutas nuevas y `PUBLICAS_PERMITIDAS` de `capabase_core/test/aislamiento.test.ts`
  con `"POST cobro/:proveedor/notificacion"`, `"GET cobro/:proveedor/vuelta"` y `"POST cobro/:proveedor/vuelta"` · Cuando
  corre `pnpm --filter @capabase/core exec vitest run aislamiento` · Entonces termina con 0 fallos; en `RUTAS` las tres
  tienen `sesion: false` y no tienen `operador`
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera
  de la lista» y «C10 · ninguna colección por empresa se abre fuera de datos»; `capabase_core/test/cobro-proveedor.test.ts`
  › «C22 · las rutas de cobro son públicas»
- **C23** · Dado en `capabase_core/test/cobro-contrato.test.ts` un adaptador de prueba «ensayo bueno» (firma HMAC-SHA256
  con un secreto inventado, consulta cada pago con `fetch` a `https://proveedor.prueba.test/…` y devuelve montos CLP
  canónicos) y su arnés · Cuando la prueba llama `probarContrato("ensayo bueno", arnes)` y, aparte, corre cada `correr()` de
  `casosContrato(arnes)` · Entonces la salida de vitest lista bajo «ensayo bueno» seis pruebas aprobadas con los seis
  nombres de §3 en ese orden, los seis `correr()` se cumplen, y después de la batería `globalThis.fetch` es la misma función
  que antes de correrla
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «C23 · un adaptador que cumple pasa los seis casos»
- **C24** · Dado el «ensayo bueno» de C23 con un solo defecto por variante · Cuando se corre el caso indicado de
  `casosContrato` con cada variante · Entonces el `correr()` de ese caso rechaza: (a) `iniciar` devuelve `{ tipo:
  "instrucciones", texto: "x" }` → «contratar redirige»; (b) acepta la notificación con firma inválida y devuelve un
  `pago_confirmado` → «firma inválida se rechaza sin efectos»; (c) devuelve `pago_confirmado` sin llamar a `fetch` →
  «notificación válida se confirma consultando y se aplica una vez»; (d) devuelve `monto: "49000.0"` → el mismo caso;
  (e) devuelve un `idExterno` distinto en cada llamada → el mismo caso; (f) la notificación de rechazo devuelve `[]` →
  «rechazo produce pago_rechazado»; (g) `cancelar` no hace ninguna petición → «cambiar, cancelar y reanudar llaman al
  proveedor»; (h) `sincronizar` devuelve `[]` → «sincronizar recupera un pago perdido»
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «C24 · la batería detecta cada defecto»
- **C25** · Dado el cambio construido · Cuando una prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  solo `capabase_core/src/cobro/contrato.test-kit.ts` tiene un `import` o `export … from` cuyo módulo contiene `vitest`, y
  ningún archivo tiene un `import`, `import(` o `export … from` cuyo módulo contiene `test-kit`
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «C25 · la batería no entra al código de producción»
- **C26** · Dado `globalThis.fetch` reemplazado por un espía y el adaptador `manual` · Cuando se llaman
  `sincronizar(<suscripción de A>)`, `procesarNotificacion({ cabeceras: {}, query: {}, cuerpo: "" })`,
  `cambiarPlan(<suscripción de A>, <plan inicial>)`, `cancelar(<suscripción de A>)` y `reanudar(<suscripción de A>)` ·
  Entonces las dos primeras devuelven `[]`, las otras tres se cumplen sin lanzar y el espía de `fetch` no se llamó
  · **Verifica:** `capabase_core/test/cobro-proveedor.test.ts` › «C26 · el manual no llama a ninguna pasarela»
- **C27** · Dado el cambio construido (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`,
  FA-138) · Cuando corren `pnpm --filter @capabase/core test` y `pnpm --filter @capabase/core typecheck` desde la raíz ·
  Entonces los dos salen con código 0 (incluidas las pruebas de avisos que ya existen: el resto de los eventos sigue con
  `{periodo}` igual al período de la clave)
  · **Verifica:** esos dos comandos y su código de salida

Regla D (botón en vuelo, gerundio) y mensajes de pantalla: no aplican, la tanda no trae pantallas (issue «Notas»: «Solo
backend»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** `aplicar` escribe en `cobros`, `suscripciones`, `eventos_cobro` y `avisos` (y el aviso por correo
  sale con un proveedor de correo real): un evento mal aplicado activa una cuenta sin pago, corre mal un período pagado o
  la deja en `pago_pendiente`, y un correo enviado no se deshace. Las pruebas usan `Correo` simulado, stores en memoria,
  en carpeta temporal o PGlite, y `fetch` simulado; nunca la base ni una pasarela reales. El registro en `eventos_cobro` va
  antes de los efectos: si un efecto falla después, el evento queda marcado y no se reaplica solo (lo recupera el operador
  o `sincronizar`); el constructor lo deja dicho en un comentario de `aplicar.ts`.
- **Riesgo de seguridad:** tres rutas públicas nuevas. En este bloque el único proveedor real es `manual`, así que la
  notificación responde 404 en todo ambiente hasta RF-21 (C20). La firma y la consulta al proveedor son del adaptador
  (RF-21) y la batería las exige (C24 b y c). El log de la elección nombra variables, nunca valores (skill `stack-app`
  §Doppler). El revisor-seguridad mira que ninguna ruta `cobro/*` lea sesión ni devuelva datos de una empresa.
- **Riesgo de regresión en avisos:** `avisos/avisos.ts` lo usan todos los eventos; el cambio de `{periodo}` es opcional y
  sin él todo sigue igual (C27). RF-20 (mismo bloque) y RF-33 (bloque 5) también modifican ese archivo.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**`, `capabase_core/src/engine/**`,
  `capabase_core/src/cobro/**` y `capabase_core/src/plataforma/**` (`factory.config.json` → `riesgo.reglas_proyecto`;
  skill `reglas-proyecto` §revisor-riesgo). Sin auto-merge. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · Con `manual`, «el pago» de la Respuesta RF-18 · P1 es el instante en que se aplica (el mismo que fija para
  Mercado Pago), no el `fecha` del evento, que es solo un día sin hora. Si el `periodoFin` vigente (en prueba,
  `pruebaHasta`) es posterior, manda ese. C8 lo fija. Ver P1.
- **S2** · «Proveedor con día de cobro propio» (Respuesta RF-18 · P1) = todo proveedor cuyo `id` no es `manual`; la regla
  se decide por el `proveedorId` del evento, no por el `proveedor` que tenía la suscripción.
- **S3** · Un `pago_confirmado` con la cuenta `suspendida (fin_prueba)` la deja `activa` sin `cuenta_reactivada`: la
  Respuesta RF-18 · P3 nombra solo `impago` y `cancelacion`, y la regla común de suspensión (`issue.md:21`) trata el fin de
  la prueba aparte. Ver P2.
- **S4** · Un `pago_rechazado` con la cuenta `suspendida` (cualquier motivo) queda solo registrado en `eventos_cobro`, sin
  `pago_fallido`: con `impago` así lo fija `01-spec-RF-23.md` (C8) y una cuenta suspendida no tiene un cobro en curso que
  avisar. Ver P3.
- **S5** · La vuelta acepta `GET` y `POST` (diseño §14, línea 545; Flow devuelve el navegador con `token`, RF-43) y
  responde 303. Sin `CAPABASE_APP_URL`, `Location` es la ruta relativa.
- **S6** · Sin `CAPABASE_COBRO` no se avisa en el log: RN-09 hace del manual el caso normal; el aviso de RF-18 es para un
  proveedor pedido «sin sus variables».
- **S7** · Un `ProveedorCobro` pasado en `CapabaseConfig.cobro` manda sobre las variables, como `correo`
  (`engine/capabase.ts`): así las pruebas usan un proveedor simulado y un nicho podría enchufar uno propio.
- **S8** · Un `pago_confirmado` cuyo `idExterno` es el `id` de un cobro de esa empresa no crea otro: es el pago que ya
  registró el operador (`01-spec-RF-20.md` S5 y C10, «un solo cobro»).
- **S9** · Qué revisa cada caso de la batería (Spec RF-18): 1) `iniciar` con un plan con precio devuelve `{ tipo:
  "redirigir", url }` con `url` que empieza con `https://`; 2) la notificación con firma inválida rechaza con status 401,
  sin peticiones y sin eventos; 3) la notificación válida hace al menos una petición al simulador, devuelve un
  `pago_confirmado` con `monto` canónico (`^[1-9][0-9]*$`) igual (`equalDecimals`) al que informó el simulador, y aplicado
  dos veces con el aplicador sobre un store en memoria deja un solo cobro; 4) la notificación de un pago rechazado devuelve
  un `pago_rechazado`; 5) `cambiarPlan`, `cancelar` y `reanudar` hacen cada uno la petición (método y parte de la URL) que
  el arnés declara; 6) con el simulador informando un pago que no se notificó, `sincronizar` devuelve su `pago_confirmado`.
  El arnés trae el adaptador armado sobre el simulador, la empresa, el plan, la suscripción, las tres notificaciones de
  ejemplo y las peticiones esperadas. El manual no pasa por la batería (RF-21, RF-43 y RF-44 sí dicen «Pasa la batería»).
- **S10** · El período de la clave de `cuenta_reactivada` emitido por `aplicar` es el id del evento en `eventos_cobro`
  (`<proveedorId>:<idExterno>`): cada reactivación por un pago distinto avisa una vez, como la del operador usa el id de su
  registro (`plataforma/acciones.ts:69`).
- **S11** · `Suscripcion.proveedor` lo escribe el pago confirmado; sin valor se lee `manual` (RN-09). Lo usan la tarea
  `cobros` (RF-23) y la consola (Respuesta RF-18 · P4).

## 7. Preguntas abiertas
- P1 · Con cobro `manual`, ¿«el pago» que compite con el `periodoFin` vigente es el instante en que se aplica (S1) o el
  `fecha` que anota el operador? · **Bloquea:** no (S1) · **Se resuelve con:** Respuesta RF-18 · P1, respuesta de smorales-ia.
- P2 · Pagar con la cuenta `suspendida (fin_prueba)`, ¿avisa también `cuenta_reactivada`? · **Bloquea:** no (S3) ·
  **Se resuelve con:** Respuesta RF-18 · P3 y Spec RF-30, respuesta de smorales-ia.
- P3 · Un rechazo con la cuenta `suspendida` por el operador, por cancelación o por fin de prueba, ¿avisa `pago_fallido`?
  · **Bloquea:** no (S4) · **Se resuelve con:** Respuesta RF-18 · P3, `01-spec-RF-23.md` C8, respuesta de smorales-ia.
- P4 · `POST plataforma/orgs/:id/sync` queda para el bloque 3 (Respuesta RF-18 · P4), pero la spec de RF-23 (o la de
  RF-22/RF-24) aún no lo trae en su SÍ: al reescribirla con las Respuestas tiene que tomarlo, o queda sin dueño ·
  **Bloquea:** no (para este bloque) · **Se resuelve con:** `issue.md:25` y la reescritura de `01-spec-RF-23.md`.

## 8. Fuera de la Spec
- Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md` para las rutas de cobro (diseño §14,
  líneas 583-584); documentar `CAPABASE_COBRO` en `capabase_core/README.md` y `docs/brain/despliegue.md` (diseño §15,
  líneas 606-607): la Spec RF-18 no los pide.
- Un cobro `rechazado` en `cobros` al aplicar `pago_rechazado` (el diseño §3 trae ese estado; RF-18 solo pide
  `pago_pendiente` y aviso).
- Comparar el monto pagado con el precio del plan: la Spec no lo pide.

---

<!-- 01-spec-RF-19.md -->
# Spec · tarea 22 · RF-19 · Datos de facturación

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 1 «proveedor, contrato y facturación» (RF-18, RF-19, RF-20; base) · esta spec cubre solo RF-19.
- **Reescrita con las respuestas** de `issue.md` §Respuestas (RF-19 · P1…P5): cada criterio que sale de una lleva `**Respuesta:**`.

## 1. Objetivo
El admin de una empresa lee y guarda los datos de facturación de su empresa (razón social, RUT, giro, dirección, comuna
y correo de facturación) por `GET/PUT account/billing-profile`, y contratar un plan (`POST account/subscribe`) se niega
con 400 mientras falte alguno. Así el cobro de RF-20 y RF-21 (que usa el correo de facturación) parte de datos completos
y válidos, y la consola del operador (RF-15) muestra lo que la empresa guardó.

## 2. Contexto (fuentes)
- Spec §1.6 · **RF-19** (leída por el mapa: `docs/brain/spec-mapa.md` fila RF-19, def. línea 84 §1.6; sin ⚠).
- Respuestas del responsable: `issue.md` §Respuestas, líneas 26-30 (RF-19 · P1…P5) y línea 21 (regla común).
- Spec §1.4 · RF-13: con la cuenta `suspendida`, «ajustes, perfil de facturación y plan siguen disponibles» (RN-02).
- Spec §1.5 · RF-15: `GET plataforma/orgs/:id` trae el perfil de facturación (ya construido: `capabase_core/src/plataforma/consola.ts:106`
  lo lee de `orgs.perfilFacturacion`; `capabase_core/test/consola.test.ts:125` lo siembra en el registro de `orgs` con los
  nombres `razonSocial`, `rut`, `giro`, `direccion`, `comuna`, `correoFacturacion`). Spec §1.5 · RF-17 (sesión de soporte, rol
  efectivo lector).
- Spec §1.6 · RF-20 y RF-21: crean `POST account/subscribe` (manual y Mercado Pago, bloques 1 y 2 de esta tanda); RF-21 usa
  «`payer_email` = correo de facturación». Orden fijo de contratar: `issue.md:30` (RF-19 · P5), con los textos de
  `issue.md:33` (RF-20 · P3), `issue.md:37` (RF-21 · P4) y `issue.md:31` (RF-20 · P1).
- Spec §1.3 · RF-06: sin verificar no se puede «contratar un plan» (403): es de la ruta de contratar (RF-20), no de esta.
- Spec §1.1 · RN-01 (aislamiento) · RN-06 (textos sobrios) · RF-03 (matriz de aislamiento: toda ruta con sesión de empresa
  lleva su caso en `capabase_core/test/aislamiento/casos-*.ts`, que se descubren solos: `capabase_core/test/aislamiento.test.ts:1-5`
  y `rutasSinCaso`, `:35-39`).
- ADR-034 (capa estructural propia) · ADR-002 (núcleo y packs: el cambio va al núcleo) · CLAUDE.md «Reglas de oro».
- Diseño de apoyo, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §3 (línea 91:
  `orgs` + `perfilFacturacion { razonSocial, rut, giro, direccion, comuna, correoFacturacion }`), §9.6, §14.
- Código medido (FA-48, 06-12): no existe ninguna ruta `account/billing-profile` ni `capabase_core/src/cuentas/facturacion.ts`;
  el tipo `PerfilFacturacion` es hoy `Record<string, string>` (`capabase_core/src/types.ts:670`); `GET settings` devuelve
  `s.org` entero (`capabase_core/src/api/handler.ts:196`); la sesión se arma con el registro de `orgs` tal cual
  (`capabase_core/src/engine/capabase.ts:347-349` login, `:363-370` `sessionWithId` y soporte;
  `capabase_core/src/cuentas/invitaciones.ts:101-107` aceptar); `PATCH settings` responde con el registro de `orgs` leído del
  store (`capabase_core/src/engine/capabase.ts:483-496`). Utilidades: `isValidRut` y `formatRut` en
  `capabase_core/src/util/chile.ts:25` y `:36`; la expresión de correo del núcleo `/^[^@\s]+@[^@\s]+\.[^@\s]+$/` en
  `capabase_core/src/engine/capabase.ts:318`, `capabase_core/src/cuentas/invitaciones.ts:22` y
  `capabase_core/src/plataforma/operadores.ts:53`. El plan `inicial` («Inicial», `miembros: 3`, sin precio) viene por omisión
  (`capabase_core/src/plataforma/planes.ts:14`).
- Pedido: el issue no trae adjuntos. `issue.md:15` (Requisitos) y `issue.md:17` (Notas: «Solo backend»).

## 3. Alcance
**SÍ**
- `GET account/billing-profile` (con sesión de empresa, solo rol `admin`): responde 200 con los seis campos `razonSocial`,
  `rut`, `giro`, `direccion`, `comuna`, `correoFacturacion`, cada uno texto; si la empresa no tiene perfil, los seis `""`.
- `PUT account/billing-profile` (solo `admin`): guarda los seis campos en el registro de `orgs` de la empresa de la sesión,
  campo `perfilFacturacion` (S2), cada uno como texto sin espacios a los lados; una clave fuera de esas seis se ignora; un
  campo ausente o que no es texto se guarda `""`. Responde 200 con el perfil guardado. Acepta campos vacíos: los seis se
  exigen solo al contratar (Respuesta RF-19 · P2).
- Un RUT no vacío se valida con `isValidRut` de `capabase_core/src/util/chile.ts` (sin reimplementar el dígito verificador):
  si no pasa, 400 «Revisa el RUT: no parece válido» y no se escribe nada (Respuesta P1). Un RUT válido se guarda normalizado
  con `formatRut` (puntos, guion y K mayúscula) (Respuesta P4).
- Un correo de facturación no vacío se valida con la expresión de correo del núcleo (`/^[^@\s]+@[^@\s]+\.[^@\s]+$/`): si no
  pasa, 400 «Revisa el correo de facturación: no parece válido» y no se escribe nada (Respuesta P4).
- Un rol distinto de `admin` (editor, lector, sesión de soporte) recibe 403 «Tu rol no permite esta acción» en las dos rutas
  y no se escribe nada; sin sesión, 401 «Tu sesión terminó. Vuelve a entrar.».
- Con la cuenta `suspendida`, las dos rutas siguen respondiendo igual para el admin (RF-13): no llaman a la regla de solo
  lectura de `capabase_core/src/plataforma/solo-lectura.ts`.
- Una función exportada de `capabase_core/src/cuentas/facturacion.ts` que, para una empresa, lee su perfil del registro de
  `orgs` (no de `session.org`) y lanza `HttpError` 400 «Completa los datos de facturación de tu empresa» si no tiene perfil o
  si alguno de los seis campos está vacío. `POST account/subscribe` (lo crea #22 RF-20, mismo bloque 1) la llama en el orden
  fijo de la Respuesta P5: rol (403) → correo confirmado (403) → plan (400 «El plan no existe») → **datos de facturación
  (400)** → plan ya contratado (409) → miembros (409) → proveedor y aviso. El texto literal aparece una sola vez en
  `capabase_core/src`.
- Ninguna sesión que el núcleo entrega trae `perfilFacturacion` en `org` (`POST auth/login`, `GET auth/me`, `GET settings`,
  `POST auth/invitation/:token/accept` y la sesión de soporte), tampoco la del admin; y la respuesta de `PATCH settings`
  tampoco lo trae: el admin lo lee solo por `GET account/billing-profile` (Respuesta P3).
- `PerfilFacturacion` en `capabase_core/src/types.ts` pasa a ser la interfaz con los seis campos de texto, y `Org` suma
  `perfilFacturacion?: PerfilFacturacion`.
- Casos de `GET account/billing-profile` y `PUT account/billing-profile` en la matriz de aislamiento de RF-03
  (`capabase_core/test/aislamiento/casos-facturacion.ts`).

**NO**
- La ruta `POST account/subscribe`, su caso en la matriz de aislamiento, su respuesta, su 403 de rol y de correo, su 400
  «El plan no existe», sus 409 (plan ya contratado, miembros), `planProximo` y el aviso a los operadores (→ #22 RF-20 ·
  Spec §1.6, mismo bloque 1; `01-spec-RF-20.md` §3 SÍ la crea, y `issue.md:30` lo confirma). Aquí solo el 400 de esta RF y
  su lugar en el orden.
- Mandar `correoFacturacion` como `payer_email` a Mercado Pago (→ #22 RF-21 · Spec §1.6, bloque 2; `01-spec-RF-21.md` §3 SÍ).
- País y nombre legal en vez de RUT para clientes fuera de Chile (Spec §1.10 RF-44; el issue lo deja fuera, `issue.md:17`).
- Pantallas (Configuración → Empresa, diálogo de contratar): el issue pide «Solo backend» (`issue.md:17`).
- Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md` (ver §8).
- Exigir los seis campos al guardar (Respuesta P2), o validar giro, dirección, comuna o razón social más allá de quitar los
  espacios a los lados.
- Una fila de bitácora de la empresa al guardar el perfil: la Spec no la pide (ver §8).
- Exigir el correo verificado para guardar el perfil (RF-06 solo lo exige para invitar y contratar).
- Quitar `perfilFacturacion` del ZIP de `GET org/export` (ver S4 y P1).
- Cambiar `capabase_core/src/plataforma/consola.ts` (su lectura de `orgs.perfilFacturacion` sigue compilando con el tipo
  nuevo), editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), las pruebas existentes o de
  bloques cerrados, dependencias nuevas, juntar las tres copias de la expresión de correo o refactor vecino de `capabase.ts`,
  del enrutador o de `util/chile.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cuentas/facturacion.ts` | crear | leer y guardar el perfil (RUT con `isValidRut` y `formatRut` de `util/chile.ts`; correo con la expresión del núcleo), la función que lanza el 400 «Completa los datos de facturación de tu empresa» y la que quita `perfilFacturacion` de una `Org` para la sesión |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: dos métodos (leer y guardar) con `requireRole(s, "admin")` que delegan en `cuentas/facturacion.ts`; `login` y `sessionWithId` (incluida la de soporte) arman `session.org` sin `perfilFacturacion`; `updateSettings` responde sin `perfilFacturacion` |
| `capabase_core/src/cuentas/invitaciones.ts` | modificar | `aceptar` devuelve `session.org` sin `perfilFacturacion` (línea 107) |
| `capabase_core/src/cobro/contratar.ts` | modificar | lo crea #22 RF-20 en este mismo bloque: llama a la función del 400 después de la comprobación del plan y antes de la de plan ya contratado (Respuesta P5) |
| `capabase_core/src/api/handler.ts` | modificar | acciones `GET account/billing-profile` y `PUT account/billing-profile` que delegan en el motor |
| `capabase_core/src/api/rutas.ts` | modificar | dos entradas `emp("GET", "account/billing-profile")` y `emp("PUT", "account/billing-profile")` |
| `capabase_core/src/types.ts` | modificar | `PerfilFacturacion` con los seis campos de texto; `Org.perfilFacturacion?` |
| `capabase_core/test/facturacion.test.ts` | crear | pruebas de C1…C16 y C18 |
| `capabase_core/test/aislamiento/casos-facturacion.ts` | crear | casos de la matriz para las dos rutas (C17), con `sembrar` que pone un perfil a la empresa A |

Las pruebas del núcleo viven en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo), no co-ubicadas.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/22/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (datos inventados; el correo es un doble de `Correo.enviar`, nunca red; `globalThis.fetch` simulado; store en
memoria o en archivo temporal). «El perfil de C2» = `{ razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro:
"Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "pagos@prueba.test" }`.

- **C1** · Dado una empresa «Empresa Prueba» recién registrada cuya admin tiene sesión y cuyo registro de `orgs` no tiene
  `perfilFacturacion` · Cuando la admin llama `GET account/billing-profile` · Entonces responde 200 con exactamente
  `{ razonSocial: "", rut: "", giro: "", direccion: "", comuna: "", correoFacturacion: "" }`
  · **Respuesta:** issue.md §Respuestas RF-19 · P2
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C1 · sin perfil devuelve los seis campos vacíos»
- **C2** · Dado esa admin · Cuando llama `PUT account/billing-profile` con `{ razonSocial: "  Empresa Prueba SpA ",
  rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago",
  correoFacturacion: " pagos@prueba.test ", orgId: "org_otra", extra: "x" }` · Entonces responde 200 con exactamente el
  perfil de C2 (sin espacios a los lados, sin `orgId` ni `extra`); el registro de `orgs` de la empresa tiene
  `perfilFacturacion` igual al perfil de C2 y ninguna otra clave dentro; no existe un registro de `orgs` con id `org_otra`;
  un `GET account/billing-profile` posterior devuelve lo mismo
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C2 · el admin guarda y lee el perfil»
- **C3** · Dado la empresa con el perfil de C2 guardado · Cuando la admin llama `PUT account/billing-profile` con el perfil de
  C2 salvo `rut: "11.111.111-2"` · Entonces responde 400 con `{"error":"Revisa el RUT: no parece válido"}` y el
  `perfilFacturacion` del registro de `orgs` sigue igual al perfil de C2
  · **Respuesta:** issue.md §Respuestas RF-19 · P1
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C3 · un RUT inválido no se guarda»
- **C4** · Dado la empresa sin perfil · Cuando la admin llama `PUT account/billing-profile` con `{ razonSocial:
  "Empresa Prueba SpA", rut: "", correoFacturacion: "", comuna: 123 }` · Entonces responde 200 y el registro de `orgs` guarda
  `perfilFacturacion` = `{ razonSocial: "Empresa Prueba SpA", rut: "", giro: "", direccion: "", comuna: "",
  correoFacturacion: "" }` (un RUT o un correo vacíos no se validan)
  · **Respuesta:** issue.md §Respuestas RF-19 · P2
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C4 · se puede guardar un perfil incompleto»
- **C5** · Dado la empresa sin perfil · Cuando la admin llama `PUT account/billing-profile` con el perfil de C2 salvo
  `rut: "111111111"`, y después otra vez con `rut: " 10000013-k "` · Entonces la primera responde 200 con
  `rut: "11.111.111-1"` y la segunda 200 con `rut: "10.000.013-K"`; tras cada una, el `rut` del `perfilFacturacion` del
  registro de `orgs` y el de `GET account/billing-profile` son esos mismos textos
  · **Respuesta:** issue.md §Respuestas RF-19 · P4
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C5 · el RUT válido se guarda con formatRut»
- **C6** · Dado la empresa con el perfil de C2 guardado · Cuando la admin llama `PUT account/billing-profile` con el perfil de
  C2 salvo `correoFacturacion: "pagos@prueba"`, y luego con `correoFacturacion: "pagos@@prueba.test"` · Entonces las dos
  responden 400 con `{"error":"Revisa el correo de facturación: no parece válido"}` y el `perfilFacturacion` del registro de
  `orgs` sigue igual al perfil de C2
  · **Respuesta:** issue.md §Respuestas RF-19 · P4
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C6 · un correo de facturación inválido no se guarda»
- **C7** · Dado la empresa con el perfil de C2, dos personas más de la misma empresa con sesión (una `editor` y una `lector`)
  y una sesión de soporte de un operador abierta con `POST plataforma/orgs/:id/impersonate` (`{ motivo: "Revisión de
  prueba" }`) · Cuando cada una de las tres llama `GET account/billing-profile` y `PUT account/billing-profile` con
  `{ razonSocial: "Tomado" }` · Entonces las seis respuestas son 403 con `{"error":"Tu rol no permite esta acción"}` y el
  `perfilFacturacion` del registro de `orgs` sigue igual al perfil de C2
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C7 · solo un admin lee y guarda el perfil»
- **C8** · Dado ninguna cookie de sesión · Cuando se llama `GET account/billing-profile` y `PUT account/billing-profile` ·
  Entonces ambas responden 401 con `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C8 · sin sesión responde 401»
- **C9** · Dado la empresa con su suscripción fijada en `estado: "suspendida"`, `suspendidaPor: "impago"` y su admin con
  sesión · Cuando la admin llama `PUT account/billing-profile` con el perfil de C2 y luego `GET account/billing-profile` ·
  Entonces ambas responden 200 (ninguna 402) y el GET devuelve el perfil de C2 (RF-13)
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C9 · con la cuenta suspendida el perfil sigue disponible»
- **C10** · Dado la admin guardó el perfil de C2 por `PUT account/billing-profile` y un operador tiene sesión de consola ·
  Cuando el operador llama `GET plataforma/orgs/:id` con el id de la empresa · Entonces responde 200 y su
  `perfilFacturacion` es igual al perfil de C2 (RF-15)
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C10 · la consola ve el perfil que guardó el admin»
- **C11** · Dado una empresa en `prueba` cuya admin tiene `correoVerificado: true`, sin `perfilFacturacion`, `CAPABASE_COBRO`
  sin valor y `globalThis.fetch` simulado · Cuando la admin llama `POST account/subscribe` con `{ planId: "inicial" }` ·
  Entonces responde 400 con `{"error":"Completa los datos de facturación de tu empresa"}`; la colección `cobros` de la
  empresa sigue vacía; su suscripción conserva `estado`, `planId` y no tiene `planProximo`; la colección `avisos` no tiene
  registros con `evento` `operador_pago_manual`; el `Correo` simulado y el `fetch` simulado no recibieron llamadas
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C11 · sin perfil no se puede contratar»
- **C12** · Dado la empresa de C11 con el perfil de C2 guardado salvo un campo `""` · Cuando la admin llama
  `POST account/subscribe` con `{ planId: "inicial" }`, una vez por cada uno de los seis campos vacío
  (`razonSocial`, `rut`, `giro`, `direccion`, `comuna`, `correoFacturacion`) · Entonces las seis respuestas son 400 con
  `{"error":"Completa los datos de facturación de tu empresa"}`, la colección `cobros` sigue vacía y la suscripción no tiene
  `planProximo`
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C12 · falta un campo y no se puede contratar»
- **C13** · Dado la empresa de C11 con el perfil de C2 · Cuando la admin llama `POST account/subscribe` con
  `{ planId: "inicial" }` · Entonces responde 200 (la forma del cuerpo la fija RF-20)
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C13 · con el perfil completo se puede contratar»
- **C14** · Dado la empresa de C11 sin `perfilFacturacion` · Cuando se llama `POST account/subscribe` en cinco casos que
  fallan además otra comprobación: (a) una persona `editor` de la empresa con `{ planId: "inicial" }`; (b) la admin con
  `correoVerificado: false` y `{ planId: "inicial" }`; (c) la admin verificada con `{ planId: "no_existe" }`; (d) la admin
  verificada con `{ planId: "inicial" }` y la suscripción fijada en `estado: "activa"`; (e) la admin verificada con
  `{ planId: "inicial" }` y la empresa con 4 personas (el plan `inicial` admite 3) · Entonces (a) 403
  `{"error":"Tu rol no permite esta acción"}`; (b) 403 `{"error":"Confirma tu correo para continuar"}`; (c) 400
  `{"error":"El plan no existe"}`; (d) 400 `{"error":"Completa los datos de facturación de tu empresa"}` (no el 409 «Tu cuenta
  ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.»); (e) 400 `{"error":"Completa los datos de facturación de tu
  empresa"}` (no el 409 «Quita personas antes de cambiar a este plan»); en los cinco, `cobros` sigue vacía, la suscripción no
  cambia (`estado`, `planId`, sin `planProximo`) y el `fetch` simulado no recibió llamadas
  · **Respuesta:** issue.md §Respuestas RF-19 · P5
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C14 · los datos de facturación van en su lugar del orden de contratar»
- **C15** · Dado la empresa con el perfil de C2 guardado, una persona `editor` de la misma empresa y la admin con sesión ·
  Cuando (1) la editora llama `POST auth/login`, `GET auth/me` y `GET settings`; (2) la admin llama `GET auth/me`,
  `GET settings` y `PATCH settings` con `{ orgName: "Empresa Prueba" }`; (3) un operador abre una sesión de soporte de la
  empresa (`POST plataforma/orgs/:id/impersonate`, `{ motivo: "Revisión de prueba" }`) y con ella llama `GET auth/me` y
  `GET settings` · Entonces las ocho respuestas son 200 y ninguno de sus cuerpos, como texto, contiene `perfilFacturacion`,
  `Empresa Prueba SpA` ni `pagos@prueba.test`
  · **Respuesta:** issue.md §Respuestas RF-19 · P3
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C15 · ninguna sesión trae el perfil de facturación»
- **C16** · Dado la empresa con el perfil de C2 y una invitación vigente de rol `lector` para `invitado@prueba.test` ·
  Cuando se llama `POST auth/invitation/:token/accept` con `{ name: "Persona Invitada", password: "secreta123" }` ·
  Entonces responde 201 y su cuerpo, como texto, no contiene `perfilFacturacion`, `Empresa Prueba SpA` ni `pagos@prueba.test`
  · **Respuesta:** issue.md §Respuestas RF-19 · P3
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C16 · aceptar una invitación no entrega el perfil»
- **C17** · Dado `capabase_core/test/aislamiento/casos-facturacion.ts` con los casos `GET account/billing-profile` (propio,
  lectura) y `PUT account/billing-profile` (propio, con un perfil válido de B) y una `sembrar` que guarda en el registro de
  `orgs` de la empresa A un perfil cuya `razonSocial` contiene un marcador de A (de `marcadoresDeA`,
  `capabase_core/test/aislamiento.test.ts:305`) · Cuando corre `pnpm --filter @capabase/core exec vitest run aislamiento` ·
  Entonces termina con 0 fallos, incluidos «C4 · una ruta con sesión sin caso hace fallar la matriz» (`rutasSinCaso` no
  nombra ninguna de las dos claves), «C7 · ningún listado de B contiene datos de A» y «C8 · A queda igual después de la
  matriz» (el registro de `orgs` de A conserva su perfil) (RF-03 · RN-01)
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C4 · una ruta con sesión sin caso hace fallar la matriz»,
  «C7 · ningún listado de B contiene datos de A» y «C8 · A queda igual después de la matriz»
- **C18** · Dado el cambio construido · Cuando una prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  «Completa los datos de facturación de tu empresa» y «Revisa el correo de facturación: no parece válido» aparecen cada uno
  exactamente una vez, en `capabase_core/src/cuentas/facturacion.ts`; ese archivo importa `isValidRut` y `formatRut` desde
  `../util/chile` y no contiene `rutCheckDigit` ni el texto `% 11` (no reimplementa el dígito verificador)
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C18 · un solo texto y las utilidades de util/chile»
- **C19** · Dado el cambio construido · Cuando corre `pnpm --filter @capabase/core test` desde la raíz · Entonces sale con
  código 0 (incluida `capabase_core/test/consola.test.ts`, que siembra el perfil en `orgs` y lo espera en el detalle)
  · **Verifica:** ese comando y su código de salida

Regla D (botón en vuelo, gerundio): no aplica, la tanda no trae pantallas (`issue.md:17`).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la única escritura es el campo `perfilFacturacion` del registro de `orgs` de la empresa de la sesión
  (Postgres en producción, ADR-029): un PUT reemplaza el perfil anterior sin historial (irreversible para ese dato; ver §8,
  bitácora). Ninguna escritura al orquestador ni a un proveedor de cobro; ningún correo. Las pruebas usan datos inventados
  (`11.111.111-1`, `10.000.013-K`, «Empresa Prueba SpA», `pagos@prueba.test`), `Correo` y `fetch` simulados.
- **Riesgo de seguridad:** el perfil es de una empresa: aislamiento por la sesión (RN-01, C17), solo admins en las rutas
  (C7) y fuera de toda sesión (C15, C16). Revisor-seguridad: sesión y rol en las dos rutas nuevas (skill `reglas-proyecto`).
  Quitar el campo de la sesión toca `engine/**`: el login y la sesión de soporte deben seguir igual en lo demás (C19).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts` (`engine/**`), `capabase_core/src/api/handler.ts`
  y `rutas.ts` (`api/**`), `capabase_core/src/cuentas/**` y `capabase_core/src/cobro/**` (`factory.config.json` →
  `riesgo.reglas_proyecto`; skill `reglas-proyecto` «revisor-riesgo»). Nunca auto-merge.
- **S1** · Los nombres de los seis campos son `razonSocial`, `rut`, `giro`, `direccion`, `comuna`, `correoFacturacion`: los fija
  la prueba ya construida de RF-15 (`capabase_core/test/consola.test.ts:125`) y el diseño §3 (línea 91).
- **S2** · El perfil se guarda en el registro de `orgs` (campo `perfilFacturacion`): la consola ya lo lee de ahí
  (`capabase_core/src/plataforma/consola.ts:106`) y su prueba lo siembra ahí (`capabase_core/test/consola.test.ts:125`).
  Por eso la función del 400 y RF-21 lo leen del store, no de `session.org` (`01-spec-INT-1.md` S2).
- **S3** · La expresión de correo del núcleo es `/^[^@\s]+@[^@\s]+\.[^@\s]+$/` (la misma en
  `capabase_core/src/engine/capabase.ts:318`, `capabase_core/src/cuentas/invitaciones.ts:22` y
  `capabase_core/src/plataforma/operadores.ts:53`); se valida el correo sin espacios a los lados.
- **S4** · `GET org/export` (solo admin) sigue llevando el registro de `orgs` entero en `organizacion.json`, con el perfil:
  es la exportación de «todos los datos de la organización» (`capabase_core/src/engine/capabase.ts:1446-1458`), no una
  sesión ni una lectura del perfil. Ver P1.
- **S5** · En C14 (d) y (e) el 400 llega antes que los 409 porque la Respuesta P5 pone los datos de facturación antes de
  «plan ya contratado» y de «miembros»; los textos de esos 409 son de RF-21 · P4 y RF-20 · P1 (`issue.md:37`, `:31`).

## 7. Preguntas abiertas
- P1 · ¿El ZIP de `GET org/export` (solo admin) sigue incluyendo `perfilFacturacion`, o la Respuesta RF-19 · P3 («el admin lo
  lee solo por `GET account/billing-profile`») lo quita también de ahí? · **Bloquea:** no · **Se resuelve con:**
  `issue.md:28` y `capabase_core/src/engine/capabase.ts:1446` («Exporta todos los datos de la organización»). Se construye
  con S4 (se mantiene).

## 8. Fuera de la Spec
- Métodos del SDK `capabase_core/src/client.ts` y su línea en `capabase_core/docs/CONTRATO-UI.md` para las dos rutas: el
  diseño los pide (`capa_estructura_sass/01-diseno-construccion.md:583-584`), la Spec RF-19 no.
- Una fila en la bitácora de la empresa («perfil de facturación cambiado»): la Spec no la pide; `PATCH settings` sí deja la
  suya (`capabase_core/src/engine/capabase.ts:495`).
- Declarar en `capabase_core/docs/PRIVACIDAD.md` el perfil de facturación (correo de facturación) entre los datos que guarda
  el sistema: hoy no lo nombra y la Spec RF-19 no lo pide.
- Juntar en una sola constante exportada las tres copias de la expresión de correo del núcleo (S3): refactor vecino.

---

<!-- 01-spec-RF-20.md -->
# Spec · tarea 22 · RF-20 · Cobro manual (bloque 1 · proveedor, contrato y facturación)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 1 «proveedor, contrato y facturación» (RF-18, RF-19, RF-20; base) · esta spec cubre solo RF-20.
- **Rehecha con las respuestas del issue** (`issue.md` §Respuestas, 06-12): RF-20 · P1, P2, P3; RF-19 · P5 (orden de
  contratar); RF-21 · P4 (doble suscripción); RF-18 · P2 e INT-1 · P3 (texto de `pago_recibido`).

## 1. Objetivo
El admin de una empresa contrata un plan con `POST account/subscribe { planId }`: el plan pedido queda guardado como
`planProximo` y, con el proveedor `manual` (el de omisión), recibe las instrucciones de pago y los operadores activos
reciben el correo «Pedido de plan con pago manual» (reintentable). Cuando un operador registra el pago desde la consola
(RF-16), ese pago se aplica como `pago_confirmado`: la cuenta queda `activa` con el plan pedido. Sin esto no hay forma de
vender un plan sin pasarela (RN-09). Solo backend (issue «Notas»).

## 2. Contexto (fuentes)
- **Spec §1.6 · RF-20** (mapa: línea 85, sin ⚠): respuesta `{ tipo: "instrucciones", texto }`,
  `CAPABASE_COBRO_INSTRUCCIONES` o «Te contactaremos para coordinar el pago.», aviso a los operadores, pago del operador
  (RF-16) aplicado como `pago_confirmado`.
- Spec §1.6 · RF-18 (proveedor `manual` de omisión; un plan sin precio usa siempre `manual`; `pago_confirmado` aplicado en
  un solo lugar y una sola vez, clave `<proveedor>:<id externo>` en `eventos_cobro`). RF-19 («Solo admins»; 400 «Completa
  los datos de facturación de tu empresa» al contratar). RF-24 (regla de miembros, «Quita personas antes de cambiar a este
  plan»). RF-21 (con otro proveedor, `POST account/subscribe` responde lo que da su `iniciar`).
- Spec §1.3 · RF-06 (sin correo confirmado no se contrata: 403 «Confirma tu correo para continuar»). §1.4 · RF-10
  (`visible`, `precioMensual`), RF-12 (miembros = personas + invitaciones pendientes), RF-13 (con la cuenta suspendida
  el plan sigue disponible). §1.5 · RF-14 (operadores `activo`, consola en `/plataforma`), RF-16 (`POST
  plataforma/orgs/:id/payments`, `POST plataforma/notifications/:id/retry`), RF-17 (sesión de soporte = lector).
- Spec §1.7 · RF-25 (un aviso por destinatario y canal; el correo que falla se reintenta), RF-30 (textos de
  `operador_pago_manual` y `pago_recibido`). RN-05 (montos texto CLP), RN-07 (plan sin precio → manual), RN-09.
- **Respuestas** (`issue.md` §Respuestas): RF-20 · P1 (`planProximo` al contratar, `aplicar` lo pasa a `planId`, regla de
  miembros con texto en un solo lugar; nacen en el bloque 1 y RF-24 los reutiliza) · RF-20 · P2 (correos a operadores
  reintentables, registro con `operadorId`, «El operador ya no está activo») · RF-20 · P3 (plan oculto → 400 salvo el
  actual) · RF-19 · P5 (orden fijo de contratar; esta spec crea la ruta y su caso de aislamiento) · RF-21 · P4 (409 «Tu
  cuenta ya tiene un plan contratado…» desde `activa` o `pago_pendiente`) · RF-18 · P2 (`{monto}` «$45.000», `{periodo}`
  con el nombre del mes) · INT-1 · P3 (`{plan}` de `pago_recibido` = el plan pagado, el nuevo).
- ADR-034 (capa estructural; módulo `cobro` en `capabase_core`) · ADR-002 (el cambio va al núcleo) · ADR-010 (el pago lo
  registra una persona).
- Specs hermanas leídas: `01-spec-RF-18.md` (crea `cobro/proveedor.ts`, `cobro/manual.ts` salvo `iniciar`,
  `cobro/aplicar.ts`, `app.cobro.{proveedor, proveedorPara, aplicar}`; su NO deja aquí `iniciar` del manual, la ruta, el
  aviso y que `payments` llame a `aplicar`), `01-spec-RF-19.md` (crea en `cuentas/facturacion.ts` la función del 400 que
  esta ruta llama; su NO deja aquí la ruta, su caso de aislamiento y el 403 de RF-06), `01-spec-RF-21.md` (`iniciar(org,
  plan)`; su NO deja la ruta a RF-19 y RF-20), `01-spec-RF-24.md` (reutiliza `planProximo`, el paso de `aplicar` y la
  regla de miembros), `01-spec-RF-28.md` (la tarea horaria llama a `Avisos.reintentar` y no lo cambia). Tanda #18:
  `.fabrica/tareas/18/01-spec-RF-29.md` línea 109 (`operador_pago_manual` «lo emite RF-20») y
  `.fabrica/tareas/18/01-spec-RF-16.md` línea 38.
- Código medido (FA-48), 06-dic-2026: no existe `capabase_core/src/cobro/` (Glob); `RUTAS` no tiene `account/subscribe`
  (`capabase_core/src/api/rutas.ts:23-122`); `avisos/avisos.ts:186-188` devuelve `[]` para `operadores` y su reintento
  (`:250-253`, `:319-320`) busca a la persona por `uid`; `plataforma/cobros.ts:63` dice «No cambia la suscripción (RF-20,
  tanda B)»; `Suscripcion` no tiene `planProximo` (`types.ts:580-590`); `plataforma/operadores.ts:2-3` es el único que
  abre `operadores` y `Operadores.listar()` (`:293`) entrega `id`, `email` y `activo`; `miembrosDe` en
  `plataforma/limites.ts:34`; `exigirCorreoVerificado` en `cuentas/verificacion.ts:22`; `requireRole` en
  `engine/capabase.ts:378`; un error que no es `HttpError` sale 500 «Algo no salió bien. Inténtalo de nuevo en unos
  segundos.» (`api/handler.ts`). Nada de RF-20 está hecho.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- `POST account/subscribe { planId }` como ruta con sesión de empresa (`emp`) en `RUTAS`, con su caso en la matriz de
  aislamiento (RF-03; respuesta RF-19 · P5).
- Comprobaciones en este orden fijo, cada una sin efectos si falla (respuesta RF-19 · P5): rol admin (403 «Tu rol no
  permite esta acción»; editor, lector y soporte) → correo confirmado (403 «Confirma tu correo para continuar») → plan
  (400 «El plan no existe» si falta `planId`, no existe o tiene `visible: false` y no es el `planId` actual; respuesta
  RF-20 · P3) → datos de facturación (la función de RF-19) → plan ya contratado (409 «Tu cuenta ya tiene un plan
  contratado. Para cambiarlo usa Cambiar plan.» con la cuenta `activa` o `pago_pendiente`; respuesta RF-21 · P4) →
  miembros (409 «Quita personas antes de cambiar a este plan» si `limites.miembros` del plan < miembros actuales;
  respuesta RF-20 · P1) → proveedor y aviso.
- Con la cuenta `prueba` o `suspendida` (cualquier motivo) se contrata, sin el 402 de solo lectura (RF-13, RF-21 · P4;
  S4).
- Proveedor = `app.cobro.proveedorPara(plan)` de RF-18 (un plan sin precio → `manual`). La respuesta 200 es lo que
  devuelve su `iniciar(org, plan)`; `iniciar` del `manual` en `cobro/manual.ts` devuelve `{ tipo: "instrucciones",
  texto }` con `CAPABASE_COBRO_INSTRUCCIONES` o, sin valor o vacía, «Te contactaremos para coordinar el pago.».
- Tras `iniciar`, el plan pedido queda en `Suscripcion.planProximo` sin tocar `planId`, `estado`, período ni crear cobro;
  si es el `planId` actual, la suscripción queda sin `planProximo` (respuesta RF-20 · P1). Si `iniciar` rechaza, nada se
  guarda (S6).
- Solo con el proveedor `manual`: aviso `operador_pago_manual`, un correo a cada operador `activo: true`; el registro
  guarda `operadorId`, nunca el correo (respuesta RF-20 · P2). Sin operadores activos, o con el correo caído, contratar
  responde igual (RN-09, RF-25). Cada pedido avisa (S3).
- Reintentos de los correos a operadores (respuesta RF-20 · P2): `Avisos.reintentar` (la tarea horaria) y
  `POST plataforma/notifications/:id/retry` envían al correo actual del operador por su `operadorId`; si ya no existe o
  está inactivo, el aviso queda `fallido` con `error` «El operador ya no está activo».
- `Suscripcion.planProximo?: string` en `types.ts` y el paso de `cobro/aplicar.ts`: un `pago_confirmado` aplicado pasa
  `planProximo` a `planId` y lo borra antes de armar el aviso (respuestas RF-20 · P1, INT-1 · P3).
- La regla de miembros para un plan, con su texto, en un solo lugar (`plataforma/limites.ts`), exportada para RF-24.
- `POST plataforma/orgs/:id/payments` (RF-16): tras registrar el cobro, lo aplica como `pago_confirmado` con
  `app.cobro.aplicar("manual", …)`, `idExterno` = id del cobro creado (S5). Un pago inválido (400) no aplica nada.
- Ajustar las dos pruebas existentes que fijan «el pago no cambia la suscripción» (§4).

**NO**
- La interfaz `ProveedorCobro`, `cobroFromEnv`, `proveedorPara`, el aviso único del log, la colección `eventos_cobro`,
  el resto de `aplicar` (cobro pagado, estado, período nuevo y su regla con `manual`, `proveedor`, `pago_recibido` y su
  texto, la suspensión del operador que manda), `sincronizar`, `cambiarPlan`, `cancelar`, `reanudar` del manual, las rutas
  `cobro/:proveedor/*` y la batería de contrato (→ #22 RF-18 · Spec §1.6, mismo bloque; están en su SÍ).
- `GET/PUT account/billing-profile` y la función del 400 «Completa los datos de facturación de tu empresa» (→ #22 RF-19
  · Spec §1.6, mismo bloque; en su SÍ). Aquí solo se la llama, en su lugar del orden.
- El adaptador `mercadopago` y su `iniciar` (→ #22 RF-21 · Spec §1.6, bloque 2; en su SÍ).
- `account/change-plan`, `cancel`, `resume` y `planProximo` en `GET account` (→ #22 RF-24 · Spec §1.6, bloque 3; en su
  SÍ, respuesta RF-24 · P5).
- `POST plataforma/orgs/:id/sync` con `sincronizar` (respuesta RF-18 · P4: «se construye en el bloque 3», `issue.md:25`).
- Morosidad, `cuenta_reactivada` y `cuenta_suspendida` (→ #22 RF-23 · Spec §1.6, bloque 3) y la ruta de la tarea horaria
  que llama a `Avisos.reintentar` (→ #22 RF-28 · Spec §1.7, bloque 4; en su SÍ).
- Que anular un cobro manual (`PATCH plataforma/payments/:id`) deshaga la activación: la Spec no lo dice.
- Una fila de bitácora de empresa al contratar; pantallas, el SDK (`capabase_core/src/client.ts`),
  `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` (la tanda es solo backend).
- Cambiar textos o el catálogo (`avisos/textos.ts`, `avisos/catalogo.ts`): `operador_pago_manual` ya tiene el texto de
  RF-30. Tocar `plataforma/operadores.ts`, `capausuario_nicho_*/app/api/[...path]/route.ts`, dependencias nuevas o
  refactor vecino.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/manual.ts` | crear (con RF-18, mismo bloque) | `iniciar` del manual: `{ tipo: "instrucciones", texto }` con `CAPABASE_COBRO_INSTRUCCIONES` o el texto por omisión |
| `capabase_core/src/cobro/contratar.ts` | crear | `POST account/subscribe`: el orden de §3, `proveedorPara`, `iniciar`, `planProximo` y el aviso `operador_pago_manual` |
| `capabase_core/src/cobro/aplicar.ts` | crear (con RF-18, mismo bloque) | en `pago_confirmado`, `planProximo` pasa a `planId` y se borra antes del aviso |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | método que fija o borra `planProximo` en un solo `update`; el `update` del pago confirmado (RF-18) suma el paso de `planProximo` |
| `capabase_core/src/plataforma/limites.ts` | modificar | regla de miembros para un plan (409 con el texto de RF-24), exportada |
| `capabase_core/src/types.ts` | modificar | `Suscripcion.planProximo?: string` |
| `capabase_core/src/avisos/avisos.ts` | modificar | destinatario `operadores` (activos, por una función que pasa el motor), `Aviso.operadorId?`, y los dos reintentos por `operadorId` |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("POST", "account/subscribe")` |
| `capabase_core/src/api/handler.ts` | modificar | la acción de la ruta, que delega en el motor |
| `capabase_core/src/engine/capabase.ts` | modificar | instanciar la contratación; pasar a `Avisos` los operadores (`Operadores.listar`) y a `AccionesConsola` el `aplicar` |
| `capabase_core/src/plataforma/acciones.ts` | modificar | `payments`: tras registrar el cobro, `aplicar("manual", [pago_confirmado])` |
| `capabase_core/src/plataforma/cobros.ts` | modificar | el comentario de `registrarPago` deja de decir «No cambia la suscripción» |
| `capabase_core/test/cobro-manual.test.ts` | crear | pruebas de C1–C21 |
| `capabase_core/test/aislamiento/casos-contratar.ts` | crear | caso `POST account/subscribe` de la matriz (C22) |
| `capabase_core/test/consola-acciones.test.ts` | modificar | C9: tras el pago la suscripción queda `activa` (hoy espera `prueba`, línea 343) |
| `capabase_core/test/integracion-consola.test.ts` | modificar | C21: `extend-trial` antes del pago (con la cuenta `activa` respondería 409, línea 378) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo), no co-ubicadas: gana la
skill y se reporta. `cobro/manual.ts` y `cobro/aplicar.ts` los crea el mismo bloque con RF-18: un solo archivo cada uno.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes (inventados, RO-86; `Correo` simulado, nunca un envío real; montos como texto): empresa A
«Empresa Prueba» con su admin «Ana Prueba» (`admin@prueba.test`, `correoVerificado: true`), sin otras personas ni
invitaciones, y perfil de facturación completo (razón social «Empresa Prueba SpA», RUT `11.111.111-1`, giro «Servicios»,
dirección «Calle Prueba 123», comuna «Santiago», correo `facturas@prueba.test`); suscripción de A `prueba`, `planId:
"profesional"`, `pruebaHasta: "2026-12-30T00:00:00.000Z"`. Planes: `inicial` «Inicial» (`precioMensual: "45000"`,
`limites.miembros: 3`, visible), `profesional` «Profesional» (`"90000"`, `miembros: 10`, visible), `especial` «Especial»
(`"120000"`, `miembros: 10`, `visible: false`), `a_convenir` «A convenir» (`""`, `miembros: 50`, visible). Operadores
`op1@ejemplo.test` (`activo: true`) y `op2@ejemplo.test` (`activo: false`). `CAPABASE_COBRO` y
`CAPABASE_COBRO_INSTRUCCIONES` sin valor; `CAPABASE_APP_URL=https://app.ejemplo.test`. «Contratar X» = la persona
llama `POST /api/account/subscribe` con `{ "planId": "X" }`. «Sin efectos» = la suscripción de A igual (`toEqual`) a la
de antes, `cobros` de A vacía, ningún registro `operador_pago_manual` en `avisos` de A y el `Correo` sin llamadas.
«El simulado» = un `ProveedorCobro` de prueba con `id: "ensayo"` y métodos espía, pasado como `CapabaseConfig.cobro`
(RF-18).

- **C1** · Dado A y `CAPABASE_COBRO_INSTRUCCIONES` sin valor (y, en otra corrida, en `""`) · Cuando el admin contrata
  `inicial` · Entonces responde 200 con el cuerpo exacto `{"tipo":"instrucciones","texto":"Te contactaremos para coordinar
  el pago."}`; la suscripción de A queda con `planProximo: "inicial"`, `planId: "profesional"`, `estado: "prueba"` y los
  mismos `pruebaHasta`, `periodoInicio` y `periodoFin`; `cobros` de A sigue vacía
  · **Respuesta:** issue.md §Respuestas RF-20 · P1
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C1 · instrucciones por omisión y plan próximo guardado»
- **C2** · Dado A y `CAPABASE_COBRO_INSTRUCCIONES` = «Transfiere a la cuenta 000-000 del Banco Ejemplo» · Cuando el admin
  contrata `inicial` · Entonces responde 200 con `{"tipo":"instrucciones","texto":"Transfiere a la cuenta 000-000 del Banco
  Ejemplo"}`
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C2 · instrucciones de la variable»
- **C3** · Dado A · Cuando el admin contrata `inicial` · Entonces el `Correo` recibe exactamente 1 llamada, con `para`
  `op1@ejemplo.test`, `asunto` «Pedido de plan con pago manual» y un `texto` que empieza con «Empresa Prueba pidió el plan
  Inicial. Coordina el pago y regístralo en la consola: https://app.ejemplo.test/plataforma» y termina en «.»; ninguna
  llamada a `op2@ejemplo.test`; `avisos` de A tiene exactamente 1 registro `operador_pago_manual`, con `canal: "correo"`,
  `operadorId` = id de op1 y sin `uid`, y `JSON.stringify` de ese registro no contiene `op1@ejemplo.test`; ningún
  registro de ese evento con `canal: "app"`
  · **Respuesta:** issue.md §Respuestas RF-20 · P2
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C3 · avisa solo a los operadores activos, sin guardar su correo»
- **C4** · Dado A · Cuando el admin contrata `inicial` y después contrata `profesional` (su `planId` actual) · Entonces las
  dos responden 200; el `Correo` recibe 2 llamadas a `op1@ejemplo.test` y el `texto` de la segunda empieza con «Empresa
  Prueba pidió el plan Profesional.»; la suscripción de A queda con `planId: "profesional"` y sin `planProximo`
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 · **Supuesto:** S3, S10
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C4 · cada pedido avisa y el plan actual no queda como próximo»
- **C5** · Dado A con op1 también `activo: false` · Cuando el admin contrata `inicial` · Entonces responde 200 con el
  cuerpo de C1, el `Correo` no recibe llamadas, `avisos` de A no tiene registros `operador_pago_manual` y la suscripción
  queda con `planProximo: "inicial"`
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C5 · sin operadores activos contratar responde igual»
- **C6** · Dado A y un `Correo` que lanza `Error("caído")` · Cuando el admin contrata `inicial` · Entonces responde 200 con
  el cuerpo de C1 y el registro `operador_pago_manual` queda con `estado: "pendiente"`, `intentos: 1`, `error` «caído» y
  `operadorId` = id de op1
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C6 · el correo caído no cambia la respuesta»
- **C7** · Dado A con una persona `editor`, una `lector` (las dos con correo confirmado) y una sesión de soporte (RF-17)
  de A · Cuando cada una contrata `inicial` · Entonces las tres responden 403 con `{"error":"Tu rol no permite esta
  acción"}`, sin efectos
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C7 · solo un admin contrata»
- **C8** · Dado A con su admin en `correoVerificado: false` · Cuando contrata `inicial` · Entonces responde 403 con
  `{"error":"Confirma tu correo para continuar"}`, sin efectos
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C8 · sin correo confirmado no se contrata»
- **C9** · Dado A · Cuando el admin contrata `no_existe` y luego llama la ruta con `{}` · Entonces las dos responden 400
  con `{"error":"El plan no existe"}`, sin efectos
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C9 · plan inexistente»
- **C10** · Dado A · Cuando el admin contrata `especial` (`visible: false`) · Entonces responde 400 con `{"error":"El plan
  no existe"}`, sin efectos; y dado A con `planId: "especial"` (fijado por el operador), cuando el admin contrata
  `especial`, responde 200 con el cuerpo de C1 y la suscripción queda con `planId: "especial"` y sin `planProximo`
  · **Respuesta:** issue.md §Respuestas RF-20 · P3
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C10 · un plan oculto solo si ya es el actual»
- **C11** · Dado A con la suscripción en `estado: "activa"` (y, en otra corrida, `"pago_pendiente"`) · Cuando el admin
  contrata `inicial` · Entonces responde 409 con `{"error":"Tu cuenta ya tiene un plan contratado. Para cambiarlo usa
  Cambiar plan."}`, sin efectos; y dado A `suspendida` con `suspendidaPor: "operador"` (y, en otra corrida, `"impago"`),
  el mismo pedido responde 200 con el cuerpo de C1 (no 402) y la suscripción queda con `planProximo: "inicial"` y el mismo
  `estado` y `suspendidaPor`
  · **Respuesta:** issue.md §Respuestas RF-21 · P4 · **Supuesto:** S4
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C11 · con plan contratado se responde 409; prueba y suspendida contratan»
- **C12** · Dado A con dos personas más (editor y lector) y una invitación pendiente (4 miembros) · Cuando el admin
  contrata `inicial` (`miembros: 3`) · Entonces responde 409 con `{"error":"Quita personas antes de cambiar a este
  plan"}`, sin efectos; tras anular la invitación (3 miembros) el mismo pedido responde 200 y deja `planProximo: "inicial"`
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 · **Supuesto:** S8
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C12 · contratar aplica la regla de miembros»
- **C13** · Dado el cambio construido · Cuando una prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  «Quita personas antes de cambiar a este plan» aparece exactamente una vez, en `capabase_core/src/plataforma/limites.ts`
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 («texto en un solo lugar»)
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C13 · el texto de miembros vive en un solo lugar»
- **C14** · Dado A con una condición fallida más una posterior · Cuando se contrata en cada variante · Entonces responde la
  primera del orden: (a) una persona `editor` con `correoVerificado: false` contrata `no_existe` → 403 «Tu rol no permite
  esta acción»; (b) el admin con `correoVerificado: false` contrata `no_existe` → 403 «Confirma tu correo para
  continuar»; (c) A sin perfil de facturación, el admin contrata `no_existe` → 400 «El plan no existe»; (d) A sin perfil y
  `activa`, el admin contrata `inicial` → 400 «Completa los datos de facturación de tu empresa»; (e) A `activa` con 4
  miembros, el admin contrata `inicial` → 409 «Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.»;
  todas sin efectos
  · **Respuesta:** issue.md §Respuestas RF-19 · P5
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C14 · orden fijo de las comprobaciones»
- **C15** · Dado A en un motor con el simulado, cuyo `iniciar` resuelve `{ tipo: "redirigir", url:
  "https://pago.ejemplo.test/p-1" }` · Cuando el admin contrata `inicial` y después `a_convenir` · Entonces la primera
  responde 200 con `{"tipo":"redirigir","url":"https://pago.ejemplo.test/p-1"}`, `iniciar` del simulado se llamó una vez
  con la empresa A y el plan `inicial`, la suscripción queda con `planProximo: "inicial"` y el `Correo` no recibe
  llamadas; la segunda responde 200 con el cuerpo de C1, `iniciar` del simulado sigue con 1 llamada, la suscripción queda
  con `planProximo: "a_convenir"` y el `Correo` recibe 1 llamada a `op1@ejemplo.test` cuyo `texto` empieza con «Empresa
  Prueba pidió el plan A convenir.»
  · **Respuesta:** issue.md §Respuestas RF-20 · P1 («con `manual` y con Mercado Pago»)
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C15 · otro proveedor responde su iniciar; sin precio va manual»
- **C16** · Dado A en el motor de C15 con `iniciar` del simulado que rechaza `new Error("Proveedor respondió 503")` ·
  Cuando el admin contrata `inicial` · Entonces responde 500 con `{"error":"Algo no salió bien. Inténtalo de nuevo en unos
  segundos."}`, sin efectos (sin `planProximo`)
  · **Supuesto:** S6
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C16 · si el proveedor falla no se guarda nada»
- **C17** · Dado A tras contratar `inicial` (`planProximo: "inicial"`) y op1 con sesión de consola · Cuando op1 llama
  `POST plataforma/orgs/<id de A>/payments` con `{ "monto": "45000", "fecha": "2026-12-21", "medio": "transferencia",
  "periodo": "2026-12", "motivo": "Transferencia recibida" }` · Entonces responde 201; la suscripción de A queda con
  `estado: "activa"`, `planId: "inicial"` y sin `planProximo`; `cobros` de A tiene exactamente 1 registro (`estado:
  "pagado"`, `proveedor: "manual"`, `monto: "45000"`, `registradoPor` = id de op1); `eventos_cobro` tiene el registro
  con id `manual:<id de ese cobro>`; y `avisos` de A tiene un registro `pago_recibido` con `canal: "app"`, `uid` = id de
  la admin y `cuerpo` exacto «Recibimos el pago de $45.000 por el plan Inicial de Empresa Prueba, período diciembre de
  2026. Gracias.»
  · **Respuesta:** issue.md §Respuestas RF-20 · P1, RF-18 · P2, INT-1 · P3 · **Supuesto:** S5
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C17 · el pago del operador se aplica como pago_confirmado con el plan pedido»
- **C18** · Dado A en el motor de C15 tras contratar `inicial` (`planProximo: "inicial"`) · Cuando se llama
  `app.cobro.aplicar("ensayo", [{ tipo: "pago_confirmado", orgId: <A>, idExterno: "pago-1", monto: "45000", moneda: "CLP",
  fecha: "2026-12-21", periodo: "2026-12" }])` · Entonces la suscripción de A queda con `estado: "activa"`, `planId:
  "inicial"` y sin `planProximo`
  · **Respuesta:** issue.md §Respuestas RF-20 · P1
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C18 · el pago confirmado de otro proveedor también aplica el plan próximo»
- **C19** · Dado A tras contratar `inicial` · Cuando op1 llama `POST plataforma/orgs/<id de A>/payments` con el cuerpo de
  C17 pero `"monto": "45.000"` · Entonces responde 400; la suscripción sigue `prueba` con `planProximo: "inicial"` y
  `planId: "profesional"`; `cobros` de A está vacía; `eventos_cobro` no tiene registros cuyo id empiece con `manual:`;
  `avisos` de A no tiene `pago_recibido`
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C19 · un pago inválido no aplica nada»
- **C20** · Dado el registro `operador_pago_manual` `pendiente` de C6 y un `Correo` que ya no falla · Cuando se llama
  `app.avisos.reintentar(<creado del registro + 2 h>)` · Entonces el `Correo` recibe 1 llamada a `op1@ejemplo.test` y el
  registro queda `enviado` con `intentos: 2`; con op1 puesto en `activo: false` antes de reintentar (y, en otra corrida,
  con su registro de `operadores` borrado), el `Correo` no recibe llamadas y el registro queda `fallido` con `error` «El
  operador ya no está activo»
  · **Respuesta:** issue.md §Respuestas RF-20 · P2
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C20 · el reintento horario llega al operador por su id»
- **C21** · Dado un registro `operador_pago_manual` de A `fallido` con `operadorId` de op1, y un tercer operador
  `op3@ejemplo.test` activo con sesión de consola · Cuando op3 llama `POST plataforma/notifications/<id del registro>/retry`
  · Entonces responde 200 con `{"ok":true,"estado":"enviado"}` y el `Correo` recibió 1 llamada a `op1@ejemplo.test`; con
  op1 en `activo: false`, responde 409 con `{"error":"El operador ya no está activo"}`, el `Correo` no recibe llamadas y
  el registro sigue `fallido` con `error` «El operador ya no está activo»
  · **Respuesta:** issue.md §Respuestas RF-20 · P2 · **Supuesto:** S7
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C21 · el reintento desde la consola llega al operador por su id»
- **C22** · Dado `RUTAS` con la ruta nueva y `capabase_core/test/aislamiento/casos-contratar.ts` con el caso `POST
  account/subscribe` (propio) · Cuando corre `pnpm --filter @capabase/core exec vitest run aislamiento` · Entonces termina
  con 0 fallos, `RUTAS` tiene `{ metodo: "POST", patron: "account/subscribe", sesion: true }` sin `operador`, y la ruta
  sin cookie responde 401 `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C4 · una ruta con sesión sin caso hace fallar la matriz»,
  «C5 · toda ruta con sesión pide sesión» y «C8 · A queda igual después de la matriz»; y `git diff origin/dev...HEAD --
  'capabase_core/src/api/rutas.ts' ':(exclude).fabrica'` muestra la línea agregada `emp("POST", "account/subscribe"),`
- **C23** · Dado las dos pruebas de §4 ajustadas (en la nube, antes `test -d node_modules || pnpm install
  --frozen-lockfile`, FA-138) · Cuando corren `pnpm --filter @capabase/core test` y `pnpm --filter @capabase/core
  typecheck` · Entonces los dos salen con código 0 y `consola-acciones.test.ts` › «C9 · registrar un pago manual» espera
  `estado` `activa`
  · **Verifica:** esos dos comandos y `git diff origin/dev...HEAD -- 'capabase_core/test/consola-acciones.test.ts'
  ':(exclude).fabrica'` (la línea con `toBe("prueba")` del C9 pasa a `toBe("activa")`)

Regla D (botón en vuelo, gerundio): no aplica, la tanda no trae pantallas (issue «Notas»: «Solo backend»).

## 6. Riesgos y supuestos
- **Riesgo de datos:** contratar escribe `planProximo` y `avisos` y envía correos a operadores; con un proveedor de correo
  real (`brevo`, `webhook`) el correo sale y no se deshace. El pago del operador escribe `cobros`, `eventos_cobro`,
  `suscripciones` y `avisos` y pasa la cuenta a `activa` con el plan pedido (se revierte solo con otra acción del operador,
  con motivo). Las pruebas usan `Correo` simulado, el simulado de cobro y stores en memoria o PGlite; nunca un proveedor
  real. Ningún secreto nuevo: `CAPABASE_COBRO_INSTRUCCIONES` es texto que ve el cliente.
- **Riesgo de seguridad:** ruta nueva con sesión de empresa: el revisor-seguridad mira rol admin (C7), correo confirmado
  (C8) y aislamiento (C22). El registro del aviso guarda `operadorId`, no el correo del operador (C3); el aviso lleva solo
  el nombre de la empresa y del plan.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**` y `capabase_core/src/engine/**` (skill `reglas-proyecto`
  §revisor-riesgo) y `capabase_core/src/cobro/**` y `capabase_core/src/plataforma/**` (`factory.config.json` →
  `riesgo.reglas_proyecto`). Sin auto-merge: lo revisa smorales-ia.
- **S1** · `{plan}` del aviso = `nombre` del plan («Inicial»), `{empresa}` = `org.name`: RF-30 es texto para personas.
- **S2** · `{enlace}` = `CAPABASE_APP_URL` (sin barra final) + una ruta que empieza con `/plataforma` (RF-14); el detalle lo
  elige el constructor (C3 mide el prefijo).
- **S3** · Cada `POST account/subscribe` que llega al aviso usa un período propio (un id nuevo) en la clave de RF-25: dos
  pedidos avisan dos veces (C4), como hace `suspend` con el id de su fila (`plataforma/acciones.ts:63`).
- **S4** · Con la cuenta `suspendida`, contratar no llama a `exigirCuentaActiva` (`plataforma/solo-lectura.ts:19`): RF-13
  deja el plan disponible y la respuesta RF-21 · P4 dice «desde `prueba` o `suspendida` sí se contrata» (C11).
- **S5** · `pago_confirmado` del pago manual: `idExterno` = id del cobro que crea `registrarPago`; `aplicar` no crea un
  segundo cobro (`01-spec-RF-18.md` S11 y C6).
- **S6** · `planProximo` se guarda solo después de que `iniciar` resuelve; si rechaza, el error sale como 500 genérico del
  handler y nada queda escrito (respuesta RF-19 · P5: «proveedor y aviso» es el último paso).
- **S7** · El reintento desde la consola de un correo cuyo operador ya no está activo responde 409 con «El operador ya no
  está activo», como hoy responde 409 «La persona ya no está en la empresa» (`avisos/avisos.ts:320`); el registro queda
  `fallido` con ese `error` (respuesta RF-20 · P2).
- **S8** · Miembros actuales = `miembrosDe` (personas + invitaciones pendientes, RF-12, `plataforma/limites.ts:34`); se
  rechaza si `limites.miembros` del plan pedido < miembros actuales (`01-spec-RF-24.md` S5).
- **S9** · `Avisos` recibe del motor una función que entrega los operadores (`Operadores.listar()`), porque
  `plataforma/operadores.ts` es el único que abre `operadores` (`:2-3`).
- **S10** · «Si es el `planId` actual, sin `planProximo`» (respuesta RF-20 · P1) se lee también como: contratar el plan
  actual borra un `planProximo` anterior (C4). Ver P1.

## 7. Preguntas abiertas
- P1 · Contratar el plan actual cuando ya hay un `planProximo` pedido antes, ¿lo borra (S10, C4) o lo deja? · **Bloquea:**
  no (S10) · **Se resuelve con:** respuesta RF-20 · P1 («si es el `planId` actual, sin `planProximo`»), smorales-ia.

## 8. Fuera de la Spec
- Documentar `CAPABASE_COBRO_INSTRUCCIONES` en `capabase_core/README.md` (diseño §15): la Spec no lo pide.
- Una fila de bitácora de la empresa al contratar: la Spec no la pide.
- Que anular un cobro manual deshaga la activación o el cambio de plan.
