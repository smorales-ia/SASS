# Mapa de la Spec · generado, no editar a mano

> Generado por `pnpm spec:mapa` (`scripts/brain/spec-mapa.mjs`) desde `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_1.md`. **No es especificación**: solo
> ubica. Para leer, usa `Read` con `offset` = línea inicial y `limit` = nº de líneas. Si algo choca, manda la Spec.
> Si este mapa no calza con la Spec, el CI falla (`--check`): regenéralo en el mismo commit que cambia la Spec.

- **Spec:** `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_1.md` · versión del cuerpo **0.3.1** · 232 líneas
- **sha256:** `2bae5b2beb357989`
- **Portada + historial de versiones:** líneas 1–0; nota metodológica y cambios entre versiones: 1–11.
  Es historia (11 líneas): no la leas para construir; usa la tabla de versiones si necesitas una.

## Secciones

| § | Título | IF | Desde | Hasta | Líneas |
|---|---|---|---:|---:|---:|
| — | Fabrica SaaS documental · Especificación |  | 1 | 11 | 11 |
| §1 | App | APP | 12 | 232 | 221 |
| §1.1 |   Alcance de la capa estructural | APP | 16 | 36 | 21 |
| — |     Reglas de negocio | APP | 23 | 36 | 14 |
| §1.2 |   Aislamiento entre empresas | APP | 37 | 44 | 8 |
| §1.3 |   Sesiones y autenticación | APP | 45 | 55 | 11 |
| §1.4 |   Planes, límites y estado de cuenta | APP | 56 | 64 | 9 |
| §1.5 |   Administración de la plataforma | APP | 65 | 73 | 9 |
| §1.6 |   Cobro | APP | 74 | 85 | 12 |
| §1.7 |   Avisos automatizados | APP | 86 | 125 | 40 |
| §1.8 |   Bienvenida automatizada | APP | 126 | 133 | 8 |
| §1.9 |   Interfaces comunes | APP | 134 | 147 | 14 |
| §1.10 |   Proveedores de pago preparados | APP | 148 | 159 | 12 |
| §1.11 |   Seguridad y operación | APP | 160 | 176 | 17 |
| §1.12 |   Venta y planes por operación | APP | 177 | 186 | 10 |
| §1.13 |   Escritura: matrices, datos e insumos | APP | 187 | 206 | 20 |
| §1.14 |   Visto bueno, informe final y seguimiento | APP | 207 | 220 | 14 |
| §1.15 |   Carpeta, trabajo en cola y envíos | APP | 221 | 232 | 12 |

## Historial de versiones (portada)

| Versión | Fecha | Línea |
|---|---|---:|

## IDs

Columnas: **Def.** = línea donde se define (fila de tabla o encabezado que empieza por el ID) y su §;
**§13** = línea en el índice de RN → § donde se enuncia (muchas RN se enuncian en prosa, sin fila propia);
**Citado en** = § que lo mencionan (×n); **hist** = menciones en portada y nota metodológica (líneas 1–11).
⚠ = más de una definición, ninguna, o estados distintos entre definiciones (revisar). Los `D-xx` de la Spec son decisiones pendientes
de §15: **no** son los `D-xx` del plan de IF-02 que cita `CLAUDE.md` (D-01, D-03, D-15). Y `RF-09` en el
repo/brain = extracción con Claude (SC07 en la Spec); `RF-09` de la Spec = acceso autenticado del tasador (§2.1).


### RF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RF-01 | Acceso filtrado por empresa. Las colecciones con `orgId` (tr |  | 41 (§1.2) |  |  | 1 |
| RF-02 | Filtro en la base. `Collection.find`/`findOne` aceptan un fi |  | 42 (§1.2) |  |  |  |
| RF-03 | Pruebas de aislamiento. (a) Matriz: con dos empresas A y B c |  | 43 (§1.2) |  |  |  |
| RF-04 | Sesiones en servidor. Entrar crea un registro en `sesiones`  |  | 49 (§1.3) |  |  |  |
| RF-05 | Límite de intentos compartido. Los intentos fallidos se guar |  | 50 (§1.3) |  | §1.11 ×2 |  |
| RF-06 | Verificación de correo. Crear cuenta envía un enlace de veri |  | 51 (§1.3) |  |  |  |
| RF-07 | Recuperar contraseña. `POST auth/forgot { email }` responde  |  | 52 (§1.3) |  |  |  |
| RF-08 | Invitaciones por enlace. `POST team { email, name?, role }`  |  | 53 (§1.3) |  |  |  |
| RF-09 | Tokens de un solo uso. Verificación, recuperación, invitació |  | 54 (§1.3) |  |  |  |
| RF-10 | Catálogo de planes. Colección `planes` (`id`, `nombre`, `des |  | 60 (§1.4) |  | §1.12 |  |
| RF-11 | Suscripción y estados. Cada empresa tiene una suscripción co |  | 61 (§1.4) |  |  |  |
| RF-12 | Límites del plan. Crear un trabajo por sobre `trabajosMes` ( |  | 62 (§1.4) |  | §1.12 |  |
| RF-13 | Solo lectura en cuenta suspendida. Con la cuenta `suspendida |  | 63 (§1.4) |  |  |  |
| RF-14 | Operadores y acceso. Los operadores viven en `operadores`, s |  | 69 (§1.5) |  | §1.7 · §1.11 |  |
| RF-15 | Consola: empresas. `GET plataforma/summary` (empresas por es |  | 70 (§1.5) |  |  |  |
| RF-16 | Consola: acciones. `POST plataforma/orgs/:id/{suspend, react |  | 71 (§1.5) |  | §1.6 |  |
| RF-17 | Entrar como soporte. `POST plataforma/orgs/:id/impersonate { |  | 72 (§1.5) |  |  |  |
| RF-18 | Proveedor de cobro. Interfaz `ProveedorCobro` (`iniciar`, `c |  | 78 (§1.6) |  | §1.6 · §1.10 ×3 |  |
| RF-19 | Datos de facturación. `GET/PUT account/billing-profile` con  |  | 79 (§1.6) |  |  |  |
| RF-20 | Cobro manual. `POST account/subscribe { planId }` con provee |  | 80 (§1.6) |  |  |  |
| RF-21 | Mercado Pago. Con proveedor `mercadopago`, `POST account/sub |  | 81 (§1.6) |  | §1.6 |  |
| RF-22 | Historial y facturas. `GET account/payments` (fecha, período |  | 82 (§1.6) |  |  |  |
| RF-23 | Morosidad. `pago_pendiente` guarda `morosaDesde`; se avisa a |  | 83 (§1.6) |  | §1.6 |  |
| RF-24 | Cambiar, cancelar y reanudar. `POST account/change-plan { pl |  | 84 (§1.6) |  |  |  |
| RF-25 | Avisos. `avisos.emitir(evento, datos)` crea un registro por  |  | 90 (§1.7) |  | §1.6 |  |
| RF-26 | Adaptador de correo. `Correo.enviar({ para, asunto, texto, h |  | 91 (§1.7) |  |  |  |
| RF-27 | Preferencias. `GET/PUT notifications/preferences`: cada pers |  | 92 (§1.7) |  |  |  |
| RF-28 | Tareas programadas. `POST plataforma/tareas` con `Authorizat |  | 93 (§1.7) |  | §1.5 · §1.11 |  |
| RF-29 | Catálogo de eventos y textos. Cada evento del catálogo tiene |  | 94 (§1.7) |  |  |  |
| RF-30 | Textos de los avisos (asunto · cuerpo; los enlaces llevan a  |  | 95 (§1.7) |  | §1.5 · §1.7 ×4 · §1.9 · §1.12 |  |
| RF-31 | Estado de bienvenida. `GET onboarding` devuelve los pasos `e |  | 130 (§1.8) |  |  |  |
| RF-32 | Trabajo de muestra. Si el pack declara `muestras` (archivos  |  | 131 (§1.8) |  |  |  |
| RF-33 | Secuencia de correos de bienvenida. Eventos `bienvenida` (al |  | 132 (§1.8) |  |  |  |
| RF-34 | Paquete de pantallas comunes. `capa_estructura_sass/` es el  |  | 138 (§1.9) |  |  |  |
| RF-35 | Montaje en los nichos. `capausuario_nicho_generico` y `capau |  | 139 (§1.9) |  |  |  |
| RF-36 | Pantallas de acceso. Entrar, crear cuenta (empresa, nombre,  |  | 140 (§1.9) |  |  |  |
| RF-37 | Bienvenida. Asistente a pantalla completa la primera vez que |  | 141 (§1.9) |  |  |  |
| RF-38 | Configuración. Perfil (nombre, correo, cambiar contraseña),  |  | 142 (§1.9) |  |  |  |
| RF-39 | Plan y facturación. Plan actual, estado, uso contra límites, |  | 143 (§1.9) |  | §1.9 |  |
| RF-40 | Avisos y franjas. Campana con contador y lista breve, página |  | 144 (§1.9) |  |  |  |
| RF-41 | Consola del operador. `/plataforma`: entrar en dos pasos, al |  | 145 (§1.9) |  |  |  |
| RF-42 | Página de precios. `/precios` pública con los planes visible |  | 146 (§1.9) |  | §1.12 |  |
| RF-43 | Flow. Adaptador `flow` para empresas chilenas: plan en Flow  |  | 157 (§1.10) |  | §1.6 | 1 |
| RF-44 | Lemon Squeezy. Adaptador `lemonsqueezy` para clientes fuera  |  | 158 (§1.10) |  | §1.6 | 2 |
| RF-45 | Archivos servidos sin riesgo. El tipo de un archivo se decid |  | 168 (§1.11) |  |  | 1 |
| RF-46 | Cabeceras de seguridad. Los nichos responden con `Content-Se |  | 169 (§1.11) |  |  |  |
| RF-47 | Límite por dirección IP. Además de RF-05: 30 ingresos fallid |  | 170 (§1.11) |  |  |  |
| RF-48 | Registro de errores. Con `SENTRY_DSN`, los errores 500 de la |  | 171 (§1.11) |  |  |  |
| RF-49 | Respaldo diario. La tarea `respaldo` (diaria, RF-28) guarda  |  | 172 (§1.11) |  |  |  |
| RF-50 | Ingreso con Google. Con `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_ |  | 173 (§1.11) |  |  |  |
| RF-51 | Segundo factor. Cada persona puede activar en Seguridad un s |  | 174 (§1.11) |  | §1.11 |  |
| RF-52 | Cierre por inactividad. Cada empresa elige en Seguridad cuán |  | 175 (§1.11) |  |  |  |
| RF-53 | Página de venta. La portada pública del nicho jurídico prese |  | 181 (§1.12) |  |  |  |
| RF-54 | Contacto. `/contacto` pide nombre, correo, empresa, teléfono |  | 182 (§1.12) |  |  |  |
| RF-55 | Términos y privacidad públicos. `/terminos` y `/privacidad`  |  | 183 (§1.12) |  |  |  |
| RF-56 | El límite cuenta operaciones. `trabajosMes` cuenta operacion |  | 184 (§1.12) |  | §1.9 |  |
| RF-57 | Precio e IVA. `precioMensual` es neto. Las pantallas muestra |  | 185 (§1.12) |  |  |  |
| RF-58 | Matrices por mutuaria y proyecto. Cada empresa mantiene en P | retirada | 197 (§1.13 · retirada) |  |  |  |
| RF-59 | Segundo comprador. Una operación admite un segundo comprador |  | 198 (§1.13) |  |  |  |
| RF-60 | Datos de las personas. Tipo de cédula (nacional o de extranj |  | 199 (§1.13) |  |  |  |
| RF-61 | Mantenedores completos. Se agregan Bancos alzantes (razón so |  | 200 (§1.13) |  |  |  |
| RF-62 | Encontrar una operación. Inicio y la lista muestran identifi |  | 201 (§1.13) |  |  |  |
| RF-63 | Insumos completos. Al subir se rechaza un archivo dañado o c |  | 202 (§1.13) |  |  |  |
| RF-64 | Validaciones cruzadas. Tras leer, reglas fijas comparan ODE, |  | 203 (§1.13) |  |  |  |
| RF-65 | Origen y confianza por dato. Cada dato leído guarda document |  | 204 (§1.13) |  |  |  |
| RF-66 | Crear desde insumos y en lote. Se puede crear una operación  |  | 205 (§1.13) |  | §1.15 |  |
| RF-67 | Etapas de la operación. Cada operación muestra su etapa: en  |  | 211 (§1.14) |  |  |  |
| RF-68 | Cotejo por mutuaria. Cada mutuaria define qué datos se cotej |  | 212 (§1.14) |  |  |  |
| RF-69 | Correo de visto bueno. Con `CORREO_ENTRADA_DOMINIO` y `CORRE |  | 213 (§1.14) |  |  |  |
| RF-70 | Responder el visto bueno. Desde el cotejo se prepara la resp |  | 214 (§1.14) |  | §1.15 |  |
| RF-71 | Informe final de la operación. El informe final vive en la m |  | 215 (§1.14) |  | §1.12 |  |
| RF-72 | Plazos y vencimientos. La operación guarda fechas con vencim |  | 216 (§1.14) |  |  |  |
| RF-73 | Seguimiento por enlace. Una persona puede crear, por operaci |  | 217 (§1.14) |  |  |  |
| RF-74 | Reportes. Desde la lista se exporta a Excel lo filtrado (ide |  | 218 (§1.14) |  |  |  |
| RF-75 | Registro y eliminación. La bitácora registra también ver, de |  | 219 (§1.14) |  |  |  |
| RF-76 | Volver a depositar. Si la carpeta falla al recibir un docume |  | 225 (§1.15) |  |  |  |
| RF-77 | Carpeta del cliente. La carpeta de entrega se separa del alm |  | 226 (§1.15) |  |  |  |
| RF-78 | Carpeta vigilada. Si la empresa lo activa, una tarea revisa  |  | 227 (§1.15) |  |  |  |
| RF-79 | Cola persistente. Leer y generar pasan por una cola guardada |  | 228 (§1.15) |  |  |  |
| RF-80 | Trabajo nocturno. Función apagada por omisión que el operado |  | 229 (§1.15) |  |  |  |
| RF-81 | Envío a la notaría. Con la escritura aprobada, la persona pu |  | 230 (§1.15) |  |  |  |
| RF-82 | Correcciones que se repiten. Si una persona corrige tres vec |  | 231 (§1.15) |  |  | 1 |

### RN

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RN-01 | Un dato de una empresa nunca se entrega, modifica ni borra d |  | 27 (§1.1) |  | §1.2 | 1 |
| RN-02 | Nada se borra por falta de pago ni por fin de la prueba: la  |  | 28 (§1.1) |  | §1.4 |  |
| RN-03 | Ningún dato de tarjeta pasa por el sistema: la tarjeta se re |  | 29 (§1.1) |  | §1.6 |  |
| RN-04 | Toda acción de un operador sobre una empresa exige motivo y  |  | 30 (§1.1) |  | §1.5 |  |
| RN-05 | Los montos son CLP en texto canónico sin decimales; se suman |  | 31 (§1.1) |  | §1.5 · §1.6 |  |
| RN-06 | Avisos, correos y pantallas usan textos fijos en español sob |  | 32 (§1.1) |  | §1.7 · §1.9 |  |
| RN-07 | Planes, precios, límites y días de prueba son datos (consola |  | 33 (§1.1) |  | §1.4 · §1.6 |  |
| RN-08 | Un correo pertenece a una sola cuenta por SaaS (una persona, |  | 34 (§1.1) |  | §1.3 ×2 · §1.11 |  |
| RN-09 | Sin proveedor de correo configurado, los avisos quedan en la |  | 35 (§1.1) |  | §1.6 · §1.7 | 1 |
| RN-10 | La escritura sale solo de una matriz vigente de la mutuaria  |  | 191 (§1.13) |  | §1.13 | 1 |
| RN-11 | Ningún documento llega a la carpeta del cliente ni sale de l |  | 192 (§1.13) |  | §1.15 |  |
| RN-12 | Ningún dato personal real entra al repositorio, a un issue n |  | 193 (§1.13) |  |  | 1 |
