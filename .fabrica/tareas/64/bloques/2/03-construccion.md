# Construcción · tarea 64 · bloque 2/7 «límites por IP e inactividad» · vuelta 3
Estado: LISTA

## Archivos
Vuelta 3: solo los cuatro pendientes de `06-aprobacion.json` (vuelta 2). Todas las rutas están en §4 de la spec del bloque.

| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | fuente única de RF-52: `PLAZOS_INACTIVIDAD`, `PLAZO_INACTIVIDAD_OMISION`, `SESION_INACTIVA`, `CODIGO_SESION_INACTIVA` y `plazoInactividad`, tras `OrgSettings` (el archivo sigue sin imports: sirve al navegador) |
| capabase_core/src/auth/sesiones.ts | M | ya no las declara: las importa de `../types` y las re-exporta, así `engine/capabase.ts` no cambia; sale el `import type OrgSettings` que ya no se usa |
| capabase_core/src/client.ts | M | la línea del 401 usa `CODIGO_SESION_INACTIVA`; re-exporta las cinco con `export { … } from "./types"` |
| capa_estructura_sass/src/comun/volver.ts | M | `entradaPorInactividad` compara con `CODIGO_SESION_INACTIVA` de `@capabase/core/client`; sale la constante local |
| capa_estructura_sass/src/acceso/paginas.tsx | M | el aviso de Entrar pasa a `<Alerta tono="warning" icono={Clock} role="status" className="mb-6">{SESION_INACTIVA}</Alerta>`; salen la caja hecha a mano (`text-warning`) y `AVISO_INACTIVIDAD` |
| capa_estructura_sass/src/componentes/configuracion/seccion-seguridad.tsx | M | `PLAZOS` queda solo como mapa minuto → rótulo (mismo orden); salen `PLAZO_POR_OMISION` y `plazoDeEmpresa`; `SelectTrigger` con `data-[size=default]:h-11 sm:data-[size=default]:h-10` y cada `SelectItem` con `py-3 sm:py-1.5` (44 px de toque a 375 px); `ui/select.tsx` sin tocar |
| capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.tsx | M | usa `plazoInactividad` del SDK en vez de `plazoDeEmpresa`; tras `api.updateSettings` hace `actualizar((d) => ({ ...d, inactividadMinutos: minutos }))` |

El resto del código del bloque sigue como quedó en la vuelta 1 (ab20a7a): `intentos.ts`, `handler.ts`, `PRIVACIDAD.md`,
`engine/capabase.ts`, `CONTRATO-UI.md`, `marco/index.ts`, `rutas/entrar.tsx` y `session-provider.tsx` del jurídico.

## Criterios → test que lo cubre
Medido en esta vuelta, desde la raíz:
- `(cd capabase_core && TZ=UTC pnpm exec vitest run)` → **70 archivos, 851 pasados, 0 fallidos** (incluye `intentos-ip`,
  `inactividad` y `client-inactividad`).
- `(cd capa_estructura_sass && pnpm exec vitest run src/comun/volver.test.ts src/acceso/rutas.test.tsx src/acceso/paginas.test.tsx src/contenedores/configuracion/pagina-seguridad.test.tsx)` → 4 archivos, 33 pasados.
- Suite completa de `capa_estructura_sass` → 39 archivos, 213 pasados. `capausuario_nicho_juridico` `pnpm test` → 8 archivos, 18 pasados.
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
- `[rev-ui]` paginas.tsx:72, contraste del aviso → `Alerta` de `../comun/alerta` con `tono="warning"`, `icono={Clock}`,
  `role="status"`, `className="mb-6"`: el texto va en `text-foreground` y el color queda en el icono. `grep -n "<Alerta"` → 1
  línea (70); `grep -c "text-warning"` → 0; «C13 · aviso de cierre por inactividad» en verde.
- `[rev-ui]` seccion-seguridad.tsx:112, 44 px a 375 px → clases en el `SelectTrigger` y en cada `SelectItem` de
  `TarjetaInactividad`, sin tocar `ui/select.tsx`. `grep -n "data-\[size=default\]:h-11"` → 1 línea; `grep -c 'py-3 sm:py-1.5'`
  → 1; C15 a C18 en verde.
- `[rev-codigo]` fuente duplicada → las cinco viven en `capabase_core/src/types.ts`; `sesiones.ts` y `client.ts` las importan
  y re-exportan; la UI las toma de `@capabase/core/client`. `grep -rn "PLAZO_POR_OMISION\|function plazoDeEmpresa\|const SESION_INACTIVA\|const AVISO_INACTIVIDAD" capa_estructura_sass/src`
  no imprime nada; `"sesion_inactiva"` da 0 en `volver.ts`, `client.ts` y `sesiones.ts`; el texto literal da 0 en
  `paginas.tsx` y `sesiones.ts` y 1 en `types.ts`. Typecheck y suites en verde (arriba). Comprobé que todos los
  `vi.mock("@capabase/core/client", …)` de `capa_estructura_sass/src` usan el módulo real, así que no hubo que tocar mocks.
- `[rev-codigo]` pagina-seguridad.tsx:69, estado viejo tras guardar → `actualizar` tras `await api.updateSettings(...)`.
  `grep -n "inactividadMinutos: minutos"` → 2 líneas (70 y 71); C16 en verde.

## Desvíos
- Ninguno en el código.
- Sigue en pie el aviso de la vuelta 2 sobre CE1 (cuatro archivos de `capabase_core/test/` que ajustó el probador-rojo
  y no están en §4 de ninguna spec): no lo puedo arreglar yo; queda para el director antes de la auditoría.
- Nota fuera de alcance (FA-128): el descarte del aprobador sobre `/bienvenida` (callejón tras un 401) va a «Pendientes»
  del PR o a INT-1; no lo toqué.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
