# Construcción · tarea 64 · bloque 2/7 «límites por IP e inactividad» · vuelta 2
Estado: LISTA

## Archivos
Vuelta 2: **ningún archivo de código cambió**. Los 12 pendientes de `06-aprobacion.json` son uno del gate y once
`[probador-rojo]`; las once pruebas viejas ya las ajustó el probador-rojo en 5ae94ee (solo preparación, RO-99) y
están en el candado de `02-pruebas.md`. Mi parte fue medir que con el código de la vuelta 1 la suite queda en verde.

El código del bloque sigue siendo el de la vuelta 1 (ab20a7a):
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/auth/intentos.ts | M | RF-47: conteos por IP sola (`comprobarIp`, `falloIp`, `pedidoPorIp`) con huella `sha256("IP\|<TIPO>\|<ip>")`; `borrarViejos` respeta la ventana de cada registro |
| capabase_core/src/api/handler.ts | M | RF-47: límite por IP en `auth/login`, `auth/register` (tras el 403 de registro cerrado) y `auth/forgot` |
| capabase_core/docs/PRIVACIDAD.md | M | RF-47 · C15 |
| capabase_core/src/types.ts | M | RF-52: `OrgSettings.inactividadMinutos?`, `RegistroSesion.cierre?` |
| capabase_core/src/auth/sesiones.ts | M | RF-52: plazo de inactividad, 401 `sesion_inactiva`, `listar` sin las inactivas |
| capabase_core/src/engine/capabase.ts | M | RF-52: 480 por omisión, validación en `updateSettings`, etiqueta de bitácora |
| capabase_core/src/client.ts | M | RF-52: `capabase:unauthorized` con `detail: { code }` |
| capabase_core/docs/CONTRATO-UI.md | M | RF-52: línea «401» de §2 |
| capa_estructura_sass/src/comun/volver.ts | M | RF-52 · C11: `entradaPorInactividad` |
| capa_estructura_sass/src/marco/index.ts | M | exporta `entradaPorInactividad` |
| capa_estructura_sass/src/rutas/entrar.tsx | M | RF-52 · C12 |
| capa_estructura_sass/src/acceso/paginas.tsx | M | RF-52 · C13: aviso «Tu sesión se cerró por inactividad.» |
| capa_estructura_sass/src/componentes/configuracion/seccion-seguridad.tsx | M | RF-52 · C15 a C18: `TarjetaInactividad` |
| capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.tsx | M | RF-52: carga y guarda el plazo |
| capausuario_nicho_juridico/components/session-provider.tsx | M | RF-52 · C14 |

## Criterios → test que lo cubre
Medido en esta vuelta, desde la raíz:
- `(cd capabase_core && TZ=UTC pnpm exec vitest run)` → **70 archivos, 851 pasados, 0 fallidos** (incluye los 25 de
  `intentos-ip`, `inactividad` y `client-inactividad`, y las 11 pruebas viejas ajustadas).
- `(cd capa_estructura_sass && pnpm exec vitest run src/comun/volver.test.ts src/acceso/rutas.test.tsx src/acceso/paginas.test.tsx src/contenedores/configuracion/pagina-seguridad.test.tsx)` → 33 pasados.
- `pnpm typecheck` → los 4 paquetes en 0.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/64/01-spec.md` → «SIN PLANTILLAS», sale 0.

- RF-47 · C1 a C13 y C16 → `capabase_core/test/intentos-ip.test.ts` › cada caso por su nombre (verdes)
- RF-47 · C14 → `test/intentos.test.ts` y `test/tareas.test.ts` en verde dentro de la suite completa
- RF-47 · C15 → los cuatro `grep -c -F` sobre `capabase_core/docs/PRIVACIDAD.md`
- RF-52 · C1 a C9 y C19 → `capabase_core/test/inactividad.test.ts` (verdes)
- RF-52 · C10 → `capabase_core/test/client-inactividad.test.ts` (verde)
- RF-52 · C11 → `capa_estructura_sass/src/comun/volver.test.ts` › «C11 · entrada por inactividad»
- RF-52 · C12 → `capa_estructura_sass/src/acceso/rutas.test.tsx` › «C12 · entrar recibe el motivo»
- RF-52 · C13 → `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C13 · aviso de cierre por inactividad»
- RF-52 · C14 → `grep -c "entradaPorInactividad" capausuario_nicho_juridico/components/session-provider.tsx` y typecheck del nicho en 0
- RF-52 · C15 a C18 → `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` (verdes)

## Pendientes del aprobador (vuelta 2)
- `[gate]` bienvenida-secuencia y 16 más en rojo → atendido por los once ajustes del probador-rojo (5ae94ee); medido
  arriba: `TZ=UTC pnpm exec vitest run` en `capabase_core` termina con 0 fallidos y los 25 casos nuevos siguen en verde.
  Sin cambios en el código del núcleo, como pedía el pendiente.
- Los once `[probador-rojo]` (`sesiones`, `bienvenida-secuencia`, `cobro-morosidad` ×2, `cobro-morosidad-cierre`,
  `cuenta-cuota`, `integracion-cobro-seguro` ×2, `integracion-cobro` ×3, `invitaciones` ×2, `limites`, `suscripcion` ×2,
  `verificacion`) → no son míos (candado); los atendió el probador-rojo. Revisé su diff: solo agregan preparación
  (`inactividadMinutos: 0` directo en el store de la empresa del caso, o una `x-real-ip` `203.0.113.<n>` por alta);
  ninguna aserción cambió y `integracion-cobro.test.ts` › «C8 · RUTAS final…» no se tocó.

## Desvíos
- Ninguno en el código.
- **CE1 falla en `alcance.mjs verificar 64`**: `capabase_core/test/bienvenida-secuencia.test.ts`,
  `capabase_core/test/invitaciones.test.ts`, `capabase_core/test/sesiones.test.ts` y
  `capabase_core/test/verificacion.test.ts` no están en la tabla «Archivos a tocar» de ninguna de las 15 specs de la
  tanda (los otros siete archivos ajustados sí aparecen, en RF-56 o INT-1). No es algo que yo pueda arreglar: la §4 la
  escribe el redactor-spec. Propuesta para el director: sumar esas cuatro rutas a §4 de `01-spec-RF-52.md` (o de
  `01-spec-INT-1.md`) con la causa «preparación de pruebas viejas por RF-52 (RO-99), pendiente del aprobador de la
  vuelta 1», antes de la auditoría de la tanda. CE2 y CE3 dicen OK (CE3 solo avisa del tamaño de
  `.claude/agents/revisor-ux.md`, ajeno a la tarea).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
