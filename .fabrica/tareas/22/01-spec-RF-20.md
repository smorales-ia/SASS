# Spec · tarea 22 · RF-20 · Cobro manual (bloque 1 · proveedor, contrato y facturación)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22 (tanda, `· solo RF-20`)

## 1. Objetivo
El admin de una empresa contrata un plan con `POST account/subscribe { planId }` y, con el proveedor `manual` (el de
omisión), recibe las instrucciones de pago; los operadores de la plataforma reciben el correo «Pedido de plan con pago
manual». Cuando un operador registra el pago desde la consola (RF-16), ese pago se aplica como `pago_confirmado` y la
cuenta queda `activa`. Sin esto no hay forma de vender un plan sin una pasarela (RN-09). Solo backend (`issue.md:16`).

## 2. Contexto (fuentes)
- **Spec §1.6 · RF-20** (cobro manual: respuesta `{ tipo: "instrucciones", texto }`, `CAPABASE_COBRO_INSTRUCCIONES` o
  «Te contactaremos para coordinar el pago.», aviso a los operadores, pago del operador → `pago_confirmado`).
- Spec §1.6 · RF-18 (proveedor `manual` de omisión; `pago_confirmado` aplicado en un solo lugar y una sola vez en
  `eventos_cobro` con clave `<proveedor>:<id externo>`; pago confirmado → cobro pagado, `activa`, período nuevo y aviso).
- Spec §1.6 · RF-19 («Solo admins»; la fila nombra `POST account/subscribe`). Spec §1.3 · RF-06 (sin correo confirmado
  no se contrata un plan: 403 «Confirma tu correo para continuar»). Spec §1.4 · RF-13 (con la cuenta suspendida el plan
  sigue disponible). Spec §1.5 · RF-14 (operadores, `activo`, consola en `/plataforma`), RF-16 (`POST
  plataforma/orgs/:id/payments`), RF-17 (sesión de soporte, rol efectivo lector).
- Spec §1.7 · RF-25 (un aviso por destinatario y canal; correo que falla queda para reintento), RF-30 (texto de
  `operador_pago_manual` y de `pago_recibido`). RN-05 (montos texto CLP), RN-07 (plan sin precio → solo manual), RN-09
  (sin proveedor de pago, el cobro es manual).
- ADR-034 (capa estructural; módulo `cobro` en `capabase_core`), ADR-002 (núcleo + pack), ADR-010 (nada se aprueba sin
  persona: el pago lo registra un operador).
- El mapa no marca ⚠ en RF-18, RF-19 ni RF-20 (`00-recepcion.md` §Requisitos).
- Diseño de referencia, no normativo: `capa_estructura_sass/01-diseno-construccion.md` §9.1, §9.2, §14, §15.
- Specs anteriores que dejan a esta RF: `.fabrica/tareas/18/01-spec-RF-29.md:108-110` (resolver `operadores` a correos
  «lo emite RF-20») y `.fabrica/tareas/18/01-spec-RF-16.md:38` (pago manual «se aplica como `pago_confirmado`», tanda B).
- Código medido (FA-48): `plataforma/cobros.ts:63` dice hoy «No cambia la suscripción (RF-20, tanda B)»;
  `avisos/avisos.ts:186-188` devuelve `[]` para `operadores`; `api/rutas.ts` no tiene `account/subscribe`; no existe
  `capabase_core/src/cobro/`. Nada de RF-20 está hecho.

## 3. Alcance
**SÍ**
- `POST account/subscribe { planId }` como ruta con sesión de empresa (`emp`) en `RUTAS`, con su caso en la matriz de
  aislamiento (RF-03).
- Con el proveedor `manual`: respuesta 200 `{ tipo: "instrucciones", texto }`; `texto` = valor de
  `CAPABASE_COBRO_INSTRUCCIONES` o, sin valor o vacía, «Te contactaremos para coordinar el pago.» (RF-20).
- Implementación `manual` de `ProveedorCobro.iniciar` en `capabase_core/src/cobro/manual.ts` (RF-18 la nombra; RF-20
  fija su comportamiento).
- Aviso `operador_pago_manual` al contratar: un correo a cada operador con `activo: true` y a ninguno inactivo;
  `{empresa}` = nombre de la empresa, `{plan}` = nombre del plan (S2), `{enlace}` = `CAPABASE_APP_URL` + `/plataforma…`
  (S3). Resolver el destinatario `operadores` en `avisos/avisos.ts` (lo deja aquí `#18 01-spec-RF-29.md:108`).
- Sin operadores activos, o con el correo caído, contratar responde igual (RN-09, RF-25).
- Solo un admin contrata: editor, lector y sesión de soporte → 403 (RF-19 «Solo admins», RF-17). Correo sin confirmar
  → 403 «Confirma tu correo para continuar» (RF-06, con `exigirCorreoVerificado`). Plan inexistente o sin `planId` →
  400 sin efectos (S4).
- Con la cuenta `suspendida`, contratar sigue disponible (RF-13).
- `POST plataforma/orgs/:id/payments` (RF-16) aplica el pago como evento `pago_confirmado` por la función única de RF-18,
  con `idExterno` = id del cobro creado: un solo cobro en `cobros`, fila `manual:<id del cobro>` en `eventos_cobro`,
  suscripción `activa` y aviso `pago_recibido` a los admins. Un pago inválido (400) no aplica nada.
- Ajustar las dos pruebas existentes que hoy fijan «el pago no cambia la suscripción» (§4).

**NO**
- La interfaz `ProveedorCobro`, elegir el proveedor con `CAPABASE_COBRO`, el aviso único en el log, «un plan sin precio
  usa siempre `manual`», `cobro/aplicar.ts`, la colección `eventos_cobro` y qué hace `pago_confirmado` por dentro (período
  nuevo, aviso), las rutas `cobro/:proveedor/*` y la batería de contrato (→ #22 RF-18, bloque 1 · Spec §1.6; la spec de
  RF-18 aún no está escrita: se compone con esta en el mismo bloque).
- `GET/PUT account/billing-profile` y el 400 «Completa los datos de facturación de tu empresa» (→ #22 RF-19, bloque 1 ·
  Spec §1.6; mismo caso).
- La respuesta `{ tipo: "redirigir", url }` y todo Mercado Pago (→ #22 RF-21, bloque 2 · Spec §1.6).
- Un pago que reactiva una cuenta `suspendida` (`cuenta_reactivada`) y el período manual vencido → `pago_pendiente`
  (→ #22 RF-23, bloque 3 · Spec §1.6) y la tarea diaria que lo corre (→ #22 RF-28, bloque 4 · Spec §1.7).
- `POST plataforma/orgs/:id/sync` con `sincronizar` (RF-18): se queda como está.
- Pasar `manual` por la batería de contrato: RF-20 no lo pide (RF-21, RF-43 y RF-44 sí dicen «Pasa la batería»).
- Dejar la suscripción «en espera» o guardar el plan pedido para aplicarlo con el pago (diseño §9.2; la Spec no lo dice:
  P1). Crear un cobro `pendiente` al contratar.
- Que anular un cobro manual (`PATCH plataforma/payments/:id`) deshaga la activación: la Spec no lo dice.
- Pantallas, el SDK (`capabase_core/src/client.ts`) y `capabase_core/docs/CONTRATO-UI.md`: la tanda es solo backend
  (`issue.md:16`); la pantalla Plan es RF-39 (Spec §1.9, tanda C sin número de issue).
- Cambiar textos del catálogo (`avisos/textos.ts`, `avisos/catalogo.ts`): `operador_pago_manual` ya está con el texto de
  RF-30. Reintentar correos a operadores (P2). Refactor de `plataforma/cobros.ts` más allá del comentario.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/manual.ts` | crear | proveedor `manual`: `iniciar` → `{ tipo: "instrucciones", texto }` con `CAPABASE_COBRO_INSTRUCCIONES` o el texto por omisión |
| `capabase_core/src/cobro/contratar.ts` | crear | `POST account/subscribe`: rol admin, correo confirmado, plan existente, proveedor (el que elige RF-18), respuesta y aviso `operador_pago_manual` |
| `capabase_core/src/api/rutas.ts` | modificar | `emp("POST", "account/subscribe")` |
| `capabase_core/src/api/handler.ts` | modificar | el caso de la ruta, que llama al motor |
| `capabase_core/src/engine/capabase.ts` | modificar | instanciar la contratación y exponer el método que usa el handler |
| `capabase_core/src/avisos/avisos.ts` | modificar | destinatario `operadores` = correo de cada operador `activo: true` (solo canal correo, sin `uid`) |
| `capabase_core/src/plataforma/acciones.ts` | modificar | `payments`: tras registrar el cobro, aplica `pago_confirmado` con la función única de RF-18 |
| `capabase_core/src/plataforma/cobros.ts` | modificar | el comentario de `registrarPago` deja de decir «No cambia la suscripción» |
| `capabase_core/test/cobro-manual.test.ts` | crear | pruebas de C1..C11 |
| `capabase_core/test/aislamiento/casos-contratar.ts` | crear | caso `POST account/subscribe` de la matriz (C12) |
| `capabase_core/test/consola-acciones.test.ts` | modificar | C9: tras el pago la suscripción queda `activa` (hoy espera `prueba`, línea 343) |
| `capabase_core/test/integracion-consola.test.ts` | modificar | C21: `extend-trial` antes del pago (con la cuenta `activa` respondería 409, línea 378) |

Las pruebas del núcleo viven en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo), no co-ubicadas.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/22/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (datos inventados; `Correo` simulado, nunca un envío real; los montos como texto):

Base común de C1–C9 («la empresa lista»): empresa «Empresa Prueba» en `prueba`, su admin con
`correoVerificado: true`, perfil de facturación completo (RF-19: razón social «Empresa Prueba SpA», RUT `11.111.111-1`,
giro «Servicios», dirección «Calle Falsa 123», comuna «Santiago», correo «facturacion@ejemplo.test»), plan `profesional`
(«Profesional») sembrado, `CAPABASE_COBRO` sin valor, `CAPABASE_APP_URL=https://app.ejemplo.test`.

- **C1** · Dado la empresa lista y `CAPABASE_COBRO_INSTRUCCIONES` sin valor · Cuando el admin llama `POST
  account/subscribe` con `{ "planId": "profesional" }` · Entonces responde 200 con el cuerpo exacto
  `{"tipo":"instrucciones","texto":"Te contactaremos para coordinar el pago."}`; lo mismo con la variable en `""`.
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C1 · instrucciones por omisión»
- **C2** · Dado la empresa lista y `CAPABASE_COBRO_INSTRUCCIONES` = «Transfiere a la cuenta 000-000 del Banco Ejemplo» ·
  Cuando el admin llama `POST account/subscribe { "planId": "profesional" }` · Entonces responde 200 con
  `{"tipo":"instrucciones","texto":"Transfiere a la cuenta 000-000 del Banco Ejemplo"}`.
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C2 · instrucciones de la variable»
- **C3** · Dado la empresa lista, el operador «op1@ejemplo.test» con `activo: true` y «op2@ejemplo.test» con
  `activo: false` · Cuando el admin llama `POST account/subscribe { "planId": "profesional" }` · Entonces el `Correo`
  simulado recibe exactamente 1 llamada, con `para` «op1@ejemplo.test», `asunto` «Pedido de plan con pago manual» y un
  `texto` que empieza con «Empresa Prueba pidió el plan Profesional. Coordina el pago y regístralo en la consola:
  https://app.ejemplo.test/plataforma» y termina en «.»; ninguna llamada a «op2@ejemplo.test»; la colección `avisos` de
  la empresa (por `paraEmpresa`) tiene 1 registro con `evento: "operador_pago_manual"`, `canal: "correo"`, sin `uid`, y
  ninguno de ese evento con `canal: "app"`.
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C3 · avisa solo a los operadores activos»
- **C4** · Dado la empresa lista y ningún operador con `activo: true` · Cuando el admin llama `POST account/subscribe {
  "planId": "profesional" }` · Entonces responde 200 con el mismo cuerpo de C1, el `Correo` simulado no recibe llamadas y
  `avisos` no tiene registros `operador_pago_manual`.
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C4 · sin operadores contratar responde igual»
- **C5** · Dado la empresa lista, «op1@ejemplo.test» activo y un `Correo` simulado que lanza `Error("caído")` · Cuando el
  admin llama `POST account/subscribe { "planId": "profesional" }` · Entonces responde 200 con el mismo cuerpo de C1 y el
  registro `operador_pago_manual` queda con `estado: "pendiente"`, `intentos: 1` y `error` «caído».
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C5 · el correo caído no cambia la respuesta»
- **C6** · Dado la empresa lista y tres sesiones: un editor, un lector y una sesión de soporte (RF-17) de esa empresa ·
  Cuando cada una llama `POST account/subscribe { "planId": "profesional" }` · Entonces las tres responden 403 con
  `{"error":"Tu rol no permite esta acción"}`, el `Correo` simulado no recibe llamadas y `avisos` no tiene registros
  `operador_pago_manual`.
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C6 · solo un admin contrata»
- **C7** · Dado la empresa lista pero su admin con `correoVerificado: false` · Cuando llama `POST account/subscribe {
  "planId": "profesional" }` · Entonces responde 403 con `{"error":"Confirma tu correo para continuar"}`, sin llamadas al
  `Correo` ni registros `operador_pago_manual`.
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C7 · sin correo confirmado no se contrata»
- **C8** · Dado la empresa lista · Cuando el admin llama `POST account/subscribe` con `{ "planId": "no_existe" }` y
  luego con `{}` · Entonces ambas responden 400 con `{"error":"El plan no existe"}`, sin llamadas al `Correo` ni registros
  `operador_pago_manual`, y la suscripción de la empresa queda igual (mismo `estado` y `planId`).
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C8 · plan inexistente»
- **C9** · Dado la empresa lista con la suscripción `suspendida` (`suspendidaPor: "operador"`) · Cuando el admin llama
  `POST account/subscribe { "planId": "profesional" }` · Entonces responde 200 con el mismo cuerpo de C1 (no 402
  `cuenta_suspendida`).
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C9 · una cuenta suspendida puede contratar»
- **C10** · Dado la empresa A en `prueba` con un admin y un operador con sesión · Cuando el operador llama `POST
  plataforma/orgs/<id de A>/payments` con `{ "monto": "45000", "fecha": "2026-11-30", "medio": "transferencia",
  "periodo": "2026-12", "motivo": "Transferencia recibida" }` · Entonces responde 201; la suscripción de A queda con
  `estado: "activa"`; `cobros` de A tiene exactamente 1 registro (`estado: "pagado"`, `proveedor: "manual"`, `monto:
  "45000"`); `eventos_cobro` tiene el registro con id `manual:<id de ese cobro>`; y `avisos` de A tiene 1 registro
  `evento: "pago_recibido"`, `canal: "app"`, `uid` = id del admin.
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C10 · el pago del operador se aplica como pago_confirmado»
- **C11** · Dado la empresa A en `prueba` · Cuando el operador llama `POST plataforma/orgs/<id de A>/payments` con el
  cuerpo de C10 pero `"monto": "45.000"` · Entonces responde 400; la suscripción sigue `prueba`; `cobros` de A está vacío;
  `eventos_cobro` no tiene registros que empiecen con `manual:`; y `avisos` de A no tiene `pago_recibido`.
  · **Verifica:** `capabase_core/test/cobro-manual.test.ts` › «C11 · un pago inválido no aplica nada»
- **C12** · Dado `RUTAS` con la ruta nueva · Cuando corre `pnpm --filter @capabase/core exec vitest run aislamiento` ·
  Entonces termina con 0 fallos, `RUTAS` tiene `{ metodo: "POST", patron: "account/subscribe", sesion: true }` sin
  `operador`, y la ruta sin cookie responde 401 `{"error":"Tu sesión terminó. Vuelve a entrar."}` (casos C1, C4, C5 y C8
  de `aislamiento.test.ts`, con el caso de `casos-contratar.ts`).
  · **Verifica:** `capabase_core/test/aislamiento.test.ts` › «C4 · una ruta con sesión sin caso hace fallar la matriz» y
  «C5 · toda ruta con sesión pide sesión»; y `git diff origin/dev...HEAD -- 'capabase_core/src/api/rutas.ts' ':(exclude).fabrica'`
  muestra la línea agregada `emp("POST", "account/subscribe"),`.
- **C13** · Dado las dos pruebas existentes de §4 ajustadas · Cuando corre `pnpm --filter @capabase/core exec vitest run
  consola-acciones integracion-consola` · Entonces termina con 0 fallos y `consola-acciones.test.ts` › «C9 · registrar un
  pago manual» espera `estado` `activa`.
  · **Verifica:** el comando y `git diff origin/dev...HEAD -- 'capabase_core/test/consola-acciones.test.ts' ':(exclude).fabrica'`
  (la línea con `toBe("prueba")` del C9 pasa a `toBe("activa")`).

Regla D (botón en vuelo, gerundio): no aplica, la tanda no trae pantallas (`issue.md:16`).

## 6. Riesgos y supuestos
- **Riesgo de datos:** contratar escribe en `avisos` y envía correos a los operadores; con `CORREO_PROVEEDOR=brevo` o
  `webhook` en un ambiente real el correo sale y no se deshace. Las pruebas usan el `Correo` simulado y la base en archivo
  o PGlite, nunca un proveedor real. El pago del operador pasa la cuenta a `activa` (reversible solo por otra acción del
  operador, con motivo). Ningún secreto nuevo: `CAPABASE_COBRO_INSTRUCCIONES` es texto visible para el cliente.
- **Riesgo de seguridad:** ruta nueva con sesión de empresa: el revisor-seguridad mira rol admin (C6) y correo confirmado
  (C7) en ella; el aviso a operadores no lleva datos de la persona que contrata, solo el nombre de la empresa y del plan.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/**` y `capabase_core/src/engine/**` (skill `reglas-proyecto`
  §revisor-riesgo; `factory.config.json` `riesgo.reglas_proyecto`) y `capabase_core/src/cobro/**` (mismo listado, ADR-034
  «Consecuencias»). Sin auto-merge: lo revisa smorales-ia.
- **S1** · Contratar con `manual` no cambia la suscripción ni crea un cobro: RF-20 solo pide la respuesta y el aviso; el
  operador fija el plan con `change-plan` (RF-16) y registra el pago. Fuente: Spec RF-20 y RF-16. Abierto en P1.
- **S2** · `{plan}` del aviso = `nombre` del plan («Profesional»), no su id: RF-30 es texto para personas y RF-10 da el
  nombre. `{empresa}` = `org.name`.
- **S3** · `{enlace}` = `CAPABASE_APP_URL` (sin barra final) + una ruta que empieza con `/plataforma` (RF-14: la consola
  entra por `/plataforma`); el detalle exacto lo elige el constructor (C3 solo mide el prefijo).
- **S4** · El 400 por plan inexistente reusa el texto del núcleo «El plan no existe» (`plataforma/acciones.ts:75`,
  `planes.ts:105`): la Spec no fija ese mensaje. Contratar un plan oculto (`visible: false`) no lo dice la Spec: ningún
  criterio lo fija (P3).
- **S5** · `pago_confirmado` del pago manual: `idExterno` = id del cobro que crea `registrarPago`, así la clave de
  `eventos_cobro` es `manual:<id del cobro>` (RF-18) y `aplicar` no inserta un segundo cobro (C10). Lo que hace
  `aplicar` (período nuevo, contenido de `pago_recibido`) es de RF-18.
- **S6** · Orden de las comprobaciones de contratar cuando falla más de una (rol, correo, plan, datos de facturación de
  RF-19): la Spec no lo fija; cada criterio falla una sola condición.

## 7. Preguntas abiertas
- P1 · Con cobro manual, ¿el plan pedido en `POST account/subscribe` se guarda para que el pago del operador lo active
  solo, o el operador lo fija con `change-plan` antes de registrar el pago (S1)? · **Bloquea:** no · **Se resuelve con:**
  Spec RF-20 (no lo dice) y RF-16; el diseño §9.2 dice «deja la suscripción en espera».
- P2 · Un correo a un operador que falla queda `pendiente`, pero el reintento horario lo descarta (`avisos.ts:250-253`
  busca a la persona por `uid` y un operador no tiene). ¿Los correos a operadores se reintentan como los demás (RF-25)? ·
  **Bloquea:** no · **Se resuelve con:** Spec RF-25 y RF-14; hoy el operador lo ve `fallido` en `GET plataforma/notifications`.
- P3 · ¿Se puede contratar un plan oculto (`visible: false`)? · **Bloquea:** no · **Se resuelve con:** Spec RF-10 y RF-16
  (el operador sí asigna planes ocultos, `#18 01-spec-RF-16.md` S4).

## 8. Fuera de la Spec
- «`iniciar` deja la suscripción en espera» y «el operador registra el pago … y motivo» (diseño §9.2): la Spec no trae el
  estado «en espera»; el motivo ya lo exige RF-16.
- Documentar `CAPABASE_COBRO_INSTRUCCIONES` en `capabase_core/README.md` (diseño §15): no lo pide la Spec.
