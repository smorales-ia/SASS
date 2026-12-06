VEREDICTO: PASA
Tarea 22 · tanda B (RF-18, RF-19, RF-20, RF-21, RF-22, RF-23, RF-24, RF-28, RF-31, RF-32, RF-33, INT-1) · vuelta 1 · modo tanda · HEAD `bceedec` · auditado el 2026-12-06 contra `origin/dev`
INTEGRACIÓN: PASA

## Cómo se midió
- Diff completo: `git fetch origin dev` y `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 64 archivos, 9101 inserciones, 79 borrados (solo `capabase_core/**`, `capausuario_nicho_juridico/lib/pack.ts` y `capausuario_nicho_juridico/tests/muestra.test.ts`).
- Criterios: los Cn de las 12 specs `01-spec-<RF>.md` leídas completas; CE1–CE4 con `node scripts/fabrica/alcance.mjs verificar 22`.
- Gate una sola vez sobre la cabeza de la tanda, medido por mí (no se leyó `04-gate.json`): ver «Comandos».
- No se leyó ningún informe `00`–`07`, `contexto.md`, `estado.json`, `issue.md` ni capturas ajenas.

## Criterios estándar (salida literal de `node scripts/fabrica/alcance.mjs verificar 22`)
```
CE1 OK · 191 archivos, todos en la spec o en .fabrica/tareas/22/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```
CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso `[tamano]` de `.claude/agents/revisor-ux.md` es previo a la tanda (`git show origin/dev:.claude/agents/revisor-ux.md | wc -l` → 61; `.claude/` sin cambios en el diff).

## Comandos corridos (cabeza de la tanda, `bceedec`)
| Comando | Resultado |
|---|---|
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0 |
| `TZ=UTC pnpm test` | exit 0 · `capabase_core`: 46 archivos, **681 tests passed (681)** · `capausuario_nicho_juridico`: 3 archivos, 4 passed |
| `pnpm test:hooks` | exit 0 · `# tests 950 · # pass 924 · # fail 0` (26 skipped) |
| `pnpm brain:check` | exit 0 (solo avisos `[tamano]` en `.claude/agents/*.md`, previos a la tanda) |
| `pnpm spec:check` | exit 0 · «113 archivos revisados · 0 errores · 0 avisos» |
| `pnpm build` | exit 0 · `capausuario_nicho_generico build: Done` · `capausuario_nicho_juridico build: Done` |
| `node scripts/fabrica/alcance.mjs verificar 22` | «Criterios estándar: CUMPLE» (arriba) |
| `git status --short` tras el build | vacío (el build no deja cambios) |

Cada «Verifica: <archivo> › «Cn · …»» de las specs se comprobó de dos formas: el nombre exacto del caso existe en el archivo (`grep -oE 'it\("C[0-9]+[^"]*"'`, listado abajo por archivo) y la suite completa salió en verde. Los criterios que la spec fija con `grep` los corrí yo (columna «Evidencia»).

## RF-18 · Proveedor de cobro (`capabase_core/test/cobro-proveedor.test.ts`, `cobro-contrato.test.ts`)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C15, C17–C21, C26 | OK | casos «C1 · sin proveedor configurado el cobro es manual» … «C26 · el manual no llama a ninguna pasarela» presentes en `cobro-proveedor.test.ts`; suite verde. Código: `src/cobro/proveedor.ts:64-76` (`cobroFromEnv`, aviso único con nombres de variables), `src/cobro/aplicar.ts:54-66` (registro previo en `eventos_cobro`, `Duplicado`), `src/plataforma/suscripciones.ts:132-153` (período nuevo, `manual` desde el fin vigente, `planProximo`→`planId`, suspensión del operador manda, `salioDe`), `aplicar.ts:97-98` (`cuenta_reactivada` solo desde `impago`/`cancelacion`), `suscripciones.ts:40-48` (`unMesDespues`, último día del mes) |
| C16 | OK | `grep -rl '"eventos_cobro"' src` → solo `src/cobro/aplicar.ts:69`; `grep -nE 'parseFloat\(|parseInt\('` y `monto.*Number\(` en `aplicar.ts`/`proveedor.ts` → sin resultados; `"diciembre"` solo en `src/util/chile.ts:237` |
| C22 | OK | `src/api/rutas.ts` suma `pub("POST","cobro/:proveedor/notificacion")`, `pub("GET","cobro/:proveedor/vuelta")`, `pub("POST","cobro/:proveedor/vuelta")`; `test/aislamiento.test.ts:348` suma las tres a `PUBLICAS_PERMITIDAS`; `aislamiento.test.ts` en verde en la suite |
| C23–C25 | OK | `cobro-contrato.test.ts:171` `probarContrato("ensayo bueno", …)`; casos C23–C25 presentes; `src/cobro/contrato.test-kit.ts:69-131` seis casos con los nombres y el orden de §3 y `finally { globalThis.fetch = anterior }` |
| C25 (grep) | OK | `vitest` importado solo en `src/cobro/contrato.test-kit.ts:10`; ningún `import`/`from` con `test-kit` en `src` |
| C27 | OK | `pnpm typecheck` y `pnpm test` exit 0 (la suite de avisos existente sigue en verde) |

## RF-19 · Datos de facturación (`capabase_core/test/facturacion.test.ts`, `test/aislamiento/casos-facturacion.ts`)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C16 | OK | casos «C1 · sin perfil devuelve los seis campos vacíos» … «C16 · aceptar una invitación no entrega el perfil» presentes; suite verde. Código: `src/cuentas/facturacion.ts` (`leerPerfil`, `guardarPerfil` con `isValidRut`/`formatRut` y la expresión de correo del núcleo, `exigirPerfilCompleto` lee de `orgs`, `sinPerfil`); `src/engine/capabase.ts:370,407,422,429,596` y `src/cuentas/invitaciones.ts:108` arman `org` con `sinPerfil`; `capabase.ts:500-510` `requireRole(s,"admin")` en leer y guardar |
| C17 | OK | `test/aislamiento/casos-facturacion.ts` creado; `aislamiento.test.ts` (C4, C7, C8) en verde |
| C18 | OK | «Completa los datos de facturación de tu empresa» y «Revisa el correo de facturación: no parece válido» aparecen una sola vez en `src`, en `cuentas/facturacion.ts:54` y `:46`; `grep -nE 'rutCheckDigit|% 11' src/cuentas/facturacion.ts` → sin resultados; importa `formatRut, isValidRut` de `../util/chile` (línea 9) |
| C19 | OK | `pnpm test` exit 0 (incluye `consola.test.ts`) |

## RF-20 · Cobro manual (`capabase_core/test/cobro-manual.test.ts`, `test/aislamiento/casos-contratar.ts`)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C21 | OK | casos «C1 · instrucciones por omisión y plan próximo guardado» … «C21 · el reintento desde la consola llega al operador por su id» presentes; suite verde. Código: `src/cobro/contratar.ts:33-57` (orden correo → plan → facturación → 409 → miembros → proveedor; `planProximo` tras `iniciar`; aviso solo con `manual`, correo caído a `console.error`); `src/cobro/manual.ts:17` (`CAPABASE_COBRO_INSTRUCCIONES` o texto por omisión); `src/avisos/avisos.ts` (destinatario `operadores` con `operadorId`, reintentos por id, «El operador ya no está activo»); `src/plataforma/acciones.ts:99-101` (`payments` aplica `pago_confirmado` con `idExterno` = id del cobro) |
| C13 | OK | «Quita personas antes de cambiar a este plan» una sola vez en `src`: `plataforma/limites.ts:61` |
| C22 | OK | `rutas.ts` agrega `emp("POST", "account/subscribe"),` (diff); `casos-contratar.ts` creado; `aislamiento.test.ts` verde |
| C23 | OK | `pnpm test` y `pnpm typecheck` exit 0; `git diff … consola-acciones.test.ts` muestra `-toBe("prueba")` → `+toBe("activa")` en el C9 (línea 343) |

## RF-21 · Mercado Pago (`capabase_core/test/cobro-mercadopago.test.ts`)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C12, C14–C25 | OK | casos «C1 · contratar crea la suscripción con pago pendiente» … «C25 · el adaptador no muestra sus secretos» presentes; suite verde. Código: `src/cobro/mercadopago.ts:70-80` (`mercadoPagoFromEnv` → `null` si falta `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` o `CAPABASE_APP_URL`), `:98-120` (`Authorization: Bearer`, `Content-Type`, `AbortSignal.timeout(10_000)`, errores «Mercado Pago respondió <status>» / «no respondió a tiempo»), `:150-170` (firma: `ts`,`v1`, `id:<minúsculas>;request-id;ts`, 10 min, `timingSafeEqual`), `:175-191` (`POST /preapproval` con exactamente `reason, external_reference, payer_email, auto_recurring, back_url, status`), `:193-197` (un `PUT` por `cambiarPlan`/`cancelar`/`reanudar`), `:207-212` (`procesarVuelta` nunca produce `pago_confirmado`); token y secreto solo en el cierre (`:94-96`) |
| C13 | OK | `grep -c timingSafeEqual src/cobro/mercadopago.ts` ≥ 1 (líneas 19 y 168); `grep -nE "\bv1 (===|!==)|(===|!==) v1…"` → sin resultados |
| C26 | OK | caso «C26 · una sola tabla por confirmar»; `grep -c '"init_point"' src/cobro/mercadopago.ts` → 1 (`POR_CONFIRMAR_MP.campoEnlacePago`, línea 33) |
| C27 | OK | `cobro-mercadopago.test.ts:741` `probarContrato("mercadopago", armarArnes())`; suite verde; `typecheck` exit 0 |

## RF-22 · Historial y facturas (`capabase_core/test/historial-cobros.test.ts`, `test/aislamiento/casos-historial-cobros.ts`)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C9 | OK | casos «C1 · las dos rutas están en RUTAS con sesión de empresa» … «C9 · el emisor manual no emite…» presentes; suite verde. Código: `rutas.ts` `emp("GET","account/payments")`, `emp("GET","account/payments/:id/invoice")`; `src/api/handler.ts:214-222` (`app.requireRole(s,"admin")` antes de buscar, `Content-Type: application/pdf`, `Content-Disposition: attachment; …`, `Cache-Control: private, no-store`); `src/cobro/historial.ts` (ítem con `id, fecha, periodo, monto, estado, folio?`; 404 «El cobro no existe» para ajeno e inexistente, «El cobro no tiene factura» para propio sin factura); `src/cobro/emisor-dte.ts` y `src/server.ts:12` exportan `EmisorDte`/`emisorDteManual` |
| C10 | OK | `casos-historial-cobros.ts` creado; `aislamiento.test.ts` (C4, C6, C7, C8, C10) en verde con los dos stores |

## RF-23 · Morosidad (`capabase_core/test/cobro-morosidad.test.ts`)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C17 | OK | casos «C1 · un rechazo abre la mora y avisa el día 0» … «C17 · la consola sincroniza una empresa con la misma función» presentes; suite verde. Código: `src/cobro/morosidad.ts:118-120` (`moraPorRechazo` solo desde `activa`/`prueba`), `:150-176` (tarea `morosidad`: días 3 y 7 por clave `<morosaDesde>:dia<n>`, suspensión al cumplir `diasGracia()` con `cuenta_suspendida` «falta de pago», período `morosaDesde`), `:179-208` (tarea `cobros`: cierre de cancelación → mora manual → `sincronizar` solo `activa`/`pago_pendiente`/`prueba` con `planProximo`), `:134-146` (`sincronizarEmpresa` única, 502 «No pudimos consultar al proveedor de cobro…»); `src/plataforma/acciones.ts:103-110` (`sync` usa esa función; «<proveedor>: <n> eventos nuevos» / «cobro manual: sin cambios»); `suscripciones.ts:160-182` (`entrarEnMora`, `suspenderPorImpago` con la regla dentro del `update`); `aplicar.ts:62` (`suscripcion_cancelada` solo se registra) |

## RF-24 · Cambiar, cancelar y reanudar (`capabase_core/test/cobro-cambios.test.ts`, `test/aislamiento/casos-cambios-plan.ts`)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C17, C19–C23 | OK | casos «C1 · el cambio de plan queda para el próximo período» … «C23 · cambiar, cancelar y reanudar no exigen correo confirmado» presentes; suite verde. Código: `src/cobro/cambios.ts:74-86` (orden plan → estado → cancelación pendiente → miembros → a convenir → proveedor → `planProximo`), `:89-103` (`cancel`/`resume` con proveedor antes del cambio local), `:110-117` (`cerrarCancelacionVencida`: proveedor, `suspendida (cancelacion)`, `cuenta_suspendida` «plan cancelado» con período `periodoFin`); `mercadopago.ts:197` `cerrarCancelacion` → `PUT … { status: "canceled" }`; `morosidad.ts:189-192` (el cierre corre primero en la tarea `cobros`); `plataforma/cuenta.ts:37-40` (`cancelarAlFinal` siempre, `planProximo` si existe); `capabase.ts:481-497` (`requireRole admin`, sin `exigirCorreoVerificado`) |
| C18 | OK | `rutas.ts` agrega `emp("POST","account/change-plan")`, `emp("POST","account/cancel")`, `emp("POST","account/resume")`; `casos-cambios-plan.ts` creado; `aislamiento.test.ts` verde |
| C24 | OK | `grep -rn "Quita personas antes de cambiar a este plan" src | wc -l` → 1 (`plataforma/limites.ts:61`) |

## RF-28 · Tareas programadas (`capabase_core/test/tareas.test.ts`)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C13, C17–C27 | OK | casos «C1 · las 8 tareas de RF-28 en orden» … «C27 · el motor corre las 8 tareas con sus cuerpos reales» presentes; suite verde. Código: `src/tareas/tareas.ts:23-32` (`TAREAS` en orden), `:60-67` (`claveCandado` con día/hora de Santiago), `:76-82` (`exigirSecretoCron`: 404 sin variable, 401 con huellas SHA-256 y `timingSafeEqual`), `:113-156` (candado por `insert`/`Duplicado`, error borra el candado, resumen sin mensaje); `src/api/handler.ts:368-372,450-451` (ruta atendida antes de `exigirIp`); `rutas.ts` `opr("POST","plataforma/tareas", false)`; `capabase.ts:224-237,301-302` (8 cuerpos conectados; `init()` corre las diarias con `solo: "diarias"`); `tareas/prueba.ts`, `tareas/cuota.ts` (solo el umbral más alto), `tareas/limpieza.ts` + `auth/{tokens,sesiones,intentos}.ts` |
| C13 (integración consola) | OK | `test/integracion-consola.test.ts:146-152` pasa a 28 rutas, 6 sin sesión, 22 con sesión; verde en la suite |
| C14 | OK | `timingSafeEqual` en `src/tareas/tareas.ts:15,81` |
| C15 | OK | `grep -rn '"No autorizado"' src` → exactamente `src/tareas/tareas.ts:35` |
| C16 | OK | `grep -n "plataforma/tareas" src/plataforma/operadores.ts` → línea 16, dentro del comentario de cabecera (primer `import` en la línea 19) |
| C28 | OK | `grep -nE '^\| (Sesiones|Enlaces de un solo uso|Intentos fallidos de ingreso) \|.*limpieza' docs/PRIVACIDAD.md` → 3 líneas (82, 83, 84) entre `## 4.` (72) y `## 5.` (91); `grep -n 'tarea diaria \`purga\`'` → 1 línea (76, fila de trabajos) |

## RF-31 · Estado de bienvenida (`capabase_core/test/bienvenida.test.ts`, `test/aislamiento/casos-bienvenida.ts`)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C16 | OK | casos «C1 · empresa nueva: solo el paso empresa está hecho» … «C16 · los datos de otra empresa no cuentan» presentes; suite verde. Código: `src/bienvenida/estado.ts:50-64` (equipo por `users` o `countTokens` de `auth/tokens.ts`; trabajo por `outputs`), `:70-86` (los cuatro pasos, solo `equipo` omitible, lectura sin escribir), `:99-109` (`skip` solo `equipo` → 400 «Este paso no se puede omitir»; `hide`), `:116-127` (`marcarPasosHechos` solo agrega, no borra, no escribe si no hay nada); `handler.ts:242-250` (`requireRole admin` en las POST); `capabase.ts:379` usa `NOMBRE_POR_OMISION`; `types.ts:466` `Org.bienvenida` |
| C17 | OK | `casos-bienvenida.ts` creado; `aislamiento.test.ts` verde |
| C18 | OK | «Mi organización» y «Este paso no se puede omitir» una sola vez cada uno, en `src/bienvenida/estado.ts:22,24`; `grep -n '"tokens"' src/bienvenida/estado.ts` → sin resultados |
| C19 | OK | `pnpm test` exit 0 |

## RF-32 · Trabajo de muestra (`capabase_core/test/muestra.test.ts`, `casos-muestra.ts`, `capausuario_nicho_juridico/tests/muestra.test.ts`)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C8, C11 | OK | casos «C1 · la ruta está en RUTAS con sesión de empresa» … «C11 · la sesión de soporte no crea el trabajo de muestra» presentes; suite verde. Código: `src/bienvenida/muestra.ts:24-37` (404 «Este producto no tiene documentos de muestra»; lee todos los archivos antes de `createJob`; primer ítem de cada `requires`; `addFiles`); `handler.ts:252` (201 `{ id }`); `types.ts:267` `Pack.muestras?` |
| C9 | OK | `casos-muestra.ts` creado; `aislamiento.test.ts` verde con los dos stores |
| C10 | OK | `capausuario_nicho_juridico/tests/muestra.test.ts` › «C10 · el nicho jurídico crea el trabajo de muestra con sus muestras/» (3 archivos, 4 tests passed); `capausuario_nicho_juridico/lib/pack.ts:517-526` declara `muestras` con `templateId: "escritura"` y los 4 archivos por `path.join(process.cwd(), "muestras", "Operación de ejemplo", …)` (sin «Borrador» ni «Inscripciones»); `pnpm typecheck` exit 0 en los dos paquetes |

## RF-33 · Secuencia de correos (`capabase_core/test/bienvenida-secuencia.test.ts`)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C25 | OK | casos «C1 · crear la cuenta emite bienvenida» … «C25 · la secuencia reutiliza el cierre y el cálculo» presentes; suite verde. Código: `capabase.ts:369-371` (`avisarBienvenida` tras `verificacion.enviar`); `src/bienvenida/secuencia.ts:57-65` (no lanza; `console.error` con el id, sin el correo), `:68-85` (`marcarPasosHechos`; recordatorio en `[72 h, 7 días)` por admin con `uid`, período «dia3»), `:105-128` (`prueba_por_terminar` desde 72 h antes, `cerrarPruebas` único, `prueba_terminada` de los últimos 7 días; nunca `cuenta_suspendida`); `avisos.ts:113-120` (`admins` + `datos.uid` → solo ese admin, rechaza si no es admin de la empresa); `textos.ts:111-112` («{dias} días» → «{dias} día» con `dias` = 1) |
| C25 (grep) | OK | `grep -n "\.update(" src/bienvenida/secuencia.ts` → sin resultados; `cerrarPruebas`, `tieneTrabajoGenerado` y `marcarPasosHechos` presentes (líneas 19, 22, 72, 74, 121) |
| C26 | OK | `pnpm test` exit 0; `git diff origin/dev...HEAD -- test/verificacion.test.ts test/integracion-cuentas.test.ts test/integracion-consola.test.ts ':(exclude).fabrica' \| grep -c '^-.*it("'` → **0** |

## INT-1 · Integración (`capabase_core/test/integracion-cobro.test.ts`, `integracion-bienvenida.test.ts`)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C10 | OK | casos «C1 · contratar con Mercado Pago lleva al pago y la vuelta regresa a la app sin activar» … «C10 · un solo lugar para cada pieza compartida» presentes en `integracion-cobro.test.ts`; `fetch` simulado (`:104` `vi.stubGlobal("fetch", …)`); suite verde |
| C11–C14 | OK | casos «C11 · la muestra no cuenta como trabajo generado…» … «C14 · la limpieza borra la invitación anulada y el paso equipo sigue hecho» presentes en `integracion-bienvenida.test.ts`; suite verde |
| C15 | OK | `pnpm test` (núcleo 681/681; jurídico 4/4, con `integracion-cobro`, `integracion-bienvenida`, `integracion-cuentas`, `integracion-consola` y `aislamiento` sin «failed») y `pnpm typecheck` exit 0 |
| Las 3 filas condicionales de §4 (`rutas.ts`, `tareas/tareas.ts`, `contratar.ts`) | OK | el bloque 6 no las tocó (`git log origin/dev..HEAD -- capabase_core` muestra que el último commit de código es `6fbe951`, solo los dos tests de integración) |

## Integración · las cuatro clases (medidas en el diff completo)
| Clase | Cn que la cubren | Veredicto | Evidencia |
|---|---|---|---|
| navegación | INT-1 C1, C11 | OK | `back_url` = `CAPABASE_APP_URL + /api/cobro/mercadopago/vuelta` (`mercadopago.ts:188`) y la ruta `GET/POST cobro/:proveedor/vuelta` existe en `rutas.ts`; la vuelta responde 303 a `/configuracion/plan?pago=confirmando` (`handler.ts:143`); los enlaces de los avisos van a `/configuracion/plan`, `/bienvenida` y `/plataforma` (`acciones.ts:23`, `secuencia.ts:29`, `contratar.ts:51`). La tanda no agrega pantallas (issue «Solo backend»); ver observación 1 |
| permisos | INT-1 C6, C7, C8 | OK | las 12 rutas nuevas con sesión son `emp(...)` (`rutas.ts`); rol admin en el motor para `subscribe`, `change-plan`, `cancel`, `resume`, `billing-profile` (`capabase.ts:472,483,489,495,501,507`) y en el handler para `payments`, `invoice`, `skip`, `hide` (`handler.ts:215,219,245,249`); `sample-job` hereda `requireRole(s,"editor")` de `createJob`; `GET onboarding` para cualquier rol (RF-31 · P4); soporte 403 en toda no-GET (regla previa del handler) y 403 en los GET solo-admin; las 3 rutas `cobro/*` son públicas por diseño (firma del adaptador) y solo existen para el proveedor elegido ≠ `manual` (`handler.ts:122-126`); `POST plataforma/tareas` solo con el Bearer del secreto y fuera de la lista de IP (`handler.ts:450-451`); matriz de aislamiento completa con 6 archivos `casos-*.ts` nuevos y `aislamiento.test.ts` verde |
| estados | INT-1 C2, C3, C4, C5, C10, C12, C13, C14, C15 | OK | toda transición la decide el servidor dentro del `update` de `plataforma/suscripciones.ts` (`pagoConfirmado`, `entrarEnMora`, `suspenderPorImpago`, `cerrarPrueba`, `fijarPlanProximo`, `marcarCancelacion`, `deshacerCancelacion`, `cerrarCancelacion`, líneas 132-247); el punto único `cobro/aplicar.ts` registra en `eventos_cobro` antes de los efectos; los recorridos de punta a punta están en `integracion-cobro.test.ts` C2–C5 y `integracion-bienvenida.test.ts` C12–C14, en verde |
| documentos | INT-1 C5, C9 (y las llamadas al proveedor en C1, C3, C4) | OK | el PDF de la factura sale de `storage.get(cobro.factura.archivo)` con `LocalStorage` en carpeta temporal (`historial.ts:33`); los correos van por un doble de `Correo.enviar`; Mercado Pago siempre por `fetch` simulado (`vi.stubGlobal("fetch", …)` en `cobro-mercadopago`, `cobro-cambios`, `cobro-proveedor`, `facturacion`, `integracion-cobro`; simulador propio en `cobro-contrato.test.ts:149`); ningún host real ni envío real |

## Alcance (archivo del diff → dentro/fuera)
Los 64 archivos del diff están en la unión de las tablas §4 de las 12 specs (comprobado uno a uno y por CE1). Dentro: `capabase_core/src/{api/handler.ts, api/rutas.ts, server.ts, types.ts, util/chile.ts, engine/capabase.ts}`, `src/auth/{intentos,sesiones,tokens}.ts`, `src/avisos/{avisos,textos}.ts`, `src/bienvenida/{estado,muestra,secuencia}.ts`, `src/cobro/{aplicar,cambios,contratar,contrato.test-kit,emisor-dte,historial,manual,mercadopago,morosidad,proveedor}.ts`, `src/cuentas/{facturacion,invitaciones}.ts`, `src/plataforma/{acciones,cobros,cuenta,limites,operadores,suscripciones}.ts`, `src/tareas/{cuota,limpieza,prueba,tareas}.ts`, `docs/PRIVACIDAD.md`, los 20 archivos de `capabase_core/test/**` (14 suites nuevas, 6 `aislamiento/casos-*.ts`, 5 tests existentes modificados solo en lo que su spec nombra), `capausuario_nicho_juridico/lib/pack.ts` y `capausuario_nicho_juridico/tests/muestra.test.ts`. Fuera de alcance: ninguno.

## Reglas duras
- `reglas-proyecto`: el cambio va al núcleo (`capabase_core/`), ninguna copia en una app; `capausuario_nicho_*/app/api/[...path]/route.ts` sin tocar; sin `.data/`, `.env*` ni `idea_base/` en el PR (`git diff --name-only` filtrado → vacío; `idea_base` sin cambios); montos en texto canónico (`aplicar.ts` guarda `ev.monto` tal cual; `mercadopago.ts:233-236` convierte solo para el JSON de la API, conforme a RF-21 S3); textos en español sobrio sin signos de exclamación; cada módulo nuevo del núcleo tiene su prueba en `capabase_core/test/` (gana la skill sobre los tests co-ubicados de `spec-factory`, como ya lo reportan las specs); la prueba del jurídico sigue en verde.
- `stack-app` §Doppler: ningún valor de secreto en código, test, log ni informe; el log de `cobroFromEnv` nombra solo variables (`proveedor.ts:68,70`); el token y el secreto de MP viven en el cierre del adaptador (`mercadopago.ts:94-96`); `CAPABASE_CRON_SECRET` se compara por huella (`tareas.ts:81`); los tests usan valores inventados obvios. `railway.json`, `doppler.yaml`, `nixpacks.toml`, `.env*`: sin cambios. §Sentry: no aplica (el núcleo no tiene ayudante de Sentry; los errores van a `console.error` con status, sin cuerpo: `mercadopago.ts:107-110`).
- R4 (intocables): `docs/_md/**` (Spec), `.claude/**`, `.github/**`, `scripts/fabrica/**`, `*.check.mjs`, `package.json`, `pnpm-lock.yaml`, `factory.config.json`: sin cambios en el diff (`git diff --quiet` → sin diferencias).
- Respuestas del responsable: cada criterio con `**Respuesta:**` se comprobó contra el código (p. ej. RF-18 · P1 `suscripciones.ts:134-137`; RF-18 · P2 `avisos.ts:84-85` + `aplicar.ts:91-93`; RF-18 · P3 `suscripciones.ts:143-147`; RF-20 · P1 `suscripciones.ts:206-211`; RF-21 · P2 `handler.ts` 500 genérico sin efectos; RF-22 · P1/P2 `handler.ts:215,219` + `historial.ts:30-32`; RF-23 · P1/P5 `morosidad.ts:160-163`, `aplicar.ts:62`; RF-24 · P3 `cambios.ts:74-86`; RF-28 · P1/P2 `handler.ts:450`, `tareas.ts:35`; RF-31 · P4/P5 `handler.ts:245,249`, `estado.ts:101`; RF-32 · P1/P2 `muestra.ts:30`; RF-33 · P1/P4/P6 `secuencia.ts:121`, `avisos.ts:113-119`, `textos.ts:111`; INT-1 · P1/P2/P3 `estado.ts:116-127`, `mercadopago.ts:126-130`, `morosidad.ts:84`). Ninguno hace lo que una Respuesta descartó.

## Observaciones (no son FAIL; para el responsable)
1. **Pantallas destino aún no existen.** `/configuracion/plan`, `/bienvenida` y `/plataforma` no existen en `capausuario_nicho_*/app/` (`ls -d capausuario_nicho_*/app/{configuracion/plan,bienvenida,plataforma}` → «No such file»). Es coherente con la tanda («Solo backend») y con la Spec, que fija esas rutas en RF-35/RF-37/RF-39 (otra tanda); `/configuracion/plan` ya era el enlace de los avisos en `origin/dev` (`plataforma/acciones.ts:22`, `plataforma/cuenta.ts:17`). Hasta que entren esas pantallas, la vuelta de Mercado Pago y los enlaces de los correos llevan a una página inexistente en el nicho.
2. **Mercado Pago · `cancelled` vs `canceled`.** `POR_CONFIRMAR_MP.estadoSuscripcionCancelada` es `"cancelled"` (lo que lee la consulta, `mercadopago.ts:41`) y `cerrarCancelacion` envía `{ status: "canceled" }` (literal de la Spec RF-24, `:197`). Los dos valores salen de la spec, pero la ortografía distinta debe confirmarse en el entorno de prueba de Mercado Pago (RF-21 S4 los declara provisionales).
3. `POST cobro/:proveedor/notificacion` corta cuerpos de más de 64 KB con 400 «La notificación es demasiado grande» (`handler.ts:73,183-184`): endurecimiento no pedido por la spec; no choca con ningún criterio.
4. `POST onboarding/sample-job` en un pack sin `muestras` responde 404 antes del rol: un lector o una sesión de soporte reciben 404 en vez de 403 en ese caso (la spec solo fija los roles con `muestras` declaradas; el 404 no revela nada). Con `muestras`, los roles se cumplen (C4, C11).
5. Los avisos `[tamano]` de `brain:check` sobre `.claude/agents/*.md` son previos a la tanda (`.claude/` sin cambios) y no cambian el exit 0.
6. Skill `reglas-proyecto` (pruebas en `capabase_core/test/`) gana sobre la regla de tests co-ubicados de `spec-factory`: así lo construyó la tanda y así lo reportan las 12 specs.
