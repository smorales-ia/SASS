# Spec · tarea 18 · RF-13 · Solo lectura en cuenta suspendida (tanda A, bloque 5)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-13`, reescrita con `· respuestas: issue.md`: primera ronda `issue.md:18-35` y segunda ronda `issue.md:38-49`) · **Tanda:** bloque 5/8 «planes, límites y estado» (RF-10, RF-11, RF-12, RF-13)

## 1. Objetivo
Cuando la suscripción de una empresa está `suspendida`, el motor rechaza con 402 `cuenta_suspendida` toda mutación de
trabajos, mantenedores, plantillas y equipo (salvo quitar personas y anular invitaciones), y deja disponible ver,
descargar, exportar, ajustes y lo demás. Así una cuenta impaga o con la prueba vencida no pierde nada y puede llevarse sus
datos (RN-02), y la regla vive en un solo lugar del núcleo. Solo motor y pruebas: la franja en pantalla es de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.4 · **RF-13** (fila del mapa: línea 68, 1 línea; sin ⚠): 402 `cuenta_suspendida` con su texto literal en toda
  mutación de trabajos, mantenedores, plantillas y equipo (salvo quitar miembros); ver, descargar, exportar, ajustes,
  perfil de facturación y plan siguen disponibles; «la regla se aplica en un solo lugar del motor».
- Spec §1.1 · **RN-02** (nada se borra por falta de pago ni por fin de la prueba; suspendida = solo lectura, puede ver,
  descargar y exportar todo) · **RN-01** (dato de otra empresa: 404) · **RN-06** (textos fijos, sobrios).
- Spec §1.4 · **RF-11** (estados `prueba`, `activa`, `pago_pendiente`, `suspendida` con motivo) y su spec hermana
  `01-spec-RF-11.md` §3 (colección `suscripciones` con `estado` y `suspendidaPor`; única puerta
  `capabase_core/src/plataforma/suscripciones.ts`, su C14; franja `suspendida` con el mismo literal, su C7; su §6 ya
  prevé que esta RF cambie `plataforma/cuenta.ts` para importar el texto) · **RF-12** (`miembros` = «personas +
  invitaciones pendientes»; `01-spec-RF-12.md` cita el S5 de esta spec para el orden de los 402). Mismo bloque 5.
- Spec §1.3 · **RF-08** y su spec `01-spec-RF-08.md` §3 NO: deja a esta RF «el 402 `cuenta_suspendida` en mutaciones de
  equipo (→ #18 RF-13 · Spec §1.4, bloque 5)». Rutas de equipo tras el bloque 4 (su §4, fila `rutas.ts`): `POST team`,
  `PATCH team/:id`, `DELETE team/:id`, `POST team/:id/reset-link`, `POST team/invitations/:id/resend`,
  `DELETE team/invitations/:id`; `POST team/:id/reset-password` deja de existir. Su lógica vive en
  `capabase_core/src/cuentas/invitaciones.ts` y `capabase.ts` solo cablea.
- Spec §1.2 · **RF-03** y `01-spec-RF-03.md` §3: tabla `RUTAS` de `capabase_core/src/api/rutas.ts` (`metodo`, `patron` sin
  `/` inicial, `sesion`, `operador?`) y matriz con un `casos-*.ts` por bloque. Esta RF no agrega rutas: no suma casos ni
  públicas.
- Spec §1.7 · **RF-27** y `01-spec-RF-27.md` §3 (`PUT notifications/preferences` con `{ correo: { <evento>: boolean } }`)
  y su S6 (con la cuenta suspendida las preferencias siguen editables: esta spec lo mide en C4).
- Grep `→ #18 RF-13` en las demás specs: `01-spec-RF-08.md` §3 NO, `01-spec-RF-10.md` §3 NO, `01-spec-RF-11.md` §3 NO,
  `01-spec-RF-12.md` §3 NO, `01-spec-RF-17.md` §3 NO y `01-spec-RF-27.md` §3 NO dejan la regla de solo lectura a esta RF:
  está en el SÍ. `01-spec-INT-1.md` cita C1, C3, C6, C8, C9 y C10 de esta spec: la numeración se conserva.
- **Respuestas** del responsable (`issue.md` §Respuestas), que mandan sobre la versión anterior de esta spec:
  - `issue.md:35`, «Todas las demás preguntas: se acepta el supuesto (S) que trae cada spec»: RF-13 **P1** (anular una
    invitación pendiente sigue disponible: C4), **P2** y **P3** (el orden frente al 403 de rol y a los 402 de RF-12 no se
    fija: §3 NO y S5) y **P4** (borrar un trabajo suelto también responde 402: C1).
  - INT-1 · P3 (`issue.md:24`): las rutas del operador llevan la marca `operador: true` en `RUTAS`; C1 las deja fuera.
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado, sin lógica propia: C10.
  - INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` solo tienen que pasar en verde (C9 mide solo eso).
  - RF-06 · P1 (`issue.md:32`): las cuentas nuevas nacen sin verificar; por eso la partida «E» marca al admin verificado.
  - RF-25 · P2 (`issue.md:34`): dar de baja la empresa borra también su suscripción; lo construye la baja (RF-11, RF-25),
    no esta RF: C5 solo mide que la baja sigue disponible estando suspendida.
  - Segunda ronda, RF-27 · P1 (`issue.md:42`): `trabajo_listo` es `apagable: true`; el `PUT` de C4 que lo apaga es válido.
  - Segunda ronda, RF-08 · P1 (`issue.md:44`): invitaciones por correo y empresa; no cambia esta RF (la partida E usa una
    sola empresa).
  - Segunda ronda, `issue.md:49` («se acepta el supuesto» para las demás): esta spec no tenía preguntas en esa ronda.
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto; si choca, manda la Spec):
  `capa_estructura_sass/01-diseno-construccion.md` §7.2 (tabla de estados: `suspendida` = «ver, descargar y exportar;
  ajustes, equipo (solo quitar) y plan»; «toda mutación de `jobs`, `catalogs`, `templates` y `team` (salvo quitar
  miembros) responde 402») y §16 (línea 624, «Exportar y borrar siguen funcionando también en cuentas suspendidas»:
  borrar un trabajo suelto queda bloqueado por la Spec y la Respuesta P4; la baja completa sigue, C5).
- Código medido (FA-48, esta vuelta; la tanda está en fase de specs y nada se construyó): `capabase_core/src/plataforma/`
  no existe (Glob de `capabase_core/src/**/*.ts`: sin `plataforma/`, `cuentas/`, `datos/` ni `avisos/`); Grep de
  `suspendida|HttpError\(402|Tu cuenta está suspendida` sobre `capabase_core/src`: sin coincidencias.
  `capabase_core/src/util/misc.ts:76-80` (`HttpError(status, message, code)`), `capabase_core/src/api/handler.ts:228` (un
  `HttpError` sale como `{ error, code }` con su status) y `capabase_core/src/engine/capabase.ts`, donde cada mutación
  de los cuatro grupos es un método del motor: `invite` 321, `setRole` 334, `resetMemberPassword` 346 (RF-08 lo
  reemplaza por `reset-link`), `createCatalogItem` 419, `updateCatalogItem` 427, `deleteCatalogItem` 443, `createJob`
  520, `updateJob` 561, `deleteJob` 576, `addFiles` 613, `removeFile` 643, `importFromFolder` 692, `process` 784,
  `reviewFields` 916, `approve` 974, `regenerate` 995, `cancel` 1014, `feedback` 1161, `compare` 1168, `setTemplateDocx`
  1261, `resetTemplateDocx` 1278; `updateProfile` 299, `removeMember` 357, `updateSettings` 366 y `deleteOrg` 1363
  siguen libres. En `handler.ts:132-136` y `:207-212` el handler lee el formulario (y responde 400 si falta el archivo)
  antes de llamar al motor.
- ADR-002 (lo común va al núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos
  inventados, nunca `idea_base/`) · RO-45 (`.data/` nunca se sube).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill
  `spec-factory`; se reporta); `src/engine/**` y `src/api/**` son riesgo alto.
- Issue #18, Notas (`issue.md:16`): «Solo backend: API, motor y pruebas» · «capabase.ts delega … y no crece».
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Con la suscripción de la empresa de la sesión en `estado: "suspendida"` (cualquier `suspendidaPor`), estas
  mutaciones responden 402 con cuerpo `{ "error": "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir
  generando documentos, activa un plan.", "code": "cuenta_suspendida" }` y no cambian nada:
  - trabajos: toda ruta de `RUTAS` con método distinto de GET cuyo patrón empieza por `jobs` (hoy 13: `POST jobs`,
    `PATCH jobs/:id`, `DELETE jobs/:id`, `POST jobs/:id/files`, `DELETE jobs/:id/files/:archivo`,
    `POST jobs/:id/folder/import`, `POST jobs/:id/process`, `PATCH jobs/:id/fields`, `POST jobs/:id/approve`,
    `POST jobs/:id/regenerate`, `POST jobs/:id/cancel`, `POST jobs/:id/feedback`, `POST jobs/:id/compare`); incluye
    borrar un trabajo suelto (`DELETE jobs/:id`) y `feedback` y `compare`, que escriben en el trabajo
    (Respuesta RF-13 · P4, se acepta S3);
  - mantenedores: las de `catalogs` (`POST catalogs/:catalogo`, `PATCH` y `PUT catalogs/:catalogo/:id`,
    `DELETE catalogs/:catalogo/:id`);
  - plantillas: las de `templates` (`PUT`, `POST` y `DELETE templates/:id/docx`);
  - equipo: las de `team` salvo `DELETE team/:id` y `DELETE team/invitations/:id` (`POST team`, `PATCH team/:id`,
    `POST team/:id/reset-link`, `POST team/invitations/:id/resend`).
- El 402 sale con la sesión válida y un rol que alcanza para la acción, sin importar el estado del trabajo (p. ej. un
  trabajo ya `generada`) ni el contenido del cuerpo, salvo lo que el handler ya lee antes del motor (el archivo de un
  formulario).
- Una mutación rechazada no envía correos ni avisos (`reset-link`, `resend` y `POST team` no llaman a `Correo.enviar`).
- Con la cuenta `suspendida` siguen respondiendo como hoy: toda ruta GET (ver, descargar archivos y salidas,
  `GET org/export`, `GET account`, `GET plans`), `PATCH settings` (ajustes), `PATCH auth/profile`,
  `PUT notifications/preferences`, `DELETE team/:id` (quitar a una persona), `DELETE team/invitations/:id` (anular una
  invitación pendiente: cuenta como «quitar miembros», Respuesta RF-13 · P1) y `DELETE org`.
- Con la suscripción en `prueba`, `activa` o `pago_pendiente`, ninguna de esas mutaciones responde 402
  `cuenta_suspendida`; al volver de `suspendida` a `activa` la siguiente mutación funciona sin reiniciar (el estado se lee
  en cada mutación).
- La regla vive en el motor, no en el handler: llamar al método del motor directamente (sin pasar por `createHandlers`)
  con una sesión de una empresa suspendida rechaza igual.
- La regla y su texto están en un solo lugar: un módulo nuevo `capabase_core/src/plataforma/solo-lectura.ts` que lee el
  estado por la puerta de RF-11 (`capabase_core/src/plataforma/suscripciones.ts`, sin abrir la colección él mismo) y que
  las mutaciones de los cuatro grupos llaman; el texto literal aparece una sola vez en `capabase_core/src` (la franja
  `suspendida` de RF-11 lo importa en vez de repetirlo); `capabase.ts` solo agrega la llamada al empezar cada método, sin
  comparar el estado ni lanzar el 402 él mismo (Respuesta INT-1 · P8).

**NO**
- La colección `suscripciones`, sus estados, `GET account` y la franja `suspendida` (→ #18 RF-11 · Spec §1.4,
  `01-spec-RF-11.md` §3 SÍ, mismo bloque 5): aquí solo se lee el estado.
- Cambiar el estado de una cuenta: suspender o reactivar desde la consola (→ #18 RF-16 · Spec §1.5 · `01-spec-RF-16.md`
  §3 SÍ, bloque 7); fin de prueba, impago y cancelación (Spec §1.6 RF-18…RF-24 y §1.7 RF-28, tanda B sin número de issue,
  recepción «Pedidos hermanos»). Las pruebas fijan el estado directo en la colección.
- Los 402 `limite_trabajos` y `limite_miembros` (→ #18 RF-12 · Spec §1.4 · `01-spec-RF-12.md` §3 SÍ, mismo bloque 5) y el
  403 «Confirma tu correo para continuar» (→ #18 RF-06 · Spec §1.3, `01-spec-RF-06.md` §3 SÍ, bloque 4).
- Fijar el orden entre el 402 `cuenta_suspendida`, el 403 de rol, el 403 de correo sin verificar y los 402 de RF-12 cuando
  se cumplen a la vez: ningún Cn lo fija y las pruebas usan un rol que alcanza, un admin verificado y una empresa bajo sus
  límites (Respuesta RF-13 · P2 y P3: se acepta el supuesto, S5).
- La sesión de soporte de solo lectura (→ #18 RF-17 · Spec §1.5 · `01-spec-RF-17.md` §3 SÍ, bloque 7): es otra regla (rol
  efectivo lector), no esta.
- Rutas de perfil de facturación y de plan (`account/billing-profile`, `account/subscribe`, `account/change-plan`…: Spec
  §1.6, tanda B sin número de issue): no existen aún; como no son de los cuatro grupos, esta regla no las toca.
- Detener los procesos de un trabajo que ya estaban en curso al suspender, ni la purga de retención actual (no son una
  petición de la persona; la purga no es «por falta de pago»).
- Que `DELETE org` borre la suscripción y lo demás de la empresa (Respuesta RF-25 · P2; lo construyen RF-11 y RF-25).
- Pantallas: la franja y el manejo del 402 en la app de cada nicho (Spec §1.9 RF-40, tanda C sin número; el issue pide
  «Solo backend»). Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md` (§8).
- Rutas nuevas o cambios en `capabase_core/src/api/rutas.ts`, `capabase_core/src/api/handler.ts` y los `casos-*.ts` de la
  matriz: el handler ya serializa `{ error, code }` con el status del `HttpError` y esta RF no agrega rutas.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), los tests existentes (incluidos los
  de bloques cerrados), dependencias nuevas o refactor de otras funciones de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/solo-lectura.ts` | crear | el texto literal, el código `cuenta_suspendida` y la función que, con la sesión, lee el estado (por `plataforma/suscripciones.ts`) y lanza el `HttpError(402, …)` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: cada método de mutación de trabajos, mantenedores, plantillas y equipo (salvo quitar persona y anular invitación) llama a esa función al empezar; sin lógica de estado aquí |
| `capabase_core/src/cuentas/invitaciones.ts` | modificar | (lo crea RF-08, bloque 4) solo si `POST team`, `reset-link` o `resend` no pasan por un método de `capabase.ts`: la misma llamada al empezar |
| `capabase_core/src/plataforma/cuenta.ts` | modificar | (lo crea RF-11, mismo bloque) solo para importar el texto de `solo-lectura.ts` en la franja `suspendida` en vez de repetirlo |
| `capabase_core/test/solo-lectura.test.ts` | crear | pruebas de C1…C7 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (datos inventados). Partida común «E»: `Capabase` armado como la matriz de RF-03
(`capabase_core/test/aislamiento.test.ts`: pack de prueba con un mantenedor, una plantilla fija y un tipo de cotejo,
carpeta temporal, `LocalStorage`, `LocalGateway`, `secret: "s"`) con `MemoryStore` y un doble de `Correo.enviar`
(`CapabaseConfig.correo`, RF-26) que cuenta sus llamadas. Mientras la suscripción está en `prueba`: «Empresa Prueba»
creada con `POST /api/auth/register` (admin `admin@prueba.test`, con `correoVerificado: true` puesto directo en `users`,
porque las cuentas nuevas nacen sin verificar: Respuesta RF-06 · P1); un editor `editor@prueba.test` (insertado en `users`
con `hashPassword`); una invitación pendiente a `pendiente@prueba.test` creada con `POST /api/team`; un trabajo con un
archivo subido y procesado hasta `generada` (con una salida); un ítem del mantenedor; y una copia Word propia de la
plantilla fija subida con `PUT templates/:id/docx`.
«Suspender» = `app.store.paraEmpresa(<id de la empresa>).collection("suscripciones").update(<id>, (x) => { x.estado =
"suspendida"; x.suspendidaPor = "operador"; })`. Sesiones por `POST /api/auth/login`; llamadas por `createHandlers(app)`
con `Request` estándar. «402 de RF-13» = status 402 y cuerpo JSON igual (`toEqual`) a
`{ "error": "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.", "code": "cuenta_suspendida" }`.
«Foto de E» = los registros de la empresa en `jobs`, `catalog_items` y `users`, sus invitaciones pendientes (`GET team`
→ `invitaciones`) y los bytes de `GET templates/:id/docx`.

- **C1** · Dado E suspendida, la sesión del admin y la foto de E · Cuando la prueba toma de `RUTAS` cada entrada con
  `sesion: true`, sin `operador: true`, `metodo` ≠ `GET`, primer segmento del `patron` en `jobs`, `catalogs`, `templates`
  o `team`, salvo `DELETE team/:id` y `DELETE team/invitations/:id`, y la llama con los ids de E (el trabajo, su archivo,
  el ítem, la plantilla fija, el editor, la invitación) y un cuerpo válido (JSON o el formulario con un `.docx` donde la
  ruta pide archivo) · Entonces cada una responde el 402 de RF-13, también `DELETE /api/jobs/<id del trabajo>`,
  `POST /api/jobs/<id>/feedback` y `POST /api/jobs/<id>/compare`; la lista llamada incluye las 24 rutas de §3 SÍ (con los
  bloques 1 y 4 construidos); una ruta de esa lista para la que la prueba no tiene ids ni cuerpo hace fallar la prueba; la
  foto de E es igual (`toEqual`) a la de antes (el trabajo sigue en `jobs`); y el doble de correo no se llamó
  · **Respuesta:** issue.md §Respuestas RF-13 · P4 (`issue.md:35`: se acepta S3) e INT-1 · P3 (`issue.md:24`)
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C1 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas y equipo responde 402»
- **C2** · Dado E suspendida y la sesión de `editor@prueba.test` · Cuando llama `POST /api/jobs` con
  `{ "templateId": "<la plantilla fija>" }` y `POST /api/catalogs/<mantenedor>` con un ítem válido · Entonces ambas
  responden el 402 de RF-13 y la empresa sigue con 1 trabajo y 1 ítem
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C2 · el editor también recibe 402»
- **C3** · Dado E suspendida y la sesión del admin · Cuando llama `GET /api/jobs`, `GET /api/jobs/<id>`,
  `GET /api/jobs/<id>/files/<archivo>?download=1`, `GET /api/jobs/<id>/outputs/<salida>?format=docx&download=1`,
  `GET /api/org/export`, `GET /api/catalogs/<mantenedor>`, `GET /api/templates`, `GET /api/templates/<id>/docx`,
  `GET /api/team`, `GET /api/settings`, `GET /api/account` y `GET /api/plans` · Entonces cada una responde 200; la del
  archivo trae los mismos bytes que se subieron, la de la salida un cuerpo no vacío, `GET /api/org/export` un zip
  (`Content-Type: application/zip`) y `GET /api/account` `estado: "suspendida"`
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C3 · cuenta suspendida: ver, descargar y exportar siguen»
- **C4** · Dado E suspendida y la sesión del admin · Cuando llama, en este orden, `PATCH /api/settings` con
  `{ "orgName": "Empresa Prueba Dos" }`, `PATCH /api/auth/profile` con `{ "name": "Admin Prueba" }`,
  `PUT /api/notifications/preferences` con `{ "correo": { "trabajo_listo": false } }`,
  `DELETE /api/team/invitations/<id de la invitación>` y `DELETE /api/team/<id del editor>` · Entonces las cinco
  responden 200 (ninguna con `code: "cuenta_suspendida"`); después `GET /api/settings` trae `name: "Empresa Prueba Dos"`
  y `GET /api/team` ya no trae al editor en `miembros` ni a `pendiente@prueba.test` en `invitaciones`
  · **Respuesta:** issue.md §Respuestas RF-13 · P1 (`issue.md:35`: se acepta S2, anular una invitación es «quitar
  miembros») y RF-27 · P1 (`issue.md:42`: `trabajo_listo` se puede apagar)
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C4 · ajustes, perfil, avisos y quitar personas siguen»
- **C5** · Dado E suspendida y la sesión del admin · Cuando llama `DELETE /api/org` con
  `{ "confirmacion": "Empresa Prueba" }` · Entonces responde 200 `{ "ok": true }` y `orgs` ya no tiene la empresa
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C5 · dar de baja la empresa sigue disponible»
- **C6** · Dado E con la suscripción fijada directo, un caso por estado, en `prueba`, `activa` y `pago_pendiente`, y la
  sesión del admin · Cuando llama `POST /api/jobs` con `{ "templateId": "<la plantilla fija>" }` y
  `POST /api/catalogs/<mantenedor>` con un ítem válido · Entonces ambas responden 201 en los tres estados; y dado E
  suspendida, tras un `POST /api/jobs` que responde el 402 de RF-13, cuando la suscripción pasa a `activa` directo en la
  colección, el siguiente `POST /api/jobs` responde 201 sin crear un `Capabase` nuevo
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C6 · solo el estado suspendida bloquea y se lee en cada mutación»
- **C7** · Dado E suspendida y `session` = la sesión del admin que devuelve `await app.login("admin@prueba.test", <su
  contraseña>)` · Cuando se llama directo al motor `app.createJob(session, { templateId: "<la plantilla fija>" })` y
  `app.createCatalogItem(session, "<mantenedor>", <ítem válido>)` · Entonces ambas promesas rechazan con un `HttpError`
  de `status` 402, `code` `"cuenta_suspendida"` y `message` igual al texto del 402 de RF-13, y la empresa sigue con 1
  trabajo y 1 ítem
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C7 · la regla está en el motor, no en el handler»
- **C8** · Dado el cambio construido (bloque 5 completo, con RF-11) · Cuando se corre desde la raíz
  `grep -rn "Tu cuenta está suspendida: puedes ver y exportar tus datos" capabase_core/src | wc -l` · Entonces imprime
  `1`, y `grep -rln "Tu cuenta está suspendida: puedes ver y exportar tus datos" capabase_core/src` imprime solo
  `capabase_core/src/plataforma/solo-lectura.ts` (hoy ambos no encuentran nada: medido con Grep sobre `capabase_core/src`)
  · **Verifica:** los dos comandos (grep y no vitest: mide que la regla y su texto viven en un solo lugar, RF-13)
- **C9** · Dado el cambio completo · Cuando se corren `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` desde la raíz · Entonces ambos terminan con código 0 (las cuentas de las
  pruebas existentes quedan en `prueba` y siguen pudiendo mutar)
  · **Respuesta:** issue.md §Respuestas INT-1 · P5 (`issue.md:26`: `core.test.ts` y `privacidad.test.ts` solo deben pasar en verde)
  · **Verifica:** los dos comandos (antes, `test -d node_modules || pnpm install --frozen-lockfile`; skill `reglas-proyecto`)
- **C10** · Dado el cambio construido · Cuando se corre desde la raíz
  `grep -cE "HttpError\(402|[\"']suspendida[\"']" capabase_core/src/engine/capabase.ts` · Entonces imprime `0`
  (`capabase.ts` no compara el estado ni lanza el 402: solo llama a `plataforma/solo-lectura.ts`; hoy también imprime `0`,
  medido con Grep sobre `capabase_core/src`)
  · **Respuesta:** issue.md §Respuestas INT-1 · P8 (`issue.md:29`: `capabase.ts` crece solo con cableado)
  · **Verifica:** el comando (grep y no vitest: mide dónde vive la lógica, no un comportamiento)

Camino de error y Regla D: el camino de error es el 402 de RF-13 con su texto literal (C1, C2, C7). No hay pantalla en
esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** esta RF no escribe en la base: solo lee el estado de la suscripción en cada mutación de los cuatro
  grupos. Una lectura por `plataforma/suscripciones.ts` de una empresa sin suscripción la crea en `prueba` (RF-11 C12, S3
  de `01-spec-RF-11.md`): esa escritura es de RF-11, y en producción ocurre en la primera mutación de cada empresa
  existente si antes nadie pidió `GET account`. No escribe en ningún orquestador. Ninguna prueba escribe en una base real
  ni llama al orquestador: `MemoryStore`, carpeta temporal y correo doble, con datos inventados (RO-86, RO-45).
- **Riesgo de servicio:** un error en la regla deja a todas las empresas sin poder crear trabajos (402 o 500 en cada
  mutación). En esta tanda ninguna empresa real queda `suspendida` (solo la consola de RF-16 o la tanda B cambian el
  estado), y C6 y C9 comprueban que `prueba`, `activa` y `pago_pendiente` siguen mutando.
- **Riesgo de seguridad:** el 402 no revela datos (cuerpo fijo); con la cuenta suspendida una sesión de B que pide una
  mutación con un id de A puede recibir 402 en vez de 404, lo que tampoco dice si ese id existe (RN-01).
- **Nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` y crea `capabase_core/src/plataforma/**`
  (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto` §revisor-riesgo); `cuentas/**` también es
  alto. Ya es el máximo; nunca auto-merge.
- **Dependencia de bloques:** C1 llama las rutas de equipo de RF-08 (bloque 4) y C4 la de preferencias de RF-27
  (bloque 3); si uno quedó PARCIAL, la lista de C1 sale de `RUTAS` igual y C4 usa solo las rutas que existen. C3, C6 y
  C8 dependen de RF-11 en el mismo bloque (`GET account`, la colección y la franja); C1 depende de la marca `operador`
  del tipo de `RUTAS` (RF-03, bloque 1).
- **Choque a cuidar en el bloque 5:** la franja `suspendida` de RF-11 (su C7) usa el mismo texto; C8 exige que esté
  escrito una sola vez, así que `plataforma/cuenta.ts` lo importa de `solo-lectura.ts` (`01-spec-RF-11.md` §6 ya lo
  prevé). No cambia ningún criterio de RF-11. `solo-lectura.ts` no abre `suscripciones` directo (RF-11 C14).
- **S1** · Campos del registro de suscripción `estado` y `suspendidaPor`: `01-spec-RF-11.md` §3 SÍ y diseño §3.
- **S2** · Lo que no es de los cuatro grupos sigue sin cambios (sesiones, contraseña, verificación, avisos, ajustes,
  perfil, `DELETE org`) y anular una invitación cuenta como «quitar miembros»: RF-13 nombra solo esos cuatro grupos y
  lista «ajustes, perfil de facturación y plan» entre lo que sigue; aceptado (`issue.md:35`, RF-13 · P1).
- **S3** · El 402 no depende del estado del trabajo ni del cuerpo (§3 SÍ), y borrar un trabajo suelto también responde
  402: RF-13 dice «toda mutación … responde 402» sin excepciones; aceptado (`issue.md:35`, RF-13 · P4).
- **S4** · Solo `estado: "suspendida"` bloquea; `prueba` con `pruebaHasta` ya pasado sigue mutando hasta que la tarea
  `prueba` de la tanda B la suspenda (`01-spec-RF-11.md` S6).
- **S5** · El orden entre el 402 `cuenta_suspendida`, el 403 de rol, el 403 de correo sin verificar y los 402 de RF-12 no
  se fija (ningún Cn lo mide); aceptado (`issue.md:35`, RF-13 · P2 y P3). `01-spec-RF-12.md` cita este supuesto.

## 7. Preguntas abiertas
- Ninguna. Las cuatro de la primera versión (P1 anular invitación, P2 orden frente al 403 de rol, P3 orden frente a
  `limite_trabajos`, P4 borrar un trabajo suelto) quedaron respondidas en `issue.md` §Respuestas, línea 35 («se acepta el
  supuesto»), y están aplicadas en C4, C1, §3 NO y S2, S3 y S5. La segunda ronda (`issue.md:38-49`) no traía preguntas de
  esta RF; RF-27 · P1 (`issue.md:42`) confirma el evento que usa C4.

## 8. Fuera de la Spec
- Una fila de bitácora por cada mutación rechazada: la Spec no la pide.
- Que el SDK (`capabase_core/src/client.ts`) exponga el `code` del error y el contrato de interfaz lo documente: lo pide
  el diseño §14 para las pantallas, no la Spec; el issue acota la tanda a «API, motor y pruebas».
