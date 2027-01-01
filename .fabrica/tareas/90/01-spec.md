# Spec · tarea 90 · Baja de la cuenta: cancelar el cobro en la pasarela y dar pantalla para exportar y dar de baja

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core` y paquete común `capa_estructura_sass`) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #90

## 1. Objetivo
Hoy, cuando un admin da de baja su empresa, el núcleo borra todo pero no cancela la suscripción en la pasarela, así que
el cobro mensual podría seguir. Con este cambio, la baja cancela primero en la pasarela y, si la pasarela falla, no borra
nada. Además, el admin tiene en Configuración → Privacidad una sección «Tus datos» para descargar todos sus datos y dar de
baja la cuenta. Sirve a los dos nichos.

## 2. Contexto (fuentes)
- **Pedido del responsable** (`issue.md`, cuerpo literal; la etiqueta la puso `smorales-ia`): §«Qué se pide» 1 y 2
  (`issue.md:21-45`), §«Criterios» C1–C11 (`issue.md:58-68`) y §«Decisiones ya tomadas» (`issue.md:72-79`). Fija los
  textos de interfaz, los dos mensajes de error y las cuatro decisiones de producto. «No hace falta volver a preguntarlas».
- **Spec §1.6** RF-18 (`ProveedorCobro` con `cancelar`; la batería `cobro/contrato.test-kit.ts` sigue en verde), RF-24
  (cancelar deja de cobrar) · **§1.4** RF-13 (con la cuenta suspendida se puede ver y exportar), RF-17 (la sesión de
  soporte es un lector) · **§1.9** RF-38 (Configuración → Privacidad) · **§1.14** RF-75 (registro y eliminación) · RN-01,
  RN-02 (nada se borra por falta de pago; se puede exportar todo), RN-06 (textos fijos). Leídas por el mapa; el mapa no
  marca ⚠ en ninguna.
- **La Spec no dice nada todavía de la baja de la empresa** (`DELETE org`) ni de la pantalla para exportar y dar de
  baja. Lo técnico de hoy está en `capabase_core/docs/PRIVACIDAD.md` §6 (exportar) y §7 (baja). El issue pide además
  ampliar RF-24 y RF-75 en la Spec. Esta tarea no edita `docs/_md/`: lo hace `smorales-ia` (§3 NO, §7 P1 y §8).
- **ADR-002** (lo común va al núcleo y al paquete) · **ADR-010** (lo que no se puede deshacer pide confirmación) ·
  **ADR-045** (sin términos de un rubro en pantallas comunes) · **RO-118** (rol antes de buscar o escribir) · **RO-99**
  (las pruebas viejas que simulan el SDK se listan en §4) · **RO-86** (solo datos inventados).
- **Skills de proyecto:** `reglas-proyecto` (§Mensajes, §Regla D con `mantenerTrasExito`, la prueba del núcleo va en
  `capabase_core/test/`, `src/engine/**` es riesgo alto, un texto que afirma un hecho se contrasta con el código) ·
  `plataforma-datos` (solo `plataforma/suscripciones.ts` cambia los estados: esta tarea **no escribe** en `suscripciones`
  antes de borrar) · `stack-app` (primitivas propias, colores del tema, 375 px, diálogo con título).
- **Código medido** (29-dic-2026, rama de la tarea = `dev`):
  - `capabase_core/src/engine/capabase.ts:3962-4000` `deleteOrg`: comprueba el rol (`:3963`) y el nombre (`:3966`, 400
    `confirmacion_incorrecta`). Después cancela los trabajos (`:3970`), vacía la cola (`:3971`) y borra. **No llama a la
    pasarela** (premisa del issue confirmada). En `:3988` dice que no llama al proveedor de la carpeta ni borra fuera.
  - `capabase_core/src/engine/capabase.ts:481-484`: `this.cobro.proveedor` es el proveedor elegido (`cfg.cobro` o
    `cobroFromEnv`).
  - `capabase_core/src/cobro/proveedor.ts:88-93`: `anular?(suscripcionExterna)` es opcional. «Si ya estaba anulada,
    termina sin cambios; si no puede, rechaza».
    - Mercado Pago (`mercadopago.ts:257`) y Flow (`flow.ts:258`) lo traen.
    - Lemon Squeezy no lo trae. Su `cancelar` hace `DELETE /v1/subscriptions/<pagada>` (`lemonsqueezy.ts:252-254`).
  - `capabase_core/src/cobro/contratar.ts:96-116` `anularAnteriores`: es el precedente de forma. Los intentos son los que
    no tienen `anulado` ni `pagado` y no son la pagada. Si una anulación falla, responde 502 y no crea nada.
  - `capabase_core/src/plataforma/suscripciones.ts:45` `canceladaEnPasarela(sus)` ya existe (es el
    `canceladaEnPasarela` del issue). `types.ts:1430-1479`: `Suscripcion.proveedor` (sin valor = `manual`),
    `suscripcionExterna` e `intentos[]`, cada intento con su `proveedor`. `types.ts:1450` llama a los intentos
    «Suscripciones creadas en la pasarela».
  - `capabase_core/src/api/handler.ts:579-582` `DELETE org` y `:917`: un `HttpError` responde `{ error, code }` con su
    status. **El handler no cambia.**
  - `capabase_core/src/client.ts:514-516` `exportOrgUrl()` = `/api/org/export` y `deleteOrg(confirmacion)`.
    `:137-151`: el SDK pasa el `error` del servidor tal cual (`ApiError`); sin red da `SIN_CONEXION` (`:114`). **El SDK
    no cambia.**
  - `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.tsx` (lee `api.me()`) y
    `componentes/configuracion/seccion-privacidad.tsx` (solo el marco y el aviso de solo administrador). Nadie usa todavía
    `exportOrgUrl` ni `deleteOrg` (Grep en el repo).
  - `capa_estructura_sass/src/comun/confirmar-accion.tsx` (diálogo de confirmación sin campo), `comun/piezas.tsx`
    (`BotonAccion`, `MensajeError`, `Campo`), `comun/use-accion.ts` (`useAccion` con `mantenerTrasExito`).
- **Textos que afirman hechos, contrastados con el código** (skill `reglas-proyecto` §Mensajes):
  - «Los cobros y sus facturas se conservan por ley»: `deleteOrg` no toca `cobros`, y los PDF de las facturas viven en
    `plataforma/facturas/` (`plataforma/cobros.ts:121`), fuera de `orgs/<id>`. Ver también `PRIVACIDAD.md` §4 y §7.
  - «los respaldos se reemplazan en unas 8 semanas»: `tareas/respaldo.ts:33-34` (`DIARIOS = 14`, `SEMANAS = 8`) y
    `PRIVACIDAD.md` §8.
  - «Los archivos que quedaron en tu carpeta de OneDrive o Google Drive no se borran»: `capabase.ts:3988-3989`.
  - «El período ya pagado no se devuelve»: el núcleo no inicia devoluciones (Grep `refund|reembols` en `src/cobro`: solo
    lee las devoluciones que informa la pasarela).
  - «Se cancela tu plan de inmediato y no se hacen más cobros»: lo cumple este cambio (C1–C6).
- **Pedido:** sin adjuntos.
- **Specs hermanas:** ninguna spec deja algo a #90 (Grep `→ #90` vacío). El issue nombra #89 (textos legales). Esa tarea
  no tiene carpeta en `.fabrica/tareas/` y esta tarea no le deja nada: los archivos de #89 quedan fuera por el propio
  issue (`issue.md:54`).

## 3. Alcance
**SÍ**
- `deleteOrg` sigue un orden fijo: rol → nombre → **cancelación en la pasarela** → todo lo demás de hoy.
- **Qué se cancela.** Se anula en la pasarela elegida:
  - la suscripción pagada (`suscripcionExterna`), salvo en tres casos: si `canceladaEnPasarela(sus)`, si la suscripción
    no tiene `proveedor` o si su `proveedor` es `manual`;
  - cada intento sin `anulado` ni `pagado` que no es la pagada.

  Se cancela en cualquier estado de la cuenta, también suspendida o con `cancelarAlFinal`.
- **Cómo se cancela.** Con `anular(id)` del proveedor. Si el proveedor no trae `anular` (Lemon Squeezy), se llama
  `cancelar(sus)` solo para la pagada y los intentos no se tocan.
- **Si no hay nada que cancelar**, no se llama a la pasarela.
- **Si una suscripción es de una pasarela que no es la elegida**, la respuesta es 409 con «Tu suscripción necesita una
  revisión antes de la baja. Escríbenos para completarla.». Pasa tanto con la pagada como con un intento pendiente, y
  también cuando la elegida es `manual`. Esto se decide antes de cualquier llamada y no borra nada.
- **Si una llamada a la pasarela falla**, la respuesta es 502 con «No pudimos cancelar tu suscripción, así que no dimos
  de baja la cuenta. Vuelve a intentar en unos minutos.». No se borra ni se cambia nada, tampoco las marcas de los
  intentos. El detalle va solo a `console.error`.
- **Sección «Tus datos»** en el contenedor de Privacidad del paquete común, debajo del contenido del nicho. Solo la ve un
  `admin` sin `soporte`, también con la cuenta suspendida. Trae «Descargar todos los datos» (un enlace a
  `api.exportOrgUrl()`) y «Dar de baja la cuenta» (un botón que abre el diálogo).
- **Diálogo de baja**:
  - los cuatro textos del issue;
  - el campo para escribir el nombre, con el nombre a la vista;
  - el botón se activa solo cuando lo escrito coincide;
  - cumple la Regla D, con `mantenerTrasExito`;
  - con error, muestra el mensaje del servidor dentro del diálogo, sin perder lo escrito;
  - al terminar, va a `/`.
- `capabase_core/docs/PRIVACIDAD.md` §7: el paso nuevo, los dos errores y qué queda en la carpeta externa del cliente.
- Las dos pruebas viejas que simulan el SDK y dibujan Privacidad como admin suman `exportOrgUrl` y `deleteOrg` a su
  simulación (RO-99). Ninguna afirmación vieja cambia.

**NO**
- Editar la Spec (`docs/_md/**`) o `docs/brain/spec-mapa.md`. El issue lo pide (`issue.md:52`), pero la fábrica no
  edita la Spec (skill `spec-factory`, revisión final: «ninguna está en `docs/_md/`»). El texto propuesto queda en §8 para
  `smorales-ia`.
- Tocar `capausuario_nicho_juridico/lib/legal.ts`, `lib/pack.ts` o `components/app/privacidad.tsx` (`issue.md:54`), o
  cualquier archivo de los dos nichos. La sección llega a los dos por `@capabase/estructura/rutas/configuracion-privacidad`.
- Cambiar textos legales o la portada (`issue.md:84`). Devolver pagos, dar de baja desde la consola del operador o borrar
  archivos en OneDrive o Google Drive (`issue.md:83`). Buscar suscripciones antiguas de empresas ya dadas de baja
  (`issue.md:85`).
- Cambiar `handler.ts`, `rutas.ts`, `client.ts`, los adaptadores (`mercadopago.ts`, `flow.ts`, `lemonsqueezy.ts`,
  `manual.ts`, `proveedor.ts`), `contrato.test-kit.ts`, `plataforma/suscripciones.ts` o `types.ts`. No hay rutas, campos,
  colecciones ni dependencias nuevas.
- Escribir en `suscripciones` (marcar `anulado`, `cancelarAlFinal`, …) antes de borrar. Sumar líneas a `org_audit`, a
  `bitacora_plataforma` o a `avisos` por la cancelación.
- Cambiar `ConfirmarAccion`, `useAccion`, `mensajeDeError` o el aviso de solo administrador de `SeccionPrivacidad`.
  Editar `capabase_core/docs/CONTRATO-UI.md`, que no describe esta pantalla (Grep `Privacidad|org/export|deleteOrg` sin
  resultados).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/baja.ts` | crear | La regla de la cancelación en la baja: qué se cancela, 409 y 502, con sus dos textos |
| `capabase_core/src/engine/capabase.ts` | modificar | `deleteOrg` llama a la regla después del rol y del nombre, y antes de `this.cancelled.add` |
| `capabase_core/test/baja-cobro.test.ts` | crear | C1–C9 |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | §7: paso de la pasarela, 502 y 409, lo que queda en la carpeta externa (C17) |
| `capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx` | crear | La sección «Tus datos» y su diálogo, por props |
| `capa_estructura_sass/src/componentes/configuracion/index.ts` | modificar | Exporta `SeccionTusDatos` |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.tsx` | modificar | Monta la sección para el admin sin `soporte`, con `api.exportOrgUrl()`, `api.deleteOrg` y la ida a `/` |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad-tus-datos.test.tsx` | crear | C10–C16 |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.test.tsx` | modificar | Solo suma `exportOrgUrl` y `deleteOrg` al `vi.mock` del SDK (RO-99) |
| `capa_estructura_sass/src/integracion/permisos.test.tsx` | modificar | Solo suma `exportOrgUrl` y `deleteOrg` al `vi.mock` del SDK (RO-99) |

Si la regla cabe mejor dentro de `deleteOrg`, `baja.ts` puede no crearse; los criterios no cambian. Cualquier otro
archivo se avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 90`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

### Datos del núcleo (C1–C9)
Todos son inventados (RN-12, RO-86) y no hay red.

**Motor.** `Capabase` con `MemoryStore`, `LocalStorage` en un directorio temporal y `LocalGateway`, como
`capabase_core/test/privacidad.test.ts:44-50`, y `createHandlers` para las llamadas HTTP.

**Proveedor elegido.** Va por `cfg.cobro`:
- **«Pasarela doble»**: un `ProveedorCobro` con `id` «mercadopago» y `anular`, `cancelar` e `iniciar` espiados con
  `vi.fn`. Mientras no se diga otra cosa, `anular` resuelve.
- **Real de Lemon Squeezy** (solo en C6): `lemonSqueezyFromEnv` con `vi.stubEnv` de valores de prueba
  (`LEMONSQUEEZY_API_KEY=ls_clave_prueba`, `LEMONSQUEEZY_STORE_ID=1234`, `LEMONSQUEEZY_WEBHOOK_SECRET=secreto_prueba`,
  `CAPABASE_APP_URL=https://app.prueba.test`) y `fetch` simulado que registra cada petición y responde 200 `{}`.

**Empresa E.** Se llama «Empresa Prueba» y la registra `admin@prueba.test` (admin). Suma a `editora@prueba.test`
(editor), un trabajo creado y un archivo bajo `orgs/<E>/`.

**«Suscripción con …»** = la suscripción de E escrita directo en su colección `suscripciones` con esos campos. Ejemplo:
`proveedor: "mercadopago"`, `suscripcionExterna: "pre_pagada_1"`, `intentos: [...]`.

**«Baja»** = `DELETE org` con la cookie del admin y `{ "confirmacion": "Empresa Prueba" }`.

**«E intacta»** significa todo esto:
- `orgs` tiene E y `users` tiene sus dos personas;
- `GET auth/me` con la cookie del admin responde 200;
- el trabajo sigue en `jobs` de E, con el mismo `status`;
- el archivo bajo `orgs/<E>/` sigue existiendo;
- `JSON.stringify` de la suscripción de E es igual al de antes de la baja;
- la respuesta no trae cabecera `Set-Cookie`.

*Cancelación en la pasarela (`capabase_core/test/baja-cobro.test.ts`)*
- **C1** · Dado E en `activa` con la suscripción `{ proveedor: "mercadopago", suscripcionExterna: "pre_pagada_1" }` y la
  pasarela doble, cuyo `anular` anota en el momento de la llamada si `orgs` todavía tiene E, cuántas personas tiene E en
  `users` y si el trabajo sigue en `jobs` · Cuando el admin hace la baja · Entonces:
  - `anular` se llamó una sola vez, con «pre_pagada_1»;
  - en ese momento E existía, con 2 personas y su trabajo;
  - la respuesta es 200 `{ ok: true }` con `Set-Cookie` de `Max-Age=0`;
  - después `orgs` no tiene E y `suscripciones` de E está vacía.
  · **Verifica:** `capabase_core/test/baja-cobro.test.ts` › «C1 · la baja anula la suscripción pagada antes del primer borrado»
- **C2** · Dado E con la suscripción `{ proveedor: "mercadopago", suscripcionExterna: "pre_pagada_1" }` y estos
  `intentos`, todos con `proveedor: "mercadopago"`:
  - «pre_int_a» sin marcas;
  - «pre_int_b» sin marcas;
  - «pre_int_c» con `anulado: true`;
  - «pre_pagada_1» con `pagado: true`.

  · Cuando el admin hace la baja · Entonces:
  - `anular` se llamó exactamente con «pre_pagada_1», «pre_int_a» y «pre_int_b», una vez cada uno y en cualquier orden;
  - `anular` nunca se llamó con «pre_int_c»;
  - la respuesta es 200.
  · **Verifica:** `capabase_core/test/baja-cobro.test.ts` › «C2 · la baja anula cada intento sin pagar»
- **C3** · Dado E como en C2, y `anular` que resuelve con «pre_pagada_1» y rechaza con
  `new Error("ECONNRESET pasarela-prueba")` con «pre_int_a» · Cuando el admin hace la baja, después `anular` pasa a
  resolver siempre y el admin repite la baja · Entonces:
  - la primera responde 502 con `error` = «No pudimos cancelar tu suscripción, así que no dimos de baja la cuenta. Vuelve
    a intentar en unos minutos.»;
  - el cuerpo de esa respuesta no contiene «ECONNRESET»;
  - `console.error` (espiado) se llamó al menos una vez;
  - tras la primera, «E intacta», y ningún intento suma `anulado`;
  - la segunda responde 200 y `orgs` ya no tiene E.
  · **Respuesta:** decisión «Si la pasarela no confirma la cancelación, la baja no sigue» (`issue.md:76`)
  · **Verifica:** `capabase_core/test/baja-cobro.test.ts` › «C3 · si la pasarela falla no se borra nada y el reintento termina»
- **C4** · Dado, cada caso en su propio motor con la pasarela doble:
  - (a) E en `prueba` y la suscripción sin `suscripcionExterna` ni `intentos`;
  - (b) E en `activa` y la suscripción `{ proveedor: "manual" }`, sin `suscripcionExterna` ni `intentos`;
  - (c) E con la suscripción `{ proveedor: "mercadopago", suscripcionExterna: "pre_pagada_1",
    suscripcionExternaCancelada: "pre_pagada_1" }`, sin intentos pendientes.

  · Cuando el admin hace la baja · Entonces en los tres casos:
  - `anular`, `cancelar` e `iniciar` no se llamaron;
  - la respuesta es 200;
  - `orgs` ya no tiene E.
  · **Verifica:** `capabase_core/test/baja-cobro.test.ts` › «C4 · sin nada que cancelar no se llama a la pasarela»
- **C5** · Dado la suscripción `{ proveedor: "mercadopago", suscripcionExterna: "pre_pagada_1" }`, cada caso en su
  propio motor:
  - (a) E en `activa` con `cancelarAlFinal: true`;
  - (b) E en `suspendida` con `suspendidaPor: "impago"`;
  - (c) E en `suspendida` con `suspendidaPor: "operador"`.

  · Cuando el admin hace la baja · Entonces en los tres casos:
  - `anular` se llamó una vez con «pre_pagada_1»;
  - la respuesta es 200.
  · **Verifica:** `capabase_core/test/baja-cobro.test.ts` › «C5 · con cancelación pendiente o cuenta suspendida también se anula»
- **C6** · Dado el adaptador real de Lemon Squeezy como proveedor elegido y E con la suscripción
  `{ proveedor: "lemonsqueezy", suscripcionExterna: "sub_1", intentos: [{ suscripcionExterna: "lsi_prueba_1", proveedor:
  "lemonsqueezy", planId: "estudio", monto: "49.00", creado: <ISO> }] }` · Cuando el admin hace la baja · Entonces:
  - el `fetch` simulado registró una sola petición, `DELETE` a una URL que termina en `/v1/subscriptions/sub_1`;
  - la respuesta es 200 y `orgs` ya no tiene E.
  · **Verifica:** `capabase_core/test/baja-cobro.test.ts` › «C6 · sin anular, Lemon Squeezy cancela la suscripción pagada»
- **C7** · Dado, cada caso en su propio motor:
  - (a) la pasarela doble (`id` «mercadopago») y la suscripción `{ proveedor: "flow", suscripcionExterna: "sus_flow_1" }`;
  - (b) la pasarela doble y la suscripción en `prueba`, sin `suscripcionExterna` y con
    `intentos: [{ suscripcionExterna: "sus_flow_2", proveedor: "flow", … }]` sin marcas;
  - (c) el proveedor `manual` (`cobroManual()` en `cfg.cobro`) y la suscripción
    `{ proveedor: "mercadopago", suscripcionExterna: "pre_pagada_1" }`.

  · Cuando el admin hace la baja · Entonces en los tres casos:
  - responde 409 con `error` = «Tu suscripción necesita una revisión antes de la baja. Escríbenos para completarla.»;
  - en (a) y (b), `anular`, `cancelar` e `iniciar` de la pasarela doble no se llamaron;
  - «E intacta».
  · **Verifica:** `capabase_core/test/baja-cobro.test.ts` › «C7 · una suscripción de una pasarela que no está configurada responde 409»
- **C8** · Dado E como en C1 · Cuando, en este orden: (1) el admin hace `DELETE org` con `{ "confirmacion": "empresa
  prueba" }`; (2) la editora hace la baja con el nombre exacto · Entonces:
  - (1) responde 400 con `code` «confirmacion_incorrecta»;
  - (2) responde 403 `{ "error": "Tu rol no permite esta acción" }`;
  - en los dos casos `anular` no se llamó y «E intacta».
  · **Verifica:** `capabase_core/test/baja-cobro.test.ts` › «C8 · nombre equivocado o rol sin permiso no llaman a la pasarela»
- **C9** · Dado el cambio construido (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`,
  FA-138) · Cuando se corre
  `pnpm --filter @capabase/core exec vitest run test/baja-cobro.test.ts test/privacidad.test.ts test/cobro-contrato.test.ts test/cobro-contrato-moneda.test.ts test/cobro-mercadopago.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/integracion-cobro.test.ts test/integracion-cierre5.test.ts`
  · Entonces termina con código 0. La batería de contrato y la baja de #67 (`integracion-cierre5.test.ts` › C6) siguen
  en verde.
  · **Verifica:** el comando y su código de salida.

### Datos de la pantalla (C10–C16)
Las pruebas van en `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad-tus-datos.test.tsx`, con
`// @vitest-environment jsdom`.

**SDK y entorno simulados**, como en `pagina-privacidad.test.tsx:9-20`:
- `api.me`, `api.pack` y `api.deleteOrg` son `vi.fn`;
- `api.exportOrgUrl` devuelve «/api/org/export»;
- `ApiError` y `SIN_CONEXION` son los reales;
- `globalThis.location.assign` está espiado.

**Datos.**
- `me` = `{ user: { role: <rol>, … }, org: { id: "o1", name: "Empresa Prueba" } }`.
- «Admin» = `role: "admin"` sin `soporte`.
- «Soporte» = `role: "lector"` con `soporte: { operador: "Operador Prueba", hasta: <ISO> }`.
- `<PaginaPrivacidad><p>Contenido del nicho</p></PaginaPrivacidad>`.
- «Abrir el diálogo» = clic en el botón «Dar de baja».

*Pantalla (`pagina-privacidad-tus-datos.test.tsx`)*
- **C10** · Dado la página con «Admin» y después, cada uno en su propio montaje, con `role: "editor"`, con
  `role: "lector"` y con «Soporte» · Cuando carga · Entonces:
  - con «Admin», se ven «Tus datos», «Descargar todos los datos», «Un archivo .zip con las personas, las operaciones, los
    documentos y la bitácora de tu cuenta.», «Dar de baja la cuenta» y «Borra las personas, las operaciones y los
    documentos de tu cuenta. No se puede deshacer.»;
  - el título «Tus datos» queda después de «Contenido del nicho» en el documento
    (`compareDocumentPosition` con `DOCUMENT_POSITION_FOLLOWING`);
  - con editor, lector y «Soporte», no aparecen «Tus datos», «Descargar datos» ni «Dar de baja», y «Contenido del nicho»
    se sigue viendo.
  · **Pedido:** `issue.md:33-37`
  · **Verifica:** `pagina-privacidad-tus-datos.test.tsx` › «C10 · solo el admin ve Tus datos, debajo del contenido del nicho»
- **C11** · Dado la página con «Admin» · Cuando carga · Entonces:
  - hay un elemento con nombre accesible «Descargar datos» y `href` «/api/org/export»;
  - `api.deleteOrg` no se llamó.
  · **Pedido:** `issue.md:35`
  · **Verifica:** `pagina-privacidad-tus-datos.test.tsx` › «C11 · Descargar datos apunta a la exportación»
- **C12** · Dado la página con «Admin» · Cuando se abre el diálogo y se escribe en el campo, uno tras otro: «», «Empresa»,
  «empresa prueba» y «Empresa Prueba» · Entonces:
  - el diálogo (`role="alertdialog"` o `role="dialog"`) tiene título y muestra «Se cancela tu plan de inmediato y no se
    hacen más cobros. El período ya pagado no se devuelve.», «Los archivos que quedaron en tu carpeta de OneDrive o
    Google Drive no se borran: los administras tú.», «Los cobros y sus facturas se conservan por ley, y los respaldos se
    reemplazan en unas 8 semanas.», «Descarga antes los datos que necesites.» y «Empresa Prueba»;
  - hay un campo con etiqueta «Escribe el nombre de tu cuenta para confirmar»;
  - el botón «Dar de baja la cuenta` del diálogo está deshabilitado con «», «Empresa» y «empresa prueba», y habilitado con
    «Empresa Prueba»;
  - `api.deleteOrg` no se llamó.
  · **Pedido:** `issue.md:37-43`
  · **Verifica:** `pagina-privacidad-tus-datos.test.tsx` › «C12 · el diálogo explica la baja y pide el nombre exacto»
- **C13** · Dado la página con «Admin», el diálogo abierto con «Empresa Prueba» escrito y `api.deleteOrg` que devuelve
  una promesa que la prueba resuelve a mano · Cuando se hace clic dos veces en «Dar de baja la cuenta», se pulsa Escape y
  después la prueba resuelve la promesa con `{ ok: true }` · Entonces:
  - mientras está en vuelo, el botón dice «Dando de baja…» (con «…» U+2026) y está deshabilitado;
  - «Cancelar» está deshabilitado y el diálogo sigue abierto tras Escape;
  - `api.deleteOrg` se llamó una sola vez, con «Empresa Prueba»;
  - al resolver, `location.assign` se llamó una vez con «/», y el botón sigue en «Dando de baja…» deshabilitado
    (`mantenerTrasExito`).
  · **Pedido:** `issue.md:45`
  · **Verifica:** `pagina-privacidad-tus-datos.test.tsx` › «C13 · la baja en vuelo no se repite ni se cierra y al terminar va a la portada»
- **C14** · Dado la página con «Admin» y el diálogo abierto con «Empresa Prueba» escrito · Cuando:
  - (a) `api.deleteOrg` rechaza con `new ApiError(502, "No pudimos cancelar tu suscripción, así que no dimos de baja la
    cuenta. Vuelve a intentar en unos minutos.")`, se hace clic en «Dar de baja la cuenta», y después `api.deleteOrg`
    resuelve `{ ok: true }` y se vuelve a hacer clic;
  - (b) en otro montaje, `api.deleteOrg` rechaza con `new ApiError(0, SIN_CONEXION)`.

  · Entonces:
  - en (a), tras el primer clic, dentro del diálogo hay un `role="alert"` con ese texto literal;
  - el campo sigue con «Empresa Prueba»;
  - el botón vuelve a decir «Dar de baja la cuenta» y está habilitado;
  - `location.assign` no se llamó;
  - el segundo clic llama otra vez a `api.deleteOrg` (2 llamadas en total) y termina con `location.assign("/")`;
  - en (b), dentro del diálogo se ve «No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.».
  · **Pedido:** `issue.md:45` · **Verifica:** `pagina-privacidad-tus-datos.test.tsx` › «C14 · con error se ve el mensaje del servidor, nada se pierde y se puede reintentar»
- **C15** · Dado la página con «Admin», el diálogo abierto y una cuenta llamada con 60 letras «a» seguidas · Cuando se
  mira el elemento que muestra ese nombre, y se corren
  `grep -nE "(^|[^-])w-\[[0-9]{3,}px\]|min-w-\[[0-9]{3,}px\]|whitespace-nowrap" capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx`
  y
  `grep -nE "\b(bg|text|border|ring)-(red|rose|gray|slate|zinc|neutral|stone|blue|green|amber|yellow|orange|white|black)(-[0-9]{2,3})?\b" capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx`
  · Entonces:
  - ese elemento o un ancestro dentro del diálogo tiene la clase `break-all` o `break-words`;
  - los dos `grep` no imprimen nada: no hay anchos fijos que desborden a 375 px ni colores fuera del tema.
  · **Pedido:** `issue.md:68`
  · **Verifica:** `pagina-privacidad-tus-datos.test.tsx` › «C15 · un nombre largo no desborda el diálogo», y los dos
    comandos con salida vacía. La vista a 375 px la miran además el revisor de UI y las capturas del PR (jsdom no mide
    anchos).
- **C16** · Dado el cambio construido · Cuando se corre
  `pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion src/integracion/permisos.test.tsx src/rutas/configuracion.test.tsx`
  · Entonces termina con código 0: `pagina-privacidad.test.tsx` › «C28 · privacidad con el contenido del nicho» y
  `permisos.test.tsx` › «C8 · admin y lector en Configuración y bienvenida» siguen en verde.
  · **Verifica:** el comando y su código de salida.

*Documento de privacidad*
- **C17** · Dado `capabase_core/docs/PRIVACIDAD.md` con el cambio · Cuando se corre `grep -n "No pudimos cancelar tu
  suscripción, así que no dimos de baja la cuenta\|Tu suscripción necesita una revisión antes de la baja\|Cancela los
  trabajos en curso\|OneDrive" capabase_core/docs/PRIVACIDAD.md` · Entonces:
  - imprime las cuatro clases de línea;
  - la línea del texto del 502 está en §7 (entre `## 7.` y `## 8.`), con un número de línea menor que el de «Cancela los
    trabajos en curso»: el paso de la pasarela va primero;
  - en §7 hay al menos una línea con «OneDrive» que dice que los archivos de la carpeta del cliente no se borran.
  · **Verifica:** el comando y los números de línea que imprime.

**Camino de error:** C3 (502 con su texto, sin detalle técnico), C7 (409), C8 (400 y 403 sin llamar a la pasarela) y C14
(el mensaje del servidor y el canónico sin red en el diálogo). **Regla D:** C13 (gerundio con «…», sin doble envío, sin
cerrar, `mantenerTrasExito`) y C14 (con error se rehabilita). **Confirmación previa (ADR-010):** C12.

## 6. Riesgos y supuestos
- **Riesgo de datos, irreversible en producción:**
  - la baja borra todos los datos de la empresa (ya lo hace hoy);
  - desde este cambio, también cancela suscripciones reales en Mercado Pago, Flow o Lemon Squeezy.

  Las pruebas usan la pasarela doble o `fetch` simulado y `MemoryStore`, sin red ni cuentas reales. La primera baja real
  con una pasarela la debe mirar `smorales-ia`.
- **Riesgo de cobro:**
  - Con Lemon Squeezy, `cancelar` (`DELETE`) deja la suscripción en `cancelled`, sin renovaciones (`POR_CONFIRMAR_LS`,
    `lemonsqueezy.ts:49`). No se sabe qué responde un segundo `DELETE` sobre una ya cancelada: si respondiera error, una
    cuenta con `cancelarAlFinal` no podría darse de baja (C5 no lo cubre con Lemon Squeezy).
  - Un checkout de Lemon Squeezy abandonado que se paga después de la baja cobraría sin empresa. El evento se registra y
    no se aplica (`cobro/aplicar.ts:69-70`). El issue lo acepta al fijar «`cancelar` con la suscripción pagada».
- **Riesgo de seguridad:**
  - C8 mantiene el rol y el nombre antes de cualquier llamada (RO-118);
  - C3 fija que el error crudo de la pasarela no llega a la respuesta;
  - la sección no se muestra a editor, lector ni soporte (C10), y el servidor igual exige admin.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/**` y `capabase_core/src/cobro/**`
  (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto`), además del borrado definitivo de datos.
  Sin auto-merge.
- **S1** · «La pasarela que no está configurada» se aplica a la pagada y también a un intento pendiente de otra pasarela
  (C7 b). Los intentos son «suscripciones creadas en la pasarela» (`types.ts:1450`) y un intento anulado que se paga
  activa su plan (`types.ts:1463`): borrar la cuenta podría dejar un cobro vivo, y la decisión `issue.md:76` prefiere
  reintentar.
- **S2** · «El cobro es `manual`» (`issue.md:27`) significa que la suscripción no tiene `proveedor` o tiene `manual`. Si
  el proveedor elegido es `manual` pero la empresa tiene una suscripción de pasarela viva, hay 409 (C7 c), por S1.
- **S3** · Todas las 409 se deciden antes de la primera llamada (C7). Las llamadas no dejan marcas en `suscripciones`. En
  un reintento tras un 502 se vuelve a llamar `anular` sobre lo ya anulado, que «termina sin cambios»
  (`proveedor.ts:90-92`). Así se cumple «siguen intactas … y suscripción» (`issue.md:60`).
- **S4** · Un pago que la pasarela cobra entre la cancelación y el borrado no se devuelve (decisión `issue.md:77`). Su
  evento posterior se registra y no se aplica (`cobro/aplicar.ts:69-70`). El cobro ya hecho queda en `cobros`
  (PRIVACIDAD.md §7).
- **S5** · El diálogo se titula «Dar de baja la cuenta» y su botón de cerrar dice «Cancelar», como `ConfirmarAccion`. El
  issue no da otro título y todo diálogo lleva uno (skill `stack-app`).
- **S6** · La ida a `/` es `location.assign("/")`, una carga completa sin el estado de la sesión borrada. El servidor ya
  borra la cookie (`handler.ts:581`) y `/` es la portada pública en los dos nichos (`app/page.tsx`).
- **S7** · «Coincide» compara lo escrito, sin espacios al inicio ni al final, con el nombre exacto, distinguiendo
  mayúsculas, igual que el servidor (`capabase.ts:3966`).
- **S8** · La sección no lee `api.account`: se ve igual con la cuenta suspendida. El servidor permite exportar y dar de
  baja con la cuenta suspendida (RF-13; la baja con cuenta suspendida ya la prueba `solo-lectura.test.ts:344`).
- **Comandos sin correr:** este redactor no tiene consola en esta pasada. Los `grep` y `vitest` de C9 y C15–C17 siguen la
  forma de las specs de #27 y #67, y el probador los corre antes de construir. Medido con Grep: las rutas de §4 que dicen
  «modificar» existen, y los `vi.mock` de `pagina-privacidad.test.tsx:17-20` y `permisos.test.tsx:26-47` no traen
  `exportOrgUrl` ni `deleteOrg`.

## 7. Preguntas abiertas
- P1 · El issue pide ampliar RF-24 y RF-75 en la Spec, pero la fábrica no edita `docs/_md/`. ¿Lo sube `smorales-ia` con
  el texto de §8? · **Bloquea:** no (los criterios salen de las decisiones del issue) · **Se resuelve con:** un PR de
  `smorales-ia` a `docs/_md/` con `pnpm spec:mapa`.
- P2 · Una tarea, dos RF (RF-24 núcleo y RF-75 pantalla) y dos capas. La recepción ofrece partirla. Se construye junta
  porque la pantalla solo tiene sentido con la cancelación previa. · **Bloquea:** no · **Se resuelve con:** `issue.md`
  §Respuestas, si `smorales-ia` prefiere partirla.
- P3 · Los textos de la sección dicen «las operaciones» y salen en los dos nichos. En el genérico los trabajos se llaman
  «documentos» (`capausuario_nicho_generico/lib/pack.ts:14`) y en el jurídico, «operaciones» (`pack.ts:493`). Se usan
  literales, como los da el responsable para el paquete común (`issue.md:35-37`). La palabra no está en la lista de
  rubro que miden las specs (#67 C24), pero el revisor de UI puede verla a la luz de ADR-045. · **Bloquea:** no · **Se
  resuelve con:** `issue.md` §Respuestas (¿texto con el sustantivo del pack?).
- P4 · S1 y S2 (409 también por un intento de otra pasarela y con el proveedor elegido `manual`) son la lectura de
  `issue.md:29` y `:76`. · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas.

## 8. Fuera de la Spec
- **La baja de la empresa y la pantalla «Tus datos» no están en la Spec.** Lo pide el issue con decisiones del
  responsable. Texto propuesto para `smorales-ia` (sin datos reales):
  - RF-24, al final: «`DELETE org`, tras comprobar rol y nombre y antes de borrar nada, anula en la pasarela la
    suscripción pagada (salvo cobro manual o ya cancelada en la pasarela) y cada intento sin pagar; sin `anular`, usa
    `cancelar`. Si la pasarela falla, 502 «No pudimos cancelar tu suscripción, así que no dimos de baja la cuenta. Vuelve
    a intentar en unos minutos.» y no se borra nada; una suscripción de una pasarela no configurada, 409 «Tu suscripción
    necesita una revisión antes de la baja. Escríbenos para completarla.». El período pagado no se devuelve.»
  - RF-75, al final: «Privacidad muestra al admin «Tus datos»: descargar todo (`GET org/export`) y dar de baja con
    confirmación por el nombre exacto; los archivos de la carpeta externa del cliente no se borran.»
- Ajustar la portada y los términos para decir que la exportación y la baja se hacen desde Configuración → Privacidad
  (`issue.md:84`): tarea aparte, sin número.
