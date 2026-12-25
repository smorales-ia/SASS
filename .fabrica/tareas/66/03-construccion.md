# Construcción · tarea 66 · bloque 7/7 (INT-1) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| — | — | Ningún archivo de código ni de prueba cambia. Las 16 pruebas de la etapa 2 ya pasan sobre los bloques 1 a 6 y la fila condicional de §4 no aplica (abajo). |

**Fila condicional de §4 (`capabase_core/test/solo-lectura.test.ts`), medida antes de decidir (FA-48):**
- `grep -n "toHaveLength(38)" capabase_core/test/solo-lectura.test.ts` → `239:    expect(claves).toHaveLength(38);`
- Las 9 mutaciones de C17 están en su tabla, cada una con 1 coincidencia: `jobs/:id/closing/files`, `jobs/:id/closing/process`,
  `jobs/:id/closing/approve`, `inbox/:id/associate`, `DELETE inbox/:id`, `jobs/:id/compare/:cotejo/reply`, `jobs/:id/plazos`,
  `POST jobs/:id/seguimiento` y `jobs/:id/seguimiento/:enlace`.
- Como ya dice 38 y no le falta ninguna mutación, el archivo no se toca (spec §3 SÍ, S6).

## Criterios → test que lo cubre
Núcleo = `capabase_core/test/integracion-cierre4.test.ts` · Nicho = `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts`
- INT-1 · C1 → Núcleo › «C1 · el visto bueno recibido se responde en su cadena y un reenvío nunca vuelve a quien reenvió» (verde)
- INT-1 · C2 → Núcleo › «C2 · correo y respuesta llevan la etapa y vuelve desde observaciones» (verde)
- INT-1 · C3 a C15 → Nicho, un caso por criterio con su nombre de `02-pruebas.md` (13 pasados, 0 fallidos)
- INT-1 · C16 → los ocho comandos son del gate (etapa 4). Aquí, `pnpm typecheck` desde la raíz: los 4 paquetes `Done`, código 0.
- INT-1 · C17 → Núcleo › «C17 · rutas, tareas y avisos finales de la tanda» y
  `pnpm exec vitest run test/integracion-cierre4.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts test/avisos-catalogo.test.ts test/avisos-preferencias.test.ts test/tareas-vencimientos.test.ts test/tareas-resumen-mensual.test.ts`
  (en `capabase_core`): 7 archivos, 71 pasados, 0 fallidos. El `grep` de `toHaveLength(38)` da una línea (la 239).
- INT-1 · C18 → `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica'`, filtrado a las líneas `+` y contado
  con `grep -ciE` y los 13 términos del rubro: `0`. `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'`: sin salida.
- INT-1 · C19 → `git diff origin/dev...HEAD --stat -- capausuario_nicho_juridico/tests/informe-final.test.ts capausuario_nicho_juridico/lib/segundo-comprador.test.ts ':(exclude).fabrica'`: sin salida.

Comandos de la integración (spec §5): en `capabase_core`, `pnpm exec vitest run test/integracion-cierre4.test.ts` en verde; en
`capausuario_nicho_juridico`, `pnpm exec vitest run tests/cierre4-integracion.test.ts`: 13 pasados.

Otros controles: `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → «SIN PLANTILLAS», código 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- Ninguno del constructor. Los tres desvíos de la spec que anota `02-pruebas.md` (C1 · el editor sí recibe sus avisos
  `trabajo_listo`; C6 · «Comprador» es el nombre con que se creó la operación; C7 · se borra el candado `vencimientos:<hoy>`
  de `tareas_corridas`) son del probador y los contrasté con la spec: no piden cambiar código de la app.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- Ninguna.
