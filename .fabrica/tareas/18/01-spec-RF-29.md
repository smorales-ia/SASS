# Spec · tarea 18 · RF-29 · Catálogo de eventos de aviso

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30)
- **Reescrita con las Respuestas del issue** (`issue.md:18-49`, dos rondas): INT-1 · P4, P7, P8 y P9; RF-27 · P1
  (segunda ronda, responde también RF-29 · P1); RF-26 · P1 (segunda ronda); RF-14 · P2 y P3 (segunda ronda, para el NO);
  y «se acepta el supuesto» (`issue.md:35` y `issue.md:49`). La numeración C1…C11 de la versión anterior se conserva
  (`01-spec-INT-1.md` la cita); C12 es nuevo.

## 1. Objetivo
El núcleo gana un catálogo cerrado de eventos de aviso: por cada evento de la tabla «Textos de avisos», a quién va,
por qué canales (app, correo), si la persona lo puede apagar y su texto fijo (el de RF-30), con `{producto}` tomado del
pack del nicho. `avisos.emitir` (RF-25) lo usa para saber a quién y por dónde avisar, y RF-27 lee de él qué se puede
apagar; las RF que emiten (verificación, recuperación, invitación, soporte) solo nombran el evento. Solo API y motor,
sin pantallas.

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-29** (fila del mapa: línea 99, sin ⚠).
- Spec §1.7 · tabla «Textos de avisos (RF-30)»: los 16 renglones (17 eventos: `cuota_80` · `cuota_100` comparten uno) y
  su columna «A quién», de donde salen los destinatarios.
- Spec §1.7 · **RF-25** (un registro «por destinatario y canal (app, correo)») · **RF-27** (no se apagan los de
  seguridad: verificar correo, recuperar contraseña, contraseña cambiada, invitación; ni los de cobro) · **RF-30**.
- Spec §1.6 · **RF-18** (pago confirmado → aviso) · **RF-20** (avisa a los operadores): `pago_recibido` es de cobro;
  `operador_pago_manual` va a los operadores (los confirma la Respuesta RF-27 · P1).
- Spec §1.3 · **RF-09** (de un token se guarda solo su SHA-256): los eventos con enlace de token no van por la app (S2).
- Spec §1.5 · **RF-14** (operadores separados de los usuarios) · **RF-17** (ingreso de soporte).
- Spec §1.1 · **RN-06** (textos fijos en español sobrio, sin signos de exclamación ni nombres de modelos o proveedores
  de IA) · **RN-01** (un dato de otra empresa no existe para quien no es de ella).
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §10
  («Catálogo de eventos (`avisos/catalogo.ts`): por cada evento, a quién va (usuario, admins, todos), canales (app,
  correo), si se puede apagar y su texto fijo»).
- Specs hermanas del mismo bloque: `01-spec-RF-25.md` (deja a RF-29 «el contenido del catálogo (destinatarios, canales,
  `apagable` de cada evento)»; S9: arma el módulo con store, correo, catálogo y producto); `01-spec-RF-30.md` (crea
  `TEXTOS_AVISOS` y `textoAviso(evento, vars)` en `capabase_core/src/avisos/textos.ts`, y deja a RF-29 «la forma del
  catálogo (destinatarios, canales, si se apaga) y el relleno de `{producto}` desde `pack.branding.productName`»);
  `01-spec-RF-27.md` (usa `apagable` del catálogo); `01-spec-RF-26.md` (deja a RF-29 y RF-30 «decidir a quién va»).
  Otras specs de la tanda que dejan algo aquí (Grep `→ #18 RF-29`): `01-spec-RF-17.md` §3 NO («que `soporte_ingreso` no
  se pueda apagar»), `01-spec-RF-07.md` §3 NO (el catálogo con canales y destinatarios). `01-spec-INT-1.md` C7 une
  RF-29 C1, C3, C4 y C5.
- Código medido (FA-48): `capabase_core/src/avisos/` no existe; `branding.productName` está en
  `capabase_core/src/types.ts:246`; `MemoryStore` en `capabase_core/src/store/file-store.ts:122`; Grep de `apagable` en
  `capabase_core`: sin resultados.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`), cada una manda sobre lo que traía la spec anterior:
  - RF-27 · P1 (`issue.md:42`, segunda ronda; «Responde también RF-29 · P1»): regla única en `catalogo.ts`;
    `apagable: true` solo en `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y
    `trabajo_listo`; `apagable: false` en `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`,
    `pago_recibido`, `pago_fallido`, `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso` y
    `operador_pago_manual`; el `false` de `operador_pago_manual` solo deja constancia de que siempre sale → C4, C12. El
    antiguo S3 sale de §6 y la antigua P1 de §7.
  - INT-1 · P9 (`issue.md:30`, responde RF-29 · P1, P2 y P3 de la primera versión): la misma lista para los de seguridad
    y cobro; la completa RF-27 · P1 → C4.
  - RF-26 · P1 (`issue.md:41`, segunda ronda): quien arma el correo pasa siempre `pack.branding.productName`; aquí, el
    `producto` con que se arma el módulo de avisos es ese mismo valor → C8, C11.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan el enlace ni el token en `avisos` y no se reintentan
    (es de RF-25; aquí refuerza S2: esos eventos no van por la app).
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado → §4.
  - INT-1 · P4 (`issue.md:25`): los cuerpos completos de los avisos viven solo en `avisos/textos.ts` → C5 (el catálogo
    los toma de ahí, no los copia).
  - RF-14 (`issue.md:21`) y RF-14 · P2 (`issue.md:46`): el correo `alta_operador` existe, pero no pasa por `avisos` ni
    deja nada ahí; `01-spec-RF-14.md` §3 NO lo deja fuera del catálogo y de `TEXTOS_AVISOS` → C1 sigue en 17 eventos.
  - `issue.md:35` y `issue.md:49` («se acepta el supuesto»): S1 y S2 (canales, C3), S4 (`trabajo_listo` por app y
    correo; la condición `notifyByEmail` es de quien lo emita) y S5…S7.
- ADR-002 (el cambio va en `capabase_core`) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86
  (datos inventados).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre la regla de tests co-ubicados de la
  skill `spec-factory`; se reporta); textos sin signos de exclamación; `src/engine/**` es riesgo alto.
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
- `apagable` de cada evento: `true` solo en `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`,
  `cuota_100` y `trabajo_listo`; `false` en los otros 11 (RF-27 · Respuestas RF-27 · P1 e INT-1 · P9).
- El valor `apagable` de cada evento se escribe solo en `capabase_core/src/avisos/catalogo.ts`: ningún otro archivo de
  `capabase_core/src` le asigna un valor (Respuesta RF-27 · P1, «regla única en `catalogo.ts`»).
- `asunto` y `cuerpo` de cada evento son los de `TEXTOS_AVISOS` de RF-30, sin armar (con sus `{variables}`), tomados de
  ese módulo y no copiados (RF-29 «el texto fijo de RF-30» · Respuesta INT-1 · P4).
- Ningún `asunto` ni `cuerpo` del catálogo vacío, con `!` o `¡`, ni con nombres de modelos o proveedores de IA (RN-06).
- El módulo de avisos se arma con un `producto` y lo usa como `{producto}` al armar el texto de cada registro, por encima
  de un `producto` que traiga `datos`; el motor lo arma con `pack.branding.productName` (RF-29 · Respuesta RF-26 · P1).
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
  `apagable: false`, dejar `operador_pago_manual` fuera de esa lista y saltar el correo de un evento apagado (→ #18 RF-27
  · Spec §1.7, mismo bloque 3; `01-spec-RF-27.md` §3 SÍ). Aquí solo el dato `apagable` de cada evento.
- El registro, la idempotencia, el primer envío, los reintentos, no guardar el enlace ni reintentar los correos con
  token, el canal app por HTTP y pasar el producto a `htmlCorreo` (→ #18 RF-25 · Spec §1.7, mismo bloque 3; Respuestas
  INT-1 · P7 y RF-26 · P1).
- El adaptador `Correo.enviar`, `htmlCorreo` y `botonCorreo` con el texto del botón de cada evento (→ #18 RF-26 · Spec
  §1.7, mismo bloque 3; Respuestas INT-1 · P6 y RF-26 · P1).
- El correo `alta_operador` y su texto (→ #18 RF-14 · Spec §1.5, bloque 6; `01-spec-RF-14.md` §3 NO lo deja fuera del
  catálogo · Respuestas RF-14 y RF-14 · P2).
- Resolver `operadores` a correos concretos: la colección `operadores` nace con RF-14 (Spec §1.5, bloque 6 de esta
  tanda) y el único evento que la usa, `operador_pago_manual`, lo emite RF-20 (Spec §1.6), que el issue #18 no lista
  en «Requisitos» (`issue.md:14`; tanda B sin número, recepción «Pedidos hermanos»). Aquí solo su entrada en el catálogo.
- Emitir cada evento desde su flujo: `contrasena_cambiada` (→ #18 RF-30), verificación, recuperación e invitación
  (→ #18 RF-06, RF-07, RF-08 · Spec §1.3, bloque 4), `cuenta_suspendida` y `cuenta_reactivada` por el operador y
  `soporte_ingreso` (→ #18 RF-16 y RF-17 · Spec §1.5, bloque 7); bienvenida, prueba, cuota y cobro son de la tanda B sin
  número (Spec §1.6 y §1.8; recepción «Pedidos hermanos»); y la condición `notifyByEmail` de `trabajo_listo` (S4).
- Pantallas (campana, página de avisos, sección de preferencias): el issue pide «Solo backend» (`issue.md:16`; Spec §1.9).
- Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md`; lógica de avisos en
  `capabase.ts` (Respuesta INT-1 · P8); dependencias nuevas; una segunda función `textoAviso` (ya la crea RF-30 en
  `avisos/textos.ts`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/catalogo.ts` | crear | `catalogoAvisos`: 17 eventos con `destinatarios`, `canales`, `apagable` (único lugar donde se fija), y `asunto`/`cuerpo` tomados de `TEXTOS_AVISOS` (`avisos/textos.ts`, de RF-30) |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25 en este bloque) se arma con `producto`; resuelve `usuario` e `invitado`; crea registros solo por los `canales` del evento; rechaza eventos fuera del catálogo y un `uid` de otra empresa |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: arma `app.avisos` con `this.pack.branding.productName` (Respuestas INT-1 · P8 y RF-26 · P1) |
| `capabase_core/test/avisos-catalogo.test.ts` | crear | pruebas de C1..C11 (C12 es grep) |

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
  · **Respuesta:** issue.md §Respuestas RF-14 · P2 (`alta_operador` no deja nada en `avisos`)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C1 · el catálogo trae los 17 eventos de RF-30»
- **C2** · Dado el catálogo · Cuando se lee `destinatarios` de cada evento · Entonces es `usuario` en `bienvenida`,
  `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada` y `trabajo_listo`; `invitado` en `invitacion`;
  `operadores` en `operador_pago_manual`; y `admins` en los otros 10
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C2 · destinatarios según la columna A quién»
- **C3** · Dado el catálogo · Cuando se lee `canales` de cada evento · Entonces es `["correo"]` en `verificar_correo`,
  `recuperar_contrasena`, `invitacion` y `operador_pago_manual`, y `["app", "correo"]` en los otros 13
  · **Respuesta:** issue.md §Respuestas, línea 35 (se aceptan S1 y S2)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C3 · canales de cada evento»
- **C4** · Dado el catálogo · Cuando se lee `apagable` de cada evento · Entonces es `true` exactamente en `bienvenida`,
  `bienvenida_recordatorio`, `prueba_por_terminar`, `cuota_80`, `cuota_100` y `trabajo_listo` (6), y `false` en
  `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada`, `invitacion`, `pago_recibido`, `pago_fallido`,
  `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada`, `soporte_ingreso` y `operador_pago_manual` (11); en los
  17 el valor es un booleano (`typeof === "boolean"`)
  · **Respuesta:** issue.md §Respuestas RF-27 · P1 (responde también RF-29 · P1) e INT-1 · P9
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C4 · seguridad y cobro no se apagan»
- **C5** · Dado el catálogo y `TEXTOS_AVISOS` de `capabase_core/src/avisos/textos.ts` (RF-30) · Cuando se comparan
  evento por evento · Entonces los dos tienen las mismas 17 claves y, para cada evento `e`,
  `catalogoAvisos[e].asunto === TEXTOS_AVISOS[e].asunto` y `catalogoAvisos[e].cuerpo === TEXTOS_AVISOS[e].cuerpo`
  · **Respuesta:** issue.md §Respuestas INT-1 · P4 (los cuerpos completos viven solo en `avisos/textos.ts`)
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
  · **Respuesta:** issue.md §Respuestas RF-26 · P1 (el producto es siempre el del pack, no uno que traiga quien emite)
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
  · **Respuesta:** issue.md §Respuestas RF-26 · P1 (el motor arma con `pack.branding.productName`)
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «C11 · el motor usa el nombre de producto del pack»
- **C12** · Dado el cambio construido · Cuando se corre, desde la raíz,
  `grep -rnE "apagable\s*(:\s*(true|false)|=[^=])" capabase_core/src | grep -v "^capabase_core/src/avisos/catalogo.ts:"`
  · Entonces la salida es vacía: fuera de `catalogo.ts` ninguna línea de `capabase_core/src` asigna un valor a
  `apagable` (leerlo, `!apagable` o compararlo con `===` sí se puede). Es grep y no vitest porque mide dónde vive la
  regla; hoy el mismo comando también da salida vacía (Grep de `apagable` en `capabase_core`: sin resultados)
  · **Respuesta:** issue.md §Respuestas RF-27 · P1 («regla única en `catalogo.ts`»)
  · **Verifica:** ese comando, salida vacía

Camino de error: C7 (evento desconocido) y C10 (persona de otra empresa). Esta RF no tiene pantalla ni mensaje visible
nuevo: el feedback de progreso y los mensajes canónicos no aplican.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json`: `engine/**` es alto; la skill `reglas-proyecto` dice lo mismo). `capabase_core/src/avisos/**`
  no está en esa lista; ya no puede subir más. Nunca auto-merge.
- **Riesgo de datos:** esta RF no escribe en la base por sí misma (el catálogo es código); las pruebas escriben en un
  `MemoryStore`. Lo irreversible sería un correo enviado: las pruebas usan el doble de `Correo.enviar` y, en C11, el
  adaptador `consola` de RF-26 (sin `CORREO_PROVEEDOR`), que no envía nada. Sin escrituras al orquestador.
- **Riesgo de seguridad:** un evento con enlace de token por el canal app dejaría el token legible en
  `GET notifications` para cualquier sesión de esa persona; por eso S2 (C3). Un `uid` de otra empresa que recibiera el
  aviso filtraría datos de A (C10, RN-01). Un evento de seguridad o cobro con `apagable: true` dejaría a una persona sin
  ese correo: lo cubren C4 y C12 (un solo lugar que fija el valor).
- **Coordinación en el bloque:** `catalogo.ts` lo crea esta RF; `01-spec-RF-27.md` §4 lo nombra «solo si hace falta»
  para `apagable`: con la Respuesta RF-27 · P1 sus valores son los de C4 y no hace falta otro cambio; RF-27 lee el valor
  sin asignarlo (C12). `avisos.ts` lo crea RF-25 y lo modifican esta RF y RF-27; `catalogo.ts` importa de
  `avisos/textos.ts` (RF-30), que debe existir antes. `01-spec-RF-30.md` §6 (versión anterior) menciona un
  `textoAviso(evento, variables, producto)` propio de `catalogo.ts`: esta spec no lo crea; `avisos.ts` arma el texto con
  `textoAviso` de `textos.ts` pasando `producto` (S6). `01-spec-INT-1.md` C7 compara catálogo, textos y preferencias.
- **S1** · Canales: RF-25 dice «un registro por destinatario y canal (app, correo)» y el diseño §10 «canales (app,
  correo)»; se leen como «los dos» por omisión. Un `invitado` no tiene cuenta y los `operadores` no son usuarios (RF-14):
  no tienen bandeja de la app, así que van solo por correo. Aceptado en `issue.md:35`.
- **S2** · `verificar_correo`, `recuperar_contrasena` e `invitacion` llevan en `{enlace}` un token de un solo uso
  (RF-09: «se guarda solo su SHA-256»): van solo por correo para que el token no quede legible en la app. Aceptado en
  `issue.md:35` y coherente con la Respuesta INT-1 · P7.
- **S3** · (retirado en esta versión: `apagable` de `pago_recibido`, `operador_pago_manual`, `bienvenida` y
  `bienvenida_recordatorio` lo fija la Respuesta RF-27 · P1, `issue.md:42`; C4).
- **S4** · `trabajo_listo` va por `app` y `correo`; la condición `notifyByEmail` la aplica quien lo emita (ninguna RF de
  este issue lo emite). Aceptado en `issue.md:35`.
- **S5** · Nombres del código que fijan las pruebas: `catalogoAvisos`, los campos `destinatarios`, `canales`,
  `apagable`, `asunto`, `cuerpo`, y los valores `usuario`, `admins`, `invitado`, `operadores` (el diseño §10 dice
  «usuario, admins, todos»; `todos` no lo usa ningún evento de la tabla de RF-30 y no entra). En español, como
  `avisos.emitir` y `paraEmpresa` de la Spec, aunque la skill `reglas-proyecto` pide código en inglés: mandan los
  nombres que fija la Spec y su vecindario; se reporta. Aceptado en `issue.md:35`.
- **S6** · El módulo de avisos se arma también con `producto` (`01-spec-RF-25.md` S9 deja al constructor cómo recibe sus
  piezas); el texto de cada registro se arma con `textoAviso` de RF-30 pasando `producto` del módulo; `datos.uid` y
  `datos.email` son las claves con que quien emite nombra a la persona o al invitado, como `datos.periodo` en RF-25 S4.
  Aceptado en `issue.md:35`.
- **S7** · La dirección del correo de un `invitado` se toma de `datos.email` para el envío (C9); como `invitacion` lleva
  token, no se reintenta (Respuesta INT-1 · P7), así que no hace falta guardarla para un reintento
  (`01-spec-RF-25.md` S7 dice lo mismo).

## 7. Preguntas abiertas
Ninguna. La única de la versión anterior (P1: si `pago_recibido` y `operador_pago_manual` se pueden apagar) quedó
respondida por RF-27 · P1 (`issue.md:42`) y aplicada en C4 y C12.

## 8. Fuera de la Spec
- El valor `todos` de destinatarios que nombra el diseño §10: ningún evento de la Spec lo usa.
- Textos de la sección de preferencias («Siempre se envía: es de seguridad o de cobro»,
  `capa_estructura_sass/04-prompts-v0.md` §5): son de la interfaz (tanda C).
- Las columnas «Canales» y «Se apaga» en la tabla «Textos de avisos» de Spec §1.7: hoy salen de RF-25, RF-09 y de las
  Respuestas INT-1 · P9 y RF-27 · P1, no de la tabla. Subirlas a la Spec lo hace `<responsable>` (esta tarea no toca
  `docs/_md/`).
