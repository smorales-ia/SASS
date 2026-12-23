# Spec · bloque 7/7 · integración (tarea 64)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 7/7 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 64 · INT-1 · Integración de la tanda «cierre 2 · seguridad, acceso y venta» (bloque 7)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, paquete `@capabase/estructura` y nicho jurídico) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, `· solo INT-1`, bloque 7 de 7)
- **Rehecha entera con las «Respuestas» del issue** (`issue.md` §Respuestas, 22-dic-2026). Aplica INT-1 · P1, P2 y P3 y las
  que dejan a esta spec la unión de dos bloques: RF-50 · P1, P3 y P6; RF-51 · P2 y P3; RF-55 · P2, P3 y P4; RF-47 · P1;
  RF-57 · P2. Ninguna pregunta queda abierta en §7. Los números C1–C23 de la vuelta anterior se conservan (las specs
  hermanas los citan); C24 y C25 son nuevos.

## 1. Objetivo
Probar juntos, sobre un mismo motor y en las pantallas comunes, los caminos que los bloques 1 a 6 construyen por separado,
y construir lo poco que ninguno de ellos une: la vuelta de Google pasa por los términos y el segundo factor igual que la
contraseña, enlazar una cuenta sin confirmar respeta la exigencia de la empresa, la sesión que se abre así se cierra por
inactividad y el alta con Google cuenta en el límite por IP. Además mide que la portada lleve a contacto, a crear cuenta y a
los textos legales con la unidad del pack, y que los correos, el cobro con IVA y los avisos a Sentry salgan con los datos que
fija la Spec. Lo notan quien visita, quien entra y los operadores. No agrega comportamiento propio.

## 2. Contexto (fuentes)
- **Specs de la tanda** (todas `Estado: LISTA` y rehechas con las Respuestas; leídas completas el 22-dic-2026):
  `01-spec-RF-45.md` y `01-spec-RF-46.md` (bloque 1), `01-spec-RF-47.md` y `01-spec-RF-52.md` (bloque 2),
  `01-spec-RF-50.md` y `01-spec-RF-51.md` (bloque 3), `01-spec-RF-56.md` y `01-spec-RF-57.md` (bloque 4),
  `01-spec-RF-53.md`, `01-spec-RF-54.md` y `01-spec-RF-55.md` (bloque 5), `01-spec-RF-48.md` y `01-spec-RF-49.md`
  (bloque 6). Cada criterio de abajo cita los que une («RF-xx · Cn»).
- **Spec §1.11** (por el mapa, líneas 159–166; sin ⚠): RF-50 («RN-08 y RF-51 se mantienen»), RF-51 («entrar (con
  contraseña o con Google) pide el código»; «un admin puede exigirlo … quien no lo tenga lo inscribe al entrar»), RF-47
  («crear cuenta admite 5 por hora por IP»), RF-52 («tras entrar, llega a la pantalla donde estaba»), RF-45, RF-46 («el
  visor de documentos y el paso a la página de pago siguen funcionando»), RF-48, RF-49. **Spec §1.12** (líneas 172–176):
  RF-53 («los planes visibles (RF-42)», «Crear cuenta» y «Contactar»), RF-54 («El botón «Contactar» de `/precios` lleva
  aquí»), RF-55 («enlazados desde el pie, crear cuenta y contacto»; «cada persona la acepta al volver a entrar»), RF-56
  («los textos … de las pantallas dicen `pack.branding.jobNoun`»; semilla nueva), RF-57. Referencias: RF-05 (texto del
  429), RF-04 (14 días), RF-11 (prueba en `profesional`).
- **Respuestas** (`issue.md` §Respuestas) que llegan a esta spec:
  - RF-50 · P1: la vuelta de Google con segundo factor activo o exigido nunca abre la sesión, pasa por el paso de RF-51;
    «lo une INT-1 con su S1 (fragmento que la página borra al leerlo)» → C1, C2, C15, S1.
  - RF-50 · P3 y RF-47 · P1: crear cuenta con Google suma al mismo límite de 5 por hora por IP; «lo une INT-1» → C6, S3.
  - RF-50 · P6: enlazar Google con una cuenta de correo sin confirmar cierra sesiones, anula contraseña y enlaces y borra el
    segundo factor antes de abrir la sesión nueva → C24 (con la exigencia de la empresa) y datos comunes (Persona confirma
    su correo, para que C1–C5 no pasen por esa limpieza).
  - RF-51 · P2: la persona puede desactivar su factor o generar códigos de respaldo nuevos; con la exigencia, 409 «Tu
    empresa exige el segundo factor.»; las dos acciones avisan por correo; un admin no usa `DELETE team/:id/totp` sobre sí
    mismo → C7, C8, C18, C25.
  - RF-51 · P3 y RF-55 · P3: mismo paso (`segundoFactor` y `POST auth/login/totp`) y orden credenciales → términos →
    segundo factor → sesión; «lo une INT-1» → C1–C4, C14, S2.
  - RF-55 · P2: aceptar una invitación exige la casilla y `aceptaTerminos: true` → datos comunes (Beto y Lía).
  - RF-55 · P4: lo que dependa de un bloque parcial pasa a INT-1 → §3 SÍ y filas «si un bloque quedó parcial» de §4, S7.
  - RF-57 · P2: la consola propone el total con IVA en el pago manual → C19.
  - INT-1 · P1: RF-46 · C9, RF-47 · C14, RF-54 · C21 y RF-55 · C15 ya miden por nombre (rehechas) → C22 los corre juntos.
  - INT-1 · P2: las listas exactas de rutas públicas entraron al §4 de RF-50 (C27) y de RF-51 (C24) → C9; salen de §4 aquí.
  - INT-1 · P3: los enlaces del pie de la portada y de `/contacto` los hace RF-55 (C16, C17) → C11, C12; salen de «Lo
    mínimo para unir».
- **Lo que las hermanas dejan a esta** (Grep `INT-1` en `01-spec-RF-*.md`, 22-dic-2026):
  - Google y segundo factor: `01-spec-RF-50.md` §3 NO (1.ª línea, «→ #64 INT-1») y S11 («primero limpia, después INT-1
    decide si hay paso de segundo factor»); `01-spec-RF-51.md` §3 NO (1.ª línea, «→ #64 INT-1») y S9 (una sola decisión del
    paso al entrar, «para que INT-1 haga pasar por ella la vuelta de Google»).
  - Alta con Google y límite por IP: `01-spec-RF-47.md` §3 NO (1.ª línea, «→ #64 INT-1») y S10 (`pedidoPorIp`);
    `01-spec-RF-50.md` §3 NO (3.ª línea).
  - Términos y segundo factor en orden: `01-spec-RF-55.md` §3 NO (4.ª línea, «→ #64 INT-1») y S4; `01-spec-RF-52.md` §3
    NO (orden junto a la vuelta por inactividad, «→ #64 INT-1»).
  - Visor con dos CSP: `01-spec-RF-45.md` §3 NO («→ #64 INT-1 … es `01-spec-INT-1.md` · C17») y `01-spec-RF-46.md` §6.
  - Bloques parciales: `01-spec-RF-55.md` S7 y `01-spec-RF-53.md` §6.
  - Choques que las hermanas piden corregir aquí: `01-spec-RF-50.md` §6 (Persona con el correo confirmado en C1–C5) y
    `01-spec-RF-55.md` §6 (navegación «Términos y privacidad», no «Información legal»; `aceptaTerminos` al aceptar
    invitaciones; filas de venta y contacto ya en su §4). Las tres están aplicadas abajo.
- **Código medido (FA-48), 22-dic-2026.** Ningún bloque construido (la tanda sigue en la fase de specs):
  - Grep `segundoFactor|auth/google|terminos|inactividad` en `capabase_core/src`: 0 coincidencias.
  - `capabase_core/test/integracion-cobro.test.ts:616-634` («C8 · RUTAS final y rutas de máquina») fija 14 rutas públicas.
  - `capabase_core/src/cuentas/verificacion.ts:22` (`exigirCorreoVerificado`) solo lo llaman `cobro/contratar.ts:36` y
    `engine/capabase.ts:554` (invitar): contratar e invitar exigen el correo confirmado; `PATCH settings` y el alta del
    factor, no.
  - `capabase_core/src/avisos/avisos.ts:177`: `emitir` manda el correo en la misma llamada (`enviarRegistro`), así el doble
    de correo lo anota al momento.
  - `capabase_core/src/engine/capabase.ts:413`: `POST auth/register` crea a la persona con `correoVerificado: false`.
  - Arneses de referencia: `capa_estructura_sass/src/integracion/navegacion.test.tsx`,
    `capausuario_nicho_juridico/permisos-integracion.test.ts` y `capabase_core/test/ayudantes/operador.ts`.
  - Casos protegidos por nombre que hoy existen (Grep): `tareas.test.ts:494` «C23 · limpieza…», `paginas.test.tsx:121`
    «C13 · crear cuenta…» y `:332` «C29 · aceptar la invitación…», `configuracion-plan.test.tsx:263` «C8 · contratar con
    redirección», `precios.test.tsx:165` «C8 · cabecera y pie…», `capausuario_nicho_juridico/montaje.test.ts:72` y
    `capausuario_nicho_generico/montaje.test.ts:73` «C5 · rutas comunes…», `capausuario_nicho_juridico/middleware.test.ts:16`
    «C10 · matcher del jurídico».
  - Ningún §4 de la tanda trae `capabase_core/test/intentos.test.ts`, `api.test.ts`, `topes-cuerpo.test.ts`,
    `capausuario_nicho_juridico/middleware.test.ts`, `capausuario_nicho_generico/middleware.ts` ni
    `capa_estructura_sass/src/publico/precios.test.tsx` (Grep de la fila en las 13 specs).
- **Skills:** `reglas-proyecto` (pruebas del núcleo en `capabase_core/test/`; mensajes canónicos; Regla D; `src/api/**`,
  `src/auth/**` y `src/engine/**` son riesgo alto) · `stack-app` (primitivas y tema, 375 px; §Sentry: ruta como patrón y
  aviso tras el log) · `plataforma-datos` y `plataforma-automatizacion` vacías: el rastro de cada paso es la bitácora de la
  empresa (`GET audit`), `sesiones`, `intentos`, `avisos` y el doble de correo (S6).
- RO-118 (rutas en `RUTAS` y en la matriz) · RO-99 (pruebas viejas) · RO-86 (datos inventados) · ADR-002 · ADR-010 · ADR-050.

## 3. Alcance
**SÍ**
- Tres archivos de prueba de integración: uno del núcleo (un motor por caso, `MemoryStore`, Google, Mercado Pago y correo
  simulados), uno de pantallas en `capa_estructura_sass/src/integracion/` y uno del nicho jurídico.
- **Unir la vuelta de Google con el paso de RF-51** (Respuestas RF-50 · P1 y RF-51 · P3): la vuelta pasa por la misma
  decisión de paso que `POST auth/login`; si hay paso de segundo factor (`codigo` o `inscribir`), no abre sesión y responde
  303 a `/entrar?volver=…` con el paso en el fragmento (S1). Lo construye este bloque.
- **Una sola decisión de paso, en este orden** (Respuesta RF-55 · P3): credenciales → términos (RF-55) → segundo factor
  (RF-51) → sesión, con contraseña y con Google; con términos pendientes no se emite `challenge`.
- **Limpieza de RF-50 · P6 antes de la decisión** (`01-spec-RF-50.md` S11): con el correo sin confirmar, la vuelta limpia y
  después decide; si la empresa exige el factor, pide inscribirlo.
- **`PaginaEntrar`** toma el paso del fragmento, lo borra de la barra de direcciones y muestra el formulario del código o de
  la inscripción; tras «Aceptar y continuar», si la respuesta trae un paso de segundo factor, pasa a él.
- **`POST auth/google/cuenta` cuenta en los 5 por hora por IP de crear cuenta** con `pedidoPorIp("crear-cuenta", ip)` de
  RF-47 (Respuestas RF-47 · P1 y RF-50 · P3).
- **Estados:** C1–C6, C24, C25. **Permisos:** C7–C10, C22, C23. **Navegación:** C11–C17. **Documentos:** C18–C20.
  **Coherencia de la tanda:** C21.
- **Bloque parcial** (Respuesta RF-55 · P4): si un bloque quedó parcial, lo que `01-spec-RF-55.md` S7 o `01-spec-RF-53.md`
  §6 pasan a INT-1 se construye aquí, solo en las filas de §4 marcadas «si un bloque quedó parcial».

**NO**
- Rehacer un bloque o repetir sus criterios uno por uno: cada bloque los prueba en su propio archivo. Un criterio de un
  bloque que no se cumple es de ese bloque, salvo lo del SÍ de arriba.
- Rutas nuevas, textos nuevos, colecciones nuevas, dependencias nuevas o cambios de `package.json`, `next.config.ts`,
  `middleware.ts` o `railway.json` (los hacen RF-46, RF-48, RF-54 y RF-55).
- Sumar rutas a las listas exactas de `integracion-cobro.test.ts` e `integracion-cuentas.test.ts` (→ #64 RF-50 y RF-51,
  bloque 3 · Spec §1.11; están en su §4 y en sus C27 y C24 · Respuesta INT-1 · P2).
- Los enlaces del pie de la portada y de `/contacto` y la unidad del pack en las tarjetas de la portada (→ #64 RF-55 y
  RF-53, bloque 5 · Spec §1.12; `01-spec-RF-55.md` C16, C17 y C29, `01-spec-RF-53.md` C14, C18 y C19 · Respuesta INT-1 ·
  P3), salvo con un bloque parcial (SÍ, última línea).
- Que un código errado del segundo factor sume al conteo por IP de 30 ingresos (RF-47): ninguna fuente lo pide.
- Pedir el segundo factor al aceptar una invitación o al crear la cuenta (`01-spec-RF-51.md` S4: abren la sesión como hoy).
- Confirmar con un navegador real que el PDF se abre con las dos CSP (Respuesta RF-45 · P1: lo prueba el responsable en
  `dev` tras el merge).
- Editar las specs de los bloques ni la Spec (`docs/_md/`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-acceso-venta.test.ts` | crear | C1–C6, C8, C9, C17 (parte del núcleo), C18–C20, C24, C25 |
| `capa_estructura_sass/src/integracion/cierre2.test.tsx` | crear | C7, C11–C15 (jsdom; SDK, `next/navigation` y `sonner` simulados) |
| `capausuario_nicho_juridico/cierre2-integracion.test.ts` | crear | C10, C16, C17 (parte del nicho) |
| `capabase_core/src/engine/capabase.ts` | modificar | lo que falte para una sola decisión de paso (términos → segundo factor → sesión) para contraseña y Google, después de la limpieza de RF-50 · P6 |
| `capabase_core/src/api/handler.ts` | modificar | lo que falte para que la vuelta de Google responda 303 a `/entrar` con el paso en el fragmento y para que `POST auth/google/cuenta` use `pedidoPorIp("crear-cuenta", ip)` |
| `capabase_core/src/auth/google.ts` | modificar | solo si la vuelta decide ahí (lo crea RF-50) |
| `capabase_core/src/auth/segundo-factor.ts` | modificar | solo si la decisión de paso se exporta desde ahí (lo crea RF-51) |
| `capa_estructura_sass/src/acceso/paginas.tsx` | modificar | lo que falte para que `PaginaEntrar` tome el paso del fragmento, lo borre y, tras aceptar términos, pase al paso del código |
| `capa_estructura_sass/src/rutas/entrar.tsx` | modificar | si un bloque quedó parcial (Respuesta RF-55 · P4) |
| `capa_estructura_sass/src/acceso/form-empresa-google.tsx` | modificar | si un bloque quedó parcial (Respuesta RF-55 · P4) |
| `capa_estructura_sass/src/acceso/tarjeta-invitacion.tsx` | modificar | si un bloque quedó parcial (Respuesta RF-55 · P4) |
| `capa_estructura_sass/src/acceso/boton-google.tsx` | modificar | si un bloque quedó parcial (Respuesta RF-55 · P4) |
| `capa_estructura_sass/src/rutas/venta.tsx` | modificar | si un bloque quedó parcial (Respuesta RF-55 · P4): `hrefTerminos?`, `hrefPrivacidad?`, `jobNounPlural?` |
| `capa_estructura_sass/src/publico/pagina-venta.tsx` | modificar | si un bloque quedó parcial (Respuesta RF-55 · P4): los pasa a `PiePublico` y a `TarjetaPlan` |
| `capa_estructura_sass/src/publico/venta-conectada.tsx` | modificar | si un bloque quedó parcial (Respuesta RF-55 · P4) |
| `capa_estructura_sass/src/rutas/contacto.tsx` | modificar | si un bloque quedó parcial (Respuesta RF-55 · P4): `hrefTerminos?`, `hrefPrivacidad?` |
| `capa_estructura_sass/src/publico/pagina-contacto.tsx` | modificar | si un bloque quedó parcial (Respuesta RF-55 · P4): los pasa a `PiePublico` |
| `capa_estructura_sass/src/publico/contacto-conectada.tsx` | modificar | si un bloque quedó parcial (Respuesta RF-55 · P4) |
| `capausuario_nicho_juridico/app/page.tsx` | modificar | si un bloque quedó parcial (Respuesta RF-55 · P4) |
| `capausuario_nicho_juridico/app/contacto/page.tsx` | modificar | si un bloque quedó parcial (Respuesta RF-55 · P4) |

C21–C23 se miden con comandos. Si otro archivo hace falta para unir, el constructor lo avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (los de toda la tanda) y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos comunes, todos inventados (RO-86):
- Variables (`vi.stubEnv`): `CAPABASE_APP_URL=https://app.prueba.cl`, `GOOGLE_CLIENT_ID=cliente-prueba`,
  `GOOGLE_CLIENT_SECRET=secreto-prueba`, `CAPABASE_CRON_SECRET=cron-prueba-0000-0000`. `CAPABASE_IVA`,
  `CAPABASE_PLAN_PRUEBA`, `CAPABASE_DIAS_PRUEBA` y `SENTRY_DSN` quedan vacías.
- Motor (uno por caso): pack de prueba «Producto Prueba» con `branding.jobNoun = { singular: "operación", plural:
  "operaciones" }` y el `legal` de `01-spec-RF-55.md` §5 (versión `"0.2"`). `MemoryStore`, `LocalStorage` en carpeta
  temporal, `correo` = doble que anota `{ para, asunto, texto }` y `reportarError` = `vi.fn()`. Un `fetch` simulado responde
  solo a Google, como en `01-spec-RF-50.md` §5 (token del ID con `email` `persona@prueba.cl`, `sub` `sub-1`,
  `email_verified` `true`, salvo que el criterio diga otro).
- «Empresa Prueba»: la crea Persona (`persona@prueba.cl`, contraseña `clave-prueba-1`, admin) con `POST auth/register` y
  `aceptaTerminos: true` desde `x-real-ip: 198.51.100.9`, y **confirma su correo** con `POST auth/verify` y el token que anotó
  el doble de correo (Respuesta RF-50 · P6; `01-spec-RF-50.md` §6). Beto (`beto@prueba.cl`, `editor`) y Lía
  (`lia@prueba.cl`, `lector`) entran por invitación de Persona aceptada con `{ name, password, aceptaTerminos: true }`
  (Respuesta RF-55 · P2). «Otra Prueba» tiene a `otro@prueba.cl` (admin, creado con `POST auth/register` y
  `aceptaTerminos: true` desde `x-real-ip: 198.51.100.9`, sin confirmar). Un operador activo `operador@prueba.test` creado
  con `capabase_core/test/ayudantes/operador.ts`.
- «Activa su factor» = `POST auth/totp/setup` y `POST auth/totp/enable` con un código (`01-spec-RF-51.md` C1–C2).
  «Código» = `totp` de `capabase_core/src/plataforma/totp.ts` sobre el secreto, en un paso de 30 s que esa persona aún no
  usó: antes de cada código nuevo de la misma persona la prueba avanza el reloj 30 s (un código ya usado en su paso no
  sirve, `01-spec-RF-51.md` C9).
- «Inicio de Google con `volver=V`» = `GET /api/auth/google?volver=<V codificado>`. «Vuelta válida» =
  `GET /api/auth/google/vuelta?code=codigo-prueba&state=<state del inicio>` con la cookie del inicio.
- «Fragmento» de una `Location` = `new URLSearchParams(new URL(location, "https://app.prueba.cl").hash.slice(1))`.
- Reloj: `vi.useFakeTimers({ toFake: ["Date"] })`, `T = 2026-12-22T12:00:00.000Z`. «Bitácora» = `GET audit` de la empresa.
- `B` = el mensaje de prueba de `01-spec-RF-54.md` §5 (empresa «Estudio Prueba», teléfono `+56 9 0000 0000`, mensaje
  «Quiero una demostración.»).
- `M` = «Demasiados intentos. Espera unos minutos y vuelve a intentar.». `ACEPTAR` = «Para crear la cuenta debes aceptar
  los términos y la política de privacidad.». `TERMINO` = el cuerpo exacto `{ "error": "Tu sesión terminó. Vuelve a entrar." }`.

*Estados (el servidor decide; rastro en la bitácora, `sesiones` e `intentos`)*
- **C1** · Dado Persona con su factor activo y `terminos.version` `"0.2"` · Cuando hace el inicio de Google con
  `volver=/operaciones/abc`, llega la vuelta válida y después `POST auth/login/totp { challenge, code }` con el
  `challenge` del fragmento y un código · Entonces:
  - la vuelta responde 303. Su `Location` tiene ruta `/entrar` y consulta `volver=/operaciones/abc`, sin `challenge` ni
    `secret`. Su fragmento trae `segundoFactor=codigo` y un `challenge` no vacío;
  - la vuelta no trae la cookie de sesión del pack, `sesiones` no suma registros y la bitácora no suma «inicio de sesión»;
  - `POST auth/login/totp` responde 200 con `Set-Cookie` de sesión (`Max-Age=1209600`). La bitácora suma exactamente 1
    «inicio de sesión» y `GET auth/me` con esa cookie responde 200 con `persona@prueba.cl`.

  · **Integración:** estados — une RF-50 · C5 con RF-51 · C6 y C7
  · **Respuesta:** issue.md §Respuestas RF-50 · P1 y RF-51 · P3
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C1 · Google con el factor activo pide el código»
- **C2** · Dado Persona sin factor y «Empresa Prueba» con `PATCH settings { exigirSegundoFactor: true }` hecho por ella ·
  Cuando hace el inicio de Google con `volver=/inicio`, llega la vuelta válida y después `POST auth/login/totp
  { challenge, code }` con un código del `secret` del fragmento · Entonces:
  - la vuelta responde 303 a `/entrar?volver=%2Finicio` sin cookie de sesión. Su fragmento trae `segundoFactor=inscribir`,
    `challenge`, `secret` (cumple `/^[A-Z2-7]{32}$/`) y `otpauth` (empieza con `otpauth://totp/`). La consulta de la
    `Location` no contiene el `secret`;
  - `POST auth/login/totp` responde 200 con `Set-Cookie` de sesión y `backupCodes` de 10 textos;
  - `GET auth/me` responde `user.segundoFactor === true`. Un nuevo inicio de Google con su vuelta válida responde con
    `segundoFactor=codigo` en el fragmento;
  - la bitácora trae un «ajustes cambiados» cuyo `detail` contiene «segundo factor obligatorio».

  · **Integración:** estados — une RF-50 · C5 con RF-51 · C12 y C13
  · **Respuesta:** issue.md §Respuestas RF-50 · P1
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C2 · Google con la empresa que exige el factor lo inscribe»
- **C3** · Dado Persona con su factor activo y su `terminos.version` cambiado a `"0.1"` en el almacén · Cuando hace el
  inicio de Google con `volver=/operaciones/abc` y su vuelta válida, después el inicio con `terminos=1&volver=/operaciones/abc`
  y su vuelta válida, y por último `POST auth/login/totp` con el `challenge` y un código · Entonces:
  - la primera vuelta responde 303 a `/entrar` con consulta `terminos=pendiente` y `volver=/operaciones/abc`. Su
    fragmento no trae `challenge`, no hay cookie de sesión y `terminos.version` sigue en `"0.1"`;
  - la segunda vuelta responde 303 a `/entrar` con fragmento `segundoFactor=codigo` y `challenge`, sin cookie de sesión,
    y la persona queda con `terminos.version` `"0.2"`;
  - `POST auth/login/totp` responde 200 con cookie de sesión. La bitácora suma 1 «inicio de sesión», solo en este paso.

  · **Integración:** estados — une RF-55 · C9 y S4 con RF-51 · C6–C7 y RF-50 · C5
  · **Respuesta:** issue.md §Respuestas RF-55 · P3
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C3 · Google: primero términos, después el código»
- **C4** · Dado lo mismo que C3 (factor activo y `terminos.version` `"0.1"`) · Cuando Persona llama `POST auth/login` con
  su contraseña, después `POST auth/login` con la contraseña y `aceptaTerminos: true`, y después `POST auth/login/totp`
  con el `challenge` y un código · Entonces:
  - el primero responde 200 con el cuerpo exacto `{"terminosPendientes":true}`, sin `Set-Cookie`;
  - el segundo responde 200 con `segundoFactor: "codigo"` y un `challenge`, sin `Set-Cookie`, y la persona queda con
    `terminos.version` `"0.2"`;
  - el tercero responde 200 con cookie de sesión. `sesiones` suma 1 registro, solo en este paso.

  · **Integración:** estados — une RF-55 · C4 y C5 con RF-51 · C6 y C7
  · **Respuesta:** issue.md §Respuestas RF-55 · P3
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C4 · contraseña: primero términos, después el código»
- **C5** · Dado Persona con su factor activo, «Empresa Prueba» con `PATCH settings { inactividadMinutos: 30 }` hecho por
  ella, y dos sesiones: A abierta en el instante `TA` por Google con código (como C1) y B abierta en el instante `TB` por
  contraseña con código. Ninguna se usa después · Cuando se llama `GET auth/me` con A en `TA + 34 min` y con B en
  `TB + 36 min`, y después Persona entra de nuevo con contraseña y código · Entonces:
  - A responde 200;
  - B responde 401 con el cuerpo exacto `{ "error": "Tu sesión se cerró por inactividad.", "code": "sesion_inactiva" }`;
  - la sesión nueva responde 200 a `GET auth/me`;
  - la bitácora trae un «ajustes cambiados» cuyo `detail` contiene «cierre por inactividad: 480 → 30».

  · **Integración:** estados — une RF-52 · C2 y C5 con RF-51 · C7 y RF-50 · C5
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C5 · las sesiones de Google y del código se cierran por inactividad»
- **C6** · Dado el ingreso con Google activo y, desde `x-real-ip: 203.0.113.7` entre `T` y `T + 20 min`, 3
  `POST auth/register` (`r1@prueba.cl` a `r3@prueba.cl`, con `aceptaTerminos: true`) y 2 `POST auth/google/cuenta`
  (`{ "orgName": "Empresa G1", "aceptaTerminos": true }` y lo mismo con «Empresa G2»), cada alta con su vuelta de Google
  para `g1@prueba.cl` y `g2@prueba.cl` (token del ID con ese correo y `sub` `sub-g1` o `sub-g2`), todos 201 · Cuando en
  `T + 30 min`, desde esa IP, llega un `POST auth/google/cuenta` con el alta pendiente de `g3@prueba.cl`, después un
  `POST auth/register` de `r4@prueba.cl` y después el mismo registro de `r4@prueba.cl` desde `x-real-ip: 198.51.100.9` ·
  Entonces:
  - los dos primeros responden 429 con `error` = `M`, sin `Set-Cookie`, y `users` no tiene `g3@prueba.cl`;
  - el tercero responde 201;
  - cada `id` de `intentos` cumple `/^[0-9a-f]{64}$/` y `JSON.stringify` de `intentos` no contiene `203.0.113.7`.

  · **Integración:** estados — une RF-47 · C7, C11 y C16 con RF-50 · C10 y C11 y RF-55 · C8
  · **Respuesta:** issue.md §Respuestas RF-47 · P1 y RF-50 · P3
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C6 · crear cuenta con Google cuenta en los 5 por hora por IP»

*Permisos*
- **C7** · Dado `PaginaSeguridad` con `api.sessions` con una sesión y `api.me()` simulado en cuatro montajes: (a) `admin`,
  (b) `editor` y (c) `lector`, los tres con `user.segundoFactor: false` y `org.settings` vacío; y (d) `editor` con
  `user.segundoFactor: true` y `org.settings` `{ exigirSegundoFactor: true, inactividadMinutos: 60 }` · Cuando se monta cada
  uno · Entonces:
  - (a), (b) y (c) muestran las tarjetas «Segundo factor» (con «No activo» y «Activar segundo factor»), «Cierre por
    inactividad» (con el control «Cerrar una sesión sin uso después de» en «8 horas») y «Sesiones activas»;
  - solo (a) muestra el interruptor «Exigir segundo factor a toda la empresa», el control de inactividad habilitado y el
    botón «Guardar» en esa tarjeta;
  - en (b) y (c) el control está deshabilitado y la tarjeta no tiene «Guardar»;
  - (d) muestra «Activo» y «Generar códigos de respaldo nuevos», no muestra «Desactivar segundo factor» ni el interruptor
    «Exigir segundo factor a toda la empresa», y el control de inactividad muestra «1 hora», deshabilitado y sin «Guardar».

  · **Integración:** permisos — une RF-51 · C29, C31 y C33 con RF-52 · C15 y C18
  · **Respuesta:** issue.md §Respuestas RF-51 · P2
  · **Verifica:** `capa_estructura_sass/src/integracion/cierre2.test.tsx` › «C7 · Seguridad por rol con segundo factor e inactividad»
- **C8** · Dado «Empresa Prueba» con Persona y Beto con su factor activo (cada uno con sesión abierta con código) · Cuando
  Beto y, aparte, Lía, cada uno con su sesión, llaman `PATCH settings { "inactividadMinutos": 30 }`,
  `PATCH settings { "exigirSegundoFactor": true }` y `DELETE team/<id de Persona>/totp`; las mismas tres llegan sin cookie;
  `otro@prueba.cl` llama `DELETE team/<id de Beto>/totp`; Persona llama `DELETE team/<su propio id>/totp`; y Persona, con
  su cookie de empresa, llama `GET plataforma/contacts` y `GET plataforma/summary` · Entonces:
  - las seis de Beto y Lía responden 403 con `error` «Tu rol no permite esta acción»;
  - las tres sin cookie responden 401 con `error` «Tu sesión terminó. Vuelve a entrar.»;
  - la de `otro@prueba.cl` responde 404 con `error` «La persona no existe»;
  - la de Persona sobre sí misma responde 400 con `error` «No puedes quitar tu propio segundo factor»;
  - las dos de consola con cookie de empresa responden 401;
  - después, `GET settings` de Persona sigue con `inactividadMinutos: 480` y sin `exigirSegundoFactor: true`, y
    `GET team` trae a Persona y a Beto con `segundoFactor: true`;
  - el operador, con su sesión, recibe 200 en `GET plataforma/contacts` y en `GET plataforma/summary`, y este último trae
    la clave `respaldo`.

  · **Integración:** permisos — une RF-51 · C12 y C17, RF-52 · C4, RF-54 · C9 y RF-49 · C10
  · **Respuesta:** issue.md §Respuestas RF-51 · P2 («Un admin sigue sin poder usar `DELETE team/:id/totp` sobre sí mismo»)
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C8 · rol, empresa y consola en las rutas de la tanda»
- **C9** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando se filtran las públicas (sin `sesion` ni `operador`)
  · Entonces son exactamente las 14 de hoy (`integracion-cobro.test.ts:619-632`) más `GET auth/google`,
  `GET auth/google/vuelta`, `POST auth/google/cuenta`, `POST auth/login/totp` y `POST contacto`. Las con sesión contienen
  `POST auth/totp/setup`, `POST auth/totp/enable`, `POST auth/totp/disable`, `POST auth/totp/backup-codes` y
  `DELETE team/:id/totp`. Las de operador contienen `GET plataforma/contacts` y `POST plataforma/contacts/:id/answered`. Y
  `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts test/integracion-cobro.test.ts test/integracion-cuentas.test.ts`
  termina con código 0
  · **Integración:** permisos — une RF-50 · C26 y C27, RF-51 · C23 y C24 y RF-54 · C13 (RO-118)
  · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C9 · RUTAS final de la tanda» y el comando citado
- **C10** · Dado el `config` y el `middleware` de `capausuario_nicho_juridico/middleware.ts` · Cuando se prueban con
  `unstable_doesMiddlewareMatch` y, sin cookie, con `middleware(new NextRequest(...))` · Entonces no se interceptan `/`,
  `/contacto`, `/terminos`, `/privacidad`, `/precios`, `/entrar`, `/crear-cuenta` ni `/acceso/google`. Sí se interceptan
  `/inicio`, `/configuracion/seguridad` y `/operaciones/abc`. Sin cookie, `/configuracion/seguridad` responde con una
  `location` de ruta `/entrar` y consulta `volver=/configuracion/seguridad`
  · **Integración:** permisos — une RF-54 · C18 y RF-55 · C28 con RF-53 (portada pública) y el tramo `google` de RF-50 · C23
  · **Verifica:** `capausuario_nicho_juridico/cierre2-integracion.test.ts` › «C10 · páginas públicas de la tanda y las que piden sesión»

*Navegación*
- **C11** · Dado la ruta `@capabase/estructura/rutas/venta` (default export) con `productName` «Producto Prueba», el
  `venta` de prueba de `01-spec-RF-53.md` §5, `hrefConSesion="/inicio"`, `hrefTerminos="/terminos"`,
  `hrefPrivacidad="/privacidad"` y `jobNounPlural="operaciones"`. `api.me` rechaza con `ApiError(401, …)` y `api.plans`
  resuelve «Plan A» (visible, `orden` 1, `precioMensual` «49000», límites 30 y 3) y «Plan B» (visible, `orden` 2,
  `precioMensual` «», límites 10 y 1) · Cuando se dibuja · Entonces:
  - dentro de `<main>` hay un enlace «Crear cuenta» a `/crear-cuenta` y uno «Contactar» a `/contacto`;
  - el `article` «Plan A» muestra «30 operaciones al mes» y «+ IVA», y su enlace «Crear cuenta con el plan Plan A» va a
    `/crear-cuenta`. El de «Plan B» muestra «Contactar por el plan Plan B» a `/contacto`;
  - el `footer` tiene una navegación con nombre accesible «Términos y privacidad» con «Términos de servicio» a `/terminos`
    y «Política de privacidad» a `/privacidad`;
  - para cada uno de `/crear-cuenta`, `/contacto`, `/terminos` y `/privacidad` existe
    `capausuario_nicho_juridico/app/<segmento>/page.tsx`;
  - `router.replace` no se llamó.

  · **Integración:** navegación — une RF-53 · C4, C7 y C19 con RF-54 · C18, RF-55 · C14 y C16, RF-56 · C15 y RF-57 · C25
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capa_estructura_sass/src/integracion/cierre2.test.tsx` › «C11 · la portada lleva a crear cuenta, contacto y textos legales»
- **C12** · Dado la ruta `@capabase/estructura/rutas/contacto` (default export) con `api.pack` simulado («Producto
  Prueba») · Cuando se dibuja con `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"`, y otra vez sin ellos ·
  Entonces la primera muestra el `h1` «Contacto» y, en el `footer`, la navegación «Términos y privacidad» con los dos
  enlaces de C11. La segunda muestra el `h1` «Contacto» y su `footer` no contiene «Términos» ni «Política de privacidad»
  · **Integración:** navegación — une RF-54 · C14 con RF-55 · C17
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capa_estructura_sass/src/integracion/cierre2.test.tsx` › «C12 · contacto enlaza los textos legales»
- **C13** · Dado `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` con texto y la ruta `@capabase/estructura/rutas/crear-cuenta`
  con `hrefInicio="/inicio"`, `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"` · Cuando se dibuja, se llenan
  los cuatro campos con datos válidos y se pulsa «Crear cuenta» con la casilla sin marcar · Entonces:
  - hay un enlace «Continuar con Google» a `/api/auth/google?volver=%2Finicio`;
  - la casilla «Acepto los términos y la política de privacidad» enlaza «términos» a `/terminos` y «política de
    privacidad» a `/privacidad`;
  - bajo la casilla se ve `ACEPTAR` y `api.register` no se llamó.

  · **Integración:** navegación — une RF-50 · C20 con RF-55 · C18 y RF-53 · C4
  · **Verifica:** `capa_estructura_sass/src/integracion/cierre2.test.tsx` › «C13 · crear cuenta con casilla y Google»
- **C14** · Dado el ingreso con Google activo y la ruta `@capabase/estructura/rutas/entrar` con
  `searchParams = { volver: "/operaciones/abc", motivo: "inactividad" }`, `hrefInicio="/inicio"` y los dos `href` legales.
  `api.login` resuelve primero `{ terminosPendientes: true }` y después `{ segundoFactor: "codigo", challenge: "ch_1" }`.
  `api.loginTotp` es una promesa que se resuelve a mano con una sesión · Cuando se dibuja, la persona entra con correo y
  contraseña, pulsa «Aceptar y continuar», escribe `123456` y pulsa «Entrar» · Entonces:
  - antes del formulario se ve «Tu sesión se cerró por inactividad.» en un `role="status"`, y «Continuar con Google» va a
    `/api/auth/google?volver=%2Foperaciones%2Fabc`;
  - tras el primer envío se ve «Actualizamos los términos de servicio y la política de privacidad. Para continuar,
    revísalos y acéptalos.»;
  - al aceptar, `api.login` se llama con el mismo correo, la misma contraseña y `{ aceptaTerminos: true }`, y se ve
    «Código de tu app de autenticación»;
  - mientras `api.loginTotp("ch_1", "123456")` no resuelve, el botón dice «Verificando…» y está deshabilitado;
  - al resolver, `router.replace` se llama una vez con `"/operaciones/abc"`.

  · **Integración:** navegación — une RF-52 · C12 y C13 con RF-55 · C20 y C21, RF-51 · C26 y RF-50 · C20
  · **Respuesta:** issue.md §Respuestas RF-55 · P3
  · **Verifica:** `capa_estructura_sass/src/integracion/cierre2.test.tsx` › «C14 · tras el cierre por inactividad se vuelve a la pantalla con términos y código»
- **C15** · Dado `window.history.replaceState(null, "", "/entrar?volver=%2Foperaciones%2Fabc#segundoFactor=codigo&challenge=ch_g")`
  y la ruta `Entrar` con `searchParams = { volver: "/operaciones/abc" }` · Cuando se dibuja, se escribe `123456` y se
  pulsa «Entrar» · Entonces:
  - sin pedir correo ni contraseña se ve «Código de tu app de autenticación» y el campo «Código de 6 dígitos»;
  - tras montarse, `window.location.hash` es `""` y `window.location.search` sigue siendo `?volver=%2Foperaciones%2Fabc`;
  - se llama `api.loginTotp("ch_g", "123456")` y después `router.replace("/operaciones/abc")`;
  - si `api.loginTotp` rechaza con `ApiError(401, "Tu sesión terminó. Vuelve a entrar.")`, se ve ese texto junto al
    formulario, «Entrar» vuelve a estar habilitado y `router.replace` no se llamó;
  - con el fragmento `#segundoFactor=inscribir&challenge=ch_i&secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&otpauth=otpauth%3A%2F%2Ftotp%2FPrueba%3Fsecret%3DJBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP`
    se ven «Escanea el código con tu app de autenticación. Si no puedes escanearlo, escribe la clave a mano.» y el campo
    «Primer código de tu app»;
  - con `#segundoFactor=otro` se ve el formulario de siempre, con el campo «Correo».

  · **Integración:** navegación — une RF-51 · C26–C28 con C1, C2 y C24 de esta spec
  · **Respuesta:** issue.md §Respuestas RF-50 · P1 («fragmento que la página borra al leerlo»)
  · **Verifica:** `capa_estructura_sass/src/integracion/cierre2.test.tsx` › «C15 · Entrar toma el paso que deja la vuelta de Google»
- **C16** · Dado el nicho jurídico construido · Cuando se leen `capausuario_nicho_juridico/app/page.tsx` y
  `capausuario_nicho_juridico/app/contacto/page.tsx` · Entonces los dos contienen `hrefTerminos="/terminos"` y
  `hrefPrivacidad="/privacidad"`, y `app/page.tsx` contiene además `hrefConSesion="/inicio"`, `jobNounPlural=` y
  `jobNoun.plural`
  · **Integración:** navegación — une RF-53 · C14 con RF-55 · C29
  · **Verifica:** `capausuario_nicho_juridico/cierre2-integracion.test.ts` › «C16 · el nicho pasa los enlaces legales y la unidad»
- **C17** · Dado un trabajo de «Empresa Prueba» con `informe.pdf` subido con la firma PDF (`%PDF-1.7`) · Cuando Persona
  pide `GET jobs/:id/files/:archivo` sin parámetros, y aparte se pasa
  `http://localhost/api/jobs/job_x/files/fil_x` por `unstable_getResponseFromNextConfig` con el `next.config` del jurídico,
  `NODE_ENV=production` y `SENTRY_DSN` vacío · Entonces:
  - la respuesta del núcleo trae `Content-Disposition` que empieza con `inline;`, `X-Content-Type-Options: nosniff` y
    `Content-Security-Policy` igual a «La CSP de RF-45» (`01-spec-RF-45.md` §5);
  - la respuesta de la configuración trae la CSP de `securityHeaders({ production: true })`;
  - las dos CSP traen `frame-ancestors 'self'` y ninguna contiene `sandbox`, `object-src 'none'` ni `default-src 'none'`.

  · **Integración:** navegación (visor) — une RF-45 · C5 con RF-46 · C3, C4 y C5 y RF-48 · C18
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C17 · el original del trabajo se sirve en línea con su CSP» y
  `capausuario_nicho_juridico/cierre2-integracion.test.ts` › «C17 · la API también lleva la CSP de los nichos»

*Documentos (correo, cobro y Sentry simulados; nunca un envío real)*
- **C18** · Dado el motor arrancado en `T` con el almacenamiento sano, tres operadores (`olga@prueba.test` y
  `pablo@prueba.test` activos, `pedro@prueba.test` inactivo), Beto y Lía con su factor activo. Después se borra todo
  `respaldos/`, se borra el candado `respaldo:2026-12-22` de `tareas_corridas`, se vacía el registro de correos y el
  almacenamiento pasa a rechazar todo `put` que empieza con `respaldos/` · Cuando llega `POST /api/contacto` con `B`,
  Persona llama `DELETE team/<id de Beto>/totp`, Lía llama `POST auth/totp/backup-codes` con un código y después
  `POST auth/totp/disable` con el primero de sus códigos de respaldo nuevos, y se corre `POST /api/plataforma/tareas` con
  `Authorization: Bearer cron-prueba-0000-0000` · Entonces:
  - los correos anotados son exactamente 7: «Nuevo mensaje de contacto» a `olga@prueba.test` y a `pablo@prueba.test`,
    «Quitaron tu segundo factor» a `beto@prueba.cl`, «Tus códigos de respaldo cambiaron» y «Tu segundo factor se
    desactivó» a `lia@prueba.cl`, y «Sin respaldo hace más de 48 horas» a `olga@prueba.test` y a `pablo@prueba.test`;
  - ninguno va a `pedro@prueba.test` ni a `persona@prueba.cl`;
  - ninguno contiene «Quiero una demostración.», `+56 9 0000 0000` ni el `correo` de `B`;
  - la bitácora de «Empresa Prueba» suma «segundo factor quitado», «códigos de respaldo nuevos» y «segundo factor
    desactivado», una vez cada una;
  - la entrada `respaldo` del resumen queda `estado: "error"` y `fetch` no recibió ninguna llamada.

  · **Integración:** documentos — une RF-54 · C2, RF-51 · C15, C16, C19 y C21, y RF-49 · C6, C9 y S3
  · **Respuesta:** issue.md §Respuestas RF-51 · P2 («avisan por correo a la persona»)
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C18 · los correos de la tanda van solo a quien corresponde»
- **C19** · Dado un almacén con `planes` vacía al arrancar, las variables de Mercado Pago de `01-spec-RF-57.md` C6
  (`CAPABASE_COBRO=mercadopago`, `MP_API_URL=https://mp.prueba.test`, `MP_ACCESS_TOKEN=token-falso-de-prueba`,
  `MP_WEBHOOK_SECRET=secreto-falso-de-prueba`) con `fetch` simulado, y Persona con datos de facturación completos ·
  Cuando el operador llama `PATCH plataforma/plans/estudio { "precioMensual": "30000" }`, Persona llama `GET plans` y
  `POST account/subscribe { "planId": "estudio" }`, se aplica un `pago_confirmado` de `mercadopago` por `"35700"` del
  intento creado (como `01-spec-RF-57.md` C8) y el operador llama `GET plataforma/orgs/<id de Empresa Prueba>` · Entonces:
  - antes del `PATCH`, `GET plans` trae `independiente`, `estudio`, `profesional` y `empresa` con `precioTotal: ""`, y
    `GET account` de Persona responde `limites` `{ trabajosMes: 100, miembros: 10 }`;
  - después del `PATCH`, `estudio` trae `precioIva: "5700"` y `precioTotal: "35700"`;
  - el cuerpo de `POST https://mp.prueba.test/preapproval` lleva `auto_recurring.transaction_amount` = `35700`;
  - tras el pago, `GET account` responde `planId: "estudio"` y `limites` `{ trabajosMes: 30, miembros: 3 }`, y la colección
    `cobros` de la empresa tiene un cobro con `monto: "35700"`, `neto: "30000"` e `iva: "5700"`;
  - la respuesta de `GET plataforma/orgs/<id>` trae `plan.precioMensual: "30000"` y `plan.precioTotal: "35700"`;
  - toda URL anotada en `fetch` empieza con `https://mp.prueba.test/`.

  · **Integración:** documentos — une RF-56 · C1 con RF-57 · C5, C6, C8 y C22 (y RF-11: la prueba en `profesional`)
  · **Respuesta:** issue.md §Respuestas RF-57 · P2 («la consola propone el total con IVA»)
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C19 · contratar un plan de la semilla nueva cobra el total con IVA»
- **C20** · Dado el motor arrancado en `T` con `reportarError = vi.fn()` y `console.error` espiado. Después se borra el
  candado `respaldo:2026-12-22` de `tareas_corridas`, el almacén de datos pasa a lanzar `Error("falla de prueba")` al
  insertar en `contactos` y el almacenamiento de archivos pasa a rechazar todo `put` que empieza con `respaldos/` ·
  Cuando llega `POST /api/contacto` con `B` desde `x-real-ip: 203.0.113.7` y después se corre
  `POST /api/plataforma/tareas` con el Bearer de prueba · Entonces:
  - el contacto responde 500 con el cuerpo exacto `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}`;
  - `reportarError` recibió `{ origen: "api", metodo: "POST", ruta: "contacto" }` y `{ origen: "tarea", ruta: "tarea respaldo" }`,
    cada una una vez y después de su `console.error` (`invocationCallOrder`);
  - `JSON.stringify` de los segundos argumentos de `reportarError` no contiene el `correo` de `B`, `203.0.113.7` ni
    «Estudio Prueba».

  · **Integración:** documentos — une RF-48 · C8 y C12 con RF-54 · C1 y RF-49 · C1 y C6
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C20 · una ruta y una tarea nuevas avisan a Sentry sin datos»

*Coherencia entre bloques (comandos: corren varias suites juntas o miden el diff de la tanda)*
- **C21** · Dado la tanda construida (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) ·
  Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck`,
  `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter capausuario_nicho_juridico test`, `pnpm --filter capausuario_nicho_juridico typecheck`,
  `pnpm --filter capausuario_nicho_generico test` y `pnpm build` · Entonces los ocho terminan con código 0
  · **Integración:** estados — une las suites de los bloques 1–6 con los tres archivos de esta spec
  · **Verifica:** los ocho comandos y su código de salida. Diff de la integración para el auditor:
  `git diff origin/dev...HEAD -- 'capabase_core/test/integracion-acceso-venta.test.ts' 'capa_estructura_sass/src/integracion/cierre2.test.tsx' 'capausuario_nicho_juridico/cierre2-integracion.test.ts' ':(exclude).fabrica'`
- **C22** · Dado la tanda construida · Cuando se corren juntos
  `pnpm --filter @capabase/core exec vitest run test/intentos.test.ts test/tareas.test.ts`,
  `pnpm --filter capausuario_nicho_juridico exec vitest run montaje.test.ts middleware.test.ts`,
  `pnpm --filter capausuario_nicho_generico exec vitest run montaje.test.ts middleware.test.ts`,
  `pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion-plan.test.tsx src/acceso/paginas.test.tsx src/publico/precios.test.tsx`
  y los `grep -c -F` de estos siete nombres de caso:
  - `it("C23 · limpieza de tokens, sesiones e intentos"` en `capabase_core/test/tareas.test.ts`;
  - `it("C5 · rutas comunes montadas con los valores del nicho"` en `capausuario_nicho_juridico/montaje.test.ts`;
  - `it("C10 · matcher del jurídico"` en `capausuario_nicho_juridico/middleware.test.ts`;
  - `it("C8 · contratar con redirección"` en `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`;
  - `it("C13 · crear cuenta con cuatro campos y sin casilla"` en `capa_estructura_sass/src/acceso/paginas.test.tsx`;
  - `it("C29 · aceptar la invitación abre la sesión"` en `capa_estructura_sass/src/acceso/paginas.test.tsx`;
  - `it("C8 · cabecera y pie sin enlaces legales"` en `capa_estructura_sass/src/publico/precios.test.tsx`.

  Entonces los cuatro `vitest` terminan con código 0 y cada `grep` imprime `1` (hoy los siete imprimen `1`). Son los casos
  viejos que RF-46 · C9, RF-47 · C14, RF-54 · C21 y RF-55 · C15 protegen por nombre, medidos sobre lo que dejaron todos los
  bloques juntos (RF-49, RF-51, RF-52, RF-53, RF-56 y RF-57 cambian esos archivos)
  · **Integración:** permisos — une RF-46 · C9, RF-47 · C14, RF-54 · C21 y RF-55 · C15 con el §4 de RF-49, RF-51, RF-52,
  RF-53, RF-56 y RF-57
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** los cuatro comandos y los siete `grep`
- **C23** · Dado la tanda construida · Cuando se corre
  `git diff origin/dev...HEAD --stat -- capabase_core/test/intentos.test.ts capabase_core/test/api.test.ts capabase_core/test/topes-cuerpo.test.ts capausuario_nicho_juridico/middleware.test.ts capausuario_nicho_generico/middleware.ts capa_estructura_sass/src/publico/precios.test.tsx ':(exclude).fabrica'`
  · Entonces no imprime nada. Ningún §4 de la tanda trae esos seis archivos (Grep de la fila en las 13 specs de la tanda,
  22-dic-2026)
  · **Integración:** permisos — une RF-47 · C14, RF-48 · C23, RF-54 · C21 y RF-55 · C15 en lo que comparten
  · **Verifica:** el comando y su salida vacía

*Estados nuevos de esta vuelta (Respuestas RF-50 · P6 y RF-51 · P2)*
- **C24** · Dado «Otra Prueba» con `otro@prueba.cl` sin confirmar (`correoVerificado: false`), su sesión A del registro,
  su factor activo (hecho con la sesión A) y `PATCH settings { exigirSegundoFactor: true }` hecho por él; el token del ID
  de Google con `email` `otro@prueba.cl` y `sub` `sub-o` · Cuando hace el inicio de Google con `volver=/inicio`, llega la
  vuelta válida y después `POST auth/login/totp { challenge, code }` con un código del `secret` del fragmento · Entonces:
  - la vuelta responde 303 a `/entrar?volver=%2Finicio`, sin cookie de sesión, con fragmento `segundoFactor=inscribir`,
    `challenge`, `secret` (cumple `/^[A-Z2-7]{32}$/`, distinto del secreto que tenía antes) y `otpauth`;
  - `GET auth/me` con la sesión A responde 401 con el cuerpo `TERMINO` (sin `code`), y `POST auth/login` de
    `otro@prueba.cl` con su contraseña de registro responde 401 «El correo o la contraseña no coinciden»;
  - `POST auth/login/totp` responde 200 con `Set-Cookie` de sesión y `backupCodes` de 10 textos;
  - `GET auth/me` con la cookie nueva responde `correoVerificado: true` y `segundoFactor: true`.

  · **Integración:** estados — une RF-50 · C6 y S11 con RF-51 · C13 y RF-52 · C19 (el cierre por la limpieza no es por inactividad)
  · **Respuesta:** issue.md §Respuestas RF-50 · P6 y RF-50 · P1 («con segundo factor activo o exigido nunca abre la sesión»)
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C24 · Google limpia una cuenta sin confirmar y respeta la exigencia»
- **C25** · Dado Persona con su factor activo y «Empresa Prueba» sin `exigirSegundoFactor` · Cuando Persona llama
  `POST auth/totp/disable { code }` con un código, después hace el inicio de Google con `volver=/inicio` y su vuelta
  válida; luego, con la sesión que abrió esa vuelta, activa su factor de nuevo, llama
  `PATCH settings { exigirSegundoFactor: true }`, llama `POST auth/totp/disable { code }` con un código y hace otro inicio de
  Google con su vuelta válida · Entonces:
  - el primer `disable` responde 200 y la bitácora suma «segundo factor desactivado»;
  - la primera vuelta responde 303 a `/inicio` con la cookie de sesión del pack y una `Location` sin fragmento;
  - el segundo `disable` responde 409 «Tu empresa exige el segundo factor.» y `GET auth/me` sigue con
    `user.segundoFactor === true`;
  - la segunda vuelta responde 303 a `/entrar` con fragmento `segundoFactor=codigo` y sin cookie de sesión.

  · **Integración:** estados — une RF-51 · C18 y C20 con RF-50 · C5 y C1 de esta spec
  · **Respuesta:** issue.md §Respuestas RF-51 · P2
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C25 · desactivar el factor cambia lo que pide Google»

Comando de la integración: `pnpm --filter @capabase/core exec vitest run test/integracion-acceso-venta.test.ts`,
`pnpm --filter @capabase/estructura exec vitest run src/integracion/cierre2.test.tsx` y
`pnpm --filter capausuario_nicho_juridico exec vitest run cierre2-integracion.test.ts`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** las pruebas usan `MemoryStore`, carpeta temporal, `fetch` simulado (solo Google simulado y
  `https://mp.prueba.test`), un doble de correo y `reportarError` simulado. Nunca usan la base, Google, Mercado Pago,
  Sentry ni el correo reales. Con código real, estos caminos escriben en `users` (`googleSub`, factor, `terminos`), en
  `sesiones`, `intentos`, `orgs.settings`, `contactos`, `cobros` y `respaldos/`; mandan correos y cobran con IVA. La única
  escritura irreversible que este bloque pone en camino es la limpieza de RF-50 · P6 antes de decidir el paso (C24): borra
  la contraseña y el factor de una cuenta sin confirmar y revoca sus sesiones; la construye RF-50 y aquí solo se ordena
  con la decisión de paso. Sin orquestador.
- **Riesgo de seguridad:** C1–C4, C24 y C25 fijan que Google no abre una sesión sin el código, sin los términos ni contra la
  exigencia de la empresa. C6 fija que el alta con Google no salta el límite por IP. C7–C10 fijan roles y páginas públicas.
  El paso del segundo factor viaja en el fragmento de la URL (S1): no llega al servidor ni a sus registros, y tampoco sale
  en `Referer`; la página lo borra al leerlo (C15). El `challenge` vence a los 5 minutos, sirve una vez y no es una sesión
  (`01-spec-RF-51.md` C10). Mientras el bloque 3 esté construido y este no, la vuelta de Google de quien tiene el factor
  abre la sesión sin código (`01-spec-RF-50.md` §6): si este bloque queda parcial, el PR no debe llegar a `dev`.
- **Nivel esperado: alto** para la tanda (`capabase_core/src/{api,auth,engine}/**` por la skill `reglas-proyecto`;
  `middleware.ts`, `next.config.ts`, `package.json` y el lockfile por el contrato de riesgo). Este bloque toca además
  `capabase_core/src/api/handler.ts` y `src/engine/capabase.ts` (alto) para unir Google con el paso de RF-51. Nada de
  `.claude/`, `.github/` ni `*.check.mjs`. Sin auto-merge.
- **S1** · El paso del segundo factor que deja la vuelta de Google viaja en el fragmento de la `Location`
  (`#segundoFactor=…&challenge=…`, y al inscribir también `secret` y `otpauth`), con los mismos campos que el paso de
  `POST auth/login` de RF-51; en la consulta solo va `volver`. Fuente: Respuesta RF-50 · P1 («lo une INT-1 con su S1
  (fragmento que la página borra al leerlo)»); `01-spec-RF-51.md` C13 (forma del paso).
- **S2** · Orden de los pasos al entrar, con contraseña o con Google: credenciales → términos (RF-55) → segundo factor
  (RF-51) → sesión. Con términos pendientes no se emite `challenge`. Fuente: Respuesta RF-55 · P3; `01-spec-RF-55.md` S4.
- **S3** · Crear cuenta con Google cuenta en los mismos 5 por hora por IP que `POST auth/register`, por
  `pedidoPorIp("crear-cuenta", ip)`, con la regla de conteo de `01-spec-RF-47.md` S3 (todo pedido que llega a la ruta,
  también los 400 y 409). Fuente: Respuestas RF-47 · P1 y RF-50 · P3; `01-spec-RF-47.md` S10.
- **S4** · Con el correo sin confirmar, la vuelta primero limpia (RF-50 · P6) y después decide el paso: con el factor ya
  borrado, solo hay paso si la empresa lo exige (`inscribir`, C24); si no, abre la sesión (`01-spec-RF-50.md` C6). Fuente:
  `01-spec-RF-50.md` S11; Respuestas RF-50 · P1 y P6.
- **S5** · Las pruebas del núcleo van en `capabase_core/test/` (gana la skill `reglas-proyecto` sobre la prueba co-ubicada
  de `spec-factory`; se reporta). Las de pantalla van en `capa_estructura_sass/src/integracion/` y las del nicho en su
  raíz, como en la tanda C.
- **S6** · El rastro de auditoría de cada paso son la bitácora de la empresa (`GET audit`), `sesiones`, `intentos` y el
  doble de correo. La skill `plataforma-datos` no define otro para este proyecto (se reporta).
- **S7** · Si un bloque quedó parcial o bloqueado (estado de la tanda), sus criterios de aquí quedan en rojo y se informan
  como de ese bloque, salvo lo que `01-spec-RF-55.md` S7 y `01-spec-RF-53.md` §6 pasan a INT-1, que se construye en las
  filas «si un bloque quedó parcial» de §4 (Respuesta RF-55 · P4). Lo que exija otro archivo, o un bloque entero que no
  existe, el constructor lo avisa como pendiente (FA-128).
- **S8** · En C18 y C20 el candado del día se borra a mano porque las diarias ya corren al arrancar (RF-28): sin eso,
  `POST plataforma/tareas` no vuelve a correr `respaldo` el mismo día. Fuente: `01-spec-RF-49.md` C3 («tras borrar su candado»).
- **S9** · El reloj de las pruebas avanza 30 s antes de cada código TOTP nuevo de una misma persona (datos comunes): un
  código ya usado en su paso de 30 s no sirve (`01-spec-RF-51.md` C9). Por eso en C5 las sesiones A y B se abren en
  instantes distintos (`TA`, `TB`) y los plazos se cuentan desde cada uno. En C18, Lía desactiva con un código de respaldo
  nuevo, que también vale para desactivar (`01-spec-RF-51.md` C19).

## 7. Preguntas abiertas
Ninguna. INT-1 · P1, P2 y P3 de la vuelta anterior las contestó `issue.md` §Respuestas: P1 la aplicaron RF-46 · C9, RF-47 ·
C14, RF-54 · C21 y RF-55 · C15 (aquí C22 los corre juntos); P2 la aplicaron RF-50 · C27 y RF-51 · C24 (aquí C9); P3 la
aplicó RF-55 · C16 y C17 (aquí C11 y C12). Las respuestas de otras RF que dejan algo a esta spec están en C1–C8, C15,
C18, C19, C24 y C25.

## 8. Fuera de la Spec
- El transporte del paso del segundo factor en el fragmento (S1) y el orden de los pasos (S2) no están en la Spec: los
  fijan las Respuestas RF-50 · P1 y RF-55 · P3 para unir RF-50, RF-51 y RF-55, que sí piden el resultado.
- La limpieza de una cuenta sin confirmar al enlazar Google (C24) y desactivar el propio factor (C25) tampoco están en la
  Spec: vienen de las Respuestas RF-50 · P6 y RF-51 · P2, que mandan sobre esta spec; el responsable puede llevarlas a RF-50
  y RF-51 cuando versione la Spec.
- Nada más del issue queda fuera: el issue no pide para la integración nada distinto de las filas de la Spec (`issue.md:14-16`).
