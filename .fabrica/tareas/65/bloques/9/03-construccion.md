# Construcción · tarea 65 · bloque 9/9 (INT-1) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| — | — | Sin cambios de código. Las pruebas de integración de la etapa 2 pasan ya en verde (`02-pruebas.md` §Resultado) y lo comprobé en esta vuelta (abajo). Las dos filas condicionales de §4 no hacen falta: |
| capausuario_nicho_juridico/lib/pack.ts | sin cambio | §4 condicional: «si el bloque 2 ya las dejó, no cambia». C20 y C11 están en verde: `derivedTags` de `escritura` ya declara las `*.cedulaTexto` con su `tipoCedula`, `fiador.estadoCivilTexto` con `fiador.estadoCivil` y `fiador.regimen`, y las gemelas `comprador2.*` (spec §6 «Reparto entre hermanas»: C20 solo lo comprueba) |
| capabase_core/src/plantillas/matrices.ts | sin cambio | §4 condicional: «solo si `{<campo rut>_palabras}` sale en `extraTags`». En C11 (b) las dos matrices responden 201 con `extraTags: []`, incluidas `{comprador.rut_palabras}`, `{comprador2.rut_palabras}` y `{fiador.conyugeRut_palabras}` |

Los tres archivos de prueba de §4 (`integracion-escritura.test.ts`, el `describe` «#65 INT-1» de `cobro-mercadopago.test.ts` y
`cierre3-integracion.test.ts`) los escribió el probador-rojo y están en el candado: no los toqué.

## Criterios → test que lo cubre
Verde en local en esta vuelta:
- `cd capabase_core && pnpm exec vitest run test/integracion-escritura.test.ts test/cobro-mercadopago.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts` → 4 archivos, 99/99.
- `cd capausuario_nicho_juridico && pnpm exec vitest run tests/cierre3-integracion.test.ts` → 1 archivo, 11/11.

| Cn | Test o comando | Resultado |
|---|---|---|
| C1 | `capabase_core/test/integracion-escritura.test.ts` › «C1 · el tipo corregido a mano entra al cruce de documentos» | verde |
| C2 | idem › «C2 · cruce y nivel usan la misma igualdad» | verde |
| C3 | idem › «C3 · la página sin leer y la página del dato salen del mismo PDF» | verde |
| C4 | idem › «C4 · roles y empresa en las rutas nuevas de la tanda» | verde |
| C5 | idem › «C5 · RUTAS final de la tanda» + `aislamiento.test.ts` y `solo-lectura.test.ts` (código 0) + `grep -c "toHaveLength(29)"` → `1` y `grep -c '"POST jobs/:id/files/:archivo/confirm-identity"'` → `1` | verde |
| C6 | `capabase_core/test/cobro-mercadopago.test.ts` › «#65 INT-1 · C6 · con la suscripción cancelada en el proveedor, reanudar y contratar responden lo mismo en impago, en mora y activa» | verde |
| C7 | `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` › «C7 · de la ODE a la escritura archivada» | verde |
| C8 | idem › «C8 · la segunda escritura del mismo comprador sale con los dos compradores en su carpeta» | verde |
| C9 | idem › «C9 · los certificados del segundo comprador se cruzan entre sí y no son de otra persona» | verde |
| C10 | idem › «C10 · el segundo comprador se busca y se muestra en la lista» | verde |
| C11 | idem › «C11 · las etiquetas nuevas de la escritura no faltan ni sobran al subir una matriz» | verde |
| C12 | idem › «C12 · la propuesta reconoce el proyecto por el RUT del vendedor» | verde |
| C13 | idem › «C13 · el lote crea en una carpeta propia y lo ilegible queda fuera» | verde |
| C14 | idem › «C14 · el correo de insumos sale de la mutuaria y del tipo corregido» | verde |
| C15 | idem › «C15 · los enlaces de la tanda llevan a pantallas que existen» | verde |
| C16 | idem › «C16 · las pantallas de la tanda piden sesión» | verde |
| C17 | `pnpm --filter @capabase/core test` → 92 archivos, 1104/1104 · `pnpm --filter @capabase/estructura test` → 53 archivos, 291/291 · `pnpm --filter capausuario_nicho_juridico test` → 27 archivos, 108/108 · `pnpm --filter capausuario_nicho_generico test` → 6 archivos, 14/14 · `pnpm typecheck` → los cuatro paquetes «Done» (cubre los tres `typecheck` de C17). `pnpm build` no lo corrí: lo corre el gate (etapa 4) | verde salvo build, pendiente del gate |
| C18 | el `rg` sobre los cinco módulos genéricos no imprime nada (código 1); `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` no imprime nada | verde |
| C19 | el primer comando imprime `0`; el `--stat` de `informe-final.test.ts` no imprime nada | verde |
| C20 | `cierre3-integracion.test.ts` › «C20 · la escritura declara las etiquetas derivadas de los dos compradores, el fiador y el mandatario» | verde |

Otros: `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/65/01-spec.md` → código 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. El bloque no tenía nada que construir: las filas condicionales de §4 se cumplen solas (spec §6 «Reparto entre
  hermanas» y S6). Medido antes de decidir (FA-48): C11 y C20 en verde con el `lib/pack.ts` y el `matrices.ts` actuales.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Revisé C11 y C20 contra la spec (las listas de etiquetas que afirman son las de §5) y no hay `.skip`, `.only` ni
  `.todo` en los tres archivos.
