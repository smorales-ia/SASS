# Construcción · tarea 27 · bloque 4/9 (RF-38 configuración) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/client.ts | M | 11 métodos nuevos en `api` con `request` del SDK (errores como `ApiError`): `changePassword`, `sessions`, `closeSession`, `closeOtherSessions` (junto a `updateProfile`); `resendInvitation`, `cancelInvitation` (junto a `sendResetLink`); `account`, `billingProfile`, `saveBillingProfile`, `notificationPreferences`, `saveNotificationPreferences(correo)` (envía `{ correo }`). `resendVerification` ya lo dejó el bloque 2: no se duplicó. Los ids van con `encodeURIComponent` |
| capabase_core/src/client-types.ts | M | `export type { PreferenciaAviso }` desde `./avisos/preferencias` |
| capabase_core/docs/CONTRATO-UI.md | M | §3: filas de `auth/verify/resend`, `auth/password`, sesiones, `account`, `account/billing-profile`, `notifications/preferences` e invitaciones (los 12 métodos, C37) |
| capa_estructura_sass/package.json | M | `exports["./configuracion"]` → `./src/contenedores/configuracion/index.ts` |
| capa_estructura_sass/src/comun/piezas.tsx | M | `MensajeError` acepta `className` opcional (solo se suma; lo existente no cambia) |
| capa_estructura_sass/src/comun/tarjeta-seccion.tsx | A | `TarjetaSeccion` (v0 `compartido.tsx`) |
| capa_estructura_sass/src/comun/confirmar-accion.tsx | A | `ConfirmarAccion` (v0): diálogo que no se cierra en vuelo, botón con gerundio, error dentro del diálogo; usa `useAccion`, `BotonAccion` y `MensajeError` de `src/comun/` |
| capa_estructura_sass/src/comun/estados-lista.tsx | A | `ListaCargando` (`role="status"`), `ListaError` (`role="alert"` + «Reintentar»/«Reintentando…»), `ListaVacia` (v0) y `useCarga` (una carga por montaje, `recargar` y `actualizar`; error con `mensajeDeError`) |
| capa_estructura_sass/src/lib/formato.ts | A | `formatoFecha` (ningún bloque anterior la dejó) |
| capa_estructura_sass/src/lib/rut.ts | A | v0 `lib/rut.ts`: `formatearRut`, `calcularDv`, `validarRut` |
| capa_estructura_sass/src/componentes/configuracion/configuracion-marco.tsx | A | `ConfiguracionMarco({ entradasExtra, children })` con `usePathname` (S7) y `AvisoSoloAdmin` (`role="note"`) |
| capa_estructura_sass/src/componentes/configuracion/seccion-perfil.tsx | A | v0, mínimo 8 (`MINIMO_PASSWORD` de `piezas`), `Campo`/`CampoPassword` de `src/comun/` |
| capa_estructura_sass/src/componentes/configuracion/seccion-empresa.tsx | A | v0; sin la tarjeta de facturación ni guardar para quien no es admin, con `AvisoSoloAdmin`; solo se valida el formato de lo escrito (RUT y correo; vacío se guarda) |
| capa_estructura_sass/src/componentes/configuracion/seccion-equipo.tsx | A | v0; `limite: number \| null` (sin límite no hay contador), `AvisoSoloAdmin` para quien no es admin, roles con `etiquetaRol` |
| capa_estructura_sass/src/componentes/configuracion/dialogo-invitar.tsx | A | v0; `correoValido` y `descripcionRol` de `src/comun/` |
| capa_estructura_sass/src/componentes/configuracion/seccion-seguridad.tsx | A | v0 |
| capa_estructura_sass/src/componentes/configuracion/seccion-avisos.tsx | A | v0 sin descripción bajo el rótulo (RF-38 · P1); «Guardando…» visible en vuelo |
| capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts | A | `rotuloAviso`: el asunto de RF-30 de cada evento con los valores de S4 |
| capa_estructura_sass/src/componentes/configuracion/seccion-privacidad.tsx | A | espacio con `AvisoSoloAdmin` y el contenido del nicho |
| capa_estructura_sass/src/componentes/configuracion/index.ts | A | exporta los componentes |
| capa_estructura_sass/src/contenedores/configuracion/pagina-{perfil,empresa,equipo,seguridad,avisos,privacidad}.tsx | A | contenedores con el SDK (ver Desvíos) |
| capa_estructura_sass/src/contenedores/configuracion/index.ts | A | `ConfiguracionMarco`, `AvisoSoloAdmin` y las 6 `Pagina*` |
| capa_estructura_sass/src/rutas/configuracion-{perfil,empresa,equipo,seguridad,avisos,privacidad}.tsx | M | `import { Pagina* } …; export default Pagina*;` (privacidad conserva el tipo `ConfiguracionPrivacidadProps`) |
| capausuario_nicho_generico/app/(app)/configuracion/layout.tsx | A | `ConfiguracionMarco` con «Documentos» → `/configuracion/documentos` |
| capausuario_nicho_generico/app/(app)/configuracion/page.tsx | M | solo `redirect("/configuracion/perfil")` |
| capausuario_nicho_generico/app/(app)/configuracion/documentos/page.tsx | A | dibuja `PreferencesTab` |
| capausuario_nicho_generico/app/(app)/configuracion/privacidad/page.tsx | M | `<ConfiguracionPrivacidad><PrivacySection /></ConfiguracionPrivacidad>` |
| capausuario_nicho_generico/components/app/settings/privacy-section.tsx | A | la tarjeta «Privacidad» movida, con su botón «Guardar»/«Guardando…» y `api.updateSettings({ retentionDays })` |
| capausuario_nicho_generico/components/app/settings/preferences-tab.tsx | M | sin la tarjeta «Privacidad»; guarda solo sus 4 campos (ya no reescribe `retentionDays`) |
| capausuario_nicho_generico/components/app/settings/profile-tab.tsx | D | lo reemplaza Perfil del paquete |
| capausuario_nicho_generico/components/app/settings/team-tab.tsx | D | lo reemplaza Equipo del paquete |
| capausuario_nicho_juridico/app/(app)/configuracion/layout.tsx | A | igual que el genérico |
| capausuario_nicho_juridico/app/(app)/configuracion/page.tsx | M | solo `redirect("/configuracion/perfil")` (salen Perfil, Equipo, diálogo, menú y Preferencias) |
| capausuario_nicho_juridico/app/(app)/configuracion/documentos/page.tsx | A | formato, nivel, avisos por correo y «Lector local» movidos, sin «Nombre del estudio»; guarda esos 3 campos |
| capausuario_nicho_juridico/app/(app)/configuracion/privacidad/page.tsx | M | `<ConfiguracionPrivacidad><Privacidad /></ConfiguracionPrivacidad>` |
| capausuario_nicho_juridico/components/app/privacidad.tsx | A | «Privacidad en primer lugar» y «Retención de archivos» movidas, con su botón «Guardar»/«Guardando…» y `api.updateSettings({ retentionDays })` |

`src/comun/use-accion.ts` y `roles.ts` (bloque 2) se reutilizan sin cambios.

## Criterios → test que lo cubre
- C1–C3 → `capabase_core/test/client-configuracion.test.ts` (verde: 3/3)
- C4–C5 → `configuracion-marco.test.tsx` (2/2) · C6–C10 → `pagina-perfil.test.tsx` (5/5) · C11–C14 → `pagina-empresa.test.tsx` (4/4) · C15–C22 → `pagina-equipo.test.tsx` (8/8) · C23–C25 → `pagina-seguridad.test.tsx` · C26–C27 → `pagina-avisos.test.tsx` · C28 → `pagina-privacidad.test.tsx` · C29 → `src/rutas/configuracion.test.tsx`
  - `pnpm exec vitest run` en `capa_estructura_sass` → Test Files 17 passed · Tests 102 passed
- C30 → `capausuario_nicho_generico/configuracion.test.ts` y `capausuario_nicho_juridico/configuracion.test.ts` (verdes; genérico 3 archivos/11 tests, jurídico 6/15, con `montaje.test.ts` del bloque 1)
- C31 → los 4 comandos de la spec: solo `preferences-tab.tsx` · `2` · solo `documentos/page.tsx` del jurídico · sin salida (exit 1)
- C32 → solo `privacy-section.tsx` · 1 · 1 · 1 · 1
- C33 → solo `components/app/privacidad.tsx` · 1 · 1 · 1 · 1
- C34 → `test -f` de `profile-tab.tsx` exit 1 y de `team-tab.tsx` exit 1 (cada uno en su llamada) · `rg -c …TabsTrigger…` sin salida (exit 1)
- C35 → `rg … | wc -l` → `12`; `pnpm typecheck` (los 4 proyectos) verde; `pnpm --filter capausuario_nicho_generico build` y `pnpm --filter capausuario_nicho_juridico build` terminan con código 0
- C36 → comando exacto: sin salida (exit 1)
- C37 → comando exacto: `12`

Más verificaciones: `pnpm --filter @capabase/core test` 50/694 verdes · `alcance.mjs verificar 27`: CE1–CE3 OK · `base-vigente.mjs revisar --spec` exit 0 (sin plantillas).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Módulos de `src/rutas/`:** primero quedaron como `export { PaginaX as default } from …`; `montaje.test.ts` del bloque 1 (C5) exige el texto `export default` en cada módulo, así que pasaron a `import { PaginaX } …; export default PaginaX;`. C29 (`toBe`) sigue igual.
- **Carga de cada pantalla:** `useCarga` (nuevo, en `src/comun/estados-lista.tsx`, junto a los estados de lista) en vez de repetir el patrón en seis contenedores. La §4 no lista un archivo propio para un hook, por eso no va en uno aparte.
- **Equipo:** la carga inicial pide en paralelo sesión, producto, equipo y cuenta; mientras carga hay un solo `role="status"` («Cargando miembros», C22). Si `api.account()` falla, no hay contador y se puede invitar (el núcleo responde 402 si el plan no deja). Tras invitar, quitar o anular se vuelve a pedir solo `api.team()`; si esa recarga falla, la lista muestra el error con «Reintentar». El cambio de rol se aplica en la lista sin volver a pedirla.
- **Seguridad:** carga producto y sesiones (no pide `api.me()`: no lo necesita). Tras cerrar una o las demás, vuelve a pedir `api.sessions()`.
- **Privacidad:** el contenido del nicho se ve desde el primer render; el aviso de solo administrador sale cuando `api.me()` responde con otro rol (mientras carga o si falla, no hay aviso: el permiso lo decide el núcleo).
- **Marco:** sin el nombre del producto sobre «Configuración» (la v0 lo mostraba): el marco lo pone el `layout` del nicho, que es de servidor y no tiene la sesión. El contenido va en un `div`, no en `main` (los dos nichos ya tienen su `main`). Las entradas extra usan el ícono `SlidersHorizontal`.
- **Badges:** el `Badge` del paquete no tiene variantes `success`/`warning`; «Confirmado», «Sin confirmar» y «Esta sesión» usan clases con las variables de tema (`bg-success/10 text-success`, `bg-warning/10 text-warning`).
- **Tablas de Equipo:** sin `<caption>` «Invitaciones pendientes»/«Miembros de la empresa» (la v0 los tenía en `sr-only`): con ese texto repetido, `getByText("Invitaciones pendientes")` de C15 encontraría dos. Cada tabla lleva su `aria-label`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- En el jurídico el `main` del layout ya tiene relleno y el marco suma el suyo (de la v0): queda más margen que en el genérico. Ajustarlo pide tocar el marco del nicho (RF-35, Alcance NO) o darle al marco una prop de relleno.
- En el jurídico las pantallas del paquete no llaman a `useTrail`: las migas del encabezado quedan con las de la página anterior (igual que ya pasaba con las rutas montadas en el bloque 1). Solo `documentos/page.tsx` las declara.
- Tras guardar el nombre en Perfil o en Empresa, la barra del nicho lo muestra al recargar (S9).
