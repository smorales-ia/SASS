# Spec · tarea 18 · RF-16 · Consola: acciones (tanda A, bloque 7)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-16`, reescrita con
  `· respuestas: issue.md`) · **Tanda:** bloque 7/8 «consola y soporte» (RF-15, RF-16, RF-17)

## 1. Objetivo
El operador de la plataforma (no un usuario de una empresa) gana por API las acciones de la consola sobre una empresa
(suspender, reactivar, cambiar plan, extender la prueba, registrar un pago manual, sincronizar), siempre con motivo y con
huella en la bitácora de plataforma y en la de la empresa (RN-04); y la administración del catálogo de planes, de los
cobros y sus facturas, de los avisos fallidos y la lectura de la bitácora de plataforma. Solo núcleo (motor, API y
pruebas): las pantallas de la consola son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.5 · **RF-16** (mapa: `| RF-16 |` «Def.» 76, §1.5, 1 línea; cita §1.6). Sin ⚠.
- Spec §1.1 · **RN-04** (toda acción de un operador sobre una empresa exige motivo y queda en las dos bitácoras) · **RN-05**
  (montos CLP en texto canónico sin decimales) · **RN-07** (planes y precios son datos) · **RN-01** · **RN-09** (sin
  proveedor de pago, el cobro es manual).
- Spec §1.5 · **RF-14** (operadores, su cookie y sesión de 8 h, IP permitidas; «un operador puede invitar y desactivar a
  otros»): `01-spec-RF-14.md` §3 SÍ construye `GET/POST plataforma/operators` y `DELETE plataforma/operators/:id` en el
  bloque 6 (su S1) y su §3 NO deja a esta RF la bitácora de plataforma · RF-15 (`summary`, `orgs`, `orgs/:id`; crea
  `capabase_core/src/plataforma/consola.ts`) y RF-17 (`impersonate`; su S8 usa la función de bitácora de esta RF): mismo
  bloque 7.
- Spec §1.4 · RF-10 (`planes`, 7 campos, `GET plans`; `01-spec-RF-10.md` §3 NO deja aquí crear, editar u ocultar planes) ·
  RF-11 (estados, `suspendidaPor`, `GET account`; `01-spec-RF-11.md` §3 NO deja aquí suspender, reactivar, cambiar plan y
  extender la prueba; `suscripciones` se abre solo en `plataforma/suscripciones.ts`) · RF-13 (solo lectura).
- Spec §1.7 · RF-25 (`avisos`, `pendiente`/`enviado`/`fallido`; su §3 NO deja aquí ver y reintentar los `fallido`) · RF-26
  (`Correo.enviar`, `htmlCorreo`) · RF-29 · RF-30 (tabla: `cuenta_suspendida` y `cuenta_reactivada` a los admins;
  `01-spec-RF-30.md` §3 NO línea 55 los deja a esta RF).
- Spec §1.2 · RF-01 (`cobros` y la bitácora de la empresa solo por `store.paraEmpresa(orgId)`; `01-spec-RF-01.md` línea 37
  deja aquí crear `cobros`) · RF-03 (`RUTAS` en `capabase_core/src/api/rutas.ts`; el tipo trae el campo opcional
  `operador`; las rutas con `operador: true` no entran a la matriz: `01-spec-RF-03.md` C1, C4, C5).
- Spec §1.6 · RF-18 (`sincronizar`) · RF-20 (pago manual «se aplica como `pago_confirmado`») · RF-22 (`EmisorDte`): tanda B.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 (campos de `cobros` y `bitacora_plataforma`), §8.3 (acciones de la consola, «anular un cobro manual con motivo»,
  «Reintentar un aviso fallido», «Bitácora: acciones de los operadores»), §16 (nunca el token ni el cuerpo en lo que se
  muestra); `capa_estructura_sass/04-prompts-v0.md` líneas 262–276 (registrar pago con monto, fecha, medio y período).
- Código medido (FA-48): nada de esta RF existe. En `capabase_core/src` no hay `plataforma/`, `avisos/` ni `rutas.ts`;
  Grep de `bitacora_plataforma`, `"cobros"` y `'cobros'` sin coincidencias. Reutilizables: «La organización no existe»
  (`capabase.ts:1317`), «Ruta no encontrada» (`handler.ts:226`), «Tu sesión terminó. Vuelve a entrar.» (`handler.ts:83`),
  `logOrg(orgId, by, action, detail)` y `app.storage.get/put` (`capabase.ts:98`).
- ADR-002 · ADR-034 · RO-26 · RO-86. Skill `reglas-proyecto`: `src/engine/**` y `src/api/**` riesgo alto; prueba del
  núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill `spec-factory`; se reporta); montos sin
  `Number`. Issue #18, Notas (`issue.md:16`): «Solo backend» · módulos en `capabase_core/src/plataforma/` y `capabase.ts`
  delega · «Sin dependencias nuevas». Pedido: sin adjuntos.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`), aplicadas en esta reescritura:
  - INT-1 · P3 (`issue.md:24`, responde RF-16 P1): las rutas del operador llevan su propia marca en `RUTAS`
    (`operador: true`) y la matriz de RF-03 no las cubre → C1.
  - RF-14 (`issue.md:21`): IP fuera de `CAPABASE_OPERADOR_IPS` → 404 «Ruta no encontrada» en toda ruta `plataforma/…` → C2.
    El correo `alta_operador` y el TOTP son de RF-14.
  - INT-1 · P6 (`issue.md:27`): RF-25 llama a `htmlCorreo` al enviar todo correo → C21.
  - INT-1 · P7 (`issue.md:28`): los correos con token (verificación, recuperación, invitación, alta de operador) no
    guardan enlace ni token en `avisos` y no se reintentan → C22.
  - INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` solo tienen que pasar en verde → C26.
  - INT-1 · P8 (`issue.md:29`): `capabase.ts` crece solo con cableado → §4.
  - INT-1 · P9 (`issue.md:30`): `cuenta_suspendida` y `cuenta_reactivada` no se pueden apagar (C4 y C5 no dependen de
    preferencias).
  - `issue.md:35` («se acepta el supuesto»): RF-16 P2 → S5 (C4), P3 → S3 (C5), P4 → S4 (C7), P5 → S6 (C8), P6 → S7 (C21,
    C24); RF-14 P1 → `01-spec-RF-14.md` S1: las tres rutas de `plataforma/operators` las construye RF-14 (§3 NO) y aquí
    solo se les suma la fila de bitácora (C24). RF-16 P7 (enlace del operador invitado sin correo) pasa a RF-14, dueño de
    esas rutas. RF-17 P1 (texto del 400 por motivo vacío) no traía supuesto: C11 exige un `error` no vacío, como RF-17 C13.

## 3. Alcance
**SÍ**
- Las 15 rutas de RF-16 en `RUTAS` con `operador: true`: `POST plataforma/orgs/:id/suspend` · `…/reactivate` ·
  `…/change-plan` · `…/extend-trial` · `…/payments` · `…/sync` · `GET plataforma/plans` · `POST plataforma/plans` ·
  `PATCH plataforma/plans/:id` · `GET plataforma/payments` · `PATCH plataforma/payments/:id` ·
  `PUT plataforma/payments/:id/invoice` · `GET plataforma/notifications` · `POST plataforma/notifications/:id/retry` ·
  `GET plataforma/audit`.
- Sin sesión de operador activa (sin cookie, con la sesión de un usuario de una empresa o con la de un operador
  desactivado), cada una responde 401 «Tu sesión terminó. Vuelve a entrar.» y no escribe nada; con
  `CAPABASE_OPERADOR_IPS` y una IP fuera de la lista, 404 «Ruta no encontrada» sin efectos (respuesta RF-14).
- **Acciones sobre una empresa** (las 6 de `plataforma/orgs/:id/…`), todas con `motivo` obligatorio (texto con algo más
  que espacios; si falta: 400 sin efectos) y, si la empresa no existe, 404 «La organización no existe». Cada acción que
  sale bien deja una fila en `bitacora_plataforma` (`operadorId`, `accion` = el nombre de la acción en la ruta, `orgId`,
  `motivo`, `fecha`) y una en la bitácora de la empresa (la de `GET audit`), con el motivo en su detalle y el nombre del
  operador como autor (RN-04):
  - `suspend` → suscripción `suspendida` con `suspendidaPor: "operador"` (RF-11) y aviso `cuenta_suspendida` a los admins
    con `{motivo}` = el motivo escrito (S5). Ya suspendida → 409 sin efectos.
  - `reactivate` → de `suspendida` a `activa`, sin `suspendidaPor`, con el mismo período (S3), y aviso `cuenta_reactivada` a
    los admins. No suspendida → 409 sin efectos.
  - `change-plan { planId }` → la suscripción pasa a ese plan desde ya, visible u oculto (S4); estado y fechas iguales. Plan
    inexistente → 400 sin efectos.
  - `extend-trial { dias }` (entero ≥ 1) → con la cuenta en `prueba`, `pruebaHasta` y `periodoFin` suben `dias` días.
    `dias` inválido → 400; cuenta en otro estado, también `suspendida` por `fin_prueba` → 409 (S6); ambos sin efectos.
  - `payments { monto, fecha, medio, periodo }` → un registro en `cobros` de la empresa: `monto` texto CLP canónico
    (`/^[1-9][0-9]*$/`, RN-05), `moneda: "CLP"`, `estado: "pagado"`, `proveedor: "manual"`, `fecha` (`AAAA-MM-DD`),
    `periodo` (`AAAA-MM`), `medio` (texto no vacío) y `registradoPor` = id del operador. Un campo inválido → 400 sin
    efectos. No cambia la suscripción (ver NO).
  - `sync` → 200 sin cambiar la suscripción ni los cobros (cobro manual en la tanda A: RN-09, S8) y deja las dos filas.
- **Planes:** `GET plataforma/plans` entrega todos, visibles y ocultos, por `orden` ascendente; `POST plataforma/plans` crea
  uno con los 7 campos de RF-10 (`id` en minúsculas, dígitos y `_`; repetido → 409); `PATCH plataforma/plans/:id` cambia
  `nombre`, `descripcion`, `precioMensual`, `limites`, `visible` u `orden`, nunca el `id` (inexistente → 404).
  `precioMensual` es `""` o texto CLP canónico; `limites` enteros ≥ 1; `nombre` no vacío; si no, 400 sin efectos. Ocultar =
  `visible: false`. No hay ruta para borrar un plan.
- **Cobros:** `GET plataforma/payments` entrega los cobros de todas las empresas con el nombre de su empresa y filtros
  `estado` y `periodo`; `PATCH plataforma/payments/:id { estado: "anulado", motivo }` anula un cobro `manual` (otro
  proveedor o ya anulado → 409; otro `estado` → 400; sin motivo → 400; inexistente → 404) y deja las dos filas de bitácora;
  `PUT plataforma/payments/:id/invoice` (formulario con `folio` y `file` PDF) guarda el PDF en el almacenamiento de archivos
  y `factura { folio, archivo }` en el cobro (no PDF o sin folio → 400; inexistente → 404).
- **Avisos:** `GET plataforma/notifications` entrega los avisos de todas las empresas (filtro `estado`) con el nombre de su
  empresa y **sin** `cuerpo` ni `clave` (diseño §16); `POST plataforma/notifications/:id/retry` vuelve a enviar un aviso de
  correo `fallido` por el envío de RF-25 (con `htmlCorreo`): si sale, queda `enviado`; si falla, sigue `fallido` con el
  error nuevo. Un aviso con token (`verificar_correo`, `recuperar_contrasena`, `invitacion`, `alta_operador`) no se
  reintenta: 409 sin llamar al correo (respuesta INT-1 · P7). Aviso que no es de correo o no está `fallido` → 409;
  inexistente → 404.
- **Bitácora:** `GET plataforma/audit` entrega `bitacora_plataforma` de la más reciente a la más antigua, con el nombre del
  operador. También dejan fila, sin exigir motivo (S7): crear y editar un plan, registrar una factura, reintentar un aviso
  (con `orgId`), e invitar y desactivar un operador por las rutas de RF-14.
- `bitacora_plataforma` se abre en un solo módulo, `capabase_core/src/plataforma/bitacora.ts`, que RF-17 también usa;
  `cobros` y la bitácora de la empresa solo por `paraEmpresa(orgId)` (RF-01, RF-03 b); `suscripciones` sigue abierta solo
  en `plataforma/suscripciones.ts`.

**NO**
- `GET plataforma/summary`, `GET plataforma/orgs`, `GET plataforma/orgs/:id` y el módulo `plataforma/consola.ts` (→ #18
  RF-15 · Spec §1.5 · `01-spec-RF-15.md` §3 SÍ y §4, mismo bloque 7).
- `POST plataforma/orgs/:id/impersonate` y la sesión de soporte (→ #18 RF-17 · Spec §1.5 · `01-spec-RF-17.md` §3 SÍ, mismo
  bloque 7).
- Construir `GET plataforma/operators`, `POST plataforma/operators` y `DELETE plataforma/operators/:id`, su lista sin datos
  sensibles, el token `alta_operador`, su correo y sus mensajes; y la sesión de operador, su cookie, el TOTP, el límite de
  intentos y `CAPABASE_OPERADOR_IPS` (→ #18 RF-14 · Spec §1.5 · `01-spec-RF-14.md` §3 SÍ, bloque 6). Aquí solo la fila de
  bitácora de invitar y desactivar (C24).
- Aplicar el pago manual como `pago_confirmado` (estado `activa`, período nuevo, aviso `pago_recibido`) y llamar a
  `ProveedorCobro.sincronizar` desde `sync` (Spec §1.6 RF-18 y RF-20 → tanda B sin número · recepción «Pedidos hermanos»).
- `GET account/payments/:id/invoice`, `EmisorDte` y emitir una factura electrónica (Spec §1.6 RF-22 → tanda B, ídem).
- Pantallas de la consola (Spec §1.9 RF-41 → tanda C sin número · recepción «Pedidos hermanos»), métodos del SDK
  (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` (ver §8).
- Borrar un plan, un cobro o un aviso; cambiar qué borra la baja de una empresa (ver §7 P1).
- Avisos por cambiar de plan, extender la prueba o registrar un pago (la tabla de RF-30 no los tiene).
- Que los correos con token no guarden su enlace ni se reintenten en la tarea horaria (→ #18 RF-08 y RF-25 · Spec §1.3 y
  §1.7; `01-spec-RF-08.md` §3 SÍ lo trae, y `01-spec-RF-07.md` §4 si RF-25 no): aquí solo el 409 del reintento manual.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts`, los tests existentes o de bloques ya cerrados (incluidos
  `aislamiento.test.ts` y los `casos-*.ts`), dependencias nuevas o refactor de otras funciones de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/acciones.ts` | crear | las 6 acciones sobre una empresa: valida `motivo`, comprueba la empresa, aplica, anota en las dos bitácoras y emite los avisos |
| `capabase_core/src/plataforma/bitacora.ts` | crear | única puerta a `bitacora_plataforma` (anotar, listar con nombre del operador) y anotación en la bitácora de la empresa por `paraEmpresa` |
| `capabase_core/src/plataforma/cobros.ts` | crear | registrar pago manual, listar de todas las empresas, anular, guardar factura; `cobros` solo por `paraEmpresa` |
| `capabase_core/src/plataforma/planes.ts` | modificar | (lo crea RF-10) listar todos, crear y editar planes con su validación |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | (lo crea RF-11) suspender, reactivar, cambiar plan y extender la prueba |
| `capabase_core/src/plataforma/operadores.ts` | modificar | (lo crea RF-14) solo anotar en la bitácora de plataforma al invitar y al desactivar |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25) listar los avisos de todas las empresas sin `cuerpo` ni `clave`; reintentar uno, salvo los de token |
| `capabase_core/src/api/handler.ts` | modificar | las 15 rutas tras la sesión de operador de RF-14; formulario de la factura |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03) las 15 entradas con `operador: true` |
| `capabase_core/src/types.ts` | modificar | `Cobro` y `EntradaBitacoraPlataforma` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado (respuesta INT-1 · P8): crear o pasar los módulos nuevos; sin lógica de consola |
| `capabase_core/test/consola-acciones.test.ts` | crear | pruebas de C1…C13 |
| `capabase_core/test/consola-catalogo.test.ts` | crear | pruebas de C14…C24 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-16). Datos inventados comunes: `Capabase` con `MemoryStore`, `secret: "s"`, pack de prueba con
`branding.productName: "Producto Prueba"`, `CAPABASE_APP_URL` = `https://app.prueba.test` (`vi.stubEnv`), sin
`CAPABASE_OPERADOR_IPS` ni `CAPABASE_DIAS_PRUEBA` (salvo C2), reloj fijo con `vi.setSystemTime` en
T = `2026-12-01T12:00:00.000Z` (cada caso que mide un orden avanza el reloj 1 s entre llamadas), el adaptador de correo
reemplazado por un doble que registra sus llamadas (la inyección de las pruebas de RF-25/RF-26) y toda llamada con
`x-forwarded-for: 203.0.113.7`. Empresas por `POST auth/register`: A «Empresa Prueba A» (admin `admin-a@prueba.test`) con
`editor-a@prueba.test` (rol `editor`) insertado en `users`; B «Empresa Prueba B» (admin `admin-b@prueba.test`). «Olga»
(`olga@prueba.test`, nombre «Olga Operadora») y «Pablo» (`pablo@prueba.test`, «Pablo Operador») son operadores activos con
sesión por el flujo de RF-14 (alta, `POST plataforma/auth/login` y `POST plataforma/auth/totp`) o por el ayudante de prueba
que deje el bloque 6; «con Olga» = con su cookie de operador. «La suscripción de A» = el único registro de
`app.store.paraEmpresa(<id de A>).collection("suscripciones").find()`; «cobros de A» y «avisos de A», ídem con `cobros` y
`avisos`; «bitácora de plataforma» = `app.store.collection("bitacora_plataforma").find()`; «bitácora de A» = `org_audit` de
A por `paraEmpresa`. M = `{ motivo: "Motivo de prueba" }`. D = 86 400 000 ms. M5 = «Tu sesión terminó. Vuelve a
entrar.». Las llamadas van por `createHandlers(app)` con `Request` estándar.

- **C1** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba busca cada uno de los 15 pares método +
  patrón de §3 SÍ (primera línea) · Entonces cada par aparece exactamente una vez y con `operador: true`, y no hay entrada
  con `metodo: "DELETE"` y `patron: "plataforma/plans/:id"`
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C1 · las 15 rutas de la consola están en RUTAS con la marca de operador»
- **C2** · Dado A, B, Olga y Pablo, con Pablo desactivado directo en `operadores` (`activo: false`) después de tener
  sesión · Cuando cada una de las 15 rutas se llama con un cuerpo válido (ids reales de A, de un cobro de A y de un aviso
  de A) sin cookie, con la cookie de sesión de `admin-a@prueba.test` y con la cookie de Pablo; y después, con
  `vi.stubEnv("CAPABASE_OPERADOR_IPS", "203.0.113.7")`, cada una con Olga desde `x-forwarded-for: 192.0.2.1` · Entonces
  las 45 primeras responden 401 con `{"error":"Tu sesión terminó. Vuelve a entrar."}`, las 15 últimas 404 con
  `{"error":"Ruta no encontrada"}`, y `planes`, la suscripción de A, cobros de A, avisos de A y la bitácora de plataforma
  quedan iguales (`toEqual`) a antes, y el doble de correo no recibió llamadas
  · **Respuesta:** issue.md §Respuestas RF-14 (IP fuera de `CAPABASE_OPERADOR_IPS`)
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C2 · sin sesión de operador activa o desde otra IP, sin efectos»
- **C3** · Dado la suscripción de A en `prueba` · Cuando `POST plataforma/orgs/<id de A>/suspend` con Olga y M ·
  Entonces responde 200; la suscripción de A tiene `estado: "suspendida"` y `suspendidaPor: "operador"`; `GET account` con
  la sesión de `admin-a@prueba.test` trae `estado: "suspendida"` y `motivoSuspension: "operador"`; la bitácora de
  plataforma tiene una sola fila nueva, con `operadorId` = id de Olga, `accion: "suspend"`, `orgId` = id de A y
  `motivo: "Motivo de prueba"`; la bitácora de A tiene una sola fila nueva cuyo `detail` contiene «Motivo de prueba» y cuyo
  `by` contiene «Olga Operadora»; y la suscripción de B queda igual a antes
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C3 · suspender con motivo deja las dos bitácoras»
- **C4** · Dado el estado tras C3 · Cuando se leen los avisos de A y de B · Entonces avisos de A tiene al menos un registro
  con `evento: "cuenta_suspendida"`, `canal: "correo"` y `uid` = id de `admin-a@prueba.test`, con `asunto` «Tu cuenta quedó
  suspendida» y `cuerpo` exactamente «La cuenta de Empresa Prueba A en Producto Prueba quedó suspendida (Motivo de
  prueba). Puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan en
  https://app.prueba.test/configuracion/plan.»; ningún registro `cuenta_suspendida` tiene el `uid` de
  `editor-a@prueba.test`; y avisos de B no tiene ninguno
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-16 P2 → S5)
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C4 · suspender avisa a los admins con el motivo escrito»
- **C5** · Dado A suspendida como en C3, con `periodoInicio` y `periodoFin` anotados antes de suspender · Cuando
  `POST plataforma/orgs/<id de A>/reactivate` con Olga y M, y después, con el reloj 1 s más tarde, otra vez `suspend` con
  Olga y M · Entonces `reactivate` responde 200; tras él la suscripción de A tiene `estado: "activa"`, no tiene la clave
  `suspendidaPor` (o vale `undefined`) y conserva `periodoInicio` y `periodoFin`; `GET account` de `admin-a@prueba.test`
  trae `estado: "activa"` sin `motivoSuspension`; la bitácora de plataforma suma una fila con `accion: "reactivate"` y
  `orgId` = id de A; la bitácora de A suma una fila con «Motivo de prueba» en `detail`; avisos de A tiene un registro
  `cuenta_reactivada` de `admin-a@prueba.test` con `cuerpo` «La cuenta de Empresa Prueba A en Producto Prueba está activa
  otra vez.»; y tras el segundo `suspend` (200) avisos de A tiene 2 registros de correo `cuenta_suspendida` de
  `admin-a@prueba.test`
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-16 P3 → S3, P2 → S5)
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C5 · reactivar deja la cuenta activa y avisa»
- **C6** · Dado A suspendida (C3) y, aparte, B en `prueba` · Cuando con Olga y M se llama `suspend` sobre A y `reactivate`
  sobre B · Entonces ambas responden 409, y las suscripciones de A y B, la bitácora de plataforma, las bitácoras de A y B
  y los avisos de A y B quedan iguales a antes
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C6 · suspender dos veces o reactivar sin suspender da 409»
- **C7** · Dado la suscripción de A en `prueba` con `planId: "profesional"` y un plan oculto `a_medida` (`visible: false`,
  límites 500 y 20) insertado en `planes` · Cuando con Olga se llama `change-plan` sobre A con `{ planId: "empresa",
  motivo }`, luego con `{ planId: "a_medida", motivo }` y luego con `{ planId: "no_existe", motivo }` · Entonces las dos
  primeras responden 200 y, tras cada una, `GET account` de `admin-a@prueba.test` trae `plan.id` igual al pedido y
  `limites` `{ trabajosMes: 1000, miembros: 50 }` y `{ trabajosMes: 500, miembros: 20 }`, con `estado: "prueba"` y
  `pruebaHasta` de la suscripción igual al de partida; la tercera responde 400 y la suscripción sigue con
  `planId: "a_medida"`; la bitácora de plataforma suma exactamente 2 filas con `accion: "change-plan"`
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-16 P4 → S4)
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C7 · cambiar el plan de una empresa desde ya»
- **C8** · Dado A registrada a la hora T (prueba hasta T + 14·D) · Cuando con Olga se llama `extend-trial` sobre A con
  `{ dias: 7, motivo }` · Entonces responde 200, `new Date(pruebaHasta).getTime()` y `new Date(periodoFin).getTime()` de la
  suscripción de A valen T + 21·D y `GET account` de `admin-a@prueba.test` trae `pruebaDiasRestantes: 21`; con `dias` =
  `0`, `-1`, `2.5` y `"7"` (texto) responde 400 cada vez; y con la suscripción de A cambiada directo a
  `estado: "activa"`, y en otro caso a `estado: "suspendida"` con `suspendidaPor: "fin_prueba"`, `{ dias: 7, motivo }`
  responde 409; en ninguno de esos casos cambian `pruebaHasta` ni `estado`
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-16 P5 → S6)
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C8 · extender la prueba»
- **C9** · Dado A en `prueba` sin cobros · Cuando con Olga `POST plataforma/orgs/<id de A>/payments` con
  `{ monto: "45000", fecha: "2026-11-30", medio: "transferencia", periodo: "2026-12", motivo: "Motivo de prueba" }` ·
  Entonces responde 201; cobros de A tiene exactamente un registro con `orgId` = id de A, `monto` estrictamente igual
  (`===`) a `"45000"`, `moneda: "CLP"`, `estado: "pagado"`, `proveedor: "manual"`, `fecha: "2026-11-30"`,
  `periodo: "2026-12"`, `medio: "transferencia"` y `registradoPor` = id de Olga; la suscripción de A queda igual a antes
  (`estado: "prueba"`); y la bitácora de plataforma y la de A suman una fila cada una (`accion: "payments"` en la de
  plataforma)
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C9 · registrar un pago manual»
- **C10** · Dado A sin cobros · Cuando con Olga se llama `payments` sobre A con el cuerpo de C9 cambiando en cada caso un
  campo: `monto` = `45000` (número), `"45000.5"`, `"045000"`, `"45.000"` y `""`; `medio` = `""`; `fecha` = `"30-11-2026"`;
  `periodo` = `"2026-13"` · Entonces cada llamada responde 400, cobros de A sigue vacía y la bitácora de plataforma no suma
  filas
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C10 · un pago con datos inválidos no se registra»
- **C11** · Dado A en `prueba`, sin cobros, y un cobro `manual` `pagado` de A insertado directo · Cuando con Olga se llaman
  las 6 acciones sobre A (con sus cuerpos válidos de C3, C5, C7, C8, C9 y `{}` para `sync`) y
  `PATCH plataforma/payments/<id del cobro>` con `{ estado: "anulado" }`, cada una tres veces: sin `motivo`, con
  `motivo: ""` y con `motivo: "   "` · Entonces las 21 llamadas responden 400 con un `error` de texto no vacío, y la
  suscripción de A, cobros de A, la bitácora de plataforma, la bitácora de A y avisos de A quedan iguales a antes
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C11 · sin motivo no hay acción (RN-04)»
- **C12** · Dado A, B y ninguna empresa con id `org_inexistente` · Cuando con Olga se llama cada una de las 6 acciones con
  `:id` = `org_inexistente` y un cuerpo válido con M · Entonces cada una responde 404 con cuerpo
  `{"error":"La organización no existe"}` y la bitácora de plataforma no suma filas
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C12 · empresa inexistente da 404»
- **C13** · Dado A en `prueba` · Cuando con Olga `POST plataforma/orgs/<id de A>/sync` con M · Entonces responde 200, la
  suscripción de A y cobros de A quedan iguales a antes, la bitácora de plataforma suma una fila con `accion: "sync"` y
  `orgId` = id de A, y la bitácora de A suma una fila con «Motivo de prueba» en `detail`
  · **Verifica:** `capabase_core/test/consola-acciones.test.ts` › «C13 · sincronizar con cobro manual no cambia nada y queda en bitácora»
- **C14** · Dado los tres planes de la semilla de RF-10 · Cuando con Olga `POST plataforma/plans` con `{ id: "a_medida",
  nombre: "A medida", descripcion: "", precioMensual: "90000", limites: { trabajosMes: 500, miembros: 20 }, visible: false,
  orden: 4 }`, luego `GET plataforma/plans` con Olga y `GET plans` sin sesión · Entonces el POST responde 201 y `planes`
  tiene ese registro con `precioMensual` `===` `"90000"`; `GET plataforma/plans` trae `items` con ids `["inicial",
  "profesional", "empresa", "a_medida"]` en ese orden; `GET plans` no trae `a_medida`; la bitácora de plataforma suma una
  fila sin `orgId`; y un segundo POST con `id: "inicial"` responde 409 y deja `inicial` igual a antes
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C14 · crear un plan y verlo en la consola»
- **C15** · Dado los planes de la semilla · Cuando con Olga `POST plataforma/plans` con el cuerpo de C14 cambiando en cada
  caso: `precioMensual` = `"90.000"`, `"90000.00"` y `90000` (número); `limites.trabajosMes` = `0` y `1.5`; `nombre` = `""`;
  `id` = `"A Medida"` · Entonces cada llamada responde 400 y `planes` sigue con 3 registros
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C15 · un plan inválido no se crea»
- **C16** · Dado la suscripción de A con `planId: "profesional"` · Cuando con Olga `PATCH plataforma/plans/profesional` con
  `{ visible: false, precioMensual: "49000", id: "otro" }`, luego `PATCH plataforma/plans/no_existe` con
  `{ visible: false }` y luego `DELETE plataforma/plans/profesional` · Entonces el primero responde 200 y el registro
  `profesional` (id sin cambiar, ningún registro `otro`) tiene `visible: false` y `precioMensual: "49000"`; `GET plans` sin
  sesión no trae `profesional`; `GET account` de `admin-a@prueba.test` sigue con `plan.id: "profesional"`; el segundo
  responde 404; el DELETE responde 404 con `{"error":"Ruta no encontrada"}` y `planes` sigue con 3 registros
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C16 · editar y ocultar un plan, nunca borrarlo»
- **C17** · Dado el cobro de A de C9 y un cobro de B insertado directo (`monto: "30000"`, `estado: "pendiente"`,
  `proveedor: "manual"`, `periodo: "2026-11"`) · Cuando con Olga `GET plataforma/payments`, luego `?estado=pagado` y luego
  `?periodo=2026-11` · Entonces el primero trae los 2 cobros, el de A con `empresa: "Empresa Prueba A"` y el de B con
  `empresa: "Empresa Prueba B"`, y `monto` como texto; el segundo solo el de A; el tercero solo el de B
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C17 · cobros de todas las empresas con filtros»
- **C18** · Dado el cobro `manual` `pagado` de A de C9, un cobro de A insertado directo con `proveedor: "mercadopago"` y
  ningún cobro `cob_inexistente` · Cuando con Olga `PATCH plataforma/payments/<cobro manual>` con
  `{ estado: "anulado", motivo: "Motivo de prueba" }`, luego lo mismo otra vez, luego sobre el de `mercadopago`, luego
  `{ estado: "pagado", motivo }` sobre el manual y luego sobre `cob_inexistente` · Entonces el primero responde 200 y el
  cobro queda `estado: "anulado"` con `monto: "45000"`, la bitácora de plataforma suma una fila con `orgId` = id de A y
  `motivo: "Motivo de prueba"` y la bitácora de A suma una fila; el segundo y el tercero responden 409, el cuarto 400 y el
  quinto 404, sin cambiar los cobros ni sumar filas
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C18 · anular un cobro manual»
- **C19** · Dado el cobro de A de C9 · Cuando con Olga `PUT plataforma/payments/<id>/invoice` con un `FormData` de
  `folio: "F-100"` y `file` = bytes que empiezan con `%PDF-1.4`; luego con `file` que empieza con `PK`; luego sin `folio`;
  luego sobre `cob_inexistente` · Entonces el primero responde 200, el cobro tiene `factura.folio: "F-100"` y
  `app.storage.get(factura.archivo)` devuelve los mismos bytes enviados, y la bitácora de plataforma suma una fila con
  `orgId` = id de A; el segundo y el tercero responden 400 y el cuarto 404, sin cambiar la `factura`
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C19 · registrar folio y PDF de la factura»
- **C20** · Dado en avisos de A un registro de correo `cuenta_suspendida` `fallido` de `admin-a@prueba.test` con
  `cuerpo: "Cuerpo de prueba único"` y `error: "falla de prueba"`, y en avisos de B uno de `canal: "app"` `enviado` ·
  Cuando con Olga `GET plataforma/notifications` y luego `?estado=fallido` · Entonces el primero trae los 2 avisos, el de A
  con `empresa: "Empresa Prueba A"`, `estado: "fallido"`, `intentos` y `error: "falla de prueba"`; ningún ítem tiene la
  clave `cuerpo` ni `clave`; el texto de la respuesta no contiene «Cuerpo de prueba único»; y el segundo trae solo el de A
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C20 · avisos de todas las empresas sin cuerpo»
- **C21** · Dado el aviso `fallido` de A de C20 (asunto «Tu cuenta quedó suspendida»), el aviso `enviado` de B de C20 y
  ningún aviso `av_inexistente` · Cuando con Olga `POST plataforma/notifications/<aviso de A>/retry` con el doble de correo
  que sale bien; luego, con el aviso de A vuelto a `fallido` directo y el doble que lanza `Error("falla de prueba 2")`, el
  mismo POST; luego el POST sobre el aviso de B y sobre `av_inexistente` · Entonces el primero responde 200, el doble
  recibió una sola llamada con `para: "admin-a@prueba.test"`, `asunto: "Tu cuenta quedó suspendida"`, `texto` que contiene
  «Cuerpo de prueba único» y `html` de texto que contiene «Producto Prueba», el aviso queda `enviado` y la bitácora de
  plataforma suma una fila con `orgId` = id de A; el segundo responde 200 y el aviso sigue `fallido` con un `error` que
  contiene «falla de prueba 2»; el tercero responde 409 sin llamar al doble y el cuarto 404
  · **Respuesta:** issue.md §Respuestas INT-1 · P6 (`htmlCorreo` en todo envío)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C21 · reintentar un aviso fallido»
- **C22** · Dado en avisos de A tres registros de correo `fallido` de `admin-a@prueba.test`, con `evento`
  `verificar_correo`, `recuperar_contrasena` e `invitacion` (sin enlace en `cuerpo`) · Cuando con Olga
  `POST plataforma/notifications/<id>/retry` sobre cada uno, con el doble de correo que sale bien · Entonces las tres
  responden 409, el doble no recibió llamadas, los tres siguen `fallido` y la bitácora de plataforma no suma filas
  · **Respuesta:** issue.md §Respuestas INT-1 · P7 (los correos con token no se reintentan)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C22 · un correo con token no se reintenta»
- **C23** · Dado A, el reloj en T · Cuando con Olga se llama `suspend` sobre A con M, se avanza el reloj 1 s, se llama
  `POST plataforma/plans` con el cuerpo de C14 y luego `GET plataforma/audit` · Entonces la respuesta trae `items` con la
  fila del plan primero (sin `orgId`) y la de `suspend` después, esta con `orgId` = id de A, `motivo: "Motivo de prueba"`
  y el nombre «Olga Operadora»
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C23 · bitácora de plataforma de la más reciente a la más antigua»
- **C24** · Dado Olga y Pablo y la bitácora de plataforma vacía · Cuando con Olga `POST plataforma/operators` con
  `{ email: "quique@prueba.test" }`, luego con `{ email: "quique@" }` y luego `DELETE plataforma/operators/<id de Pablo>`
  (rutas de RF-14) · Entonces responden 201, 400 y 200, y la bitácora de plataforma tiene exactamente 2 filas, ambas con
  `operadorId` = id de Olga y sin `orgId`
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-16 P6 → S7; RF-14 P1 → `01-spec-RF-14.md` S1)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C24 · invitar y desactivar operadores queda en la bitácora»
- **C25** · Dado el cambio construido · Cuando se corren desde la raíz `grep -rl "bitacora_plataforma" capabase_core/src` y
  `grep -nE "parseFloat|parseInt|Number\(" capabase_core/src/plataforma/cobros.ts` · Entonces el primero imprime
  exactamente la línea `capabase_core/src/plataforma/bitacora.ts` y el segundo no imprime nada (hoy, con Grep sobre
  `capabase_core/src`, `bitacora_plataforma` no tiene coincidencias y `cobros.ts` no existe)
  · **Verifica:** esos dos comandos (grep y no vitest: miden dónde se abre la colección y que los montos no pasen por
  `Number`, skill `reglas-proyecto`)
- **C26** · Dado el cambio construido · Cuando se corren desde la raíz `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` (antes, `test -d node_modules || pnpm install --frozen-lockfile`) ·
  Entonces los dos salen con código 0, incluidas `aislamiento.test.ts` (RF-03: lista blanca de `cobros` y matriz sin las
  rutas `operador: true`), las pruebas de RF-11 y RF-14, `core.test.ts` y `privacidad.test.ts`
  · **Respuesta:** issue.md §Respuestas INT-1 · P5
  · **Verifica:** los dos comandos, código 0

Camino de error y Regla D: los caminos de error son los 400, 401, 404 y 409 de C2, C6–C8, C10–C12, C15, C16, C18, C19,
C21 y C22, con los mensajes de hoy donde ya existen («La organización no existe», «Ruta no encontrada», «Tu sesión
terminó. Vuelve a entrar.»). No hay pantalla ni mutación desde una interfaz en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos (escrituras persistentes en la base):** cambia el estado y el plan de suscripciones de empresas reales
  (suspender deja a un cliente en solo lectura por RF-13), inserta cobros (registro contable: nunca se borran, solo se
  anulan), edita planes que ve `GET plans` pública y guarda PDF de facturas en el almacenamiento. Lo irreversible son los
  **correos**: `suspend`, `reactivate` y el reintento envían correo real si `CORREO_PROVEEDOR` está configurado (en `dev`,
  sin él, el adaptador es `consola` y no envía, RF-26). Las pruebas usan `MemoryStore`, el doble de correo y datos
  inventados (RO-86); ninguna toca una base real ni el orquestador.
- **Seguridad:** la consola ve datos de todas las empresas por diseño; cada ruta exige la sesión de operador de RF-14 y la
  IP permitida (C2); la lista de avisos no lleva `cuerpo` ni `clave` (C20) y un correo con token no se reintenta (C22).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**`, `capabase_core/src/engine/**` y
  `capabase_core/src/plataforma/**` (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto`). Ya es el
  máximo; nunca auto-merge.
- **Dependencia de bloques:** descansa en la sesión de operador y las rutas de `operators` de RF-14 (bloque 6), en
  `createHandlers` y `RUTAS` de RF-03, `planes.ts` de RF-10, `suscripciones.ts` y `GET account` de RF-11, `avisos.ts` de
  RF-25 (con los correos con token sin enlace, INT-1 · P7) y `htmlCorreo` de RF-26. Si el bloque 6 queda PARCIAL, C2–C24 no
  se pueden preparar.
- **Bloque 7 compartido:** RF-15 crea `plataforma/consola.ts` y RF-17 `plataforma/soporte.ts`; esta RF crea
  `plataforma/acciones.ts` y `plataforma/bitacora.ts`, y RF-17 usa esta última (su S8). Los tres tocan `handler.ts`,
  `rutas.ts` y `types.ts`.
- **S1** · La sesión de operador, su cookie y su 401 (M5) los fija RF-14 (`01-spec-RF-14.md` C14, C19, C20); esta spec
  exige el 401 y el 404 por IP sin efectos (C2). Fuente: Spec RF-14 y respuesta RF-14.
- **S2** · Campos de `cobros` (`orgId, monto, moneda, estado, proveedor, fecha, periodo, factura { folio, archivo },
  registradoPor`; se suma `medio`, que pide RF-16) y de `bitacora_plataforma` (`operadorId, accion, orgId?, motivo,
  detalle, fecha`): diseño §3. Formatos `AAAA-MM-DD` (fecha) y `AAAA-MM` (período): la Spec no los fija.
- **S3** · `reactivate` lleva a `activa` (texto de `cuenta_reactivada` en RF-30) y no cambia `periodoInicio` ni
  `periodoFin`. Aceptado en `issue.md:35`.
- **S4** · `change-plan` del operador rige desde ya y acepta planes ocultos; RF-24 (el de la persona, «desde el próximo
  período») es de la tanda B. Aceptado en `issue.md:35`.
- **S5** · `{motivo}` de `cuenta_suspendida` = el motivo que escribió el operador; `{enlace}` = `CAPABASE_APP_URL` +
  `/configuracion/plan` (`01-spec-RF-11.md` S4). La clave de idempotencia del aviso (RF-25) lleva un período propio de cada
  acción, para que suspender dos veces en el tiempo avise dos veces (C5). Aceptado en `issue.md:35`.
- **S6** · `extend-trial` solo vale con la cuenta en `prueba` y suma desde `pruebaHasta`; una `suspendida` por
  `fin_prueba` responde 409. Aceptado en `issue.md:35`.
- **S7** · `motivo` obligatorio en las 6 acciones (RF-16) y en anular un cobro (diseño §8.3); crear o editar un plan, la
  factura, el reintento y las rutas de operadores dejan fila en la bitácora de plataforma sin exigir motivo, y no escriben
  en la bitácora de la empresa. Aceptado en `issue.md:35`.
- **S8** · `sync` en la tanda A no cambia nada: con cobro manual no hay proveedor que consultar (RN-09; RF-18 «sin sus
  variables se usa `manual`»); la tanda B le agrega `sincronizar`.
- **S9** · El texto del 400 por motivo vacío no está en la Spec: C11 exige un `error` no vacío, igual que `01-spec-RF-17.md`
  C13 (RF-17 P1, aceptada sin supuesto en `issue.md:35`); conviene que acciones y soporte usen el mismo texto.

## 7. Preguntas abiertas
- P1 · Dar de baja una empresa (`DELETE org`): ¿borra también sus `cobros` (registro contable) y sus filas de
  `bitacora_plataforma`? La respuesta RF-25 · P2 (`issue.md:34`) nombra avisos, sesiones, tokens, suscripción e
  invitaciones, no cobros; esta RF no cambia la baja · **Bloquea:** no · **Se resuelve con:** Spec §1.6 (RF-22) y la
  regla de privacidad de la baja.

## 8. Fuera de la Spec
- Métodos del SDK (`capabase_core/src/client.ts`) para las 15 rutas y su entrada en `capabase_core/docs/CONTRATO-UI.md`:
  los pide el diseño §14, no la Spec; el issue acota la tanda a «API, motor y pruebas».
- Borrar un plan sin suscripciones: el diseño §8.3 lo deja entrever («nunca borrar un plan con suscripciones»), pero RF-16
  no da una ruta para borrar.
- Filtros de `GET plataforma/audit` (por empresa, operador o fecha) y paginación de las listas de la consola.
- Listar las invitaciones de operador pendientes y anularlas: ni RF-14 ni RF-16 las nombran.
