BLOQUEADO: decisión de producto — ¿El aviso de conversión con el correo de la persona va para toda cuenta nueva o solo para las que llegan con `origen=embudo` y `l`, y quién aprueba el cambio a la política de privacidad del nicho, que hoy dice «No los usamos para otro fin» (`capausuario_nicho_juridico/lib/legal.ts:78`) y no nombra al embudo entre quienes procesan los datos (`:82-84`)?

# Spec · tarea 82 · Contrato de conversión con el embudo: conservar `l` en /crear-cuenta y avisar al embudo

Estado: BLOQUEADO (ver la primera línea). Debajo queda el borrador completo con los supuestos, para rehacerlo con las
«Respuestas» del issue sin volver a medir el código.

- **Interfaz:** APP (núcleo `capabase_core` y paquete `capa_estructura_sass/`) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #82

## Por qué se bloquea
1. **Privacidad (bloquea).** El aviso manda el correo de la persona al embudo, que lo escribe en HubSpot y en Supabase
   (`issue.md:18`). La política de privacidad publicada del nicho jurídico dice que los datos se usan «Solo para leer los
   documentos […], avisarte de lo que pasa en tu cuenta, responder los mensajes de contacto y cobrar tu plan. No los usamos
   para otro fin.» (`capausuario_nicho_juridico/lib/legal.ts:78`) y la lista de quienes los procesan no incluye al embudo
   (`:82-84`); la base técnica del núcleo dice lo mismo (`capabase_core/docs/PRIVACIDAD.md:12-13`). La skill
   `reglas-proyecto` §Mensajes exige que un texto legal solo prometa lo que el código hace: con este cambio el código haría
   algo que el texto niega. Cambiar el texto legal o limitar a quién se avisa es decisión del responsable (Spec RF-55: los
   textos son un borrador «hasta que el responsable los apruebe»), y el issue la deja abierta: pide el aviso «al crear la
   cuenta» sin condición (`issue.md:14`) y prevé personas que el embudo aún no conoce (`issue.md:25`).
2. **Requisito nuevo sin fila en la Spec.** El issue pide ampliar la Spec («Requisito nuevo para la Spec del SaaS»,
   `issue.md:14`); la Spec no tiene hoy ninguna RF ni RN del embudo (§1.9 y §1.10 leídas enteras; Grep `embudo|EMBUDO|
   conversion` en `docs/_md/`: 0). Va la propuesta abajo para que el responsable la apruebe junto con la respuesta P1.

## Propuesta para la Spec
Fila nueva en §1.9 (después de RF-36), sin número hasta que `pnpm spec:mapa` le asigne uno:
> **Aviso de conversión al embudo.** Con `EMBUDO_URL`, `CONVERSION_HMAC_SECRET` y `EMBUDO_SAAS`, `/crear-cuenta` conserva
> `l` del enlace de entrada (también por el alta con Google) y la empresa lo guarda tal cual. Al crear la cuenta, al primer
> pago confirmado y al cerrarse una cancelación (`suspendida (cancelacion)`), el núcleo hace `POST {EMBUDO_URL}/api/conversion`
> con `{ saas, evento: cuenta_creada | plan_contratado | cuenta_cancelada, idExterno, email, plan?, token?,
> privacidadAceptadaEn }` y la cabecera `X-Iapro-Firma: t=<unix>,v1=<HMAC-SHA256 hex de "<t>.<cuerpo>">`. Ante 5xx o
> error de red reintenta 2 veces con espera; ante 4xx no reintenta; en ambos casos deja un log sin el cuerpo y sigue. Un
> fallo nunca cambia la respuesta del alta ni del pago. Sin alguna de las tres variables no se envía nada (como RN-09).
> [Según P1: «para toda cuenta» o «solo si la cuenta guardó `l`»; y la política de privacidad del nicho nombra el envío.]

---

## 1. Objetivo
Cuando una empresa crea su cuenta, paga por primera vez o se le cierra la cancelación, el núcleo avisa al embudo de venta
con un `POST` firmado, para que el embudo una el lead con la cuenta (por el token `l` que llegó en el enlace de entrada).
Lo nota el embudo (no hay pantalla nueva); la persona que crea la cuenta solo ve que el alta y el pago siguen igual aunque
el embudo falle.

## 2. Contexto (fuentes)
- **Pedido:** `issue.md:14` (contrato: ruta, cuerpo, firma, variables, sin variables no se envía, nombre del SaaS por
  variable, `fetch` simulado), `issue.md:18` (la ruta del embudo es idempotente por `saas + evento + idExterno`, tolerancia
  de 300 s, escribe en HubSpot y Supabase), `issue.md:20` (503 mientras falte el secreto en el embudo), `issue.md:24-26`
  (las tres condiciones: `l` tal cual en `token`; `privacidadAceptadaEn` en los tres eventos, sin él 422; no reintentar un
  4xx, reintentar 5xx o red 2 veces con espera) y `issue.md:28` (un fallo no rompe el alta ni el pago). Sin adjuntos.
- **Spec §1.9** RF-36 (crear cuenta) · RF-35 (las rutas comunes se re-exportan en los nichos). **Spec §1.12** RF-55 (crear
  cuenta guarda versión y fecha de los términos y la privacidad: de ahí sale `privacidadAceptadaEn`). **Spec §1.4** RF-11
  (estados) · **§1.6** RF-18 (pago confirmado aplicado en un solo lugar) · RF-24 (`suspendida (cancelacion)` al vencer el
  período cancelado). **Spec §1.1** RN-06, RN-09 (sin proveedor configurado el sistema funciona igual: el issue lo cita como
  analogía; RN-09 trata del correo y del pago, no del embudo). Sin ⚠ en el mapa para estos IDs.
- **Código medido (FA-48), 29-dic-2026:** nada del embudo existe (Grep `EMBUDO|CONVERSION|utm_|origen=embudo` fuera de
  `.fabrica/`: 0 en código). `capa_estructura_sass/src/rutas/crear-cuenta.tsx:11` recibe `searchParams` y no lo usa;
  `capausuario_nicho_juridico/app/crear-cuenta/page.tsx:14` ya lo pasa. El alta: `POST auth/register`
  (`capabase_core/src/api/handler.ts:423-432`) → `register` (`engine/capabase.ts:876-883`) → `createAccount`
  (`:889-915`, llama `suscripciones.crearPrueba`); con Google, `GET auth/google` guarda el inicio en una cookie firmada
  (`handler.ts:401-407`, `auth/google.ts:90-92`) y `POST auth/google/cuenta` crea la cuenta (`handler.ts:410-422`).
  La fecha de aceptación vive en `User.terminos.fecha` (`types.ts:1302`, `engine/capabase.ts:857-863`) solo con
  `pack.legal`: la tiene el jurídico (`capausuario_nicho_juridico/lib/pack.ts:556`) y no el genérico. Primer pago:
  `cobro/aplicar.ts:109-156` (`confirmado`, después de `pagoConfirmado`). Cancelación cerrada:
  `cobro/cambios.ts:140-147` (`cerrarCancelacionVencida`, tras `suscripciones.cerrarCancelacion`, `suscripciones.ts:353-366`).
- **Reglas:** RO-110 (cuerpo acotado: `POST auth/register` usa `body()` sin tope, resto conocido de la regla) · RO-118
  (sin rutas nuevas) · RO-86 / RN-12 (datos inventados en las pruebas).
- **Skills:** `reglas-proyecto` (núcleo para lo que sirve a todos los nichos; pruebas del núcleo en `capabase_core/test/`,
  gana sobre las co-ubicadas; texto legal que promete solo lo que el código hace) · `stack-app` §Doppler (el secreto solo en
  Doppler; su nombre en la ficha y en la config) y §Sentry (log con el status, nunca el cuerpo) · `plataforma-datos` (los
  estados solo los cambia `suscripciones.ts`: el aviso se dispara después, sin cambiar estados).
- **Pedidos hermanos:** ninguno en este repo; la ruta del embudo es de `smorales-ia/sitio_embudo_venta` (PR #126), que no
  se lee desde aquí. Grep `→ #82` en las demás specs: nada.

## 3. Alcance
**SÍ**
- `/crear-cuenta?l=<token>` lleva `l` tal cual hasta el alta, con contraseña y con Google, y la empresa lo guarda sin
  decodificarlo ni recortarlo; un `l` de más de 2 048 caracteres no se guarda (S6).
- Un módulo del núcleo que arma el cuerpo, firma con `X-Iapro-Firma`, envía y reintenta (2 reintentos ante 5xx o red, ninguno
  ante 4xx), deja un log sin el cuerpo y nunca lanza.
- `cuenta_creada` al crear la cuenta (con contraseña y con Google), `plan_contratado` al primer pago confirmado de la empresa
  y `cuenta_cancelada` cuando la cancelación pasa a `suspendida (cancelacion)`; en los tres, `privacidadAceptadaEn`.
- Sin `EMBUDO_URL`, `CONVERSION_HMAC_SECRET` o `EMBUDO_SAAS`, ninguna llamada a `fetch` y el alta y el pago responden igual.
- Las tres variables anotadas (sin valores) en `capa_estructura_sass/01-diseno-construccion.md` §15 y en
  `docs/brain/despliegue.md`.

**NO**
- Cambiar la Spec (`docs/_md/`), el texto legal del nicho (`lib/legal.ts`) o `PRIVACIDAD.md`: lo decide P1.
- Guardar o enviar `origen` y `utm_*`: el cuerpo del contrato no los lleva (`issue.md:14`) (P5).
- Avisar al embudo en otros cambios de estado (fin de prueba, impago, suspensión del operador, baja de la empresa), en la
  cancelación pedida (`cancelarAlFinal`) o en cada renovación.
- Rutas nuevas del handler, pantallas nuevas, textos visibles nuevos, dependencias nuevas, `package.json`, `.github/`.
- Cambiar `suscripciones.ts`: el aviso va después del cambio de estado, en quien lo llama.
- Poner el secreto en Railway o en Doppler (lo hace el responsable a mano, `issue.md:20`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/embudo/conversion.ts` | crear | config de las 3 variables, cuerpo, firma `t=<unix>,v1=<hex>`, envío con reintentos y log; nunca lanza |
| `capabase_core/test/embudo-conversion.test.ts` | crear | pruebas de C1–C12 con `fetch` simulado, `MemoryStore` y datos inventados |
| `capabase_core/src/types.ts` | modificar | campo opcional de la empresa con el token del embudo |
| `capabase_core/src/engine/capabase.ts` | modificar | `register` y `crearCuentaConGoogle` reciben y guardan el token; disparan `cuenta_creada` sin esperar |
| `capabase_core/src/api/handler.ts` | modificar | `POST auth/register` y `GET auth/google` leen `l`; `POST auth/google/cuenta` lo toma del alta pendiente |
| `capabase_core/src/auth/google.ts` | modificar | el inicio y el alta pendiente conservan `l` (cookie firmada) |
| `capabase_core/src/client.ts` | modificar | `register` acepta el token opcional |
| `capabase_core/src/cobro/aplicar.ts` | modificar | `plan_contratado` tras el primer cobro pagado que calza |
| `capabase_core/src/cobro/cambios.ts` | modificar | `cuenta_cancelada` tras `cerrarCancelacion` |
| `capa_estructura_sass/src/rutas/crear-cuenta.tsx` | modificar | lee `l` de `searchParams` y lo pasa a la página y al enlace de Google |
| `capa_estructura_sass/src/acceso/paginas.tsx` | modificar | `PaginaCrearCuenta` pasa el token al formulario |
| `capa_estructura_sass/src/acceso/form-crear-cuenta.tsx` | modificar | envía el token en `register` |
| `capa_estructura_sass/src/acceso/boton-google.tsx` | modificar | `hrefInicioGoogle` agrega `l` al inicio |
| `capa_estructura_sass/src/acceso/paginas.test.tsx` | modificar | prueba de C2 |
| `capa_estructura_sass/01-diseno-construccion.md` | modificar | §15: `EMBUDO_URL`, `CONVERSION_HMAC_SECRET`, `EMBUDO_SAAS` sin valores |
| `docs/brain/despliegue.md` | modificar | tabla de variables: las tres, el secreto «Doppler» |

Si otro archivo hace falta (p. ej. el formulario del alta con Google), el constructor lo avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (los mide `node scripts/fabrica/alcance.mjs verificar 82`; no se repiten abajo): CE1 el diff solo trae
archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3 `brain:check` sin errores ·
CE4 no aplica.

**Datos comunes** (inventados, RO-86): `vi.stubEnv` con `EMBUDO_URL=https://embudo.prueba.test`,
`CONVERSION_HMAC_SECRET=secreto-falso-de-prueba` y `EMBUDO_SAAS=escritura`; reloj fijo en `2027-01-10T12:00:00.000Z`
(`t = 1799582400`); `fetch` simulado que anota método, URL, cabeceras y cuerpo; pack con `legal` versión `0.1`; Ana
(`ana@prueba.test`) crea «Empresa Prueba» con `l = "tok.Prueba-123_abc"` y acepta los términos. «Aviso» = una llamada
`POST https://embudo.prueba.test/api/conversion`.

- **C1** · Dado los datos comunes · Cuando Ana hace `POST /api/auth/register` con `{ orgName, name, email, password,
  aceptaTerminos: true, l: "tok.Prueba-123_abc" }` · Entonces responde 201 y hay exactamente 1 aviso cuyo cuerpo JSON es igual
  (`toEqual`) a `{ saas: "escritura", evento: "cuenta_creada", idExterno: <id de la empresa>, email: "ana@prueba.test",
  token: "tok.Prueba-123_abc", privacidadAceptadaEn: "2027-01-10T12:00:00.000Z" }` (sin `plan`), con `content-type:
  application/json` · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C1 · crear cuenta avisa cuenta_creada con el token tal cual»
- **C2** · Dado `/crear-cuenta` renderizada con `searchParams` `{ origen: "embudo", l: "tok.Prueba-123_abc", utm_source: "x" }` ·
  Cuando Ana envía el formulario y, aparte, se lee el `href` de «Continuar con Google» · Entonces el `register` simulado del SDK
  recibe `l: "tok.Prueba-123_abc"` y el `href` contiene `l=tok.Prueba-123_abc` · **Verifica:**
  `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C2 · crear cuenta lleva l al alta y al inicio con Google»
- **C3** · Dado un alta con Google iniciada con `GET /api/auth/google?l=tok.Prueba-123_abc` y la vuelta simulada que deja el
  alta pendiente · Cuando se hace `POST /api/auth/google/cuenta { orgName: "Empresa Prueba", aceptaTerminos: true }` · Entonces
  responde 201 y el único aviso lleva `evento: "cuenta_creada"` y `token: "tok.Prueba-123_abc"` · **Verifica:**
  `capabase_core/test/embudo-conversion.test.ts` › «C3 · el alta con Google conserva l»
- **C4** · Dado un alta sin `l` · Cuando se hace `POST /api/auth/register` · Entonces el aviso no tiene la clave `token`; y con
  `l` de 2 049 caracteres, tampoco (no se recorta) · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C4 · sin l o con l demasiado largo, sin token»
- **C5** · Dado un aviso cualquiera · Cuando se lee su cabecera `X-Iapro-Firma` · Entonces es igual a
  `t=1799582400,v1=<hex>` con `<hex>` = `createHmac("sha256", "secreto-falso-de-prueba").update("1799582400." + <cuerpo
  enviado>).digest("hex")` · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C5 · firma HMAC de t y cuerpo»
- **C6** · Dado Empresa Prueba creada con `l` y en `prueba` · Cuando se aplica su primer `pago_confirmado` que calza (plan
  `profesional`) y después un segundo `pago_confirmado` del mes siguiente · Entonces hay exactamente 1 aviso con `evento:
  "plan_contratado"`, `plan: "profesional"`, `token: "tok.Prueba-123_abc"`, `email: "ana@prueba.test"` y `privacidadAceptadaEn`
  igual al de C1 · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C6 · solo el primer pago avisa plan_contratado»
- **C7** · Dado Empresa Prueba `activa` con `cancelarAlFinal: true` y `periodoFin` vencido · Cuando corre la tarea `cobros`
  (`cerrarCancelacionVencida`) · Entonces queda `suspendida (cancelacion)` y hay exactamente 1 aviso con `evento:
  "cuenta_cancelada"` y `token: "tok.Prueba-123_abc"`; `POST account/cancel` por sí solo no manda aviso · **Verifica:**
  `capabase_core/test/embudo-conversion.test.ts` › «C7 · la cancelación cerrada avisa cuenta_cancelada»
- **C8** · Dado `fetch` que responde 503, 503 y 503, y `console.error` espiado · Cuando se manda un aviso y se avanzan los
  temporizadores · Entonces hay exactamente 3 llamadas (1 + 2 reintentos), la segunda no antes de 1 000 ms; queda 1 línea de
  log que contiene `503` y `cuenta_creada`; ningún argumento del log contiene `ana@prueba.test`, `tok.Prueba-123_abc` ni
  `secreto-falso-de-prueba` · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C8 · 5xx reintenta dos veces y deja log»
- **C9** · Dado `fetch` que lanza `TypeError("fetch failed")` y después responde 200 · Cuando se manda un aviso · Entonces hay
  exactamente 2 llamadas y ningún log de error · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C9 · error de red reintenta»
- **C10** · Dado `fetch` que responde 400, otro caso 401 y otro 422 · Cuando se manda un aviso en cada caso · Entonces hay
  exactamente 1 llamada por caso y 1 línea de log con su status, sin correo ni token · **Verifica:**
  `capabase_core/test/embudo-conversion.test.ts` › «C10 · 4xx no reintenta»
- **C11** · Dado `fetch` que siempre lanza y el envío más lento que la respuesta · Cuando Ana hace `POST /api/auth/register` y,
  aparte, se aplica un `pago_confirmado` · Entonces el alta responde 201 con la sesión y el pago deja la cuenta `activa` con su
  `pago_recibido`, igual que sin embudo; ninguna promesa queda rechazada sin manejar · **Verifica:**
  `capabase_core/test/embudo-conversion.test.ts` › «C11 · un embudo caído no rompe el alta ni el pago»
- **C12** · Dado, en tres casos, sin `EMBUDO_URL`, sin `CONVERSION_HMAC_SECRET` y sin `EMBUDO_SAAS` · Cuando se crea la cuenta,
  se aplica el primer pago y se cierra la cancelación · Entonces `fetch` no recibe ninguna llamada a `embudo.prueba.test` y las
  tres acciones responden igual que en C1, C6 y C7 · **Verifica:** `capabase_core/test/embudo-conversion.test.ts` › «C12 · sin variables no se envía nada»
- **C13** · Dado §4 construido · Cuando se busca · Entonces `grep -c "EMBUDO_URL\|CONVERSION_HMAC_SECRET\|EMBUDO_SAAS"
  capa_estructura_sass/01-diseno-construccion.md` imprime 1 o más y `grep -rn "escritura" capabase_core/src/embudo/` no imprime
  nada (el nombre del SaaS sale de la variable, `issue.md:14`) · **Verifica:** los dos `grep`; diff para el auditor:
  `git diff origin/dev...HEAD -- 'capabase_core/src/embudo/conversion.ts' 'capabase_core/src/cobro/aplicar.ts' 'capabase_core/src/cobro/cambios.ts' 'capabase_core/src/engine/capabase.ts' ':(exclude).fabrica'`

No hay mutación nueva en pantalla: el botón «Crear cuenta» sigue con su Regla D actual (RF-36).

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible fuera del repo):** cada aviso escribe en HubSpot y en Supabase del embudo (`issue.md:18`):
  un aviso mandado no se borra desde aquí. Por eso P1 bloquea. Las pruebas usan `fetch` simulado (solo
  `https://embudo.prueba.test`), `MemoryStore` y datos inventados; nunca el embudo real.
- **Riesgo de seguridad:** el secreto solo en Doppler (`stack-app` §Doppler); el log nunca lleva cuerpo, correo, token ni
  secreto (`stack-app` §Sentry, C8, C10). El token `l` se guarda como dato opaco.
- **Nivel esperado: alto** (`capabase_core/src/api/**`, `src/auth/**` y `src/engine/**` son riesgo alto, skill
  `reglas-proyecto` §revisor-riesgo; además `cobro/**` por `riesgo.reglas_proyecto`). Sin auto-merge.
- **S1** · `idExterno` = id de la empresa: es lo que une los tres eventos de una cuenta (`issue.md:18`, idempotencia por
  `idExterno`).
- **S2** · «Primer pago» = el `pago_confirmado` que calza y deja el primer cobro `pagado` de la empresa (`cobro/aplicar.ts:116`);
  un pago que no calza (`operador_pago_sin_plan`) no avisa. Si se repitiera, el embudo lo absorbe (`issue.md:18`).
- **S3** · «Cuenta cancelada» = `suspendida (cancelacion)` en `cerrarCancelacionVencida` (`cobro/cambios.ts:143`), no
  la marca `cancelarAlFinal` (se deshace con `resume`, RF-24).
- **S4** · `email` y `privacidadAceptadaEn` = correo y `terminos.fecha` de la persona admin más antigua de la empresa (quien
  la creó). Sin esa fecha (pack sin `legal`, como el genérico) no se envía el aviso y queda un log: el embudo respondería 422
  (`issue.md:25`) y no se inventa una fecha (ADR-010).
- **S5** · `plan` = id del plan (`planId`) solo en `plan_contratado`.
- **S6** · El tope de 2 048 caracteres de `l` es técnico (RO-110: nada de internet sin acotar); uno más largo no se guarda,
  porque recortarlo lo rompe (`issue.md:24`).
- **S7** · Esperas de los reintentos: 1 s y 2 s; cada intento con un tope de 10 s, que cuenta como error de red. El envío no
  se espera en la respuesta (`void`, `issue.md:28`).
- **S8** · El nombre del SaaS sale de `EMBUDO_SAAS` (no es secreto: panel de Railway); `issue.md:14` pide «de una variable»
  sin nombrarla.

## 7. Preguntas abiertas
- P1 · ¿El aviso va para toda cuenta nueva o solo para las que guardaron `l` (`origen=embudo`), y se cambia la política de
  privacidad del nicho (`lib/legal.ts:78` y `:82-84`) y `capabase_core/docs/PRIVACIDAD.md:12-13` para nombrar el envío al
  embudo? · **Bloquea:** sí · **Se resuelve con:** respuesta del responsable en el issue (RF-55, skill `reglas-proyecto` §Mensajes)
- P2 · ¿«Cuenta cancelada» es solo el cierre `suspendida (cancelacion)` (S3) o también la baja de la empresa (privacidad)? ·
  **Bloquea:** no · **Se resuelve con:** `issue.md:14`; supuesto S3
- P3 · ¿Con un nicho sin términos (genérico) se omite el aviso (S4) o se manda sin `privacidadAceptadaEn`? · **Bloquea:** no ·
  **Se resuelve con:** `issue.md:25`; supuesto S4
- P4 · ¿`plan` lleva el id (`profesional`) o el nombre («Profesional»)? · **Bloquea:** no · **Se resuelve con:** diseño del
  embudo §9 (`sitio_embudo_venta`, no legible aquí); supuesto S5
- P5 · `origen` y `utm_*`: el issue pide conservarlos, pero el cuerpo no los lleva. ¿Basta con no perderlos en la URL o hay
  que guardarlos? · **Bloquea:** no · **Se resuelve con:** `issue.md:14`; queda en §3 NO
- P6 · ¿Nombre de la variable del SaaS: `EMBUDO_SAAS`? · **Bloquea:** no · **Se resuelve con:** `issue.md:14`; supuesto S8

## 8. Fuera de la Spec
- Todo el aviso de conversión (variables, eventos, firma, reintentos) sale de `issue.md:14-28`: la Spec no lo tiene. Va la
  «Propuesta para la Spec» de arriba; esta tarea no toca `docs/_md/`.
- La validación del lado del embudo (tolerancia de 300 s, 503 sin secreto, idempotencia) es de otro repositorio y no se
  comprueba desde aquí.
