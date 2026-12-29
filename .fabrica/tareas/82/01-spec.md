# Spec · tarea 82 · Contrato de conversión con el embudo: conservar `l` en /crear-cuenta y avisar al embudo

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, paquete `capa_estructura_sass/` y textos legales del nicho jurídico) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #82

Spec reescrita entera con las «Respuestas» del issue (`issue.md:30-50`, DF-047). La versión anterior estaba bloqueada
por P1; P1 a P6 ya tienen respuesta y salen de §7.

## 1. Objetivo
Cuando una cuenta que llegó desde el embudo de venta (trae el token `l` del enlace de entrada) se crea, paga su primer
plan o se le cierra la cancelación, el núcleo avisa al embudo con un `POST` firmado, para que el embudo una el lead con la
cuenta. Una cuenta sin `l` no manda nada. La política de privacidad del nicho jurídico y la base técnica del núcleo pasan
a decirlo. Quien crea la cuenta no ve ningún cambio en el alta ni en el pago, aunque el embudo falle.

## 2. Contexto (fuentes)
- **Pedido (`issue.md`):** `:14` (contrato: ruta, cuerpo, firma `X-Iapro-Firma`, variables, sin variables no se envía,
  nombre del SaaS por variable, `fetch` simulado) · `:18` (la ruta del embudo es idempotente por `saas + evento +
  idExterno`, tolerancia de 300 s, escribe en HubSpot y Supabase) · `:20` (503 mientras falte el secreto en el embudo; el
  secreto lo pone el responsable a mano) · `:24-26` (las tres condiciones: `l` tal cual en `token`; `privacidadAceptadaEn`
  en los tres eventos, sin él 422; no reintentar un 4xx, reintentar 5xx o red 2 veces con espera) · `:28` (un fallo no
  rompe el alta ni el pago). Sin adjuntos.
- **Respuestas (`issue.md` §Respuestas):** P1 (`:34-40`: solo las cuentas que guardaron `l`; se cambian `lib/legal.ts` y
  `capabase_core/docs/PRIVACIDAD.md`; qué dice la política; el sitio de ventas y su gestión de contactos por categoría;
  relación con #89; «Versión preliminar» se mantiene; sin `l` o con `l` de más de 2 048 caracteres, no hay aviso) · P2
  (`:44`) · P3 (`:45`) · P4 (`:46`) · P5 (`:47`) · P6 (`:48`) · fila de la Spec aprobada (`:50`).
- **Spec §1.9** RF-36 (crear cuenta) · RF-35 (las rutas comunes se re-exportan en los nichos). **Spec §1.12** RF-55
  (crear cuenta guarda versión y fecha de los términos y la privacidad: de ahí sale `privacidadAceptadaEn`; textos en
  borrador con «Versión preliminar»). **§1.6** RF-18 (el pago confirmado se aplica en un solo lugar) · RF-24
  (`suspendida (cancelacion)` al vencer el período cancelado). **§1.1** RN-09 (sin proveedor configurado el sistema
  funciona igual: el issue la cita como analogía; RN-09 trata del correo y del pago, no del embudo). Sin ⚠ en el mapa
  para estos IDs. El aviso al embudo no tiene RF ni RN en la Spec (ver §8).
- **Código medido (FA-48), 29-dic-2026:** nada del embudo existe (Grep `EMBUDO|CONVERSION_HMAC|utm_|origen=embudo|conversion`
  fuera de `.fabrica/`: solo `pnpm-lock.yaml`, `.claude/skills/fabrica/SKILL.md` y `capabase_core/src/render/blocks.ts`,
  ninguno del embudo). `capa_estructura_sass/src/rutas/crear-cuenta.tsx:11` recibe `searchParams` y no lo usa; arma el
  botón de Google con `hrefInicioGoogle(process.env, { volver })` (`:12`), que ya acepta más claves en su consulta
  (`acceso/boton-google.tsx:13-14`). El `register` del SDK lo llama `PaginaCrearCuenta` (`acceso/paginas.tsx:276`). El
  alta: `POST auth/register` (`api/handler.ts:423-432`) → `register` (`engine/capabase.ts:876-883`) → `createAccount`
  (`:889-915`, llama `suscripciones.crearPrueba`). Con Google: `GET auth/google` guarda el inicio en una cookie firmada
  (`handler.ts:401-407`, `auth/google.ts:46-55` y `:90-92`), la vuelta deja el alta pendiente en otra cookie firmada
  (`handler.ts:355-356`, `auth/google.ts:206-215`) y `POST auth/google/cuenta` crea la cuenta (`handler.ts:410-422`,
  `engine/capabase.ts:1067-1069`). La fecha de aceptación vive en `User.terminos.fecha` (`engine/capabase.ts:857-863`, al
  segundo) solo con `pack.legal`: la tiene el jurídico (`capausuario_nicho_juridico/lib/pack.ts:556`) y no el genérico.
  Primer pago: `cobro/aplicar.ts:109-156` (`confirmado`, tras `pagoConfirmado` con `calzo`); el pago manual de la consola
  entra por el mismo camino (`plataforma/acciones.ts:99-105`). Cancelación cerrada: `cobro/cambios.ts:140-147`
  (`cerrarCancelacionVencida`, tras `suscripciones.cerrarCancelacion`, `suscripciones.ts:353`), único llamador
  `cobro/morosidad.ts:197`, que le pasa deps con `store`.
- **Texto legal actual:** `capausuario_nicho_juridico/lib/legal.ts:76-86` («Para qué los usamos» termina en «No los
  usamos para otro fin.»; «Quién más los procesa» no nombra al sitio de ventas) y `:17-19` (`version: "0.1"`, `fecha:
  "2026-12-22"`, `preliminar: true`). `capabase_core/docs/PRIVACIDAD.md:12-13` («no los usa para otro fin») y `:31` (fila
  Organización). La prueba `capausuario_nicho_juridico/lib/retencion.test.ts:95-96` fija `version` y `fecha`.
- **Reglas:** RO-110 (cuerpo acotado: `POST auth/register` usa `body()` sin tope, «resto conocido» de la regla) · RO-118
  (sin rutas nuevas) · RO-86 / RN-12 (datos inventados en las pruebas).
- **Skills:** `reglas-proyecto` (núcleo para lo que sirve a todos los nichos; pruebas del núcleo en `capabase_core/test/`;
  texto legal que promete solo lo que el código hace) · `stack-app` §Doppler (el secreto solo en Doppler; su nombre en la
  documentación de variables) y §Sentry (log con el status, nunca el cuerpo) · `plataforma-datos` (los estados solo los
  cambia `suscripciones.ts`: el aviso se dispara después, sin cambiar estados; la marca nueva no es de la suscripción).
- **Pedidos hermanos:** #89 (`issue.md:38`) reescribe `capausuario_nicho_juridico/lib/legal.ts`; su spec no está en este
  árbol de trabajo y este agente no corre `git` (rama remota `fabrica/89-terminos-privacidad-textos-portada`), así que se
  escribe para las dos bases (S9). La ruta del embudo es de `smorales-ia/sitio_embudo_venta` (PR #126), que no se lee
  desde aquí. Grep `→ #82` en las demás specs: solo esta.

## 3. Alcance
**SÍ**
- `/crear-cuenta?l=<token>` lleva `l` tal cual hasta el alta, con contraseña y con Google; la empresa lo guarda sin
  decodificarlo ni recortarlo. Un `l` vacío o de más de 2 048 caracteres no se guarda y la cuenta se crea igual
  (Respuesta P1).
- Un módulo del núcleo que arma el cuerpo, firma con `X-Iapro-Firma`, envía y reintenta (2 reintentos ante 5xx o red,
  ninguno ante 4xx), deja un log sin el cuerpo y nunca lanza.
- Solo para una empresa que guardó `l` (Respuesta P1): `cuenta_creada` al crear la cuenta (con contraseña y con Google),
  `plan_contratado` al primer pago confirmado que calza, con `plan` = id del plan (Respuesta P4), y `cuenta_cancelada`
  cuando la cancelación pasa a `suspendida (cancelacion)` (Respuesta P2); en los tres, `privacidadAceptadaEn`.
- Con un pack sin términos (nicho genérico) no se manda ningún aviso (Respuesta P3).
- Sin `EMBUDO_URL`, `CONVERSION_HMAC_SECRET` o `EMBUDO_SAAS` (Respuesta P6), ninguna llamada al embudo y el alta, el pago
  y el cierre responden igual.
- La política de privacidad del nicho jurídico (`lib/legal.ts`) dice el aviso con el texto de la Respuesta P1 y nombra
  al sitio de ventas y su gestión de contactos entre quienes procesan los datos; «Versión preliminar» se mantiene.
- `capabase_core/docs/PRIVACIDAD.md` dice el aviso (finalidad, qué se envía, a quién por categoría) y que la organización
  guarda el token.
- Las tres variables anotadas (sin valores) en `capa_estructura_sass/01-diseno-construccion.md` §15,
  `capabase_core/README.md` §Variables de entorno y `docs/brain/despliegue.md`.

**NO**
- Cambiar la Spec (`docs/_md/`): la fila aprobada (`issue.md:50`) la sube una sesión aparte, como en #63 RF-18 (ver §7 P1).
- Guardar o enviar `origen` y `utm_*` (Respuesta P5).
- Avisar al embudo en otros cambios de estado (fin de prueba, impago, suspensión del operador), en la baja de la empresa
  (`DELETE /api/org`, Respuesta P2), en la cancelación pedida (`POST account/cancel`, marca `cancelarAlFinal`) o en cada
  renovación.
- Subir `version`, cambiar `fecha` o `preliminar` de los textos legales (S8), ni tocar los términos, «Qué datos
  guardamos» u otra sección de la política fuera de las dos que nombra C15.
- Rutas nuevas del handler, pantallas nuevas, textos visibles nuevos en pantallas, dependencias nuevas, `package.json`,
  `.github/`, Sentry para estos fallos (basta el log, `issue.md:26`).
- Cambiar `suscripciones.ts`: el aviso va después del cambio de estado, en quien lo llama.
- Acotar el cuerpo de `POST auth/register` (`body()` sin tope): es el «resto conocido» de RO-110, con su propio pedido
  (`api/json-publico-sin-tope`).
- Poner el secreto en Railway o en Doppler (lo hace el responsable a mano, `issue.md:20`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/embudo/conversion.ts` | crear | config de las 3 variables, cuerpo, firma `t=<unix>,v1=<hex>`, envío con reintentos y log; nunca lanza |
| `capabase_core/test/embudo-conversion.test.ts` | crear | pruebas de C1–C3 y C5–C14 con `fetch` simulado, `MemoryStore` y datos inventados |
| `capabase_core/src/types.ts` | modificar | campo opcional de la empresa con el token del embudo y la marca del primer plan avisado |
| `capabase_core/src/engine/capabase.ts` | modificar | `register` y `crearCuentaConGoogle` reciben y guardan el token; disparan `cuenta_creada` sin esperar |
| `capabase_core/src/api/handler.ts` | modificar | `POST auth/register` y `GET auth/google` leen `l`; `POST auth/google/cuenta` lo toma del alta pendiente |
| `capabase_core/src/auth/google.ts` | modificar | el inicio y el alta pendiente conservan `l` (cookies firmadas) |
| `capabase_core/src/client.ts` | modificar | `register` acepta `l` opcional |
| `capabase_core/src/cobro/aplicar.ts` | modificar | `plan_contratado` tras el primer pago confirmado que calza |
| `capabase_core/src/cobro/cambios.ts` | modificar | `cuenta_cancelada` tras `cerrarCancelacion` |
| `capa_estructura_sass/src/rutas/crear-cuenta.tsx` | modificar | lee `l` de `searchParams` y lo pasa a la página y a la consulta del inicio con Google |
| `capa_estructura_sass/src/acceso/paginas.tsx` | modificar | `PaginaCrearCuenta` manda `l` en `register` |
| `capa_estructura_sass/src/rutas/crear-cuenta.test.tsx` | crear | prueba de C4 |
| `capausuario_nicho_juridico/lib/legal.ts` | modificar | política de privacidad: aviso al sitio de ventas y su procesamiento por categoría |
| `capausuario_nicho_juridico/lib/legal.test.ts` | crear | prueba de C15 |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | §1 aviso al sitio de ventas y §2 fila Organización con el token |
| `capa_estructura_sass/01-diseno-construccion.md` | modificar | §15: `EMBUDO_URL`, `CONVERSION_HMAC_SECRET`, `EMBUDO_SAAS` sin valores |
| `capabase_core/README.md` | modificar | §Variables de entorno: las tres |
| `docs/brain/despliegue.md` | modificar | tabla de variables: las tres, el secreto «Doppler» |

Si otro archivo hace falta (p. ej. `capa_estructura_sass/src/acceso/form-crear-cuenta.tsx` o `cobro/morosidad.ts`), el
constructor lo avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (los mide `node scripts/fabrica/alcance.mjs verificar 82`; no se repiten abajo): CE1 el diff solo trae
archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3 `brain:check` sin errores ·
CE4 no aplica.

**Datos comunes** (inventados, RO-86): `vi.stubEnv` con `EMBUDO_URL=https://embudo.prueba.test`,
`CONVERSION_HMAC_SECRET=secreto-falso-de-prueba` y `EMBUDO_SAAS=escritura`; reloj fijo en `2027-01-10T12:00:00.000Z`
(`t = 1799582400`); `fetch` simulado que anota método, URL, cabeceras y cuerpo; pack con `legal` versión `0.1`; Ana
(`ana@prueba.test`) crea «Empresa Prueba» con `l = "tok.Prueba-123_abc"` y acepta los términos. «Aviso» = una llamada
`POST https://embudo.prueba.test/api/conversion`.

**Del cambio:**
- **C1** · Dado los datos comunes · Cuando Ana hace `POST /api/auth/register` con `{ orgName, name, email, password,
  aceptaTerminos: true, l: "tok.Prueba-123_abc" }` · Entonces responde 201 y hay exactamente 1 aviso, con cabecera
  `content-type: application/json`, cuyo cuerpo JSON es igual (`toEqual`) a `{ saas: "escritura", evento: "cuenta_creada",
  idExterno: <id de la empresa de la sesión>, email: "ana@prueba.test", token: "tok.Prueba-123_abc", privacidadAceptadaEn:
  "2027-01-10T12:00:00.000Z" }` (sin `plan`, `origen` ni `utm_*`) · **Respuesta:** issue.md §Respuestas P1, P5 y P6
  · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C1 · crear cuenta con l avisa cuenta_creada con el token tal cual»
- **C2** · Dado los datos comunes salvo que Ana crea la cuenta sin `l` · Cuando se hace `POST /api/auth/register`, después
  se aplica su primer `pago_confirmado` que calza y después se cierra su cancelación vencida (tarea `cobros`) · Entonces el
  alta responde 201, la cuenta queda `activa` y luego `suspendida (cancelacion)`, y `fetch` no recibe ninguna llamada a
  `embudo.prueba.test` · **Respuesta:** issue.md §Respuestas P1 · **Verifica:**
  `capabase_core/test/embudo-conversion.test.ts` › «C2 · sin l no hay ningún aviso»
- **C3** · Dado los datos comunes · Cuando se crea una cuenta con `l` de 2 049 caracteres y otra (otro correo) con `l` de
  exactamente 2 048 caracteres · Entonces las dos responden 201; la primera no genera ningún aviso y su empresa no guarda
  el token; la segunda genera 1 aviso con `token` igual (`===`) a los 2 048 caracteres enviados · **Respuesta:** issue.md
  §Respuestas P1 («con `l` de más de 2 048 caracteres, no hay aviso») · **Verifica:**
  `capabase_core/test/embudo-conversion.test.ts` › «C3 · l de más de 2 048 caracteres no se guarda ni avisa»
- **C4** · Dado `/crear-cuenta` (`capa_estructura_sass/src/rutas/crear-cuenta.tsx`) renderizada con el ingreso con Google
  activo y `searchParams` `{ origen: "embudo", l: "tok.Prueba-123_abc", utm_source: "boletin" }`, y el `register` del SDK
  simulado · Cuando Ana completa el formulario y pulsa «Crear cuenta», y aparte se lee el `href` de «Continuar con
  Google» · Entonces `register` recibe un objeto con `l: "tok.Prueba-123_abc"` y sin las claves `origen` ni `utm_source`,
  y `new URL(href, "http://x").searchParams.get("l")` es `"tok.Prueba-123_abc"`; renderizada sin `l`, `register` recibe un
  objeto sin la clave `l` y el `href` no tiene el parámetro `l` · **Respuesta:** issue.md §Respuestas P5 · **Verifica:**
  `capa_estructura_sass/src/rutas/crear-cuenta.test.tsx` › «C4 · crear cuenta lleva l al alta y al inicio con Google»
- **C5** · Dado un alta con Google iniciada con `GET /api/auth/google?l=tok.Prueba-123_abc` y la vuelta simulada que deja
  el alta pendiente de `ana@prueba.test` · Cuando se hace `POST /api/auth/google/cuenta { orgName: "Empresa Prueba",
  aceptaTerminos: true }` · Entonces responde 201 y hay exactamente 1 aviso con `evento: "cuenta_creada"`, `token:
  "tok.Prueba-123_abc"` y `privacidadAceptadaEn: "2027-01-10T12:00:00.000Z"`; el mismo recorrido iniciado sin `l` no genera
  ningún aviso · **Respuesta:** issue.md §Respuestas P1 · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` ›
  «C5 · el alta con Google conserva l»
- **C6** · Dado el aviso de C1 · Cuando se lee su cabecera `X-Iapro-Firma` · Entonces es igual a `t=1799582400,v1=<hex>`
  con `<hex>` = `createHmac("sha256", "secreto-falso-de-prueba").update("1799582400." + <cuerpo enviado, tal cual>)
  .digest("hex")` · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C6 · firma HMAC de t y cuerpo»
- **C7** · Dado Empresa Prueba creada con `l`, en `prueba`, con planes `profesional` y `estudio` · Cuando se aplica un
  `pago_confirmado` que no calza (`operador_pago_sin_plan`), después su primer `pago_confirmado` que calza con el plan
  `profesional` y después un segundo `pago_confirmado` que calza del mes siguiente · Entonces, además del `cuenta_creada`,
  hay exactamente 1 aviso con `evento: "plan_contratado"`, `plan: "profesional"`, `token: "tok.Prueba-123_abc"`, `email:
  "ana@prueba.test"` e `idExterno` y `privacidadAceptadaEn` iguales a los de C1, enviado tras el pago que calzó
  · **Respuesta:** issue.md §Respuestas P4 · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C7 · solo el
  primer pago que calza avisa plan_contratado»
- **C8** · Dado Empresa Prueba creada con `l` y `activa` · Cuando se hace `POST /api/account/cancel` y, en otro caso, con
  `cancelarAlFinal: true` y `periodoFin` vencido corre la tarea `cobros` (`cerrarCancelacionVencida`), y en un tercer caso
  la admin hace `DELETE /api/org` con la confirmación correcta · Entonces solo el segundo caso genera un aviso: queda
  `suspendida (cancelacion)` y hay exactamente 1 aviso con `evento: "cuenta_cancelada"`, `token: "tok.Prueba-123_abc"` y
  `privacidadAceptadaEn` igual al de C1, sin `plan`; el primero y el tercero no generan ninguno más allá del
  `cuenta_creada` · **Respuesta:** issue.md §Respuestas P2 · **Verifica:** `capabase_core/test/embudo-conversion.test.ts`
  › «C8 · solo el cierre de la cancelación avisa cuenta_cancelada»
- **C9** · Dado un pack sin `legal` (como el genérico) y las tres variables puestas · Cuando Ana crea la cuenta con `l`,
  se aplica su primer pago que calza y se cierra su cancelación vencida · Entonces el alta responde 201 y `fetch` no
  recibe ninguna llamada a `embudo.prueba.test` · **Respuesta:** issue.md §Respuestas P3 · **Verifica:**
  `capabase_core/test/embudo-conversion.test.ts` › «C9 · sin términos en el pack no se avisa»
- **C10** · Dado `fetch` que responde 503, 503 y 503, y `console.error` espiado · Cuando se manda el aviso de C1 y se
  avanzan los temporizadores · Entonces hay exactamente 3 llamadas (1 + 2 reintentos) y la segunda no ocurre antes de
  1 000 ms; queda exactamente 1 línea de log que contiene `503` y `cuenta_creada`; ningún argumento de ningún log contiene
  `ana@prueba.test`, `tok.Prueba-123_abc` ni `secreto-falso-de-prueba` · **Verifica:**
  `capabase_core/test/embudo-conversion.test.ts` › «C10 · 5xx reintenta dos veces y deja log»
- **C11** · Dado `fetch` que la primera vez lanza `TypeError("fetch failed")` y la segunda responde 200 · Cuando se manda
  el aviso de C1 y se avanzan los temporizadores · Entonces hay exactamente 2 llamadas y ninguna línea de log de error ·
  **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C11 · error de red reintenta»
- **C12** · Dado `fetch` que responde 400, en otro caso 401 y en otro 422 · Cuando se manda el aviso de C1 en cada caso ·
  Entonces hay exactamente 1 llamada por caso y 1 línea de log con su status, sin `ana@prueba.test` ni
  `tok.Prueba-123_abc` · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C12 · 4xx no reintenta»
- **C13** · Dado `fetch` hacia el embudo que siempre lanza y que no resuelve antes de la respuesta · Cuando Ana hace
  `POST /api/auth/register` con `l` y, aparte, se aplica su primer `pago_confirmado` que calza · Entonces el alta responde
  201 con la sesión y el pago deja la cuenta `activa` con su aviso `pago_recibido`, igual que sin variables del embudo; la
  corrida de vitest no informa promesas rechazadas sin manejar · **Verifica:** `capabase_core/test/embudo-conversion.test.ts`
  › «C13 · un embudo caído no rompe el alta ni el pago»
- **C14** · Dado, en tres casos, sin `EMBUDO_URL`, sin `CONVERSION_HMAC_SECRET` y sin `EMBUDO_SAAS` · Cuando Ana crea la
  cuenta con `l`, se aplica su primer pago que calza y se cierra su cancelación vencida · Entonces `fetch` no recibe
  ninguna llamada a `embudo.prueba.test` y las tres acciones dejan el mismo estado que en C1, C7 y C8 · **Respuesta:**
  issue.md §Respuestas P6 · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C14 · sin variables no se envía nada»
- **C15** · Dado `TEXTOS_LEGALES` de `capausuario_nicho_juridico/lib/legal.ts` construido · Cuando la prueba recorre las
  secciones de `privacidad` · Entonces (a) la sección cuyo `titulo` contiene «Para qué» tiene un párrafo igual a «Si
  llegaste desde nuestro sitio de ventas, le avisamos a ese sitio cuando creas la cuenta, contratas un plan o se cierra tu
  cancelación. Enviamos tu correo, el plan, el identificador de la cuenta y la fecha en que aceptaste la política, para
  unirlo con el contacto que ya nos habías dejado. No enviamos documentos, operaciones ni datos de tus clientes. Si no
  llegaste desde ahí, no se envía nada.»; (b) la sección cuyo `titulo` contiene «Quién más» tiene un párrafo que contiene
  «Si llegaste desde nuestro sitio de ventas, también los procesan ese sitio y su sistema de gestión de contactos.»; (c)
  todo párrafo de `privacidad` que contiene «otro fin» contiene también «sitio de ventas»; (d) ningún párrafo de
  `privacidad` contiene `HubSpot` ni `Supabase`; y `TEXTOS_LEGALES.preliminar` es `true` · **Respuesta:** issue.md
  §Respuestas P1 (`:35-38`) · **Verifica:** `capausuario_nicho_juridico/lib/legal.test.ts` › «C15 · la política dice el
  aviso al sitio de ventas»
- **C16** · Dado §4 construido · Cuando se revisa el diff de los textos legales · Entonces
  `git diff origin/dev...HEAD -- 'capausuario_nicho_juridico/lib/legal.ts' ':(exclude).fabrica'` no tiene ninguna línea
  agregada ni quitada (que empiece con `+` o `-`, sin contar `+++`/`---`) que contenga `version:`, `fecha:` o
  `preliminar:`, y `pnpm --filter capausuario_nicho_juridico exec vitest run lib/retencion.test.ts` sigue en verde
  · **Respuesta:** issue.md §Respuestas P1 («El aviso "Versión preliminar" se mantiene») · **Verifica:** los dos comandos
  de arriba, el de diff y el de vitest (S8)
- **C17** · Dado §4 construido · Cuando se busca en `capabase_core/docs/PRIVACIDAD.md` · Entonces
  `grep -c "otro fin, salvo el aviso al sitio de ventas" capabase_core/docs/PRIVACIDAD.md` imprime `1` (en §1, la frase en
  una sola línea), `grep -c "Aviso al sitio de ventas" capabase_core/docs/PRIVACIDAD.md` imprime 1 o más (una viñeta de §1
  que dice los tres eventos, que solo sale con `l`, los campos enviados y que lo reciben el sitio de ventas y su sistema de
  gestión de contactos), `grep -c "^| Organización |.*sitio de ventas" capabase_core/docs/PRIVACIDAD.md` imprime `1` y
  `grep -cE "HubSpot|Supabase" capabase_core/docs/PRIVACIDAD.md` imprime `0` · **Respuesta:** issue.md §Respuestas P1
  (`:35` y `:37`) · **Verifica:** los cuatro `grep` (hoy imprimen 0, 0, 0 y 0; los tres primeros deben cambiar)
- **C18** · Dado §4 construido · Cuando se busca · Entonces cada uno de `grep -c "EMBUDO_SAAS"
  capa_estructura_sass/01-diseno-construccion.md`, `grep -c "CONVERSION_HMAC_SECRET" capabase_core/README.md` y
  `grep -c "EMBUDO_URL" docs/brain/despliegue.md` imprime 1 o más, y `grep -n "escritura" capabase_core/src/embudo/conversion.ts`
  no imprime nada (el nombre del SaaS sale de la variable, `issue.md:14`) · **Verifica:** los cuatro `grep`; diff para el
  auditor: `git diff origin/dev...HEAD -- 'capabase_core/src/embudo/conversion.ts' 'capabase_core/src/cobro/aplicar.ts' 'capabase_core/src/cobro/cambios.ts' 'capabase_core/src/engine/capabase.ts' ':(exclude).fabrica'`

No hay mutación nueva en pantalla: el botón «Crear cuenta» sigue con su Regla D actual (RF-36) y no cambia ningún texto
visible de las pantallas. No hay mensaje de error nuevo para la persona: un fallo del aviso solo deja log (C10–C13).

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible fuera del repo):** cada aviso escribe en HubSpot y en Supabase del embudo (`issue.md:18`)
  y no se borra desde aquí. Por eso solo sale con `l` (C2) y con términos aceptados (C9). Las pruebas usan `fetch`
  simulado (solo `https://embudo.prueba.test`), `MemoryStore` y datos inventados; nunca el embudo real. En la base del
  SaaS la escritura nueva es el token y la marca del primer plan avisado en la empresa (`orgs`): se borran con la baja.
- **Riesgo de seguridad:** el secreto solo en Doppler (`stack-app` §Doppler); el log nunca lleva cuerpo, correo, token ni
  secreto (`stack-app` §Sentry, C10, C12). El token `l` se guarda como dato opaco y acotado (2 048).
- **Riesgo legal:** el texto de la política lo fija la Respuesta P1; la skill `reglas-proyecto` §Mensajes exige que solo
  prometa lo que el código hace: C1 (`toEqual`, sin otros campos), C2 y C9 lo amarran.
- **Nivel esperado: alto.** `capabase_core/src/api/**`, `src/auth/**`, `src/engine/**` y `src/cobro/**` son alto en
  `riesgo.reglas_proyecto` de `factory.config.json` (y skill `reglas-proyecto` §revisor-riesgo). Sin auto-merge.
- **Reserva de archivos:** hay ramas remotas abiertas de #89 (`lib/legal.ts`, `issue.md:38`), #46 (topes de rutas de
  internet, puede tocar `api/handler.ts`) y #90 (baja y cobro, puede tocar `cobro/`); si comparten un archivo de §4, los
  frenos deciden quién espera (`referencia.md` §Frenos).
- **S1** · `idExterno` = id de la empresa: une los tres eventos de una cuenta (`issue.md:18`, idempotencia por `idExterno`).
- **S2** · «Primer pago» = el primer `pago_confirmado` que calza de la empresa (con pasarela o manual de la consola); uno
  que no calza (`operador_pago_sin_plan`) no avisa ni cuenta. Se recuerda con una marca en la empresa, no en la
  suscripción (skill `plataforma-datos`: las marcas de la suscripción dicen qué transición las lee). Si se repitiera, el
  embudo lo absorbe (`issue.md:18`).
- **S3** · `email` y `privacidadAceptadaEn` = correo y `terminos.fecha` de la persona admin más antigua de la empresa (quien
  la creó), al momento del aviso. Sin esa fecha no se envía (Respuesta P3; sin el campo el embudo respondería 422,
  `issue.md:25`) y no se inventa una (ADR-010).
- **S4** · El tope de 2 048 caracteres de `l` lo fija la Respuesta P1; uno más largo no se guarda porque recortarlo lo
  rompe (`issue.md:24`). Un `l` que no es texto o es vacío cuenta como «sin `l`».
- **S5** · Esperas de los reintentos: 1 s y 2 s; cada intento con un tope de 10 s, que cuenta como error de red. El envío
  no se espera en la respuesta (`void`, `issue.md:28`).
- **S6** · `EMBUDO_SAAS` (Respuesta P6) no es secreta: va en el panel de Railway; `CONVERSION_HMAC_SECRET` sí (Doppler
  `dev` y `prd`, `issue.md:14`).
- **S7** · El `l` del alta con Google viaja en las cookies firmadas del inicio y del alta pendiente (10 minutos), no en
  la URL de vuelta: así no se pierde en el ida y vuelta (`issue.md:24`).
- **S8** · Los textos legales cambian sin subir `version` ni cambiar `fecha`: siguen `preliminar: true` y los sube el
  responsable al aprobarlos (`legal.ts:2-5`); así lo hicieron #66 RF-75 y #67 RF-77 (S19 de su spec), y la Respuesta P1
  pide mantener «Versión preliminar».
- **S9** · Base de `lib/legal.ts` (Respuesta P1, `issue.md:38`): si #89 ya entró a `dev` al construir, los dos textos de
  C15 se agregan sobre su versión, en sus secciones equivalentes; si no, sobre la actual (`legal.ts:76-86`), y el párrafo
  de `:78` pasa a nombrar el aviso, p. ej. «…responder los mensajes de contacto, cobrar tu plan y, si llegaste desde
  nuestro sitio de ventas, avisarle a ese sitio. No los usamos para otro fin.». C15 vale igual en las dos bases mientras
  #89 conserve títulos con «Para qué» y «Quién más»; si no, el constructor lo avisa antes (FA-128).

## 7. Preguntas abiertas
- P1 · La fila aprobada para la Spec (`issue.md:50`) ¿la sube una sesión aparte (como #63 RF-18, `01-spec-RF-18.md:109`)
  o debía entrar en este PR? · **Bloquea:** no (esta tarea construye igual con las Respuestas; la Spec no cambia aquí) ·
  **Se resuelve con:** el responsable, en la revisión del PR.

## 8. Fuera de la Spec
- Todo el aviso de conversión (variables, eventos, firma, reintentos, conservar `l`) sale de `issue.md:14-28` y de sus
  Respuestas: la Spec no tiene RF ni RN del embudo. Su fila quedó aprobada (`issue.md:50`) con «solo si la cuenta guardó
  `l`»; esta tarea no toca `docs/_md/` (§7 P1).
- La validación del lado del embudo (tolerancia de 300 s, 503 sin secreto, idempotencia, 422 sin
  `privacidadAceptadaEn`) es de otro repositorio y no se comprueba desde aquí.
- El issue cita «§1.10 pantallas» y RN-09 con un contenido que no es el suyo (§1.10 son proveedores de pago; RN-09 es
  el correo y el pago): se usan solo como analogía.
