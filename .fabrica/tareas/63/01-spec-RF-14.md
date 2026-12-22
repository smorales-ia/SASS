# Spec · tarea 63 · RF-14 Operadores y acceso: el enlace de alta no sale con un correo real (bloque 5 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo pruebas) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas, 22-dic-2026). La única que toca esta spec es
  RF-14 · P1 (`issue.md:52`): la comprobación a mano con Brevo real queda fuera de esta tanda (§3 NO).

## 1. Objetivo
Con un proveedor de correo real configurado (`brevo` o `webhook`), el enlace de alta de un operador viaja solo dentro
del correo: no aparece en el log del servidor, ni en la respuesta de la invitación, ni en lo guardado. El issue no pide
cambio de producto: pide una prueba que lo deje fijado, con el adaptador de correo real y `fetch` simulado, para que
un cambio futuro no filtre el enlace (quien lo lee entra a la consola de todas las empresas).

## 2. Contexto (fuentes)
- Spec RF-14 (§1.5): «Si no hay operadores y existe `CAPABASE_OPERADOR_EMAIL`, al arrancar se envía un enlace de alta
  (sin correo, sale una vez en el log)». Sin ⚠ en el mapa. Solo «sin correo» lo pone en el log.
- Issue #63, «Alta de operador (RF-14, #50)» (`issue.md:32`): «sin cambio de producto en esta tanda. Solo comprobar con una
  prueba que, con un proveedor de correo real configurado, el enlace de alta no aparece en el registro ni en la
  respuesta». `issue.md:34`: «La nube no llega a Mercado Pago: pruebas con `fetch` simulado […] Sin dependencias nuevas.
  Solo backend y scripts; ninguna pantalla.»
- **Respuesta RF-14 · P1** (`issue.md:52`): la comprobación a mano en `dev` con Brevo real se quiere, «pero no en esta
  tanda: queda en la última etapa del cierre (#68)». Manda sobre la P1 de la versión anterior de esta spec, que sale de
  §7 y pasa a §3 NO. `.fabrica/tareas/68/` no existe en el repo al redactar (Glob sin resultados): el dueño lo fija la
  respuesta del responsable, no una spec de #68 (ver §6 · S5).
- Decisión ya tomada en la tarea que construyó RF-14 (`.fabrica/tareas/18/01-spec-RF-14.md` §2, Respuesta RF-14 · P3):
  con `consola`, `POST plataforma/operators` responde 201 con `enlace`; con `brevo` o `webhook` el cuerpo nunca lo trae.
- Premisa medida otra vez (FA-48, 22-dic-2026): el código ya lo cumple. `capabase_core/src/plataforma/operadores.ts:154`
  escribe el enlace en el log solo si `correo.proveedor === "consola"`; `:310` lo devuelve en la respuesta solo con
  `consola`; `:174` limpia el enlace y el token del mensaje de error (`motivoSinEnlace`, `:93`). El motor elige el
  adaptador con `correoFromEnv(process.env)` cuando la config no trae `correo` (`capabase_core/src/engine/capabase.ts:200`)
  y `whenReady()` llama a `operadores.arrancar()` (`capabase.ts:288`). `createToken` anula los enlaces vigentes del mismo
  tipo y correo (`capabase_core/src/auth/tokens.ts:103`); `tokenLink` arma `CAPABASE_APP_URL` + `/plataforma/alta?t=<token>`
  (`tokens.ts:198`).
- Lo que ya cubren las pruebas de hoy (`capabase_core/test/operadores.test.ts`): C20 y C30 miden la respuesta de la
  invitación con un **doble** `{ proveedor: "brevo" | "webhook", enviar }`; C7 y C29 miden el log del error con un doble.
  Ninguna arma el adaptador real por variables ni mide el log del arranque con un proveedor que no sea `consola`: ese es
  el hueco de #50.
- Adaptador real: `capabase_core/src/avisos/correo.ts` (RF-26): `brevo` hace `POST https://api.brevo.com/v3/smtp/email`
  con `to[0].email` y `textContent`; `webhook` hace `POST <CORREO_WEBHOOK_URL>` con `para` y `texto`; sus errores dicen
  «Brevo respondió <status>» o «Brevo no respondió (error de red)» (`correo.ts:87`, `:90`). Valores de prueba de esas
  variables ya usados en `capabase_core/test/correo.test.ts:22-27`.
- Mensaje del 502 de la invitación: el del núcleo, «No pudimos enviar el correo de acceso. Vuelve a intentar en unos
  minutos.» (`operadores.ts:62`); skill `reglas-proyecto` §Mensajes (literales del núcleo, nunca inventados).
- ADR-002 (el cambio va al núcleo) · ADR-034 (`plataforma/**` de riesgo alto) · RO-99 (agregar pruebas no rompe las viejas)
  · RO-118 (la invitación exige sesión de operador; no cambia).

## 3. Alcance
**SÍ**
- Una prueba nueva que arma el motor **sin** `correo` en la config y con las variables de un proveedor real (`brevo` y,
  aparte, `webhook`), con `fetch` simulado, y comprueba que al arrancar el enlace de alta va en el cuerpo del envío y en
  ninguna línea de `console.log`, `console.info`, `console.warn`, `console.error` ni `console.debug`, ni en las
  colecciones `tokens` y `avisos`.
- La misma comprobación para la invitación (`POST plataforma/operators`) con `brevo`: el cuerpo de la respuesta es solo
  `{ ok, email }`, y ni el log ni las colecciones `tokens`, `avisos` y `bitacora_plataforma` traen el enlace o su token.
- El camino de error con el adaptador real: Brevo responde 500 en la invitación (502 con el mensaje del núcleo) y Brevo
  sin red al arrancar (el arranque no falla); en los dos, la línea de error del log no trae el enlace ni el token.
- Si alguna de esas pruebas queda en rojo con el código de hoy, el arreglo mínimo en `operadores.ts` para que el enlace
  no salga (sin cambiar lo que hace `consola`).

**NO**
- La comprobación a mano en `dev` con Brevo real (invitar a un correo de prueba y revisar el log de Railway) y todo envío
  real a Brevo o a un webhook: la nube no tiene red hacia ellos (`issue.md:34`) y el responsable la dejó para la última
  etapa del cierre (→ #68 · Spec §1.5 RF-14 · **Respuesta:** issue.md §Respuestas RF-14 · P1, `issue.md:52`).
- Cambiar lo que pasa con `consola`: el enlace sigue saliendo una vez en el log al arrancar y en la respuesta de la
  invitación (Spec RF-14; Respuesta RF-14 · P3 de la tarea #18). Ya lo prueban C6 y C30 de `operadores.test.ts`.
- Editar `capabase_core/test/operadores.test.ts` o el ayudante `capabase_core/test/ayudantes/operador.ts`: se reutiliza
  `entrarComoOperador` tal como está (FA-125).
- Tocar el adaptador `capabase_core/src/avisos/correo.ts`, los textos del correo de alta o `tokenLink`.
- Los enlaces de otros correos (verificación, recuperación, invitación a una empresa): no los pide el issue.
- `scripts/nuevo-nicho.mjs` y su prueba: es RF-35, del mismo bloque 5 de esta tanda (`01-spec-RF-35.md`).
- Cualquier otro punto del issue (cobro, morosidad, tareas, salud, topes): otros bloques de esta tanda
  (`00-recepcion.md` §Bloques de la tanda).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/operadores-correo-real.test.ts` | crear | pruebas de C1 a C5 con el adaptador de `correoFromEnv`, `fetch` simulado y espías en `console` |
| `capabase_core/src/plataforma/operadores.ts` | modificar | **solo si** C1–C5 quedan en rojo con el código de hoy: el arreglo mínimo para que el enlace no salga en el log ni en la respuesta con un proveedor que no es `consola` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio.** Datos inventados de las pruebas, en todos los criterios: `vi.stubEnv` con `CAPABASE_APP_URL` =
`https://app.example.com`, `CAPABASE_OPERADOR_EMAIL` = `op@example.com` y `CAPABASE_OPERADOR_IPS` = `""`; con **Brevo**,
además `CORREO_PROVEEDOR` = `brevo`, `BREVO_API_KEY` = `clave-falsa-de-prueba` y `CORREO_REMITENTE` =
`avisos@ejemplo.test`; con **webhook**, `CORREO_PROVEEDOR` = `webhook`, `CORREO_WEBHOOK_URL` =
`https://webhook.ejemplo.test/correo` y `CORREO_WEBHOOK_SECRETO` = `firma-falsa-de-prueba`. `fetch` es un doble
(`vi.stubGlobal`) que anota cada llamada. Espías en `console.log`, `info`, `warn`, `error` y `debug`, puestos antes de
construir el motor. El motor es un `Capabase` con `MemoryStore`, `LocalStorage` en una carpeta temporal, `LocalGateway`,
`secret: "s"` y un pack con `branding.productName` «Producto Prueba», **sin** la opción `correo`. «El enlace» = el texto
`https://app.example.com/plataforma/alta?t=<token>`; `<token>` se saca del cuerpo de la llamada a `fetch`. «Una línea del
log» = los argumentos de una llamada a cualquiera de los cinco espías, unidos con espacio.

- **C1** · Dado el motor con las variables de Brevo, `operadores` vacía y `fetch` que responde 201 con cuerpo `{}` ·
  Cuando se espera `app.whenReady()` · Entonces `app.correo.proveedor` es `"brevo"`; hay exactamente una llamada a
  `fetch` con URL `https://api.brevo.com/v3/smtp/email`, cuyo cuerpo JSON trae `to[0].email` = `op@example.com` y un
  `textContent` que contiene el enlace; ninguna línea del log contiene `plataforma/alta?t=` ni `<token>`; `tokens` tiene
  un registro `tipo: "alta_operador"` con `email` `op@example.com` y `hash` = SHA-256 en hexadecimal de `<token>`; y el
  JSON de las colecciones `tokens` y `avisos` no contiene `<token>`
  · **Verifica:** `capabase_core/test/operadores-correo-real.test.ts` › «C1 · con Brevo el enlace del arranque va en el correo y no en el log»
- **C2** · Dado el motor con las variables del webhook, `operadores` vacía y `fetch` que responde 200 · Cuando se espera
  `app.whenReady()` · Entonces `app.correo.proveedor` es `"webhook"`; hay exactamente una llamada a `fetch` con URL
  `https://webhook.ejemplo.test/correo`, cuyo cuerpo JSON trae `para` = `op@example.com` y un `texto` que contiene el
  enlace; y ninguna línea del log contiene `plataforma/alta?t=` ni `<token>`
  · **Verifica:** `capabase_core/test/operadores-correo-real.test.ts` › «C2 · con webhook el enlace del arranque va en el correo y no en el log»
- **C3** · Dado el motor de C1 listo, la operadora «Olga Prueba» (`op@example.com`) con sesión por
  `entrarComoOperador(app, handlers, { email: "op@example.com", nombre: "Olga Prueba" })`, y los espías de `console` y el
  registro de `fetch` vaciados · Cuando llama `POST plataforma/operators` con `{ "email": "otro@example.com" }` y su cookie
  · Entonces responde 201 con el cuerpo exacto `{"ok":true,"email":"otro@example.com"}`; hay exactamente una llamada a
  `fetch` a la URL de Brevo con `to[0].email` = `otro@example.com` y un `textContent` que contiene el enlace (su token es
  `<token2>`); ninguna línea del log contiene `plataforma/alta?t=` ni `<token2>`; `bitacora_plataforma` tiene un registro
  con `accion` `"invitar-operador"`; y el JSON de `tokens`, `avisos` y `bitacora_plataforma` no contiene `<token2>` ni
  `plataforma/alta?t=`
  · **Verifica:** `capabase_core/test/operadores-correo-real.test.ts` › «C3 · con Brevo la invitación no devuelve ni registra el enlace»
- **C4** · Dado el mundo de C3 después de su invitación, con la sesión de Olga, y `fetch` que desde ahora responde 500 a
  la URL de Brevo, con los espías vaciados · Cuando llama `POST plataforma/operators` con `{ "email": "otro@example.com" }`
  · Entonces responde 502 con el cuerpo exacto
  `{"error":"No pudimos enviar el correo de acceso. Vuelve a intentar en unos minutos."}`; `console.error` tiene
  exactamente una línea y contiene `no se pudo enviar el correo de alta de operador (brevo): Brevo respondió 500`;
  ninguna línea del log ni el cuerpo de la respuesta contiene `plataforma/alta?t=` ni el token del cuerpo enviado a
  `fetch`; `listTokens(app.store, { tipo: "alta_operador", email: "otro@example.com" })` da `[]`; y
  `bitacora_plataforma` tiene exactamente un registro con `accion` `"invitar-operador"`, el de C3 (esta llamada no agrega
  otro)
  · **Verifica:** `capabase_core/test/operadores-correo-real.test.ts` › «C4 · con Brevo caído la invitación responde 502 sin el enlace en el log»
- **C5** · Dado el motor con las variables de Brevo, `operadores` vacía y `fetch` que rechaza con `new TypeError("fetch
  failed")` · Cuando se espera `app.whenReady()` · Entonces se cumple sin error (resuelve `undefined`); `console.error`
  tiene una línea que contiene `no se pudo enviar el correo de alta de operador (brevo): Brevo no respondió (error de
  red)`; ninguna línea del log contiene `plataforma/alta?t=` ni el token del cuerpo enviado a `fetch`; y
  `listTokens(app.store, { tipo: "alta_operador", email: "op@example.com" })` da `[]`
  · **Verifica:** `capabase_core/test/operadores-correo-real.test.ts` › «C5 · con Brevo sin red el arranque sigue y el log no trae el enlace»

No aplican la Regla D ni textos de pantalla: el issue pide «Solo backend y scripts; ninguna pantalla» (`issue.md:34`).

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura en una base real ni en un orquestador; ningún correo sale (`fetch` simulado,
  `MemoryStore`, carpeta temporal, correos `@example.com`). Si se toca `operadores.ts`, su fallo deja un enlace de alta en
  el log de producción: acceso de operador a todas las empresas.
- **Riesgo de seguridad:** es el tema mismo del pedido (un enlace de alta filtrado). Los valores `clave-falsa-de-prueba`
  y `firma-falsa-de-prueba` son inventados y ya existen en `correo.test.ts`; `BREVO_API_KEY` y `CORREO_WEBHOOK_SECRETO`
  son nombres de secretos de `factory.config.json` (`herramientas` › `correo`), así que solo llevan esos valores falsos;
  nada de `.env*` ni de Doppler.
- **Nivel esperado:** bajo si el diff de este bloque es solo la prueba (`capabase_core/test/**`); **alto** si se toca
  `capabase_core/src/plataforma/operadores.ts` (`riesgo.reglas_proyecto` de `factory.config.json`, `plataforma/**`). La
  tanda entera ya sale alta por otros bloques (`api/**`, `cobro/**`): nunca auto-merge.
- **S1** · Las pruebas nacen en verde: la premisa medida (§2) dice que el código ya cumple. En el informe de pruebas van
  como «verde de partida» con la cita a `operadores.ts:154`, `:174` y `:310`; no es un rojo faltante. Fuente: `issue.md:32`
  («sin cambio de producto»).
- **S2** · «Registro» del issue se lee como el log del servidor (lo que va a la consola del proceso, que el hosting guarda)
  y, además, lo guardado en la base (`tokens`, `avisos`, `bitacora_plataforma`). Fuente: Spec RF-14 «sale una vez en el
  log»; Spec RF-16 (bitácora de plataforma de las acciones de operador).
- **S3** · «Proveedor de correo real configurado» = el adaptador que arma `correoFromEnv` con las variables de `brevo` o
  `webhook`, con `fetch` simulado. Fuente: `issue.md:34` («pruebas con `fetch` simulado»), recepción Duda 4 y Respuesta
  RF-14 · P1 (`issue.md:52`: lo real, en #68).
- **S4** · El arranque y `entrarComoOperador` crean cada uno un token para `op@example.com`; C3 y C4 solo miden lo que
  pasa desde que se vacían los espías y el registro de `fetch`, así que eso no cambia el resultado. Fuente:
  `capabase_core/test/ayudantes/operador.ts:57` y `tokens.ts:103-110`.
- **S5** · #68 («la última etapa del cierre») aún no tiene `01-spec.md` en el repo; la línea del NO que se la deja se apoya
  en la respuesta del responsable (`issue.md:52`), que manda (DF-047). No es «alcance sin dueño»: la Spec no pide una
  comprobación a mano para RF-14 y el responsable ya le puso dueño. Fuente: `issue.md:52`; Glob `.fabrica/tareas/68/**`
  sin resultados.

## 7. Preguntas abiertas
Ninguna. La P1 de la versión anterior (comprobación a mano con Brevo real) la contestó el responsable
(`issue.md:52`) y quedó en §3 NO (→ #68).

## 8. Fuera de la Spec
- La Spec no dice nada de la respuesta de `POST plataforma/operators` con o sin proveedor (RF-16 solo nombra la ruta): lo
  fija la Respuesta RF-14 · P3 de la tarea #18. Queda para quien mantenga la Spec; esta tarea no toca `docs/_md/`.
- La comprobación a mano en `dev` con Brevo real que pide la Respuesta RF-14 · P1 no es un requisito de la Spec (RF-14 no
  la nombra): es una verificación de despliegue que hará #68.
