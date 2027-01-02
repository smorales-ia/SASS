VEREDICTO: PASA

# Auditoría ciega · tarea 153 · vuelta 1

Rama `fabrica/153-enlace-alta-operador-log` contra `origin/dev` (integración). Leí solo `01-spec.md`, la Spec por el mapa
(RF-14 línea 70, RF-26 línea 92, RN-09 línea 36) y el código. Medí yo cada comando; no leí `04-gate.json` ni otros informes.

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `capabase_core/test/operadores.test.ts` › «C1 · sin proveedor de correo el arranque avisa en el log sin el enlace» ✓ (vitest verbose). Código: `operadores.ts:152-156` ya no escribe `enviado.enlace`; con `consola` emite un `console.warn` con «falta configurar el correo». El ayudante `arranqueSinCorreo` espía los 5 métodos de `console`, exige 1 `alta_operador` de `op@example.com`, 0 líneas con `plataforma/alta?t=` y 0 con el token, y exactamente 1 que cumple `/falta configurar/i` y `/correo/i`. |
| C2 | OK | misma prueba con `NODE_ENV=production` y `correoFromEnv({ CORREO_PROVEEDOR: "brevo" })` sin variables; afirma `app.correo.proveedor === "consola"` (`correo.ts:66-78` cae en consola). «C2 · en producción con Brevo sin sus variables el arranque avisa sin el enlace» ✓ |
| C3 | OK | «C3 · con proveedor real el arranque no avisa ni escribe el enlace» ✓: doble `brevo`, `enviar` 1 vez con `para: "op@example.com"` y `texto` con `BASE`; 0 líneas con marca, token o `/falta configurar/i`. El aviso está condicionado a `proveedor === "consola"` (`operadores.ts:152`). |
| C4 | OK | «C4 · en producción la invitación con consola no devuelve el enlace» ✓: recorre `{}` y `{ CORREO_PROVEEDOR: "consola" }`, 201, `Object.keys` igual a `["ok","email"]`, texto sin marca, 1 `alta_operador` de `otro@example.com`, log desde el POST sin marca ni token. Código: `operadores.ts:311` `devuelveEnlace = proveedor === "consola" && process.env.NODE_ENV !== "production"`. |
| C5 | OK | «C5 · fuera de producción la invitación con consola devuelve el enlace» ✓: recorre `development` y `test`; `enlace` empieza con `BASE`, `sha256(resto) === hash` del registro, `GET plataforma/auth/setup/<resto>` 200 con `email`, log sin marca ni token. |
| C6 | OK | «C6 · con otro proveedor la invitación nunca devuelve el enlace» ✓: recorre `webhook` y `brevo`, 201 y `Object.keys` sin `enlace`. |
| C7 | OK | `grep -B1 "export interface InvitacionOperador" capabase_core/src/client-types.ts \| head -1 \| grep -c "NODE_ENV.*production\|production.*NODE_ENV"` → `1`; la misma línea contiene `consola` (`grep -c` → `1`). `client-types.ts:38`. |
| C8 | OK | `grep -c "el enlace sale una vez en el log" capabase_core/src/plataforma/operadores.ts` → `0`. |
| C9 | OK | `TZ=UTC pnpm --filter @capabase/core exec vitest run test/operadores.test.ts test/operadores-correo-real.test.ts` → `Test Files 2 passed (2) · Tests 36 passed (36)`, código 0. `git diff origin/dev...HEAD --stat -- capabase_core/test/operadores-correo-real.test.ts ':(exclude).fabrica'` → sin salida. |

Los seis nombres de prueba de C1–C6 calzan literalmente con el «Verifica» de la spec (salida de `--reporter=verbose`, describe
«RF-14 · el enlace de alta nunca va al log (tarea 153)»). La C6 vieja («sin correo el enlace sale una vez en el log») se
eliminó y la C30 se renombró y acotó con `vi.stubEnv("NODE_ENV", "development")`, como pide el alcance SÍ.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 153`)

```
CE1 OK · 24 archivos, todos en la spec o en .fabrica/tareas/153/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

La línea `[tamano]` es un aviso de `brain:check` sobre un archivo que este diff no toca
(`git diff origin/dev...HEAD --stat -- .claude/agents/revisor-ux.md` vacío); `pnpm brain:check` termina con código 0 y `ERRORES (0)`.
CE4 no aplica: el diff no toca `plantillas/produccion/**`.

## Alcance (`git diff origin/dev...HEAD -- . ':(exclude).fabrica'`)

| Archivo | §4 | Dentro |
|---|---|---|
| `capabase_core/src/plataforma/operadores.ts` | sí | sí: `arrancar` (log), `invitar` (`NODE_ENV`), comentarios de ambos |
| `capabase_core/src/client-types.ts` | sí | sí: solo el comentario de `InvitacionOperador` |
| `capabase_core/test/operadores.test.ts` | sí | sí: C6 vieja borrada, C30 acotada, describe nuevo C1–C6 |

Nada fuera del alcance: no toca `avisos/correo.ts`, `operadores-correo-real.test.ts`, `src/api/**`, `RUTAS`, `client.ts`,
`capa_estructura_sass/src/plataforma/**`, el 502, los textos de RF-30, el vencimiento ni `docs/brain/**`. La carpeta de la
Spec (`docs/_md/`) y las intocables de `reglas-proyecto` no cambian.

## Reglas duras

- Núcleo, no nicho: el arreglo sirve a todos los nichos y vive en `capabase_core` (skill `reglas-proyecto` §Estructura). OK.
- Log sin secretos: la única línea nueva del log (`operadores.ts:153-155`) no lleva enlace, token, correo ni valor de variable;
  nombra `CORREO_PROVEEDOR` por su nombre, como `operadores.ts:146`. En español, sin exclamaciones (spec S3). OK.
- Ninguna otra línea de `operadores.ts` escribe el enlace: `grep -n "console\."` → 146 (aviso de correo inválido), 153 (aviso nuevo),
  174 (error de envío, pasado por `motivoSinEnlace`, que reemplaza enlace y token). La línea de `correoConsola`
  (`correo.ts:87`) imprime asunto y destinatario enmascarado, sin `texto`. OK.
- RF-14 literal: «sin proveedor de correo, el log avisa que falta configurarlo, sin el enlace; el enlace nunca se escribe en el
  log» y «fuera de producción (`NODE_ENV` distinto de `production`) la respuesta 201 trae `enlace`; en producción o con otro
  proveedor, nunca». El código lee exactamente eso. OK.
- RO-118: sin ruta nueva; las pruebas nuevas reutilizan `llamar` y `entrarComoOp` de las vecinas. OK.
- Sin `.env*`, `.data/` ni `idea_base/` en el diff. OK.

## Comandos que corrí

| Comando | Resultado |
|---|---|
| `test -d node_modules` | presente (sin instalar) |
| `pnpm typecheck` | código 0 |
| `TZ=UTC pnpm test` | código 0 · core 140 archivos / 1633 pruebas · estructura 69 / 348 · genérico 6 / 14 · jurídico 51 / 226, todo passed |
| `pnpm lint` | código 0 (7 warnings preexistentes en el nicho jurídico, 0 errores; archivos fuera del diff) |
| `pnpm brain:check` | código 0, `ERRORES (0)` |
| `pnpm spec:check` | código 0, `127 archivos revisados · 0 errores · 0 avisos` |
| `node scripts/fabrica/alcance.mjs verificar 153` | CUMPLE (arriba) |
| `pnpm build` | no corrido: el diff no toca páginas, configuración ni dependencias (carril `sin-ui`) |

## Observaciones que no bajan el veredicto (para `<responsable>`)

- `capabase_core/src/client.ts:586` conserva el comentario viejo «`enlace` llega solo con el proveedor de correo `consola`»
  (sin la condición de `NODE_ENV`). La spec lo deja fuera del alcance (NO: «el SDK `client.ts`»), así que no es FAIL; queda
  un comentario desalineado con `client-types.ts:38`. Cabe en una tarea de documentación del SDK.
- `NODE_ENV` ausente devuelve `enlace` con `consola`. Es lo que RF-14 escribe («distinto de `production`») y la spec lo
  asume en §6; lo anoto porque en un despliegue sin `NODE_ENV` el comportamiento es el de desarrollo.
