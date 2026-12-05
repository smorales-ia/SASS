# Spec · tarea 22 · RF-19 · Datos de facturación

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 1 «proveedor, contrato y facturación» (RF-18, RF-19, RF-20; base) · esta spec cubre solo RF-19.

## 1. Objetivo
El admin de una empresa lee y guarda los datos de facturación de su empresa (razón social, RUT, giro, dirección, comuna
y correo de facturación) por `GET/PUT account/billing-profile`, y contratar un plan (`POST account/subscribe`) se niega
con 400 mientras falte alguno. Así el cobro de RF-20 y RF-21 (que usa el correo de facturación) parte de datos completos
y la consola del operador (RF-15) muestra lo que la empresa guardó.

## 2. Contexto (fuentes)
- Spec §1.6 · **RF-19** (leída por el mapa: `docs/brain/spec-mapa.md` fila RF-19, def. línea 84 §1.6; sin ⚠).
- Spec §1.4 · RF-13: con la cuenta `suspendida`, «ajustes, perfil de facturación y plan siguen disponibles» (RN-02).
- Spec §1.5 · RF-15: `GET plataforma/orgs/:id` trae el perfil de facturación (ya construido: `capabase_core/src/plataforma/consola.ts:106`
  lo lee de `orgs.perfilFacturacion`; `capabase_core/test/consola.test.ts:124-125` lo siembra en el registro de `orgs` con los
  nombres `razonSocial`, `rut`, `giro`, `direccion`, `comuna`, `correoFacturacion`).
- Spec §1.6 · RF-20 y RF-21: crean `POST account/subscribe` (manual y Mercado Pago, bloques 1 y 2 de esta tanda); RF-21 usa
  «`payer_email` = correo de facturación». Solo para trazar el NO.
- Spec §1.3 · RF-06: sin verificar no se puede «contratar un plan» (403): es de la ruta de contratar (RF-20), no de esta.
- Spec §1.1 · RN-01 (aislamiento) · RN-06 (textos sobrios) · RF-03 (matriz de aislamiento: toda ruta con sesión de empresa
  lleva su caso en `capabase_core/test/aislamiento/casos-*.ts`, `capabase_core/test/aislamiento.test.ts:1-5` y `:35-39`).
- ADR-034 (capa estructural propia) · ADR-002 (núcleo y packs: el cambio va al núcleo) · CLAUDE.md «Reglas de oro».
- Diseño de apoyo, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §3 (línea 91:
  `orgs` + `perfilFacturacion { razonSocial, rut, giro, direccion, comuna, correoFacturacion }`), §2 (línea 60: el perfil de
  facturación vive en `cuentas/`), §9.6 (líneas 394-397), §14 (línea 560); `capa_estructura_sass/v0/configuracion/lib/mock.ts:34-41`
  (perfil vacío = seis textos `""`).
- Código medido (FA-48): no existe ninguna ruta `account/billing-profile` (`capabase_core/src/api/rutas.ts:23-122`); el tipo
  `PerfilFacturacion` es hoy `Record<string, string>` con el comentario «lo escribe RF-19» (`capabase_core/src/types.ts:669-670`);
  `GET settings` devuelve `s.org` entero (`capabase_core/src/api/handler.ts:196`) y la sesión se arma con el registro de
  `orgs` tal cual (`capabase_core/src/engine/capabase.ts:347`, `:363-370`; `capabase_core/src/cuentas/invitaciones.ts:101-107`).
  El RUT se valida con `isValidRut` de `capabase_core/src/util/chile.ts:25`.
- Pedido: el issue no trae adjuntos. `issue.md:14` (Requisitos) y `issue.md:16` (Notas: «Solo backend»).

## 3. Alcance
**SÍ**
- `GET account/billing-profile` (con sesión de empresa, solo rol `admin`): responde 200 con los seis campos `razonSocial`,
  `rut`, `giro`, `direccion`, `comuna`, `correoFacturacion`, cada uno texto; si la empresa no tiene perfil, los seis `""` (S2).
- `PUT account/billing-profile` (solo `admin`): guarda los seis campos en el registro de `orgs` de la empresa de la sesión,
  campo `perfilFacturacion` (S4), cada uno como texto sin espacios a los lados; una clave fuera de esas seis se ignora; un
  campo ausente o que no es texto se guarda `""`. Responde 200 con el perfil guardado.
- El RUT se valida con `isValidRut` de `capabase_core/src/util/chile.ts` (sin reimplementar el dígito verificador): un RUT
  no vacío que no pasa responde 400 «Revisa el RUT: no parece válido» (S1) y no escribe nada.
- Guardar con campos vacíos se permite (los datos son obligatorios «para contratar», no para guardar; S2).
- Un rol distinto de `admin` (editor, lector, sesión de soporte) recibe 403 «Tu rol no permite esta acción» en las dos rutas
  y no se escribe nada; sin sesión, 401 «Tu sesión terminó. Vuelve a entrar.».
- Con la cuenta `suspendida`, las dos rutas siguen respondiendo igual para el admin (RF-13 «perfil de facturación … siguen
  disponibles»): no llaman a la regla de solo lectura de `capabase_core/src/plataforma/solo-lectura.ts`.
- Una función exportada de `capabase_core/src/cuentas/facturacion.ts` que, para una empresa, lanza `HttpError` 400
  «Completa los datos de facturación de tu empresa» si no tiene perfil o si alguno de los seis campos está vacío; la acción
  de `POST account/subscribe` (la crea RF-20, mismo bloque 1) la llama antes de pedirle nada al proveedor, de crear un cobro
  o de emitir un aviso. El texto literal aparece una sola vez en `capabase_core/src`.
- La sesión que el núcleo entrega (`POST auth/login`, `GET auth/me`, `GET settings`, `POST auth/invitation/:token/accept` y
  la sesión de soporte) no trae `perfilFacturacion` en `org`: el perfil solo sale por `GET account/billing-profile` a un
  admin y por la consola del operador (RF-19 «Solo admins»; S5).
- `PerfilFacturacion` en `capabase_core/src/types.ts` pasa a ser la interfaz con los seis campos de texto, y `Org` suma
  `perfilFacturacion?: PerfilFacturacion`.
- Casos de `GET account/billing-profile` y `PUT account/billing-profile` en la matriz de aislamiento de RF-03
  (`capabase_core/test/aislamiento/casos-facturacion.ts`).

**NO**
- La ruta `POST account/subscribe`, su caso en la matriz de aislamiento, su respuesta con el perfil completo
  (`{ tipo: "instrucciones", texto }`), el aviso a los operadores y el 403 de RF-06 al contratar sin verificar (→ #22 RF-20 ·
  Spec §1.6, mismo bloque 1; su spec aún no está escrita y la Spec RF-20 nombra la ruta: ver P5). Aquí solo el 400 que esa
  ruta lanza con la función de esta RF, antes de todo lo demás.
- Mandar `correoFacturacion` como `payer_email` a Mercado Pago (→ #22 RF-21 · Spec §1.6, bloque 2).
- País y nombre legal en vez de RUT para clientes fuera de Chile (Spec §1.10 RF-44; el issue lo deja fuera, `issue.md:16`).
- Pantallas: Configuración → Empresa (Spec §1.9 RF-38) y el diálogo de contratar (RF-39): no pedidas en `issue.md:14`; el
  issue pide «Solo backend» (`issue.md:16`).
- Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md` (ver §8), como en la tanda #18.
- Validar el formato del correo de facturación, normalizar el RUT a `12.345.678-9` o exigir los campos al guardar (ver §7).
- Una fila de bitácora de la empresa al guardar el perfil: la Spec no la pide (ver §8).
- Exigir el correo verificado para guardar el perfil (RF-06 solo lo exige para invitar y contratar).
- Cambiar `capabase_core/src/plataforma/consola.ts` (su cast a `Org & { perfilFacturacion? }` sigue compilando), editar
  `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), las pruebas existentes o de bloques
  cerrados, dependencias nuevas o refactor vecino de `capabase.ts`, del enrutador o de `util/chile.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cuentas/facturacion.ts` | crear | leer y guardar el perfil (validación con `isValidRut` de `util/chile.ts`), la función que lanza el 400 «Completa los datos de facturación de tu empresa» y la que quita `perfilFacturacion` de una `Org` para la sesión |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: dos métodos (leer y guardar) con `requireRole(s, "admin")` que delegan en `cuentas/facturacion.ts`; `login` y `sessionWithId` arman `session.org` sin `perfilFacturacion` |
| `capabase_core/src/cuentas/invitaciones.ts` | modificar | `aceptar` devuelve `session.org` sin `perfilFacturacion` (línea 107) |
| `capabase_core/src/api/handler.ts` | modificar | acciones `GET account/billing-profile` y `PUT account/billing-profile` que delegan en el motor |
| `capabase_core/src/api/rutas.ts` | modificar | dos entradas `emp("GET", "account/billing-profile")` y `emp("PUT", "account/billing-profile")` |
| `capabase_core/src/types.ts` | modificar | `PerfilFacturacion` con los seis campos de texto; `Org.perfilFacturacion?` |
| `capabase_core/test/facturacion.test.ts` | crear | pruebas de C1…C13 y C15 |
| `capabase_core/test/aislamiento/casos-facturacion.ts` | crear | casos de la matriz para las dos rutas (C14), con `sembrar` que pone un perfil a la empresa A |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/22/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (datos inventados; el correo es un doble de `Correo.enviar`, nunca red; `MemoryStore`):
- **C1** · Dado una empresa «Empresa Prueba» recién registrada cuya admin tiene sesión y cuyo registro de `orgs` no tiene
  `perfilFacturacion` · Cuando la admin llama `GET account/billing-profile` · Entonces responde 200 con exactamente
  `{ razonSocial: "", rut: "", giro: "", direccion: "", comuna: "", correoFacturacion: "" }` · **Supuesto:** S2
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C1 · sin perfil devuelve los seis campos vacíos»
- **C2** · Dado esa admin · Cuando llama `PUT account/billing-profile` con `{ razonSocial: "  Empresa Prueba SpA ",
  rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago",
  correoFacturacion: "pagos@prueba.test", orgId: "org_otra", extra: "x" }` · Entonces responde 200 con los seis campos
  (`razonSocial` = `"Empresa Prueba SpA"`, sin espacios a los lados) y sin `orgId` ni `extra`; el registro de `orgs` de la
  empresa tiene `perfilFacturacion` igual a esos seis campos y ninguna otra clave; el registro de `orgs` con id
  `org_otra` no existe; un `GET account/billing-profile` posterior devuelve lo mismo
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C2 · el admin guarda y lee el perfil»
- **C3** · Dado la empresa con el perfil de C2 guardado · Cuando la admin llama `PUT account/billing-profile` con los mismos
  datos salvo `rut: "11.111.111-2"` · Entonces responde 400 con `error` = «Revisa el RUT: no parece válido» y el
  `perfilFacturacion` del registro de `orgs` sigue igual al de C2 (`rut` = `"11.111.111-1"`) · **Supuesto:** S1
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C3 · un RUT inválido no se guarda»
- **C4** · Dado la empresa sin perfil · Cuando la admin llama `PUT account/billing-profile` con `{ razonSocial:
  "Empresa Prueba SpA", rut: "", comuna: 123 }` · Entonces responde 200 y el registro de `orgs` guarda `perfilFacturacion` =
  `{ razonSocial: "Empresa Prueba SpA", rut: "", giro: "", direccion: "", comuna: "", correoFacturacion: "" }`
  · **Supuesto:** S2
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C4 · se puede guardar un perfil incompleto»
- **C5** · Dado la empresa con el perfil de C2 y dos personas más de la misma empresa con sesión, una `editor` y una `lector` ·
  Cuando cada una llama `GET account/billing-profile` y `PUT account/billing-profile` con `{ razonSocial: "Tomado" }` ·
  Entonces las cuatro respuestas son 403 con `error` = «Tu rol no permite esta acción» y el `perfilFacturacion` del registro de
  `orgs` sigue igual al de C2
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C5 · solo un admin lee y guarda el perfil»
- **C6** · Dado ninguna cookie de sesión · Cuando se llama `GET account/billing-profile` y `PUT account/billing-profile` ·
  Entonces ambas responden 401 con `error` = «Tu sesión terminó. Vuelve a entrar.»
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C6 · sin sesión responde 401»
- **C7** · Dado la empresa con su suscripción fijada en `estado: "suspendida"`, `suspendidaPor: "impago"` y su admin con
  sesión · Cuando la admin llama `PUT account/billing-profile` con los datos de C2 y luego `GET account/billing-profile` ·
  Entonces ambas responden 200 (ninguna 402 `cuenta_suspendida`) y el GET devuelve los seis campos de C2 (RF-13)
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C7 · con la cuenta suspendida el perfil sigue disponible»
- **C8** · Dado la admin guardó el perfil de C2 por `PUT account/billing-profile` y un operador tiene sesión de consola ·
  Cuando el operador llama `GET plataforma/orgs/:id` con el id de la empresa · Entonces responde 200 y `perfilFacturacion`
  es igual a los seis campos de C2 (RF-15)
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C8 · la consola ve el perfil que guardó el admin»
- **C9** · Dado una empresa cuya admin tiene el correo verificado, la empresa no tiene `perfilFacturacion` y
  `globalThis.fetch` está simulado · Cuando la admin llama `POST account/subscribe` con `{ planId: "inicial" }` · Entonces
  responde 400 con `error` = «Completa los datos de facturación de tu empresa»; la colección `cobros` de la empresa sigue
  vacía; su suscripción conserva `estado` y `planId`; la colección `avisos` no tiene ningún registro con `evento`
  `operador_pago_manual`; el `fetch` simulado no recibió llamadas
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C9 · sin perfil no se puede contratar»
- **C10** · Dado la misma empresa con el perfil de C2 guardado salvo un campo vacío · Cuando la admin llama
  `POST account/subscribe` con `{ planId: "inicial" }`, una vez por cada uno de los seis campos vacío
  (`razonSocial`, `rut`, `giro`, `direccion`, `comuna`, `correoFacturacion`) · Entonces las seis respuestas son 400 con
  `error` = «Completa los datos de facturación de tu empresa» y la colección `cobros` sigue vacía
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C10 · falta un campo y no se puede contratar»
- **C11** · Dado la misma empresa con los seis campos de C2 · Cuando la admin llama `POST account/subscribe` con
  `{ planId: "inicial" }` · Entonces responde 200 (la forma del cuerpo la fija RF-20)
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C11 · con el perfil completo se puede contratar»
- **C12** · Dado la empresa con el perfil de C2 guardado (razón social «Empresa Prueba SpA») y una persona `editor` de la
  misma empresa · Cuando la editora llama `POST auth/login`, luego `GET auth/me` y `GET settings`, y la admin llama
  `GET auth/me` y `GET settings` · Entonces las cinco respuestas son 200 y ninguno de sus cuerpos, como texto, contiene
  `perfilFacturacion` ni `Empresa Prueba SpA` · **Supuesto:** S5
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C12 · la sesión no trae el perfil de facturación»
- **C13** · Dado la empresa con el perfil de C2 y una invitación vigente de rol `lector` para `invitado@prueba.test` ·
  Cuando se llama `POST auth/invitation/:token/accept` con `{ name: "Persona Invitada", password: "secreta123" }` ·
  Entonces responde 201 y su cuerpo, como texto, no contiene `perfilFacturacion` ni `Empresa Prueba SpA` · **Supuesto:** S5
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C13 · aceptar una invitación no entrega el perfil»
- **C14** · Dado `capabase_core/test/aislamiento/casos-facturacion.ts` con los casos `GET account/billing-profile` (propio,
  lectura) y `PUT account/billing-profile` (propio, con un perfil válido de B) y una `sembrar` que guarda en el registro de
  `orgs` de la empresa A un perfil cuya `razonSocial` contiene un marcador de A (`A.orgName`, de `marcadoresDeA` en
  `capabase_core/test/aislamiento.test.ts:305-307`) · Cuando corre `capabase_core/test/aislamiento.test.ts` · Entonces pasan
  «C7 · ningún listado de B contiene datos de A» (la respuesta de B no trae el perfil de A) y «C8 · A queda igual después de
  la matriz» (el registro de `orgs` de A, que entra a la foto, conserva su perfil), y `rutasSinCaso` no nombra ninguna de las
  dos claves (RF-03 · RN-01)
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C7 · ningún listado de B contiene datos de A» y
  «C8 · A queda igual después de la matriz»
- **C15** · Dado el cambio construido · Cuando una prueba lee como texto todos los `.ts` de `capabase_core/src` · Entonces
  «Completa los datos de facturación de tu empresa» aparece exactamente una vez, en `capabase_core/src/cuentas/facturacion.ts`;
  ese archivo importa `isValidRut` desde `../util/chile` y no contiene `rutCheckDigit` ni el texto `% 11` (no reimplementa el
  dígito verificador)
  · **Verifica:** `capabase_core/test/facturacion.test.ts` › «C15 · un solo texto y la validación de util/chile»
- **C16** · Dado el cambio construido · Cuando corre `pnpm --filter @capabase/core test` desde la raíz · Entonces sale con
  código 0 (incluida `capabase_core/test/consola.test.ts`, que siembra el perfil en `orgs` y lo espera en el detalle)
  · **Verifica:** ese comando y su código de salida

## 6. Riesgos y supuestos
- **Riesgo de datos:** la única escritura es el campo `perfilFacturacion` del registro de `orgs` de la empresa de la sesión
  (Postgres en producción, ADR-029): un PUT reemplaza el perfil anterior sin historial (irreversible para ese dato; ver §8,
  bitácora). Ninguna escritura al orquestador ni a un proveedor de cobro; ningún correo. Las pruebas usan `MemoryStore`,
  datos inventados (`11.111.111-1`, «Empresa Prueba SpA», `pagos@prueba.test`) y `fetch` simulado.
- **Riesgo de seguridad:** el perfil es de una empresa: aislamiento por la sesión (RN-01, C14) y solo admins (C5, C12, C13).
  Revisor-seguridad: sesión y rol en las dos rutas nuevas (skill `reglas-proyecto`).
- **Nivel esperado: alto.** Lo sube `capabase_core/src/engine/capabase.ts` (`engine/**`), `capabase_core/src/api/handler.ts`
  y `rutas.ts` (`api/**`) y `capabase_core/src/cuentas/**` (`factory.config.json` → `riesgo.reglas_proyecto`; skill
  `reglas-proyecto` «revisor-riesgo»). Nunca auto-merge.
- **S1** · El 400 de un RUT inválido dice «Revisa el RUT: no parece válido»: la Spec RF-19 pide validar el RUT pero no fija
  el texto; se sigue el patrón del texto que el núcleo ya usa para el correo, «Revisa el correo: no parece válido»
  (`capabase_core/src/engine/capabase.ts:318`, `capabase_core/src/cuentas/invitaciones.ts:53`). Ver P1.
- **S2** · Guardar con campos vacíos se permite y un perfil ausente se lee como seis `""`: la Spec los hace «obligatorios
  para contratar», no para guardar (RF-19); el diseño de la v0 usa el perfil vacío de seis `""`
  (`capa_estructura_sass/v0/configuracion/lib/mock.ts:34-41`) y el asistente de bienvenida los pide «si quiere»
  (`capa_estructura_sass/01-diseno-construccion.md:447`). Ver P2.
- **S3** · Los nombres de los seis campos son `razonSocial`, `rut`, `giro`, `direccion`, `comuna`, `correoFacturacion`: los fija
  la prueba ya construida de RF-15 (`capabase_core/test/consola.test.ts:125`) y el diseño §3 (línea 91).
- **S4** · El perfil se guarda en el registro de `orgs` (campo `perfilFacturacion`): la consola ya lo lee de ahí
  (`capabase_core/src/plataforma/consola.ts:106`) y su prueba lo siembra ahí (`capabase_core/test/consola.test.ts:124`).
- **S5** · «Solo admins» (RF-19) vale también para el dato, no solo para las rutas: como la sesión se arma con el registro de
  `orgs` entero y `GET settings` lo devuelve (`capabase_core/src/api/handler.ts:196`), sin quitar el campo cualquier editor o
  lector lo leería por `GET auth/me` o `GET settings`. Ver P3.
- **S6** · El RUT se guarda tal como llega (sin espacios a los lados), sin reformatear: la Spec no pide formato. Ver P4.

## 7. Preguntas abiertas
- P1 · ¿El 400 de un RUT inválido dice «Revisa el RUT: no parece válido»? · **Bloquea:** no · **Se resuelve con:** Spec §1.6
  RF-19 (no fija el texto); patrón de `capabase_core/src/engine/capabase.ts:318`. Se construye con S1.
- P2 · ¿`PUT account/billing-profile` acepta campos vacíos (los exige solo contratar) o responde 400 si falta alguno? ·
  **Bloquea:** no · **Se resuelve con:** Spec §1.6 RF-19 «obligatorios para contratar». Se construye con S2.
- P3 · ¿La sesión (`GET auth/me`, `GET settings`, login, aceptar invitación) deja de traer `perfilFacturacion` para todos los
  roles, incluido el admin? · **Bloquea:** no · **Se resuelve con:** Spec §1.6 RF-19 «Solo admins». Se construye con S5.
- P4 · ¿Se valida el formato del correo de facturación (con «Revisa el correo: no parece válido») y se guarda el RUT con el
  formato `12.345.678-9` (`formatRut`)? · **Bloquea:** no · **Se resuelve con:** Spec §1.6 RF-19 (no lo pide); RF-21 lo usa
  como `payer_email`. Se construye sin validar el correo y sin reformatear (S6).
- P5 · La spec de RF-20 (mismo bloque 1) aún no está escrita: debe crear `POST account/subscribe`, su caso en la matriz de
  aislamiento y llamar primero a la función del 400 de esta RF (C9–C11). · **Bloquea:** no · **Se resuelve con:** Spec §1.6
  RF-20 (nombra la ruta) y la spec de integración `01-spec-INT-1.md` de esta tanda.

## 8. Fuera de la Spec
- Métodos del SDK `capabase_core/src/client.ts` y su línea en `capabase_core/docs/CONTRATO-UI.md` para las dos rutas: el
  diseño los pide (`capa_estructura_sass/01-diseno-construccion.md:583-584`), la Spec RF-19 no.
- Una fila en la bitácora de la empresa («perfil de facturación cambiado»): la Spec no la pide; `PATCH settings` sí deja la
  suya (`capabase_core/src/engine/capabase.ts:495`).
- Declarar en `capabase_core/docs/PRIVACIDAD.md` el perfil de facturación (correo de facturación) entre los datos que guarda
  el sistema: hoy no lo nombra y la Spec RF-19 no lo pide.
