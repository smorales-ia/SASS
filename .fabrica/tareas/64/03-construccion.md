# Construcción · tarea 64 · bloque 2/7 «límites por IP e inactividad» · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/auth/intentos.ts | M | RF-47: conteos por IP sola en la misma colección `intentos`, con huella `sha256("IP\|<TIPO>\|<ip>")` (empieza con mayúsculas: ninguna huella de correo + IP, que empieza con un correo en minúsculas, puede calzar). `comprobarIp` / `falloIp` (30 fallos en 15 min, bloqueo 15 min desde el 30.º) y `pedidoPorIp("crear-cuenta" \| "recuperar", ip)` (5 y 10 por hora desde el primero; pasado el tope, 429 sin sumar). Los registros por hora llevan `ventana` y `borrarViejos` respeta la ventana de cada uno (sin `ventana`, 15 min: los de RF-05 quedan igual). La suma de fallos y la creación concurrente salen a dos ayudantes privados que usan RF-05 y RF-47 |
| capabase_core/src/api/handler.ts | M | RF-47: `new Intentos(app.store)` dentro de `createHandlers` (el de `Capabase` es privado y `capabase.ts` está en el NO de RF-47). `POST auth/login`: `comprobarIp` antes de todo y `falloIp` solo ante un 401 de `app.login` (S7, S2). `POST auth/register`: tras el 403 de registro cerrado, `pedidoPorIp("crear-cuenta")` antes de leer el cuerpo (S3). `POST auth/forgot`: `pedidoPorIp("recuperar")` antes de `recuperacion.pedir`. RF-52 no necesitó cambio aquí: el 401 con `code` sale del `catch` que ya serializa `{ error, code }` |
| capabase_core/docs/PRIVACIDAD.md | M | RF-47 · C15: los tres conteos por IP, su huella y su limpieza |
| capabase_core/src/types.ts | M | RF-52: `OrgSettings.inactividadMinutos?` y `RegistroSesion.cierre?: "inactividad"` |
| capabase_core/src/auth/sesiones.ts | M | RF-52: `PLAZOS_INACTIVIDAD`, `plazoInactividad(settings)` (sin valor válido, 480), texto y código del 401. `validar`: revocada con `cierre: "inactividad"` → 401 `sesion_inactiva`; revocada por otra causa → `null` (401 genérico, C19); vigente y con `ahora − ultimoUso ≥ plazo + 5 min` (S2) → la marca revocada con `cierre` y 401 `sesion_inactiva`. Soporte no entra (S4). `listar` no devuelve las que pasaron el plazo. El plazo llega por un 4.º parámetro del constructor (`plazoDe(oid)`, por omisión 0) |
| capabase_core/src/engine/capabase.ts | M | RF-52: `DEFAULT_SETTINGS.inactividadMinutos = 480`, etiqueta «cierre por inactividad», `updateSettings` valida el valor después del rol (400 «Plazo de inactividad no válido») y toma 480 como valor anterior si la empresa no tenía la clave; `Sesiones` recibe el plazo de la empresa; `session()` sigue devolviendo `null` ante una sesión inactiva (el 401 con código sale solo por `sessionWithId` hacia la API) |
| capabase_core/src/client.ts | M | RF-52: `capabase:unauthorized` con `detail: { code }`; en `/auth/*` se emite solo si `code === "sesion_inactiva"` |
| capabase_core/docs/CONTRATO-UI.md | M | RF-52: §2, línea «401» |
| capa_estructura_sass/src/comun/volver.ts | M | RF-52 · C11: `entradaPorInactividad(code, rutaActual)`, que reutiliza `destinoTrasEntrar` para validar la ruta |
| capa_estructura_sass/src/marco/index.ts | M | exporta `entradaPorInactividad` |
| capa_estructura_sass/src/rutas/entrar.tsx | M | RF-52 · C12: pasa `motivo` solo si es un texto |
| capa_estructura_sass/src/acceso/paginas.tsx | M | RF-52 · C13: `PaginaEntrar` con `motivo === "inactividad"` muestra «Tu sesión se cerró por inactividad.» en un `role="status"` sobre el formulario (tono `warning` del tema, como el aviso de enlace vencido) |
| capa_estructura_sass/src/componentes/configuracion/seccion-seguridad.tsx | M | RF-52 · C15 a C18: `TarjetaInactividad` por props (`TarjetaSeccion`, `Label` + `Select`, `BotonAccion` con «Guardando…», `MensajeError` en el pie, `w-full sm:w-auto`); `SeccionSeguridad` recibe `inactividad?` y apila las dos tarjetas; `plazoDeEmpresa(settings)` |
| capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.tsx | M | RF-52: carga además `api.me()` (rol y plazo) y guarda con `api.updateSettings({ inactividadMinutos })` |
| capausuario_nicho_juridico/components/session-provider.tsx | M | RF-52 · C14: ante un 401 `sesion_inactiva` (carga y evento) va a `entradaPorInactividad(code, pathname + search)` sin el aviso genérico; los demás 401 siguen a `/` con su aviso |

## Criterios → test que lo cubre
Comandos, desde la raíz: `(cd capabase_core && pnpm exec vitest run test/intentos-ip.test.ts test/inactividad.test.ts test/client-inactividad.test.ts)` → 25 pasados · `(cd capa_estructura_sass && pnpm exec vitest run src/comun/volver.test.ts src/acceso/rutas.test.tsx src/acceso/paginas.test.tsx src/contenedores/configuracion/pagina-seguridad.test.tsx)` → 33 pasados · `pnpm typecheck` → los 4 paquetes en 0.

- RF-47 · C1 a C13 y C16 → `capabase_core/test/intentos-ip.test.ts` › cada caso por su nombre (verdes)
- RF-47 · C14 → `pnpm --filter @capabase/core exec vitest run test/intentos.test.ts test/tareas.test.ts` en verde (49 junto con intentos-ip) y los 12 `grep -c -F` imprimen `1`
- RF-47 · C15 → los cuatro `grep -c -F` sobre `capabase_core/docs/PRIVACIDAD.md` imprimen `1`
- RF-52 · C1 a C9 y C19 → `capabase_core/test/inactividad.test.ts` (verdes)
- RF-52 · C10 → `capabase_core/test/client-inactividad.test.ts` (verde)
- RF-52 · C11 → `capa_estructura_sass/src/comun/volver.test.ts` › «C11 · entrada por inactividad»
- RF-52 · C12 → `capa_estructura_sass/src/acceso/rutas.test.tsx` › «C12 · entrar recibe el motivo»
- RF-52 · C13 → `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C13 · aviso de cierre por inactividad»
- RF-52 · C14 → `grep -c "entradaPorInactividad" capausuario_nicho_juridico/components/session-provider.tsx` imprime `3` y el typecheck del nicho termina en 0
- RF-52 · C15 a C18 → `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` (verdes, y RF-38 C23 a C25 siguen verdes)
- CE1 a CE3 → `node scripts/fabrica/alcance.mjs verificar 64`: «Criterios estándar: CUMPLE» · `base-vigente.mjs revisar` sale 0 (sin plantillas)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- **La suite completa del núcleo queda roja en 17 pruebas viejas fuera de §4** (`pnpm --filter @capabase/core test`: 17 fallidos, 834 pasados). No las toqué: no están en §4 de ninguna de las dos specs (CE1) y RF-47 §6 pide avisarlo «en vez de reescribirla». El paquete de pantallas (213) y los dos nichos siguen en verde. Son dos causas, las dos exigidas por los criterios de la spec:
  - **RF-52 (14 pruebas):** dejan una sesión sin uso más de 8 h 05 min con el reloj simulado (saltos de días) y la siguen usando. Con 480 por omisión (C1, y C5 «sin la clave») esa sesión se cierra, como pide la Spec; no hay diseño que deje en verde C5 y C6 de RF-52 y a la vez estas. Fallan: `sesiones.test.ts` › «C6 · la sesión vence a los 14 días» (`expected 401 to be 200`, línea 204); `bienvenida-secuencia.test.ts` › «C18 · al vencer la prueba la cuenta queda en solo lectura y avisa» (426); `cobro-morosidad.test.ts` › «C6 · día 10 sin pago suspende por impago y avisa» (272); `integracion-cobro-seguro.test.ts` › «C2 · cancelar y reanudar…» (369) y «C6 · el pago de la nueva reactiva…» (482); `integracion-cobro.test.ts` › «C2 · el pago llega por notificación…» (352), «C3 · cambio de plan, mora por tareas…» (372) y «C4 · cancelar, reanudar y el cierre al fin del período» (446); `invitaciones.test.ts` › «C12 · GET team lista miembros…» (287) y «C13 · reenviar manda un enlace nuevo…» (311); `limites.test.ts` › «C12 · una invitación vencida no cuenta para miembros» (246); `suscripcion.test.ts` › «C4 · días de prueba restantes» (162) y «C10 · miembros cuenta personas…» (254); `verificacion.test.ts` › «C6 · el enlace vence a las 24 horas» (198).
  - **RF-47 (3 pruebas):** crean 6 o más cuentas por `POST auth/register` en una misma app sin `x-real-ip` (todas cuentan como la IP `""`, S6): la 6.ª responde 429. La medición de RF-47 §6 («las que más altas hacen por la API en un mismo caso son 4») no las vio. Fallan: `cobro-morosidad.test.ts` › «C16 · cobros sincroniza activas, pendientes y pruebas con plan próximo» (`expected 429 to be 201`, línea 432); `cuenta-cuota.test.ts` › «C2 · bordes y textos de la franja de cuota» (137); `cobro-morosidad-cierre.test.ts` › «C18 · cobros sincroniza las suspendidas por impago» (438).
  - **Propuesta** (necesita sumar esos 10 archivos de prueba a §4 de una spec del bloque, o a INT-1; no lo decido yo): en las 14 de RF-52, que la empresa de la prueba guarde `inactividadMinutos: 0` al armarse (o que la prueba vuelva a entrar tras cada salto); en las 3 de RF-47, que cada alta mande su propia `x-real-ip` inventada (`203.0.113.<n>`). Ninguna cambia lo que mide la prueba. No cambié S6 (eximir la IP vacía) porque la spec lo fija como supuesto.
- `handler.ts` no necesitó la parte de RF-52 que listaba §4: el 401 con `code` sale de `sesiones.validar` y el `catch` de `handle` ya lo serializa tal cual.
- `capabase.ts` se tocó solo para RF-52 (su §4); para RF-47, que lo deja en su NO, el handler crea su propio `Intentos` sobre `app.store` (es sin estado: todo vive en el `Store`).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno de la etapa 2. Las 17 pruebas viejas de arriba no están mal: fijan un comportamiento que RF-47 y RF-52 cambian a propósito, y piden una línea en §4.
