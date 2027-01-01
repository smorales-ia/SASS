# Pruebas en rojo · tarea 90

## Cn → test

Núcleo: `capabase_core/test/baja-cobro.test.ts`. Pantalla:
`capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad-tus-datos.test.tsx`.

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | baja-cobro | C1 · la baja anula la suscripción pagada antes del primer borrado | `expected [] to deeply equal [ [ 'pre_pagada_1' ] ]` |
| C2 | baja-cobro | C2 · la baja anula cada intento sin pagar | `expected [] to deeply equal [ 'pre_int_a', 'pre_int_b', …(1) ]` |
| C3 | baja-cobro | C3 · si la pasarela falla no se borra nada y el reintento termina | `expected 200 to be 502` |
| C4 | baja-cobro | C4 · sin nada que cancelar no se llama a la pasarela | gemelo de presencia: `expected [] to deeply equal [ [ 'pre_pagada_1' ] ]` |
| C5 | baja-cobro | C5 · con cancelación pendiente o cuenta suspendida también se anula | `(a) …: expected [] to deeply equal [ [ 'pre_pagada_1' ] ]` |
| C6 | baja-cobro | C6 · sin anular, Lemon Squeezy cancela la suscripción pagada | `expected [] to have a length of 1 but got +0` |
| C7 | baja-cobro | C7 · una suscripción de una pasarela que no está configurada responde 409 | `(a) …: expected 200 to be 409` |
| C8 | baja-cobro | C8 · nombre equivocado o rol sin permiso no llaman a la pasarela | gemelo de presencia: `expected [] to deeply equal [ [ 'pre_pagada_1' ] ]` |
| C10 | tus-datos | C10 · solo el admin ve Tus datos, debajo del contenido del nicho | `Unable to find an element with the text: Tus datos` |
| C11 | tus-datos | C11 · Descargar datos apunta a la exportación | `Unable to find … role "link" and name "Descargar datos"` |
| C12 | tus-datos | C12 · el diálogo explica la baja y pide el nombre exacto | `Unable to find role="button" and name "Dar de baja"` |
| C13 | tus-datos | C13 · la baja en vuelo no se repite ni se cierra y al terminar va a la portada | ídem (no existe el botón que abre el diálogo) |
| C14 | tus-datos | C14 · con error se ve el mensaje del servidor, nada se pierde y se puede reintentar | ídem |
| C15 | tus-datos | C15 · un nombre largo no desborda el diálogo | ídem |

C4 y C8 son guardas: sus aserciones de ausencia ya se cumplen hoy (el núcleo no llama a la pasarela). Fallan solo por
el gemelo de presencia (FA-97).

## Corrido

- `pnpm --filter @capabase/core exec vitest run test/baja-cobro.test.ts` → 8 fallidos / 0 pasados.
- `pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion src/integracion/permisos.test.tsx src/rutas/configuracion.test.tsx`
  → 6 fallidos (todos de tus-datos) / 75 pasados. Las pruebas viejas siguen en verde con los dos `vi.mock` ampliados.
- `pnpm typecheck` → limpio en los 4 paquetes. Antes hubo que correr `pnpm install --frozen-lockfile`
  (faltaba `@sentry/nextjs` en el jurídico).

## Cn sin test

- **C9**: es el comando de la spec (§5) y su código de salida.
- **C15** (parte de los comandos): los dos `grep` sobre `seccion-tus-datos.tsx`, con salida vacía. La clase de corte de
  línea sí tiene test. La vista a 375 px la miran el revisor de UI y las capturas (jsdom no mide anchos).
- **C16**: comando de la spec y código de salida 0.
- **C17**: documento; se verifica con el `grep -n` de la spec y los números de línea.

## Candado

- `capabase_core/test/baja-cobro.test.ts` (nuevo)
- `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad-tus-datos.test.tsx` (nuevo)
- `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.test.tsx` (solo suma `exportOrgUrl` y `deleteOrg` al mock, RO-99)
- `capa_estructura_sass/src/integracion/permisos.test.tsx` (solo suma `exportOrgUrl` y `deleteOrg` al mock, RO-99)
