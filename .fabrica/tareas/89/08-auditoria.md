VEREDICTO: PASA

# Auditoría ciega · tarea 89 · vuelta 1

- Commit auditado: `09aef3a` (rama `fabrica/89-terminos-privacidad-textos-portada`) · base `origin/dev` · 2026-12-29T18:27Z.
- Diff medido con `git diff origin/dev...HEAD -- . ':(exclude).fabrica'`: 10 archivos, 381 inserciones, 49 borrados.
- Leído de la carpeta de la tarea: solo `01-spec.md`. Nada de los informes 00–07.

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `capausuario_nicho_juridico/lib/legal.ts:24-26` (`version: "0.2"`, `fecha: "2026-12-29"`, `preliminar: true`); `legal.test.ts:31` espera `"2026-12-29"`. vitest verbose: `✓ C1 · versión 0.2 en borrador`, `✓ C27 · textos de partida en borrador` |
| C2 | OK | 19 títulos de `terminos` y 11 de `privacidad` en el orden de la spec (`legal.test.ts:81-116`, el Anexo A es idéntico al archivo, ver C11). vitest: `✓ C2 · secciones en orden`; `capa_estructura_sass/src/publico/condiciones.test.tsx` `✓ C13 · página de términos o privacidad` sin cambios (no está en el diff) |
| C3 | OK | `DATOS_EMPRESA` con los cinco `______` en `legal.ts:15-21`, incluido en las dos secciones de apertura (`legal.ts:32`, `:176`). vitest: `✓ C3 · datos en blanco y sin proveedores` (regex literal de la spec en `legal.test.ts:119-120`) |
| C4 | OK | `legal.ts:227` «24 meses si no lo cambia»; `pack.ts:909` `defaultRetentionDays: 730`; `lib/retencion.ts:27` `{ value: 730, label: "24 meses" }`. vitest: `✓ RF-77 · C35 · la política dice qué se borra en la carpeta externa`, `✓ C23 · los textos públicos cuentan lo que hace la retención` |
| C5 | OK | `legal.ts:238` «La baja no borra los archivos que la app dejó en tu carpeta de OneDrive o Google Drive». vitest: `✓ RF-77 · C35` (lo afirma en `retencion.test.ts:98`) |
| C6 | OK | `legal.ts:97` «ese mismo día, a los 3 días y a los 7 días» y «Durante 10 días»; `capabase_core/src/cobro/morosidad.ts:37` `const DIAS_GRACIA = 10;`, `:39` `const DIAS_AVISO = [7, 3];` y su comentario «el 0 sale al entrar». `morosidad.ts` no está en el diff. vitest: `✓ C6 · atraso en el pago calza con la morosidad` |
| C7 | OK | `legal.ts:24` `version: "0.2"`. vitest: `✓ C7 · la versión nueva pide aceptar otra vez`; `capabase_core/test/terminos.test.ts` `✓ C4 · versión cambiada no abre sesión`, `✓ C5 · aceptar al volver a entrar` (archivo sin cambios) |
| C8 | OK | `pack.ts:492` tagline, `:498` `venta.titulo`, `:538-542` tercer ítem del resguardo, los tres literales exactos de la spec; `preguntas-frecuentes.tsx:10` y `:21` las dos respuestas nuevas. `git grep -n -e 'listas para firmar' -e 'listas en minutos' -e 'la baja los borra' -e 'exportar todo' -e 'transferencia con factura' -- capausuario_nicho_juridico/lib/pack.ts capausuario_nicho_juridico/lib/legal.ts capa_estructura_sass/src/publico/preguntas-frecuentes.tsx ':(exclude).fabrica'` → sin salida (exit 1). vitest: `✓ C8 · portada sin promesas que el código no cumple`, `✓ C9 · preguntas frecuentes` |
| C9 | OK | `tarjeta-plan.tsx:25` `totalConIva = plan.precioTotal?.trim() ?? ""`; `:57-59` la línea solo con `tienePrecio && totalConIva !== ""`, después de «Por mes» (`:55`), con `formatoCLP` ya importado (`:7`); nada calcula el IVA en la pantalla. vitest: `✓ C9 · total con IVA en la tarjeta` (cinco casos: 59381, 60000, sin precio, sin `precioTotal`, `precioTotal` `""`, `precioUsd`), `✓ C25 · la tarjeta pública sigue con + IVA`, `✓ C21 · precios en dólares` |
| C10 | OK | `git grep -n -E 'whitespace-nowrap|min-w-|w-\[' -- capa_estructura_sass/src/publico/tarjeta-plan.tsx ':(exclude).fabrica'` → sin salida (exit 1). La línea nueva usa solo `text-sm text-muted-foreground tabular-nums` (`tarjeta-plan.tsx:58`). Capturas a 375 px: las del robot del PR, no las vi |
| C11 | OK | `diff <(awk '/^```ts$/{f=1;next} /^```$/{f=0} f' .fabrica/tareas/89/01-spec.md) capausuario_nicho_juridico/lib/legal.ts` → sin salida, exit 0. `tail -c 1 legal.ts \| od -c` → `\n` |
| C12 | OK | `capausuario_nicho_juridico/components/app/privacidad.tsx:54` es el primer `<li>` del archivo (`grep -n '<li'`) con el literal exacto; «solo los ve tu estudio» ya no está. vitest: `✓ C12 · compromiso de privacidad con el ingreso de soporte` |

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 89`)

```
CE1 OK · 35 archivos, todos en la spec o en .fabrica/tareas/89/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```

CE4 no aplica: el diff no toca `plantillas/produccion/**`. El aviso `[tamano]` de CE3 es de un archivo que no está en el diff (`.claude/agents/revisor-ux.md`), preexistente en `dev`.

## Alcance

| Archivo del diff | §4 | Dentro |
|---|---|---|
| `capausuario_nicho_juridico/lib/legal.ts` | sí (reemplazo por el Anexo A) | dentro |
| `capausuario_nicho_juridico/lib/pack.ts` | sí (tagline, venta.titulo, tercer ítem) | dentro: el diff cambia solo esas tres cosas (`+10/-6`), nada más del pack |
| `capausuario_nicho_juridico/components/app/privacidad.tsx` | sí | dentro: una sola línea |
| `capa_estructura_sass/src/publico/preguntas-frecuentes.tsx` | sí | dentro: dos respuestas |
| `capa_estructura_sass/src/publico/tarjeta-plan.tsx` | sí | dentro: línea del total y su comentario |
| `capausuario_nicho_juridico/legal.test.ts` | sí | dentro |
| `capausuario_nicho_juridico/lib/retencion.test.ts` | sí | dentro: solo «RF-77 · C35»; C19, C20 y C23 intactos |
| `capausuario_nicho_juridico/venta.test.ts` | sí | dentro: C2 y C3 intactos, C8 agregado |
| `capa_estructura_sass/src/publico/precios.test.tsx` | sí | dentro |
| `capa_estructura_sass/src/publico/tarjeta-plan-total.test.tsx` | sí (crear) | dentro |

Nada del alcance NO aparece en el diff: ni `capabase_core/`, ni `selector-de-planes.tsx`, ni `capabase_core/docs/PRIVACIDAD.md`, ni `docs/_md/`, ni `capa_estructura_sass/v0/**` ni `0*.md`.

## Reglas duras

- **Spec (`docs/_md/`) y `CLAUDE.md`:** no están en el diff (R4 intacto). `spec:check` en verde (mapa al día, 0 errores de referencias).
- **Texto legal solo promete lo que el código hace** (`reglas-proyecto` §Mensajes): contrasté yo los plazos y mecanismos del Anexo A con el código, no con la spec:
  14 días de prueba (`plataforma/suscripciones.ts:20`), avisos día 0/3/7 y gracia 10 (`cobro/morosidad.ts:37-39`), soporte 30 minutos en solo lectura con motivo (`plataforma/soporte.ts:2-3,21,41`), enlace de seguimiento 90 días (`seguimiento/enlaces.ts:41`), correos por asociar 30 días sin cuerpo (`entrada/correo-entrada.ts:14,85`), bloqueo de intentos (`auth/intentos.ts:10-17`), cerrar las demás sesiones (`api/handler.ts:542` `POST auth/sessions/close-others`), segundo factor (`auth/segundo-factor`), respaldo diario con retención de 14 + 8 semanas (`tareas/respaldo.ts:2-6`), bitácora 365 días / sesiones 30 días / contactos 12 meses / cobros hasta 6 años (`capabase_core/docs/PRIVACIDAD.md:83,87,88,91`), y lo que `deleteOrg` borra sin tocar la carpeta externa (`engine/capabase.ts:3974-3993`). Todo calza. Los compromisos que ejecuta una persona (S2: devoluciones, 30/60/15 días, 10 días hábiles) se publican bajo «Versión preliminar» y quedan como P1 para el responsable, como la spec dice; no es un FAIL de la tarea.
- **Sin proveedores ni modelos de IA en textos visibles:** C3 lo mide con la regex de la spec; «Lemon Squeezy» solo aparece en un comentario de código preexistente de `tarjeta-plan.tsx:20`, no en la pantalla.
- **Español sobrio, sin exclamaciones:** la línea nueva de `privacidad.tsx:54` y los dos textos de las preguntas frecuentes cumplen; en `legal.ts` lo afirma C3.
- **Regla D:** no aplica, el diff no toca mutaciones ni botones.
- **Secretos, `.env*`, `.data/`, `idea_base/`:** nada en el diff (CE2 OK; `--stat` arriba).
- **Montos:** `formatoCLP(totalConIva)` sobre el texto canónico del servidor; la pantalla no suma ni convierte a `Number`.
- **ADR-010 / ADR-009:** datos ausentes en `______`; no se toca ninguna plantilla `fixed`.

## Comandos que corrí (nube, `node_modules` presentes; `TZ=UTC` en test)

| Comando | Resultado |
|---|---|
| `pnpm typecheck` | exit 0 (`capabase_core`, `capa_estructura_sass`, `capausuario_nicho_generico`, `capausuario_nicho_juridico`: Done) |
| `pnpm lint` | exit 0 · 0 errores · 7 warnings `no-unused-vars` en tests del jurídico que no están en el diff |
| `TZ=UTC pnpm test` | exit 0 · core 123 archivos / 1462 pruebas · estructura 65 / 337 · genérico 6 / 14 · jurídico 43 / 179 · 0 fallos |
| `pnpm test:hooks` | exit 0 · 1052 tests, 1025 pass, 0 fail, 27 skipped |
| `pnpm brain:check` (vía `alcance.mjs verificar`) | sin errores (aviso `[tamano]` preexistente) |
| `pnpm spec:check` | exit 0 · mapa al día (sha `d3491f382fae33e1`) · 126 archivos · 0 errores |
| `pnpm build` | exit 0 · los dos nichos compilan y prerenderizan (`capausuario_nicho_juridico`: Done) |
| vitest verbose de los archivos citados en los Cn | 16 + 30 + 12 casos en verde (tabla arriba) |

## Observaciones (no afectan el veredicto)

- Los comandos `git grep` que la spec escribe en C8 y C10 no corren tal cual en esta etapa: el hook de ceguera (`.claude/hooks/ceguera.mjs`) los bloquea hasta agregar `':(exclude).fabrica'` al final. Los corrí con esa exclusión; el resultado es el mismo (acotan rutas fuera de `.fabrica`). Vale como lección para la skill `spec-factory`: los comandos de verificación con `git grep` deberían traer la exclusión desde la spec.
- C10 a 375 px lo verifico por el comando de clases y por la lectura del JSX; las fotos del robot del PR son apoyo que no leo.
