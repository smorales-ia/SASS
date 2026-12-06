# Spec · tarea 27 · RF-41 · Consola del operador `/plataforma` (bloque 7 de la tanda C)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Bloque:** 7/9 «consola del operador»

## 1. Objetivo
El operador de la plataforma (no un usuario de una empresa) usa `/plataforma` en los dos nichos: entra en dos pasos,
se da de alta con su app de autenticación y sus códigos de respaldo, y ve resumen, empresas, detalle con acciones y
motivo, planes, cobros con factura, avisos, bitácora y operadores. Las rutas del núcleo ya existen (tanda A) y ninguna
pantalla ni método del SDK las usa: la consola sale de `v0/plataforma` adaptada al paquete `@capabase/estructura`.

## 2. Contexto (fuentes)
- **Spec §1.9 · RF-41** (entrar en dos pasos, alta con TOTP y códigos de respaldo, resumen, empresas, detalle con
  acciones y motivo, planes, cobros con factura, avisos, bitácora y operadores, «según `v0/plataforma`»). Sin ⚠ en el mapa.
- **Spec §1.9 · RF-34** (componentes por props y contenedores que usan el SDK; se adapta `v0/`, nunca lo simulado; móvil
  a 375 px; RN-06) y **RF-35** (`/plataforma/**` montada en los dos nichos): bloque 1 de esta tanda.
- **Rutas que consume** (Spec §1.5, medidas en `capabase_core/src/api/rutas.ts:110-138` y `handler.ts:353-421`):
  **RF-14** (alta `GET/POST plataforma/auth/setup/:token`, `POST plataforma/auth/login` → `{ challenge }`,
  `POST plataforma/auth/totp`, cookie propia y sesión de 8 h), **RF-15** (`summary`, `orgs` con `q`/`estado`/`plan`,
  `orgs/:id`), **RF-16** (6 acciones con `motivo`, planes, cobros con anular y factura, avisos con reintento, bitácora,
  operadores), **RF-17** (`orgs/:id/impersonate { motivo }`, sesión de soporte de 30 minutos como cookie de usuario).
- **RN-02** (una cuenta suspendida puede ver, descargar y exportar), **RN-04** (toda acción sobre una empresa exige
  motivo), **RN-05** (montos CLP en texto canónico, nunca `Number`), **RN-06** (textos sobrios, sin «!» ni nombres de
  modelos o proveedores de IA), **RN-07** (sin precio = «A convenir»), **RF-09** (410 «Este enlace venció o ya se usó.
  Pide un enlace nuevo.», `capabase_core/src/auth/tokens.ts:69`; el enlace de alta abre `/plataforma/alta?t=…`,
  `tokens.ts:65`), **RF-22** (el folio y el PDF de la factura los registra el operador).
- **ADR-034** (pantallas comunes en `@capabase/estructura`; la consola va dentro de cada SaaS), **ADR-045** (cero términos
  de rubro en el paquete), **ADR-010** (nada se aplica sin la acción de una persona).
- Fuente visual (RF-41 «según `v0/plataforma`»): `capa_estructura_sass/v0/plataforma/components/estructura/plataforma/*.tsx`
  (textos, orden, columnas y estados) y la composición de `capa_estructura_sass/v0/plataforma/app/demo/plataforma/_demo/demos.tsx`
  (rutas de cada sección, avisos de éxito, a dónde lleva cada paso). Diseño de referencia, no normativo:
  `capa_estructura_sass/01-diseno-construccion.md` §8.3 (tabla de pantallas y acciones), §13.2 (línea 511).
- **Specs hermanas medidas:** `.fabrica/tareas/27/01-spec-RF-35.md` (§3 SÍ: monta `/plataforma/**` como
  `app/plataforma/[[...ruta]]/page.tsx` que re-exporta `capa_estructura_sass/src/rutas/plataforma.tsx`; S2: los bloques 2–8
  llenan ese módulo sin tocar las páginas de los nichos; P2: deja a esta spec la redirección del operador sin sesión);
  `01-spec-RF-34.md` (S3: pruebas en el entorno node de vitest con `react-dom/server`, sin jsdom ni Testing Library; NO:
  `input-otp` «si la consola de RF-41 la necesita, lo dice su spec»); `01-spec-RF-39.md` §4 (crea
  `src/lib/formato.ts` y `src/componentes/comun/*` en el bloque 5, antes de este). Tanda A:
  `.fabrica/tareas/18/01-spec-RF-14.md:143-144` deja a la tanda C las pantallas y «el SVG del QR (el núcleo solo entrega
  `otpauth`)»; `01-spec-RF-16.md:165` deja «métodos del SDK»; `01-spec-RF-17.md:135,294` deja el botón «Entrar como
  soporte» y su «Entrando…». Grep `→ #27` en `.fabrica/tareas/`: solo hermanas de esta misma tanda, ninguna a RF-41.
- **Código medido (FA-48), 06-dic-2026:** `capabase_core/src/client.ts` no tiene ningún método `plataforma` (Grep
  `plataforma|operador`: sin resultados); `capa_estructura_sass/src/` no existe aún (lo crea el bloque 1). Los tipos
  `ResumenPlataforma`, `EmpresaResumen`, `DetalleEmpresa`, `AvisoConsola`, `Plan`, `Cobro`, `Suscripcion` y
  `PerfilFacturacion` ya existen en `capabase_core/src/types.ts:577-740`. No hay ruta que diga quién es el operador de la
  sesión (P1). `datosAlta` devuelve `{ email, secret, otpauth }`, sin SVG (`plataforma/operadores.ts:182-188`); la
  contraseña del alta pide 8 caracteres (`operadores.ts:194`); el enlace de alta vence en 24 horas (`tokens.ts:57`).
  `POST plataforma/plans` exige un `id` `^[a-z0-9_]+$` (`plataforma/planes.ts:63,73`). Ninguna dependencia de QR en
  `pnpm-lock.yaml`.

## 3. Alcance
**SÍ**
- SDK `@capabase/core/client`: un objeto `api.plataforma` con un método por ruta de RF-14…RF-17 que usa la consola
  (tabla de C1–C4), con `encodeURIComponent` en cada id y los filtros vacíos fuera del query.
- Resolución de `params.ruta` del módulo `src/rutas/plataforma.tsx`: entrar, alta, resumen, empresas, detalle de empresa,
  planes, cobros, avisos, bitácora y operadores; cualquier otra ruta responde «no encontrado» (`notFound()`).
- Entrar en dos pasos: correo y contraseña dan el `challenge`, que se guarda solo en memoria; luego el código de la app
  (6 dígitos, campo con `inputmode="numeric"`, sin `input-otp`) o uno de respaldo; al entrar va a `/plataforma`.
- Alta desde el enlace `/plataforma/alta?t=…`: nombre, contraseña (8 o más), código QR del `otpauth` dibujado en el
  navegador, la clave en grupos de 4 y el primer código; después, los 8 códigos de respaldo con copiar, descargar .txt y
  el enlace a `/plataforma/entrar`; con el enlace vencido, el mensaje del núcleo sin formulario.
- Marco de la consola con las 7 secciones, la marca del producto (`api.pack()`), «Salir» y el menú en móvil.
- Resumen con los indicadores de `GET plataforma/summary` (montos solo como texto).
- Empresas: tabla, búsqueda y filtros por estado y plan que se piden al servidor, vacío, sin resultados, 10 por página.
- Detalle de empresa: encabezado, menú de acciones según el estado, pestañas Resumen (suscripción, uso, datos de
  facturación), Miembros, Cobros, Avisos enviados y Bitácora.
- Las 6 acciones de RF-16 y «Entrar como soporte», cada una en un diálogo con motivo obligatorio, botón deshabilitado sin
  motivo, gerundio en vuelo, error del núcleo tal como llega, aviso de éxito y relectura del detalle.
- Planes: tabla, crear y editar (con `visible` para ocultar), sin borrar.
- Cobros: tabla con filtros por estado y período que se piden al servidor, registrar factura (folio y PDF) en un cobro
  pagado sin factura, anular con motivo un cobro manual.
- Avisos: tabla con filtro por estado y «Reintentar» en los fallidos.
- Bitácora de plataforma agrupada por día con búsqueda por texto.
- Operadores: tabla, invitar por correo y desactivar.
- Sesión vencida o ausente: toda lectura o acción con 401 lleva a `/plataforma/entrar` (sin tocar el middleware).
- Estados de carga, vacío y error con «Reintentar» en cada lista.
- Textos según RN-06, sin lo simulado del v0, sin temporizadores y sin guardar el `challenge` ni el token en el navegador.

**NO**
- Cambiar el `middleware.ts` de un nicho para `/plataforma/**`: la sesión del operador la valida la API
  (`handler.ts:454`) y esta spec redirige desde el contenedor (responde `01-spec-RF-35.md` P2). Tampoco se tocan las
  páginas `app/plataforma/[[...ruta]]/page.tsx` de los nichos (→ #27 RF-35 · Spec §1.9, bloque 1 de esta tanda).
- Las listas «Pruebas que terminan esta semana» y «Pagos pendientes» del resumen del v0
  (`resumen-plataforma.tsx:123-140`): `GET plataforma/summary` no las entrega (RF-15) (§8).
- La franja «Sesión de soporte de…» en la app (→ #27 RF-40 · Spec §1.9, bloque 6 de esta tanda).
- Cambios en `capabase_core/src/api/**`, `plataforma/**`, `auth/**`, `engine/**` o `avisos/**`: las rutas ya existen. Si
  una respuesta no sirve a la pantalla, se anota como pendiente.
- Una ruta «quién soy» del operador (P1), mostrar el enlace de invitación que devuelve el proveedor `consola` (P4) y las
  etiquetas legibles de los eventos de aviso (se muestra el id del evento, como el v0 sin `etiquetasEvento`).
- `transpilePackages`, `@source`, `matcher`, la configuración de pruebas del paquete y las primitivas de `src/ui/`
  (→ #27 RF-34 y RF-35 · Spec §1.9, bloque 1). La dependencia `input-otp` y su primitiva.
- `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` (los pide el diseño §14, no la Spec).
- `lib/mock.ts`, `app/demo/**`, `simularAccion`, `pasoInicial`/`dialogoInicial` «para la demostración» como comportamiento.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/client.ts` | modificar | `api.plataforma` con los métodos de C1–C4 |
| `capabase_core/test/client-plataforma.test.ts` | crear | C1–C5 (`fetch` simulado) |
| `capa_estructura_sass/package.json` | modificar | una dependencia de QR (S3); lo demás lo deja el bloque 1 |
| `pnpm-lock.yaml` | modificar | lo regenera `pnpm install` al sumar la dependencia de QR |
| `capa_estructura_sass/src/rutas/plataforma.tsx` | modificar | (lo crea RF-35) resuelve `params.ruta` y `searchParams.t` y monta el contenedor |
| `capa_estructura_sass/src/rutas/plataforma.test.tsx` | crear | C6 |
| `capa_estructura_sass/src/plataforma/index.ts` | crear | exportaciones del grupo |
| `capa_estructura_sass/src/plataforma/secciones.ts` | crear | `resolverPantalla`, `hrefPlataforma`, `accionesDisponibles`, `filtrarBitacora` |
| `capa_estructura_sass/src/plataforma/secciones.test.ts` | crear | C7, C8, C17 |
| `capa_estructura_sass/src/plataforma/controlador.ts` | crear | `crearControlador(api)`: llamadas al SDK, avisos de éxito y destinos |
| `capa_estructura_sass/src/plataforma/controlador.test.ts` | crear | C9–C16 (SDK simulado) |
| `capa_estructura_sass/src/plataforma/contenedor.tsx` | crear | contenedor de cliente: estado, lecturas y acciones con el controlador |
| `capa_estructura_sass/src/plataforma/comunes.tsx` | crear | `MarcaPlataforma`, `EncabezadoSeccion`, `Campo`, `CampoMotivo` (desde v0) |
| `capa_estructura_sass/src/plataforma/insignias.tsx` | crear | etiquetas y tonos de estado (desde v0) |
| `capa_estructura_sass/src/plataforma/tabla-responsiva.tsx` | crear | tabla en escritorio y tarjetas en móvil (desde v0) |
| `capa_estructura_sass/src/plataforma/codigo-qr.tsx` | crear | `CodigoQr`: SVG del `otpauth` generado en el navegador |
| `capa_estructura_sass/src/plataforma/consola-plataforma.tsx` | crear | marco con navegación (desde v0) |
| `capa_estructura_sass/src/plataforma/entrar-operador.tsx` | crear | `MarcoAcceso`, `EntrarOperador` (desde v0) |
| `capa_estructura_sass/src/plataforma/alta-operador.tsx` | crear | `AltaOperador` (desde v0) |
| `capa_estructura_sass/src/plataforma/resumen-plataforma.tsx` | crear | `ResumenPlataforma` (desde v0) |
| `capa_estructura_sass/src/plataforma/lista-empresas.tsx` | crear | `ListaEmpresas` (desde v0) |
| `capa_estructura_sass/src/plataforma/detalle-empresa.tsx` | crear | `DetalleEmpresa` (desde v0) |
| `capa_estructura_sass/src/plataforma/dialogo-accion.tsx` | crear | `FormularioAccion` (contenido) y `DialogoAccion` (envoltura) (desde v0) |
| `capa_estructura_sass/src/plataforma/formularios-empresa.tsx` | crear | `FormularioAccionEmpresa`: campos de cada acción de la empresa (desde v0) |
| `capa_estructura_sass/src/plataforma/lista-planes.tsx` | crear | `ListaPlanes` y `FormularioPlan` (desde v0) |
| `capa_estructura_sass/src/plataforma/lista-cobros.tsx` | crear | `ListaCobros` y `FormularioFactura` (desde v0) |
| `capa_estructura_sass/src/plataforma/lista-envios-avisos.tsx` | crear | `ListaEnviosAvisos` (desde v0) |
| `capa_estructura_sass/src/plataforma/bitacora-plataforma.tsx` | crear | `BitacoraPlataforma` (desde v0) |
| `capa_estructura_sass/src/plataforma/lista-operadores.tsx` | crear | `ListaOperadores` y `FormularioInvitar` (desde v0) |
| `capa_estructura_sass/src/plataforma/componentes.test.tsx` | crear | C18–C30 (`renderToStaticMarkup`) |
| `capa_estructura_sass/src/lib/formato.ts` | modificar | (lo crea RF-39) suma `formatoFechaHora` y `formatoPeriodo` si faltan; si no existe, se crea con `formatoCLP` (S2) |
| `capa_estructura_sass/src/componentes/comun/boton-accion.tsx` | crear | solo si el bloque 5 no lo creó; si existe, se reutiliza sin cambiar su API |
| `capa_estructura_sass/src/componentes/comun/alerta.tsx` | crear | igual (mensaje de error `role="alert"`) |
| `capa_estructura_sass/src/componentes/comun/estados-lista.tsx` | crear | igual (vacío, error con «Reintentar», esqueleto) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de prueba comunes** (inventados): producto «Producto Prueba»; operadora «Olga Prueba» `olga@prueba.test` (`opr_1`)
y «Pedro Prueba» `pedro@prueba.test` (`opr_2`); empresa `org_1` «Empresa Prueba», plan `profesional` «Profesional»
(`"49000"`, 150 trabajos, 10 personas) y `basico` «Básico» (`""`, 30, 3); clave TOTP `JBSWY3DPEHPK3PXP`; `otpauth`
`otpauth://totp/Producto%20Prueba:olga%40prueba.test?secret=JBSWY3DPEHPK3PXP&issuer=Producto%20Prueba&algorithm=SHA1&digits=6&period=30`;
códigos de respaldo `AAAA-BBBB-CCCC-DDD1` … `AAAA-BBBB-CCCC-DDD8`. Las pruebas de `capa_estructura_sass` corren en el
entorno node con `renderToStaticMarkup` y funciones puras (S1): ningún criterio pide jsdom ni Testing Library.

**SDK** (`capabase_core/test/client-plataforma.test.ts`, `fetch` simulado con `vi.stubGlobal`; cada llamada con
`credentials: "same-origin"`; las de listas resuelven con el arreglo `items`):
- **C1** · Dado `fetch` que responde 200 · Cuando se llaman `api.plataforma.summary()`,
  `api.plataforma.orgs({ q: "prueba", estado: "activa", plan: "" })`, `api.plataforma.org("org_1")`,
  `api.plataforma.plans()`, `api.plataforma.payments({ estado: "pagado", periodo: "2026-11" })`,
  `api.plataforma.notifications({ estado: "fallido" })`, `api.plataforma.audit()` y `api.plataforma.operators()` ·
  Entonces cada una hace un solo `GET` a `/api/plataforma/summary`, `/api/plataforma/orgs?q=prueba&estado=activa` (sin
  `plan`), `/api/plataforma/orgs/org_1`, `/api/plataforma/plans`, `/api/plataforma/payments?estado=pagado&periodo=2026-11`,
  `/api/plataforma/notifications?estado=fallido`, `/api/plataforma/audit` y `/api/plataforma/operators`; y
  `api.plataforma.orgs()` sin filtro pide `/api/plataforma/orgs` sin `?`
  · **Verifica:** `capabase_core/test/client-plataforma.test.ts` › «C1 · lecturas de la consola»
- **C2** · Dado `fetch` que responde 200 · Cuando se llaman `api.plataforma.setupInfo("tok_alta")`,
  `api.plataforma.completeSetup("tok_alta", { name: "Olga Prueba", password: "clave-prueba-1", code: "123456" })`,
  `api.plataforma.login("olga@prueba.test", "clave-prueba-1")`, `api.plataforma.verifyCode("ch_1", "123456")` y
  `api.plataforma.logout()` · Entonces piden `GET /api/plataforma/auth/setup/tok_alta`, `POST` a la misma ruta con cuerpo
  `{"name":"Olga Prueba","password":"clave-prueba-1","code":"123456"}`, `POST /api/plataforma/auth/login` con
  `{"email":"olga@prueba.test","password":"clave-prueba-1"}`, `POST /api/plataforma/auth/totp` con
  `{"challenge":"ch_1","code":"123456"}` y `POST /api/plataforma/auth/logout`; `login` resuelve con `{ challenge }` tal
  como llega
  · **Verifica:** `capabase_core/test/client-plataforma.test.ts` › «C2 · alta y entrada del operador»
- **C3** · Dado `fetch` que responde 200 · Cuando se llaman `api.plataforma.orgAction("org_1", "suspend", { motivo: "Pidió la baja" })`,
  `api.plataforma.orgAction("org_1", "change-plan", { planId: "basico", motivo: "Ajuste" })`,
  `api.plataforma.orgAction("org_1", "extend-trial", { dias: 7, motivo: "Demo larga" })`,
  `api.plataforma.orgAction("org_1", "payments", { monto: "49000", fecha: "2026-12-01", medio: "transferencia", periodo: "2026-12", motivo: "Pago recibido" })`
  y `api.plataforma.impersonate("org_1", "Revisión")` · Entonces cada una hace `POST` a `/api/plataforma/orgs/org_1/<acción>`
  (`suspend`, `change-plan`, `extend-trial`, `payments`, `impersonate`) con ese cuerpo en JSON (`dias` como número;
  `impersonate` con `{"motivo":"Revisión"}`)
  · **Verifica:** `capabase_core/test/client-plataforma.test.ts` › «C3 · acciones sobre una empresa»
- **C4** · Dado `fetch` que responde 200 y un `File` «factura.pdf» · Cuando se llaman `api.plataforma.createPlan(<plan>)`,
  `api.plataforma.updatePlan("basico", { visible: false })`, `api.plataforma.voidPayment("cob_1", "Duplicado")`,
  `api.plataforma.uploadInvoice("cob_1", "100", <file>)`, `api.plataforma.retryNotification("avi_1")`,
  `api.plataforma.inviteOperator("nuevo@prueba.test")` y `api.plataforma.deactivateOperator("opr_2")` · Entonces piden
  `POST /api/plataforma/plans` con el plan en JSON, `PATCH /api/plataforma/plans/basico` con `{"visible":false}`,
  `PATCH /api/plataforma/payments/cob_1` con `{"estado":"anulado","motivo":"Duplicado"}`,
  `PUT /api/plataforma/payments/cob_1/invoice` con un `FormData` que trae `folio` = `"100"` y `file` = ese archivo y sin
  cabecera `Content-Type` JSON, `POST /api/plataforma/notifications/avi_1/retry`, `POST /api/plataforma/operators` con
  `{"email":"nuevo@prueba.test"}` y `DELETE /api/plataforma/operators/opr_2`
  · **Verifica:** `capabase_core/test/client-plataforma.test.ts` › «C4 · planes, cobros, avisos y operadores»
- **C5** · Dado `fetch` que a `GET /api/plataforma/summary` responde 401 `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  y a `POST /api/plataforma/orgs/org_1/suspend` responde 400 `{"error":"Escribe el motivo de la acción"}` · Cuando se llaman
  · Entonces rechazan con `ApiError` de `status` 401 y 400 y esos `message` literales; y `api.plataforma.org("a/b")` pide
  `/api/plataforma/orgs/a%2Fb`
  · **Verifica:** `capabase_core/test/client-plataforma.test.ts` › «C5 · errores tal como llegan e ids codificados»

**Rutas** (`capa_estructura_sass/src/rutas/plataforma.test.tsx`, `next/navigation` simulado con un `notFound` que lanza):
- **C6** · Dado el `default` de `src/rutas/plataforma.tsx` · Cuando se llama con `params` = `Promise.resolve({ ruta: ["desconocida"] })`
  y con `{ ruta: ["empresas", "org_1", "otra"] }` · Entonces llama a `notFound()` las dos veces; y con `{ ruta: ["alta"] }`
  y `searchParams` = `Promise.resolve({ t: "tok_alta" })` devuelve un elemento cuyas props traen la pantalla `alta` y el
  token `"tok_alta"`, sin llamar a `notFound()`
  · **Verifica:** `capa_estructura_sass/src/rutas/plataforma.test.tsx` › «C6 · el módulo de ruta resuelve o responde no encontrado»

**Secciones y reglas puras** (`capa_estructura_sass/src/plataforma/secciones.test.ts`):
- **C7** · Dado `resolverPantalla` · Cuando recibe `undefined`, `[]`, `["entrar"]`, `["alta"]`, `["empresas"]`,
  `["empresas", "org_1"]`, `["planes"]`, `["cobros"]`, `["avisos"]`, `["bitacora"]`, `["operadores"]`, `["x"]` y
  `["entrar", "x"]` · Entonces devuelve `{ tipo: "resumen" }` (dos veces), `{ tipo: "entrar" }`, `{ tipo: "alta" }`,
  `{ tipo: "empresas" }`, `{ tipo: "empresa", id: "org_1" }`, `{ tipo: "planes" }`, `{ tipo: "cobros" }`,
  `{ tipo: "avisos" }`, `{ tipo: "bitacora" }`, `{ tipo: "operadores" }`, `null` y `null`; y `hrefPlataforma` da
  `/plataforma`, `/plataforma/empresas`, `/plataforma/empresas/org_1`, `/plataforma/planes`, `/plataforma/cobros`,
  `/plataforma/avisos`, `/plataforma/bitacora`, `/plataforma/operadores` y `/plataforma/entrar` para esas pantallas
  · **Verifica:** `capa_estructura_sass/src/plataforma/secciones.test.ts` › «C7 · pantallas y enlaces de la consola»
- **C8** · Dado `accionesDisponibles(estado)` · Cuando se pide con `"activa"`, `"prueba"` y `"suspendida"` · Entonces con
  `"activa"` devuelve, en este orden, «Suspender», «Cambiar plan», «Extender prueba» (deshabilitada), «Registrar pago
  manual», «Sincronizar con el procesador de pagos» y «Entrar como soporte»; con `"prueba"`, lo mismo con «Extender prueba»
  habilitada; con `"suspendida"`, «Reactivar» en lugar de «Suspender» y «Extender prueba» deshabilitada
  · **Verifica:** `capa_estructura_sass/src/plataforma/secciones.test.ts` › «C8 · acciones según el estado de la cuenta»
  (`detalle-empresa.tsx:204-235` del v0)

**Controlador** (`capa_estructura_sass/src/plataforma/controlador.test.ts`, `api` simulado; cada función devuelve
`{ ok: true, aviso?, destino?, datos? }` o `{ ok: false, error, destino? }`):
- **C9** · Dado `login` que resuelve `{ challenge: "ch_1" }` · Cuando se llama `entrar({ email: " olga@prueba.test ", password: "clave-prueba-1" })`
  y después `verificar("ch_1", " 123456 ")` con `verifyCode` que resuelve · Entonces `login` recibe
  `("olga@prueba.test", "clave-prueba-1")` y el resultado trae `datos.challenge` = `"ch_1"`; `verifyCode` recibe
  `("ch_1", "123456")` y el resultado es `{ ok: true, destino: "/plataforma" }`; con `verificar("ch_1", "AAAA-BBBB-CCCC-DDD1")`
  `verifyCode` recibe ese código tal cual
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C9 · entrar en dos pasos»
- **C10** · Dado `login` que rechaza `ApiError(401, "El correo o la contraseña no coinciden")` y `verifyCode` que rechaza
  `ApiError(401, "El código no es válido. Revisa tu app de autenticación y vuelve a intentar.")` · Cuando se llaman
  `entrar` y `verificar` · Entonces cada resultado es `{ ok: false, error: <ese mensaje literal> }` sin `destino` (un 401 de
  la entrada no manda de vuelta a entrar)
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C10 · errores de la entrada tal como llegan»
- **C11** · Dado `setupInfo` que resuelve `{ email: "olga@prueba.test", secret: "JBSWY3DPEHPK3PXP", otpauth }` y
  `completeSetup` que resuelve `{ backupCodes: [8 códigos] }` · Cuando se llaman `cargarAlta("tok_alta")` y
  `completarAlta("tok_alta", { nombre: " Olga Prueba ", password: "clave-prueba-1", codigo: "123456" })` · Entonces el
  primero trae esos `datos`; `completeSetup` recibe `("tok_alta", { name: "Olga Prueba", password: "clave-prueba-1", code: "123456" })`
  y el resultado trae los 8 códigos; y con `setupInfo` que rechaza `ApiError(410, "Este enlace venció o ya se usó. Pide un enlace nuevo.")`,
  `cargarAlta` da `{ ok: false, error: <ese texto> }` sin `destino`
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C11 · alta del operador»
- **C12** · Dado `summary` que rechaza `ApiError(401, "Tu sesión terminó. Vuelve a entrar.")` y `orgAction` que rechaza lo
  mismo · Cuando se llaman `cargarResumen()` y `accionEmpresa("org_1", "suspender", { motivo: "Prueba" })` · Entonces ambos
  dan `{ ok: false, error: "Tu sesión terminó. Vuelve a entrar.", destino: "/plataforma/entrar" }`; y con
  `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")` dan ese error sin `destino`
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C12 · sin sesión vuelve a entrar»
- **C13** · Dado `orgAction` y `org` que resuelven · Cuando se llama `accionEmpresa("org_1", <acción>, <datos>)` con cada fila ·
  Entonces `orgAction` recibe el id, la ruta y el cuerpo de la fila (el motivo sin espacios a los lados), `org("org_1")`
  se llama otra vez después y el resultado trae `aviso` y `datos` = el detalle releído:

  | `<acción>` | `<datos>` | ruta y cuerpo | `aviso` |
  |---|---|---|---|
  | `suspender` | `{ motivo: "  Pidió la baja  " }` | `suspend`, `{ motivo: "Pidió la baja" }` | «Cuenta suspendida.» |
  | `reactivar` | `{ motivo: "Pagó" }` | `reactivate`, `{ motivo: "Pagó" }` | «Cuenta reactivada.» |
  | `cambiar_plan` | `{ planId: "basico", motivo: "Ajuste" }` | `change-plan`, igual | «Plan cambiado.» |
  | `extender_prueba` | `{ dias: "7", motivo: "Demo" }` | `extend-trial`, `{ dias: 7, motivo: "Demo" }` | «Prueba extendida.» |
  | `pago_manual` | `{ monto: "49000", fecha: "2026-12-01", medio: "transferencia", periodo: "2026-12", motivo: "Recibido" }` | `payments`, igual | «Pago registrado.» |
  | `sincronizar` | `{ motivo: "Revisar" }` | `sync`, `{ motivo: "Revisar" }` | «Sincronización terminada.» |

  y con `orgAction` que rechaza `ApiError(409, "La cuenta ya está suspendida")` el resultado es `{ ok: false, error: "La
  cuenta ya está suspendida" }` y `org` no se vuelve a llamar
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C13 · acciones sobre una empresa con motivo»
  (avisos: `demos.tsx:169-174`; S6)
- **C14** · Dado `impersonate` y `logout` que resuelven · Cuando se llaman `entrarComoSoporte("org_1", " Revisión ")` y
  `salir()` · Entonces `impersonate` recibe `("org_1", "Revisión")` y el resultado es `{ ok: true, aviso: "Modo soporte
  activo por 30 minutos.", destino: "/avisos" }`; `salir()` da `{ ok: true, destino: "/plataforma/entrar" }`; con `logout`
  que rechaza `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")`, `salir()` da ese
  error sin `destino`; y `cargarProducto()` con `api.pack` que resuelve `{ branding: { productName: "Producto Prueba" } }`
  da `{ ok: true, datos: "Producto Prueba" }` (la marca del marco)
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C14 · entrar como soporte, salir y marca del producto» (S7)
- **C15** · Dado `createPlan`, `updatePlan` y `plans` que resuelven · Cuando se llama `guardarPlan({ nombre: "Plan Pyme Ñandú", descripcion: "",
  precioMensual: "", trabajosMes: "40", miembros: "5", visible: true, orden: "4" })` y luego `guardarPlan` con `id: "basico"`
  y `visible: false` · Entonces `createPlan` recibe `{ id: "plan_pyme_nandu", nombre: "Plan Pyme Ñandú", descripcion: "",
  precioMensual: "", limites: { trabajosMes: 40, miembros: 5 }, visible: true, orden: 4 }`; `updatePlan` recibe `"basico"` y
  los campos sin `id`; `plans` se vuelve a leer y el aviso es «Plan guardado.»; con `createPlan` que rechaza
  `ApiError(409, "Ya existe un plan con ese id")`, el resultado es ese error
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C15 · crear y editar un plan» (S8)
- **C16** · Dado el SDK simulado · Cuando se llaman `registrarFactura("cob_1", "100", <file>, { estado: "pagado" })`,
  `anularCobro("cob_1", " Duplicado ", {})`, `reintentarAviso({ id: "avi_1", empresa: "Empresa Prueba" })`,
  `invitarOperador(" nuevo@prueba.test ")` y `desactivarOperador("opr_1")` · Entonces `uploadInvoice` recibe
  `("cob_1", "100", <file>)` y luego `payments` con `{ estado: "pagado" }` y el aviso es «Factura registrada.»;
  `voidPayment` recibe `("cob_1", "Duplicado")` y el aviso es «Cobro anulado.»; `retryNotification` recibe `"avi_1"` y el
  aviso es «Reintento en cola para Empresa Prueba.»; `inviteOperator` recibe `"nuevo@prueba.test"`, `operators` se vuelve
  a leer y el aviso es «Invitación enviada.»; y con `deactivateOperator` que rechaza `ApiError(400, "No puedes quitarte a ti mismo")`
  el resultado es ese error literal
  · **Verifica:** `capa_estructura_sass/src/plataforma/controlador.test.ts` › «C16 · cobros, avisos y operadores»
- **C17** · Dado tres filas de bitácora (`{ operador: "Olga Prueba", accion: "suspend", detalle: "", motivo: "Pidió la baja", fecha: "2026-12-02T15:00:00.000Z" }`,
  `{ operador: "Pedro Prueba", accion: "crear-plan", detalle: "plan basico", motivo: "", fecha: "2026-12-02T03:00:00.000Z" }`,
  `{ operador: "Pedro Prueba", accion: "anular-cobro", detalle: "cobro cob_1", motivo: "Duplicado", fecha: "2026-12-01T12:00:00.000Z" }`)
  · Cuando se llama `filtrarBitacora(filas, q)` con `"  OLGA "`, `"basico"`, `"duplicado"` y `""` · Entonces devuelve 1, 1,
  1 y 3 filas (busca sin distinguir mayúsculas en operador, acción, detalle y motivo); y agrupadas por día en
  America/Santiago, la segunda fila cae en el día `2026-12-01`
  · **Verifica:** `capa_estructura_sass/src/plataforma/secciones.test.ts` › «C17 · búsqueda y días de la bitácora»
  (`bitacora-plataforma.tsx:22-33` del v0)

**Pantallas** (`capa_estructura_sass/src/plataforma/componentes.test.tsx`, cada componente dibujado con
`renderToStaticMarkup` y las props del caso; «en vuelo» = prop `pendiente: true`, «con error» = prop `error`; un texto
«se lee» si aparece en la salida después de quitar las etiquetas y los comentarios `<!-- -->` que React pone entre textos
contiguos; un atributo se busca en la salida tal cual):
- **C18** · Dado `EntrarOperador` con `productName="Producto Prueba"` en el paso 1 · Cuando se dibuja sin pendiente, en
  vuelo y con error «El correo o la contraseña no coinciden» · Entonces se leen «Entrar a la plataforma», «Usa tu correo de
  operador.», «Correo», «Contraseña», el botón «Continuar» y «Acceso exclusivo para el equipo que opera Producto Prueba.»;
  en vuelo el botón dice «Verificando…» con `disabled` y `aria-busy="true"`; con error, un `role="alert"` trae ese texto y
  el botón vuelve a decir «Continuar»
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C18 · entrar, paso 1»
- **C19** · Dado `EntrarOperador` en el paso 2 con `email="olga@prueba.test"`, modo `app` y modo `respaldo` · Cuando se
  dibuja · Entonces en `app` se leen «Código de tu app de autenticación», «Abre tu app de autenticación y escribe el código
  de 6 dígitos para olga@prueba.test.», hay un `<input` con `inputmode="numeric"`, `autocomplete="one-time-code"` y
  `maxlength="6"`, y se leen «Entrar», «Usar un código de respaldo» y «Volver al correo y contraseña»; en `respaldo`,
  «Código de respaldo», «Escribe uno de los códigos de respaldo que guardaste al crear tu cuenta. Cada código sirve una
  vez.» y «Usar el código de tu app de autenticación»; y la salida no contiene `input-otp`
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C19 · entrar, paso 2 con app o respaldo»
- **C20** · Dado `AltaOperador` con `email="olga@prueba.test"`, `secret="JBSWY3DPEHPK3PXP"` y el `otpauth` común · Cuando
  se dibuja vacío, en vuelo y con error «El código no es válido. Revisa tu app de autenticación y vuelve a intentar.» ·
  Entonces se leen «Crea tu cuenta de operador», «Te invitaron con el correo», «olga@prueba.test», «Nombre», «Contraseña»,
  «Al menos 8 caracteres.», «Configura tu app de autenticación», hay un elemento `role="img"` con
  `aria-label="Código QR para configurar tu app de autenticación"` que contiene `<svg`, se leen «Clave» con
  «JBSW Y3DP EHPK 3PXP», «Primer código de tu app» y el botón «Confirmar y crear cuenta» con `disabled`; en vuelo el botón
  dice «Confirmando…» con `aria-busy="true"`; con error, un `role="alert"` trae ese texto literal
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C20 · alta, formulario» (contraseña de 8: S4; QR: S3)
- **C21** · Dado `AltaOperador` con `codigosRespaldo` = los 8 códigos comunes, y otro con `errorCarga="Este enlace venció o
  ya se usó. Pide un enlace nuevo."` · Cuando se dibujan · Entonces el primero muestra «Tus códigos de respaldo»,
  «Guárdalos en un lugar seguro: cada uno sirve una vez.», un `<ol` con `aria-label="Códigos de respaldo"` y 8 `<li`, los
  botones «Copiar» y «Descargar .txt» y un enlace «Ya los guardé, ir a la plataforma» con `href="/plataforma/entrar"`; el
  segundo muestra ese texto en un `role="alert"` y no contiene «Confirmar y crear cuenta» ni `<form`
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C21 · alta, códigos de respaldo y enlace vencido»
- **C22** · Dado `ConsolaPlataforma` con `productName="Producto Prueba"`, `seccionActiva="cobros"` y un hijo «Contenido de
  prueba» · Cuando se dibuja · Entonces muestra 7 enlaces en este orden: «Resumen» `href="/plataforma"`, «Empresas»
  `href="/plataforma/empresas"`, «Planes», «Cobros», «Avisos», «Bitácora» y «Operadores» con sus `href` de C7; solo
  «Cobros» lleva `aria-current="page"`; se leen «Producto Prueba», «Salir», «Ir al contenido» y «Contenido de prueba», y
  hay un botón con `aria-label="Abrir menú"`; con `saliendo: true` el botón dice «Saliendo…» con `disabled`
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C22 · marco de la consola»
- **C23** · Dado `ResumenPlataforma` con `porEstado { prueba: 3, activa: 12, pago_pendiente: 1, suspendida: 2 }`,
  `altas30: 4`, `ingresoMensual: "1234567890123456789"` y `cobrosMes: "98000"` · Cuando se dibuja, y también con
  `cargando` y con `error="Algo no salió bien. Inténtalo de nuevo."` · Entonces se leen «Resumen», «Empresas activas» con
  «12» y «2 suspendidas», «En prueba» con «3», «Con pago pendiente» con «1», «Ingreso mensual recurrente» con
  «$1.234.567.890.123.456.789», «Altas de los últimos 30 días» con «4» y «Cobros del mes» con «$98.000»; cargando, «Cargando
  resumen…»; con error, ese texto y un botón «Reintentar»; no aparecen «Pruebas que terminan esta semana» ni «Pagos
  pendientes»
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C23 · resumen con montos como texto» (RN-05:
  19 cifras sin redondeo)
- **C24** · Dado `ListaEmpresas` con 2 empresas (`org_1` «Empresa Prueba», plan «Profesional», `activa`, 12 de 150
  trabajos, 4 miembros, sin `ultimoIngreso`; `org_2` «Otra Prueba», `suspendida`), luego con 12 empresas, luego sin
  empresas y sin filtros, y sin empresas con `filtros { estado: "suspendida" }` · Cuando se dibuja · Entonces la primera
  muestra los encabezados «Nombre», «Plan», «Estado», «Uso del mes», «Miembros», «Último ingreso» y «Alta», un enlace
  «Empresa Prueba» con `href="/plataforma/empresas/org_1"`, «Activa», «Suspendida», «12/150» y «Sin registro»; con 12 hay
  10 enlaces distintos a `/plataforma/empresas/` y un `nav` con `aria-label="Paginación"`; sin filtros, «Todavía no hay
  empresas» y «Cuando una empresa cree su cuenta aparecerá aquí.»; con el filtro, «Ninguna empresa coincide con los
  filtros», «Prueba con otro nombre o quita algún filtro.» y «Quitar filtros»; las etiquetas «Buscar», «Estado» y «Plan»
  están en los cuatro casos
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C24 · lista de empresas»
- **C25** · Dado `DetalleEmpresa` con `org_1` en `activa`, plan Profesional, uso 12 trabajos y 4 miembros, dos personas
  en `miembros`, perfil de facturación con razón social «Empresa Prueba SpA», y otro con `estado: "suspendida"`,
  `suspendidaPor: "impago"`, `motivoMora: "Tarjeta rechazada"` y `perfilFacturacion: null` · Cuando se dibuja la pestaña
  Resumen · Entonces la primera muestra el título «Empresa Prueba», «Activa», «Plan Profesional», el enlace «Empresas» con
  `href="/plataforma/empresas"`, el botón «Acciones», las pestañas «Resumen», «Miembros (2)», «Cobros», «Avisos enviados» y
  «Bitácora», «Suscripción» con «Profesional · $49.000 al mes», «Renovación» con «Automática», «Trabajos este mes» con
  «12/150», «Miembros» con «4/10» y «Datos de facturación» con «Empresa Prueba SpA»; la segunda muestra «Suspendida»,
  «Motivo de suspensión» con «Impago», «Último error de pago: Tarjeta rechazada» y «La empresa todavía no ingresa sus datos
  de facturación.»
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C25 · detalle de empresa, resumen»
  (`detalle-empresa.tsx:179-299` del v0)
- **C26** · Dado `DetalleEmpresa` con `pestanaInicial` = `miembros`, `cobros`, `avisos` y `bitacora`, con un miembro
  «Ana Prueba» `admin` sin `ultimoIngreso`, un cobro `pagado` de `"49000"` sin factura, un aviso `fallido` de canal
  `correo` y la bitácora vacía · Cuando se dibuja cada una · Entonces se leen «Ana Prueba», «Administrador» y «Nunca ha
  entrado»; «$49.000», «Pagado» y «Sin factura»; «Correo» y «Fallido»; y «Sin registros» con «Ningún operador ha hecho
  cambios en esta empresa.»; y con listas vacías, «Sin miembros», «Sin cobros» y «Sin avisos enviados»
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C26 · detalle de empresa, pestañas»
- **C27** · Dado `FormularioAccion` con `titulo="Suspender Empresa Prueba"`, `textoBoton="Suspender"`,
  `textoPendiente="Suspendiendo…"`, `conMotivo` y `motivo` = `""`, luego `motivo` = `"   "`, luego `motivo` = `"Pidió la
  baja"`, luego en vuelo y luego con `error="La cuenta ya está suspendida"` · Cuando se dibuja · Entonces trae el campo
  «Motivo» y los botones «Cancelar» y «Suspender»; con motivo vacío o solo espacios «Suspender» tiene `disabled`; con
  motivo, no; en vuelo dice «Suspendiendo…» con `disabled` y `aria-busy="true"` y «Cancelar» también tiene `disabled`; con
  error, un `role="alert"` trae ese texto y el botón dice «Suspender»
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C27 · diálogo de acción con motivo
  obligatorio» (RN-04, Regla D)
- **C28** · Dado `FormularioAccionEmpresa` para cada acción, con la primera empresa de C25 · Cuando se dibuja · Entonces
  «Suspender Empresa Prueba» trae «Los miembros no podrán crear trabajos hasta que reactives la cuenta. Sus datos se
  conservan.» y no contiene «descargar»; «Reactivar Empresa Prueba» trae «Los miembros vuelven a tener acceso de inmediato
  con el plan actual.»; «Cambiar plan» trae «Nuevo plan»; «Extender prueba» trae «Días» y «Entre 1 y 60 días.»; «Registrar
  pago manual» trae «Monto en CLP», «Fecha del pago», «Medio» y «Período que paga»; «Sincronizar con el procesador de
  pagos» trae el botón «Sincronizar»; «Entrar como soporte» trae «Entrarás en modo solo lectura por 30 minutos. La empresa
  verá este ingreso y su motivo en su bitácora.»; en vuelo los botones dicen «Suspendiendo…», «Reactivando…», «Cambiando…»,
  «Extendiendo…», «Registrando…», «Sincronizando…» y «Entrando…»; y las siete traen el campo «Motivo»
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C28 · formularios de las acciones»
  (`detalle-empresa.tsx:331-450` del v0; RN-02; S5)
- **C29** · Dado `ListaPlanes` con Profesional (visible) y Básico (`visible: false`, precio `""`), y `FormularioPlan` nuevo y
  de Básico · Cuando se dibujan · Entonces la lista trae «Planes», «Precios y límites que ven las empresas al elegir su
  suscripción.», «Un plan con empresas suscritas no se borra: se oculta.», «Nuevo plan», «$49.000», «A convenir», «Visible»,
  «Oculto» y un botón con `aria-label="Editar Básico"`, y no contiene «Borrar» ni «Eliminar»; el formulario nuevo trae
  «Nombre», «Descripción», «Precio mensual en CLP», «Trabajos por mes», «Personas», «Orden» y el botón «Crear plan» con
  `disabled`; el de Básico, «Editar Básico», «Guardar cambios» y «Los cambios de precio rigen desde el próximo cobro de cada
  empresa.»; en vuelo, «Guardando…»
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C29 · planes»
- **C30** · Dado `ListaCobros` con `cob_1` (`pagado`, `proveedor: "mercadopago"`, sin factura, empresa «Empresa Prueba»),
  `cob_2` (`pagado`, `manual`, `factura { folio: "100" }`) y `cob_3` (`anulado`, `manual`); `ListaEnviosAvisos` con un aviso
  `fallido` y uno `enviado`; `ListaOperadores` con Olga y Pedro activos; y `BitacoraPlataforma` con las filas de C17 ·
  Cuando se dibujan · Entonces cobros trae «Cobros», las etiquetas «Estado» y «Período», «Registrar factura» solo en la fila
  de `cob_1`, «Anular» solo en la de `cob_2`, «100», «Manual» y «Anulado»; `FormularioFactura` trae «Folio», «Factura en PDF»
  y, en vuelo, «Subiendo…»; avisos trae «Avisos», «Envíos de avisos a las empresas. Hay 1 envío fallido.» y un solo botón
  «Reintentar» (en vuelo «Reintentando…»); operadores trae «Operadores», «Invitar operador», «Activo» y un botón
  «Desactivar» por operador; `FormularioInvitar` trae «Le enviaremos un enlace para crear su cuenta. El enlace vence en 24
  horas.» y, en vuelo, «Enviando…»; bitácora trae «Bitácora», «Olga Prueba · suspend», «Motivo: Pidió la baja» y la etiqueta
  «Buscar»; las cuatro listas vacías muestran «Todavía no hay cobros», «Todavía no se han enviado avisos», «No hay
  operadores» y «La bitácora está vacía»; y `ListaCobros`, `ListaEnviosAvisos`, `ListaOperadores`, `ListaPlanes`,
  `ListaEmpresas` y `BitacoraPlataforma` con `error="Algo no salió bien. Inténtalo de nuevo."` muestran ese texto y un botón
  «Reintentar»
  · **Verifica:** `capa_estructura_sass/src/plataforma/componentes.test.tsx` › «C30 · cobros, avisos, operadores y
  bitácora» (factura en cualquier cobro pagado: §6 «Choques»; 24 horas: §6 «Choques»)

**Reglas del paquete y comandos** (no son vitest: miden archivos y el gate):
- **C31** · Dado el bloque construido · Cuando se corren
  `grep -rnE "localStorage|sessionStorage|setTimeout|setInterval|input-otp|lib/mock|simularAccion|<img|https?://" --include='*.ts' --include='*.tsx' --exclude='*.test.*' --exclude-dir=.fabrica capa_estructura_sass/src/plataforma capa_estructura_sass/src/rutas/plataforma.tsx`
  y `grep -rnE "(^|[^-])w-\[[0-9]{3,}px\]|min-w-\[[0-9]{3,}px\]" --exclude-dir=.fabrica capa_estructura_sass/src/plataforma` · Entonces ninguno
  imprime nada (el `challenge` y el token no se guardan en el navegador, sin temporizadores ni nada simulado del v0, el QR
  no es una imagen remota y ningún ancho fijo desborda a 375 px)
  · **Verifica:** los dos comandos, salida vacía (RF-34 «nunca se copia lo simulado» y «móvil a 375 px»)
- **C32** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/core test`,
  `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck` y
  `pnpm --filter capausuario_nicho_juridico typecheck` · Entonces los cuatro terminan con código 0 (incluida la prueba del
  jurídico del núcleo, skill `reglas-proyecto` «revisor-codigo», y las guardas del paquete de RF-34 C12–C15 sobre los
  archivos nuevos)
  · **Verifica:** los cuatro comandos

## 6. Riesgos y supuestos
- **Riesgo de datos:** la consola no escribe en la base por sí misma: llama a rutas del núcleo que sí escriben y no se
  deshacen: suspender, reactivar, cambiar plan, extender prueba, registrar un pago (que se aplica como `pago_confirmado`),
  sincronizar con el proveedor de cobro (con Mercado Pago llama a su API), anular un cobro, subir una factura, crear o
  editar un plan, desactivar un operador, invitar (envía un correo) y entrar como soporte (crea una sesión, deja registro
  en dos bitácoras y avisa a los admins). Por eso cada una pasa por un diálogo con confirmación (ADR-010) y motivo cuando
  la Spec lo exige (RN-04), y todas las pruebas simulan el SDK o `fetch`: nunca una llamada real ni a Mercado Pago.
- **Riesgo de seguridad:** quién puede usar cada ruta lo decide el núcleo (cookie de operador, lista de IP, mismo origen;
  `handler.ts:449-457`); la consola solo presenta. El `challenge` vive en memoria del componente y nunca en
  `localStorage`/`sessionStorage` (C31); la clave TOTP y el QR se muestran solo en el alta, no se escriben en `console` ni
  se envían a Sentry. El SVG del QR se genera en el navegador a partir del `otpauth` (sin servicio remoto, C31). Ninguna ruta
  nueva del handler; nada de `.data/`, `.env*` ni `idea_base/`.
- **Nivel esperado del bloque: alto** por `capa_estructura_sass/package.json` (`**/package.json`) y `pnpm-lock.yaml` (la
  dependencia de QR, S3); sin ellos sería medio por tamaño (más de 400 líneas de código, `frenos.limite_lineas_riesgo`).
  `capabase_core/src/client.ts` no está en `riesgo.reglas_proyecto`. Lo subiría aún más tocar `capabase_core/src/api/**`,
  `auth/**`, `engine/**`, un `middleware.ts` o un `next.config.ts`, que esta spec excluye. La tanda completa sale alta por el
  bloque 1 y nunca entra sola.
- **Choques v0 contra la Spec o el núcleo (gana la fuente del proyecto):** (a) el v0 dice al suspender «no podrán crear
  trabajos ni descargar documentos», pero RN-02 deja descargar en una cuenta suspendida: se quita «ni descargar documentos»
  (C28); (b) el v0 ofrece «Registrar factura» solo en cobros manuales (`lista-cobros.tsx:84,150`), pero RF-22 deja al
  operador el folio y el PDF de todo cobro (también los del proveedor de cobro): se ofrece en todo cobro `pagado` sin
  factura y «Anular» sigue solo en los manuales (C30, `cobros.ts:98`); (c) el v0 dice «El enlace vence en 48 horas», el
  núcleo lo vence en 24 (`tokens.ts:57`): se usa 24 (C30); (d) el v0 pide contraseña de 12, el núcleo exige 8
  (`operadores.ts:194`): se usa 8 (C20).
- **S1** · Pruebas en el entorno node de vitest con `renderToStaticMarkup` y funciones puras, sin jsdom ni Testing Library
  (fuente: `01-spec-RF-34.md` S3; `pnpm-lock.yaml` no trae `jsdom` ni `@testing-library/react`). Por eso los componentes
  reciben por props `pendiente`, `error`, el paso, el modo y la pestaña inicial, y las llamadas, los avisos y los destinos
  viven en `controlador.ts`; los diálogos de Radix se dibujan en un portal que el servidor no pinta, así que se prueba su
  contenido (`FormularioAccion`, `FormularioAccionEmpresa`, `FormularioPlan`, `FormularioFactura`, `FormularioInvitar`) y el
  contenedor solo une estado y controlador. Si el bloque 1 deja un entorno DOM, estas pruebas siguen valiendo.
- **S2** · `formatoCLP` trabaja sobre el texto (sin `Number`, RN-05) y devuelve «A convenir» para `""`
  (`v0/plataforma/lib/formato.ts:5-11`); si `src/lib/formato.ts` de RF-39 ya lo trae así, se reutiliza (FA-125). Igual
  `boton-accion.tsx`, `alerta.tsx` y `estados-lista.tsx` de `src/componentes/comun/`: si existen, se usan sin cambiar su
  API. Las fechas no se fijan en los criterios para no chocar con el formato que deje RF-39.
- **S3** · El QR (la tanda A lo deja a esta tanda, `.fabrica/tareas/18/01-spec-RF-14.md:143-144`; lo dibuja el v0,
  `alta-operador.tsx:156-161`) se genera en el navegador con **una** dependencia nueva en `capa_estructura_sass/package.json`
  `dependencies`: licencia MIT o ISC, sin dependencias propias, que entregue el SVG sin red. El constructor la elige y la
  nombra en su informe. Sin QR la inscripción sigue posible con la clave escrita a mano (P2).
- **S4** · El texto bajo la contraseña del alta es «Al menos 8 caracteres.» y, mientras falta, «Faltan {n} caracteres. Usa
  al menos 8.» (`alta-operador.tsx:146` con el 8 del núcleo).
- **S5** · «Extender prueba» acepta de 1 a 60 días como el v0 (`detalle-empresa.tsx:154,390`); el núcleo acepta cualquier
  entero de 1 o más (`acciones.ts:91`). La descripción del diálogo usa `pruebaHasta` («La prueba termina el …»). El pago
  manual parte con el precio del plan (vacío si no tiene) y el medio se envía como `transferencia`, `deposito` u `otro`
  (`detalle-empresa.tsx:70,137-147`); el núcleo guarda el texto (`cobros.ts:73`). El folio de la factura acepta solo
  dígitos como el v0 (`lista-cobros.tsx:175`); el tope del PDF lo decide el núcleo (`cobros.ts:47-50`), no el «5 MB» del v0.
- **S6** · Los avisos de éxito salen de `demos.tsx:169-238` y `lista-envios-avisos.tsx:36`, salvo «Sincronización
  terminada.»: el v0 dice «…, sin diferencias.» y el núcleo no devuelve si las hubo (`acciones.ts:104-110`).
- **S7** · «Entrar como soporte» deja la cookie de usuario de la app (`handler.ts:418-421`) y lleva a `/avisos`, una ruta
  común con sesión que existe en los dos nichos (RF-35) y muestra su marco; el inicio de cada nicho tiene otra ruta
  (`/dashboard`, `/inicio`) y el módulo de RF-35 no recibe props (P3).
- **S8** · El `id` de un plan nuevo sale del nombre: minúsculas, sin tildes, «ñ» → «n», y cada tramo que no es letra
  o dígito pasa a un `_` (sin `_` a los lados), para cumplir `^[a-z0-9_]+$` (`planes.ts:63`); un id repetido lo rechaza el
  núcleo con 409 (C15). El filtro «Plan» de Empresas usa los `id` de `GET plataforma/plans` con su nombre como etiqueta,
  porque el núcleo filtra por `planId` (`consola.ts:81`).
- **S9** · Sin ruta «quién soy» (P1): el pie del marco muestra solo «Salir», la lista de operadores no marca «(tú)» y
  desactivarse a sí mismo lo rechaza el núcleo con 400 «No puedes quitarte a ti mismo» (`operadores.ts:315`), que se
  muestra (C16).
- **S10** · Sin sesión, la primera lectura de la consola responde 401 y el contenedor lleva a `/plataforma/entrar` (C12);
  `/plataforma/entrar` y `/plataforma/alta` no leen nada con sesión. El SDK emite `capabase:unauthorized` en un 401
  (`client.ts:59-61`), pero `/plataforma` va fuera del grupo `(app)` y de su `SessionProvider` (`app/(app)/layout.tsx` de
  los dos nichos), así que nada más reacciona. La consola monta su propio `Toaster` de `src/ui/sonner` para los avisos.
- **Aviso a la integración (INT-1):** navegación `/plataforma/entrar` → `/plataforma` → detalle → «Entrar como soporte» →
  `/avisos` con la franja de RF-40. Además `01-spec-RF-34.md` S3 (sin DOM) choca con `01-spec-RF-36.md` S1 y
  `01-spec-RF-39.md` §4 (pruebas con entorno DOM y clics); esta spec sigue a RF-34, el bloque base.

## 7. Preguntas abiertas
- P1 · ¿Se agrega al núcleo una ruta que diga quién es el operador de la sesión, para mostrar su nombre y correo en el
  marco y marcar «(tú)» en Operadores, como el v0? · **Bloquea:** no (S9) · **Se resuelve con:** Spec RF-14/RF-16 (no la
  listan; `rutas.ts:110-138`); respuesta de smorales-ia.
- P2 · ¿Se acepta una dependencia nueva en el paquete para dibujar el QR del alta (S3), o la inscripción queda solo con la
  clave escrita a mano? · **Bloquea:** no (S3) · **Se resuelve con:** `.fabrica/tareas/18/01-spec-RF-14.md:143-144` y el v0
  (`alta-operador.tsx:156-161`); respuesta de smorales-ia.
- P3 · ¿A qué pantalla de la app lleva «Entrar como soporte»: `/avisos` (S7) o el inicio de cada nicho? · **Bloquea:** no ·
  **Se resuelve con:** Spec RF-17 y RF-41 (no lo dicen); respuesta de smorales-ia.
- P4 · Con el proveedor de correo `consola`, `POST plataforma/operators` devuelve el enlace de alta y no lo deja en el log
  (`operadores.ts:303-311`): ¿la consola lo muestra al invitar, para que se pueda probar sin correo? · **Bloquea:** no (se
  deja fuera) · **Se resuelve con:** Spec RF-14 y RN-09; respuesta de smorales-ia.

## 8. Fuera de la Spec
- Las listas «Pruebas que terminan esta semana» y «Pagos pendientes» del resumen del v0: `GET plataforma/summary` no las
  entrega (Spec RF-15) y agregarlas es cambiar el núcleo.
- Etiquetas legibles de los eventos de aviso (`etiquetasEvento` del v0): la consola muestra el id del evento.
- Mostrar el enlace de invitación del proveedor `consola` (P4) y una ruta «quién soy» del operador (P1).
- Actualizar `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` con `api.plataforma` (diseño §14, no la Spec).
