# Pruebas en rojo · tarea 154

## Criterio → test
Todos los casos están en `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`.

| Cn | Caso | Hoy | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | «#154 · C1 · Contactar en prueba abre el diálogo sin enviar» | rojo | `expected "vi.fn()" to not be called at all, but actually been called 1 times` |
| C2 | «#154 · C2 · Contactar en suspendida abre el diálogo sin enviar» | rojo | igual que C1 |
| C3 | «#154 · C3 · Cancelar cierra sin enviar» | rojo | igual que C1 |
| C4 | «#154 · C4 · Enviar pedido en vuelo y con éxito» | rojo | igual que C1 |
| C5 | «#154 · C5 · error al enviar el pedido» | rojo | `Completa los datos…: expected "vi.fn()" to not be called at all, but actually been called 1 times` |
| C6 | «#154 · C6 · Contactar sin datos de facturación» | rojo | igual que C1 |
| C7 | «#154 · C7 · un plan con precio sigue yendo al pago» | verde | control de regresión: hoy ya se cumple |
| C8 | «#154 · C8 · con la cuenta en curso Contactar no cambia» | verde | control de regresión: hoy ya se cumple |
| C9 | «#154 · C9 · enlace a Tus datos con la cuenta suspendida» | rojo | `Unable to find an accessible element with the role "link" and name "Descargar tus datos"` |
| C10 | «#154 · C10 · enlace a Tus datos con una cancelación en curso» | rojo | igual que C9 |
| C11 | «#154 · C11 · sin enlace fuera de suspensión o cancelación, o sin ser admin» | verde | aserción de ausencia; sus gemelos de presencia son C9 y C10 |

Se quitó el caso «C12 · contactar por un plan sin precio» (contrato viejo de un clic), como pide la spec §5.

## Comando corrido
`pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion-plan.test.tsx` → 31 pasados · 8 fallidos
(fallan por la aserción, no por imports ni typos).

`pnpm typecheck` → los 4 proyectos `Done`, sin errores.

Las líneas posteriores a la primera aserción de C1 a C6 no se ejecutan todavía: corren recién cuando el código exista.

## Criterios sin test
- Ninguno.

## Candado (el constructor no puede editarlos)
- capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx
