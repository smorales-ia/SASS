# Construcción · tarea 90 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/cobro/baja.ts | A | `cancelarCobroEnBaja(proveedor, sus)` y los dos textos (`BAJA_PASARELA_CAIDA`, `BAJA_NECESITA_REVISION`). Decide qué se cancela (pagada salvo `canceladaEnPasarela`, sin `proveedor` o `manual`; intentos sin `anulado` ni `pagado` que no son la pagada), el 409 antes de cualquier llamada (pagada o intento de otra pasarela; S1 · S2), `anular` o, sin él, `cancelar(sus)` solo para la pagada, y el 502 con el detalle solo en `console.error`. No escribe en `suscripciones` (S3). Forma tomada de `anularAnteriores` de `cobro/contratar.ts` |
| capabase_core/src/engine/capabase.ts | M | Import de `cancelarCobroEnBaja`; en `deleteOrg`, la llamada va después del rol y del nombre y antes de leer los trabajos y de `this.cancelled.add`, con `this.cobro.proveedor` y `this.suscripciones.deEmpresa(org.id)`. JSDoc de `deleteOrg` al día |
| capabase_core/docs/PRIVACIDAD.md | M | §7: dónde se hace en la app («Tus datos»), 403 y 400 sin llamar a la pasarela, paso 1 nuevo (cancelación en la pasarela con el 502 y el 409 literales), pasos renumerados 2–6 y el párrafo de los archivos de OneDrive o Google Drive que no se borran |
| capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx | A | `SeccionTusDatos` por props (`nombreCuenta`, `urlExportar`, `onDarDeBaja`) sobre `TarjetaSeccion`: enlace «Descargar datos» (`Button asChild` + `<a href>`) y el diálogo de baja con `AlertDialog`, `Campo`, `MensajeError`, `BotonAccion` y `useAccion` con `mantenerTrasExito`. El nombre a la vista con `break-all`. Textos literales del issue |
| capa_estructura_sass/src/componentes/configuracion/index.ts | M | Exporta `SeccionTusDatos` y su tipo |
| capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.tsx | M | Monta `SeccionTusDatos` debajo de `children` solo con `role === "admin"` y sin `soporte`; `api.exportOrgUrl()`, `api.deleteOrg` y después `globalThis.location.assign("/")` (S6) |

Las dos pruebas viejas (`pagina-privacidad.test.tsx`, `permisos.test.tsx`) ya traían el `vi.mock` ampliado del probador: no las toqué.

## Criterios → test que lo cubre
- C1 → `capabase_core/test/baja-cobro.test.ts` › «C1 · la baja anula la suscripción pagada antes del primer borrado» (verde)
- C2 → idem › «C2 · la baja anula cada intento sin pagar» (verde)
- C3 → idem › «C3 · si la pasarela falla no se borra nada y el reintento termina» (verde)
- C4 → idem › «C4 · sin nada que cancelar no se llama a la pasarela» (verde)
- C5 → idem › «C5 · con cancelación pendiente o cuenta suspendida también se anula» (verde)
- C6 → idem › «C6 · sin anular, Lemon Squeezy cancela la suscripción pagada» (verde)
- C7 → idem › «C7 · una suscripción de una pasarela que no está configurada responde 409» (verde)
- C8 → idem › «C8 · nombre equivocado o rol sin permiso no llaman a la pasarela» (verde)
- C9 → el comando de la spec (`pnpm --filter @capabase/core exec vitest run test/baja-cobro.test.ts … test/integracion-cierre5.test.ts`): 9 archivos, 156 pruebas, código 0. Además corrí los otros 20 archivos de `capabase_core/test/` que llaman a la baja (`solo-lectura`, `aislamiento`, `suscripcion`, `carpeta-*`, …): 325 pruebas en verde
- C10 → `pagina-privacidad-tus-datos.test.tsx` › «C10 · solo el admin ve Tus datos, debajo del contenido del nicho» (verde)
- C11 → idem › «C11 · Descargar datos apunta a la exportación» (verde)
- C12 → idem › «C12 · el diálogo explica la baja y pide el nombre exacto» (verde)
- C13 → idem › «C13 · la baja en vuelo no se repite ni se cierra y al terminar va a la portada» (verde)
- C14 → idem › «C14 · con error se ve el mensaje del servidor, nada se pierde y se puede reintentar» (verde)
- C15 → idem › «C15 · un nombre largo no desborda el diálogo» (verde) y los dos `grep` de la spec sobre `seccion-tus-datos.tsx`: salida vacía (código 1 los dos)
- C16 → `pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion src/integracion/permisos.test.tsx src/rutas/configuracion.test.tsx`: 11 archivos, 81 pruebas, código 0
- C17 → `grep -n` de la spec sobre `PRIVACIDAD.md`: 171 (502), 176 (409), 178 («Cancela los trabajos en curso»), 186 (OneDrive); `## 7.` en 156 y `## 8.` en 199: el 502 y el OneDrive están en §7 y el 502 va antes de 178

Otros: `pnpm typecheck` limpio en los 4 paquetes; `node scripts/fabrica/base-vigente.mjs revisar --spec …` → «SIN PLANTILLAS», código 0; `node scripts/fabrica/alcance.mjs verificar 90` → CE1, CE2 y CE3 OK.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno de alcance. Dos decisiones de construcción dentro de la spec:
  - La suscripción se lee con `this.suscripciones.deEmpresa(org.id)`, como `contratar`. Si una empresa no tuviera suscripción, `deEmpresa` le crea la de prueba antes de borrar (y se borra en el mismo `deleteOrg`); toda empresa la tiene desde el alta, y el lector sin escritura (`buscar`) es privado en `plataforma/suscripciones.ts`, que la spec deja fuera.
  - El diálogo es propio (`AlertDialog` + `Campo`) y no `ConfirmarAccion`: este no tiene campo ni `mantenerTrasExito`, y la spec prohíbe cambiarlo. El título es «Dar de baja la cuenta» y el botón de cerrar «Cancelar» (S5). El nombre a la vista va como ayuda del campo (`aria-describedby`), sin rótulo inventado.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para el aprobador (FA-128)
- `capabase_core/docs/PRIVACIDAD.md` §7, paso 3 dice desde antes «Borra las personas, sus sesiones … y la organización» y el paso 4 no nombra la conexión de la carpeta: ahora el párrafo nuevo de OneDrive dice que se borra solo la conexión con su credencial (`capabase.ts`, comentario de `carpetas.borrarDeEmpresa`). No reescribí la lista vieja más allá de renumerarla.
- El riesgo de Lemon Squeezy con un segundo `DELETE` sobre una suscripción ya cancelada (spec §6) sigue abierto: si la pasarela respondiera error, la baja de esa cuenta daría 502 hasta que alguien la revise.
