VEREDICTO: PASA

# Auditoría ciega · tarea 82 · vuelta 1

Rama `fabrica/82-contrato-conversion-embudo-iapro` (HEAD `e007542`) contra `origin/dev`, medido el 29-dic-2026 en la nube.
Solo leí `01-spec.md`, el diff (`git diff origin/dev...HEAD -- . ':(exclude).fabrica'`), el código y las skills; ningún informe 02–07.

## Criterios

| Criterio | Veredicto | Evidencia |
|---|---|---|
| CE1 solo archivos de §4 | OK | `alcance.mjs verificar 82`: «CE1 OK · 45 archivos, todos en la spec o en .fabrica/tareas/82/»; el diff sin `.fabrica` trae 18 archivos, los 18 están en la tabla §4 |
| CE2 sin secretos | OK | «CE2 OK · ninguna línea agregada calza con un patrón de secreto» |
| CE3 brain:check | OK | «CE3 OK · brain:check sin errores» (los avisos `[tamano]` de `.claude/agents/*.md` son previos y no están en el diff) |
| CE4 | n/a | el diff no toca `rutas.plantillas_produccion` |
| C1 cuenta_creada con `l` tal cual, `toEqual` sin `plan`/`origen`/`utm_*` | OK | `capabase_core/test/embudo-conversion.test.ts:175-185` ✓ 240 ms; `engine/capabase.ts:900,926`; `embudo/conversion.ts:113-134` |
| C2 sin `l` ningún aviso en alta, pago y cierre | OK | test ✓ `C2` (:187-201), con gemelo de presencia; `capabase.ts:900` solo guarda token válido, `conversion.ts:119-120` sale sin token |
| C3 `l` de 2 049 no se guarda ni avisa; 2 048 sí, `===` | OK | test ✓ `C3` (:203-218); `conversion.ts:21,65-67` (`TOPE_TOKEN_EMBUDO = 2048`, sin recorte) |
| C4 `/crear-cuenta` lleva `l` a `register` y al `href` de Google; sin `origen`/`utm_source`; sin `l` nada | OK | `capa_estructura_sass/src/rutas/crear-cuenta.test.tsx` ✓ 1 672 ms; `rutas/crear-cuenta.tsx:14-16`; `acceso/paginas.tsx:277`; `boton-google.tsx:13-15` arma la consulta con `URLSearchParams(consulta)` |
| C5 alta con Google conserva `l`; sin `l` nada | OK | test ✓ `C5` (:220-246); `handler.ts:405-407` lee `l`, `auth/google.ts:98-110` lo pone en la cookie del inicio, `:219-221` lo lee, `handler.ts:356-358` lo pasa al alta pendiente, `handler.ts:424` → `crearCuentaConGoogle(..., alta.l)` |
| C6 `X-Iapro-Firma` = `t=1799582400,v1=<HMAC(t.cuerpo)>` | OK | test ✓ `C6` (:248-255); `conversion.ts:70-73` |
| C7 solo el primer pago que calza → `plan_contratado` con `plan` | OK | test ✓ `C7` (:257-281); `cobro/aplicar.ts:147-149` tras el bloque «no calza»; marca `embudo.planAvisado` en `conversion.ts:121,125-129` |
| C8 solo el cierre de la cancelación → `cuenta_cancelada`; `account/cancel` y `DELETE org` no | OK | test ✓ `C8` (:283-315); `cobro/cambios.ts:149` es el único disparo del evento; grep `avisarConversion` en `src/`: 3 llamadas (`capabase.ts:926`, `aplicar.ts:149`, `cambios.ts:149`) |
| C9 pack sin `legal` no avisa | OK | test ✓ `C9` (:317-331); `capabase.ts:900` (`this.pack.legal ? tokenEmbudo(l) : undefined`) |
| C10 503×3 → 3 llamadas, la 2.ª no antes de 1 000 ms, 1 log con `503` y `cuenta_creada`, sin correo/token/secreto | OK | test ✓ `C10` (:333-353); `conversion.ts:22-24,80-104` |
| C11 red + 200 → 2 llamadas, sin log de error | OK | test ✓ `C11` (:355-370) |
| C12 400/401/422 → 1 llamada y 1 log por caso | OK | test ✓ `C12` (:372-390); `conversion.ts:95` (`if (res.status < 500) break`) |
| C13 embudo caído no rompe alta ni pago; sin promesas rechazadas sin manejar | OK | test ✓ `C13` (:392-422); `grep -ciE "unhandled\|PromiseRejection"` en mi log de `pnpm test` → `0` |
| C14 sin cada variable, nada; con las tres, los 3 eventos | OK | test ✓ `C14` (:424-448); `conversion.ts:51-62` (`configEmbudo` devuelve `null` si falta una) |
| C15 política del jurídico: (a) párrafo exacto en «Para qué», (b) «Quién más» nombra el sitio y su gestión de contactos, (c) «otro fin» ⇒ «sitio de ventas», (d) sin HubSpot/Supabase, `preliminar: true` | OK | `capausuario_nicho_juridico/lib/legal.test.ts` ✓ 6 ms (`pnpm -r --no-bail test -- lib/legal.test.ts lib/retencion.test.ts --reporter=verbose`); `legal.ts:78-79,85` |
| C16 diff de `legal.ts` sin `version:`/`fecha:`/`preliminar:`; `retencion.test.ts` verde | OK | `git diff origin/dev...HEAD -- 'capausuario_nicho_juridico/lib/legal.ts' ':(exclude).fabrica' \| grep -E '^[+-]' \| grep -vE '^(\+\+\+\|---)' \| grep -E 'version:\|fecha:\|preliminar:'` → vacío (exit 1); `lib/retencion.test.ts` ✓ 4/4 |
| C17 cuatro `grep` en `PRIVACIDAD.md` | OK | `1`, `1`, `1`, `0` (esperado 1, ≥1, 1, 0) |
| C18 variables documentadas; sin «escritura» en `conversion.ts` | OK | `grep -c EMBUDO_SAAS 01-diseno-construccion.md` → `1`; `grep -c CONVERSION_HMAC_SECRET capabase_core/README.md` → `3`; `grep -c EMBUDO_URL docs/brain/despliegue.md` → `1`; `grep -n escritura capabase_core/src/embudo/conversion.ts` → vacío |

## Alcance (archivo del diff → dentro / fuera)

Todos dentro (tabla §4):
`capabase_core/src/embudo/conversion.ts` (crear) · `capabase_core/test/embudo-conversion.test.ts` (crear) · `capabase_core/src/types.ts` · `capabase_core/src/engine/capabase.ts` · `capabase_core/src/api/handler.ts` · `capabase_core/src/auth/google.ts` · `capabase_core/src/client.ts` · `capabase_core/src/cobro/aplicar.ts` · `capabase_core/src/cobro/cambios.ts` · `capa_estructura_sass/src/rutas/crear-cuenta.tsx` · `capa_estructura_sass/src/acceso/paginas.tsx` · `capa_estructura_sass/src/rutas/crear-cuenta.test.tsx` (crear) · `capausuario_nicho_juridico/lib/legal.ts` · `capausuario_nicho_juridico/lib/legal.test.ts` (crear) · `capabase_core/docs/PRIVACIDAD.md` · `capa_estructura_sass/01-diseno-construccion.md` · `capabase_core/README.md` · `docs/brain/despliegue.md`.

Alcance NO respetado: no se toca `docs/_md/` ni `spec-mapa.md` (`git diff --stat origin/dev...HEAD -- docs/_md docs/brain/spec-mapa.md` vacío); no se toca `suscripciones.ts`, `package.json`, lockfile, `.github/`, `.claude/`; sin rutas nuevas del handler (solo se amplían `POST auth/register`, `GET auth/google`, `POST auth/google/cuenta`); `origen` y `utm_*` no se guardan ni envían (`crear-cuenta.tsx:15` solo toma `l`; C1 `toEqual`).

## Reglas duras

- `reglas-proyecto`: lo común va al núcleo (`capabase_core/src/embudo/`), prueba en `capabase_core/test/` ✓; sin textos visibles nuevos en pantalla, sin exclamaciones (el único `!` agregado es una aserción TS en `crear-cuenta.test.tsx:33`); sin nombres de modelos/proveedores de IA; sin `.data/`, `.env*`, `idea_base/` en el diff; datos inventados (`*.prueba.test`, `secreto-falso-de-prueba`).
- `plataforma-datos`: ningún cambio de estado nuevo; `suscripciones.ts` intacto; el aviso va después del `update` en el llamador (`aplicar.ts:149`, `cambios.ts:149`); la marca nueva (`Org.embudo.planAvisado`) vive en `orgs`, no en la suscripción, y `types.ts:1192-1197` dice quién la escribe y qué la lee.
- `stack-app` §Doppler: el secreto solo por nombre en `README.md`, `01-diseno-construccion.md` §15 y `despliegue.md` («Doppler»); ningún valor. §Sentry: log con `void`, con el evento y el status, sin cuerpo (`conversion.ts:104`); la respuesta del embudo no se lee (`:93`).
- Spec (`docs/_md/`) intacta (R4).

## Comandos que corrí (nube, `node_modules` presente)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 82` | CE1 OK · CE2 OK · CE3 OK · «Carril según el diff: completo» · «Criterios estándar: CUMPLE» |
| `pnpm typecheck` | exit 0 (4 paquetes Done) |
| `pnpm lint` | exit 0 (0 errores, 7 warnings previos de `_m` no usado en tests del jurídico, fuera del diff) |
| `pnpm test` | exit 0 · core 124 archivos / 1 489 tests · estructura 65 / 337 · genérico 6 / 14 · jurídico 44 / 173, todos passed; 0 «unhandled» |
| `pnpm test:hooks` | exit 0 · pass 1025 · fail 0 |
| `pnpm brain:check` | exit 0 · 126 archivos revisados · 0 errores · 0 avisos |
| `pnpm spec:check` | exit 0 · «spec-mapa.md al día (sha d3491f382fae33e1)» |
| `pnpm build` | exit 0 · genérico y jurídico «Compiled successfully»; `ƒ /crear-cuenta` en los dos |
| `pnpm --filter @capabase/core exec vitest run test/embudo-conversion.test.ts --reporter=verbose` | 13/13 ✓ (C1–C3, C5–C14) |
| `pnpm --filter @capabase/estructura exec vitest run src/rutas/crear-cuenta.test.tsx --reporter=verbose` | 1/1 ✓ (C4) |
| `pnpm -r --no-bail test -- lib/legal.test.ts lib/retencion.test.ts --reporter=verbose` | jurídico 2 archivos / 5 tests ✓ (C15, C16) |

## Observaciones (no cambian el veredicto)

1. La política del jurídico enumera «tu correo, el plan, el identificador de la cuenta y la fecha…» y el cuerpo real lleva además `token` (el `l` que la persona trajo en la URL) y `saas`. El texto es literal de la Respuesta P1 y C15 lo exige exacto; `PRIVACIDAD.md` sí nombra el token. Queda para el responsable si quiere nombrarlo también en la política.
2. Un `l` de hasta 2 048 caracteres viaja en la cookie firmada del inicio con Google (`auth/google.ts:98-110`): con `state`, `nonce` y verificador queda cerca de los 4 KB que admite un navegador por cookie. Tope fijado por la Respuesta P1; un token real del embudo es mucho más corto.
3. `sinPerfil(org)` (`cuentas/facturacion.ts:84-87`) no quita `Org.embudo`, así que `embudo.token` vuelve al navegador dentro de la sesión. No es fuga (el token vino de ese mismo navegador), pero es un dato que la sesión no necesita.
