# Construcción · tarea 64 · bloque 3/7 «ingreso con Google y segundo factor» · vuelta 2
Estado: LISTA

## Archivos
En esta vuelta solo se atienden los 7 pendientes de `06-aprobacion.json` (vuelta 1). Todas las rutas ya estaban en el
cambio de la vuelta 1 y en §4 de RF-50 o de RF-51. No se agregaron archivos nuevos y no se tocó ningún test.

| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/api/handler.ts | M | `vueltaDeGoogle`: `app.entrarConGoogle` dentro de un try/catch; en el catch, `console.error` con el texto fijo más `e.status` (si es `HttpError`) o «error inesperado», y `volverALaApp("/entrar?error=google")`, que ya borra la cookie del inicio. Constante `REGISTRO_CERRADO` junto a `ALGO_NO_SALIO`, usada en `auth/google/cuenta` y en `auth/register` |
| capabase_core/src/plataforma/totp.ts | M | `CODIGO_NO_VALIDO` vive aquí (fuente única del texto del código errado: lo importan operadores y personas) |
| capabase_core/src/auth/segundo-factor.ts | M | importa `CODIGO_NO_VALIDO` de `../plataforma/totp` (ya no lo declara). Nadie lo importaba desde aquí |
| capabase_core/src/plataforma/operadores.ts | M | `M_CODIGO = CODIGO_NO_VALIDO` (el texto no cambia: RF-14 igual) |
| capabase_core/src/cuentas/invitaciones.ts | M | `private crearInvitado(org, usada, nombre, extra, origen)`: arma el `User` (correo verificado, rol y empresa de la invitación), lo inserta y abre la sesión. Lo usan `aceptar` (`{ passwordHash }`) y `aceptarConGoogle` (`{ passwordHash: "", googleSub }`), con el mismo comportamiento |
| capa_estructura_sass/src/acceso/form-segundo-factor.tsx | M | `BotonVolverAlCorreo` (interno) con el literal «Volver al correo y contraseña», compartido por `PasoCodigo` y por `InscribirFactor`, que suma la prop opcional `onVolver` (se ve bajo sus botones, deshabilitado mientras confirma). Lista de códigos en una sola columna y cada `<li>` con `whitespace-nowrap`. Blancos de toque de 44 px bajo `sm`: `min-h-11 sm:min-h-0` en los dos botones enlace y `[&>button]:min-h-11 sm:[&>button]:min-h-0` en el contenedor de cada `BotonCopiar` |
| capa_estructura_sass/src/acceso/paginas.tsx | M | `PaginaEntrar`, rama de inscripción: `onVolver={() => setPaso(null)}` a `InscribirFactor`. `PaginaGoogle` pasa `hrefEntrar` |
| capa_estructura_sass/src/acceso/form-empresa-google.tsx | M | prop `hrefEntrar` y, bajo el `</form>`, un párrafo con `EnlaceTexto` y el literal existente «Volver a entrar» (form-olvide.tsx) |

## Criterios → test que lo cubre
Sin cambios respecto de la vuelta 1 (ver `bloques/` y el historial de commits). Medido en esta vuelta, desde la raíz:
- `(cd capabase_core && TZ=UTC pnpm exec vitest run test/google.test.ts test/segundo-factor.test.ts test/aislamiento.test.ts test/integracion-cobro.test.ts test/integracion-cuentas.test.ts test/avisos-catalogo.test.ts test/avisos-textos.test.ts test/avisos-preferencias.test.ts test/client-acceso.test.ts test/invitaciones.test.ts)` → 10 archivos, 152 pasados.
- `(cd capa_estructura_sass && pnpm exec vitest run src/acceso src/contenedores/configuracion src/componentes)` → 12 archivos, 100 pasados.
- Suites completas: `capabase_core` 72 archivos / 895 pasados; `capa_estructura_sass` 40 / 228; `capausuario_nicho_juridico` 8 / 18.
- `pnpm typecheck` → los 4 paquetes en 0 · `pnpm lint` en 0 · `pnpm brain:check` → «ERRORES (0)» ·
  `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/64/01-spec.md` → «SIN PLANTILLAS», sale 0.

- RF-50 · C1 a C18 y C25 → `capabase_core/test/google.test.ts` (verdes)
- RF-50 · C19 a C24 → `capa_estructura_sass/src/acceso/google.test.tsx` › C19 … C24 (verdes; C23 y C24 con el enlace nuevo)
- RF-50 · C26 → `test/aislamiento.test.ts` › «C1 · RUTAS contiene las rutas de hoy…»
- RF-50 · C27 y RF-51 · C24 → `test/integracion-cobro.test.ts` › «C8 · RUTAS final…» y `test/integracion-cuentas.test.ts` › «C10 · RUTAS trae…»
- RF-51 · C1 a C15 y C17 a C22 → `capabase_core/test/segundo-factor.test.ts`
- RF-51 · C16 → `test/avisos-textos.test.ts` › «C16 · textos del segundo factor»
- RF-51 · C23 → `test/aislamiento.test.ts` › «C23 · rutas del segundo factor en la matriz»
- RF-51 · C25 → `test/client-acceso.test.ts` › «C25 · SDK del segundo factor»
- RF-51 · C26 a C28 → `capa_estructura_sass/src/acceso/paginas.test.tsx` › C26, C27, C28 (verdes con la salida nueva en la inscripción)
- RF-51 · C29 a C33 → `src/contenedores/configuracion/pagina-seguridad.test.tsx` (verdes; Seguridad no pasa `onVolver`, sin cambio visible)
- RF-51 · C34 → `src/contenedores/configuracion/pagina-equipo.test.tsx` › C34

## Pendientes del aprobador (vuelta 2)
1. **[rev-codigo] handler.ts · `vueltaDeGoogle` sin try/catch** → la llamada a `app.entrarConGoogle` quedó dentro de un
   try (handler.ts:287-294). El log lleva el texto fijo y solo el status (sin correo, token ni cuerpo); la respuesta es la
   303 a `/entrar?error=google`, que borra la cookie del inicio. `google.test.ts` en verde.
2. **[rev-ux] salir de la inscripción al entrar** → `InscribirFactor` recibe `onVolver` y `PaginaEntrar` le pasa
   `() => setPaso(null)` (paginas.tsx:112). El botón es el mismo de `PasoCodigo` (`BotonVolverAlCorreo`, con el literal
   «Volver al correo y contraseña», form-segundo-factor.tsx:113-118), así el texto vive en un solo lugar; por eso el
   `grep` del literal lo muestra en form-segundo-factor.tsx y paginas.tsx muestra los dos `onVolver` (paginas.tsx:112 y :126).
   Va dentro del formulario, bajo sus botones y separado por una línea, como en el paso del código; es `type="button"` y
   queda deshabilitado mientras confirma. `src/acceso` en verde.
3. **[rev-ux] salida en el alta con Google** → `FormEmpresaGoogle` recibe `hrefEntrar` (lo pasa `PaginaGoogle` con
   `HREF_ENTRAR`) y muestra `EnlaceTexto` «Volver a entrar» bajo el formulario (form-empresa-google.tsx:57). C23/C24 en verde.
4. **[rev-ui] lista de códigos** → `<ol>` sin `min-[360px]:grid-cols-2` y cada `<li>` con `whitespace-nowrap`. El único
   `break-all` que queda es el de la clave TOTP en `<code>` (form-segundo-factor.tsx:172), que no es la lista de códigos:
   la clave en grupos sí puede partirse en su recuadro.
5. **[rev-ui] blancos de toque de 44 px** → `grep -c min-h-11 form-segundo-factor.tsx` = 4: el botón «Usar un código de
   respaldo», `BotonVolverAlCorreo` y los contenedores de los dos `BotonCopiar` (el de la clave, un `div shrink-0` nuevo;
   el de los códigos, el `div` que ya lo envolvía). `plataforma/comunes.tsx` sin tocar.
6. **[rev-codigo] una sola fuente de los textos** → `CODIGO_NO_VALIDO` se movió a `plataforma/totp.ts` (los dos módulos ya
   importaban de ahí); `grep -rn "El código no es válido. Revisa tu app" capabase_core/src` da 1 línea (totp.ts:9).
   `REGISTRO_CERRADO` en handler.ts; `grep -c "El registro está cerrado" capabase_core/src/api/handler.ts` da 1.
   Suite del núcleo en verde, RF-14 de operadores igual.
7. **[rev-codigo] `crearInvitado`** → extraído y usado desde `aceptar` y `aceptarConGoogle`; `this.users.insert` pasa de
   2 a 1 en invitaciones.ts. `invitaciones.test.ts`, `integracion-cuentas.test.ts` y `google.test.ts` en verde.

## Desvíos
- Pendiente 2: el botón no se dibuja en paginas.tsx sino dentro de `InscribirFactor` mediante la prop `onVolver`, para
  reutilizar el botón de `PasoCodigo` y poder deshabilitarlo mientras confirma (el estado en vuelo vive en `InscribirFactor`).
  El efecto en pantalla es el que pide el pendiente: bajo la inscripción, el mismo botón enlace.
- Pendiente 6: se eligió la segunda opción del pendiente (la constante en `plataforma/totp.ts`), para que `plataforma/` no
  importe de `auth/segundo-factor`.
- Siguen los desvíos de la vuelta 1 (`capabase_core/test/solo-lectura.test.ts` fuera de §4, ya descartado como baja por el
  aprobador, que pide sumarlo a §4 de RF-51 antes de la auditoría).

## Riesgos para el resto de la tanda (sin cambio desde la vuelta 1)
- Hasta INT-1, la vuelta de Google de quien tiene el factor activo o exigido abre la sesión sin el código
  (RF-50 §3 NO y §6). Si INT-1 queda parcial, el PR no debe llegar a `dev`.
- `POST auth/google/cuenta` no cuenta en el límite por IP de crear cuenta (INT-1 · C6).
- Fuera de alcance (FA-128), ya en los descartes: `componentes/configuracion/etiquetas-avisos.ts` (rótulos de los 3 avisos
  nuevos), `GOOGLE_CLIENT_SECRET` en `herramientas[]` de la config y `configGoogle` frente a `enlaceApp`.
- Ningún test cubre todavía el nuevo catch de `vueltaDeGoogle` (fallo del almacén o 409 en `entrarConGoogle` → 303 a
  `/entrar?error=google`). Lo verifiqué leyendo el código; si el aprobador lo quiere probado, es un caso para el probador
  en `google.test.ts` (candado) o un archivo propio en la vuelta siguiente.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
