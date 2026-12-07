# Pruebas en rojo · tarea 27 · bloque 9/9 · integración (INT-1)

Estado: LISTO (4 de 11 casos de vitest en rojo por la razón correcta; los otros 7 miden lo que los bloques 1–8 ya construyeron y nacen en verde, como candado de regresión)

## Cn → archivo de test → nombre del caso → falla con

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `capa_estructura_sass/src/integracion/rutas.test.ts` | `C1 · cada destino de la tanda tiene página en los dos nichos` | pasa (verde) |
| C2 | `capa_estructura_sass/src/integracion/rutas.test.ts` | `C2 · cada ruta común llega a una pantalla del paquete` | `AssertionError: capa_estructura_sass/src/rutas/bienvenida.tsx sigue siendo un punto de montaje vacío (notFound)` |
| C3 | `capa_estructura_sass/src/integracion/navegacion.test.tsx` | `C3 · los enlaces de las pantallas llevan a una página` | pasa (verde) |
| C4 | `capa_estructura_sass/src/integracion/navegacion.test.tsx` | `C4 · Plan se ve dentro de un solo marco de Configuración` | pasa (verde) |
| C5 | `capa_estructura_sass/src/integracion/rutas.test.ts` | `C5 · inicio, lista, bienvenida y soporte calzan en cada nicho` | (a) a (d) pasan; (e) `expected [Function ListaBienvenida] to be [Function ListaBienvenida]` (la del marco es el stub; (f) queda tras (e)) |
| C6 | `capa_estructura_sass/src/integracion/navegacion.test.tsx` | `C6 · tras entrar vuelve a la ruta pedida` | pasa (verde) |
| C7 | `capausuario_nicho_generico/permisos-integracion.test.ts` y `capausuario_nicho_juridico/permisos-integracion.test.ts` | `C7 · matriz del middleware de la tanda` | pasa en los dos (verde) |
| C8 | `capa_estructura_sass/src/integracion/permisos.test.tsx` | `C8 · admin y lector en Configuración y bienvenida` | `Error: NEXT_NOT_FOUND` en `src/rutas/bienvenida.tsx:13` (con lector: la bienvenida debe llamar `router.replace("/inicio-prueba")`) |
| C9 | `capa_estructura_sass/src/integracion/estados.test.tsx` | `C9 · la cuenta recorre sus estados en Plan y en las franjas` | pasa (verde) |
| C10 | `capa_estructura_sass/src/integracion/documentos.test.tsx` | `C10 · el correo de confirmación sale igual desde las tres pantallas` | pasa (verde) |
| C11 | `capa_estructura_sass/src/integracion/documentos.test.tsx` | `C11 · la invitación sale igual desde la bienvenida y desde Equipo` | `Error: NEXT_NOT_FOUND` en `src/rutas/bienvenida.tsx:13` (la bienvenida no está conectada) |
| C12 | `capa_estructura_sass/src/integracion/documentos.test.tsx` | `C12 · la factura que sube el operador es la que descarga el admin` | pasa (verde) |
| C13 | `capa_estructura_sass/src/integracion/compartido.test.ts` | `C13 · una sola definición del destino tras entrar` | pasa (verde); además el `grep` y `test -d` (abajo) |

### Cómo se comprobó que la razón del rojo es la correcta
Los rojos salen todos de lo mismo: las dos uniones que la spec le deja a INT-1 (`src/rutas/bienvenida.tsx` sigue con `notFound()` y
`src/marco/lista-bienvenida.tsx` sigue siendo el stub que devuelve `null`; spec §4, C5 y S5). Para descartar un test mal armado, copié
temporalmente `documentos.test.tsx` y `permisos.test.tsx` cambiando solo la importación de la bienvenida y de la lista por las de
`src/bienvenida/index.ts` (lo que la unión hará): C8 y C11 pasaron completos (4 casos, 4 verdes; los dos archivos temporales se
borraron). Eso confirma que el flujo del test (empresa, Continuar, invitar, roles, aviso de solo admin) es correcto y que solo falta la unión.

## Comandos que corrí y su resumen

| Comando | Resultado |
|---|---|
| `pnpm exec vitest run src/integracion` (en `capa_estructura_sass`) | 6 archivos, 12 casos: 8 pasados, 4 fallidos (C2, C5, C8, C11) |
| `pnpm exec vitest run permisos-integracion` (en `capausuario_nicho_generico`) | 1 archivo, 1 caso: 1 pasado |
| `pnpm exec vitest run permisos-integracion` (en `capausuario_nicho_juridico`) | 1 archivo, 1 caso: 1 pasado |
| `pnpm typecheck` (en `capa_estructura_sass`, `capausuario_nicho_generico`, `capausuario_nicho_juridico`) | sin errores en los tres |

(12 casos del paquete = C1, C2, C5 · C3, C4, C6 · C8 · C9 · C10, C11, C12 · C13; los dos de C7 viven en los nichos.)

## Cn sin test de vitest, con su comando y su motivo (medidos el 07-12-2026)

- **C13 (parte `grep` y `test -d`)**: miden el árbol que escriben siete bloques, no son vitest. Resultado hoy: el `grep` imprime
  exactamente una línea por cada uno de los once nombres (`destinoTrasEntrar` en `src/comun/volver.ts`; `BotonAccion` y `MensajeError` en
  `src/comun/piezas.tsx`; `useAccion` en `src/comun/use-accion.ts`; los siete formatos en `src/lib/formato.ts`) y
  `test -d capa_estructura_sass/src/componentes/comun` termina con código 1. El caso `compartido.test.ts` repite ese recuento sobre el árbol.
- **C14**: `grep -o '"/auth/verify/resend"' capabase_core/src/client.ts | wc -l` y lo mismo con `'"/account"'`, `'"/onboarding"'` y
  `'"/notifications"'` imprimen `1`, `1`, `1`, `1` hoy; `pnpm --filter @capabase/core typecheck` queda para el gate (no es vitest).
- **C15**: los once comandos del gate de la tanda (`pnpm --filter … test|typecheck|build` y `node --test scripts/nuevo-nicho.test.mjs`) son
  el gate completo, no un test; los corre `probador-gate`. De mi parte: typecheck de los tres paquetes en verde (arriba).

## Observaciones para el constructor y el redactor
- Con la unión hecha (default de `src/rutas/bienvenida.tsx` = `PaginaBienvenida`, `ListaBienvenida` del marco = la de `src/bienvenida/index.ts`)
  los cuatro rojos pasan; verificado con la copia temporal. No hace falta tocar nada más para ponerlos en verde.
- C5 (e) usa `toBe` entre `src/marco/index.ts` y `src/bienvenida/index.ts`: basta que `src/marco/lista-bienvenida.tsx` re-exporte.
- C9: `api.resumePlan` se llama dos veces en total (la primera rechaza con el 409 del camino de error de la spec, la segunda reanuda).
- C7, C1, C3, C4, C6, C9, C10, C12 y C13 nacen en verde porque los bloques 1–8 ya construyeron lo que miden; sirven de candado de integración.

## Candado
Archivos de test que creé (el constructor no puede editarlos):
- `capa_estructura_sass/src/integracion/rutas.test.ts`
- `capa_estructura_sass/src/integracion/navegacion.test.tsx`
- `capa_estructura_sass/src/integracion/permisos.test.tsx`
- `capa_estructura_sass/src/integracion/estados.test.tsx`
- `capa_estructura_sass/src/integracion/documentos.test.tsx`
- `capa_estructura_sass/src/integracion/compartido.test.ts`
- `capausuario_nicho_generico/permisos-integracion.test.ts`
- `capausuario_nicho_juridico/permisos-integracion.test.ts`
