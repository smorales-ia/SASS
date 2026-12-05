# Mapa de la Spec · generado, no editar a mano

> Generado por `pnpm spec:mapa` (`scripts/brain/spec-mapa.mjs`) desde `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_2_0.md`. **No es especificación**: solo
> ubica. Para leer, usa `Read` con `offset` = línea inicial y `limit` = nº de líneas. Si algo choca, manda la Spec.
> Si este mapa no calza con la Spec, el CI falla (`--check`): regenéralo en el mismo commit que cambia la Spec.

- **Spec:** `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_2_0.md` · versión del cuerpo **0.2.0** · 155 líneas
- **sha256:** `e0eda7ea98033e9a`
- **Portada + historial de versiones:** líneas 1–0; nota metodológica y cambios entre versiones: 1–9.
  Es historia (9 líneas): no la leas para construir; usa la tabla de versiones si necesitas una.

## Secciones

| § | Título | IF | Desde | Hasta | Líneas |
|---|---|---|---:|---:|---:|
| — | Fabrica SaaS documental · Especificación |  | 1 | 9 | 9 |
| §1 | App | APP | 10 | 155 | 146 |
| §1.1 |   Alcance de la capa estructural | APP | 21 | 41 | 21 |
| — |     Reglas de negocio | APP | 28 | 41 | 14 |
| §1.2 |   Aislamiento entre empresas | APP | 42 | 49 | 8 |
| §1.3 |   Sesiones y autenticación | APP | 50 | 60 | 11 |
| §1.4 |   Planes, límites y estado de cuenta | APP | 61 | 69 | 9 |
| §1.5 |   Administración de la plataforma | APP | 70 | 78 | 9 |
| §1.6 |   Cobro | APP | 79 | 90 | 12 |
| §1.7 |   Avisos automatizados | APP | 91 | 122 | 32 |
| §1.8 |   Bienvenida automatizada | APP | 123 | 130 | 8 |
| §1.9 |   Interfaces comunes | APP | 131 | 144 | 14 |
| §1.10 |   Proveedores de pago preparados | APP | 145 | 155 | 11 |

## Historial de versiones (portada)

| Versión | Fecha | Línea |
|---|---|---:|

## IDs

Columnas: **Def.** = línea donde se define (fila de tabla o encabezado que empieza por el ID) y su §;
**§13** = línea en el índice de RN → § donde se enuncia (muchas RN se enuncian en prosa, sin fila propia);
**Citado en** = § que lo mencionan (×n); **hist** = menciones en portada y nota metodológica (líneas 1–9).
⚠ = más de una definición, ninguna, o estados distintos entre definiciones (revisar). Los `D-xx` de la Spec son decisiones pendientes
de §15: **no** son los `D-xx` del plan de IF-02 que cita `CLAUDE.md` (D-01, D-03, D-15). Y `RF-09` en el
repo/brain = extracción con Claude (SC07 en la Spec); `RF-09` de la Spec = acceso autenticado del tasador (§2.1).


### RF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RF-01 | Acceso filtrado por empresa. Las colecciones con `orgId` (tr |  | 46 (§1.2) |  |  | 1 |
| RF-02 | Filtro en la base. `Collection.find`/`findOne` aceptan un fi |  | 47 (§1.2) |  |  |  |
| RF-03 | Pruebas de aislamiento. (a) Matriz: con dos empresas A y B c |  | 48 (§1.2) |  |  |  |
| RF-04 | Sesiones en servidor. Entrar crea un registro en `sesiones`  |  | 54 (§1.3) |  |  |  |
| RF-05 | Límite de intentos compartido. Los intentos fallidos se guar |  | 55 (§1.3) |  |  |  |
| RF-06 | Verificación de correo. Crear cuenta envía un enlace de veri |  | 56 (§1.3) |  |  |  |
| RF-07 | Recuperar contraseña. `POST auth/forgot { email }` responde  |  | 57 (§1.3) |  |  |  |
| RF-08 | Invitaciones por enlace. `POST team { email, name?, role }`  |  | 58 (§1.3) |  |  |  |
| RF-09 | Tokens de un solo uso. Verificación, recuperación, invitació |  | 59 (§1.3) |  |  |  |
| RF-10 | Catálogo de planes. Colección `planes` (`id`, `nombre`, `des |  | 65 (§1.4) |  |  |  |
| RF-11 | Suscripción y estados. Cada empresa tiene una suscripción co |  | 66 (§1.4) |  |  |  |
| RF-12 | Límites del plan. Crear un trabajo por sobre `trabajosMes` ( |  | 67 (§1.4) |  |  |  |
| RF-13 | Solo lectura en cuenta suspendida. Con la cuenta `suspendida |  | 68 (§1.4) |  |  |  |
| RF-14 | Operadores y acceso. Los operadores viven en `operadores`, s |  | 74 (§1.5) |  |  |  |
| RF-15 | Consola: empresas. `GET plataforma/summary` (empresas por es |  | 75 (§1.5) |  |  |  |
| RF-16 | Consola: acciones. `POST plataforma/orgs/:id/{suspend, react |  | 76 (§1.5) |  | §1.6 |  |
| RF-17 | Entrar como soporte. `POST plataforma/orgs/:id/impersonate { |  | 77 (§1.5) |  |  |  |
| RF-18 | Proveedor de cobro. Interfaz `ProveedorCobro` (`iniciar`, `c |  | 83 (§1.6) |  | §1.6 · §1.10 ×3 |  |
| RF-19 | Datos de facturación. `GET/PUT account/billing-profile` con  |  | 84 (§1.6) |  |  |  |
| RF-20 | Cobro manual. `POST account/subscribe { planId }` con provee |  | 85 (§1.6) |  |  |  |
| RF-21 | Mercado Pago. Con proveedor `mercadopago`, `POST account/sub |  | 86 (§1.6) |  |  |  |
| RF-22 | Historial y facturas. `GET account/payments` (fecha, período |  | 87 (§1.6) |  |  |  |
| RF-23 | Morosidad. `pago_pendiente` guarda `morosaDesde`; se avisa a |  | 88 (§1.6) |  |  |  |
| RF-24 | Cambiar, cancelar y reanudar. `POST account/change-plan { pl |  | 89 (§1.6) |  |  |  |
| RF-25 | Avisos. `avisos.emitir(evento, datos)` crea un registro por  |  | 95 (§1.7) |  |  |  |
| RF-26 | Adaptador de correo. `Correo.enviar({ para, asunto, texto, h |  | 96 (§1.7) |  |  |  |
| RF-27 | Preferencias. `GET/PUT notifications/preferences`: cada pers |  | 97 (§1.7) |  |  |  |
| RF-28 | Tareas programadas. `POST plataforma/tareas` con `Authorizat |  | 98 (§1.7) |  |  |  |
| RF-29 | Catálogo de eventos y textos. Cada evento del catálogo tiene |  | 99 (§1.7) |  |  |  |
| RF-30 | Textos de los avisos (asunto · cuerpo; los enlaces llevan a  |  | 100 (§1.7) |  | §1.7 ×2 |  |
| RF-31 | Estado de bienvenida. `GET onboarding` devuelve los pasos `e |  | 127 (§1.8) |  |  |  |
| RF-32 | Trabajo de muestra. Si el pack declara `muestras` (archivos  |  | 128 (§1.8) |  |  |  |
| RF-33 | Secuencia de correos de bienvenida. Eventos `bienvenida` (al |  | 129 (§1.8) |  |  |  |
| RF-34 | Paquete de pantallas comunes. `capa_estructura_sass/` es el  |  | 135 (§1.9) |  |  |  |
| RF-35 | Montaje en los nichos. `capausuario_nicho_generico` y `capau |  | 136 (§1.9) |  |  |  |
| RF-36 | Pantallas de acceso. Entrar, crear cuenta (empresa, nombre,  |  | 137 (§1.9) |  |  |  |
| RF-37 | Bienvenida. Asistente a pantalla completa la primera vez que |  | 138 (§1.9) |  |  |  |
| RF-38 | Configuración. Perfil (nombre, correo, cambiar contraseña),  |  | 139 (§1.9) |  |  |  |
| RF-39 | Plan y facturación. Plan actual, estado, uso contra límites, |  | 140 (§1.9) |  | §1.9 |  |
| RF-40 | Avisos y franjas. Campana con contador y lista breve, página |  | 141 (§1.9) |  |  |  |
| RF-41 | Consola del operador. `/plataforma`: entrar en dos pasos, al |  | 142 (§1.9) |  |  |  |
| RF-42 | Página de precios. `/precios` pública con los planes visible |  | 143 (§1.9) |  |  |  |
| RF-43 | Flow. Adaptador `flow` para empresas chilenas: plan en Flow  |  | 153 (§1.10) |  | §1.6 |  |
| RF-44 | Lemon Squeezy. Adaptador `lemonsqueezy` para clientes fuera  |  | 154 (§1.10) |  | §1.6 | 1 |

### RN

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RN-01 | Un dato de una empresa nunca se entrega, modifica ni borra d |  | 32 (§1.1) |  | §1.2 | 1 |
| RN-02 | Nada se borra por falta de pago ni por fin de la prueba: la  |  | 33 (§1.1) |  | §1.4 |  |
| RN-03 | Ningún dato de tarjeta pasa por el sistema: la tarjeta se re |  | 34 (§1.1) |  | §1.6 |  |
| RN-04 | Toda acción de un operador sobre una empresa exige motivo y  |  | 35 (§1.1) |  | §1.5 |  |
| RN-05 | Los montos son CLP en texto canónico sin decimales; se suman |  | 36 (§1.1) |  | §1.5 · §1.6 |  |
| RN-06 | Avisos, correos y pantallas usan textos fijos en español sob |  | 37 (§1.1) |  | §1.7 · §1.9 |  |
| RN-07 | Planes, precios, límites y días de prueba son datos (consola |  | 38 (§1.1) |  | §1.4 · §1.6 |  |
| RN-08 | Un correo pertenece a una sola cuenta por SaaS (una persona, |  | 39 (§1.1) |  | §1.3 |  |
| RN-09 | Sin proveedor de correo configurado, los avisos quedan en la |  | 40 (§1.1) |  | §1.6 · §1.7 | 1 |
