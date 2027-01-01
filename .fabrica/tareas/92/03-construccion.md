# Construcción · tarea 92 · vuelta 1
Estado: LISTA

Base: la rama ya trae `origin/dev` (`git merge-base --is-ancestor origin/dev HEAD` → sí), con `cobro/baja.ts`
(`cancelarCobroEnBaja`, #90) y lo de #82 y #91. Ninguna prueba de #90 fijaba que la baja tras un pago manual no llama a
la pasarela (la suite entera del núcleo pasa sin tocar `baja-cobro.test.ts`), y #91 no sincronizaba para abrir mora.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/suscripciones.ts | M | La regla única (S1, S2, S8): `suscripcionViva`, `pasarelaDeSuscripcion` y `cobroAutomaticoActivo`. Marca `proveedorSuscripcion`: la escribe `pagoConfirmado` con un pago de la pasarela que calza (intento nuevo o renovación de la pagada) y se borra donde se suelta `suscripcionExterna` (pago manual tras la cancelación en la pasarela). |
| capabase_core/src/types.ts | M | `Suscripcion.proveedorSuscripcion?` (qué la escribe y qué la borra, en su comentario) y `DetalleEmpresa.cobroAutomatico?` (opcional como `trabajoNocturno`; el núcleo siempre lo envía). |
| capabase_core/src/cobro/contratar.ts | M | `SUSPENDIDA_POR_OPERADOR` (literal del issue): 409 tras plan y datos de facturación y antes de miembros, anular e `iniciar` (S3). |
| capabase_core/src/cobro/cambios.ts | M | `proveedorDe`: con suscripción viva, su pasarela (S2; desconocida → nadie); sin ella, el `proveedor` como hoy. `cobraPorPasarela` para el 409 de plan a convenir (S9). Así change-plan, cancel, resume, el cierre de la cancelación y `GET account` (`sinReanudar`) siguen la misma regla. |
| capabase_core/src/cobro/baja.ts | M | `cancelarCobroEnBaja`: la pagada se cancela si es viva (S1), aunque `proveedor` sea `manual`; pasarela desconocida o distinta de la elegida → el 409 de hoy (`BAJA_NECESITA_REVISION`). La llamada, el 502 y lo que se borra no cambian (S10). |
| capabase_core/src/cobro/morosidad.ts | M | `DIAS_ESPERA_PASARELA = 12` con su comentario; `pasarelaVencida` (S4–S5, estricto); en `cobros`, paso 4 tras sincronizar: mora con `MOTIVO_MANUAL` (regla otra vez dentro del `update`, así el pago que trae la sincronización gana) y `operador_cobro_vencido` (período = `morosaDesde`, `{fecha}` = día de `periodoFin` en Santiago). Si la sincronización falla, `continue`: sin mora. |
| capabase_core/src/avisos/textos.ts | M | Texto de `operador_cobro_vencido` (C17, propuesto en S7/P1). |
| capabase_core/src/avisos/catalogo.ts | M | Entrada de `operador_cobro_vencido`: operadores, solo correo, no apagable. |
| capabase_core/src/plataforma/consola.ts | M | `cobroAutomatico: cobroAutomaticoActivo(sus)` en el detalle. |
| capa_estructura_sass/src/plataforma/detalle-empresa.tsx | M | Los dos avisos literales del issue en el `advertencia` de `DialogoAccion` (ya tiene `role="note"` y envuelve el texto) de suspender y de registrar pago, solo con `datos.cobroAutomatico === true`. |

## Criterios → test que lo cubre
Comandos corridos (todos en verde):
`pnpm exec vitest run test/cobro-suscripcion-viva.test.ts test/cobro-baja-viva.test.ts test/cobro-manual.test.ts test/avisos-catalogo.test.ts test/avisos-textos.test.ts test/avisos-preferencias.test.ts test/integracion-cierre5.test.ts`
(en `capabase_core`) → 7 archivos, 94 pasados · `pnpm exec vitest run src/plataforma/cobro-automatico.test.tsx` (en
`capa_estructura_sass`) → 2 pasados · suite entera del núcleo → 129 archivos, 1538 pasados · suite entera de
`capa_estructura_sass` → 69 archivos, 348 pasados · `pnpm typecheck` → los 4 proyectos pasan (antes, `pnpm install
--frozen-lockfile` instaló `@sentry/nextjs`, que faltaba en el contenedor; el lockfile no cambió).

- C1, C2 → SV › «C1 · suspendida por el operador no contrata con Mercado Pago», «C2 · … con cobro manual»
- C3, C4 → SV › «C3 · suspender no toca la pasarela», «C4 · el pago manual conserva la suscripción viva»
- C5–C11 → SV › «C5 · …» a «C11 · la pasarela caída no cancela a medias»
- C12–C15 → SV › «C12 · pasarela vencida hace 13 días entra en mora» a «C15 · sin sincronización no hay mora»
- C16 → `Grep "DIAS_ESPERA_PASARELA = 12" capabase_core/src/cobro/morosidad.ts` → 1 línea (55); el comentario que la precede dice «reintentos»
- C17 → SV › «C17 · aviso a los operadores en el catálogo»
- C18 → SV › «C18 · el detalle dice si hay cobro automático»
- C19, C20 → CA › «C19 · con cobro automático los diálogos avisan», «C20 · sin cobro automático no hay aviso»
- C21 → `git diff -U0 -- capa_estructura_sass/src/plataforma/detalle-empresa.tsx`: ninguna línea `+` con `w-[`, `min-w-[` ni `whitespace-nowrap`
- C22–C26 → BV › «C22 · …» a «C26 · sin suscripción externa la baja no llama a nadie»
- C27 → la batería (`cobro-contrato`, `cobro-contrato-moneda`, `cobro-mercadopago`, `cobro-flow`, `cobro-lemonsqueezy`) pasó dentro de la suite entera del núcleo
- RO-99 → `cobro-manual.test.ts` C11 y los cuatro de avisos (28 → 29 eventos) en verde sin tocarlos
- CE1–CE3 → `node scripts/fabrica/alcance.mjs verificar 92` → CUMPLE · `base-vigente.mjs revisar` → 0 (sin plantillas)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- La marca `proveedorSuscripcion` (S2 la deja a criterio del constructor): sin ella, con Lemon Squeezy (el intento lleva
  un id distinto del de la suscripción) un pago manual posterior dejaba la pasarela desconocida y cancelar no llegaba a
  la pasarela, que es justo lo que el issue arregla. Con la marca, la regla de respaldo de S2 (intento, luego
  `proveedor`) queda solo para las suscripciones de antes; la renovación de la pagada también la anota, así esas se
  completan solas en su próximo cobro.
- Plan a convenir (S9): con suscripción viva el 409 sale aunque su pasarela no se sepa (una pasarela la cobra igual).
- `POST plataforma/orgs/:id/payments` responde 201, no 200 como dice C4 (ya anotado por el probador; la ruta no se toca).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- P2 de la spec sigue abierta: `anularAnteriores` (contratar desde `suspendida (impago)`) mira `sus.proveedor`, no la
  pasarela de la suscripción viva; podría usar `pasarelaDeSuscripcion` en un issue aparte.
- P3: con el cobro manual elegido, una cuenta por pasarela vencida no entra en mora (S4).
- La fila de `operador_cobro_vencido` en la tabla de RF-30 (Spec §1.7) queda para una sesión aparte (§8).
