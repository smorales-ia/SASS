# Pruebas en rojo · tarea 92

## Criterio → test
`SV` = `capabase_core/test/cobro-suscripcion-viva.test.ts` · `BV` = `capabase_core/test/cobro-baja-viva.test.ts` ·
`CA` = `capa_estructura_sass/src/plataforma/cobro-automatico.test.tsx`

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | SV | «C1 · suspendida por el operador no contrata con Mercado Pago» | `expected 200 to be 409` |
| C2 | SV | «C2 · suspendida por el operador no contrata con cobro manual» | `expected 200 to be 409` |
| C3 | SV | «C3 · suspender no toca la pasarela» | verde hoy (guarda) |
| C4 | SV | «C4 · el pago manual conserva la suscripción viva» | verde hoy (guarda) |
| C5 | SV | «C5 · cancelar tras un pago manual llega a la pasarela» | `expected [] to deeply equal [ { metodo: 'PUT', … } ]` |
| C6 | SV | «C6 · cambiar de plan tras un pago manual llega a la pasarela» | `expected [] to deeply equal [ { metodo: 'PUT', … } ]` |
| C7 | SV | «C7 · reanudar tras un pago manual llega a la pasarela» | `expected [] to deeply equal [ { metodo: 'PUT', … } ]` |
| C8 | SV | «C8 · el cierre de la cancelación tras un pago manual llega a la pasarela» | `expected [] to deeply equal [ { metodo: 'PUT', … } ]` |
| C9 | SV | «C9 · plan a convenir con suscripción viva» | `expected 200 to be 409` |
| C10 | SV | «C10 · sin suscripción externa cancelar no llama a nadie» | verde hoy (guarda) |
| C11 | SV | «C11 · la pasarela caída no cancela a medias» | `expected 200 to be 500` |
| C12 | SV | «C12 · pasarela vencida hace 13 días entra en mora» | `to match object { estado: 'pago_pendiente', … }` |
| C13 | SV | «C13 · a los 11 y a los 12 días no cambia» | `expected 'activa' to be 'pago_pendiente'` (el gemelo de 12 días + 1 ms) |
| C14 | SV | «C14 · la sincronización trae el pago y no hay mora» | verde hoy (guarda) |
| C15 | SV | «C15 · sin sincronización no hay mora» | verde hoy (guarda) |
| C17 | SV | «C17 · aviso a los operadores en el catálogo» | `expected undefined to deeply equal { destinatarios: 'operadores', … }` |
| C18 | SV | «C18 · el detalle dice si hay cobro automático» (incluye S8: `cancelarAlFinal` → `false`) | `(a) …: expected undefined to be true` |
| C19 | CA | «C19 · con cobro automático los diálogos avisan» | `Unable to find an accessible element with the role "note"` |
| C20 | CA | «C20 · sin cobro automático no hay aviso» | verde hoy (guarda; su gemelo es C19) |
| C22 | BV | «C22 · la baja tras un pago manual cancela la suscripción viva» | `expected [] to deeply equal [ { metodo: 'GET', … }, … ]` |
| C23 | BV | «C23 · la pasarela caída no deja borrar» | `expected 200 to be 502` |
| C24 | BV | «C24 · sin saber la pasarela no hay baja» | `expected 200 to be 409` |
| C25 | BV | «C25 · la pasarela de la suscripción no es la elegida» | `expected 200 to be 409` |
| C26 | BV | «C26 · sin suscripción externa la baja no llama a nadie» | verde hoy (guarda) |

### Pruebas existentes actualizadas (RO-99)
- `capabase_core/test/cobro-manual.test.ts` · C11: la suspendida por el operador espera 409 sin efectos (`expected 200 to be 409`).
- `capabase_core/test/avisos-catalogo.test.ts`, `avisos-textos.test.ts`, `avisos-preferencias.test.ts`,
  `integracion-cierre5.test.ts`: suman `operador_cobro_vencido` (28 → 29 eventos); fallan porque el evento no existe.
- `cobro-morosidad.test.ts`, `cobro-morosidad-cierre.test.ts` e `integracion-cobro.test.ts` no se tocaron: por las fechas
  de sus corridas (Grep, sin correr esos archivos) no se vio un caso que fije `activa` con más de 12 días de atraso.

## Comando corrido
En `capabase_core`: `pnpm exec vitest run test/cobro-suscripcion-viva.test.ts test/cobro-baja-viva.test.ts test/cobro-manual.test.ts test/avisos-catalogo.test.ts test/avisos-textos.test.ts test/avisos-preferencias.test.ts test/integracion-cierre5.test.ts`
→ 65 pasados · 29 fallidos (7 archivos).
En `capa_estructura_sass`: `pnpm exec vitest run src/plataforma/cobro-automatico.test.tsx` → 1 pasado · 1 fallido.

`pnpm typecheck`: `capabase_core`, `capa_estructura_sass` y el nicho genérico pasan. El nicho jurídico falla con
`Cannot find module '@sentry/nextjs'` en 4 archivos que esta etapa no toca (dependencia sin instalar en este
contenedor; antes del gate: `pnpm install --frozen-lockfile`).

## Diferencia con la spec
C4 (y el paso de pago manual de C5–C9, C22, C23, C25) pide que `POST plataforma/orgs/:id/payments` responda 200; la
ruta responde **201** hoy y la spec no deja tocar `capabase_core/src/api/**` (§3 NO). Los tests esperan 201.

## Criterios sin test
- C16 · `Grep "DIAS_ESPERA_PASARELA = 12" capabase_core/src/cobro/morosidad.ts` (una línea, con «reintentos» en el
  comentario que la precede) · no es comportamiento. Hoy no da ninguna línea.
- C21 · `git diff origin/dev...HEAD -U0 -- capa_estructura_sass/src/plataforma/detalle-empresa.tsx ':(exclude).fabrica'`
  sin `w-[`, `min-w-[` ni `whitespace-nowrap` en las líneas `+` · jsdom no mide anchos.
- C27 · `pnpm --filter @capabase/core exec vitest run test/cobro-contrato.test.ts test/cobro-contrato-moneda.test.ts test/cobro-mercadopago.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts`
  · es la batería existente, sin cambios; no la corrí en esta etapa.

## Candado (el constructor no puede editarlos)
- capabase_core/test/cobro-suscripcion-viva.test.ts
- capabase_core/test/cobro-baja-viva.test.ts
- capa_estructura_sass/src/plataforma/cobro-automatico.test.tsx
- capabase_core/test/cobro-manual.test.ts
- capabase_core/test/avisos-catalogo.test.ts
- capabase_core/test/avisos-textos.test.ts
- capabase_core/test/avisos-preferencias.test.ts
- capabase_core/test/integracion-cierre5.test.ts
