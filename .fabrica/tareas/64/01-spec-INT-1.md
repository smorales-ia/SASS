# Spec · tarea 64 · INT-1 · Integración de la tanda «cierre 2 · seguridad, acceso y venta» (bloque 7)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, paquete `@capabase/estructura` y nicho jurídico) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 (tanda, `· solo INT-1`, bloque 7 de 7)
- Sin «Respuestas» en el issue (la sección viene vacía, `issue.md:18-19`).

## 1. Objetivo
Probar juntos, sobre un mismo motor y en las pantallas comunes, los caminos que los bloques 1 a 6 construyen por separado:
entrar con Google pasa por los términos y el segundo factor igual que la contraseña, la sesión que abren se cierra por
inactividad, el alta con Google cuenta en el límite por IP, la portada lleva a contacto, a crear cuenta y a los textos
legales, los planes de la portada nombran la unidad del pack, y los correos, el cobro con IVA y los avisos a Sentry salen
con los datos que fija la Spec. Lo notan quien visita, quien entra y los operadores. Solo une lo que las specs de los
bloques se dejan entre sí; no agrega comportamiento.

## 2. Contexto (fuentes)
- **Specs de la tanda** (todas `Estado: LISTA`, leídas completas): `01-spec-RF-45.md` y `01-spec-RF-46.md` (bloque 1),
  `01-spec-RF-47.md` y `01-spec-RF-52.md` (bloque 2), `01-spec-RF-50.md` y `01-spec-RF-51.md` (bloque 3),
  `01-spec-RF-56.md` y `01-spec-RF-57.md` (bloque 4), `01-spec-RF-53.md`, `01-spec-RF-54.md` y `01-spec-RF-55.md`
  (bloque 5), `01-spec-RF-48.md` y `01-spec-RF-49.md` (bloque 6). Cada criterio cita los que une («RF-xx · Cn»).
- **Spec §1.11** (leída por el mapa, líneas 151–166; sin ⚠): RF-50 («RN-08 y RF-51 se mantienen»), RF-51 («entrar (con
  contraseña o con Google) pide el código»), RF-47 («crear cuenta admite 5 por hora por IP»), RF-52 («tras entrar, llega a
  la pantalla donde estaba»), RF-45, RF-46 («el visor de documentos y el paso a la página de pago siguen funcionando»),
  RF-48, RF-49. **Spec §1.12** (líneas 168–176): RF-53 («los planes visibles (RF-42)» y «Contactar»), RF-54 («El botón
  «Contactar» de `/precios` lleva aquí»), RF-55 («enlazados desde el pie, crear cuenta y contacto»), RF-56 («los textos …
  de las pantallas dicen `pack.branding.jobNoun`»), RF-57. Referencias: RF-05 (mensaje del 429), RF-04 (14 días), RF-11.
- **Lo que las hermanas dejan a esta** (Grep `→ #64` y las líneas «INT-1» de cada spec):
  - Google y segundo factor: `01-spec-RF-50.md` §3 NO (1.ª línea) y P1 («el bloque de integración (INT-1) debe unirlos»);
    `01-spec-RF-51.md` §3 NO (1.ª línea, «→ #64 RF-50») y P3. Ningún SÍ lo tiene: es de esta spec.
  - Alta con Google y límite por IP: `01-spec-RF-47.md` P1 y `01-spec-RF-50.md` §3 NO (3.ª línea) y P3 («lo une INT-1»).
  - Términos, segundo factor y Google en orden: `01-spec-RF-55.md` §3 NO, S4 y P3.
  - Enlaces legales en el pie de la portada y de `/contacto`: `01-spec-RF-53.md` §3 NO (2.ª línea) y `01-spec-RF-54.md`
    P1. `01-spec-RF-55.md` §3 SÍ los pide, pero su §4 solo trae `app/page.tsx` y `app/contacto/page.tsx`, no las pantallas
    comunes que dibujan ese pie.
  - Unidad del pack en las tarjetas de la portada: `01-spec-RF-53.md` §3 NO (3.ª línea, «→ #64 RF-56»). `01-spec-RF-56.md`
    §3 SÍ cubre `/precios`, Plan y consola, no la portada.
  - Visor con dos CSP: `01-spec-RF-45.md` §6 («Para INT-1 y RF-46») y `01-spec-RF-46.md` §6 («lo prueba la spec de
    integración»). Enlace a `/contacto`: `01-spec-RF-53.md` §6 («lo mira el bloque de integración»).
  - Listas exactas de rutas públicas: `01-spec-RF-54.md` §6 y P2. Choque de `tareas.test.ts`: `01-spec-RF-54.md` §6
    («Aviso al bloque de integración»). Bloques parciales: `01-spec-RF-55.md` P4.
- **Código medido (FA-48), 22-dic-2026.** Ninguno de los bloques está construido todavía (`tanda.md`: fase specs).
  - Hoy son exactas las listas de rutas públicas de `capabase_core/test/integracion-cobro.test.ts:616-634` («C8 · RUTAS final
    y rutas de máquina») y de `capabase_core/test/integracion-cuentas.test.ts:502-509` («C10 · RUTAS trae…»).
  - `capausuario_nicho_juridico/middleware.ts:25`: el `matcher` deja fuera solo `entrar|crear-cuenta|acceso|precios|plataforma`.
  - `capa_estructura_sass/src/publico/pie-publico.tsx` solo muestra `productName`.
  - `capa_estructura_sass/src/publico/tarjeta-plan.tsx:44` dice «trabajos al mes» fijo y `:35` ya muestra «+ IVA».
  - `capa_estructura_sass/src/acceso/paginas.tsx:60-75` (`PaginaEntrar`) y `src/rutas/entrar.tsx` solo leen `volver`.
  - `capabase_core/src/api/handler.ts:516-526`: las rutas `plataforma/*` piden la sesión de operador, nunca la de una empresa.
  - Arneses de referencia: `capa_estructura_sass/src/integracion/navegacion.test.tsx` (tanda C),
    `capausuario_nicho_juridico/permisos-integracion.test.ts` (matriz del `middleware`), `capabase_core/test/ayudantes/operador.ts`.
- **Skills:** `reglas-proyecto` (las pruebas del núcleo van en `capabase_core/test/`; mensajes canónicos; Regla D;
  `src/api/**`, `src/auth/**` y `src/engine/**` son riesgo alto) · `stack-app` (primitivas y tema, 375 px; §Sentry: ruta
  como patrón y aviso tras el log) · `plataforma-datos` y `plataforma-automatizacion` vacías: el rastro de cada paso es la
  bitácora de la empresa (`GET audit`), `sesiones`, `intentos`, `avisos` y el doble de correo (se reporta en §6).
- RO-118 (rutas nuevas en `RUTAS` y en la matriz) · RO-99 (pruebas viejas) · RO-86 (datos inventados) · ADR-002 · ADR-050.

## 3. Alcance
**SÍ**
- Tres archivos de prueba de integración: uno del núcleo (un motor por caso, `MemoryStore`, Google, Mercado Pago y correo
  simulados), uno de pantallas en `capa_estructura_sass/src/integracion/` y uno del nicho jurídico.
- **Estados:** la vuelta de Google con el factor activo, o con la empresa que lo exige, no abre sesión. Lleva a Entrar
  con el paso del segundo factor de RF-51, que se completa con `POST auth/login/totp` (C1, C2). Términos pendientes van
  antes que el segundo factor, con contraseña y con Google (C3, C4). Toda sesión abierta así se cierra por inactividad
  (C5). Crear cuenta con Google cuenta en los 5 por hora por IP de crear cuenta (C6).
- **Permisos:** Seguridad por rol con las tarjetas de RF-51 y RF-52 juntas (C7). Reglas de rol, de empresa y de consola en
  la API (C8). `RUTAS` final con las cinco públicas nuevas (C9). Matriz del `middleware` con las páginas públicas nuevas (C10).
- **Navegación:** portada → crear cuenta, contacto y textos legales, con la unidad del pack en sus planes (C11). Pie
  legal de `/contacto` (C12). Crear cuenta con casilla y Google (C13). Entrar tras un cierre por inactividad, con términos
  y código (C14). Entrar con el paso que trae la vuelta de Google (C15). Montaje en el nicho (C16). El original de un
  trabajo con las dos CSP (C17).
- **Documentos:** correos de contacto, de quitar el segundo factor y de respaldo atrasado, en un mismo motor (C18). Cobro
  con la semilla nueva y el IVA (C19). Avisos a Sentry de una ruta y de una tarea nuevas (C20).
- **Coherencia:** suites completas (C21), casos viejos protegidos por nombre (C22), archivos que nadie toca (C23).
- **Lo mínimo para unir**, solo si al llegar a este bloque falta (§4, filas «solo si falta»):
  - la vuelta de Google pasa por la misma decisión de paso que `POST auth/login` (términos → segundo factor → sesión) y,
    si hay paso de segundo factor, responde 303 a `/entrar` con el paso en el fragmento de la URL (S1);
  - `PaginaEntrar` toma ese paso del fragmento y lo borra de la barra de direcciones;
  - `POST auth/google/cuenta` usa el conteo de crear cuenta por IP de RF-47;
  - la portada y `/contacto` reciben `hrefTerminos` y `hrefPrivacidad` y los pasan a `PiePublico`;
  - la portada recibe `jobNounPlural` y lo pasa a `TarjetaPlan`;
  - las listas exactas de rutas públicas de `integracion-cobro.test.ts` e `integracion-cuentas.test.ts` suman las rutas
    de RF-50 y RF-51.

**NO**
- Rehacer un bloque o repetir sus criterios uno por uno. Cada bloque los prueba en su propio archivo. Un criterio de un
  bloque que no se cumple es de ese bloque, salvo lo de «Lo mínimo para unir».
- Rutas nuevas, textos nuevos, colecciones nuevas, dependencias nuevas o cambios de `package.json`, `next.config.ts`,
  `middleware.ts` o `railway.json` (los hacen RF-46, RF-48, RF-54 y RF-55).
- Que un código errado del segundo factor sume al conteo por IP de 30 ingresos (RF-47): ninguna spec lo pide.
- Pedir la casilla de términos al aceptar una invitación (P2 abierta de `01-spec-RF-55.md`) o desactivar el propio factor
  (P2 abierta de `01-spec-RF-51.md`): ningún criterio de aquí los toca.
- Confirmar con un navegador real que el PDF se abre con las dos CSP (P1 abierta de `01-spec-RF-45.md`, en `dev` tras el merge).
- Editar las specs de los bloques ni la Spec (`docs/_md/`). Los choques entre specs van a §6 y §7.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-acceso-venta.test.ts` | crear | C1–C6, C8, C9, C17 (parte del núcleo), C18–C20 |
| `capa_estructura_sass/src/integracion/cierre2.test.tsx` | crear | C7, C11–C15 (jsdom; SDK, `next/navigation` y `sonner` simulados) |
| `capausuario_nicho_juridico/cierre2-integracion.test.ts` | crear | C10, C16, C17 (parte del nicho) |
| `capabase_core/src/api/handler.ts` | modificar | solo si falta: la vuelta de Google pasa por el paso de RF-51 (303 a `/entrar` con fragmento); `POST auth/google/cuenta` cuenta en el límite de crear cuenta por IP |
| `capabase_core/src/engine/capabase.ts` | modificar | solo si falta: una sola decisión de paso (términos → segundo factor → sesión) para contraseña y Google |
| `capa_estructura_sass/src/acceso/paginas.tsx` | modificar | solo si falta: `PaginaEntrar` toma el paso del fragmento y lo borra |
| `capa_estructura_sass/src/rutas/venta.tsx` | modificar | solo si falta: props `hrefTerminos?`, `hrefPrivacidad?` y `jobNounPlural?` |
| `capa_estructura_sass/src/publico/pagina-venta.tsx` | modificar | solo si falta: los pasa a `PiePublico` y a `TarjetaPlan` |
| `capa_estructura_sass/src/publico/venta-conectada.tsx` | modificar | solo si falta: los pasa a `PaginaVenta` |
| `capa_estructura_sass/src/rutas/contacto.tsx` | modificar | solo si falta: props `hrefTerminos?` y `hrefPrivacidad?` |
| `capa_estructura_sass/src/publico/pagina-contacto.tsx` | modificar | solo si falta: los pasa a `PiePublico` |
| `capa_estructura_sass/src/publico/contacto-conectada.tsx` | modificar | solo si falta: los pasa a `PaginaContacto` |
| `capausuario_nicho_juridico/app/page.tsx` | modificar | solo si falta: `hrefTerminos`, `hrefPrivacidad` y `jobNounPlural` del pack |
| `capausuario_nicho_juridico/app/contacto/page.tsx` | modificar | solo si falta: `hrefTerminos` y `hrefPrivacidad` |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | solo si falta: «C8 · RUTAS final…» suma las 5 rutas públicas de la tanda (RO-99) |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | solo si falta: «C10 · RUTAS trae…» suma las 5 rutas públicas de la tanda (RO-99) |

C21–C23 se miden con comandos. Si otro archivo hace falta para unir, el constructor lo avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (los de toda la tanda) y de `.fabrica/tareas/64/` · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos comunes, todos inventados (RO-86):
- Variables (`vi.stubEnv`): `CAPABASE_APP_URL=https://app.prueba.cl`, `GOOGLE_CLIENT_ID=cliente-prueba`,
  `GOOGLE_CLIENT_SECRET=secreto-prueba`, `CAPABASE_CRON_SECRET=cron-prueba-0000-0000`. `CAPABASE_IVA`,
  `CAPABASE_PLAN_PRUEBA`, `CAPABASE_DIAS_PRUEBA` y `SENTRY_DSN` quedan vacías.
- Motor: pack de prueba «Producto Prueba» con `branding.jobNoun = { singular: "operación", plural: "operaciones" }` y el
  `legal` de `01-spec-RF-55.md` §5 (versión `"0.2"`). `MemoryStore`, `LocalStorage` en carpeta temporal,
  `correo` = doble que anota `{ para, asunto, texto }` y `reportarError` = `vi.fn()`. Un `fetch` simulado responde solo a
  Google, como en `01-spec-RF-50.md` §5 (token del ID con `email` `persona@prueba.cl`, `sub` `sub-1`, `email_verified` `true`).
- «Empresa Prueba»: la crea Persona (`persona@prueba.cl`, contraseña `clave-prueba-1`, admin) con `POST auth/register` y
  `aceptaTerminos: true` desde `x-real-ip: 198.51.100.9`. Beto (`beto@prueba.cl`, `editor`) y Lía (`lia@prueba.cl`,
  `lector`) entran por invitación aceptada con contraseña. «Otra Prueba» tiene a `otro@prueba.cl` (admin). Un operador
  activo `operador@prueba.test` creado con `capabase_core/test/ayudantes/operador.ts`.
- «Activa su factor» = `POST auth/totp/setup` y `POST auth/totp/enable` con el código del instante (`01-spec-RF-51.md` C1–C2).
  «Código» = `totp` de `capabase_core/src/plataforma/totp.ts` sobre el secreto.
- «Inicio de Google con `volver=V`» = `GET /api/auth/google?volver=<V codificado>`. «Vuelta válida» =
  `GET /api/auth/google/vuelta?code=codigo-prueba&state=<state del inicio>` con la cookie del inicio.
- «Fragmento» de una `Location` = `new URLSearchParams(new URL(location, "https://app.prueba.cl").hash.slice(1))`.
- Reloj: `vi.useFakeTimers({ toFake: ["Date"] })`, `T = 2026-12-22T12:00:00.000Z`. «Bitácora» = `GET audit` de la empresa.
- `B` = el mensaje de prueba de `01-spec-RF-54.md` §5 (empresa «Estudio Prueba», teléfono `+56 9 0000 0000`, mensaje
  «Quiero una demostración.»).
- `M` = «Demasiados intentos. Espera unos minutos y vuelve a intentar.». `ACEPTAR` = «Para crear la cuenta debes aceptar
  los términos y la política de privacidad.».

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
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C3 · Google: primero términos, después el código»
- **C4** · Dado lo mismo que C3 (factor activo y `terminos.version` `"0.1"`) · Cuando Persona llama `POST auth/login` con
  su contraseña, después `POST auth/login` con la contraseña y `aceptaTerminos: true`, y después `POST auth/login/totp`
  con el `challenge` y un código · Entonces:
  - el primero responde 200 con el cuerpo exacto `{"terminosPendientes":true}`, sin `Set-Cookie`;
  - el segundo responde 200 con `segundoFactor: "codigo"` y un `challenge`, sin `Set-Cookie`, y la persona queda con
    `terminos.version` `"0.2"`;
  - el tercero responde 200 con cookie de sesión. `sesiones` suma 1 registro, solo en este paso.

  · **Integración:** estados — une RF-55 · C4 y C5 con RF-51 · C6 y C7
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C4 · contraseña: primero términos, después el código»
- **C5** · Dado Persona con su factor activo, «Empresa Prueba» con `PATCH settings { inactividadMinutos: 30 }` hecho por
  ella, y dos sesiones abiertas en `T`: A por Google con código (como C1) y B por contraseña con código. Ninguna se usa
  después · Cuando se llama `GET auth/me` con A en `T + 34 min` y con B en `T + 36 min`, y después Persona entra de nuevo
  con contraseña y código · Entonces:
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

  · **Integración:** estados — une RF-47 · C7 y C11 con RF-50 · C10 y RF-55 · C8
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C6 · crear cuenta con Google cuenta en los 5 por hora por IP»

*Permisos*
- **C7** · Dado `PaginaSeguridad` con `api.me()` simulado de rol `admin`, después `editor` y después `lector`, las tres con
  `user.segundoFactor: false` y `org.settings` vacío, y `api.sessions` con una sesión · Cuando se monta cada una ·
  Entonces:
  - las tres muestran las tarjetas «Segundo factor» (con «Activar segundo factor»), «Cierre por inactividad» (con el
    control «Cerrar una sesión sin uso después de» en «8 horas») y «Sesiones activas»;
  - solo la de `admin` muestra el interruptor «Exigir segundo factor a toda la empresa», el control de inactividad
    habilitado y el botón «Guardar» en esa tarjeta;
  - en `editor` y `lector` el control está deshabilitado y la tarjeta no tiene «Guardar».

  · **Integración:** permisos — une RF-51 · C23 y C25 con RF-52 · C15 y C18
  · **Verifica:** `capa_estructura_sass/src/integracion/cierre2.test.tsx` › «C7 · Seguridad por rol con segundo factor e inactividad»
- **C8** · Dado «Empresa Prueba» con Beto con su factor activo · Cuando Beto y, aparte, Lía, cada uno con su sesión,
  llaman `PATCH settings { "inactividadMinutos": 30 }`, `PATCH settings { "exigirSegundoFactor": true }` y
  `DELETE team/<id de Persona>/totp`; las mismas tres llegan sin cookie; `otro@prueba.cl` llama
  `DELETE team/<id de Beto>/totp`; y Persona, con su cookie de empresa, llama `GET plataforma/contacts` y
  `GET plataforma/summary` · Entonces:
  - las seis de Beto y Lía responden 403 con `error` «Tu rol no permite esta acción»;
  - las tres sin cookie responden 401 con `error` «Tu sesión terminó. Vuelve a entrar.»;
  - la de `otro@prueba.cl` responde 404 con `error` «La persona no existe»;
  - las dos de consola con cookie de empresa responden 401;
  - después, `GET settings` de Persona sigue con `inactividadMinutos: 480` y sin `exigirSegundoFactor: true`, y
    `GET team` trae a Beto con `segundoFactor: true`;
  - el operador, con su sesión, recibe 200 en `GET plataforma/contacts` y en `GET plataforma/summary`, y este último trae
    la clave `respaldo`.

  · **Integración:** permisos — une RF-51 · C12 y C17, RF-52 · C4, RF-54 · C9 y RF-49 · C10
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C8 · rol, empresa y consola en las rutas de la tanda»
- **C9** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando se filtran las públicas (sin `sesion` ni `operador`)
  · Entonces son exactamente las 14 de hoy (`integracion-cobro.test.ts:619-632`) más `GET auth/google`,
  `GET auth/google/vuelta`, `POST auth/google/cuenta`, `POST auth/login/totp` y `POST contacto`. Las con sesión contienen
  `POST auth/totp/setup`, `POST auth/totp/enable` y `DELETE team/:id/totp`. Las de operador contienen
  `GET plataforma/contacts` y `POST plataforma/contacts/:id/answered`. Y
  `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts test/integracion-cobro.test.ts test/integracion-cuentas.test.ts`
  termina con código 0
  · **Integración:** permisos — une RF-50 · C25, RF-51 · C18 y RF-54 · C13 (RO-118)
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C9 · RUTAS final de la tanda» y el comando citado
- **C10** · Dado el `config` y el `middleware` de `capausuario_nicho_juridico/middleware.ts` · Cuando se prueban con
  `unstable_doesMiddlewareMatch` y, sin cookie, con `middleware(new NextRequest(...))` · Entonces no se interceptan `/`,
  `/contacto`, `/terminos`, `/privacidad`, `/precios`, `/entrar`, `/crear-cuenta` ni `/acceso/google`. Sí se interceptan
  `/inicio`, `/configuracion/seguridad` y `/operaciones/abc`. Sin cookie, `/configuracion/seguridad` responde con una
  `location` de ruta `/entrar` y consulta `volver=/configuracion/seguridad`
  · **Integración:** permisos — une RF-54 · C18 y RF-55 · C21 con RF-53 S1 y el tramo `google` de RF-50 · C22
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
  - el `footer` tiene una navegación «Información legal» con «Términos de servicio» a `/terminos` y «Política de
    privacidad» a `/privacidad`;
  - para cada uno de `/crear-cuenta`, `/contacto`, `/terminos` y `/privacidad` existe
    `capausuario_nicho_juridico/app/<segmento>/page.tsx`;
  - `router.replace` no se llamó.

  · **Integración:** navegación — une RF-53 · C4 y C7 con RF-54 · C18, RF-55 · C12 y RF-56 · C15
  · **Verifica:** `capa_estructura_sass/src/integracion/cierre2.test.tsx` › «C11 · la portada lleva a crear cuenta, contacto y textos legales»
- **C12** · Dado la ruta `@capabase/estructura/rutas/contacto` (default export) con `api.pack` simulado («Producto
  Prueba») · Cuando se dibuja con `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"`, y otra vez sin ellos ·
  Entonces la primera muestra el `h1` «Contacto» y, en el `footer`, la navegación «Información legal» con los dos enlaces
  de C11. La segunda muestra el `h1` «Contacto» y su `footer` no contiene «Términos» ni «Política de privacidad»
  · **Integración:** navegación — une RF-54 · C14 con RF-55 · C12
  · **Verifica:** `capa_estructura_sass/src/integracion/cierre2.test.tsx` › «C12 · contacto enlaza los textos legales»
- **C13** · Dado `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` con texto y la ruta `@capabase/estructura/rutas/crear-cuenta`
  con `hrefInicio="/inicio"`, `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"` · Cuando se dibuja, se llenan
  los cuatro campos con datos válidos y se pulsa «Crear cuenta» con la casilla sin marcar · Entonces:
  - hay un enlace «Continuar con Google» a `/api/auth/google?volver=%2Finicio`;
  - la casilla «Acepto los términos y la política de privacidad» enlaza «términos» a `/terminos` y «política de
    privacidad» a `/privacidad`;
  - bajo la casilla se ve `ACEPTAR` y `api.register` no se llamó.

  · **Integración:** navegación — une RF-50 · C19 con RF-55 · C14 y RF-53 · C4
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

  · **Integración:** navegación — une RF-52 · C12 y C13 con RF-55 · C16 y C17, RF-51 · C20 y RF-50 · C19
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

  · **Integración:** navegación — une RF-51 · C20–C22 con C1 y C2 de esta spec
  · **Verifica:** `capa_estructura_sass/src/integracion/cierre2.test.tsx` › «C15 · Entrar toma el paso que deja la vuelta de Google»
- **C16** · Dado el nicho jurídico construido · Cuando se leen `capausuario_nicho_juridico/app/page.tsx` y
  `capausuario_nicho_juridico/app/contacto/page.tsx` · Entonces los dos contienen `hrefTerminos="/terminos"` y
  `hrefPrivacidad="/privacidad"`, y `app/page.tsx` contiene además `jobNounPlural=` y `jobNoun.plural`
  · **Integración:** navegación — une RF-53 · C14 con RF-55 · C22 y RF-56 · S5
  · **Verifica:** `capausuario_nicho_juridico/cierre2-integracion.test.ts` › «C16 · el nicho pasa los enlaces legales y la unidad»
- **C17** · Dado un trabajo de «Empresa Prueba» con `informe.pdf` subido con la firma PDF (`%PDF-1.7`) · Cuando Persona
  pide `GET jobs/:id/files/:archivo` sin parámetros, y aparte se pasa
  `http://localhost/api/jobs/job_x/files/fil_x` por `unstable_getResponseFromNextConfig` con el `next.config` del jurídico
  y `NODE_ENV=production` · Entonces:
  - la respuesta del núcleo trae `Content-Disposition` que empieza con `inline;`, `X-Content-Type-Options: nosniff` y la
    CSP de `01-spec-RF-45.md` S4;
  - la respuesta de la configuración trae la CSP de `securityHeaders({ production: true })`;
  - las dos CSP traen `frame-ancestors 'self'` y ninguna contiene `sandbox`, `object-src 'none'` ni `default-src 'none'`.

  · **Integración:** navegación (visor) — une RF-45 · C5 y S4 con RF-46 · C3, C4 y C5
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C17 · el original del trabajo se sirve en línea con su CSP» y
  `capausuario_nicho_juridico/cierre2-integracion.test.ts` › «C17 · la API también lleva la CSP de los nichos»

*Documentos (correo, cobro y Sentry simulados; nunca un envío real)*
- **C18** · Dado el motor arrancado en `T` con el almacenamiento sano, tres operadores (`olga@prueba.test` y
  `pablo@prueba.test` activos, `pedro@prueba.test` inactivo) y Beto con su factor activo. Después se borra todo
  `respaldos/`, se borra el candado `respaldo:2026-12-22` de `tareas_corridas`, se vacía el registro de correos y el
  almacenamiento pasa a rechazar todo `put` que empieza con `respaldos/` · Cuando llega `POST /api/contacto` con `B`,
  Persona llama `DELETE team/<id de Beto>/totp` y se corre `POST /api/plataforma/tareas` con
  `Authorization: Bearer cron-prueba-0000-0000` · Entonces:
  - los correos anotados son exactamente 5: «Nuevo mensaje de contacto» a `olga@prueba.test` y a `pablo@prueba.test`,
    «Quitaron tu segundo factor» a `beto@prueba.cl`, y «Sin respaldo hace más de 48 horas» a `olga@prueba.test` y a
    `pablo@prueba.test`;
  - ninguno va a `pedro@prueba.test`, a `persona@prueba.cl` ni a `lia@prueba.cl`;
  - ninguno contiene «Quiero una demostración.», `+56 9 0000 0000` ni el `correo` de `B`;
  - la entrada `respaldo` del resumen queda `estado: "error"` y `fetch` no recibió ninguna llamada.

  · **Integración:** documentos — une RF-54 · C2, RF-51 · C15 y C16, y RF-49 · C6, C9 y S3
  · **Verifica:** `capabase_core/test/integracion-acceso-venta.test.ts` › «C18 · los correos de la tanda van solo a quien corresponde»
- **C19** · Dado un almacén con `planes` vacía al arrancar, las variables de Mercado Pago de `01-spec-RF-57.md` C6
  (`CAPABASE_COBRO=mercadopago`, `MP_API_URL=https://mp.prueba.test`, `MP_ACCESS_TOKEN=token-falso-de-prueba`,
  `MP_WEBHOOK_SECRET=secreto-falso-de-prueba`) con `fetch` simulado, y Persona con datos de facturación completos ·
  Cuando el operador llama `PATCH plataforma/plans/estudio { "precioMensual": "30000" }`, Persona llama `GET plans` y
  `POST account/subscribe { "planId": "estudio" }`, y se aplica un `pago_confirmado` de `mercadopago` por `"35700"` del
  intento creado (como `01-spec-RF-57.md` C8) · Entonces:
  - antes del `PATCH`, `GET plans` trae `independiente`, `estudio`, `profesional` y `empresa` con `precioTotal: ""`, y
    `GET account` de Persona responde `limites` `{ trabajosMes: 100, miembros: 10 }`;
  - después del `PATCH`, `estudio` trae `precioIva: "5700"` y `precioTotal: "35700"`;
  - el cuerpo de `POST https://mp.prueba.test/preapproval` lleva `auto_recurring.transaction_amount` = `35700`;
  - tras el pago, `GET account` responde `planId: "estudio"` y `limites` `{ trabajosMes: 30, miembros: 3 }`, y la colección
    `cobros` de la empresa tiene un cobro con `monto: "35700"`, `neto: "30000"` e `iva: "5700"`;
  - toda URL anotada en `fetch` empieza con `https://mp.prueba.test/`.

  · **Integración:** documentos — une RF-56 · C1 con RF-57 · C5, C6 y C8 (y RF-11: la prueba en `profesional`)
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
- **C22** · Dado la tanda construida · Cuando se corren
  `pnpm --filter @capabase/core exec vitest run test/intentos.test.ts test/tareas.test.ts`,
  `pnpm --filter capausuario_nicho_juridico exec vitest run montaje.test.ts middleware.test.ts`,
  `pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion-plan.test.tsx src/acceso/paginas.test.tsx src/publico/precios.test.tsx`
  y los `grep -c -F` de estos cinco nombres de caso:
  - `it("C23 · limpieza de tokens, sesiones e intentos"` en `capabase_core/test/tareas.test.ts`;
  - `it("C5 · rutas comunes montadas con los valores del nicho"` en `capausuario_nicho_juridico/montaje.test.ts`;
  - `it("C8 · contratar con redirección"` en `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`;
  - `it("C13 · crear cuenta con cuatro campos y sin casilla"` en `capa_estructura_sass/src/acceso/paginas.test.tsx`;
  - `it("C8 · cabecera y pie sin enlaces legales"` en `capa_estructura_sass/src/publico/precios.test.tsx`.

  Entonces los tres `vitest` terminan con código 0 y cada `grep` imprime `1` (hoy los cinco imprimen `1`). Así se mide lo
  que protegen RF-46 · C9, RF-47 · C14, RF-54 · C21 y RF-55 · C13, cuyos archivos otros bloques sí cambian (§6, P1).
  · **Integración:** permisos — une RF-46 · C9, RF-47 · C14, RF-54 · C21 y RF-55 · C13 con el §4 de RF-49, RF-51, RF-52,
  RF-53, RF-56 y RF-57
  · **Verifica:** los tres comandos y los cinco `grep`
- **C23** · Dado la tanda construida · Cuando se corre
  `git diff origin/dev...HEAD --stat -- capabase_core/test/intentos.test.ts capabase_core/test/api.test.ts capabase_core/test/topes-cuerpo.test.ts capausuario_nicho_juridico/middleware.test.ts capausuario_nicho_generico/middleware.ts capa_estructura_sass/src/publico/precios.test.tsx ':(exclude).fabrica'`
  · Entonces no imprime nada. Ningún §4 de la tanda trae esos seis archivos (Grep en las specs `01-spec-RF-*.md` de la
  tanda, 22-dic-2026)
  · **Integración:** permisos — une RF-47 · C14, RF-48 · C23, RF-46 · C9, RF-54 · C21 y RF-55 · C13 en lo que comparten
  · **Verifica:** el comando y su salida vacía

Comando de la integración: `pnpm --filter @capabase/core exec vitest run test/integracion-acceso-venta.test.ts`,
`pnpm --filter @capabase/estructura exec vitest run src/integracion/cierre2.test.tsx` y
`pnpm --filter capausuario_nicho_juridico exec vitest run cierre2-integracion.test.ts`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** las pruebas usan `MemoryStore`, carpeta temporal, `fetch` simulado (solo Google simulado y
  `https://mp.prueba.test`), un doble de correo y `reportarError` simulado. Nunca usan la base, Google, Mercado Pago,
  Sentry ni el correo reales. Con código real, estos caminos escriben en `users` (`googleSub`, factor, `terminos`), en
  `sesiones`, `intentos`, `orgs.settings`, `contactos`, `cobros` y `respaldos/`. Además mandan correos y cobran con IVA.
  Ninguna de esas escrituras nace en este bloque: son de los bloques 1–6.
- **Riesgo de seguridad:** C1–C4 fijan que Google no abre una sesión sin el código ni sin los términos. C6 fija que el
  alta con Google no salta el límite por IP. C8–C10 fijan los roles y las páginas públicas. El paso del segundo factor
  viaja en el fragmento de la URL (S1): no llega al servidor ni a sus registros, y tampoco sale en `Referer`. La página lo
  borra al leerlo (C15). El `challenge` vence a los 5 minutos, sirve una vez y no es una sesión (`01-spec-RF-51.md` C10).
- **Nivel esperado: alto** para la tanda (`capabase_core/src/{api,auth,engine}/**` por la skill `reglas-proyecto`;
  `middleware.ts`, `next.config.ts`, `package.json` y el lockfile por el contrato de riesgo). Solo con sus tres pruebas,
  este bloque sería bajo. Lo sube a alto tocar `capabase_core/src/api/handler.ts` o `src/engine/capabase.ts` (filas «solo si
  falta»). Nada de `.claude/`, `.github/` ni `*.check.mjs`. Sin auto-merge.
- **Choques entre specs de la tanda (técnicos, no de producto), medidos el 22-dic-2026:**
  - *«El archivo no cambia» contra `origin/dev` en toda la tanda.* Varias specs exigen que un archivo no cambie, y otro
    bloque de la tanda sí lo cambia. Con esos criterios tal como están, el auditor ciego marcará FALLA:
    - `01-spec-RF-46.md` · C9 exige sin cambios `*montaje.test.ts` (lo cambia `01-spec-RF-53.md` §4) y
      `*configuracion-plan.test.tsx` (lo cambia `01-spec-RF-57.md` §4);
    - `01-spec-RF-47.md` · C14 y `01-spec-RF-54.md` · C21 exigen sin cambios `capabase_core/test/tareas.test.ts` (lo cambian
      `01-spec-RF-56.md` §4 y `01-spec-RF-49.md` §4);
    - `01-spec-RF-55.md` · C13 exige sin cambios `capa_estructura_sass/src/acceso/paginas.test.tsx` (lo cambian
      `01-spec-RF-51.md` §4 y `01-spec-RF-52.md` §4).

    C22 mide lo que esos criterios protegen (los casos viejos, por nombre, en verde). C23 deja el `git diff` vacío solo
    para los archivos que ningún bloque toca. Ver P1.
  - *Listas exactas de rutas públicas.* RF-50 y RF-51 (bloque 3) agregan 4 rutas públicas. Sus §4 solo traen
    `aislamiento.test.ts`, y las listas exactas de `integracion-cobro.test.ts` e `integracion-cuentas.test.ts` las suma
    solo RF-54 (bloque 5). Por eso el gate del bloque 3 quedará rojo en esos dos archivos. Ver P2. La fila «solo si falta»
    de §4 es la red de este bloque.
  - *§4 incompleto de RF-55.* Su SÍ pide los enlaces en el pie de la portada y de `/contacto`, pero su §4 no trae las
    pantallas comunes que dibujan ese pie (`rutas/venta.tsx`, `pagina-venta.tsx`, `rutas/contacto.tsx`,
    `pagina-contacto.tsx`). Ver P3. Las filas «solo si falta» de §4 son la red de este bloque.
- **S1** · El paso del segundo factor que deja la vuelta de Google viaja en el fragmento de la `Location`
  (`#segundoFactor=…&challenge=…`, y al inscribir también `secret` y `otpauth`). Trae los mismos campos que el paso de
  `POST auth/login` de RF-51. No se agregan rutas ni textos. En la consulta solo va `volver`. Es una decisión técnica para
  unir dos specs: en la consulta, el `secret` quedaría en los registros del servidor y en `Referer`. Fuente:
  `01-spec-RF-51.md` §3 y C13 (forma del paso), `01-spec-RF-50.md` C5 (vuelta 303) y RF-46 (`Referrer-Policy`).
- **S2** · Orden de los pasos al entrar, con contraseña o con Google: credenciales → términos (RF-55) → segundo factor
  (RF-51) → sesión. Con términos pendientes no se emite `challenge`. Fuente: `01-spec-RF-55.md` S4 y C9;
  `01-spec-RF-51.md` §3.
- **S3** · Crear cuenta con Google es «crear cuenta» para RF-47: cuenta en los mismos 5 por hora por IP que
  `POST auth/register`, con la regla de conteo de `01-spec-RF-47.md` S3 (todo pedido que llega a la ruta, también los
  400 y 409). Fuente: Spec RF-47; `01-spec-RF-47.md` P1; `01-spec-RF-50.md` P3.
- **S4** · La portada nombra la unidad del pack en sus tarjetas de plan, igual que `/precios`. Fuente: Spec RF-56 («de las
  pantallas») y RF-53 («los planes visibles (RF-42)»); `01-spec-RF-56.md` C15.
- **S5** · Las pruebas del núcleo van en `capabase_core/test/` (gana la skill `reglas-proyecto` sobre la prueba co-ubicada
  de `spec-factory`; se reporta). Las de pantalla van en `capa_estructura_sass/src/integracion/` y las del nicho en su
  raíz, como en la tanda C.
- **S6** · El rastro de auditoría de cada paso son la bitácora de la empresa (`GET audit`), `sesiones`, `intentos` y el
  doble de correo. La skill `plataforma-datos` no define otro para este proyecto (se reporta).
- **S7** · Si un bloque quedó PARCIAL o bloqueado (`tanda.md`), sus criterios de aquí quedan en rojo y se informan como
  de ese bloque. Este bloque no lo construye, salvo lo de «Lo mínimo para unir» (`01-spec-RF-55.md` P4).
- **S8** · En C18 y C20 el candado del día se borra a mano porque las diarias ya corren al arrancar (RF-28): sin eso,
  `POST plataforma/tareas` no vuelve a correr `respaldo` el mismo día. Fuente: `01-spec-RF-49.md` C3 («tras borrar su candado»).

## 7. Preguntas abiertas
- P1 · RF-46 · C9, RF-47 · C14, RF-54 · C21 y RF-55 · C13 piden un `git diff` vacío sobre archivos que otros bloques de
  la tanda cambian (§6). ¿Se reescriben para medir los casos que protegen por nombre, como C22? · **Bloquea:** no para
  esta spec. Sí para que la auditoría de la tanda pase: el director lo resuelve relanzando esas cuatro specs antes de
  construir · **Se resuelve con:** `01-spec-RF-46.md`, `01-spec-RF-47.md`, `01-spec-RF-54.md` y `01-spec-RF-55.md`, y RO-99
- P2 · ¿Se suman `capabase_core/test/integracion-cobro.test.ts` e `integracion-cuentas.test.ts` al §4 de
  `01-spec-RF-50.md` y `01-spec-RF-51.md`? Sin eso, el gate del bloque 3 queda rojo por las listas exactas de rutas
  públicas · **Bloquea:** no (este bloque los lista «solo si falta») · **Se resuelve con:** RO-99 y `01-spec-RF-54.md` P2
- P3 · ¿Se suman `capa_estructura_sass/src/rutas/venta.tsx`, `src/publico/pagina-venta.tsx`, `src/rutas/contacto.tsx` y
  `src/publico/pagina-contacto.tsx` al §4 de `01-spec-RF-55.md`, que en su SÍ pide esos enlaces? · **Bloquea:** no (este
  bloque los lista «solo si falta») · **Se resuelve con:** Spec RF-55 («enlazados desde el pie, crear cuenta y contacto»)

## 8. Fuera de la Spec
- El transporte del paso del segundo factor en el fragmento (S1) y el orden de los pasos (S2) no están en la Spec: unen
  RF-50, RF-51 y RF-55, que sí piden el resultado.
- Nada del issue queda fuera: el issue no pide para la integración nada distinto de las filas de la Spec (`issue.md:14-16`).
