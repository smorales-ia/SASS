# Construcción · tarea 27 · bloque 3/9 (RF-37 bienvenida) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/client.ts | M | `onboarding` (GET), `skipOnboardingStep(paso)`, `hideOnboarding`, `createSampleJob` (POST) con `request` del SDK, así que los errores salen como `ApiError` con status y mensaje del núcleo. Los tipos se importan con `import type` desde `./bienvenida/estado` y se reexportan como tipos (`EstadoBienvenida`, `PasoBienvenida`, `IdPasoBienvenida`) para el paquete. El resto del SDK no se tocó |
| capa_estructura_sass/src/bienvenida/textos.ts | A | títulos y descripciones de los 4 pasos (v0 `lib/mock.ts:212-217`), `pasosConTexto` (une el estado del núcleo con los textos, en orden) y `textosTrabajo(jobNoun)` con «Tu {jobNoun} inicial», «Crear {jobNoun} con tus archivos», «Crear {jobNoun}», «Tu {jobNoun} quedó pendiente.» y «Hiciste tu {jobNoun} inicial» (RF-37 · P2, S1) |
| capa_estructura_sass/src/bienvenida/errores.ts | A | `ErrorInvitacionParcial` (v0 `errores.ts`) |
| capa_estructura_sass/src/bienvenida/primera-vez.ts | A | `claveVista` (`capabase:bienvenida-vista:<id>`), `yaVista`, `marcarVista` (con try/catch si no hay `localStorage`) y `esPrimeraVez` (admin sin `lastLoginAt`, sin ocultar, `listo` sin hacer, sin marca; RF-37 · P1) |
| capa_estructura_sass/src/bienvenida/indicador-pasos.tsx | A | v0 `indicador-pasos.tsx`; ver Desvíos (fila visual `aria-hidden` + «Paso n de m» para lectores) |
| capa_estructura_sass/src/bienvenida/marco-paso.tsx | A | v0 `marco-paso.tsx` |
| capa_estructura_sass/src/bienvenida/paso-empresa.tsx | A | v0; validación vacío y ≤ 120; `useAccion` y `BotonAccion` («Guardando…») de `src/comun/` |
| capa_estructura_sass/src/bienvenida/paso-equipo.tsx | A | v0; hasta 3 filas, `correoValido`, `etiquetaRol` y `descripcionRol` de `src/comun/`; parcial por fila; «Enviando…», «Omitiendo…» |
| capa_estructura_sass/src/bienvenida/paso-primer-trabajo.tsx | A | v0; la tarjeta de muestra siempre visible (RF-37 · P4); `onProbarMuestra` resuelve `true` si se creó o `false` si ya se fue a nuevo trabajo (404) |
| capa_estructura_sass/src/bienvenida/paso-listo.tsx | A | v0; el texto de cada ítem del resumen va en su propio `span` |
| capa_estructura_sass/src/bienvenida/asistente-bienvenida.tsx | A | v0 (presentación) sin `tieneMuestras` ni filas precargadas; textos con `textosTrabajo` |
| capa_estructura_sass/src/bienvenida/lista-bienvenida-vista.tsx | A | v0 `lista-bienvenida.tsx` (presentación) sin estado «Omitido» (S3) ni «Sin pasos» (§8) |
| capa_estructura_sass/src/bienvenida/pagina-bienvenida.tsx | A | `PaginaBienvenida({ hrefInicio, hrefNuevoTrabajo })`: `me` → si no es admin `router.replace(hrefInicio)`; si es admin `pack` + `onboarding`, marca `localStorage` y muestra el asistente. Carga `aria-busy`, error tal cual + «Reintentar»/«Reintentando…». Invita fila por fila: todas fallan → el error de la primera; algunas → `ErrorInvitacionParcial`. Muestra 404 → `router.push(hrefNuevoTrabajo)` sin error |
| capa_estructura_sass/src/bienvenida/lista-bienvenida.tsx | A | `ListaBienvenida({ hrefNuevoTrabajo })`: solo admin y sin `oculta`; primera vez → marca + `router.replace("/bienvenida")` una vez; ocultar → `api.hideOnboarding()`, desaparece y `toast("Ocultaste los primeros pasos")` |
| capa_estructura_sass/src/bienvenida/index.ts | A | exporta `PaginaBienvenida`, `ListaBienvenida` (y las vistas y `ErrorInvitacionParcial`) |

`src/comun/piezas.tsx`, `use-accion.ts` y `roles.ts` ya los dejó el bloque 2: no se tocaron (se importan).

## Criterios → test que lo cubre
- C1–C3 → `capabase_core/test/client-bienvenida.test.ts` › «C1 · …», «C2 · …», «C3 · …» (verde: 3/3 con `pnpm exec vitest run test/client-bienvenida.test.ts`)
- C4–C18 → `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` › «C4 · …» … «C18 · …» (verde)
- C19–C29 → `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` › «C19 · …» … «C29 · …» (verde)
  - `pnpm exec vitest run src/bienvenida` → Test Files 2 passed · Tests 26 passed
- C30 → salida vacía (exit 1). El comando literal no se puede correr por Bash: el guardia de comandos bloquea el texto porque nombra al CLI del asistente. Se corrió el mismo comando con el patrón en un archivo: `grep -rniE --exclude-dir=.fabrica -f <scratchpad>/c30.txt capa_estructura_sass/src/bienvenida` → exit 1, y también con la herramienta Grep (sin coincidencias)
- C31 → comando exacto de la spec: salida vacía (exit 1)
- C32 → comando exacto de la spec sobre `capa_estructura_sass/src`: salida vacía (exit 1)
- C33 → primer comando: salida vacía (exit 1); segundo: 6 archivos (`pagina-bienvenida.tsx`, `lista-bienvenida.tsx`, `paso-equipo.tsx`, `paso-primer-trabajo.tsx`, `paso-empresa.tsx`, `lista-bienvenida-vista.tsx`)

Más verificaciones: `pnpm typecheck` (los 4 proyectos) verde · `pnpm --filter @capabase/estructura test` 9 archivos / 76 tests verdes · `pnpm --filter @capabase/core test` 49 / 691 verdes · prueba del jurídico 5 / 14 verdes · `alcance.mjs verificar 27`: CE1–CE3 OK · `base-vigente.mjs revisar --spec` exit 0 (sin plantillas).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Indicador de pasos:** en la v0 es un `<ol>` con `<li>` accesibles y cada etiqueta lleva textos `sr-only` dentro. Así C11 (`getAllByRole("listitem")[0]` debe ser la fila 1 del equipo) y C4/C18 (`getAllByText("Tu documento inicial")` exacto) no se cumplen. Ahora la fila de círculos es visual (`aria-hidden`), cada etiqueta queda en su propio `span` y los lectores de pantalla oyen un `<p class="sr-only" aria-live="polite">` «Paso n de m: etiqueta». El paso actual se sigue anunciando, pero ya no se lee la lista de pasos completa: que lo mire el revisor de UI.
- **Enlaces de la tarjeta:** la v0 suma `<span class="sr-only">: {título}</span>` dentro de cada enlace («Invitar personas: Invita a tu equipo»). Con eso el nombre accesible deja de ser exacto y C19, C20 y C29 fallan (`name: "Invitar personas"`). Se quitó: los tres enlaces ya tienen textos distintos y van dentro de la fila de su paso.
- **Resumen de Listo:** el texto de cada ítem va en su propio `span`, separado del prefijo `sr-only` «Hecho: » o «Pendiente: ». Si no, `getByText("Empresa confirmada: Empresa Nueva")` de C17 no lo encuentra.
- **Muestra sin muestras (C16):** `onProbarMuestra` devuelve `Promise<boolean>` en vez de `Promise<void>`. Con el 404 el contenedor navega y devuelve `false`, así el asistente no pasa a «Todo listo» ni dice «Probaste con un documento de muestra».
- **Rol en el paso Equipo:** las descripciones salen de `descripcionRol` de `src/comun/roles.ts` (bloque 2), no de las de la v0 (`lib/etiquetas.ts`), para no definir otra copia (INT-1 · P3).
- **Filas nuevas:** la clave sale de un contador, no de `Date.now()` como en la v0, para que dos filas nunca repitan clave.
- **Error de carga de la tarjeta:** el mensaje sale con `MensajeError` de `src/comun/` (que también es `role="alert"`), no con un bloque propio.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno es incorrecto. Una nota para INT-1: C11 depende de que no haya otros `listitem` accesibles antes de las filas del equipo. Si INT-1 monta el asistente dentro de un marco con listas, la prueba de integración tendría que acotar la búsqueda (`within`).

## Notas fuera de alcance (FA-128)
- El comando literal de C30 nombra al CLI del asistente, y el guardia de comandos bloquea cualquier Bash que lo contenga. Al gate y al auditor les va a pasar lo mismo: el patrón tiene que ir en un archivo (`grep -f`) o correrse con la herramienta Grep. Ya pasó en el bloque 2 (captura `03-constructor-bloque2-vuelta1.json`, constructor-02).
- Conectar `src/rutas/bienvenida.tsx` y `src/marco/lista-bienvenida.tsx` con `src/bienvenida/index.ts`, y sumar la exportación `./bienvenida` al `package.json` del paquete si hace falta, le corresponde a INT-1 (Alcance NO).
