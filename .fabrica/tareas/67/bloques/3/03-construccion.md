# Construcción · tarea 67 · bloque 3/8 (RF-78) · vuelta 3
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/engine/capabase.ts | M | `crearDesdeCarpeta`: la suma de archivos que sigue a `createJob` va en try/catch; en el catch borra lo creado (`limpiarTrabajo(job, POR_CARPETA_VIGILADA)` y `jobs(orgId).remove(job.id)`, sin `marcarSiProcesada`, porque el borrador nunca se procesó) y relanza el error. `insumosNuevos`: un nombre que el trabajo ya tiene, o que otro archivo de la misma ronda ya tomó, recibe el primer número libre con `numberedName` («contrato (2).pdf»). Antes se descartaba en silencio. Se suma `numberedName` al import de `../util/misc`. `importFromFolder` no cambia. |
| .fabrica/tareas/67/03-construccion.md | M | Informe de la vuelta 3. |
| .fabrica/tareas/67/aprendizajes/03-constructor-bloque3-vuelta3.json | A | Captura de la vuelta 3. |

## Criterios → test que lo cubre (verde en local, 2026-12-26)
- C1 a C17, C23 a C25 → `capabase_core/test/carpeta-vigilada.test.ts` (20 de 20, dentro de la suite entera). C7, C8 y C16 siguen pasando.
- C12 (catálogo) y RO-99 → `avisos-catalogo`, `avisos-preferencias`, `avisos-textos` e `integracion-cuentas`: sin cambios, en verde.
- C18, C19, C20, C26 y C21 → pruebas de `capa_estructura_sass`: esta vuelta no toca la capa estructural.
- C22 → esta vuelta no toca `capabase_core/src/api` ni ningún `package.json` o lockfile.

Corridas:
- `cd capabase_core && TZ=UTC pnpm exec vitest run` → 114 archivos · 1337 de 1337.
- `pnpm typecheck` → los 4 paquetes en verde.
- `node scripts/fabrica/alcance.mjs verificar 67` → CE1, CE2 y CE3 OK, CUMPLE (carril completo).
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/67/01-spec.md` → «SIN PLANTILLAS», exit 0.
- Verificación temporal: escribí `capabase_core/test/tmp-vuelta3-verif.test.ts`, lo corrí (2 de 2 en verde) y lo borré
  antes de cerrar, porque no está en §4 (CE1). Probaba dos cosas:
  - si `sumarTomados` falla una vez, `crearDesdeCarpeta` relanza el error, no queda ningún `jobs` y el reintento crea la operación con su archivo;
  - dos `contrato.pdf` quedan como `contrato.pdf` y `contrato (2).pdf`, y un tercero sumado con `completarDesdeCarpeta` queda como `contrato (3).pdf`.

## Pendientes del aprobador
- **[rev-codigo] capabase.ts `crearDesdeCarpeta` sin try/catch:** atendido.
  - Hay un try/catch alrededor de `sumarTomados(job, await this.insumosNuevos(...))`. En el catch van `await this.limpiarTrabajo(job, POR_CARPETA_VIGILADA)` y `await this.jobs(job.orgId).remove(job.id)`, sin `marcarSiProcesada`, y después `throw e`.
  - `git diff 884aec2 -- capabase_core/src/engine/capabase.ts` lo muestra.
  - Si la suma falla, ya no queda un borrador huérfano que cuente en `trabajosDelMes`. La ronda no marca los archivos, así que la siguiente los reintenta (§3 SÍ, C16).
- **[rev-codigo] capabase.ts `insumosNuevos` descarta nombres repetidos:** atendido.
  - Ahora se busca el primer nombre libre con `numberedName(base, n)`, desde n = 2, frente a `j.files` y a lo ya sumado en la ronda.
  - Así entran el archivo reemplazado con otro tamaño (S7) y dos nombres que `safeFileName` iguala, y «Archivos asociados» del aviso cuenta solo lo que entró de verdad.
  - `importFromFolder` sigue igual. `grep -n numberedName capabase_core/src/engine/capabase.ts` lo muestra en el import y dentro de `insumosNuevos`.

## Desvíos
- Ninguno.

## Notas fuera de alcance (FA-128)
- Los dos cambios no tienen un caso propio que quede en el repo. Los tests de §4 están todos en el candado, y un archivo de test nuevo saldría de §4 (CE1). Propongo sumar en INT-1, o en una vuelta del probador-rojo, dos casos a `carpeta-vigilada.test.ts`:
  - (a) que falle la suma de archivos, no la `insert` de `jobs`;
  - (b) un archivo reemplazado con otro tamaño que entra como «nombre (2).ext».
- Siguen las notas de la vuelta 1:
  - una ronda de más de 15 minutos puede solaparse con el cuarto siguiente;
  - `brain:check` avisa que `.claude/agents/revisor-ux.md` tiene 61 líneas.

## Tests que creo mal
- Ninguno.
