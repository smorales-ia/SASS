# Construcción · tarea 67 · bloque 4/8 · RF-80 trabajo nocturno · vuelta 3
Estado: LISTA

Vuelta 3: atiendo los 9 pendientes de `06-aprobacion.json` (vuelta 2) que me tocan; el de `[probador-rojo]` (C23) lo
corrigió el probador en `5079292` y lo puse en verde con el cambio de `detalle-empresa.tsx`. La tabla de la vuelta 1
(archivos creados y la forma del núcleo) sigue vigente en el historial de commits; aquí van los de esta vuelta.

## Archivos (vuelta 3)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capa_estructura_sass/src/plataforma/detalle-empresa.tsx | M | Sin `import { api }` (solo tipos); prop `onTrabajoNocturno({ habilitado, motivo })`; el diálogo la espera y solo después cambia el rótulo (si lanza, no cambia) |
| capa_estructura_sass/src/plataforma/controlador.ts | M | `trabajoNocturno(id, habilitado, motivo)` igual a `accionEmpresa`: `p.nightWork(id, habilitado, motivo.trim())`, `fallo(e)` en error, relee `p.org(id)`; sin `aviso` (la Spec no trae su texto) |
| capa_estructura_sass/src/plataforma/contenedor.tsx | M | `SeccionEmpresa` pasa `onTrabajoNocturno` con `h.hecho(...)` y actualiza o recarga el detalle (un 401 lleva a entrar; la bitácora muestra la fila nueva) |
| capabase_core/src/noche/noche.ts | M | `aLaColaDeDia` relee la operación tras `marcadaAntesDelDia` y la salta si ya no está en la lista o se está leyendo/generando; usa la releída en `procesarDeDia` y en el `update` |
| capabase_core/src/engine/capabase.ts | M | La dependencia `procesarDeNoche` registra la lectura en `this.running` (como `lanzar`): `deleteOrg` la espera y, si la empresa ya no existe al terminar, se borran sus archivos |
| capa_estructura_sass/src/marco/trabajo-nocturno.tsx | M | Escritura compartida (`escribir` + evento `capabase:noche-escribiendo` + `useSyncExternalStore`): con un `PUT night` o `POST night/now` en vuelo quedan deshabilitados Subir, Bajar, Quitar, «Ahora» y todos los «Para la noche»; los ids se arman al ejecutar con `ultimaCola` (última lista recibida). El evento de la lista lleva las `rechazadas` y el panel pinta una línea `noEntra(...)` por cada una. `ParaLaNoche({ onProcesado })` lo llama tras el éxito de «Ahora». `MensajeError` del botón de fila con `max-w-64 whitespace-normal break-words`. En `ResultadoNoche`, con `hrefOperacion` el `Link` es la tarjeta entera |
| capa_estructura_sass/src/marco/index.ts | M | Exporta `type ParaLaNocheProps` |
| capausuario_nicho_juridico/app/(app)/operaciones/page.tsx | M | `<ParaLaNoche onProcesado={() => void list.reload()} />` |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | La `section` de `VistaPreviaNoche`: `max-h-[60svh] overflow-y-auto rounded-xl border`, `tabIndex={0}` y anillo de foco |

## Criterios → test que lo cubre
- C1 a C17 y C27 → `capabase_core/test/trabajo-nocturno.test.ts` (verde, dentro de la suite completa)
- C18 → `capausuario_nicho_juridico/lib/pack-noche.test.ts` (verde)
- C19 a C22 → `capa_estructura_sass/src/marco/trabajo-nocturno.test.tsx` (verde)
- C23 → `capa_estructura_sass/src/plataforma/trabajo-nocturno.test.tsx` (verde con la prop; antes en rojo por el cambio del probador)
- C24 → `capausuario_nicho_juridico/components/app/document-preview.test.tsx` (verde)
- C25 → sin cambios en esta vuelta (los cuatro comandos dan lo mismo que en la vuelta 2)
- C26 → `capa_estructura_sass/src/contenedores/configuracion/pagina-avisos.test.tsx` (verde)

Comandos corridos en esta vuelta:
- `cd capabase_core && TZ=UTC pnpm exec vitest run` → **115 archivos, 1355/1355 verde**.
- `cd capa_estructura_sass && pnpm exec vitest run` → **60 archivos, 322/322 verde** (el primer intento dio 1 rojo en
  `paquete.test.ts` › C18: mi comentario decía «Se llama», que calza con el filtro de nombres de modelos; lo cambié).
- `cd capausuario_nicho_juridico && pnpm exec vitest run` → **40 archivos, 165/165 verde**.
- `pnpm typecheck` → sin errores en los 4 paquetes.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/67/01-spec.md` → 0 («SIN PLANTILLAS»).
- `node scripts/fabrica/alcance.mjs verificar 67` → CE1 marca solo `capabase_core/test/tareas-resumen-mensual.test.ts`
  (del probador, ya avisado en `02-pruebas.md`); `contenedor.tsx` y `controlador.ts` no salen marcados (están en el §4 de
  otra spec de la tanda); CE2 y CE3 OK.

## Pendientes del aprobador (vuelta 2)
- **[rev-ui] detalle-empresa.tsx:464** → hecho como se pidió en sus tres partes. Verificación: `grep -c 'api\.'
  detalle-empresa.tsx` = `0`; `grep -n onTrabajoNocturno contenedor.tsx` → línea 328; `vitest run src/plataforma/` verde.
- **[probador-rojo] trabajo-nocturno.test.tsx:22** → lo corrigió el probador (`5079292`); verde con el código de esta vuelta.
- **[rev-codigo] noche.ts:260** → relectura con `this.jobs(org.id).get(j.id)`, salto si `!actual?.noche` o
  `extrayendo`/`generando`, y `actual` en `procesarDeDia` y `update`. `trabajo-nocturno.test.ts` verde (C15 y C16).
- **[rev-codigo] capabase.ts:463** → la lectura de la noche en `this.running` con limpieza al terminar, como pide el
  pendiente. `grep -n 'running.set' capabase.ts` → líneas 469 y 615 (2). Suite del núcleo verde.
- **[rev-ux] trabajo-nocturno.tsx:178** (y rev-ui :178) → un solo «escribiendo» del módulo avisado por evento de ventana;
  ningún botón que cambia la lista queda habilitado con una escritura en vuelo; el pulsado muestra «Guardando…» o
  «Procesando…». Los ids se arman dentro de la acción con `idsActuales()` (la última lista recibida por lectura o escritura).
- **[rev-ux] trabajo-nocturno.tsx:77** → las `rechazadas` de todo `PUT night` viajan en el evento de la lista y el panel
  pinta una línea por cada una con `noEntra(nombre, faltan)`; sin textos nuevos. El botón de fila sigue mostrando la suya.
  Si la lista queda vacía pero hubo rechazos, el panel se muestra solo con esas líneas (sin «Ahora»), para no perderlas.
- **[rev-ux] operaciones/page.tsx:182** (y rev-ui :78) → `onProcesado?: () => void` en `ParaLaNoche`, llamado tras el éxito
  de «Ahora»; Operaciones pasa `() => void list.reload()`. `grep -n onProcesado` ≥ 1 en los dos archivos.
- **[rev-ui] trabajo-nocturno.tsx:182** → `MensajeError className="max-w-64 whitespace-normal break-words"` (`MensajeError`
  ya acepta `className`). `grep -n whitespace-normal` → línea 264.
- **[rev-ui] trabajo-nocturno.tsx:225** → con `hrefOperacion`, el `Link` envuelve nombre y motivo con `p-3`,
  `hover:bg-muted` y `focus-visible:ring-2 focus-visible:ring-ring`, como `proximos-vencimientos.tsx`; sin enlace, la tarjeta
  queda igual. C22 verde.
- **[rev-ui] revision/page.tsx:101** → `max-h-[60svh] overflow-y-auto rounded-xl border` con `tabIndex={0}` y
  `focus-visible:ring-2 focus-visible:ring-ring` (más `outline-none`, como las demás piezas con anillo). El grep da línea 105.

## Desvíos
- **`contenedor.tsx` y `controlador.ts` no están en el §4 de RF-80**: la skill `stack-app` (Innegociables: «componentes por
  props y contenedores que llaman al SDK») gana sobre §4 y pide que la acción pase por el contenedor; lo pidió el aprobador.
  `alcance.mjs verificar` no los marca porque otra spec de la tanda los tiene en su §4.
- Las vueltas 1 y 2 siguen con sus desvíos (la noche no pasa por la cola de RF-79; quién marcó sale de la línea
  `proceso iniciado`; `PUT night` sin `jobIds` responde 400 canónico; `night-work` con `habilitado` distinto de `true`
  deshabilita; `iniciarLectura` saca la operación de la lista).

## Notas fuera de alcance (FA-128)
- Volver a leer de día una operación con `vistaPrevia` deja la vista previa vieja hasta aprobar o dar de baja.
- `capabase_core/README.md` no lista las rutas nuevas (no está en §4).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
