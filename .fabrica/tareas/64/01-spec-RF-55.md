# Spec · tarea 64 · RF-55 · Términos y privacidad públicos (tanda «cierre 2», bloque 5)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 5/7 (con RF-53 y RF-54)
- **Respuestas aplicadas** (`issue.md` §Respuestas, 22-dic-2026): RF-55 · P1, P2, P3 y P4; RF-50 · P2; RF-54 · P1;
  INT-1 · P1 e INT-1 · P3. La spec se rehízo entera con ellas; ninguna sigue abierta en §7.

## 1. Objetivo
Cualquier visitante del nicho jurídico puede leer los términos de servicio y la política de privacidad en `/terminos` y
`/privacidad`, con su versión y fecha, y con el aviso «Versión preliminar» mientras el responsable no los apruebe. Los
enlaza el pie de las páginas públicas (portada, precios y contacto). Quien crea una cuenta o acepta una invitación tiene
que aceptarlos (se guardan versión y fecha), y cuando la versión cambia, cada persona la acepta al volver a entrar. El
mecanismo vive en el núcleo y en `@capabase/estructura`; los textos, en el nicho (ADR-002).

## 2. Contexto (fuentes)
- Spec §1.12 · **RF-55** (fuente del requisito; sin ⚠ en el mapa). Leída por el mapa, línea 174: «`/terminos` y
  `/privacidad` muestran los textos del nicho, con versión y fecha, enlazados desde el pie, crear cuenta y contacto. Crear
  cuenta exige aceptarlos y guarda versión y fecha; cuando cambia la versión, cada persona la acepta al volver a entrar».
- Spec §1.12 RF-53 (portada) y RF-54 (`/contacto`): mismo bloque 5; sus páginas llevan el pie con los enlaces.
- Spec §1.11 RF-50 (ingreso con Google) y RF-51 (segundo factor), bloque 3. Spec §1.3 RF-04 (sesión de 14 días), RF-08
  (invitaciones) y RF-36 (pantallas de acceso). Spec §1.9 RF-42 (`/precios` y su pie).
- **Respuestas** (`issue.md` §Respuestas):
  - RF-55 · P1: se aceptan los textos nuevos (formato de versión, texto del paso, «Aceptar y continuar» / «Aceptando…»);
    la fecha del borrador es 22 de diciembre de 2026 (C27).
  - RF-55 · P2: aceptar una invitación, con contraseña o con Google, muestra la misma casilla y guarda versión y fecha;
    sin aceptar, 400 y la invitación no se gasta (C10, C11, C24, C25).
  - RF-55 · P3: orden credenciales → términos → segundo factor → sesión (S4); lo une INT-1.
  - RF-55 · P4: lo que dependa de un bloque parcial pasa a INT-1 (S7).
  - RF-50 · P2: la casilla al crear cuenta con Google la toma esta spec (C8, C23).
  - RF-54 · P1: los enlaces de `/contacto` los toma esta spec (C17).
  - INT-1 · P3: `rutas/venta.tsx`, `publico/pagina-venta.tsx`, `rutas/contacto.tsx` y `publico/pagina-contacto.tsx` entran
    a §4 (C16, C17).
  - INT-1 · P1: el caso que protegía un `git diff` vacío se mide por nombre (C15).
- Specs hermanas leídas (22-dic-2026): `01-spec-RF-50.md` (§3 NO, 2.ª línea, «→ #64 RF-55»: casilla y `aceptaTerminos`
  en el alta con Google; C15 invitación con Google; S12 pack sin `legal`), `01-spec-RF-51.md` (S4: invitación y crear
  cuenta abren sesión como hoy), `01-spec-RF-52.md` (§3 NO: el paso de términos al entrar «→ #64 RF-55»),
  `01-spec-RF-53.md` (§3 NO: los enlaces del pie «→ #64 RF-55»; §4 crea `pagina-venta.tsx`, `venta-conectada.tsx` y
  `rutas/venta.tsx`), `01-spec-RF-54.md` (§3 NO: enlaces desde `/contacto` «→ #64 RF-55»; §4 crea `pagina-contacto.tsx`,
  `contacto-conectada.tsx` y `rutas/contacto.tsx`) y `01-spec-INT-1.md` (§3 SÍ «Estados» C3 y C4, «Navegación» C11–C13).
  Grep `→ #64 RF-55`: lo que dejan RF-50, RF-52, RF-53 y RF-54 está en el SÍ de abajo.
- Fuente visual (se adapta, no se copia lo simulado): `capa_estructura_sass/v0/acceso/components/estructura/acceso/form-crear-cuenta.tsx:54,103-123`
  (casilla y su error) y `capa_estructura_sass/v0/publico/components/estructura/publico/pie-publico.tsx:17-30` (enlaces del pie).
- Código medido (FA-48, 22-dic-2026; ningún bloque construido):
  - Nada de términos existe: Grep `terminos|aceptaTerminos` sin resultados en `capabase_core/src`, `capa_estructura_sass/src`
    y el nicho jurídico.
  - `POST auth/invitation/:token/accept` (`capabase_core/src/api/handler.ts:236-239`) llama a `Invitaciones.aceptar`
    (`capabase_core/src/cuentas/invitaciones.ts:97-109`), que gasta el token solo tras validar contraseña y correo.
    Invitar (`POST team`) exige el correo de quien invita confirmado (`capabase_core/src/engine/capabase.ts:554`).
  - `api.acceptInvitation(token, { name, password })` (`capabase_core/src/client.ts:138`); `TarjetaInvitacion`
    (`capa_estructura_sass/src/acceso/tarjeta-invitacion.tsx`) y `PaginaInvitacion` (`src/acceso/paginas.tsx:163-203`).
  - **Guarda de rubro:** `capa_estructura_sass/src/paquete.test.ts:122-131` › «C19 · cero términos de rubro en el
    paquete» falla si un `.ts`/`.tsx` de `src/` que no es prueba contiene `\blegal` (sin distinguir mayúsculas). Por eso los
    archivos y textos del paquete no usan esa palabra (S9); la etiqueta «Información legal» del pie de v0 ya chocó en la
    tanda C (`01-spec-RF-42.md` de #27).
  - `capausuario_nicho_juridico/middleware.ts:25`: el `matcher` deja fuera `entrar|crear-cuenta|acceso|precios|plataforma`.
- RO-99 (lo que solo agrega no rompe pruebas viejas) · RO-86 (sin datos reales) · RO-106 (sin colección nueva: el dato va
  en el registro de la persona, que los tres almacenes guardan entero) · RO-118 (ninguna ruta nueva en `RUTAS`).
- Skills: `reglas-proyecto` (§Mensajes, §Regla D; `src/api/**`, `src/auth/**` y `src/engine/**` son riesgo alto; las
  pruebas del núcleo van en `capabase_core/test/`) y `stack-app` (§Innegociables, §Móvil; el `middleware.ts` del nicho
  es riesgo alto). `plataforma-datos` y `plataforma-automatizacion` no tienen contenido para este proyecto.

## 3. Alcance
**SÍ**
- `Pack.legal` (opcional) en el núcleo: `version`, `fecha` (AAAA-MM-DD), `preliminar` y las secciones (título y
  párrafos) de `terminos` y de `privacidad`. Sin `pack.legal`, nada de esta RF se activa (el nicho genérico no cambia).
- Textos de partida del nicho jurídico en el pack: borrador con fecha 2026-12-22, `preliminar: true`, datos legales de la
  empresa en `______`.
- `/terminos` y `/privacidad` públicas en el nicho jurídico (el middleware no las intercepta): título, «Versión {version}
  · {fecha larga}», el aviso «Versión preliminar» solo con `preliminar: true`, y las secciones.
- Enlaces «Términos de servicio» y «Política de privacidad» en el pie público (`PiePublico`) de `/precios`, de la portada
  `/` y de `/contacto`, solo cuando el nicho pasa sus rutas (Respuestas RF-54 · P1 e INT-1 · P3).
- Crear cuenta (formulario y `POST auth/register`) y crear cuenta con Google (pantalla de empresa y
  `POST auth/google/cuenta`) exigen aceptar: casilla en la pantalla y `aceptaTerminos: true` en el cuerpo; se guarda
  `terminos: { version, fecha }` en la persona (Respuesta RF-50 · P2).
- Aceptar una invitación con contraseña (`TarjetaInvitacion` y `POST auth/invitation/:token/accept`) exige la misma
  casilla y `aceptaTerminos: true`; sin ella responde 400 y la invitación no se gasta (Respuesta RF-55 · P2).
- Aceptar una invitación con Google: el enlace «Continuar con Google» de la invitación solo sigue con la casilla marcada
  y lleva `terminos=1`; `GET auth/google` con `invitacion` y sin `terminos=1` responde 400 sin ir a Google; la vuelta
  que crea a la persona invitada guarda la versión (Respuesta RF-55 · P2).
- Al entrar con contraseña, si la versión guardada no es la del pack (o no hay ninguna), `POST auth/login` no abre sesión
  y responde `{ terminosPendientes: true }`; repetirlo con `aceptaTerminos: true` guarda la versión y sigue como siempre.
- Al entrar con Google en el mismo caso, la vuelta lleva a `/entrar?terminos=pendiente&volver=…`; aceptar ahí repite el
  ingreso con Google con `terminos=1`, y la vuelta guarda la versión y abre la sesión.
- Pantalla Entrar: el paso «Actualizamos los términos…» con «Aceptar y continuar» (Regla D en el camino de contraseña).
- SDK: `api.register`, `api.googleSignup` y `api.acceptInvitation` llevan `aceptaTerminos`; `api.login` acepta
  `{ aceptaTerminos }` y devuelve la sesión o `{ terminosPendientes: true }`.

**NO**
- Aprobar los textos (quitar «Versión preliminar», llenar los `______`): lo hace el responsable cambiando el pack, con un
  abogado si quiere (`capa_estructura_sass/06-plan-cierre-tandas.md` §5 A). La fábrica no redacta textos definitivos.
- Rehacer la portada `/`, sus planes o su contenedor (→ #64 RF-53, bloque 5 · Spec §1.12; `01-spec-RF-53.md` §3 SÍ): esta
  spec solo agrega los dos `href` opcionales y los pasa al pie.
- Construir `/contacto`, su formulario y `POST contacto` (→ #64 RF-54, bloque 5 · Spec §1.12; `01-spec-RF-54.md` §3 SÍ):
  esta spec solo agrega los dos `href` opcionales y los pasa al pie.
- Unir el paso de términos con el paso del segundo factor de RF-51 y con la vuelta de Google que pide el código (→ #64
  INT-1, bloque 7 · Spec §1.11 RF-51; `01-spec-INT-1.md` §3 SÍ «Estados», C3 y C4 · Respuesta RF-55 · P3). Esta spec solo
  fija el orden (S4).
- Cerrar las sesiones abiertas cuando cambia la versión: la Spec dice «al volver a entrar».
- Textos para el nicho genérico; cambiar `GET pack` / `PackInfo`; rutas nuevas en `RUTAS`; colecciones nuevas; una fila
  de bitácora por la aceptación; mostrar en la consola o en Configuración qué versión aceptó cada persona.
- Pedir la casilla en «Continuar con Google» de Entrar o de Crear cuenta: si el correo no tiene cuenta la pide la
  pantalla de empresa (C23); si la tiene, es un ingreso y pasa por el paso de C9.
- Dependencias nuevas; colores o componentes fuera de `capa_estructura_sass/src/ui/` (skill `stack-app`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `SeccionLegal`, `PackLegal`, `Pack.legal?`, `User.terminos?: { version, fecha }` |
| `capabase_core/src/engine/capabase.ts` | modificar | guardar la versión al crear cuenta (también con Google) y al aceptar una invitación; `login` con `aceptaTerminos` y el caso pendiente |
| `capabase_core/src/cuentas/invitaciones.ts` | modificar | guardar `terminos` en la persona que nace al aceptar (con contraseña o con Google) |
| `capabase_core/src/api/handler.ts` | modificar | exigir la aceptación en `auth/register`, `auth/google/cuenta` y `auth/invitation/:token/accept`; `aceptaTerminos` en `auth/login`; `terminos=1` en `auth/google` (obligatorio con `invitacion`) y su vuelta |
| `capabase_core/src/auth/google.ts` | modificar | llevar `terminos` en la cookie firmada del inicio (la crea RF-50, bloque 3) |
| `capabase_core/src/client.ts` | modificar | `register`, `googleSignup` y `acceptInvitation` con `aceptaTerminos`; `login` con opciones y respuesta pendiente |
| `capabase_core/test/terminos.test.ts` | crear | C1–C12 |
| `capa_estructura_sass/src/publico/pagina-condiciones.tsx` | crear | `PaginaCondiciones`: cabecera, título, versión y fecha, «Versión preliminar», secciones, pie |
| `capa_estructura_sass/src/publico/pie-publico.tsx` | modificar | `hrefTerminos?` y `hrefPrivacidad?`: con ambos, la navegación con los dos enlaces |
| `capa_estructura_sass/src/publico/pagina-precios.tsx` | modificar | pasar los dos `href` opcionales al pie |
| `capa_estructura_sass/src/publico/precios-conectada.tsx` | modificar | recibir y pasar los dos `href` opcionales |
| `capa_estructura_sass/src/publico/pagina-venta.tsx` | modificar | pasar los dos `href` opcionales al pie (la crea RF-53 en este bloque) |
| `capa_estructura_sass/src/publico/venta-conectada.tsx` | modificar | recibir y pasar los dos `href` opcionales (la crea RF-53 en este bloque) |
| `capa_estructura_sass/src/publico/pagina-contacto.tsx` | modificar | pasar los dos `href` opcionales al pie (la crea RF-54 en este bloque) |
| `capa_estructura_sass/src/publico/contacto-conectada.tsx` | modificar | recibir y pasar los dos `href` opcionales (la crea RF-54 en este bloque) |
| `capa_estructura_sass/src/publico/index.ts` | modificar | exportar `PaginaCondiciones` |
| `capa_estructura_sass/src/rutas/condiciones.tsx` | crear | punto de montaje de `/terminos` y `/privacidad` (`documento`, `productName`, `textos`) |
| `capa_estructura_sass/src/rutas/precios.tsx` | modificar | props opcionales `hrefTerminos` y `hrefPrivacidad` |
| `capa_estructura_sass/src/rutas/venta.tsx` | modificar | props opcionales `hrefTerminos` y `hrefPrivacidad` (la crea RF-53 en este bloque) |
| `capa_estructura_sass/src/rutas/contacto.tsx` | modificar | props opcionales `hrefTerminos` y `hrefPrivacidad` (la crea RF-54 en este bloque) |
| `capa_estructura_sass/src/acceso/casilla-terminos.tsx` | crear | casilla «Acepto los términos y la política de privacidad» con sus enlaces y su error |
| `capa_estructura_sass/src/acceso/paso-terminos.tsx` | crear | paso de Entrar cuando la versión cambió |
| `capa_estructura_sass/src/acceso/form-crear-cuenta.tsx` | modificar | casilla solo con los dos `href`; `aceptaTerminos: true` en los datos |
| `capa_estructura_sass/src/acceso/form-empresa-google.tsx` | modificar | casilla solo con los dos `href` (la crea RF-50, bloque 3) |
| `capa_estructura_sass/src/acceso/tarjeta-invitacion.tsx` | modificar | casilla solo con los dos `href`; `aceptaTerminos` en los datos; el enlace de Google exige la casilla y suma `terminos=1` |
| `capa_estructura_sass/src/acceso/boton-google.tsx` | modificar | solo si hace falta una prop `onClick` para frenar el enlace sin la casilla (lo crea RF-50, bloque 3) |
| `capa_estructura_sass/src/acceso/paginas.tsx` | modificar | `ValoresAcceso` con los dos `href` opcionales; paso de términos en `PaginaEntrar`; `aceptaTerminos` en crear cuenta, Google e invitación |
| `capa_estructura_sass/src/acceso/index.ts` | modificar | exportar lo nuevo |
| `capa_estructura_sass/src/rutas/entrar.tsx` | modificar | leer `terminos=pendiente` de la consulta |
| `capa_estructura_sass/src/rutas/acceso.tsx` | modificar | solo si los tramos `google` e `invitacion` no reciben ya los dos `href` por `ValoresAcceso` |
| `capa_estructura_sass/src/publico/condiciones.test.tsx` | crear | C13–C17 |
| `capa_estructura_sass/src/acceso/terminos.test.tsx` | crear | C18–C25 |
| `capausuario_nicho_juridico/lib/legal.ts` | crear | textos de partida (borrador) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `legal` en el pack |
| `capausuario_nicho_juridico/app/terminos/page.tsx` | crear | monta `rutas/condiciones` con `documento="terminos"` |
| `capausuario_nicho_juridico/app/privacidad/page.tsx` | crear | monta `rutas/condiciones` con `documento="privacidad"` |
| `capausuario_nicho_juridico/middleware.ts` | modificar | `terminos` y `privacidad` fuera del `matcher` |
| `capausuario_nicho_juridico/app/crear-cuenta/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` |
| `capausuario_nicho_juridico/app/entrar/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` |
| `capausuario_nicho_juridico/app/acceso/[...ruta]/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` |
| `capausuario_nicho_juridico/app/precios/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` |
| `capausuario_nicho_juridico/app/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` a la portada (la reescribe RF-53 en este bloque) |
| `capausuario_nicho_juridico/app/contacto/page.tsx` | modificar | pasar `hrefTerminos` y `hrefPrivacidad` (la crea RF-54 en este bloque) |
| `capausuario_nicho_juridico/legal.test.ts` | crear | C27–C29 |

C26 se mide con un comando sobre `capa_estructura_sass/src/paquete.test.ts`, que no cambia.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Datos de las pruebas** (inventados, RO-86): pack de prueba con `legal = { version: "0.2", fecha: "2026-12-01",
preliminar: true, terminos: [{ titulo: "Uso del servicio", parrafos: ["Texto de prueba de términos."] }], privacidad:
[{ titulo: "Datos que guardamos", parrafos: ["Texto de prueba de privacidad."] }] }` (y otro igual sin `legal`); persona
`persona@prueba.cl`, contraseña `clave-prueba-1`, empresa «Empresa Prueba», `productName` «Producto Prueba»; invitada
`beto@prueba.cl` con rol `editor`: la invita Persona (admin) con `POST /api/team` después de confirmar su correo con
`POST /api/auth/verify` (invitar lo exige), y los dos tokens salen de los enlaces que anota el doble de correo; reloj fijo
en `2026-12-22T12:00:00.000Z`; `MemoryStore` o `FileStore` temporal; Google simulado con `fetch` reemplazado, como en
`01-spec-RF-50.md` §5 (variables `GOOGLE_CLIENT_ID=cliente-prueba`, `GOOGLE_CLIENT_SECRET=secreto-prueba`,
`CAPABASE_APP_URL=https://app.prueba.cl`; «vuelta válida» = `GET /api/auth/google/vuelta?code=codigo-prueba&state=<state del
inicio>` con la cookie del inicio). `ACEPTAR` = «Para crear la cuenta debes aceptar los términos y la política de
privacidad.».

**Del cambio**
*Núcleo* (`capabase_core/test/terminos.test.ts`)
- **C1** · Dado el pack con `legal` · Cuando se llama `POST /api/auth/register` con empresa, nombre, correo y contraseña
  válidos, una vez sin `aceptaTerminos` y otra con `aceptaTerminos: false` · Entonces las dos responden 400
  `{"error": ACEPTAR}`, sin `Set-Cookie`, y la colección `users` no tiene `persona@prueba.cl` ni `orgs` una empresa nueva
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C1 · crear cuenta sin aceptar»
- **C2** · Dado el pack con `legal` · Cuando se llama `POST /api/auth/register` con los mismos datos y
  `aceptaTerminos: true` · Entonces responde 201 con la cookie de sesión y la persona guardada tiene
  `terminos` `{ "version": "0.2", "fecha": "2026-12-22T12:00:00.000Z" }`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C2 · crear cuenta guarda versión y fecha»
- **C3** · Dado el pack sin `legal` · Cuando se llama `POST /api/auth/register` sin `aceptaTerminos` y, con la sesión de
  Persona y su correo confirmado, se invita a `beto@prueba.cl` y se llama `POST /api/auth/invitation/<token>/accept` con
  `{"name":"Beto Prueba","password":"clave-prueba-2"}` · Entonces las dos responden 201 con la cookie de sesión y ninguna
  de las dos personas tiene la clave `terminos`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C3 · sin textos del pack no cambia nada»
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
  (`01-spec-RF-50.md` C10) · Cuando se llama `POST /api/auth/google/cuenta` con `{"orgName":"Empresa Prueba"}` · Entonces
  responde 400 `{"error": ACEPTAR}` y no crea persona ni empresa; y con `{"orgName":"Empresa Prueba","aceptaTerminos":true}`
  responde 201 con la cookie de sesión y la persona tiene `terminos` `{ "version": "0.2", "fecha": "2026-12-22T12:00:00.000Z" }`
  · **Respuesta:** issue.md §Respuestas RF-50 · P2
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C8 · crear cuenta con Google exige aceptar»
- **C9** · Dado el ingreso con Google activo y `persona@prueba.cl` con el correo confirmado y `terminos.version` `"0.1"` ·
  Cuando la vuelta válida llega tras `GET /api/auth/google?volver=%2Foperaciones%2Fabc` · Entonces responde 303 con
  `Location` de ruta `/entrar` y consulta `terminos=pendiente` y `volver=/operaciones/abc`, sin cookie de sesión y con
  `terminos` sin cambio; y cuando la vuelta llega tras `GET /api/auth/google?terminos=1&volver=%2Foperaciones%2Fabc`,
  responde 303 a `/operaciones/abc` con la cookie de sesión y la persona queda con `terminos.version` `"0.2"`
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C9 · entrar con Google con versión cambiada»
- **C10** · Dado el pack con `legal` y la invitación vigente de `beto@prueba.cl` · Cuando se llama
  `POST /api/auth/invitation/<token>/accept` con `{"name":"Beto Prueba","password":"clave-prueba-2"}` (y, en otra
  corrida, con `"aceptaTerminos":false`) y después con `{"name":"Beto Prueba","password":"clave-prueba-2","aceptaTerminos":true}`
  · Entonces:
  - las llamadas sin aceptar responden 400 `{"error": ACEPTAR}`, sin `Set-Cookie`; `users` no tiene `beto@prueba.cl` y
    `GET /api/auth/invitation/<token>` sigue respondiendo 200;
  - la llamada con `aceptaTerminos: true` responde 201 con la cookie de sesión; Beto queda con rol `editor` y `terminos`
    `{ "version": "0.2", "fecha": "2026-12-22T12:00:00.000Z" }`; y `GET /api/auth/invitation/<token>` responde 410.

  · **Respuesta:** issue.md §Respuestas RF-55 · P2
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C10 · aceptar una invitación exige los términos»
- **C11** · Dado el pack con `legal`, el ingreso con Google activo, la invitación vigente de `beto@prueba.cl` y el token
  del ID de Google con `email` `beto@prueba.cl` y `sub` `sub-b` · Cuando se llama
  `GET /api/auth/google?invitacion=<token>&volver=%2Finicio` y después
  `GET /api/auth/google?invitacion=<token>&terminos=1&volver=%2Finicio` seguido de su vuelta válida · Entonces:
  - la primera responde 400 `{"error": ACEPTAR}`, sin `Location` ni `Set-Cookie`; `fetch` no se llamó y
    `GET /api/auth/invitation/<token>` sigue respondiendo 200;
  - la segunda responde 302 o 303 a la autorización de Google, y su vuelta responde 303 a `/inicio` con la cookie de
    sesión; Beto queda con rol `editor`, `googleSub` `sub-b` y `terminos` `{ "version": "0.2", "fecha": "2026-12-22T12:00:00.000Z" }`;
    y `GET /api/auth/invitation/<token>` responde 410.

  · **Respuesta:** issue.md §Respuestas RF-55 · P2
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C11 · invitación con Google exige los términos»
- **C12** · Dado `fetch` simulado · Cuando se llaman `api.login("persona@prueba.cl", "clave-prueba-1")`,
  `api.login("persona@prueba.cl", "clave-prueba-1", { aceptaTerminos: true })`, `api.register({ orgName: "Empresa
  Prueba", name: "Persona Prueba", email: "persona@prueba.cl", password: "clave-prueba-1", aceptaTerminos: true })`,
  `api.googleSignup("Empresa Prueba", true)` y `api.acceptInvitation("tok-inv", { name: "Beto Prueba", password:
  "clave-prueba-2", aceptaTerminos: true })` · Entonces los cuerpos enviados son, en orden,
  `{"email":"persona@prueba.cl","password":"clave-prueba-1"}`, el mismo con `"aceptaTerminos":true`, el de registro con
  `"aceptaTerminos":true`, `{"orgName":"Empresa Prueba","aceptaTerminos":true}` y
  `{"name":"Beto Prueba","password":"clave-prueba-2","aceptaTerminos":true}` (este último a
  `/api/auth/invitation/tok-inv/accept`); y `api.login` resuelve con `{ terminosPendientes: true }` cuando la respuesta
  trae ese cuerpo
  · **Verifica:** `capabase_core/test/terminos.test.ts` › «C12 · SDK con aceptaTerminos»

*Páginas públicas* (`capa_estructura_sass/src/publico/condiciones.test.tsx`)
- **C13** · Dado la ruta `capa_estructura_sass/src/rutas/condiciones.tsx` con `productName` «Producto Prueba» y el `legal`
  de prueba en `textos` · Cuando se dibuja con `documento="terminos"` y luego con `documento="privacidad"` · Entonces la
  primera muestra un encabezado de nivel 1 «Términos de servicio», el texto «Versión 0.2 · 1 de diciembre de 2026», el
  texto «Versión preliminar», un encabezado «Uso del servicio» y «Texto de prueba de términos.»; la segunda, el
  encabezado de nivel 1 «Política de privacidad», «Datos que guardamos» y «Texto de prueba de privacidad.»; y con
  `preliminar: false` ninguna muestra «Versión preliminar»
  · **Respuesta:** issue.md §Respuestas RF-55 · P1 (formato de la versión)
  · **Verifica:** `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C13 · página de términos o privacidad»
- **C14** · Dado `PiePublico` con `productName` «Producto Prueba», `hrefTerminos="/terminos"` y
  `hrefPrivacidad="/privacidad"` · Cuando se dibuja · Entonces dentro de una navegación con nombre accesible «Términos y
  privacidad» hay un enlace «Términos de servicio» a `/terminos` y uno «Política de privacidad» a `/privacidad`; y sin los
  dos `href`, el pie no contiene «Términos» ni «Política de privacidad» y no tiene ninguna navegación
  · **Verifica:** `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C14 · pie con los dos enlaces»
- **C15** · Dado la ruta `Precios` con `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"` y el SDK simulado ·
  Cuando se dibuja · Entonces el `footer` tiene los dos enlaces de C14; y, sobre el código construido,
  `pnpm --filter @capabase/estructura exec vitest run src/publico/precios.test.tsx src/acceso/paginas.test.tsx` termina con
  código 0 y cada uno de estos tres `grep -c -F` imprime `1` (hoy los tres imprimen `1`):
  - `'it("C8 · cabecera y pie sin enlaces legales"' capa_estructura_sass/src/publico/precios.test.tsx`;
  - `'it("C13 · crear cuenta con cuatro campos y sin casilla"' capa_estructura_sass/src/acceso/paginas.test.tsx`;
  - `'it("C29 · aceptar la invitación abre la sesión"' capa_estructura_sass/src/acceso/paginas.test.tsx`.

  Así se mide que, sin los dos `href`, `/precios`, crear cuenta y la invitación siguen como hoy (RO-99), aunque otros
  bloques cambien `paginas.test.tsx`
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C15 · precios pasa los enlaces al pie», el
  `vitest` y los tres `grep` citados
- **C16** · Dado la ruta `@capabase/estructura/rutas/venta` (default export) con `productName` «Producto Prueba», el
  `venta` de prueba de `01-spec-RF-53.md` §5, `hrefConSesion="/inicio"`, `api.me` que rechaza con `ApiError(401, …)` y
  `api.plans` que resuelve `[]` · Cuando se dibuja con `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"`, y otra
  vez sin ellos · Entonces la primera tiene en el `footer` la navegación «Términos y privacidad» con los dos enlaces de
  C14; la segunda tiene `footer` y no contiene «Términos» ni «Política de privacidad» en él
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C16 · la portada enlaza los dos textos»
- **C17** · Dado la ruta `@capabase/estructura/rutas/contacto` (default export) con `api.pack` simulado («Producto
  Prueba») · Cuando se dibuja con `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"`, y otra vez sin ellos ·
  Entonces la primera muestra el `h1` «Contacto» y, en el `footer`, la navegación «Términos y privacidad» con los dos
  enlaces de C14; la segunda muestra el `h1` «Contacto» y su `footer` no contiene «Términos» ni «Política de privacidad»
  · **Respuesta:** issue.md §Respuestas RF-54 · P1 e INT-1 · P3
  · **Verifica:** `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C17 · contacto enlaza los dos textos»

*Acceso* (`capa_estructura_sass/src/acceso/terminos.test.tsx`)
- **C18** · Dado `PaginaCrearCuenta` con `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"` · Cuando se llenan
  los cuatro campos con datos válidos, la casilla queda sin marcar y se pulsa «Crear cuenta» · Entonces aparece una
  casilla (`role="checkbox"`) con la etiqueta «Acepto los términos y la política de privacidad», cuyo «términos» enlaza a
  `/terminos` y «política de privacidad» a `/privacidad`; bajo ella se muestra ACEPTAR; y `api.register` no se llamó
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C18 · crear cuenta pide la casilla»
- **C19** · Dado C18 con la casilla marcada · Cuando se pulsa «Crear cuenta» · Entonces se llama `api.register` con
  `{ orgName, name, email, password, aceptaTerminos: true }`; mientras no resuelve, el botón está deshabilitado y dice
  «Creando cuenta…»; si rechaza con `ApiError(400, ACEPTAR)`, ese texto aparece junto al formulario y el botón vuelve a
  «Crear cuenta» habilitado; y sin los dos `href`, la pantalla no muestra casilla y `api.register` se llama sin la clave
  `aceptaTerminos`
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C19 · crear cuenta envía la aceptación»
- **C20** · Dado `PaginaEntrar` con los dos `href` y `api.login` que resuelve `{ terminosPendientes: true }` · Cuando la
  persona escribe correo y contraseña y pulsa «Entrar» · Entonces se muestra «Actualizamos los términos de servicio y la
  política de privacidad. Para continuar, revísalos y acéptalos.», con enlaces a `/terminos` y `/privacidad`, y el botón
  «Aceptar y continuar»; `router.replace` no se llamó
  · **Respuesta:** issue.md §Respuestas RF-55 · P1
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C20 · paso de términos al entrar»
- **C21** · Dado C20 · Cuando se pulsa «Aceptar y continuar» · Entonces se llama `api.login` con el mismo correo, la misma
  contraseña y `{ aceptaTerminos: true }`; mientras no resuelve, el botón está deshabilitado y dice «Aceptando…», y sigue
  así tras resolver con una sesión hasta `router.replace` con el destino de siempre; si rechaza sin red, se muestra «No
  hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.» y el botón vuelve a «Aceptar y continuar»
  habilitado (Regla D)
  · **Respuesta:** issue.md §Respuestas RF-55 · P1
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C21 · aceptar y entrar con feedback»
- **C22** · Dado la ruta `Entrar` con el ingreso con Google activo, los dos `href` y la consulta
  `terminos=pendiente&volver=/operaciones/abc` · Cuando se dibuja · Entonces muestra el texto de C20 y un enlace
  «Aceptar y continuar» cuyo `href` tiene ruta `/api/auth/google` y consulta `terminos=1` y `volver=/operaciones/abc`
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C22 · paso de términos tras Google»
- **C23** · Dado la pantalla de empresa de Google (tramo `google` de la ruta `Acceso`) con los dos `href` y «Empresa
  Prueba» escrito · Cuando se pulsa «Crear cuenta» con la casilla sin marcar y luego marcada · Entonces la primera vez
  muestra ACEPTAR sin llamar a `api.googleSignup`, y la segunda llama `api.googleSignup("Empresa Prueba", true)`
  · **Respuesta:** issue.md §Respuestas RF-50 · P2
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C23 · empresa con Google pide la casilla»
- **C24** · Dado `PaginaInvitacion` con `token="tok-inv"`, los dos `href`, `api.invitation` que resuelve la invitación
  vigente de `beto@prueba.cl` y «Beto Prueba» y `clave-prueba-2` escritos · Cuando se pulsa «Aceptar invitación» con la
  casilla sin marcar y después marcada · Entonces:
  - la primera vez se ve la casilla «Acepto los términos y la política de privacidad» con sus enlaces a `/terminos` y
    `/privacidad`, bajo ella ACEPTAR, y `api.acceptInvitation` no se llamó;
  - la segunda llama `api.acceptInvitation("tok-inv", { name: "Beto Prueba", password: "clave-prueba-2", aceptaTerminos: true })`;
    mientras no resuelve, el botón está deshabilitado y dice «Aceptando…»; si rechaza con `ApiError(400, ACEPTAR)`, ese
    texto aparece junto al formulario y el botón vuelve a «Aceptar invitación» habilitado (Regla D).

  · **Respuesta:** issue.md §Respuestas RF-55 · P2
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C24 · aceptar la invitación pide la casilla»
- **C25** · Dado `TarjetaInvitacion` vigente con `hrefGoogle="/api/auth/google?invitacion=tok-inv&volver=%2Finicio"` y
  los dos `href` · Cuando se hace clic en el enlace «Continuar con Google» con la casilla sin marcar, y después se marca
  la casilla · Entonces el primer clic queda sin navegar (`fireEvent.click` devuelve `false`) y se ve ACEPTAR; con la
  casilla marcada, el `href` del enlace tiene ruta `/api/auth/google` y consulta `invitacion=tok-inv`, `volver=/inicio` y
  `terminos=1`, y un clic no se frena; y sin los dos `href`, no hay casilla y el `href` es exactamente el `hrefGoogle` dado
  · **Respuesta:** issue.md §Respuestas RF-55 · P2
  · **Verifica:** `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C25 · invitación con Google pide la casilla»

*Paquete sin términos de rubro*
- **C26** · Dado el bloque construido · Cuando se corren
  `pnpm --filter @capabase/estructura exec vitest run src/paquete.test.ts` y
  `grep -rliE --include='*.ts' --include='*.tsx' --exclude='*.test.ts' --exclude='*.test.tsx' '\blegal' capa_estructura_sass/src`
  · Entonces el `vitest` termina con código 0 («C19 · cero términos de rubro en el paquete» pasa) y el `grep` no imprime
  nada (hoy no imprime nada): los archivos nuevos del paquete no usan esa palabra (S9, ADR-045)
  · **Verifica:** los dos comandos citados

*Nicho jurídico* (`capausuario_nicho_juridico/legal.test.ts`)
- **C27** · Dado `pack.legal` de `capausuario_nicho_juridico/lib/pack.ts` · Cuando se lee · Entonces `preliminar` es
  `true`; `version` no está vacía; `fecha` es exactamente `"2026-12-22"`; `terminos` y `privacidad` tienen al menos una
  sección cada uno; el texto unido de cada uno contiene «Razón social: ______», «RUT: ______» y «Domicilio: ______»; y
  ninguno contiene «!», «¡» ni coincide con `/\b(?:OpenAI|GPT|ChatGPT|Claude|Anthropic|Gemini|Mistral|Llama|Copilot|DeepSeek)\b/i`
  · **Respuesta:** issue.md §Respuestas RF-55 · P1 (fecha del borrador)
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C27 · textos de partida en borrador»
- **C28** · Dado el `config` de `capausuario_nicho_juridico/middleware.ts` · Cuando se prueba con
  `unstable_doesMiddlewareMatch` · Entonces `/terminos` y `/privacidad` no se interceptan y `/inicio` sí
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C28 · páginas de términos y privacidad públicas»
- **C29** · Dado el nicho jurídico · Cuando se leen sus páginas · Entonces `app/terminos/page.tsx` y
  `app/privacidad/page.tsx` importan `@capabase/estructura/rutas/condiciones` y contienen `pack.legal`; y
  `app/crear-cuenta/page.tsx`, `app/entrar/page.tsx`, `app/acceso/[...ruta]/page.tsx`, `app/precios/page.tsx`,
  `app/page.tsx` y `app/contacto/page.tsx` contienen `hrefTerminos="/terminos"` y `hrefPrivacidad="/privacidad"` (hoy los
  cinco archivos que existen dan 0 coincidencias)
  · **Verifica:** `capausuario_nicho_juridico/legal.test.ts` › «C29 · enlaces desde el pie, crear cuenta, invitación y contacto»

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe `terminos` en el registro de la persona (`users`) al crear cuenta, al aceptar una
  invitación y al aceptar al entrar; es un campo nuevo y opcional, sin migración. Tras el despliegue, toda persona de `dev`
  (también el usuario de demostración) tendrá que aceptar en su próximo ingreso, porque nadie tiene versión guardada.
  Ninguna escritura al orquestador (no hay). Pruebas con almacén temporal y Google simulado; nunca la base de `dev` ni de
  producción.
- **Riesgo de seguridad:** la aceptación solo se guarda con la contraseña correcta (C6), con un token de invitación
  vigente (C10) o tras una vuelta de Google válida (C9, C11); `terminos=1` viaja en la cookie firmada del inicio de RF-50,
  no en la vuelta. La exigencia vive en las rutas (`POST auth/register`, `auth/google/cuenta`, `auth/invitation/:token/accept`
  y `GET auth/google` con invitación) y se mide antes de gastar el token (C10, C11).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/handler.ts` (`src/api/**`), `capabase_core/src/auth/google.ts`
  (`src/auth/**`), `capabase_core/src/engine/capabase.ts` (skill `reglas-proyecto`) y
  `capausuario_nicho_juridico/middleware.ts` (middleware de autenticación). Nunca auto-merge.
- **Choques con otras specs de la tanda (técnicos, se reportan; esta spec no las edita):**
  - `01-spec-INT-1.md` C11 y C12 buscan la navegación «Información legal»; aquí se llama «Términos y privacidad» (S9).
    La reescritura de INT-1 con las respuestas debe usar ese nombre.
  - `01-spec-INT-1.md` §5 «Datos comunes» hace entrar a Beto y a Lía «por invitación aceptada con contraseña» con el pack
    con `legal`: con la Respuesta RF-55 · P2 esa llamada necesita `aceptaTerminos: true` (C10).
  - `01-spec-INT-1.md` §4 lista como «solo si falta» `rutas/venta.tsx`, `pagina-venta.tsx`, `venta-conectada.tsx`,
    `rutas/contacto.tsx`, `pagina-contacto.tsx`, `contacto-conectada.tsx`, `app/page.tsx` y `app/contacto/page.tsx` para los
    enlaces del pie: con la Respuesta INT-1 · P3 los hace esta spec (C16, C17, C29).
- **S1** · Una sola versión y fecha para los dos textos: la Spec dice «con versión y fecha» y «cuando cambia la versión»,
  en singular. Aprobar = el responsable cambia `preliminar` a `false` en el pack (Spec RF-55, «hasta que el responsable
  los apruebe»; `capa_estructura_sass/06-plan-cierre-tandas.md` §5 A).
- **S2** · Los «datos legales de la empresa» son razón social, RUT y domicilio (C27); el resto del borrador lo redacta el
  constructor a partir de lo que el producto hace (`capabase_core/docs/PRIVACIDAD.md`), sin datos reales (RO-86) y sin
  nombres de modelos ni proveedores de IA (skill `reglas-proyecto`).
- **S3** · Literales: «Términos de servicio», «Política de privacidad», la casilla y ACEPTAR salen de la fuente visual v0
  (§2); «Versión preliminar», de la Spec; «Creando cuenta…», «Aceptar invitación», «Aceptando…» (de la invitación) y el
  mensaje sin red, del código y del SDK. El formato «Versión {version} · {fecha}» (con `formatoFechaLarga` de
  `capa_estructura_sass/src/lib/formato.ts`), el texto del paso de C20, «Aceptar y continuar» y «Aceptando…» los aceptó
  la Respuesta RF-55 · P1. ACEPTAR vale también para la invitación: «ahí nace la cuenta de esa persona» (Respuesta RF-55 · P2).
- **S4** · Orden al entrar, con contraseña o con Google: credenciales → términos → segundo factor (RF-51) → sesión; con
  términos pendientes no se emite el `challenge`. Lo une INT-1 (Respuesta RF-55 · P3; `01-spec-INT-1.md` C3 y C4).
- **S5** · Con invitación y Google, `terminos=1` es obligatorio en el inicio aunque el correo de Google ya tenga cuenta
  (entonces la vuelta es un ingreso y guarda la versión, como C9); el inicio no sabe el correo todavía. Fuente: Respuesta
  RF-55 · P2 («con contraseña o con Google»); `01-spec-RF-50.md` S6.
- **S6** · Sin `pack.legal` (nicho genérico y paquetes de prueba del núcleo) no se exige ni se guarda nada (C3, C19, C25):
  las pruebas viejas que llaman `register`, `login` o `acceptInvitation` siguen igual (RO-99), también `google.test.ts` de
  RF-50 (su S12). Las del nicho jurídico que llaman `app.register` directo (`tests/flujo-escritura.test.ts`,
  `tests/informe-final.test.ts`, `tests/muestra.test.ts`) no pasan por la ruta: la exigencia vive en las rutas, no en el
  motor.
- **S7** · Los bloques 3 (RF-50, RF-51) y las páginas de RF-53 y RF-54 se construyen antes que esta RF o en su mismo
  bloque; `auth/google.ts`, `form-empresa-google.tsx`, `boton-google.tsx`, `pagina-venta.tsx`, `pagina-contacto.tsx`, sus
  contenedores y rutas, y `app/contacto/page.tsx` ya existen al construir. Si alguno queda parcial, los criterios que
  dependen de él (C8, C9, C11, C16, C17, C22, C23, C25 y la parte de C29) pasan a INT-1 (Respuesta RF-55 · P4).
- **S8** · 375 px sin desborde: la página de términos o privacidad usa el mismo ancho y cabecera/pie de `/precios`, y la
  navegación del pie envuelve sus enlaces (`flex-wrap`, como v0); lo mira el robot de capturas del PR (skill `stack-app`
  §Móvil).
- **S9** · En `capa_estructura_sass/src/` (fuera de las pruebas) no se escribe la palabra «legal»: la guarda de rubro de
  `src/paquete.test.ts` (C19, ADR-045) la rechaza. Por eso el componente y la ruta se llaman `PaginaCondiciones` y
  `rutas/condiciones`, la prop es `textos` y la navegación del pie se llama «Términos y privacidad» en vez de «Información
  legal» de v0. El núcleo (`Pack.legal`, `PackLegal`) y el nicho no tienen esa guarda.

## 7. Preguntas abiertas
Sin preguntas abiertas: RF-55 · P1–P4, RF-50 · P2, RF-54 · P1, INT-1 · P1 e INT-1 · P3 quedaron respondidas en
`issue.md` §Respuestas y aplicadas en §3, §4, C8, C10, C11, C13, C15–C17, C20, C21, C23–C25 y C27, y en S4 y S7.

## 8. Fuera de la Spec
- Ver o exportar qué versión aceptó cada persona (consola, Configuración o `org/export`).
- Un flujo de aprobación de los textos desde la consola (hoy se aprueba cambiando el pack).
- Textos de términos y privacidad del nicho genérico.
- Avisar por correo a las personas cuando cambia la versión.
- La casilla al aceptar una invitación no está en la Spec (dice «crear cuenta»): viene de la Respuesta RF-55 · P2, que
  manda sobre esta spec; el responsable puede llevarla a la Spec (RF-55) cuando la versione.
