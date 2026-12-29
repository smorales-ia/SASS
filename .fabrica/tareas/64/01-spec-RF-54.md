# Spec · tarea 64 · RF-54 · Contacto (tanda «cierre 2», bloque 5 «página de venta, contacto y textos legales»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 5/7 (con RF-53 y RF-55)
- **Vuelta con respuestas** (`issue.md` §Respuestas, 22-dic-2026): spec reescrita entera. Aplica RF-54 · P1, P2, P3 y P4
  (líneas 37–40) e INT-1 · P1, P2 y P3 (líneas 49–51). Ninguna pregunta queda abierta.

## 1. Objetivo
Un visitante sin cuenta puede escribir a quien opera el producto desde `/contacto`: deja nombre, correo, empresa,
teléfono opcional y mensaje. El núcleo guarda el mensaje, avisa por correo a los operadores, frena los envíos en masa
(5 por hora por IP y un campo trampa) y lo borra a los 12 meses. Los operadores ven los mensajes en la consola y los
marcan respondidos. El botón «Contactar» de `/precios` lleva a esta página. Lo común va al núcleo y a
`@capabase/estructura`, y cada nicho solo monta la página (ADR-002).

## 2. Contexto (fuentes)
- Spec §1.12 · **RF-54**: es la fuente del requisito y el mapa no la marca con ⚠. Se leyó por el mapa, línea 173.
- Spec §1.3 · **RF-05**: el texto literal «Demasiados intentos. Espera unos minutos y vuelve a intentar.» y la colección
  `intentos`. El 429 de contacto usa ese texto (Respuesta RF-54 · P4).
- Spec §1.11 · **RF-47**: el conteo por IP en `intentos`, con la IP resumida en SHA-256. `01-spec-RF-47.md` (bloque 2,
  se construye antes) lo expone como `pedidoPorIp(tipo, ip)` y su S10 dice que RF-54 agrega su tipo sobre ese método.
- Spec §1.7 · **RF-28**: la tarea diaria `limpieza`. Spec §1.9 · **RF-41** (consola del operador, con sus secciones)
  y **RF-42** (`/precios`, con su botón «Contactar»). RN-06: textos fijos, sobrios y sin exclamaciones.
- La respuesta RF-42 · P1 de la tarea #27 (`capa_estructura_sass/src/publico/cargar-precios.ts:23`, `destinoContacto`)
  mandaba «Contactar» a un `mailto:` o a `/crear-cuenta` porque no existía una página de contacto. RF-54 la reemplaza:
  ahora el botón va a `/contacto`.
- Issue #64, Notas (`issue.md:16`): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec».
  También pide páginas con los componentes de `@capabase/estructura` y sin desborde a 375 px.
- **Respuestas del responsable** (`issue.md` §Respuestas):
  - RF-54 · P1 (línea 37): los enlaces a `/terminos` y `/privacidad` desde contacto los toma la spec de RF-55 en su SÍ
    (§3 NO).
  - RF-54 · P2 (línea 38) e INT-1 · P2 (línea 50): RF-50 y RF-51 suman sus rutas públicas a las listas exactas de
    `integracion-cobro.test.ts` e `integracion-cuentas.test.ts`; esta spec suma solo `POST contacto` (C13).
  - RF-54 · P3 (línea 39): se aceptan los textos de S3, S4 y S10 (C2, C4, C8, C14, C15, C19).
  - RF-54 · P4 (línea 40): el 429 usa el texto de RF-05 (C6, C15).
  - INT-1 · P1 (línea 49): C21 mide por nombre los casos que protege, sin exigir un `git diff` vacío.
  - INT-1 · P3 (línea 51): `rutas/contacto.tsx` y `pagina-contacto.tsx` entran también al §4 de RF-55, para sus enlaces.
- RO-118: cada ruta nueva tiene su fila en `RUTAS` y su caso de aislamiento, y una pública que escribe en la base pasa
  por la comprobación CSRF. RO-110: el cuerpo se acota antes de leerlo. RO-106: los tres almacenes cumplen el mismo
  contrato. RO-99: las pruebas que fijan la lista de rutas públicas se listan en §4. RO-86: solo datos inventados.
- Skills: `reglas-proyecto` (§Mensajes, §Regla D; `src/api/**`, `src/auth/**` y `src/engine/**` son riesgo alto) y
  `stack-app` (§Innegociables, §Móvil).
- Código medido (FA-48, 22-dic-2026). Nada de RF-54 existe todavía:
  - `Grep -i contact capabase_core/src` solo encuentra textos de `ai/gateway.ts` y `cobro/manual.ts`: no hay
    `POST contacto`, colección `contactos` ni rutas de contactos en la consola.
  - En `capa_estructura_sass/src/publico/precios-conectada.tsx:27` se arma `hrefContacto={destinoContacto(datos?.correoSoporte)}`.
  - En `capausuario_nicho_juridico/middleware.ts:25` el `matcher` deja fuera solo
    `entrar|crear-cuenta|acceso|precios|plataforma`, así que hoy `/contacto` sin sesión redirige a `/entrar`. El matcher
    del genérico (`capausuario_nicho_generico/middleware.ts`) es una lista de rutas protegidas y no intercepta
    `/contacto`.
  - Ninguno de los dos nichos tiene `app/contacto/page.tsx` (Glob `capausuario_nicho_*/app/contacto/**` vacío). Los dos
    montan `/precios` común, por eso la página se monta en ambos.
  - `Avisos.emitir` exige un `orgId` (`capabase_core/src/avisos/avisos.ts:142`) y un mensaje de contacto no tiene
    empresa. Ya existe un correo a operadores que no pasa por `avisos`: el de `TEXTO_ALTA_OPERADOR`
    (`capabase_core/src/plataforma/operadores.ts:168-170`).
  - Pruebas que fijan a mano las rutas públicas (RO-99):
    - `capabase_core/test/aislamiento.test.ts:344` (`PUBLICAS_PERMITIDAS`);
    - `capabase_core/test/integracion-cobro.test.ts:612` › «C8 · RUTAS final y rutas de máquina» (lista exacta);
    - `capabase_core/test/integracion-cuentas.test.ts:500` › «C10 · RUTAS trae las rutas de toda la tanda con su marca»
      (lista exacta).
  - Pruebas que fijan «Contactar» de `/precios`: `capa_estructura_sass/src/publico/precios-conectada.test.tsx:48`
    › «C16 · carga y muestra los planes» (`mailto:`) y `:68` › «C17 · sin correo de soporte ni días de prueba»
    (`/crear-cuenta`).
  - `capabase_core/test/tareas.test.ts` › «C23 · limpieza de tokens, sesiones e intentos» compara el detalle de
    `limpieza` con `toEqual({ tokens, sesiones, intentos })`. Por eso el borrado de contactos no agrega una clave a ese
    detalle (S8).
  - `capausuario_nicho_juridico/middleware.test.ts:16` › «C10 · matcher del jurídico» y
    `capausuario_nicho_generico/middleware.test.ts:16` › «C9 · matcher del genérico» no nombran `/contacto`: siguen en
    verde con el `matcher` nuevo.
- Specs hermanas (leídas el 22-dic-2026):
  - `01-spec-RF-47.md` (bloque 2): `pedidoPorIp`, S1 y S3 (ventana fija; qué cuenta), C14 (casos por nombre).
  - `01-spec-RF-50.md` y `01-spec-RF-51.md` (bloque 3): suman sus rutas a las dos listas exactas en su §4.
  - `01-spec-RF-53.md` (bloque 5): su «Contactar» de la portada va a `/contacto` (S2) y su NO deja `/contacto` a esta RF.
  - `01-spec-RF-55.md` (bloque 5): su §3 SÍ pide los enlaces legales «en `/contacto`» y su §4 modifica
    `capausuario_nicho_juridico/app/contacto/page.tsx`.
  - `01-spec-INT-1.md`: une C1, C2, C9, C13, C14 y C18 de esta spec; su C22 y C23 miden lo mismo que C21.
  - Grep `→ #64` en las specs de la tanda: ninguna deja algo a RF-54 fuera de lo que este SÍ ya trae.

## 3. Alcance
**SÍ**
- `POST contacto` (pública) recibe `{ nombre, correo, empresa, telefono?, mensaje, sitio? }`. Si todo está bien, guarda
  un registro en la colección global `contactos` y responde 200 `{ "mensaje": "Recibimos tu mensaje. Te respondemos por
  correo." }`.
- Validación en el servidor: nombre, correo válido, empresa y mensaje son obligatorios y el teléfono es opcional. Ante
  un error responde 400 con el texto del campo (S3) y no guarda nada.
- Aviso a los operadores: un correo a cada operador activo, con el asunto y el cuerpo de S4 y el enlace a la consola. No
  lleva el mensaje, el correo ni el teléfono de quien escribe. Si el correo falla, la respuesta al visitante no cambia.
- Límite de 5 envíos por hora por IP, con `pedidoPorIp("contacto", ip)` de RF-47: el conteo vive en `intentos` con la IP
  en SHA-256. El envío 6.º responde 429 con el texto de RF-05.
- Campo trampa `sitio`: si trae texto, el envío se descarta en silencio. Responde el mismo 200 y no guarda ni avisa.
- La ruta pasa por la comprobación CSRF (RO-118) y tiene un tope de cuerpo de 16 KB (RO-110).
- Consola: `GET plataforma/contacts` lista los mensajes, del más nuevo al más viejo, y
  `POST plataforma/contacts/:id/answered` marca uno como respondido. Las dos rutas exigen la sesión de operador.
- La tarea diaria `limpieza` borra los contactos con más de 12 meses.
- SDK: `api.contact(input)`, `api.plataforma.contacts()` y `api.plataforma.markContactAnswered(id)`.
- Página `/contacto` en `@capabase/estructura`, con `CabeceraPublica` y `PiePublico`, el formulario, la Regla D y la
  confirmación. Se monta en los dos nichos, y el middleware del jurídico la deja pública.
- «Contactar» de `/precios` lleva a `/contacto`: en la tarjeta del plan sin precio y en la lista vacía, haya o no correo
  de soporte.
- Sección «Contactos» de la consola: la lista y el botón «Marcar respondido».
- `capabase_core/docs/PRIVACIDAD.md` (qué se guarda y su plazo) y `capabase_core/docs/CONTRATO-UI.md` (la ruta pública).
- Sumar `POST contacto` a las tres listas de rutas públicas de las pruebas del núcleo (RO-99). Las rutas de RF-50 y
  RF-51 ya las suman sus specs (Respuesta RF-54 · P2).

**NO**
- Enlaces «Términos de servicio» y «Política de privacidad» en `/contacto`, aunque estén en archivos que esta spec crea
  (`pagina-contacto.tsx`, `rutas/contacto.tsx`, las dos `app/contacto/page.tsx`): los agrega RF-55 sobre lo que esta RF
  construye (→ #64 RF-55, bloque 5 · Spec §1.12 RF-55 · Respuestas RF-54 · P1 e INT-1 · P3). Comprobado en
  `01-spec-RF-55.md` §3 SÍ («en el pie de la portada `/` y en `/contacto`»).
- El botón «Contactar» de la portada de venta (→ #64 RF-53, bloque 5 · Spec §1.12 RF-53). Comprobado en
  `01-spec-RF-53.md` §2 y S2.
- Borrar o cambiar `destinoContacto` y sus pruebas (`precios.test.tsx`, `integracion/navegacion.test.tsx`). Queda sin
  uso en `/precios`, y quitarlo sería un refactor (S9).
- Mandar el aviso por la colección `avisos` o agregar un evento al catálogo de RF-29 o RF-30. Pide `orgId` y cambiaría
  las pruebas que cuentan eventos.
- Responder el mensaje desde la consola, guardar la IP, registrar «marcar respondido» en la bitácora de plataforma o
  pedir confirmación para marcar (S7).
- Cambiar `capausuario_nicho_juridico/middleware.test.ts`, `capausuario_nicho_generico/middleware.test.ts`,
  `capausuario_nicho_*/montaje.test.ts`, `capabase_core/test/tareas.test.ts` o `capausuario_nicho_generico/middleware.ts`:
  esta RF no los necesita (C21 mide sus casos por nombre).
- Sumar las rutas públicas de RF-50 o RF-51 a las listas exactas (→ #64 RF-50 y RF-51, bloque 3 · Spec §1.11 ·
  Respuesta INT-1 · P2). Comprobado en `01-spec-RF-50.md` §4 y `01-spec-RF-51.md` §4.
- Cambiar `pedidoPorIp` o los conteos de RF-47 más allá de agregar el tipo `"contacto"`.
- Dependencias nuevas, captcha o servicios externos.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/contactos.ts` | crear | clase `Contactos`: recibir (validación, trampa, guardar y avisar a los operadores), listar, marcar respondido, borrar los de más de 12 meses; tipo `Contacto` |
| `capabase_core/src/auth/intentos.ts` | modificar | tipo `"contacto"` en `pedidoPorIp` (de RF-47): 5 por hora por IP, en `intentos`, con la IP en SHA-256 |
| `capabase_core/src/avisos/textos.ts` | modificar | `TEXTO_CONTACTO_OPERADOR` (asunto y cuerpo de S4), fuera de `TEXTOS_AVISOS` |
| `capabase_core/src/engine/capabase.ts` | modificar | crear `contactos`; el cuerpo de `limpieza` llama además a `contactos.borrarViejos(ahora)` sin cambiar el detalle |
| `capabase_core/src/api/rutas.ts` | modificar | `pub("POST","contacto")`, `opr("GET","plataforma/contacts",true)`, `opr("POST","plataforma/contacts/:id/answered",true)` |
| `capabase_core/src/api/handler.ts` | modificar | las 3 acciones; en `POST contacto`: mismo origen, tope de 16 KB, `pedidoPorIp("contacto", ip)` y luego `contactos.recibir` |
| `capabase_core/src/client.ts` | modificar | `api.contact`, `api.plataforma.contacts`, `api.plataforma.markContactAnswered` |
| `capabase_core/src/client-types.ts` | modificar | exportar el tipo `Contacto` |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | fila «Contactos» en §2 y plazo de 12 meses en §4 |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | fila `POST contacto` en §3 |
| `capabase_core/test/contacto.test.ts` | crear | C1–C13 |
| `capabase_core/test/aislamiento.test.ts` | modificar | `POST contacto` en `PUBLICAS_PERMITIDAS` (RO-99, RO-118) |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | «C8 · RUTAS final y rutas de máquina»: suma `POST contacto` a la lista de públicas (RO-99) |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | «C10 · RUTAS trae las rutas de toda la tanda con su marca»: suma `POST contacto` a la lista de públicas (RO-99) |
| `capa_estructura_sass/src/publico/form-contacto.tsx` | crear | formulario por props (campos, trampa, errores, Regla D, confirmación) |
| `capa_estructura_sass/src/publico/pagina-contacto.tsx` | crear | `CabeceraPublica` + título + formulario + `PiePublico` |
| `capa_estructura_sass/src/publico/contacto-conectada.tsx` | crear | contenedor: `api.pack()` para el nombre del producto y `api.contact` |
| `capa_estructura_sass/src/publico/index.ts` | modificar | exportar lo nuevo |
| `capa_estructura_sass/src/publico/precios-conectada.tsx` | modificar | `hrefContacto="/contacto"` |
| `capa_estructura_sass/src/publico/precios-conectada.test.tsx` | modificar | «C16 · carga y muestra los planes» y «C17 · sin correo de soporte ni días de prueba» esperan `/contacto` (C17 de esta spec) |
| `capa_estructura_sass/src/publico/contacto.test.tsx` | crear | C14–C16 |
| `capa_estructura_sass/src/rutas/contacto.tsx` | crear | punto de montaje de `/contacto` (`export default`) |
| `capa_estructura_sass/src/plataforma/secciones.ts` | modificar | sección y pantalla `contactos` («Contactos», al final del menú) |
| `capa_estructura_sass/src/plataforma/controlador.ts` | modificar | `cargarContactos()` y `marcarContactoRespondido(id)` |
| `capa_estructura_sass/src/plataforma/lista-contactos.tsx` | crear | lista responsiva con «Marcar respondido» |
| `capa_estructura_sass/src/plataforma/contenedor.tsx` | modificar | `SeccionContactos` |
| `capa_estructura_sass/src/plataforma/index.ts` | modificar | exportar `ListaContactos` |
| `capa_estructura_sass/src/plataforma/contactos.test.tsx` | crear | C19 |
| `capausuario_nicho_juridico/app/contacto/page.tsx` | crear | monta `@capabase/estructura/rutas/contacto` |
| `capausuario_nicho_generico/app/contacto/page.tsx` | crear | monta `@capabase/estructura/rutas/contacto` |
| `capausuario_nicho_juridico/middleware.ts` | modificar | agregar `contacto` a las públicas del `matcher` |
| `capausuario_nicho_juridico/contacto.test.ts` | crear | C18 (matcher y montaje del jurídico) |
| `capausuario_nicho_generico/contacto.test.ts` | crear | C18 (montaje del genérico; `/contacto` no interceptada) |

## 5. Criterios de aceptación
**Estándar.** Toda tarea los cumple y los mide `node scripts/fabrica/alcance.mjs verificar 64`, así que no se repiten
abajo:
- CE1: el diff solo trae archivos de §4 y de la carpeta de la tarea.
- CE2: ninguna línea agregada trae un secreto.
- CE3: `brain:check` termina sin errores.
- CE4: no aplica, porque la tarea no toca plantillas.

**Datos de las pruebas.** Son inventados (RO-86):
- Mensaje de prueba (`B`): `{ nombre: "Persona Prueba", correo: "persona@prueba.cl", empresa: "Estudio Prueba",
  telefono: "+56 9 0000 0000", mensaje: "Quiero una demostración." }`.
- IP `203.0.113.7`, otra IP `198.51.100.9`.
- Operadores: `olga@prueba.test` y `pablo@prueba.test` activos, `pedro@prueba.test` inactivo.
- Reloj falso de vitest con `T0 = 2026-12-01T12:00:00Z`.
- Correo simulado (`correo.enviar` es un espía) y `FileStore` en un directorio temporal. C7 corre además sobre
  `PostgresStore` (PGlite).
- `M` = «Demasiados intentos. Espera unos minutos y vuelve a intentar.» y `OK` = «Recibimos tu mensaje. Te respondemos
  por correo.».

**Del cambio**
- **C1** · Dado `createHandlers(app)` y la colección `contactos` vacía · Cuando llega `POST /api/contacto` con `B` y
  `x-real-ip: 203.0.113.7` · Entonces responde 200 con `{"mensaje": OK}`. `contactos` tiene 1 registro con `nombre`,
  `correo`, `empresa`, `telefono` y `mensaje` iguales a `B`, un `id` y un `creado` ISO, y sin `respondido`.
  `JSON.stringify` del registro no contiene `203.0.113.7`. Con `B` sin `telefono` también responde 200 y el registro
  queda sin teléfono.
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C1 · guarda el mensaje»
- **C2** · Dado los tres operadores de los datos y `productName` «Producto Prueba» · Cuando llega el `POST /api/contacto`
  de C1 · Entonces `correo.enviar` se llamó 2 veces, una con `para` `olga@prueba.test` y otra con `pablo@prueba.test`, y
  nunca con `pedro@prueba.test`. Cada llamada tiene `asunto` «Nuevo mensaje de contacto», y su `texto` contiene
  «Llegó un mensaje de contacto de Estudio Prueba en Producto Prueba. Revísalo en la consola:» y
  `/plataforma/contactos`, pero no contiene «Quiero una demostración.», `persona@prueba.cl` ni `+56 9 0000 0000`.
  · **Respuesta:** issue.md §Respuestas RF-54 · P3
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C2 · avisa a los operadores activos»
- **C3** · Dado `correo.enviar` que lanza un error · Cuando llega el `POST /api/contacto` de C1 · Entonces la respuesta
  sigue siendo 200 con `{"mensaje": OK}` y el registro queda guardado. Lo escrito con `console.error` no contiene
  `persona@prueba.cl` ni «Quiero una demostración.».
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C3 · el correo que falla no cambia la respuesta»
- **C4** · Dado `B` con un campo cambiado en cinco corridas · Cuando llega cada `POST /api/contacto` · Entonces responde
  400 con este `error`:
  - `nombre: "  "` → «Escribe tu nombre.»;
  - `correo: ""` → «Escribe tu correo.»;
  - `correo: "persona@"` → «Escribe un correo válido, por ejemplo nombre@empresa.cl.»;
  - `empresa: ""` → «Escribe el nombre de tu empresa.»;
  - `mensaje: ""` → «Escribe tu mensaje.».

  En las cinco corridas `contactos` sigue vacía y `correo.enviar` no se llamó.
  · **Respuesta:** issue.md §Respuestas RF-54 · P3
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C4 · campos obligatorios»
- **C5** · Dado `B` con `sitio: "https://spam.example"` · Cuando llega `POST /api/contacto` · Entonces responde 200 con
  `{"mensaje": OK}`, `contactos` sigue vacía y `correo.enviar` no se llamó. Con `sitio: ""` se guarda como en C1.
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C5 · el campo trampa descarta sin avisar»
- **C6** · Dado 5 `POST /api/contacto` con `B` desde `203.0.113.7` entre T0 y T0+30 min, todos 200 · Cuando en T0+40 min
  llega el 6.º desde esa IP · Entonces responde 429 con `error` = `M`, `contactos` tiene 5 registros y
  `correo.enviar` no se llamó por el 6.º. El mismo envío desde `198.51.100.9` responde 200. En T0+60 min + 1 s, uno más
  desde `203.0.113.7` responde 200.
  · **Respuesta:** issue.md §Respuestas RF-54 · P4
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C6 · 5 por hora por IP»
- **C7** · Dado 2 `POST /api/contacto` desde `203.0.113.7` sobre `FileStore` y, en otra corrida, sobre `PostgresStore`
  · Cuando se lee `store.collection("intentos")` · Entonces hay al menos un registro, cada `id` cumple
  `/^[0-9a-f]{64}$/` y `JSON.stringify` de la colección no contiene `203.0.113.7`.
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C7 · el conteo guarda la IP solo como huella»
- **C8** · Dado `POST /api/contacto` con `B` en dos corridas · Cuando la primera trae `origin: https://otro.example` con
  otro host, y la segunda trae `content-length: 20000` y un cuerpo de 20 000 bytes · Entonces la primera responde 403
  con `error` «Origen no permitido» y la segunda responde 413 con `error` «El mensaje es demasiado largo. Acórtalo y
  vuelve a enviarlo.». En ninguna de las dos se guarda nada ni se llama `correo.enviar`.
  · **Respuesta:** issue.md §Respuestas RF-54 · P3
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C8 · origen y tope del cuerpo»
- **C9** · Dado 2 contactos guardados, en T0 y en T0+1 h · Cuando se llama `GET /api/plataforma/contacts` con la cookie
  de operador de `olga@prueba.test`, luego sin cookie y luego con la cookie de sesión de una persona de una empresa ·
  Entonces la primera responde 200 con `items` de largo 2: primero el de T0+1 h, y cada ítem trae `id`, `nombre`,
  `correo`, `empresa`, `telefono`, `mensaje` y `creado`. La segunda y la tercera responden 401.
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C9 · la consola lista los contactos»
- **C10** · Dado un contacto pendiente `c1` · Cuando el operador Olga llama `POST /api/plataforma/contacts/c1/answered`
  en T0+2 h y otra vez en T0+3 h · Entonces las dos responden 200. El registro queda con `respondido` igual a T0+2 h en
  ISO y `respondidoPor` igual al id de Olga, y la segunda llamada no cambia la fecha. Con `:id` = `no-existe` responde
  404 con `error` «No encontramos lo que buscas».
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C10 · marcar respondido»
- **C11** · Dado contactos con `creado` `2025-11-19T12:00:00Z` (A) y `2025-11-21T12:00:00Z` (B) · Cuando se corre
  `app.tareas.correr(new Date("2026-11-20T15:00:00Z"))` · Entonces `contactos` tiene solo B. El `detalle` de la entrada
  `limpieza` sigue con exactamente las claves `tokens`, `sesiones` e `intentos` (S8).
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C11 · se borran a los 12 meses»
- **C12** · Dado `fetch` simulado · Cuando se llaman `api.contact(B)`, `api.plataforma.contacts()` y
  `api.plataforma.markContactAnswered("a/b")` · Entonces las llamadas son `POST /api/contacto`, con cuerpo JSON igual a
  `B`, `GET /api/plataforma/contacts` y `POST /api/plataforma/contacts/a%2Fb/answered`. `contacts()` resuelve con el
  arreglo `items`.
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C12 · SDK»
- **C13** · Dado `RUTAS` · Cuando se buscan las 3 rutas · Entonces:
  - `POST contacto` tiene `sesion: false` y no tiene `operador`;
  - `GET plataforma/contacts` y `POST plataforma/contacts/:id/answered` tienen `operador: true` y `sesion: true`.

  Además, `PUBLICAS_PERMITIDAS` de `aislamiento.test.ts`, la lista de «C8 · RUTAS final y rutas de máquina» de
  `integracion-cobro.test.ts` y la de «C10 · RUTAS trae las rutas de toda la tanda con su marca» de
  `integracion-cuentas.test.ts` traen `POST contacto` (cada `grep -c -F '"POST contacto"'` sobre esos tres archivos
  imprime un número ≥ 1; hoy imprimen 0), y `pnpm --filter @capabase/core test` termina con código 0.
  · **Respuesta:** issue.md §Respuestas RF-54 · P2
  · **Verifica:** `capabase_core/test/contacto.test.ts` › «C13 · rutas en la tabla», los tres `grep` y el comando
  `pnpm --filter @capabase/core test`
- **C14** · Dado `PaginaContacto` con `onEnviar` simulado · Cuando se dibuja y se pulsa «Enviar» con todo vacío ·
  Entonces se ve:
  - el título (`h1`) «Contacto»;
  - campos con etiqueta «Nombre», «Correo», «Empresa», «Teléfono (opcional)» y «Mensaje»;
  - los errores «Escribe tu nombre.», «Escribe tu correo.», «Escribe el nombre de tu empresa.» y «Escribe tu mensaje.»;
  - y `onEnviar` no se llamó.

  Con correo «persona@», el error es «Escribe un correo válido, por ejemplo nombre@empresa.cl.». El `textarea` de
  «Mensaje» tiene `maxLength` 4000 (S5).
  · **Respuesta:** issue.md §Respuestas RF-54 · P3
  · **Verifica:** `capa_estructura_sass/src/publico/contacto.test.tsx` › «C14 · campos y errores del formulario»
- **C15** · Dado el formulario lleno con `B` y `api.contact` simulado con una promesa controlada · Cuando se pulsa
  «Enviar» · Entonces:
  - mientras está en vuelo, el botón está deshabilitado y dice «Enviando…»;
  - al resolver, el formulario se reemplaza por el texto OK;
  - si la llamada falla con `ApiError(429, M)` o sin red, con «No hay conexión con el servidor. Revisa tu conexión e
    inténtalo de nuevo.», ese texto aparece junto al formulario, el botón vuelve a «Enviar» habilitado y los campos
    conservan lo escrito (Regla D).
  · **Respuesta:** issue.md §Respuestas RF-54 · P3 y P4
  · **Verifica:** `capa_estructura_sass/src/publico/contacto.test.tsx` › «C15 · enviar con feedback»
- **C16** · Dado el formulario dibujado · Cuando se busca `input[name="sitio"]` · Entonces existe dentro de un
  contenedor con la clase `hidden` y con `tabindex="-1"` y `autocomplete="off"`. Al enviar `B`, `api.contact` recibe
  `sitio: ""`.
  · **Verifica:** `capa_estructura_sass/src/publico/contacto.test.tsx` › «C16 · campo trampa oculto»
- **C17** · Dado `PaginaPreciosConectada` con `correoSoporte` «soporte@prueba.test» y, en otra corrida, sin correo de
  soporte · Cuando cargan los planes · Entonces el enlace «Contactar por el plan Inicial» tiene `href="/contacto"` en las
  dos corridas.
  · **Verifica:** `capa_estructura_sass/src/publico/precios-conectada.test.tsx` › «C16 · carga y muestra los planes» y
  › «C17 · sin correo de soporte ni días de prueba», con la expectativa de `href` cambiada a `/contacto`
- **C18** · Dado `capa_estructura_sass/src/rutas/contacto.tsx` y las dos páginas `app/contacto/page.tsx` · Cuando se
  leen y se consulta el `config` del middleware de cada nicho · Entonces:
  - `rutas/contacto.tsx` tiene `export default`;
  - cada `page.tsx` tiene `export default`, importa de `@capabase/estructura/rutas/contacto` y no contiene
    `"use client"` ni `@capabase/core`;
  - `unstable_doesMiddlewareMatch` del jurídico da `false` para `/contacto` y sigue dando `true` para `/avisos`;
  - `unstable_doesMiddlewareMatch` del genérico da `false` para `/contacto`.
  · **Verifica:** `capausuario_nicho_juridico/contacto.test.ts` › «C18 · contacto montado y público» y
  `capausuario_nicho_generico/contacto.test.ts` › «C18 · contacto montado y público»
- **C19** · Dado `ContenedorPlataforma` con `api.plataforma` simulado, el operador Olga y dos contactos (uno pendiente,
  uno con `respondido`) · Cuando se dibuja la pantalla `{ tipo: "contactos" }` · Entonces:
  - el menú tiene el enlace «Contactos» a `/plataforma/contactos`, después de «Operadores» y con
    `aria-current="page"`;
  - la sección tiene el encabezado «Contactos» y la descripción «Mensajes recibidos desde la página de contacto.»;
  - la lista muestra nombre, correo, empresa, teléfono, mensaje y fecha de cada uno, con «Pendiente» y «Respondido»;
  - solo el pendiente tiene «Marcar respondido».

  Al pulsarlo, el botón queda deshabilitado con «Marcando…», se llama `markContactAnswered(<id>)`, aparece el aviso
  «Mensaje marcado como respondido.» y la lista se vuelve a leer. Si la llamada falla sin red, «No hay conexión con el
  servidor. Revisa tu conexión e inténtalo de nuevo.» aparece junto al botón y este vuelve a «Marcar respondido»
  habilitado. Con la lista vacía se ven «Todavía no hay mensajes de contacto» y «Los mensajes que lleguen desde la
  página de contacto aparecerán aquí.». `resolverPantalla(["contactos"])` da `{ tipo: "contactos" }` y
  `hrefPlataforma({ tipo: "contactos" })` da `/plataforma/contactos`.
  · **Respuesta:** issue.md §Respuestas RF-54 · P3
  · **Verifica:** `capa_estructura_sass/src/plataforma/contactos.test.tsx` › «C19 · sección Contactos de la consola»
- **C20** · Dado la rama terminada · Cuando se corren estos tres comandos:
  - `grep -c -F 'Contactos' capabase_core/docs/PRIVACIDAD.md`;
  - `grep -c -F '12 meses' capabase_core/docs/PRIVACIDAD.md`;
  - `grep -c -F 'POST contacto' capabase_core/docs/CONTRATO-UI.md`.

  Entonces cada uno imprime un número ≥ 1. Hoy los tres imprimen 0. Son archivos `.md`, por eso se usa `grep` y no
  vitest.
  · **Verifica:** los tres comandos y su salida.
- **C21** · Dado la rama terminada (y, en la tanda, lo que los otros bloques cambien en esos archivos) · Cuando se corren
  estos tres comandos:
  - `pnpm --filter @capabase/core exec vitest run test/tareas.test.ts`
  - `pnpm --filter capausuario_nicho_juridico exec vitest run middleware.test.ts`
  - `pnpm --filter capausuario_nicho_generico exec vitest run middleware.test.ts`

  y estas tres búsquedas por nombre de caso:
  - `grep -c -F 'it("C23 · limpieza de tokens, sesiones e intentos"' capabase_core/test/tareas.test.ts`
  - `grep -c -F 'it("C10 · matcher del jurídico"' capausuario_nicho_juridico/middleware.test.ts`
  - `grep -c -F 'it("C9 · matcher del genérico"' capausuario_nicho_generico/middleware.test.ts`

  · Entonces los tres comandos terminan con código 0 y cada búsqueda imprime `1` (hoy las tres imprimen `1`). Así se
  prueba que siguen en verde, con su nombre, los casos que protegen el detalle de `limpieza` (S8) y el `matcher` de los
  dos nichos con `/contacto` agregado, sin exigir un `git diff` vacío (RO-99; RF-46 · C9, RF-47 · C14).
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** los tres comandos (código 0) y las tres búsquedas (salida `1` cada una).

## 6. Riesgos y supuestos
- **Riesgo de datos:**
  - Se escriben dos colecciones globales: `contactos`, que es nueva, e `intentos`, que ya existe.
  - El borrado a los 12 meses no se puede deshacer, pero lo pide RF-54.
  - Quien escribe deja datos personales (nombre, correo, teléfono). No se guarda su IP, y el correo a los operadores no
    lleva esos datos (S4).
  - No hay orquestador. Las pruebas usan almacenes temporales y correo simulado, nunca la base de `dev` ni la de
    producción. Con código real, cada envío válido manda un correo a cada operador activo.
- **Riesgo de seguridad:**
  - Es una ruta pública que escribe. La protegen el mismo origen (C8), el tope de 16 KB (C8), los 5 envíos por hora por
    IP (C6) y el campo trampa (C5).
  - Un 429 puede frenar a una oficina entera detrás de una misma IP: es lo que pide RF-54.
  - Las rutas de la consola exigen la sesión de operador y la lista de IP de RF-14 (C9).
- **Riesgo de pruebas (RO-99):** las listas exactas de `integracion-cobro.test.ts` e `integracion-cuentas.test.ts` las
  tocan también RF-50 y RF-51 (bloque 3, antes que este). El constructor suma `POST contacto` a lo que ya traigan, sin
  quitar sus rutas. `precios-conectada.tsx` lo modifica también RF-55 en este mismo bloque (enlaces legales).
- **Nivel esperado: alto.** Lo suben:
  - `capabase_core/src/api/handler.ts` y `rutas.ts` (`src/api/**`);
  - `capabase_core/src/auth/intentos.ts` (`src/auth/**`);
  - `capabase_core/src/engine/capabase.ts` (`src/engine/**`), todos por la skill `reglas-proyecto`;
  - `capausuario_nicho_juridico/middleware.ts`, el middleware de autenticación del contrato de riesgo.

  Nunca hay auto-merge.
- **S1** · `POST contacto` es la ruta de la Spec. Las de la consola usan inglés, como las demás de `plataforma/`
  (`plataforma/contacts`, `plataforma/contacts/:id/answered`) · Fuente: Spec RF-54 · `capabase_core/src/api/rutas.ts`.
- **S2** · Orden de la ruta: primero mismo origen (403) y tope de 16 KB (413). Después el límite por IP: cuenta todo
  envío que pasa esos dos, también los que terminan en 400 o los que caen en la trampa, y un 429 no suma. Al final van
  la trampa (200 sin efectos) y la validación (400). La ventana es fija desde el primer envío · Fuente: `issue.md:16` ·
  `01-spec-RF-47.md` S1 y S3.
- **S3** · Textos del servidor y del formulario (aceptados por el responsable). Los reutilizados de
  `capa_estructura_sass/src/acceso/form-crear-cuenta.tsx`: «Escribe tu nombre.», «Escribe tu correo.», «Escribe un
  correo válido, por ejemplo nombre@empresa.cl.» y «Escribe el nombre de tu empresa.». Los nuevos: «Escribe tu
  mensaje.», «El mensaje es demasiado largo. Acórtalo y vuelve a enviarlo.», el título «Contacto», las etiquetas
  «Nombre», «Correo», «Empresa», «Teléfono (opcional)» y «Mensaje», y los botones «Enviar» y «Enviando…» · Fuente:
  Spec RF-54 (nombra los campos) · Respuesta RF-54 · P3.
- **S4** · El aviso es un correo directo a cada operador activo, como `alta_operador`. Asunto «Nuevo mensaje de
  contacto». Cuerpo «Llegó un mensaje de contacto de {empresa} en {producto}. Revísalo en la consola: {enlace}.», con
  `{enlace}` = `enlaceApp("/plataforma/contactos")`. El botón por omisión es «Abrir {producto}»
  (`capabase_core/src/avisos/correo.ts:118`). El correo no lleva el mensaje ni otros datos de contacto (minimización) ·
  Fuente: `capabase_core/src/plataforma/operadores.ts:168-170` · Respuesta RF-54 · P3.
- **S5** · El tope de cuerpo es de 16 KB y el `textarea` tiene `maxLength` 4000 · Fuente: RO-110.
- **S6** · El campo trampa se llama `sitio`. Va en un contenedor `hidden`, que no se ve ni recibe foco, así que no rompe
  la regla de etiqueta en cada campo visible de la skill `stack-app` §Móvil · Fuente: Spec RF-54 «campo trampa».
- **S7** · Marcar respondido guarda la fecha y el id del operador, se puede repetir sin cambiar la primera fecha, no pide
  confirmación porque no borra nada y no va a la bitácora de plataforma, que es de acciones sobre empresas, planes,
  cobros y operadores · Fuente: Spec RF-54 · `capabase_core/src/plataforma/bitacora.ts:1-8`.
- **S8** · «Se borran a los 12 meses» se mide en 12 meses de calendario desde `creado`, en UTC. El borrado corre en la
  tarea `limpieza` de RF-28. El detalle de esa tarea no suma la clave `contactos`, para que `tareas.test.ts` › «C23 ·
  limpieza de tokens, sesiones e intentos» siga en verde sin cambios (C21, RF-47 · C14) · Fuente: Spec RF-28 ·
  `capabase_core/test/tareas.test.ts`.
- **S9** · `destinoContacto` queda exportado y con sus pruebas, pero `/precios` ya no lo usa · Fuente: RO-99 (las
  pruebas viejas no se rompen) · §3 NO.
- **S10** · La sección «Contactos» va al final del menú de la consola, para no cambiar el orden de las otras siete que
  fija `consola.test.tsx` › «C25». Sus textos (aceptados por el responsable) están en C19 · Fuente: Spec RF-41 y RF-54
  · Respuesta RF-54 · P3.
- **S11** · Para no desbordar a 375 px se usan `TablaResponsiva`, que pasa a tarjetas, y el mismo marco que `/precios`.
  Lo revisa el robot de capturas del PR · Fuente: skill `stack-app` §Móvil.
- **S12** · `PaginaContacto` dibuja el `PiePublico` común. RF-55, en el mismo bloque, le agrega los enlaces legales
  (§3 NO); si RF-54 se construye primero, la página sale sin ellos y RF-55 los suma · Fuente: Respuestas RF-54 · P1 e
  INT-1 · P3 · `01-spec-RF-55.md` §3 SÍ.

## 7. Preguntas abiertas
- Ninguna. Las cuatro de la vuelta anterior las respondió el responsable: P1 en §3 NO y S12, P2 en C13, P3 en C2, C4,
  C8, C14, C15 y C19 (S3, S4, S10), y P4 en C6 y C15. La pregunta INT-1 · P1 que nombraba C21 está aplicada en C21.

## 8. Fuera de la Spec
- Nada: el issue no pide para RF-54 nada fuera de su fila de la Spec. Los textos de S3, S4 y S10 no están en la Spec y
  los fijó la Respuesta RF-54 · P3 (aprendizaje para la Spec).
