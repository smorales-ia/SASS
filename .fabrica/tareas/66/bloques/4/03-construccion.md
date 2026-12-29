# Construcción · tarea 66 · bloque 4/7 (RF-72) · vuelta 3
Estado: LISTA

## Archivos
Cambios de esta vuelta (sobre 545897f). El resto del bloque es el de la vuelta 1 (commit 4dd537a; tabla completa en
el historial de este archivo).

| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `capabase_core/src/client.ts` | M | exporta `DIAS_PROXIMOS`, `MAX_NOMBRE_PLAZO` y `MAX_PLAZOS_AGREGADOS` de `./plazos/plazos` (que solo importa tipos), así la pantalla usa la misma fuente que el servidor (skill `reglas-proyecto` §Estructura) |
| `capa_estructura_sass/src/marco/plazos-operacion.tsx` | M | borra `MAX_AGREGADAS`; usa `MAX_PLAZOS_AGREGADOS` en el tope de «Agregar fecha» y `maxLength={MAX_NOMBRE_PLAZO}` en el nombre, importados del SDK |
| `capa_estructura_sass/src/marco/proximos-vencimientos.tsx` | M | la descripción y el texto de lista vacía se arman con `DIAS_PROXIMOS` del SDK; el texto visible es igual al de C17 y C18 |
| `capa_estructura_sass/src/componentes/configuracion/seccion-empresa.tsx` | M | quita `inputMode="numeric"` del campo «Días de aviso»: el teclado numérico del teléfono no trae la coma que pide la ayuda (skill `stack-app` §Móvil) |

## Criterios → test que lo cubre
Sin cambios de cobertura respecto de la vuelta 2:
- C1–C7, C21 → `capabase_core/test/plazos.test.ts`: verde.
- C8–C12 → `capabase_core/test/tareas-vencimientos.test.ts`: verde (C8 además en `tareas.test.ts`, C12 en `integracion-cuentas.test.ts`).
- C5 → `capabase_core/test/solo-lectura.test.ts`; C22 → `capabase_core/test/aislamiento.test.ts`: verde.
- C13–C16 → `capa_estructura_sass/src/marco/plazos-operacion.test.tsx`: verde.
- C17–C18 → `capa_estructura_sass/src/marco/proximos-vencimientos.test.tsx`: verde.
- C19–C20 → `capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.test.tsx`: verde.
- C23 → `capausuario_nicho_juridico/lib/pack-plazos.test.ts`: verde.
- C11, C21, C24 (Grep): sin cambios.

Comandos corridos en esta vuelta:
- `cd capa_estructura_sass && pnpm exec vitest run src/marco/plazos-operacion.test.tsx src/marco/proximos-vencimientos.test.tsx src/contenedores/configuracion/pagina-empresa.test.tsx` → 3 archivos, 12 pasados.
- `cd capa_estructura_sass && pnpm exec vitest run` → 55 archivos, 299 pasados.
- `cd capabase_core && pnpm exec vitest run` → 99 archivos, 1209 pasados, 0 fallidos.
- `cd capausuario_nicho_juridico && pnpm exec vitest run lib/pack-plazos.test.ts` → 1 pasado.
- `pnpm typecheck` → los cuatro paquetes `Done`, sin `error TS`.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → «SIN PLANTILLAS», sale 0.

## Pendientes del aprobador (vuelta 2)
- `[rev-codigo] plazos-operacion.tsx:31` (los topes tienen dos fuentes) → `client.ts` exporta los tres topes de
  `plazos/plazos.ts`; `plazos-operacion.tsx` los importa del SDK y `MAX_AGREGADAS` se borró. Grep
  `MAX_AGREGADAS|maxLength=\{80\}` en `plazos-operacion.tsx`: sin coincidencias. Su test, en verde.
- `[rev-codigo] proximos-vencimientos.tsx:22` (el «14» escrito a mano) → los dos textos usan `${DIAS_PROXIMOS}`. Grep
  `próximos 14 días` en el archivo: solo la línea 5 (el comentario). Su test, en verde.
- `[rev-ux] seccion-empresa.tsx:159` (`inputMode="numeric"` sin coma) → línea quitada; ayuda, `maxLength` y validación
  sin cambios. Grep `inputMode` en `seccion-empresa.tsx`: sin coincidencias. `pagina-empresa.test.tsx`, en verde.

## Desvíos
- Ninguno nuevo. Siguen los de la vuelta 1 (404 de `PUT jobs/:id/plazos` sin `pack.plazos`, supuestos del cuerpo del `PUT`, `index.ts` fuera de la §4 de RF-72).
- CE1 sigue en FALLA por tres tests del candado fuera de la §4 (`avisos-textos`, `registro-errores`, `respaldo`); el aprobador lo descartó para el constructor: falta la fila en la §4 de `01-spec-RF-72.md` y del `01-spec.md` compuesto.
- El choque entre la skill `stack-app` (ADR-045) y los literales con «operación» de C13 y C19 sigue abierto como deuda para el responsable (descarte del aprobador); no se tocó.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
