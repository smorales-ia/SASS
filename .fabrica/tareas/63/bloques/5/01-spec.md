# Spec · bloque 5/6 · alta de operador y nicho nuevo (tarea 63)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-14 · C1». -->

- **Bloque:** 5/6 · **RF:** RF-14, RF-35 · **Base:** no

---

<!-- 01-spec-RF-14.md -->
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

---

<!-- 01-spec-RF-35.md -->
# Spec · tarea 63 · RF-35 · El nicho nuevo nunca copia `.env*` (bloque 5 de la tanda)

Estado: LISTA

- **Interfaz:** APP (script de la raíz `scripts/nuevo-nicho.mjs`, sin pantalla) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63
- **Versión:** reescrita con las «Respuestas» del issue (`issue.md:36-54`; la que toca a esta RF es `issue.md:53`, RF-35 · P1).

## 1. Objetivo
`scripts/nuevo-nicho.mjs` crea un SaaS de nicho copiando `capausuario_nicho_generico`. Con este cambio deja de copiar
todos los archivos `.env*` del genérico, `.env.example` incluido, estén en la raíz o en una subcarpeta. Su prueba lo
demuestra con unos `.env*` de mentira que crea y después borra. El cambio sirve a quien crea un nicho: los secretos locales del
genérico ya no aparecen en una carpeta nueva que después se sube al repo.

## 2. Contexto (fuentes)
- **RF-35** (Spec §1.9, Montaje en los nichos): «`scripts/nuevo-nicho.mjs` crea nichos con todo montado». Sin ⚠ en el mapa
  (`docs/brain/spec-mapa.md:136` según `00-recepcion.md`). La Spec no habla de `.env*`: la regla sale del pedido y de las
  skills de proyecto (§8).
- **Pedido** (`issue.md:30`, cuerpo literal): «`scripts/nuevo-nicho.mjs` nunca copia `.env*`; su prueba lo comprueba con
  un `.env` de mentira». `issue.md:34`: sin dependencias nuevas; solo backend y scripts.
- **Respuesta** (`issue.md:53`, §Respuestas RF-35 · P1): «se acepta S1: tampoco se copia `.env.example`». Manda sobre la
  spec anterior: lo que era un supuesto pasa a C1.
- **Skill `stack-app` §Doppler** («Nada de archivos `.env*` en el repo; uno local nunca se sube») y **skill
  `reglas-proyecto`** §Qué mira cada agente (revisor-seguridad: «nada de `.data/`, `.env*` … en el PR»). `.gitignore:6-8`
  ignora solo `.env`, `.env.local` y `.env.*.local`. Cualquier otro `.env*` (`.env.example`, `.env.produccion`) sí entraría a git.
- **Origen del hallazgo:** `revisor-seguridad-04` de #27 (`.fabrica/tareas/27/aprendizajes/05-revisor-seguridad-bloque1-vuelta2.json`,
  firma `secretos/copia-nicho-sin-excluir-env`), resumido como #49 en el issue.
- **Spec anterior del mismo RF** (ya construida y cerrada): `.fabrica/tareas/27/01-spec-RF-35.md` (C17 de
  `scripts/nuevo-nicho.test.mjs`, «el nicho nuevo nace con todo montado»). Esta spec no la cambia y C17 sigue en verde.
- **Código medido (FA-48, de nuevo el 22-dic-2026):**
  - `scripts/nuevo-nicho.mjs:33-34`: `const skip = new Set(["node_modules", ".next", ".data", "next-env.d.ts",
    "tsconfig.tsbuildinfo"])` y `cpSync(src, dest, { recursive: true, filter: (p) => !skip.has(path.basename(p)) })`. Hoy se
    copia tal cual cualquier `.env*` del genérico, en cualquier nivel. La cabecera
    (`:7`) dice «sin node_modules, .next ni .data». `grep -n "\.env" scripts/nuevo-nicho.mjs` da hoy 0 líneas.
  - `scripts/nuevo-nicho.test.mjs` (runner de Node, `node --test`) tiene un solo caso, C17, con la carpeta de prueba
    `capausuario_nicho_pruebamontaje`, que borra en `before` y `after`. No crea ningún `.env*`.
  - Hoy no hay ningún `.env*` en `capausuario_nicho_generico/` (Glob `capausuario_nicho_generico/**/.env*`: 0 archivos).
    En el PC de un desarrollador sí puede haberlo, y por eso la prueba crea los suyos.
  - **El gate no corre esta prueba:** `pnpm test` es `pnpm -r test` (`package.json:9`, solo paquetes del workspace) y
    `test:hooks` solo corre `.claude/hooks` y `scripts/fabrica` (`package.json:11`). Lo midió el revisor-riesgo de #27
    (`.fabrica/tareas/27/aprendizajes/07-revisor-riesgo.json`).
  - La guardia de comandos (`.claude/hooks/guardia-comandos.mjs:434,449`) abre el script que corre un comando y lo
    bloquea si una línea tiene `readFileSync`, `readFile`, `createReadStream`, `openSync`, `loadEnvFile` u `open` seguido, a menos de 80
    caracteres, de un texto que termina en `.env` o en `.env.<algo>` (salvo `.env.example`). Ver §6.
- **Specs hermanas de la tanda:** con `Grep "→ #63"` en `.fabrica/tareas/63/01-spec-*.md`, lo único que otra spec deja a esta
  es «`scripts/nuevo-nicho.mjs`» (`01-spec-RF-28.md:90`, `01-spec-RF-24.md:82`), y eso es el SÍ de esta spec. `01-spec-RF-14.md:59` lo deja
  a esta spec. `01-spec-INT-1.md:242-246` (C14) corre `node --test scripts/nuevo-nicho.test.mjs` y luego `git status` sobre
  `capausuario_nicho_generico` y `capausuario_nicho_pruebasinenv`, y cita RF-35 · C1–C3. Por eso se mantienen la numeración
  y el nombre de la carpeta de prueba.

## 3. Alcance
**SÍ**
- `scripts/nuevo-nicho.mjs` no copia al nicho nuevo ningún archivo ni carpeta cuyo nombre (el último tramo de la ruta)
  empiece con `.env`, ni en la raíz del genérico ni en una subcarpeta. Eso incluye `.env.example` (Respuesta RF-35 · P1).
  Lo demás se copia igual que hoy.
- El script no modifica, no mueve y no borra los `.env*` del genérico, y no lee su contenido.
- La cabecera del script nombra `.env*` entre lo que no se copia.
- `scripts/nuevo-nicho.test.mjs` suma un caso que crea en el genérico cuatro `.env*` de mentira (uno de ellos un
  `.env.example`). El caso corre el script con un nombre de nicho propio y comprueba que la carpeta nueva no trae ningún `.env*`.
- La prueba no deja rastro: borra los archivos que creó y la carpeta del nicho de prueba, también si falla una aserción.
  Si el genérico ya tenía un `.env` o un `.env.example` antes de correr, la prueba no lo escribe, no lo lee y no lo borra.

**NO**
- Cambiar el resto del filtro (`node_modules`, `.next`, `.data`, `next-env.d.ts`, `tsconfig.tsbuildinfo`), el ajuste de
  `package.json`, la cookie de `middleware.ts` o el esqueleto de `lib/pack.ts`.
- Dejar de copiar `railway.json` del genérico (lo anotó #27 en `bloques/1/03-construccion.md`, pero el pedido no lo pide).
- Cambiar el caso C17, su carpeta `capausuario_nicho_pruebamontaje` o el `before` que la borra (la sugerencia viene del mismo
  hallazgo de #27 y el pedido no la pide: §8).
- Sumar la prueba al gate (`package.json`, `.github/`, `gate.liviano`): es riesgo alto y lo decide `<responsable>` (§8).
- Tocar `capausuario_nicho_generico/` o `capausuario_nicho_juridico/` en el repo o `.gitignore`, o crear un
  `.env.example` versionado.
- Alta de operador (→ #63 RF-14, bloque 5 · Spec §1.5 · `01-spec-RF-14.md` §3 SÍ) y lo demás de la tanda (bloques 1–4,
  `issue.md:19-28`).
- Una dependencia nueva (`issue.md:34`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `scripts/nuevo-nicho.mjs` | modificar | El filtro de `cpSync` excluye todo nombre que empiece con `.env` (también `.env.example`), y la cabecera lo dice |
| `scripts/nuevo-nicho.test.mjs` | modificar | Casos C1 y C2 (runner de Node), con su carpeta de prueba `capausuario_nicho_pruebasinenv` |

## 5. Criterios de aceptación
**Estándar.** Toda tarea los cumple. Los mide `node scripts/fabrica/alcance.mjs verificar 63` y no se repiten abajo:
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Datos comunes.** `G` = `capausuario_nicho_generico`. Cada archivo de mentira tiene una sola línea,
`PRUEBA_NUEVO_NICHO=valor-de-mentira` (inventada y sin nombre de secreto). Son cuatro:
- `G/.env` y `G/.env.example`: cada uno se crea solo si no existía antes de la prueba. La prueba lo comprueba con `existsSync` antes
  de crear nada y anota el resultado de cada uno.
- `G/.env.nuevo-nicho-prueba` y `G/lib/.env.nuevo-nicho-prueba`: se crean siempre.

La carpeta del nicho de prueba es `capausuario_nicho_pruebasinenv` (nombre `pruebasinenv`, producto «Producto de prueba»,
puerto `3998`). Los dos casos van en `scripts/nuevo-nicho.test.mjs`, después de C17, y corren en ese orden (C1 y luego C2).

- **C1** · Dado `G` con los cuatro archivos de mentira de arriba y sin la carpeta `capausuario_nicho_pruebasinenv` · Cuando
  se corre `node scripts/nuevo-nicho.mjs pruebasinenv "Producto de prueba" 3998` desde la raíz · Entonces:
  - el proceso termina con código 0;
  - la carpeta `capausuario_nicho_pruebasinenv` existe con `package.json` (su `name` es `capausuario_nicho_pruebasinenv`),
    `middleware.ts` y `lib/pack.ts`;
  - al recorrer esa carpeta de forma recursiva (con `readdirSync(…, { recursive: true })` o equivalente, sin abrir
    archivos) no aparece **ninguna** entrada cuyo último tramo empiece con `.env`; en particular, `existsSync` da `false` para
    `capausuario_nicho_pruebasinenv/.env.example`;
  - después de correr el script siguen existiendo en `G` (`existsSync`) `G/.env`, `G/.env.example`,
    `G/.env.nuevo-nicho-prueba` y `G/lib/.env.nuevo-nicho-prueba`.

  · **Respuesta:** issue.md §Respuestas RF-35 · P1 (`.env.example` tampoco se copia)
  · **Verifica:** `node --test scripts/nuevo-nicho.test.mjs` › «C1 · el nicho nuevo no copia los .env del genérico»
  (hoy falla: el filtro de `scripts/nuevo-nicho.mjs:33-34` copia los cuatro)
- **C2** · Dado que C1 terminó, pasara o fallara · Cuando corre C2 · Entonces:
  - `existsSync` da `false` para `G/.env.nuevo-nicho-prueba`, `G/lib/.env.nuevo-nicho-prueba` y `capausuario_nicho_pruebasinenv`;
  - para `G/.env` y para `G/.env.example`, cada uno por separado, `existsSync` da `false` si la prueba lo creó y `true` si ya
    existía antes de C1. La prueba nunca escribe, lee ni borra un `G/.env` o un `G/.env.example` que ya existía;
  - la limpieza de C1 va en un `finally` dentro de C1, así que corre también si falla una aserción de C1.

  · **Verifica:** `node --test scripts/nuevo-nicho.test.mjs` › «C2 · la prueba no deja rastro ni toca un .env real»
- **C3** · Dado el cambio de C1 y C2 · Cuando se corre `node --test scripts/nuevo-nicho.test.mjs` desde la raíz · Entonces:
  - termina con código 0 y su resumen dice `# pass 3` y `# fail 0` (C17, C1 y C2);
  - después, `git status --porcelain --untracked-files=all -- capausuario_nicho_generico capausuario_nicho_pruebasinenv capausuario_nicho_pruebamontaje`
    no imprime nada. Así se ve que no quedó ningún archivo de la prueba: `.env.example` y `.env.nuevo-nicho-prueba` no están en
    `.gitignore`, de modo que un resto aparecería.

  · **Verifica:** los dos comandos de arriba. No es vitest: el archivo usa el runner de Node, como C17 de #27. El gate no lo
  corre (§2), así que lo corre el auditor
- **C4** · Dado `scripts/nuevo-nicho.mjs` y `scripts/nuevo-nicho.test.mjs` · Cuando se buscan el filtro, la cabecera y
  las lecturas · Entonces:
  - `grep -n "\.env" scripts/nuevo-nicho.mjs` da al menos 2 líneas (hoy 0): una entre las líneas 1 y 10, donde la cabecera
    dice que no copia `.env*`, y otra en el filtro de `cpSync`;
  - `grep -nE "(readFileSync|readFile|createReadStream|openSync|loadEnvFile)[^;]*\.env" scripts/nuevo-nicho.mjs scripts/nuevo-nicho.test.mjs`
    no imprime nada: ninguno de los dos archivos lee un `.env*`, `.env.example` incluido, y la guardia de comandos no bloquea correrlos.

  · **Verifica:** los dos `grep` de arriba. Diff del bloque para el auditor:
  `git diff origin/dev...HEAD -- 'scripts/nuevo-nicho.mjs' 'scripts/nuevo-nicho.test.mjs' ':(exclude).fabrica'`

Comando del bloque (solo Node, sin dependencias ni red): `node --test scripts/nuevo-nicho.test.mjs`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** no hay escrituras en la base, en el orquestador ni en Mercado Pago. La prueba escribe y borra
  archivos temporales dentro del repo (los `G/.env*` de mentira y `capausuario_nicho_pruebasinenv/`). Nunca toca un `G/.env`
  ni un `G/.env.example` que ya existía, y no lee su contenido. El `.env.local` de la nube (`.claude/hooks/doppler-env.mjs`)
  está en la raíz del repo, fuera de `G`: ni el script ni la prueba lo nombran.
- **Riesgo de seguridad:** el contenido de mentira no lleva nombres de secreto (`TOKEN`, `SECRET`, `PASSWORD`…), que el
  guardia y CE2 buscan. Ni el script ni la prueba imprimen el contenido de un `.env*`.
- **Riesgo de la guardia de comandos:** `.claude/hooks/guardia-comandos.mjs:434,449` bloquea `node --test
  scripts/nuevo-nicho.test.mjs` y `node scripts/nuevo-nicho.mjs` si una línea del archivo tiene `readFileSync`,
  `readFile`, `createReadStream`, `openSync`, `loadEnvFile` u `open` y, a menos de 80 caracteres, un texto que termina en `.env`
  o en `.env.<algo>`. Por eso, con esas rutas, la prueba usa solo `existsSync`, `writeFileSync`, `rmSync` y `readdirSync`
  (rutas armadas con `path.join` en su propia línea), y el script no las lee (C4). Si el constructor o el probador ven
  «leer un archivo .env desde código expone secretos», corrigen el archivo y no rodean la guardia.
- **Riesgo de que nadie corra la prueba:** el gate no corre `scripts/*.test.mjs` (§2). La corren el constructor, que lo anota
  en `03-construccion.md`, el auditor (C3) e INT-1 · C14. Sumarla al gate queda en §8.
- **Nivel esperado del bloque: bajo** según `scripts/fabrica/riesgo.mjs`: `scripts/nuevo-nicho.mjs` no está en
  `riesgo.reglas_proyecto` de `factory.config.json` ni en la lista alta. El revisor-riesgo de #27 lo juzgó **alto** porque el
  script reescribe la cookie del `middleware.ts` de cada nicho nuevo (`.fabrica/tareas/27/07-riesgo.json`), y el bloque
  podría heredar ese juicio. La tanda entera queda **alta** por los bloques 1–4 (`capabase_core/src/{engine,api,cobro,tareas,plataforma}/**`).
  En este bloque subiría el nivel tocar `package.json` (sumar la prueba a un script) o `.gitignore`, y los dos están en el NO.
- **S1** · «`.env*`» quiere decir que el último tramo de la ruta empieza con `.env`, como hace el resto del filtro, que
  compara `path.basename`. Vale para cualquier nivel. Fuente: `issue.md:30` («nunca copia `.env*`») y
  `scripts/nuevo-nicho.mjs:34`. Que incluye `.env.example` ya no es supuesto: lo fija la Respuesta RF-35 · P1 (`issue.md:53`, C1).
- **S2** · Si `G/.env` o `G/.env.example` no existen, la prueba los crea de mentira. Si ya existen, el archivo real hace ese
  papel: C1 comprueba igual que no se copió, y la prueba no lo toca. Los otros dos archivos (`.env.nuevo-nicho-prueba` en
  la raíz de `G` y en `G/lib/`) cubren un `.env*` con sufijo y uno en una subcarpeta. Fuente: `issue.md:30` y `stack-app` §Doppler.

## 7. Preguntas abiertas
Ninguna. La única (P1, `.env.example`) la contestó `issue.md:53`, y la respuesta está aplicada en C1.

## 8. Fuera de la Spec
- Sumar `scripts/*.test.mjs` a un paso del gate (por ejemplo, un script `test:scripts` en `package.json`). Hoy ninguna
  verificación automática corre `scripts/nuevo-nicho.test.mjs`. Toca `package.json` (riesgo alto). Lo propuso el
  revisor-riesgo de #27 (`.fabrica/tareas/27/aprendizajes/07-revisor-riesgo.json`) y lo decide smorales-ia.
- Que la prueba falle en `before` si la carpeta de prueba ya existe, en vez de borrarla con `rmSync` forzado (sugerencia de
  `revisor-seguridad-04` de #27). El pedido no la pide.
- Que `nuevo-nicho.mjs` deje de copiar `railway.json` del genérico (anotado en #27). El pedido no lo pide.
- RF-35 no nombra `.env*` ni `.env.example`. La regla viene de `issue.md:30` y de la Respuesta `issue.md:53`. Si debe quedar
  en la Spec, entra en la próxima versión de §1.9 (lo decide smorales-ia).
