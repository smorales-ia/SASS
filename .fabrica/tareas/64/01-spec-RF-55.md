# Spec · tarea 64 · RF-55 · Términos y privacidad públicos (tanda «cierre 2», bloque 5)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 5/7 (con RF-53 y RF-54)

## 1. Objetivo
Cualquier visitante del nicho jurídico puede leer los términos de servicio y la política de privacidad en `/terminos` y
`/privacidad`, con su versión y fecha, y con el aviso «Versión preliminar» mientras el responsable no los apruebe. Quien
crea una cuenta tiene que aceptarlos (se guardan versión y fecha), y cuando la versión cambia, cada persona la acepta al
volver a entrar. El mecanismo vive en el núcleo y en `@capabase/estructura`; los textos, en el nicho (ADR-002).

## 2. Contexto (fuentes)
- Spec §1.12 · **RF-55** (fuente del requisito; sin ⚠ en el mapa). Leída por el mapa, línea 174.
- Spec §1.12 RF-53 y RF-54 (mismo bloque 5: portada y `/contacto`, desde donde también se enlazan los textos).
- Spec §1.11 RF-50 (ingreso con Google, bloque 3) y RF-51 (segundo factor, bloque 3): crean cuenta o entran por otro
  camino. `01-spec-RF-50.md` §3 NO y su P2 dejan a esta spec la aceptación al crear cuenta con Google.
- Spec §1.3 RF-04 (sesión en `sesiones`, 14 días) · RF-36 (pantallas de acceso) · RF-42 (`/precios` y su pie).
- Respuestas de la tanda C (`.fabrica/tareas/27/issue.md:27` y `01-spec-RF-42.md` P3): la casilla de términos y los
  enlaces del pie se dejaron «para la RF de páginas legales», que es esta.
- Fuente visual (se adapta, no se copia lo simulado): `capa_estructura_sass/v0/acceso/components/estructura/acceso/form-crear-cuenta.tsx:54,103-123`
  (casilla y su error) y `capa_estructura_sass/v0/publico/components/estructura/publico/pie-publico.tsx:17-30` (enlaces del pie).
- `capa_estructura_sass/06-plan-cierre-tandas.md` §5 A: el responsable revisa la «Versión preliminar».
- RO-99 (lo que solo agrega no rompe pruebas viejas) · RO-86 (sin datos reales) · RO-106 (sin colección nueva: el dato
  va en el registro de la persona, que los tres almacenes guardan entero).
- Skills: `reglas-proyecto` (§Mensajes, §Regla D; `src/api/**`, `src/auth/**` y `src/engine/**` son riesgo alto),
  `stack-app` (§Innegociables, §Móvil; el `middleware.ts` del nicho es riesgo alto).

## 3. Alcance
**SÍ**
- `Pack.legal` (opcional) en el núcleo: `version`, `fecha` (AAAA-MM-DD), `preliminar` y las secciones (título y
  párrafos) de `terminos` y de `privacidad`. Sin `pack.legal`, nada de esta RF se activa (el nicho genérico no cambia).
- Textos de partida del nicho jurídico en el pack: borrador, `preliminar: true`, datos legales de la empresa en `______`.
- `/terminos` y `/privacidad` públicas en el nicho jurídico (el middleware no las intercepta): título, «Versión {version}
  · {fecha larga}», el aviso «Versión preliminar» solo con `preliminar: true`, y las secciones.
- Enlaces «Términos de servicio» y «Política de privacidad» en el pie público (`PiePublico`, que usa `/precios`), en el
  pie de la portada `/` y en `/contacto`, solo cuando el nicho pasa sus rutas.
- Crear cuenta (formulario y `POST auth/register`) y crear cuenta con Google (pantalla de empresa y
  `POST auth/google/cuenta`) exigen aceptar: casilla en la pantalla y `aceptaTerminos: true` en el cuerpo; se guarda
  `terminos: { version, fecha }` en la persona.
- Al entrar con contraseña, si la versión guardada no es la del pack (o no hay ninguna), `POST auth/login` no abre sesión
  y responde `{ terminosPendientes: true }`; repetirlo con `aceptaTerminos: true` guarda la versión y sigue como siempre.
- Al entrar con Google en el mismo caso, la vuelta lleva a `/entrar?terminos=pendiente&volver=…`; aceptar ahí repite el
  ingreso con Google con `terminos=1`, y la vuelta guarda la versión y abre la sesión.
- Pantalla Entrar: el paso «Actualizamos los términos…» con «Aceptar y continuar» (Regla D en el camino de contraseña).
- SDK: `api.register` y `api.googleSignup` llevan `aceptaTerminos`; `api.login` acepta `{ aceptaTerminos }` y devuelve la
  sesión o `{ terminosPendientes: true }`.

**NO**
- Aprobar los textos (quitar «Versión preliminar», llenar los `______`): lo hace el responsable cambiando el pack, con un
  abogado si quiere (`06-plan-cierre-tandas.md` §5 A). La fábrica no redacta textos definitivos.
- Rehacer la portada `/` (→ #64 RF-53, bloque 5 · Spec §1.12 · `issue.md:14-15`): esta spec solo pide los dos enlaces en su pie.
- Construir `/contacto` y `POST contacto` (→ #64 RF-54, bloque 5 · Spec §1.12 · `issue.md:14-15`): esta spec solo pide
  los dos enlaces en esa página.
- Casilla de términos al aceptar una invitación (con contraseña o con Google): la Spec la pide al «crear cuenta»; la
  persona invitada la acepta al volver a entrar (S5, P2).
- Unir el paso de términos con el paso del segundo factor de RF-51 en una prueba de recorrido: bloque de integración
  INT-1 (S4, P3). Esta spec solo fija el orden: primero términos, después segundo factor.
- Cerrar las sesiones abiertas cuando cambia la versión: la Spec dice «al volver a entrar».
- Textos legales para el nicho genérico; cambiar `GET pack` / `PackInfo`; rutas nuevas en `RUTAS`; colecciones nuevas;
  una fila de bitácora por la aceptación; mostrar en la consola o en Configuración qué versión aceptó cada persona.
- Dependencias nuevas; colores o componentes fuera de `capa_estructura_sass/src/ui/` (skill `stack-app`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `SeccionLegal`, `PackLegal`, `Pack.legal?`, `User.terminos?: { version, fecha }` |
| `capabase_core/src/engine/capabase.ts` | modificar | registrar la versión al crear cuenta (también con Google); `login` con `aceptaTerminos` y el caso pendiente |
| `capabase_core/src/api/handler.ts` | modificar | exigir la aceptación en `auth/register` y `auth/google/cuenta`; `aceptaTerminos` en `auth/login`; `terminos=1` en `auth/google` y su vuelta |
| `capabase_core/src/auth/google.ts` | modificar | llevar `terminos` en la cookie firmada del inicio (la crea RF-50, bloque 3) |
| `capabase_core/src/client.ts` | modificar | `register` y `googleSignup` con `aceptaTerminos`; `login` con opciones y respuesta pendiente |
| `capabase_core/test/terminos.test.ts` | crear | C1–C10 |
| `capa_estructura_sass/src/publico/pagina-legal.tsx` | crear | página de un texto legal: cabecera, título, versión y fecha, «Versión preliminar», secciones, pie |
| `capa_estructura_sass/src/publico/pie-publico.tsx` | modificar | `hrefTerminos?` y `hrefPrivacidad?`: con ambos, los dos enlaces |
| `capa_estructura_sass/src/publico/pagina-precios.tsx` | modificar | pasar los dos `href` opcionales al pie |
| `capa_estructura_sass/src/publico/precios-conectada.tsx` | modificar | recibir y pasar los dos `href` opcionales |
| `capa_estructura_sass/src/publico/index.ts` | modificar | exportar `PaginaLegal` |
| `capa_estructura_sass/src/rutas/legal.tsx` | crear | punto de montaje de `/terminos` y `/privacidad` (`documento`, `productName`, `legal`) |
| `capa_estructura_sass/src/rutas/precios.tsx` | modificar | props opcionales `hrefTerminos` y `hrefPrivacidad` |
| `capa_estructura_sass/src/acceso/casilla-terminos.tsx` | crear | casilla «Acepto los términos y la política de privacidad» con sus enlaces y su error |
| `capa_estructura_sass/src/acceso/paso-terminos.tsx` | crear | paso de Entrar cuando la versión cambió |
| `capa_estructura_sass/src/acceso/form-crear-cuenta.tsx` | modificar | casilla solo con los dos `href`; `aceptaTerminos: true` en los datos |
| `capa_estructura_sass/src/acceso/form-empresa-google.tsx` | modificar | casilla solo con los dos `href` (la crea RF-50, bloque 3) |
| `capa_estructura_sass/src/acceso/paginas.tsx` | modificar | `ValoresAcceso` con los dos `href` opcionales; paso de términos en `PaginaEntrar`; `aceptaTerminos` en crear cuenta y Google |
| `capa_estructura_sass/src/acceso/index.ts` | modificar | exportar lo nuevo |
| `capa_estructura_sass/src/rutas/entrar.tsx` | modificar | leer `terminos=pendiente` de la consulta |
| `capa_estructura_sass/src/rutas/acceso.tsx` | modificar | pasar los dos `href` al tramo `google` |
| `capa_estructura_sass/src/publico/legal.test.tsx` | crear | C11–C13 |
| `capa_estructura_sass/src/acceso/terminos.test.tsx` | crear | C14–C19 |
| `capausuario_nicho_juridico/lib/legal.ts` | crear | textos de partida (borrador) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `legal` en el pack |
| `capausuario_nicho_juridico/app/terminos/page.tsx` | crear | monta `rutas/legal` con `documento="terminos"` |
| `capausuario_nicho_juridico/app/privacidad/page.tsx` | crear | monta `rutas/legal` con `documento="privacidad"` |
| `capausuario_nicho_juridico/middleware.ts` | modificar | `terminos` y `privacidad` fuera del `matcher` |
| `capausuario_nicho_juridico/app/crear-cuenta/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` |
| `capausuario_nicho_juridico/app/entrar/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` |
| `capausuario_nicho_juridico/app/acceso/[...ruta]/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` |
| `capausuario_nicho_juridico/app/precios/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` |
| `capausuario_nicho_juridico/app/page.tsx` | modificar | los dos enlaces en el pie de la portada |
| `capausuario_nicho_juridico/app/contacto/page.tsx` | modificar | los dos enlaces (la página la crea RF-54 en este bloque) |
| `capausuario_nicho_juridico/legal.test.ts` | crear | C20–C22 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Datos de las pruebas** (inventados, RO-86): pack de prueba con `legal = { version: "0.2", fecha: "2026-12-01",
preliminar: true, terminos: [{ titulo: "Uso del servicio", parrafos: ["Texto de prueba de términos."] }], privacidad:
[{ titulo: "Datos que guardamos", parrafos: ["Texto de prueba de privacidad."] }] }` (y otro igual sin `legal`); persona
`persona@prueba.cl`, contraseña `clave-prueba-1`, empresa «Empresa Prueba», `productName` «Producto Prueba»; reloj fijo
en `2026-12-22T12:00:00.000Z`; `MemoryStore` o `FileStore` temporal; Google simulado como en `01-spec-RF-50.md` §5.
`ACEPTAR` = «Para crear la cuenta debes aceptar los términos y la política de privacidad.».

**Del cambio**
- **C1** · Dado el pack con `legal` · Cuando se llama `POST /api/auth/register` con empresa, nombre, correo y contraseña
  válidos, una vez sin `aceptaTerminos` y otra con `aceptaTerminos: false` · Entonces las dos responden 400
  `{"error": ACEPTAR}`, sin `Set-Cookie`, y la colección `users` no tiene `persona@prueba.cl` ni `orgs` una empresa nueva
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C1 · crear cuenta sin aceptar»
- **C2** · Dado el pack con `legal` · Cuando se llama `POST /api/auth/register` con los mismos datos y
  `aceptaTerminos: true` · Entonces responde 201 con la cookie de sesión y la persona guardada tiene
  `terminos` `{ "version": "0.2", "fecha": "2026-12-22T12:00:00.000Z" }`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C2 · crear cuenta guarda versión y fecha»
- **C3** · Dado el pack sin `legal` · Cuando se llama `POST /api/auth/register` sin `aceptaTerminos` · Entonces responde
  201 con la cookie de sesión y la persona no tiene la clave `terminos`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C3 · sin textos legales no cambia nada»
- **C4** · Dado `persona@prueba.cl` con `terminos.version` `"0.1"` (y, en otra corrida, sin la clave `terminos`) y el
  pack en `"0.2"` · Cuando se llama `POST /api/auth/login` con la contraseña correcta y sin `aceptaTerminos` · Entonces
  responde 200 con el cuerpo exacto `{"terminosPendientes":true}`, sin `Set-Cookie`; la colección `sesiones` no suma
  registros; `lastLoginAt` y `terminos` de la persona no cambian
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C4 · versión cambiada no abre sesión»
- **C5** · Dado C4 · Cuando se llama `POST /api/auth/login` con la contraseña correcta y `aceptaTerminos: true` · Entonces
  responde 200 con la sesión y la cookie de sesión (`Max-Age=1209600`); la persona queda con `terminos`
  `{ "version": "0.2", "fecha": "2026-12-22T12:00:00.000Z" }`; y un `POST /api/auth/login` siguiente sin `aceptaTerminos`
  responde 200 con la cookie de sesión
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C5 · aceptar al volver a entrar»
- **C6** · Dado C4 · Cuando se llama `POST /api/auth/login` con la contraseña `otra-clave-1` y `aceptaTerminos: true` ·
  Entonces responde 401 `{"error":"El correo o la contraseña no coinciden"}` y `terminos.version` sigue en `"0.1"`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C6 · contraseña errada no acepta»
- **C7** · Dado `persona@prueba.cl` con `terminos` `{ "version": "0.2", "fecha": "2026-12-05T10:00:00.000Z" }` · Cuando
  se llama `POST /api/auth/login` con la contraseña correcta y sin `aceptaTerminos` · Entonces responde 200 con la cookie
  de sesión y `terminos.fecha` sigue en `"2026-12-05T10:00:00.000Z"`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C7 · misma versión entra sin pedir nada»
- **C8** · Dado el pack con `legal`, el ingreso con Google activo y un alta pendiente de Google para `persona@prueba.cl`
  (`01-spec-RF-50.md` C9) · Cuando se llama `POST /api/auth/google/cuenta` con `{"orgName":"Empresa Prueba"}` · Entonces
  responde 400 `{"error": ACEPTAR}` y no crea persona ni empresa; y con `{"orgName":"Empresa Prueba","aceptaTerminos":true}`
  responde 201 con la cookie de sesión y la persona tiene `terminos` `{ "version": "0.2", "fecha": "2026-12-22T12:00:00.000Z" }`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C8 · crear cuenta con Google exige aceptar»
- **C9** · Dado el ingreso con Google activo y `persona@prueba.cl` con `terminos.version` `"0.1"` · Cuando la vuelta
  válida de Google llega tras `GET /api/auth/google?volver=%2Foperaciones%2Fabc` · Entonces responde 303 con `Location`
  de ruta `/entrar` y consulta `terminos=pendiente` y `volver=/operaciones/abc`, sin cookie de sesión y con `terminos`
  sin cambio; y cuando la vuelta llega tras `GET /api/auth/google?terminos=1&volver=%2Foperaciones%2Fabc`, responde 303
  a `/operaciones/abc` con la cookie de sesión y la persona queda con `terminos.version` `"0.2"`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C9 · entrar con Google con versión cambiada»
- **C10** · Dado `fetch` simulado · Cuando se llaman `api.login("persona@prueba.cl", "clave-prueba-1")`,
  `api.login("persona@prueba.cl", "clave-prueba-1", { aceptaTerminos: true })`, `api.register({ orgName: "Empresa
  Prueba", name: "Persona Prueba", email: "persona@prueba.cl", password: "clave-prueba-1", aceptaTerminos: true })` y
  `api.googleSignup("Empresa Prueba", true)` · Entonces los cuerpos enviados son, en orden,
  `{"email":"persona@prueba.cl","password":"clave-prueba-1"}`, el mismo con `"aceptaTerminos":true`, el de registro con
  `"aceptaTerminos":true` y `{"orgName":"Empresa Prueba","aceptaTerminos":true}`; y `api.login` resuelve con
  `{ terminosPendientes: true }` cuando la respuesta trae ese cuerpo
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C10 · SDK con aceptaTerminos»
- **C11** · Dado la ruta `Legal` de `capa_estructura_sass/src/rutas/legal.tsx` con `productName` «Producto Prueba» y el
  `legal` de prueba · Cuando se dibuja con `documento="terminos"` y luego con `documento="privacidad"` · Entonces la
  primera muestra un encabezado de nivel 1 «Términos de servicio», el texto «Versión 0.2 · 1 de diciembre de 2026», el
  texto «Versión preliminar», un encabezado «Uso del servicio» y «Texto de prueba de términos.»; la segunda, el
  encabezado de nivel 1 «Política de privacidad», «Datos que guardamos» y «Texto de prueba de privacidad.»; y con
  `preliminar: false` ninguna muestra «Versión preliminar»
  · **Verifica:** `capa_estructura_sass/src/publico/legal.test.tsx` › «C11 · página de un texto legal»
- **C12** · Dado `PiePublico` con `productName` «Producto Prueba», `hrefTerminos="/terminos"` y
  `hrefPrivacidad="/privacidad"` · Cuando se dibuja · Entonces dentro de una navegación con nombre accesible
  «Información legal» hay un enlace «Términos de servicio» a `/terminos` y uno «Política de privacidad» a `/privacidad`;
  y sin los dos `href`, el pie no contiene «Términos» ni «Política de privacidad»
  · **Verifica:** `capa_estructura_sass/src/publico/legal.test.tsx` › «C12 · pie con enlaces legales»
- **C13** · Dado la ruta `Precios` con `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"` y el SDK simulado ·
  Cuando se dibuja · Entonces el `footer` tiene los dos enlaces de C12; y las pruebas existentes
  `capa_estructura_sass/src/publico/precios.test.tsx` › «C8 · cabecera y pie sin enlaces legales» y
  `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C13 · crear cuenta con cuatro campos y sin casilla» siguen pasando
  sin cambios (RO-99)
  · **Verifica:** `capa_estructura_sass/src/publico/legal.test.tsx` › «C13 · precios pasa los enlaces al pie» y
  `git diff origin/dev...HEAD --stat -- capa_estructura_sass/src/publico/precios.test.tsx capa_estructura_sass/src/acceso/paginas.test.tsx ':(exclude).fabrica'` sin líneas
- **C14** · Dado `PaginaCrearCuenta` con `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"` · Cuando se llenan
  los cuatro campos con datos válidos, la casilla queda sin marcar y se pulsa «Crear cuenta» · Entonces aparece una
  casilla (`role="checkbox"`) con la etiqueta «Acepto los términos y la política de privacidad», cuyo «términos» enlaza a
  `/terminos` y «política de privacidad» a `/privacidad`; bajo ella se muestra ACEPTAR; y `api.register` no se llamó
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C14 · crear cuenta pide la casilla»
- **C15** · Dado C14 con la casilla marcada · Cuando se pulsa «Crear cuenta» · Entonces se llama `api.register` con
  `{ orgName, name, email, password, aceptaTerminos: true }`; mientras no resuelve, el botón está deshabilitado y dice
  «Creando cuenta…»; si rechaza con `ApiError(400, ACEPTAR)`, ese texto aparece junto al formulario y el botón vuelve a
  «Crear cuenta» habilitado; y sin los dos `href`, la pantalla no muestra casilla y `api.register` se llama sin la clave
  `aceptaTerminos`
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C15 · crear cuenta envía la aceptación»
- **C16** · Dado `PaginaEntrar` con los dos `href` y `api.login` que resuelve `{ terminosPendientes: true }` · Cuando la
  persona escribe correo y contraseña y pulsa «Entrar» · Entonces se muestra «Actualizamos los términos de servicio y la
  política de privacidad. Para continuar, revísalos y acéptalos.», con enlaces a `/terminos` y `/privacidad`, y el botón
  «Aceptar y continuar»; `router.replace` no se llamó
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C16 · paso de términos al entrar»
- **C17** · Dado C16 · Cuando se pulsa «Aceptar y continuar» · Entonces se llama `api.login` con el mismo correo, la misma
  contraseña y `{ aceptaTerminos: true }`; mientras no resuelve, el botón está deshabilitado y dice «Aceptando…», y sigue
  así tras resolver con una sesión hasta `router.replace` con el destino de siempre; si rechaza sin red, se muestra «No
  hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.» y el botón vuelve a «Aceptar y continuar»
  habilitado (Regla D)
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C17 · aceptar y entrar con feedback»
- **C18** · Dado la ruta `Entrar` con el ingreso con Google activo, los dos `href` y la consulta
  `terminos=pendiente&volver=/operaciones/abc` · Cuando se dibuja · Entonces muestra el texto de C16 y un enlace
  «Aceptar y continuar» cuyo `href` tiene ruta `/api/auth/google` y consulta `terminos=1` y `volver=/operaciones/abc`
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C18 · paso de términos tras Google»
- **C19** · Dado la pantalla de empresa de Google (tramo `google` de la ruta `Acceso`) con los dos `href` y «Empresa
  Prueba» escrito · Cuando se pulsa «Crear cuenta» con la casilla sin marcar y luego marcada · Entonces la primera vez
  muestra ACEPTAR sin llamar a `api.googleSignup`, y la segunda llama `api.googleSignup("Empresa Prueba", true)`
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C19 · empresa con Google pide la casilla»
- **C20** · Dado `pack.legal` de `capausuario_nicho_juridico/lib/pack.ts` · Cuando se lee · Entonces `preliminar` es
  `true`; `version` no está vacía; `fecha` cumple `/^\d{4}-\d{2}-\d{2}$/`; `terminos` y `privacidad` tienen al menos una
  sección cada uno; el texto unido de cada uno contiene «Razón social: ______», «RUT: ______» y «Domicilio: ______»; y
  ninguno contiene «!», «¡» ni coincide con `/\b(?:OpenAI|GPT|ChatGPT|Claude|Anthropic|Gemini|Mistral|Llama|Copilot|DeepSeek)\b/i`
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C20 · textos de partida en borrador»
- **C21** · Dado el `config` de `capausuario_nicho_juridico/middleware.ts` · Cuando se prueba con
  `unstable_doesMiddlewareMatch` · Entonces `/terminos` y `/privacidad` no se interceptan y `/inicio` sí
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C21 · páginas legales públicas»
- **C22** · Dado el nicho jurídico · Cuando se leen sus páginas · Entonces `app/terminos/page.tsx` y
  `app/privacidad/page.tsx` importan `@capabase/estructura/rutas/legal` y usan `pack.legal`; `app/crear-cuenta/page.tsx`,
  `app/entrar/page.tsx`, `app/acceso/[...ruta]/page.tsx` y `app/precios/page.tsx` contienen `hrefTerminos="/terminos"` y
  `hrefPrivacidad="/privacidad"`; y `app/page.tsx` y `app/contacto/page.tsx` contienen `"/terminos"` y `"/privacidad"`
  (hoy los seis archivos que existen dan 0 coincidencias)
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C22 · enlaces desde pie, crear cuenta y contacto»

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe `terminos` en el registro de la persona (`users`) al crear cuenta y al aceptar al entrar;
  es un campo nuevo y opcional, sin migración. Tras el despliegue, toda persona de `dev` (también el usuario de
  demostración) tendrá que aceptar en su próximo ingreso, porque nadie tiene versión guardada. Ninguna escritura al
  orquestador (no hay). Pruebas con almacén temporal; nunca la base de `dev` ni de producción.
- **Riesgo de seguridad:** la aceptación solo se guarda con la contraseña correcta (C6) o tras una vuelta de Google válida
  (C9); `terminos=1` viaja en la cookie firmada del inicio de RF-50, no en la vuelta.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/handler.ts` (`src/api/**`), `capabase_core/src/auth/google.ts`
  (`src/auth/**`), `capabase_core/src/engine/capabase.ts` (skill `reglas-proyecto`) y
  `capausuario_nicho_juridico/middleware.ts` (middleware de autenticación). Nunca auto-merge.
- **S1** · Una sola versión y fecha para los dos textos: la Spec dice «con versión y fecha» y «cuando cambia la versión»,
  en singular. Aprobar = el responsable cambia `preliminar` a `false` en el pack (Spec RF-55, «hasta que el responsable
  los apruebe»; `06-plan-cierre-tandas.md` §5 A).
- **S2** · Los «datos legales de la empresa» son razón social, RUT y domicilio (C20); el resto del borrador lo redacta el
  constructor a partir de lo que el producto hace (`capabase_core/docs/PRIVACIDAD.md`), sin datos reales (RO-86) y sin
  nombres de modelos ni proveedores de IA (skill `reglas-proyecto`).
- **S3** · Literales: «Términos de servicio», «Política de privacidad», la casilla y ACEPTAR salen de la fuente visual v0
  (§2); «Versión preliminar» de la Spec; «Creando cuenta…» y el mensaje sin red, del código y del SDK. Son nuevos y sin
  fuente: el formato «Versión {version} · {fecha}» (con `formatoFechaLarga` de `capa_estructura_sass/src/lib/formato.ts`),
  el texto del paso de C16, «Aceptar y continuar» y «Aceptando…» (P1).
- **S4** · Orden al entrar con contraseña: primero la contraseña, después términos, después el paso del segundo factor de
  RF-51 (`01-spec-RF-51.md`); con términos pendientes no se emite el `challenge`. Lo une INT-1 (P3).
- **S5** · Aceptar una invitación no es «crear cuenta»: la persona invitada queda sin versión y se le pide al volver a
  entrar (C4, segunda corrida).
- **S6** · Sin `pack.legal` (nicho genérico y paquetes de prueba del núcleo) no se exige ni se guarda nada (C3, C15): las
  pruebas viejas que llaman `register` o `login` siguen igual (RO-99). Las del nicho jurídico que llaman `app.register`
  directo (`tests/flujo-escritura.test.ts`, `tests/informe-final.test.ts`, `tests/muestra.test.ts`) no pasan por la
  ruta: la exigencia vive en `POST auth/register` y `POST auth/google/cuenta`, no en el motor.
- **S7** · Los bloques 3 (RF-50, RF-51) y la página `/contacto` de RF-54 se construyen antes que esta RF o en su mismo
  bloque; `auth/google.ts`, `form-empresa-google.tsx` y `app/contacto/page.tsx` ya existen al construir (P4).
- **S8** · 375 px sin desborde: la página legal usa el mismo ancho y cabecera/pie de `/precios`; lo mira el robot de
  capturas del PR (skill `stack-app` §Móvil).

## 7. Preguntas abiertas
- P1 · Textos sin fuente: «Versión 0.2 · 1 de diciembre de 2026», «Actualizamos los términos de servicio y la política de
  privacidad. Para continuar, revísalos y acéptalos.», «Aceptar y continuar» / «Aceptando…». Se usan y el responsable los
  corrige en la revisión (`CLAUDE.md`, «Autonomía») · **Bloquea:** no · **Se resuelve con:** Spec §1.12 RF-55
- P2 · ¿Aceptar una invitación también debe mostrar la casilla (en vez de pedirla al volver a entrar, S5)? · **Bloquea:**
  no · **Se resuelve con:** Spec §1.12 RF-55 y §1.3 RF-08
- P3 · INT-1 debe unir C4/C5 de esta spec con el paso del segundo factor de `01-spec-RF-51.md` (C6, C13) y con la vuelta
  de Google de `01-spec-RF-50.md` (C5) en el orden de S4 · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-51.md`,
  `01-spec-RF-50.md`
- P4 · Si el bloque 3 o RF-54 quedan bloqueados o parciales, C8, C9, C18, C19 y la parte de `/contacto` de C22 no se
  pueden cumplir en este bloque y pasan a INT-1 o al responsable · **Bloquea:** no · **Se resuelve con:** `tanda.md`

## 8. Fuera de la Spec
- Ver o exportar qué versión aceptó cada persona (consola, Configuración o `org/export`).
- Un flujo de aprobación de los textos desde la consola (hoy se aprueba cambiando el pack).
- Textos legales del nicho genérico.
- Avisar por correo a las personas cuando cambia la versión.
