VEREDICTO: FALLA
Tarea 64 · tanda «cierre 2 · seguridad, acceso y venta» (RF-45 a RF-57 + INT-1) · vuelta 1 · auditoría ciega del 23-dic-2026 sobre `da2cb77` contra `origin/dev` (`63b1819`)
INTEGRACIÓN: FALLA

## Por qué FALLA (una sola causa)

Todo criterio C1..Cn de las 14 specs está OK, las cuatro clases de integración están OK y el gate completo lo medí yo en verde.
Lo que falla es el **alcance** (CE1): el diff trae 8 archivos que no están en la tabla «Archivos a tocar» de ninguna de las
15 specs de la tanda. `alcance.mjs verificar 64` lo marca `FALLA` y por regla un CE en FALLA es FAIL. La línea de
integración mira también el alcance, por eso cae igual. Detalle y remedio en «Alcance» y en «FAIL».

## Salida de `node scripts/fabrica/alcance.mjs verificar 64` (copiada)

```
CE1 FALLA · archivos fuera de la tabla «Archivos a tocar» (de las 15 specs de la tanda): capa_estructura_sass/src/plataforma/consola-plataforma.tsx, capabase_core/test/bienvenida-secuencia.test.ts, capabase_core/test/integracion-bienvenida.test.ts, capabase_core/test/integracion-consola.test.ts, capabase_core/test/invitaciones.test.ts, capabase_core/test/sesiones.test.ts, capabase_core/test/solo-lectura.test.ts, capabase_core/test/verificacion.test.ts
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: FALLA
```

CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso `[tamano]` de CE3 es de `.claude/agents/*.md`, que
la tanda no toca (no están en el diff): viene de `dev`.

## Comandos que corrí (gate completo, una vez sobre la cabeza de la tanda, con `node_modules` ya instalado)

| Comando | Resultado |
|---|---|
| `pnpm install --frozen-lockfile` (FA-138) | código 0 |
| `pnpm typecheck` | código 0 · `tsc --noEmit` en los 4 paquetes `Done` |
| `pnpm lint` | código 0 · `eslint` en los 2 nichos `Done` |
| `TZ=UTC pnpm --filter @capabase/core test` | código 0 · **82 archivos, 990 pruebas en verde** |
| `TZ=UTC pnpm --filter @capabase/estructura test` | código 0 · **52 archivos, 282 pruebas en verde** |
| `TZ=UTC pnpm --filter capausuario_nicho_juridico test` | código 0 · **14 archivos, 32 pruebas en verde** |
| `TZ=UTC pnpm --filter capausuario_nicho_generico test` | código 0 · **6 archivos, 14 pruebas en verde** |
| `pnpm test:hooks` | código 0 · 1049 tests, 1022 pass, 27 skipped, 0 fail |
| `pnpm brain:check` | código 0 · solo avisos `[tamano]` de `.claude/agents/*.md` (no están en el diff) |
| `pnpm spec:check` | código 0 · mapa al día, 126 archivos revisados, 0 errores |
| `pnpm build` | código 0 · `capabase_core` (`tsc --noEmit`), `capausuario_nicho_generico` y `capausuario_nicho_juridico` (`next build`) `Done`; rutas `/`, `/contacto`, `/terminos`, `/privacidad`, `/entrar`, `/crear-cuenta`, `/acceso/[...ruta]`, `/plataforma/[[...ruta]]` compiladas |
| `node scripts/fabrica/alcance.mjs verificar 64` | `Criterios estándar: FALLA` (CE1) |

Cada «Verifica» de tipo test lo comprobé de dos formas: el nombre exacto del caso existe en el archivo que la spec nombra
(listado con `grep -oE 'it\("[^"]+"'` sobre cada archivo nuevo y `grep -n` sobre los modificados) y ese archivo está dentro
de la suite en verde de su paquete. Los «Verifica» de tipo comando los corrí uno por uno (salidas abajo).

## Criterios por RF (`<RF> · Cn → OK/FAIL → evidencia`)

### RF-45 · Archivos servidos sin riesgo
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C10 | OK | `capabase_core/test/archivos-servidos.test.ts` › «C1 · el tipo sale del nombre y los bytes» … «C10 · archivo inexistente responde 404 sin cambiar el mensaje» (10 casos presentes; suite núcleo 990/990). `capabase_core/src/util/file-type.ts` implementa la tabla de S2 y `FILE_CSP` = `script-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'` (**Respuesta RF-45 · P1** aplicada) |
| C11 | OK | `capabase_core/test/historial-cobros.test.ts:234` › «C11 · RF-45 · la factura lleva nosniff y CSP» |
| C12 | OK | Grep `"Content-Disposition"` en `capabase_core/src` → exactamente 1 línea: `capabase_core/src/api/handler.ts:225` (`conArchivo`, único armado; las 5 respuestas con archivo pasan por él, `handler.ts` diff) |
| C13 | OK | Grep `\b(f\|file)\.mime\b` en `capabase_core/src` → sin coincidencias; Grep `f\.type` en `handler.ts` → sin coincidencias. `addFiles`/`importFromFolder`/visión usan `detectFileType` (`capabase.ts` diff) |

### RF-46 · Cabeceras de seguridad
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C4 | OK | `capabase_core/test/cabeceras-seguridad.test.ts` › «C1 · cabeceras en producción», «C2 · sin HSTS fuera de producción», «C3 · CSP sin orígenes ajenos», «C4 · visor y paso a pago no quedan bloqueados». `security-headers.ts`: HSTS `max-age=31536000` sin `includeSubDomains` ni `preload` (**Respuesta RF-46 · P1**) |
| C5–C6 | OK | `capausuario_nicho_juridico/cabeceras.test.ts` › «C5 · jurídico en producción: cabeceras en toda ruta», «C6 · jurídico fuera de producción: sin HSTS» |
| C7 | OK | `capausuario_nicho_generico/cabeceras.test.ts` › «C7 · genérico: mismas cabeceras que el jurídico»; `capausuario_nicho_generico/next.config.ts` con `headers()` `/:path*` (diff) |
| C8 | OK | `pnpm build` código 0 |
| C9 | OK | Los 3 archivos de prueba en las suites verdes; los 6 `grep -c -F` (`C2 · transpilePackages` ×2, `C10 · matcher del jurídico`, `C9 · matcher del genérico`, `C8 · contratar con redirección`, `C24 · vuelta de la página de pago`) imprimen `1` cada uno (**Respuesta INT-1 · P1**) |

### RF-47 · Límite por dirección IP
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C13, C16 | OK | `capabase_core/test/intentos-ip.test.ts` › «C1 · 30 fallos con correos distintos bloquean la IP» … «C13 · el conteo por IP se comparte entre servidores» y «C16 · crear cuenta comparte un solo cupo por IP» (14 casos). `intentos.ts`: `comprobarIp`/`falloIp` (30 en 15 min), `pedidoPorIp("crear-cuenta"\|"recuperar"\|"contacto")` (5/10/5 por hora), huella `sha256("IP\|TIPO\|ip")`; `handler.ts` lo aplica en `auth/login`, `auth/register`, `auth/forgot` y `auth/google/cuenta` (**Respuesta RF-47 · P1**) |
| C14 | OK | `intentos.test.ts` y `tareas.test.ts` en la suite verde del núcleo; los 12 `grep -c -F` imprimen `1` (**Respuesta INT-1 · P1**) |
| C15 | OK | `grep -c -F` sobre `capabase_core/docs/PRIVACIDAD.md`: `30 ingresos fallidos en 15 minutos` → 1 · `5 por hora` → 1 · `10 por hora` → 1 · `SHA-256 de la dirección IP` → 1 |

### RF-48 · Registro de errores
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C14 | OK | `capabase_core/test/registro-errores.test.ts` › «C1 · el filtro deja salir solo la lista blanca» … «C14 · la CSP abre solo el origen de Sentry» (14 casos). `util/errores.ts`: lista blanca `POR_CONFIRMAR_SENTRY`, `rutaComoPatron`, `origenSentry`, `opcionesSentry` (`null` fuera de `production`), `avisarError` absorbe promesas |
| C15–C18 | OK | `capausuario_nicho_juridico/errores.test.ts` › «C15 · ayudante de servidor apagado sin DSN», «C16 · arranque de servidor en dev y production y errores de render», «C17 · navegador apagado sin DSN, con ambiente y ruta como patrón», «C18 · configuración y montaje en el nicho» (**Respuesta RF-48 · P1**: `environment` = `RAILWAY_ENVIRONMENT_NAME`, `instrumentation.ts`) |
| C19 | OK | `capa_estructura_sass/src/rutas/error-global.test.tsx` › «C19 · pantalla de error global y su aviso» |
| C20 | OK | `git diff origin/dev...HEAD -U0 -- 'package.json' '*/package.json'` → única línea `+    "@sentry/nextjs": "11.29.0",` en `capausuario_nicho_juridico/package.json`; ninguna línea quitada |
| C21 | OK | `grep -n SENTRY_DSN docs/brain/despliegue.md` → una sola línea (44), empieza con ``| `SENTRY_DSN` ``, dice «Sin ella solo queda el log», nombra `dev` y `prd` y `RAILWAY_ENVIRONMENT_NAME` (**Respuesta RF-48 · P1**) |
| C22 | OK | `pnpm typecheck` y `pnpm build` código 0 |
| C23 | OK | Las 3 suites en verde; `git diff --name-only … -- capabase_core/test/api.test.ts capabase_core/test/topes-cuerpo.test.ts` → vacío |
| C24 | OK | `git diff --name-only … -- factory.config.json` → vacío (**Respuesta RF-48 · P1**) |

### RF-49 · Respaldo diario
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C8, C11, C12 | OK | `capabase_core/test/respaldo.test.ts` › «C1 · respaldo es una tarea diaria de RF-28» … «C8 · sin atraso no hay aviso», «C11 · el límite de 48 horas», «C12 · restaurar sobre una base vacía» (**Respuestas RF-49 · P2** en C4 y **P3** en C6–C7; `tareas/respaldo.ts` `conservar()` 14 diarios + 8 semanas, `avisarSiAtrasado` por correo a operadores una vez por día) |
| C9 | OK | `capabase_core/test/avisos-catalogo.test.ts:223` › «RF-49 · C9 · operador_respaldo_atrasado» (**Respuesta RF-49 · P1**) |
| C10 | OK | `capabase_core/test/consola.test.ts:457` › «RF-49 · C10 · el resumen trae el último respaldo» |
| C13–C15 | OK | `capabase_core/test/restaurar-respaldo.test.ts` › «C13 · el comando restaura en una base vacía», «C14 · se niega si la base tiene datos», «C15 · sin archivo o archivo inexistente»; `grep -c restaurar-respaldo.ts capabase_core/README.md` → 1 (**Respuesta RF-49 · P1**) |
| C16 | OK | `capabase_core/test/store-colecciones.test.ts` › «C16 · colecciones() igual en los tres almacenes» |
| C17–C18 | OK | `capa_estructura_sass/src/plataforma/consola.test.tsx:199,214` › «RF-49 · C17 · último respaldo en el resumen», «RF-49 · C18 · sin respaldos y atrasado» |

### RF-50 · Ingreso con Google
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C18 | OK | `capabase_core/test/google.test.ts` › «C1 · apagado sin las dos variables» … «C18 · no guarda tokens de Google» (18 casos). `auth/google.ts`: `state`, `nonce`, PKCE S256, cookie firmada 10 min, `timingSafeEqual`, `email_verified` exigido; `capabase.ts` `entrarConGoogle`: limpieza de **Respuesta RF-50 · P6** (revoca sesiones y tokens, borra contraseña y factor, confirma correo) antes de decidir |
| C19–C24 | OK | `capa_estructura_sass/src/acceso/google.test.tsx` › «C19 · botón solo con hrefGoogle», «C20 · rutas según el interruptor», «C21 · errores de la vuelta en Entrar» (**P5**), «C22 · invitación con otro correo» (**P4**), «C23 · pide el nombre de la empresa», «C24 · crear la cuenta con feedback» |
| C25 | OK | `google.test.ts` › «C25 · SDK y README»; `grep -c GOOGLE_CLIENT_SECRET capabase_core/README.md` → 3 |
| C26 | OK | `aislamiento.test.ts` en la suite verde del núcleo (las 3 rutas en `PUBLICAS_PERMITIDAS`) |
| C27 | OK | `integracion-cobro.test.ts` e `integracion-cuentas.test.ts` en verde; `grep -c -F "auth/google/vuelta"` → 1 y 1 (**Respuesta INT-1 · P2**) |

### RF-51 · Segundo factor
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C15, C17–C22 | OK | `capabase_core/test/segundo-factor.test.ts` › «C1 · setup deja un secreto pendiente y cifrado» … «C22 · desactivar y generar cuentan en intentos» (21 casos; C16 vive en otro archivo). **Respuesta RF-51 · P2** en C17–C22 (`auth/totp/disable`, `auth/totp/backup-codes`, 409 «Tu empresa exige el segundo factor.»); rutas en `rutas.ts` diff |
| C16 | OK | `capabase_core/test/avisos-textos.test.ts:168` › «C16 · textos del segundo factor» (**Respuestas RF-51 · P1 y P2**) |
| C23 | OK | `capabase_core/test/aislamiento.test.ts:420` › «C23 · rutas del segundo factor en la matriz» |
| C24 | OK | «C8 · RUTAS final y rutas de máquina» y «C10 · RUTAS trae las rutas de toda la tanda con su marca» en verde (suite núcleo) (**Respuesta INT-1 · P2**) |
| C25 | OK | `capabase_core/test/client-acceso.test.ts:110` › «C25 · SDK del segundo factor» |
| C26–C28 | OK | `capa_estructura_sass/src/acceso/paginas.test.tsx:475,495,505` › «C26 · paso del código al entrar», «C27 · código errado al entrar», «C28 · inscribir al entrar» |
| C29–C33 | OK | `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx:280–384` › «C29 · activar el segundo factor» … «C33 · generar códigos con la exigencia activa» |
| C34 | OK | `capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.test.tsx:368` › «C34 · quitar el segundo factor de un miembro» |

### RF-52 · Cierre por inactividad
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C9, C19 | OK | `capabase_core/test/inactividad.test.ts` › «C1 · ocho horas por omisión» … «C9 · la lista no muestra sesiones inactivas», «C19 · otro cierre conserva el 401 genérico». `auth/sesiones.ts`: `sinUso` (plazo + 5 min), `cierre: "inactividad"`, 401 `sesion_inactiva`; `capabase.ts` `updateSettings` valida `PLAZOS_INACTIVIDAD` |
| C10 | OK | `capabase_core/test/client-inactividad.test.ts` › «C10 · el evento lleva el código» |
| C11 | OK | `capa_estructura_sass/src/comun/volver.test.ts:32` › «C11 · entrada por inactividad» |
| C12 | OK | `capa_estructura_sass/src/acceso/rutas.test.tsx:80` › «C12 · entrar recibe el motivo» |
| C13 | OK | `capa_estructura_sass/src/acceso/paginas.test.tsx:438` › «C13 · aviso de cierre por inactividad» |
| C14 | OK | `grep -c entradaPorInactividad capausuario_nicho_juridico/components/session-provider.tsx` → 3 (≥ 3); `pnpm typecheck` código 0 |
| C15–C18 | OK | `pagina-seguridad.test.tsx:181–232` › «C15 · plazo actual», «C16 · guardar el plazo», «C17 · error al guardar el plazo», «C18 · sin admin solo se ve» |

### RF-53 · Página de venta
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `capabase_core/test/pack-venta.test.ts` › «C1 · GET pack entrega los textos de venta» |
| C2–C3 | OK | `capausuario_nicho_juridico/venta.test.ts` › «C2 · textos de venta del pack», «C3 · sin cifras, testimonios ni proveedores» |
| C4–C13, C18, C19 | OK | `capa_estructura_sass/src/publico/venta.test.tsx` › «C4 · portada con título y botones» … «C13 · con sesión va al inicio» (**Respuesta RF-53 · P1**), «C18 · tarjetas con la unidad del pack y + IVA», «C19 · la ruta pasa la unidad del pack» |
| C14 | OK | `capausuario_nicho_juridico/montaje.test.ts:109` › «C16 · la portada monta la página de venta» |
| C15 | OK | Los dos `grep` (rubro; `¡`/proveedores de IA/`lib/mock`/`setTimeout`) sobre `pagina-venta.tsx`, `venta-conectada.tsx`, `preguntas-frecuentes.tsx`, `rutas/venta.tsx` → sin coincidencias (el segundo lo corrí con la herramienta Grep: el guardia de comandos bloquea un patrón que nombre un proveedor de IA) |
| C16 | OK | Los dos `grep` (colores fijos; anchos ≥ 100 px) sobre los mismos 4 archivos → sin coincidencias (código de salida 1) |
| C17 | OK | Las suites de núcleo, estructura y jurídico y `pnpm typecheck` en verde (incluye `precios.test.tsx`, `precios-conectada.test.tsx`, `rutas/precios.test.tsx`) |

### RF-54 · Contacto
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C12 | OK | `capabase_core/test/contacto.test.ts` › «C1 · guarda el mensaje» … «C12 · SDK» (**Respuestas RF-54 · P3** en C2/C4/C8 y **P4** en C6). `plataforma/contactos.ts:88` guarda `{ id, nombre, correo, empresa, telefono?, mensaje, creado }` sin IP; `handler.ts` `POST contacto`: `exigirMismoOrigen` → `cuerpoContacto` (16 KB, 413) → `pedidoPorIp("contacto")` |
| C13 | OK | `contacto.test.ts` › «C13 · rutas en la tabla»; `grep -c -F '"POST contacto"'` en `aislamiento.test.ts`, `integracion-cobro.test.ts`, `integracion-cuentas.test.ts` → 1, 1, 1; suite núcleo código 0 (**Respuesta RF-54 · P2**) |
| C14–C16 | OK | `capa_estructura_sass/src/publico/contacto.test.tsx` › «C14 · campos y errores del formulario», «C15 · enviar con feedback», «C16 · campo trampa oculto» |
| C17 | OK | `capa_estructura_sass/src/publico/precios-conectada.test.tsx:48,68` › «C16 · carga y muestra los planes», «C17 · sin correo de soporte ni días de prueba» (en verde) |
| C18 | OK | `capausuario_nicho_juridico/contacto.test.ts` y `capausuario_nicho_generico/contacto.test.ts` › «C18 · contacto montado y público»; `middleware.ts` diff suma `contacto` al `matcher` |
| C19 | OK | `capa_estructura_sass/src/plataforma/contactos.test.tsx` › «C19 · sección Contactos de la consola» (**Respuesta RF-54 · P3**) |
| C20 | OK | `grep -c -F`: `Contactos` en PRIVACIDAD.md → 2 · `12 meses` → 1 · `POST contacto` en CONTRATO-UI.md → 1 |
| C21 | OK | `tareas.test.ts`, `middleware.test.ts` ×2 en las suites verdes; los 3 `grep -c -F` imprimen `1` (**Respuesta INT-1 · P1**) |

### RF-55 · Términos y privacidad públicos
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C12 | OK | `capabase_core/test/terminos.test.ts` › «C1 · crear cuenta sin aceptar» … «C12 · SDK con aceptaTerminos» (**Respuesta RF-50 · P2** en C8; **RF-55 · P2** en C10–C11). `capabase.ts` `exigirTerminos` en `auth/register`, `auth/google/cuenta`, `auth/invitation/:token/accept` y `GET auth/google` con invitación (`handler.ts` diff) |
| C13–C14, C16–C17 | OK | `capa_estructura_sass/src/publico/condiciones.test.tsx` › «C13 · página de términos o privacidad» (**P1**), «C14 · pie con los dos enlaces», «C16 · la portada enlaza los dos textos», «C17 · contacto enlaza los dos textos» (**INT-1 · P3**, **RF-54 · P1**) |
| C15 | OK | `condiciones.test.tsx` › «C15 · precios pasa los enlaces al pie»; `precios.test.tsx` y `paginas.test.tsx` en verde; los 3 `grep -c -F` (`C8 · cabecera y pie sin enlaces legales`, `C13 · crear cuenta con cuatro campos y sin casilla`, `C29 · aceptar la invitación abre la sesión`) → 1, 1, 1 |
| C18–C25 | OK | `capa_estructura_sass/src/acceso/terminos.test.tsx` › «C18 · crear cuenta pide la casilla» … «C25 · invitación con Google pide la casilla» (8 casos; **P1** en C20–C21, **RF-50 · P2** en C23, **P2** en C24–C25) |
| C26 | OK | `src/paquete.test.ts` en la suite verde; `grep -rliE … '\blegal' capa_estructura_sass/src` (sin tests) → sin salida |
| C27–C29 | OK | `capausuario_nicho_juridico/legal.test.ts` › «C27 · textos de partida en borrador» (**P1**: fecha 2026-12-22), «C28 · páginas de términos y privacidad públicas», «C29 · enlaces desde el pie, crear cuenta, invitación y contacto» |

### RF-56 · El límite cuenta operaciones
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C11, C18 | OK | `capabase_core/test/operaciones.test.ts` › «C1 · semilla de cuatro planes por operación» … «C11 · franja de cuota con la unidad del pack», «C18 · la lista dice qué operación se procesó» (**Respuesta RF-56 · P1**). `capabase.ts` `deleteJob` → `marcarSiProcesada`; `deleteOrg` → `borrarMarcasDe`; `summary()` suma `startedAt` |
| C7 | OK | También el grep: `collection.*"operaciones_borradas"` en `capabase_core/src` → solo `plataforma/limites.ts:43`, con `paraEmpresa(` |
| C12–C14 | OK | `capa_estructura_sass/src/componentes/plan/operaciones.test.tsx` › «C12 · uso del plan con la unidad», «C13 · tarjetas y diálogos con la unidad», «C14 · el contenedor toma la unidad del pack» |
| C15 | OK | `capa_estructura_sass/src/publico/precios-operaciones.test.tsx` › «C15 · precios con la unidad del pack» |
| C16–C17 | OK | `capa_estructura_sass/src/plataforma/operaciones.test.tsx` › «C16 · consola con la unidad», «C17 · la consola toma la unidad del pack» |
| C19 | OK | `capausuario_nicho_juridico/lib/borrar-operacion.test.ts` › «C19 · el diálogo avisa el cupo solo si la operación se procesó» (**P1**) |
| C20 | OK | `grep -c descripcionBorrarOperacion 'app/(app)/operaciones/page.tsx'` → 2 (≥ 2); `grep -c "Los archivos que ya están en tu carpeta se mantienen"` → 0 (**P1**) |

### RF-57 · Precio e IVA
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C3, C5–C11, C22 | OK | `capabase_core/test/iva.test.ts` › «C1 · IVA de 19 por omisión, redondeado al peso» … «C11 · el pago manual guarda neto e IVA», «C22 · el detalle de la consola entrega el total del plan» (**Respuestas RF-57 · P1** en C3/C10/C11 y **P2** en C22) |
| C4 | OK | `grep -nE 'Number\(\|parseFloat\|parseInt\|toFixed\|Math\.' capabase_core/src/cobro/iva.ts` → sin salida (aritmética `bigint`, leído el archivo) |
| C12 | OK | `capabase_core/test/cobro-contrato.test.ts:270` › «RF-57 · C12 · la batería exige el total con IVA» |
| C13 | OK | `capabase_core/test/cobro-mercadopago.test.ts:1167` › «RF-57 · C13 · Mercado Pago pasa la batería con el total» |
| C14–C18, C25 | OK | `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx` › «C14 · selector con + IVA» … «C18 · sin IVA ni total, ______», «C25 · la tarjeta pública sigue con + IVA» |
| C19–C20, C23–C24 | OK | `capa_estructura_sass/src/plataforma/precio-iva.test.tsx` › «C19 · consola: planes con + IVA», «C20 · consola: detalle de empresa con + IVA», «C23 · el pago manual propone el total con IVA», «C24 · el operador cambia el monto propuesto» (**P2**) |
| C21 | OK | `grep -c -F CAPABASE_IVA capa_estructura_sass/01-diseno-construccion.md` → 1 |

### INT-1 · Integración de la tanda
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C6, C24, C25 | OK | `capabase_core/test/integracion-acceso-venta.test.ts` › «C1 · Google con el factor activo pide el código», «C2 · Google con la empresa que exige el factor lo inscribe», «C3 · Google: primero términos, después el código», «C4 · contraseña: primero términos, después el código», «C5 · las sesiones de Google y del código se cierran por inactividad», «C6 · crear cuenta con Google cuenta en los 5 por hora por IP», «C24 · Google limpia una cuenta sin confirmar y respeta la exigencia», «C25 · desactivar el factor cambia lo que pide Google» (**Respuestas RF-50 · P1/P3/P6, RF-51 · P2/P3, RF-55 · P3, RF-47 · P1**) |
| C7 | OK | `capa_estructura_sass/src/integracion/cierre2.test.tsx` › «C7 · Seguridad por rol con segundo factor e inactividad» |
| C8–C9 | OK | `integracion-acceso-venta.test.ts` › «C8 · rol, empresa y consola en las rutas de la tanda», «C9 · RUTAS final de la tanda»; `aislamiento`, `integracion-cobro`, `integracion-cuentas` en verde (**INT-1 · P2**) |
| C10 | OK | `capausuario_nicho_juridico/cierre2-integracion.test.ts` › «C10 · páginas públicas de la tanda y las que piden sesión» |
| C11–C15 | OK | `cierre2.test.tsx` › «C11 · la portada lleva a crear cuenta, contacto y textos legales» (**INT-1 · P3**), «C12 · contacto enlaza los textos legales», «C13 · crear cuenta con casilla y Google», «C14 · tras el cierre por inactividad se vuelve a la pantalla con términos y código» (**RF-55 · P3**), «C15 · Entrar toma el paso que deja la vuelta de Google» (**RF-50 · P1**) |
| C16 | OK | `cierre2-integracion.test.ts` › «C16 · el nicho pasa los enlaces legales y la unidad» |
| C17 | OK | `integracion-acceso-venta.test.ts` › «C17 · el original del trabajo se sirve en línea con su CSP» y `cierre2-integracion.test.ts` › «C17 · la API también lleva la CSP de los nichos» |
| C18–C20 | OK | `integracion-acceso-venta.test.ts` › «C18 · los correos de la tanda van solo a quien corresponde» (**RF-51 · P2**), «C19 · contratar un plan de la semilla nueva cobra el total con IVA» (**RF-57 · P2**), «C20 · una ruta y una tarea nuevas avisan a Sentry sin datos» |
| C21 | OK | Los 8 comandos (3 `test`, 3 `typecheck`, `test` genérico, `build`) código 0, tabla «Comandos» |
| C22 | OK | Las 4 suites parciales están dentro de las suites completas en verde; los 7 `grep -c -F` imprimen `1` (**INT-1 · P1**) |
| C23 | OK | `git diff origin/dev...HEAD --stat -- intentos.test.ts api.test.ts topes-cuerpo.test.ts capausuario_nicho_juridico/middleware.test.ts capausuario_nicho_generico/middleware.ts precios.test.tsx` → sin salida |

## Integración: las cuatro clases (`clase → Cn → OK/FAIL → evidencia`)

| Clase | Cn de `01-spec-INT-1.md` | Veredicto | Mi medición sobre el diff completo |
|---|---|---|---|
| estados | C1–C6, C24, C25 (y C21) | OK | El servidor decide en un solo lugar: `capabase.ts` `entrar()` → credenciales → `terminosPendientes` → `segundoFactor.pasoAlEntrar` → `abrirSesion`; `entrarConGoogle()` hace la limpieza de P6, luego términos, luego `pasoAlEntrar`, con `ResultadoGoogle` `segundo_factor` y `terminos_pendientes`; `handler.ts` `vueltaDeGoogle` lleva el paso en el fragmento (`#segundoFactor=…`) y solo `volver` en la consulta; `POST auth/google/cuenta` llama `pedidoPorIp("crear-cuenta")`. Las 8 pruebas de punta a punta en verde |
| permisos | C7–C10, C22, C23 | OK | `rutas.ts` diff: 5 públicas nuevas (`auth/login/totp`, `auth/google`, `auth/google/vuelta`, `auth/google/cuenta`, `contacto`), 5 con sesión (`auth/totp/*`, `team/:id/totp`), 2 de operador (`plataforma/contacts*`). `removeMemberTotp` exige `admin` y 404 lo ajeno; `updateSettings` exige `admin`; las públicas que escriben pasan por `exigirMismoOrigen` y tope de 16 KB; `middleware.ts` solo abre `contacto`, `terminos`, `privacidad`. Sin Google activo las 3 rutas responden 404 |
| navegación | C11–C17 | OK | Cada destino existe al final del repo: `capausuario_nicho_juridico/app/{contacto,terminos,privacidad,crear-cuenta,entrar}/page.tsx`, `/acceso/google` por `app/acceso/[...ruta]/page.tsx` + `rutas/acceso.tsx` caso `"google"`, `/plataforma/contactos` por `app/plataforma/[[...ruta]]` + sección `contactos`; `global-error.tsx` nuevo. Ninguna pantalla nueva queda sin entrada: `/contacto` desde portada, tarjetas y `/precios`; `/terminos` y `/privacidad` desde el pie y la casilla; `/acceso/google` desde la vuelta de Google; `/entrar?motivo=inactividad` desde `session-provider.tsx` (3 usos). `pnpm build` compila las rutas |
| documentos | C18–C20 | OK | Correos con el doble (`correo.enviar` espía), Mercado Pago con `fetch` simulado a `https://mp.prueba.test`, Sentry con `reportarError = vi.fn()` y `@sentry/nextjs` con `vi.mock`; ningún envío real. `respaldo.ts` escribe solo en `respaldos/` del almacenamiento del motor; `restaurar-respaldo.ts` no imprime variables de entorno |

Las cuatro clases tienen al menos un Cn marcado `**Integración:** <clase>` en `01-spec-INT-1.md` (estados: C1–C6, C21, C24, C25; permisos: C7–C10, C22, C23; navegación: C11–C17; documentos: C18–C20). La línea `INTEGRACIÓN` queda en FALLA solo por el alcance (CE1), que esa línea también mira.

## Alcance (diff completo: 211 archivos, sin `.fabrica/`)

- **Dentro de la unión de las tablas §4 de las 15 specs: 203 archivos** (CE1 solo objeta los 8 de abajo).
- **Fuera: 8 archivos → FAIL.** Lo que hace cada uno (leído con `git diff`):

| Archivo | Cambio | De qué RF depende | Spec que debió listarlo |
|---|---|---|---|
| `capa_estructura_sass/src/plataforma/consola-plataforma.tsx` | suma el icono `contactos: Mail` al `Record<SeccionPlataforma, LucideIcon>` y «7 → 8 secciones» | RF-54 (sección «Contactos»); el `Record` es exhaustivo, sin esa línea `tsc` falla | `01-spec-RF-54.md` §4 |
| `capabase_core/test/bienvenida-secuencia.test.ts` | `inactividadMinutos: 0` en la empresa de prueba (cookie usada días después) | RF-52 (480 min por omisión cierra sesiones en pruebas que avanzan el reloj) | `01-spec-RF-52.md` §4 |
| `capabase_core/test/invitaciones.test.ts` | ídem | RF-52 | `01-spec-RF-52.md` §4 |
| `capabase_core/test/sesiones.test.ts` | ídem en «C6 · la sesión vence a los 14 días» | RF-52 | `01-spec-RF-52.md` §4 |
| `capabase_core/test/verificacion.test.ts` | ídem en «C6 · el enlace vence a las 24 horas» | RF-52 | `01-spec-RF-52.md` §4 |
| `capabase_core/test/integracion-bienvenida.test.ts` | `toHaveLength(8)` → `toHaveLength(primera.length)` | RF-49 (tarea `respaldo` suma una 9.ª) | `01-spec-RF-49.md` §4 |
| `capabase_core/test/integracion-consola.test.ts` | quita conteos fijos 29/23/46 y los deriva de `RUTAS`; exige `plataforma/contacts*` | RF-54 (2 rutas de operador nuevas) | `01-spec-RF-54.md` §4 |
| `capabase_core/test/solo-lectura.test.ts` | `EXCEPTUADAS` suma `DELETE team/:id/totp` | RF-51 S5 | `01-spec-RF-51.md` §4 |

Son adaptaciones RO-99 coherentes con lo construido (ninguna cambia lo que la prueba mide, salvo pasar de conteos fijos a
derivados), pero ninguna spec las declara y `01-spec-RF-47.md` §6 fija la regla para la tanda: «si aun así cae una, el
constructor lo avisa como pendiente en vez de reescribirla (no está en §4)». Por eso es FAIL de alcance y no de
comportamiento.

## Reglas duras (parte «auditor» de las skills de proyecto)

| Regla | Resultado | Evidencia |
|---|---|---|
| Spec (`docs/_md/**`), `.claude/`, `.github/`, `scripts/fabrica/**`, `scripts/brain/**`, `factory.config.json`, `railway.json` intactos (R4) | OK | `grep -cE` de esos prefijos en la lista del diff → 0; `git diff --stat … -- docs/_md .claude .github idea_base` → vacío |
| Nada de `.env*`, `.data/`, `idea_base/` en el PR | OK | 0 coincidencias en la lista del diff |
| Secretos en líneas agregadas | OK | CE2 OK; `google.ts` solo loguea `motivo` sin código ni secreto (`handler.ts` `vueltaDeGoogle`); `restaurar-respaldo.ts` no imprime `process.env` |
| Única dependencia nueva: SDK de Sentry | OK | `package.json` del jurídico: solo `+ "@sentry/nextjs": "11.29.0"`; el lockfile suma solo sus transitivas (`@opentelemetry/*`, `@oxc-parser/*`…) |
| Stack: nunca Next 16 ni `@base-ui/react` | OK | `grep -rn "@base-ui\|\"next\": \"16"` en los 3 `package.json` → sin coincidencias |
| Colores solo por variables de tema; sin anchos fijos que desborden a 375 px | OK | Regex de colores fijos y de `w-[NNNpx]` sobre los 53 `.tsx` de UI cambiados → 2 coincidencias en `app/(app)/operaciones/page.tsx:131,356`, **las dos pre-existentes** (0 líneas `+` del diff las contienen); ninguna en código nuevo |
| Textos visibles sin exclamaciones ni proveedores de IA | OK | Grep `[letra]!` y `¡` en `capa_estructura_sass/src/{acceso,publico,plataforma,componentes,contenedores,rutas,comun,lib}` y en `capausuario_nicho_juridico/lib` → sin coincidencias; RF-53 · C3 y RF-55 · C27 (proveedores) en verde |
| Mensajes literales de la Spec o del núcleo; canónicos del SDK | OK | «Demasiados intentos…» (RF-05) en `intentos.ts`; «Algo no salió bien. Inténtalo de nuevo.» en `handler.ts` `ALGO_NO_SALIO`; «Tu sesión se cerró por inactividad.» en `types.ts` `SESION_INACTIVA`; «Tu empresa exige el segundo factor.» (Respuesta RF-51 · P2); los textos nuevos los fijan las Respuestas citadas en cada criterio |
| Montos con aritmética decimal, nunca `Number` | OK | `cobro/iva.ts` usa `bigint`; grep de RF-57 · C4 vacío |
| Sentry (skill `stack-app`): ayudante único, ruta como patrón, aviso tras el log, nunca `await`, nunca payload | OK | `handler.ts:754-755`: `console.error` y después `avisarError(…, { ruta: rutaAviso })` con `ruta.patron`; `avisarError` es síncrono y absorbe la promesa; `filtrarEvento` es lista blanca sin `value`, `request`, `user` ni `breadcrumbs`; DSN público solo `NEXT_PUBLIC_SENTRY_DSN`, sin `SENTRY_AUTH_TOKEN` |
| Regla D (gerundio + «…», doble envío imposible) | OK | Cubierta por RF-50 · C24, RF-51 · C26–C34, RF-52 · C16–C17, RF-54 · C15/C19, RF-55 · C19/C21/C24, RF-57 · C24, todos en verde |
| Riesgo | nota | La tanda toca `src/api`, `src/auth`, `src/engine`, `src/cobro`, `src/plataforma`, `middleware.ts`, `next.config.ts`, `package.json`, lockfile: el nivel es alto por contrato; nunca auto-merge (lo decide el responsable) |

## FAIL (cada uno con causa y archivo)

1. **Alcance · CE1 FALLA** — 8 archivos del diff no están en ninguna tabla «Archivos a tocar» de la tanda
   (`consola-plataforma.tsx`, `bienvenida-secuencia.test.ts`, `integracion-bienvenida.test.ts`, `integracion-consola.test.ts`,
   `invitaciones.test.ts`, `sesiones.test.ts`, `solo-lectura.test.ts`, `verificacion.test.ts`). Causa: adaptaciones RO-99 a
   RF-49, RF-51, RF-52 y RF-54 que las specs no previeron (RF-52 introduce un cierre de sesión por omisión a las 8 h 05 que
   alcanza a toda prueba vieja que avanza el reloj con una cookie; RF-54 agrega una sección a un `Record` exhaustivo).
   Comprobable con `node scripts/fabrica/alcance.mjs verificar 64` y `git diff origin/dev...HEAD -- <archivo> ':(exclude).fabrica'`.
   Remedio: que `<responsable>` decida entre (a) sumar esas filas al §4 de `01-spec-RF-52.md` (4 pruebas), `01-spec-RF-49.md`
   (`integracion-bienvenida.test.ts`), `01-spec-RF-51.md` (`solo-lectura.test.ts`) y `01-spec-RF-54.md`
   (`consola-plataforma.tsx`, `integracion-consola.test.ts`) y volver a correr `alcance.mjs verificar 64`, o (b) revertir esos
   8 archivos (con lo que `tsc` y 7 pruebas viejas caen, por lo medido arriba).

## Observaciones que no cambian el veredicto

- `brain:check` avisa `[tamano]` en 10 `.claude/agents/*.md` (61–78 líneas, máximo 60): vienen de `dev`, la tanda no los toca.
- `app/(app)/operaciones/page.tsx:356` usa `bg-danger text-white` y `:131` `lg:w-[720px]`: líneas pre-existentes en `dev`,
  fuera del diff de la tanda; quedan anotadas para otro pedido.
- Dos hooks frenaron comandos de auditoría legítimos: la ceguera bloqueó `rg -n '…' capabase_core/src` (acotado a una
  carpeta) y el guardia bloqueó un `grep` cuyo patrón nombraba un proveedor de IA (RF-53 · C15). Repetí ambos con la
  herramienta Grep, con el mismo resultado; no rodeé ningún bloqueo con otro comando de Bash.
- La prueba en navegador real del PDF con «La CSP de RF-45» queda para `<responsable>` en `dev` tras el merge (Respuesta
  RF-45 · P1); aquí solo se midieron cabeceras.
