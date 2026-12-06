# Spec · tarea 27 · RF-38 · Configuración (bloque 4 de la tanda C)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Bloque:** 4/9 «configuración»

## 1. Objetivo
Las personas con sesión en cualquier nicho tienen una Configuración común en `/configuracion/{perfil,empresa,equipo,seguridad,avisos,privacidad}`,
dibujada desde `capa_estructura_sass/v0/configuracion` y conectada al SDK del núcleo: su perfil y contraseña, la empresa y sus
datos de facturación (admin), el equipo con invitaciones por enlace (admin), sus sesiones abiertas y sus avisos por correo.
La privacidad que cada nicho ya muestra pasa a su propia sección. Para qué: los nichos dejan de mantener cada uno su propia
configuración y todos usan la misma.

## 2. Contexto (fuentes)
- **Spec RF-38** (§1.9): las secciones y lo que trae cada una; «según `v0/configuracion`». Sin ⚠ en el mapa.
- **Spec RF-34** (§1.9): paquete `@capabase/estructura`, primitivas en `src/ui/` con variables de tema, componentes por props y
  contenedores que usan el SDK, nada de lo simulado de v0, textos RN-06.
- **Spec RF-35** (§1.9): las rutas comunes de configuración que monta cada nicho.
- **Spec RF-04** (§1.3): `GET auth/sessions`, `DELETE auth/sessions/:id`, `POST auth/sessions/close-others`, `POST auth/password { current, next }`;
  cambiar la contraseña cierra las demás sesiones.
- **Spec RF-06** (§1.3): `POST auth/verify/resend` (1 cada 60 s); sin verificar no se puede invitar (403 «Confirma tu correo para continuar»).
- **Spec RF-07** (§1.3): una contraseña tiene 8 caracteres o más (el núcleo exige lo mismo al cambiarla: `capabase_core/src/engine/capabase.ts:452`).
- **Spec RF-08** (§1.3): invitar, reenviar, anular, `reset-link`; solo admins.
- **Spec RF-11** (§1.4): `GET account` trae uso y límites.
- **Spec RF-12** (§1.4): invitar por sobre `miembros` (personas + invitaciones pendientes) responde 402 «Tu plan permite {n} personas. Cambia de plan o quita a alguien para invitar.».
- **Spec RF-19** (§1.6): `GET/PUT account/billing-profile`, seis campos, obligatorios **para contratar**; **solo admins**.
- **Spec RF-27** y **RF-30** (§1.7): `GET/PUT notifications/preferences`; los de seguridad y cobro no se apagan; asunto fijo de cada evento.
- **Spec RF-33** (§1.8): `prueba_por_terminar` sale 3 días antes (lo usa S4).
- **Spec RN-06** (§1.1): textos fijos en español sobrio, sin «¡ !» ni nombres de modelos o proveedores de IA.
- **ADR-034** (pantallas comunes en `@capabase/estructura`) · **ADR-045** (cero términos de rubro en lo común).
- Diseño `capa_estructura_sass/01-diseno-construccion.md` §13.1, §13.2 (fila `/configuracion/*`: «la privacidad actual se conserva
  y se mueve aquí») y §14 (el SDK suma un método por endpoint y `capabase_core/docs/CONTRATO-UI.md` agrega las rutas).
- Prompt de v0 `capa_estructura_sass/04-prompts-v0.md` §4 «Grupo configuracion» (punto 6: Privacidad «ya existe», recibe children).
- Fuente visual: `capa_estructura_sass/v0/configuracion/components/estructura/configuracion/*.tsx` (los textos de interfaz de esta spec
  salen de ahí). No se copia `lib/mock.ts` ni los demos de `app/demo/`.
- Premisa medida (FA-48): el servidor ya tiene las 12 rutas (`capabase_core/src/api/handler.ts:207-257`); el SDK
  (`capabase_core/src/client.ts`) **no** tiene `account`, `changePassword`, `resendVerification`, `sessions`, `closeSession`,
  `closeOtherSessions`, `resendInvitation`, `cancelInvitation`, `billingProfile`, `saveBillingProfile`, `notificationPreferences`
  ni `saveNotificationPreferences`. `capa_estructura_sass/src/` no existe (lo crea el bloque 1). Las dos apps ya tienen
  `/configuracion/:path*` cubierto por su `middleware.ts` (genérico: línea 19; jurídico: matcher general).

## 3. Alcance
**SÍ**
- SDK: los 12 métodos tipados de arriba en `api`, cada uno con su ruta y método HTTP, y sus filas en `CONTRATO-UI.md` §3.
- Marco de configuración: título «Configuración», subnavegación de 7 secciones con enlaces a `/configuracion/<sección>` y la
  activa marcada; aviso «Solo un administrador puede cambiar esto.» cuando la persona no puede editar.
- Perfil: guardar el nombre; correo de solo lectura con «Confirmado» / «Sin confirmar» y «Reenviar confirmación»; cambiar
  contraseña (actual, nueva, repetir) con validación en el navegador (mínimo 8) y el error del núcleo tal como viene.
- Empresa (admin): guardar el nombre de la empresa; leer y guardar los datos de facturación (razón social, RUT con formato y
  dígito verificador, giro, dirección, comuna, correo de facturación). Para los demás roles: nombre de solo lectura y sin la
  tarjeta de facturación.
- Equipo: miembros (nombre, correo, rol, último ingreso, «Tú» en la propia fila), contador «{usados} de {límite} personas de tu
  plan», invitar (diálogo), cambiar rol, enviar enlace de restablecimiento, quitar con confirmación; invitaciones pendientes con
  reenviar y anular con confirmación; límite alcanzado con botón deshabilitado y enlace «Cambiar plan». Solo lectura para no admin.
- Seguridad: sesiones activas (la actual primero, «Esta sesión»), cerrar una, cerrar todas las demás con confirmación.
- Avisos: una fila por evento de `GET notifications/preferences` con su interruptor «Correo»; las bloqueadas, deshabilitadas con
  «Siempre se envía: es de seguridad o de cobro»; guardado inmediato.
- Privacidad: página común que pone el marco y recibe el contenido del nicho; en cada nicho, su privacidad actual se mueve ahí
  (genérico: la tarjeta «Privacidad» de `preferences-tab.tsx`; jurídico: «Privacidad en primer lugar» y «Retención de archivos»)
  con su propio botón de guardar la retención, y sale de donde estaba.
- Rutas de los dos nichos para `/configuracion/{perfil,empresa,equipo,seguridad,avisos,privacidad}` que usan las páginas del paquete.
- Estado de carga y error de cada lista, y botón deshabilitado con gerundio en cada acción en vuelo (Regla D).

**NO**
- La sección Plan (`/configuracion/plan`) y su contenido (→ RF-39, bloque 5 de esta tanda · Spec §1.9). El marco solo enlaza ahí.
- Pantallas de acceso, aceptar invitación y restablecer contraseña (→ RF-36, bloque 2 · Spec §1.9).
- Campana, centro de avisos y franjas de cuenta (→ RF-40, bloque 6 · Spec §1.9).
- `transpilePackages`, `@source` de Tailwind, `matcher`, marco del nicho y `scripts/nuevo-nicho.mjs` (→ RF-35, bloque 1 · Spec §1.9).
- Crear el paquete, su `package.json` base, su configuración de pruebas y las primitivas de `src/ui/` (→ RF-34, bloque 1 · Spec §1.9);
  aquí solo se agrega una primitiva o una entrada que falte (§4).
- Cambiar rutas del servidor, el motor, `src/auth/**`, `src/api/**`, `src/cuentas/**` u otro módulo del núcleo fuera de `client.ts` y `client-types.ts`.
- Cambiar o redirigir la página actual `/configuracion` de cada nicho, sus pestañas «Perfil», «Equipo» y «Preferencias» o sus
  archivos `profile-tab.tsx` / `team-tab.tsx`, salvo sacar la privacidad que se mueve (P2).
- Exportar datos, dar de baja la organización o ver la bitácora desde la interfaz (no existen hoy en los nichos: no son «la actual»).
- Validar en el navegador que los seis datos de facturación estén completos (RF-19: son obligatorios para contratar, no para guardar).
- Textos de rubro, temporizadores o datos simulados de v0; dependencias nuevas fuera del stack de RF-34.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/client.ts` | modificar | los 12 métodos de §3 en `api` |
| `capabase_core/src/client-types.ts` | modificar | exportar `PreferenciaAviso` para el SDK (hoy vive en `src/avisos/preferencias.ts`) |
| `capabase_core/test/client-configuracion.test.ts` | crear | C1–C3 (`fetch` simulado) |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | filas de §3 con los 12 métodos (C33) |
| `capa_estructura_sass/src/componentes/configuracion/compartido.tsx` | crear | tarjeta, campo, botón con gerundio, confirmación, listas de carga/error/vacía, etiquetas de rol |
| `capa_estructura_sass/src/componentes/configuracion/configuracion-marco.tsx` | crear | marco y subnavegación |
| `capa_estructura_sass/src/componentes/configuracion/configuracion-marco.test.tsx` | crear | C4–C5 |
| `capa_estructura_sass/src/componentes/configuracion/seccion-perfil.tsx` | crear | Perfil (por props) |
| `capa_estructura_sass/src/componentes/configuracion/seccion-empresa.tsx` | crear | Empresa y facturación (por props) |
| `capa_estructura_sass/src/componentes/configuracion/seccion-equipo.tsx` | crear | Equipo (por props) |
| `capa_estructura_sass/src/componentes/configuracion/dialogo-invitar.tsx` | crear | diálogo «Invitar persona» |
| `capa_estructura_sass/src/componentes/configuracion/seccion-seguridad.tsx` | crear | Sesiones activas (por props) |
| `capa_estructura_sass/src/componentes/configuracion/seccion-avisos.tsx` | crear | Avisos por correo (por props) |
| `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` | crear | rótulo de cada evento (S4) |
| `capa_estructura_sass/src/componentes/configuracion/seccion-privacidad.tsx` | crear | espacio que recibe children |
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
| `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.tsx` | crear | marco + children del nicho |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.test.tsx` | crear | C28 |
| `capa_estructura_sass/src/contenedores/configuracion/index.ts` | crear | exporta `PaginaPerfil`, `PaginaEmpresa`, `PaginaEquipo`, `PaginaSeguridad`, `PaginaAvisos`, `PaginaPrivacidad` |
| `capa_estructura_sass/src/lib/rut.ts` | crear | formato 12.345.678-9 y dígito verificador (de `v0/configuracion/lib/rut.ts`) |
| `capa_estructura_sass/src/lib/formato.ts` | crear o modificar | fecha corta para «Último ingreso», «Vence» y «Último uso», si el bloque 1 no la dejó |
| `capa_estructura_sass/src/ui/alert-dialog.tsx` | crear solo si falta | primitiva que usa la confirmación (sin cambiar una que ya exista) |
| `capa_estructura_sass/src/ui/dropdown-menu.tsx` | crear solo si falta | menú de acciones del miembro |
| `capa_estructura_sass/src/ui/select.tsx` | crear solo si falta | selector de rol |
| `capa_estructura_sass/src/ui/switch.tsx` | crear solo si falta | interruptor «Correo» |
| `capa_estructura_sass/src/ui/skeleton.tsx` | crear solo si falta | listas cargando |
| `capa_estructura_sass/package.json` | modificar solo si falta | la entrada `./configuracion` en `exports` o una dependencia del stack de RF-34 que la configuración usa |
| `pnpm-lock.yaml` | modificar solo si cambia una dependencia | lo que deje `pnpm install` |
| `capausuario_nicho_generico/app/(app)/configuracion/perfil/page.tsx` | crear | usa `PaginaPerfil` |
| `capausuario_nicho_generico/app/(app)/configuracion/empresa/page.tsx` | crear | usa `PaginaEmpresa` |
| `capausuario_nicho_generico/app/(app)/configuracion/equipo/page.tsx` | crear | usa `PaginaEquipo` |
| `capausuario_nicho_generico/app/(app)/configuracion/seguridad/page.tsx` | crear | usa `PaginaSeguridad` |
| `capausuario_nicho_generico/app/(app)/configuracion/avisos/page.tsx` | crear | usa `PaginaAvisos` |
| `capausuario_nicho_generico/app/(app)/configuracion/privacidad/page.tsx` | crear | `PaginaPrivacidad` con la privacidad del genérico |
| `capausuario_nicho_generico/components/app/settings/privacy-section.tsx` | crear | la tarjeta «Privacidad» movida, con su botón «Guardar» |
| `capausuario_nicho_generico/components/app/settings/preferences-tab.tsx` | modificar | quitar la tarjeta «Privacidad» (se movió) |
| `capausuario_nicho_juridico/app/(app)/configuracion/perfil/page.tsx` | crear | usa `PaginaPerfil` |
| `capausuario_nicho_juridico/app/(app)/configuracion/empresa/page.tsx` | crear | usa `PaginaEmpresa` |
| `capausuario_nicho_juridico/app/(app)/configuracion/equipo/page.tsx` | crear | usa `PaginaEquipo` |
| `capausuario_nicho_juridico/app/(app)/configuracion/seguridad/page.tsx` | crear | usa `PaginaSeguridad` |
| `capausuario_nicho_juridico/app/(app)/configuracion/avisos/page.tsx` | crear | usa `PaginaAvisos` |
| `capausuario_nicho_juridico/app/(app)/configuracion/privacidad/page.tsx` | crear | `PaginaPrivacidad` con la privacidad del jurídico |
| `capausuario_nicho_juridico/components/app/privacidad.tsx` | crear | «Privacidad en primer lugar» y «Retención de archivos» movidas, con su botón «Guardar» |
| `capausuario_nicho_juridico/app/(app)/configuracion/page.tsx` | modificar | quitar de «Preferencias» las dos tarjetas que se movieron |

Si el bloque 1 ya creó una de las rutas de los nichos de esta tabla, se modifica en vez de crearla (S2).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/27/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio.** Datos de prueba de los contenedores (todos inventados): `api.me()` → persona `u1` «Persona Prueba»,
`persona@ejemplo.cl`, rol según el caso, `correoVerificado: true`, empresa «Empresa Prueba»; `api.pack()` → `branding.productName`
«Producto Prueba». El SDK va simulado con `vi.mock("@capabase/core/client")`; ninguna prueba llama a un servidor.

*SDK*
- **C1** · Dado `fetch` simulado que responde 200 con `{}` · Cuando se llama a `api.changePassword("clave-actual-1", "clave-nueva-1")`,
  `api.resendVerification()`, `api.sessions()`, `api.closeSession("s2")` y `api.closeOtherSessions()` · Entonces `fetch` recibe, en ese
  orden, `POST /api/auth/password` con cuerpo `{"current":"clave-actual-1","next":"clave-nueva-1"}`, `POST /api/auth/verify/resend`,
  `GET /api/auth/sessions`, `DELETE /api/auth/sessions/s2` y `POST /api/auth/sessions/close-others`
  · **Verifica:** `capabase_core/test/client-configuracion.test.ts` › «C1 · sesiones y contraseña»
- **C2** · Dado el mismo `fetch` simulado · Cuando se llama a `api.resendInvitation("i1")`, `api.cancelInvitation("i1")` y `api.account()`
  · Entonces `fetch` recibe `POST /api/team/invitations/i1/resend`, `DELETE /api/team/invitations/i1` y `GET /api/account`
  · **Verifica:** `capabase_core/test/client-configuracion.test.ts` › «C2 · invitaciones y cuenta»
- **C3** · Dado el mismo `fetch` simulado · Cuando se llama a `api.billingProfile()`, `api.saveBillingProfile({ razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios", direccion: "Calle Falsa 123", comuna: "Santiago", correoFacturacion: "facturas@ejemplo.cl" })`,
  `api.notificationPreferences()` y `api.saveNotificationPreferences({ trabajo_listo: false })` · Entonces `fetch` recibe
  `GET /api/account/billing-profile`, `PUT /api/account/billing-profile` con esos seis campos, `GET /api/notifications/preferences` y
  `PUT /api/notifications/preferences` con cuerpo `{"correo":{"trabajo_listo":false}}`
  · **Verifica:** `capabase_core/test/client-configuracion.test.ts` › «C3 · facturación y preferencias»

*Marco*
- **C4** · Dado `ConfiguracionMarco` con `seccionActiva="equipo"` y `productName="Producto Prueba"` · Cuando se renderiza · Entonces muestra
  el encabezado «Configuración» y 7 enlaces en este orden: «Perfil», «Empresa», «Equipo», «Seguridad», «Avisos», «Plan», «Privacidad»,
  con `href` `/configuracion/perfil` … `/configuracion/privacidad`, y solo «Equipo» tiene `aria-current="page"`
  · **Verifica:** `capa_estructura_sass/src/componentes/configuracion/configuracion-marco.test.tsx` › «C4 · subnavegación»
- **C5** · Dado el marco con `puedeEditar={false}` · Cuando se renderiza · Entonces aparece una nota (`role="note"`) con «Solo un
  administrador puede cambiar esto.»; con `puedeEditar` en `true` esa nota no está
  · **Verifica:** `capa_estructura_sass/src/componentes/configuracion/configuracion-marco.test.tsx` › «C5 · aviso de solo administrador»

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
  «Guardar», no aparece el encabezado «Datos de facturación», `api.billingProfile` no se llama (RF-19 «Solo admins») y se ve la nota
  «Solo un administrador puede cambiar esto.»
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
  botón «Invitar persona», ni menús de acciones, ni botones «Reenviar» o «Anular», y se ve «Solo un administrador puede cambiar esto.»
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
  contraseña cambió» y «Usaste el 80 % de tu plan este mes» (S4); la segunda tiene el interruptor encendido y deshabilitado con «Siempre se
  envía: es de seguridad o de cobro»; `api.saveNotificationPreferences` se llama con `{ trabajo_listo: false }`, el interruptor está
  deshabilitado mientras espera y al resolver sale «Preferencia guardada»
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` › «C26 · cambiar una preferencia»
- **C27** · Dado `api.saveNotificationPreferences` que rechaza con `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")`
  · Cuando apaga «Un documento espera tu revisión» · Entonces ese texto aparece en `role="alert"` en la fila y el interruptor vuelve a encendido
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` › «C27 · error al guardar»

*Privacidad y montaje*
- **C28** · Dado `PaginaPrivacidad` con un hijo `<p>Contenido del nicho</p>` y rol `editor` · Cuando se renderiza · Entonces se ve el marco con
  «Privacidad» como `aria-current="page"`, el texto «Contenido del nicho» y la nota «Solo un administrador puede cambiar esto.»; con rol
  `admin`, sin la nota
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.test.tsx` › «C28 · marco de privacidad»
- **C29** · Dado el genérico después del cambio · Cuando se busca la privacidad movida · Entonces «Conservar documentos durante» está en
  `privacy-section.tsx` y ya no en `preferences-tab.tsx`, y `privacy-section.tsx` guarda con `api.updateSettings({ retentionDays` y un
  botón que dice «Guardando…» en vuelo. Se verifica con grep porque el genérico no tiene vitest y sumarlo cambiaría su `package.json`
  · **Verifica:** `rg -l -g '!.fabrica' "Conservar documentos durante" capausuario_nicho_generico/components` → solo
  `capausuario_nicho_generico/components/app/settings/privacy-section.tsx`; `rg -c -g '!.fabrica' "updateSettings\(\{ retentionDays" capausuario_nicho_generico/components/app/settings/privacy-section.tsx` → 1 o más;
  `rg -c -g '!.fabrica' "Guardando…" capausuario_nicho_generico/components/app/settings/privacy-section.tsx` → 1 o más
- **C30** · Dado el jurídico después del cambio · Cuando se busca la privacidad movida · Entonces «Privacidad en primer lugar» y «Retención de
  archivos» están en `components/app/privacidad.tsx` y ya no en `app/(app)/configuracion/page.tsx`, y el componente guarda con
  `api.updateSettings({ retentionDays` y muestra «Guardando…» en vuelo (grep: la prueba del jurídico es de flujo en `tests/`, no de pantallas)
  · **Verifica:** `rg -l -g '!.fabrica' "Privacidad en primer lugar|Retención de archivos" capausuario_nicho_juridico/app capausuario_nicho_juridico/components` → solo
  `capausuario_nicho_juridico/components/app/privacidad.tsx`; `rg -c -g '!.fabrica' "updateSettings\(\{ retentionDays" capausuario_nicho_juridico/components/app/privacidad.tsx` → 1 o más;
  `rg -c -g '!.fabrica' "Guardando…" capausuario_nicho_juridico/components/app/privacidad.tsx` → 1 o más
- **C31** · Dado los dos nichos · Cuando se buscan las rutas de configuración · Entonces las 12 páginas `app/(app)/configuracion/{perfil,empresa,equipo,seguridad,avisos,privacidad}/page.tsx`
  importan de `@capabase/estructura/configuracion`, y `pnpm --filter capausuario_nicho_generico typecheck` y
  `pnpm --filter capausuario_nicho_juridico typecheck` terminan con código 0
  · **Verifica:** `rg -l -g '!.fabrica' "@capabase/estructura/configuracion" "capausuario_nicho_generico/app/(app)/configuracion" "capausuario_nicho_juridico/app/(app)/configuracion" | wc -l` → `12`; los dos typecheck con salida 0
- **C32** · Dado el paquete después del cambio · Cuando se busca lo simulado, el rubro y los signos prohibidos · Entonces no hay coincidencias (ADR-045, RF-34, RN-06)
  · **Verifica:** `rg -i -g '!.fabrica' "lib/mock|setTimeout|escritura|notar|estudio|procurador|abogad|jur[ií]dic|¡|!\"|!<" capa_estructura_sass/src/componentes/configuracion capa_estructura_sass/src/contenedores/configuracion` → sin salida (código 1)
- **C33** · Dado `capabase_core/docs/CONTRATO-UI.md` después del cambio · Cuando se buscan los métodos nuevos en §3 · Entonces aparecen los 12
  · **Verifica:** `rg -o "account\b|changePassword|resendVerification|closeOtherSessions|closeSession|sessions\b|resendInvitation|cancelInvitation|saveBillingProfile|billingProfile|saveNotificationPreferences|notificationPreferences" capabase_core/docs/CONTRATO-UI.md | sort -u | wc -l` → `12`

## 6. Riesgos y supuestos
- **Riesgo de datos:** las pruebas no escriben nada (SDK y `fetch` simulados). En uso real, varias acciones son definitivas para la
  empresa: quitar a una persona (cierra sus sesiones), anular una invitación, cerrar sesiones, cambiar la contraseña (cierra las demás).
  Por eso quitar, anular y cerrar las demás van con diálogo de confirmación (C19, C20, C24). No hay orquestador en el proyecto.
- **Riesgo de seguridad:** el permiso lo decide el servidor (`requireRole`); la interfaz solo oculta. Ningún token ni dato real en pruebas.
- **Nivel esperado:** **alto** si cambian `capa_estructura_sass/package.json` o `pnpm-lock.yaml` (tabla de `scripts/fabrica/riesgo.mjs`);
  sin ellos, **medio** por pasar `frenos.limite_lineas_riesgo` líneas de código. `capabase_core/src/client.ts` y `client-types.ts` no
  están en `riesgo.reglas_proyecto`. La tanda entera sale **alto** por el bloque 1 (`next.config.ts`, `middleware.ts`). Subiría: tocar
  algo de `capabase_core/src/{engine,auth,api,cuentas}/**` (prohibido en §3 NO).
- **Choques con v0 resueltos a favor de la fuente del proyecto:** (1) v0 pide 10 caracteres para la contraseña nueva; RF-07 y el núcleo
  exigen 8 → 8. (2) v0 muestra los datos de facturación en solo lectura a un lector; RF-19 dice «Solo admins» y el núcleo responde 403 →
  sin la tarjeta. (3) v0 exige los seis campos de facturación para guardar; RF-19 los exige para contratar y el núcleo guarda vacíos →
  solo se valida el formato de lo escrito.
- **S1** · El bloque 1 (RF-34) deja el paquete con `src/ui/` (button, input, label, badge, dialog al menos), `cn`, la dependencia
  `@capabase/core` y `pnpm --filter @capabase/estructura test` con vitest, jsdom y Testing Library. Fuente: Spec RF-34 y recepción
  §Archivos probables («ui, componentes, contenedores»). Si eligió otros nombres de carpeta, el constructor lo anota y no renombra lo del bloque 1.
- **S2** · Las rutas de los nichos de §4 son de este bloque porque las páginas que usan nacen aquí; si el bloque 1 ya las creó, se
  modifican. Fuente: Spec RF-35 (rutas) y orden de bloques de `00-recepcion.md`.
- **S3** · El límite del contador sale de `api.account().limites.miembros` y lo usado es miembros + invitaciones pendientes. Fuente:
  RF-12 y `capabase_core/src/types.ts` (`Cuenta`). El bloque 5 (RF-39) usa el mismo `api.account()` que se agrega aquí.
- **S4** · Rótulo de cada evento en Avisos: el «Asunto» de RF-30, con `{producto}` = `branding.productName`, `{empresa}` = nombre de la
  empresa de la sesión, `{porcentaje}` = 80 o 100 según el evento (`cuota_80` / `cuota_100`), `{dias}` = 3 (RF-33 «3 días antes») e
  `{invitador}` = «Un administrador» (RF-08: solo admins invitan); sin descripción. Provisional hasta P1.
- **S5** · `correoVerificado` ausente = confirmado. Fuente: `capabase_core/src/types.ts` (comentario del campo en `User`).
- **S6** · La sección Plan del marco enlaza a `/configuracion/plan`; mientras el bloque 5 no la construya, esa ruta no existe.

## 7. Preguntas abiertas
- P1 · ¿Qué rótulo (y descripción, si la hay) muestra cada evento en Configuración › Avisos? La Spec fija solo el asunto del correo (RF-30)
  y v0 trae eventos inventados que no son los del catálogo · **Bloquea:** no (se construye con S4) · **Se resuelve con:** Spec RF-27/RF-30, `capabase_core/src/avisos/catalogo.ts`
- P2 · ¿Qué pasa con la página actual `/configuracion` de cada nicho (pestañas Perfil, Equipo y Preferencias)? ¿Redirige a
  `/configuracion/perfil`? ¿Y dónde quedan las preferencias de documentos (idioma, formato, nivel, aviso por correo), que RF-38 no nombra?
  · **Bloquea:** no (este bloque no la toca, salvo sacar la privacidad) · **Se resuelve con:** Spec RF-35/RF-38, diseño §13.2

## 8. Fuera de la Spec
- Exportar los datos, dar de baja la organización y la bitácora en pantalla (existen en el núcleo, `capabase_core/docs/PRIVACIDAD.md` §5–§7,
  pero ningún nicho los muestra hoy, así que no son «la privacidad actual»).
- Cambiar el correo de la persona desde Perfil (v0 lo deja de solo lectura; la Spec no lo pide).
