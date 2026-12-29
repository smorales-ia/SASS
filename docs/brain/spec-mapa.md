# Mapa de la Spec · generado, no editar a mano

> Generado por `pnpm spec:mapa` (`scripts/brain/spec-mapa.mjs`) desde `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md`. **No es especificación**: solo
> ubica. Para leer, usa `Read` con `offset` = línea inicial y `limit` = nº de líneas. Si algo choca, manda la Spec.
> Si este mapa no calza con la Spec, el CI falla (`--check`): regenéralo en el mismo commit que cambia la Spec.

- **Spec:** `docs/_md/Fabrica_SaaS_documental_Especificacion_v0_3_0.md` · versión del cuerpo **0.3.0** · 223 líneas
- **sha256:** `d3491f382fae33e1`
- **Portada + historial de versiones:** líneas 1–0; nota metodológica y cambios entre versiones: 1–10.
  Es historia (10 líneas): no la leas para construir; usa la tabla de versiones si necesitas una.

## Secciones

| § | Título | IF | Desde | Hasta | Líneas |
|---|---|---|---:|---:|---:|
| — | Fabrica SaaS documental · Especificación |  | 1 | 10 | 10 |
| §1 | App | APP | 11 | 223 | 213 |
| §1.1 |   Alcance de la capa estructural | APP | 15 | 35 | 21 |
| — |     Reglas de negocio | APP | 22 | 35 | 14 |
| §1.2 |   Aislamiento entre empresas | APP | 36 | 43 | 8 |
| §1.3 |   Sesiones y autenticación | APP | 44 | 54 | 11 |
| §1.4 |   Planes, límites y estado de cuenta | APP | 55 | 63 | 9 |
| §1.5 |   Administración de la plataforma | APP | 64 | 72 | 9 |
| §1.6 |   Cobro | APP | 73 | 84 | 12 |
| §1.7 |   Avisos automatizados | APP | 85 | 116 | 32 |
| §1.8 |   Bienvenida automatizada | APP | 117 | 124 | 8 |
| §1.9 |   Interfaces comunes | APP | 125 | 138 | 14 |
| §1.10 |   Proveedores de pago preparados | APP | 139 | 150 | 12 |
| §1.11 |   Seguridad y operación | APP | 151 | 167 | 17 |
| §1.12 |   Venta y planes por operación | APP | 168 | 177 | 10 |
| §1.13 |   Escritura: matrices, datos e insumos | APP | 178 | 197 | 20 |
| §1.14 |   Visto bueno, informe final y seguimiento | APP | 198 | 211 | 14 |
| §1.15 |   Carpeta, trabajo en cola y envíos | APP | 212 | 223 | 12 |

## Historial de versiones (portada)

| Versión | Fecha | Línea |
|---|---|---:|

## IDs

Columnas: **Def.** = línea donde se define (fila de tabla o encabezado que empieza por el ID) y su §;
**§13** = línea en el índice de RN → § donde se enuncia (muchas RN se enuncian en prosa, sin fila propia);
**Citado en** = § que lo mencionan (×n); **hist** = menciones en portada y nota metodológica (líneas 1–10).
⚠ = más de una definición, ninguna, o estados distintos entre definiciones (revisar). Los `D-xx` de la Spec son decisiones pendientes
de §15: **no** son los `D-xx` del plan de IF-02 que cita `CLAUDE.md` (D-01, D-03, D-15). Y `RF-09` en el
repo/brain = extracción con Claude (SC07 en la Spec); `RF-09` de la Spec = acceso autenticado del tasador (§2.1).


### RF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RF-01 | Acceso filtrado por empresa. Las colecciones con `orgId` (tr |  | 40 (§1.2) |  |  | 1 |
| RF-02 | Filtro en la base. `Collection.find`/`findOne` aceptan un fi |  | 41 (§1.2) |  |  |  |
| RF-03 | Pruebas de aislamiento. (a) Matriz: con dos empresas A y B c |  | 42 (§1.2) |  |  |  |
| RF-04 | Sesiones en servidor. Entrar crea un registro en `sesiones`  |  | 48 (§1.3) |  |  |  |
| RF-05 | Límite de intentos compartido. Los intentos fallidos se guar |  | 49 (§1.3) |  | §1.11 ×2 |  |
| RF-06 | Verificación de correo. Crear cuenta envía un enlace de veri |  | 50 (§1.3) |  |  |  |
| RF-07 | Recuperar contraseña. `POST auth/forgot { email }` responde  |  | 51 (§1.3) |  |  |  |
| RF-08 | Invitaciones por enlace. `POST team { email, name?, role }`  |  | 52 (§1.3) |  |  |  |
| RF-09 | Tokens de un solo uso. Verificación, recuperación, invitació |  | 53 (§1.3) |  |  |  |
| RF-10 | Catálogo de planes. Colección `planes` (`id`, `nombre`, `des |  | 59 (§1.4) |  | §1.12 |  |
| RF-11 | Suscripción y estados. Cada empresa tiene una suscripción co |  | 60 (§1.4) |  |  |  |
| RF-12 | Límites del plan. Crear un trabajo por sobre `trabajosMes` ( |  | 61 (§1.4) |  | §1.12 |  |
| RF-13 | Solo lectura en cuenta suspendida. Con la cuenta `suspendida |  | 62 (§1.4) |  |  |  |
| RF-14 | Operadores y acceso. Los operadores viven en `operadores`, s |  | 68 (§1.5) |  | §1.11 |  |
| RF-15 | Consola: empresas. `GET plataforma/summary` (empresas por es |  | 69 (§1.5) |  |  |  |
| RF-16 | Consola: acciones. `POST plataforma/orgs/:id/{suspend, react |  | 70 (§1.5) |  | §1.6 |  |
| RF-17 | Entrar como soporte. `POST plataforma/orgs/:id/impersonate { |  | 71 (§1.5) |  |  |  |
| RF-18 | Proveedor de cobro. Interfaz `ProveedorCobro` (`iniciar`, `c |  | 77 (§1.6) |  | §1.6 · §1.10 ×3 |  |
| RF-19 | Datos de facturación. `GET/PUT account/billing-profile` con  |  | 78 (§1.6) |  |  |  |
| RF-20 | Cobro manual. `POST account/subscribe { planId }` con provee |  | 79 (§1.6) |  |  |  |
| RF-21 | Mercado Pago. Con proveedor `mercadopago`, `POST account/sub |  | 80 (§1.6) |  |  |  |
| RF-22 | Historial y facturas. `GET account/payments` (fecha, período |  | 81 (§1.6) |  |  |  |
| RF-23 | Morosidad. `pago_pendiente` guarda `morosaDesde`; se avisa a |  | 82 (§1.6) |  |  |  |
| RF-24 | Cambiar, cancelar y reanudar. `POST account/change-plan { pl |  | 83 (§1.6) |  |  |  |
| RF-25 | Avisos. `avisos.emitir(evento, datos)` crea un registro por  |  | 89 (§1.7) |  |  |  |
| RF-26 | Adaptador de correo. `Correo.enviar({ para, asunto, texto, h |  | 90 (§1.7) |  |  |  |
| RF-27 | Preferencias. `GET/PUT notifications/preferences`: cada pers |  | 91 (§1.7) |  |  |  |
| RF-28 | Tareas programadas. `POST plataforma/tareas` con `Authorizat |  | 92 (§1.7) |  | §1.11 |  |
| RF-29 | Catálogo de eventos y textos. Cada evento del catálogo tiene |  | 93 (§1.7) |  |  |  |
| RF-30 | Textos de los avisos (asunto · cuerpo; los enlaces llevan a  |  | 94 (§1.7) |  | §1.7 ×2 · §1.12 |  |
| RF-31 | Estado de bienvenida. `GET onboarding` devuelve los pasos `e |  | 121 (§1.8) |  |  |  |
| RF-32 | Trabajo de muestra. Si el pack declara `muestras` (archivos  |  | 122 (§1.8) |  |  |  |
| RF-33 | Secuencia de correos de bienvenida. Eventos `bienvenida` (al |  | 123 (§1.8) |  |  |  |
| RF-34 | Paquete de pantallas comunes. `capa_estructura_sass/` es el  |  | 129 (§1.9) |  |  |  |
| RF-35 | Montaje en los nichos. `capausuario_nicho_generico` y `capau |  | 130 (§1.9) |  |  |  |
| RF-36 | Pantallas de acceso. Entrar, crear cuenta (empresa, nombre,  |  | 131 (§1.9) |  |  |  |
| RF-37 | Bienvenida. Asistente a pantalla completa la primera vez que |  | 132 (§1.9) |  |  |  |
| RF-38 | Configuración. Perfil (nombre, correo, cambiar contraseña),  |  | 133 (§1.9) |  |  |  |
| RF-39 | Plan y facturación. Plan actual, estado, uso contra límites, |  | 134 (§1.9) |  | §1.9 |  |
| RF-40 | Avisos y franjas. Campana con contador y lista breve, página |  | 135 (§1.9) |  |  |  |
| RF-41 | Consola del operador. `/plataforma`: entrar en dos pasos, al |  | 136 (§1.9) |  |  |  |
| RF-42 | Página de precios. `/precios` pública con los planes visible |  | 137 (§1.9) |  | §1.12 |  |
| RF-43 | Flow. Adaptador `flow` para empresas chilenas: plan en Flow  |  | 148 (§1.10) |  | §1.6 | 1 |
| RF-44 | Lemon Squeezy. Adaptador `lemonsqueezy` para clientes fuera  |  | 149 (§1.10) |  | §1.6 | 2 |
| RF-45 | Archivos servidos sin riesgo. El tipo de un archivo se decid |  | 159 (§1.11) |  |  | 1 |
| RF-46 | Cabeceras de seguridad. Los nichos responden con `Content-Se |  | 160 (§1.11) |  |  |  |
| RF-47 | Límite por dirección IP. Además de RF-05: 30 ingresos fallid |  | 161 (§1.11) |  |  |  |
| RF-48 | Registro de errores. Con `SENTRY_DSN`, los errores 500 de la |  | 162 (§1.11) |  |  |  |
| RF-49 | Respaldo diario. La tarea `respaldo` (diaria, RF-28) guarda  |  | 163 (§1.11) |  |  |  |
| RF-50 | Ingreso con Google. Con `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_ |  | 164 (§1.11) |  |  |  |
| RF-51 | Segundo factor. Cada persona puede activar en Seguridad un s |  | 165 (§1.11) |  | §1.11 |  |
| RF-52 | Cierre por inactividad. Cada empresa elige en Seguridad cuán |  | 166 (§1.11) |  |  |  |
| RF-53 | Página de venta. La portada pública del nicho jurídico prese |  | 172 (§1.12) |  |  |  |
| RF-54 | Contacto. `/contacto` pide nombre, correo, empresa, teléfono |  | 173 (§1.12) |  |  |  |
| RF-55 | Términos y privacidad públicos. `/terminos` y `/privacidad`  |  | 174 (§1.12) |  |  |  |
| RF-56 | El límite cuenta operaciones. `trabajosMes` cuenta operacion |  | 175 (§1.12) |  |  |  |
| RF-57 | Precio e IVA. `precioMensual` es neto. Las pantallas muestra |  | 176 (§1.12) |  |  |  |
| RF-58 | Matrices por mutuaria y proyecto. Cada empresa mantiene en P | retirada | 188 (§1.13 · retirada) |  |  |  |
| RF-59 | Segundo comprador. Una operación admite un segundo comprador |  | 189 (§1.13) |  |  |  |
| RF-60 | Datos de las personas. Tipo de cédula (nacional o de extranj |  | 190 (§1.13) |  |  |  |
| RF-61 | Mantenedores completos. Se agregan Bancos alzantes (razón so |  | 191 (§1.13) |  |  |  |
| RF-62 | Encontrar una operación. Inicio y la lista muestran identifi |  | 192 (§1.13) |  |  |  |
| RF-63 | Insumos completos. Al subir se rechaza un archivo dañado o c |  | 193 (§1.13) |  |  |  |
| RF-64 | Validaciones cruzadas. Tras leer, reglas fijas comparan ODE, |  | 194 (§1.13) |  |  |  |
| RF-65 | Origen y confianza por dato. Cada dato leído guarda document |  | 195 (§1.13) |  |  |  |
| RF-66 | Crear desde insumos y en lote. Se puede crear una operación  |  | 196 (§1.13) |  | §1.15 |  |
| RF-67 | Etapas de la operación. Cada operación muestra su etapa: en  |  | 202 (§1.14) |  |  |  |
| RF-68 | Cotejo por mutuaria. Cada mutuaria define qué datos se cotej |  | 203 (§1.14) |  |  |  |
| RF-69 | Correo de visto bueno. Con `CORREO_ENTRADA_DOMINIO` y `CORRE |  | 204 (§1.14) |  |  |  |
| RF-70 | Responder el visto bueno. Desde el cotejo se prepara la resp |  | 205 (§1.14) |  | §1.15 |  |
| RF-71 | Informe final de la operación. El informe final vive en la m |  | 206 (§1.14) |  | §1.12 |  |
| RF-72 | Plazos y vencimientos. La operación guarda fechas con vencim |  | 207 (§1.14) |  |  |  |
| RF-73 | Seguimiento por enlace. Una persona puede crear, por operaci |  | 208 (§1.14) |  |  |  |
| RF-74 | Reportes. Desde la lista se exporta a Excel lo filtrado (ide |  | 209 (§1.14) |  |  |  |
| RF-75 | Registro y eliminación. La bitácora registra también ver, de |  | 210 (§1.14) |  |  |  |
| RF-76 | Volver a depositar. Si la carpeta falla al recibir un docume |  | 216 (§1.15) |  |  |  |
| RF-77 | Carpeta del cliente. La carpeta de entrega se separa del alm |  | 217 (§1.15) |  |  |  |
| RF-78 | Carpeta vigilada. Si la empresa lo activa, una tarea revisa  |  | 218 (§1.15) |  |  |  |
| RF-79 | Cola persistente. Leer y generar pasan por una cola guardada |  | 219 (§1.15) |  |  |  |
| RF-80 | Trabajo nocturno. Función apagada por omisión que el operado |  | 220 (§1.15) |  |  |  |
| RF-81 | Envío a la notaría. Con la escritura aprobada, la persona pu |  | 221 (§1.15) |  |  |  |
| RF-82 | Correcciones que se repiten. Si una persona corrige tres vec |  | 222 (§1.15) |  |  | 1 |

### RN

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RN-01 | Un dato de una empresa nunca se entrega, modifica ni borra d |  | 26 (§1.1) |  | §1.2 | 1 |
| RN-02 | Nada se borra por falta de pago ni por fin de la prueba: la  |  | 27 (§1.1) |  | §1.4 |  |
| RN-03 | Ningún dato de tarjeta pasa por el sistema: la tarjeta se re |  | 28 (§1.1) |  | §1.6 |  |
| RN-04 | Toda acción de un operador sobre una empresa exige motivo y  |  | 29 (§1.1) |  | §1.5 |  |
| RN-05 | Los montos son CLP en texto canónico sin decimales; se suman |  | 30 (§1.1) |  | §1.5 · §1.6 |  |
| RN-06 | Avisos, correos y pantallas usan textos fijos en español sob |  | 31 (§1.1) |  | §1.7 · §1.9 |  |
| RN-07 | Planes, precios, límites y días de prueba son datos (consola |  | 32 (§1.1) |  | §1.4 · §1.6 |  |
| RN-08 | Un correo pertenece a una sola cuenta por SaaS (una persona, |  | 33 (§1.1) |  | §1.3 · §1.11 |  |
| RN-09 | Sin proveedor de correo configurado, los avisos quedan en la |  | 34 (§1.1) |  | §1.6 · §1.7 | 1 |
| RN-10 | La escritura sale solo de una matriz vigente de la mutuaria  |  | 182 (§1.13) |  | §1.13 | 1 |
| RN-11 | Ningún documento llega a la carpeta del cliente ni sale de l |  | 183 (§1.13) |  | §1.15 |  |
| RN-12 | Ningún dato personal real entra al repositorio, a un issue n |  | 184 (§1.13) |  |  | 1 |
