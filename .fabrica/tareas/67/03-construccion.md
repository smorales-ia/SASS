# Construcción · tarea 67 · bloque 3/8 (RF-78) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/tareas/carpeta-vigilada.ts | A | `RondaCarpetaVigilada`: empresas activas (sin ninguna, o sin plantilla con `intake`, no escribe nada), candado por cuarto de hora, cuenta suspendida y quien activó, Google Drive o OneDrive `vencida` se saltan sin llamar al proveedor, `listar`/`leer` de la carpeta efectiva de RF-77 (acceso vencido → `carpetas.vencer`, sin `avisarError`), formato y tope sin descargar, propuesta de RF-66, grupos por RUT, completa la operación previa de la ronda (S6) o crea hasta 30, marca en `vistos_carpeta` solo lo asociado o sin asociar (huellas SHA-256, sin nombre ni RUT), bitácora «archivo de la carpeta sin asociar» con los motivos de S11 y aviso `carpeta_vigilada` una vez por ronda. También `ajusteCarpetaVigilada` (S1) y `textoCarpetaVigilada` (bitácora). |
| capabase_core/src/tareas/tareas.ts | M | `claveCuartoDeHora(tarea, ahora)` (`<tarea>:<AAAA-MM-DD>T<HH>:<MM>`) y `CandadoTareas` (tomar, cerrar, soltar) sacado de `Tareas`, que ahora lo usa: así `"tareas_corridas"` sigue en un solo archivo (integracion-cobro C10). Comportamiento de `Tareas` igual. |
| capabase_core/src/engine/capabase.ts | M | Temporizador de 15 min (`rondaCarpetaVigilada`, espera `ready`); `proponer` sacado de `proposeFromFile` (mismas validaciones en la ruta); `crearDesdeCarpeta` (sesión armada con quien activó, pasa por `createJob`: cuenta, rol y cupo), `completarDesdeCarpeta`, `insumoDeCarpeta` y `sumarTomados` (reutilizados por `importFromFolder`); `updateSettings` normaliza el ajuste, rechaza activar con Google Drive (400) y lo escribe legible en la bitácora; `deleteOrg` borra `vistos_carpeta`. |
| capabase_core/src/types.ts | M | `OrgSettings.carpetaVigilada`, tipo `CarpetaVigilada`, `RUTA_CARPETA_VIGILADA` y `CARPETA_VIGILADA_SIN_GOOGLE`. |
| capabase_core/src/client.ts | M | Exporta las dos constantes; `updateSettings` acepta `carpetaVigilada` sin `activadaPor` (lo pone el servidor). |
| capabase_core/src/avisos/textos.ts | M | Asunto y cuerpo de `carpeta_vigilada` (respuesta RF-78 · P1). |
| capabase_core/src/avisos/catalogo.ts | M | `carpeta_vigilada`: admins, app y correo, apagable. |
| capa_estructura_sass/src/componentes/configuracion/seccion-empresa.tsx | M | `BloqueCarpetaVigilada` por props: textos de la respuesta RF-78 · P3, interruptor, campo con la constante del SDK, Regla D («Guardando…», doble envío imposible, error junto al bloque), texto de Google Drive con el interruptor deshabilitado. |
| capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx | M | `conIntake` desde `api.pack()`; una sola carga de `api.folderConnection()` para la carpeta de entrega y la vigilada; guarda con `api.updateSettings({ carpetaVigilada })`. |
| capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts | M | Rótulo de `carpeta_vigilada`. |

`conexion.ts` no se tocó: `registro`, `efectiva` y `vencer` ya alcanzaban. Los tests del candado no se tocaron.

## Criterios → test que lo cubre (verde en local, 2026-12-26)
- C1 a C17, C23 a C25 → `capabase_core/test/carpeta-vigilada.test.ts` (20 de 20).
- C12 (catálogo) y RO-99 → `avisos-catalogo`, `avisos-textos`, `integracion-cuentas` verdes; `avisos-preferencias` C14 verde y C1 en rojo (ver «Tests que creo mal»).
- C18, C19, C20, C26 → `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx`; C21 → `pagina-avisos.test.tsx` (14 de 14).
- C22 → `git diff origin/dev -U0 -- capabase_core/src/api ':(exclude).fabrica' | grep -E '^\+' | grep -ci vigilad` → `0`; el `git diff` de los `package.json` y el lockfile → vacío (los dos con la carpeta de trabajo, aún sin commit).

Corridas:
- `cd capabase_core && TZ=UTC pnpm exec vitest run test/carpeta-vigilada.test.ts test/avisos-catalogo.test.ts test/avisos-preferencias.test.ts test/avisos-textos.test.ts test/integracion-cuentas.test.ts` → 72 de 73 (falla solo avisos-preferencias C1).
- `TZ=UTC pnpm -r --no-bail test` → núcleo 1336 de 1337 (la misma) · capa_estructura_sass 316 · genérico 14 · jurídico 163.
- `pnpm typecheck` → los 4 paquetes en verde (antes hizo falta `pnpm install --frozen-lockfile`: faltaba `@sentry/nextjs` en el contenedor; el lockfile no cambió).
- `node scripts/fabrica/alcance.mjs verificar 67` → CE1, CE2, CE3 OK, CUMPLE. `base-vigente.mjs revisar` → «SIN PLANTILLAS», exit 0.

## Pendientes del aprobador
- No aplica (vuelta 1).

## Desvíos
- Bloque sin `<form>`: el Switch de radix-ui dentro de un formulario monta un input oculto que usa `ResizeObserver` y `pagina-empresa.test.tsx` no lo simula. El botón es `type="button"` y Enter en el campo de la ruta guarda igual.
- Interruptor con Google Drive: deshabilitado si está apagado (C26). Si ya estaba activo, se puede apagar, porque el servidor acepta `activa: false` (C25 a).
- Supuestos que la spec no fija:
  - Si quien activó ya no es de la empresa o es lector, la empresa se salta con una línea en el log. No hay otro creador por omisión.
  - Cupo agotado o cuenta suspendida al crear (402): no se crean más en esa ronda, va un `console.warn` y no se llama a `avisarError`, para no mandar un aviso cada 15 minutos. Los demás errores sí van a `console.error` y `avisarError`.
  - Otra falla al leer un archivo (no 413 ni acceso vencido): ese archivo queda para la ronda siguiente y las demás siguen.
  - Por empresa y ronda se leen archivos hasta 4 × `maxFileBytes` (100 MB). El resto espera a la ronda siguiente, sin marcar, para acotar la memoria.
  - Completar no exige nombre ni mantenedores y no cuenta para el tope de 30.
  - Un archivo con un nombre que la operación ya tiene se marca como asociado, pero no se suma, igual que «desde mi carpeta».
  - Rótulos de los motivos: la etiqueta del campo (`label`) y el nombre del mantenedor (`catalogs[].name`).

## Notas fuera de alcance (FA-128)
- Sin tocar: si una ronda tarda más de 15 minutos en un servidor, otro servidor puede tomar el cuarto siguiente mientras la primera sigue. En el mismo proceso no se cruzan (`enCurso`).

## Tests que creo mal (no los toqué: decide el aprobador)
- `capabase_core/test/avisos-preferencias.test.ts:130` (C1): `expect(items.filter((i) => !i.bloqueado)).toHaveLength(9)`. Con `carpeta_vigilada` apagable (C12 de la spec), los no bloqueados son 10. El mismo archivo ya trae 10 en su lista `APAGABLES`, y `ITEMS_19` incluye el evento. El probador sumó el evento a las listas, pero no cambió este número (RO-99). Propongo cambiar el 9 por 10. Es el único rojo del núcleo.
