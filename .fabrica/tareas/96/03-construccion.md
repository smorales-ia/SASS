# Construcción · tarea 96 · vuelta 3
Estado: LISTA

## Archivos
Vuelta 3: solo el conflicto con dev. Es la mezcla de `origin/dev` en curso (`MERGE_HEAD`), que trae la tarea #95: matriz vigente, `unusedFields` y `keepDecimals`. Resolví solo los dos archivos del conflicto. Quedaron sin marcas y con `git add`, sin commit.

| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/engine/capabase.ts | M | Conflicto 1, junto a `revisionIncompleta`: quedan los dos lados. Primero `vacioOpcional` (#96) y después `EN_REVISION`, `VistaMatriz`, `confirmacionesPorMatriz`, `aplicarSinUso` y `mismosAvisos` (#95). Conflicto 2, el recálculo tras `reviewFields`: la línea junta las dos condiciones, `else if (!vacioOpcional(f, st.value) && (f.humanReview \|\| (isRequiredFor(f, unused ?? []) && !st.value)))`. Había además un choque de fondo sin marca: la función nueva de dev `confirmacionesPorMatriz` corre después de leer, de revalidar y de revisar, y volvía a pedir confirmación en un vacío `blankOk` con `humanReview` o `required`. Eso rompía C2. Ahora esa función empieza con `if (vacioOpcional(f, st.value)) { st.requiresConfirmation = false; continue; }`, que es la misma regla de C2, y su comentario lo dice |
| capausuario_nicho_juridico/lib/pack.ts | M | `credito.costoTotal` queda como en #96: sin el alias suelto «Costo Total» y con la pista (C15). `credito.dividendo` y `credito.ultimoDividendo` quedan como en dev, con `keepDecimals: true` (#95). Lo demás del archivo lo mezcló git solo |

Los archivos de test del candado no se tocaron.

## Criterios → test que lo cubre
Comandos corridos (verdes), ya con la mezcla:
- `capabase_core`: `pnpm exec vitest run respaldo obligatorios-por valores-del` (C1 y C2 de #96 y los tests de #95) → 5 archivos y 27 pruebas. `pnpm --filter @capabase/core test` → 136 archivos y 1585 pruebas.
- `pnpm --filter capausuario_nicho_juridico test` → 50 archivos y 217 pruebas, incluidos `datos-escritura.test.ts` (C3–C16) y `escritura-matriz-numeros.test.ts` (#95).
- `pnpm typecheck` → sin errores en los 4 paquetes.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/96/01-spec.md` → 0 («SIN PLANTILLAS»).
- `node scripts/fabrica/alcance.mjs verificar 96` → CE1, CE2 y CE3 OK. Carril «completo».

Cada criterio sigue cubierto por el mismo test que en la vuelta 2:
- C1 y C2 → `capabase_core/test/campos-respaldo.test.ts`. Antes del arreglo de `confirmacionesPorMatriz`, el caso «C2 · … después de revisar otro campo» fallaba en la línea 124.
- C3 a C16 → `capausuario_nicho_juridico/tests/datos-escritura.test.ts`.
- C17 → `lib/lote.test.ts`.
- C18 → `lib/catalog-fields.test.ts`.
- C19 a C21 → los `grep -c` de la spec. Esos archivos no cambiaron en esta vuelta.
- C22 → la suite del nicho en verde.

## Pendientes del aprobador
- La vuelta 2 cerró `listo` sin pendientes. Esta vuelta es solo el conflicto con dev.

## Desvíos
- Tuve que agregar una guarda `blankOk` en `confirmacionesPorMatriz`, que viene de dev (#95) y está dentro del mismo archivo del conflicto. Fuera de las marcas, pero sin ella la mezcla deja C2 en rojo. Lo de #95 sigue igual para los campos sin `blankOk`, y sus tests siguen verdes.

- El hook de cierre (`cierre-constructor.mjs`) restauró desde HEAD `docs/aprendizajes.md`, `docs/brain/reglas/capa-servidor.md` y `factory.config.json`, en el índice y en la copia de trabajo. Yo no intentaba cambiarlos: los cambios venían de `origin/dev` y git los había mezclado solo. Desde la base común (`e0de087`) solo dev los cambió (50 líneas más y 2 menos), así que el resultado correcto de la mezcla es la versión de `origin/dev`. **Tal como están ahora, el commit de la mezcla revertiría esos cambios de dev.** El director tiene que devolverlos a su versión de `origin/dev` antes de commitear; yo no puedo, porque están bajo candado. Volví a correr los tests de la tarea después de la restauración: core 27/27 y nicho 67/67.
- Según el mismo hook, estos archivos están bajo candado y «no van en la entrega»: `.fabrica/aprendizajes/registro.json`, `.fabrica/metricas/bateria-2027-01-01.json` y `.fabrica/tareas/95/*` (`00-recepcion.md`, `01-spec.md`, `02-pruebas.md`, `04-gate.json`, `05-rev-*.json`, `06-aprobacion.json`, `07-riesgo.json`, `08-auditoria.md`, `bibliotecario.md`, `contexto.md`, `estado.json`, `issue.md`). No los toqué: los trajo la mezcla de `origin/dev`. Si la mezcla se commitea sin ellos, dev también pierde esos cambios. Los dejo preparados como los dejó git; decide el director.

## Notas fuera de alcance (FA-128, no aplicadas)
- Las primas nuevas de #96 (`seguros.desgravamenPrima`, `seguros.incendioPrima`, `seguros.cesantiaPrima`) son `money` «con todos sus decimales», pero no llevan `keepDecimals`, que llegó con #95. Sin esa marca, los ceros a la derecha no se conservan. Si deben conservarse, va como tarea aparte: la spec 96 no lo pide.
- Siguen las notas de las vueltas 1 y 2 que van a «Pendientes» del PR: `SIN_EQUIVALENCIA` y la opción «Sin …» en el lote.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
