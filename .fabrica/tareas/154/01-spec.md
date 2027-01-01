# Spec · tarea 154 · «Contactar» con confirmación en Configuración › Plan y enlace a «Tus datos» (RF-39)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #154

## 1. Objetivo
Para el administrador en `/configuracion/plan` de los dos nichos: «Contactar» de un plan sin precio, con la cuenta en
`prueba` o `suspendida`, deja de contratar con un clic. Abre un diálogo de confirmación, y solo «Enviar pedido» llama a
`POST account/subscribe`, que avisa a los operadores y no se puede deshacer. Además, con la cuenta suspendida o con una
cancelación en curso, la tarjeta del plan enlaza a «Tus datos» en Privacidad para descargarlos.

## 2. Contexto (fuentes)
- **Spec RF-39** (§1.9): «En `prueba` o `suspendida`, «Contactar» de un plan sin precio abre un diálogo que resume el
  plan y avisa que un operador coordinará el pago, con «Enviar pedido» y «Cancelar»; solo «Enviar pedido» llama a
  `POST account/subscribe`, y mientras el envío está en curso el botón queda deshabilitado. Con la cuenta suspendida o
  con una cancelación en curso, Plan enlaza a «Tus datos» en Privacidad para descargarlos.» Sin ⚠ en el mapa.
- **Spec RF-38** (§1.9): Privacidad muestra «Tus datos» (descargar el .zip de `GET org/export` y dar de baja) solo al
  admin que no entra como soporte. Es el destino del enlace. Sin ⚠.
- **Spec RF-19** (§1.6): los datos de facturación son obligatorios para contratar (400 «Completa los datos de
  facturación de tu empresa» si faltan).
- **Spec RN-06** (§1.1): textos fijos en español sobrio, sin exclamaciones.
- **ADR-010**: lo que no se puede deshacer pide confirmación antes. El pedido avisa a todos los operadores, y cada
  pedido avisa una vez más (`capabase_core/src/cobro/contratar.ts:93-96`).
- **RO-121** (`docs/brain/reglas/ui.md`): una confirmación que falla deja reintentar.
- Skill `reglas-proyecto` §Regla D (botón en vuelo con gerundio y «…», doble envío imposible, un error lo rehabilita
  con el mensaje junto al formulario) y §Mensajes (el mensaje del núcleo tal cual, por `mensajeDeError`). Skill
  `stack-app` (primitivas propias, colores de tema, 375 px).
- **Pedido** (`issue.md:16-28`, cuerpo del responsable): reutilizar `componentes/plan/dialogo-contratar.tsx` en modo
  pago manual, ajustar la prueba C12 de `configuracion-plan.test.tsx`, y el texto del enlace «Descargar tus datos» hacia
  `/configuracion/privacidad`.
- Código medido (FA-48): hoy `configuracion-plan.tsx:137-142` (`contactar`) llama a `api.subscribe` al primer clic, y
  `SelectorDePlanes` pasa a `onElegir` el «Contactar» cuando no recibe `onContactar` (`selector-de-planes.tsx:26-30`,
  `:180-183`). `plan-actual.tsx` y `dialogo-cancelar.tsx` no tienen enlaces. Los dos nichos tienen
  `app/(app)/configuracion/privacidad/page.tsx`, así que la ruta existe en ambos (duda 3 de la recepción resuelta).

## 3. Alcance
**SÍ**
- En `prueba` o `suspendida`, «Contactar» de un plan sin precio abre el diálogo de contratar en modo pago manual y no
  llama a `api.subscribe`.
- El modo pago manual muestra el resumen del plan (filas «Plan» e «Incluye»), avisa que un operador coordinará el pago
  y trae «Enviar pedido» y «Cancelar». No muestra el texto del procesador de pagos ni «Continuar al pago».
- «Cancelar» cierra el diálogo sin llamar a `api.subscribe`.
- «Enviar pedido» llama una sola vez a `api.subscribe(plan.id)`. En vuelo queda deshabilitado con «Enviando…»,
  «Cancelar» también queda deshabilitado y el diálogo no se cierra. Con éxito muestra las instrucciones de pago en el
  mismo diálogo.
- Si el envío falla, el mensaje queda en el diálogo y «Enviar pedido» se vuelve a habilitar.
- Con los datos de facturación incompletos, «Contactar» abre la vista «Completa los datos…» del mismo diálogo, sin
  «Enviar pedido» (RF-19).
- Para el admin, con la cuenta `suspendida` (cualquier motivo) o con `cancelarAlFinal: true`, la tarjeta del plan
  actual trae el enlace «Descargar tus datos» a `/configuracion/privacidad`.
- Ajustar la prueba vieja «C12 · contactar por un plan sin precio», que afirma el contrato directo con un clic.

**NO**
- El «Contactar» público de `/precios` y `/contacto` (RF-42, RF-54): no cambia.
- `capabase_core/` entero: ni `POST account/subscribe` (`cobro/contratar.ts`), ni el aviso a los operadores, ni el SDK.
- «Contactar» con la cuenta en curso (`activa` o `pago_pendiente` sin `volverAContratar`): sigue abriendo «Cambiar al
  plan …» como hoy.
- «Elegir este plan» de un plan con precio: sigue con «Continuar al pago» y el texto del procesador.
- El enlace dentro de `dialogo-cancelar.tsx` (va a §8: la Spec lo pide solo con la cuenta suspendida o con una
  cancelación en curso, y ese diálogo se abre antes de cancelar).
- Enlace para quien no es admin: el destino no le muestra «Tus datos» (RF-38).
- Cambiar los textos de suspensión de `plan-actual.tsx` (`textoSuspension`) o el de `dialogo-cancelar.tsx`.
- Borrar o renombrar exports del paquete (`DialogoInstrucciones`, la prop `onContactar` de `SelectorDePlanes`,
  `componentes/plan/index.ts`) o refactorizar el diálogo fuera del modo pago manual.
- `seccion-tus-datos.tsx` y `pagina-privacidad.tsx`: el destino no cambia.
- Una dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capa_estructura_sass/src/contenedores/configuracion-plan.tsx` | modificar | En `prueba` o `suspendida`, «Contactar» abre `DialogoContratar` (deja de llamar a `api.subscribe` con un clic). Pasa a `PlanActual` el destino del enlace solo para el admin. |
| `capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx` | modificar | Modo pago manual para un plan sin precio: resumen, aviso del operador, «Enviar pedido» / «Enviando…» y «Cancelar». |
| `capa_estructura_sass/src/componentes/plan/plan-actual.tsx` | modificar | Enlace «Descargar tus datos» si la cuenta está `suspendida` o con `cancelarAlFinal`, cuando recibe el destino por prop. |
| `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` | modificar | Reemplaza «C12 · contactar por un plan sin precio» por los casos «#154 · C1» a «#154 · C11». |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 154`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/154/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea). Datos de todos los casos: los de `configuracion-plan.test.tsx`
(`preparar`, `PLANES`, el plan `INICIAL` con `precioMensual: ""`, 30 trabajos y 3 personas, y el producto «Producto
Prueba»), con el SDK simulado y sin red. Los nombres de caso llevan el prefijo «#154 ·» porque el archivo ya tiene casos
C4 a C28 de otra spec.

- **C1** · Dado una sesión admin, la cuenta `{ estado: "prueba", pruebaDiasRestantes: 5 }` y el perfil completo ·
  Cuando hace clic en «Contactar» de la tarjeta Inicial · Entonces aparece un `role="dialog"` que contiene «Inicial de
  Producto Prueba», «30 trabajos al mes, hasta 3 personas», un texto que calza con `/un operador coordinará el pago/i`
  y los botones «Enviar pedido» y «Cancelar». El diálogo no contiene «Pagarás en la página segura» ni un botón
  «Continuar al pago», y `api.subscribe` tiene 0 llamadas.
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` › «#154 · C1 · Contactar en prueba abre el diálogo sin enviar»
- **C2** · Dado una sesión admin, la cuenta `{ estado: "suspendida", motivoSuspension: "fin_prueba" }` y el perfil
  completo · Cuando hace clic en «Contactar» de la tarjeta Inicial · Entonces aparece el mismo diálogo de C1 (con
  «Enviar pedido», «Cancelar» y el texto `/un operador coordinará el pago/i`) y `api.subscribe` tiene 0 llamadas.
  · **Verifica:** `configuracion-plan.test.tsx` › «#154 · C2 · Contactar en suspendida abre el diálogo sin enviar»
- **C3** · Dado el diálogo de C1 abierto · Cuando hace clic en «Cancelar» · Entonces ya no hay `role="dialog"` en
  pantalla y `api.subscribe` tiene 0 llamadas.
  · **Verifica:** `configuracion-plan.test.tsx` › «#154 · C3 · Cancelar cierra sin enviar»
- **C4** · Dado el diálogo de C1 abierto y `api.subscribe` con una promesa pendiente · Cuando hace clic en «Enviar
  pedido» · Entonces dentro del diálogo el botón «Enviando…» está `disabled` y «Cancelar» está `disabled`. Un segundo
  clic en «Enviando…» y la tecla Escape no cierran el diálogo, y `api.subscribe` tiene exactamente 1 llamada, con
  `"inicial"`. Al resolver la promesa con `{ tipo: "instrucciones", texto: "Te contactaremos para coordinar el pago." }`,
  el diálogo muestra «Instrucciones de pago» y «Te contactaremos para coordinar el pago.».
  · **Verifica:** `configuracion-plan.test.tsx` › «#154 · C4 · Enviar pedido en vuelo y con éxito»
- **C5** · Dado el diálogo de C1 abierto y `api.subscribe` que rechaza con `new ApiError(400, "Completa los datos de
  facturación de tu empresa")` · Cuando hace clic en «Enviar pedido» · Entonces el diálogo sigue abierto y muestra
  «Completa los datos de facturación de tu empresa», y el botón «Enviar pedido» está habilitado (`disabled === false`).
  Con `new ApiError(0, SIN_CONEXION)` (constante de `@capabase/core/client`), el diálogo muestra «No hay conexión con
  el servidor. Revisa tu conexión e inténtalo de nuevo.» y «Enviar pedido» está habilitado.
  · **Verifica:** `configuracion-plan.test.tsx` › «#154 · C5 · error al enviar el pedido»
- **C6** · Dado una sesión admin, la cuenta en `prueba` y el perfil `{ ...PERFIL_COMPLETO, giro: "" }` · Cuando hace clic
  en «Contactar» de la tarjeta Inicial · Entonces el diálogo muestra «Completa los datos de facturación de tu empresa
  para contratar.» y el enlace «Completar datos de la empresa» con `href` `/configuracion/empresa`. No hay botón «Enviar
  pedido» y `api.subscribe` tiene 0 llamadas.
  · **Verifica:** `configuracion-plan.test.tsx` › «#154 · C6 · Contactar sin datos de facturación»
- **C7** · Dado una sesión admin y la cuenta `{ estado: "prueba", pruebaDiasRestantes: 5 }` · Cuando hace clic en
  «Elegir este plan» de la tarjeta Profesional · Entonces el diálogo trae el botón «Continuar al pago» y el texto
  «Pagarás en la página segura de nuestro procesador de pagos», y no trae «Enviar pedido» (el modo pago manual es solo
  para el plan sin precio).
  · **Verifica:** `configuracion-plan.test.tsx` › «#154 · C7 · un plan con precio sigue yendo al pago»
- **C8** · Dado una sesión admin y la cuenta `activa` sin cancelación (el `cuenta()` por defecto) · Cuando hace clic en
  «Contactar» de la tarjeta Inicial · Entonces el diálogo muestra «Cambiar al plan Inicial» y no trae «Enviar pedido».
  · **Verifica:** `configuracion-plan.test.tsx` › «#154 · C8 · con la cuenta en curso Contactar no cambia»
- **C9** · Dado una sesión admin y la cuenta `{ estado: "suspendida", motivoSuspension: m }`, para cada `m` de
  `fin_prueba`, `impago`, `operador` y `cancelacion` · Cuando carga la pantalla · Entonces dentro de la tarjeta del plan
  actual (la `section` con `aria-labelledby="plan-actual-titulo"`) hay un `role="link"` con nombre «Descargar tus datos»
  y `href` `/configuracion/privacidad`.
  · **Pedido:** `issue.md:28` (texto y destino del enlace)
  · **Verifica:** `configuracion-plan.test.tsx` › «#154 · C9 · enlace a Tus datos con la cuenta suspendida»
- **C10** · Dado una sesión admin y la cuenta `{ estado: "activa", cancelarAlFinal: true }` con `periodoFin` · Cuando
  carga la pantalla · Entonces dentro de la tarjeta del plan actual hay un `role="link"` «Descargar tus datos» con
  `href` `/configuracion/privacidad`.
  · **Pedido:** `issue.md:28`
  · **Verifica:** `configuracion-plan.test.tsx` › «#154 · C10 · enlace a Tus datos con una cancelación en curso»
- **C11** · Dado (a) una sesión admin y la cuenta `activa` sin cancelación, (b) una sesión admin y la cuenta en
  `prueba`, y (c) una sesión con `role: "lector"` y la cuenta `{ estado: "suspendida", motivoSuspension: "impago" }` ·
  Cuando carga la pantalla · Entonces en los tres casos `queryByRole("link", { name: "Descargar tus datos" })` es `null`.
  · **Verifica:** `configuracion-plan.test.tsx` › «#154 · C11 · sin enlace fuera de suspensión o cancelación, o sin ser admin»

La prueba vieja «C12 · contactar por un plan sin precio» (`configuracion-plan.test.tsx:329`) sale: afirma que el primer
clic en «Contactar» pone «Enviando…» en la tarjeta y llama a `api.subscribe`, lo contrario de RF-39. C4 y C5 la
reemplazan. Comando de toda la prueba (después de `test -d node_modules || pnpm install --frozen-lockfile`):
`pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion-plan.test.tsx`, con 0 fallas. Las
pruebas de `componentes/plan/*.test.tsx` (`precio-iva`, `precio-usd`, `operaciones`) siguen en verde sin cambios.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno en la prueba (SDK simulado, sin red). En producción, `POST account/subscribe` fija
  `planProximo` y avisa a todos los operadores; el aviso no se deshace. Este cambio solo agrega una confirmación delante
  y no toca el núcleo.
- **Riesgo de seguridad:** ninguno nuevo. El enlace es una ruta relativa fija y el servidor sigue decidiendo el rol.
- **Nivel esperado: bajo.** Son componentes y un contenedor de `capa_estructura_sass/src/`, más un test, menos de 200
  líneas. Lo subiría tocar `capabase_core/src/api/**`, `src/cobro/**` o `src/engine/**` (alto según `reglas-proyecto`),
  un `app/api/**` de un nicho (medio), `package.json` o el lockfile (alto).
- **S1** · «Plan sin precio» = `tienePrecio(plan.precioMensual) === false` (`componentes/plan/etiquetas.ts:36`), la
  misma regla que hoy elige «Contactar» en la tarjeta (`selector-de-planes.tsx:111`, `:166-183`).
- **S2** · «En `prueba` o `suspendida`» se mide como hoy: `!enCurso` de `configuracion-plan.tsx:128`. Eso incluye la
  cuenta con `volverAContratar`, que hoy también contrata directo desde «Contactar». El comentario del código y RF-23
  (#65) la tratan como contratable.
- **S3** · El aviso del operador se verifica con las palabras de RF-39 (`/un operador coordinará el pago/i`). La Spec no
  fija la frase entera: el constructor la escribe en tuteo, sin exclamaciones (RN-06), y sin prometer plazos ni canales
  que el código no cumple (`reglas-proyecto` §Mensajes). El texto del procesador de pagos
  (`dialogo-contratar.tsx:213`) no sale en el modo pago manual, porque un pago manual no pasa por el procesador.
- **S4** · «Enviando…» es el gerundio que hoy usa el mismo «Contactar» (`selector-de-planes.tsx:174`), Regla D.
- **S5** · Cancelación en curso = `cuenta.cancelarAlFinal === true` (marca de `plataforma-datos`, la misma que muestra
  «Tu plan termina el …» en `plan-actual.tsx:53`).
- **S6** · El enlace sale solo para el admin: RF-38 muestra «Tus datos» solo al admin que no entra como soporte, y una
  sesión de soporte es un lector de la empresa (`capabase_core/src/types.ts:1387`). Para otro rol, el enlace llevaría a
  una pantalla sin esa sección.
- **S7** · Con el perfil incompleto, el modo pago manual muestra la vista «Completa los datos…» que ya tiene el diálogo,
  porque el núcleo exige los datos para contratar también un plan sin precio (RF-19; `contratar.ts:65` corre antes del
  proveedor).

## 7. Preguntas abiertas
- P1 · Texto del enlace: la recepción proponía «Tus datos», y esta spec usa «Descargar tus datos», del pedido
  (`issue.md:28`). RF-39 nombra «Tus datos» como la sección de destino («enlaza a «Tus datos» en Privacidad para
  descargarlos»), no como el rótulo del enlace, así que no chocan. · **Bloquea:** no · **Se resuelve con:** `issue.md`
  §Respuestas, si `smorales-ia` prefiere «Tus datos».
- P2 · La frase exacta del aviso del operador en el diálogo (S3). · **Bloquea:** no · **Se resuelve con:** `issue.md`
  §Respuestas o una tabla de textos de la Spec §1.9.

## 8. Fuera de la Spec
- **Enlace en `dialogo-cancelar.tsx`** (`issue.md:27-28`): RF-39 pide el enlace «con la cuenta suspendida o con una
  cancelación en curso», y el diálogo de cancelar se abre con la cuenta activa, antes de cancelar. Queda fuera. Cuando la
  cancelación ya está en curso, la tarjeta del plan trae el enlace (C10). Si `smorales-ia` lo quiere también en el
  diálogo, va con una línea en RF-39 («y el diálogo de cancelar enlaza a «Tus datos»»).
