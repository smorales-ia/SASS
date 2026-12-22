VEREDICTO: PASA
# Auditoría ciega · tarea 63 · tanda «cobro seguro y robustez del núcleo» · modo tanda (DF-041 · DF-043)
INTEGRACIÓN: PASA

Auditor ciego (etapa 8), 22-dic-2026. Leí solo las 9 specs (`01-spec-RF-14/18/21/22/23/24/28/35.md`, `01-spec-INT-1.md`),
las skills de proyecto, `docs/brain/reglas/capa-servidor.md` y `tests.md` (RO-99, RO-106, RO-110, RO-118) y la Spec por
el mapa (§1.5 RF-14, §1.6 RF-18–RF-24, §1.7 RF-28). Diff medido: `git fetch origin dev` y
`git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 39 archivos, +3642/−201. Todo comando de abajo lo corrí yo en
esta sesión (nube, `node_modules` presentes).

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 63`, salida literal)
```
CE1 OK · 156 archivos, todos en la spec o en .fabrica/tareas/63/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```
CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso de tamaño de `revisor-ux.md` no viene de esta rama
(`git diff origin/dev...HEAD --stat -- .claude .github package.json pnpm-lock.yaml` → vacío): ya está en `dev`.

## Gate (una sola vez, sobre la cabeza de la tanda, `5d07d78`)
| Comando | Resultado |
|---|---|
| `pnpm typecheck` | EXIT 0 (4 paquetes) |
| `pnpm lint` | EXIT 0 |
| `TZ=UTC pnpm test` | EXIT 0 · `@capabase/core` 65 archivos / **810 pruebas** · `capa_estructura_sass` 206 · `capausuario_nicho_generico` 12 · `capausuario_nicho_juridico` 16 |
| `pnpm test:hooks` | EXIT 0 · `# pass 1022` · `# fail 0` |
| `pnpm spec:check` | EXIT 0 · «126 archivos revisados · 0 errores · 0 avisos» |
| `pnpm build` | EXIT 0 · los dos nichos «Compiled successfully» |
| `node --test scripts/nuevo-nicho.test.mjs` | EXIT 0 · `# pass 3` · `# fail 0` (C17, C1, C2) |
| `git status --porcelain --untracked-files=all -- capausuario_nicho_generico capausuario_nicho_pruebasinenv capausuario_nicho_pruebamontaje` (después) | vacío |
| `pnpm --filter @capabase/core exec vitest run cobro-contrato cobro-mercadopago` | 74 pruebas en verde; los seis casos de siempre listados bajo «ensayo bueno» y bajo «mercadopago» |

Los nombres de las pruebas de cada «Verifica» existen tal cual en los archivos (medidos con `grep -nE '^\s*(it|test)\('`;
línea entre paréntesis) y todos pasaron dentro del `pnpm test` de arriba.

## Criterios de las specs (`<RF> · Cn → OK/FAIL → evidencia`)

### RF-14 · alta de operador sin enlace en el log (bloque 5)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `capabase_core/test/operadores-correo-real.test.ts:129` «C1 · con Brevo el enlace del arranque va en el correo y no en el log» · `fetch` con `vi.stubGlobal` (`:44`) |
| C2 | OK | `operadores-correo-real.test.ts:148` «C2 · con webhook …» |
| C3 | OK | `operadores-correo-real.test.ts:163` «C3 · con Brevo la invitación no devuelve ni registra el enlace» |
| C4 | OK | `operadores-correo-real.test.ts:182` «C4 · con Brevo caído la invitación responde 502 sin el enlace en el log» |
| C5 | OK | `operadores-correo-real.test.ts:201` «C5 · con Brevo sin red el arranque sigue y el log no trae el enlace» |
Alcance: `operadores.ts`, `operadores.test.ts` y `ayudantes/operador.ts` sin cambios (`git diff --stat` vacío) — como pide el NO.

### RF-18 · plan pagado, pago sin plan, tope de la notificación (bloque 2)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C10, C13 | OK | `capabase_core/test/cobro-plan-pagado.test.ts:156,174,187,208,227,242,262,268,286,302,314` con los nombres exactos de la spec · código: `plataforma/suscripciones.ts` `pagoConfirmado(…, pagado?)` (renovación / intento con `equalDecimals` / `calzo=false`), `cobro/aplicar.ts` emite `operador_pago_sin_plan` con `enlaceApp("/plataforma")` y `$`+miles |
| C5 | OK | `avisos/textos.ts` asunto «Pago sin plan asociado» y cuerpo literal de la Respuesta RF-18 · P1; `avisos/catalogo.ts` `operadores`, `SOLO_CORREO`, `apagable: false` |
| C11, C12 | OK | `cobro-contrato.test.ts:215` «C11 · la batería exige el id y la suscripción pagada», `:231` «C12 · la batería ampliada pasa con los dos arneses»; `contrato.test-kit.ts` exige `idExterno` y `suscripcionExterna` en «contratar redirige», «notificación válida…» y «sincronizar…»; seis casos con sus nombres bajo los dos arneses (comando de arriba) |
| C14–C17 | OK | `cobro-notificacion-tope.test.ts:80,89,99,112`; `api/handler.ts` `textoNotificacion` → 413 «La notificación es demasiado grande» con y sin `content-length`, `bytesConTope` corta el flujo, antes de `procesarNotificacion` |
| C18 | OK | `pnpm test` (incluye core y jurídico) y `pnpm typecheck` en 0; `avisos-catalogo`/`avisos-textos` con 19 eventos (RF-23 suma el suyo) |

### RF-21 · intento, anular, 502, tope (bloque 2)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C14 | OK | `cobro-mercadopago.test.ts:760–966`, catorce `it("#63 RF-21 · Cn · …")` con los nombres de la spec · código: `types.ts` `IntentoCobro` + `Suscripcion.intentos?`/`suscripcionExterna?`; `proveedor.ts` `idExterno?`, `suscripcionExterna?`, `anular?`; `mercadopago.ts` `iniciar` devuelve `idExterno`, `anular` (GET y PUT `estadoAnulacion: "canceled"`); `contratar.ts` `anularAnteriores` antes de `iniciar`, 502 `PROVEEDOR_CAIDO` importado de `morosidad.ts`, respuesta sin `idExterno`; `suscripciones.ts` `anotarIntento`/`marcarAnulado` en `update` |
| C15 | OK | = RF-18 · C17 (`cobro-notificacion-tope.test.ts:112`) |
| C16 | OK | 4 `pnpm` en 0 (gate); `grep -rl "No pudimos consultar al proveedor de cobro" capabase_core/src` → solo `capabase_core/src/cobro/morosidad.ts`; `grep -rn "intentosCobro" capabase_core/src` → nada; `grep -cE "^\s+intentos\?:" types.ts` → `1`; `grep -cE "^\s+suscripcionExterna\?:" types.ts` → `1` |
Pruebas viejas (RO-99): solo cambiaron las dos de §2 (`-expect(r).toEqual({ tipo: "redirigir", url: LINK })` y el `pago_confirmado` de `sincronizar`, que suma `suscripcionExterna: "pre-1"` y conserva `fecha: "2026-12-08"`).

### RF-22 · topes del cuerpo en rutas de archivo (bloque 4)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1, C3–C7 | OK | `capabase_core/test/topes-cuerpo.test.ts:137,152,164,182,191,208` con los nombres exactos · `handler.ts`: `exigirLargo` → 413, `cuerpoDeArchivo`/`formularioConTope` en las cinco rutas (`subirPlantilla`, `POST jobs/:id/files`, `POST jobs/:id/compare`, `PUT plataforma/payments/:id/invoice`), la factura ya no traga el 413 (`formularioDe(...).catch(() => null)` solo para el formulario) |
| C2 | OK | `consola-catalogo.test.ts:278` espera 413 y `req.bodyUsed === false`; el caso justo deja `factura.folio` «F-100» |
| C8 | OK | gate en 0 |

### RF-23 · mora falsa, devoluciones, cancelación en la pasarela, suspendidas con pago (bloque 3)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C3, C5–C7, C11–C14, C17, C18 | OK | `capabase_core/test/cobro-morosidad-cierre.test.ts:159,200,215,242,255,273,306,321,340,393,409,428` · código: `morosidad.ts` `moraPorRechazo(…, fecha?)` con `pagoPosterior` (día, estricto), `MOTIVO_DEVUELTO`, `seSincroniza` suma `suspendida (impago)`; `aplicar.ts` `rechazado()` avisa `operador_pago_devuelto` solo si entró en mora, `______` sin monto; `suscripciones.ts` `canceladaEnProveedor` (un `update`); `cambios.ts` sin `cerrarCancelacion` si `suscripcionExternaCancelada === suscripcionExterna` |
| C4, C10, C15, C16 | OK | `cobro-mercadopago-cierre.test.ts:87,115,122,147` · `mercadopago.ts`: `estadosCobroDevuelto: ["refunded","charged_back"]` en `POR_CONFIRMAR_MP`, `fecha` con `santiagoDay`, `suscripcionExterna` en `suscripcion_cancelada`, `sincronizar` la devuelve solo para `sus.suscripcionExterna` |
| C8 | OK | `avisos-catalogo.test.ts:185` «RF-23 · C8 · operador_pago_devuelto va a operadores, solo por correo y no se apaga»; textos literales de la Respuesta RF-23 · P1 en `avisos/textos.ts` |
| C9 | OK | `cobro-contrato.test.ts:247` «RF-23 · C9 · la batería exige la devolución»; `contrato.test-kit.ts` «rechazo produce pago_rechazado» exige `notificaciones.devolucion` con `devuelto: true` |
| C19 | OK | gate en 0; `grep -rl "el pago fue devuelto o desconocido" capabase_core/src` → exactamente `capabase_core/src/cobro/morosidad.ts`; diff de las pruebas viejas (`avisos-*.test.ts`, `integracion-cuentas.test.ts`, `cobro-morosidad.test.ts`) solo suma los dos eventos (17→19, 11→13 no apagables) y la llamada a E |

### RF-24 · cambiar, cancelar y reanudar sobre la suscripción pagada (bloque 3)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C4, C7 | OK | `cobro-mercadopago.test.ts:1014,1025,1032,1043,1056` · `mercadopago.ts` `cambiar`: `suscripcionExterna` sin búsqueda; sin él, solo `estadosSuscripcionPagada: ["authorized","paused"]`; sin ninguna, `HttpError(409, "No encontramos una suscripción activa para cambiar. Vuelve a contratar un plan.")` sin `PUT` |
| C5, C6, C9, C10 | OK | `cobro-cambios.test.ts:543,564,577,586` con los nombres exactos |
| C8 | OK | `cobro-contrato.test.ts:254` «RF-24 · C8 · la batería rechaza actuar sobre un intento abandonado»; `contrato.test-kit.ts` `intentoAbandonado` comprobado en «cambiar, cancelar y reanudar…»; arnés `mercadopago` en verde (comando de arriba) |
| C11 | OK | `pnpm test` en 0; `git diff origin/dev...HEAD -- capabase_core/test/integracion-cobro.test.ts` cambia solo la expectativa de C3 (`const desde` + «no hay GET a /preapproval/search» entre `change-plan` y su `PUT`) |

### RF-28 · tareas cada hora y salud (bloque 1, base)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1, C2 | OK | `capabase_core/test/dia-santiago.test.ts:16,26`; `util/chile.ts` `santiagoDay`, `santiagoDateTime`, `santiagoMonth` sobre un único `santiagoParts` |
| C3 | OK | `grep -rlE "Intl\.DateTimeFormat|timeZone" capabase_core/src` → exactamente `capabase_core/src/util/chile.ts`; `grep -rnE "function (diaEnSantiago|enSantiago)\b" capabase_core/src` → 0 líneas |
| C4 | OK | gate en 0; `soporte.test.ts`, `bienvenida-secuencia.test.ts`, `tareas.test.ts` sin diff; `avisos-textos`, `cobro-mercadopago` y `cobro-morosidad` sí cambian, pero por los bloques 2–3 (RO-99 en sus specs) y conservan las fechas («cambió el 4 de diciembre de 2026» en `avisos-textos.test.ts:245`; `fecha: "2026-12-02"` en `cobro-mercadopago.test.ts:620`; `fecha: "2026-12-08"` en `:589`) |
| C5–C8 | OK | `tareas-hora.test.ts:105,125,133,149`; `engine/capabase.ts` `setInterval(() => void this.reviewTasks(), 3_600_000).unref()`, `reviewTasks` con `try/catch` a `console.error` |
| C9 | OK | `grep -n "unref()"` → `capabase.ts:251`; `grep -c "no hay programador dentro del proceso" tareas.ts` → `0` |
| C10 | OK | `tareas-hora.test.ts:162` «C10 · dos réplicas sobre la misma base no repiten una tarea» (PGlite) |
| C11–C13 | OK | `tareas-hora.test.ts:191,202,219`; `capabase.ts` separa `started` (init) de `ready` (diarias) con los dos `catch` manejados; `handler.ts` `GET health` → `whenStarted()`, las demás → `whenReady()` |

### RF-35 · el nicho nuevo nunca copia `.env*` (bloque 5)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1, C2 | OK | `node --test scripts/nuevo-nicho.test.mjs` → `ok 2 - C1 · el nicho nuevo no copia los .env del genérico`, `ok 3 - C2 · la prueba no deja rastro ni toca un .env real`; limpieza en `finally` |
| C3 | OK | `# pass 3` / `# fail 0`; `git status --porcelain --untracked-files=all -- capausuario_nicho_generico capausuario_nicho_pruebasinenv capausuario_nicho_pruebamontaje` → vacío |
| C4 | OK | `grep -n "\.env" scripts/nuevo-nicho.mjs` → líneas 8 (cabecera), 35 y 38 (`!path.basename(p).startsWith(".env")`); el grep de lecturas (`readFileSync…\.env`) → nada |

### INT-1 · integración (bloque 6)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C13 | OK | `capabase_core/test/integracion-cobro-seguro.test.ts:331,365,390,406,434,459,488,504,521,544,563,583,613` con los trece nombres exactos; `fetch` y `Correo` simulados (`vi.stubGlobal`, `:116`) |
| C14 | OK | `grep -nE 'HttpError\(400, (textoTope|"La notificación es demasiado grande")' handler.ts` → nada; las cuatro suites de tope pasaron dentro de `pnpm test` |
| C15 | OK | los dos `grep` de RF-28 · C3 (arriba) |
| C16 | OK | los tres `grep` de RF-21 · C16 (arriba): nada / `1` / `1` |
| C17 | OK | `pnpm test` (core y jurídico), `pnpm typecheck`, `node --test scripts/nuevo-nicho.test.mjs` en 0; `git status` del genérico y del nicho de prueba vacío |

## Integración · las cuatro clases (medidas en el diff completo)
| Clase | Cn de INT-1 | Veredicto | Evidencia |
|---|---|---|---|
| navegación | `No aplica: navegación — … «Solo backend y scripts; ninguna pantalla»` (`01-spec-INT-1.md:344`) | OK | el diff no trae `app/**`, `components/**`, `*.tsx` ni `*.css` (stat de 39 archivos, todos `capabase_core/src|test` y `scripts/`) |
| permisos | C12, C13, C14 | OK | ninguna ruta nueva en `RUTAS`; `GET health` ya era pública y solo cambia qué espera (`whenStarted`); sesión y rol siguen resolviéndose en `handle` antes de la acción (RF-22 · C5, INT-1 · C13 (e): 401 con `bodyUsed === false`); la anulación de RF-21 va dentro de `contratar`, tras `requireRole(s,"admin")` (INT-1 · C12: 403 sin ninguna llamada a `fetch`); la notificación corta por tamaño antes de la firma (C13 (d), 413 y `fetch` sin llamadas) |
| estados | C1–C9, C15, C16 | OK | la skill `plataforma-datos` no define máquina de estados para este proyecto (se reporta): juzgo contra la del núcleo (`plataforma/suscripciones.ts`): toda transición (`activa`, `pago_pendiente`, `suspendida (impago/cancelacion)`, `cancelarAlFinal`, `anulado`, `pagado`) se decide en un `update` del servidor; `eventos_cobro`, `tareas_corridas` y `avisos` son el rastro; recorrido punta a punta en `integracion-cobro-seguro.test.ts` (un motor por caso) |
| documentos | C10, C11, C17 | OK | correos con doble de `Correo` y `fetch` con `vi.stubGlobal` en todos los archivos que tocan red (`integracion-cobro-seguro:116`, `operadores-correo-real:44`, `cobro-mercadopago-cierre:40`, `cobro-notificacion-tope:119`, `cobro-cambios:100,500`); INT-1 · C10 fija que toda URL anotada empieza con `https://mp.prueba.test/`; ningún envío real |

## Alcance (archivo del diff → dentro / fuera)
Los 39 archivos están en la unión de las tablas §4 (CE1 OK): `src/api/handler.ts` (RF-18/21/22/28) · `src/avisos/{catalogo,textos}.ts` (RF-18/23) · `src/avisos/contrasena.ts`, `src/bienvenida/secuencia.ts`, `src/plataforma/soporte.ts`, `src/tareas/tareas.ts`, `src/engine/capabase.ts`, `src/util/chile.ts` (RF-28) · `src/cobro/{aplicar,cambios,contratar,contrato.test-kit,mercadopago,morosidad,proveedor}.ts`, `src/plataforma/suscripciones.ts`, `src/types.ts` (RF-18/21/23/24/28/INT-1) · 19 archivos de `capabase_core/test/` (todos nombrados en alguna §4) · `scripts/nuevo-nicho.mjs`, `scripts/nuevo-nicho.test.mjs` (RF-35). Fuera de alcance: ninguno. Sin cambios en `.claude/`, `.github/`, `package.json`, lockfile, `docs/_md/` (Spec intacta: `spec:check` 0), `idea_base/`, `.env*`.

## Reglas duras
- Mensajes: todos literales del núcleo o de las Respuestas (413 «La notificación es demasiado grande», `textoTope`, `PROVEEDOR_CAIDO`, 409 de RF-24 · P2, asuntos/cuerpos de RF-18 · P1 y RF-23 · P1); sin exclamaciones ni texto técnico; `______` para el monto ausente (ADR-010).
- Montos: `equalDecimals` en `suscripciones.ts`; `formatNumber` solo para el aviso. Sin `Number` en comparaciones.
- Secretos: CE2 OK; los `console.error` nuevos registran solo `e.message` del adaptador (status o corte, nunca token: RF-21 · C5/C10, INT-1 · C7).
- Plantilla fija / IA: no se toca. Pantallas: ninguna (carril `sin-ui`). Un cambio que sirve a varios nichos va al núcleo (ADR-002): cumplido.
- Skills vs spec: las pruebas van en `capabase_core/test/` (skill `reglas-proyecto`), no co-ubicadas (`spec-factory`): gana la skill, como anotan las specs.
- RO-110 cumplida y superada (ya cubre el envío sin `content-length` y `POST jobs/:id/files`): el bibliotecario debe actualizar su texto («Hoy `POST jobs/:id/files` lee `formData()` sin `exigirLargo`» ya no es cierto). RO-118: sin rutas nuevas, rol antes de escribir (INT-1 · C12).

## Hallazgos (ninguno es FAIL; los dos primeros son para `smorales-ia` por ser riesgo alto)
1. **Comportamiento fuera de las specs (media, decisión de producto):** `plataforma/suscripciones.ts` `pagoConfirmado` pone `cancelarAlFinal: true` cuando el cobro es de la suscripción pagada que la pasarela ya informó cancelada (`suscripcionExternaCancelada === suscripcionExterna`), con su prueba `cobro-morosidad-cierre.test.ts:358` «C13 · un cobro de la suscripción que la pasarela ya informó cancelada deja la cuenta activa hasta el nuevo fin». Ninguna §3 SÍ lo pide (RF-23 solo fija el efecto del evento `suscripcion_cancelada`). Cierra un hueco real (una cuenta reactivada desde impago con su suscripción ya cancelada en Mercado Pago quedaría `activa` sin que nadie la cerrara), coherente con la Respuesta RF-23 · P4, pero es una regla nueva que la Spec no tiene: conviene que el responsable la confirme o la pida en la Spec.
2. **Orden de aplicación en un lote (baja):** `cobro/morosidad.ts` `sincronizarEmpresa` aplica los `pago_confirmado` antes que el resto del lote, con prueba `cobro-morosidad-cierre.test.ts:171`. No está en la spec; sostiene la regla de la mora falsa dentro de una misma sincronización y no altera lo devuelto por el proveedor.
3. **Formato (baja):** `capabase_core/test/avisos-catalogo.test.ts` quedó `const A ="org_a_prueba";` (sin espacio); el lint del gate no corre sobre el núcleo, así que no lo detecta.
4. **Preguntas abiertas que el código resolvió por supuesto (informativo):** RF-21 · P2 (fallar al anular un intento sin pagar → 502, S1) y RF-21 · P1 (no se anula al contratar un plan `manual`, C14 c) están construidas tal como sus S1/S2 y C11/C14; RF-23 · P1 (`resume` sobre una cancelada) queda como hoy. Las specs ya las dejan al responsable.
5. **Brain (informativo):** `.claude/agents/revisor-ux.md` tiene 61 líneas (aviso de `brain:check`); ya estaba en `dev`, no es de esta rama.

## Nota sobre las clases de integración
`plataforma-datos` y `plataforma-automatizacion` están vacías para este proyecto: las clases `estados` y `documentos` se midieron contra el núcleo (`suscripciones.ts`, `avisos/`) y contra los dobles de `fetch`/`Correo`, no contra una máquina de estados ni un orquestador externos.
