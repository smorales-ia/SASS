# Pruebas en rojo · tarea 66 · bloque 5/7 (RF-73 · seguimiento por enlace) · vuelta 0

## Tabla Cn → prueba

| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/seguimiento.test.ts` | C1 · crear un enlace de 32 bytes que vence a los 90 días | `expected 404 to be 201` |
| C2 | ídem | C2 · la vista pública trae etapa, fechas y próximo paso | `crear el enlace: expected 404 to be 201` |
| C3 | ídem | C3 · sin documentos, montos, RUT, contacto ni plazos | `crear el enlace: expected 404 to be 201` |
| C4 | ídem | C4 · operación antigua y pack sin etapas | `crear el enlace: expected 404 to be 201` |
| C5 | ídem | C5 · vencido, anulado, sin operación o inexistente responde 410 | `crear el enlace: expected 404 to be 201` |
| C6 | ídem | C6 · la lista trae solo los vigentes, sin token | `crear el enlace: expected 404 to be 201` |
| C7 | ídem | C7 · anular un enlace | `crear el enlace: expected 404 to be 201` |
| C8 | ídem | C8 · rol y cuenta suspendida | `crear el enlace: expected 404 to be 201` |
| C9 | ídem | C9 · lo ajeno responde 404 | `crear el enlace: expected 404 to be 201` |
| C10 | ídem | C10 · borrar la operación o la empresa borra sus enlaces | `crear el enlace: expected 404 to be 201` |
| C11 | ídem | C11 · sin términos del rubro en lo agregado al núcleo | `falta capabase_core/src/seguimiento/enlaces.ts` |
| C12 | `capabase_core/test/aislamiento.test.ts` | C12 · el enlace de A está sembrado y solo A lo lista; «C1 · RUTAS…», «C4 · una ruta con sesión sin caso…» | `'enl_sin_sembrar' not to be 'enl_sin_sembrar'` · `to include 'GET seguimiento/:token'` · `[ 'GET jobs/:id/seguimiento', …(2) ] to deeply equal []` |
| C13 | `capausuario_nicho_juridico/lib/seguimiento.test.ts` | C13 · url completa y fila del enlace | `Cannot find module '/lib/seguimiento'` (lo crea la spec §4) |
| C14 | ídem | C14 · vista pública | ídem |
| C15 | ídem | C15 · textos en vuelo y lista vacía | ídem |
| C16 | `capausuario_nicho_juridico/middleware.test.ts` | C16 · el seguimiento por enlace es público | `no debe interceptar /seguimiento/abc: expected true to be false` |
| C22 | `capabase_core/test/solo-lectura.test.ts` | C1 · C8 · cuenta suspendida: toda mutación… | `expected [ …(36) ] to deeply equal [ …(38) ]` |

## Firmas de `lib/seguimiento.ts` (la spec no las nombra; las fija la prueba)

```ts
urlCompleta(url: string, origen: string): string
filaEnlace(enlace: { creado: string; vence: string }): string
vistaPublica(vista: TrackingView): {
  titulo: string; empresa: string; operacion: string /* «Operación {código}» */; etapaActual: string;
  proximoPaso: string | null; inicio: string; etapas: string[]; vence: string;
}
TEXTOS: { creando: string; anulando: string; vacio: string }  // puede traer más claves
```

`vistaPublica` se compara entera (sin claves de más).

## Lo que las pruebas fijan además del texto de los Cn
- C7: anular desde otro trabajo de la misma empresa responde 404 «El enlace no existe».
- C8: el rol se mira antes de buscar (con un id inexistente también 403, RO-118).
- C1: la respuesta de crear trae exactamente `{ id, creado, vence, url }`.

## Comandos corridos

- `cd capabase_core && pnpm exec vitest run test/seguimiento.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts`
  → 3 archivos fallidos · 26 pasados / 18 fallidos.
- `cd capausuario_nicho_juridico && pnpm exec vitest run lib/seguimiento.test.ts middleware.test.ts`
  → 2 archivos fallidos · 3 pasados / 4 fallidos.
- `pnpm typecheck` → los cuatro paquetes sin errores.

Los casos de `seguimiento.test.ts` (C2 a C10) se detienen hoy al crear el enlace: sus aserciones posteriores no se han
ejecutado todavía.

## Cn sin test (verificación por comando, spec §5)
- **C17, C18, C19, C20:** pantallas; el nicho no tiene pruebas de componentes (vitest sin jsdom, sin dependencias nuevas).
  Se verifican con los `grep -c` / `grep -cF` que trae cada criterio y con las fotos del robot de capturas del PR.
- **C21:** son las dos suites completas: `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test`, salida sin `failed`.
- **C11** tiene además el comando de la spec:
  `grep -riE --exclude-dir=.fabrica "conservador|subsidio|personer|escritura|mutuaria|inmobiliaria|comprador|visto bueno" capabase_core/src/seguimiento/ capabase_core/src/datos/enlaces-seguimiento.ts`
  (salida vacía).

## Candado (el constructor no puede editarlos)
- `capabase_core/test/seguimiento.test.ts` (nuevo)
- `capabase_core/test/aislamiento.test.ts`
- `capabase_core/test/solo-lectura.test.ts`
- `capausuario_nicho_juridico/lib/seguimiento.test.ts` (nuevo)
- `capausuario_nicho_juridico/middleware.test.ts`
