# Capa estructural de todo SaaS · Diseño de la construcción

> **Qué es:** el diseño de las piezas que todo SaaS de la fábrica necesita para venderse a empresas y que hoy faltan
> o están a medias: multiempresa, sesiones, autenticación, administración de la plataforma, cobro, interfaces
> comunes, bienvenida automatizada y avisos automatizados.
> **Para quién:** la fábrica (que lo construye con [02-plan-construccion-tandas.md](02-plan-construccion-tandas.md)),
> v0 (que dibuja las pantallas con [04-prompts-v0.md](04-prompts-v0.md)) y el responsable.
> **Fecha:** 05-dic-2026 · **Decidió:** el equipo (arquitectura, seguridad, producto, cobros en Chile, operación) con
> lo conversado con el responsable.
> **Manda sobre este documento:** la Spec (`docs/_md/…Especificacion_v*.md`). Los requisitos que la fábrica usa
> están en [03-requisitos-para-la-spec.md](03-requisitos-para-la-spec.md): este diseño explica el cómo y el porqué.

---

## 0. Decisiones de partida

| # | Decisión | Por qué |
|---|---|---|
| E1 | **No se compra un kit** (supastarter u otro): se completa lo propio | El núcleo ya resuelve empresas, roles, equipo, sesiones firmadas, privacidad, Postgres y S3. Migrar a un kit obliga a reconectar el motor completo (datos, API, usuarios, pantallas) para ganar menos de una décima parte. Su cobro (Stripe, Lemon Squeezy, Polar…) no sirve a una empresa chilena que necesita cobrar en pesos y entregar factura. Comprarlo después cuesta lo mismo: la decisión es reversible. |
| E2 | **Todo lo estructural vive en `capabase_core`** (lógica y API) **y en un paquete de pantallas comunes** que todos los nichos montan | Regla del proyecto: se construye una vez. Un nicho nuevo (`scripts/nuevo-nicho.mjs`) nace con todo esto. |
| E3 | **El paquete de pantallas comunes es esta carpeta**: `capa_estructura_sass/` pasa a ser el paquete `@capabase/estructura` (código en `src/`, documentos de diseño en la raíz) | El nombre ya dice lo que es; queda junto a su diseño. |
| E4 | **Cada SaaS es un despliegue con su propia base de datos** (como hoy) y **la consola del operador va dentro de cada SaaS** en `/plataforma` | Hoy un correo es único por base y las colecciones no se separan por nicho: compartir base entre nichos rompería eso. Una consola por SaaS evita conectar bases entre sí. Un panel que junte todos los SaaS queda para después (§17). |
| E5 | **Cobro con Mercado Pago** (suscripciones en CLP, el cliente paga en la página de Mercado Pago) **y cobro manual** (transferencia y factura emitida fuera); **Flow y Lemon Squeezy preparados** | El responsable ya tiene cuenta en Mercado Pago, que opera en Chile, cobra en pesos y tiene API de suscripciones. El cobro manual es como se le vende hoy a un estudio o empresa. Todos pasan por la misma interfaz `ProveedorCobro` con una batería de pruebas común: Flow (empresas chilenas) y Lemon Squeezy (venta en dólares fuera de Chile) se enchufan con una tarea suelta, sin tocar el resto. |
| E6 | **Factura electrónica (SII) manual en la v1**: el operador registra folio y PDF de cada cobro | Emitir DTE exige contratar un emisor (OpenFactura, Bsale, LibreDTE u otro): es decisión comercial del responsable. Queda la interfaz `EmisorDte` lista para enchufarlo (§9.7). |
| E7 | **Correo transaccional con Brevo por su API HTTP** (ya lo usa el n8n del responsable) y alternativa por webhook a n8n | Sin dependencias nuevas (`fetch`, como `S3Storage`). Sin correo configurado, los avisos se guardan y se ven en la app: el sistema funciona desde el día uno (mismo principio que el lector local sin IA). |
| E8 | **Tareas programadas por un endpoint protegido** que llama cada hora un workflow de n8n (o un cron de Railway) | Hoy la purga de retención solo corre al arrancar el servidor. Un endpoint idempotente sirve a cualquier planificador y se prueba igual que el resto de la API. |
| E9 | **Las pantallas las dibuja v0** desde [04-prompts-v0.md](04-prompts-v0.md); la fábrica las adapta y las conecta | Mismo método que ya funcionó con las interfaces de los dos nichos (ADR-045): v0 es la fuente visual y la integración respeta el contrato del núcleo. |
| E10 | **Seguridad hecha con lo que ya trae Node** (`node:crypto`: scrypt, HMAC, SHA-256, AES-GCM, números aleatorios) y algoritmos estándar (TOTP RFC 6238) con sus vectores de prueba oficiales | Nada de criptografía inventada ni dependencias nuevas para lo delicado. |

---

## 1. Principios que se aplican en cada pieza

1. **Aislamiento por defecto:** un dato de una empresa no se puede leer desde otra aunque una función nueva olvide
   revisarlo. El aislamiento lo garantiza la capa de datos, no la buena memoria (§4).
2. **Nada se borra por falta de pago.** Una cuenta suspendida queda en solo lectura y puede exportar todo
   (Ley 21.719). El borrado sigue siendo solo el que pide la empresa o la retención que ella configuró.
3. **Ningún dato de tarjeta pasa por el sistema:** el cliente paga en la página del proveedor (Mercado Pago, Flow o Lemon Squeezy).
4. **Toda acción del operador queda en la bitácora con su motivo**, y la empresa ve en su propia bitácora lo que el
   operador hizo con su cuenta.
5. **Textos fijos, sin IA**, en avisos, correos y pantallas. Español sobrio, sin signos de exclamación y sin nombres
   de modelos ni de proveedores de IA.
6. **Montos exactos:** CLP como texto canónico, sumas con `sumDecimals` y comparaciones con `equalDecimals`. Nunca
   aritmética de punto flotante.
7. **Funciona sin cuentas externas:** sin proveedor de pago configurado hay cobro manual, sin correo hay avisos dentro de la app y sin
   planificador las tareas también corren al arrancar.
8. **Valores de negocio como datos, no como código:** planes, precios, límites y días de prueba se cambian en la
   consola o en una variable, sin tocar el código.
9. **Lo que no se sabe queda vacío:** un plan sin precio se muestra «a convenir» y nunca un precio inventado.

---

## 2. Dónde vive cada pieza

```
capabase_core/src/
  datos/          ← NUEVO · acceso filtrado por empresa (ScopedStore) y filtro declarativo
  store/          ← cambia · Collection acepta filtro { orgId } traducido a SQL con índice
  auth/           ← cambia · sesiones en servidor, tokens de un solo uso, TOTP
  cuentas/        ← NUEVO · registro, verificación, recuperación, invitaciones, perfil de facturación
  plataforma/     ← NUEVO · operadores, planes, suscripciones, límites, estado de cuenta, consola
  cobro/          ← NUEVO · ProveedorCobro (manual, mercadopago; flow y lemonsqueezy preparados), batería de contrato, EmisorDte (manual)
  avisos/         ← NUEVO · catálogo de eventos, plantillas fijas, canales (app, correo), adaptadores de correo
  tareas/         ← NUEVO · planificador idempotente (purga, prueba, morosidad, cuota, bienvenida, limpieza)
  bienvenida/     ← NUEVO · estado de la bienvenida por empresa y trabajo de muestra
  engine/         ← cambia · Capabase delega en los módulos nuevos (no crece más capabase.ts)
  api/            ← cambia · rutas nuevas (§14), cookie del operador, endpoint de tareas, notificaciones de los proveedores de pago

capa_estructura_sass/            ← paquete @capabase/estructura (pantallas comunes)
  src/ui/         ← primitivas propias (mismo estilo radix-nova y mismas variables CSS que los nichos)
  src/acceso/ · src/bienvenida/ · src/configuracion/ · src/plan/ · src/avisos/ · src/plataforma/ · src/publico/
  src/rutas/      ← páginas listas para re-exportar desde cada app (app/entrar/page.tsx → export { default } …)
  v0/             ← lo que entrega v0, tal cual (fuente visual; no se compila)

capausuario_nicho_*/             ← cada nicho monta las rutas comunes y conserva su tema y su navegación
scripts/nuevo-nicho.mjs          ← cambia · el nicho nuevo nace con las rutas comunes montadas
```

**Riesgo:** `capabase_core/src/{datos,cuentas,plataforma,cobro,tareas}/**` se agregan como riesgo **alto** en
`factory.config.json` (`riesgo.reglas_proyecto`), igual que `engine`, `auth` y `api` (paso 0 del plan).

---

## 3. Modelo de datos

Todo sigue en el `Store` actual (archivo JSON en desarrollo, una tabla `capabase_entities` en Postgres). Colecciones
nuevas y cambios:

| Colección | Alcance | Campos principales |
|---|---|---|
| `orgs` (cambia) | global | `+ estadoCuenta`, `+ perfilFacturacion { razonSocial, rut, giro, direccion, comuna, correoFacturacion }` |
| `users` (cambia) | global (correo único por base) | `+ correoVerificado: boolean`, `+ versionSesion` (ya no se usa, ver `sesiones`), `+ preferenciasAvisos` |
| `sesiones` | global por `uid` | `id, uid, oid, creada, expira, ultimoUso, ip, agente, revocada?, soporte? { operadorId, motivo, hasta }` |
| `tokens` | global | `id, tipo (verificacion·recuperacion·invitacion·alta_operador), hash (SHA-256), email, oid?, uid?, rol?, invitadoPor?, expira, usado?, creado` |
| `intentos` | global | `id = sha256(correo + ip)`, `cuenta, desde, bloqueadoHasta` (compartido entre servidores) |
| `planes` | global | `id, nombre, descripcion, precioMensual (texto CLP o vacío), limites { trabajosMes, miembros }, visible, orden, idsProveedor? { flow?, lemonsqueezy? }, precioUsd?` |
| `suscripciones` | por empresa | `id, orgId, planId, estado, proveedor (manual·mercadopago·flow·lemonsqueezy), pruebaHasta?, periodoInicio, periodoFin, cancelarAlFinal, idExternoCliente?, idExternoSuscripcion?, morosaDesde?, suspendidaPor? (fin_prueba·impago·operador·cancelacion)` |
| `cobros` | por empresa | `id, orgId, monto (texto), moneda "CLP", estado (pendiente·pagado·rechazado·anulado), proveedor, idExterno, fecha, periodo, factura? { folio, archivo? }, registradoPor?` |
| `avisos` | por empresa | `id, orgId, uid?, evento, canal (app·correo), estado (pendiente·enviado·fallido·leido), intentos, asunto, cuerpo, clave (idempotencia), creado, enviado?, error?` |
| `operadores` | plataforma | `id, email, nombre, passwordHash, totpSecretoCifrado, totpUltimoPaso, codigosRespaldo[] (hash), activo, creado` |
| `bitacora_plataforma` | plataforma | `id, operadorId, accion, orgId?, motivo, detalle, fecha` |
| `tareas_corridas` | plataforma | `id = <tarea>:<fecha Santiago>`, `inicio, fin, resultado` (candado de idempotencia) |
| `eventos_cobro` | plataforma | `id = <proveedor>:<id externo>`, `recibido, procesado` (idempotencia de notificaciones) |
| `cola_trabajos` | plataforma | `id = <tipo>:<jobId>`, `tipo (leer·generar·leer_cierre·generar_cierre), orgId, jobId, por, estado (pendiente·en_curso), intentos, servidor?, vence?, creado` (cola de leer y generar, RF-79: un trabajo en curso por empresa, 1 intento + 3 reintentos; se quita al terminar) |

Las colecciones **por empresa** solo se acceden con el acceso filtrado (§4). Las **globales** y de **plataforma**
tienen una lista cerrada de funciones que las usan, comprobada por una prueba (§4.3).

---

## 4. Pieza 1 · Aislamiento entre empresas

**Problema actual.** Cada función del motor comprueba a mano que el dato sea de la empresa de la sesión (unas 23
comprobaciones en `capabase.ts`). Si una función nueva lo olvida, una empresa ve datos de otra. Además, con Postgres
cada `find` carga la colección completa y filtra en memoria (`postgres-store.ts:29`).

### 4.1 Filtro declarativo en la capa de datos
- `Collection.find(filtro?, pred?)` y `findOne(filtro, pred?)` aceptan `filtro: { orgId?: string; [campo]: valor }`
  (igualdad sobre campos de primer nivel). El predicado de JavaScript sigue existiendo para lo que no sea igualdad.
- **Postgres:** el filtro se traduce a `where collection = $1 and data->>'orgId' = $2` con un índice de expresión
  `(collection, (data->>'orgId'))`, creado en `ensureSchema()` de forma idempotente. Igual para `email`
  (`data->>'email'`) en `users`, `tokens` y `operadores`.
- **Archivo JSON:** el mismo filtro se aplica en memoria (mismo comportamiento y mismas pruebas).

### 4.2 Acceso filtrado por empresa (`ScopedStore`)
- `store.paraEmpresa(orgId).collection(nombre)` devuelve una colección que:
  - en `insert` **pone** `orgId` (y rechaza un ítem que traiga otro `orgId`);
  - en `find`/`findOne` **agrega** `orgId` al filtro;
  - en `get`/`update`/`remove` **comprueba** que el registro sea de esa empresa y, si no, responde «no existe»
    (`HttpError 404`), igual que si no existiera (no se revela que existe en otra empresa).
- El motor recibe la sesión y trabaja **solo** con `paraEmpresa(s.org.id)` para las colecciones por empresa
  (`jobs`, `files`, `outputs`, `catalogs`, `templates`, `audit`, `suscripciones`, `cobros`, `avisos`…).
- Las comprobaciones manuales existentes se conservan (defensa en profundidad), pero ya no son la única barrera.

### 4.3 Pruebas que lo demuestran
- **Matriz de aislamiento:** se crean dos empresas A y B con datos en cada colección; con la sesión de B se llama a
  **cada** endpoint con sesión usando ids de A: toda lectura, modificación o borrado responde 404, y ningún listado
  de B contiene datos de A. La lista de endpoints de la prueba se arma desde el enrutador, de modo que un endpoint
  nuevo sin caso en la matriz hace fallar la prueba.
- **Prueba de uso de colecciones:** recorre el código del núcleo y falla si una colección por empresa se abre con
  `store.collection(...)` fuera de `datos/` (lista blanca explícita).
- Las dos pruebas corren con `FileStore` y con `PostgresStore` (PGlite, como hoy).

### 4.4 Segunda barrera (después, opcional)
Seguridad por fila de Postgres con `set_config('app.org_id', …)` por transacción. No entra en la v1: la tabla ya
tiene RLS activado sin políticas para que la API de datos de Supabase no la vea, y el servidor es su dueño.

---

## 5. Pieza 2 · Sesiones

**Hoy:** token HMAC con `{ uid, oid, exp }` por 14 días; se valida contra la base en cada pedido (quitar a una
persona la deja fuera al tiro), pero no hay forma de cerrar una sesión, ni todas, ni de verlas.

**Diseño:**
- **Sesión en servidor:** al entrar se crea un registro en `sesiones`; el token pasa a llevar `{ sid, uid, oid, exp }`
  y la validación exige que la sesión exista, no esté revocada ni vencida, y que el usuario siga en esa empresa.
- `ultimoUso` se actualiza como mucho cada 5 minutos (no escribe en cada pedido).
- **Duración:** 14 días para usuarios (igual que hoy) y 8 horas para operadores. Una sesión de soporte (§8.4) dura 30
  minutos y no se renueva.
- **Acciones del usuario:** ver sus sesiones activas (dispositivo resumido del user-agent, IP, último uso), cerrar
  una, cerrar todas las demás. **Cambiar o restablecer la contraseña cierra todas las demás sesiones.**
- **Al quitar a una persona** de la empresa se revocan todas sus sesiones.
- **Tokens anteriores** (sin `sid`) dejan de valer: las personas vuelven a entrar una vez. Se avisa en el PR.
- **Cookie:** se conserva la actual por SaaS (`httpOnly`, `secure` en producción, `sameSite=lax`); el operador usa
  otra cookie (`capabase_op_<pack>`) con `sameSite=strict` y ruta `/`.
- **Límite de intentos compartido:** pasa de la memoria del proceso a la colección `intentos` (8 intentos fallidos
  por correo e IP en 15 minutos → espera de 15 minutos, mismos valores que hoy). Así vale con varios servidores.

---

## 6. Pieza 3 · Autenticación: verificación, recuperación e invitaciones

Base común: **tokens de un solo uso** (`auth/tokens.ts`).
- Se generan con 32 bytes aleatorios (`randomBytes`) codificados en base64url; **se guarda solo su SHA-256**.
- Se consumen una sola vez (se marcan `usado` dentro de un `update` atómico) y vencen: verificación 24 h,
  recuperación 1 h, invitación 7 días, alta de operador 24 h.
- El enlace usa `CAPABASE_APP_URL` (URL pública del SaaS): `…/acceso/verificar?t=…`, `…/acceso/restablecer?t=…`,
  `…/acceso/invitacion?t=…`, `…/plataforma/alta?t=…`.

| Flujo | Qué pasa | Detalles |
|---|---|---|
| **Crear cuenta** | Crea empresa + admin + suscripción en prueba; envía el correo de verificación; deja entrar enseguida | Sin verificar puede usar la prueba, pero no puede invitar personas ni suscribirse a un plan. Franja persistente «Confirma tu correo» con «Reenviar» (máximo 1 cada 60 s). |
| **Verificar correo** | Consume el token y marca `correoVerificado` | Token vencido o usado → mensaje claro y botón para pedir otro. |
| **Olvidé mi contraseña** | Siempre responde lo mismo, exista o no el correo («Si el correo está registrado, te enviamos un enlace») | Límite: 3 pedidos por correo por hora. |
| **Restablecer** | Consume el token, guarda la nueva contraseña (mínimo 8 caracteres, como hoy), cierra todas las sesiones y avisa por correo | — |
| **Invitar** | El admin escribe correo y rol; se crea un token de invitación y se envía el enlace | Ya no se muestra una contraseña temporal. La invitación pendiente cuenta para el límite de miembros. El admin puede reenviarla o anularla. Si el correo ya tiene cuenta en esta base: «Ya existe una cuenta con ese correo» (igual que hoy: un correo pertenece a una sola empresa por SaaS). |
| **Aceptar invitación** | Muestra empresa, quién invita y rol; pide nombre y contraseña; crea el usuario ya verificado y abre su sesión | — |
| **Restablecer el acceso de un miembro** (admin) | Reemplaza la «contraseña temporal» actual: envía al miembro un enlace de restablecimiento | — |

Fuera de la v1: inicio de sesión con Microsoft, una persona en varias empresas (§17). El segundo factor para usuarios
de las empresas y el ingreso con Google entraron con la Spec v0.3.0 (RF-50, RF-51, ADR-050).

---

## 7. Pieza 4 · Planes, límites y estado de cuenta

### 7.1 Planes (datos que edita el operador)
- Semilla al crear la base (si `planes` está vacía): **Inicial**, **Profesional** y **Empresa**, con precio vacío
  («a convenir») y límites de partida: 30, 150 y 1.000 trabajos al mes; 3, 10 y 50 miembros. El responsable pone
  nombres, precios y límites definitivos en la consola: el código no los fija.
- `precioMensual` es texto CLP sin decimales (`"49000"`) o vacío. Un plan sin precio no se puede contratar con un proveedor de pago:
  muestra «Contactar» y se activa con cobro manual.
- Cambiar el precio de un plan no cambia solo el monto de las suscripciones vigentes: siguen con su precio hasta que
  el operador las cambie (con Mercado Pago, `PUT /preapproval/{id}` con el monto nuevo; con Flow, un plan nuevo
  `<id>_v<n>`).

### 7.2 Estados de la cuenta

```
           registro                pago confirmado
  ────────────►  prueba  ──────────────────────────────►  activa  ◄──────────┐
                   │ vence sin plan                         │ pago falla     │ pago
                   ▼                                        ▼                │
              suspendida ◄──────── día 10 sin pago ──── pago_pendiente ──────┘
              (fin_prueba·impago·operador·cancelacion)
                   ▲                                        │ cancelar
                   └──────────── fin del período ◄─────── activa (cancelarAlFinal)
```

| Estado | Acceso | Franja visible |
|---|---|---|
| `prueba` | Completo, con los límites del plan de prueba (`CAPABASE_PLAN_PRUEBA`, por omisión «profesional») | «Te quedan N días de prueba · Elegir plan» |
| `activa` | Completo, con los límites de su plan | Ninguna (salvo cuota ≥ 80 %) |
| `pago_pendiente` | Completo durante la gracia (`CAPABASE_DIAS_GRACIA`, por omisión 10) | «No pudimos cobrar tu plan · Actualizar medio de pago» |
| `suspendida` | **Solo lectura:** ver, descargar y exportar; ajustes, equipo (solo quitar) y plan | «Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.» |

- La prueba dura `CAPABASE_DIAS_PRUEBA` (por omisión 14) desde el registro.
- **Solo lectura** se aplica en un único lugar del motor: toda mutación de `jobs`, `catalogs`, `templates` y
  `team` (salvo quitar miembros) responde **402** con código `cuenta_suspendida` y el texto de la franja.

### 7.3 Límites
- `trabajosMes`: trabajos **creados** en el mes calendario de America/Santiago. Al llegar al límite, crear un trabajo
  responde 402 `limite_trabajos`: «Llegaste al límite de N trabajos de tu plan este mes. Puedes cambiar de plan o
  esperar al próximo mes.»
- `miembros`: personas + invitaciones pendientes. Invitar por encima responde 402 `limite_miembros`.
- `GET /api/account` entrega uso y límites para mostrarlos en Plan y en las franjas (80 % y 100 %).

---

## 8. Pieza 5 · Administración de la plataforma (el operador)

### 8.1 Quién es el operador
Una persona del equipo que vende y atiende el SaaS (el responsable y quien él sume). **No es un usuario de una
empresa:** vive en `operadores`, entra por `/plataforma` con su propia cookie y no puede iniciar sesión en la app de
las empresas con esas credenciales.

### 8.2 Alta y acceso seguro
- **Primer operador:** si `operadores` está vacía y existe `CAPABASE_OPERADOR_EMAIL`, al arrancar se crea un token
  de alta y se envía el enlace a ese correo (sin correo configurado, el enlace sale **una vez** en el log del
  servidor). El alta pide nombre, contraseña y la inscripción del segundo factor.
- **Segundo factor obligatorio (TOTP, RFC 6238):** SHA-1, 6 dígitos, paso de 30 s, ventana ±1. Secreto de 20 bytes
  en base32, guardado cifrado con AES-256-GCM (llave derivada de `SESSION_SECRET` con HKDF). Un código ya usado no
  se acepta de nuevo (`totpUltimoPaso`). 8 códigos de respaldo de un solo uso, guardados con hash.
- Sesión de 8 horas, límite de intentos propio y, si se define `CAPABASE_OPERADOR_IPS`, solo desde esas IP.
- Más operadores: un operador invita a otro (mismo flujo de alta).

### 8.3 Consola `/plataforma`
| Pantalla | Qué muestra | Acciones |
|---|---|---|
| **Resumen** | Empresas por estado (prueba, activa, pago pendiente, suspendida), altas de los últimos 30 días, ingreso mensual recurrente (suma exacta de los planes activos con precio), cobros del mes | — |
| **Empresas** | Tabla con nombre, plan, estado, uso del mes, miembros, último ingreso y fecha de alta; búsqueda y filtros por estado y plan | Abrir detalle |
| **Detalle de empresa** | Suscripción, perfil de facturación, uso, miembros (sin datos sensibles), cobros, avisos enviados, bitácora | Suspender, reactivar, cambiar plan, extender prueba, registrar pago manual, entrar como soporte. **Todas piden motivo.** |
| **Planes** | Catálogo con precio, límites, visibilidad y orden | Crear, editar, ocultar (nunca borrar un plan con suscripciones) |
| **Cobros** | Todos los cobros, con filtro por estado y período | Registrar folio y PDF de la factura, anular un cobro manual con motivo |
| **Avisos** | Registro de envíos con estado | Reintentar un aviso fallido |
| **Bitácora** | Acciones de los operadores | — |
| **Operadores** | Lista | Invitar, desactivar |

### 8.4 Entrar como soporte
- Pide motivo. Crea una sesión de soporte de 30 minutos, **solo lectura** (rol efectivo «lector»), marcada con
  `soporte { operadorId, motivo, hasta }`.
- La app muestra una franja fija: «Sesión de soporte de <operador> · solo lectura · termina a las HH:MM».
- Queda en la bitácora de plataforma **y en la bitácora de la empresa**, que su admin ve: quién, cuándo y por qué.

---

## 9. Pieza 6 · Cobro (pasarela de pago)

**Decisión del responsable (05-dic-2026):** ya tiene cuenta en **Mercado Pago**; en Flow todavía no. Por eso:
- la tanda B construye la **interfaz común**, una **batería de pruebas de contrato**, el **cobro manual** y el
  adaptador de **Mercado Pago**;
- **Flow** (empresas chilenas, CLP) y **Lemon Squeezy** (venta internacional en dólares) quedan **preparados**:
  requisito escrito en la Spec, referencia de su API en `referencias/` y la misma batería de contrato. Se construyen
  con **una tarea suelta** de la fábrica cuando el responsable tenga la cuenta, sin tocar nada más.

### 9.1 Interfaz común
```ts
interface ProveedorCobro {
  id: "manual" | "mercadopago" | "flow" | "lemonsqueezy";
  /** Empieza la contratación: redirige a la página de pago del proveedor o entrega instrucciones de pago manual. */
  iniciar(org: Org, plan: Plan): Promise<{ tipo: "redirigir"; url: string } | { tipo: "instrucciones"; texto: string }>;
  cambiarPlan(sus: Suscripcion, plan: Plan): Promise<void>;     // desde el próximo período
  cancelar(sus: Suscripcion): Promise<void>;                    // el acceso sigue hasta el fin del período pagado
  reanudar(sus: Suscripcion): Promise<void>;                    // deshace la cancelación pendiente
  /** Recibe una notificación (cabeceras, query y cuerpo crudo), verifica su firma si el proveedor la trae, consulta
   *  el recurso al proveedor y devuelve eventos normalizados. Nunca confía en el contenido de la notificación. */
  procesarNotificacion(n: { cabeceras: Record<string, string>; query: Record<string, string>; cuerpo: string }): Promise<EventoCobro[]>;
  /** Consulta el estado remoto (tarea diaria y botón «Sincronizar» de la consola). */
  sincronizar(sus: Suscripcion): Promise<EventoCobro[]>;
}
type EventoCobro =
  | { tipo: "pago_confirmado"; orgId: string; idExterno: string; monto: string; moneda: "CLP" | "USD"; fecha: string; periodo: string }
  | { tipo: "pago_rechazado"; orgId: string; idExterno: string; motivo: string }
  | { tipo: "suscripcion_cancelada"; orgId: string };
```
- `CAPABASE_COBRO=manual|mercadopago|flow|lemonsqueezy` elige el proveedor; si faltan sus variables, se usa
  `manual` y el log lo avisa una vez. Un plan sin precio usa siempre `manual`.
- Notificaciones en una sola ruta: `POST /api/cobro/<proveedor>/notificacion` (y `GET /api/cobro/<proveedor>/vuelta`
  para el regreso del navegador). La ruta responde 200 enseguida y es idempotente.
- **Los eventos se aplican en un solo lugar** (`cobro/aplicar.ts`): pago confirmado → `cobros` (pagado) + estado
  `activa` + período nuevo + aviso «pago recibido»; rechazo → `pago_pendiente` + `morosaDesde` + aviso. Cada evento
  se aplica una sola vez (`eventos_cobro`, clave `<proveedor>:<id externo>`).
- **Batería de contrato** (`cobro/contrato.test-kit.ts`): las mismas pruebas para todo adaptador, con `fetch`
  simulado: contratar → redirigir; notificación con firma inválida → rechazada sin efectos; notificación válida →
  consulta al proveedor → `pago_confirmado` una sola vez aunque llegue repetida; pago rechazado → `pago_rechazado`;
  cambiar plan, cancelar y reanudar llaman a lo que corresponde; `sincronizar` recupera un pago cuya notificación se
  perdió. Un adaptador nuevo está listo cuando pasa la batería.

### 9.2 Cobro manual
- `iniciar` deja la suscripción en espera y entrega instrucciones (texto de `CAPABASE_COBRO_INSTRUCCIONES`, por
  ejemplo los datos de transferencia; vacío → «Te contactaremos para coordinar el pago»). Avisa al operador.
- El operador registra el pago en la consola (monto, fecha, medio, período y motivo) → se aplica `pago_confirmado`.
- La tarea diaria marca `pago_pendiente` a las suscripciones manuales cuyo período venció sin pago.

### 9.3 Mercado Pago · primer proveedor real (se construye en la tanda B)
Verificado en mercadopago.cl/developers (Suscripciones) el 05-dic-2026. Referencia para construir sin red en
[referencias/mercadopago-suscripciones.md](referencias/mercadopago-suscripciones.md).

- **Modelo:** suscripción **sin plan asociado y con pago pendiente** (`POST /preapproval` con `status: "pending"`):
  el monto sale de nuestro catálogo de planes, Mercado Pago entrega un enlace de pago (`init_point`) y el cliente
  paga en la página de Mercado Pago, con o sin cuenta. Así ningún dato de tarjeta pasa por nuestro sistema (RN-03) y
  no hay que mantener planes duplicados en Mercado Pago.

| Paso | Llamada a Mercado Pago | Nuestro lado |
|---|---|---|
| Contratar | `POST /preapproval` con `reason` («{producto} · plan {plan}»), `external_reference` = `orgId`, `payer_email` (correo de facturación), `auto_recurring { frequency: 1, frequency_type: "months", transaction_amount, currency_id: "CLP" }`, `back_url` = `<APP_URL>/api/cobro/mercadopago/vuelta`, `status: "pending"` | Se guarda el id de la suscripción (`preapproval`) y se redirige a su `init_point` |
| Vuelta del navegador | — | Muestra «Estamos confirmando tu pago» y consulta `GET /preapproval/{id}`; nunca activa solo por la vuelta |
| Notificaciones | Tópicos `subscription_preapproval` (cambios de la suscripción) y `subscription_authorized_payment` (cada cobro); llegan a `<APP_URL>/api/cobro/mercadopago/notificacion` | Se valida la cabecera `x-signature` y se consulta el recurso (`GET /preapproval/{id}` o `GET /authorized_payments/{id}`) |
| Cobro de cada período | Mercado Pago cobra solo; reintenta hasta 4 veces en 10 días; tras 3 cuotas rechazadas cancela la suscripción | Cobro aprobado → `pago_confirmado`; rechazado → `pago_rechazado` |
| Cambiar plan | `PUT /preapproval/{id}` con el nuevo `auto_recurring.transaction_amount` | Rige desde el próximo cobro |
| Cancelar | `PUT /preapproval/{id}` con `status: "paused"` (deja de cobrar) | `cancelarAlFinal = true`; el acceso sigue hasta `periodoFin`; ahí la tarea pone `status: "canceled"` y la cuenta queda `suspendida (cancelacion)` |
| Reanudar | `PUT /preapproval/{id}` con `status: "authorized"` | Antes del fin del período |
| Sincronizar | `GET /preapproval/search?external_reference=<orgId>` y el detalle de sus cobros | Tarea diaria y botón de la consola: recupera notificaciones perdidas |

**Firma de las notificaciones:** la cabecera `x-signature` trae `ts=<marca de tiempo>,v1=<firma>`. Se arma el texto
`id:<data.id de la query, en minúsculas>;request-id:<cabecera x-request-id>;ts:<ts>;` y se calcula HMAC-SHA256 con la
clave secreta del webhook (`MP_WEBHOOK_SECRET`), en hexadecimal; debe ser igual a `v1` (comparación en tiempo
constante) y `ts` no debe tener más de 10 minutos. Si no coincide: 401 y nada más.

**Llamadas a la API:** `https://api.mercadopago.com` con `Authorization: Bearer <MP_ACCESS_TOKEN>` y JSON. Credenciales
de prueba y usuarios de prueba desde «Tus integraciones» de Mercado Pago. Las pruebas automáticas simulan `fetch`: la
nube de la fábrica no llega a Mercado Pago. La prueba real con un usuario de prueba la hace el responsable después
de la tanda B.

**Qué hay que confirmar en el sandbox** (queda en una tabla del adaptador para corregirlo en un solo lugar): el
nombre exacto del campo del enlace de pago en la respuesta (`init_point`), cómo se registra la URL de notificación
para suscripciones (la documentación indica configurarla al crear y no desde «Tus integraciones») y los estados de
cada cobro autorizado.

### 9.4 Flow · preparado (tarea suelta cuando exista la cuenta)
Verificado en developers.flow.cl (API 3.0.1) el 05-dic-2026. Referencia en
[referencias/flow-api-suscripciones.md](referencias/flow-api-suscripciones.md). Requisito RF-43 en la Spec.

| Paso | Llamada a Flow | Nuestro lado |
|---|---|---|
| Plan | `POST plans/create` con `planId` (`cb_<pack>_<plan>[_v<n>]`), `name`, `amount`, `currency=CLP`, `interval=3` (mensual), `urlCallback` = `<APP_URL>/api/cobro/flow/notificacion` | Se crea al contratar por primera vez un plan con precio |
| Cliente | `POST customer/create` con `name` (razón social), `email` (correo de facturación), `externalId` = `orgId` | — |
| Tarjeta | `POST customer/register` con `customerId` y `url_return` = `<APP_URL>/api/cobro/flow/vuelta` → responde `url` y `token`; se redirige a `url + "?token=" + token` | — |
| Vuelta del registro | Flow hace POST con `token` → `GET customer/getRegisterStatus` | `status "1"` = registrada → crear la suscripción |
| Suscripción | `POST subscription/create` con `planId`, `customerId`, `external_subscription_id` = `orgId`, `trial_period_days=0` | — |
| Pago de cada período | Flow hace POST con `token` a la `urlCallback` → `GET payment/getStatus` | Se aplica el evento |
| Vencidos | `GET invoice/getOverDue` en la tarea diaria | `pago_pendiente` |
| Cambiar plan | `POST subscription/changePlan` con `newPlanId` y `startDateOfNewPlan` = fin del período | — |
| Cancelar | `POST subscription/cancel` con `at_period_end=1` | — |

Firma: parámetros menos `s`, ordenados por nombre, concatenados `nombre`+`valor` sin separadores, HMAC-SHA256 con la
`secretKey` en hexadecimal. Las notificaciones solo traen un `token`: siempre se consulta a Flow.

### 9.5 Lemon Squeezy · preparado para vender en dólares fuera de Chile
Referencia en [referencias/lemonsqueezy-suscripciones.md](referencias/lemonsqueezy-suscripciones.md). Requisito
RF-44 en la Spec.
- Es **comerciante registrado** (vende a su nombre, cobra impuestos del país del comprador y te paga a ti). Sirve
  para clientes **fuera de Chile** que pagan en dólares. **No emite factura chilena**: para empresas chilenas se
  usa Mercado Pago, Flow o cobro manual.
- Los precios viven en Lemon Squeezy (una variante por plan, en USD): el plan guarda `idVarianteLemon` y
  `precioUsd` solo para mostrarlo.
- Contratar: `POST /v1/checkouts` con la tienda, la variante y `checkout_data.custom.org_id` → URL de pago.
- Notificaciones: cabecera `X-Signature` = HMAC-SHA256 del **cuerpo crudo** con el secreto del webhook; eventos de
  suscripción (`subscription_created`, `subscription_payment_success`, `subscription_payment_failed`,
  `subscription_cancelled`, `subscription_expired`…). Se confirma consultando `GET /v1/subscriptions/{id}`.
- **Antes de construirlo** el responsable confirma que su cuenta puede recibir pagos en Chile y el estado vigente del
  servicio (Lemon Squeezy pertenece a Stripe desde 2024).

### 9.6 Datos de facturación
Obligatorios para contratar: razón social, RUT (validado con las utilidades chilenas del núcleo), giro, dirección,
comuna y correo de facturación. Los edita el admin en Configuración → Empresa. Con Lemon Squeezy (clientes fuera de
Chile) el RUT no se exige: se pide país y nombre legal.

### 9.7 Morosidad
Pago rechazado → `pago_pendiente` con avisos a los admins el día 0, 3 y 7; al día `CAPABASE_DIAS_GRACIA` (10) sin
pago → `suspendida (impago)`. Coincide con la ventana de reintentos de Mercado Pago (4 intentos en 10 días). Un pago
confirmado en cualquier momento reactiva la cuenta y avisa. Si Mercado Pago cancela la suscripción tras 3 cuotas
rechazadas, se aplica `suscripcion_cancelada` y el admin debe volver a contratar.

### 9.8 Cambiar y cancelar
- Cambiar de plan rige desde el **próximo período**, sin prorrateo en la v1. Bajar a un plan cuyo límite de miembros
  sea menor que los actuales no se permite hasta quitar personas (mensaje claro).
- Cancelar rige al **final del período pagado**; hasta entonces se puede reanudar.

### 9.9 Factura electrónica
- v1: el operador registra el folio y sube el PDF de la factura en el cobro; el admin la descarga desde Plan.
- Interfaz lista para el emisor de DTE: `EmisorDte { emitir(cobro, perfil): Promise<{ folio; pdf }> }` con la
  implementación `manual`. Enchufar un emisor real es una tarea aparte cuando el responsable lo contrate.
- Mercado Pago no emite la factura de tu servicio a tu cliente: la factura sigue siendo tuya.

---

## 10. Pieza 7 · Avisos automatizados

- **Catálogo de eventos** (`avisos/catalogo.ts`): por cada evento, a quién va (usuario, admins, todos), canales
  (app, correo), si se puede apagar y su texto fijo con variables `{producto}`, `{empresa}`, `{nombre}`, `{enlace}`,
  `{dias}`, `{plan}`, `{monto}`… Los textos exactos están en el requisito RF-30 de
  [03-requisitos-para-la-spec.md](03-requisitos-para-la-spec.md).
- **Emitir** (`avisos.emitir(evento, datos)`) crea un registro por destinatario y canal con una `clave` de
  idempotencia (evento + empresa + usuario + período), de modo que un reintento o una tarea repetida no duplica avisos.
- **Canal app:** campana con contador de no leídos y página de avisos.
- **Canal correo:** adaptador `Correo { enviar({ para, asunto, texto, html }) }`, elegido por variables como el
  almacenamiento:
  - `consola` (por omisión): no envía; guarda el correo en `avisos` y lo escribe en el log sin datos sensibles
    (desarrollo y pruebas);
  - `brevo`: `POST https://api.brevo.com/v3/smtp/email` con la cabecera `api-key` (`BREVO_API_KEY`) y remitente
    `CORREO_REMITENTE`;
  - `webhook`: `POST` JSON a `CORREO_WEBHOOK_URL` firmado con HMAC (`CORREO_WEBHOOK_SECRETO`) para un workflow de n8n.
- **Reintentos:** un envío fallido se reintenta en la tarea horaria hasta 5 veces, con espera creciente (1, 2, 4,
  8 y 16 horas); después queda `fallido` y visible en la consola.
- **Preferencias:** cada persona elige qué avisos recibe por correo. Los de **seguridad** (recuperar contraseña,
  contraseña cambiada, invitación, verificación) y los de **cobro** no se pueden apagar.
- **El correo es texto sobrio** con una versión HTML mínima (nombre del producto, párrafos, un botón con el enlace),
  sin imágenes remotas ni seguimiento de aperturas.
- El aviso «trabajo listo para revisión» usa el ajuste `notifyByEmail` que la empresa ya tiene.

---

## 11. Pieza 8 · Bienvenida automatizada (onboarding)

- **Estado por empresa**, calculado de los datos (no hay que marcar nada a mano):
  1. **Datos de la empresa** (nombre y, si quiere, el perfil de facturación);
  2. **Invitar al equipo** (opcional, se puede omitir);
  3. **Primer trabajo** (hay al menos un trabajo generado);
  4. **Listo.**
- **Asistente de bienvenida** a pantalla completa la primera vez que entra el admin; después, una **lista de pasos**
  plegable en el inicio hasta completarla u ocultarla.
- **Trabajo de muestra:** si el pack declara `muestras` (archivos ficticios, como `capausuario_nicho_juridico/muestras/`),
  el paso 3 ofrece «Probar con un documento de muestra», que crea un trabajo con esos archivos. Si el pack no tiene
  muestras, el paso lleva a «Nuevo trabajo».
- **Correos de la secuencia** (eventos del catálogo): bienvenida al crear la cuenta; recordatorio el día 3 si aún no
  hay un trabajo generado; «tu prueba termina en 3 días»; «tu prueba terminó».
- Cada nicho puede cambiar los textos de los pasos desde `pack.branding` (`jobNoun` ya existe).

---

## 12. Pieza 9 · Tareas programadas

- `POST /api/plataforma/tareas` con `Authorization: Bearer <CAPABASE_CRON_SECRET>` (comparación en tiempo
  constante). Sin la variable, el endpoint responde 404.
- Corre la lista de tareas; cada una toma su candado en `tareas_corridas` (`<tarea>:<fecha Santiago>`, o por hora en
  las horarias): si ya corrió en ese período, se salta. Responde un resumen por tarea.
- Tareas:

| Tarea | Frecuencia | Qué hace |
|---|---|---|
| `purga` | diaria | La purga de retención actual (`purgeExpired`) |
| `prueba` | diaria | Avisa 3 días antes del fin de la prueba; al vencer sin plan → `suspendida (fin_prueba)` |
| `cobros` | diaria | Proveedor de pago: `sincronizar` de cada suscripción activa (recupera notificaciones perdidas); manual: períodos vencidos sin pago → `pago_pendiente`; cancelaciones que llegan a `periodoFin` se cierran en el proveedor |
| `morosidad` | diaria | Avisos día 3 y 7; día 10 → `suspendida (impago)`; fin de período con cancelación → `suspendida (cancelacion)` |
| `cuota` | diaria | Avisos al 80 % y 100 % del límite de trabajos del mes |
| `bienvenida` | diaria | Recordatorio del día 3 |
| `avisos` | horaria | Reintentos de correos fallidos |
| `limpieza` | diaria | Borra tokens vencidos, intentos viejos y sesiones vencidas hace más de 30 días |
| `respaldo` | diaria | Guarda todas las colecciones, comprimidas, en `respaldos/respaldo-<AAAA-MM-DD>.json.gz` del almacenamiento; deja los 14 más recientes y el más reciente de cada una de las 8 semanas más recientes; con más de 48 horas sin respaldo avisa por correo a los operadores (RF-49) |

- **Quién la llama:** un workflow de n8n en el n8n del responsable (el de iapro, el mismo de `supabase-despierto`),
  cada hora, con una petición por SaaS. Alternativa: un servicio cron de Railway con `curl`. Al arrancar el servidor
  también corren las tareas diarias pendientes (como hoy la purga).

---

## 13. Pieza 10 · Interfaces comunes

### 13.1 El paquete `@capabase/estructura` (esta carpeta)
- Next.js 15.5 (App Router), React 19.1, Tailwind CSS 4, primitivas de `radix-ui` con el estilo `radix-nova` de
  shadcn, iconos `lucide-react` y avisos `sonner`. El mismo stack de los dos nichos: **no** Next 16 ni `@base-ui/react`.
- **Primitivas propias** en `src/ui/` (botón, campo, tarjeta, tabla, diálogo, pestañas, insignia, franja, etc.),
  copiadas del estilo de los nichos y usando **solo variables CSS** (`--background`, `--foreground`, `--primary`,
  `--muted`, `--card`, `--border`, `--destructive`, `--warning`, `--success`, `--radius`). Así cada nicho aplica su
  tema sin tocar el paquete.
- Cada app agrega el paquete a `transpilePackages` y a la fuente de Tailwind (`@source` hacia
  `capa_estructura_sass/src`).
- Los componentes reciben datos y acciones por props; los contenedores llaman al SDK del núcleo
  (`@capabase/core/client`). Mensajes literales, estado de carga en cada acción y errores del núcleo tal como vienen.
- **Móvil a 375 px** sin desborde y teclado accesible (lo revisa el revisor de UI de la fábrica).

### 13.2 Rutas que monta cada nicho
| Ruta | Pantalla | Sesión |
|---|---|---|
| `/entrar` · `/crear-cuenta` | Entrar y crear cuenta (reemplazan la tarjeta de acceso de la portada; la portada de cada nicho enlaza a ellas) | pública |
| `/acceso/verificar` · `/acceso/olvide` · `/acceso/restablecer` · `/acceso/invitacion` | Verificación, recuperación, invitación | pública |
| `/precios` | Planes visibles del catálogo | pública |
| `/bienvenida` | Asistente de bienvenida | usuario |
| `/configuracion/perfil` · `/empresa` · `/equipo` · `/seguridad` · `/avisos` · `/plan` · `/privacidad` | Configuración (la privacidad actual se conserva y se mueve aquí) | usuario |
| `/avisos` | Centro de avisos | usuario |
| `/plataforma/**` | Consola del operador (entrar, alta, resumen, empresas, planes, cobros, avisos, bitácora, operadores) | operador |

- **Piezas para el marco de cada nicho:** `<CampanaAvisos/>` (para la barra de navegación), `<FranjaCuenta/>`
  (prueba, pago pendiente, suspendida, correo sin verificar, sesión de soporte) y `<ListaBienvenida/>` (para el inicio).
- Cada nicho conserva su navegación, su paleta y sus pantallas propias. El `matcher` de su middleware suma las rutas
  con sesión. `scripts/nuevo-nicho.mjs` deja todo montado.

### 13.3 De v0 al repo
1. El responsable pega los prompts de [04-prompts-v0.md](04-prompts-v0.md) en v0, uno por grupo de pantallas.
2. Una sesión local copia los archivos de cada proyecto de v0 a `capa_estructura_sass/v0/<grupo>/` tal cual (el
   método del portapapeles que ya se usó con los nichos) y hace un PR a `dev`.
3. La tanda C toma esa carpeta como fuente visual: adapta los componentes al paquete, quita lo simulado y los conecta
   al SDK. La carpeta `v0/` no se compila ni se publica.

---

## 14. API nueva (prefijo `/api`)

Se conserva todo lo actual. Nombres en inglés, como los endpoints existentes.

**Públicas**

| Método y ruta | Para qué |
|---|---|
| `POST auth/register` (cambia) | Además crea la suscripción en prueba y envía la verificación |
| `POST auth/login` (cambia) | Crea el registro de sesión |
| `POST auth/logout` (cambia) | Revoca la sesión |
| `POST auth/verify` `{ token }` | Verificar correo |
| `POST auth/forgot` `{ email }` | Pedir enlace de recuperación |
| `POST auth/reset` `{ token, password }` | Restablecer contraseña |
| `GET auth/invitation/:token` | Datos de la invitación (empresa, quién invita, rol, correo) |
| `POST auth/invitation/:token/accept` `{ name, password }` | Aceptar invitación |
| `GET plans` | Planes visibles (para `/precios`) |
| `POST cobro/:proveedor/notificacion` | Notificaciones del proveedor de pago (`mercadopago` en la v1; `flow` y `lemonsqueezy` cuando se construyan) |
| `GET` o `POST cobro/:proveedor/vuelta` | Regreso del navegador desde la página de pago → redirige a `/configuracion/plan?pago=confirmando` |
| `POST plataforma/tareas` | Tareas programadas (Bearer `CAPABASE_CRON_SECRET`) |

**Con sesión de usuario**

| Método y ruta | Para qué |
|---|---|
| `POST auth/verify/resend` | Reenviar verificación |
| `POST auth/password` `{ current, next }` | Cambiar contraseña |
| `GET auth/sessions` · `DELETE auth/sessions/:id` · `POST auth/sessions/close-others` | Sesiones |
| `GET team` (cambia) | Miembros **e invitaciones pendientes** |
| `POST team` (cambia) | Invitar: envía enlace (ya no devuelve contraseña) |
| `POST team/invitations/:id/resend` · `DELETE team/invitations/:id` | Reenviar o anular invitación |
| `POST team/:id/reset-link` (reemplaza `reset-password`) | Enviar enlace de restablecimiento a un miembro |
| `GET account` | Suscripción, plan, estado, uso, límites y franjas a mostrar |
| `GET account/billing-profile` · `PUT account/billing-profile` | Datos de facturación |
| `POST account/subscribe` `{ planId }` | Contratar: `{ tipo: "redirigir", url }` o `{ tipo: "instrucciones", texto }` |
| `POST account/change-plan` `{ planId }` · `POST account/cancel` · `POST account/resume` | Cambiar, cancelar, reanudar |
| `GET account/payments` · `GET account/payments/:id/invoice` | Historial de cobros y PDF de la factura |
| `GET onboarding` · `POST onboarding/skip` `{ paso }` · `POST onboarding/hide` · `POST onboarding/sample-job` | Bienvenida |
| `GET notifications` · `POST notifications/:id/read` · `POST notifications/read-all` | Avisos |
| `GET notifications/preferences` · `PUT notifications/preferences` | Preferencias de avisos |

**Con sesión de operador** (cookie propia, prefijo `plataforma/`)

| Método y ruta | Para qué |
|---|---|
| `GET plataforma/auth/setup/:token` · `POST plataforma/auth/setup/:token` | Alta: datos para inscribir el TOTP; guarda contraseña y confirma el primer código |
| `POST plataforma/auth/login` → `POST plataforma/auth/totp` · `POST plataforma/auth/logout` | Entrar en dos pasos y salir |
| `GET plataforma/summary` | Resumen |
| `GET plataforma/orgs` · `GET plataforma/orgs/:id` | Empresas y detalle |
| `POST plataforma/orgs/:id/{suspend,reactivate,change-plan,extend-trial,payments,impersonate,sync}` | Acciones (todas con `motivo`) |
| `GET/POST plataforma/plans` · `PATCH plataforma/plans/:id` | Catálogo de planes |
| `GET plataforma/payments` · `PATCH plataforma/payments/:id` · `PUT plataforma/payments/:id/invoice` | Cobros y facturas |
| `GET plataforma/notifications` · `POST plataforma/notifications/:id/retry` | Registro de avisos |
| `GET plataforma/audit` | Bitácora de plataforma |
| `GET/POST plataforma/operators` · `DELETE plataforma/operators/:id` | Operadores |

El SDK `@capabase/core/client` suma un método tipado por endpoint, y `capabase_core/docs/CONTRATO-UI.md` agrega
estas rutas y estados.

---

## 15. Variables de entorno nuevas

| Variable | Obligatoria | Para qué |
|---|---|---|
| `CAPABASE_APP_URL` | sí, en producción | URL pública del SaaS (enlaces de correos y notificaciones de pago) |
| `CAPABASE_OPERADOR_EMAIL` | para el primer operador | Correo del primer operador |
| `CAPABASE_OPERADOR_IPS` | no | IP permitidas para la consola, separadas por coma |
| `CAPABASE_CRON_SECRET` | para las tareas | Secreto del endpoint de tareas |
| `CAPABASE_DIAS_PRUEBA` · `CAPABASE_DIAS_GRACIA` · `CAPABASE_PLAN_PRUEBA` | no (14 · 10 · `profesional`) | Valores del ciclo de cuenta |
| `CAPABASE_COBRO` | no (`manual`) | `manual` · `mercadopago` · `flow` · `lemonsqueezy` |
| `CAPABASE_IVA` | no (19) | Tasa de IVA en porcentaje con punto decimal («19», «10.5», «0»); vacía o inválida vale 19. Al proveedor de cobro se le pide el neto del plan más este IVA, redondeado al peso (RF-57) |
| `CAPABASE_COBRO_INSTRUCCIONES` | no | Texto de pago manual (datos de transferencia) |
| `MP_ACCESS_TOKEN` · `MP_WEBHOOK_SECRET` · `MP_API_URL` (por omisión `https://api.mercadopago.com`) | para Mercado Pago | Credenciales de prueba o de producción |
| `FLOW_API_URL` · `FLOW_API_KEY` · `FLOW_SECRET_KEY` | cuando se construya Flow | Sandbox o producción |
| `LEMONSQUEEZY_API_KEY` · `LEMONSQUEEZY_STORE_ID` · `LEMONSQUEEZY_WEBHOOK_SECRET` | cuando se construya Lemon Squeezy | Modo de prueba o real |
| `CORREO_PROVEEDOR` | no (`consola`) | `consola` · `brevo` · `webhook` |
| `BREVO_API_KEY` · `CORREO_REMITENTE` | para Brevo | Envío de correo |
| `CORREO_WEBHOOK_URL` · `CORREO_WEBHOOK_SECRETO` | para webhook | Envío por n8n |
| `EMBUDO_URL` · `CONVERSION_HMAC_SECRET` · `EMBUDO_SAAS` | para avisar al embudo de venta | Aviso de conversión firmado al sitio de ventas (`capabase_core/src/embudo/conversion.ts`, issue #82): URL base del embudo, secreto de la firma `X-Iapro-Firma` (secreto, Doppler) y nombre del SaaS en el embudo. Sin una de las tres no se envía nada |

Los valores secretos van en Doppler (config `dev`, `qa`, `prd`) y nunca en el repo. Se documentan en
`capabase_core/README.md` y en `docs/brain/despliegue.md`.

---

## 16. Seguridad y privacidad

| Amenaza | Control |
|---|---|
| Una empresa ve datos de otra | Acceso filtrado obligatorio + matriz de aislamiento + prueba de uso de colecciones (§4) |
| Robo de sesión | Sesiones revocables, cookie `httpOnly` + `secure` + `sameSite`, cierre al cambiar la contraseña |
| Fuerza bruta | Límite de intentos compartido; respuestas iguales exista o no el correo; TOTP para operadores |
| Enlaces filtrados | Tokens de un solo uso, vencimiento corto, solo hash guardado |
| Operador abusivo o cuenta de operador robada | TOTP obligatorio, IP opcional, motivo y bitácora visible para la empresa, soporte solo lectura de 30 minutos |
| Notificación de pago falsa | Nunca se confía en el callback: se valida la firma (Mercado Pago, Lemon Squeezy) y se consulta el recurso al proveedor; idempotencia por id externo |
| Pedidos desde otro sitio | Protección por origen actual en mutaciones; cookie del operador `sameSite=strict` |
| Datos de tarjeta | No pasan por el sistema |
| Fuga en logs o avisos a Sentry | Nunca el cuerpo, el token ni el correo completo; la ruta como patrón (skill `stack-app`) |
| Ley 21.719 | Exportar y borrar siguen funcionando también en cuentas suspendidas; la bitácora registra el acceso de soporte |

Antes del primer cliente con datos reales en producción: **revisión externa de seguridad** de unas horas sobre
aislamiento, sesiones y consola (lo coordina el responsable; está en el plan, después de la tanda C).

---

## 17. Fuera de la v1 (y cuándo entra)

| Tema | Cuándo |
|---|---|
| Inicio de sesión con Microsoft de la empresa | Si un cliente grande lo exige (entonces se evalúa Better Auth solo para esto; Google ya entró: RF-50) |
| Una persona en varias empresas (contador, consultor) | Cuando aparezca el caso: cambia el modelo `users.orgId` por membresías |
| Emisor de factura electrónica automático | Cuando el responsable contrate un emisor (tarea aparte con `EmisorDte`) |
| Mercado Pago u otro proveedor | Nueva implementación de `ProveedorCobro`, sin tocar el resto |
| Prorrateo al cambiar de plan, planes anuales, cupones | Cuando el negocio lo pida (los proveedores ya los soportan) |
| Panel central de todos los SaaS | Cuando haya varios SaaS con clientes: lee el resumen de cada uno por una API de operador |
| Seguridad por fila de Postgres | Segunda barrera, después de la revisión externa |
| Textos legales (términos y privacidad) | Los redacta el responsable (o su abogado); la fábrica solo los publica en `/terminos` y `/privacidad` |

---

## 18. Lo que pone el responsable (y cuándo)

| Qué | Cuándo | Dónde |
|---|---|---|
| Aprobar este diseño y el paso 0 (merge del PR) | Antes de la tanda A | GitHub |
| Pegar los prompts en v0 y avisar a una sesión local para traer el código | Mientras corre la tanda A | v0 → sesión local |
| Credenciales de prueba de Mercado Pago (`MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`) y una contratación con un usuario de prueba | Después de la tanda B | «Tus integraciones» de Mercado Pago y Doppler `dev` |
| `BREVO_API_KEY` y `CORREO_REMITENTE` (ya los tiene en el n8n de iapro) | Después de la tanda A | Doppler |
| Importar el workflow de tareas en n8n y poner `CAPABASE_CRON_SECRET` | Después de la tanda B | n8n de iapro + Doppler |
| Nombres, precios y límites definitivos de los planes | Cuando quiera vender | Consola `/plataforma/planes` |
| Datos de transferencia para el cobro manual | Cuando quiera vender | `CAPABASE_COBRO_INSTRUCCIONES` |
| Credenciales de producción de Mercado Pago y emisor de factura | Antes de cobrar con tarjeta | Mercado Pago y Doppler `prd` |
| Abrir cuenta en Flow o Lemon Squeezy, si los quiere | Cuando quiera | Después, una tarea suelta construye el adaptador |
| Revisión externa de seguridad | Antes del primer cliente con datos reales | Proveedor a elección |
