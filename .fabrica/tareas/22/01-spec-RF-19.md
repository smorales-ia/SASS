# Spec · tarea 22 · RF-19 · Datos de facturación

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 1 «proveedor, contrato y facturación» (RF-18, RF-19, RF-20; base) · esta spec cubre solo RF-19.
- **Reescrita con las respuestas** de `issue.md` §Respuestas (RF-19 · P1…P5): cada criterio que sale de una lleva `**Respuesta:**`.

## 1. Objetivo
El admin de una empresa lee y guarda los datos de facturación de su empresa (razón social, RUT, giro, dirección, comuna
y correo de facturación) por `GET/PUT account/billing-profile`, y contratar un plan (`POST account/subscribe`) se niega
con 400 mientras falte alguno. Así el cobro de RF-20 y RF-21 (que usa el correo de facturación) parte de datos completos
y válidos, y la consola del operador (RF-15) muestra lo que la empresa guardó.

## 2. Contexto (fuentes)
- Spec §1.6 · **RF-19** (leída por el mapa: `docs/brain/spec-mapa.md` fila RF-19, def. línea 84 §1.6; sin ⚠).
- Respuestas del responsable: `issue.md` §Respuestas, líneas 26-30 (RF-19 · P1…P5) y línea 21 (regla común).
- Spec §1.4 · RF-13: con la cuenta `suspendida`, «ajustes, perfil de facturación y plan siguen disponibles» (RN-02).
- Spec §1.5 · RF-15: `GET plataforma/orgs/:id` trae el perfil de facturación (ya construido: `capabase_core/src/plataforma/consola.ts:106`
  lo lee de `orgs.perfilFacturacion`; `capabase_core/test/consola.test.ts:125` lo siembra en el registro de `orgs` con los
  nombres `razonSocial`, `rut`, `giro`, `direccion`, `comuna`, `correoFacturacion`). Spec §1.5 · RF-17 (sesión de soporte, rol
  efectivo lector).
- Spec §1.6 · RF-20 y RF-21: crean `POST account/subscribe` (manual y Mercado Pago, bloques 1 y 2 de esta tanda); RF-21 usa
  «`payer_email` = correo de facturación». Orden fijo de contratar: `issue.md:30` (RF-19 · P5), con los textos de
  `issue.md:33` (RF-20 · P3), `issue.md:37` (RF-21 · P4) y `issue.md:31` (RF-20 · P1).
- Spec §1.3 · RF-06: sin verificar no se puede «contratar un plan» (403): es de la ruta de contratar (RF-20), no de esta.
- Spec §1.1 · RN-01 (aislamiento) · RN-06 (textos sobrios) · RF-03 (matriz de aislamiento: toda ruta con sesión de empresa
  lleva su caso en `capabase_core/test/aislamiento/casos-*.ts`, que se descubren solos: `capabase_core/test/aislamiento.test.ts:1-5`
  y `rutasSinCaso`, `:35-39`).
- ADR-034 (capa estructural propia) · ADR-002 (núcleo y packs: el cambio va al núcleo) · CLAUDE.md «Reglas de oro».
- Diseño de apoyo, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §3 (línea 91:
  `orgs` + `perfilFacturacion { razonSocial, rut, giro, direccion, comuna, correoFacturacion }`), §9.6, §14.
- Código medido (FA-48, 06-12): no existe ninguna ruta `account/billing-profile` ni `capabase_core/src/cuentas/facturacion.ts`;
  el tipo `PerfilFacturacion` es hoy `Record<string, string>` (`capabase_core/src/types.ts:670`); `GET settings` devuelve
  `s.org` entero (`capabase_core/src/api/handler.ts:196`); la sesión se arma con el registro de `orgs` tal cual
  (`capabase_core/src/engine/capabase.ts:347-349` login, `:363-370` `sessionWithId` y soporte;
  `capabase_core/src/cuentas/invitaciones.ts:101-107` aceptar); `PATCH settings` responde con el registro de `orgs` leído del
  store (`capabase_core/src/engine/capabase.ts:483-496`). Utilidades: `isValidRut` y `formatRut` en
  `capabase_core/src/util/chile.ts:25` y `:36`; la expresión de correo del núcleo `/^[^@\s]+@[^@\s]+\.[^@\s]+$/` en
  `capabase_core/src/engine/capabase.ts:318`, `capabase_core/src/cuentas/invitaciones.ts:22` y
  `capabase_core/src/plataforma/operadores.ts:53`. El plan `inicial` («Inicial», `miembros: 3`, sin precio) viene por omisión
  (`capabase_core/src/plataforma/planes.ts:14`).
- Pedido: el issue no trae adjuntos. `issue.md:15` (Requisitos) y `issue.md:17` (Notas: «Solo backend»).

## 3. Alcance
**SÍ**
- `GET account/billing-profile` (con sesión de empresa, solo rol `admin`): responde 200 con los seis campos `razonSocial`,
  `rut`, `giro`, `direccion`, `comuna`, `correoFacturacion`, cada uno texto; si la empresa no tiene perfil, los seis `""`.
- `PUT account/billing-profile` (solo `admin`): guarda los seis campos en el registro de `orgs` de la empresa de la sesión,
  campo `perfilFacturacion` (S2), cada uno como texto sin espacios a los lados; una clave fuera de esas seis se ignora; un
  campo ausente o que no es texto se guarda `""`. Responde 200 con el perfil guardado. Acepta campos vacíos: los seis se
  exigen solo al contratar (Respuesta RF-19 · P2).
- Un RUT no vacío se valida con `isValidRut` de `capabase_core/src/util/chile.ts` (sin reimplementar el dígito verificador):
  si no pasa, 400 «Revisa el RUT: no parece válido» y no se escribe nada (Respuesta P1). Un RUT válido se guarda normalizado
  con `formatRut` (puntos, guion y K mayúscula) (Respuesta P4).
- Un correo de facturación no vacío se valida con la expresión de correo del núcleo (`/^[^@\s]+@[^@\s]+\.[^@\s]+$/`): si no
  pasa, 400 «Revisa el correo de facturación: no parece válido» y no se escribe nada (Respuesta P4).
- Un rol distinto de `admin` (editor, lector, sesión de soporte) recibe 403 «Tu rol no permite esta acción» en las dos rutas
  y no se escribe nada; sin sesión, 401 «Tu sesión terminó. Vuelve a entrar.».
- Con la cuenta `suspendida`, las dos rutas siguen respondiendo igual para el admin (RF-13): no llaman a la regla de solo
  lectura de `capabase_core/src/plataforma/solo-lectura.ts`.
- Una función exportada de `capabase_core/src/cuentas/facturacion.ts` que, para una empresa, lee su perfil del registro de
  `orgs` (no de `session.org`) y lanza `HttpError` 400 «Completa los datos de facturación de tu empresa» si no tiene perfil o
  si alguno de los seis campos está vacío. `POST account/subscribe` (lo crea #22 RF-20, mismo bloque 1) la llama en el orden
  fijo de la Respuesta P5: rol (403) → correo confirmado (403) → plan (400 «El plan no existe») → **datos de facturación
  (400)** → plan ya contratado (409) → miembros (409) → proveedor y aviso. El texto literal aparece una sola vez en
  `capabase_core/src`.
- Ninguna sesión que el núcleo entrega trae `perfilFacturacion` en `org` (`POST auth/login`, `GET auth/me`, `GET settings`,
  `POST auth/invitation/:token/accept` y la sesión de soporte), tampoco la del admin; y la respuesta de `PATCH settings`
  tampoco lo trae: el admin lo lee solo por `GET account/billing-profile` (Respuesta P3).
- `PerfilFacturacion` en `capabase_core/src/types.ts` pasa a ser la interfaz con los seis campos de texto, y `Org` suma
  `perfilFacturacion?: PerfilFacturacion`.
- Casos de `GET account/billing-profile` y `PUT account/billing-profile` en la matriz de aislamiento de RF-03
  (`capabase_core/test/aislamiento/casos-facturacion.ts`).

**NO**
- La ruta `POST account/subscribe`, su caso en la matriz de aislamiento, su respuesta, su 403 de rol y de correo, su 400
  «El plan no existe», sus 409 (plan ya contratado, miembros), `planProximo` y el aviso a los operadores (→ #22 RF-20 ·
  Spec §1.6, mismo bloque 1; `01-spec-RF-20.md` §3 SÍ la crea, y `issue.md:30` lo confirma). Aquí solo el 400 de esta RF y
  su lugar en el orden.
- Mandar `correoFacturacion` como `payer_email` a Mercado Pago (→ #22 RF-21 · Spec §1.6, bloque 2; `01-spec-RF-21.md` §3 SÍ).
- País y nombre legal en vez de RUT para clientes fuera de Chile (Spec §1.10 RF-44; el issue lo deja fuera, `issue.md:17`).
- Pantallas (Configuración → Empresa, diálogo de contratar): el issue pide «Solo backend» (`issue.md:17`).
- Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md` (ver §8).
- Exigir los seis campos al guardar (Respuesta P2), o validar giro, dirección, comuna o razón social más allá de quitar los
  espacios a los lados.
- Una fila de bitácora de la empresa al guardar el perfil: la Spec no la pide (ver §8).
- Exigir el correo verificado para guardar el perfil (RF-06 solo lo exige para invitar y contratar).
- Quitar `perfilFacturacion` del ZIP de `GET org/export` (ver S4 y P1).
- Cambiar `capabase_core/src/plataforma/consola.ts` (su lectura de `orgs.perfilFacturacion` sigue compilando con el tipo
  nuevo), editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), las pruebas existentes o de
  bloques cerrados, dependencias nuevas, juntar las tres copias de la expresión de correo o refactor vecino de `capabase.ts`,
  del enrutador o de `util/chile.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cuentas/facturacion.ts` | crear | leer y guardar el perfil (RUT con `isValidRut` y `formatRut` de `util/chile.ts`; correo con la expresión del núcleo), la función que lanza el 400 «Completa los datos de facturación de tu empresa» y la que quita `perfilFacturacion` de una `Org` para la sesión |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: dos métodos (leer y guardar) con `requireRole(s, "admin")` que delegan en `cuentas/facturacion.ts`; `login` y `sessionWithId` (incluida la de soporte) arman `session.org` sin `perfilFacturacion`; `updateSettings` responde sin `perfilFacturacion` |
| `capabase_core/src/cuentas/invitaciones.ts` | modificar | `aceptar` devuelve `session.org` sin `perfilFacturacion` (línea 107) |
| `capabase_core/src/cobro/contratar.ts` | modificar | lo crea #22 RF-20 en este mismo bloque: llama a la función del 400 después de la comprobación del plan y antes de la de plan ya contratado (Respuesta P5) |
| `capabase_core/src/api/handler.ts` | modificar | acciones `GET account/billing-profile` y `PUT account/billing-profile` que delegan en el motor |
| `capabase_core/src/api/rutas.ts` | modificar | dos entradas `emp("GET", "account/billing-profile")` y `emp("PUT", "account/billing-profile")` |
| `capabase_core/src/types.ts` | modificar | `PerfilFacturacion` con los seis campos de texto; `Org.perfilFacturacion?` |
| `capabase_core/test/facturacion.test.ts` | crear | pruebas de C1…C16 y C18 |
| `capabase_core/test/aislamiento/casos-facturacion.ts` | crear | casos de la matriz para las dos rutas (C17), con `sembrar` que pone un perfil a la empresa A |

Las pruebas del núcleo viven en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo), no co-ubicadas.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/22/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (datos inventados; el correo es un doble de `Correo.enviar`, nunca red; `globalThis.fetch` simulado; store en
memoria o en archivo temporal). «El perfil de C2» = `{ razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro:
"Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "pagos@prueba.test" }`.

- **C1** · Dado una empresa «Empresa Prueba» recién registrada cuya admin tiene sesión y cuyo registro de `orgs` no tiene
  `perfilFacturacion` · Cuando la admin llama `GET account/billing-profile` · Entonces responde 200 con exactamente
  `{ razonSocial: "", rut: "", giro: "", direccion: "", comuna: "", correoFacturacion: "" }`
  · **Respuesta:** issue.md §Respuestas RF-19 · P2
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C1 · sin perfil devuelve los seis campos vacíos»
- **C2** · Dado esa admin · Cuando llama `PUT account/billing-profile` con `{ razonSocial: "  Empresa Prueba SpA ",
  rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago",
  correoFacturacion: " pagos@prueba.test ", orgId: "org_otra", extra: "x" }` · Entonces responde 200 con exactamente el
  perfil de C2 (sin espacios a los lados, sin `orgId` ni `extra`); el registro de `orgs` de la empresa tiene
  `perfilFacturacion` igual al perfil de C2 y ninguna otra clave dentro; no existe un registro de `orgs` con id `org_otra`;
  un `GET account/billing-profile` posterior devuelve lo mismo
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C2 · el admin guarda y lee el perfil»
- **C3** · Dado la empresa con el perfil de C2 guardado · Cuando la admin llama `PUT account/billing-profile` con el perfil de
  C2 salvo `rut: "11.111.111-2"` · Entonces responde 400 con `{"error":"Revisa el RUT: no parece válido"}` y el
  `perfilFacturacion` del registro de `orgs` sigue igual al perfil de C2
  · **Respuesta:** issue.md §Respuestas RF-19 · P1
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C3 · un RUT inválido no se guarda»
- **C4** · Dado la empresa sin perfil · Cuando la admin llama `PUT account/billing-profile` con `{ razonSocial:
  "Empresa Prueba SpA", rut: "", correoFacturacion: "", comuna: 123 }` · Entonces responde 200 y el registro de `orgs` guarda
  `perfilFacturacion` = `{ razonSocial: "Empresa Prueba SpA", rut: "", giro: "", direccion: "", comuna: "",
  correoFacturacion: "" }` (un RUT o un correo vacíos no se validan)
  · **Respuesta:** issue.md §Respuestas RF-19 · P2
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C4 · se puede guardar un perfil incompleto»
- **C5** · Dado la empresa sin perfil · Cuando la admin llama `PUT account/billing-profile` con el perfil de C2 salvo
  `rut: "111111111"`, y después otra vez con `rut: " 10000013-k "` · Entonces la primera responde 200 con
  `rut: "11.111.111-1"` y la segunda 200 con `rut: "10.000.013-K"`; tras cada una, el `rut` del `perfilFacturacion` del
  registro de `orgs` y el de `GET account/billing-profile` son esos mismos textos
  · **Respuesta:** issue.md §Respuestas RF-19 · P4
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C5 · el RUT válido se guarda con formatRut»
- **C6** · Dado la empresa con el perfil de C2 guardado · Cuando la admin llama `PUT account/billing-profile` con el perfil de
  C2 salvo `correoFacturacion: "pagos@prueba"`, y luego con `correoFacturacion: "pagos@@prueba.test"` · Entonces las dos
  responden 400 con `{"error":"Revisa el correo de facturación: no parece válido"}` y el `perfilFacturacion` del registro de
  `orgs` sigue igual al perfil de C2
  · **Respuesta:** issue.md §Respuestas RF-19 · P4
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C6 · un correo de facturación inválido no se guarda»
- **C7** · Dado la empresa con el perfil de C2, dos personas más de la misma empresa con sesión (una `editor` y una `lector`)
  y una sesión de soporte de un operador abierta con `POST plataforma/orgs/:id/impersonate` (`{ motivo: "Revisión de
  prueba" }`) · Cuando cada una de las tres llama `GET account/billing-profile` y `PUT account/billing-profile` con
  `{ razonSocial: "Tomado" }` · Entonces las seis respuestas son 403 con `{"error":"Tu rol no permite esta acción"}` y el
  `perfilFacturacion` del registro de `orgs` sigue igual al perfil de C2
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C7 · solo un admin lee y guarda el perfil»
- **C8** · Dado ninguna cookie de sesión · Cuando se llama `GET account/billing-profile` y `PUT account/billing-profile` ·
  Entonces ambas responden 401 con `{"error":"Tu sesión terminó. Vuelve a entrar."}`
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C8 · sin sesión responde 401»
- **C9** · Dado la empresa con su suscripción fijada en `estado: "suspendida"`, `suspendidaPor: "impago"` y su admin con
  sesión · Cuando la admin llama `PUT account/billing-profile` con el perfil de C2 y luego `GET account/billing-profile` ·
  Entonces ambas responden 200 (ninguna 402) y el GET devuelve el perfil de C2 (RF-13)
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C9 · con la cuenta suspendida el perfil sigue disponible»
- **C10** · Dado la admin guardó el perfil de C2 por `PUT account/billing-profile` y un operador tiene sesión de consola ·
  Cuando el operador llama `GET plataforma/orgs/:id` con el id de la empresa · Entonces responde 200 y su
  `perfilFacturacion` es igual al perfil de C2 (RF-15)
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C10 · la consola ve el perfil que guardó el admin»
- **C11** · Dado una empresa en `prueba` cuya admin tiene `correoVerificado: true`, sin `perfilFacturacion`, `CAPABASE_COBRO`
  sin valor y `globalThis.fetch` simulado · Cuando la admin llama `POST account/subscribe` con `{ planId: "inicial" }` ·
  Entonces responde 400 con `{"error":"Completa los datos de facturación de tu empresa"}`; la colección `cobros` de la
  empresa sigue vacía; su suscripción conserva `estado`, `planId` y no tiene `planProximo`; la colección `avisos` no tiene
  registros con `evento` `operador_pago_manual`; el `Correo` simulado y el `fetch` simulado no recibieron llamadas
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C11 · sin perfil no se puede contratar»
- **C12** · Dado la empresa de C11 con el perfil de C2 guardado salvo un campo `""` · Cuando la admin llama
  `POST account/subscribe` con `{ planId: "inicial" }`, una vez por cada uno de los seis campos vacío
  (`razonSocial`, `rut`, `giro`, `direccion`, `comuna`, `correoFacturacion`) · Entonces las seis respuestas son 400 con
  `{"error":"Completa los datos de facturación de tu empresa"}`, la colección `cobros` sigue vacía y la suscripción no tiene
  `planProximo`
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C12 · falta un campo y no se puede contratar»
- **C13** · Dado la empresa de C11 con el perfil de C2 · Cuando la admin llama `POST account/subscribe` con
  `{ planId: "inicial" }` · Entonces responde 200 (la forma del cuerpo la fija RF-20)
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C13 · con el perfil completo se puede contratar»
- **C14** · Dado la empresa de C11 sin `perfilFacturacion` · Cuando se llama `POST account/subscribe` en cinco casos que
  fallan además otra comprobación: (a) una persona `editor` de la empresa con `{ planId: "inicial" }`; (b) la admin con
  `correoVerificado: false` y `{ planId: "inicial" }`; (c) la admin verificada con `{ planId: "no_existe" }`; (d) la admin
  verificada con `{ planId: "inicial" }` y la suscripción fijada en `estado: "activa"`; (e) la admin verificada con
  `{ planId: "inicial" }` y la empresa con 4 personas (el plan `inicial` admite 3) · Entonces (a) 403
  `{"error":"Tu rol no permite esta acción"}`; (b) 403 `{"error":"Confirma tu correo para continuar"}`; (c) 400
  `{"error":"El plan no existe"}`; (d) 400 `{"error":"Completa los datos de facturación de tu empresa"}` (no el 409 «Tu cuenta
  ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.»); (e) 400 `{"error":"Completa los datos de facturación de tu
  empresa"}` (no el 409 «Quita personas antes de cambiar a este plan»); en los cinco, `cobros` sigue vacía, la suscripción no
  cambia (`estado`, `planId`, sin `planProximo`) y el `fetch` simulado no recibió llamadas
  · **Respuesta:** issue.md §Respuestas RF-19 · P5
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C14 · los datos de facturación van en su lugar del orden de contratar»
- **C15** · Dado la empresa con el perfil de C2 guardado, una persona `editor` de la misma empresa y la admin con sesión ·
  Cuando (1) la editora llama `POST auth/login`, `GET auth/me` y `GET settings`; (2) la admin llama `GET auth/me`,
  `GET settings` y `PATCH settings` con `{ orgName: "Empresa Prueba" }`; (3) un operador abre una sesión de soporte de la
  empresa (`POST plataforma/orgs/:id/impersonate`, `{ motivo: "Revisión de prueba" }`) y con ella llama `GET auth/me` y
  `GET settings` · Entonces las ocho respuestas son 200 y ninguno de sus cuerpos, como texto, contiene `perfilFacturacion`,
  `Empresa Prueba SpA` ni `pagos@prueba.test`
  · **Respuesta:** issue.md §Respuestas RF-19 · P3
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C15 · ninguna sesión trae el perfil de facturación»
- **C16** · Dado la empresa con el perfil de C2 y una invitación vigente de rol `lector` para `invitado@prueba.test` ·
  Cuando se llama `POST auth/invitation/:token/accept` con `{ name: "Persona Invitada", password: "secreta123" }` ·
  Entonces responde 201 y su cuerpo, como texto, no contiene `perfilFacturacion`, `Empresa Prueba SpA` ni `pagos@prueba.test`
  · **Respuesta:** issue.md §Respuestas RF-19 · P3
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C16 · aceptar una invitación no entrega el perfil»
- **C17** · Dado `capabase_core/test/aislamiento/casos-facturacion.ts` con los casos `GET account/billing-profile` (propio,
  lectura) y `PUT account/billing-profile` (propio, con un perfil válido de B) y una `sembrar` que guarda en el registro de
  `orgs` de la empresa A un perfil cuya `razonSocial` contiene un marcador de A (de `marcadoresDeA`,
  `capabase_core/test/aislamiento.test.ts:305`) · Cuando corre `pnpm --filter @capabase/core exec vitest run aislamiento` ·
  Entonces termina con 0 fallos, incluidos «C4 · una ruta con sesión sin caso hace fallar la matriz» (`rutasSinCaso` no
  nombra ninguna de las dos claves), «C7 · ningún listado de B contiene datos de A» y «C8 · A queda igual después de la
  matriz» (el registro de `orgs` de A conserva su perfil) (RF-03 · RN-01)
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C4 · una ruta con sesión sin caso hace fallar la matriz»,
  «C7 · ningún listado de B contiene datos de A» y «C8 · A queda igual después de la matriz»
- **C18** · Dado el cambio construido · Cuando una prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  «Completa los datos de facturación de tu empresa» y «Revisa el correo de facturación: no parece válido» aparecen cada uno
  exactamente una vez, en `capabase_core/src/cuentas/facturacion.ts`; ese archivo importa `isValidRut` y `formatRut` desde
  `../util/chile` y no contiene `rutCheckDigit` ni el texto `% 11` (no reimplementa el dígito verificador)
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C18 · un solo texto y las utilidades de util/chile»
- **C19** · Dado el cambio construido · Cuando corre `pnpm --filter @capabase/core test` desde la raíz · Entonces sale con
  código 0 (incluida `capabase_core/test/consola.test.ts`, que siembra el perfil en `orgs` y lo espera en el detalle)
  · **Verifica:** ese comando y su código de salida

Regla D (botón en vuelo, gerundio): no aplica, la tanda no trae pantallas (`issue.md:17`).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la única escritura es el campo `perfilFacturacion` del registro de `orgs` de la empresa de la sesión
  (Postgres en producción, ADR-029): un PUT reemplaza el perfil anterior sin historial (irreversible para ese dato; ver §8,
  bitácora). Ninguna escritura al orquestador ni a un proveedor de cobro; ningún correo. Las pruebas usan datos inventados
  (`11.111.111-1`, `10.000.013-K`, «Empresa Prueba SpA», `pagos@prueba.test`), `Correo` y `fetch` simulados.
- **Riesgo de seguridad:** el perfil es de una empresa: aislamiento por la sesión (RN-01, C17), solo admins en las rutas
  (C7) y fuera de toda sesión (C15, C16). Revisor-seguridad: sesión y rol en las dos rutas nuevas (skill `reglas-proyecto`).
  Quitar el campo de la sesión toca `engine/**`: el login y la sesión de soporte deben seguir igual en lo demás (C19).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts` (`engine/**`), `capabase_core/src/api/handler.ts`
  y `rutas.ts` (`api/**`), `capabase_core/src/cuentas/**` y `capabase_core/src/cobro/**` (`factory.config.json` →
  `riesgo.reglas_proyecto`; skill `reglas-proyecto` «revisor-riesgo»). Nunca auto-merge.
- **S1** · Los nombres de los seis campos son `razonSocial`, `rut`, `giro`, `direccion`, `comuna`, `correoFacturacion`: los fija
  la prueba ya construida de RF-15 (`capabase_core/test/consola.test.ts:125`) y el diseño §3 (línea 91).
- **S2** · El perfil se guarda en el registro de `orgs` (campo `perfilFacturacion`): la consola ya lo lee de ahí
  (`capabase_core/src/plataforma/consola.ts:106`) y su prueba lo siembra ahí (`capabase_core/test/consola.test.ts:125`).
  Por eso la función del 400 y RF-21 lo leen del store, no de `session.org` (`01-spec-INT-1.md` S2).
- **S3** · La expresión de correo del núcleo es `/^[^@\s]+@[^@\s]+\.[^@\s]+$/` (la misma en
  `capabase_core/src/engine/capabase.ts:318`, `capabase_core/src/cuentas/invitaciones.ts:22` y
  `capabase_core/src/plataforma/operadores.ts:53`); se valida el correo sin espacios a los lados.
- **S4** · `GET org/export` (solo admin) sigue llevando el registro de `orgs` entero en `organizacion.json`, con el perfil:
  es la exportación de «todos los datos de la organización» (`capabase_core/src/engine/capabase.ts:1446-1458`), no una
  sesión ni una lectura del perfil. Ver P1.
- **S5** · En C14 (d) y (e) el 400 llega antes que los 409 porque la Respuesta P5 pone los datos de facturación antes de
  «plan ya contratado» y de «miembros»; los textos de esos 409 son de RF-21 · P4 y RF-20 · P1 (`issue.md:37`, `:31`).

## 7. Preguntas abiertas
- P1 · ¿El ZIP de `GET org/export` (solo admin) sigue incluyendo `perfilFacturacion`, o la Respuesta RF-19 · P3 («el admin lo
  lee solo por `GET account/billing-profile`») lo quita también de ahí? · **Bloquea:** no · **Se resuelve con:**
  `issue.md:28` y `capabase_core/src/engine/capabase.ts:1446` («Exporta todos los datos de la organización»). Se construye
  con S4 (se mantiene).

## 8. Fuera de la Spec
- Métodos del SDK `capabase_core/src/client.ts` y su línea en `capabase_core/docs/CONTRATO-UI.md` para las dos rutas: el
  diseño los pide (`capa_estructura_sass/01-diseno-construccion.md:583-584`), la Spec RF-19 no.
- Una fila en la bitácora de la empresa («perfil de facturación cambiado»): la Spec no la pide; `PATCH settings` sí deja la
  suya (`capabase_core/src/engine/capabase.ts:495`).
- Declarar en `capabase_core/docs/PRIVACIDAD.md` el perfil de facturación (correo de facturación) entre los datos que guarda
  el sistema: hoy no lo nombra y la Spec RF-19 no lo pide.
- Juntar en una sola constante exportada las tres copias de la expresión de correo del núcleo (S3): refactor vecino.
