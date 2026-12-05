# Spec · tarea 18 · RF-29 · Catálogo de eventos de aviso

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30)

## 1. Objetivo
El núcleo gana un catálogo cerrado de eventos de aviso: por cada evento de la tabla «Textos de avisos», a quién va,
por qué canales (app, correo), si la persona lo puede apagar y su texto fijo, con `{producto}` tomado del pack del
nicho. `avisos.emitir` (RF-25) lo usa para saber a quién y por dónde avisar; las RF que emiten (verificación,
recuperación, invitación, soporte) solo nombran el evento. Solo API y motor, sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-29** (fila del mapa: línea 99, sin ⚠).
- Spec §1.7 · tabla «Textos de avisos (RF-30)»: los 16 renglones (17 eventos: `cuota_80` · `cuota_100` comparten uno) y
  su columna «A quién», de donde salen los destinatarios.
- Spec §1.7 · **RF-25** (un registro «por destinatario y canal (app, correo)») · **RF-27** (no se apagan los de
  seguridad: verificar correo, recuperar contraseña, contraseña cambiada, invitación; ni los de cobro).
- Spec §1.6 · **RF-18** (pago confirmado → aviso; rechazo → aviso) · **RF-20** (avisa a los operadores) · **RF-23**
  (morosidad: suspensión por impago y reactivación con aviso): de aquí sale qué eventos son «de cobro» (S3).
- Spec §1.3 · **RF-09** (de un token se guarda solo su SHA-256): de aquí sale que los eventos con enlace de token no
  van por el canal app (S2).
- Spec §1.5 · **RF-14** (operadores separados de los usuarios).
- Spec §1.1 · **RN-06** (textos fijos en español sobrio, sin signos de exclamación ni nombres de modelos o proveedores
  de IA) · **RN-01**.
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §10
  («Catálogo de eventos (`avisos/catalogo.ts`): por cada evento, a quién va (usuario, admins, todos), canales (app,
  correo), si se puede apagar y su texto fijo»).
- Spec hermana del mismo bloque: `01-spec-RF-25.md` (deja a RF-29 «el contenido del catálogo (a quién va cada evento, sus
  canales)» y usa un catálogo con la forma de esta RF: destinatarios `admins`, canales `app` y `correo`).
- ADR-002 (el cambio va en `capabase_core`) · ADR-034 (capa estructural propia) · RO-86 (datos inventados).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre la regla de tests co-ubicados de la
  skill `spec-factory`; se reporta); textos sin signos de exclamación.

## 3. Alcance
**SÍ**
- Un catálogo en `capabase_core/src/avisos/catalogo.ts` con exactamente los 17 eventos de la tabla de RF-30, y por cada
  uno: `destinatarios`, `canales`, `apagable`, `asunto` y `cuerpo` (RF-29).
- `destinatarios` de cada evento según la columna «A quién» de la tabla de RF-30: `usuario` (una persona dada),
  `admins` (los admins de la empresa), `invitado` (un correo sin cuenta) u `operadores` (RF-29 · RF-30 · RF-14).
- `canales` de cada evento: `app` y `correo`, salvo los eventos con enlace de token (`verificar_correo`,
  `recuperar_contrasena`, `invitacion`) y el de operadores (`operador_pago_manual`), que van solo por `correo`
  (RF-25 · RF-09 · RF-14; S1, S2).
- `apagable` de cada evento: `false` para los de seguridad que nombra RF-27 y los de cobro (S3); `true` para el resto
  (RF-27).
- Ningún `asunto` ni `cuerpo` vacío, con `!` o `¡`, ni con nombres de modelos o proveedores de IA (RN-06).
- Una función del catálogo, `textoAviso(evento, variables, producto)`, que devuelve `{ asunto, cuerpo }` con `{producto}`
  reemplazado por el `producto` recibido; un evento que no está en el catálogo lanza un error (RF-29).
- El motor arma el módulo de avisos con `pack.branding.productName` como `producto`: el `asunto` y el `cuerpo` que
  guarda `app.avisos.emitir` llevan el nombre del producto del nicho (RF-29).
- `avisos.emitir` resuelve cada clase de destinatario del catálogo: `admins` (ya en RF-25), `usuario` = `datos.uid`
  si es una persona de `datos.orgId`, `invitado` = `datos.email` (registro de correo sin `uid`); y solo crea registros
  por los `canales` del evento (RF-29 · RF-25).
- `avisos.emitir` con un evento que no está en el catálogo, o con un `datos.uid` que no es de `datos.orgId`, no crea
  registros ni llama al correo (RF-29 · RN-01).

**NO**
- El texto literal de cada `asunto` y `cuerpo` y el reemplazo de las demás variables (`{nombre}`, `{empresa}`,
  `{enlace}`, `{dias}`…), y a qué pantalla lleva cada enlace (RF-30 · Spec §1.7, mismo bloque 3 de esta tanda). Esta RF
  solo exige la forma del catálogo, RN-06 y `{producto}`.
- Las preferencias por persona (`GET/PUT notifications/preferences`), rechazar que se apague un evento con
  `apagable: false` y saltar el correo de un evento apagado (RF-27 · Spec §1.7, mismo bloque 3). Aquí solo el dato
  `apagable` de cada evento.
- El registro, la idempotencia, el primer envío, los reintentos y el canal app por HTTP (RF-25 · Spec §1.7, mismo
  bloque 3); el adaptador `Correo.enviar` (RF-26 · Spec §1.7, mismo bloque 3).
- Resolver `operadores` a correos concretos: la colección `operadores` nace con RF-14 (Spec §1.5, bloque 6 de esta
  tanda) y el único evento que la usa, `operador_pago_manual`, lo emite RF-20 (Spec §1.6), que el issue #18 no lista
  en «Requisitos» (`issue.md:14`). Aquí solo su entrada en el catálogo.
- Emitir cada evento desde su flujo (verificación, recuperación, invitación, contraseña cambiada, soporte: RF-04,
  RF-06…RF-08, RF-17 de esta tanda, bloques 2, 4 y 7; bienvenida, prueba, cuota, cobro: Spec §1.6 y §1.8, que el issue
  #18 no lista) y la condición `notifyByEmail` de `trabajo_listo` (ver P4).
- Pantallas (campana, página de avisos, sección de preferencias): el issue pide «Solo backend» (Spec §1.9).
- Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md`; refactor de `capabase.ts`;
  dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/catalogo.ts` | crear | `catalogoAvisos` (17 eventos con `destinatarios`, `canales`, `apagable`, `asunto`, `cuerpo`) y `textoAviso(evento, variables, producto)` |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25 en este bloque) recibe `producto`; resuelve `usuario` e `invitado`; crea registros solo por los `canales` del evento; rechaza eventos fuera del catálogo |
| `capabase_core/src/engine/capabase.ts` | modificar | arma `app.avisos` con `this.pack.branding.productName`; sin lógica de avisos aquí |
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
  `verificar_correo` (17)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C1 · el catálogo trae los 17 eventos de RF-30»
- **C2** · Dado el catálogo · Cuando se lee `destinatarios` de cada evento · Entonces es `usuario` en `bienvenida`,
  `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada` y `trabajo_listo`; `invitado` en `invitacion`;
  `operadores` en `operador_pago_manual`; y `admins` en los otros 10
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C2 · destinatarios según la columna A quién»
- **C3** · Dado el catálogo · Cuando se lee `canales` de cada evento · Entonces es `["correo"]` en `verificar_correo`,
  `recuperar_contrasena`, `invitacion` y `operador_pago_manual`, y `["app", "correo"]` en los otros 13
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C3 · canales de cada evento»
- **C4** · Dado el catálogo · Cuando se lee `apagable` de cada evento · Entonces es `false` en `verificar_correo`,
  `invitacion`, `recuperar_contrasena`, `contrasena_cambiada`, `pago_recibido`, `pago_fallido`,
  `operador_pago_manual`, `cuenta_suspendida` y `cuenta_reactivada`, y `true` en `bienvenida`,
  `bienvenida_recordatorio`, `prueba_por_terminar`, `prueba_terminada`, `cuota_80`, `cuota_100`, `trabajo_listo` y
  `soporte_ingreso`
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C4 · seguridad y cobro no se apagan»
- **C5** · Dado el catálogo · Cuando se revisan `asunto` y `cuerpo` de los 17 eventos · Entonces ninguno es vacío,
  ninguno contiene `!` ni `¡` y ninguno coincide con `/\b(openai|anthropic|claude|chatgpt|gpt|gemini|mistral)\b/i`
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C5 · textos sobrios según RN-06»
- **C6** · Dado el catálogo · Cuando se llama `textoAviso(evento, variables, "Producto Prueba")` para cada uno de los
  17 eventos, con `variables` que traen el valor `"Valor"` en cada otra variable · Entonces ningún `asunto` ni `cuerpo`
  devuelto contiene `{producto}`, y el de `bienvenida` trae `asunto` = «Tu cuenta en Producto Prueba está lista»
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C6 · {producto} se reemplaza por el producto dado»
- **C7** · Dado el catálogo · Cuando se llama `textoAviso("evento_inexistente", {}, "Producto Prueba")` y, con el módulo
  de prueba, `await avisos.emitir("evento_inexistente", { orgId: A, periodo: "2026-12" })` · Entonces la primera lanza un
  `Error`, la segunda rechaza, la colección `avisos` queda sin registros y el doble de correo tiene 0 llamadas
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C7 · un evento fuera del catálogo no emite nada»
- **C8** · Dado el módulo de prueba sin avisos · Cuando se llama `await avisos.emitir("contrasena_cambiada", { orgId: A,
  uid: E, fecha: "01-12-2026", periodo: "2026-12-01T10:00" })` · Entonces la colección `avisos` tiene exactamente 2
  registros, uno con `canal: "app"` y otro con `canal: "correo"`, ambos con `uid` E y `evento: "contrasena_cambiada"`;
  el doble de correo tiene 1 llamada con `para: "editor1@prueba.test"`; ningún registro tiene el `uid` de la admin
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C8 · usuario: la persona dada, por app y correo»
- **C9** · Dado el módulo de prueba sin avisos · Cuando se llama `await avisos.emitir("invitacion", { orgId: A, email:
  "invitada@prueba.test", invitador: "Admin Prueba", empresa: "Empresa Prueba", rol: "editor", enlace:
  "https://app.prueba.test/x", periodo: "inv-1" })` · Entonces la colección `avisos` tiene exactamente 1 registro, con
  `canal: "correo"` y sin `uid`, y el doble de correo tiene 1 llamada con `para: "invitada@prueba.test"`
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C9 · invitado: solo correo, sin uid»
- **C10** · Dado el módulo de prueba sin avisos · Cuando se llama `avisos.emitir("contrasena_cambiada", { orgId: A,
  uid: F, fecha: "01-12-2026", periodo: "p-1" })` (F es de la empresa B) · Entonces la colección `avisos` queda sin
  registros (de A ni de B) y el doble de correo tiene 0 llamadas (la promesa puede cumplirse o rechazar)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C10 · un uid de otra empresa no recibe el aviso»
- **C11** · Dado un `Capabase` armado con un `MemoryStore`, sin `CORREO_PROVEEDOR` y con un pack cuyo
  `branding.productName` es «Producto Prueba», y una empresa con una admin · Cuando se llama
  `await app.avisos.emitir("cuenta_reactivada", { orgId, empresa: "Empresa Prueba", periodo: "2026-12" })` · Entonces la
  colección `avisos` tiene 2 registros (app y correo) de la admin y el `cuerpo` de ambos contiene «Producto Prueba» y no
  contiene `{producto}`
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C11 · el motor usa el nombre de producto del pack»

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json`: `engine/**` es alto; la skill `reglas-proyecto` dice lo mismo). `capabase_core/src/avisos/**`
  no está en esa lista; ya no puede subir más.
- **Riesgo de datos:** esta RF no escribe en la base por sí misma (el catálogo es código); las pruebas escriben en un
  `MemoryStore`. Lo irreversible sería un correo enviado: las pruebas usan el doble de `Correo.enviar` y, en C11, el
  adaptador `consola` de RF-26 (sin `CORREO_PROVEEDOR`), que no envía nada.
- **Riesgo de seguridad:** un evento con enlace de token por el canal app dejaría el token legible en
  `GET notifications` para cualquier sesión de esa persona; por eso S2.
- **Coordinación en el bloque:** `01-spec-RF-25.md` deja en su NO a RF-27 «los eventos que no se apagan»; esta spec
  pone el dato `apagable` en el catálogo (RF-29 lo nombra: «si se puede apagar») y deja a RF-27 hacerlo cumplir. La spec
  de integración (INT-1) debe unir ambos.
- **S1** · Canales: RF-25 dice «un registro por destinatario y canal (app, correo)» y el diseño §10 «canales (app,
  correo)»; se leen como «los dos» por omisión. Un `invitado` no tiene cuenta y los `operadores` no son usuarios (RF-14):
  no tienen bandeja de la app (RF-25 la da a «la persona con sesión»), así que van solo por correo.
- **S2** · `verificar_correo`, `recuperar_contrasena` e `invitacion` llevan en `{enlace}` un token de un solo uso
  (RF-09: «se guarda solo su SHA-256»): van solo por correo para que el token no quede legible en la app.
- **S3** · «De cobro» (RF-27) = los eventos que avisa el cobro en Spec §1.6: `pago_recibido`, `pago_fallido` (RF-18,
  RF-23), `operador_pago_manual` (RF-20), `cuenta_suspendida` (RF-23, suspensión por impago) y `cuenta_reactivada`
  (RF-23, «un pago confirmado reactiva la cuenta y avisa»). Ver P1 y P2.
- **S4** · Nombres del código que fijan las pruebas: `catalogoAvisos`, `textoAviso`, los campos `destinatarios`,
  `canales`, `apagable`, `asunto`, `cuerpo`, y los valores `usuario`, `admins`, `invitado`, `operadores` (el diseño §10
  dice «usuario, admins, todos»; `todos` no lo usa ningún evento de la tabla de RF-30 y no entra). En español, como
  `avisos.emitir` y `paraEmpresa` de la Spec, aunque la skill `reglas-proyecto` pide código en inglés: mandan los
  nombres que fija la Spec y su vecindario; se reporta.
- **S5** · El módulo de avisos se arma también con `producto` (el `01-spec-RF-25.md` S9 deja al constructor cómo
  recibe sus piezas); `datos.uid` y `datos.email` son las claves con que quien emite nombra a la persona o al invitado,
  como `datos.periodo` en RF-25 S4.
- **S6** · La dirección del correo de un `invitado` se toma de `datos.email` para el envío (C9); cómo se guarda para un
  reintento (el diseño §3 no trae un campo de correo en `avisos`) lo resuelve RF-25 en el mismo bloque.

## 7. Preguntas abiertas
- P1 · ¿`cuenta_suspendida` y `cuenta_reactivada` cuentan como «de cobro» y no se apagan (S3), aunque también se emiten
  por fin de prueba o por un operador? · **Bloquea:** no · **Se resuelve con:** Spec §1.7 RF-27 y §1.6 RF-23.
- P2 · ¿`prueba_por_terminar`, `prueba_terminada`, `cuota_80` y `cuota_100` se pueden apagar? Esta spec dice que sí
  (RF-27 no los nombra entre los de seguridad ni de cobro) · **Bloquea:** no · **Se resuelve con:** Spec §1.7 RF-27.
- P3 · ¿`soporte_ingreso` (un operador entró a la cuenta) se puede apagar? RF-27 enumera cuatro eventos de seguridad y
  no lo incluye; esta spec dice que sí, y el ingreso igual queda en la bitácora de la empresa (RF-17) · **Bloquea:** no
  · **Se resuelve con:** Spec §1.7 RF-27 y §1.5 RF-17.
- P4 · `trabajo_listo` va a «quien creó el trabajo (si la empresa tiene `notifyByEmail`)»: ¿la condición apaga solo el
  correo o también el aviso de la app? Ninguna RF de este issue emite `trabajo_listo`; esta spec le da `app` y `correo`
  y deja la condición a quien lo emita · **Bloquea:** no · **Se resuelve con:** Spec §1.7 tabla «Textos de avisos».
- P5 · Los canales por evento (S1, S2) salen de leer RF-25 «por destinatario y canal (app, correo)»; la Spec no trae
  una columna de canales en la tabla de RF-30. ¿Se confirma que `verificar_correo` y `recuperar_contrasena` van solo por
  correo? · **Bloquea:** no · **Se resuelve con:** Spec §1.7 RF-29 y RF-30.

## 8. Fuera de la Spec
- El valor `todos` de destinatarios que nombra el diseño §10: ningún evento de la Spec lo usa.
- Textos de la sección de preferencias («Siempre se envía: es de seguridad o de cobro», `capa_estructura_sass/04-prompts-v0.md`
  §5): son de la interfaz (tanda C).
