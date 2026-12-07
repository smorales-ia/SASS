# Spec · bloque 5/9 · plan y facturación (tarea 27)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-39 · C1». -->

- **Bloque:** 5/9 · **RF:** RF-39 · **Base:** no

---

<!-- 01-spec-RF-39.md -->
# Spec · tarea 27 · RF-39 · Plan y facturación (bloque 5 de la tanda C)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Bloque:** 5/9 «plan y facturación»
- **Rehecha con las Respuestas del issue** (`issue.md` §Respuestas, 06-12): RF-39 · P1, P2 y P3; RF-34 · P1; RF-36 · P2;
  RF-38 · P2; INT-1 · P1, P2 y P3. Cada criterio que sale de una respuesta lo dice con `**Respuesta:**`.

## 1. Objetivo
El admin de una empresa, en Configuración → Plan (`/configuracion/plan`) de los dos nichos, ve su plan, el estado de la
cuenta y el uso contra los límites; elige, contrata, cambia, cancela o reanuda el plan y descarga las facturas de sus
cobros. Las demás personas de la empresa ven el plan y el uso, sin acciones. La pantalla sale de `v0/plan` adaptada al
paquete `@capabase/estructura`, dentro del marco de Configuración, y conectada al SDK del núcleo: las rutas de cobro
(tanda B) ya existen y hoy ninguna pantalla las usa.

## 2. Contexto (fuentes)
- **Spec §1.9 · RF-39**: plan actual, estado, uso contra límites, elegir o cambiar plan, cancelar y reanudar, contratar
  con redirección a la página de pago del proveedor o instrucciones de pago manual, historial de cobros con descarga de
  factura, «según `v0/plan`». Sin ⚠ en el mapa.
- **Spec §1.9 · RF-34** (paquete, primitivas en `src/ui/` con variables CSS, contenedores que usan el SDK, se adapta
  `v0/` y nunca se copia lo simulado, textos RN-06), **RF-35** (`/configuracion/plan` montada en los dos nichos) y
  **RF-38** (Plan es una sección de Configuración): bloques 1 y 4 de esta tanda.
- **Endpoints que consume** (tanda B #22 y tanda A #18, ya en `dev`; medidos en `capabase_core/src/api/rutas.ts:35-50` y
  `handler.ts:178,207-224`): Spec **RF-11** (`GET account`), **RF-10** (`GET plans`), **RF-19**
  (`GET account/billing-profile`; contratar sin datos completos → 400 «Completa los datos de facturación de tu empresa»),
  **RF-20** (`POST account/subscribe` → `{ tipo: "instrucciones", texto }`), **RF-21** (→ `{ tipo: "redirigir", url }`;
  la vuelta del navegador redirige a `/configuracion/plan?pago=confirmando`, `handler.ts:141`), **RF-22**
  (`GET account/payments` → `{ items }` con fecha, período, monto, estado, folio; `GET account/payments/:id/invoice` →
  PDF), **RF-24** (`POST account/change-plan`, `cancel`, `resume`).
- **RN-02** (suspendida: plan disponible), **RN-05** (montos CLP en texto canónico), **RN-06** (textos sobrios, sin «!»
  ni nombres de modelos o proveedores de IA), **RN-07** (sin precio = «A convenir», se contrata solo con cobro manual).
- **ADR-034** (pantallas comunes en `@capabase/estructura`), **ADR-045** (cero términos de rubro en el paquete),
  **ADR-002** (lo común va al núcleo), **ADR-010** (nada se contrata sin la acción de una persona).
- **Respuestas** (`issue.md` §Respuestas): **RF-39 · P1** (se acepta la vista de quien no es admin: plan y uso con el
  aviso del marco, sin acciones ni historial), **RF-39 · P2** («Actualizar medio de pago» queda fuera de esta tanda y va a
  un issue de seguimiento del núcleo), **RF-39 · P3** (en `prueba` y `suspendida` ninguna tarjeta es «Tu plan»),
  **RF-34 · P1** (variables de color permitidas; texto sobre `--destructive` con `text-background`), **RF-36 · P2**
  (`GET plans` suma `diasPrueba` en el bloque 2), **RF-38 · P2** (el menú de Configuración acepta entradas extra del
  nicho), **INT-1 · P1** (la página del nicho importa su pantalla del paquete y la exporta, pasando solo valores del
  nicho), **INT-1 · P2** (jsdom y Testing Library los suma el bloque 1), **INT-1 · P3** (`src/comun/` y
  `src/lib/formato.ts` como única ubicación de lo compartido).
- Fuente visual (RF-39 «según `v0/plan`»): `capa_estructura_sass/v0/plan/components/estructura/plan/*.tsx` (textos y
  orden), `capa_estructura_sass/v0/plan/app/demo/plan/_demo/demo-plan.tsx` (qué diálogo abre cada estado, líneas 53-59, y
  los avisos de éxito, líneas 105, 172-176, 187), el prompt del grupo en `capa_estructura_sass/04-prompts-v0.md` §5
  (líneas 186-219) y el aviso «Solo un administrador puede cambiar esto.» del marco
  (`v0/configuracion/components/estructura/configuracion/configuracion-marco.tsx:84`; prompt §4, líneas 159-161).
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §7.1, §9.6, §9.8,
  §13.1 («errores del núcleo tal como vienen»).
- Specs hermanas medidas: `01-spec-RF-35.md` (crea `src/rutas/configuracion-plan.tsx` con `notFound()` y las dos páginas
  de nicho; su S2: cada bloque llena su módulo de `src/rutas/`), `01-spec-RF-38.md` (crea `ConfiguracionMarco` con
  `seccionActiva` y `puedeEditar`, C4-C5, y suma `api.account()` y `api.billingProfile()` al SDK, §2), `01-spec-RF-36.md`
  (bloque 2, crea `src/comun/`), `01-spec-RF-42.md` (reutiliza `api.plans()`), `01-spec-INT-1.md` (C4: Plan dentro del
  marco); de #22, `01-spec-RF-24.md` §2 y §8 y `01-spec-RF-22.md` §8. Grep `→ #27` en las specs de otras tareas: sin
  resultados.
- **Código medido (FA-48), 06-dic-2026:** `capa_estructura_sass/src/` no existe (lo crea el bloque 1);
  `capabase_core/src/client.ts` no tiene métodos de `account`, `plans` ni `account/payments` (el único `cancel` es
  `jobs/:id/cancel`, línea 141) y su `request` siempre lee JSON (línea 64), por lo que la factura PDF necesita otra
  lectura; `GET plans` responde hoy `{ items }` (`handler.ts:178`); los tipos `Cuenta`, `Plan`, `CobroHistorial` y
  `PerfilFacturacion` salen por `@capabase/core/client` (`client-types.ts` re-exporta `types.ts`); `InicioCobro` vive en
  `capabase_core/src/cobro/proveedor.ts:15` y no se re-exporta; los dos nichos ya montan un `Toaster` de `sonner`
  (genérico `app/layout.tsx:27`; jurídico `components/providers.tsx`) y tienen el script `typecheck`.

## 3. Alcance
**SÍ**
- SDK `@capabase/core/client`: `api.payments()`, `api.subscribe(planId)`, `api.changePlan(planId)`, `api.cancelPlan()`,
  `api.resumePlan()`, la descarga de la factura de un cobro (resuelve con un `Blob`) y el tipo de la respuesta de
  contratar. `api.account()`, `api.billingProfile()` (bloque 4) y `api.plans()` (bloque 2, con `diasPrueba`) se reutilizan
  tal como estén; solo se crean si faltan (FA-125).
- Componentes por props en el paquete, adaptados de `v0/plan`: tarjeta del plan actual, uso del plan, selector de planes,
  diálogos de contratar, cambiar y cancelar, historial de cobros, aviso de vuelta del pago y sus etiquetas de estado.
- Un contenedor que lee `GET auth/me`, `GET pack`, `GET account`, `GET plans` y, solo para el admin,
  `GET account/payments` y `GET account/billing-profile`, y llama a las mutaciones; después de cada mutación correcta vuelve
  a leer `GET account` (el servidor decide, la pantalla muestra).
- La pantalla va dentro del marco de Configuración de RF-38 con «Plan» como sección activa, con la nota «Solo un
  administrador puede cambiar esto.» para quien no es admin y con las mismas entradas extra del menú que el nicho pasa a las
  demás secciones (Respuestas RF-39 · P1 y RF-38 · P2).
- Qué abre cada botón según el estado (demo-plan.tsx:53-59): con la cuenta en `prueba` o `suspendida`, «Elegir este plan»
  abre el diálogo de contratar y «Contactar» (plan sin precio) contrata directo y muestra las instrucciones; con `activa` o
  `pago_pendiente`, el botón de cualquier plan abre el diálogo de cambiar plan. En `prueba` y `suspendida` ninguna tarjeta
  es «Tu plan» (Respuesta RF-39 · P3).
- «Cancelar plan» solo con `activa` o `pago_pendiente` sin cancelación pendiente; «Reanudar plan» con cancelación
  pendiente (plan-actual.tsx:62-77).
- Estados de carga, vacío y error de cada lectura, con «Reintentar» (estados-lista.tsx); cada acción con su botón
  deshabilitado y el gerundio en vuelo, y el mensaje del núcleo tal como llega si falla.
- Vista de una persona que no es admin (rol `editor` o `lector`; la sesión de soporte es `lector`, `types.ts:528`): plan y
  uso con la nota del marco, sin selector, acciones ni historial, y sin llamar a las rutas solo de admin (Respuesta
  RF-39 · P1).
- El módulo `src/rutas/configuracion-plan.tsx` muestra la pantalla (RF-35 S2); la página `/configuracion/plan` de cada
  nicho la importa del paquete pasando solo valores del nicho, los mismos que pasa su página `/configuracion/perfil`
  (Respuesta INT-1 · P1).
- Colores solo con las variables permitidas: nada de `--destructive-foreground`, `--warning-foreground`,
  `--success-foreground`, `--popover`, `--accent` ni `--secondary`; texto sobre `--primary` con `text-primary-foreground` y
  sobre `--destructive` con `text-background` (Respuesta RF-34 · P1).
- Lo compartido va a una sola ubicación: `useAccion`, el botón con gerundio y las piezas comunes en `src/comun/`; los
  formatos en `src/lib/formato.ts`. Lo que ya dejó un bloque anterior se reutiliza sin cambiar su API; lo que falta se crea
  ahí (Respuesta INT-1 · P3).
- Textos de la pantalla sin «¡», sin nombres de modelos o proveedores de IA, sin términos de rubro y sin código simulado
  del v0 (`lib/mock.ts`, `esperar`, temporizadores, el interruptor «Simular fallo»).

**NO**
- El marco de Configuración en sí (título, subnavegación, nota de solo admin, entradas extra), la sección Empresa con el
  formulario de datos de facturación y Equipo: RF-38, bloque 4 de esta tanda (Spec §1.9). Aquí solo se usa el marco y se
  enlaza a `/configuracion/empresa` y `/configuracion/equipo`.
- `transpilePackages`, `@source`, `matcher`, la redirección a `/entrar?volver=<ruta>` (Respuesta RF-35 · P1), cualquier
  `package.json`, `pnpm-workspace.yaml`, el lockfile y la configuración de pruebas del paquete con jsdom y Testing
  Library: RF-34 y RF-35, bloque 1 de esta tanda (Spec §1.9; Respuesta INT-1 · P2). Si falta algo de eso, se anota como
  pendiente; no se toca aquí.
- `<FranjaCuenta/>`, la franja de `pago_pendiente` que enlaza a Plan y la franja de cuota: RF-40, bloque 6 (Spec §1.9;
  Respuestas RF-39 · P2 y RF-40 · P1).
- «Actualizar medio de pago» (botón de la tarjeta y de la alerta de suspensión) y la alerta `ultimoErrorPago` del v0
  (plan-actual.tsx:65-74, 108-125): van a un issue de seguimiento del núcleo (Respuesta RF-39 · P2).
- La página pública `/precios` aunque reutilice el selector de planes: RF-42, bloque 8 (Spec §1.9).
- `diasPrueba` en `GET plans` y su método del SDK: RF-36, bloque 2 (Respuesta RF-36 · P2). Este bloque no lo muestra.
- La comprobación de 375 px sin desborde y el `grep` de términos de rubro de todo el paquete: RF-34 y la integración (Spec
  §1.9; plan §4 «Tanda C, sale con»). Aquí el grep cubre solo los archivos del bloque (C30).
- Mostrar el plan próximo (`planProximo`) en la tarjeta: el v0 no lo dibuja.
- Cambios en `capabase_core/src/api/**`, `engine/**`, `cobro/**`, `cuentas/**` o `plataforma/**`: las rutas ya existen.
  Si una respuesta no sirve a la pantalla, se anota como pendiente.
- `capabase_core/docs/CONTRATO-UI.md`: lo pide el diseño §14, no RF-39.
- Las demás páginas de los nichos y las primitivas de `src/ui/` salvo lo que dice §4. Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/client.ts` | modificar | métodos del SDK de §3 que falten y el tipo de la respuesta de contratar |
| `capabase_core/test/client-plan.test.ts` | crear | C1–C3 (`fetch` simulado) |
| `capa_estructura_sass/src/componentes/plan/plan-actual.tsx` | crear | tarjeta del plan actual (desde v0) |
| `capa_estructura_sass/src/componentes/plan/uso-del-plan.tsx` | crear | barras de uso (desde v0) |
| `capa_estructura_sass/src/componentes/plan/selector-de-planes.tsx` | crear | tarjetas de planes (desde v0) |
| `capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx` | crear | diálogo de contratar (desde v0) |
| `capa_estructura_sass/src/componentes/plan/dialogo-cambiar-plan.tsx` | crear | diálogo de cambiar plan (desde v0) |
| `capa_estructura_sass/src/componentes/plan/dialogo-cancelar.tsx` | crear | diálogo de cancelar (desde v0) |
| `capa_estructura_sass/src/componentes/plan/historial-de-cobros.tsx` | crear | tabla y tarjetas de cobros (desde v0) |
| `capa_estructura_sass/src/componentes/plan/aviso-vuelta-pago.tsx` | crear | aviso de `?pago=` (desde v0) |
| `capa_estructura_sass/src/componentes/plan/etiquetas.ts` | crear | etiquetas y clases de estado (desde v0, con los colores de C31) |
| `capa_estructura_sass/src/componentes/plan/index.ts` | crear | exportaciones del grupo |
| `capa_estructura_sass/src/contenedores/configuracion-plan.tsx` | crear | contenedor con el SDK, dentro de `ConfiguracionMarco` |
| `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` | crear | C4–C28 (jsdom; SDK, `sonner` y `next/navigation` simulados) |
| `capa_estructura_sass/src/rutas/configuracion-plan.tsx` | modificar | (lo crea el bloque 1 con `notFound()`) muestra la pantalla de Plan |
| `capa_estructura_sass/src/comun/use-accion.ts` | modificar | lo crea el bloque 2: se reutiliza; solo se suma lo que falte, sin cambiar lo existente |
| `capa_estructura_sass/src/comun/piezas.tsx` | modificar | lo crea el bloque 2 (`BotonAccion`, `MensajeError`): se reutiliza; solo se suma lo que falte |
| `capa_estructura_sass/src/comun/alerta.tsx` | crear | `Alerta` con tono, título y acciones (v0 `comun/alerta.tsx`), solo si `src/comun/` no la tiene |
| `capa_estructura_sass/src/comun/estados-lista.tsx` | crear | `EstadoVacio` y `EstadoError` con «Reintentar» (v0), solo si `src/comun/` no los tiene |
| `capa_estructura_sass/src/lib/formato.ts` | modificar | (lo crea un bloque anterior) suma `formatoCLP`, `formatoFecha` y `formatoNumero` de v0 si faltan; si no existe, se crea |
| `capa_estructura_sass/src/ui/progress.tsx` | modificar | solo si le falta cómo dar el color del indicador (v0 `indicatorClassName`), sin otra variable de color |
| `capausuario_nicho_generico/app/(app)/configuracion/plan/page.tsx` | modificar | solo si su página `/configuracion/perfil` pasa valores del nicho a la pantalla: esta pasa los mismos |
| `capausuario_nicho_juridico/app/(app)/configuracion/plan/page.tsx` | modificar | igual que el genérico |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de prueba comunes** (inventados): plan `inicial` «Inicial» (precio `""`, 30 trabajos, 3 personas, orden 1),
`basico` «Básico» (`"19000"`, 60, 3, orden 2), `profesional` «Profesional» (`"49000"`, 150, 10, orden 3), `empresa`
«Empresa» (`"190000"`, 1000, 50, orden 4), todos visibles; `periodoFin` = `"2027-01-05T15:00:00.000Z"`; producto «Producto
Prueba» (`api.pack()` simulado); perfil completo = los seis campos de `PerfilFacturacion` con texto («Empresa Prueba SpA»,
`11.111.111-1`, «Servicios», «Calle Falsa 123», «Santiago», `facturas@ejemplo.cl`). Salvo que el criterio diga otra cosa,
`api.me()` resuelve una persona «Persona Prueba» con `role: "admin"` y sin `soporte`.

**SDK** (`capabase_core/test/client-plan.test.ts`, `fetch` simulado con `vi.stubGlobal`):
- **C1** · Dado `fetch` que responde 200 con `{ "items": [<cobro>] }` a `GET /api/account/payments` y con un objeto a
  `GET /api/account`, `GET /api/plans` y `GET /api/account/billing-profile` · Cuando se llaman `api.account()`,
  `api.plans()`, `api.payments()` y `api.billingProfile()` · Entonces cada uno hace un solo `fetch` a esa ruta, con método
  `GET` (o sin método) y `credentials: "same-origin"`, y `api.payments()` resuelve con el arreglo de `items`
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
  de tipo `application/pdf` y la segunda rechaza con `ApiError` de `status` 404 y `message` «El cobro no tiene factura»
  · **Verifica:** `capabase_core/test/client-plan.test.ts` › «C3 · factura de un cobro»

**Pantalla** (`capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`, entorno jsdom con Testing Library, con
`@capabase/core/client`, `sonner` y `next/navigation` simulados; la fecha se muestra en `es-CL`):
- **C4** · Dado `GET account` con `estado: "activa"`, plan Profesional, `periodoFin`, `cancelarAlFinal: false`, uso 12
  trabajos y 4 personas, límites 150 y 10 · Cuando se abre la pantalla · Entonces muestra «Tu plan de Producto Prueba»,
  «Profesional», la insignia «Activo», «$49.000», «al mes», «Próximo cobro el 5 de enero de 2027», «Uso del plan»,
  «Trabajos este mes» con «12 de 150», «Personas» con «4 de 10» y el botón «Cancelar plan»; no hay botón «Cambiar plan» en
  la tarjeta (el cambio se hace desde el selector, demo-plan.tsx:53-59)
  · **Verifica:** test › «C4 · cuenta activa»
- **C5** · Dado `estado: "prueba"`, plan Profesional, `pruebaDiasRestantes: 5` · Cuando se abre la pantalla · Entonces
  muestra la insignia «Prueba» y «Te quedan 5 días de prueba», no muestra «Cancelar plan» ni «Reanudar plan», la tarjeta
  Profesional del selector tiene «Elegir este plan» y ninguna tarjeta tiene la insignia ni el botón «Tu plan»; con
  `estado: "suspendida"` y plan Profesional, tampoco hay «Tu plan» y Profesional tiene «Elegir este plan»
  · **Respuesta:** issue.md §Respuestas RF-39 · P3
  · **Verifica:** test › «C5 · prueba y suspendida sin Tu plan»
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
  enero de 2027» y «Cancelar plan», sin un botón «Actualizar medio de pago»; el clic abre «Cambiar al plan Empresa» y no el
  diálogo de contratar
  · **Respuesta:** issue.md §Respuestas RF-39 · P2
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
  · **Respuesta:** issue.md §Respuestas RF-39 · P2
  · **Verifica:** test › «C19 · cuenta suspendida»
- **C20** · Dado `GET account/payments` con `{ id: "cob_1", fecha: "2026-12-01", periodo: "2026-12", monto: "49000",
  estado: "pagado", folio: "F-100" }` y `{ id: "cob_2", fecha: "2026-11-01", periodo: "2026-11", monto: "49000", estado:
  "rechazado" }` · Cuando se abre la pantalla · Entonces bajo «Historial de cobros» se leen «1 de diciembre de 2026»,
  «2026-12», «$49.000», «Pagado», «F-100», «Rechazado» y «Sin factura»; el botón «Descargar factura» aparece para `cob_1`
  y no para `cob_2`
  · **Verifica:** test › «C20 · historial de cobros»
- **C21** · Dado el historial de C20 y la descarga del SDK pendiente · Cuando hace clic en «Descargar factura» de `cob_1` ·
  Entonces en vuelo el botón dice «Descargando…» y está deshabilitado y el SDK pide la factura de `"cob_1"`; si resuelve con
  un `Blob`, `URL.createObjectURL` (simulado) recibe ese `Blob`; si rechaza con `ApiError(404, "El cobro no tiene
  factura")`, se lee «El cobro no tiene factura» en esa fila; en los dos casos el botón vuelve a «Descargar factura»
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
- **C25** · Dado `api.me()` con `role: "lector"` y `soporte: { operador: "Operador Prueba", hasta: <fecha> }`, y en otro caso
  con `role: "editor"` sin `soporte`, ambos con `estado: "activa"` · Cuando se abre la pantalla · Entonces se leen
  «Profesional», «Uso del plan» y una nota `role="note"` con «Solo un administrador puede cambiar esto.»; no aparecen
  «Planes de Producto Prueba», «Elegir este plan», «Contactar», «Cancelar plan», «Reanudar plan» ni «Historial de
  cobros»; `api.payments`, `api.billingProfile` y la descarga de facturas no se llaman
  · **Respuesta:** issue.md §Respuestas RF-39 · P1
  · **Verifica:** test › «C25 · persona que no es admin»
- **C26** · Dado `GET account` con `plan: null` y `limites: null` · Cuando se abre la pantalla · Entonces la pantalla se
  dibuja sin lanzar un error y no muestra «Uso del plan»
  · **Verifica:** test › «C26 · cuenta sin plan en el catálogo»
- **C27** · Dado la sesión de admin y las entradas extra del menú de Configuración que fija RF-38 para los valores del
  nicho, con una entrada «Documentos» → `/configuracion/documentos` · Cuando se abre la pantalla · Entonces se ve el
  encabezado «Configuración», el enlace «Plan» con `href="/configuracion/plan"` es el único con `aria-current="page"`, el
  menú tiene un enlace «Documentos» con `href="/configuracion/documentos"` y no hay nota «Solo un administrador puede
  cambiar esto.»
  · **Respuesta:** issue.md §Respuestas RF-38 · P2 y RF-39 · P1
  · **Verifica:** test › «C27 · dentro del marco de Configuración»
- **C28** · Dado el `default` de `capa_estructura_sass/src/rutas/configuracion-plan.tsx` y el SDK con promesas pendientes ·
  Cuando se dibuja en la prueba · Entonces no llama a `notFound()` y hay un `role="status"` con nombre «Cargando tu plan»
  · **Verifica:** test › «C28 · módulo de ruta de Plan»

**Montaje, textos y reglas del paquete** (comandos; no son vitest porque miden archivos y el build):
- **C29** · Dado el bloque construido · Cuando se corren
  `grep -l "@capabase/estructura" "capausuario_nicho_generico/app/(app)/configuracion/plan/page.tsx" "capausuario_nicho_juridico/app/(app)/configuracion/plan/page.tsx"`,
  `pnpm --filter capausuario_nicho_generico typecheck` y `pnpm --filter capausuario_nicho_juridico typecheck` ·
  Entonces el `grep` imprime las dos rutas, los dos typecheck terminan con código 0, y en cada nicho la página de Plan pasa
  a la pantalla del paquete los mismos valores del nicho (mismo nombre de prop y mismo valor) que su página
  `app/(app)/configuracion/perfil/page.tsx`, o ninguno si esa no pasa ninguno
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** los tres comandos y la lectura de las cuatro páginas
- **C30** · Dado el bloque construido · Cuando se corren
  `grep -rn --exclude-dir=.fabrica "¡" capa_estructura_sass/src/componentes/plan capa_estructura_sass/src/contenedores/configuracion-plan.tsx`,
  `grep -rniE --exclude-dir=.fabrica "openai|anthropic|claude|gemini|gpt|mistral" capa_estructura_sass/src/componentes/plan capa_estructura_sass/src/contenedores/configuracion-plan.tsx`,
  `grep -rnE --exclude-dir=.fabrica --exclude='*.test.tsx' "lib/mock|esperar\(|setTimeout|Simular fallo" capa_estructura_sass/src/componentes/plan capa_estructura_sass/src/contenedores/configuracion-plan.tsx capa_estructura_sass/src/rutas/configuracion-plan.tsx` y
  `grep -rniE --exclude-dir=.fabrica "notar|escritura|abogad|jur[ií]dic|compraventa|inmobiliari|m[ée]dic|paciente" capa_estructura_sass/src/componentes/plan capa_estructura_sass/src/contenedores/configuracion-plan.tsx` ·
  Entonces los cuatro no imprimen nada (código de salida 1)
  · **Verifica:** los cuatro comandos (RN-06, RF-34 «nunca se copia lo simulado», ADR-045)
- **C31** · Dado el bloque construido · Cuando se corre
  `grep -rnE --exclude-dir=.fabrica "(destructive|warning|success)-foreground|(bg|text|border|ring)-(popover|accent|secondary)\b|(bg|text|border)-(white|black)\b|#[0-9a-fA-F]{3,8}\b" capa_estructura_sass/src/componentes/plan capa_estructura_sass/src/contenedores/configuracion-plan.tsx` ·
  Entonces no imprime nada (código de salida 1), y las líneas que este bloque agregue en `capa_estructura_sass/src/comun/`
  tampoco tienen esas clases (el auditor pasa el mismo patrón por esas líneas del diff). Hoy, sobre
  `capa_estructura_sass/v0/plan/components/estructura`, el mismo patrón encuentra las tres clases de `etiquetas.ts:12-14`
  (`text-success-foreground`, `text-warning-foreground`, `text-destructive-foreground`): el v0 se adapta
  · **Respuesta:** issue.md §Respuestas RF-34 · P1
  · **Verifica:** el comando y su salida vacía
- **C32** · Dado el bloque construido · Cuando se corre
  `grep -rnE --exclude-dir=.fabrica --exclude='*.test.ts' --exclude='*.test.tsx' "(function|const) (useAccion|BotonAccion|formatoCLP|formatoFecha|formatoNumero)\b" capa_estructura_sass/src` ·
  Entonces cada uno de los cinco nombres aparece en una sola línea; las de `useAccion` y `BotonAccion` están en archivos de
  `capa_estructura_sass/src/comun/` y las de los tres formatos en `capa_estructura_sass/src/lib/formato.ts`
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** el comando y su salida
- **C33** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/core test` y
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
  `engine/capabase.ts:437-439`; `handler.ts:215,219`); ocultar acciones a quien no es admin es solo presentación. Ningún
  dato de tarjeta pasa por la pantalla (RN-03): contratar redirige a la URL que entrega el núcleo.
- **Nivel esperado del bloque: medio** (más de `frenos.limite_lineas_riesgo` líneas de código). Ninguna ruta de §4 está en
  la lista alta: `capabase_core/src/client.ts` no está en `riesgo.reglas_proyecto` ni bajo `engine/**`, `auth/**` o
  `api/**`, y las páginas de nicho no son `app/api/**`. Lo subiría a **alto** tocar `capabase_core/src/api/**`,
  `engine/**`, `auth/**`, `cobro/**`, cualquier `package.json`, el lockfile, `next.config.ts` o `middleware.ts`. La tanda
  completa sale **alta** por el bloque 1 (RF-35) y nunca entra sola.
- **S1** · El bloque 1 deja el paquete con `src/ui/` (incluidas `badge`, `button`, `dialog`, `progress`, `skeleton` y
  `table`, `01-spec-RF-34.md` §4), `src/rutas/configuracion-plan.tsx` y las dos páginas de nicho (`01-spec-RF-35.md` §4),
  y las pruebas del paquete con jsdom, `@testing-library/react` y `@testing-library/user-event` (Respuesta INT-1 · P2). El
  bloque 2 deja `src/comun/use-accion.ts` y `src/comun/piezas.tsx` (`01-spec-RF-36.md` §4) y el bloque 4
  `ConfiguracionMarco`, `api.account()` y `api.billingProfile()` (`01-spec-RF-38.md` §2 y §4). Si al construir un nombre o
  una ruta de esas specs cambió (las specs de la tanda se rehacen con las Respuestas), se usa el que dejó el bloque
  anterior y las filas de §4 se corrigen antes de construir.
- **S2** · Los componentes importan con rutas relativas del paquete (no el alias `@/` del v0, que en un paquete transpilado
  resuelve contra la app).
- **S3** · `perfilCompleto` = los seis campos de `GET account/billing-profile` con texto tras quitar espacios, la misma regla
  de `exigirPerfilCompleto` (`cuentas/facturacion.ts:12,54`). El servidor igual responde 400 si faltan (C12).
- **S4** · `tieneFactura` del v0 = el cobro trae `folio` (`cobro/historial.ts:24`; `01-spec-RF-22.md` §8 de #22).
- **S5** · El botón «Cambiar plan» de la tarjeta del v0 no se muestra: `onAbrirCambiarPlan` es opcional
  (plan-actual.tsx:43-44) y el cambio se hace desde el selector, que abre el diálogo con el plan elegido (demo-plan.tsx:53-59).
- **S6** · Los avisos de éxito (C13, C17, C18) salen de la composición del v0 (demo-plan.tsx:105, 172-176, 187); los de
  contactar y descargar factura del demo no entran porque el resultado ya se ve en pantalla (instrucciones o descarga).
- **S7** · Los textos de `trabajos` del v0 («Trabajos este mes», «trabajos al mes») se dejan tal cual: «trabajo» es el
  nombre del núcleo en Spec RF-12, no un término de rubro (y así lo usa Respuesta RF-40 · P1).
- **S8** · El texto de suspensión por impago (C19) es el del v0 (`plan-actual.tsx:17-18`) aunque nombre «Actualiza tu medio
  de pago» sin un botón en esta tanda: Respuesta RF-39 · P2 deja fuera solo la acción. Ver §7 P1.
- **S9** · El contenedor lee `?pago=` con `useSearchParams`; el módulo de ruta lo envuelve en `Suspense` para que
  `next build` no falle al prerenderizar (Next 15). El `default` del módulo es un componente síncrono para poder dibujarlo
  en la prueba (C28).
- **S10** · Los avisos de `sonner` del paquete se ven por el `Toaster` que ya monta cada nicho (genérico `app/layout.tsx:27`;
  jurídico `components/providers.tsx`), con una sola copia de `sonner` en el workspace; si quedaran dos copias, los avisos
  no se verían y se anota como pendiente para INT-1 (no se suma un `Toaster` aquí).
- **Aviso a la integración (INT-1):** `?pago=confirmando` llega desde `GET cobro/:proveedor/vuelta` (303 a
  `/configuracion/plan?pago=confirmando`, `handler.ts:141`), y con la sesión vencida pasa por `/entrar?volver=` (Respuesta
  RF-35 · P1, bloque 1). Este bloque ya dibuja Plan dentro de `ConfiguracionMarco` con «Plan» activa, que es lo que mide
  `01-spec-INT-1.md` C4: INT-1 no necesita volver a tocar `src/rutas/configuracion-plan.tsx` para eso.

## 7. Preguntas abiertas
- P1 · Con la cuenta suspendida por impago, ¿se mantiene el texto del v0 «… Actualiza tu medio de pago para reactivarla;
  mientras tanto puedes ver y exportar tus datos.» aunque la pantalla no tenga todavía ese botón (S8)? · **Bloquea:** no
  (se deja el texto del v0; cambiarlo solo cambia C19) · **Se resuelve con:** Respuesta RF-39 · P2 (deja fuera la acción,
  no dice el texto) y `v0/plan/components/estructura/plan/plan-actual.tsx:17-18`; respuesta de smorales-ia.

## 8. Fuera de la Spec
- «Actualizar medio de pago» y la alerta «No pudimos cobrar tu plan: {motivo}» del v0 (plan-actual.tsx:65-74, 120-124;
  `04-prompts-v0.md` líneas 195-196): RF-39 no los lista y el núcleo no tiene ruta ni campo; van a un issue de
  seguimiento del núcleo (Respuesta RF-39 · P2).
- Mostrar el plan próximo tras un cambio: `GET account` lo trae (`planProximo`) pero el v0 no lo dibuja.
- Agregar las rutas al contrato `capabase_core/docs/CONTRATO-UI.md`: lo pide el diseño §14, no RF-39.
