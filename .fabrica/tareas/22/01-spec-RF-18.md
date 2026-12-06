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
