VEREDICTO: PASA

# Auditoría ciega · tarea 154 · vuelta 2

Rama `fabrica/154-contactar-confirmacion-plan-datos` contra `origin/dev` (HEAD `d836176`). Leí solo `01-spec.md`, el código del diff, la Spec §1.9 (RF-38, RF-39), las skills de proyecto y `docs/brain/reglas/ui.md` (RO-121). No leí informes 02–07, `contexto.md`, `00-recepcion.md`, `estado.json`, `issue.md` ni capturas ajenas.

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `configuracion-plan.tsx:130-133` (`elegir` abre `DialogoContratar` si `!enCurso`; ya no hay `contactar` ni `onContactar`, `:150-159`); `dialogo-contratar.tsx:117` (`pagoManual = !tienePrecio`), `:184-193` (filas «Plan» e «Incluye»), `:222` (aviso del operador), `:241` («Enviar pedido»), `:233` («Cancelar»); el texto del procesador queda en la rama `!pagoManual` (`:225-228`). Test «#154 · C1 · Contactar en prueba abre el diálogo sin enviar» ✓ |
| C2 | OK | Misma rama de código: `enCurso` solo con `activa`/`pago_pendiente` (`configuracion-plan.tsx:124`). Test «#154 · C2 · Contactar en suspendida abre el diálogo sin enviar» ✓ |
| C3 | OK | `dialogo-contratar.tsx:232` («Cancelar» → `cambiarApertura(false)`), `:119-126` (solo cierra si no está `bloqueado`). Test «#154 · C3 · Cancelar cierra sin enviar» ✓ |
| C4 | OK | `dialogo-contratar.tsx:235-242` (`BotonAccion` con `pendiente` y `textoPendiente="Enviando…"`), `:232` («Cancelar» `disabled={contratar.pendiente}`), `:114` y `:120` (en vuelo no cierra: Escape ni clic fuera), `:130` (sin botón de cerrar), `:157-159` (éxito → `VistaInstrucciones` en el mismo diálogo, «Instrucciones de pago» `:53`). Test «#154 · C4 · Enviar pedido en vuelo y con éxito» ✓ (1 llamada con `"inicial"`, un solo `role="dialog"`) |
| C5 | OK | `use-accion.ts:32-35` (error → `mensajeDeError`, `pendiente=false`), `dialogo-contratar.tsx:230` (`MensajeError` dentro del diálogo). Test «#154 · C5 · error al enviar el pedido» ✓ con `ApiError(400, …)` y `ApiError(0, SIN_CONEXION)`; el test además afirma el reintento (RO-121) y el literal de `SIN_CONEXION` |
| C6 | OK | `dialogo-contratar.tsx:131-155` (vista «Completa los datos de facturación de tu empresa para contratar.» con enlace «Completar datos de la empresa» a `empresaHref`=`/configuracion/empresa`, `configuracion-plan.tsx:31,179`); sin «Enviar pedido». Test «#154 · C6 · Contactar sin datos de facturación» ✓ |
| C7 | OK | `pagoManual` es `false` con precio: «Continuar al pago» y el texto del procesador (`dialogo-contratar.tsx:225-228,241`). Test «#154 · C7 · un plan con precio sigue yendo al pago» ✓ |
| C8 | OK | `configuracion-plan.tsx:131` (`enCurso` → `DialogoCambiarPlan`). Test «#154 · C8 · con la cuenta en curso Contactar no cambia» ✓ |
| C9 | OK | `plan-actual.tsx:63` (`enlaceDatos` si `datosHref` y `estado === "suspendida"`), `:139-146` (`Link` «Descargar tus datos» dentro de la `section aria-labelledby="plan-actual-titulo"`, `:66-67`); `configuracion-plan.tsx:34,146` (`PRIVACIDAD_HREF` = `/configuracion/privacidad`). Test «#154 · C9 · enlace a Tus datos con la cuenta suspendida» ✓ con los 4 motivos |
| C10 | OK | `plan-actual.tsx:63` (`cuenta.cancelarAlFinal`), `:107` (el bloque se abre también solo por `enlaceDatos`). Test «#154 · C10 · enlace a Tus datos con una cancelación en curso» ✓ |
| C11 | OK | `configuracion-plan.tsx:88-96` (quien no es admin monta `PlanActual` sin `datosHref`); `plan-actual.tsx:63` (sin `datosHref`, sin suspensión ni cancelación → `null`). Test «#154 · C11 · sin enlace fuera de suspensión o cancelación, o sin ser admin» ✓ |
| Prueba vieja | OK | «C12 · contactar por un plan sin precio» eliminada (diff de `configuracion-plan.test.tsx`, −27 líneas); el reporter verbose no la lista |

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 154`)

```
CE1 OK · 36 archivos, todos en la spec o en .fabrica/tareas/154/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```
CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso `[tamano]` de CE3 es de un archivo que no está en el diff (preexistente en `dev`).

## Alcance (`git diff origin/dev...HEAD -- . ':(exclude).fabrica'`)

| Archivo | §4 | Dentro / fuera |
|---|---|---|
| `capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx` | sí | dentro |
| `capa_estructura_sass/src/componentes/plan/plan-actual.tsx` | sí | dentro |
| `capa_estructura_sass/src/contenedores/configuracion-plan.tsx` | sí | dentro |
| `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` | sí | dentro |

Alcance NO comprobado: `capabase_core/`, `capausuario_nicho_*`, `package.json`, lockfile, `.claude/`, `.github/`, `scripts/`, `docs/`, `plantillas/` sin cambios (`git diff … | wc -l` = 0). `DialogoInstrucciones` y `onContactar` siguen exportados (`componentes/plan/index.ts:5-10`, `selector-de-planes.tsx:30`); `textoSuspension` sin cambios (0 líneas del diff lo nombran); `seccion-tus-datos.tsx`, `pagina-privacidad.tsx` y `dialogo-cancelar.tsx` sin cambios.

## Reglas duras

- `reglas-proyecto` §Mensajes: textos nuevos «Revisa el resumen antes de enviar el pedido.» y «Este plan no se paga en línea. Al enviar el pedido, un operador coordinará el pago contigo.» en tuteo, sin exclamaciones (las `!` de las líneas agregadas son operadores, no texto visible), sin plazos ni canales que el código no cumple; el error llega por `mensajeDeError` (`use-accion.ts:8-10`). OK.
- §Regla D: gerundio con U+2026 («Enviando…»), doble envío imposible (`pendiente` deshabilita, medido en C4), «Cancelar» deshabilitado en vuelo, error rehabilita con mensaje en el diálogo (C5). OK.
- ADR-010: confirmación antes del envío irreversible (el propio diálogo). OK.
- `stack-app`: `lucide-react` (`Mail`, `Download`), `Button`/`Dialog` propios de `src/ui/`, colores solo de tema (`text-muted-foreground`, `border-border`), enlace `h-11 w-full sm:h-10 sm:w-auto` para 375 px, icono `aria-hidden`. Sin Next 16 ni `@base-ui/react`. OK.
- `plataforma-datos`: la pantalla solo lee `estado` y la marca `cancelarAlFinal`; ningún estado se escribe. OK.
- Nombres en español en `componentes/` y `contenedores/` (`pagoManual`, `enlaceDatos`, `datosHref`). OK.
- Spec (`docs/_md/**`) y mapa intactos (no están en el diff; `pnpm spec:check` al día).
- Nada de `.data/`, `.env*` ni `idea_base/` en el PR (grep en los archivos del diff: 0).

## Comandos que corrí (nube, `node_modules` presentes)

| Comando | Resultado |
|---|---|
| `pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion-plan.test.tsx --reporter=verbose` | 39 passed (39): los 11 «#154 · C1»…«#154 · C11» ✓ |
| `pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion-plan.test.tsx src/componentes/plan` | 4 files, 52 passed (52): `precio-iva`, `precio-usd`, `operaciones` siguen en verde |
| `pnpm test` | core 140 files / 1628 ✓ · estructura 69 / 358 ✓ · genérico 6 / 14 ✓ · jurídico 51 / 226 ✓ |
| `pnpm typecheck` | 4 paquetes Done, sin errores |
| `pnpm lint` | 0 errores; 7 warnings preexistentes en tests del jurídico que no están en el diff |
| `pnpm spec:check` | mapa al día, 127 archivos, 0 errores, 0 avisos |
| `pnpm test:hooks` | 1052 tests, 1025 pass, 0 fail |
| `node scripts/fabrica/alcance.mjs verificar 154` | CUMPLE (arriba) |

`pnpm build` no se corrió: el diff no toca páginas (`app/**`) ni configuración (regla d. del auditor); `typecheck` y `lint` cubren los archivos cambiados.

## Observaciones (no son FAIL)

- El encabezado de `configuracion-plan.test.tsx:3` sigue diciendo «(C4 a C28)» aunque ahora el archivo trae también los casos «#154 · C1…C11». Cosmético.
- Tras un pedido manual exitoso la cuenta no se vuelve a leer (`planProximo` queda fijado en el servidor sin reflejo hasta recargar). Era así antes del cambio (el `contactar` anterior tampoco recargaba) y la spec no lo pide: queda como nota para el responsable, no para esta tarea.
