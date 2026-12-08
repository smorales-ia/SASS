# Spec · bloque 7/9 · consola del operador (tarea 27)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-41 · C1». -->

- **Bloque:** 7/9 · **RF:** RF-41 · **Base:** no

---

<!-- 01-spec-RF-41.md -->
# Spec · tarea 27 · RF-41 · Consola del operador `/plataforma` (bloque 7 de la tanda C)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Bloque:** 7/9 «consola del operador»
- **Rehecha con las Respuestas** de smorales-ia (`issue.md` §Respuestas, 06-12): RF-41 · P1, P2, P3 y P4; RF-35 · P2;
  INT-1 · P1, P2 y P3; y la regla común («lo que exija un dato nuevo del núcleo entra solo si es un campo o una ruta de
  lectura chica»). Cada criterio que sale de una respuesta lo dice con `**Respuesta:**`.

## 1. Objetivo
El operador de la plataforma (no un usuario de una empresa) usa `/plataforma` en los dos nichos: entra en dos pasos, se da
de alta con su app de autenticación (QR y clave) y sus códigos de respaldo, y ve resumen, empresas, detalle con acciones y
motivo, planes, cobros con factura, avisos, bitácora y operadores, con su nombre y correo en el marco. Las rutas del núcleo
ya existen (tanda A), salvo una lectura nueva `GET plataforma/me`; la consola sale de `v0/plataforma` adaptada a `@capabase/estructura`.

## 2. Contexto (fuentes)
- **Spec §1.9 · RF-41** (entrar en dos pasos, alta con TOTP y códigos de respaldo, resumen, empresas, detalle con acciones y
  motivo, planes, cobros con factura, avisos, bitácora y operadores, «según `v0/plataforma`»). Sin ⚠ en el mapa.
- **Spec §1.9 · RF-34** (componentes por props y contenedores con el SDK; se adapta `v0/`, nunca lo simulado; móvil a 375 px;
  RN-06) y **RF-35** (`/plataforma/**` montada en los dos nichos): bloque 1 de esta tanda.
- **Rutas que consume** (Spec §1.5, medidas en `capabase_core/src/api/rutas.ts:110-138` y `handler.ts:353-421`): **RF-14**
  (alta `GET/POST plataforma/auth/setup/:token`, `POST plataforma/auth/login` → `{ challenge }`, `POST plataforma/auth/totp`,
  logout, cookie propia y sesión de 8 h; invitar y desactivar operadores), **RF-15** (`summary`, `orgs` con `q`/`estado`/`plan`,
  `orgs/:id`), **RF-16** (6 acciones con `motivo`, planes, cobros con anular y factura, avisos con reintento, bitácora,
  operadores), **RF-17** (`orgs/:id/impersonate { motivo }`, sesión de soporte de 30 minutos como cookie de usuario).
- **RN-02** (una cuenta suspendida puede ver, descargar y exportar), **RN-04** (toda acción sobre una empresa exige motivo),
  **RN-05** (montos CLP en texto canónico, nunca `Number`), **RN-06** (textos sobrios, sin «!» ni nombres de modelos o
  proveedores de IA), **RN-07** (sin precio = «A convenir»), **RF-09** (410 «Este enlace venció o ya se usó. Pide un enlace
  nuevo.», `capabase_core/src/auth/tokens.ts:69`; el enlace de alta abre `/plataforma/alta?t=…`, `tokens.ts:65`), **RF-22**
  (el folio y el PDF de la factura los registra el operador).
- **ADR-034** (pantallas comunes en `@capabase/estructura`; la consola va dentro de cada SaaS), **ADR-045** (cero términos de
  rubro en el paquete), **ADR-010** (nada se aplica sin la acción de una persona).
- **Respuestas** (`issue.md` §Respuestas):
  - **RF-41 · P1:** el núcleo suma `GET plataforma/me` (solo lectura, sesión de operador; devuelve nombre y correo; 401 sin
    sesión); la consola muestra nombre y correo en el marco y «(tú)» en Operadores. Reemplaza a la S9 anterior.
  - **RF-41 · P2:** una dependencia para el QR (MIT o ISC, sin dependencias propias, SVG sin red, versión exacta); la clave
    escrita a mano sigue visible al lado.
  - **RF-41 · P3:** «Entrar como soporte» lleva al inicio de cada nicho, con el `hrefInicio` que el nicho ya pasa al paquete.
    Reemplaza a la S7 anterior.
  - **RF-41 · P4:** si `POST plataforma/operators` devuelve el enlace (solo con el proveedor `consola`), la consola lo muestra
    al invitar con «Copiar enlace»; con proveedor real no aparece.
  - **RF-35 · P2:** la redirección de `/plataforma/**` sin cookie de operador a `/plataforma/entrar` (salvo `/plataforma/entrar`
    y el alta) la construye esta spec.
  - **INT-1 · P2:** el paquete tiene `jsdom`, `@testing-library/react` y `@testing-library/user-event` desde el bloque 1; las
    pruebas de pantalla usan jsdom. Reemplaza a la S1 anterior (pruebas sin DOM).
  - **INT-1 · P3:** lo compartido entre pantallas (`use-accion`, botón con gerundio…) en `src/comun/` y los formatos en
    `src/lib/formato.ts`; el primer bloque que los necesita los crea y los siguientes los reutilizan.
- Fuente visual (RF-41 «según `v0/plataforma`»): `capa_estructura_sass/v0/plataforma/components/estructura/plataforma/*.tsx`
  (textos, orden, columnas y estados) y `capa_estructura_sass/v0/plataforma/app/demo/plataforma/_demo/demos.tsx` (avisos de
  éxito, `demos.tsx:169-175`). Diseño de referencia, no normativo: `capa_estructura_sass/01-diseno-construccion.md` §8.3.
- **Specs hermanas medidas (rehechas con las mismas Respuestas):** `01-spec-RF-35.md` (§3: módulo
  `capa_estructura_sass/src/rutas/plataforma.tsx` que recibe `hrefInicio` y `params.ruta`; C5: la página del nicho pasa
  `"/dashboard"` · `"/inicio"` y `params`, sin `searchParams`; §3 NO: deja a esta spec la redirección del operador; S2: los
  bloques 2–8 llenan el módulo sin tocar las páginas de los nichos); `01-spec-RF-34.md` (S2: una prueba de pantalla declara
  `// @vitest-environment jsdom` en su primera línea; §3 NO: `input-otp` «si la consola de RF-41 la necesita, lo dice su
  spec»; 22 primitivas en `src/ui/`, entre ellas `dialog`, `dropdown-menu`, `sheet`, `tabs`, `table`, `select`, `sonner`);
  `01-spec-RF-36.md` §4 (crea `src/comun/piezas.tsx` con `BotonAccion`, `MensajeError`, `Campo`, y `src/comun/use-accion.ts`
  con `useAccion`, y suma métodos de acceso a `capabase_core/src/client.ts` en el bloque 2); `01-spec-RF-38.md` §4 y
  `01-spec-RF-39.md` §4 (crean `src/comun/estados-lista.tsx` y `src/lib/formato.ts` con `formatoCLP` y `formatoFecha` en los
  bloques 4 y 5). Tanda A: `.fabrica/tareas/18/01-spec-RF-14.md:143-144` deja a la tanda C las pantallas y «el SVG del QR (el
  núcleo solo entrega `otpauth`)». Grep `→ #27` en `.fabrica/tareas/`: solo hermanas de esta misma tanda; lo que dejan a RF-41
  es la redirección de `/plataforma/**` (RF-35 §3 NO), que está en el SÍ.
- **Código medido (FA-48), 07-12-2026:** `capabase_core/src/client.ts` no tiene métodos `plataforma` (su `request` manda
  `credentials: "same-origin"` y lanza `ApiError(status, error del cuerpo)`, `client.ts:42-65`); `capa_estructura_sass/src/` no
  existe aún (lo crea el bloque 1). No hay ruta que diga quién es el operador de la sesión (`rutas.ts:110-140`); la sesión del
  operador la resuelve `app.operadores.sesion(cookie)` → `OperadorPublico { id, email, nombre, activo, creado }` o 401 «Tu
  sesión terminó. Vuelve a entrar.» (`plataforma/operadores.ts:48,61,286-291`), y fuera de las IP permitidas toda ruta
  `plataforma/` responde 404 «Ruta no encontrada» (`operadores.ts:134-136`, `handler.ts:452`). `datosAlta` devuelve
  `{ email, secret, otpauth }` sin SVG (`operadores.ts:182-188`); la contraseña del alta pide 8 caracteres (`operadores.ts:194`);
  el enlace de alta vence en 24 horas (`tokens.ts:57`); `invitar` devuelve `{ ok, email, enlace }` solo con el proveedor
  `consola` (`operadores.ts:303-311`); desactivarse a sí mismo da 400 «No puedes quitarte a ti mismo» (`operadores.ts:315`).
  `POST plataforma/plans` exige un `id` `^[a-z0-9_]+$` (`plataforma/planes.ts:63,73`). Ninguna dependencia de QR en `pnpm-lock.yaml`.

## 3. Alcance
**SÍ**
- Núcleo: ruta nueva `GET plataforma/me`, solo lectura y con sesión de operador, que responde `{ nombre, email }` del operador
  de la sesión (sin `id` ni otro campo); sin sesión, 401 con el mensaje del núcleo; fuera de las IP permitidas, 404 como las
  demás rutas `plataforma/`.
- SDK `@capabase/core/client`: un objeto `api.plataforma` con un método por ruta de RF-14…RF-17 que usa la consola, más `me()`
  (tabla de C2–C5), con `encodeURIComponent` en cada id y los filtros vacíos fuera del query.
- Módulo `src/rutas/plataforma.tsx`: resuelve `params.ruta` (entrar, alta, resumen, empresas, detalle de empresa, planes,
  cobros, avisos, bitácora y operadores) y monta el contenedor con `hrefInicio`; otra ruta responde `notFound()`.
- Sin sesión de operador: en toda pantalla salvo entrar y alta, el contenedor lee `GET plataforma/me` antes que nada y, con 401,
  lleva a `/plataforma/entrar` sin leer la sección; una lectura o acción que más tarde responde 401 también lleva ahí.
- Entrar en dos pasos: correo y contraseña dan el `challenge`, que vive solo en memoria; luego el código de la app (6 dígitos,
  campo con `inputmode="numeric"`, sin `input-otp`) o uno de respaldo; al entrar, a `/plataforma`.
- Alta desde `/plataforma/alta?t=…` (el token se lee de la URL en el navegador): nombre, contraseña (8 o más), el QR del
  `otpauth` dibujado en el navegador con una dependencia nueva y, al lado, la clave en grupos de 4 con «Copiar», y el primer
  código; después, los 8 códigos de respaldo con copiar, descargar .txt y el enlace a `/plataforma/entrar`; con el enlace
  vencido o sin `t`, el mensaje del núcleo sin formulario.
- Marco de la consola: la marca del producto (`api.pack()`), las 7 secciones, el nombre y el correo del operador (de
  `GET plataforma/me`), «Salir» y el menú en móvil.
- Resumen con los indicadores de `GET plataforma/summary` (montos solo como texto).
- Empresas: tabla, búsqueda (al pulsar Enter) y filtros por estado y plan que se piden al servidor, vacío, sin resultados, 10 por página.
- Detalle de empresa: encabezado, menú «Acciones» según el estado, pestañas Resumen (suscripción, uso, datos de facturación),
  Miembros, Cobros, Avisos enviados y Bitácora.
- Las 6 acciones de RF-16 y «Entrar como soporte», cada una en un diálogo con motivo obligatorio, botón deshabilitado sin
  motivo, gerundio en vuelo, error del núcleo tal como llega, aviso de éxito y relectura del detalle; «Entrar como soporte»
  termina en el `hrefInicio` del nicho.
- Planes: tabla, crear y editar (con `visible` para ocultar), sin borrar.
- Cobros: tabla con filtros por estado y período que se piden al servidor, registrar factura (folio y PDF) en un cobro pagado
  sin factura, anular con motivo un cobro manual.
- Avisos: tabla con filtro por estado y «Reintentar» en los fallidos.
- Bitácora de plataforma agrupada por día con búsqueda por texto.
- Operadores: tabla con «(tú)» junto al operador de la sesión y sin «Desactivar» en su fila, invitar por correo (con el enlace
  y «Copiar enlace» cuando el núcleo lo devuelve) y desactivar a otro.
- Estados de carga, vacío y error con «Reintentar» en cada lista.
- Lo compartido sale de `src/comun/` y los formatos de `src/lib/formato.ts` (se reutiliza lo que dejaron los bloques 2–6; lo
  que falta se suma ahí).
- Textos según RN-06, sin lo simulado del v0, sin temporizadores y sin guardar el `challenge` ni el token en el navegador.

**NO**
- Cambiar el `middleware.ts` o las páginas `app/plataforma/[[...ruta]]/page.tsx` de un nicho: la sesión del operador la valida
  la API y esta spec redirige desde el contenedor (→ #27 RF-35 · Spec §1.9 RF-35, bloque 1: monta la página y saca
  `/plataforma/**` del redirect de usuario). Por eso el módulo no recibe `searchParams` y el token del alta se lee en el navegador.
- Otro cambio del núcleo fuera de `GET plataforma/me` y su método del SDK: ni `capabase_core/src/plataforma/**`,
  `auth/**`, `engine/**` ni `avisos/**`, ni otro campo en una respuesta existente. Si otra respuesta no sirve a la pantalla,
  se anota como pendiente (regla común de las Respuestas).
- Las listas «Pruebas que terminan esta semana» y «Pagos pendientes» del resumen del v0 (`resumen-plataforma.tsx:123-140`):
  `GET plataforma/summary` no las entrega (RF-15) (§8).
- La franja «Sesión de soporte de…» en la app (→ #27 RF-40 · Spec §1.9 RF-40, bloque 6 de esta tanda).
- Etiquetas legibles de los eventos de aviso (se muestra el id del evento, como el v0 sin `etiquetasEvento`).
- `transpilePackages`, `@source`, `matcher`, la configuración de pruebas del paquete (`vitest`, `jsdom`, Testing Library) y las
  primitivas de `src/ui/` (→ #27 RF-34 y RF-35 · Spec §1.9, bloque 1). La dependencia `input-otp` y su primitiva.
- Cambiar la API de lo que ya está en `src/comun/` o `src/lib/formato.ts`, o crear otra carpeta común
  (`src/componentes/comun/` u otra) (`issue.md` §Respuestas INT-1 · P3).
- `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` (los pide el diseño §14, no la Spec).
- `lib/mock.ts`, `app/demo/**`, `simularAccion`, y `pasoInicial`, `dialogoInicial` o `accionInicial` «para la demostración».

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/api/rutas.ts` | modificar | `opr("GET", "plataforma/me", true)` |
| `capabase_core/src/api/handler.ts` | modificar | acción `GET plataforma/me` → `{ nombre, email }` del operador de la sesión |
| `capabase_core/test/plataforma-me.test.ts` | crear | C1 |
| `capabase_core/src/client.ts` | modificar | `api.plataforma` con los métodos de C2–C5 |
| `capabase_core/src/client-types.ts` | modificar | tipos de las respuestas que no estén ya en `types.ts` (`OperadorActual { nombre, email }`, invitación con `enlace?`) |
| `capabase_core/test/client-plataforma.test.ts` | crear | C2–C6 (`fetch` simulado) |
| `capa_estructura_sass/package.json` | modificar | la dependencia de QR con versión exacta (C20); lo demás lo deja el bloque 1 |
| `pnpm-lock.yaml` | modificar | lo regenera `pnpm install` al sumar la dependencia de QR |
| `capa_estructura_sass/src/rutas/plataforma.tsx` | modificar | (lo crea RF-35) resuelve `params.ruta` y monta el contenedor con `hrefInicio` |
| `capa_estructura_sass/src/rutas/plataforma.test.tsx` | crear | C7 |
| `capa_estructura_sass/src/plataforma/index.ts` | crear | exportaciones del grupo |
| `capa_estructura_sass/src/plataforma/secciones.ts` | crear | `resolverPantalla`, `hrefPlataforma`, `accionesDisponibles`, `filtrarBitacora`, `idDePlan` |
| `capa_estructura_sass/src/plataforma/secciones.test.ts` | crear | C8–C11 |
| `capa_estructura_sass/src/plataforma/controlador.ts` | crear | `crearControlador(api, { hrefInicio })`: llamadas al SDK, avisos de éxito y destinos |
| `capa_estructura_sass/src/plataforma/controlador.test.ts` | crear | C12–C18 (SDK simulado) |
| `capa_estructura_sass/src/plataforma/contenedor.tsx` | crear | `ContenedorPlataforma`: cliente; lee `me`, `t` de la URL, estado, lecturas y acciones con el controlador; monta su `Toaster` |
| `capa_estructura_sass/src/plataforma/comunes.tsx` | crear | `MarcaPlataforma`, `EncabezadoSeccion`, `CampoMotivo`, `copiarTexto`, `BotonCopiar` (desde v0) |
| `capa_estructura_sass/src/plataforma/insignias.tsx` | crear | etiquetas y tonos de estado (desde v0) |
| `capa_estructura_sass/src/plataforma/tabla-responsiva.tsx` | crear | tabla en escritorio y tarjetas en móvil (desde v0) |
| `capa_estructura_sass/src/plataforma/codigo-qr.tsx` | crear | `CodigoQr` (SVG del `otpauth` en el navegador) y `LIBRERIA_QR` (nombre de la dependencia) |
| `capa_estructura_sass/src/plataforma/codigo-qr.test.tsx` | crear | C19, C20 |
| `capa_estructura_sass/src/plataforma/consola-plataforma.tsx` | crear | `ConsolaPlataforma`: marco con navegación y pie del operador (desde v0) |
| `capa_estructura_sass/src/plataforma/entrar-operador.tsx` | crear | `MarcoAcceso`, `EntrarOperador` (desde v0) |
| `capa_estructura_sass/src/plataforma/alta-operador.tsx` | crear | `AltaOperador` (desde v0) |
| `capa_estructura_sass/src/plataforma/acceso-operador.test.tsx` | crear | C21–C24 (jsdom) |
| `capa_estructura_sass/src/plataforma/resumen-plataforma.tsx` | crear | `ResumenPlataforma` (desde v0) |
| `capa_estructura_sass/src/plataforma/consola.test.tsx` | crear | C25–C27 (jsdom) |
| `capa_estructura_sass/src/plataforma/lista-empresas.tsx` | crear | `ListaEmpresas` (desde v0) |
| `capa_estructura_sass/src/plataforma/detalle-empresa.tsx` | crear | `DetalleEmpresa` con su menú de acciones y sus formularios (desde v0) |
| `capa_estructura_sass/src/plataforma/dialogo-accion.tsx` | crear | `DialogoAccion` (desde v0) |
| `capa_estructura_sass/src/plataforma/empresas.test.tsx` | crear | C28–C33 (jsdom) |
| `capa_estructura_sass/src/plataforma/lista-planes.tsx` | crear | `ListaPlanes` y su formulario (desde v0) |
| `capa_estructura_sass/src/plataforma/lista-cobros.tsx` | crear | `ListaCobros` y el formulario de factura (desde v0) |
| `capa_estructura_sass/src/plataforma/lista-envios-avisos.tsx` | crear | `ListaEnviosAvisos` (desde v0) |
| `capa_estructura_sass/src/plataforma/bitacora-plataforma.tsx` | crear | `BitacoraPlataforma` (desde v0) |
| `capa_estructura_sass/src/plataforma/lista-operadores.tsx` | crear | `ListaOperadores` con «(tú)», invitar y el enlace con «Copiar enlace» (desde v0) |
| `capa_estructura_sass/src/plataforma/catalogo.test.tsx` | crear | C34–C38 (jsdom) |
| `capa_estructura_sass/src/comun/use-accion.ts` | modificar | (lo crea RF-36) se reutiliza `useAccion`; solo se suma lo que falte, sin cambiar lo existente |
| `capa_estructura_sass/src/comun/piezas.tsx` | modificar | (lo crea RF-36) se reutilizan `BotonAccion`, `MensajeError` y `Campo`; solo se suma lo que falte |
| `capa_estructura_sass/src/comun/estados-lista.tsx` | modificar | (lo crean RF-38/RF-39) `EstadoVacio`, `EstadoError` con «Reintentar» y esqueleto; solo se suma lo que falte |
| `capa_estructura_sass/src/lib/formato.ts` | modificar | (lo crean RF-38/RF-39) suma `formatoFechaHora` y `formatoPeriodo` de v0 si faltan; `formatoCLP` y `formatoFecha` se reutilizan |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de prueba comunes** (inventados): producto «Producto Prueba»; `hrefInicio` = `"/inicio-prueba"`; operadora «Olga
Prueba» `olga@prueba.test` (`opr_1`) y «Pedro Prueba» `pedro@prueba.test` (`opr_2`); empresa `org_1` «Empresa Prueba», plan
`profesional` «Profesional» (`"49000"`, 150 trabajos, 10 personas) y `basico` «Básico» (`""`, 30, 3); clave TOTP
`JBSWY3DPEHPK3PXP`; `otpauth`
`otpauth://totp/Producto%20Prueba:olga%40prueba.test?secret=JBSWY3DPEHPK3PXP&issuer=Producto%20Prueba&algorithm=SHA1&digits=6&period=30`;
códigos de respaldo `AAAA-BBBB-CCCC-DDD1` … `AAAA-BBBB-CCCC-DDD8`; enlace de invitación
`http://localhost/plataforma/alta?t=tok_invita`. Las pruebas de pantalla de `capa_estructura_sass` empiezan con
`// @vitest-environment jsdom` y usan `render`/`screen` de `@testing-library/react` y `userEvent.setup()` (S1), con
`next/navigation` simulado (`useRouter` devuelve `push` y `replace` que son el mismo `vi.fn()`, «el router»;
`useSearchParams` devuelve un `URLSearchParams`) y `sonner` simulado (`toast.success`/`toast.error` son `vi.fn()`). «En vuelo»
= la promesa de la prop o del SDK simulado sigue pendiente hasta que la prueba la resuelve.

**Núcleo** (`capabase_core/test/plataforma-me.test.ts`, con un núcleo de prueba como el de `test/operadores.test.ts` y
`entrarComoOperador` de `test/ayudantes/operador.ts`):
- **C1** · Dado Olga dada de alta y con sesión (`entrarComoOperador` con `nombre: "Olga Prueba"`) · Cuando se llama
  `GET /api/plataforma/me` con su cookie, sin cookie, con la cookie de sesión de un usuario de una empresa, y con su cookie
  desde una IP fuera de `CAPABASE_OPERADOR_IPS` · Entonces con su cookie responde 200 con un cuerpo cuyas claves son exactamente
  `["email", "nombre"]` y valen `"olga@prueba.test"` y `"Olga Prueba"`; sin cookie y con la cookie de usuario, 401 con
  `{"error":"Tu sesión terminó. Vuelve a entrar."}`; fuera de las IP, 404; y `RUTAS` trae una sola entrada `GET plataforma/me`
  con `operador: true` y `sesion: true`
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P1
  · **Verifica:** `capabase_core/test/plataforma-me.test.ts` › «C1 · quién es el operador de la sesión»

**SDK** (`capabase_core/test/client-plataforma.test.ts`, `fetch` simulado con `vi.stubGlobal`; cada llamada con
`credentials: "same-origin"`; las de listas resuelven con el arreglo `items`):
- **C2** · Dado `fetch` que responde 200 · Cuando se llaman `api.plataforma.me()`, `api.plataforma.summary()`,
  `api.plataforma.orgs({ q: "prueba", estado: "activa", plan: "" })`, `api.plataforma.org("org_1")`,
  `api.plataforma.plans()`, `api.plataforma.payments({ estado: "pagado", periodo: "2026-11" })`,
  `api.plataforma.notifications({ estado: "fallido" })`, `api.plataforma.audit()` y `api.plataforma.operators()` · Entonces
  cada una hace un solo `GET` a `/api/plataforma/me`, `/api/plataforma/summary`, `/api/plataforma/orgs?q=prueba&estado=activa`
  (sin `plan`), `/api/plataforma/orgs/org_1`, `/api/plataforma/plans`,
  `/api/plataforma/payments?estado=pagado&periodo=2026-11`, `/api/plataforma/notifications?estado=fallido`,
  `/api/plataforma/audit` y `/api/plataforma/operators`; `me()` resuelve con `{ nombre, email }` tal como llega; y
  `api.plataforma.orgs()` sin filtro pide `/api/plataforma/orgs` sin `?`
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P1 (`me`)
  · **Verifica:** `capabase_core/test/client-plataforma.test.ts` › «C2 · lecturas de la consola»
- **C3** · Dado `fetch` que responde 200 · Cuando se llaman `api.plataforma.setupInfo("tok_alta")`,
  `api.plataforma.completeSetup("tok_alta", { name: "Olga Prueba", password: "clave-prueba-1", code: "123456" })`,
  `api.plataforma.login("olga@prueba.test", "clave-prueba-1")`, `api.plataforma.verifyCode("ch_1", "123456")` y
  `api.plataforma.logout()` · Entonces piden `GET /api/plataforma/auth/setup/tok_alta`, `POST` a la misma ruta con cuerpo
  `{"name":"Olga Prueba","password":"clave-prueba-1","code":"123456"}`, `POST /api/plataforma/auth/login` con
  `{"email":"olga@prueba.test","password":"clave-prueba-1"}`, `POST /api/plataforma/auth/totp` con
  `{"challenge":"ch_1","code":"123456"}` y `POST /api/plataforma/auth/logout`; `login` resuelve con `{ challenge }` tal como llega
  · **Verifica:** `capabase_core/test/client-plataforma.test.ts` › «C3 · alta y entrada del operador»
- **C4** · Dado `fetch` que responde 200 · Cuando se llaman `api.plataforma.orgAction("org_1", "suspend", { motivo: "Pidió la baja" })`,
  `api.plataforma.orgAction("org_1", "change-plan", { planId: "basico", motivo: "Ajuste" })`,
  `api.plataforma.orgAction("org_1", "extend-trial", { dias: 7, motivo: "Demo larga" })`,
  `api.plataforma.orgAction("org_1", "payments", { monto: "49000", fecha: "2026-12-01", medio: "transferencia", periodo: "2026-12", motivo: "Pago recibido" })`
  y `api.plataforma.impersonate("org_1", "Revisión")` · Entonces cada una hace `POST` a `/api/plataforma/orgs/org_1/<acción>`
  (`suspend`, `change-plan`, `extend-trial`, `payments`, `impersonate`) con ese cuerpo en JSON (`dias` como número;
  `impersonate` con `{"motivo":"Revisión"}`)
  · **Verifica:** `capabase_core/test/client-plataforma.test.ts` › «C4 · acciones sobre una empresa»
- **C5** · Dado `fetch` que responde 200 (a `POST /api/plataforma/operators`, con
  `{"ok":true,"email":"nuevo@prueba.test","enlace":"http://localhost/plataforma/alta?t=tok_invita"}`) y un `File` «factura.pdf» ·
  Cuando se llaman `api.plataforma.createPlan(<plan>)`, `api.plataforma.updatePlan("basico", { visible: false })`,
  `api.plataforma.voidPayment("cob_1", "Duplicado")`, `api.plataforma.uploadInvoice("cob_1", "100", <file>)`,
  `api.plataforma.retryNotification("avi_1")`, `api.plataforma.inviteOperator("nuevo@prueba.test")` y
  `api.plataforma.deactivateOperator("opr_2")` · Entonces piden `POST /api/plataforma/plans` con el plan en JSON,
  `PATCH /api/plataforma/plans/basico` con `{"visible":false}`, `PATCH /api/plataforma/payments/cob_1` con
  `{"estado":"anulado","motivo":"Duplicado"}`, `PUT /api/plataforma/payments/cob_1/invoice` con un `FormData` que trae `folio` =
  `"100"` y `file` = ese archivo y sin cabecera `Content-Type` JSON, `POST /api/plataforma/notifications/avi_1/retry`,
  `POST /api/plataforma/operators` con `{"email":"nuevo@prueba.test"}` (y resuelve con el `enlace` tal como llega) y
  `DELETE /api/plataforma/operators/opr_2`
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P4 (`enlace`)
  · **Verifica:** `capabase_core/test/client-plataforma.test.ts` › «C5 · planes, cobros, avisos y operadores»
- **C6** · Dado `fetch` que a `GET /api/plataforma/me` responde 401 `{"error":"Tu sesión terminó. Vuelve a entrar."}` y a
  `POST /api/plataforma/orgs/org_1/suspend` responde 400 `{"error":"Escribe el motivo de la acción"}` · Cuando se llaman ·
  Entonces rechazan con `ApiError` de `status` 401 y 400 y esos `message` literales; y `api.plataforma.org("a/b")` pide
  `/api/plataforma/orgs/a%2Fb`
  · **Verifica:** `capabase_core/test/client-plataforma.test.ts` › «C6 · errores tal como llegan e ids codificados»

**Ruta** (`capa_estructura_sass/src/rutas/plataforma.test.tsx`, `next/navigation` simulado con un `notFound` que lanza):
- **C7** · Dado el `default` de `src/rutas/plataforma.tsx` · Cuando se llama con `hrefInicio: "/inicio-prueba"` y `params` =
  `Promise.resolve({ ruta: ["desconocida"] })`, luego `{ ruta: ["empresas", "org_1", "otra"] }` y luego `{ ruta: ["alta"] }` ·
  Entonces llama a `notFound()` las dos primeras veces; la tercera no lo llama y el árbol que devuelve (recorriendo
  `props.children`) trae un elemento `ContenedorPlataforma` con `pantalla` = `{ tipo: "alta" }` y `hrefInicio` = `"/inicio-prueba"`
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P3 (el módulo recibe y pasa `hrefInicio`)
  · **Verifica:** `capa_estructura_sass/src/rutas/plataforma.test.tsx` › «C7 · el módulo de ruta resuelve o responde no encontrado»

**Secciones y reglas puras** (`capa_estructura_sass/src/plataforma/secciones.test.ts`):
- **C8** · Dado `resolverPantalla` · Cuando recibe `undefined`, `[]`, `["entrar"]`, `["alta"]`, `["empresas"]`,
  `["empresas", "org_1"]`, `["planes"]`, `["cobros"]`, `["avisos"]`, `["bitacora"]`, `["operadores"]`, `["x"]` y
  `["entrar", "x"]` · Entonces devuelve `{ tipo: "resumen" }` (dos veces), `{ tipo: "entrar" }`, `{ tipo: "alta" }`,
  `{ tipo: "empresas" }`, `{ tipo: "empresa", id: "org_1" }`, `{ tipo: "planes" }`, `{ tipo: "cobros" }`,
  `{ tipo: "avisos" }`, `{ tipo: "bitacora" }`, `{ tipo: "operadores" }`, `null` y `null`; y `hrefPlataforma` da
  `/plataforma`, `/plataforma/empresas`, `/plataforma/empresas/org_1`, `/plataforma/planes`, `/plataforma/cobros`,
  `/plataforma/avisos`, `/plataforma/bitacora`, `/plataforma/operadores` y `/plataforma/entrar` para esas pantallas
  · **Verifica:** `capa_estructura_sass/src/plataforma/secciones.test.ts` › «C8 · pantallas y enlaces de la consola»
- **C9** · Dado `accionesDisponibles(estado)` · Cuando se pide con `"activa"`, `"prueba"` y `"suspendida"` · Entonces con
  `"activa"` devuelve, en este orden, «Suspender», «Cambiar plan», «Extender prueba» (deshabilitada), «Registrar pago manual»,
  «Sincronizar con el procesador de pagos» y «Entrar como soporte»; con `"prueba"`, lo mismo con «Extender prueba» habilitada;
  con `"suspendida"`, «Reactivar» en lugar de «Suspender» y «Extender prueba» deshabilitada
  · **Verifica:** `capa_estructura_sass/src/plataforma/secciones.test.ts` › «C9 · acciones según el estado de la cuenta»
  (`detalle-empresa.tsx:204-235` del v0)
- **C10** · Dado tres filas de bitácora (`{ operador: "Olga Prueba", accion: "suspend", detalle: "", motivo: "Pidió la baja", fecha: "2026-12-02T15:00:00.000Z" }`,
  `{ operador: "Pedro Prueba", accion: "crear-plan", detalle: "plan basico", motivo: "", fecha: "2026-12-02T03:00:00.000Z" }`,
  `{ operador: "Pedro Prueba", accion: "anular-cobro", detalle: "cobro cob_1", motivo: "Duplicado", fecha: "2026-12-01T12:00:00.000Z" }`)
  · Cuando se llama `filtrarBitacora(filas, q)` con `"  OLGA "`, `"basico"`, `"duplicado"` y `""` · Entonces devuelve 1, 1, 1
  y 3 filas (busca sin distinguir mayúsculas en operador, acción, detalle y motivo); y agrupadas por día en America/Santiago,
  la segunda fila cae en el día `2026-12-01`
  · **Verifica:** `capa_estructura_sass/src/plataforma/secciones.test.ts` › «C10 · búsqueda y días de la bitácora»
  (`bitacora-plataforma.tsx:22-33` del v0)
- **C11** · Dado `idDePlan` · Cuando recibe `"Plan Pyme Ñandú"`, `"  Básico  "` y `"Pro + 2026"` · Entonces devuelve
  `"plan_pyme_nandu"`, `"basico"` y `"pro_2026"` (minúsculas, sin tildes, «ñ» → «n», cada tramo que no es letra o dígito pasa a
  un `_`, sin `_` a los lados), y cada resultado cumple `^[a-z0-9_]+$`
  · **Verifica:** `capa_estructura_sass/src/plataforma/secciones.test.ts` › «C11 · id de un plan nuevo» (S7)

**Controlador** (`capa_estructura_sass/src/plataforma/controlador.test.ts`, `api` simulado y `crearControlador(api, { hrefInicio: "/inicio-prueba" })`;
cada función devuelve `{ ok: true, aviso?, destino?, datos? }` o `{ ok: false, error, destino? }`):
- **C12** · Dado `login` que resuelve `{ challenge: "ch_1" }` y `verifyCode` que resuelve · Cuando se llaman
  `entrar({ email: " olga@prueba.test ", password: "clave-prueba-1" })`, `verificar("ch_1", " 123456 ")` y
  `verificar("ch_1", "AAAA-BBBB-CCCC-DDD1")` · Entonces `login` recibe `("olga@prueba.test", "clave-prueba-1")` y el resultado
  trae `datos.challenge` = `"ch_1"`; `verifyCode` recibe `("ch_1", "123456")` y el resultado es `{ ok: true, destino: "/plataforma" }`;
  y el código de respaldo llega tal cual; con `login` que rechaza `ApiError(401, "El correo o la contraseña no coinciden")` y
  `verifyCode` que rechaza `ApiError(401, "El código no es válido. Revisa tu app de autenticación y vuelve a intentar.")`,
  cada resultado es `{ ok: false, error: <ese texto> }` sin `destino`
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C12 · entrar en dos pasos»
- **C13** · Dado `setupInfo` que resuelve `{ email: "olga@prueba.test", secret: "JBSWY3DPEHPK3PXP", otpauth }` y
  `completeSetup` que resuelve `{ backupCodes: [8 códigos] }` · Cuando se llaman `cargarAlta("tok_alta")` y
  `completarAlta("tok_alta", { nombre: " Olga Prueba ", password: "clave-prueba-1", codigo: "123456" })` · Entonces el primero
  trae esos `datos`; `completeSetup` recibe `("tok_alta", { name: "Olga Prueba", password: "clave-prueba-1", code: "123456" })`
  y el resultado trae los 8 códigos; con `setupInfo` que rechaza `ApiError(410, "Este enlace venció o ya se usó. Pide un enlace nuevo.")`,
  `cargarAlta` da `{ ok: false, error: <ese texto> }` sin `destino`; y `cargarAlta("")` da ese mismo error sin llamar a `setupInfo`
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C13 · alta del operador» (S3)
- **C14** · Dado `me` que resuelve `{ nombre: "Olga Prueba", email: "olga@prueba.test" }` y `pack` que resuelve
  `{ branding: { productName: "Producto Prueba" } }` · Cuando se llaman `cargarOperador()` y `cargarProducto()`, y luego con
  `me` y `summary` que rechazan `ApiError(401, "Tu sesión terminó. Vuelve a entrar.")` se llaman `cargarOperador()`,
  `cargarResumen()` y `accionEmpresa("org_1", "suspender", { motivo: "Prueba" })` con `orgAction` que rechaza igual · Entonces
  los dos primeros dan `{ ok: true, datos: { nombre: "Olga Prueba", email: "olga@prueba.test" } }` y
  `{ ok: true, datos: "Producto Prueba" }`; los tres siguientes dan
  `{ ok: false, error: "Tu sesión terminó. Vuelve a entrar.", destino: "/plataforma/entrar" }`; y con
  `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")` dan ese error sin `destino`
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P1 y RF-35 · P2
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C14 · operador de la sesión y sin sesión vuelve a entrar»
- **C15** · Dado `orgAction` y `org` que resuelven · Cuando se llama `accionEmpresa("org_1", <acción>, <datos>)` con cada fila ·
  Entonces `orgAction` recibe el id, la ruta y el cuerpo de la fila (el motivo sin espacios a los lados), `org("org_1")` se
  llama otra vez después y el resultado trae `aviso` y `datos` = el detalle releído:

  | `<acción>` | `<datos>` | ruta y cuerpo | `aviso` |
  |---|---|---|---|
  | `suspender` | `{ motivo: "  Pidió la baja  " }` | `suspend`, `{ motivo: "Pidió la baja" }` | «Cuenta suspendida.» |
  | `reactivar` | `{ motivo: "Pagó" }` | `reactivate`, `{ motivo: "Pagó" }` | «Cuenta reactivada.» |
  | `cambiar_plan` | `{ planId: "basico", motivo: "Ajuste" }` | `change-plan`, igual | «Plan cambiado.» |
  | `extender_prueba` | `{ dias: "7", motivo: "Demo" }` | `extend-trial`, `{ dias: 7, motivo: "Demo" }` | «Prueba extendida.» |
  | `pago_manual` | `{ monto: "49000", fecha: "2026-12-01", medio: "transferencia", periodo: "2026-12", motivo: "Recibido" }` | `payments`, igual | «Pago registrado.» |
  | `sincronizar` | `{ motivo: "Revisar" }` | `sync`, `{ motivo: "Revisar" }` | «Sincronización terminada.» |

  y con `orgAction` que rechaza `ApiError(409, "La cuenta ya está suspendida")` el resultado es
  `{ ok: false, error: "La cuenta ya está suspendida" }` y `org` no se vuelve a llamar
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C15 · acciones sobre una empresa con motivo»
  (avisos: `demos.tsx:169-174`; S5)
- **C16** · Dado `impersonate` y `logout` que resuelven · Cuando se llaman `entrarComoSoporte("org_1", " Revisión ")` y
  `salir()` · Entonces `impersonate` recibe `("org_1", "Revisión")` y el resultado es
  `{ ok: true, aviso: "Modo soporte activo por 30 minutos.", destino: "/inicio-prueba" }`; `salir()` da
  `{ ok: true, destino: "/plataforma/entrar" }`; y con `logout` que rechaza
  `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")`, `salir()` da ese error sin `destino`
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P3
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C16 · entrar como soporte va al inicio del nicho y salir»
- **C17** · Dado `createPlan`, `updatePlan` y `plans` que resuelven · Cuando se llama `guardarPlan({ nombre: "Plan Pyme Ñandú", descripcion: "",
  precioMensual: "", trabajosMes: "40", miembros: "5", visible: true, orden: "4" })` y luego `guardarPlan` con `id: "basico"` y
  `visible: false` · Entonces `createPlan` recibe `{ id: "plan_pyme_nandu", nombre: "Plan Pyme Ñandú", descripcion: "",
  precioMensual: "", limites: { trabajosMes: 40, miembros: 5 }, visible: true, orden: 4 }`; `updatePlan` recibe `"basico"` y los
  campos sin `id`; `plans` se vuelve a leer y el aviso es «Plan guardado.»; con `createPlan` que rechaza
  `ApiError(409, "Ya existe un plan con ese id")`, el resultado es ese error
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C17 · crear y editar un plan» (S7)
- **C18** · Dado el SDK simulado, con `inviteOperator` que resuelve `{ ok: true, email: "nuevo@prueba.test", enlace: "http://localhost/plataforma/alta?t=tok_invita" }`
  · Cuando se llaman `registrarFactura("cob_1", "100", <file>, { estado: "pagado" })`, `anularCobro("cob_1", " Duplicado ", {})`,
  `reintentarAviso({ id: "avi_1", empresa: "Empresa Prueba" })`, `invitarOperador(" nuevo@prueba.test ")` y
  `desactivarOperador("opr_2")` · Entonces `uploadInvoice` recibe `("cob_1", "100", <file>)` y luego `payments` con
  `{ estado: "pagado" }` y el aviso es «Factura registrada.»; `voidPayment` recibe `("cob_1", "Duplicado")` y el aviso es
  «Cobro anulado.»; `retryNotification` recibe `"avi_1"` y el aviso es «Reintento en cola para Empresa Prueba.»;
  `inviteOperator` recibe `"nuevo@prueba.test"`, `operators` se vuelve a leer, el aviso es «Invitación enviada.» y `datos.enlace`
  es ese enlace (con `inviteOperator` que resuelve sin `enlace`, el resultado no trae `datos.enlace`); y con `deactivateOperator`
  que rechaza `ApiError(400, "No puedes quitarte a ti mismo")` el resultado es ese error literal
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P4
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C18 · cobros, avisos y operadores»

**QR del alta** (`capa_estructura_sass/src/plataforma/codigo-qr.test.tsx`, jsdom):
- **C19** · Dado `fetch` reemplazado por un `vi.fn()` · Cuando se dibujan `<CodigoQr valor={otpauth} />` y
  `<CodigoQr valor="otpauth://totp/Otro" />` · Entonces cada uno deja en el DOM un `<svg>` con al menos un `<path>` o `<rect>`
  dentro, los dos `innerHTML` son distintos y `fetch` no se llamó (el SVG se genera en el navegador, sin red)
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P2
  · **Verifica:** `capa_estructura_sass/src/plataforma/codigo-qr.test.tsx` › «C19 · el QR se dibuja sin red»
- **C20** · Dado `LIBRERIA_QR` exportado por `codigo-qr.tsx` · Cuando la prueba lee `capa_estructura_sass/package.json`, el
  texto de `codigo-qr.tsx` y el `package.json` de la dependencia instalada (`capa_estructura_sass/node_modules/<LIBRERIA_QR>/package.json`)
  · Entonces `dependencies[LIBRERIA_QR]` existe y cumple `^\d+\.\d+\.\d+$` (versión exacta, sin `^` ni `~`); `codigo-qr.tsx`
  importa desde `"<LIBRERIA_QR>"`; la `license` de la dependencia es `"MIT"` o `"ISC"`; y su `dependencies` falta o es `{}`
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P2
  · **Verifica:** `capa_estructura_sass/src/plataforma/codigo-qr.test.tsx` › «C20 · una dependencia de QR MIT o ISC, sin dependencias y con versión exacta»

**Entrar y alta** (`capa_estructura_sass/src/plataforma/acceso-operador.test.tsx`, jsdom):
- **C21** · Dado `<EntrarOperador productName="Producto Prueba" onEntrar={fn} onVerificar={g} />` con `onEntrar` en vuelo ·
  Cuando se escriben `olga@prueba.test` en «Correo» y `clave-prueba-1` en «Contraseña» y se pulsa «Continuar» · Entonces antes
  de escribir se leen «Entrar a la plataforma», «Usa tu correo de operador.» y «Acceso exclusivo para el equipo que opera
  Producto Prueba.»; `onEntrar` recibe `{ email: "olga@prueba.test", password: "clave-prueba-1" }`; en vuelo el botón dice
  «Verificando…» con `disabled` y `aria-busy="true"`; y si la promesa rechaza `new Error("El correo o la contraseña no
  coinciden")`, un `role="alert"` trae ese texto y el botón vuelve a decir «Continuar» habilitado
  · **Verifica:** `capa_estructura_sass/src/plataforma/acceso-operador.test.tsx` › «C21 · entrar, paso 1»
- **C22** · Dado el mismo componente con `onEntrar` que resuelve · Cuando se completa el paso 1, luego se pulsa «Usar un código de
  respaldo» y luego «Usar el código de tu app de autenticación», y se escribe `123456` y se pulsa «Entrar» · Entonces en el
  paso 2 se leen «Código de tu app de autenticación» y «Abre tu app de autenticación y escribe el código de 6 dígitos para
  olga@prueba.test.», hay un `input` con `inputmode="numeric"`, `autocomplete="one-time-code"` y `maxlength="6"` y se lee
  «Volver al correo y contraseña»; en modo respaldo se leen «Código de respaldo» y «Escribe uno de los códigos de respaldo que
  guardaste al crear tu cuenta. Cada código sirve una vez.»; `onVerificar` recibe `{ codigo: "123456", tipo: "app" }`; y el
  documento no contiene ningún atributo ni clase con `input-otp`
  · **Verifica:** `capa_estructura_sass/src/plataforma/acceso-operador.test.tsx` › «C22 · entrar, paso 2 con app o respaldo»
- **C23** · Dado `<AltaOperador productName="Producto Prueba" email="olga@prueba.test" claveSecreta="JBSWY3DPEHPK3PXP" otpauth={otpauth} onConfirmar={fn} />`
  con `onConfirmar` en vuelo · Cuando se escriben «Olga Prueba» en «Nombre», `clave12` en «Contraseña», después
  `clave-prueba-1`, `123456` en «Primer código de tu app» y se pulsa «Confirmar y crear cuenta» · Entonces al inicio se leen
  «Crea tu cuenta de operador», «olga@prueba.test», «Configura tu app de autenticación», un elemento `role="img"` con
  `aria-label="Código QR para configurar tu app de autenticación"` que contiene un `<svg>`, «Clave» con «JBSW Y3DP EHPK 3PXP» y
  un botón «Copiar» al lado, y el botón «Confirmar y crear cuenta» con `disabled`; con `clave12` se lee «Faltan 1 caracteres.
  Usa al menos 8.»; con los tres campos válidos el botón se habilita; `onConfirmar` recibe
  `{ nombre: "Olga Prueba", password: "clave-prueba-1", codigo: "123456" }`; en vuelo el botón dice «Confirmando…» con
  `aria-busy="true"`; y si rechaza `new Error("El código no es válido. Revisa tu app de autenticación y vuelve a intentar.")`, un
  `role="alert"` trae ese texto literal
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P2 (QR y clave a mano al lado)
  · **Verifica:** `capa_estructura_sass/src/plataforma/acceso-operador.test.tsx` › «C23 · alta, formulario» (8 caracteres: S4)
- **C24** · Dado `AltaOperador` con `codigosRespaldo` = los 8 códigos comunes y `navigator.clipboard.writeText` simulado, y el
  `ContenedorPlataforma` con `pantalla` `{ tipo: "alta" }` y `useSearchParams` sin `t` · Cuando se pulsa «Copiar» en el
  primero y se dibuja el segundo · Entonces el primero muestra «Tus códigos de respaldo», «Guárdalos en un lugar seguro: cada
  uno sirve una vez.», una lista `ol` con `aria-label="Códigos de respaldo"` y 8 `li`, «Descargar .txt» y un enlace «Ya los
  guardé, ir a la plataforma» con `href="/plataforma/entrar"`, `writeText` recibe los 8 códigos unidos por `\n` y el botón
  pasa a decir «Copiado»; el segundo muestra «Este enlace venció o ya se usó. Pide un enlace nuevo.» en un `role="alert"`, no
  contiene «Confirmar y crear cuenta» ni un `form`, y no llamó a `api.plataforma.setupInfo` ni a `api.plataforma.me`
  · **Verifica:** `capa_estructura_sass/src/plataforma/acceso-operador.test.tsx` › «C24 · alta, códigos de respaldo y enlace vencido» (S3)

**Marco, sesión y resumen** (`capa_estructura_sass/src/plataforma/consola.test.tsx`, jsdom, `ContenedorPlataforma` con
`hrefInicio="/inicio-prueba"` y `api` de `@capabase/core/client` simulado con `vi.mock`):
- **C25** · Dado `me` que resuelve `{ nombre: "Olga Prueba", email: "olga@prueba.test" }`, `pack` con `productName` «Producto
  Prueba», `payments` que resuelve `[]` y `logout` en vuelo · Cuando se dibuja con `pantalla` `{ tipo: "cobros" }` y se pulsa
  «Salir» · Entonces se ven 7 enlaces en este orden: «Resumen» `href="/plataforma"`, «Empresas» `href="/plataforma/empresas"`,
  «Planes», «Cobros», «Avisos», «Bitácora» y «Operadores» con sus `href` de C8, y solo «Cobros» lleva `aria-current="page"`; se
  leen «Producto Prueba», «Olga Prueba», «olga@prueba.test» e «Ir al contenido», y hay un botón con `aria-label="Abrir menú"`;
  en vuelo «Salir» dice «Saliendo…» con `disabled`; y al resolver `logout`, el router recibe `"/plataforma/entrar"`
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P1
  · **Verifica:** `capa_estructura_sass/src/plataforma/consola.test.tsx` › «C25 · marco con el operador de la sesión»
- **C26** · Dado `me` que rechaza `ApiError(401, "Tu sesión terminó. Vuelve a entrar.")` · Cuando se dibuja con `pantalla`
  `{ tipo: "resumen" }`, luego `{ tipo: "empresa", id: "org_1" }`, y aparte con `{ tipo: "entrar" }` · Entonces en los dos
  primeros el router recibe `"/plataforma/entrar"` y `summary` y `org` no se llaman; con `entrar`, `me` no se llama, el router no
  recibe nada y se lee «Entrar a la plataforma»; y con `me` que resuelve y `summary` que después rechaza ese mismo 401, el
  router también recibe `"/plataforma/entrar"`
  · **Respuesta:** `issue.md` §Respuestas RF-35 · P2
  · **Verifica:** `capa_estructura_sass/src/plataforma/consola.test.tsx` › «C26 · sin sesión de operador va a entrar»
- **C27** · Dado `me` que resuelve y `summary` que resuelve `{ porEstado: { prueba: 3, activa: 12, pago_pendiente: 1, suspendida: 2 },
  altas30: 4, ingresoMensual: "1234567890123456789", cobrosMes: "98000" }` · Cuando se dibuja con `pantalla` `{ tipo: "resumen" }`,
  y aparte con `summary` en vuelo y con `summary` que rechaza `ApiError(500, "Algo no salió bien. Inténtalo de nuevo.")` y se
  pulsa «Reintentar» · Entonces se leen «Resumen», «Empresas activas» con «12» y «2 suspendidas», «En prueba» con «3», «Con pago
  pendiente» con «1», «Ingreso mensual recurrente» con «$1.234.567.890.123.456.789», «Altas de los últimos 30 días» con «4» y
  «Cobros del mes» con «$98.000», y no aparecen «Pruebas que terminan esta semana» ni «Pagos pendientes»; en vuelo, «Cargando
  resumen…»; con error, ese texto y un botón «Reintentar» que vuelve a llamar a `summary`
  · **Verifica:** `capa_estructura_sass/src/plataforma/consola.test.tsx` › «C27 · resumen con montos como texto» (RN-05: 19
  cifras sin redondeo)

**Empresas** (`capa_estructura_sass/src/plataforma/empresas.test.tsx`, jsdom; si Radix pide en jsdom `hasPointerCapture`,
`scrollIntoView` o `ResizeObserver`, la prueba los define, sin dependencias nuevas):
- **C28** · Dado el contenedor con `me` que resuelve, `pantalla` `{ tipo: "empresas" }`, `plans` que resuelve Profesional y
  Básico, y `orgs` que resuelve 2 empresas (`org_1` «Empresa Prueba», plan «Profesional», `activa`, 12 de 150 trabajos, 4
  miembros, sin `ultimoIngreso`; `org_2` «Otra Prueba», `suspendida`), luego 12 empresas, luego `[]` · Cuando se dibuja y, con
  las 2, se escribe `prueba` en «Buscar» y se pulsa Enter · Entonces con las 2 se ven los encabezados «Nombre», «Plan»,
  «Estado», «Uso del mes», «Miembros», «Último ingreso» y «Alta», un enlace «Empresa Prueba» con
  `href="/plataforma/empresas/org_1"`, «Activa», «Suspendida», «12/150» y «Sin registro», y tras Enter `orgs` se llama con
  `q: "prueba"`; con 12 hay 10 enlaces distintos a `/plataforma/empresas/` y un `nav` con `aria-label="Paginación"`; con `[]` sin
  filtros, «Todavía no hay empresas» y «Cuando una empresa cree su cuenta aparecerá aquí.»; con `[]` tras buscar, «Ninguna
  empresa coincide con los filtros», «Prueba con otro nombre o quita algún filtro.» y «Quitar filtros»; y las etiquetas
  «Buscar», «Estado» y «Plan» están en todos los casos
  · **Verifica:** `capa_estructura_sass/src/plataforma/empresas.test.tsx` › «C28 · lista de empresas con búsqueda en el servidor» (S6)
- **C29** · Dado `DetalleEmpresa` con `org_1` en `activa`, plan Profesional, uso 12 trabajos y 4 miembros, dos personas en
  `miembros`, perfil de facturación con razón social «Empresa Prueba SpA», y otro con `estado: "suspendida"`,
  `suspendidaPor: "impago"`, `motivoMora: "Tarjeta rechazada"` y `perfilFacturacion: null` · Cuando se dibuja la pestaña
  Resumen · Entonces el primero muestra el título «Empresa Prueba», «Activa», «Plan Profesional», el enlace «Empresas» con
  `href="/plataforma/empresas"`, el botón «Acciones», las pestañas «Resumen», «Miembros (2)», «Cobros», «Avisos enviados» y
  «Bitácora», «Suscripción» con «Profesional · $49.000 al mes», «Renovación» con «Automática», «Trabajos este mes» con
  «12/150», «Miembros» con «4/10» y «Datos de facturación» con «Empresa Prueba SpA»; el segundo muestra «Suspendida», «Motivo de
  suspensión» con «Impago», «Último error de pago: Tarjeta rechazada» y «La empresa todavía no ingresa sus datos de facturación.»
  · **Verifica:** `capa_estructura_sass/src/plataforma/empresas.test.tsx` › «C29 · detalle de empresa, resumen»
  (`detalle-empresa.tsx:179-299` del v0)
- **C30** · Dado `DetalleEmpresa` con un miembro «Ana Prueba» `admin` sin `ultimoIngreso`, un cobro `pagado` de `"49000"` sin
  factura, un aviso `fallido` de canal `correo` y la bitácora vacía, y otro con esas listas vacías · Cuando se pulsa cada
  pestaña · Entonces se leen «Ana Prueba», «Administrador» y «Nunca ha entrado»; «$49.000», «Pagado» y «Sin factura»; «Correo» y
  «Fallido»; y «Sin registros» con «Ningún operador ha hecho cambios en esta empresa.»; y con listas vacías, «Sin miembros»,
  «Sin cobros» y «Sin avisos enviados»
  · **Verifica:** `capa_estructura_sass/src/plataforma/empresas.test.tsx` › «C30 · detalle de empresa, pestañas»
- **C31** · Dado `DetalleEmpresa` de la primera empresa de C29 con `onSuspender` en vuelo · Cuando se pulsa «Acciones», luego
  «Suspender», se escriben tres espacios en «Motivo», después «Pidió la baja», y se pulsa «Suspender» del diálogo · Entonces el
  diálogo «Suspender Empresa Prueba» trae «Motivo», «Cancelar» y «Suspender»; con motivo vacío o solo espacios «Suspender» tiene
  `disabled`; con motivo, no; `onSuspender` recibe `{ motivo: "Pidió la baja" }`; en vuelo el botón dice «Suspendiendo…» con
  `disabled` y `aria-busy="true"` y «Cancelar» también tiene `disabled`; si la promesa rechaza `new Error("La cuenta ya está
  suspendida")`, un `role="alert"` del diálogo trae ese texto y el botón vuelve a decir «Suspender»; si resuelve, el diálogo se cierra
  · **Verifica:** `capa_estructura_sass/src/plataforma/empresas.test.tsx` › «C31 · diálogo de acción con motivo obligatorio»
  (RN-04, Regla D)
- **C32** · Dado `DetalleEmpresa` de la primera empresa de C29 (y en `prueba` para «Extender prueba», y en `suspendida` para
  «Reactivar») con cada prop `on…` en vuelo · Cuando se abre cada acción desde «Acciones», se escribe un motivo y se envía ·
  Entonces «Suspender Empresa Prueba» trae «Los miembros no podrán crear trabajos hasta que reactives la cuenta. Sus datos se
  conservan.» y no contiene «descargar»; «Reactivar Empresa Prueba» trae «Los miembros vuelven a tener acceso de inmediato con el
  plan actual.»; «Cambiar plan» trae «Nuevo plan»; «Extender prueba» trae «Días» y «Entre 1 y 60 días.»; «Registrar pago manual»
  trae «Monto en CLP», «Fecha del pago», «Medio» y «Período que paga»; «Sincronizar con el procesador de pagos» trae el botón
  «Sincronizar»; «Entrar como soporte» trae «Entrarás en modo solo lectura por 30 minutos. La empresa verá este ingreso y su
  motivo en su bitácora.»; las siete traen el campo «Motivo»; y en vuelo los botones dicen «Suspendiendo…», «Reactivando…»,
  «Cambiando…», «Extendiendo…», «Registrando…», «Sincronizando…» y «Entrando…»
  · **Verifica:** `capa_estructura_sass/src/plataforma/empresas.test.tsx` › «C32 · formularios de las acciones»
  (`detalle-empresa.tsx:331-450` del v0; RN-02; S5)
- **C33** · Dado el contenedor con `me` y `org` que resuelven, `pantalla` `{ tipo: "empresa", id: "org_1" }`,
  `hrefInicio="/inicio-prueba"` e `impersonate` que resuelve · Cuando se abre «Entrar como soporte», se escribe «Revisión» en
  «Motivo» y se pulsa «Entrar» · Entonces `impersonate` recibe `("org_1", "Revisión")`, `toast.success` recibe «Modo soporte
  activo por 30 minutos.» y el router recibe `"/inicio-prueba"`
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P3
  · **Verifica:** `capa_estructura_sass/src/plataforma/empresas.test.tsx` › «C33 · entrar como soporte lleva al inicio del nicho»

**Planes, cobros, avisos, bitácora y operadores** (`capa_estructura_sass/src/plataforma/catalogo.test.tsx`, jsdom):
- **C34** · Dado `ListaPlanes` con Profesional (visible) y Básico (`visible: false`, precio `""`) y `onGuardar` en vuelo · Cuando
  se dibuja, se pulsa «Nuevo plan» y, aparte, el botón con `aria-label="Editar Básico"` y luego «Guardar cambios» · Entonces la
  lista trae «Planes», «Precios y límites que ven las empresas al elegir su suscripción.», «Un plan con empresas suscritas no se
  borra: se oculta.», «$49.000», «A convenir», «Visible» y «Oculto», y no contiene «Borrar» ni «Eliminar»; el formulario nuevo
  trae «Nombre», «Descripción», «Precio mensual en CLP», «Trabajos por mes», «Personas», «Orden» y el botón «Crear plan» con
  `disabled`; el de Básico trae «Editar Básico» y «Los cambios de precio rigen desde el próximo cobro de cada empresa.», y al
  guardar `onGuardar` recibe un objeto con `id: "basico"` y en vuelo el botón dice «Guardando…» con `disabled`
  · **Verifica:** `capa_estructura_sass/src/plataforma/catalogo.test.tsx` › «C34 · planes»
- **C35** · Dado `ListaCobros` con `cob_1` (`pagado`, `proveedor: "mercadopago"`, sin factura, empresa «Empresa Prueba»), `cob_2`
  (`pagado`, `manual`, `factura { folio: "100" }`) y `cob_3` (`anulado`, `manual`), y `onRegistrarFactura` en vuelo · Cuando se
  dibuja y se pulsa «Registrar factura» · Entonces trae «Cobros», las etiquetas «Estado» y «Período», «Registrar factura» solo en
  la fila de `cob_1`, «Anular» solo en la de `cob_2`, «100», «Manual» y «Anulado»; el diálogo de factura trae «Folio» y «Factura
  en PDF», y en vuelo el botón dice «Subiendo…» con `disabled`
  · **Verifica:** `capa_estructura_sass/src/plataforma/catalogo.test.tsx` › «C35 · cobros» (factura en cualquier cobro pagado:
  §6 «Choques» (b))
- **C36** · Dado `ListaEnviosAvisos` con un aviso `fallido` y uno `enviado` y `onReintentarEnvio` en vuelo, y `BitacoraPlataforma`
  con las filas de C10 · Cuando se dibujan, se pulsa «Reintentar» y se escribe `duplicado` en «Buscar» de la bitácora ·
  Entonces avisos trae «Avisos», «Envíos de avisos a las empresas. Hay 1 envío fallido.» y un solo botón «Reintentar», que en
  vuelo dice «Reintentando…» con `disabled`; la bitácora trae «Bitácora», «Olga Prueba · suspend» y «Motivo: Pidió la baja» y,
  tras buscar, solo la fila de «anular-cobro»
  · **Verifica:** `capa_estructura_sass/src/plataforma/catalogo.test.tsx` › «C36 · avisos y bitácora»
- **C37** · Dado el contenedor con `pantalla` `{ tipo: "operadores" }`, `me` que resuelve `{ nombre: "Olga Prueba", email: "olga@prueba.test" }`,
  `operators` con Olga (`opr_1`) y Pedro (`opr_2`) activos, `inviteOperator` que resuelve
  `{ ok: true, email: "nuevo@prueba.test", enlace: "http://localhost/plataforma/alta?t=tok_invita" }` y
  `navigator.clipboard.writeText` simulado · Cuando se dibuja, se pulsa «Invitar operador», se escribe `nuevo@prueba.test` en
  «Correo», se pulsa «Enviar invitación» y después «Copiar enlace» · Entonces la fila de Olga trae «(tú)» y ningún botón
  «Desactivar», la de Pedro trae un botón con `aria-label="Desactivar a Pedro Prueba"` y no trae «(tú)»; el diálogo trae «Le
  enviaremos un enlace para crear su cuenta. El enlace vence en 24 horas.»; `inviteOperator` recibe `"nuevo@prueba.test"`,
  `toast.success` recibe «Invitación enviada.», la pantalla muestra el texto `http://localhost/plataforma/alta?t=tok_invita` y
  un botón «Copiar enlace», y al pulsarlo `writeText` recibe ese enlace; y con `inviteOperator` que resuelve sin `enlace`, ni
  el enlace ni «Copiar enlace» aparecen
  · **Respuesta:** `issue.md` §Respuestas RF-41 · P1 («(tú)») y P4 (enlace)
  · **Verifica:** `capa_estructura_sass/src/plataforma/catalogo.test.tsx` › «C37 · operadores con «(tú)» y enlace de invitación»
  (24 horas: §6 «Choques» (c))
- **C38** · Dado `ListaCobros`, `ListaEnviosAvisos`, `ListaOperadores` y `BitacoraPlataforma` sin filas, y luego cada una de
  ellas más `ListaPlanes` y `ListaEmpresas` con `error="Algo no salió bien. Inténtalo de nuevo."` y `onReintentar` = `vi.fn()` ·
  Cuando se dibujan y se pulsa «Reintentar» · Entonces las cuatro vacías muestran «Todavía no hay cobros», «Todavía no se han
  enviado avisos», «No hay operadores» y «La bitácora está vacía»; y con error, cada una de las seis muestra ese texto y un botón
  «Reintentar» que llama a `onReintentar` una vez
  · **Verifica:** `capa_estructura_sass/src/plataforma/catalogo.test.tsx` › «C38 · listas vacías y con error»

**Reglas del paquete y comandos** (no son vitest: miden archivos y el gate):
- **C39** · Dado el bloque construido · Cuando se corren
  `grep -rnE "localStorage|sessionStorage|setTimeout|setInterval|input-otp|lib/mock|simularAccion|pasoInicial|dialogoInicial|accionInicial|<img|https://" --include='*.ts' --include='*.tsx' --exclude='*.test.*' capa_estructura_sass/src/plataforma capa_estructura_sass/src/rutas/plataforma.tsx`,
  `grep -rnE "(^|[^-])w-\[[0-9]{3,}px\]|min-w-\[[0-9]{3,}px\]" capa_estructura_sass/src/plataforma` y
  `ls -d capa_estructura_sass/src/componentes/comun` · Entonces los dos `grep` no imprimen nada y `ls` responde que no existe
  (el `challenge` y el token no se guardan en el navegador, sin temporizadores ni nada simulado del v0, el QR no es una imagen
  remota, ningún ancho fijo desborda a 375 px y no hay otra carpeta común)
  · **Respuesta:** `issue.md` §Respuestas INT-1 · P3 (una sola carpeta común)
  · **Verifica:** los tres comandos y su salida (RF-34 «nunca se copia lo simulado» y «móvil a 375 px»)
- **C40** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/core test`,
  `pnpm --filter @capabase/core typecheck`, `pnpm --filter @capabase/estructura test`,
  `pnpm --filter @capabase/estructura typecheck`, `pnpm --filter capausuario_nicho_generico build` y
  `pnpm --filter capausuario_nicho_juridico build` · Entonces los seis terminan con código 0 (incluidas la prueba del jurídico
  del núcleo, skill `reglas-proyecto` «revisor-codigo», las guardas del paquete de RF-34 sobre los archivos nuevos y la
  comprobación de `handler.ts:426-433` de que `RUTAS` y las acciones calzan)
  · **Verifica:** los seis comandos

## 6. Riesgos y supuestos
- **Riesgo de datos:** la consola no escribe en la base por sí misma: llama a rutas del núcleo que sí escriben y no se deshacen:
  suspender, reactivar, cambiar plan, extender prueba, registrar un pago (que se aplica como `pago_confirmado`), sincronizar con el
  proveedor de cobro (con Mercado Pago llama a su API), anular un cobro, subir una factura, crear o editar un plan, desactivar un
  operador, invitar (envía un correo) y entrar como soporte (crea una sesión, deja registro en dos bitácoras y avisa a los
  admins). Por eso cada una pasa por un diálogo con confirmación (ADR-010) y motivo cuando la Spec lo exige (RN-04), y todas las
  pruebas simulan el SDK o `fetch`: nunca una llamada real ni a Mercado Pago. La ruta nueva `GET plataforma/me` solo lee.
- **Riesgo de seguridad:** `GET plataforma/me` pasa por la lista de IP y la sesión del operador como las demás rutas
  `plataforma/` (`handler.ts:449-457`) y devuelve solo nombre y correo, nunca `passwordHash`, el TOTP ni los códigos (C1). El
  revisor de seguridad mira sesión y roles en esta ruta nueva del handler (skill `reglas-proyecto`). El `challenge` vive en
  memoria del componente y nunca en `localStorage`/`sessionStorage` (C39); la clave TOTP y el QR se muestran solo en el alta, no
  se escriben en `console` ni se envían a Sentry. El SVG del QR se genera en el navegador a partir del `otpauth` (C19). El
  enlace de invitación solo existe con el proveedor de correo `consola` (desarrollo, `operadores.ts:310`): con proveedor real el
  núcleo no lo devuelve y la consola no lo muestra (C18, C37). Nada de `.data/`, `.env*` ni `idea_base/`.
- **Nivel esperado del bloque: alto** por `capabase_core/src/api/**` (`riesgo.reglas_proyecto` de `factory.config.json`; skill
  `reglas-proyecto` «revisor-riesgo»), `capa_estructura_sass/package.json` (`**/package.json`) y `pnpm-lock.yaml` (la dependencia
  de QR). Sin ellos sería medio por tamaño (más de 400 líneas de código, `frenos.limite_lineas_riesgo`). Lo subiría aún más (o
  sería hallazgo de alcance) tocar `capabase_core/src/plataforma/**`, `auth/**`, `engine/**`, un `middleware.ts` o un
  `next.config.ts`, que esta spec excluye. La tanda completa sale alta por el bloque 1 y nunca entra sola.
- **Choques v0 contra la Spec o el núcleo (gana la fuente del proyecto):** (a) el v0 dice al suspender «no podrán crear trabajos
  ni descargar documentos», pero RN-02 deja descargar en una cuenta suspendida: se quita «ni descargar documentos» (C32); (b) el
  v0 ofrece «Registrar factura» solo en cobros manuales (`lista-cobros.tsx:84,150`), pero RF-22 deja al operador el folio y el PDF
  de todo cobro: se ofrece en todo cobro `pagado` sin factura y «Anular» sigue solo en los manuales (C35, `cobros.ts:98`); (c) el
  v0 dice «El enlace vence en 48 horas», el núcleo lo vence en 24 (`tokens.ts:57`): se usa 24 (C37); (d) el v0 pide contraseña
  de 12, el núcleo exige 8 (`operadores.ts:194`): se usa 8 (C23); (e) el v0 recibe el QR ya hecho del servidor (`qrSvg`,
  `alta-operador.tsx:18`) y el núcleo solo da `otpauth`: el QR se genera en el navegador (Respuesta RF-41 · P2).
- **S1** · Pruebas de pantalla en jsdom con `@testing-library/react` y `@testing-library/user-event`, declarando
  `// @vitest-environment jsdom` en la primera línea; las de funciones puras y el controlador, en node. Fuente: `issue.md`
  §Respuestas INT-1 · P2 y `01-spec-RF-34.md` S2. Reemplaza a la S1 anterior (sin DOM).
- **S2** · `formatoCLP` trabaja sobre el texto (sin `Number`, RN-05) y devuelve «A convenir» para `""`
  (`v0/plataforma/lib/formato.ts:5-11`); `src/lib/formato.ts` de RF-38/RF-39 ya lo trae así y se reutiliza (FA-125). Igual
  `useAccion`, `BotonAccion`, `MensajeError` y `Campo` de `src/comun/` (RF-36) y `EstadoVacio`/`EstadoError` de
  `src/comun/estados-lista.tsx`: se usan sin cambiar su API (`issue.md` §Respuestas INT-1 · P3). Si `useAccion` de `src/comun/`
  recibe un solo argumento y el v0 de plataforma lo usa variádico (`accion.tsx:12`), la consola se adapta (como RF-37 S6). Las
  fechas no se fijan en los criterios para no chocar con el formato que dejan RF-38/RF-39.
- **S3** · Sin `t` en la URL del alta, la consola muestra el mismo texto del 410 del núcleo (`tokens.ts:69`) sin llamar al SDK:
  un enlace sin token no se puede usar y el núcleo no tiene otro mensaje para ese caso.
- **S4** · El texto bajo la contraseña del alta es «Al menos 8 caracteres.» y, mientras falta, «Faltan {n} caracteres. Usa al
  menos 8.» (`alta-operador.tsx:146` con el 8 del núcleo).
- **S5** · «Extender prueba» acepta de 1 a 60 días como el v0 (`detalle-empresa.tsx:154,390`); el núcleo acepta cualquier entero
  de 1 o más (`acciones.ts:91`). El pago manual parte con el precio del plan (vacío si no tiene) y el medio se envía como
  `transferencia`, `deposito` u `otro` (`detalle-empresa.tsx:70,137-147`). El folio de la factura acepta solo dígitos como el v0
  (`lista-cobros.tsx:175`); el tope del PDF lo decide el núcleo (`cobros.ts:47-50`), no el «5 MB» del v0. Los avisos de éxito
  salen de `demos.tsx:169-175` y `lista-envios-avisos.tsx:36`, salvo «Sincronización terminada.»: el v0 dice «…, sin
  diferencias.» y el núcleo no devuelve si las hubo (`acciones.ts:104-110`).
- **S6** · Empresas, Cobros y Avisos piden sus filtros al servidor (el núcleo filtra por `q`, `estado`, `plan` y `periodo`,
  `handler.ts:385-414`), no sobre la lista ya leída como el v0 (`lista-empresas.tsx:53-61`); la búsqueda por texto se envía al
  pulsar Enter y cada filtro de selección al cambiarlo, para no pedir una lectura por tecla sin temporizadores (C39). El filtro
  «Plan» usa los `id` de `GET plataforma/plans` con su nombre como etiqueta, porque el núcleo filtra por `planId` (`consola.ts:81`).
- **S7** · El `id` de un plan nuevo sale de `idDePlan(nombre)` (C11) para cumplir `^[a-z0-9_]+$` (`planes.ts:63`); un id repetido
  lo rechaza el núcleo con 409 (C17).
- **S8** · «Entrar como soporte» deja la cookie de usuario de la app (`handler.ts:418-421`) y el router lleva al `hrefInicio` del
  nicho (`"/dashboard"` · `"/inicio"`, `01-spec-RF-35.md` C5), que muestra la franja de soporte de RF-40. Fuente: `issue.md`
  §Respuestas RF-41 · P3.
- **S9** · «(tú)» y la fila sin «Desactivar» se deciden comparando el correo de `GET plataforma/me` con el de cada operador, sin
  distinguir mayúsculas: la ruta devuelve nombre y correo, no el `id` (`issue.md` §Respuestas RF-41 · P1), y el correo de un
  operador activo es único (`operadores.ts:306`). Si aun así se pide desactivarse, el 400 del núcleo se muestra (C18).
- **S10** · El SDK emite `capabase:unauthorized` en un 401 (`client.ts:59-61`), pero `/plataforma` va fuera del grupo `(app)` y de
  su `SessionProvider`, así que nada más reacciona; la consola monta su propio `Toaster` de `src/ui/sonner` para los avisos. El
  token del alta se lee con `useSearchParams` porque la página del nicho no pasa `searchParams` (`01-spec-RF-35.md` C5); si el
  build de Next pide un límite de `Suspense` alrededor, el módulo de ruta lo pone (C40).
- **Aviso a la integración (INT-1):** navegación `/plataforma/entrar` → `/plataforma` → detalle → «Entrar como soporte» →
  `hrefInicio` del nicho con la franja de RF-40 (antes `/avisos`). `crearControlador` recibe ahora `{ hrefInicio }` como segundo
  argumento. La consola usa `src/comun/` y no crea `src/componentes/comun/`.

## 7. Preguntas abiertas
Ninguna. Las cuatro de la versión anterior las contestó smorales-ia (`issue.md` §Respuestas RF-41 · P1, P2, P3 y P4) y están
aplicadas en C1, C2, C5, C14, C16, C18–C20, C23, C25, C33 y C37.

## 8. Fuera de la Spec
- Las listas «Pruebas que terminan esta semana» y «Pagos pendientes» del resumen del v0: `GET plataforma/summary` no las entrega
  (Spec RF-15) y agregarlas es cambiar el núcleo más allá de una lectura chica.
- Etiquetas legibles de los eventos de aviso (`etiquetasEvento` del v0): la consola muestra el id del evento.
- Actualizar `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` con `api.plataforma` y `GET plataforma/me` (diseño
  §14, no la Spec).
- La Spec RF-14/RF-16 no lista `GET plataforma/me`: la Respuesta RF-41 · P1 la agrega; anotar la ruta en la fila RF-14 o RF-16
  de la Spec es un cambio del responsable (esta tarea no toca `docs/_md/`).
