# Spec · tarea 18 · RF-16 · Consola: acciones (tanda A, bloque 7)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-16`, reescrita con
  `· respuestas: issue.md`, primera y segunda ronda) · **Tanda:** bloque 7/8 «consola y soporte» (RF-15, RF-16, RF-17)

## 1. Objetivo
El operador de la plataforma (no un usuario de una empresa) gana por API las acciones de la consola sobre una empresa
(suspender, reactivar, cambiar plan, extender la prueba, registrar un pago manual, sincronizar), siempre con motivo y con
huella en la bitácora de plataforma y en la de la empresa (RN-04); y la administración del catálogo de planes, de los
cobros y sus facturas, de los avisos fallidos y la lectura de la bitácora de plataforma. Los cobros y la bitácora de
plataforma sobreviven a la baja de la empresa y `PRIVACIDAD.md` lo explica. Solo núcleo (motor, API, pruebas y ese
documento): las pantallas de la consola son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.5 · **RF-16** (mapa: `| RF-16 |` «Def.» 76, §1.5, 1 línea; cita §1.6). Sin ⚠.
- Spec §1.1 · **RN-04** (toda acción de un operador sobre una empresa exige motivo y queda en las dos bitácoras) · **RN-05**
  (montos CLP en texto canónico sin decimales) · **RN-07** (planes y precios son datos) · **RN-01** · **RN-09** (sin
  proveedor de pago, el cobro es manual).
- Spec §1.5 · **RF-14** (operadores, su cookie y sesión de 8 h, IP permitidas; «un operador puede invitar y desactivar a
  otros»): `01-spec-RF-14.md` §3 SÍ construye `GET/POST plataforma/operators` y `DELETE plataforma/operators/:id` en el
  bloque 6 (su S1, confirmado por la Respuesta RF-14 · P1) · RF-15 (`summary`, `orgs`, `orgs/:id`; crea
  `capabase_core/src/plataforma/consola.ts`) y RF-17 (`impersonate`; su S8 usa la función de bitácora de esta RF): mismo
  bloque 7.
- Spec §1.4 · RF-10 (`planes`, 7 campos, `GET plans`; `01-spec-RF-10.md` §3 NO deja aquí crear, editar u ocultar planes) ·
  RF-11 (estados, `suspendidaPor`, `GET account`; `01-spec-RF-11.md` §3 NO deja aquí suspender, reactivar, cambiar plan y
  extender la prueba, y no borrar en la baja `cobros` ni `bitacora_plataforma`; `suscripciones` se abre solo en
  `plataforma/suscripciones.ts`) · RF-13 (solo lectura).
- Spec §1.7 · RF-25 (`avisos`, `pendiente`/`enviado`/`fallido`; su §3 NO deja aquí ver y reintentar los `fallido` y su S15
  deja una sola función de envío que este reintento reutiliza) · RF-26 (`Correo.enviar`, `htmlCorreo`, `botonCorreo`) ·
  RF-27 · RF-29 · RF-30 (tabla: `cuenta_suspendida` y `cuenta_reactivada` a los admins; `01-spec-RF-30.md` §3 NO línea 100
  los deja a esta RF) · RF-28 (tarea `limpieza`: tanda B).
- Spec §1.2 · RF-01 (`cobros` y la bitácora de la empresa solo por `store.paraEmpresa(orgId)`; `01-spec-RF-01.md` §3 NO
  líneas 39–40 deja aquí crear `cobros` y el lector de cobros de todas las empresas, «en `datos/`») · RF-03 (`RUTAS` en
  `capabase_core/src/api/rutas.ts`; el tipo trae el campo opcional `operador`; las rutas con `operador: true` no entran a
  la matriz; lista blanca de `store.collection` fuera de `capabase_core/src/datos/`: `01-spec-RF-03.md` C1, C9 y S8).
- Spec §1.6 · RF-18 (`sincronizar`) · RF-20 (pago manual «se aplica como `pago_confirmado`») · RF-22 (`EmisorDte`): tanda B.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 líneas 98 y 101 (campos de `cobros` y `bitacora_plataforma`), §8.3 líneas 262–264 (acciones de la consola, «anular un
  cobro manual con motivo»), §16 línea 623 (nunca el cuerpo, el token ni el correo completo);
  `capa_estructura_sass/04-prompts-v0.md` líneas 262–276 (registrar pago con monto, fecha, medio y período).
- Código medido (FA-48, 05-dic-2026): nada de esta RF existe. En `capabase_core/src` no hay `plataforma/`, `avisos/`,
  `datos/` ni `api/rutas.ts`; Grep de `bitacora_plataforma`, `"cobros"` y `'cobros'` sin coincidencias. `deleteOrg`
  (`capabase.ts:1363`) borra `users`, `orgs`, `jobs`, `catalog_items`, `org_audit` y los archivos. Grep en
  `capabase_core/docs/PRIVACIDAD.md` de «tratamiento propio», «obligación legal», «6 años», «cobros» y «bitácora de
  plataforma»: 0 coincidencias. Reutilizables: «La organización no existe» (`capabase.ts:1366`), «Ruta no encontrada»
  (`handler.ts:226`), «Tu sesión terminó. Vuelve a entrar.» (`handler.ts:83`), `logOrg` y `app.storage.get/put`.
- ADR-002 · ADR-034 · RO-26 · RO-86. Skill `reglas-proyecto`: `src/engine/**` y `src/api/**` riesgo alto; prueba del
  núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill `spec-factory`; se reporta); montos sin
  `Number`. Issue #18, Notas (`issue.md:16`): «Solo backend» · módulos en `capabase_core/src/plataforma/` y `capabase.ts`
  delega · «Sin dependencias nuevas». Pedido: sin adjuntos.
- **Respuestas, primera ronda** (`issue.md:18-35`, de `smorales-ia`):
  - INT-1 · P3 (`issue.md:24`): las rutas del operador llevan la marca `operador: true` en `RUTAS` y la matriz de RF-03 no
    las cubre → C1.
  - RF-14 (`issue.md:21`): IP fuera de `CAPABASE_OPERADOR_IPS` → 404 «Ruta no encontrada» en toda ruta `plataforma/…` → C2.
  - INT-1 · P6 (`issue.md:27`): todo correo se arma con `htmlCorreo`; evento con enlace sin texto propio → botón «Abrir
    {producto}» → C21.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan enlace ni token en `avisos` y no se reintentan → C22.
  - INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` solo tienen que pasar en verde → C29.
  - INT-1 · P8 (`issue.md:29`): `capabase.ts` crece solo con cableado → §4.
  - INT-1 · P9 (`issue.md:30`): `cuenta_suspendida` y `cuenta_reactivada` no se pueden apagar → C4 y C5 no dependen de
    preferencias.
  - `issue.md:35` («se acepta el supuesto»): RF-16 P2 → S5 (C4), P3 → S3 (C5), P4 → S4 (C7), P5 → S6 (C8), P6 → S7 (C23,
    C24). RF-17 P1 (texto del 400 por motivo vacío) no traía supuesto: C11 exige un `error` no vacío, como RF-17 C13 (S9).
- **Respuestas, segunda ronda** (`issue.md:38-49`):
  - **RF-16 · P1** (`issue.md:48`, baja de la empresa): `DELETE org` no borra los `cobros` de la empresa ni las filas de
    `bitacora_plataforma` que la nombran; `GET plataforma/payments` los sigue listando con `empresa` vacío; el `detalle` de
    la bitácora de plataforma lleva ids, nunca correos ni nombres de personas de la empresa; esta RF suma
    `capabase_core/docs/PRIVACIDAD.md` a su §4 (tratamiento propio del operador por obligación legal y seguridad; cobros
    hasta 6 años; §7 dice qué queda tras la baja y por qué) y un criterio de baja → C25, C26, C27, §3 SÍ, §4. Sale de §7 la
    P1 anterior.
  - RF-14 · P1 (`issue.md:45`): las 3 rutas de `plataforma/operators` las construye RF-14; aquí solo la fila de
    `bitacora_plataforma` al invitar y al desactivar → C24.
  - RF-14 · P2 (`issue.md:46`): si el correo de alta falla, `POST plataforma/operators` responde 502, anula el token y no
    deja nada → C24 (sin fila de bitácora, S10).
  - RF-14 · P3 (`issue.md:47`): con `consola`, la respuesta trae `enlace`; del enlace se guarda solo su SHA-256 → C24 (la
    bitácora no lleva el enlace). Responde también la antigua RF-16 P7.
  - RF-26 · P1 (`issue.md:41`): `htmlCorreo(asunto, cuerpo, boton?, producto?)`; el reintento desde la consola pasa
    `pack.branding.productName`; los textos del botón viven en `botonCorreo` de `avisos/correo.ts` → C21.
  - RF-27 · P1 (`issue.md:42`): `cuenta_suspendida` y `cuenta_reactivada` tienen `apagable: false` → C4 y C5.
  - RF-05 · P1 (`issue.md:39`): confirma que RF-16 nombra `PRIVACIDAD.md` en su §4.
  - «Todas las demás preguntas abiertas de esta segunda ronda: se acepta el supuesto» (`issue.md:49`): S1–S9 siguen.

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
  `motivo`, `detalle`, `fecha`) y una en la bitácora de la empresa (la de `GET audit`), con el motivo en su detalle y el
  nombre del operador como autor (RN-04):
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
- **Cobros:** `GET plataforma/payments` entrega los cobros de todas las empresas, también los de una empresa dada de baja,
  con el nombre de su empresa (`empresa: ""` si ya no existe) y filtros `estado` y `periodo`;
  `PATCH plataforma/payments/:id { estado: "anulado", motivo }` anula un cobro `manual` (otro proveedor o ya anulado → 409;
  otro `estado` → 400; sin motivo → 400; inexistente → 404) y deja las dos filas de bitácora;
  `PUT plataforma/payments/:id/invoice` (formulario con `folio` y `file` PDF) guarda el PDF en el almacenamiento de archivos
  y `factura { folio, archivo }` en el cobro (no PDF o sin folio → 400; inexistente → 404).
- **Avisos:** `GET plataforma/notifications` entrega los avisos de todas las empresas (filtro `estado`) con el nombre de su
  empresa y **sin** `cuerpo` ni `clave` (diseño §16); `POST plataforma/notifications/:id/retry` vuelve a enviar un aviso de
  correo `fallido` por la misma función de envío de RF-25 (`htmlCorreo` con `botonCorreo` y el nombre del producto): si
  sale, queda `enviado`; si falla, sigue `fallido` con el error nuevo. Un aviso con token (`verificar_correo`,
  `recuperar_contrasena`, `invitacion`, `alta_operador`) no se reintenta: 409 sin llamar al correo (INT-1 · P7). Aviso que
  no es de correo o no está `fallido` → 409; inexistente → 404.
- **Bitácora:** `GET plataforma/audit` entrega `bitacora_plataforma` de la más reciente a la más antigua, con el nombre del
  operador. También dejan fila, sin exigir motivo (S7): crear y editar un plan, registrar una factura, reintentar un aviso
  (con `orgId`), e invitar (solo si responde 201) y desactivar un operador por las rutas de RF-14. El `detalle` de toda fila
  lleva ids (de la empresa, el cobro, el aviso, el plan o el operador), nunca el correo ni el nombre de una persona de una
  empresa ni un enlace o token (Respuestas RF-16 · P1 y RF-14 · P3).
- **Baja de la empresa:** `DELETE org` no borra los `cobros` de la empresa ni las filas de `bitacora_plataforma` con su
  `orgId`: quedan tal cual, con el `orgId` como único vínculo (Respuesta RF-16 · P1).
- `capabase_core/docs/PRIVACIDAD.md`: los cobros y la bitácora de plataforma son tratamiento propio del operador por
  obligación legal y seguridad; §4 da el plazo de los cobros (mientras dure la obligación tributaria de guardar respaldos,
  hasta 6 años); §7 dice qué queda tras la baja (cobros y bitácora de plataforma, sin correos ni nombres de personas) y por
  qué (Respuesta RF-16 · P1).
- `bitacora_plataforma` (colección de plataforma) se abre en un solo módulo, `capabase_core/src/plataforma/bitacora.ts`,
  que RF-17 también usa; `cobros` y la bitácora de la empresa solo por `paraEmpresa(orgId)` (RF-01, RF-03 b), salvo la
  lectura de cobros de todas las empresas para `GET plataforma/payments`, que vive en `capabase_core/src/datos/`
  (`01-spec-RF-03.md` S8); `suscripciones` sigue abierta solo en `plataforma/suscripciones.ts`.

**NO**
- `GET plataforma/summary`, `GET plataforma/orgs`, `GET plataforma/orgs/:id` y el módulo `plataforma/consola.ts` (→ #18
  RF-15 · Spec §1.5 · `01-spec-RF-15.md` §3 SÍ y §4, mismo bloque 7).
- `POST plataforma/orgs/:id/impersonate` y la sesión de soporte (→ #18 RF-17 · Spec §1.5 · `01-spec-RF-17.md` §3 SÍ, mismo
  bloque 7).
- Construir `GET plataforma/operators`, `POST plataforma/operators` y `DELETE plataforma/operators/:id`, su lista sin datos
  sensibles, el token `alta_operador`, su correo, su 502 y el `enlace` con `consola`; y la sesión de operador, su cookie, el
  TOTP, el límite de intentos y `CAPABASE_OPERADOR_IPS` (→ #18 RF-14 · Spec §1.5 · `01-spec-RF-14.md` §3 SÍ, bloque 6;
  Respuestas RF-14 · P1, P2 y P3). Aquí solo la fila de bitácora de invitar y desactivar (C24).
- Aplicar el pago manual como `pago_confirmado` (estado `activa`, período nuevo, aviso `pago_recibido`) y llamar a
  `ProveedorCobro.sincronizar` desde `sync` (Spec §1.6 RF-18 y RF-20 → tanda B sin número · recepción «Pedidos hermanos»).
- `GET account/payments/:id/invoice`, `EmisorDte` y emitir una factura electrónica (Spec §1.6 RF-22 → tanda B, ídem).
- Borrar cobros o filas de `bitacora_plataforma` por plazo y la tarea `limpieza` que lo haría (Spec §1.7 RF-28 → tanda B
  sin número · recepción «Pedidos hermanos»; Respuesta RF-16 · P1: «En esta tanda nada los borra»).
- Lo que sí borra la baja: `sesiones` (→ #18 RF-04 · Spec §1.3), `tokens` e invitaciones (→ #18 RF-08 y RF-09 · Spec §1.3),
  la suscripción (→ #18 RF-11 · Spec §1.4) y `avisos` (→ #18 RF-25 · Spec §1.7), cada una en su §3 SÍ (Respuesta RF-25 · P2).
- Otras partes de `PRIVACIDAD.md`: fila de `sesiones`, «Tokens de sesión» y su línea de §7 (→ #18 RF-04 · Spec §1.3), el
  párrafo de `intentos` (→ #18 RF-05 · Spec §1.3), el punto de contraseñas temporales (→ #18 RF-08 · Spec §1.3) y la fila
  de `avisos` con su línea de §7 (→ #18 RF-25 · Spec §1.7).
- Pantallas de la consola (Spec §1.9 RF-41 → tanda C sin número · recepción «Pedidos hermanos»), métodos del SDK
  (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` (ver §8).
- Borrar un plan, un cobro o un aviso por una ruta.
- Avisos por cambiar de plan, extender la prueba o registrar un pago (la tabla de RF-30 no los tiene).
- Que los correos con token no guarden su enlace ni se reintenten en la tarea horaria (→ #18 RF-08 y RF-25 · Spec §1.3 y
  §1.7; `01-spec-RF-25.md` §3 SÍ): aquí solo el 409 del reintento manual.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts`, los tests existentes o de bloques ya cerrados (incluidos
  `aislamiento.test.ts` y los `casos-*.ts`), `deleteOrg` (la conservación es no tocar esas dos colecciones), dependencias
  nuevas o refactor de otras funciones de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/acciones.ts` | crear | las 6 acciones sobre una empresa: valida `motivo`, comprueba la empresa, aplica, anota en las dos bitácoras y emite los avisos |
| `capabase_core/src/plataforma/bitacora.ts` | crear | única puerta a `bitacora_plataforma` (anotar con `detalle` de ids, listar con nombre del operador) y anotación en la bitácora de la empresa por `paraEmpresa` |
| `capabase_core/src/plataforma/cobros.ts` | crear | registrar pago manual, listar de todas las empresas (con `empresa: ""` si no existe), anular, guardar factura; `cobros` por `paraEmpresa` o por el lector de `datos/` |
| `capabase_core/src/datos/cobros-plataforma.ts` | crear | lector de `cobros` de todas las empresas, también de las dadas de baja (lista y búsqueda por id), para la consola (`01-spec-RF-03.md` S8) |
| `capabase_core/src/plataforma/planes.ts` | modificar | (lo crea RF-10) listar todos, crear y editar planes con su validación |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | (lo crea RF-11) suspender, reactivar, cambiar plan y extender la prueba |
| `capabase_core/src/plataforma/operadores.ts` | modificar | (lo crea RF-14) solo anotar en la bitácora de plataforma al invitar (201) y al desactivar |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25) listar los avisos de todas las empresas sin `cuerpo` ni `clave`; reintentar uno con la función de envío de RF-25, salvo los de token |
| `capabase_core/src/api/handler.ts` | modificar | las 15 rutas tras la sesión de operador de RF-14; formulario de la factura |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03) las 15 entradas con `operador: true` |
| `capabase_core/src/types.ts` | modificar | `Cobro` y `EntradaBitacoraPlataforma` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado (respuesta INT-1 · P8): crear o pasar los módulos nuevos; sin lógica de consola |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | tratamiento propio del operador (cobros y bitácora de plataforma); §4 plazo de los cobros; §7 qué queda tras la baja y por qué |
| `capabase_core/test/consola-acciones.test.ts` | crear | pruebas de C1…C13 |
| `capabase_core/test/consola-catalogo.test.ts` | crear | pruebas de C14…C26 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-16). Datos inventados comunes: `Capabase` con `MemoryStore`, `secret: "s"`, pack de prueba con
`branding.productName: "Producto Prueba"`, `CAPABASE_APP_URL` = `https://app.prueba.test` (`vi.stubEnv`), sin
`CAPABASE_OPERADOR_IPS` ni `CAPABASE_DIAS_PRUEBA` (salvo C2), reloj fijo con `vi.setSystemTime` en
T = `2026-12-01T12:00:00.000Z` (cada caso que mide un orden avanza el reloj 1 s entre llamadas), el adaptador de correo
reemplazado por un doble que registra sus llamadas (la inyección de las pruebas de RF-25/RF-26) y toda llamada con
`x-forwarded-for: 203.0.113.7`. Empresas por `POST auth/register`: A «Empresa Prueba A» (admin «Ana Admin»,
`admin-a@prueba.test`) con «Eva Editora» (`editor-a@prueba.test`, rol `editor`) insertada en `users`; B «Empresa Prueba B»
(admin `admin-b@prueba.test`). «Olga» (`olga@prueba.test`, nombre «Olga Operadora») y «Pablo» (`pablo@prueba.test`,
«Pablo Operador») son operadores activos con sesión por el flujo de RF-14 (alta, `POST plataforma/auth/login` y
`POST plataforma/auth/totp`) o por el ayudante de prueba que deje el bloque 6; «con Olga» = con su cookie de operador. «La
suscripción de A» = el único registro de `app.store.paraEmpresa(<id de A>).collection("suscripciones").find()`; «cobros de
A» y «avisos de A», ídem con `cobros` y `avisos`; «bitácora de plataforma» =
`app.store.collection("bitacora_plataforma").find()`; «bitácora de A» = `org_audit` de A por `paraEmpresa`.
M = `{ motivo: "Motivo de prueba" }`. D = 86 400 000 ms. M5 = «Tu sesión terminó. Vuelve a entrar.». Las llamadas van por
`createHandlers(app)` con `Request` estándar.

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
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-16 P2 → S5) y RF-27 · P1 (`cuenta_suspendida` no se apaga)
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
  · **Respuesta:** issue.md §Respuestas «Todas las demás preguntas» (RF-16 P3 → S3, P2 → S5) y RF-27 · P1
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
- **C21** · Dado A suspendida por `suspend` con Olga y M mientras el doble de correo lanza `Error("falla de prueba")` (el
  correo `cuenta_suspendida` de `admin-a@prueba.test` queda en avisos de A sin enviar) y ese registro cambiado directo a
  `estado: "fallido"`; un aviso `canal: "app"` `enviado` en avisos de B; y ningún aviso `av_inexistente` · Cuando con Olga
  `POST plataforma/notifications/<aviso de A>/retry` con el doble que sale bien; luego, con el aviso de A vuelto a
  `fallido` directo y el doble que lanza `Error("falla de prueba 2")`, el mismo POST; luego el POST sobre el aviso de B y
  sobre `av_inexistente` · Entonces el primero responde 200, el doble recibió una sola llamada con
  `para: "admin-a@prueba.test"`, `asunto: "Tu cuenta quedó suspendida"`, `texto` igual al `cuerpo` del registro y `html`
  de texto que contiene «Producto Prueba», «Abrir Producto Prueba» y `https://app.prueba.test/configuracion/plan`; el aviso
  queda `enviado` y la bitácora de plataforma suma una fila con `orgId` = id de A; el segundo responde 200 y el aviso
  sigue `fallido` con un `error` que contiene «falla de prueba 2»; el tercero responde 409 sin llamar al doble y el cuarto
  404
  · **Respuesta:** issue.md §Respuestas INT-1 · P6 (botón «Abrir {producto}») y RF-26 · P1 (el reintento desde la consola pasa el producto)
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
  `{ email: "quique@prueba.test" }` (doble de correo que sale bien), luego con `{ email: "quique@" }`, luego con
  `{ email: "rita@prueba.test" }` con el doble que lanza `Error("falla de prueba")` y luego
  `DELETE plataforma/operators/<id de Pablo>` (rutas de RF-14) · Entonces responden 201, 400, 502 y 200; la bitácora de
  plataforma tiene exactamente 2 filas, ambas con `operadorId` = id de Olga y sin `orgId`; y su `JSON.stringify` no
  contiene el enlace que recibió el doble en la primera invitación (el texto de su `texto` entre «autenticación en » y
  «. Vence»)
  · **Respuesta:** issue.md §Respuestas RF-14 · P1 (las rutas son de RF-14; aquí su fila), RF-14 · P2 (502 sin efectos), RF-14 · P3 (del enlace solo el SHA-256) y «Todas las demás preguntas» (RF-16 P6 → S7)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C24 · invitar y desactivar operadores queda en la bitácora»
- **C25** · Dado A con el cobro de C9 (que dejó una fila `payments` con `orgId` = id de A en la bitácora de plataforma), el
  cobro de B de C17 y una foto (`structuredClone`) de cobros de A y de la bitácora de plataforma · Cuando
  `DELETE org { confirmacion: "Empresa Prueba A" }` con la cookie de `admin-a@prueba.test` y luego, con Olga,
  `GET plataforma/payments` y `GET plataforma/audit` · Entonces el DELETE responde 200; cobros de A
  (`app.store.paraEmpresa(<id de A>).collection("cobros").find()`) y la bitácora de plataforma son iguales (`toEqual`) a la
  foto; `GET plataforma/payments` trae los 2 cobros, el de A con `empresa: ""` y `monto: "45000"`, y el de B con
  `empresa: "Empresa Prueba B"`; y `GET plataforma/audit` sigue trayendo la fila `payments` con `orgId` = id de A
  · **Respuesta:** issue.md §Respuestas RF-16 · P1 (segunda ronda: la baja no borra cobros ni bitácora de plataforma)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C25 · la baja de la empresa conserva sus cobros y la bitácora de plataforma»
- **C26** · Dado A en `prueba` · Cuando con Olga y M se llaman sobre A, en este orden, `change-plan` (`empresa`),
  `extend-trial` (`dias: 7`), `payments` (cuerpo de C9), `sync`, `suspend`, `reactivate`,
  `PATCH plataforma/payments/<cobro de A> { estado: "anulado", motivo }` y `PUT …/invoice` (cuerpo válido de C19) · Entonces
  la bitácora de plataforma suma 8 filas, todas con `orgId` = id de A, y el `JSON.stringify` de la bitácora de plataforma
  no contiene `admin-a@prueba.test`, `editor-a@prueba.test`, «Ana Admin» ni «Eva Editora»
  · **Respuesta:** issue.md §Respuestas RF-16 · P1 (el `detalle` lleva ids, nunca correos ni nombres de personas de la empresa)
  · **Verifica:** `capabase_core/test/consola-catalogo.test.ts` › «C26 · la bitácora de plataforma no guarda datos de personas de la empresa»
- **C27** · Dado el cambio construido · Cuando se corren desde la raíz
  `tr -s '\n ' ' ' < capabase_core/docs/PRIVACIDAD.md | grep -c "tratamiento propio"`,
  `tr -s '\n ' ' ' < capabase_core/docs/PRIVACIDAD.md | grep -c "obligación legal"`,
  `awk '/^## 4\./,/^## 5\./' capabase_core/docs/PRIVACIDAD.md | tr -s '\n ' ' ' | grep -c "6 años"`,
  `awk '/^## 7\./,/^## 8\./' capabase_core/docs/PRIVACIDAD.md | tr -s '\n ' ' ' | grep -c "cobros"` y
  `awk '/^## 7\./,/^## 8\./' capabase_core/docs/PRIVACIDAD.md | tr -s '\n ' ' ' | grep -c "bitácora de plataforma"` ·
  Entonces cada uno imprime `1` (hoy, con Grep sobre ese archivo, las cinco frases tienen 0 coincidencias)
  · **Respuesta:** issue.md §Respuestas RF-16 · P1 (`PRIVACIDAD.md` en §4 de esta RF)
  · **Verifica:** esos cinco comandos (un `.md`: no se prueba con vitest)
- **C28** · Dado el cambio construido · Cuando se corren desde la raíz `grep -rl "bitacora_plataforma" capabase_core/src` y
  `grep -nE "parseFloat|parseInt|Number\(" capabase_core/src/plataforma/cobros.ts capabase_core/src/datos/cobros-plataforma.ts`
  · Entonces el primero imprime exactamente la línea `capabase_core/src/plataforma/bitacora.ts` y el segundo no imprime
  nada (hoy, con Grep sobre `capabase_core/src`, `bitacora_plataforma` no tiene coincidencias y esos dos archivos no
  existen)
  · **Verifica:** esos dos comandos (grep y no vitest: miden dónde se abre la colección y que los montos no pasen por
  `Number`, skill `reglas-proyecto`)
- **C29** · Dado el cambio construido · Cuando se corren desde la raíz `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` (antes, `test -d node_modules || pnpm install --frozen-lockfile`) ·
  Entonces los dos salen con código 0, incluidas `aislamiento.test.ts` (RF-03: lista blanca, con `cobros` abierta fuera de
  `paraEmpresa` solo en `capabase_core/src/datos/`, y matriz sin las rutas `operador: true`), las pruebas de RF-11 y RF-14,
  `core.test.ts` y `privacidad.test.ts`
  · **Respuesta:** issue.md §Respuestas INT-1 · P5
  · **Verifica:** los dos comandos, código 0

Camino de error y Regla D: los caminos de error son los 400, 401, 404, 409 y 502 de C2, C6–C8, C10–C12, C15, C16, C18,
C19, C21, C22 y C24, con los mensajes de hoy donde ya existen («La organización no existe», «Ruta no encontrada», «Tu
sesión terminó. Vuelve a entrar.»); el texto del 502 de C24 es de RF-14. No hay pantalla ni mutación desde una interfaz en
esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos (escrituras persistentes en la base):** cambia el estado y el plan de suscripciones de empresas reales
  (suspender deja a un cliente en solo lectura por RF-13), inserta cobros (registro contable: nunca se borran por ruta,
  solo se anulan), edita planes que ve `GET plans` pública y guarda PDF de facturas en el almacenamiento. Tras la baja de
  una empresa, sus cobros y sus filas de bitácora de plataforma **quedan** en la base (C25): es lo pedido (RF-16 · P1) y
  `PRIVACIDAD.md` lo declara (C27); su borrado por plazo es de RF-28 (tanda B). Lo irreversible son los **correos**:
  `suspend`, `reactivate` y el reintento envían correo real si `CORREO_PROVEEDOR` está configurado (en `dev`, sin él, el
  adaptador es `consola` y no envía, RF-26). Las pruebas usan `MemoryStore`, el doble de correo y datos inventados
  (RO-86); ninguna toca una base real ni el orquestador.
- **Seguridad y privacidad:** la consola ve datos de todas las empresas por diseño; cada ruta exige la sesión de operador
  de RF-14 y la IP permitida (C2); la lista de avisos no lleva `cuerpo` ni `clave` (C20); un correo con token no se
  reintenta (C22); la bitácora de plataforma no guarda enlaces (C24) ni correos o nombres de personas de la empresa (C26).
  El lector de cobros de todas las empresas vive en `datos/` (lista blanca de RF-03 b) y solo lo usa la consola.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**`, `capabase_core/src/engine/**`,
  `capabase_core/src/plataforma/**` y `capabase_core/src/datos/**` (`riesgo.reglas_proyecto` de `factory.config.json`;
  skill `reglas-proyecto`). Ya es el máximo; nunca auto-merge.
- **Dependencia de bloques:** descansa en la sesión de operador y las rutas de `operators` de RF-14 (bloque 6, con su 502),
  en `createHandlers` y `RUTAS` de RF-03, `planes.ts` de RF-10, `suscripciones.ts` y `GET account` de RF-11, `avisos.ts` de
  RF-25 (con su función de envío compartida, S15 de esa spec) y `htmlCorreo`/`botonCorreo` de RF-26; C25 usa la baja con
  lo que le suman RF-04, RF-08, RF-09, RF-11 y RF-25. Si el bloque 6 queda PARCIAL, C2–C26 no se pueden preparar.
- **Bloque 7 compartido:** RF-15 crea `plataforma/consola.ts` y RF-17 `plataforma/soporte.ts`; esta RF crea
  `plataforma/acciones.ts`, `plataforma/bitacora.ts`, `plataforma/cobros.ts` y `datos/cobros-plataforma.ts`, y RF-17 usa
  `bitacora.ts` (su S8). Los tres tocan `handler.ts`, `rutas.ts` y `types.ts`. RF-15 lee los cobros de una empresa por
  `paraEmpresa`; puede reutilizar `plataforma/cobros.ts`.
- **`PRIVACIDAD.md` compartido:** lo editan RF-04, RF-05 (bloque 2), RF-25 (bloque 3), RF-08 (bloque 4) y esta RF (bloque
  7). Aquí se agregan párrafos y se toca §4 y §7 sin quitar lo que dejaron los bloques anteriores (sus criterios de grep
  siguen valiendo).
- **S1** · La sesión de operador, su cookie y su 401 (M5) los fija RF-14 (`01-spec-RF-14.md` C14, C19, C20); esta spec
  exige el 401 y el 404 por IP sin efectos (C2). Fuente: Spec RF-14 y respuesta RF-14.
- **S2** · Campos de `cobros` (`orgId, monto, moneda, estado, proveedor, fecha, periodo, factura { folio, archivo },
  registradoPor`; se suma `medio`, que pide RF-16) y de `bitacora_plataforma` (`operadorId, accion, orgId?, motivo,
  detalle, fecha`): diseño §3 líneas 98 y 101. Formatos `AAAA-MM-DD` (fecha) y `AAAA-MM` (período): la Spec no los fija.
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
- **S10** · Una invitación de operador que responde 502 no deja fila en la bitácora de plataforma: la Respuesta RF-14 · P2
  (`issue.md:46`) la deja sin token vigente ni registro en `avisos`, igual que un 400; la fila es de la invitación que
  quedó hecha (201). Fuente: `issue.md:46` y S7.
- **S11** · «`empresa` vacío» (`issue.md:48`) = la cadena `""` en el ítem de `GET plataforma/payments`, el mismo tipo que
  cuando la empresa existe (C17); `GET plataforma/audit` no agrega el nombre de la empresa, así que no cambia tras la baja.
- **S12** · `PRIVACIDAD.md`: dónde va la frase de tratamiento propio (§1 Roles o §2) y el plazo de la bitácora de
  plataforma no los fija la respuesta; C27 mide las palabras de `issue.md:48` («tratamiento propio», «obligación legal»,
  «6 años» en §4, cobros y bitácora de plataforma en §7). Hoy nada borra la bitácora de plataforma (RF-28, tanda B).

## 7. Preguntas abiertas
Ninguna. La antigua P1 (¿la baja borra cobros y bitácora de plataforma?) la respondió `smorales-ia` en `issue.md:48`
(RF-16 · P1) y está aplicada en §3 SÍ, C25, C26 y C27; la antigua P7 (enlace del operador invitado sin correo) la cerró
RF-14 · P3 (`issue.md:47`).

## 8. Fuera de la Spec
- Métodos del SDK (`capabase_core/src/client.ts`) para las 15 rutas y su entrada en `capabase_core/docs/CONTRATO-UI.md`:
  los pide el diseño §14, no la Spec; el issue acota la tanda a «API, motor y pruebas».
- Borrar un plan sin suscripciones: el diseño §8.3 lo deja entrever («nunca borrar un plan con suscripciones»), pero RF-16
  no da una ruta para borrar.
- Filtros de `GET plataforma/audit` (por empresa, operador o fecha) y paginación de las listas de la consola.
- Listar las invitaciones de operador pendientes y anularlas: ni RF-14 ni RF-16 las nombran.
- El plazo de conservación de la bitácora de plataforma: la Spec no lo da y la Respuesta RF-16 · P1 lo deja a RF-28
  (tanda B).
