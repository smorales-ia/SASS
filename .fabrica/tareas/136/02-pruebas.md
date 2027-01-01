# Pruebas en rojo · tarea 136

## Criterio → test
| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | capabase_core/test/ayudantes/correos.test.ts | «C1 · encuentra el correo por asunto y destinatario aunque se agregue otro antes» | `Error: Cannot find module './correos'` |
| C2 | capabase_core/test/ayudantes/correos.test.ts | «C2 · sin coincidencia o con dos coincidencias lanza un error que nombra lo buscado» | igual (falla la suite entera) |
| C3 | capabase_core/test/ayudantes/correos.test.ts | «C3 · correosCon devuelve todos los que coinciden en el orden de envío» | igual (falla la suite entera) |

La causa es la esperada: el módulo `ayudantes/correos` lo crea la spec (§4) y aún no existe.

## Comando corrido
En `capabase_core/`: `pnpm exec vitest run test/ayudantes/correos.test.ts` → 1 archivo fallido, 0 casos ejecutados
(import de un módulo que la spec crea). Las aserciones no se pudieron correr contra una implementación.

`pnpm typecheck` (en `capabase_core/`) → un solo error, el esperado: TS2307 `Cannot find module './correos'`.

## Criterios sin test
Son criterios sobre cómo quedan las pruebas mismas: su verificación es la búsqueda literal de 01-spec.md §5. Un caso
de vitest que leyera el código fuente contendría los textos que esos `grep` buscan y la spec no lo pide.

Medición en rojo, antes de construir (búsquedas de 01-spec.md §5 sobre `capabase_core/test`):

| Cn | Comando de verificación | Hoy | Debe quedar |
|---|---|---|---|
| C4 | los dos `grep` de §5 C4 + los casos de las 6 pruebas que nombra | `"GET health"` en 6 archivos; `PUBLICAS_PERMITIDAS` en 2 | 1 archivo; los 7 que lista §5 |
| C5 | los dos `grep -nP` de §5 C5 + sus dos casos | líneas 245, 247 y 147, 148, 149 | sin salida |
| C6 | los dos `grep` de §5 C6 (FA-02) | 80 coincidencias en 19 archivos; 0 importan `ayudantes/correos` | sin salida; al menos 19 |
| C7 | el `grep -rnP` de §5 C7 + la prueba de preferencias de avisos | 4 líneas | sin salida |
| C8 | el `git diff` con `grep -cP` de §5 C8 | `0` (guarda: ya cumple) | `0` |
| C9 | `pnpm --filter @capabase/core test` y el `git diff --stat` de §5 C9 | no corrido (suite entera: etapa de gate) | código 0, sin cambios en `src` |

## Para el constructor
- `ayudantes/correos.ts` y `ayudantes/rutas-publicas.ts` los creas tú. Firma que usa el test:
  `correoCon(lista, { asunto, para })` y `correosCon(lista, { asunto, para })`, genéricas sobre el tipo del elemento.
- Las demás pruebas de 01-spec.md §4 no están en el candado a propósito: reescribir sus lecturas de rutas y correos es
  el trabajo de la construcción. No se borra ni se renombra ningún caso (C8).
- El candado toma como bloqueada toda ruta de prueba que aparezca en este archivo; por eso solo nombra la nueva.

## Candado (el constructor no puede editarlos)
- capabase_core/test/ayudantes/correos.test.ts
