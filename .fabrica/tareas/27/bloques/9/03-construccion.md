# Construcción · tarea 27 · bloque 9/9 (INT-1 · integración) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capa_estructura_sass/src/rutas/bienvenida.tsx | M | Vuelta 2: el `default` pasa de `export { PaginaBienvenida as default } from …` a `import { PaginaBienvenida } from "../bienvenida/pagina-bienvenida";` + `export default PaginaBienvenida;` (la forma de `src/rutas/configuracion-perfil.tsx`). Se conserva `export type { PaginaBienvenidaProps as BienvenidaProps }`. Sin la palabra del 404 de Next (`grep -c` → 0). C2, C5 (d) y (f), C8, C11 |
| capa_estructura_sass/src/marco/lista-bienvenida.tsx | M (vuelta 1) | Sin cambio en esta vuelta: re-exporta `ListaBienvenida` de `src/bienvenida/lista-bienvenida`. C5 (e), C8 |
| capa_estructura_sass/src/acceso/destino.ts | — | Sin cambio (ya cumplía C13 desde el bloque 2, FA-48) |

Nada nuevo, ninguna dependencia, ningún `package.json`, página de nicho ni `capabase_core/**`.

## Criterios → test que lo cubre
Comandos de esta vuelta (todos en verde):
- `pnpm exec vitest run src/integracion` (capa_estructura_sass) → 6 archivos, 12/12
- `pnpm exec vitest run` (capa_estructura_sass, paquete entero) → 39 archivos, 206/206
- `pnpm exec vitest run` (capausuario_nicho_generico, suite entera) → 4 archivos, 12/12 (incluye `montaje.test.ts` C5)
- `pnpm exec vitest run` (capausuario_nicho_juridico, suite entera) → 7 archivos, 16/16 (incluye `montaje.test.ts` C5)
- `pnpm typecheck` (raíz, redirigido a archivo) → salida 0 · `pnpm run lint` → salida 0
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/27/01-spec.md` → «SIN PLANTILLAS», salida 0

Cn → test:
- C1 → `src/integracion/rutas.test.ts` › «C1 · cada destino de la tanda tiene página en los dos nichos»
- C2 → `src/integracion/rutas.test.ts` › «C2 · cada ruta común llega a una pantalla del paquete»
- C3 → `src/integracion/navegacion.test.tsx` › «C3 · los enlaces de las pantallas llevan a una página»
- C4 → `src/integracion/navegacion.test.tsx` › «C4 · Plan se ve dentro de un solo marco de Configuración»
- C5 → `src/integracion/rutas.test.ts` › «C5 · inicio, lista, bienvenida y soporte calzan en cada nicho»; (d) además `montaje.test.ts` › «C5 · rutas comunes montadas con los valores del nicho» de los dos nichos (prueba del bloque 1, ahora verde)
- C6 → `src/integracion/navegacion.test.tsx` › «C6 · tras entrar vuelve a la ruta pedida»
- C7 → `capausuario_nicho_generico/permisos-integracion.test.ts` y `capausuario_nicho_juridico/permisos-integracion.test.ts` › «C7 · matriz del middleware de la tanda»
- C8 → `src/integracion/permisos.test.tsx` › «C8 · admin y lector en Configuración y bienvenida»
- C9 → `src/integracion/estados.test.tsx` › «C9 · la cuenta recorre sus estados en Plan y en las franjas»
- C10, C11, C12 → `src/integracion/documentos.test.tsx`
- C13 → `src/integracion/compartido.test.ts` + `grep` y `test -d` de la spec (medidos en la vuelta 1; esta vuelta no toca esos archivos)
- C14 → los cuatro `grep -o … capabase_core/src/client.ts | wc -l` (vuelta 1: `1`, `1`, `1`, `1`; esta vuelta no toca el núcleo)
- C15 → gate completo de la etapa 4

## Pendientes del aprobador (vuelta 2 o 3)
- [gate] `src/rutas/bienvenida.tsx:5` sin `export default` literal → cambiado a `import` + `export default PaginaBienvenida;` como pide el pendiente, conservando el alias de tipo y sin la palabra del 404. Verificado: `montaje` de los dos nichos en verde (suites enteras 12/12 y 16/16) y `src/integracion` 12/12.
- [gate] suites enteras de los dos nichos y gate completo; revisores sobre la vuelta 2 → de mi parte corrí las suites enteras de los dos nichos, la del paquete, typecheck y lint (verdes). El gate completo (etapa 4) y los cuatro revisores corren después; no son del constructor.

## Desvíos
- Ninguno.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
