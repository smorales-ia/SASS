VEREDICTO: PASA

# Auditoría ciega · tarea 165 · vuelta 1

Auditor ciego (modo factory). Leído solo `01-spec.md` de la carpeta de la tarea; el diff medido contra `origin/dev`
(`git fetch origin dev` · `git diff origin/dev...HEAD -- . ':(exclude).fabrica'`, 8 archivos, +78 −22).
Skills de proyecto cargadas; ninguna choca con la spec.

| Criterio | OK / FAIL | Evidencia (ruta:línea o comando) |
|---|---|---|
| C1 | OK | `grep -c 'POR_CONFIRMAR_MP.estadoAnulacion' capabase_core/src/cobro/mercadopago.ts` → `2` (líneas 297 `anular` y 305 `cerrarCancelacion`) · `grep -n 'status: "cancel' capabase_core/src/cobro/mercadopago.ts` → sin salida, código 1 |
| C2 | OK | `capabase_core/test/cobro-mercadopago.test.ts:1378` compara `estadoAnulacion` con el literal `"cancelled"` · vitest verbose: «#165 · C2 · la tabla manda cancelled con dos eles» ✓ |
| C3 | OK | `cobro-mercadopago.test.ts:1381-1385`: `GET pre-A pending` + `PUT 200`, `puts()` igual a `[[urlPre("pre-A"), { status: "cancelled" }]]` (un solo PUT, literal en la prueba) · «#165 · C3 · anular manda status cancelled» ✓ |
| C4 | OK | `cobro-mercadopago.test.ts:1387-1395`: con `suscripcionExterna: "pre-P"` un solo `PUT /preapproval/pre-P` con `{ status: "cancelled" }`; sin ella, `GET /preapproval/search?external_reference=org_prueba` → `pre-P authorized` y el único PUT va a `pre-P` con el mismo cuerpo (`SUS` de la línea 93 no trae `suscripcionExterna`) · «#165 · C4 · cerrarCancelacion manda status cancelled» ✓ |
| C5 | OK | `grep -n -B6 'estadoAnulacion: "cancelled"' capabase_core/src/cobro/mercadopago.ts` → líneas 79-85; sobre esa salida `grep -c '_preapproval_id/put'` → `1` (línea 82) y `grep -ci 'por confirmar'` → `0` |
| C6 | OK | `grep -rn '"canceled"' capabase_core/src/cobro/` → sin salida, código 1 · `grep -nE '"cancell?ed"' capabase_core/src/cobro/mercadopago.ts` → exactamente 2 líneas: `73:  estadoSuscripcionCancelada: "cancelled",` y `85:  estadoAnulacion: "cancelled",`; la tabla va de la línea 39 (`export const POR_CONFIRMAR_MP = {`) a la 93 (`} as const;`) |
| C7 | OK | `cobro-mercadopago.test.ts:1397-1405`: `PUT` responde 400 → `errorDe(anular("pre-A"))` es `Error` con mensaje exacto «Mercado Pago respondió 400», sin `TOKEN` ni `SECRETO`; el mensaje nace en `mercadopago.ts:155` (`llamar`) · «#165 · C7 · anular rechazado por la API dice solo el status» ✓ |
| C8 | OK | `integracion-cobro-seguro.test.ts:138-142`: el doble responde 400 a un `status` fuera de `["authorized", "paused", "cancelled"]` y guarda el valor tal como llega · caso líneas 516-526: `put("canceled")` → 400 y `pre-1` sigue `pending`; `put("cancelled")` → 200 y queda `cancelled` · «#165 · C8 · el doble rechaza un status que la API no admite» ✓ · `grep -n '"canceled" ?' capabase_core/test/integracion-cobro-seguro.test.ts` → sin salida, código 1 |
| C9 | OK | `grep -rn '"canceled"' capabase_core/test/` → solo 2 líneas: `cobro-mercadopago.test.ts:615` (`cuota: "canceled"`, estado de la cuota) e `integracion-cobro-seguro.test.ts:522` (`put("canceled")`, el valor no admitido del caso C8). Ninguna afirma el cuerpo de un `PUT` de suscripción con una ele |
| C10 | OK | `TZ=UTC pnpm test` → código 0: core 140 archivos / 1633 tests, capa_estructura_sass 69 / 358, genérico 6 / 14, jurídico 51 / 226. Los casos nombrados pasaron en verbose: «#63 RF-21 · C4» a «C9», «C16 · Mercado Pago: la tarea cancela la preaprobación», «C4 · cancelar, reanudar y el cierre al fin del período», «C1 · contratar dos veces…» |
| CE1–CE4 | OK | `node scripts/fabrica/alcance.mjs verificar 165`: «CE1 OK · 29 archivos, todos en la spec o en .fabrica/tareas/165/ · CE2 OK · ninguna línea agregada con un patrón de secreto · CE3 OK · brain:check sin errores · Carril según el diff: sin-ui · Criterios estándar: CUMPLE». CE4 no aplica (no toca `plantillas/produccion/**`) |
| Alcance (solo archivos de §4) | OK | `git diff --name-only origin/dev...HEAD -- . ':(exclude).fabrica'`: los 8 archivos están en la tabla §4 (ver abajo) |
| Reglas duras (parte «auditor» de las skills) | OK | ver sección |

## Alcance · archivo del diff → dentro / fuera
| Archivo | Dentro |
|---|---|
| `capabase_core/src/cobro/mercadopago.ts` | sí (§4 fila 1): solo el JSDoc y valor de `estadoAnulacion` y la línea de `cerrarCancelacion`; `anular`, `cambiar`, `cancelar`, `reanudar` (`"paused"`, `"authorized"`) y `estadoSuscripcionCancelada` intactos (NO respetado) |
| `capabase_core/test/cobro-mercadopago.test.ts` | sí: asserts a `"cancelled"` y `describe` «#165» con C2, C3, C4, C7 |
| `capabase_core/test/cobro-cambios.test.ts` | sí: líneas 454 y 585 |
| `capabase_core/test/cobro-baja-viva.test.ts` | sí: línea 172 |
| `capabase_core/test/cobro-contratar-viva.test.ts` | sí: línea 198 |
| `capabase_core/test/cobro-suscripcion-viva.test.ts` | sí: línea 325 |
| `capabase_core/test/integracion-cobro.test.ts` | sí: línea 458, secuencia `["paused", "authorized", "paused", "cancelled"]` |
| `capabase_core/test/integracion-cobro-seguro.test.ts` | sí: doble (138-142), asserts 347 y 451, caso C8 |

Fuera del alcance: ninguno. No toca `lemonsqueezy.ts`, `flow.ts`, `manual.ts`, la Spec (`docs/_md/**`), el apunte
`capa_estructura_sass/referencias/mercadopago-suscripciones.md` ni los documentos de diseño (todos siguen con
`"canceled"` en el texto: P1 de la spec queda para el responsable, como dice §7).

## Reglas duras
- `reglas-proyecto`: cambio en el núcleo con prueba en `capabase_core/test/` (sí); la suite del jurídico sigue en verde
  (226 tests); ninguna prueba nueva muta con cookie (RO-118 no aplica); nombres en español en `src/cobro` (carpeta
  no inglesa) respetados; ningún texto de pantalla ni mensaje nuevo (el error sigue siendo el canónico de `llamar`).
- Seguridad: nada de `.data/`, `.env*` ni `idea_base/` en el diff (`git diff --name-only` filtrado por
  `docs/_md|.claude|.github|CLAUDE.md|referencias|package.json|pnpm-lock` → vacío); sin secretos (CE2); C7 prueba
  que el error no filtra token ni secreto.
- `plataforma-datos`: la máquina de estados de la cuenta no se toca (`plataforma/suscripciones.ts` fuera del diff).
- `stack-app`: sin cambios en `railway.json`, despliegue, Doppler ni Sentry.
- Intocables (R4): carpeta de la Spec y mapa intactos; `pnpm spec:check` → «spec-mapa.md al día · 127 archivos · 0 errores».

## Comandos que corrí (nube, `node_modules` presente)
| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 165` | CE1 OK · CE2 OK · CE3 OK · carril `sin-ui` · CUMPLE |
| `TZ=UTC pnpm test` | código 0 · 4 paquetes, 2231 tests, 0 fallos |
| `pnpm typecheck` | código 0 (4 paquetes) |
| `pnpm lint` | código 0 · 0 errores, 7 avisos preexistentes en `capausuario_nicho_juridico` (archivos fuera del diff) |
| `pnpm spec:check` | código 0 |
| `npx vitest run` de los 4 archivos de prueba con `--reporter=verbose` | 121 tests ✓, con los 14 casos que nombran C2–C4, C7, C8 y C10 |
| Los grep de C1, C5, C6, C8 y C9 | salida copiada en la tabla |
| `pnpm build` | no corrido: el diff no toca páginas ni configuración (solo código del núcleo y sus pruebas) |

## FAIL
Ninguno.

## Observaciones (no son FAIL)
- El apunte `capa_estructura_sass/referencias/mercadopago-suscripciones.md:34` y la Spec (RF-24) siguen diciendo
  `status: "canceled"`: la spec lo deja fuera del alcance (P1) y lo corrige el responsable en un cambio aparte.
