# Spec · tarea 18 · RF-29 · Catálogo de eventos de aviso

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30) · **Reescrita con:** `issue.md` §Respuestas

## 1. Objetivo
El núcleo gana un catálogo cerrado de eventos de aviso: por cada evento de la tabla «Textos de avisos», a quién va,
por qué canales (app, correo), si la persona lo puede apagar y su texto fijo (el de RF-30), con `{producto}` tomado del
pack del nicho. `avisos.emitir` (RF-25) lo usa para saber a quién y por dónde avisar; las RF que emiten (verificación,
recuperación, invitación, soporte) solo nombran el evento. Solo API y motor, sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-29** (fila del mapa: línea 99, sin ⚠).
- Spec §1.7 · tabla «Textos de avisos (RF-30)»: los 16 renglones (17 eventos: `cuota_80` · `cuota_100` comparten uno) y
  su columna «A quién», de donde salen los destinatarios.
- Spec §1.7 · **RF-25** (un registro «por destinatario y canal (app, correo)») · **RF-27** (no se apagan los de
  seguridad: verificar correo, recuperar contraseña, contraseña cambiada, invitación; ni los de cobro) · **RF-30**.
- Spec §1.6 · **RF-18** (pago confirmado → aviso; rechazo → aviso) · **RF-20** (avisa a los operadores) · **RF-23**
  (morosidad): de aquí sale que `pago_recibido` y `operador_pago_manual` son de cobro (S3).
- Spec §1.3 · **RF-09** (de un token se guarda solo su SHA-256): los eventos con enlace de token no van por la app (S2).
- Spec §1.5 · **RF-14** (operadores separados de los usuarios) · **RF-17** (ingreso de soporte).
- Spec §1.1 · **RN-06** (textos fijos en español sobrio, sin signos de exclamación ni nombres de modelos o proveedores
  de IA) · **RN-01** (un dato de otra empresa no existe para quien no es de ella).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §10
  («Catálogo de eventos (`avisos/catalogo.ts`): por cada evento, a quién va (usuario, admins, todos), canales (app,
  correo), si se puede apagar y su texto fijo»).
- Specs hermanas del mismo bloque: `01-spec-RF-25.md` (deja a RF-29 «el contenido del catálogo (a quién va cada evento,
  sus canales)» y arma el módulo con un catálogo de esta forma); `01-spec-RF-30.md` (crea `TEXTOS_AVISOS` y
  `textoAviso(evento, vars)` en `capabase_core/src/avisos/textos.ts`, y deja a RF-29 «la forma del catálogo
  (destinatarios, canales, si se apaga) y el relleno de `{producto}` desde `pack.branding.productName`»);
  `01-spec-RF-27.md` (usa `apagable` del catálogo); `01-spec-RF-26.md` (deja a RF-29 y RF-30 «decidir a quién va»).
  Otras specs de la tanda que dejan algo aquí: `01-spec-RF-17.md` §3 NO («que `soporte_ingreso` no se pueda apagar»),
  `01-spec-RF-07.md` §3 NO (el catálogo con canales y destinatarios). `01-spec-INT-1.md` C7 une RF-29 C1, C3, C4.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`):
  - INT-1 · P9 (`issue.md:30`, responde RF-29 · P1, P2 y P3): no se pueden apagar los cuatro de seguridad de RF-27 ni
    `pago_fallido`, `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada` y `soporte_ingreso`; sí se pueden
    apagar `prueba_por_terminar`, `cuota_80`, `cuota_100` y `trabajo_listo` → C4.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan el enlace ni el token en `avisos` y no se reintentan
    (es de RF-25; aquí solo refuerza S2: esos eventos no van por la app).
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado → §4.
  - INT-1 · P4 (`issue.md:25`): los cuerpos completos de los avisos viven solo en `avisos/textos.ts` → C5 (el catálogo
    los toma de ahí, no los copia).
  - `issue.md:35` («se acepta el supuesto»): RF-29 · P4 → S4 (`trabajo_listo` por app y correo; la condición
    `notifyByEmail` es de quien lo emita) y RF-29 · P5 → S1, S2 (canales, C3).
  - RF-14 (`issue.md:21`): el correo `alta_operador` existe, pero `01-spec-RF-14.md` S12 lo deja fuera del catálogo y de
    `TEXTOS_AVISOS`: el catálogo sigue con 17 eventos (C1).
- ADR-002 (el cambio va en `capabase_core`) · ADR-034 (capa estructural propia) · RO-86 (datos inventados).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre la regla de tests co-ubicados de la
  skill `spec-factory`; se reporta); textos sin signos de exclamación.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Un catálogo `catalogoAvisos` en `capabase_core/src/avisos/catalogo.ts` con exactamente los 17 eventos de la tabla de
  RF-30, y por cada uno: `destinatarios`, `canales`, `apagable`, `asunto` y `cuerpo` (RF-29).
- `destinatarios` de cada evento según la columna «A quién» de la tabla de RF-30: `usuario` (una persona dada),
  `admins` (los admins de la empresa), `invitado` (un correo sin cuenta) u `operadores` (RF-29 · RF-30 · RF-14).
- `canales` de cada evento: `app` y `correo`, salvo los eventos con enlace de token (`verificar_correo`,
  `recuperar_contrasena`, `invitacion`) y el de operadores (`operador_pago_manual`), que van solo por `correo`
  (RF-25 · RF-09 · RF-14; S1, S2, aceptados en `issue.md:35`).
- `apagable` de cada evento: `false` para los cuatro de seguridad, `pago_fallido`, `prueba_terminada`,
  `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso` (respuesta INT-1 · P9), `pago_recibido` y
  `operador_pago_manual` (S3); `true` para `prueba_por_terminar`, `cuota_80`, `cuota_100`, `trabajo_listo` (respuesta
  INT-1 · P9), `bienvenida` y `bienvenida_recordatorio` (S3) (RF-27).
- `asunto` y `cuerpo` de cada evento son los de `TEXTOS_AVISOS` de RF-30, sin armar (con sus `{variables}`), tomados de
  ese módulo y no copiados (RF-29 «el texto fijo de RF-30» · respuesta INT-1 · P4).
- Ningún `asunto` ni `cuerpo` del catálogo vacío, con `!` o `¡`, ni con nombres de modelos o proveedores de IA (RN-06).
- El módulo de avisos se arma con un `producto` y lo usa como `{producto}` al armar el texto de cada registro, por encima
  de un `producto` que traiga `datos`; el motor lo arma con `pack.branding.productName` (RF-29).
- `avisos.emitir` resuelve cada clase de destinatario del catálogo: `admins` (ya en RF-25), `usuario` = `datos.uid`
  si es una persona de `datos.orgId`, `invitado` = `datos.email` (registro de correo sin `uid`); y solo crea registros
  por los `canales` del evento (RF-29 · RF-25).
- `avisos.emitir` con un evento que no está en el catálogo, o con un `datos.uid` que no es de `datos.orgId`, no crea
  registros ni llama al correo (RF-29 · RN-01).

**NO**
- Los textos literales de cada `asunto` y `cuerpo`, el reemplazo de las demás variables (`{nombre}`, `{empresa}`,
  `{enlace}`, `{dias}`…), `______` para una variable ausente y a qué pantalla lleva cada enlace (→ #18 RF-30 · Spec §1.7,
  mismo bloque 3; `01-spec-RF-30.md` §3 SÍ). Aquí solo que el catálogo use esos textos y que `{producto}` sea el del pack.
- Las preferencias por persona (`GET/PUT notifications/preferences`), rechazar que se apague un evento con
  `apagable: false` y saltar el correo de un evento apagado (→ #18 RF-27 · Spec §1.7, mismo bloque 3; `01-spec-RF-27.md`
  §3 SÍ). Aquí solo el dato `apagable` de cada evento.
- El registro, la idempotencia, el primer envío, los reintentos, no guardar el enlace ni reintentar los correos con
  token, y el canal app por HTTP (→ #18 RF-25 · Spec §1.7, mismo bloque 3; respuesta INT-1 · P7, `issue.md:28`).
- El adaptador `Correo.enviar`, `htmlCorreo` y el texto del botón de cada evento (→ #18 RF-26 · Spec §1.7, mismo
  bloque 3; respuesta INT-1 · P6, `issue.md:27`).
- El correo `alta_operador` y su texto (→ #18 RF-14 · Spec §1.5, bloque 6; `01-spec-RF-14.md` S12 lo deja fuera del
  catálogo).
- Resolver `operadores` a correos concretos: la colección `operadores` nace con RF-14 (Spec §1.5, bloque 6 de esta
  tanda) y el único evento que la usa, `operador_pago_manual`, lo emite RF-20 (Spec §1.6), que el issue #18 no lista
  en «Requisitos» (`issue.md:14`). Aquí solo su entrada en el catálogo.
- Emitir cada evento desde su flujo: `contrasena_cambiada` (→ #18 RF-30), verificación, recuperación e invitación
  (→ #18 RF-06, RF-07, RF-08 · Spec §1.3, bloque 4), `soporte_ingreso` (→ #18 RF-17 · Spec §1.5, bloque 7); bienvenida,
  prueba, cuota y cobro son de la tanda B sin número (Spec §1.6 y §1.8; recepción «Pedidos hermanos»); y la condición
  `notifyByEmail` de `trabajo_listo` (S4).
- Pantallas (campana, página de avisos, sección de preferencias): el issue pide «Solo backend» (`issue.md:16`; Spec §1.9).
- Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md`; lógica de avisos en
  `capabase.ts` (respuesta INT-1 · P8); dependencias nuevas; una segunda función `textoAviso` (ya la crea RF-30).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/catalogo.ts` | crear | `catalogoAvisos`: 17 eventos con `destinatarios`, `canales`, `apagable`, y `asunto`/`cuerpo` tomados de `TEXTOS_AVISOS` (`avisos/textos.ts`, de RF-30) |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25 en este bloque) se arma con `producto`; resuelve `usuario` e `invitado`; crea registros solo por los `canales` del evento; rechaza eventos fuera del catálogo y un `uid` de otra empresa |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: arma `app.avisos` con `this.pack.branding.productName` (respuesta INT-1 · P8) |
| `capabase_core/test/avisos-catalogo.test.ts` | crear | pruebas de C1..C11 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Datos inventados. «Catálogo» = `catalogoAvisos` de `capabase_core/src/avisos/catalogo.ts`. En C7–C10,
`avisos` = el módulo de `capabase_core/src/avisos/avisos.ts` armado en la prueba con un `MemoryStore`, el catálogo
real, `producto: "Producto Prueba"` y un doble de `Correo.enviar` (RF-26) que guarda cada llamada; la empresa
«Empresa Prueba» (`orgId` A) tiene una admin `admin1@prueba.test` y un editor `editor1@prueba.test` (uid E), y otra
empresa B tiene un editor (uid F).

- **C1** · Dado el catálogo · Cuando se leen sus claves con `Object.keys(...).sort()` · Entonces son exactamente
  `bienvenida`, `bienvenida_recordatorio`, `contrasena_cambiada`, `cuenta_reactivada`, `cuenta_suspendida`,
  `cuota_100`, `cuota_80`, `invitacion`, `operador_pago_manual`, `pago_fallido`, `pago_recibido`,
  `prueba_por_terminar`, `prueba_terminada`, `recuperar_contrasena`, `soporte_ingreso`, `trabajo_listo`,
  `verificar_correo` (17; sin `alta_operador`)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C1 · el catálogo trae los 17 eventos de RF-30»
- **C2** · Dado el catálogo · Cuando se lee `destinatarios` de cada evento · Entonces es `usuario` en `bienvenida`,
  `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada` y `trabajo_listo`; `invitado` en `invitacion`;
  `operadores` en `operador_pago_manual`; y `admins` en los otros 10
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C2 · destinatarios según la columna A quién»
- **C3** · Dado el catálogo · Cuando se lee `canales` de cada evento · Entonces es `["correo"]` en `verificar_correo`,
  `recuperar_contrasena`, `invitacion` y `operador_pago_manual`, y `["app", "correo"]` en los otros 13
  · **Respuesta:** `issue.md` §Respuestas, línea 35 (RF-29 · P5: se acepta S1 y S2)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C3 · canales de cada evento»
- **C4** · Dado el catálogo · Cuando se lee `apagable` de cada evento · Entonces es `false` en `verificar_correo`,
  `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`, `pago_fallido`, `prueba_terminada`,
  `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso`, `pago_recibido` y `operador_pago_manual` (11), y `true`
  en `prueba_por_terminar`, `cuota_80`, `cuota_100`, `trabajo_listo`, `bienvenida` y `bienvenida_recordatorio` (6)
  · **Respuesta:** `issue.md` §Respuestas INT-1 · P9 (responde RF-29 · P1, P2 y P3); `pago_recibido`,
  `operador_pago_manual`, `bienvenida` y `bienvenida_recordatorio` por S3, aceptado en `issue.md:35`
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C4 · seguridad y cobro no se apagan»
- **C5** · Dado el catálogo y `TEXTOS_AVISOS` de `capabase_core/src/avisos/textos.ts` (RF-30) · Cuando se comparan
  evento por evento · Entonces los dos tienen las mismas 17 claves y, para cada evento `e`,
  `catalogoAvisos[e].asunto === TEXTOS_AVISOS[e].asunto` y `catalogoAvisos[e].cuerpo === TEXTOS_AVISOS[e].cuerpo`
  · **Respuesta:** `issue.md` §Respuestas INT-1 · P4 (los cuerpos completos viven solo en `avisos/textos.ts`)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C5 · el texto de cada evento es el de RF-30»
- **C6** · Dado el catálogo · Cuando se revisan `asunto` y `cuerpo` de los 17 eventos · Entonces ninguno es vacío,
  ninguno contiene `!` ni `¡` y ninguno coincide con `/\b(openai|anthropic|claude|chatgpt|gpt|gemini|mistral)\b/i`
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C6 · textos sobrios según RN-06»
- **C7** · Dado el módulo de prueba sin avisos · Cuando se llama
  `await avisos.emitir("evento_inexistente", { orgId: A, periodo: "2026-12" })` · Entonces la promesa rechaza, la
  colección `avisos` queda sin registros y el doble de correo tiene 0 llamadas
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C7 · un evento fuera del catálogo no emite nada»
- **C8** · Dado el módulo de prueba sin avisos · Cuando se llama `await avisos.emitir("contrasena_cambiada", { orgId: A,
  uid: E, fecha: "1 de diciembre de 2026", periodo: "2026-12-01T10:00", producto: "Otro Producto" })` · Entonces la
  colección `avisos` tiene exactamente 2 registros, uno con `canal: "app"` y otro con `canal: "correo"`, ambos con `uid`
  E y `evento: "contrasena_cambiada"`, y el `cuerpo` de ambos contiene «Producto Prueba» y no contiene «Otro Producto» ni
  `{producto}`; el doble de correo tiene 1 llamada con `para: "editor1@prueba.test"`; ningún registro tiene el `uid` de
  la admin
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C8 · usuario: la persona dada, por app y correo, con el producto del módulo»
- **C9** · Dado el módulo de prueba sin avisos · Cuando se llama `await avisos.emitir("invitacion", { orgId: A, email:
  "invitada@prueba.test", invitador: "Admin Prueba", empresa: "Empresa Prueba", rol: "editor", enlace:
  "https://app.prueba.test/x", periodo: "inv-1" })` · Entonces la colección `avisos` tiene exactamente 1 registro, con
  `canal: "correo"` y sin `uid`, y el doble de correo tiene 1 llamada con `para: "invitada@prueba.test"`
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C9 · invitado: solo correo, sin uid»
- **C10** · Dado el módulo de prueba sin avisos · Cuando se llama `avisos.emitir("contrasena_cambiada", { orgId: A,
  uid: F, fecha: "1 de diciembre de 2026", periodo: "p-1" })` (F es de la empresa B) · Entonces la colección `avisos`
  queda sin registros (de A ni de B) y el doble de correo tiene 0 llamadas (la promesa puede cumplirse o rechazar)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C10 · un uid de otra empresa no recibe el aviso»
- **C11** · Dado un `Capabase` armado con un `MemoryStore`, sin `CORREO_PROVEEDOR` y con un pack cuyo
  `branding.productName` es «Producto Prueba», y una empresa con una admin · Cuando se llama
  `await app.avisos.emitir("cuenta_reactivada", { orgId, empresa: "Empresa Prueba", periodo: "2026-12" })` · Entonces la
  colección `avisos` tiene 2 registros (app y correo) de la admin y el `cuerpo` de ambos contiene «Producto Prueba» y no
  contiene `{producto}`
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C11 · el motor usa el nombre de producto del pack»

Camino de error: C7 (evento desconocido) y C10 (persona de otra empresa). Esta RF no tiene pantalla ni mensaje visible
nuevo: el feedback de progreso y los mensajes canónicos no aplican.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json`: `engine/**` es alto; la skill `reglas-proyecto` dice lo mismo). `capabase_core/src/avisos/**`
  no está en esa lista; ya no puede subir más. Nunca auto-merge.
- **Riesgo de datos:** esta RF no escribe en la base por sí misma (el catálogo es código); las pruebas escriben en un
  `MemoryStore`. Lo irreversible sería un correo enviado: las pruebas usan el doble de `Correo.enviar` y, en C11, el
  adaptador `consola` de RF-26 (sin `CORREO_PROVEEDOR`), que no envía nada.
- **Riesgo de seguridad:** un evento con enlace de token por el canal app dejaría el token legible en
  `GET notifications` para cualquier sesión de esa persona; por eso S2 (C3). Un `uid` de otra empresa que recibiera el
  aviso filtraría datos de A (C10, RN-01).
- **Coordinación en el bloque:** `catalogo.ts` lo crea esta RF y lo modifica RF-27 (mismo dato `apagable`, mismos
  valores que C4); `avisos.ts` lo crea RF-25 y lo modifican esta RF y RF-27; `catalogo.ts` importa de `avisos/textos.ts`
  (RF-30), que debe existir antes. Si RF-27 se construye con otros valores de `apagable`, `01-spec-INT-1.md` C7 lo marca.
- **S1** · Canales: RF-25 dice «un registro por destinatario y canal (app, correo)» y el diseño §10 «canales (app,
  correo)»; se leen como «los dos» por omisión. Un `invitado` no tiene cuenta y los `operadores` no son usuarios (RF-14):
  no tienen bandeja de la app, así que van solo por correo. Aceptado en `issue.md:35`.
- **S2** · `verificar_correo`, `recuperar_contrasena` e `invitacion` llevan en `{enlace}` un token de un solo uso
  (RF-09: «se guarda solo su SHA-256»): van solo por correo para que el token no quede legible en la app. Aceptado en
  `issue.md:35` y coherente con la respuesta INT-1 · P7.
- **S3** · «De cobro» (RF-27) incluye `pago_recibido` (RF-18) y `operador_pago_manual` (RF-20), que la respuesta INT-1 ·
  P9 no nombra; `bienvenida` y `bienvenida_recordatorio` se pueden apagar (RF-27 no los nombra). Es el supuesto de la
  spec anterior, aceptado por `issue.md:35`, y coincide con `01-spec-RF-27.md` C1 (`pago_recibido` bloqueado,
  `bienvenida_recordatorio` no). Ver P1.
- **S4** · `trabajo_listo` va por `app` y `correo`; la condición `notifyByEmail` la aplica quien lo emita (ninguna RF de
  este issue lo emite). Aceptado en `issue.md:35`.
- **S5** · Nombres del código que fijan las pruebas: `catalogoAvisos`, los campos `destinatarios`, `canales`,
  `apagable`, `asunto`, `cuerpo`, y los valores `usuario`, `admins`, `invitado`, `operadores` (el diseño §10 dice
  «usuario, admins, todos»; `todos` no lo usa ningún evento de la tabla de RF-30 y no entra). En español, como
  `avisos.emitir` y `paraEmpresa` de la Spec, aunque la skill `reglas-proyecto` pide código en inglés: mandan los
  nombres que fija la Spec y su vecindario; se reporta.
- **S6** · El módulo de avisos se arma también con `producto` (`01-spec-RF-25.md` S9 deja al constructor cómo recibe sus
  piezas); el texto de cada registro se arma con `textoAviso` de RF-30 pasando `producto` del módulo; `datos.uid` y
  `datos.email` son las claves con que quien emite nombra a la persona o al invitado, como `datos.periodo` en RF-25 S4.
- **S7** · La dirección del correo de un `invitado` se toma de `datos.email` para el envío (C9); como `invitacion` lleva
  token, no se reintenta (respuesta INT-1 · P7), así que no hace falta guardarla para un reintento.

## 7. Preguntas abiertas
- P1 · La respuesta INT-1 · P9 enumera «los de cobro» sin `pago_recibido` ni `operador_pago_manual`; esta spec los deja
  sin apagar por S3 (aceptado en `issue.md:35`). ¿Se confirma, o `pago_recibido` se puede apagar? · **Bloquea:** no
  (un valor por evento en `catalogo.ts`; `operador_pago_manual` no está en la lista de preferencias de RF-27) · **Se
  resuelve con:** Spec §1.7 RF-27 y §1.6 RF-18.

## 8. Fuera de la Spec
- El valor `todos` de destinatarios que nombra el diseño §10: ningún evento de la Spec lo usa.
- Textos de la sección de preferencias («Siempre se envía: es de seguridad o de cobro»,
  `capa_estructura_sass/04-prompts-v0.md` §5): son de la interfaz (tanda C).
- Las columnas «Canales» y «Se apaga» en la tabla «Textos de avisos» de Spec §1.7: hoy salen de RF-25, RF-27 y la
  respuesta INT-1 · P9, no de la tabla.
