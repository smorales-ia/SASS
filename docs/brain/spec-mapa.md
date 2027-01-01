# Mapa de la Spec · generado, no editar a mano

> Generado por `pnpm spec:mapa` (`scripts/brain/spec-mapa.mjs`) desde `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_2.md`. **No es especificación**: solo
> ubica. Para leer, usa `Read` con `offset` = línea inicial y `limit` = nº de líneas. Si algo choca, manda la Spec.
> Si este mapa no calza con la Spec, el CI falla (`--check`): regenéralo en el mismo commit que cambia la Spec.

- **Spec:** `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_2.md` · versión del cuerpo **0.3.2** · 233 líneas
- **sha256:** `8b3ac8c14e8d50b4`
- **Portada + historial de versiones:** líneas 1–0; nota metodológica y cambios entre versiones: 1–12.
  Es historia (12 líneas): no la leas para construir; usa la tabla de versiones si necesitas una.

## Secciones

| § | Título | IF | Desde | Hasta | Líneas |
|---|---|---|---:|---:|---:|
| — | Fabrica SaaS documental · Especificación |  | 1 | 12 | 12 |
| §1 | App | APP | 13 | 233 | 221 |
| §1.1 |   Alcance de la capa estructural | APP | 17 | 37 | 21 |
| — |     Reglas de negocio | APP | 24 | 37 | 14 |
| §1.2 |   Aislamiento entre empresas | APP | 38 | 45 | 8 |
| §1.3 |   Sesiones y autenticación | APP | 46 | 56 | 11 |
| §1.4 |   Planes, límites y estado de cuenta | APP | 57 | 65 | 9 |
| §1.5 |   Administración de la plataforma | APP | 66 | 74 | 9 |
| §1.6 |   Cobro | APP | 75 | 86 | 12 |
| §1.7 |   Avisos automatizados | APP | 87 | 126 | 40 |
| §1.8 |   Bienvenida automatizada | APP | 127 | 134 | 8 |
| §1.9 |   Interfaces comunes | APP | 135 | 148 | 14 |
| §1.10 |   Proveedores de pago preparados | APP | 149 | 160 | 12 |
| §1.11 |   Seguridad y operación | APP | 161 | 177 | 17 |
| §1.12 |   Venta y planes por operación | APP | 178 | 187 | 10 |
| §1.13 |   Escritura: matrices, datos e insumos | APP | 188 | 207 | 20 |
| §1.14 |   Visto bueno, informe final y seguimiento | APP | 208 | 221 | 14 |
| §1.15 |   Carpeta, trabajo en cola y envíos | APP | 222 | 233 | 12 |

## Historial de versiones (portada)

| Versión | Fecha | Línea |
|---|---|---:|

## IDs

Columnas: **Def.** = línea donde se define (fila de tabla o encabezado que empieza por el ID) y su §;
**§13** = línea en el índice de RN → § donde se enuncia (muchas RN se enuncian en prosa, sin fila propia);
**Citado en** = § que lo mencionan (×n); **hist** = menciones en portada y nota metodológica (líneas 1–12).
⚠ = más de una definición, ninguna, o estados distintos entre definiciones (revisar). Los `D-xx` de la Spec son decisiones pendientes
de §15: **no** son los `D-xx` del plan de IF-02 que cita `CLAUDE.md` (D-01, D-03, D-15). Y `RF-09` en el
repo/brain = extracción con Claude (SC07 en la Spec); `RF-09` de la Spec = acceso autenticado del tasador (§2.1).


### RF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RF-01 | Acceso filtrado por empresa. Las colecciones con `orgId` (tr |  | 42 (§1.2) |  |  | 1 |
| RF-02 | Filtro en la base. `Collection.find`/`findOne` aceptan un fi |  | 43 (§1.2) |  |  |  |
| RF-03 | Pruebas de aislamiento. (a) Matriz: con dos empresas A y B c |  | 44 (§1.2) |  |  |  |
| RF-04 | Sesiones en servidor. Entrar crea un registro en `sesiones`  |  | 50 (§1.3) |  |  |  |
| RF-05 | Límite de intentos compartido. Los intentos fallidos se guar |  | 51 (§1.3) |  | §1.11 ×2 |  |
| RF-06 | Verificación de correo. Crear cuenta envía un enlace de veri |  | 52 (§1.3) |  |  |  |
| RF-07 | Recuperar contraseña. `POST auth/forgot { email }` responde  |  | 53 (§1.3) |  |  |  |
| RF-08 | Invitaciones por enlace. `POST team { email, name?, role }`  |  | 54 (§1.3) |  |  |  |
| RF-09 | Tokens de un solo uso. Verificación, recuperación, invitació |  | 55 (§1.3) |  |  |  |
| RF-10 | Catálogo de planes. Colección `planes` (`id`, `nombre`, `des |  | 61 (§1.4) |  | §1.12 |  |
| RF-11 | Suscripción y estados. Cada empresa tiene una suscripción co |  | 62 (§1.4) |  |  |  |
| RF-12 | Límites del plan. Crear un trabajo por sobre `trabajosMes` ( |  | 63 (§1.4) |  | §1.12 |  |
| RF-13 | Solo lectura en cuenta suspendida. Con la cuenta `suspendida |  | 64 (§1.4) |  |  |  |
| RF-14 | Operadores y acceso. Los operadores viven en `operadores`, s |  | 70 (§1.5) |  | §1.7 · §1.11 | 1 |
| RF-15 | Consola: empresas. `GET plataforma/summary` (empresas por es |  | 71 (§1.5) |  |  |  |
| RF-16 | Consola: acciones. `POST plataforma/orgs/:id/{suspend, react |  | 72 (§1.5) |  | §1.6 |  |
| RF-17 | Entrar como soporte. `POST plataforma/orgs/:id/impersonate { |  | 73 (§1.5) |  |  |  |
| RF-18 | Proveedor de cobro. Interfaz `ProveedorCobro` (`iniciar`, `c |  | 79 (§1.6) |  | §1.6 · §1.10 ×3 |  |
| RF-19 | Datos de facturación. `GET/PUT account/billing-profile` con  |  | 80 (§1.6) |  |  |  |
| RF-20 | Cobro manual. `POST account/subscribe { planId }` con provee |  | 81 (§1.6) |  |  |  |
| RF-21 | Mercado Pago. Con proveedor `mercadopago`, `POST account/sub |  | 82 (§1.6) |  | §1.6 |  |
| RF-22 | Historial y facturas. `GET account/payments` (fecha, período |  | 83 (§1.6) |  |  |  |
| RF-23 | Morosidad. `pago_pendiente` guarda `morosaDesde`; se avisa a |  | 84 (§1.6) |  | §1.6 |  |
| RF-24 | Cambiar, cancelar y reanudar. `POST account/change-plan { pl |  | 85 (§1.6) |  |  |  |
| RF-25 | Avisos. `avisos.emitir(evento, datos)` crea un registro por  |  | 91 (§1.7) |  | §1.6 |  |
| RF-26 | Adaptador de correo. `Correo.enviar({ para, asunto, texto, h |  | 92 (§1.7) |  |  |  |
| RF-27 | Preferencias. `GET/PUT notifications/preferences`: cada pers |  | 93 (§1.7) |  |  |  |
| RF-28 | Tareas programadas. `POST plataforma/tareas` con `Authorizat |  | 94 (§1.7) |  | §1.5 · §1.11 |  |
| RF-29 | Catálogo de eventos y textos. Cada evento del catálogo tiene |  | 95 (§1.7) |  |  |  |
| RF-30 | Textos de los avisos (asunto · cuerpo; los enlaces llevan a  |  | 96 (§1.7) |  | §1.5 · §1.7 ×4 · §1.9 · §1.12 |  |
| RF-31 | Estado de bienvenida. `GET onboarding` devuelve los pasos `e |  | 131 (§1.8) |  |  |  |
| RF-32 | Trabajo de muestra. Si el pack declara `muestras` (archivos  |  | 132 (§1.8) |  |  |  |
| RF-33 | Secuencia de correos de bienvenida. Eventos `bienvenida` (al |  | 133 (§1.8) |  |  |  |
| RF-34 | Paquete de pantallas comunes. `capa_estructura_sass/` es el  |  | 139 (§1.9) |  |  |  |
| RF-35 | Montaje en los nichos. `capausuario_nicho_generico` y `capau |  | 140 (§1.9) |  |  |  |
| RF-36 | Pantallas de acceso. Entrar, crear cuenta (empresa, nombre,  |  | 141 (§1.9) |  |  |  |
| RF-37 | Bienvenida. Asistente a pantalla completa la primera vez que |  | 142 (§1.9) |  |  |  |
| RF-38 | Configuración. Perfil (nombre, correo, cambiar contraseña),  |  | 143 (§1.9) |  |  | 1 |
| RF-39 | Plan y facturación. Plan actual, estado, uso contra límites, |  | 144 (§1.9) |  | §1.9 | 1 |
| RF-40 | Avisos y franjas. Campana con contador y lista breve, página |  | 145 (§1.9) |  |  |  |
| RF-41 | Consola del operador. `/plataforma`: entrar en dos pasos, al |  | 146 (§1.9) |  |  |  |
| RF-42 | Página de precios. `/precios` pública con los planes visible |  | 147 (§1.9) |  | §1.12 |  |
| RF-43 | Flow. Adaptador `flow` para empresas chilenas: plan en Flow  |  | 158 (§1.10) |  | §1.6 | 1 |
| RF-44 | Lemon Squeezy. Adaptador `lemonsqueezy` para clientes fuera  |  | 159 (§1.10) |  | §1.6 | 2 |
| RF-45 | Archivos servidos sin riesgo. El tipo de un archivo se decid |  | 169 (§1.11) |  |  | 1 |
| RF-46 | Cabeceras de seguridad. Los nichos responden con `Content-Se |  | 170 (§1.11) |  |  |  |
| RF-47 | Límite por dirección IP. Además de RF-05: 30 ingresos fallid |  | 171 (§1.11) |  |  |  |
| RF-48 | Registro de errores. Con `SENTRY_DSN`, los errores 500 de la |  | 172 (§1.11) |  |  |  |
| RF-49 | Respaldo diario. La tarea `respaldo` (diaria, RF-28) guarda  |  | 173 (§1.11) |  |  |  |
| RF-50 | Ingreso con Google. Con `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_ |  | 174 (§1.11) |  |  |  |
| RF-51 | Segundo factor. Cada persona puede activar en Seguridad un s |  | 175 (§1.11) |  | §1.11 |  |
| RF-52 | Cierre por inactividad. Cada empresa elige en Seguridad cuán |  | 176 (§1.11) |  |  |  |
| RF-53 | Página de venta. La portada pública del nicho jurídico prese |  | 182 (§1.12) |  |  |  |
| RF-54 | Contacto. `/contacto` pide nombre, correo, empresa, teléfono |  | 183 (§1.12) |  |  |  |
| RF-55 | Términos y privacidad públicos. `/terminos` y `/privacidad`  |  | 184 (§1.12) |  |  |  |
| RF-56 | El límite cuenta operaciones. `trabajosMes` cuenta operacion |  | 185 (§1.12) |  | §1.9 |  |
| RF-57 | Precio e IVA. `precioMensual` es neto. Las pantallas muestra |  | 186 (§1.12) |  |  |  |
| RF-58 | Matrices por mutuaria y proyecto. Cada empresa mantiene en P | retirada | 198 (§1.13 · retirada) |  |  |  |
| RF-59 | Segundo comprador. Una operación admite un segundo comprador |  | 199 (§1.13) |  |  |  |
| RF-60 | Datos de las personas. Tipo de cédula (nacional o de extranj |  | 200 (§1.13) |  |  | 1 |
| RF-61 | Mantenedores completos. Se agregan Bancos alzantes (razón so |  | 201 (§1.13) |  |  | 1 |
| RF-62 | Encontrar una operación. Inicio y la lista muestran identifi |  | 202 (§1.13) |  |  |  |
| RF-63 | Insumos completos. Al subir se rechaza un archivo dañado o c |  | 203 (§1.13) |  |  |  |
| RF-64 | Validaciones cruzadas. Tras leer, reglas fijas comparan ODE, |  | 204 (§1.13) |  |  |  |
| RF-65 | Origen y confianza por dato. Cada dato leído guarda document |  | 205 (§1.13) |  |  |  |
| RF-66 | Crear desde insumos y en lote. Se puede crear una operación  |  | 206 (§1.13) |  | §1.15 |  |
| RF-67 | Etapas de la operación. Cada operación muestra su etapa: en  |  | 212 (§1.14) |  |  |  |
| RF-68 | Cotejo por mutuaria. Cada mutuaria define qué datos se cotej |  | 213 (§1.14) |  |  |  |
| RF-69 | Correo de visto bueno. Con `CORREO_ENTRADA_DOMINIO` y `CORRE |  | 214 (§1.14) |  |  |  |
| RF-70 | Responder el visto bueno. Desde el cotejo se prepara la resp |  | 215 (§1.14) |  | §1.15 |  |
| RF-71 | Informe final de la operación. El informe final vive en la m |  | 216 (§1.14) |  | §1.12 |  |
| RF-72 | Plazos y vencimientos. La operación guarda fechas con vencim |  | 217 (§1.14) |  |  |  |
| RF-73 | Seguimiento por enlace. Una persona puede crear, por operaci |  | 218 (§1.14) |  |  |  |
| RF-74 | Reportes. Desde la lista se exporta a Excel lo filtrado (ide |  | 219 (§1.14) |  |  |  |
| RF-75 | Registro y eliminación. La bitácora registra también ver, de |  | 220 (§1.14) |  |  |  |
| RF-76 | Volver a depositar. Si la carpeta falla al recibir un docume |  | 226 (§1.15) |  |  |  |
| RF-77 | Carpeta del cliente. La carpeta de entrega se separa del alm |  | 227 (§1.15) |  |  |  |
| RF-78 | Carpeta vigilada. Si la empresa lo activa, una tarea revisa  |  | 228 (§1.15) |  |  |  |
| RF-79 | Cola persistente. Leer y generar pasan por una cola guardada |  | 229 (§1.15) |  |  |  |
| RF-80 | Trabajo nocturno. Función apagada por omisión que el operado |  | 230 (§1.15) |  |  |  |
| RF-81 | Envío a la notaría. Con la escritura aprobada, la persona pu |  | 231 (§1.15) |  |  |  |
| RF-82 | Correcciones que se repiten. Si una persona corrige tres vec |  | 232 (§1.15) |  |  | 1 |

### RN

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RN-01 | Un dato de una empresa nunca se entrega, modifica ni borra d |  | 28 (§1.1) |  | §1.2 | 1 |
| RN-02 | Nada se borra por falta de pago ni por fin de la prueba: la  |  | 29 (§1.1) |  | §1.4 |  |
| RN-03 | Ningún dato de tarjeta pasa por el sistema: la tarjeta se re |  | 30 (§1.1) |  | §1.6 |  |
| RN-04 | Toda acción de un operador sobre una empresa exige motivo y  |  | 31 (§1.1) |  | §1.5 |  |
| RN-05 | Los montos son CLP en texto canónico sin decimales; se suman |  | 32 (§1.1) |  | §1.5 · §1.6 |  |
| RN-06 | Avisos, correos y pantallas usan textos fijos en español sob |  | 33 (§1.1) |  | §1.7 · §1.9 |  |
| RN-07 | Planes, precios, límites y días de prueba son datos (consola |  | 34 (§1.1) |  | §1.4 · §1.6 |  |
| RN-08 | Un correo pertenece a una sola cuenta por SaaS (una persona, |  | 35 (§1.1) |  | §1.3 ×2 · §1.11 |  |
| RN-09 | Sin proveedor de correo configurado, los avisos quedan en la |  | 36 (§1.1) |  | §1.6 · §1.7 | 1 |
| RN-10 | La escritura sale solo de una matriz vigente de la mutuaria  |  | 192 (§1.13) |  | §1.13 | 1 |
| RN-11 | Ningún documento llega a la carpeta del cliente ni sale de l |  | 193 (§1.13) |  | §1.15 |  |
| RN-12 | Ningún dato personal real entra al repositorio, a un issue n |  | 194 (§1.13) |  |  | 1 |
