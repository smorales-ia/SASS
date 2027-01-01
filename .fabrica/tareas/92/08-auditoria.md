VEREDICTO: PASA

# Auditoría ciega · tarea 92 · vuelta 1

Diff medido: `git fetch origin dev` y `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` (18 archivos, 975+/28−). Rama `fabrica/92-cobro-suscripcion-viva-corte`, HEAD `857a95b`, árbol limpio. Leí solo `01-spec.md` de la carpeta de la tarea.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 92`)
```
CE1 OK · 43 archivos, todos en la spec o en .fabrica/tareas/92/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```
CE4 no aplica (el diff no toca `plantillas/produccion/**`).

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `capabase_core/src/cobro/contratar.ts:38,61` (409 `SUSPENDIDA_POR_OPERADOR` tras el perfil y antes de anular/`iniciar`); test «C1 · suspendida por el operador no contrata con Mercado Pago» ✓ (compara la suscripción entera con `toEqual(antes)`, `llamadas` vacías, sin `operador_pago_manual`) |
| C2 | OK | mismo 409 sin depender del proveedor; test «C2 · suspendida por el operador no contrata con cobro manual» ✓ |
| C3 | OK | la consola no toca la pasarela (sin cambios en suspender); test «C3 · suspender no toca la pasarela» ✓ |
| C4 | OK (ver nota) | test «C4 · el pago manual conserva la suscripción viva» ✓: `activa`, `proveedor` `manual`, `suscripcionExterna` `pre-1`, sin `fetch`. **Nota:** la spec dice «responde 200» y la ruta responde **201** desde antes (`origin/dev:capabase_core/src/api/handler.ts:826`, `accionEmpresa("payments", 201)`); el handler está en «Alcance NO» de la propia spec, así que es un error de la spec sobre el comportamiento vigente, no del cambio |
| C5 | OK | `cambios.ts:74-77` `proveedorDe` por `suscripcionViva`/`pasarelaDeSuscripcion`; test «C5 · cancelar tras un pago manual llega a la pasarela» ✓ (`PUT /preapproval/pre-1 {status:"paused"}`, `cancelarAlFinal: true`) |
| C6 | OK | test «C6 · cambiar de plan tras un pago manual llega a la pasarela» ✓ (`transaction_amount` = total con IVA de `empresa`, `planProximo: "empresa"`) |
| C7 | OK | test «C7 · reanudar tras un pago manual llega a la pasarela» ✓ (`status: "authorized"`, sin `cancelarAlFinal`) |
| C8 | OK | `cambios.ts:151` el cierre usa `proveedorDe`; test «C8 · el cierre de la cancelación tras un pago manual llega a la pasarela» ✓ (`status: "canceled"`, `suspendida (cancelacion)`) |
| C9 | OK | `cambios.ts:80,117` `cobraPorPasarela` (S9); test «C9 · plan a convenir con suscripción viva» ✓ (409 literal, sin `fetch`, suscripción igual) |
| C10 | OK | sin `suscripcionExterna` `proveedorDe` cae en `sus.proveedor` → `null`; test «C10 · sin suscripción externa cancelar no llama a nadie» ✓ |
| C11 | OK | test «C11 · la pasarela caída no cancela a medias» ✓ (500, cuerpo sin «detalle interno» ni «Mercado Pago», sin `cancelarAlFinal`) |
| C12 | OK | `morosidad.ts:255-275` sincroniza una vez y después `entrarEnMora` con `pasarelaVencida` releído en el `update`; test «C12 · pasarela vencida hace 13 días entra en mora» ✓ (un solo `GET /preapproval/search?external_reference=<oid>`, `pago_pendiente`, `morosaDesde` = ahora, `motivoMora` «no recibimos el pago del período», correo «No pudimos cobrar tu plan» al admin, aviso `operador_cobro_vencido` al operador con asunto «Cobro automático sin pago»; la corrida siguiente no repite) |
| C13 | OK | `morosidad.ts:156` comparación estricta `<`; test «C13 · a los 11 y a los 12 días no cambia» ✓ (incluye gemelo: 12 d + 1 ms sí entra) |
| C14 | OK | test «C14 · la sincronización trae el pago y no hay mora» ✓ (`periodoFin` > ahora, sin avisos) |
| C15 | OK | `morosidad.ts:260-263` `continue` tras fallo de sincronizar; test «C15 · sin sincronización no hay mora» ✓ (`errores` ≥ 1) |
| C16 | OK | `grep -n "DIAS_ESPERA_PASARELA = 12" capabase_core/src/cobro/morosidad.ts` → `55:export const DIAS_ESPERA_PASARELA = 12;` (una línea); el comentario previo (líneas 51-54) contiene «reintentos» |
| C17 | OK | `avisos/catalogo.ts:66`, `avisos/textos.ts:106-109`; test «C17 · aviso a los operadores en el catálogo» ✓ (`toEqual` del objeto completo) |
| C18 | OK | `plataforma/suscripciones.ts:79-81` `cobroAutomaticoActivo`, `plataforma/consola.ts:154`; test «C18 · el detalle dice si hay cobro automático» ✓ (a=true, b=false tras `suscripcion_cancelada`, c=false; además S8 con `cancelarAlFinal`) |
| C19 | OK | `detalle-empresa.tsx:342,413` `advertencia={cobroAutomatico ? … : undefined}`; `dialogo-accion.tsx:78` lo pinta en `role="note"`; test «C19 · con cobro automático los diálogos avisan» ✓ (botones «Suspender» y «Registrar pago») |
| C20 | OK | test «C20 · sin cobro automático no hay aviso» ✓ |
| C21 | OK | `git diff origin/dev...HEAD -U0 -- capa_estructura_sass/src/plataforma/detalle-empresa.tsx ':(exclude).fabrica' \| grep '^+' \| grep -E 'w-\[\|min-w-\[\|whitespace-nowrap'` → sin coincidencias (exit 1) |
| C22 | OK | `cobro/baja.ts:26,30` `suscripcionViva` + `pasarelaDeSuscripcion`; test «C22 · la baja tras un pago manual cancela la suscripción viva» ✓ (mismas llamadas que la referencia con `proveedor` `mercadopago`; `habiaEmpresa === true` en el momento del `PUT`) |
| C23 | OK | test «C23 · la pasarela caída no deja borrar» ✓ (502, `error` = `BAJA_PASARELA_CAIDA` importada, sin texto de la pasarela, empresa/personas/suscripción intactas) |
| C24 | OK | `suscripciones.ts:64-71` `pasarelaDeSuscripcion` → `undefined` sin marca, sin intento y `proveedor` `manual`; test «C24 · sin saber la pasarela no hay baja» ✓ (409 literal, sin `fetch`) |
| C25 | OK | test «C25 · la pasarela de la suscripción no es la elegida» ✓ (app rearmada con `CAPABASE_COBRO` vacío, 409, intacta) |
| C26 | OK | test «C26 · sin suscripción externa la baja no llama a nadie» ✓ (200 `{ok:true}`, cookie borrada, `orgs`/`users`/`suscripciones` vacíos) |
| C27 | OK | `TZ=UTC pnpm --filter @capabase/core exec vitest run test/cobro-contrato.test.ts test/cobro-contrato-moneda.test.ts test/cobro-mercadopago.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts` → `Test Files 5 passed (5) · Tests 124 passed (124)`, exit 0 |

## Alcance (archivo del diff → dentro / fuera)
Todos dentro de §4 (CE1 OK): `capa_estructura_sass/src/plataforma/cobro-automatico.test.tsx` (crear), `capa_estructura_sass/src/plataforma/detalle-empresa.tsx`, `capabase_core/src/avisos/catalogo.ts`, `capabase_core/src/avisos/textos.ts`, `capabase_core/src/cobro/baja.ts`, `capabase_core/src/cobro/cambios.ts`, `capabase_core/src/cobro/contratar.ts`, `capabase_core/src/cobro/morosidad.ts`, `capabase_core/src/plataforma/consola.ts`, `capabase_core/src/plataforma/suscripciones.ts`, `capabase_core/src/types.ts`, `capabase_core/test/avisos-catalogo.test.ts`, `capabase_core/test/avisos-preferencias.test.ts`, `capabase_core/test/avisos-textos.test.ts`, `capabase_core/test/cobro-baja-viva.test.ts` (crear), `capabase_core/test/cobro-manual.test.ts`, `capabase_core/test/cobro-suscripcion-viva.test.ts` (crear), `capabase_core/test/integracion-cierre5.test.ts`.
«Alcance NO» respetado: ningún archivo de `capabase_core/src/api/**`, de los adaptadores, de `cobro/aplicar.ts`, de `contrato.test-kit.ts` ni de `docs/_md/`. `cobro-morosidad*.test.ts` e `integracion-cobro.test.ts` no se tocaron y siguen en verde (la spec los marcaba «solo si»).

## Reglas duras
- Spec (`docs/_md/`), `docs/brain/`, `CLAUDE.md`, `.claude/`, `.github/`, `package.json`/lockfile: sin cambios en el diff (R4 OK).
- `plataforma-datos`: los estados los sigue cambiando solo `plataforma/suscripciones.ts` (`entrarEnMora` desde `morosidad.ts` pasa por él). La marca nueva `proveedorSuscripcion` dice qué la escribe (`pagoConfirmado`, `suscripciones.ts:236,245`) y qué la borra (`:257`, junto a `suscripcionExterna`); único punto de borrado de `suscripcionExterna` en `src/` (Grep). OK.
- `reglas-proyecto` §Mensajes: textos nuevos literales del issue según la spec, en español, sin exclamaciones, tuteo; el 500 de C11 y el 502 de C23 no llevan texto de la pasarela (medido en los tests). La UI no nombra proveedores de IA ni rubros. Regla D: los botones no cambian de texto (C19). OK.
- `reglas-proyecto` §Estructura: el cambio compartido va al núcleo; la pantalla no repite la regla (`cobroAutomatico` calculado en `consola.ts`). OK.
- `stack-app`: sin clases de ancho fijo en lo agregado (C21); el aviso usa el `advertencia` de `DialogoAccion` ya existente (sin componente nuevo). OK.
- Riesgo: alto por `capabase_core/src/cobro/**`, `src/plataforma/**` y `src/avisos/**` (`riesgo.reglas_proyecto`), como la spec anticipa; no toca `src/api/**` ni `src/engine/**`.

## Comandos que corrí (nube, `node_modules` presentes)
| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 92` | CE1–CE3 OK · CUMPLE |
| `pnpm typecheck` | 4 paquetes Done, exit 0 |
| `TZ=UTC pnpm test` | core 129 archivos / 1538 tests ✓ · estructura 69 / 348 ✓ · genérico 6 / 14 ✓ · jurídico 44 / 180 ✓ · exit 0 |
| C27 (batería RF-18) | 5 archivos / 124 tests ✓ · exit 0 |
| `pnpm test:hooks` | 1052 tests, 1025 pass, 0 fail, 27 skipped · exit 0 |
| `pnpm brain:check` | exit 0 (solo avisos `[tamano]` de agentes, preexistentes) |
| `pnpm spec:check` | mapa al día, 126 archivos, 0 errores · exit 0 |
| `pnpm lint` | 0 errores, 7 warnings preexistentes en tests del jurídico · exit 0 |
| `pnpm build` | core Done; genérico y jurídico «Compiled successfully» · exit 0 |
| vitest verbose de los 3 archivos nuevos + `cobro-manual.test.ts` | todos los nombres de «Verifica» presentes y ✓ |

## Observaciones (no son FAIL)
1. **C4 · 200 vs 201:** la spec fija «responde 200» para `POST plataforma/orgs/:id/payments`, pero la ruta devolvía 201 antes de esta tarea (`origin/dev`, `handler.ts:826`) y el handler está en «Alcance NO». La prueba espera 201 y lo anota. Corresponde corregir la spec, no el código.
2. `pasarelaVencida` (S4) mira `x.proveedor === elegido`: una cuenta pagada por Mercado Pago y luego a mano (`proveedor` `manual`) no entra por esta regla sino por `manualVencido`, tal como la spec define S4 (complemento de `manualVencido`). Coherente con la spec; lo dejo dicho porque es el punto donde «suscripción viva» (S1) y «cobro por pasarela» (S4) usan criterios distintos a propósito.
