# Construcción · tarea 67 · bloque 3/8 (RF-78) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| .fabrica/tareas/67/03-construccion.md | M | Informe de la vuelta 2. |
| .fabrica/tareas/67/aprendizajes/03-constructor-bloque3-vuelta2.json | A | Captura de la vuelta 2. |

El código de la app no cambia en esta vuelta. El único rojo de la vuelta 1 era el conteo de un test del candado
(`capabase_core/test/avisos-preferencias.test.ts:130`), y el probador-rojo ya lo corrigió (commit 08e1818: `toHaveLength(10)`).
La tabla de archivos de la vuelta 1 sigue igual (está en el commit 5cdb5e3).

## Criterios → test que lo cubre (verde en local, 2026-12-26)
- C1 a C17, C23 a C25 → `capabase_core/test/carpeta-vigilada.test.ts` (20 de 20).
- C12 (catálogo) y RO-99 → `avisos-catalogo`, `avisos-preferencias` (con C1 ya en verde), `avisos-textos` e `integracion-cuentas`.
- C18, C19, C20, C26 → `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx`; C21 → `pagina-avisos.test.tsx`.
- C22 → sin cambios desde la vuelta 1, porque esta vuelta no toca `capabase_core/src/api` ni los `package.json`/lockfile.

Corridas:
- `cd capabase_core && TZ=UTC pnpm exec vitest run test/carpeta-vigilada.test.ts test/avisos-catalogo.test.ts test/avisos-preferencias.test.ts test/avisos-textos.test.ts test/integracion-cuentas.test.ts` → 5 archivos · 73 de 73.
- `cd capa_estructura_sass && pnpm exec vitest run src/contenedores/configuracion/pagina-empresa.test.tsx src/contenedores/configuracion/pagina-avisos.test.tsx` → 14 de 14.
- `cd capabase_core && TZ=UTC pnpm exec vitest run` → 114 archivos · 1337 de 1337.
- `pnpm typecheck` → los 4 paquetes en verde.
- `node scripts/fabrica/alcance.mjs verificar 67` → CE1, CE2 y CE3 OK, CUMPLE (carril completo). `base-vigente.mjs revisar --spec …/01-spec.md` → «SIN PLANTILLAS», exit 0.

## Pendientes del aprobador
- **[probador-rojo] avisos-preferencias.test.ts:130 9 → 10:** lo atendió el probador-rojo (commit 08e1818). Comprobé que el archivo dice `toHaveLength(10)` y que el test pasa. El código no cambió, como pedía el pendiente.
- **[gate] repetir gate y los 4 revisores:** no me toca a mí, va en las etapas 4 y 5. El sha nuevo saldrá del commit de esta vuelta, y la suite del núcleo ya pasa entera en local.

## Desvíos
- Ninguno en esta vuelta. Los supuestos de la vuelta 1 siguen vigentes (commit 5cdb5e3, `03-construccion.md` de esa vuelta).

## Notas fuera de alcance (FA-128)
- Sigue la de la vuelta 1: si una ronda tarda más de 15 minutos, otro servidor puede tomar el cuarto siguiente.
- `brain:check` avisa que `.claude/agents/revisor-ux.md` tiene 61 líneas (máximo 60). Es solo un aviso, no un error, y está fuera de esta tarea.

## Tests que creo mal
- Ninguno.
