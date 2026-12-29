VEREDICTO: PASA

# Auditoría ciega · tarea 89 · vuelta 3

- Commit auditado: `a0a7262` (rama `fabrica/89-terminos-privacidad-textos-portada`) · base `origin/dev` = `07f1b52` (mezcla del PR #85, tarea #82) · 2026-12-29T20:08Z.
- Diff medido con `git diff origin/dev...HEAD -- . ':(exclude).fabrica'`: 10 archivos, 382 inserciones, 49 borrados.
- Leído de la carpeta de la tarea: solo `01-spec.md` y mis `08-*` de la vuelta 1. Nada de los informes 00–07 ni de `issue.md`.
- Desde la vuelta 1 la rama mezcló `dev` (que ya traía #82) y tuvo dos vueltas más; las tres tocaron solo `capausuario_nicho_juridico/lib/legal.ts` (ver C11).

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `capausuario_nicho_juridico/lib/legal.ts:24-26` (`version: "0.2"`, `fecha: "2026-12-29"`, `preliminar: true`); `legal.test.ts:31` espera `"2026-12-29"`. vitest: `✓ C1 · versión 0.2 en borrador`, `✓ C27 · textos de partida en borrador` |
| C2 | OK | 19 títulos de `terminos` y 11 de `privacidad` en el orden de la spec (`legal.test.ts:81-116`; el Anexo A y el archivo coinciden en todos los títulos, ver C11). La página usa el componente existente `capa_estructura_sass/src/publico/pagina-condiciones.tsx:40-43` (`Versión ${version} · ${formatoFechaLarga(fecha)}` y «Versión preliminar»); `formatoFechaLarga` (`src/lib/formato.ts:24-32`) formatea una fecha solo-día en UTC, así «2026-12-29» sale «29 de diciembre de 2026». vitest: `✓ C2 · secciones en orden`; `condiciones.test.tsx` `✓ C13 · página de términos o privacidad` (archivo sin cambios) |
| C3 | OK | `DATOS_EMPRESA` con los cinco `______` en `legal.ts:15-21`, incluido en las dos secciones de apertura (`legal.ts:32`, `:176`). vitest: `✓ C3 · datos en blanco y sin proveedores` (regex literal de la spec en `legal.test.ts:119-120`). Mi grep UTF-8 de `!`/`¡` sobre las líneas agregadas del diff solo encuentra aserciones `!` de TypeScript en tests |
| C4 | OK | `legal.ts:227` «24 meses si no lo cambia»; `pack.ts:909` `defaultRetentionDays: 730`; `lib/retencion.ts:27` `{ value: 730, label: "24 meses" }`. vitest: `✓ RF-77 · C35 · la política dice qué se borra en la carpeta externa`, `✓ C23 · los textos públicos cuentan lo que hace la retención` (C19 y C20 también en verde) |
| C5 | OK | `legal.ts:238` «La baja no borra los archivos que la app dejó en tu carpeta de OneDrive o Google Drive». vitest: `✓ RF-77 · C35` (`retencion.test.ts:98`) |
| C6 | OK | `legal.ts:97` «ese mismo día, a los 3 días y a los 7 días» y «Durante 10 días»; `capabase_core/src/cobro/morosidad.ts:37` `const DIAS_GRACIA = 10;`, `:39` `const DIAS_AVISO = [7, 3];` con el comentario «el 0 sale al entrar». `morosidad.ts` no está en el diff. vitest: `✓ C6 · atraso en el pago calza con la morosidad` |
| C7 | OK | `legal.ts:24` `version: "0.2"`. vitest: `✓ C7 · la versión nueva pide aceptar otra vez`; `capabase_core/test/terminos.test.ts` `✓ C4 · versión cambiada no abre sesión`, `✓ C5 · aceptar al volver a entrar` (archivo sin cambios, 12/12 en verde) |
| C8 | OK | `pack.ts:492` tagline, `:498` `venta.titulo`, `:538-542` tercer ítem del resguardo, los tres literales exactos; `preguntas-frecuentes.tsx:10` y `:21` las dos respuestas nuevas. `git grep -n -e 'listas para firmar' -e 'listas en minutos' -e 'la baja los borra' -e 'exportar todo' -e 'transferencia con factura' -- capausuario_nicho_juridico/lib/pack.ts capausuario_nicho_juridico/lib/legal.ts capa_estructura_sass/src/publico/preguntas-frecuentes.tsx ':(exclude).fabrica'` → sin salida (exit 1). vitest: `✓ C8 · portada sin promesas que el código no cumple`, `✓ C9 · preguntas frecuentes` |
| C9 | OK | `tarjeta-plan.tsx:25` `totalConIva = plan.precioTotal?.trim() ?? ""`; `:57-59` la línea solo con `tienePrecio && totalConIva !== ""`, después de «Por mes» (`:55`), con `formatoCLP` (`:7`); ningún `Number(` en el archivo (grep exit 1). vitest: `✓ C9 · total con IVA en la tarjeta` (59381, 60000, sin precio, sin `precioTotal`, `precioTotal` `""`, `precioUsd`), `✓ C25 · la tarjeta pública sigue con + IVA`, `✓ C21 · precios en dólares` |
| C10 | OK | `git grep -n -E 'whitespace-nowrap|min-w-|w-\[' -- capa_estructura_sass/src/publico/tarjeta-plan.tsx ':(exclude).fabrica'` → sin salida (exit 1). La línea nueva usa `text-sm text-muted-foreground tabular-nums` (`tarjeta-plan.tsx:58`). Las fotos del robot a 375 px no las leo (son del PR) |
| C11 | OK (con la skill) | El comando del Anexo A **da dos líneas** (`196a197`, `204a206`, exit 1): `legal.ts:197` y `:206`, los dos párrafos de #82 sobre el aviso al sitio de ventas. No los agrega esta tarea: `dev` ya los tenía en su `legal.ts` 0.1 (líneas `-` 78, 79 y 85 del diff; el párrafo de `:197` es línea de contexto, idéntico al de `dev`; `:206` es la frase de la línea 85 de `dev` en párrafo propio). El código de `dev` hace lo que dicen (`capabase_core/src/embudo/conversion.ts:9` cuerpo `{ saas, evento, plan?, idExterno, email, token, privacidadAceptadaEn }`, `:27` eventos cuenta creada / plan contratado / cancelada) y `dev` trae la prueba `capausuario_nicho_juridico/lib/legal.test.ts` (#82 · C15) que los exige. Quitarlos para calzar con el Anexo A dejaría «Para qué los usamos» y «Quién más los procesa» con listas que el código desmiente —lo que prohíbe `reglas-proyecto` §Mensajes, que gana sobre la spec— y el gate rojo. La spec §8 ya lo preveía («el issue la deja al PR de #82 si ese aviso entra a `dev`»). Fuera de esas dos líneas, Anexo A y archivo son idénticos; termina con `\n` (`od -c` → `\n`) |
| C12 | OK | `capausuario_nicho_juridico/components/app/privacidad.tsx:54` es el primer `<li>` del archivo, con el literal exacto; `grep 'solo los ve tu estudio'` → exit 1. vitest: `✓ C12 · compromiso de privacidad con el ingreso de soporte` |

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 89`)

```
CE1 OK · 51 archivos, todos en la spec o en .fabrica/tareas/89/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```

CE4 no aplica: el diff no toca `plantillas/produccion/**`. Los avisos `[tamano]` y `[ruta] docs/aprendizajes.md:312` de `brain:check` son de archivos que no están en el diff.

## Alcance

| Archivo del diff | §4 | Dentro |
|---|---|---|
| `capausuario_nicho_juridico/lib/legal.ts` | sí | dentro (Anexo A + las dos líneas de #82 que `dev` ya traía, ver C11) |
| `capausuario_nicho_juridico/lib/pack.ts` | sí | dentro: solo tagline, `venta.titulo` y tercer ítem (`+10/-6`) |
| `capausuario_nicho_juridico/components/app/privacidad.tsx` | sí | dentro: una línea |
| `capa_estructura_sass/src/publico/preguntas-frecuentes.tsx` | sí | dentro: dos respuestas |
| `capa_estructura_sass/src/publico/tarjeta-plan.tsx` | sí | dentro: línea del total y su comentario |
| `capausuario_nicho_juridico/legal.test.ts` | sí | dentro |
| `capausuario_nicho_juridico/lib/retencion.test.ts` | sí | dentro: solo «RF-77 · C35»; C19, C20 y C23 intactos |
| `capausuario_nicho_juridico/venta.test.ts` | sí | dentro: C2 y C3 intactos, C8 agregado |
| `capa_estructura_sass/src/publico/precios.test.tsx` | sí | dentro |
| `capa_estructura_sass/src/publico/tarjeta-plan-total.test.tsx` | sí (crear) | dentro |

Nada del alcance NO aparece en el diff: `git diff --name-only origin/dev...HEAD -- docs/_md '**/CLAUDE.md' .claude .github plantillas capabase_core docs/brain ':(exclude).fabrica'` → vacío. Tampoco `selector-de-planes.tsx`, `capa_estructura_sass/v0/**` ni `0*.md`.

## Reglas duras

- **Spec (`docs/_md/`), `CLAUDE.md`, `.claude/`, `.github/`, `capabase_core/`:** fuera del diff (R4 intacto). `spec:check` en verde.
- **Texto legal solo promete lo que el código hace** (`reglas-proyecto` §Mensajes): 14 días de prueba (`plataforma/suscripciones.ts`), avisos día 0/3/7 y gracia 10 (`cobro/morosidad.ts:37-39`), soporte 30 minutos en solo lectura con motivo (`plataforma/soporte.ts`), enlace 90 días (`seguimiento/enlaces.ts`), correos por asociar 30 días (`entrada/correo-entrada.ts`), retención 730 días (`pack.ts:909`), aviso al sitio de ventas con correo, plan, id y fecha de aceptación (`embudo/conversion.ts:9,131`). Los compromisos que ejecuta una persona (S2) van bajo «Versión preliminar» como P1 del responsable, según la spec.
- **Sin proveedores ni modelos de IA en textos visibles:** C3 lo mide; en las líneas agregadas del diff ningún nombre de proveedor fuera de comentarios de código (grep exit 1).
- **Español sobrio, sin exclamaciones ni emojis:** grep UTF-8 sobre lo agregado → solo `!` de TypeScript en tests.
- **Regla D:** no aplica (sin mutaciones ni botones nuevos).
- **Secretos, `.env*`, `.data/`, `idea_base/`:** nada en el diff (CE2 OK; `--stat`).
- **Montos:** `formatoCLP(totalConIva)` sobre el texto canónico del servidor; sin `Number(` ni suma en pantalla.
- **ADR-009 / ADR-010:** ninguna plantilla `fixed` tocada; datos ausentes en `______`.

## Comandos que corrí (nube, `node_modules` presentes; `TZ=UTC` en test)

| Comando | Resultado |
|---|---|
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0 · 0 errores · 7 warnings `no-unused-vars` (`_m`) en tests del jurídico fuera del diff |
| `TZ=UTC pnpm test` | exit 0 · core 124 archivos / 1489 pruebas · estructura 66 / 338 · genérico 6 / 14 · jurídico 44 / 180 · 0 fallos |
| `pnpm test:hooks` | exit 0 · 1052 tests, 1025 pass, 0 fail, 27 skipped |
| `pnpm brain:check` | exit 0 (avisos `[tamano]` y `[ruta]` preexistentes, fuera del diff) |
| `pnpm spec:check` | exit 0 · 126 archivos · 0 errores · 0 avisos |
| `pnpm build` | exit 0 · `capausuario_nicho_juridico build: Done` |
| `node scripts/fabrica/alcance.mjs verificar 89` | CUMPLE (arriba) |
| `node scripts/fabrica/riesgo.mjs origin/dev HEAD` | `nivel: bajo`, 239 líneas de código, 192 de tests |
| vitest verbose de los archivos citados | jurídico 17/17 · estructura 30/30 · core `terminos.test.ts` 12/12 (nombres en la tabla) |

## Observaciones (no afectan el veredicto)

- **C11 y el Anexo A:** la spec fija como criterio un archivo entero «idéntico línea por línea» y en paralelo #82 cambió ese mismo archivo en `dev`. Al mezclar `dev`, el Anexo A quedó viejo y solo el redactor puede corregirlo; el constructor resolvió conservando lo de #82, que es lo que la skill exige. Lección para `spec-factory`: un criterio de identidad con un anexo literal debe decir de qué commit de `dev` parte y admitir lo que `dev` ya traiga de otras tareas, o el director relanza al redactor tras un conflicto con `dev`.
- Los `git grep` de C8 y C10 no corren tal cual en esta etapa: la ceguera exige `':(exclude).fabrica'` al final (lo mismo que anoté en la vuelta 1). `git show origin/dev:<ruta>` también está bloqueado; lo que necesitaba de `dev` lo saqué de las líneas `-` del diff.
- `riesgo.mjs 89` sin `<base> <head>` responde «alto» por uso incorrecto; con `origin/dev HEAD` da bajo.
