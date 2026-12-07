# Pruebas en rojo · tarea 27 · bloque 5/9 · RF-39 Plan y facturación

## Tabla Cn → test → falla con
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/client-plan.test.ts` | C1 · lecturas del plan | `TypeError: api.plans is not a function` |
| C2 | idem | C2 · mutaciones del plan | `TypeError: api.subscribe is not a function` |
| C3 | idem | C3 · factura de un cobro | `TypeError: api.paymentInvoice is not a function` |
| C4–C28 | `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` | C4 · cuenta activa … C28 · módulo de ruta de Plan | `Error: NEXT_NOT_FOUND` (`src/rutas/configuracion-plan.tsx` aún llama a `notFound()`) |

Los 25 casos de pantalla fallan por el comportamiento que falta (la ruta responde 404 en vez de dibujar Plan); no hay import roto ni mock mal armado.

## Comandos y resumen
- `cd capabase_core && pnpm exec vitest run test/client-plan.test.ts` → 0 pasados / 3 fallidos.
- `cd capa_estructura_sass && pnpm exec vitest run src/contenedores/configuracion-plan.test.tsx` → 0 pasados / 25 fallidos.
- `pnpm typecheck` (raíz) y `pnpm exec tsc --noEmit` (paquete): en mis archivos solo `TS2339` por los métodos del SDK que la spec crea (`plans`, `payments`, `subscribe`, `changePlan`, `cancelPlan`, `resumePlan`, `paymentInvoice`). El test de pantalla no da errores de tipos.

## Vuelta 2 · corrección del caso C12 (pendiente del aprobador)
- Cambio solo en `configuracion-plan.test.tsx` › «C12 · contactar por un plan sin precio»: la tarjeta Inicial se guarda antes del clic (`const inicial = tarjetaDe("Inicial")`) y se reutiliza para `Enviando…`; igual en la segunda parte (error 400) con `inicialOtra`. Lo que el caso afirma no cambió.
- Corrido: `cd capa_estructura_sass && pnpm exec vitest run src/contenedores/configuracion-plan.test.tsx` → 25 pasados / 0 fallidos; `cd capabase_core && pnpm exec vitest run test/client-plan.test.ts` → 3 / 0; `pnpm typecheck` (raíz, 4 proyectos) sin errores. Ya no hay rojo: el código de la vuelta 1 existe.

## Supuestos de los tests (para el constructor)
- **Nombre de la factura en el SDK:** la spec no lo fija; el test usa `api.paymentInvoice(id)` (resuelve `Blob`). Si el constructor elige otro nombre, no puede editar los tests: debe llamarlo así.
- `api.plans()` resuelve el arreglo `items` (contrato de RF-36 S5 y RF-42 C1); en las pantallas se simula como arreglo de `Plan`.
- La pantalla de los C4–C28 se monta con el `default` de `src/rutas/configuracion-plan.tsx` (síncrono, con `Suspense`, S9) dentro de `ConfiguracionMarco` con la entrada extra «Documentos»; el contenedor no necesita export con nombre fijo ni dibujar el marco él mismo. `useSearchParams` se simula desde `next/navigation`.
- Avisos de éxito: `toast.success(texto)` de `sonner` (C13, C17, C18).
- Redirección de pago: `window.location.assign(url)` (con `location` simulada).
- Descarga de factura: `URL.createObjectURL(blob)` simulado y `HTMLAnchorElement.prototype.click` sin efecto.
- La tarjeta de cada plan del selector se localiza por su nombre y su único botón entre «Elegir este plan», «Contactar» y «Tu plan»; en el v0 la insignia «Tu plan» y el botón «Tu plan» comparten texto (C7).
- El historial puede dibujar tabla y lista a la vez (md:hidden no se evalúa en jsdom): se afirma presencia, no unicidad.
- Formatos exigidos: fecha larga «5 de enero de 2027» y «1 de diciembre de 2026» (esta última viene de `"2026-12-01"` sin hora, sin correrse al día anterior en la zona de Chile). El `formatoFecha` actual de `src/lib/formato.ts` da «5 ene 2027»: la spec pide sumar el formato largo de v0 (aviso: no pisar el corto, que otros bloques usan).

## Cn sin test de vitest
- C29: tres comandos (`grep -l`, dos `pnpm … typecheck`) y lectura de las cuatro páginas.
- C30, C31, C32: comandos `grep` de su fila (ningún test los dibuja).
- C33: `pnpm --filter @capabase/core test` y `pnpm --filter @capabase/estructura test`.

## Candado
Archivos de test creados (el constructor no puede editarlos):
- `capabase_core/test/client-plan.test.ts`
- `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`
