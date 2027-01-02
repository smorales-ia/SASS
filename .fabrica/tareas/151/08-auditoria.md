VEREDICTO: PASA

# Auditoría ciega · tarea 151 · vuelta 1

Rama `fabrica/151-terminos-privacidad-baja-descarga` (HEAD `578def0`) contra `origin/dev`. Leí solo `01-spec.md`, el brain por el índice, la Spec por el mapa (RF-55, §1.12) y el código. No leí `contexto.md`, `00`–`07`, `estado.json` ni el issue.

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `capausuario_nicho_juridico/lib/legal.ts:119` es el texto literal de la spec; `:120` es el párrafo «La baja borra del servicio…» sin cambios; la sección queda con 2 párrafos (diff `@@ -119,2 +119 @@`). `vitest run lib/legal.test.ts` › «C1 · la baja se hace desde Privacidad y es inmediata» ✓ |
| C2 | OK | `legal.ts:127` (terminos, índice 1) y `legal.ts:247` (privacidad, índice 2) son el mismo texto literal de la spec; las secciones siguen con 3 y 4 párrafos y los demás no cambian (el diff solo toca esas líneas en cada sección). Test «C2 · la descarga de todos los datos se hace desde Privacidad» ✓ |
| C3 | OK | `legal.ts:105`: «…no estuvo disponible por más de 24 horas seguidas por una causa nuestra…». Test «C3 · no disponible son más de 24 horas seguidas» ✓ |
| C4 | OK | `legal.ts:138`: texto literal con «salvo urgencia de seguridad o continuidad, en cuyo caso avisamos apenas se haga. Puedes oponerte, lo que equivale a cancelar tu plan con devolución de la parte no usada del período pagado.». Test «C4 · proveedor nuevo con excepción de urgencia» ✓ |
| C5 | OK | `legal.ts:153` usa `${SIN_DATO} UF` y `SIN_DATO = "______"` (seis guiones bajos, `legal.ts:12`): el texto resultante es el literal de la spec. «un mes del plan» ya no aparece en `legal.ts` (Grep: 0). Test «C5 · piso del tope en UF sin monto» ✓ |
| C6 | OK | `legal.ts:81`: «…y su total con IVA, o «A convenir», y sus límites…». Grep `-i` de `USD|US\$|dólar` en `legal.ts`: 0 coincidencias. «A convenir» coincide con `capa_estructura_sass/src/lib/formato.ts:43` (RN-07). Test «C6 · precio neto y total con IVA o A convenir, sin dólares» ✓ |
| C7 | OK | `legal.ts:248`: «…puedes reclamar ante la Agencia de Protección de Datos Personales o ante los tribunales.»; «cuando entre en funciones» no aparece en `legal.ts`. Test «C7 · reclamo ante la Agencia sin condición» ✓ |
| C8 | OK | `capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx:37` «Descargar todos los datos», `:51` «Dar de baja la cuenta»; `configuracion-marco.tsx:24` `{ etiqueta: "Privacidad", href: "/configuracion/privacidad", icono: Lock }`; `test -f capausuario_nicho_juridico/app/(app)/configuracion/privacidad/page.tsx` → existe. Test «C8 · la baja y la descarga existen en Configuración → Privacidad» ✓ |
| C9 | OK | Test «C9 · versión, borrador y plazos que no cambian» ✓ (version 0.2, fecha 2026-12-29, preliminar true, los 8 plazos y «Razón social: ______» / «Correo de contacto: ______»). `git diff --unified=0 origin/dev...HEAD -- capausuario_nicho_juridico/lib/legal.ts ':(exclude).fabrica'`: 9 líneas con un solo `-`, hunks `@@ -81`, `-105`, `-119,2`, `-128`, `-139`, `-154`, `-248,2` → líneas 81, 105, 119, 120, 128, 139, 154, 248, 249 de `origin/dev`, las que nombra la spec |

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 151`, salida literal)

```
CE1 OK · 25 archivos, todos en la spec o en .fabrica/tareas/151/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

CE4 no aplica: el diff no toca `plantillas/produccion/**`. El aviso `[tamano]` de CE3 es de un archivo que la rama no toca (no está en el diff); no es un error.

## Alcance

`git diff --stat origin/dev...HEAD -- . ':(exclude).fabrica'`:

| Archivo | Dentro / fuera |
|---|---|
| `capausuario_nicho_juridico/lib/legal.ts` (+8 −9) | dentro (§4) |
| `capausuario_nicho_juridico/lib/legal.test.ts` (+119) | dentro (§4): `describe` nuevo «tarea 151» con C1–C9; el de la tarea 82 queda igual |

Alcance NO respetado: `version`, `fecha`, `preliminar` y `DATOS_EMPRESA` sin cambios (C9); el comentario de cabecera de `legal.ts` (1–9) intacto (el primer hunk empieza en la línea 78); los párrafos «Cambios a estos términos», «Qué pasa si das de baja la cuenta» y la lista de «Devoluciones» no aparecen en el diff; `git diff --name-only` sobre `capabase_core`, `capa_estructura_sass`, `lib/pack.ts`, `capausuario_nicho_juridico/legal.test.ts`, `docs/_md`, `docs/brain`, `.claude`, `.github`, `CLAUDE.md`, `package.json` y el lockfile → 0 archivos.

## Reglas duras

- Skill `reglas-proyecto` §Mensajes, «un texto legal solo promete lo que el código hace hoy»: contrastado. La baja «cancela el cobro en la pasarela» y «es inmediata»: `capabase_core/src/engine/capabase.ts:4209-4217` (`deleteOrg` exige rol admin y llama `cancelarCobroEnBaja` antes de borrar; `cobro/baja.ts:31,48` responde 409/502 sin borrar si no puede). «El administrador descarga todos los datos desde Configuración → Privacidad»: `pagina-privacidad.tsx:24,35` muestra `SeccionTusDatos` solo al admin con `api.exportOrgUrl()` (`capabase_core/src/client.ts:515`). Los plazos en días/horas los cumple una persona (S2 de la spec), no se contradicen con el código.
- Sin exclamaciones en `legal.ts` (Grep `[!¡]`: 0). Sin nombres de pasarelas ni proveedores de IA (Grep `-i` lemon|squeezy|flow|transbank|webpay|mercado pago|stripe|openai|anthropic|gpt: 0). Tuteo y español sobrio en los 9 párrafos.
- La carpeta de la Spec (`docs/_md/`) y `docs/brain/` intactas; `spec:check` al día.
- Regla D no aplica (sin mutación ni botón nuevo). ADR-010: `preliminar: true` se mantiene.
- Choque skill/spec: ninguno.

## Comandos que corrí (nube, `node_modules` presente)

| Comando | Resultado |
|---|---|
| `TZ=UTC pnpm test` | verde: core 140 archivos / 1628 tests; capa_estructura_sass 69 / 348; genérico 6 / 14; jurídico 51 / 235 |
| `pnpm typecheck` | verde en los 4 paquetes |
| `pnpm lint` | 0 errores, 7 warnings preexistentes en archivos que el diff no toca (`reportes.test.ts`, `segundo-comprador.test.ts`, `tests/cierre4-…`, `cierre5-…`, `envio-notaria.test.ts`) |
| `pnpm spec:check` | «spec-mapa.md al día · 127 archivos revisados · 0 errores · 0 avisos» |
| `node scripts/fabrica/alcance.mjs verificar 151` | CUMPLE (arriba) |
| `npx vitest run lib/legal.test.ts legal.test.ts venta.test.ts` (jurídico) | 22/22 ✓: los 9 de la tarea 151, C15 de la 82, C27–C29 de RF-55, C1–C12 de la 89 y C2/C3/C8 de venta |
| `pnpm build` | no corrido: el diff no toca páginas ni configuración (solo `lib/legal.ts` y su test) |

## FAIL

Ninguno.

## Observaciones (no bloquean)

- El test C8 lee archivos de `capa_estructura_sass/` por ruta relativa desde el jurídico: acopla el test del nicho a la ruta del paquete común. Lo pide la spec (C8), así que no es hallazgo; si alguna vez se mueve `seccion-tus-datos.tsx`, este test falla con «ENOENT» y no con un mensaje de producto.
- P4 de la spec sigue vigente: «Cambios a estos términos», privacidad «Qué pasa si das de baja la cuenta» y el resguardo de `pack.ts` siguen hablando de «pedir» la baja o los datos. Fuera del alcance de esta tarea; queda para el responsable.
