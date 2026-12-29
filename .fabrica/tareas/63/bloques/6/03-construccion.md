# Construcción · tarea 63 · bloque 6/6 (INT-1) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | C1–C13 nacen en verde (`02-pruebas.md`) y lo medí antes de tocar nada (FA-48): los bloques 2 y 3 ya construyeron la red de la última línea de §3 SÍ (intento anotado tras `iniciar`, id de la preaprobación fuera de la respuesta, `suscripcionExterna` en el `pago_confirmado`, un solo nombre `intentos`). Los cinco archivos de `src` de §4 son «solo si falta»: no hacía falta ninguno, así que no se tocaron |

`capabase_core/test/integracion-cobro-seguro.test.ts` lo dejó el probador-rojo; no lo toqué (candado). Esta vuelta solo agrega
este informe y la captura.

## Criterios → test que lo cubre
Archivo: `capabase_core/test/integracion-cobro-seguro.test.ts`, cada caso con el literal de «Verifica».
`cd capabase_core && pnpm exec vitest run test/integracion-cobro-seguro.test.ts` → 1 archivo, 13 pasadas, 0 fallidas.

- INT-1 · C1 → «C1 · contratar dos veces, pagar la suscripción nueva y la anulada no corta la cuenta»
- INT-1 · C2 → «C2 · cancelar y reanudar van a la suscripción pagada y su devolución abre la mora»
- INT-1 · C3 → «C3 · la revisión horaria trae un rechazo antiguo y no abre la mora»
- INT-1 · C4 → «C4 · suspendida por impago se reactiva con el pago que trae la revisión horaria»
- INT-1 · C5 → «C5 · volver a contratar desde impago anula también la suscripción pagada»
- INT-1 · C6 → «C6 · el pago de la nueva reactiva la cuenta y cancelar va a la nueva»
- INT-1 · C7 → «C7 · si no se puede anular la pagada, 502 y no se crea otra»
- INT-1 · C8 → «C8 · pagar el primer enlace tras anularlo activa el plan barato»
- INT-1 · C9 → «C9 · la cancelación del cliente en Mercado Pago cierra la cuenta al fin del período»
- INT-1 · C10 → «C10 · los correos de cobro nombran el plan pagado y la devolución avisa a los operadores»
- INT-1 · C11 → «C11 · un pago que no calza se registra y avisa a los operadores»
- INT-1 · C12 → «C12 · solo un admin contrata, cambia o cancela, y la anulación no corre para otro rol»
- INT-1 · C13 → «C13 · rutas sin sesión: salud, tareas, notificación y archivos»

Comandos (corridos en esta vuelta, 22-dic-2026):
- INT-1 · C14 → `grep -nE 'HttpError\(400, (textoTope|"La notificación es demasiado grande")' capabase_core/src/api/handler.ts`
  sin salida (exit 1); `pnpm --filter @capabase/core exec vitest run test/cobro-notificacion-tope.test.ts test/topes-cuerpo.test.ts test/cobro-mercadopago.test.ts test/consola-catalogo.test.ts`
  → 4 archivos, 80 pasadas, exit 0.
- INT-1 · C15 → `grep -rlE "Intl\.DateTimeFormat|timeZone" capabase_core/src` → solo `capabase_core/src/util/chile.ts`;
  `grep -rnE "function (diaEnSantiago|enSantiago)\b" capabase_core/src` sin salida.
- INT-1 · C16 → `grep -rn "intentosCobro" capabase_core/src` sin salida; `grep -cE "^\s+intentos\?:" capabase_core/src/types.ts` → `1`;
  `grep -cE "^\s+suscripcionExterna\?:" capabase_core/src/types.ts` → `1`.
- INT-1 · C17 → `pnpm --filter @capabase/core test` → 65 archivos, 810 pasadas, exit 0; `pnpm --filter @capabase/core typecheck` exit 0;
  `pnpm --filter capausuario_nicho_juridico test` → 7 archivos, 16 pasadas, exit 0; `node --test scripts/nuevo-nicho.test.mjs` →
  `# pass 3`, `# fail 0`, exit 0; después `git status --porcelain --untracked-files=all -- capausuario_nicho_generico capausuario_nicho_pruebasinenv ':(exclude).fabrica'` sin salida.
- Además: `pnpm typecheck` de la raíz exit 0; `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/63/01-spec.md`
  → «SIN PLANTILLAS», exit 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. Sin cambios de código: la spec (§1) no agrega comportamiento y lo condicional de §4 no se necesitó.

## Notas (FA-128, fuera de alcance, no aplicadas)
- Como anota `02-pruebas.md`, no se comprobó que cada caso de C1–C13 falle al romper `src` (el candado del probador-rojo lo
  impidió). Yo tampoco lo hice: romper `src` a propósito queda fuera del alcance del constructor. Lo cubren en parte las pruebas
  de cada bloque, que sí nacieron en rojo.
- El riesgo de este bloque solo sería bajo (una prueba); el de la tanda sigue alto por los bloques 1–5 (`src/{api,cobro,plataforma,tareas,avisos}/**`).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
