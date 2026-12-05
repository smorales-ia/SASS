# Spec · tarea 18 · RF-16 · Consola: acciones (tanda A, bloque 7)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-16`) · **Tanda:** bloque 7/8 «consola y soporte» (RF-15, RF-16, RF-17)

## 1. Objetivo
El operador de la plataforma (no un usuario de una empresa) gana por API las acciones de la consola: sobre una
empresa (suspender, reactivar, cambiar plan, extender la prueba, registrar un pago manual, sincronizar), siempre con
motivo y con huella en la bitácora de plataforma y en la de la empresa (RN-04); y la administración del catálogo de
planes, de los cobros y sus facturas, de los avisos fallidos, de la bitácora de plataforma y de los operadores. Solo
núcleo (motor, API y pruebas): las pantallas de la consola son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.5 · **RF-16** (fila 76 de la Spec, leída por el mapa: línea 76, 1 línea; el mapa le anota una cita a §1.6). Sin ⚠.
- Spec §1.1 · **RN-04** (toda acción de un operador sobre una empresa exige motivo y queda en la bitácora de plataforma
  y en la de esa empresa) · **RN-05** (montos CLP en texto canónico sin decimales) · **RN-07** (planes y precios son
  datos; plan sin precio = precio vacío) · **RN-01** (la consola no abre una puerta de una empresa a otra) · **RN-09**
  (sin proveedor de pago, el cobro es manual).
- Spec §1.5 · RF-14 (operadores, su cookie `sameSite=strict`, sesión de 8 h, alta con token y TOTP; «un operador puede
  invitar y desactivar a otros»): bloque 6, su spec aún no está escrita. RF-15 (`GET plataforma/summary`, `orgs`,
  `orgs/:id`) y RF-17 (`impersonate`): mismo bloque 7, specs aparte.
- Spec §1.4 · RF-10 (`planes`, sus 7 campos y `GET plans` pública: `01-spec-RF-10.md` §3 NO deja a esta RF «crear,
  editar u ocultar planes desde la consola») · RF-11 (estados y motivos de suspensión; `01-spec-RF-11.md` §3 NO deja a
  esta RF «suspender, reactivar, cambiar plan y extender la prueba desde la consola»; su C14: `suscripciones` se abre
  en un solo módulo) · RF-13 (cuenta suspendida en solo lectura).
- Spec §1.7 · RF-25 (`avisos`, estados `pendiente`/`enviado`/`fallido`; `01-spec-RF-25.md` §3 NO deja a esta RF «ver los
  avisos `fallido` y reintentarlos a mano desde la consola») · RF-26 (adaptador `Correo.enviar`; `01-spec-RF-26.md` §3 NO
  ídem) · RF-29 (destinatarios por evento) · RF-30 (textos de `cuenta_suspendida` y `cuenta_reactivada`;
  `01-spec-RF-30.md` §3 NO línea 55 y §7 P3 dejan a esta RF emitirlos por acción del operador).
- Spec §1.3 · RF-09 (`createToken`/`tokenLink` con `tipo: "alta_operador"`, `01-spec-RF-09.md` §3 SÍ).
- Spec §1.2 · RF-01 (`cobros` y la bitácora se usan solo por `store.paraEmpresa(orgId)`) · RF-03 (`RUTAS` de
  `capabase_core/src/api/rutas.ts`; lista blanca de colecciones por empresa, que ya incluye `cobros`).
- Spec §1.6 · RF-18 (`ProveedorCobro.sincronizar`, aplicar `pago_confirmado`) · RF-20 (el pago manual lo registra un
  operador y «se aplica como `pago_confirmado`») · RF-22 (`EmisorDte`, la empresa descarga la factura): tanda B.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 (campos de `cobros`, `bitacora_plataforma`, `operadores`), §8.3 (pantallas y acciones de la consola: «todas piden
  motivo», «anular un cobro manual con motivo», «Reintentar un aviso fallido», «Bitácora: acciones de los operadores»,
  operadores «Invitar, desactivar»), §8.2 («un operador invita a otro (mismo flujo de alta)»), §14 (tabla «Con sesión de
  operador»), §16 (nunca el token ni el cuerpo en lo que se muestra). `capa_estructura_sass/04-prompts-v0.md` líneas 79,
  84–86 (tipos `Cobro`, `EntradaBitacora`, `Operador`, `EnvioAviso`) y 262–276 (consola: registrar pago con monto, fecha,
  medio y período; extender prueba con días; tu fila de operador sin acciones).
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos inventados).
- Skill `reglas-proyecto`: `src/engine/**`, `src/api/**` riesgo alto; prueba del núcleo en `capabase_core/test/` (gana
  sobre los tests co-ubicados de la skill `spec-factory`; se reporta); montos sin `Number`.
- Issue #18, Notas (`issue.md:16`): «Solo backend: API, motor y pruebas» · «capabase.ts delega … y no crece» · «Sin
  dependencias nuevas». Pedido: sin adjuntos. Respuestas: la sección del issue viene vacía.

## 3. Alcance
**SÍ**
- Las 18 rutas de RF-16 en `RUTAS`, todas con la sesión de operador de RF-14 (ninguna `sesion: false`):
  `POST plataforma/orgs/:id/suspend` · `…/reactivate` · `…/change-plan` · `…/extend-trial` · `…/payments` · `…/sync` ·
  `GET plataforma/plans` · `POST plataforma/plans` · `PATCH plataforma/plans/:id` · `GET plataforma/payments` ·
  `PATCH plataforma/payments/:id` · `PUT plataforma/payments/:id/invoice` · `GET plataforma/notifications` ·
  `POST plataforma/notifications/:id/retry` · `GET plataforma/audit` · `GET plataforma/operators` ·
  `POST plataforma/operators` · `DELETE plataforma/operators/:id`.
- Sin sesión de operador activa (sin cookie, con la sesión de un usuario de una empresa o con la de un operador
  desactivado), cada una responde 401 y no escribe nada.
- **Acciones sobre una empresa** (las 6 de `plataforma/orgs/:id/…`), todas con `motivo` obligatorio (texto con algo más
  que espacios; si falta: 400 sin efectos) y, si la empresa no existe, 404 «La organización no existe». Cada acción que
  sale bien deja una fila en `bitacora_plataforma` (`operadorId`, `accion` = el nombre de la acción en la ruta, `orgId`,
  `motivo`, `fecha`) y una en la bitácora de la empresa (la de `GET audit`), con el motivo en su detalle y el nombre del
  operador en `by` (RN-04):
  - `suspend` → suscripción en `suspendida` con `suspendidaPor: "operador"` (RF-11) y aviso `cuenta_suspendida` a los
    admins (RF-30). Ya suspendida → 409 sin efectos.
  - `reactivate` → de `suspendida` a `activa`, sin `suspendidaPor`, y aviso `cuenta_reactivada` a los admins (RF-30:
    «está activa otra vez»). No suspendida → 409 sin efectos.
  - `change-plan { planId }` → la suscripción pasa a ese plan desde ya (oculto o visible); estado y fechas iguales.
    Plan inexistente → 400 sin efectos.
  - `extend-trial { dias }` (entero ≥ 1) → con la cuenta en `prueba`, `pruebaHasta` y `periodoFin` suben `dias` días.
    `dias` inválido → 400; cuenta en otro estado → 409; ambos sin efectos.
  - `payments { monto, fecha, medio, periodo }` → un registro en `cobros` de la empresa: `monto` texto CLP canónico
    (`/^[1-9][0-9]*$/`, RN-05), `moneda: "CLP"`, `estado: "pagado"`, `proveedor: "manual"`, `fecha` (`AAAA-MM-DD`),
    `periodo` (`AAAA-MM`), `medio` (texto no vacío) y `registradoPor` = id del operador. Un campo inválido → 400 sin
    efectos. No cambia la suscripción (ver NO).
  - `sync` → responde 200 sin cambiar la suscripción (en la tanda A el cobro es manual: RN-09) y deja las dos filas de
    bitácora.
- **Planes:** `GET plataforma/plans` entrega todos los planes, visibles y ocultos, por `orden` ascendente;
  `POST plataforma/plans` crea uno con los 7 campos de RF-10 (`id` en minúsculas, dígitos y `_`; repetido → 409);
  `PATCH plataforma/plans/:id` cambia `nombre`, `descripcion`, `precioMensual`, `limites`, `visible` u `orden`, nunca el
  `id` (inexistente → 404). `precioMensual` es `""` o texto CLP canónico; `limites` enteros ≥ 1; `nombre` no vacío; si
  no, 400 sin efectos. Ocultar = `visible: false`. No existe ruta para borrar un plan.
- **Cobros:** `GET plataforma/payments` entrega los cobros de todas las empresas con el nombre de su empresa y filtros
  `estado` y `periodo`; `PATCH plataforma/payments/:id { estado: "anulado", motivo }` anula un cobro `manual` (otro
  proveedor o ya anulado → 409; otro cuerpo → 400; sin motivo → 400; inexistente → 404) y deja las dos filas de
  bitácora; `PUT plataforma/payments/:id/invoice` (formulario con `folio` y `file` PDF) guarda el PDF en el
  almacenamiento de archivos y `factura { folio, archivo }` en el cobro (no PDF o sin folio → 400; inexistente → 404).
- **Avisos:** `GET plataforma/notifications` entrega los avisos de todas las empresas (filtro `estado`) con el nombre de
  su empresa y **sin** `cuerpo` ni `clave` (los cuerpos llevan enlaces con token); `POST plataforma/notifications/:id/retry`
  vuelve a enviar por `Correo.enviar` un aviso de correo `fallido` con su asunto y su cuerpo guardados: si sale, queda
  `enviado`; si falla, sigue `fallido` con el error nuevo. Aviso que no es de correo o no está `fallido` → 409;
  inexistente → 404.
- **Bitácora:** `GET plataforma/audit` entrega `bitacora_plataforma` de la más reciente a la más antigua, con el nombre
  del operador. Todas las rutas de RF-16 que escriben dejan su fila (las de planes, factura, reintento y operadores
  también, con `orgId` cuando tocan una empresa; diseño §8.3 «Bitácora: acciones de los operadores»).
- **Operadores:** `GET plataforma/operators` entrega cada operador solo con `id`, `nombre`, `email`, `activo` y `creado`;
  `POST plataforma/operators { email }` crea un token `alta_operador` (RF-09) y envía su enlace (`tokenLink`) por
  `Correo.enviar` (correo inválido → 400 «Revisa el correo: no parece válido»; correo de un operador que ya existe →
  409); `DELETE plataforma/operators/:id` deja al operador `activo: false` sin borrar el registro y su sesión deja de
  valer (a sí mismo → 400; inexistente → 404).
- `cobros` y `bitacora_plataforma` se abren cada una en un solo módulo de `capabase_core/src/plataforma/`; `cobros` y la
  bitácora de la empresa solo por `paraEmpresa(orgId)` (RF-01, RF-03 b). `suscripciones` sigue abierta solo en
  `plataforma/suscripciones.ts` (RF-11 C14).

**NO**
- `GET plataforma/summary`, `GET plataforma/orgs` y `GET plataforma/orgs/:id` (→ #18 RF-15 · Spec §1.5 · `issue.md:14`,
  mismo bloque 7).
- `POST plataforma/orgs/:id/impersonate` y la sesión de soporte (→ #18 RF-17 · Spec §1.5 · `issue.md:14`, mismo bloque 7).
- La colección `operadores`, su sesión y cookie, el alta (`plataforma/auth/setup/:token`), entrar en dos pasos, el TOTP,
  `CAPABASE_OPERADOR_IPS` y el enlace del primer operador al arrancar (→ #18 RF-14 · Spec §1.5 · `issue.md:14`, bloque 6;
  su spec aún no está: el texto de RF-14 lo pide con palabras). Esta RF solo lista, invita y desactiva.
- Aplicar el pago manual como `pago_confirmado` (estado `activa`, período nuevo, aviso `pago_recibido`) y llamar a
  `ProveedorCobro.sincronizar` desde `sync` (Spec §1.6 RF-18 y RF-20 → tanda B sin número · recepción «Pedidos hermanos»
  · `capa_estructura_sass/02-plan-construccion-tandas.md` §4 «Tanda B»).
- `GET account/payments/:id/invoice`, `EmisorDte` y emitir una factura electrónica (Spec §1.6 RF-22 → tanda B, ídem).
- Pantallas de la consola (Spec §1.9 RF-41 → tanda C sin número · recepción «Pedidos hermanos»), métodos del SDK
  (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` (§8).
- Borrar un plan (con o sin suscripciones), borrar un cobro, borrar un operador o un aviso.
- Avisos por cambiar de plan, extender la prueba o registrar un pago (RF-30 no tiene esos eventos en la tabla).
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts`, los tests existentes y los de bloques ya cerrados (incluidos
  `casos-*.ts` de la matriz), dependencias nuevas o refactor de otras funciones de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/consola.ts` | crear | las 6 acciones sobre una empresa: valida `motivo`, comprueba la empresa, aplica, escribe las dos bitácoras y emite los avisos |
| `capabase_core/src/plataforma/bitacora.ts` | crear | única puerta a `bitacora_plataforma` (anotar, listar) y anotación en la bitácora de la empresa por `paraEmpresa` |
| `capabase_core/src/plataforma/cobros.ts` | crear | única puerta a `cobros`: registrar pago manual, listar de todas las empresas, anular, guardar factura |
| `capabase_core/src/plataforma/planes.ts` | modificar | (lo crea RF-10) listar todos, crear y editar planes con su validación |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | (lo crea RF-11) funciones que la consola usa para suspender, reactivar, cambiar plan y extender la prueba |
| `capabase_core/src/plataforma/operadores.ts` | modificar | (lo crea RF-14, bloque 6) listar sin datos sensibles, invitar con token `alta_operador`, desactivar |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25) listar los avisos de todas las empresas sin `cuerpo` ni `clave`; reintentar uno |
| `capabase_core/src/api/handler.ts` | modificar | las 18 rutas en la zona de sesión de operador |
| `capabase_core/src/api/rutas.ts` | modificar | las 18 entradas con la marca de sesión de operador de RF-14 |
| `capabase_core/src/types.ts` | modificar | `Cobro`, `EntradaBitacoraPlataforma` y la vista pública de `Operador` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado, si el handler necesita llegar a un módulo nuevo; sin lógica de consola |
| `capabase_core/test/consola-acciones.test.ts` | crear | pruebas de C1…C13 |
| `capabase_core/test/consola-catalogo.test.ts` | crear | pruebas de C14…C25 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-16). Datos inventados comunes: `Capabase` con `MemoryStore`, `secret: "s"`, pack de prueba con
`branding.productName: "Producto Prueba"`, `CAPABASE_APP_URL` = `https://app.prueba.test` (`vi.stubEnv`), reloj fijo
con `vi.setSystemTime` en T = `2026-12-01T12:00:00.000Z` (cada caso que mide un orden avanza el reloj 1 s entre
llamadas) y el adaptador de correo reemplazado por un doble que registra sus llamadas (la inyección de las pruebas de
RF-25/RF-26). Empresas por `POST auth/register`: A «Empresa Prueba A» (admin `admin-a@prueba.test`) con
`editor-a@prueba.test` (rol `editor`) insertado en `users`; B «Empresa Prueba B» (admin `admin-b@prueba.test`).
«Olga» (`olga@prueba.test`, nombre «Olga Operadora») y «Pablo» (`pablo@prueba.test`, «Pablo Operador») son operadores
activos con sesión por el flujo de RF-14 (alta, `POST plataforma/auth/login` y `POST plataforma/auth/totp`);
«con Olga» = con su cookie de operador. «La suscripción de A» = el único registro de
`app.store.paraEmpresa(<id de A>).collection("suscripciones").find()`; «cobros de A» y «avisos de A», ídem con
`cobros` y `avisos`; «bitácora de plataforma» = `app.store.collection("bitacora_plataforma").find()`; «bitácora de A» =
`org_audit` de A por `paraEmpresa`. M = `{ motivo: "Motivo de prueba" }`. D = 86 400 000 ms. Las llamadas van por
`createHandlers(app)` con `Request` estándar.

- **C1** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba busca cada uno de los 18 pares método +
  patrón de §3 SÍ (primera línea) · Entonces cada par aparece exactamente una vez, ninguno con `sesion: false`, y no hay
  entrada con `metodo: "DELETE"` y `patron: "plataforma/plans/:id"`
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C1 · las 18 rutas de la consola están en RUTAS»
- **C2** · Dado A, B, Olga y Pablo, con Pablo desactivado directo en `operadores` (`activo: false`) después de tener
  sesión · Cuando cada una de las 18 rutas se llama con un cuerpo válido (ids reales de A, de su cobro, de un aviso y de
  Olga) sin cookie, con la cookie de sesión de `admin-a@prueba.test` y con la cookie de Pablo · Entonces las 54 llamadas
  responden 401, y `planes`, la suscripción de A, cobros de A, avisos de A, `tokens`, `operadores` y la bitácora de
  plataforma quedan iguales (`toEqual`) a antes
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C2 · sin sesión de operador activa, 401 sin efectos»
- **C3** · Dado la suscripción de A en `prueba` · Cuando `POST plataforma/orgs/<id de A>/suspend` con Olga y M ·
  Entonces responde 200; la suscripción de A tiene `estado: "suspendida"` y `suspendidaPor: "operador"`; `GET account`
  con la sesión de `admin-a@prueba.test` trae `estado: "suspendida"` y `motivoSuspension: "operador"`; la bitácora de
  plataforma tiene una sola fila nueva, con `operadorId` = id de Olga, `accion: "suspend"`, `orgId` = id de A y
  `motivo: "Motivo de prueba"`; la bitácora de A tiene una sola fila nueva cuyo `detail` contiene «Motivo de prueba» y
  cuyo `by` contiene «Olga Operadora»; y la suscripción de B queda igual a antes
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C3 · suspender con motivo deja las dos bitácoras»
- **C4** · Dado el estado tras C3 · Cuando se leen los avisos de A y de B · Entonces avisos de A tiene al menos un
  registro con `evento: "cuenta_suspendida"` y `uid` = id de `admin-a@prueba.test`, con `asunto` «Tu cuenta quedó
  suspendida» y `cuerpo` que empieza con «La cuenta de Empresa Prueba A en Producto Prueba quedó suspendida (» y
  contiene `https://app.prueba.test/configuracion/plan`; ningún registro `cuenta_suspendida` tiene el `uid` de
  `editor-a@prueba.test`; y avisos de B no tiene ninguno
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C4 · suspender avisa a los admins de la empresa»
- **C5** · Dado A suspendida como en C3 · Cuando `POST plataforma/orgs/<id de A>/reactivate` con Olga y M · Entonces
  responde 200; la suscripción de A tiene `estado: "activa"` y no tiene la clave `suspendidaPor` (o vale `undefined`);
  `GET account` de `admin-a@prueba.test` trae `estado: "activa"` sin `motivoSuspension`; la bitácora de plataforma suma
  una fila con `accion: "reactivate"` y `orgId` = id de A; la bitácora de A suma una fila con «Motivo de prueba» en
  `detail`; y avisos de A tiene un registro `cuenta_reactivada` de `admin-a@prueba.test` con `cuerpo` «La cuenta de
  Empresa Prueba A en Producto Prueba está activa otra vez.»
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C5 · reactivar deja la cuenta activa y avisa»
- **C6** · Dado A suspendida (C3) y, aparte, B en `prueba` · Cuando con Olga y M se llama `suspend` sobre A y
  `reactivate` sobre B · Entonces ambas responden 409, y las suscripciones de A y B, la bitácora de plataforma, las
  bitácoras de A y B y los avisos de A y B quedan iguales a antes
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C6 · suspender dos veces o reactivar sin suspender da 409»
- **C7** · Dado la suscripción de A en `prueba` con `planId: "profesional"` y un plan oculto `a_medida` (límites 500 y
  20) insertado en `planes` · Cuando con Olga se llama `change-plan` sobre A con `{ planId: "empresa", motivo }`, luego
  con `{ planId: "a_medida", motivo }` y luego con `{ planId: "no_existe", motivo }` · Entonces las dos primeras
  responden 200 y, tras cada una, `GET account` de `admin-a@prueba.test` trae `plan.id` igual al pedido y `limites`
  `{ trabajosMes: 1000, miembros: 50 }` y `{ trabajosMes: 500, miembros: 20 }`, con `estado: "prueba"` y `pruebaHasta`
  de la suscripción igual al de partida; la tercera responde 400 y la suscripción sigue con `planId: "a_medida"`; la
  bitácora de plataforma suma exactamente 2 filas con `accion: "change-plan"`
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C7 · cambiar el plan de una empresa»
- **C8** · Dado A registrada a la hora T (prueba hasta T + 14·D) · Cuando con Olga se llama `extend-trial` sobre A con
  `{ dias: 7, motivo }` · Entonces responde 200, `new Date(pruebaHasta).getTime()` y `new Date(periodoFin).getTime()`
  de la suscripción de A valen T + 21·D, y `GET account` de `admin-a@prueba.test` trae `pruebaDiasRestantes: 21`; y con
  `dias` = `0`, `-1`, `2.5` y `"7"` (texto) responde 400 cada vez, y con la suscripción de A cambiada directo a
  `estado: "activa"` y `{ dias: 7, motivo }` responde 409, sin cambiar `pruebaHasta` en ninguno de esos casos
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C8 · extender la prueba»
- **C9** · Dado A en `prueba` sin cobros · Cuando con Olga `POST plataforma/orgs/<id de A>/payments` con
  `{ monto: "45000", fecha: "2026-11-30", medio: "transferencia", periodo: "2026-12", motivo: "Motivo de prueba" }` ·
  Entonces responde 201; cobros de A tiene exactamente un registro con `orgId` = id de A, `monto` estrictamente igual
  (`===`) a `"45000"`, `moneda: "CLP"`, `estado: "pagado"`, `proveedor: "manual"`, `fecha: "2026-11-30"`,
  `periodo: "2026-12"`, `medio: "transferencia"` y `registradoPor` = id de Olga; la suscripción de A queda igual a antes
  (`estado: "prueba"`); y la bitácora de plataforma y la de A suman una fila cada una (`accion: "payments"` en la de
  plataforma)
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C9 · registrar un pago manual»
- **C10** · Dado A sin cobros · Cuando con Olga se llama `payments` sobre A con el cuerpo de C9 cambiando en cada caso
  un campo: `monto` = `45000` (número), `"45000.5"`, `"045000"`, `"45.000"` y `""`; `medio` = `""`; `fecha` =
  `"30-11-2026"`; `periodo` = `"2026-13"` · Entonces cada llamada responde 400, cobros de A sigue vacía y la bitácora de
  plataforma no suma filas
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C10 · un pago con datos inválidos no se registra»
- **C11** · Dado A en `prueba`, sin cobros, y un cobro `manual` de A insertado directo · Cuando con Olga se llaman las 6
  acciones sobre A (con sus cuerpos válidos de C3, C5, C7, C8, C9 y `{}` para `sync`) y
  `PATCH plataforma/payments/<id del cobro>` con `{ estado: "anulado" }`, cada una tres veces: sin `motivo`, con
  `motivo: ""` y con `motivo: "   "` · Entonces las 21 llamadas responden 400, y la suscripción de A, cobros de A, la
  bitácora de plataforma, la bitácora de A y avisos de A quedan iguales a antes
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C11 · sin motivo no hay acción (RN-04)»
- **C12** · Dado A, B y ninguna empresa con id `org_inexistente` · Cuando con Olga se llama cada una de las 6 acciones
  con `:id` = `org_inexistente` y un cuerpo válido con M · Entonces cada una responde 404 con cuerpo
  `{"error":"La organización no existe"}` y la bitácora de plataforma no suma filas
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C12 · empresa inexistente da 404»
- **C13** · Dado A en `prueba` · Cuando con Olga `POST plataforma/orgs/<id de A>/sync` con M · Entonces responde 200, la
  suscripción de A y cobros de A quedan iguales a antes, la bitácora de plataforma suma una fila con `accion: "sync"` y
  `orgId` = id de A, y la bitácora de A suma una fila con «Motivo de prueba» en `detail`
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C13 · sincronizar con cobro manual no cambia nada y queda en bitácora»
- **C14** · Dado los tres planes de la semilla de RF-10 · Cuando con Olga `POST plataforma/plans` con `{ id: "a_medida",
  nombre: "A medida", descripcion: "", precioMensual: "90000", limites: { trabajosMes: 500, miembros: 20 },
  visible: false, orden: 4 }`, luego `GET plataforma/plans` con Olga y `GET plans` sin sesión · Entonces el POST responde
  201 y `planes` tiene ese registro con `precioMensual` `===` `"90000"`; `GET plataforma/plans` trae `items` con ids
  `["inicial", "profesional", "empresa", "a_medida"]` en ese orden; `GET plans` no trae `a_medida`; y un segundo POST
  con `id: "inicial"` responde 409 y deja `inicial` igual a antes
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C14 · crear un plan y verlo en la consola»
- **C15** · Dado los planes de la semilla · Cuando con Olga `POST plataforma/plans` con el cuerpo de C14 cambiando en
  cada caso: `precioMensual` = `"90.000"`, `"90000.00"` y `90000` (número); `limites.trabajosMes` = `0` y `1.5`;
  `nombre` = `""`; `id` = `"A Medida"` · Entonces cada llamada responde 400 y `planes` sigue con 3 registros
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C15 · un plan inválido no se crea»
- **C16** · Dado la suscripción de A con `planId: "profesional"` · Cuando con Olga `PATCH plataforma/plans/profesional`
  con `{ visible: false, precioMensual: "49000", id: "otro" }`, luego `PATCH plataforma/plans/no_existe` con
  `{ visible: false }` y luego `DELETE plataforma/plans/profesional` · Entonces el primero responde 200 y el registro
  `profesional` (id sin cambiar, ningún registro `otro`) tiene `visible: false` y `precioMensual: "49000"`; `GET plans`
  sin sesión no trae `profesional`; `GET account` de `admin-a@prueba.test` sigue con `plan.id: "profesional"`; el
  segundo responde 404; el DELETE responde 404 con `{"error":"Ruta no encontrada"}` y `planes` sigue con 3 registros
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C16 · editar y ocultar un plan, nunca borrarlo»
- **C17** · Dado el cobro de A de C9 y un cobro de B insertado directo (`monto: "30000"`, `estado: "pendiente"`,
  `proveedor: "manual"`, `periodo: "2026-11"`) · Cuando con Olga `GET plataforma/payments`, luego
  `?estado=pagado` y luego `?periodo=2026-11` · Entonces el primero trae los 2 cobros, el de A con
  `empresa: "Empresa Prueba A"` y el de B con `empresa: "Empresa Prueba B"`, y `monto` como texto; el segundo solo el de
  A; el tercero solo el de B
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C17 · cobros de todas las empresas con filtros»
- **C18** · Dado el cobro `manual` `pagado` de A de C9, un cobro de A insertado directo con `proveedor: "mercadopago"` y
  ningún cobro `cob_inexistente` · Cuando con Olga `PATCH plataforma/payments/<cobro manual>` con
  `{ estado: "anulado", motivo: "Motivo de prueba" }`, luego lo mismo otra vez, luego sobre el de `mercadopago`, luego
  `{ estado: "pagado", motivo }` sobre el manual y luego sobre `cob_inexistente` · Entonces el primero responde 200 y el
  cobro queda `estado: "anulado"` con `monto: "45000"`, la bitácora de plataforma suma una fila con `orgId` = id de A y
  `motivo: "Motivo de prueba"` y la bitácora de A suma una fila; el segundo y el tercero responden 409, el cuarto 400 y
  el quinto 404, sin cambiar los cobros ni sumar filas
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C18 · anular un cobro manual»
- **C19** · Dado el cobro de A de C9 · Cuando con Olga `PUT plataforma/payments/<id>/invoice` con un `FormData` de
  `folio: "F-100"` y `file` = bytes que empiezan con `%PDF-1.4`; luego con `file` que empieza con `PK`; luego sin
  `folio`; luego sobre `cob_inexistente` · Entonces el primero responde 200, el cobro tiene `factura.folio: "F-100"` y
  `app.storage.get(factura.archivo)` devuelve los mismos bytes enviados, y la bitácora de plataforma suma una fila con
  `orgId` = id de A; el segundo y el tercero responden 400 y el cuarto 404, sin cambiar la `factura`
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C19 · registrar folio y PDF de la factura»
- **C20** · Dado en avisos de A un registro de correo `fallido` de `admin-a@prueba.test` con `cuerpo` que contiene
  `https://app.prueba.test/acceso/verificar?t=tok_secreto_prueba` y `error: "falla de prueba"`, y en avisos de B uno de
  `canal: "app"` `enviado` · Cuando con Olga `GET plataforma/notifications` y luego `?estado=fallido` · Entonces el
  primero trae los 2 avisos, el de A con `empresa: "Empresa Prueba A"`, `estado: "fallido"`, `intentos` y
  `error: "falla de prueba"`; ningún ítem tiene la clave `cuerpo` ni `clave`; el texto de la respuesta no contiene
  `tok_secreto_prueba`; y el segundo trae solo el de A
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C20 · avisos de todas las empresas sin cuerpo ni token»
- **C21** · Dado el aviso `fallido` de A de C20 (asunto «Confirma tu correo»), el aviso `enviado` de B de C20 y ningún
  aviso `av_inexistente` · Cuando con Olga `POST plataforma/notifications/<aviso de A>/retry` con el doble de correo que
  sale bien; luego, con el aviso de A vuelto a `fallido` directo y el doble que lanza `Error("falla de prueba 2")`, el
  mismo POST; luego el POST sobre el aviso de B y sobre `av_inexistente` · Entonces el primero responde 200, el doble
  recibió una sola llamada con `para: "admin-a@prueba.test"` y `asunto: "Confirma tu correo"`, el aviso queda
  `enviado` y la bitácora de plataforma suma una fila con `orgId` = id de A; el segundo responde 200 y el aviso sigue
  `fallido` con un `error` que contiene «falla de prueba 2»; el tercero responde 409 sin llamar al doble y el cuarto 404
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C21 · reintentar un aviso fallido»
- **C22** · Dado A, el reloj en T · Cuando con Olga se llama `suspend` sobre A con M, se avanza el reloj 1 s, se llama
  `POST plataforma/plans` con el cuerpo de C14 y luego `GET plataforma/audit` · Entonces la respuesta trae `items` con
  la fila del plan primero (sin `orgId`) y la de `suspend` después, esta con `orgId` = id de A,
  `motivo: "Motivo de prueba"` y el nombre «Olga Operadora»
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C22 · bitácora de plataforma de la más reciente a la más antigua»
- **C23** · Dado Olga y Pablo · Cuando con Olga `GET plataforma/operators` · Entonces responde 200 con 2 ítems; el
  `Object.keys(item).sort()` de cada uno es exactamente `["activo", "creado", "email", "id", "nombre"]`; y el texto de la
  respuesta no contiene el `passwordHash` de Olga ni el texto `totp`
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C23 · operadores sin datos sensibles»
- **C24** · Dado Olga, Pablo y ningún token · Cuando con Olga `POST plataforma/operators` con
  `{ email: "quique@prueba.test" }`, luego con `{ email: "quique@" }` y luego con `{ email: "pablo@prueba.test" }` ·
  Entonces el primero responde 201; `tokens` tiene un solo registro, con `tipo: "alta_operador"` y
  `email: "quique@prueba.test"`; el doble de correo recibió una sola llamada, con `para: "quique@prueba.test"` y un texto
  que contiene `https://app.prueba.test/plataforma/alta?t=` seguido del token; ni el registro de `tokens` ni el cuerpo
  de la respuesta contienen ese token; el segundo responde 400 con `{"error":"Revisa el correo: no parece válido"}`; el
  tercero responde 409; y ni el segundo ni el tercero crean tokens ni llaman al doble
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C24 · invitar a un operador por enlace»
- **C25** · Dado Olga y Pablo, ambos con sesión · Cuando con Olga `DELETE plataforma/operators/<id de Pablo>`, luego
  `GET plataforma/plans` con la cookie de Pablo, luego con Olga `DELETE plataforma/operators/<id de Olga>` y
  `DELETE plataforma/operators/op_inexistente` · Entonces el primero responde 200 y el registro de Pablo sigue en
  `operadores` con `activo: false`; la llamada de Pablo responde 401; el DELETE sobre Olga responde 400 y Olga sigue
  `activo: true`; el último responde 404; y la bitácora de plataforma suma una sola fila (la de Pablo)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C25 · desactivar a otro operador, nunca a sí mismo»
- **C26** · Dado el cambio construido · Cuando se corre desde la raíz
  `grep -rlE "[\"'](cobros|bitacora_plataforma)[\"']" capabase_core/src --exclude-dir=datos` · Entonces la salida son
  exactamente dos líneas: `capabase_core/src/plataforma/bitacora.ts` y `capabase_core/src/plataforma/cobros.ts` (en
  cualquier orden; hoy la salida es vacía: lo medí con Grep sobre `capabase_core/src` sin coincidencias)
  · **Verifica:** ese comando (grep y no vitest: mide dónde se abre cada colección; la lista blanca de RF-03 sigue en
  verde por C27)
- **C27** · Dado el cambio construido · Cuando se corren desde la raíz `pnpm --filter @capabase/core test`,
  `pnpm --filter capausuario_nicho_juridico test` y
  `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/core.test.ts capabase_core/test/privacidad.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'`
  · Entonces los dos primeros salen con código 0 (incluidas la matriz y la lista blanca de RF-03 y el C14 de RF-11) y el
  tercero no imprime nada
  · **Verifica:** los tres comandos (antes, `test -d node_modules || pnpm install --frozen-lockfile`)

Camino de error y Regla D: los caminos de error son los 400, 401, 404 y 409 de C2, C6, C8, C10–C12, C15, C16, C18,
C19, C21, C24 y C25, con los mensajes de hoy donde ya existen («La organización no existe», «Revisa el correo: no
parece válido», «Ruta no encontrada»). No hay pantalla ni mutación desde una interfaz en esta RF: el feedback de
progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos (escrituras persistentes en la base):** cambia el estado y el plan de suscripciones de empresas
  reales (suspender deja a un cliente en solo lectura por RF-13), inserta cobros (registro contable: nunca se borran,
  solo se anulan), edita planes que ve la página pública de precios, desactiva operadores y guarda PDF de facturas en el
  almacenamiento. Lo irreversible son los **correos**: `suspend`, `reactivate`, el reintento y la invitación de operador
  envían correo real si `CORREO_PROVEEDOR` está configurado (en `dev`, sin él, el adaptador es `consola` y no envía, RF-26).
  Las pruebas usan `MemoryStore`, el doble de correo y datos inventados (RO-86); ninguna toca una base real.
- **Seguridad:** la consola ve datos de todas las empresas por diseño; por eso cada ruta exige la sesión de operador de
  RF-14 (C2: ni un admin de una empresa ni un operador desactivado entran), la lista de avisos no lleva el cuerpo con
  enlaces de un solo uso (C20) y la de operadores no lleva hash, secreto TOTP ni códigos de respaldo (C23). El reintento
  reenvía un enlace que puede estar vencido: el destinatario recibe el 410 de RF-09, sin riesgo.
- **Nivel esperado: alto.** Toca `capabase_core/src/api/**`, `capabase_core/src/engine/**` (si cablea) y
  `capabase_core/src/plataforma/**` (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto`). Ya es
  el máximo; nunca auto-merge.
- **Dependencia de bloques:** todo descansa en la sesión de operador de RF-14 (bloque 6), cuya spec aún no existe: si
  RF-14 marca las rutas de operador en `RUTAS` con `sesion: true`, choca con el C4 y el C5 de `01-spec-RF-03.md` (toda
  ruta `sesion: true` pide un caso de la matriz de usuarios y responde 401 «Tu sesión terminó. Vuelve a entrar.»); con
  un valor nuevo, choca con su C1 («`sesion` booleano»). Lo resuelve RF-14 o INT-1 (P1). También dependen de RF-09
  (`createToken`, `tokenLink`), RF-10, RF-11, RF-25, RF-26, RF-29 y RF-30.
- **Choque con `01-spec-RF-01.md` §3 NO línea 33:** dice que `cobros` la crea el cobro de la tanda B; RF-16 (`payments`,
  `GET plataforma/payments`) la necesita ya en la tanda A. Esta spec la crea por `paraEmpresa` y la tanda B la reutiliza.
  No bloquea.
- **Choque de RF-14 con RF-16:** RF-14 dice «un operador puede invitar y desactivar a otros» y RF-16 lista las rutas;
  esta spec toma las rutas y deja a RF-14 el alta. La spec de RF-14 no debe construirlas de nuevo.
- **S1** · La sesión de operador, su cookie, su 401 y su texto los fija RF-14; esta spec solo exige el 401 sin efectos
  (C2). Fuente: Spec RF-14.
- **S2** · Nombres de campos de `cobros` (`orgId, monto, moneda, estado, proveedor, fecha, periodo, factura { folio,
  archivo }, registradoPor`; se suma `medio`, que pide RF-16) y de `bitacora_plataforma` (`operadorId, accion, orgId?,
  motivo, detalle, fecha`): diseño §3. Formatos `AAAA-MM-DD` (fecha) y `AAAA-MM` (período): la Spec no los fija.
- **S3** · `reactivate` lleva a `activa`: texto de `cuenta_reactivada` en RF-30 («está activa otra vez»). No cambia
  `periodoInicio` ni `periodoFin` (P3).
- **S4** · `change-plan` del operador rige desde ya y acepta planes ocultos (un plan «a medida» oculto se asigna a una
  empresa): RF-16 no dice desde cuándo; RF-24 (el de la persona, «desde el próximo período») es de la tanda B (P4).
- **S5** · `{motivo}` de `cuenta_suspendida` = el motivo que escribió el operador (la empresa ya lo ve en su bitácora por
  RN-04); `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan` (`01-spec-RF-11.md` S4). Clave de idempotencia del
  aviso (RF-25): un período propio de cada acción, para que suspender dos veces en el tiempo avise dos veces (P2).
- **S6** · `extend-trial` solo vale con la cuenta en `prueba` y suma desde `pruebaHasta` (P5).
- **S7** · `motivo` obligatorio en las 6 acciones (RF-16) y en anular un cobro (diseño §8.3); la factura, el reintento y
  los planes y operadores dejan fila en la bitácora de plataforma sin exigir motivo (P6).
- **S8** · `sync` en la tanda A no cambia nada: con cobro manual no hay proveedor que consultar (RN-09, RF-18 «sin sus
  variables se usa `manual`»); la tanda B le agrega la llamada a `sincronizar`.
- **S9** · El texto del correo de invitación de operador es el que use RF-14 para el alta del primer operador (la tabla
  de RF-30 no tiene evento para operadores); C24 solo mide destinatario y enlace.

## 7. Preguntas abiertas
- P1 · ¿Cómo se marcan en `RUTAS` las rutas con sesión de operador sin romper el C1, C4 y C5 de `01-spec-RF-03.md`? ·
  **Bloquea:** no (técnico; lo fija RF-14 en el bloque 6, o INT-1) · **Se resuelve con:** `01-spec-RF-03.md` §5 y Spec
  §1.2 RF-03 (a), que pide la matriz solo para la sesión de las empresas.
- P2 · ¿Qué dice `{motivo}` en el aviso `cuenta_suspendida` cuando suspende un operador: su motivo escrito (S5) o un
  texto fijo («decisión de la plataforma»)? · **Bloquea:** no · **Se resuelve con:** Spec §1.7 tabla RF-30.
- P3 · Al reactivar una cuenta suspendida por `fin_prueba` o `impago`, ¿se abre un período nuevo o se deja el que
  tenía (S3)? · **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-16 o §1.6 RF-23.
- P4 · El cambio de plan desde la consola, ¿rige desde ya (S4) o desde el próximo período, como RF-24? · **Bloquea:** no ·
  **Se resuelve con:** Spec §1.5 RF-16.
- P5 · ¿Extender la prueba de una cuenta `suspendida` por `fin_prueba` la vuelve a `prueba`? Esta spec responde 409
  (S6) · **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-16.
- P6 · ¿RN-04 («toda acción de un operador sobre una empresa») alcanza a registrar una factura y a reintentar un aviso
  de una empresa (motivo obligatorio y fila en la bitácora de la empresa)? Esta spec no lo exige (S7) · **Bloquea:** no ·
  **Se resuelve con:** Spec §1.1 RN-04 y §1.5 RF-16.
- P7 · Con el correo en modo `consola`, ¿cómo recibe el operador invitado su enlace de alta (RF-14 lo escribe una vez en
  el log solo para el primero)? · **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-14 y §1.7 RF-26.

## 8. Fuera de la Spec
- Métodos del SDK (`capabase_core/src/client.ts`) para las 18 rutas y su entrada en `capabase_core/docs/CONTRATO-UI.md`:
  los pide el diseño §14, no la Spec; el issue acota la tanda a «API, motor y pruebas».
- Listar las invitaciones de operador pendientes y anularlas: ni RF-14 ni RF-16 las nombran.
- Borrar un plan sin suscripciones: el diseño §8.3 lo deja entrever («nunca borrar un plan con suscripciones»), pero
  RF-16 no da una ruta para borrar.
- Filtros de `GET plataforma/audit` (por empresa, operador o fecha) y paginación de las listas de la consola.
