VEREDICTO: PASA

# Auditoría ciega · tarea 90 · vuelta 3 · commit 266e16a

Diff medido: `git fetch origin dev` y `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` (merge-base `07f1b52`, `origin/dev` = `f4ae76f`).
10 archivos, 776 líneas agregadas, 10 borradas. Solo leí `01-spec.md` de la carpeta de la tarea.

## Criterios

| Cn | Resultado | Evidencia |
|---|---|---|
| CE1 | OK | `node scripts/fabrica/alcance.mjs verificar 90` → «CE1 OK · 49 archivos, todos en la spec o en .fabrica/tareas/90/» |
| CE2 | OK | mismo comando → «CE2 OK · ninguna línea agregada calza con un patrón de secreto» |
| CE3 | OK | mismo comando → «CE3 OK · brain:check sin errores» (los avisos `[tamano]` de `.claude/agents/*.md` no son de este diff) |
| CE4 | OK (no aplica) | el diff no toca `plantillas/produccion/**`; salida: «Criterios estándar: CUMPLE», exit 0 |
| C1 | OK | `capabase_core/src/engine/capabase.ts:3983-3984` llama `cancelarCobroEnBaja` antes de `this.cancelled.add`; `baja-cobro.test.ts` › «C1 · la baja anula la suscripción pagada antes del primer borrado» ✓ (foto `{org:true, personas:2, job:true}` en el momento de `anular`) |
| C2 | OK | `capabase_core/src/cobro/baja.ts:27` filtra `!anulado && !pagado && ≠ pagada`; test «C2 · la baja anula cada intento sin pagar» ✓ |
| C3 | OK | `baja.ts:44-47` captura, `console.error` y `HttpError(502, BAJA_PASARELA_CAIDA)`; no escribe en `suscripciones`; test «C3 · si la pasarela falla no se borra nada y el reintento termina» ✓ (cuerpo sin «ECONNRESET», «E intacta», reintento 200) |
| C4 | OK | `baja.ts:25` (`conPagada` exige `suscripcionExterna`, `proveedor` ≠ `manual` y no `canceladaEnPasarela`); test «C4 · sin nada que cancelar no se llama a la pasarela» ✓ con gemelo de presencia |
| C5 | OK | la regla no lee `estado`, `suspendidaPor` ni `cancelarAlFinal`; test «C5 · con cancelación pendiente o cuenta suspendida también se anula» ✓ |
| C6 | OK | `grep -n anular capabase_core/src/cobro/lemonsqueezy.ts` vacío (Lemon Squeezy no trae `anular`); `baja.ts:36-37` cae a `cancelar(sus)` solo con la pagada; test «C6 · sin anular, Lemon Squeezy cancela la suscripción pagada» ✓ (un solo `DELETE …/v1/subscriptions/sub_1`) |
| C7 | OK | `baja.ts:30-32` decide el 409 antes de armar llamadas; `cobroManual().id` = «manual» (`manual.ts:16`); test «C7 · una suscripción de una pasarela que no está configurada responde 409» ✓ (a, b, c con «E intacta») |
| C8 | OK | `capabase.ts:3976-3982` mantiene `requireRole` y el nombre antes de la regla; test «C8 · nombre equivocado o rol sin permiso no llaman a la pasarela» ✓ (400 `confirmacion_incorrecta`, 403 literal) |
| C9 | OK | `TZ=UTC pnpm --filter @capabase/core exec vitest run test/baja-cobro.test.ts test/privacidad.test.ts test/cobro-contrato.test.ts test/cobro-contrato-moneda.test.ts test/cobro-mercadopago.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/integracion-cobro.test.ts test/integracion-cierre5.test.ts` → «Test Files 9 passed (9) · Tests 156 passed (156)», exit 0 |
| C10 | OK | `pagina-privacidad.tsx:24` (`role === "admin" && !estado.datos.soporte`; `Session.soporte` está en el nivel superior, `types.ts:1355`); la sección va después de `{children}` (`:33-34`); test «C10 · solo el admin ve Tus datos, debajo del contenido del nicho» ✓ |
| C11 | OK | `seccion-tus-datos.tsx:42-46` `<a href={urlExportar}>` con texto «Descargar datos» e icono `aria-hidden`; test «C11 · Descargar datos apunta a la exportación» ✓ |
| C12 | OK | `seccion-tus-datos.tsx:108-125` título, cuatro párrafos, `Campo` con la etiqueta, `disabled={!coincide}` con `coincide = escrito.trim() === nombreCuenta` (`:70`); test «C12 · el diálogo explica la baja y pide el nombre exacto» ✓ |
| C13 | OK | `useAccion(…, { mantenerTrasExito: true })` (`:69`), `cambiarApertura` no cierra en vuelo (`:73`), `AlertDialogCancel disabled={baja.pendiente}` (`:127`), `textoPendiente="Dando de baja…"` con U+2026 (`grep $'\xe2\x80\xa6'` → línea 129); test «C13 · la baja en vuelo no se repite ni se cierra y al terminar va a la portada» ✓ |
| C14 | OK | `MensajeError` (`role="alert"`, `piezas.tsx:39`) dentro del `<form>` del diálogo (`:126`); `useAccion` guarda `mensajeDeError(e)`; test «C14 · con error se ve el mensaje del servidor, nada se pierde y se puede reintentar» ✓ (502 literal y `SIN_CONEXION` canónico) |
| C15 | OK | `break-words` en el `ayuda` del campo (`:120`); los dos `grep -nE` de la spec sobre `seccion-tus-datos.tsx` no imprimen nada (exit 1 ambos); test «C15 · un nombre largo no desborda el diálogo» ✓ |
| C16 | OK | `TZ=UTC pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion src/integracion/permisos.test.tsx src/rutas/configuracion.test.tsx` → «Test Files 11 passed (11) · Tests 81 passed (81)», exit 0; con `--reporter=verbose`: «C28 · privacidad con el contenido del nicho» ✓ y «C8 · admin y lector en Configuración y bienvenida» ✓ |
| C17 | OK | `grep -n "No pudimos cancelar…\|Tu suscripción necesita…\|Cancela los trabajos en curso\|OneDrive" capabase_core/docs/PRIVACIDAD.md` → 171 (502), 176 (409), 178 («2. Cancela los trabajos en curso.»), 186 (OneDrive «no se borran»); §7 va de la línea 156 a la 198 (`## 8.` en 199): 171 < 178 y las cuatro clases están en §7 |

## Alcance (archivo del diff → dentro / fuera)

| Archivo | §4 | Veredicto |
|---|---|---|
| `capabase_core/src/cobro/baja.ts` | crear | dentro |
| `capabase_core/src/engine/capabase.ts` | modificar (+3/−1, solo `deleteOrg` y el import) | dentro |
| `capabase_core/test/baja-cobro.test.ts` | crear | dentro |
| `capabase_core/docs/PRIVACIDAD.md` | modificar (§7) | dentro |
| `capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx` | crear | dentro |
| `capa_estructura_sass/src/componentes/configuracion/index.ts` | modificar (+1 export) | dentro |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.tsx` | modificar | dentro |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad-tus-datos.test.tsx` | crear | dentro |
| `capa_estructura_sass/src/contenedores/configuracion/pagina-privacidad.test.tsx` | modificar (1 línea: `vi.mock`) | dentro (RO-99) |
| `capa_estructura_sass/src/integracion/permisos.test.tsx` | modificar (2 líneas: `vi.mock`) | dentro (RO-99) |

Alcance NO respetado: no hay cambios en `handler.ts`, `rutas.ts`, `client.ts`, adaptadores de cobro, `contrato.test-kit.ts`, `plataforma/suscripciones.ts`, `types.ts`, `ConfirmarAccion`, `useAccion`, `CONTRATO-UI.md`, ningún archivo de los nichos, `docs/_md/**` ni `docs/brain/spec-mapa.md`. Ningún archivo de `.claude/`, `.github/`, `scripts/fabrica/` ni `package.json`/lockfile.

## Reglas duras

- **reglas-proyecto §Estructura:** lo común va al núcleo (`cobro/baja.ts`) y al paquete (`seccion-tus-datos.tsx`); nada copiado en una app. OK.
- **§Mensajes:** los dos textos del servidor son los literales de la spec (`baja.ts:20-21`); sin exclamaciones (grep `[!¡]` en las líneas `+` de UI: solo `!` de código); los textos del diálogo son los de la spec (C12); nada técnico llega a la pantalla (`useAccion` → `mensajeDeError`; C3 prueba que «ECONNRESET» no sale en el cuerpo). OK.
- **§Regla D:** gerundio con U+2026, `disabled` en vuelo, `mantenerTrasExito`, rehabilita con error, confirmación previa (ADR-010) con nombre exacto. OK.
- **plataforma-datos:** no se escribe ningún estado ni marca en `suscripciones`; `baja.ts` solo lee (`canceladaEnPasarela`) y `deleteOrg` sigue borrando el registro como antes. OK (ver observación 2).
- **stack-app:** primitivas propias (`ui/alert-dialog`, `ui/button`, `comun/piezas`), colores solo del tema (`text-muted-foreground`, `text-foreground`, `variant="destructive"`), diálogo con título, botones con texto, `w-full` en móvil y `break-words` para el nombre. OK.
- **Seguridad:** rol y nombre antes de cualquier llamada externa (RO-118, C8); el detalle del fallo de la pasarela va a `console.error` con el `orgId` y `e.message` (`baja.ts:45`): no hay captura de consola hacia Sentry (`grep console.error\s*=` y `captureConsoleIntegration` vacíos), así que es solo el log del hosting. Sin `.env*`, `.data/` ni `idea_base/` en el diff. OK.
- **Spec (`docs/_md/**`) y mapa intactos.** `pnpm spec:check` → «spec-mapa.md al día · 126 archivos revisados · 0 errores». OK.

## Comandos que corrí (nube, `node_modules` presente en raíz y en los dos paquetes)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 90` | CUMPLE · carril `completo` · exit 0 |
| `pnpm typecheck` | 4 paquetes Done · exit 0 |
| `pnpm lint` | 0 errores, 7 warnings preexistentes en `capausuario_nicho_juridico` (archivos fuera del diff) · exit 0 |
| `TZ=UTC pnpm test` | core 125/125 archivos, 1497 tests · estructura 66/66, 343 · genérico 6/6, 14 · jurídico 44/44, 173 · exit 0 |
| `pnpm test:hooks` | 1052 tests, 1025 pass, 0 fail, 27 skipped · exit 0 |
| `pnpm brain:check` | exit 0 (solo avisos `[tamano]` de agentes, fuera del diff) |
| `pnpm spec:check` | exit 0 |
| `pnpm build` | los dos nichos construidos · exit 0 |
| C9 y C16 (comandos literales de la spec) | exit 0 ambos (arriba) |
| Los dos `grep` de C15 y el `grep` de C17 | salida vacía / líneas 171, 176, 178, 186 |

## Observaciones (no son FAIL; para `smorales-ia`)

1. **«las operaciones» en la pantalla común** (`seccion-tus-datos.tsx:38` y `:51`). Son los literales del pedido (spec C10, «Pedido: issue.md:33-37») y la propia spec lo deja abierto en P3. ADR-045 fija que el genérico usa «documentos» (`docs/brain/decisiones/ADR-045-interfaz-generica-v2.md:22`) y su `jobNoun` es «documentos» (`capausuario_nicho_generico/lib/pack.ts:14`), mientras «operaciones» es el `jobNoun` del jurídico (`pack.ts:493`). El paquete común ya tiene el mismo uso en `marco/trabajo-nocturno.tsx`, así que no lo marco como choque con la skill: queda como decisión de producto (¿usar el sustantivo del pack?).
2. **`deEmpresa` crea la suscripción de prueba si falta** (`plataforma/suscripciones.ts:96-105`). `deleteOrg` ahora la llama antes de borrar (`capabase.ts:3984`): en una empresa sin registro en `suscripciones` eso escribiría uno antes del borrado. Toda empresa registrada ya la tiene (`capabase.ts:911`) y una recién creada no tiene nada que cancelar (no puede dar 409 ni 502), así que no rompe «E intacta»; lo anoto por la regla de `plataforma-datos` sobre escrituras en `suscripciones`.
3. **Riesgo que la spec ya declara** (§6): un segundo `DELETE` de Lemon Squeezy sobre una suscripción ya cancelada no está cubierto por prueba; la primera baja real con pasarela la debe mirar el responsable. Nivel esperado alto: sin auto-merge.
