# Pruebas en rojo · tarea 151

## Criterio → test
Todos en `capausuario_nicho_juridico/lib/legal.test.ts`, `describe` «tarea 151 · términos y privacidad alineados con la app».

| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | lib/legal.test.ts | «C1 · la baja se hace desde Privacidad y es inmediata» | `expected [ …(3) ] to deeply equal [ …(2) ]` |
| C2 | lib/legal.test.ts | «C2 · la descarga de todos los datos se hace desde Privacidad» | `expected [ …(3) ] to deeply equal [ …(3) ]` (párrafo 2 aún pide el archivo por correo) |
| C3 | lib/legal.test.ts | «C3 · no disponible son más de 24 horas seguidas» | falta «por más de 24 horas seguidas» |
| C4 | lib/legal.test.ts | «C4 · proveedor nuevo con excepción de urgencia» | recibe «…anticipación y puedes oponerte o cancelar.» |
| C5 | lib/legal.test.ts | «C5 · piso del tope en UF sin monto» | recibe «a un mes del plan que tenía asignado» |
| C6 | lib/legal.test.ts | «C6 · precio neto y total con IVA o A convenir, sin dólares» | recibe «…su total con IVA y sus límites…», sin «A convenir» |
| C7 | lib/legal.test.ts | «C7 · reclamo ante la Agencia sin condición» | recibe «…cuando entre en funciones, ante la Agencia…» |
| C8 | lib/legal.test.ts | «C8 · la baja y la descarga existen en Configuración → Privacidad» | verde hoy: guarda de invariante (las pantallas ya existen, #90) |
| C9 | lib/legal.test.ts | «C9 · versión, borrador y plazos que no cambian» | verde hoy: guarda de invariante (no debe cambiar) |

## Comando corrido
- `pnpm --filter capausuario_nicho_juridico exec vitest run lib/legal.test.ts` → 3 pasados (C8, C9 y C15 de la tarea 82) · 7 fallidos (C1–C7, por la aserción, no por imports ni typos).
- `pnpm typecheck` → los 4 paquetes terminan sin errores.
- Los 7 textos exigidos se compararon por programa contra `01-spec.md`: coinciden carácter por carácter.

## Criterios sin test
- Ninguno. La segunda verificación de C9 (9 líneas `-` en el diff de `legal.ts`) se mide después de construir con
  `git diff --unified=0 origin/dev...HEAD -- capausuario_nicho_juridico/lib/legal.ts ':(exclude).fabrica'`: compara contra
  git y no va en vitest.

## Candado (el constructor no puede editarlos)
- capausuario_nicho_juridico/lib/legal.test.ts
