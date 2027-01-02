VEREDICTO: PASA

# Auditoría ciega · tarea 136 · vuelta 2

- Rama `fabrica/136-rutas-correos-pruebas-viejas` · HEAD `dd73a2b` · base `origin/dev` (traída con `git fetch origin dev`) · árbol limpio (`git status --short` vacío).
- Diff medido: `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 29 archivos, 303 inserciones, 211 borrados, todos en `capabase_core/test/**`.
- Carril según `alcance.mjs`: `sin-ui`. No toca páginas ni configuración: no corrí `pnpm build`; sí todo lo demás del gate completo.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 136`, salida literal)

```
CE1 OK · 55 archivos, todos en la spec o en .fabrica/tareas/136/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

CE4 no aplica: el diff no toca `plantillas/produccion/**`.

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `capabase_core/test/ayudantes/correos.test.ts:25` «C1 · encuentra el correo por asunto y destinatario aunque se agregue otro antes»: lista de 3 + la misma con un cuarto al principio, `toBe(dosParaA)` en ambas. `correoCon` (`ayudantes/correos.ts:21-30`) filtra por `asunto === && para ===`, sin índice. Pasa en la suite (abajo). |
| C2 | OK | `correos.test.ts:33` «C2 · …»: con «Tres» (cero) y con la lista más un duplicado (dos) lanza `Error`; `message` contiene el asunto y el destinatario. Implementación: `correos.ts:23-28`, mensaje `Se esperaba un solo correo con asunto «…» para … y hay N`. |
| C3 | OK | `correos.test.ts:44` «C3 · …»: `correosCon` devuelve `[dosParaA, reenvio]` con identidad `toBe` en ese orden y `[]` sin coincidencia. `correos.ts:16-18` es un `filter` (conserva el orden). |
| C4 | OK | `grep -rln '"GET health"' capabase_core/test` → solo `capabase_core/test/ayudantes/rutas-publicas.ts`. `grep -rln 'PUBLICAS_PERMITIDAS' capabase_core/test` → los 7 archivos que pide la spec (aislamiento, ayudantes/rutas-publicas, acceso-venta, cierre4, cierre5, cobro, cuentas), ni uno más. Los 6 casos siguen con `toEqual([...PUBLICAS_PERMITIDAS].sort())` (igualdad exacta): `integracion-acceso-venta.test.ts:558`, `integracion-cobro.test.ts:627`, `integracion-cuentas.test.ts:505`, `integracion-cierre4.test.ts:303`, `integracion-cierre5.test.ts` C23, `aislamiento.test.ts` C1 (importa en la línea 18). Los 6 títulos existen tal cual (Grep) y la suite pasa. |
| C5 | OK | `grep -nP 'claves\)\.toHaveLength\(\d+\)\|las \d+ rutas' capabase_core/test/solo-lectura.test.ts` → vacío (rc=1). `grep -nP 'expect\(plat\.filter\(.*\)\)\.toHaveLength\(\d+\)' capabase_core/test/integracion-consola.test.ts` → vacío (rc=1). `grep -c 'POST plataforma/auth/login'` → 1; `"POST plataforma/tareas"` → 1. `solo-lectura.test.ts:245` ata `claves` a `Object.keys(tabla)` y agrega presencia `length > 0`; `integracion-consola.test.ts:148-151` deriva las rutas de `RUTAS` (`delAcceso.every(!sesion)`, sin sesión = `delAcceso` + `POST plataforma/tareas`). Ambos casos existen con su título y pasan. |
| C6 | OK | El `grep -rnP` de la spec sobre `capabase_core/test` → vacío (rc=1; antes 80 coincidencias). `grep -rln 'ayudantes/correos' capabase_core/test` → exactamente los 19 archivos de §4. Revisé en el diff cada reemplazo: los índices que quedan (`cobro-manual.test.ts:231`, `invitaciones.test.ts:128,325,343-348`, `operadores.test.ts:295,1032,1040,1049`, `respuesta.test.ts:262`, `verificacion.test.ts:282`, `envio-documento.test.ts:296`) están todos dentro del resultado de `correosCon` (mismo asunto y destinatario), como permite S1. `operadores-correo-real.test.ts:72` busca por `subject`/`asunto` y `to[0].email`/`para` del cuerpo de la petición, no por `envios[0]`. |
| C7 | OK | `grep -rnP 'Object\.keys\(catalogoAvisos\)\)\.toHaveLength\(\d+\)\|i\.bloqueado\)\)\.toHaveLength\(\d+\)' capabase_core/test` → vacío (rc=1). La guarda no se afloja: `avisos-preferencias.test.ts:124-129` sigue comparando `items` con `delCatalogo`, con `ITEMS_19` y cada `bloqueado` con `BLOQUEADOS`; C14 (`:236-238`) sigue comparando apagables con `APAGABLES`. Los dos casos existen y pasan. |
| C8 | OK | `git diff origin/dev...HEAD -- 'capabase_core/test/*.test.ts' ':(exclude).fabrica' \| grep -cP '^-\s*(it\|describe)(\.each\([^)]*\))?\('` → `0`. |
| C9 | OK | `TZ=UTC pnpm --filter @capabase/core test` → `Test Files 139 passed (139) · Tests 1610 passed (1610)`, RC=0. `git diff origin/dev...HEAD --stat -- 'capabase_core/src' ':(exclude).fabrica'` → vacío. |

## Alcance

Los 29 archivos del diff son las 29 filas de §4 (3 creados en `test/ayudantes/`, 26 modificados); ningún archivo fuera. Alcance NO respetado: `capabase_core/src/**` intacto (C9); los `toHaveBeenCalledTimes`/`toHaveLength` de envíos por caso se conservan (p. ej. `cobro-manual.test.ts:212,228`, `verificacion.test.ts:127`); `topes-cuerpo.test.ts`, `correo.test.ts`, `consola-acciones.test.ts` y los nichos no aparecen en el diff; ningún `it(`/`describe(` borrado (C8).

## Reglas duras

- `reglas-proyecto`: sin cambios en `src/engine`, `src/auth`, `src/api` ni en ninguna app; sin `.data/`, `.env*` ni `idea_base/` en el PR; datos inventados (`@prueba.test`, `@ejemplo.test`, `@example.com`). Los asuntos que los casos buscan son los del catálogo (`textoAviso("invitacion", …)` en `core.test.ts:355` y `privacidad.test.ts:90`; literales ya presentes en cada prueba), sin asuntos nuevos en el núcleo. Nombres de los ayudantes en español, como el resto de `test/ayudantes/` (`operador.ts`) y como los fija la spec; no es texto visible.
- Carpeta de la Spec (`docs/_md/`), `docs/brain/**`, `.claude/**`, `.github/**`, `package.json` y lockfile: fuera del diff (intactos, R4).
- `stack-app` / `plataforma-datos`: no aplica (sin pantallas, sin estados ni configuración).

## Comandos que corrí (todos en la nube, `node_modules` presentes)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 136` | CUMPLE (arriba) |
| `pnpm typecheck` | 4 paquetes `Done`, RC=0 (el `tsconfig` del núcleo incluye `test/`: los ayudantes nuevos quedan tipados) |
| `TZ=UTC pnpm --filter @capabase/core test` | 139/139 archivos, 1610/1610 pruebas, RC=0, 224 s |
| `TZ=UTC pnpm -r --filter '!@capabase/core' test` | capa_estructura_sass 69/348, nicho_generico 6/14, nicho_juridico 51/226, RC=0 |
| `pnpm lint` | RC=0 (7 avisos preexistentes en `capausuario_nicho_juridico`, 0 errores; ninguno en archivos del diff) |
| `pnpm test:hooks` | 1052 tests, 0 fallos, RC=0 |
| `pnpm brain:check` | RC=0 (avisos `[tamano]` de agentes preexistentes, sin errores) |
| `pnpm spec:check` | mapa al día, 127 archivos, 0 errores |
| Los `grep` de C4–C8 | salidas literales en la tabla |
| Barrido propio más amplio (`mock\.calls\[\d+\]\[0\]`, `\.llamadas\[\d+\]`, `correos\[\d+\]\.`, `\.at\(-1\)`, conteos sobre `RUTAS`) | ninguna lectura por posición sobre listas de envíos fuera de `correosCon`; lo que aparece son `fetch`/`encolar`/`audit` y `avisos-textos.test.ts:309` (registros de avisos filtrados y acotados a 1, fuera del pedido) |

## Observaciones (no son FAIL)

- `brain:check` imprime avisos `[tamano]` de cinco agentes de `.claude/agents/` (> 60 líneas) y sale con 0; vienen de `dev`, no de esta rama.
- El hook de ceguera bloqueó un `grep -rlF … .` lanzado desde `capabase_core/test/` por considerar que `.` abarca `.fabrica/`; lo resolví con la herramienta Grep acotada a esa carpeta. Va en la captura como lección de la fábrica.
