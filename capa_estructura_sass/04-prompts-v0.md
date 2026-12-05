# Capa estructural de todo SaaS · Prompts para v0

> **Para qué:** que v0 dibuje todas las pantallas comunes a todo SaaS (acceso, bienvenida, configuración, plan y
> facturación, avisos, consola del operador y precios) de forma que la fábrica las adapte y conecte sin rehacerlas.
> **Cómo se usan:** un proyecto de v0 por grupo (7 en total). En cada proyecto se pega **primero el prompt base** (§1)
> y **después el prompt del grupo**. Lo visual se ajusta en v0 a gusto; lo que dice «obligatorio» no se cambia,
> porque es lo que permite conectarlas después.
> **Después:** una sesión local copia el código de cada proyecto a `capa_estructura_sass/v0/<grupo>/` (plan, §7).
> Grupos: `acceso` · `bienvenida` · `configuracion` · `plan` · `avisos` · `plataforma` · `publico`.

---

## 1. Prompt base (pegarlo primero en cada proyecto)

```text
Vas a diseñar pantallas de un SaaS B2B chileno que lee documentos de una empresa y genera otros documentos. Estas
pantallas son comunes a varios productos: el nombre del producto llega por la prop productName y nunca se escribe fijo.

STACK OBLIGATORIO (no lo cambies):
- Next.js 15.5 con App Router y React 19.1. No uses funciones exclusivas de Next 16.
- Tailwind CSS v4 con variables CSS en app/globals.css.
- shadcn/ui con primitivas del paquete único "radix-ui" (import { Dialog } from "radix-ui"). No uses @base-ui/react.
- Iconos lucide-react. Avisos emergentes con sonner.
- Fuentes del sistema (sin Google Fonts ni fuentes remotas): --font-sans: ui-sans-serif, system-ui, sans-serif.

TEMA (obligatorio usar solo estas variables, nunca colores fijos en los componentes):
:root {
  --background: #f8f7f4; --foreground: #1c1b19; --card: #ffffff; --card-foreground: #1c1b19;
  --primary: #0f4c81; --primary-foreground: #ffffff; --muted: #efede8; --muted-foreground: #6b6862;
  --border: #e3e0d9; --input: #e3e0d9; --ring: #0f4c81;
  --destructive: #b42318; --destructive-foreground: #ffffff;
  --warning: #b54708; --warning-foreground: #ffffff; --success: #067647; --success-foreground: #ffffff;
  --radius: 0.625rem;
}
Tema claro único. Cada producto cambia estas variables para tener su paleta, así que todo color sale de ellas.

ESTRUCTURA OBLIGATORIA DE ARCHIVOS:
- lib/tipos-estructura.ts: copia exacta de los tipos de abajo.
- lib/mock.ts: todos los datos de ejemplo (ficticios, chilenos verosímiles; RUT de ejemplo 76.123.456-7).
- lib/formato.ts: formatoCLP(monto: string) que agrega separador de miles con punto y el signo $ a un texto de
  dígitos SIN convertirlo a número (ejemplo: "49000" → "$49.000"; "" → "A convenir"), y formatoFecha(iso) en es-CL.
- components/estructura/<grupo>/*.tsx: componentes de presentación. Reciben datos y acciones por props. No hacen
  fetch, no usan localStorage, no guardan estado del servidor. Cada acción es una prop async que devuelve
  Promise<void> (por ejemplo onInvitar(datos)); mientras la promesa está pendiente, el botón queda deshabilitado con
  un spinner y su texto en gerundio ("Enviando…"). Si la promesa falla, el componente muestra error.message tal cual
  junto al formulario.
- app/demo/<grupo>/.../page.tsx: páginas de demostración que usan lib/mock.ts y simulan las acciones con un retardo
  de 600 ms. app/demo/page.tsx enlaza todas las páginas de demostración y sus estados.
- Cada componente acepta productName cuando muestra la marca.

TEXTOS OBLIGATORIOS:
- Español de Chile, sobrio y claro, tratando de "tú". Sin signos de exclamación. Sin emojis.
- Nunca nombres de modelos ni de proveedores de inteligencia artificial, ni "IA mágica" ni frases de marketing.
- Vocabulario neutro: documentos, archivos, trabajos, empresa, miembros. Ningún término de un rubro (nada legal,
  médico, inmobiliario, etc.).
- Mensajes de error que dicen qué pasó y qué hacer.
- Nada inventado: sin testimonios, sin logos de clientes, sin cifras de uso, sin enlaces a páginas que no existen.

CALIDAD OBLIGATORIA:
- Móvil a 375 px sin desborde horizontal: las tablas se vuelven tarjetas apiladas en pantallas angostas.
- Accesible con teclado: foco visible, etiquetas en todos los campos, diálogos con título, botones con texto o
  aria-label.
- Estados vacíos, de carga (skeleton) y de error diseñados en cada lista.
- Confirmación en un diálogo antes de toda acción destructiva o irreversible.

TIPOS (copiar en lib/tipos-estructura.ts):
export type Rol = "admin" | "editor" | "lector";
export type EstadoCuenta = "prueba" | "activa" | "pago_pendiente" | "suspendida";
export type MotivoSuspension = "fin_prueba" | "impago" | "operador" | "cancelacion";
export interface Plan { id: string; nombre: string; descripcion: string; precioMensual: string; limites: { trabajosMes: number; miembros: number }; visible: boolean; orden: number }
export interface Franja { tipo: "prueba" | "pago_pendiente" | "suspendida" | "correo_sin_verificar" | "soporte" | "cuota"; texto: string; accion?: { etiqueta: string; href: string } }
export interface Cuenta { estado: EstadoCuenta; motivoSuspension?: MotivoSuspension; plan: Plan; pruebaDiasRestantes?: number; periodoFin?: string; cancelarAlFinal: boolean; uso: { trabajosMes: number; miembros: number }; correoVerificado: boolean; franjas: Franja[]; ultimoErrorPago?: string }
export interface Miembro { id: string; nombre: string; email: string; rol: Rol; ultimoIngreso?: string; esTuCuenta: boolean }
export interface Invitacion { id: string; email: string; rol: Rol; enviada: string; vence: string }
export interface SesionActiva { id: string; dispositivo: string; ip: string; ultimoUso: string; actual: boolean }
export interface Aviso { id: string; evento: string; titulo: string; texto: string; fecha: string; leido: boolean; href?: string }
export interface PreferenciaAviso { evento: string; etiqueta: string; descripcion: string; correo: boolean; bloqueado: boolean }
export interface PerfilFacturacion { razonSocial: string; rut: string; giro: string; direccion: string; comuna: string; correoFacturacion: string }
export interface Cobro { id: string; fecha: string; periodo: string; monto: string; estado: "pendiente" | "pagado" | "rechazado" | "anulado"; folio?: string; tieneFactura: boolean }
export interface PasoBienvenida { id: "empresa" | "equipo" | "primer_trabajo" | "listo"; titulo: string; descripcion: string; hecho: boolean; omitible: boolean }
export interface DatosInvitacion { empresa: string; invitador: string; rol: Rol; email: string }
export interface EmpresaResumen { id: string; nombre: string; plan: string; estado: EstadoCuenta; trabajosMes: number; limiteTrabajos: number; miembros: number; ultimoIngreso?: string; alta: string }
export interface ResumenPlataforma { porEstado: Record<EstadoCuenta, number>; altas30: number; ingresoMensual: string; cobrosMes: string }
export interface EntradaBitacora { id: string; fecha: string; quien: string; accion: string; detalle: string; motivo?: string }
export interface Operador { id: string; nombre: string; email: string; activo: boolean; creado: string }
export interface EnvioAviso { id: string; fecha: string; empresa: string; evento: string; canal: "app" | "correo"; estado: "pendiente" | "enviado" | "fallido" | "leido"; intentos: number; error?: string }

Responde primero con lib/tipos-estructura.ts, lib/formato.ts, app/globals.css y lib/mock.ts, y después con los
componentes y las páginas de demostración del grupo que te pido a continuación.
```

---

## 2. Grupo `acceso`

```text
GRUPO: acceso. Carpeta components/estructura/acceso/ y demos en app/demo/acceso/.

Diseño general: un marco de acceso (AccesoMarco) con la marca (productName y un isotipo simple con la inicial en un
cuadrado de color primario) arriba, una tarjeta centrada de ancho máximo 420 px y un pie discreto con "¿Necesitas
ayuda? Escríbenos" (prop correoSoporte). En escritorio, a la izquierda de la tarjeta, un panel con 3 líneas que
explican el producto en general (prop puntos: string[]); en móvil ese panel no se muestra.

Componentes y estados:
1. FormEntrar: correo, contraseña (con botón mostrar/ocultar), "¿Olvidaste tu contraseña?" (href), botón "Entrar",
   enlace "Crear una cuenta". Props: onEntrar({ email, password }). Muestra el error tal cual (por ejemplo "Correo o
   contraseña incorrectos" o "Demasiados intentos. Espera unos minutos y vuelve a intentar.").
2. FormCrearCuenta: nombre de la empresa, tu nombre, correo, contraseña (mínimo 8 caracteres, con indicador simple
   "Mínimo 8 caracteres" que se marca al cumplirse), aceptación de términos con un checkbox (texto "Acepto los
   términos y la política de privacidad", con dos enlaces por props), botón "Crear cuenta". Debajo: "Incluye
   {diasPrueba} días de prueba con todas las funciones. No pedimos tarjeta." Props: diasPrueba, onCrear(datos).
3. EstadoVerificacion: tres estados por prop estado = "verificando" | "listo" | "vencido". Listo: "Tu correo quedó
   confirmado" con botón "Ir al inicio". Vencido: "Este enlace venció o ya se usó" con botón "Enviar un enlace nuevo"
   (onReenviar).
4. FormOlvide: correo y botón "Enviar enlace". Al terminar muestra siempre el mismo mensaje: "Si el correo está
   registrado, te enviamos un enlace para crear una contraseña nueva. Revisa también la carpeta de spam."
5. FormRestablecer: contraseña nueva y repetirla, botón "Guardar contraseña"; estado vencido con "Pedir un enlace
   nuevo". Al terminar: "Tu contraseña cambió. Cerramos tus demás sesiones." con botón "Entrar".
6. TarjetaInvitacion: muestra "{invitador} te invitó a {empresa}" y el rol con su descripción (admin: administra la
   empresa, el equipo y el plan; editor: crea y revisa trabajos; lector: ve y descarga), el correo fijo (no
   editable), tu nombre, contraseña, botón "Aceptar invitación". Estado vencido: "Esta invitación venció o fue
   anulada. Pide a quien te invitó que la envíe de nuevo."

Demos: una página por componente y por cada estado (entrar con error, crear cuenta, verificando, verificado,
enlace vencido, olvidé enviado, restablecer, invitación, invitación vencida).
```

## 3. Grupo `bienvenida`

```text
GRUPO: bienvenida. Carpeta components/estructura/bienvenida/ y demos en app/demo/bienvenida/.

1. AsistenteBienvenida: pantalla completa, tranquila, con indicador de pasos arriba (1 Empresa · 2 Equipo ·
   3 Primer trabajo · 4 Listo) y botones "Atrás" / "Continuar" abajo. Props: productName, pasos: PasoBienvenida[],
   empresaNombre, tieneMuestras (boolean), jobNoun (palabra para "trabajo", por ejemplo "trabajo" o "documento").
   - Paso Empresa: confirma o corrige el nombre de la empresa (onGuardarEmpresa). Texto: "Así verá tu equipo el
     nombre de la empresa."
   - Paso Equipo: invitar hasta 3 personas a la vez (correo + rol en una fila, botón "Agregar otra"), botón
     "Enviar invitaciones" (onInvitar(lista)) y enlace "Lo haré después" (onOmitir). Si una invitación falla,
     se marca esa fila con su error y las demás quedan enviadas.
   - Paso Primer trabajo: dos tarjetas grandes: "Probar con un documento de muestra" (solo si tieneMuestras,
     onProbarMuestra) y "Crear un {jobNoun} con tus archivos" (href). Texto: "Revisas todo antes de usarlo:
     nada sale sin tu aprobación."
   - Paso Listo: resumen de lo hecho con marcas de verificación y botón "Ir al inicio".
2. ListaBienvenida: tarjeta para el inicio de la app, plegable, con título "Primeros pasos", progreso "{n} de 3",
   cada paso con su estado (hecho, pendiente, omitido) y un enlace a resolverlo, y un menú con "Ocultar" (onOcultar).
   Al completar todo muestra "Todo listo" y se puede ocultar.

Demos: asistente en cada paso, con y sin muestras, invitación con una fila fallida, lista a medias y completa.
```

## 4. Grupo `configuracion`

```text
GRUPO: configuracion. Carpeta components/estructura/configuracion/ y demos en app/demo/configuracion/.

ConfiguracionMarco: título "Configuración" y subnavegación con: Perfil, Empresa, Equipo, Seguridad, Avisos, Plan y
Privacidad (prop seccionActiva y hrefs por props). En escritorio la subnavegación es una columna a la izquierda; en
móvil, una fila horizontal desplazable arriba. El contenido va en children. Las secciones que solo puede usar un
admin muestran a los demás roles un aviso "Solo un administrador puede cambiar esto" y los campos en modo lectura
(prop puedeEditar).

1. SeccionPerfil: nombre (editable), correo (solo lectura, con insignia "Confirmado" o "Sin confirmar" y botón
   "Reenviar confirmación"), y bloque "Cambiar contraseña" (actual, nueva, repetir) con el aviso "Al cambiarla
   cerramos tus demás sesiones."
2. SeccionEmpresa: nombre de la empresa y "Datos de facturación" (razón social, RUT con formato 12.345.678-9 y
   validación de dígito verificador, giro, dirección, comuna, correo de facturación). Nota: "Los usamos para emitir
   tus facturas. Son obligatorios para contratar un plan."
3. SeccionEquipo: contador "{n} de {limite} personas de tu plan"; botón "Invitar persona" que abre un diálogo
   (correo, nombre opcional, rol con su descripción). Tabla de miembros (nombre, correo, rol con selector, último
   ingreso, menú de acciones: "Enviar enlace para restablecer contraseña", "Quitar de la empresa" con confirmación).
   Tu propia fila dice "Tú" y no tiene acciones. Debajo, "Invitaciones pendientes" (correo, rol, vence, acciones
   "Reenviar" y "Anular"). Si se alcanzó el límite, el botón queda deshabilitado con el texto "Tu plan permite
   {limite} personas" y un enlace "Cambiar plan".
4. SeccionSeguridad: lista de sesiones activas (dispositivo, IP, último uso; la actual marcada "Esta sesión"), botón
   "Cerrar" por sesión y botón "Cerrar todas las demás" con confirmación.
5. SeccionAvisos: lista de preferencias (PreferenciaAviso[]) con un interruptor "Correo" por evento; las bloqueadas
   muestran un candado y "Siempre se envía: es de seguridad o de cobro". Guardado inmediato con aviso emergente
   "Preferencia guardada".
6. Privacidad no se diseña aquí (ya existe): deja un espacio que reciba children.

Demos: cada sección como admin y como lector, equipo con límite alcanzado, equipo con invitaciones, seguridad con
varias sesiones, correo sin confirmar.
```

## 5. Grupo `plan`

```text
GRUPO: plan. Carpeta components/estructura/plan/ y demos en app/demo/plan/. Se muestra dentro de la sección "Plan"
de Configuración, así que no lleva marco propio.

1. PlanActual: tarjeta con el nombre del plan, insignia de estado (Prueba, Activo, Pago pendiente, Suspendido con
   colores de las variables: prueba = primary suave, activo = success, pago pendiente = warning, suspendido =
   destructive), precio mensual con formatoCLP, "Próximo cobro el {fecha}" o "Te quedan {n} días de prueba", y si
   cancelarAlFinal: "Tu plan termina el {fecha}" con botón "Reanudar plan" (onReanudar). Si hay ultimoErrorPago:
   alerta "No pudimos cobrar tu plan: {motivo}" con botón "Actualizar medio de pago" (onActualizarPago).
2. UsoDelPlan: dos barras: "Trabajos este mes {usados} de {limite}" y "Personas {usados} de {limite}"; la barra se
   pone warning desde 80 % y destructive al 100 %.
3. SelectorDePlanes: tarjetas de Plan[] ordenadas; la actual dice "Tu plan"; precio con formatoCLP o "A convenir";
   límites en lista; botón "Elegir este plan" o "Contactar" si no tiene precio. En móvil, tarjetas apiladas.
4. DialogoContratar: si faltan datos de facturación (prop perfilCompleto = false) explica "Completa los datos de
   facturación de tu empresa para contratar" con enlace a Empresa. Si están, resume el plan y el monto mensual, dice
   "Pagarás en la página segura de nuestro procesador de pagos, con tarjeta o con tu cuenta en el procesador. No guardamos datos de tu tarjeta." y
   el botón "Continuar al pago" (onContratar devuelve { tipo: "redirigir", url } o { tipo: "instrucciones", texto }).
   Con "instrucciones", muestra el texto recibido en un bloque y "Te avisaremos por correo cuando registremos tu
   pago." Con "redirigir", muestra "Te estamos llevando a la página de pago…".
5. DialogoCambiarPlan: "El cambio rige desde tu próximo período ({fecha}). No se cobran diferencias." Si el plan
   nuevo permite menos personas que las actuales: "Quita personas antes de cambiar a este plan" y botón deshabilitado.
6. DialogoCancelar: "Tu plan seguirá activo hasta el {fecha}. Después tu cuenta queda en solo lectura: podrás ver y
   exportar tus datos." Botones "Mantener plan" y "Cancelar plan" (destructive).
7. HistorialDeCobros: tabla (fecha, período, monto con formatoCLP, estado, folio) con botón "Descargar factura"
   cuando tieneFactura; estado vacío "Aún no hay cobros".
8. AvisoVueltaPago: mensaje para cuando se vuelve de la página de pago: "pago=confirmando" → "Estamos confirmando tu pago.
   Activaremos tu plan apenas el procesador lo confirme; te avisaremos por correo."; "pago=error" → "No se pudo completar
   el pago. Intenta de nuevo o usa otro medio de pago."

Demos: en prueba con 5 días, activo, pago pendiente con error, suspendido, con cancelación pendiente, contratar sin
datos de facturación, contratar con instrucciones de pago manual, historial vacío y con cobros.
```

## 6. Grupo `avisos`

```text
GRUPO: avisos. Carpeta components/estructura/avisos/ y demos en app/demo/avisos/.

1. CampanaAvisos: botón con icono de campana y contador de no leídos (máximo "9+"), aria-label "Avisos, {n} sin
   leer". Abre un panel con los 5 últimos avisos (título, texto en una línea, fecha relativa "hace 2 horas", punto
   para no leídos), "Marcar todo como leído" (onMarcarTodo) y "Ver todos" (href). Estado vacío: "No tienes avisos".
   Pensado para ir en la barra de navegación de cualquier producto: compacto y sin colores fijos.
2. PaginaAvisos: lista completa agrupada por día ("Hoy", "Ayer", fecha), filtro "Todos / Sin leer", clic en un aviso
   lo marca leído (onLeer) y navega a su href si tiene.
3. FranjaCuenta: muestra Franja[] apiladas bajo la barra de navegación, cada una con icono, texto y acción opcional.
   Tonos: prueba y correo_sin_verificar = primary suave; cuota y pago_pendiente = warning; suspendida =
   destructive; soporte = franja oscura (foreground de fondo, background de texto) fija arriba, con el texto
   "Sesión de soporte de {operador} · solo lectura · termina a las {hora}". Se ve bien a 375 px (texto que se ajusta,
   acción debajo en móvil).

Demos: campana con 0, 3 y 12 avisos; página con filtros; cada franja sola y varias juntas; franja de soporte.
```

## 7. Grupo `plataforma` (consola del operador)

```text
GRUPO: plataforma. Carpeta components/estructura/plataforma/ y demos en app/demo/plataforma/.

Es la consola interna de quien vende y atiende el producto. Debe distinguirse a simple vista de la app de los
clientes: barra lateral oscura (usa --foreground como fondo y --background como texto) con el nombre del producto y
la palabra "Plataforma", y contenido denso pero legible. Navegación: Resumen, Empresas, Planes, Cobros, Avisos,
Bitácora, Operadores, y abajo el operador actual con "Salir". En móvil la barra lateral se vuelve un menú en un panel.

1. EntrarOperador: dos pasos. Paso 1: correo y contraseña. Paso 2: "Código de tu app de autenticación" con 6 casillas
   numéricas que avanzan solas y aceptan pegar; enlace "Usar un código de respaldo" que cambia a un campo de texto.
2. AltaOperador: nombre, contraseña, y "Configura tu app de autenticación": un espacio para el código QR que llega
   como SVG en la prop qrSvg (renderízalo con dangerouslySetInnerHTML dentro de un contenedor de 180 px), la clave
   en texto en grupos de 4 con botón "Copiar", y el campo para el primer código. Al confirmar muestra los 8 códigos
   de respaldo con "Copiar" y "Descargar .txt" y la advertencia "Guárdalos en un lugar seguro: cada uno sirve una vez."
3. ResumenPlataforma: 4 indicadores (Empresas activas, En prueba, Con pago pendiente, Ingreso mensual recurrente con
   formatoCLP), altas de los últimos 30 días, cobros del mes; y dos listas cortas: "Pruebas que terminan esta semana"
   y "Pagos pendientes".
4. ListaEmpresas: búsqueda, filtros por estado y por plan, tabla (nombre, plan, estado, uso "{usados}/{limite}",
   miembros, último ingreso, alta) con paginación; fila clicable al detalle.
5. DetalleEmpresa: cabecera con nombre, estado y plan, y menú "Acciones": Suspender, Reactivar, Cambiar plan,
   Extender prueba, Registrar pago manual, Sincronizar con el procesador de pagos, Entrar como soporte. Cada acción
   abre un diálogo con su formulario y un campo "Motivo" obligatorio (el botón no se habilita sin motivo).
   Registrar pago: monto, fecha, medio (transferencia, depósito, otro), período. Extender prueba: días. Entrar como
   soporte: advertencia "Entrarás en modo solo lectura por 30 minutos. La empresa verá este ingreso y su motivo en
   su bitácora." Pestañas: Resumen (suscripción y datos de facturación), Miembros (sin acciones), Cobros, Avisos
   enviados, Bitácora.
6. ListaPlanes: tabla de planes con precio (formatoCLP o "A convenir"), límites, visible y orden; "Nuevo plan" y
   "Editar" en un diálogo (nombre, descripción, precio mensual en CLP sin decimales o vacío, trabajos por mes,
   personas, visible, orden). Nota: "Un plan con empresas suscritas no se borra: se oculta."
7. ListaCobros: filtros por estado y período; tabla (fecha, empresa, período, monto, estado, folio); acción
   "Registrar factura" (folio y subir PDF) y "Anular" para cobros manuales, con motivo.
8. ListaEnviosAvisos: tabla (fecha, empresa, evento, canal, estado, intentos, error) con "Reintentar" en los fallidos.
9. BitacoraPlataforma: lista cronológica (fecha, operador, acción, empresa, motivo).
10. ListaOperadores: tabla con "Invitar operador" (correo) y "Desactivar" con confirmación; tu fila sin acciones.

Demos: entrar en ambos pasos, alta con QR de ejemplo, resumen, empresas con filtros, detalle con cada diálogo de
acción, planes, cobros, envíos, bitácora, operadores.
```

## 8. Grupo `publico`

```text
GRUPO: publico. Carpeta components/estructura/publico/ y demos en app/demo/publico/.

1. PaginaPrecios: cabecera simple con productName y botones "Entrar" y "Crear cuenta" (hrefs). Título "Planes",
   bajada "Empieza con {diasPrueba} días de prueba con todas las funciones. No pedimos tarjeta." Tarjetas de Plan[]
   (nombre, descripción, precio mensual con formatoCLP o "A convenir", "+ IVA" junto a los precios, límites en lista,
   botón "Crear cuenta" o "Contactar" si no tiene precio, href por props). Debajo, preguntas frecuentes en un
   acordeón con estos textos exactos:
   - "¿Qué pasa al terminar la prueba?" → "Tu cuenta queda en solo lectura: puedes ver y exportar todo. Nada se borra.
     Para seguir generando documentos, eliges un plan."
   - "¿Puedo cambiar de plan?" → "Sí. El cambio rige desde tu próximo período y no se cobran diferencias."
   - "¿Cómo pago?" → "Con tarjeta, en la página segura de nuestro procesador de pagos, o por transferencia con
     factura. No guardamos datos de tu tarjeta."
   - "¿Puedo cancelar?" → "Sí, cuando quieras. Tu plan sigue activo hasta el final del período pagado."
   Pie con los enlaces de términos y privacidad por props.

Demos: con 3 planes con precio, con un plan "A convenir", en móvil.
```

---

## 9. Cómo saber que v0 lo hizo bien (revisar antes de traer el código)

- Los colores salen solo de las variables (cambiar `--primary` en `globals.css` cambia todo).
- No hay `fetch`, `localStorage` ni librerías de autenticación; las acciones son props async.
- `lib/tipos-estructura.ts` es idéntico al del prompt base.
- A 375 px nada se desborda y las tablas son tarjetas.
- Ningún texto con signos de exclamación, nombres de proveedores de IA o términos de un rubro.
- Existe `app/demo/page.tsx` con todas las demos y sus estados.

Si v0 cambia el stack (Next 16, `@base-ui/react`, fuentes remotas), pídele «vuelve al stack obligatorio del prompt
base» antes de traer el código.
