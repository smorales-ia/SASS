VEREDICTO: PASA
Tarea 18 · modo tanda (8 bloques, 22 RF + INT-1) · HEAD `c971b38bdbeaf3ac4ac5ec5d0ce754e1d88b1484` contra `origin/dev` · 2026-12-05 · auditor-ciego
INTEGRACIÓN: PASA

## Cómo se midió
- Leídas solo las 23 specs (`01-spec-RF-*.md`, `01-spec-INT-1.md`) y `01-spec.md`; ningún informe 00–07 ni `estado.json`.
- Diff: `git fetch origin dev` · `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 76 archivos, +13 996 / −508.
- Gate corrido por mí (nube, `node_modules` presente): `TZ=UTC pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`,
  `pnpm test:hooks`, `pnpm brain:check`, `pnpm spec:check` (resultados abajo). Los criterios de grep se corrieron uno a uno
  desde la raíz; los de vitest se leen de la corrida completa (32 archivos · 433 pruebas · 0 failed) y de las corridas
  verbosas de `aislamiento`, `para-empresa`, `store-filtro` y `planes`.

## Criterios estándar (salida literal de `node scripts/fabrica/alcance.mjs verificar 18`)
```
CE1 OK · 274 archivos, todos en la spec o en .fabrica/tareas/18/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```
CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso `[tamano]` es de archivos de `.claude/agents/` que no
están en el diff (preexistente en `dev`; `pnpm brain:check` sale con código 0).

## Comandos del gate (corridos por mí)
| Comando | Resultado |
|---|---|
| `TZ=UTC pnpm test` | EXIT 0 · `@capabase/core`: Test Files 32 passed · Tests 433 passed · `capausuario_nicho_juridico`: 2 files, 3 tests passed |
| `pnpm typecheck` | EXIT 0 (core, genérico, jurídico) |
| `pnpm lint` | EXIT 0 (genérico, jurídico) |
| `pnpm build` | EXIT 0 (ambos nichos compilan; toca `team-tab.tsx` y `configuracion/page.tsx`) |
| `pnpm test:hooks` | EXIT 0 · pass 905 · fail 0 · skipped 26 |
| `pnpm brain:check` | EXIT 0 (6 avisos `[tamano]` en `.claude/agents/*.md`, fuera del diff) |
| `pnpm spec:check` | EXIT 0 · mapa al día (sha e0eda7ea98033e9a) · 113 archivos · 0 errores · 0 avisos |
| `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` | EXIT 0 · 18 pruebas: C1, C3…C10 con «FileStore» y con «PostgresStore» en el título |

## Tabla `<RF> · Cn → OK/FAIL → evidencia`
Convención: «vitest ✓» = el caso con ese título existe en el archivo indicado y pasó en la corrida completa (433/433); los
Cn con comando llevan su salida literal.

### RF-01 · acceso filtrado por empresa
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C6 | OK | `test/para-empresa.test.ts` · vitest ✓ con «(MemoryStore)», «(FileStore)» y «(PostgresStore)» en cada título (18 casos) |
| C7 | OK | «C7 · el motor responde 404 sin tocar datos de otra empresa» vitest ✓ |
| C8 | OK | `grep -rnE 'store\.collection(<[^>]*>)?\("(jobs\|catalog_items\|org_audit)"' capabase_core/src --exclude-dir=datos` → vacío (exit 1); `grep -c 'paraEmpresa(' capabase_core/src/engine/capabase.ts` → `3` |
| C9 | OK | S = `09b9fd388f72c1e4cc5c4edb4bf804d719e149a2` (commit «cierra el bloque 1/8 de #18»); `git show S:capabase_core/src/engine/capabase.ts \| wc -l` → `1492`; `git show origin/dev:… \| wc -l` → `1492` (1492 ≤ 1492). HEAD tiene 1631: crecimiento de los bloques 2–7, fuera de C9 por la Respuesta INT-1 · P8 y medido como solo cableado por INT-1 C17 |
| C10 | OK | `pnpm test` EXIT 0 (core + jurídico) |

### RF-02 · filtro en la base
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C6 | OK | `test/store-filtro.test.ts` · vitest ✓ con «(FileStore)», «(MemoryStore)», «(PostgresStore)» (18 casos) |
| C7–C10 | OK | «C7 · Postgres no carga la colección completa», «C8 · índices…idempotentes», «C9 · base con el esquema anterior…», «C10 · el motor busca por correo y por empresa con filtro» vitest ✓ |
| C11 | OK | `grep -rnE '\.(find\|findOne)\(\(?\w+\)? => \w+\.(orgId\|email) ===' capabase_core/src` → vacío (exit 1) |
| C12 | OK | `grep -n "cargan la colección completa" capabase_core/README.md capabase_core/src/store/postgres-store.ts` → vacío |
| C13 | OK | `pnpm test` EXIT 0; `api`, `core`, `privacidad`, `plantillas`, `postgres-store`, `s3-storage` en verde |

### RF-03 · pruebas de aislamiento
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1, C3–C10 | OK | `test/aislamiento.test.ts` · vitest verboso: 9 casos × 2 stores = 18 ✓ |
| C2 | OK | `grep -c "method ===" capabase_core/src/api/handler.ts` → `0` |
| C11 | OK | vitest `aislamiento --reporter=verbose` EXIT 0, cada caso con «FileStore» y «PostgresStore» |
| C12 | OK | `pnpm test` EXIT 0; `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts …plantillas… …postgres-store… …s3-storage… ':(exclude).fabrica'` → sin salida |

### RF-04 · sesiones en servidor
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C17, C20, C22 | OK | `test/sesiones.test.ts` · 19 casos titulados C1…C17, C20, C22 · vitest ✓ |
| C18 | OK | `grep -rlE "[\"']sesiones[\"']" capabase_core/src` → exactamente `capabase_core/src/auth/sesiones.ts` |
| C19 | OK | `pnpm test` EXIT 0; diff de los 4 tests existentes sin salida (ver RF-03 C12) |
| C21 | OK | vitest `aislamiento` EXIT 0 con ambos stores (`casos-sesiones.ts` en la matriz) |
| C23 | OK | `grep -c "verifyToken" capabase_core/src/engine/capabase.ts` → `0` |
| C24 | OK | `git grep -n "no guarda una lista de tokens" -- capabase_core/docs/PRIVACIDAD.md` → vacío; «un registro por sesión» → 1; «no esté revocada ni vencida» → 1; `colección .sesiones.` → líneas 36 y 131; §7 `grep -c sesiones` → 1 |

### RF-05 · límite de intentos compartido
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C9 | OK | `test/intentos.test.ts` · 9 casos C1…C9 · vitest ✓ |
| C10 | OK | `git grep -n "loginAttempts" -- capabase_core/src` → vacío (exit 1) |
| C11 | OK | `git grep -n -e "Demasiados intentos" -e "60_000" -- capabase_core/src/engine/capabase.ts` → vacío; `git grep -c "Demasiados intentos" -- capabase_core/src/auth/intentos.ts` → `capabase_core/src/auth/intentos.ts:1` |
| C12 | OK | «solo en memoria y por 15 minutos» → vacío; `colección .intentos.` → `PRIVACIDAD.md:52` |

### RF-06 · verificación de correo
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C13, C18–C21 | OK | `test/verificacion.test.ts` · 17 casos titulados · vitest ✓ |
| C14 | OK | vitest `aislamiento` EXIT 0 (`POST auth/verify` en `PUBLICAS_PERMITIDAS`; `casos-verificacion.ts` en la matriz) |
| C15 | OK | `git grep -n "Confirma tu correo para continuar" -- capabase_core/src` → una línea: `capabase_core/src/cuentas/verificacion.ts:15` |
| C16 | OK | `git grep -n "correoVerificado" -- capabase_core/src/api/handler.ts` → vacío; `git grep -c … capabase.ts` → `capabase_core/src/engine/capabase.ts:1` |
| C17 | OK | `pnpm test` EXIT 0 con `core.test.ts` y `privacidad.test.ts` en verde |

### RF-07 · recuperar contraseña
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C17 | OK | `test/recuperacion.test.ts` · 17 casos C1…C17 · vitest ✓ (C15 incluye `aislamiento.test.ts` C1 en verde, ver RF-03 C11) |

### RF-08 · invitaciones por enlace
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C19, C25–C30 | OK | `test/invitaciones.test.ts` · 25 casos titulados · vitest ✓ |
| C20 | OK | vitest `aislamiento` EXIT 0 con ambos stores |
| C21 | OK | `grep -rn "temporaryPassword\|resetMemberPassword\|reset-password\|randomPassword" capabase_core/src capabase_core/docs capausuario_nicho_generico/components capausuario_nicho_juridico/app` → vacío; `grep -n "temporaryPassword\|resetMemberPassword" capabase_core/test/core.test.ts capabase_core/test/privacidad.test.ts` → vacío |
| C22 | OK | `grep -l "Invitación enviada" …team-tab.tsx "…configuracion/page.tsx"` → las dos rutas; `pnpm typecheck` EXIT 0 |
| C23 | OK | `grep -rln "acceso/invitacion\|acceso/restablecer" capabase_core/src` → exactamente `capabase_core/src/auth/tokens.ts` |
| C24 | OK | `pnpm test` EXIT 0; `grep -c "persona invitada\|acceso restablecido" capabase_core/test/privacidad.test.ts` → `3` (≥ 3) |
| C31 | OK | `git grep -n -i "contraseñas temporales\|una sola vez al admin" -- PRIVACIDAD.md` → vacío; §3 «un solo uso» → 1; «SHA-256» → 1; «huella irreversible» → 1 |

### RF-09 · tokens de un solo uso
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C12, C14–C19 | OK | `test/tokens.test.ts` · 18 casos titulados · vitest ✓ |
| C13 | OK | `grep -rlE "[\"']tokens[\"']" capabase_core/src` → exactamente `capabase_core/src/auth/tokens.ts` |

### RF-10 · catálogo de planes
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C10 | OK | `test/planes.test.ts` · vitest ✓; C4 dos veces, «(MemoryStore)» y «(PostgresStore)» |
| C11 | OK | vitest `aislamiento` verboso: «C1 · RUTAS contiene las rutas de hoy…» ✓ con FileStore y PostgresStore |
| C12 | OK | `grep -rlE '"(Inicial\|Profesional\|Empresa)"' capabase_core/src` → exactamente `capabase_core/src/plataforma/planes.ts` |
| C13 | OK | `pnpm test` EXIT 0 (core + jurídico) |

### RF-11 · suscripción y estados
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C12, C16 | OK | `test/suscripcion.test.ts` · 13 casos titulados · vitest ✓ |
| C13 | OK | vitest `aislamiento` EXIT 0 (`casos-cuenta.ts` en la matriz) |
| C14 | OK | `grep -rlE "[\"']suscripciones[\"']" capabase_core/src` → exactamente `capabase_core/src/plataforma/suscripciones.ts`; lista blanca (aislamiento C10) ✓ |
| C15 | OK | `pnpm test` EXIT 0 (core + jurídico); diff de los 4 tests existentes sin salida |

### RF-12 · límites del plan
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C8, C11–C15 | OK | `test/limites.test.ts` · 13 casos titulados · vitest ✓ |
| C9 | OK | `git grep -l -e limite_trabajos -e limite_miembros -e "Tu plan permite" -e "Llegaste al límite" -- capabase_core/src` → exactamente `capabase_core/src/plataforma/limites.ts` |
| C10 | OK | `pnpm test` EXIT 0 (core + jurídico) |
| C16 | OK | `grep -nE "[\"'](tokens\|suscripciones)[\"']\|\.(find\|findOne)\(\(?\w+\)? => \w+\.(orgId\|email) ===" capabase_core/src/plataforma/limites.ts` → vacío (exit 1) |

### RF-13 · solo lectura en cuenta suspendida
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C7 | OK | `test/solo-lectura.test.ts` · 7 casos C1…C7 · vitest ✓ |
| C8 | OK | `grep -rn "Tu cuenta está suspendida: puedes ver y exportar tus datos" capabase_core/src \| wc -l` → `1`; `grep -rln …` → `capabase_core/src/plataforma/solo-lectura.ts` |
| C9 | OK | `pnpm test` EXIT 0 (core + jurídico) |
| C10 | OK | `grep -cE "HttpError\(402\|[\"']suspendida[\"']" capabase_core/src/engine/capabase.ts` → `0` |

### RF-14 · operadores y acceso
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C3 | OK | `test/totp.test.ts` · 3 casos · vitest ✓ |
| C4–C25, C29, C30 | OK | `test/operadores.test.ts` · 24 casos titulados · vitest ✓ |
| C26 | OK | `grep -rlE "collection(<[^>]*>)?\([\"']operadores[\"']" capabase_core/src` → exactamente `capabase_core/src/plataforma/operadores.ts` |
| C27 | OK | `grep -rl "Crea tu contraseña y configura tu app de autenticación" capabase_core/src` → `capabase_core/src/avisos/textos.ts`; `` grep -rlE "[\"'\`]Crear mi acceso[\"'\`]" capabase_core/src `` → `capabase_core/src/avisos/correo.ts` |
| C28 | OK | `pnpm test` EXIT 0 (core + jurídico); diff de los 4 tests existentes sin salida |

### RF-15 · consola: empresas
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C15, C20, C21 | OK | `test/consola.test.ts` · 17 casos titulados · vitest ✓ |
| C16 | OK | vitest `aislamiento` EXIT 0 |
| C17 | OK | `grep -nE "parseFloat\|parseInt\|Number\(" capabase_core/src/plataforma/consola.ts` → vacío (exit 1); `grep -c "sumDecimals" …consola.ts` → `3`; `grep -cE "ingresoMensual\|altas30\|porEstado\|cobrosMes" …capabase.ts` → `0` |
| C18 | OK | `'suscripciones'` solo en `plataforma/suscripciones.ts`; `grep -rnE "collection(<[^>]*>)?\(\s*.avisos." capabase_core/src \| grep -v "^capabase_core/src/datos/"` → vacío |
| C19 | OK | `pnpm test` EXIT 0 (core + jurídico); diff de los 4 tests existentes sin salida |

### RF-16 · consola: acciones
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C13 | OK | `test/consola-acciones.test.ts` · 13 casos · vitest ✓ |
| C14–C26 | OK | `test/consola-catalogo.test.ts` · 13 casos · vitest ✓ |
| C27 | OK | «tratamiento propio» → 1; «obligación legal» → 1; §4 «6 años» → 1; §7 «cobros» → 1; §7 «bitácora de plataforma» → 1 |
| C28 | OK | `grep -rl "bitacora_plataforma" capabase_core/src` → exactamente `capabase_core/src/plataforma/bitacora.ts`; `grep -nE "parseFloat\|parseInt\|Number\(" …cobros.ts …cobros-plataforma.ts` → vacío |
| C29 | OK | `pnpm test` EXIT 0 (core + jurídico) |

### RF-17 · entrar como soporte
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C16 | OK | `test/soporte.test.ts` · 16 casos C1…C16 · vitest ✓ |
| C17 | OK | `'sesiones'` solo en `capabase_core/src/auth/sesiones.ts` (mismo comando que RF-04 C18) |
| C18 | OK | `grep -rlE "[\"']bitacora_plataforma[\"']" capabase_core/src --exclude-dir=datos` → exactamente `capabase_core/src/plataforma/bitacora.ts` |
| C19 | OK | `pnpm test` EXIT 0 (core + jurídico); diff de los 4 tests existentes sin salida |

### RF-25 · avisos: registro, canal app y reintentos
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C14, C16–C20, C24 | OK | `test/avisos-registro.test.ts` · 20 casos titulados · vitest ✓ |
| C15 | OK | `grep -rnE "collection(<[^>]*>)?\(\s*.avisos." capabase_core/src \| grep -v "^capabase_core/src/datos/"` → vacío |
| C21 | OK | vitest `aislamiento` EXIT 0 (`casos-notificaciones.ts` en la matriz) |
| C22 | OK | `grep -cE "htmlCorreo\|botonCorreo\|Confirmar mi correo\|Crear contraseña nueva\|Aceptar invitación\|\.reintentar\(" capabase_core/src/engine/capabase.ts` → `0` |
| C23 | OK | `git grep -n "colección .avisos." -- PRIVACIDAD.md` → líneas 37 y 134; §7 `grep -c avisos` → 2 |
| C25 | OK | textos de botón en `avisos.ts` → `0`; `grep -cE "botonCorreo\|htmlCorreo" avisos.ts` → `2` |

### RF-26 · adaptador de correo y HTML mínimo
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C16 | OK | `test/correo.test.ts` · 16 casos C1…C16 · vitest ✓ (`fetch` con `vi.stubGlobal`, sin red) |
| C17 | OK | `` grep -rlE "[\"'\`](Confirmar mi correo\|Crear contraseña nueva\|Aceptar invitación\|Crear mi acceso)[\"'\`]" capabase_core/src `` → exactamente `capabase_core/src/avisos/correo.ts` |

### RF-27 · preferencias de avisos
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C11, C13, C14 | OK | `test/avisos-preferencias.test.ts` · 13 casos titulados · vitest ✓ |
| C12 | OK | vitest `aislamiento` EXIT 0 (`casos-preferencias.ts` en la matriz) |
| C15 | OK | `grep -rlE "apagable" capabase_core/src --include=*.ts` → `capabase_core/src/avisos/preferencias.ts`, `capabase_core/src/avisos/catalogo.ts` (solo bajo `avisos/`) |

### RF-29 · catálogo de eventos
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C11 | OK | `test/avisos-catalogo.test.ts` · 11 casos · vitest ✓ |
| C12 | OK | `grep -rnE "apagable\s*(:\s*(true\|false)\|=[^=])" capabase_core/src \| grep -v "^capabase_core/src/avisos/catalogo.ts:"` → vacío |

### RF-30 · textos fijos y aviso de contraseña cambiada
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C11 | OK | `test/avisos-textos.test.ts` · 11 casos · vitest ✓ |
| C12 | OK | `grep -rlF -e "Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo este correo." -e "Si no lo pediste, ignora este correo." -e "Coordina el pago y regístralo en la consola" capabase_core/src` → exactamente `capabase_core/src/avisos/textos.ts` |
| C13 | OK | `grep -n -e "contrasena_cambiada" -e "formatDateLong" capabase_core/src/engine/capabase.ts` → vacío |

### INT-1 · integración de la tanda
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C11, C16, C22 | OK | `test/integracion-cuentas.test.ts` · 14 casos titulados · vitest ✓ (C10 además: vitest `aislamiento` EXIT 0) |
| C12–C14, C18–C21 | OK | `test/integracion-consola.test.ts` · 7 casos titulados · vitest ✓ |
| C15 | OK | `pnpm test` EXIT 0 (core: `integracion-cuentas.test.ts` e `integracion-consola.test.ts` sin «failed»; jurídico 3/3); `pnpm typecheck` EXIT 0; diff de los 4 tests existentes sin salida |
| C17 | OK | `grep -cE 'createHash\|htmlCorreo\|botonCorreo\|textoAviso\|formatDateLong\|Confirma tu correo\|Tu plan permite\|Tu cuenta está suspendida\|Este enlace venció\|"(sesiones\|tokens\|avisos\|suscripciones\|operadores\|cobros\|planes\|bitacora_plataforma)"' capabase_core/src/engine/capabase.ts` → `0` |

## Tabla `clase → Cn → OK/FAIL → evidencia` (las cuatro clases de integración)
| Clase | Cn de INT-1 | Veredicto | Mi medición en el diff |
|---|---|---|---|
| navegación | `No aplica: navegación — …` (línea 456 de `01-spec-INT-1.md`) | OK | El diff de pantallas (`team-tab.tsx`, `configuracion/page.tsx`) no agrega ningún `href=`, `router.push`, `redirect(` ni `<Link` (`git diff … \| grep -E '^\+' \| grep -E 'href=\|router\.push\|redirect\(\|<Link'` → vacío); ninguna pantalla nueva. Lo tocado queda dentro de la pestaña de equipo (RF-08 C22 ✓). Los enlaces de los correos llevan a rutas de la API que sí existen (`POST auth/verify`, `GET/POST auth/invitation/:token…`, `POST auth/reset`, `plataforma/auth/setup/:token`), medido por C1–C4, C18, C20, C22 ✓ |
| permisos | C10, C11, C12, C19 | OK | `handler.ts:332-362`: toda petición se resuelve contra `RUTAS`; `plataforma/*` pasa primero por `app.operadores.exigirIp(ip)` (línea 337), luego por la sesión de operador (339) y la protección de origen (340); una ruta con sesión de empresa exige `sessionWithId` (350-351) y la sesión de soporte corta toda mutación con 403 antes del cuerpo (356); `handler.ts:311-318` comprueba que cada ruta de `RUTAS` tenga acción y ninguna acción quede fuera de la tabla. `grep -c "method ===" handler.ts` → 0. Matriz de aislamiento 18/18 ✓; roles en C11 ✓; sesión de empresa rechazada en 44 llamadas de consola (C12) ✓ |
| estados | C1, C2, C3, C9, C13, C15, C16, C17, C21, C22 | OK | Las transiciones (`prueba` → `suspendida` → `activa`, verificación, invitación aceptada, baja) las decide el motor (`plataforma/acciones.ts`, `suscripciones.ts`, `solo-lectura.ts`, `cuentas/*`); `capabase.ts` no lleva ninguna de ellas (INT-1 C17 → 0; RF-13 C10 → 0). Recorrido de punta a punta en `integracion-cuentas.test.ts` (R1…R12) e `integracion-consola.test.ts` ✓ |
| documentos | C4, C5, C6, C7, C8, C14, C18, C20 | OK | Todo correo sale por `fetch` simulado (`vi.stubGlobal` en `correo.test.ts`, `integracion-cuentas.test.ts`, `integracion-consola.test.ts`; los demás tests usan el doble de `Correo.enviar`); el PDF de la factura (RF-16 C19) son bytes inventados sobre `MemoryStore`; sin proveedor (`CORREO_PROVEEDOR` vacío) el adaptador es `consola` y no llama a `fetch` (RF-26 C4 ✓). Ningún token en claro en la base (C5 ✓) ni en `avisos` (RF-25 C17/C18, RF-08 C3 ✓) |

## Alcance (archivo del diff → dentro / fuera)
Los 76 archivos del diff están en la unión de las tablas «Archivos a tocar» de las 23 specs (CE1 OK, 274 con la carpeta
de la tarea). Comprobado uno a uno con su spec dueña:
- `capabase_core/src/datos/para-empresa.ts`, `store/store.ts`, `store/file-store.ts`, `store/postgres-store.ts`, `README.md` → RF-01/RF-02 (dentro; el README cambia solo el párrafo de esquema y volumen, líneas 54–62).
- `src/api/rutas.ts`, `src/api/handler.ts` → RF-03 y las RF que suman rutas (dentro).
- `src/auth/sesiones.ts`, `src/auth/auth.ts` (`sid` opcional y se quita `randomPassword`, nada más), `src/auth/intentos.ts`, `src/auth/tokens.ts` → RF-04, RF-05, RF-08, RF-09 (dentro).
- `src/avisos/{avisos,catalogo,contrasena,correo,preferencias,textos}.ts` → RF-25, RF-26, RF-27, RF-29, RF-30 (dentro).
- `src/cuentas/{invitaciones,recuperacion,verificacion}.ts` → RF-06, RF-07, RF-08 (dentro).
- `src/datos/cobros-plataforma.ts`, `src/plataforma/*.ts`, `src/util/chile.ts` → RF-10…RF-17 (dentro; `chile.ts` lo prevé RF-12 §4).
- `src/client.ts`, `docs/CONTRATO-UI.md`, `components/app/settings/team-tab.tsx`, `app/(app)/configuracion/page.tsx` → RF-08 §4 (dentro: solo `team`, `invite`, `sendResetLink`, la fila de equipo del contrato y lo mínimo de las dos pantallas; la ayuda jurídica «Si entraste con una contraseña temporal…» que RF-08 §3 NO reserva no cambia).
- `docs/PRIVACIDAD.md` → RF-04, RF-05, RF-08, RF-16, RF-25 (dentro; sus greps C24, C12, C31, C27, C23 todos en verde a la vez).
- `src/types.ts`, `src/engine/capabase.ts` → varias specs (dentro).
- `test/**` (34 archivos: nuevos y `core.test.ts`, `privacidad.test.ts` que RF-06/RF-08 cambian a propósito) → dentro; los 4 tests que ninguna spec deja tocar (`api`, `plantillas`, `postgres-store`, `s3-storage`) no están en el diff.
- Fuera del diff: `.claude/`, `.github/`, `scripts/`, `docs/_md/` (Spec, R4 intacta), `package.json`, lockfile, `.env*`, `.data/`, `idea_base/`, `plantillas/` → ninguno aparece (`git diff --name-only … \| grep -E '\.env\|\.data/\|idea_base/\|docs/_md/\|^scripts/\|package\.json\|pnpm-lock'` → vacío). Árbol de trabajo limpio (`git status --short` → 0 líneas).

## Reglas duras (parte «auditor» de las skills de proyecto)
- `reglas-proyecto`: `app/api/[...path]/route.ts` de los nichos no se edita (no está en el diff) · cambio del núcleo con prueba en `capabase_core/test/` (34 archivos de prueba) y la prueba del jurídico en verde (3/3) · montos con `sumDecimals` (RF-15 C17: 3 usos, 0 `Number(`/`parseInt`/`parseFloat` en `consola.ts`, `cobros.ts`, `cobros-plataforma.ts`) · sin `idea_base/` ni `.data/` en el PR · la interfaz no nombra modelos ni proveedores de IA (Grep `openai|anthropic|chatgpt|gpt-|gemini|mistral` en `src/avisos` → sin coincidencias; RF-29 C6 y RF-30 C6 lo prueban en los textos) · textos visibles sin signos de exclamación (diff de las pantallas: ninguna línea agregada con `¡` o `!` en texto; RF-26 C15, RF-29 C6, RF-30 C6 ✓) · plantillas `fixed` sin IA: no se tocan.
- `stack-app` §Doppler/§Sentry: ningún secreto en el código ni en los tests (CE2 OK; claves de prueba son literales falsos `clave-falsa-de-prueba`); ningún `.env*`; el adaptador de correo no imprime clave, secreto, destinatario completo ni cuerpo de la respuesta (RF-26 C4, C6, C7, C9, C10 ✓); `NEXT_PUBLIC_*` no aparece en el diff. `railway.json`, `nixpacks.toml`, `sentry.*.config.ts`, `instrumentation*.ts` no están en el diff.
- Sesión y roles en cada ruta nueva del handler: tabla `RUTAS` + comprobación de completitud en `handler.ts:311-318`; orden IP → sesión de operador → origen para `plataforma/*`; sesión → solo lectura de soporte → origen para las de empresa (ver «permisos»).
- R4: `docs/_md/**` (Spec) y `docs/brain/spec-mapa.md` intactos; `pnpm spec:check` EXIT 0.

## Observaciones (no cambian el veredicto)
1. **Token en claro a propósito** (RF-14 §6): con el proveedor `consola`, el enlace de alta sale una vez en el log del arranque y en el cuerpo 201 de `POST plataforma/operators`. Lo exige la Spec RF-14 y la Respuesta RF-14 · P3; choca con `stack-app` §Doppler («nunca se imprime un secreto»). Con `brevo` o `webhook` nunca sale (RF-14 C20, C30 ✓; RF-26 C4 ✓). Queda para que `<responsable>` lo tenga presente al configurar `CORREO_PROVEEDOR` en producción.
2. **Nombres en español** (`paraEmpresa`, `TEXTOS_AVISOS`, `textoAviso`, `catalogoAvisos`, `avisos.emitir`…) frente a «código en inglés» de `reglas-proyecto`: las specs lo declaran (RF-09 S5, RF-29 S5, RF-30 §6) porque la Spec fija esos nombres; se reporta, no es FAIL.
3. **ADR-010** («nada se envía sin confirmación humana») frente a los avisos automáticos por correo: RF-30 §6 lo trata como choque aparente resuelto por ADR-034 y Spec §1.7. Se reporta.
4. `capabase.ts` pasó de 1492 (cierre del bloque 1 = `origin/dev`) a 1631 líneas en la punta: +139 de cableado de los bloques 2–7, permitido por la Respuesta INT-1 · P8 y medido como sin lógica por INT-1 C17, RF-13 C10, RF-15 C17, RF-25 C22, RF-30 C13 (todos 0).
5. `pnpm brain:check` imprime 6 avisos `[tamano]` sobre `.claude/agents/*.md` (61–62 líneas, máximo 60) que no están en este diff; sale con código 0 y `alcance.mjs` lo da por OK. Es deuda de `dev`, no de esta tanda.
6. Preguntas abiertas que las specs dejan sin bloquear: RF-11 P1 (una fila de `suscripciones` en `PRIVACIDAD.md`) y RF-15 P1 (`cobrosMes` suma también los cobros de empresas dadas de baja; construido según S10 y medido por RF-15 C21 e INT-1 C21). Son decisiones de `<responsable>`, no fallas del código.
7. Riesgo operativo que el PR debe decir (RF-04 §6, RF-06 §6, RF-08 §6): al desplegar, los tokens de sesión sin `sid` dejan de valer (todas las personas vuelven a entrar una vez); las personas existentes quedan verificadas; los enlaces de los correos apuntan a pantallas de la tanda C que aún no existen.
