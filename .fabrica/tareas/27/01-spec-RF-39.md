# Spec · tarea 27 · RF-39 · Plan y facturación (bloque 5 de la tanda C)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Bloque:** 5/9 «plan y facturación»

## 1. Objetivo
El admin de una empresa, en Configuración → Plan (`/configuracion/plan`) de los dos nichos, ve su plan, el estado de la
cuenta y el uso contra los límites; elige, contrata, cambia, cancela o reanuda el plan y descarga las facturas de sus
cobros. Las otras personas de la empresa ven el plan y el uso sin poder cambiarlos. La pantalla sale de `v0/plan`
adaptada al paquete `@capabase/estructura` y conectada al SDK del núcleo, porque las rutas de cobro (tanda B) ya existen
y hoy ninguna pantalla las usa.

## 2. Contexto (fuentes)
- **Spec §1.9 · RF-39**: plan actual, estado, uso contra límites, elegir o cambiar plan, cancelar y reanudar, contratar
  con redirección a la página de pago del proveedor o instrucciones de pago manual, historial de cobros con descarga de
  factura, «según `v0/plan`». Sin ⚠ en el mapa.
- **Spec §1.9 · RF-34** (paquete, primitivas en `src/ui/` con variables CSS, contenedores que usan el SDK, se adapta
  `v0/` y nunca se copia lo simulado, textos RN-06) y **RF-35** (`/configuracion/plan` montada en los dos nichos):
  bloque 1 de esta tanda.
- **Endpoints que consume** (tanda B #22 y tanda A #18, ya en `dev`; medidos en `capabase_core/src/api/rutas.ts:35-50`):
  Spec **RF-11** (`GET account`: estado, plan, período, días de prueba, uso, límites), **RF-10** (`GET plans`),
  **RF-19** (`GET account/billing-profile`; contratar sin datos completos → 400 «Completa los datos de facturación de tu
  empresa»), **RF-20** (`POST account/subscribe` → `{ tipo: "instrucciones", texto }`), **RF-21** (→ `{ tipo:
  "redirigir", url }`; la vuelta del navegador redirige a `/configuracion/plan?pago=confirmando`,
  `capabase_core/src/api/handler.ts:141`), **RF-22** (`GET account/payments` con fecha, período, monto, estado, folio;
  `GET account/payments/:id/invoice`), **RF-24** (`POST account/change-plan`, `cancel`, `resume`; «Quita personas antes
  de cambiar a este plan»).
- **RN-02** (suspendida: plan disponible), **RN-05** (montos CLP en texto canónico), **RN-06** (textos sobrios, sin «!»
  ni nombres de modelos o proveedores de IA), **RN-07** (sin precio = «A convenir», se contrata solo con cobro manual).
- **ADR-034** (pantallas comunes en `@capabase/estructura`), **ADR-045** (cero términos de rubro en el paquete),
  **ADR-002** (lo común va al núcleo), **ADR-010** (nada se contrata sin la acción de una persona).
- Fuente visual (RF-39 «según `v0/plan`»): `capa_estructura_sass/v0/plan/components/estructura/plan/*.tsx` (textos y
  orden), la composición de `capa_estructura_sass/v0/plan/app/demo/plan/_demo/demo-plan.tsx` (qué diálogo abre cada
  estado y los avisos de éxito) y el prompt del grupo en `capa_estructura_sass/04-prompts-v0.md` §5 (líneas 186-219).
  El aviso «Solo un administrador puede cambiar esto» sale del prompt del grupo `configuracion` (§4, líneas 159-161).
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §7.1 («Un plan sin
  precio … muestra "Contactar" y se activa con cobro manual»), §9.6, §9.8, §13.1 («errores del núcleo tal como vienen»).
- Specs hermanas medidas: `.fabrica/tareas/22/01-spec-RF-24.md` §2 y §8 (deja a RF-39 los botones por estado y el texto
  «El cambio rige desde tu próximo período…») y `.fabrica/tareas/22/01-spec-RF-22.md` §8 (`tieneFactura` del v0 se deduce
  de `folio`). Grep `→ #27` en `.fabrica/tareas/`: sin resultados.
- **Código medido (FA-48), 06-dic-2026:** `capa_estructura_sass/src/` no existe (lo crea el bloque 1);
  `capabase_core/src/client.ts` no tiene ningún método de `account`, `plans` ni `account/payments` (Grep: solo
  `jobs/:id/cancel`, línea 141); las nueve rutas sí están en `rutas.ts` y `handler.ts:178,207-224`; los tipos `Cuenta`,
  `Plan`, `CobroHistorial` y `PerfilFacturacion` ya salen por `@capabase/core/client` (`client-types.ts:1` re-exporta
  `types.ts`); `InicioCobro` vive en `capabase_core/src/cobro/proveedor.ts:15` y no se re-exporta.

## 3. Alcance
**SÍ**
- SDK `@capabase/core/client`: un método por endpoint de RF-39 que falte (`account`, `plans`, `subscribe`, `changePlan`,
  `cancelPlan`, `resumePlan`, `payments`, descargar la factura de un cobro, `billingProfile`) y el tipo de la respuesta de
  contratar. Si un bloque anterior ya agregó uno con el mismo endpoint, se reutiliza (FA-125).
- Componentes por props en el paquete, adaptados de `v0/plan`: tarjeta del plan actual, uso del plan, selector de planes,
  diálogos de contratar, cambiar y cancelar, historial de cobros y aviso de vuelta del pago (más sus etiquetas de estado).
- Un contenedor `/configuracion/plan` que lee `GET account`, `GET plans`, `GET account/payments` y
  `GET account/billing-profile` por el SDK y llama a las mutaciones; después de cada mutación correcta vuelve a leer
  `GET account` (el servidor decide, la pantalla muestra).
- Qué abre cada botón según el estado (demo-plan.tsx:53-59): con la cuenta en `prueba` o `suspendida`, «Elegir este plan»
  abre el diálogo de contratar y «Contactar» (plan sin precio) contrata directo y muestra las instrucciones; con `activa` o
  `pago_pendiente`, el botón de cualquier plan abre el diálogo de cambiar plan.
- «Cancelar plan» solo con `activa` o `pago_pendiente` sin cancelación pendiente; «Reanudar plan» con cancelación pendiente
  (plan-actual.tsx:62-77).
- Estados de carga, vacío y error de cada lectura, con «Reintentar» (estados-lista.tsx); cada acción con su botón
  deshabilitado y el gerundio en vuelo, y el mensaje del núcleo tal como llega si falla.
- Vista de una persona que no es admin (rol `editor` o `lector`, o sesión de soporte con rol efectivo lector): plan y uso,
  aviso «Solo un administrador puede cambiar esto», sin acciones ni historial y sin llamar a las rutas solo de admin (S4).
- La ruta `/configuracion/plan` de cada nicho muestra el contenedor del paquete.
- Textos de la pantalla sin «¡», sin nombres de modelos o proveedores de IA y sin código simulado del v0 (`lib/mock.ts`,
  `esperar`, temporizadores, el interruptor «Simular fallo»).

**NO**
- El marco de Configuración (título, subnavegación, sección Empresa con el formulario de datos de facturación, Equipo):
  RF-38, bloque 4 de esta tanda (Spec §1.9). Desde aquí solo se enlaza a `/configuracion/empresa` y `/configuracion/equipo`.
- `transpilePackages`, `@source`, `matcher`, `package.json`, `pnpm-workspace.yaml` y la configuración de pruebas del
  paquete: RF-34 y RF-35, bloque 1 de esta tanda (Spec §1.9). Si falta algo de eso, se anota como pendiente, no se toca aquí.
- `<FranjaCuenta/>` y la franja «No pudimos cobrar tu plan · Actualizar medio de pago»: RF-40, bloque 6 (Spec §1.9).
- La página pública `/precios` aunque reutilice el selector de planes: RF-42, bloque 8 (Spec §1.9).
- La comprobación de 375 px sin desborde y el `grep` de términos de rubro de todo el paquete: RF-34, bloque 1, y la
  integración (Spec §1.9; plan §4 «Tanda C, sale con»).
- El botón «Actualizar medio de pago» y la alerta `ultimoErrorPago` del v0 (plan-actual.tsx:65-74, 108-125): no hay
  endpoint ni campo en `GET account` (§8, P2).
- Mostrar el plan próximo (`planProximo`) en la tarjeta: el v0 no lo dibuja.
- Cambios en `capabase_core/src/api/**`, `engine/**`, `cobro/**`, `cuentas/**` o `plataforma/**`: las rutas ya existen.
  Si una respuesta no sirve a la pantalla, se anota como pendiente; no se cambia el núcleo en este bloque.
- `capabase_core/docs/CONTRATO-UI.md`: lo pide el diseño §14, no la Spec.
- Dependencias nuevas.

## 4. Archivos a tocar
Las carpetas del paquete (`src/componentes/`, `src/contenedores/`, `src/lib/`) siguen a la recepción; si
`01-spec-RF-34.md` fija otras, estas filas se corrigen antes de construir el bloque (S1).

| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/client.ts` | modificar | métodos del SDK de §3 que falten y el tipo de la respuesta de contratar |
| `capabase_core/test/client-plan.test.ts` | crear | C1–C3 (fetch simulado) |
| `capa_estructura_sass/src/componentes/plan/plan-actual.tsx` | crear | tarjeta del plan actual (desde v0) |
| `capa_estructura_sass/src/componentes/plan/uso-del-plan.tsx` | crear | barras de uso (desde v0) |
| `capa_estructura_sass/src/componentes/plan/selector-de-planes.tsx` | crear | tarjetas de planes (desde v0) |
| `capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx` | crear | diálogo de contratar (desde v0) |
| `capa_estructura_sass/src/componentes/plan/dialogo-cambiar-plan.tsx` | crear | diálogo de cambiar plan (desde v0) |
| `capa_estructura_sass/src/componentes/plan/dialogo-cancelar.tsx` | crear | diálogo de cancelar (desde v0) |
| `capa_estructura_sass/src/componentes/plan/historial-de-cobros.tsx` | crear | tabla y tarjetas de cobros (desde v0) |
| `capa_estructura_sass/src/componentes/plan/aviso-vuelta-pago.tsx` | crear | aviso de `?pago=` (desde v0) |
| `capa_estructura_sass/src/componentes/plan/etiquetas.ts` | crear | etiquetas y clases de estado (desde v0) |
| `capa_estructura_sass/src/componentes/plan/index.ts` | crear | exportaciones del grupo |
| `capa_estructura_sass/src/contenedores/configuracion-plan.tsx` | crear | contenedor con el SDK |
| `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` | crear | C4–C26 (SDK, `sonner` y `next/navigation` simulados) |
| `capa_estructura_sass/src/componentes/comun/alerta.tsx` | crear | solo si el bloque 1 no lo creó; si existe, no se toca |
| `capa_estructura_sass/src/componentes/comun/boton-accion.tsx` | crear | solo si el bloque 1 no lo creó; si existe, no se toca |
| `capa_estructura_sass/src/componentes/comun/use-accion.ts` | crear | solo si el bloque 1 no lo creó; si existe, no se toca |
| `capa_estructura_sass/src/componentes/comun/estados-lista.tsx` | crear | solo si el bloque 1 no lo creó; si existe, no se toca |
| `capa_estructura_sass/src/lib/formato.ts` | crear | `formatoCLP`, `formatoFecha`, `formatoNumero`; solo si el bloque 1 no lo creó |
| `capa_estructura_sass/src/ui/progress.tsx` | crear | primitiva de barra con variables CSS; solo si el bloque 1 no la creó |
| `capa_estructura_sass/src/ui/skeleton.tsx` | crear | primitiva de carga con variables CSS; solo si el bloque 1 no la creó |
| `capausuario_nicho_generico/app/(app)/configuracion/plan/page.tsx` | crear | muestra el contenedor del paquete (si el bloque 1 ya la dejó apuntando a él, no se toca) |
| `capausuario_nicho_juridico/app/(app)/configuracion/plan/page.tsx` | crear | igual que el genérico |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de prueba comunes** (inventados): plan `inicial` «Inicial» (precio `""`, 30 trabajos, 3 personas), `basico`
«Básico» (`"19000"`, 60, 3), `profesional` «Profesional» (`"49000"`, 150, 10), `empresa` «Empresa» (`"190000"`, 1000,
50), todos visibles; `periodoFin` = `"2027-01-05T15:00:00.000Z"`; producto «Producto Prueba» (`api.pack()` simulado);
perfil completo = los seis campos de `PerfilFacturacion` con texto («Empresa Prueba SpA», `11.111.111-1`, «Servicios»,
«Calle Falsa 123», «Santiago», `facturas@ejemplo.cl`). Salvo que el criterio diga otra cosa, la sesión es de rol `admin`.

**SDK** (`capabase_core/test/client-plan.test.ts`, `fetch` simulado con `vi.stubGlobal`):
- **C1** · Dado `fetch` que responde 200 con `{ "items": [<plan profesional>] }` a `GET /api/plans`, `{ "items": [] }` a
  `GET /api/account/payments` y un objeto a `GET /api/account` y `GET /api/account/billing-profile` · Cuando se llaman
  `api.account()`, `api.plans()`, `api.payments()` y `api.billingProfile()` · Entonces cada uno hace un solo `fetch` con
  método `GET` a esa ruta con `credentials: "same-origin"`, `api.plans()` y `api.payments()` resuelven con el arreglo de
  `items` y los otros dos con el objeto recibido
  · **Verifica:** `capabase_core/test/client-plan.test.ts` › «C1 · lecturas del plan»
- **C2** · Dado `fetch` que responde 200 · Cuando se llaman `api.subscribe("profesional")`, `api.changePlan("empresa")`,
  `api.cancelPlan()` y `api.resumePlan()` · Entonces hacen `POST` a `/api/account/subscribe` con cuerpo
  `{"planId":"profesional"}`, a `/api/account/change-plan` con `{"planId":"empresa"}`, a `/api/account/cancel` y a
  `/api/account/resume`; `api.subscribe` resuelve con `{ tipo: "redirigir", url }` o `{ tipo: "instrucciones", texto }`
  tal como llega; y con una respuesta 409 `{"error":"Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan."}`
  rechaza con `ApiError` de `status` 409 y ese `message` literal
  · **Verifica:** `capabase_core/test/client-plan.test.ts` › «C2 · mutaciones del plan»
- **C3** · Dado `fetch` que a `GET /api/account/payments/cob_1/invoice` responde 200 con un PDF (`Content-Type:
  application/pdf`) y a `GET /api/account/payments/cob_2/invoice` responde 404 `{"error":"El cobro no tiene factura"}` ·
  Cuando se pide la factura de `cob_1` y la de `cob_2` con el método del SDK · Entonces la primera resuelve con un `Blob`
  y la segunda rechaza con `ApiError` de `status` 404 y `message` «El cobro no tiene factura»
  · **Verifica:** `capabase_core/test/client-plan.test.ts` › «C3 · factura de un cobro»

**Pantalla** (`capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`, con `@capabase/core/client`, `sonner` y
`next/navigation` simulados; la fecha se muestra en `es-CL`):
- **C4** · Dado `GET account` con `estado: "activa"`, plan Profesional, `periodoFin`, `cancelarAlFinal: false`, uso 12
  trabajos y 4 personas, límites 150 y 10 · Cuando se abre la pantalla · Entonces muestra «Tu plan de Producto Prueba»,
  «Profesional», la insignia «Activo», «$49.000», «al mes», «Próximo cobro el 5 de enero de 2027», «Uso del plan»,
  «Trabajos este mes» con «12 de 150», «Personas» con «4 de 10» y el botón «Cancelar plan»
  · **Verifica:** test › «C4 · cuenta activa»
- **C5** · Dado `estado: "prueba"`, plan Profesional, `pruebaDiasRestantes: 5` · Cuando se abre la pantalla · Entonces
  muestra la insignia «Prueba» y «Te quedan 5 días de prueba», no muestra «Cancelar plan» ni «Reanudar plan», y en el
  selector la tarjeta Profesional tiene «Elegir este plan» (ninguna tarjeta tiene el botón «Tu plan»)
  · **Verifica:** test › «C5 · cuenta en prueba»
- **C6** · Dado uso de 120 trabajos con límite 150 · Cuando se abre la pantalla · Entonces se lee «Estás cerca del límite
  de tu plan.»; y dado uso de 150 con límite 150, se lee «Llegaste al límite de trabajos del mes. Cambia de plan o espera
  al próximo período.»
  · **Verifica:** test › «C6 · uso desde 80 % y al 100 %»
- **C7** · Dado `GET plans` con los cuatro planes y la cuenta `activa` con plan Profesional · Cuando se abre la pantalla ·
  Entonces el título «Planes de Producto Prueba» encabeza cuatro tarjetas en el orden Inicial, Básico, Profesional,
  Empresa; Inicial muestra «A convenir» y el botón «Contactar»; Empresa muestra «$190.000», «al mes», «1.000 trabajos al
  mes», «Hasta 50 personas» y «Elegir este plan»; la de Profesional muestra la insignia y el botón deshabilitado «Tu plan»
  · **Verifica:** test › «C7 · selector de planes»
- **C8** · Dado `estado: "prueba"`, perfil completo y `api.subscribe` que resuelve `{ tipo: "redirigir", url:
  "https://pago.ejemplo.cl/abc" }` · Cuando hace clic en «Elegir este plan» de Profesional y luego en «Continuar al pago» ·
  Entonces el diálogo «Contratar Profesional» muestra «$49.000» en «Monto mensual»; mientras la promesa está pendiente el
  botón dice «Preparando el pago…» y está deshabilitado; `api.subscribe` se llama una vez con `"profesional"`; al
  resolver se llama `window.location.assign("https://pago.ejemplo.cl/abc")` y se lee «Te estamos llevando a la página de
  pago…»
  · **Verifica:** test › «C8 · contratar con redirección»
- **C9** · Dado `estado: "suspendida"`, `motivoSuspension: "cancelacion"`, perfil completo y `api.subscribe` que resuelve
  `{ tipo: "instrucciones", texto: "Transferir a la cuenta de prueba 000" }` · Cuando hace clic en «Elegir este plan» de
  Profesional y en «Continuar al pago» · Entonces el diálogo muestra «Instrucciones de pago», «Transferir a la cuenta de
  prueba 000» y «Te avisaremos por correo cuando registremos tu pago.», y el botón «Entendido» lo cierra
  · **Verifica:** test › «C9 · contratar con instrucciones»
- **C10** · Dado `estado: "prueba"` y `GET account/billing-profile` con `giro: ""` · Cuando hace clic en «Elegir este
  plan» de Profesional · Entonces el diálogo muestra «Completa los datos de facturación de tu empresa para contratar.» y
  un enlace «Completar datos de la empresa» con `href="/configuracion/empresa"`, no muestra «Continuar al pago» y
  `api.subscribe` no se llama
  · **Verifica:** test › «C10 · contratar sin datos de facturación»
- **C11** · Dado `estado: "prueba"`, perfil completo y `api.subscribe` que rechaza con `ApiError(409, "Tu cuenta ya tiene
  un plan contratado. Para cambiarlo usa Cambiar plan.")` · Cuando hace clic en «Continuar al pago» · Entonces el diálogo
  sigue abierto, muestra ese texto literal y el botón vuelve a decir «Continuar al pago» habilitado
  · **Verifica:** test › «C11 · error al contratar»
- **C12** · Dado `estado: "prueba"` y `api.subscribe` que resuelve `{ tipo: "instrucciones", texto: "Te contactaremos para
  coordinar el pago." }` · Cuando hace clic en «Contactar» de Inicial · Entonces mientras la promesa está pendiente ese
  botón dice «Enviando…» y está deshabilitado, `api.subscribe` se llama con `"inicial"` y se abre «Instrucciones de pago»
  con «Te contactaremos para coordinar el pago.»; y si `api.subscribe` rechaza con `ApiError(400, "Completa los datos de
  facturación de tu empresa")`, ese texto se lee en la tarjeta Inicial y el botón vuelve a «Contactar»
  · **Verifica:** test › «C12 · contactar por un plan sin precio»
- **C13** · Dado `estado: "activa"`, plan Profesional, uso 4 personas y `api.changePlan` que resuelve · Cuando hace clic en
  «Elegir este plan» de Empresa y en el botón «Cambiar plan» del diálogo · Entonces el diálogo «Cambiar al plan Empresa»
  muestra «El cambio rige desde tu próximo período (5 de enero de 2027). No se cobran diferencias.», «Plan actual» y
  «Plan nuevo»; en vuelo el botón dice «Cambiando…» y está deshabilitado; `api.changePlan` se llama con `"empresa"`; al
  resolver el diálogo se cierra, `api.account` se llama otra vez y `toast.success` recibe «Programamos el cambio al plan
  Empresa desde el 5 de enero de 2027.»
  · **Verifica:** test › «C13 · cambiar de plan»
- **C14** · Dado `estado: "activa"`, plan Profesional y uso 4 personas · Cuando hace clic en «Elegir este plan» de Básico
  (3 personas) · Entonces el diálogo muestra «Quita personas antes de cambiar a este plan», «Tu empresa tiene 4 personas y
  el plan Básico permite hasta 3.», un enlace «Ir a Miembros» con `href="/configuracion/equipo"` y el botón «Cambiar plan»
  deshabilitado; `api.changePlan` no se llama
  · **Verifica:** test › «C14 · plan con menos personas»
- **C15** · Dado `estado: "activa"` y `api.changePlan` que rechaza con `ApiError(500, "Algo no salió bien. Inténtalo de
  nuevo.")` · Cuando confirma el cambio a Empresa · Entonces el diálogo sigue abierto con ese texto literal y «Cambiar
  plan» vuelve a estar habilitado
  · **Verifica:** test › «C15 · error al cambiar»
- **C16** · Dado `estado: "pago_pendiente"`, plan Profesional, `periodoFin` · Cuando se abre la pantalla y hace clic en
  «Elegir este plan» de Empresa · Entonces la tarjeta muestra la insignia «Pago pendiente», «Período actual hasta el 5 de
  enero de 2027» y «Cancelar plan»; el clic abre «Cambiar al plan Empresa» y no el diálogo de contratar
  · **Verifica:** test › «C16 · pago pendiente»
- **C17** · Dado `estado: "activa"` y `api.cancelPlan` que resuelve, con la segunda lectura de `GET account` igual pero
  `cancelarAlFinal: true` · Cuando hace clic en «Cancelar plan», luego en «Cancelar plan» del diálogo · Entonces el
  diálogo «Cancelar tu plan» muestra «Tu plan seguirá activo hasta el 5 de enero de 2027. Después tu cuenta queda en solo
  lectura: podrás ver y exportar tus datos.» y «Mantener plan»; en vuelo el botón dice «Cancelando…» y está
  deshabilitado; `api.cancelPlan` se llama una vez; al resolver el diálogo se cierra, `toast.success` recibe «Cancelaste
  tu plan. Seguirá activo hasta el fin del período.» y la tarjeta muestra «Tu plan termina el 5 de enero de 2027» y
  «Reanudar plan», sin «Cancelar plan»
  · **Verifica:** test › «C17 · cancelar el plan»
- **C18** · Dado `estado: "activa"`, `cancelarAlFinal: true` y `api.resumePlan` que resuelve · Cuando hace clic en
  «Reanudar plan» · Entonces en vuelo el botón dice «Reanudando…» y está deshabilitado, `api.resumePlan` se llama una
  vez, `api.account` se llama otra vez y `toast.success` recibe «Reanudamos tu plan.»; y si `api.resumePlan` rechaza con
  `ApiError(409, "Tu plan no tiene una cancelación pendiente")`, ese texto se lee junto al botón y vuelve «Reanudar plan»
  · **Verifica:** test › «C18 · reanudar el plan»
- **C19** · Dado `estado: "suspendida"` con `motivoSuspension: "impago"` · Cuando se abre la pantalla · Entonces se leen la
  insignia «Suspendido», «Tu cuenta está suspendida» y «Suspendimos tu cuenta porque no pudimos cobrar tu plan. Actualiza
  tu medio de pago para reactivarla; mientras tanto puedes ver y exportar tus datos.»; no hay botón «Actualizar medio de
  pago» ni «Cancelar plan»
  · **Verifica:** test › «C19 · cuenta suspendida»
- **C20** · Dado `GET account/payments` con `{ id: "cob_1", fecha: "2026-12-01", periodo: "2026-12", monto: "49000",
  estado: "pagado", folio: "F-100" }` y `{ id: "cob_2", fecha: "2026-11-01", periodo: "2026-11", monto: "49000", estado:
  "rechazado" }` · Cuando se abre la pantalla · Entonces bajo «Historial de cobros» se leen «1 de diciembre de 2026»,
  «2026-12», «$49.000», «Pagado», «F-100», «Rechazado» y «Sin factura»; el botón «Descargar factura» aparece para `cob_1`
  y no para `cob_2`
  · **Verifica:** test › «C20 · historial de cobros»
- **C21** · Dado el historial de C20 y la descarga del SDK que rechaza con `ApiError(404, "El cobro no tiene factura")` ·
  Cuando hace clic en «Descargar factura» de `cob_1` · Entonces en vuelo el botón dice «Descargando…» y está
  deshabilitado, el SDK pide la factura de `"cob_1"`, y al rechazar se lee «El cobro no tiene factura» en esa fila y el
  botón vuelve a «Descargar factura»
  · **Verifica:** test › «C21 · descargar factura»
- **C22** · Dado `GET account/payments` vacío · Cuando se abre la pantalla · Entonces se leen «Aún no hay cobros» y «Cuando
  contrates un plan, aquí verás cada cobro y podrás descargar sus facturas.»
  · **Verifica:** test › «C22 · historial vacío»
- **C23** · Dado `api.account` pendiente · Cuando se abre la pantalla · Entonces hay un elemento `role="status"` con
  nombre «Cargando tu plan»; y dado `api.plans` que rechaza con `ApiError(0, "No hay conexión con el servidor. Revisa tu
  conexión e inténtalo de nuevo.")`, se lee ese texto en la sección de planes con un botón «Reintentar» que, al hacer
  clic, llama `api.plans` otra vez
  · **Verifica:** test › «C23 · carga y error de lectura»
- **C24** · Dado `useSearchParams` con `pago=confirmando` · Cuando se abre la pantalla · Entonces un `role="status"` dice
  «Estamos confirmando tu pago. Activaremos tu plan apenas el procesador lo confirme; te avisaremos por correo.»; con
  `pago=error` un `role="alert"` dice «No se pudo completar el pago. Intenta de nuevo o usa otro medio de pago.»; sin
  `pago` no aparece ninguno de los dos
  · **Verifica:** test › «C24 · vuelta de la página de pago»
- **C25** · Dado una sesión con rol `lector` y `estado: "activa"` · Cuando se abre la pantalla · Entonces se leen
  «Profesional», «Uso del plan» y «Solo un administrador puede cambiar esto»; no aparecen «Elegir este plan»,
  «Contactar», «Cancelar plan», «Reanudar plan» ni «Historial de cobros»; `api.payments`, `api.billingProfile` y la
  descarga de facturas no se llaman
  · **Verifica:** test › «C25 · persona que no es admin»
- **C26** · Dado `GET account` con `plan: null` y `limites: null` · Cuando se abre la pantalla · Entonces la pantalla se
  dibuja sin lanzar un error y no muestra «Uso del plan»
  · **Verifica:** test › «C26 · cuenta sin plan en el catálogo»

**Montaje y textos** (comandos; no son vitest porque miden archivos y el build):
- **C27** · Dado el bloque construido · Cuando se corre `grep -l "@capabase/estructura" "capausuario_nicho_generico/app/(app)/configuracion/plan/page.tsx" "capausuario_nicho_juridico/app/(app)/configuracion/plan/page.tsx"` ·
  Entonces imprime las dos rutas; y `pnpm --filter capausuario_nicho_generico typecheck` y
  `pnpm --filter capausuario_nicho_juridico typecheck` terminan con código 0
  · **Verifica:** los tres comandos y su salida
- **C28** · Dado el bloque construido · Cuando se corren `grep -rn --exclude-dir=.fabrica "¡" capa_estructura_sass/src/componentes/plan capa_estructura_sass/src/contenedores/configuracion-plan.tsx`,
  `grep -rniE --exclude-dir=.fabrica "openai|anthropic|claude|gemini|gpt|mistral" capa_estructura_sass/src/componentes/plan capa_estructura_sass/src/contenedores/configuracion-plan.tsx` y
  `grep -rnE --exclude-dir=.fabrica "lib/mock|esperar\(|setTimeout|Simular fallo" --exclude='*.test.tsx' capa_estructura_sass/src/componentes/plan capa_estructura_sass/src/contenedores` ·
  Entonces los tres no imprimen nada (código de salida 1)
  · **Verifica:** los tres comandos (RN-06 y RF-34 «nunca se copia lo simulado»)
- **C29** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/core test` y
  `pnpm --filter @capabase/estructura test` · Entonces ambos terminan con código 0 (incluida la prueba del jurídico del
  núcleo, skill `reglas-proyecto` «revisor-codigo»)
  · **Verifica:** los dos comandos

## 6. Riesgos y supuestos
- **Riesgo de datos:** la pantalla no escribe en la base: llama a rutas del núcleo que ya existen. Pero esas rutas tienen
  efectos irreversibles fuera de la app: contratar con cobro manual avisa por correo a los operadores
  (`cobro/contratar.ts:49-56`) y, con Mercado Pago, contratar, cambiar, cancelar y reanudar llaman a su API
  (`cobro/cambios.ts:85,93,102`). Por eso cada acción pasa por un clic de confirmación en un diálogo (ADR-010) y las
  pruebas simulan el SDK: nunca una llamada real ni a Mercado Pago.
- **Riesgo de seguridad:** el rol lo decide el servidor (403 «Tu rol no permite esta acción» en las rutas de admin,
  `engine/capabase.ts:437-439`); ocultar acciones a quien no es admin es solo presentación. Ningún dato de tarjeta pasa por
  la pantalla (RN-03): contratar redirige a la URL que entrega el núcleo.
- **Nivel esperado del bloque: medio** (más de 400 líneas de código, `frenos.limite_lineas_riesgo`). Ninguna ruta de §4 está
  en la lista alta (`capabase_core/src/client.ts` no está en `riesgo.reglas_proyecto`). Lo subiría a **alto** tocar
  `capabase_core/src/api/**`, `engine/**`, `cobro/**`, `plataforma/**`, `cuentas/**`, cualquier `package.json`, el
  lockfile, `next.config.ts` o `middleware.ts`. La tanda completa sale **alta** por el bloque 1 (RF-35) y nunca entra sola.
- **S1** · La estructura del paquete (`src/ui/`, `src/componentes/comun/`, `src/lib/`, las exportaciones del paquete y su
  configuración de vitest con jsdom y Testing Library) la deja el bloque 1 (Spec §1.9 RF-34; recepción «Archivos
  probables»: «ui, componentes, contenedores»). Si `01-spec-RF-34.md` fija otras carpetas, se corrigen las filas de §4 antes
  de construir, como hizo `.fabrica/tareas/22/01-spec-RF-24.md` S1.
- **S2** · Los componentes importan con rutas relativas del paquete (no el alias `@/` del v0, que en un paquete transpilado
  resuelve contra la app) y las primitivas de `src/ui/` usan solo las variables CSS de RF-34.
- **S3** · Con la cuenta en `prueba` o `suspendida` no se marca ninguna tarjeta como «Tu plan» (C5): el núcleo permite
  contratar el plan actual en esos estados (`cobro/contratar.ts:38-41`, Respuestas RF-20 · P1 y P3 de #22). Si se marcara,
  el plan de prueba no se podría contratar. Pregunta P3.
- **S4** · Quien no es admin ve plan y uso con el aviso del marco de Configuración del v0 (`04-prompts-v0.md` líneas 159-161)
  y no se llaman las rutas solo de admin (`api/handler.ts:214-224`, `engine/capabase.ts:472-507`). Pregunta P1.
- **S5** · `perfilCompleto` = los seis campos de `GET account/billing-profile` con texto tras quitar espacios, la misma regla
  de `exigirPerfilCompleto` (`cuentas/facturacion.ts:12,54`). El servidor igual responde 400 si faltan (C12).
- **S6** · `tieneFactura` del v0 = el cobro trae `folio` (`cobro/historial.ts:24`; `.fabrica/tareas/22/01-spec-RF-22.md` §8).
- **S7** · El botón «Cambiar plan» de la tarjeta del v0 no se muestra: `onAbrirCambiarPlan` es opcional
  (plan-actual.tsx:43-44) y el cambio se hace desde el selector, que abre el diálogo con el plan elegido (demo-plan.tsx:53-59).
- **S8** · Los avisos de éxito (C13, C17, C18) salen de la composición del v0 (demo-plan.tsx:105, 172-176, 187); los de
  contactar y descargar factura del demo no entran porque el resultado ya se ve en pantalla (instrucciones o descarga).
- **S9** · Los textos de `trabajos` del v0 («Trabajos este mes», «trabajos al mes») se dejan tal cual: «trabajo» es el
  nombre del núcleo en Spec RF-12, no un término de rubro.
- **Aviso a la integración (INT-1):** `?pago=confirmando` llega desde `GET cobro/:proveedor/vuelta` (303 a
  `/configuracion/plan?pago=confirmando`, `handler.ts:141`); los enlaces a `/configuracion/empresa` y
  `/configuracion/equipo` dependen de RF-38 (bloque 4).

## 7. Preguntas abiertas
- P1 · Una persona que no es admin (o la sesión de soporte), ¿ve en Plan solo la tarjeta y el uso con «Solo un
  administrador puede cambiar esto», sin selector ni historial (S4)? · **Bloquea:** no (S4) · **Se resuelve con:** Spec
  RF-39 y RF-38 (no dicen qué ve cada rol en Plan); respuesta de smorales-ia.
- P2 · Con la cuenta en `pago_pendiente` o `suspendida (impago)`, ¿qué hace «Actualizar medio de pago» (franja de RF-11 y
  botón del v0)? No hay endpoint para eso ni campo `ultimoErrorPago` en `GET account`; hoy se deja fuera · **Bloquea:**
  no · **Se resuelve con:** Spec RF-39 y RF-23; respuesta de smorales-ia (si se quiere, es una RF nueva del núcleo).
- P3 · En `prueba` y `suspendida`, ¿el selector deja contratar también el plan de la cuenta, sin marcarlo «Tu plan» (S3)?
  · **Bloquea:** no (S3) · **Se resuelve con:** Spec RF-39 y Respuestas RF-20 · P1 y P3 de #22; respuesta de smorales-ia.

## 8. Fuera de la Spec
- «Actualizar medio de pago» y la alerta «No pudimos cobrar tu plan: {motivo}» del v0 (plan-actual.tsx:65-74, 120-124;
  `04-prompts-v0.md` línea 195-196): RF-39 no los lista y el núcleo no tiene ruta ni campo (P2).
- Mostrar el plan próximo tras un cambio: `GET account` lo trae (`planProximo`) pero el v0 no lo dibuja.
- Agregar las rutas al contrato `capabase_core/docs/CONTRATO-UI.md`: lo pide el diseño §14, no la Spec.
