# Pruebas · tarea 63 · bloque 6/6 (INT-1) · vuelta 0
Estado: LISTA

**No hay rojo:** los 13 casos pasan contra el código actual. Los bloques 1 a 5 ya construyeron el comportamiento, incluida
la red de la última línea de §3 SÍ (intento anotado, `idExterno`, `suscripcionExterna`, un solo nombre `intentos`). Esta
spec no agrega comportamiento (§1). El constructor no tiene nada que hacer en `src` para estos criterios.

## Cn → test
Archivo: `capabase_core/test/integracion-cobro-seguro.test.ts`. El nombre de cada caso es el literal de «Verifica».

| Cn | Caso | Falla con |
|---|---|---|
| C1 | «C1 · contratar dos veces, pagar la suscripción nueva y la anulada no corta la cuenta» | no falla (ya cumplido) |
| C2 | «C2 · cancelar y reanudar van a la suscripción pagada y su devolución abre la mora» | no falla (ya cumplido) |
| C3 | «C3 · la revisión horaria trae un rechazo antiguo y no abre la mora» | no falla (ya cumplido) |
| C4 | «C4 · suspendida por impago se reactiva con el pago que trae la revisión horaria» | no falla (ya cumplido) |
| C5 | «C5 · volver a contratar desde impago anula también la suscripción pagada» | no falla (ya cumplido) |
| C6 | «C6 · el pago de la nueva reactiva la cuenta y cancelar va a la nueva» | no falla (ya cumplido) |
| C7 | «C7 · si no se puede anular la pagada, 502 y no se crea otra» | no falla (ya cumplido) |
| C8 | «C8 · pagar el primer enlace tras anularlo activa el plan barato» | no falla (ya cumplido) |
| C9 | «C9 · la cancelación del cliente en Mercado Pago cierra la cuenta al fin del período» | no falla (ya cumplido) |
| C10 | «C10 · los correos de cobro nombran el plan pagado y la devolución avisa a los operadores» | no falla (ya cumplido) |
| C11 | «C11 · un pago que no calza se registra y avisa a los operadores» | no falla (ya cumplido) |
| C12 | «C12 · solo un admin contrata, cambia o cancela, y la anulación no corre para otro rol» | no falla (ya cumplido) |
| C13 | «C13 · rutas sin sesión: salud, tareas, notificación y archivos» | no falla (ya cumplido) |

## Comando y resumen
`cd capabase_core && pnpm exec vitest run test/integracion-cobro-seguro.test.ts` → 1 archivo, **13 pasados, 0 fallidos**.
`pnpm typecheck` desde la raíz → salida 0.

No se comprobó que cada caso falle al romper el código: probarlo sobre una copia de `src` lo bloqueó el candado del
probador-rojo y no se rodeó.

## Cn sin test (comandos, ya corridos en esta etapa)
No son vitest porque miden el código o corren varias suites juntas.

| Cn | Resultado |
|---|---|
| C14 | el `grep` del 400 por tamaño no imprime nada; las 4 pruebas de tope: 80 pasados, código 0 |
| C15 | `grep -rlE "Intl\.DateTimeFormat\|timeZone" capabase_core/src` → solo `util/chile.ts`; el segundo `grep`, nada |
| C16 | `intentosCobro`: nada; `intentos?:` → 1; `suscripcionExterna?:` → 1 |
| C17 | núcleo 65 archivos, 810 pasados; typecheck del núcleo 0; jurídico 16 pasados; `nuevo-nicho.test.mjs` `# pass 3`, `# fail 0`; `git status` de las carpetas de nicho, vacío |

## Candado
El constructor no puede editar estos archivos:
- `capabase_core/test/integracion-cobro-seguro.test.ts` (nuevo)
