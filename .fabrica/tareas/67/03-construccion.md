# Construcción · tarea 67 · bloque 1/8 (RF-79 · cola persistente) · vuelta 2
Estado: LISTA

## Archivos (esta vuelta; los de la vuelta 1 siguen igual salvo lo que dice aquí)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/cola/cola.ts | M | `encolar` (:85) reemplaza con `update` un registro `en_curso` por uno nuevo (`pendiente`, `intentos: 0`, otro `creado`, sin `servidor` ni `vence`); un 404 del `update` lo inserta; un `pendiente` se deja igual. `tomarUno` (:120) relee `find({ orgId })` tras una toma no agotada y, si la empresa tiene otro trabajo vigente, cede la toma con `ceder` (:160: `pendiente`, sin `servidor` ni `vence`, `intentos - 1`, solo si sigue siendo esa toma), suma la empresa a `ocupadas` y sigue con el siguiente candidato. `quitarDeTrabajo(orgId, jobId, tipos?)` (:224) con filtro opcional por tipo. Cabecera y comentario de `encolar` puestos al día |
| capabase_core/src/engine/capabase.ts | M | `cancel` (:2695) llama `quitarDeTrabajo(..., ["leer", "generar"])`; `deleteJob` (:1763) sigue sin el argumento. `runGeneration` y `runClosingGeneration` envuelven el tramo desde el primer `generateOne` hasta su `patchJob` en un try/catch que borra las copias de entrega de esa corrida (`quitarEntregasDeCorrida`, :2744, con `.catch(() => undefined)`) y relanza el mismo error |

## Criterios → test que lo cubre
Sin cambios frente a la vuelta 1. En verde en local:
- `cd capabase_core && pnpm exec vitest run test/cola.test.ts test/cola-motor.test.ts` → 18/18. Repetido 3 veces junto a `tareas-hora` e `integracion-cobro-seguro`: 39/39 cada vez.
- RF-79 · C1–C7 → capabase_core/test/cola.test.ts (casos «C1 · …» a «C7 · …»)
- RF-79 · C8–C18 → capabase_core/test/cola-motor.test.ts (casos «C8 · …» a «C18 · …»)
- RF-79 · C19 → `pnpm --filter @capabase/core test` (108 archivos, 1276 pruebas, código 0) y `pnpm --filter capausuario_nicho_juridico test` (código 0).

Además: `pnpm typecheck` en verde, `pnpm brain:check` con ERRORES (0) y `base-vigente.mjs revisar --spec` sale 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2)
- [rev-codigo] cola.ts:81, `encolar` con un registro `en_curso` → hecho como se pidió. `if (ya) return ya` ahora solo vale para `pendiente`. Si el reloj no avanzó, `creado` pasa a ser el viejo + 1 ms, para que la corrida vieja nunca reconozca el registro. Se probó con una prueba temporal ya borrada: tomar, encolar, `terminar(t.id, t)` responde `false` y el registro nuevo sigue ahí. C1, C4 y C8 en verde.
- [rev-codigo] capabase.ts:2689, `cancel` → `quitarDeTrabajo(orgId, jobId, tipos?)`. La llamada de `cancel` lleva `["leer", "generar"]` y la de `deleteJob` no lleva tipos. Se probó con una prueba temporal: de 4 tipos quita 2 y deja los del cierre. C7 y C17 en verde.
- [rev-codigo] capabase.ts:2710, copias huérfanas en la carpeta de entrega → try/catch en `runGeneration` y `runClosingGeneration`; ante cualquier error borra los `deliveredTo` de lo producido y relanza. Se probó con una prueba temporal: plantilla con `deliveryPath` y un acompañante que lanza `Error`. Sin el arreglo quedaban 4 `.docx` en `Entregas/` (`Documento.docx`, `(v1)`, `(v1) (2)`, `(v1) (3)`); con el arreglo, ninguno, y el documento termina en `error_generacion`. C8, C14–C16 y C19 en verde.
- [rev-codigo] cola.ts:101, una empresa con un solo trabajo en curso entre servidores → releer y ceder en `tomarUno`, como se pidió. Se probó con una prueba temporal: otro servidor toma `job_2` de `org_a` entre la lectura y la toma de `job_1`. La cola cede `job_1` (`pendiente`, `intentos: 0`, sin `servidor`) y devuelve el trabajo de `org_b`. La cabecera ya no dice «entre dos servidores … no». C2–C5 en verde en los tres almacenes.

## Desvíos
- Ninguno frente a los pendientes. `ceder` es un método privado nuevo de `Cola` y `quitarEntregasDeCorrida` uno privado nuevo del motor: así el deshacer y la limpieza quedan en un solo lugar.

## Notas fuera de alcance (FA-128)
- `terminar` sigue siendo `get` + `remove`: el contrato `Store` no tiene un `remove` condicional. Queda una ventana muy corta: si `encolar` reemplaza el registro justo entre esas dos llamadas, la corrida vieja borra el pedido nuevo. Es mucho más chica que la de la vuelta 1 (antes cubría toda la ventana entre escribir el estado final y `terminar`). Cerrarla del todo pide un `remove` condicional en el almacén, y `store/**` está en el NO.
- Las bajas de rev-codigo no estaban en los pendientes y no se tocaron: renovar la toma en los cierres, avisar a Sentry si la cola no se puede leer, y `createLimiter` sin uso en `util/misc.ts`.
- Las pruebas temporales de esta vuelta no quedan en el repo. §4 solo admite los dos archivos del candado (CE1) y crear uno nuevo lo saca de §4. Si el aprobador quiere esos casos fijos, van en una tarea que agregue un archivo de prueba a §4.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
