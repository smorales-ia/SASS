# Construcción · tarea 65 · bloque 6/9 (RF-62) · vuelta 3
Estado: LISTA

## Archivos (esta vuelta)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/app/(app)/operaciones/page.tsx | M | Pendiente [rev-ui]: la celda «Comprador» de la tabla pasa a `max-w-[18rem] whitespace-normal break-words font-semibold text-primary` y su `Link` a `block hover:text-link` (sin `truncate`), igual que Mutuaria, Proyecto y el reciente de Inicio: con segundo comprador se ve «y {segundo comprador}» completo (RF-62 a). Además, la `deuda_baja` opcional [rev-codigo · rev-ux] de la página vacía: el `fetcher` de la lista marca los datos con la página pedida (`.then((r) => ({ ...r, pagina: page }))`, sin tocar el SDK) y `corrigiendo` suma `list.data?.pagina !== page`, así el render entre `setPage` y el inicio de la recarga ya no muestra el `EmptyState` |

Los archivos de las vueltas 1 y 2 (capabase.ts, types, misc, handler, client, CONTRATO-UI, README, pack, lista-operaciones, inicio/page.tsx) siguen como quedaron; ver el historial de commits.

## Criterios → test que lo cubre
- C1–C13 → `capabase_core/test/encontrar-operacion.test.ts` (en verde dentro de los 82/82 de C24)
- C14–C17 → `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` (en verde dentro de los 7/7 de C24)
- C18 → los `rg` de la spec, uno por patrón: Identificador 1, `filaOperacion\(` 2, `consultaOperaciones\(` 1, rótulo 1, «Todas las mutuarias» 1, «Todos los proyectos» 1, `listCatalog("mutuarias")` 1, `listCatalog("proyectos")` 1, Mostrar 1, Archivadas 1; `bancos-alzantes|apoderados` 0
- C19 → `accionArchivo\(` 2, `api\.updateJob\(` 1, `enCurso` 2, `archived` 2; el botón sigue dentro de `{canEdit ? (…) : null}` (sin cambios de lógica)
- C20 → los cuatro literales dan 1 línea cada uno
- C21 → `inicio/page.tsx` no cambió en esta vuelta
- C22 → `git diff origin/dev...HEAD` de las dos pantallas más el `git diff` sin commitear: ninguna línea agregada calza con `w-\[\d+px\]|min-w-\[\d+px\]|(bg|text|border)-(red|green|blue|yellow|gray|slate)-\d` (grep sale 1, sin coincidencias)
- C23 → sin cambios (CONTRATO-UI.md no se tocó)
- C24 → núcleo `pnpm exec vitest run test/encontrar-operacion.test.ts test/core.test.ts test/s3-storage.test.ts test/aislamiento.test.ts test/para-empresa.test.ts` → 82/82; jurídico `pnpm exec vitest run lib/lista-operaciones.test.ts tests/flujo-escritura.test.ts tests/informe-final.test.ts` → 7/7
- Además: `pnpm typecheck` sin errores en los 4 paquetes; `eslint` de las dos pantallas sin avisos; `base-vigente.mjs revisar --spec` sale 0 (sin plantillas)

## Pendientes del aprobador (vuelta 2 → 3)
1. **[rev-ui] celda «Comprador» truncada** → hecho. `rg -n 'block truncate' 'capausuario_nicho_juridico/app/(app)/operaciones/page.tsx'` no da ninguna línea; `rg -n 'max-w-\[18rem\].*break-words' …` da una (`:349`). Los `rg` de C18 siguen dando al menos una línea por patrón y el diff de C22 sigue limpio.

## Deuda baja atendida (opcional)
- [rev-codigo · rev-ux] operaciones/page.tsx:84, render con el estado vacío entre `setPage` y la recarga → hecho como se describe arriba. Sin bucle: si la página pedida ya cargó (`pagina === page`), está en rango y aun así llega vacía, `corrigiendo` es falso y se ve el vacío.
- El resto de `deuda_baja` queda sin tocar (para el bloque de integración o «Pendientes» del PR, como dice el aprobador).

## Desvíos
- Ninguno nuevo. Los de la vuelta 1 siguen (carpeta con sufijo creada al primer uso; la plantilla también revisa la carpeta; un `PATCH` con `archived` y otros campos deja dos eventos).

## Notas (FA-128, fuera de alcance; no se cambiaron)
- CE1 sigue marcando `.gitleaksignore` (commit `871792e`, fase specs) y CE3 el aviso de tamaño de `.claude/agents/revisor-ux.md`: no son de este bloque.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
