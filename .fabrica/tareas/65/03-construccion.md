# Construcción · tarea 65 · bloque 7/9 (RF-66) · vuelta 3
Estado: LISTA

## Archivos (vuelta 3)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/ingreso/propuesta.ts | M | `otherLabel` arma los rótulos de los demás campos RUT con su `label` y sus `aliases` (`others.flatMap((o) => [o.label, ...(o.aliases ?? [])])`); la cabecera del módulo y el comentario de `otherLabel` dicen «por sus rótulos o su etiqueta» (pendiente 1 de la vuelta 2) |

Los archivos de las vueltas 1 y 2 siguen como estaban.

## Criterios → test que lo cubre
- C1, C2, C3, C4, C5, C6, C8, C9, C10 → `capabase_core/test/ingreso.test.ts` (verde)
- C7 → `capabase_core/test/solo-lectura.test.ts` (verde); C8 (matriz) → `capabase_core/test/aislamiento.test.ts` (verde). Las tres juntas: 3 archivos, 38 pruebas en verde
- C11 → el `rg` sobre `CONTRATO-UI.md` (sin cambios en esta vuelta)
- C12, C13, C14 → `capausuario_nicho_juridico/tests/crear-desde-insumos.test.ts` (verde)
- C15–C20 → `capausuario_nicho_juridico/lib/lote.test.ts` (verde). Con el anterior: 2 archivos, 9 pruebas en verde
- C21, C22, C23, C24 → los `rg` y `git diff` de la spec; esta vuelta no toca pantallas ni el nicho genérico
- `pnpm typecheck` sin errores en los 4 paquetes; `base-vigente.mjs revisar --spec` sale 0 (SIN PLANTILLAS)

## Pendientes del aprobador (vuelta 2 → vuelta 3)
1. **Rótulo «RUT del <rol>»** (`propuesta.ts:94`): `longer` ahora junta la `label` y los `aliases` de cada otro campo RUT; el filtro que sigue deja solo los más largos que contienen un alias de `groupField`. Sin términos del rubro en el núcleo (C10 verde). Corrida ad hoc no commiteada (un test temporal en `capausuario_nicho_juridico/tests/`, borrado tras correr) de `app.proposeFromFile(s, "escritura", { name: "datos.txt", … })` con el pack del nicho; salida literal:
   ```
   "RUT Vendedor: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT Fiador: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT Mandatario: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT Cónyuge: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT Vendedor: 76.543.210-3\nRUT: 15.678.234-3" → {"group":"15.678.234-3","unmatched":null}
   "RUT Vendedor:\n76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT Titular: 12.345.678-5" → {"group":"12.345.678-5","unmatched":null}
   "Nombre: Persona Prueba, RUT 12.345.678-5, domicilio Calle Uno" → {"group":"12.345.678-5","unmatched":null}
   "RUT del Vendedor: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT del fiador: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT del cónyuge del fiador: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT del mandatario: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT del cónyuge: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT del acreedor: 76.543.210-3" → {"group":null,"unmatched":"missing"}
   "RUT del comprador: 15.678.234-3" → {"group":"15.678.234-3","unmatched":null}
   ```
   Las 8 entradas de la vuelta 2 dan lo mismo; las 3 pedidas y las demás formas «RUT del <rol>:» salen `missing`; la etiqueta del propio campo («RUT del comprador») sigue con `group` porque `groupField` no está entre los otros. `ingreso.test.ts` y `crear-desde-insumos.test.ts` en verde.

## Desvíos
- Ninguno nuevo. Se mantienen los de las vueltas 1 y 2 (`readers/index.ts` y `heuristic.ts` fuera de la §4 de RF-66, ver vuelta 2).

## Notas fuera de alcance (FA-128)
- Los descartes del aprobador (prueba de regresión de `otherLabel` y `reemplazarPropuesta`) quedan para la spec de INT-1: el constructor no escribe tests del candado. La corrida ad hoc de arriba sirve de base para ese caso.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
