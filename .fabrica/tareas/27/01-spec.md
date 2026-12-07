# Spec · bloque 4/9 · configuración (tarea 27)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-38 · C1». -->

- **Bloque:** 4/9 · **RF:** RF-38 · **Base:** no

---

<!-- 01-spec-RF-38.md -->
# Spec · tarea 27 · RF-38 · Configuración (bloque 4 de la tanda C)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Bloque:** 4/9 «configuración»
- **Reescrita con las Respuestas del responsable** (`issue.md` §Respuestas, 06-12): RF-38 · P1 y P2, RF-35 · P3, INT-1 · P1,
  P2 y P3. Cada criterio que sale de una lleva `**Respuesta:**`.

## 1. Objetivo
Quien tiene sesión en cualquier nicho usa una Configuración común en `/configuracion/{perfil,empresa,equipo,seguridad,avisos,privacidad}`,
dibujada desde `capa_estructura_sass/v0/configuracion` y conectada al SDK del núcleo: su perfil y contraseña, la empresa y
sus datos de facturación (admin), el equipo con invitaciones (admin), sus sesiones abiertas y sus avisos por correo. El menú
de Configuración es del paquete y cada nicho le suma sus entradas propias; `/configuracion` lleva a Perfil; la privacidad y
las preferencias de documentos de cada nicho quedan como contenido del nicho. Así los nichos dejan de mantener cada uno su
propia configuración.

## 2. Contexto (fuentes)
- **Spec RF-38** (§1.9): secciones y contenido de cada una; «según `v0/configuracion`»; Privacidad «(la actual, movida aquí)». Sin ⚠ en el mapa.
- **Spec RF-34** (§1.9): paquete `@capabase/estructura`, primitivas de `src/ui/` con variables de tema, componentes por
  props y contenedores con el SDK, nada de lo simulado de v0, móvil 375 px, textos RN-06.
- **Spec RF-35** (§1.9): las rutas comunes de configuración que monta cada nicho, conservando su navegación.
- **Spec RF-04** (§1.3): `GET auth/sessions`, `DELETE auth/sessions/:id`, `POST auth/sessions/close-others`,
  `POST auth/password { current, next }`; cambiar la contraseña cierra las demás sesiones.
- **Spec RF-06** (§1.3): `POST auth/verify/resend`. **RF-07** (§1.3): contraseña de 8 caracteres o más (el núcleo exige lo
  mismo al cambiarla: `capabase_core/src/engine/capabase.ts:452`; «La contraseña actual no coincide», `:454`).
- **Spec RF-08** (§1.3): invitar, reenviar, anular, `reset-link`; solo admins. **RF-11** (§1.4): `GET account` con uso y
  límites. **RF-12** (§1.4): 402 «Tu plan permite {n} personas. Cambia de plan o quita a alguien para invitar.».
- **Spec RF-19** (§1.6): `GET/PUT account/billing-profile`, seis campos, obligatorios **para contratar**, **solo admins**
  (el núcleo valida el RUT: `capabase_core/src/cuentas/facturacion.ts:43`).
- **Spec RF-27**, **RF-29** y **RF-30** (§1.7): `GET/PUT notifications/preferences`; seguridad y cobro no se apagan; asunto
  fijo de cada evento (tabla «Textos de avisos»: filas `contrasena_cambiada`, `cuota_80 · cuota_100` y `trabajo_listo` para C26).
- **Spec RF-33** (§1.8): `prueba_por_terminar` sale 3 días antes (S4). **RN-06** (§1.1): textos sobrios, sin «¡ !» ni
  nombres de modelos o proveedores de IA.
- **ADR-034** (pantallas comunes en `@capabase/estructura`, montadas por cada nicho) · **ADR-045** (cero términos de rubro en lo común).
- **Respuestas** (`issue.md` §Respuestas): **RF-38 · P1** (se acepta S4: el asunto de RF-30 como rótulo, sin descripción);
  **RF-38 · P2** (`/configuracion` → `/configuracion/perfil`; Equipo pasa a la pantalla del paquete; idioma, formato, nivel y
  aviso por correo quedan en una página del nicho en `/configuracion/documentos`; el menú del paquete acepta entradas extra
  del nicho); **RF-35 · P3** (Privacidad es pantalla del paquete y recibe el contenido de cada nicho); **INT-1 · P1** (el
  archivo de página del nicho importa su pantalla del paquete y la exporta pasando solo valores del nicho; C35 acepta
  `@capabase/estructura/rutas/configuracion-<x>`); **INT-1 · P2** (jsdom, Testing Library y user-event en el bloque 1);
  **INT-1 · P3** (lo compartido entre pantallas en `src/comun/`, formatos en `src/lib/formato.ts`; el primer bloque que los
  necesita los crea y los siguientes los reutilizan); regla común (dato nuevo del núcleo solo si es chico: aquí no hace falta
  ninguno, las 12 rutas ya existen).
- Diseño `capa_estructura_sass/01-diseno-construccion.md` §13.1, §13.2 y §14 (un método del SDK por endpoint y su fila en
  `capabase_core/docs/CONTRATO-UI.md` §3). Prompt de v0 `capa_estructura_sass/04-prompts-v0.md` §4 «Grupo configuracion».
- Fuente visual: `capa_estructura_sass/v0/configuracion/components/estructura/configuracion/*.tsx` (los textos de interfaz de
  esta spec salen de ahí, salvo donde se cita otra fuente). No se copia `lib/mock.ts` ni `app/demo/`.
- Specs hermanas de la tanda: **RF-34** crea las 22 primitivas de `src/ui/` (incluidas `alert-dialog`, `dropdown-menu`,
  `select`, `switch`, `skeleton`) y `exports` `.` y `./ui`; **RF-35** crea los módulos `src/rutas/configuracion-<x>.tsx` con
  `notFound()` y los archivos de página de los nichos que los importan, y fija la convención (su S2): cada bloque llena su
  módulo de `src/rutas/`; **RF-36** (bloque 2) crea `api.resendVerification()` y las piezas de `src/comun/` (`piezas.tsx`,
  `use-accion.ts`, `roles.ts`); **RF-39** deja a este bloque el marco de Configuración (su §3 NO) y usa el aviso de solo
  administrador (su S4); **RF-40** usa `api.account()` de este bloque. Grep `→ #27` en `.fabrica/tareas/`: ninguna spec de
  otro número deja algo a esta.
- Premisa medida (FA-48), 06-12: el servidor ya tiene las 12 rutas (`capabase_core/src/api/handler.ts:207` `GET account`,
  `:223-239` facturación, verificación, contraseña, sesiones y preferencias, `:256-257` invitaciones); el SDK
  (`capabase_core/src/client.ts`) no tiene ninguno de los 12 métodos de C1–C3; `PreferenciaAviso` vive en
  `capabase_core/src/avisos/preferencias.ts:10` y no se exporta al SDK; `capa_estructura_sass/src/` no existe (lo crea el
  bloque 1). En los nichos: `capausuario_nicho_generico/app/(app)/configuracion/page.tsx` usa `ProfileTab`, `TeamTab` y
  `PreferencesTab` (únicos usos de esos tres componentes, Grep); `capausuario_nicho_juridico/app/(app)/configuracion/page.tsx`
  trae Perfil, Equipo y Preferencias en el mismo archivo (Preferencias con «Nombre del estudio», formato, nivel, avisos por
  correo, «Privacidad en primer lugar», «Retención de archivos» y «Lector local»). La barra de los dos nichos enlaza a
  `/configuracion` (`top-nav.tsx:30`, `app-sidebar.tsx:32`) y los dos `middleware.ts` ya cubren `/configuracion/**`.

## 3. Alcance
**SÍ**
- SDK: 11 métodos tipados nuevos en `api` (`account`, `changePassword`, `sessions`, `closeSession`, `closeOtherSessions`,
  `resendInvitation`, `cancelInvitation`, `billingProfile`, `saveBillingProfile`, `notificationPreferences`,
  `saveNotificationPreferences`), cada uno con su ruta y método HTTP, y su fila en `CONTRATO-UI.md` §3.
  `resendVerification` lo crea RF-36 (bloque 2) y aquí se usa; si al construir no existe, se agrega aquí (un solo método por endpoint).
- Marco de Configuración del paquete: encabezado «Configuración» y menú con las 7 secciones fijas (enlaces a
  `/configuracion/<sección>`) más las entradas extra que le pasa el nicho, con la entrada de la ruta actual marcada.
- En cada nicho, un `layout` de `/configuracion` que pone el marco alrededor de toda ruta de esa carpeta (también Plan, de
  RF-39, y Documentos) y le pasa la entrada «Documentos» → `/configuracion/documentos`.
- `/configuracion` redirige a `/configuracion/perfil` en los dos nichos (la barra sigue enlazando a `/configuracion`).
- Perfil: guardar el nombre; correo de solo lectura con «Confirmado» / «Sin confirmar» y «Reenviar confirmación»; cambiar
  contraseña (actual, nueva, repetir) con validación en el navegador (mínimo 8) y el error del núcleo tal como viene.
- Empresa (admin): guardar el nombre de la empresa; leer y guardar los datos de facturación (razón social, RUT con formato y
  dígito verificador, giro, dirección, comuna, correo de facturación). Para los demás roles: nombre de solo lectura, sin la
  tarjeta de facturación y con el aviso de solo administrador.
- Equipo: miembros (nombre, correo, rol, último ingreso, «Tú» en la propia fila), contador «{usados} de {límite} personas de tu
  plan», invitar (diálogo), cambiar rol, enviar enlace de restablecimiento, quitar con confirmación; invitaciones pendientes con
  reenviar y anular con confirmación; límite alcanzado con botón deshabilitado y enlace «Cambiar plan». Solo lectura y aviso
  de solo administrador para quien no es admin.
- Seguridad: sesiones activas (la actual primero, «Esta sesión»), cerrar una, cerrar todas las demás con confirmación.
- Avisos: una fila por evento de `GET notifications/preferences` con su interruptor «Correo» y el asunto de RF-30 como rótulo;
  las bloqueadas, deshabilitadas con «Siempre se envía: es de seguridad o de cobro»; guardado inmediato.
- Privacidad: pantalla del paquete que recibe el contenido del nicho y muestra el aviso de solo administrador a quien no es
  admin; en cada nicho su privacidad actual pasa a un componente propio con su botón de guardar la retención, la página
  del nicho se lo pasa a la pantalla del paquete, y sale de donde estaba.
- Documentos (página del nicho, `/configuracion/documentos`): genérico, la tarjeta «Preferencias» de `preferences-tab.tsx`
  (idioma, formato, nivel, avisar por correo) sin la privacidad; jurídico, formato, nivel de lectura, avisos por correo y la
  nota «Lector local», sin «Nombre del estudio» (pasa a Empresa del paquete) ni la privacidad.
- Lo que reemplaza el paquete sale de los nichos: genérico, `profile-tab.tsx` y `team-tab.tsx`; jurídico, Perfil, Equipo,
  diálogo de invitar y menú de miembro de su `configuracion/page.tsx`.
- Los 6 módulos `src/rutas/configuracion-{perfil,empresa,equipo,seguridad,avisos,privacidad}.tsx` dibujan su pantalla.
- Estado de carga y de error de cada lista, y botón deshabilitado con gerundio en cada acción en vuelo (Regla D).

**NO**
- El contenido de Plan (`/configuracion/plan`) (→ RF-39, bloque 5 de esta tanda · Spec §1.9). Aquí solo queda dentro del marco por el `layout`.
- Pantallas de acceso, aceptar invitación y restablecer contraseña (→ RF-36, bloque 2 · Spec §1.9).
- Campana, centro de avisos y franjas de cuenta (→ RF-40, bloque 6 · Spec §1.9).
- `transpilePackages`, `@source`, `matcher`, el marco del nicho, `scripts/nuevo-nicho.mjs` y los archivos de página
  `app/(app)/configuracion/{perfil,empresa,equipo,seguridad,avisos,plan}/page.tsx` de los nichos (→ RF-35, bloque 1 · Spec
  §1.9): aquí no se tocan; solo cambia el de `privacidad`.
- Crear el paquete, su `package.json` base, su entorno de pruebas y las primitivas de `src/ui/` (→ RF-34, bloque 1 · Spec §1.9);
  aquí solo se agrega la entrada `./configuracion` de `exports`.
- Cambiar rutas del servidor, el motor, `src/auth/**`, `src/api/**`, `src/cuentas/**` u otro módulo del núcleo fuera de
  `client.ts` y `client-types.ts`.
- Cambiar la barra de los nichos (`NAV` de `top-nav.tsx`, `app-sidebar.tsx`, `app-header.tsx`).
- Exportar datos, dar de baja la organización o ver la bitácora desde la interfaz (no existen hoy en los nichos: no son «la actual»).
- Validar en el navegador que los seis datos de facturación estén completos (RF-19: obligatorios para contratar, no para guardar).
- Textos de rubro, temporizadores o datos simulados de v0; dependencias nuevas (ni en el paquete ni en los nichos).
- Un segundo `use-accion`, botón con gerundio o formato de fecha fuera de `src/comun/` y `src/lib/formato.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/client.ts` | modificar | los 11 métodos de §3 en `api` (y `resendVerification` solo si el bloque 2 no lo dejó) |
| `capabase_core/src/client-types.ts` | modificar | exportar `PreferenciaAviso` para el SDK |
| `capabase_core/test/client-configuracion.test.ts` | crear | C1–C3 (`fetch` simulado) |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | filas de §3 con los métodos (C37) |
| `capa_estructura_sass/package.json` | modificar | `exports["./configuracion"]` → `./src/contenedores/configuracion/index.ts` |
| `capa_estructura_sass/src/comun/use-accion.ts` | crear o modificar | lo crea el bloque 2: se reutiliza y solo se suma lo que falte, sin cambiar lo existente |
| `capa_estructura_sass/src/comun/piezas.tsx` | crear o modificar | igual: `BotonAccion`, `MensajeError`, `Campo` |
| `capa_estructura_sass/src/comun/roles.ts` | crear o modificar | igual: etiqueta de cada rol |
| `capa_estructura_sass/src/comun/confirmar-accion.tsx` | crear o modificar | diálogo de confirmación con gerundio (de v0 `compartido.tsx`) |
| `capa_estructura_sass/src/comun/estados-lista.tsx` | crear o modificar | lista cargando, con error y «Reintentar», vacía |
| `capa_estructura_sass/src/comun/tarjeta-seccion.tsx` | crear o modificar | tarjeta de sección con título, descripción y pie |
| `capa_estructura_sass/src/lib/formato.ts` | crear o modificar | fecha corta para «Último ingreso», «Vence» y «Último uso», si un bloque anterior no la dejó |
| `capa_estructura_sass/src/lib/rut.ts` | crear | formato 12.345.678-9 y dígito verificador (de `v0/configuracion/lib/rut.ts`) |
| `capa_estructura_sass/src/componentes/configuracion/configuracion-marco.tsx` | crear | marco, menú con entradas extra y `AvisoSoloAdmin` |
| `capa_estructura_sass/src/componentes/configuracion/configuracion-marco.test.tsx` | crear | C4–C5 |
| `capa_estructura_sass/src/componentes/configuracion/seccion-perfil.tsx` | crear | Perfil (por props) |
| `capa_estructura_sass/src/componentes/configuracion/seccion-empresa.tsx` | crear | Empresa y facturación (por props) |
| `capa_estructura_sass/src/componentes/configuracion/seccion-equipo.tsx` | crear | Equipo (por props) |
| `capa_estructura_sass/src/componentes/configuracion/dialogo-invitar.tsx` | crear | diálogo «Invitar persona» |
| `capa_estructura_sass/src/componentes/configuracion/seccion-seguridad.tsx` | crear | Sesiones activas (por props) |
| `capa_estructura_sass/src/componentes/configuracion/seccion-avisos.tsx` | crear | Avisos por correo (por props) |
| `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` | crear | rótulo de cada evento (S4) |
| `capa_estructura_sass/src/componentes/configuracion/seccion-privacidad.tsx` | crear | espacio que recibe el contenido del nicho |
| `capa_estructura_sass/src/componentes/configuracion/index.ts` | crear | exporta los componentes |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-perfil.tsx` | crear | contenedor con el SDK |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-perfil.test.tsx` | crear | C6–C10 |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx` | crear | contenedor con el SDK |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` | crear | C11–C14 |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.tsx` | crear | contenedor con el SDK |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx` | crear | C15–C22 |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.tsx` | crear | contenedor con el SDK |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` | crear | C23–C25 |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.tsx` | crear | contenedor con el SDK |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` | crear | C26–C27 |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.tsx` | crear | aviso de solo administrador + contenido del nicho |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.test.tsx` | crear | C28 |
| `capa_estructura_sass/src/contenedores/configuracion/index.ts` | crear | exporta `ConfiguracionMarco`, `AvisoSoloAdmin` y las 6 `Pagina*` |
| `capa_estructura_sass/src/rutas/configuracion-perfil.tsx` | modificar | su `default` es `PaginaPerfil` |
| `capa_estructura_sass/src/rutas/configuracion-empresa.tsx` | modificar | su `default` es `PaginaEmpresa` |
| `capa_estructura_sass/src/rutas/configuracion-equipo.tsx` | modificar | su `default` es `PaginaEquipo` |
| `capa_estructura_sass/src/rutas/configuracion-seguridad.tsx` | modificar | su `default` es `PaginaSeguridad` |
| `capa_estructura_sass/src/rutas/configuracion-avisos.tsx` | modificar | su `default` es `PaginaAvisos` |
| `capa_estructura_sass/src/rutas/configuracion-privacidad.tsx` | modificar | su `default` es `PaginaPrivacidad` |
| `capa_estructura_sass/src/rutas/configuracion.test.tsx` | crear | C29 |
| `capausuario_nicho_generico/app/(app)/configuracion/layout.tsx` | crear | `ConfiguracionMarco` con la entrada «Documentos» |
| `capausuario_nicho_generico/app/(app)/configuracion/page.tsx` | modificar | solo `redirect("/configuracion/perfil")` |
| `capausuario_nicho_generico/app/(app)/configuracion/documentos/page.tsx` | crear | dibuja `PreferencesTab` |
| `capausuario_nicho_generico/app/(app)/configuracion/privacidad/page.tsx` | modificar | pantalla de Privacidad del paquete con `PrivacySection` |
| `capausuario_nicho_generico/components/app/settings/privacy-section.tsx` | crear | la tarjeta «Privacidad» movida, con su botón «Guardar» |
| `capausuario_nicho_generico/components/app/settings/preferences-tab.tsx` | modificar | quitar la tarjeta «Privacidad» (se movió) |
| `capausuario_nicho_generico/components/app/settings/profile-tab.tsx` | borrar | lo reemplaza Perfil del paquete |
| `capausuario_nicho_generico/components/app/settings/team-tab.tsx` | borrar | lo reemplaza Equipo del paquete |
| `capausuario_nicho_generico/configuracion.test.ts` | crear | C30 (genérico) |
| `capausuario_nicho_juridico/app/(app)/configuracion/layout.tsx` | crear | `ConfiguracionMarco` con la entrada «Documentos» |
| `capausuario_nicho_juridico/app/(app)/configuracion/page.tsx` | modificar | solo `redirect("/configuracion/perfil")` (salen Perfil, Equipo y Preferencias) |
| `capausuario_nicho_juridico/app/(app)/configuracion/documentos/page.tsx` | crear | formato, nivel, avisos por correo y «Lector local», movidos |
| `capausuario_nicho_juridico/app/(app)/configuracion/privacidad/page.tsx` | modificar | pantalla de Privacidad del paquete con `Privacidad` del nicho |
| `capausuario_nicho_juridico/components/app/privacidad.tsx` | crear | «Privacidad en primer lugar» y «Retención de archivos» movidas, con su botón «Guardar» |
| `capausuario_nicho_juridico/configuracion.test.ts` | crear | C30 (jurídico) |

Si el bloque 1 no dejó uno de los archivos que esta tabla marca «modificar» en los nichos o en `src/rutas/`, se crea con la
misma ruta (S2).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos de prueba (todos inventados): `api.me()` → persona `u1` «Persona Prueba», `persona@ejemplo.cl`, rol según
el caso, `correoVerificado: true`, empresa «Empresa Prueba»; `api.pack()` → `branding.productName` «Producto Prueba». En el
paquete el SDK va simulado con `vi.mock("@capabase/core/client")` y `next/navigation` simulado; ninguna prueba llama a un
servidor. Las pruebas del paquete corren con `pnpm --filter @capabase/estructura test`; las que hacen clic usan jsdom,
`@testing-library/react` y `@testing-library/user-event` (S1).

*SDK*
- **C1** · Dado `fetch` simulado que responde 200 con `{}` · Cuando se llama a `api.changePassword("clave-actual-1", "clave-nueva-1")`,
  `api.resendVerification()`, `api.sessions()`, `api.closeSession("s2")` y `api.closeOtherSessions()` · Entonces `fetch` recibe, en ese
  orden, `POST /api/auth/password` con cuerpo `{"current":"clave-actual-1","next":"clave-nueva-1"}`, `POST /api/auth/verify/resend`,
  `GET /api/auth/sessions`, `DELETE /api/auth/sessions/s2` y `POST /api/auth/sessions/close-others`
  · **Verifica:** `capabase_core/test/client-configuracion.test.ts` › «C1 · sesiones y contraseña»
- **C2** · Dado el mismo `fetch` simulado · Cuando se llama a `api.resendInvitation("i1")`, `api.cancelInvitation("i1")` y `api.account()`
  · Entonces `fetch` recibe `POST /api/team/invitations/i1/resend`, `DELETE /api/team/invitations/i1` y `GET /api/account`
  · **Verifica:** `capabase_core/test/client-configuracion.test.ts` › «C2 · invitaciones y cuenta»
- **C3** · Dado el mismo `fetch` simulado · Cuando se llama a `api.billingProfile()`, `api.saveBillingProfile({ razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios", direccion: "Calle Falsa 123", comuna: "Comuna Prueba", correoFacturacion: "facturas@ejemplo.cl" })`,
  `api.notificationPreferences()` y `api.saveNotificationPreferences({ trabajo_listo: false })` · Entonces `fetch` recibe
  `GET /api/account/billing-profile`, `PUT /api/account/billing-profile` con esos seis campos, `GET /api/notifications/preferences` y
  `PUT /api/notifications/preferences` con cuerpo `{"correo":{"trabajo_listo":false}}`
  · **Verifica:** `capabase_core/test/client-configuracion.test.ts` › «C3 · facturación y preferencias»

*Marco*
- **C4** · Dado `ConfiguracionMarco` sin `entradasExtra`, con un hijo `<p>Contenido</p>` y `usePathname()` simulado en
  `/configuracion/equipo` · Cuando se renderiza · Entonces muestra el encabezado «Configuración», el texto «Contenido» y exactamente 7
  enlaces en el menú, en este orden: «Perfil», «Empresa», «Equipo», «Seguridad», «Avisos», «Plan», «Privacidad», con `href`
  `/configuracion/perfil` … `/configuracion/privacidad`, y solo «Equipo» tiene `aria-current="page"`
  · **Verifica:** `capa_estructura_sass/src/componentes/configuracion/configuracion-marco.test.tsx` › «C4 · menú fijo»
- **C5** · Dado `ConfiguracionMarco` con `entradasExtra={[{ etiqueta: "Documentos", href: "/configuracion/documentos" }]}` · Cuando se
  renderiza con `usePathname()` en `/configuracion/documentos` y después en `/configuracion/perfil` · Entonces el menú tiene 8
  enlaces, el octavo es «Documentos» con `href="/configuracion/documentos"`; en la primera ruta solo «Documentos» lleva
  `aria-current="page"` y en la segunda solo «Perfil». Además `AvisoSoloAdmin` renderiza un `role="note"` con «Solo un
  administrador puede cambiar esto.» · **Respuesta:** issue.md §Respuestas RF-38 · P2
  · **Verifica:** `capa_estructura_sass/src/componentes/configuracion/configuracion-marco.test.tsx` › «C5 · entradas del nicho»

*Perfil*
- **C6** · Dado `PaginaPerfil` con la persona de prueba (rol `lector`) y `api.updateProfile` pendiente · Cuando cambia el nombre a «Persona Nueva»
  y pulsa «Guardar» · Entonces `api.updateProfile` se llama una vez con `{ name: "Persona Nueva" }`, mientras espera el botón está
  deshabilitado y dice «Guardando…», y al resolver vuelve a «Guardar» y sale el aviso «Nombre guardado». Con el nombre sin cambios el
  botón «Guardar» está deshabilitado
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-perfil.test.tsx` › «C6 · guardar nombre»
- **C7** · Dado `api.me()` con `correoVerificado: false` · Cuando pulsa «Reenviar confirmación» · Entonces se ve la insignia «Sin confirmar»,
  `api.resendVerification` se llama una vez, el botón dice «Reenviando…» deshabilitado mientras espera y al resolver sale «Te enviamos un
  nuevo enlace a persona@ejemplo.cl». Con `correoVerificado: true` (o sin el campo) se ve «Confirmado» y no hay botón «Reenviar confirmación»
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-perfil.test.tsx` › «C7 · confirmación de correo»
- **C8** · Dado el bloque «Cambiar contraseña» · Cuando escribe actual «clave-actual-1», nueva «clave-nueva-1», repetir «clave-nueva-1» y pulsa
  «Cambiar contraseña» · Entonces `api.changePassword` se llama con `("clave-actual-1", "clave-nueva-1")`, el botón dice «Cambiando…»
  deshabilitado mientras espera, y al resolver los tres campos quedan vacíos y sale «Contraseña cambiada. Cerramos tus demás sesiones.»
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-perfil.test.tsx` › «C8 · cambiar contraseña»
- **C9** · Dado el bloque «Cambiar contraseña» · Cuando pulsa «Cambiar contraseña» con (a) la actual vacía, (b) la nueva «corta12» (7
  caracteres), (c) repetir distinta de la nueva · Entonces muestra (a) «Escribe tu contraseña actual.», (b) «Usa al menos 8 caracteres.»,
  (c) «No coincide con la nueva contraseña. Escríbela de nuevo.», y `api.changePassword` no se llama. La ayuda del campo dice «Al menos 8 caracteres.»
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-perfil.test.tsx` › «C9 · validación de contraseña»
- **C10** · Dado `api.changePassword` que rechaza con `ApiError(400, "La contraseña actual no coincide")` · Cuando envía el formulario válido
  · Entonces aparece `role="alert"` con «La contraseña actual no coincide», los campos conservan lo escrito y el botón vuelve a «Cambiar contraseña» habilitado
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-perfil.test.tsx` › «C10 · error del núcleo»

*Empresa*
- **C11** · Dado `PaginaEmpresa` con rol `admin` y `api.billingProfile` que resuelve los seis campos vacíos · Cuando cambia «Nombre de la
  empresa» a «Empresa Nueva» y pulsa «Guardar» · Entonces `api.updateSettings` se llama con `{ orgName: "Empresa Nueva" }`, el botón dice
  «Guardando…» deshabilitado mientras espera y al resolver sale «Nombre de la empresa guardado»
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C11 · nombre de la empresa»
- **C12** · Dado el mismo admin · Cuando escribe «111111111» en «RUT» (se ve «11.111.111-1»), completa razón social « Empresa Prueba SpA »
  (con espacios), giro, dirección, comuna y «facturas@ejemplo.cl» y pulsa «Guardar datos» · Entonces `api.saveBillingProfile` se llama con
  los seis campos sin espacios a los lados (`razonSocial: "Empresa Prueba SpA"`, `rut: "11.111.111-1"`), el botón dice «Guardando…»
  deshabilitado mientras espera y al resolver sale «Datos de facturación guardados». Con los seis campos vacíos, «Guardar datos» también
  llama a `api.saveBillingProfile` (RF-19: obligatorios para contratar, no para guardar)
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C12 · guardar facturación»
- **C13** · Dado el mismo admin · Cuando pulsa «Guardar datos» con RUT «11.111.111-2» o con correo «facturas@ejemplo» · Entonces muestra
  «El dígito verificador no coincide. Revisa el RUT en tu documento tributario.» o «Escribe un correo válido, por ejemplo
  facturas@empresa.cl.» bajo su campo y `api.saveBillingProfile` no se llama. Si el núcleo rechaza con
  `ApiError(400, "Revisa el RUT: no parece válido")`, ese texto aparece en `role="alert"`
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C13 · validación y error»
- **C14** · Dado rol `editor` · Cuando abre `PaginaEmpresa` · Entonces el campo «Nombre de la empresa» es de solo lectura, no hay botón
  «Guardar», no aparece el encabezado «Datos de facturación», `api.billingProfile` no se llama (RF-19 «Solo admins») y hay un
  `role="note"` con «Solo un administrador puede cambiar esto.»; con rol `admin` ese `role="note"` no está
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx` › «C14 · rol sin edición»

*Equipo*
- **C15** · Dado rol `admin`, `api.team()` con los miembros `u1` (la persona de prueba) y `u2` «Persona Dos» `dos@ejemplo.cl` rol `lector`, una
  invitación `i1` a `tres@ejemplo.cl` rol `editor`, y `api.account()` con `limites.miembros: 5` · Cuando abre `PaginaEquipo` · Entonces
  se lee «3 de 5 personas de tu plan» y «(incluye 1 invitación pendiente)», hay botón «Invitar persona», la fila de `u1` lleva «Tú» y no
  tiene selector de rol ni menú de acciones, y la tabla «Invitaciones pendientes» muestra `tres@ejemplo.cl` con «Editor». Con
  `limites.miembros: 3` el botón dice «Tu plan permite 3 personas», está deshabilitado y hay un enlace «Cambiar plan» a
  `/configuracion/plan`. Con `limites: null` no hay contador y el botón «Invitar persona» está habilitado
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx` › «C15 · contador y límite»
- **C16** · Dado el admin de C15 · Cuando abre «Invitar persona», escribe «Nueva.Persona@Ejemplo.cl», elige «Lector» y pulsa «Enviar invitación»
  · Entonces `api.invite` se llama con `email: "nueva.persona@ejemplo.cl"`, `role: "lector"` y `name` ausente o `undefined`, el botón dice
  «Enviando…» deshabilitado mientras espera, al resolver el diálogo se cierra, sale «Invitación enviada a nueva.persona@ejemplo.cl» y
  `api.team` se vuelve a llamar
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx` › «C16 · invitar»
- **C17** · Dado el diálogo abierto · Cuando (a) envía con el correo «nombre@» o (b) `api.invite` rechaza con `ApiError(402, "Tu plan permite 5 personas. Cambia de plan o quita a alguien para invitar.")`
  · Entonces (a) muestra «Escribe un correo válido, por ejemplo nombre@empresa.cl.» y `api.invite` no se llama; (b) el texto del núcleo
  aparece en `role="alert"` dentro del diálogo, que sigue abierto
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx` › «C17 · error al invitar»
- **C18** · Dado el admin de C15 · Cuando cambia el rol de «Persona Dos» a «Editor» en su selector · Entonces `api.setRole` se llama con
  `("u2", "editor")`, mientras espera el selector está deshabilitado y se ve «Guardando…», y al resolver sale «Persona Dos ahora es editor»
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx` › «C18 · cambiar rol»
- **C19** · Dado el admin de C15 · Cuando en el menú «Acciones para Persona Dos» elige «Enviar enlace para restablecer contraseña» · Entonces
  `api.sendResetLink` se llama con `"u2"` y sale «Enviamos el enlace a dos@ejemplo.cl». Cuando elige «Quitar de la empresa» y confirma en
  el diálogo «Quitar a Persona Dos» · Entonces `api.removeMember` se llama con `"u2"`, el botón de confirmar dice «Quitando…» deshabilitado
  mientras espera, sale «Persona Dos ya no es parte de la empresa» y `api.team` se vuelve a llamar
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx` › «C19 · restablecer y quitar»
- **C20** · Dado el admin de C15 · Cuando pulsa «Reenviar» en la invitación de `tres@ejemplo.cl` · Entonces `api.resendInvitation` se llama con
  `"i1"`, el botón dice «Reenviando…» mientras espera y sale «Reenviamos la invitación a tres@ejemplo.cl». Cuando pulsa «Anular» y
  confirma «Anular invitación» · Entonces `api.cancelInvitation` se llama con `"i1"`, el botón dice «Anulando…» mientras espera, sale
  «Invitación anulada» y `api.team` se vuelve a llamar
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx` › «C20 · reenviar y anular»
- **C21** · Dado rol `lector` y el equipo de C15 · Cuando abre `PaginaEquipo` · Entonces ve los dos miembros con su rol como texto, no hay
  botón «Invitar persona», ni menús de acciones, ni botones «Reenviar» o «Anular», y hay un `role="note"` con «Solo un administrador
  puede cambiar esto.» · **Respuesta:** issue.md §Respuestas RF-38 · P2 (Equipo es la pantalla del paquete)
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx` › «C21 · rol sin edición»
- **C22** · Dado `api.team` que rechaza con `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")` · Cuando
  abre `PaginaEquipo` y luego pulsa «Reintentar» · Entonces se ve ese texto en `role="alert"` con el botón «Reintentar», y al pulsarlo
  `api.team` se llama otra vez. Mientras carga por primera vez hay un `role="status"` con «Cargando miembros»
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx` › «C22 · carga y error»

*Seguridad*
- **C23** · Dado `api.sessions()` con `[{ id: "s2", dispositivo: "Firefox en Windows", ip: "10.0.0.2", actual: false, … }, { id: "s1", dispositivo: "Chrome en macOS", ip: "10.0.0.1", actual: true, … }]`
  · Cuando abre `PaginaSeguridad` y pulsa «Cerrar» en «Firefox en Windows» · Entonces «Chrome en macOS» sale primero con «Esta sesión» y
  «En uso ahora» y sin botón «Cerrar»; `api.closeSession` se llama con `"s2"`, el botón dice «Cerrando…» mientras espera, sale «Cerramos la
  sesión en Firefox en Windows» y `api.sessions` se vuelve a llamar
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C23 · cerrar una sesión»
- **C24** · Dado las dos sesiones de C23 · Cuando pulsa «Cerrar todas las demás» y confirma «Cerrar las demás» en el diálogo «Cerrar las
  demás sesiones» · Entonces `api.closeOtherSessions` se llama una vez, el botón dice «Cerrando…» mientras espera y sale «Cerramos tus demás
  sesiones». Con solo la sesión actual, el botón «Cerrar todas las demás» no está
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C24 · cerrar las demás»
- **C25** · Dado `api.closeSession` que rechaza con `ApiError(404, "La sesión no existe")` · Cuando pulsa «Cerrar» en «Firefox en Windows» ·
  Entonces aparece `role="alert"` con «La sesión no existe» en esa fila y el botón vuelve a «Cerrar»
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` › «C25 · error al cerrar»

*Avisos*
- **C26** · Dado `api.notificationPreferences()` con `{ items: [{ evento: "trabajo_listo", correo: true, bloqueado: false }, { evento: "contrasena_cambiada", correo: true, bloqueado: true }, { evento: "cuota_80", correo: true, bloqueado: false }] }`
  · Cuando abre `PaginaAvisos` y apaga el interruptor de la primera fila · Entonces las filas dicen «Un documento espera tu revisión», «Tu
  contraseña cambió» y «Usaste el 80 % de tu plan este mes», sin texto de descripción bajo el rótulo; la segunda tiene el interruptor
  encendido y deshabilitado con «Siempre se envía: es de seguridad o de cobro»; `api.saveNotificationPreferences` se llama con
  `{ trabajo_listo: false }`, el interruptor está deshabilitado mientras espera y al resolver sale «Preferencia guardada»
  · **Respuesta:** issue.md §Respuestas RF-38 · P1 (el asunto de RF-30 como rótulo, sin descripción)
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` › «C26 · cambiar una preferencia»
- **C27** · Dado `api.saveNotificationPreferences` que rechaza con `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")`
  · Cuando apaga «Un documento espera tu revisión» · Entonces ese texto aparece en `role="alert"` en la fila y el interruptor vuelve a encendido
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` › «C27 · error al guardar»

*Privacidad y rutas del paquete*
- **C28** · Dado `PaginaPrivacidad` con un hijo `<p>Contenido del nicho</p>` y `api.me()` con rol `editor` · Cuando se renderiza ·
  Entonces se ve el texto «Contenido del nicho» y un `role="note"` con «Solo un administrador puede cambiar esto.»; con rol
  `admin`, el mismo texto y sin ese `role="note"` · **Respuesta:** issue.md §Respuestas RF-35 · P3
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.test.tsx` › «C28 · privacidad con el contenido del nicho»
- **C29** · Dado el paquete tras el bloque · Cuando la prueba importa el `default` de cada `src/rutas/configuracion-<x>.tsx` (x = perfil,
  empresa, equipo, seguridad, avisos, privacidad) · Entonces cada uno es el mismo valor (`toBe`) que `PaginaPerfil`, `PaginaEmpresa`,
  `PaginaEquipo`, `PaginaSeguridad`, `PaginaAvisos` y `PaginaPrivacidad` de `src/contenedores/configuracion/index.ts`, y ese índice
  también exporta `ConfiguracionMarco` y `AvisoSoloAdmin` · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capa_estructura_sass/src/rutas/configuracion.test.tsx` › «C29 · las rutas de configuración dibujan su pantalla»

*Nichos*
- **C30** · Dado cada nicho tras el bloque · Cuando la prueba (con `next/navigation` simulado) llama al `default` de
  `app/(app)/configuracion/page.tsx` y lee como texto `app/(app)/configuracion/layout.tsx` · Entonces `redirect` se llama una vez con
  `"/configuracion/perfil"`; el layout importa `ConfiguracionMarco` de `@capabase/estructura/configuracion` y contiene
  `"/configuracion/documentos"` y `"Documentos"`; y existe `app/(app)/configuracion/documentos/page.tsx`
  · **Respuesta:** issue.md §Respuestas RF-38 · P2
  · **Verifica:** `capausuario_nicho_generico/configuracion.test.ts` y `capausuario_nicho_juridico/configuracion.test.ts` › «C30 · Configuración del nicho» (lee los archivos relativos al propio test)
- **C31** · Dado los dos nichos tras el bloque · Cuando se buscan las preferencias de documentos · Entonces (a) en el genérico,
  «Idioma de los documentos» está solo en `components/app/settings/preferences-tab.tsx` y `app/(app)/configuracion/documentos/page.tsx`
  usa `PreferencesTab`; (b) en el jurídico, «Formato de descarga predeterminado», «Nivel de lectura predeterminado», «Avisos por
  correo» y «Lector local» están solo en `app/(app)/configuracion/documentos/page.tsx`; (c) «Nombre del estudio» ya no está en el
  jurídico (el nombre se edita en Empresa del paquete) · **Respuesta:** issue.md §Respuestas RF-38 · P2
  · **Verifica:** `rg -l -g '!.fabrica' "Idioma de los documentos" capausuario_nicho_generico/app capausuario_nicho_generico/components` → solo
  `capausuario_nicho_generico/components/app/settings/preferences-tab.tsx`;
  `rg -c -g '!.fabrica' "PreferencesTab" "capausuario_nicho_generico/app/(app)/configuracion/documentos/page.tsx"` → 1 o más;
  `rg -l -g '!.fabrica' "Formato de descarga predeterminado|Nivel de lectura predeterminado|Avisos por correo|Lector local" capausuario_nicho_juridico/app capausuario_nicho_juridico/components` → solo
  `capausuario_nicho_juridico/app/(app)/configuracion/documentos/page.tsx`;
  `rg -l -g '!.fabrica' "Nombre del estudio" capausuario_nicho_juridico/app capausuario_nicho_juridico/components` → sin salida (código 1)
  (grep: son textos de páginas del nicho que su prueba no dibuja; hoy los cinco textos del jurídico están solo en
  `app/(app)/configuracion/page.tsx`, medido con Grep el 06-12)
- **C32** · Dado el genérico tras el bloque · Cuando se busca la privacidad movida · Entonces «Conservar documentos durante» está en
  `components/app/settings/privacy-section.tsx` y ya no en `preferences-tab.tsx`; `privacy-section.tsx` guarda con
  `api.updateSettings({ retentionDays` y su botón dice «Guardando…» en vuelo; y `app/(app)/configuracion/privacidad/page.tsx` dibuja
  `<PrivacySection` e importa la pantalla de Privacidad del paquete · **Respuesta:** issue.md §Respuestas RF-35 · P3 e INT-1 · P1
  · **Verifica:** `rg -l -g '!.fabrica' "Conservar documentos durante" capausuario_nicho_generico/components capausuario_nicho_generico/app` → solo
  `capausuario_nicho_generico/components/app/settings/privacy-section.tsx`;
  `rg -c -g '!.fabrica' "updateSettings\(\{ retentionDays" capausuario_nicho_generico/components/app/settings/privacy-section.tsx` → 1 o más;
  `rg -c -g '!.fabrica' "Guardando…" capausuario_nicho_generico/components/app/settings/privacy-section.tsx` → 1 o más;
  `rg -c -g '!.fabrica' "<PrivacySection" "capausuario_nicho_generico/app/(app)/configuracion/privacidad/page.tsx"` → 1 o más;
  `rg -c -g '!.fabrica' "@capabase/estructura/(configuracion|rutas/configuracion-privacidad)" "capausuario_nicho_generico/app/(app)/configuracion/privacidad/page.tsx"` → 1 o más
- **C33** · Dado el jurídico tras el bloque · Cuando se busca la privacidad movida · Entonces «Privacidad en primer lugar» y «Retención de
  archivos» están en `components/app/privacidad.tsx` y en ningún otro archivo de `app/` o `components/`; el componente guarda con
  `api.updateSettings({ retentionDays` y muestra «Guardando…» en vuelo; y `app/(app)/configuracion/privacidad/page.tsx` importa ese
  componente y la pantalla de Privacidad del paquete · **Respuesta:** issue.md §Respuestas RF-35 · P3 e INT-1 · P1
  · **Verifica:** `rg -l -g '!.fabrica' "Privacidad en primer lugar|Retención de archivos" capausuario_nicho_juridico/app capausuario_nicho_juridico/components` → solo
  `capausuario_nicho_juridico/components/app/privacidad.tsx`;
  `rg -c -g '!.fabrica' "updateSettings\(\{ retentionDays" capausuario_nicho_juridico/components/app/privacidad.tsx` → 1 o más;
  `rg -c -g '!.fabrica' "Guardando…" capausuario_nicho_juridico/components/app/privacidad.tsx` → 1 o más;
  `rg -c -g '!.fabrica' "components/app/privacidad" "capausuario_nicho_juridico/app/(app)/configuracion/privacidad/page.tsx"` → 1 o más;
  `rg -c -g '!.fabrica' "@capabase/estructura/(configuracion|rutas/configuracion-privacidad)" "capausuario_nicho_juridico/app/(app)/configuracion/privacidad/page.tsx"` → 1 o más
- **C34** · Dado los dos nichos tras el bloque · Cuando se busca lo que reemplaza el paquete · Entonces no existen
  `capausuario_nicho_generico/components/app/settings/profile-tab.tsx` ni `capausuario_nicho_generico/components/app/settings/team-tab.tsx`,
  y `capausuario_nicho_juridico/app/(app)/configuracion/page.tsx` no contiene `TabsTrigger`, `InviteDialog`, `MemberMenu` ni `api.team`
  · **Respuesta:** issue.md §Respuestas RF-38 · P2
  · **Verifica:** `test -f capausuario_nicho_generico/components/app/settings/profile-tab.tsx` → código 1 (en su propia llamada);
  `test -f capausuario_nicho_generico/components/app/settings/team-tab.tsx` → código 1 (en su propia llamada);
  `rg -c -g '!.fabrica' "TabsTrigger|InviteDialog|MemberMenu|api\.team" "capausuario_nicho_juridico/app/(app)/configuracion/page.tsx"` → sin salida (código 1)
- **C35** · Dado los dos nichos tras el bloque · Cuando se buscan las seis páginas de configuración comunes y se compilan los nichos ·
  Entonces los 12 archivos `app/(app)/configuracion/{perfil,empresa,equipo,seguridad,avisos,privacidad}/page.tsx` importan de
  `@capabase/estructura/configuracion` o de `@capabase/estructura/rutas/configuracion-<x>`, y `pnpm --filter capausuario_nicho_generico typecheck`,
  `pnpm --filter capausuario_nicho_juridico typecheck`, `pnpm --filter capausuario_nicho_generico build` y
  `pnpm --filter capausuario_nicho_juridico build` terminan con código 0 · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `rg -l -g '**/{perfil,empresa,equipo,seguridad,avisos,privacidad}/page.tsx' "@capabase/estructura/(configuracion|rutas/configuracion-)" "capausuario_nicho_generico/app/(app)/configuracion" "capausuario_nicho_juridico/app/(app)/configuracion" | wc -l` → `12`;
  los cuatro comandos `pnpm` con código 0 (compilan las apps enteras: no es vitest)
- **C36** · Dado el paquete tras el bloque · Cuando se busca lo simulado, el rubro y los signos prohibidos · Entonces no hay coincidencias (ADR-045, RF-34, RN-06)
  · **Verifica:** `rg -i -g '!.fabrica' -g '!*.test.tsx' "lib/mock|setTimeout|escritura|notari|estudio|procurador|abogad|jur[ií]dic|¡|!\"|!<" capa_estructura_sass/src/componentes/configuracion capa_estructura_sass/src/contenedores/configuracion capa_estructura_sass/src/lib/rut.ts` → sin salida (código 1)
- **C37** · Dado `capabase_core/docs/CONTRATO-UI.md` tras el bloque · Cuando se buscan los métodos de C1–C3 · Entonces aparecen los 12
  · **Verifica:** `rg -o "account\b|changePassword|resendVerification|closeOtherSessions|closeSession|sessions\b|resendInvitation|cancelInvitation|saveBillingProfile|billingProfile|saveNotificationPreferences|notificationPreferences" capabase_core/docs/CONTRATO-UI.md | sort -u | wc -l` → `12`
  (hoy ninguno está en el archivo, medido con Grep el 06-12)

## 6. Riesgos y supuestos
- **Riesgo de datos:** las pruebas no escriben nada (SDK y `fetch` simulados). En uso real varias acciones son definitivas para la
  empresa: quitar a una persona (cierra sus sesiones), anular una invitación, cerrar sesiones, cambiar la contraseña (cierra las
  demás). Por eso quitar, anular y cerrar las demás van con diálogo de confirmación (C19, C20, C24). No hay orquestador en el proyecto.
- **Riesgo de seguridad:** el permiso lo decide el servidor (`requireRole`); la interfaz solo oculta. `/configuracion/documentos`
  queda bajo el `matcher` de los dos nichos (genérico `/configuracion/:path*`; jurídico, todo menos lo público). Ninguna ruta
  nueva del handler; ningún token ni dato real en pruebas.
- **Nivel esperado: alto** por `capa_estructura_sass/package.json` (tabla de `scripts/fabrica/riesgo.mjs`); además **medio** por
  borrar `profile-tab.tsx` y `team-tab.tsx` y por pasar `frenos.limite_lineas_riesgo` líneas de código. `capabase_core/src/client.ts`
  y `client-types.ts` no están en `riesgo.reglas_proyecto`. La tanda entera sale alta por el bloque 1 (`next.config.ts`,
  `middleware.ts`). Subiría: tocar `capabase_core/src/{engine,auth,api,cuentas}/**`, un `middleware.ts` o un `next.config.ts` (excluidos en §3 NO).
- **Choques con v0 resueltos a favor de la fuente del proyecto:** (1) v0 pide 10 caracteres para la contraseña nueva; RF-07 y el
  núcleo exigen 8 → 8. (2) v0 muestra los datos de facturación en solo lectura a un lector; RF-19 dice «Solo admins» y el núcleo
  responde 403 → sin la tarjeta. (3) v0 exige los seis campos de facturación para guardar; RF-19 los exige para contratar → solo se
  valida el formato de lo escrito. (4) v0 pone el aviso de solo administrador en el marco; con el marco en el `layout` del nicho
  (Respuesta RF-38 · P2) el aviso va en cada pantalla que lo necesita (Empresa, Equipo, Privacidad y, en RF-39, Plan con `AvisoSoloAdmin`).
- **Aviso a INT-1 y RF-39** (INT-1 se escribe al final y lee esta spec): Plan queda dentro del marco por el `layout` de
  `/configuracion` de cada nicho, no por el módulo `src/rutas/configuracion-plan.tsx`; una prueba que dibuje ese módulo solo no
  verá «Configuración», y el contenedor de RF-39 no dibuja un segundo marco.
- **S1** · El bloque 1 deja el paquete con `src/ui/` (las 22 primitivas de RF-34), `cn`, la dependencia `@capabase/core` y
  `pnpm --filter @capabase/estructura test` con vitest, jsdom, `@testing-library/react` y `@testing-library/user-event`, y el
  genérico con `vitest` y el script `test`. Fuente: Respuesta INT-1 · P2; RF-34 §4; RF-35 §3 SÍ.
- **S2** · Los módulos `src/rutas/configuracion-<x>.tsx` y los archivos de página de los nichos los crea el bloque 1 (RF-35 §4) y este
  bloque llena su cuerpo sin cambiar ruta ni nombre exportado (RF-35 S2); si el bloque 1 no dejó uno, se crea con la misma ruta.
- **S3** · El límite del contador sale de `api.account().limites.miembros` y lo usado es miembros + invitaciones pendientes. Fuente:
  RF-12 y `capabase_core/src/types.ts` (`Cuenta.limites`, `Equipo`). RF-39 y RF-40 usan el mismo `api.account()`.
- **S4** · Rótulo de cada evento en Avisos: el «Asunto» de RF-30, con `{producto}` = `branding.productName`, `{empresa}` = nombre de la
  empresa de la sesión, `{porcentaje}` = 80 o 100 según el evento (`cuota_80` / `cuota_100`), `{dias}` = 3 (RF-33 «3 días antes») e
  `{invitador}` = «Un administrador» (RF-08: solo admins invitan); sin descripción. Fuente: Respuesta RF-38 · P1.
- **S5** · `correoVerificado` ausente = confirmado. Fuente: `capabase_core/src/types.ts` (comentario del campo en `User`).
- **S6** · La entrada extra de cada nicho se rotula «Documentos» (la ruta que fija la Respuesta RF-38 · P2 es `/configuracion/documentos`
  y la página trae las «preferencias de documentos») y va después de «Privacidad», en el orden en que el nicho la pasa.
- **S7** · El marco marca la entrada activa con la ruta actual (`usePathname`): una entrada está activa si la ruta es su `href` o
  empieza con su `href` seguido de `/`. Fuente: el `layout` envuelve a todas las rutas de la carpeta (Respuesta RF-38 · P2).
- **S8** · `use-accion`, `BotonAccion`, `MensajeError`, `Campo` y la etiqueta de rol los crea el bloque 2 en `src/comun/` (RF-36 §4);
  aquí se reutilizan. Si el bloque 2 los dejó con otros nombres de archivo dentro de `src/comun/`, se usan esos y no se crea un
  segundo. Fuente: Respuesta INT-1 · P3.
- **S9** · El nombre que muestra la barra del nicho sale de su propia sesión y se actualiza al recargar tras guardar el nombre en
  Perfil (la pantalla del paquete no conoce el proveedor de sesión del nicho). Fuente: `useSession` de cada nicho.

## 7. Preguntas abiertas
Ninguna. Las dos de la versión anterior (rótulos de Avisos y destino de `/configuracion`) las respondió el responsable
(issue.md §Respuestas RF-38 · P1 y P2) y están aplicadas en C5, C21, C26, C30, C31 y C34.

## 8. Fuera de la Spec
- Exportar los datos, dar de baja la organización y la bitácora en pantalla (existen en el núcleo, `capabase_core/docs/PRIVACIDAD.md` §5–§7,
  pero ningún nicho los muestra hoy, así que no son «la privacidad actual»).
- Cambiar el correo de la persona desde Perfil (v0 lo deja de solo lectura; la Spec no lo pide).
- Que el nombre de la barra del nicho cambie sin recargar tras guardarlo en Perfil (S9).
