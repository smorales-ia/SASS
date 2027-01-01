VEREDICTO: PASA

# Auditoría ciega · tarea 123 · vuelta 1

- Rama: `fabrica/123-cobro-volver-contratar-pago-manual` · HEAD `fddd7d5` · base `origin/dev` `fef1ff1` (merge-base = `origin/dev`).
- Diff medido: `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 2 archivos, +332 / −12.
- Leído de la carpeta de la tarea: solo `01-spec.md`. No se leyó `issue.md`, `contexto.md`, `00`–`07` ni `estado.json`.

## Criterios

| Criterio | Resultado | Evidencia |
|---|---|---|
| C1 · desde impago tras pago manual se anula la viva antes de crear la nueva | OK | `capabase_core/src/cobro/contratar.ts:81-84` (`vivaPorAnular` → `anularAnteriores(..., viva?.id)` antes de `iniciar` en `:85`); `:110-116` elige por `suscripcionViva` y `pasarelaDeSuscripcion`, no por `sus.proveedor`. Prueba `capabase_core/test/cobro-contratar-viva.test.ts:208-224` mide orden `[GET pre-1, PUT pre-1, POST]`, cuerpo `{status:"canceled"}`, `pre-1` `pagado+anulado`, `pre-2` sin `anulado`, `planProximo` `profesional`. Vitest verbose: `✓ C1 · desde impago tras un pago manual se anula la suscripción viva antes de crear la nueva` |
| C2 · falla la anulación → 502 sin crear la nueva; reintento la completa | OK | `contratar.ts:131-138` (502 `PROVEEDOR_CAIDO`, sin `iniciar`); `PROVEEDOR_CAIDO` = «No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos.» (`cobro/morosidad.ts:59`). Prueba `:226-247`: 502 con cuerpo literal, sin `POST /preapproval`, suscripción `toEqual(antes)`, reintento `[GET, PUT, POST]`. `✓ C2 …` |
| C3 · pasarela desconocida o distinta (incl. elegido `manual`) → 409 sin efectos | OK | `contratar.ts:82` `if (viva && viva.pasarela !== elegido.id) throw new HttpError(409, ANTERIOR_EN_REVISION)` antes de `anular`/`iniciar`/`anotarIntento`/`fijarPlanProximo`/`emitir`; texto literal en `:44`. Prueba `:249-275`: tres variantes (a desconocida, b `flow`, c elegido `manual`), `hechas = []`, suscripción igual, 0 avisos `operador_pago_manual`. `✓ C3 …` |
| C4 · sin `suscripcionExterna` no hay anulaciones | OK | `contratar.ts:112` (`!id` → `undefined`). Prueba `:277-297`: (a) 200 redirigir, solo `POST /preapproval`; (b) 200 `instrucciones` «Te contactaremos para coordinar el pago.», sin peticiones, 1 aviso; `planProximo` `profesional` en ambas. `✓ C4 …` |
| C5 · ya cancelada en pasarela o ya anulada no se vuelve a anular | OK | `contratar.ts:112` (`!suscripcionViva(sus)` excluye `suscripcionExternaCancelada`), `:114-115` (`yaAnulada`). Prueba `:299-320`: ambas variantes 200 y solo `POST /preapproval`. `✓ C5 …` |
| C6 · batería RF-18 + contratar de #63/#65/#92 + la nueva, código 0 | OK | `TZ=UTC pnpm --filter @capabase/core exec vitest run test/cobro-contrato.test.ts test/cobro-contrato-moneda.test.ts test/cobro-mercadopago.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/cobro-manual.test.ts test/integracion-cobro-seguro.test.ts test/cobro-suscripcion-viva.test.ts test/cobro-contratar-viva.test.ts` → `Test Files 9 passed (9) · Tests 181 passed (181)` · exit 0 |
| CE1 · solo archivos de §4 + carpeta de la tarea | OK | `alcance.mjs verificar 123`: `CE1 OK · 23 archivos, todos en la spec o en .fabrica/tareas/123/` |
| CE2 · sin secretos en líneas agregadas | OK | `CE2 OK · ninguna línea agregada calza con un patrón de secreto` (los valores del test son `token-falso-de-prueba` / `secreto-falso-de-prueba`) |
| CE3 · `brain:check` sin errores | OK | `CE3 OK · brain:check sin errores` (avisos `[tamano]` en `.claude/agents/*.md`, preexistentes y fuera del diff) |
| CE4 · plantillas de producción | N/A | el diff no toca `plantillas/produccion/**` |

Salida literal de `node scripts/fabrica/alcance.mjs verificar 123`:

```
CE1 OK · 23 archivos, todos en la spec o en .fabrica/tareas/123/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

## Alcance (archivo del diff → dentro / fuera)

| Archivo | §4 | Veredicto |
|---|---|---|
| `capabase_core/src/cobro/contratar.ts` | modificar | dentro |
| `capabase_core/test/cobro-contratar-viva.test.ts` | crear | dentro |

Alcance NO comprobado en el código:
- Fuera de `suspendida (impago)` no se anula la pagada: `contratar.ts:112` devuelve `undefined` para otro estado o motivo; `cobro-mercadopago.test.ts` («#63 RF-21 · C13») sigue en verde (C6).
- Intentos sin pagar de otro proveedor: `contratar.ts:128-130` conserva la regla de hoy (solo los del `proveedorId` elegido); no hay 409 por ellos.
- `plataforma/suscripciones.ts`, `cobro/cambios.ts`, `cobro/baja.ts`, `cobro/aplicar.ts`, adaptadores, `contrato.test-kit.ts`, `src/api/**`, `capa_estructura_sass/`: ausentes del diff.
- Lemon Squeezy viva y elegida: `viva.pasarela === elegido.id` → sin 409; `anular` ausente → sin anulación (como hoy, P1).
- Los datos tras anular no se sueltan: `contratar.ts` no borra `suscripcionExterna`; solo llama `marcarAnulado`, `anotarIntento`, `fijarPlanProximo`.

## Reglas duras

- **Spec (`docs/_md/`), `docs/brain/`, `CLAUDE.md`, `.claude/`, `.github/`, `scripts/`, `package.json`, lockfile:** `git diff --stat origin/dev...HEAD -- <esas rutas>` vacío → intactos.
- **`plataforma-datos`:** la suscripción se escribe solo por `deps.suscripciones.marcarAnulado/anotarIntento/fijarPlanProximo` (`contratar.ts:90,92,138`), que viven en `plataforma/suscripciones.ts`; ese archivo no cambia.
- **`reglas-proyecto` §Mensajes:** 409 nuevo literal de la spec (`contratar.ts:44`), español sobrio, sin exclamaciones; 502 con la constante del núcleo, el detalle de la pasarela solo va a `console.error` (`:135`). Cambio del núcleo con prueba en `capabase_core/test/` (§Qué mira cada agente). Datos inventados (RO-86: «Empresa Prueba», `11.111.111-1`, dominios `.test`). RO-99: `limpiar()` vacía peticiones y espía de correos tras preparar cada caso (`test:149-153,174`).
- **`stack-app`:** sin pantallas ni configuración de despliegue en el diff.
- **Secretos / `.env*` / `idea_base/`:** nada en el diff.

Observaciones que no cambian el veredicto:
- `reglas-proyecto` dice «código en inglés»; el archivo y todo el núcleo usan identificadores en español (`contratar`, `anularAnteriores` ya existían en `origin/dev`). La tarea sigue la convención vigente del archivo; es deuda preexistente, no de este cambio.
- `pnpm lint` termina 0 con 7 warnings `no-unused-vars` en `capausuario_nicho_juridico/**` (fuera del diff); `@capabase/core` lint sin avisos.

## Comandos corridos por mí (nube, `node_modules` presente)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 123` | CUMPLE · exit 0 (salida arriba) |
| `pnpm typecheck` | 4 paquetes `tsc --noEmit` Done · exit 0 |
| `pnpm lint` | 0 errors, 7 warnings (preexistentes, fuera del diff) · exit 0 |
| `TZ=UTC pnpm test` | core 130 archivos / 1543 tests; capa_estructura_sass 69 / 348; genérico 6 / 14; jurídico 44 / 180 · todos passed · exit 0 |
| `pnpm test:hooks` | 1052 tests, 1025 pass, 0 fail, 27 skipped · exit 0 |
| `pnpm brain:check` | exit 0 (avisos `[tamano]` preexistentes) |
| `pnpm spec:check` | mapa al día (sha d3491f382fae33e1) · 126 archivos · 0 errores · exit 0 |
| C6 (ver tabla) | 9 archivos / 181 tests passed · exit 0 |
| `vitest run test/cobro-contratar-viva.test.ts --reporter=verbose` | 5/5 ✓ con los títulos exactos de la spec |
| `pnpm build` | no corrido: el diff no toca páginas ni configuración (solo `capabase_core/src/cobro/contratar.ts` y un test) |

## FAIL

Ninguno.
