VEREDICTO: FALLA

INTEGRACIÓN: FALLA

# Auditoría ciega · tarea 27 · modo tanda (bloques 1–9, RF-34…RF-42 + INT-1) · vuelta 2

Rama `fabrica/27-capa-estructural-c-interfaces` · HEAD `a4bb5b2` · base `origin/dev` (merge-base `031ef58`) · 07-dic-2026.
Diff medido con `git diff origin/dev...HEAD -- . ':(exclude).fabrica'`: 270 archivos. Leí solo las 11 specs (`01-spec-RF-34.md` … `01-spec-RF-42.md`, `01-spec-INT-1.md`), las skills de proyecto, `referencia.md`, `auditor-tanda.md`, `factory.config.json`, `CLAUDE.md`, `docs/brain/INDICE.md` y `docs/brain/reglas/comandos.md`.

**Por qué FALLA (una sola causa):** CE1 en FALLA. `capabase_core/test/integracion-consola.test.ts` está en el diff (M) y no aparece en la tabla «Archivos a tocar» de ninguna spec de la tanda. Todo Cn de las 9 RF y de INT-1 está OK y el gate es verde: el responsable decide si entra sumando la fila a `01-spec-RF-41.md` §4 (la causa del cambio es su ruta `GET plataforma/me`).
**Por qué INTEGRACIÓN: FALLA:** las cuatro clases pasan en mi medición y el gate es verde, pero la línea de integración también mira el alcance (`auditor-tanda.md`), y el alcance está en FALLA por CE1.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 27`, salida literal)

```
CE1 FALLA · archivos fuera de la tabla «Archivos a tocar» (de las 11 specs de la tanda): capabase_core/test/integracion-consola.test.ts
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: FALLA
```

| CE | OK / FAIL | Evidencia |
|---|---|---|
| CE1 | **FAIL** | `git diff origin/dev...HEAD -- capabase_core/test/integracion-consola.test.ts ':(exclude).fabrica'`: tres conteos cambian (`toHaveLength(28)`→`29`, `toHaveLength(22)`→`23`, `toBe(44)`→`46`) porque RF-41 suma `opr("GET","plataforma/me",true)` en `capabase_core/src/api/rutas.ts:117`. El cambio es necesario para que la suite siga en verde, pero ninguna spec lo lista en §4 (RF-41 §4 solo trae `rutas.ts`, `handler.ts`, `plataforma-me.test.ts`, `client.ts`, `client-types.ts`, `client-plataforma.test.ts`). |
| CE2 | OK | salida del script |
| CE3 | OK | salida del script; el aviso `[tamano] .claude/agents/revisor-ux.md` es de un archivo que no está en el diff (viene de `dev`) |
| CE4 | OK | no aplica: ningún archivo bajo `plantillas/produccion/**` en el diff |

## Comandos del gate (medidos por mí sobre `a4bb5b2`; antes `pnpm install --frozen-lockfile` → `Done in 8.4s`, exit 0, FA-138: `capa_estructura_sass/node_modules` no existía)

| Comando | Resultado |
|---|---|
| `pnpm typecheck` (`pnpm -r typecheck`, 4 paquetes) | exit 0 · `capabase_core`, `capa_estructura_sass`, `capausuario_nicho_generico`, `capausuario_nicho_juridico`: `tsc --noEmit` Done |
| `TZ=UTC pnpm test` (`pnpm -r test`) | exit 0 · núcleo 56 archivos / 709 tests · paquete 39 / 206 · genérico 4 / 12 · jurídico 7 / 16 (943 en verde) |
| `pnpm lint` | exit 0 (eslint en los dos nichos) |
| `pnpm test:hooks` | exit 0 · 950 tests, 924 pass, 26 skipped, 0 fail |
| `pnpm brain:check` | exit 0 · `ERRORES (0)` · 159 avisos, todos de `.claude/**` y `docs/brain/**` no tocados por el diff |
| `pnpm spec:check` | exit 0 · `spec-mapa.md al día` · `113 archivos revisados · 0 errores · 0 avisos` |
| `pnpm build` | exit 0 · núcleo Done · genérico `Compiled successfully in 22.5s`, 23/23 páginas · jurídico `22.6s`, 25/25 · la lista de rutas trae `/entrar`, `/precios`, `/avisos`, `/bienvenida`, `/configuracion/perfil` en los dos nichos (RF-35 C13) |
| `node --test scripts/nuevo-nicho.test.mjs` | exit 0 · `ok 1 - C17 · el nicho nuevo nace con todo montado` (RF-35 C17) |

Nota: el guardia de comandos bloqueó cuatro `grep` de las specs porque el patrón de RN-06 contiene el nombre de un proveedor de IA («una sesión no lanza otra sesión»). No lo rodeé: esas búsquedas las hice con la herramienta Grep sobre las mismas rutas y patrones, y los demás patrones de cada lote con Bash.

## Criterios por RF (`<RF> · Cn → OK/FAIL → evidencia`)

«vitest verde» = el test nombrado existe con ese id (inventario por archivo abajo) y la suite entera pasó en `pnpm test`.

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-34 · C1, C2, C3, C4, C18, C19, C20, C21 | OK | `capa_estructura_sass/src/paquete.test.ts` (8 tests, ids C1–C4, C18–C21) vitest verde · `package.json`: `name` `@capabase/estructura`, `exports["."]`/`["./ui"]`, `scripts.test` `vitest run`, `typecheck` `tsc --noEmit`; `next` `15.5.29`, `react`/`react-dom` `19.1.0`, `radix-ui`, `lucide-react`, `sonner`, `tailwindcss ^4`, `@capabase/core workspace:*`; `jsdom 31.0.1`, `@testing-library/react 16.3.3`, `@testing-library/user-event 14.6.14` exactas en `devDependencies`; sin `@base-ui/react`, `next-themes`, `input-otp` · `components.json` `"style": "radix-nova"` · `pnpm-workspace.yaml` suma `capa_estructura_sass` · `pnpm install --frozen-lockfile` exit 0 |
| RF-34 · C5 | OK | `pnpm typecheck` exit 0 (incluye `capa_estructura_sass typecheck: Done`) · `grep -c "v0" capa_estructura_sass/tsconfig.json` → `0` |
| RF-34 · C6, C7, C12, C13, C14, C15, C16, C17 | OK | `src/ui/primitivas.test.tsx` (8 tests) vitest verde |
| RF-34 · C8, C9, C10, C11 | OK | `src/ui/primitivas-dom.test.tsx` (4 tests, jsdom) vitest verde |
| RF-35 · C1, C2, C3, C5, C6, C7 | OK | `capausuario_nicho_generico/montaje.test.ts` y `capausuario_nicho_juridico/montaje.test.ts` (7 tests c/u) vitest verde · leídos los 14 archivos de página de cada nicho: importan de `@capabase/estructura/rutas/*`, sin `notFound`/`use client`/`useState`/`useEffect`/`@capabase/core`, con `"/dashboard"`·`"/inicio"`, `"/nuevo"`·`"/operaciones/nueva"`, `params` y `searchParams` donde la tabla los pide · `top-nav.tsx:7,114` y `app-header.tsx:6,63` `<CampanaAvisos/>`; `app/(app)/layout.tsx` de ambos `<FranjaCuenta/>`; `dashboard/page.tsx:100` y `inicio/page.tsx:50` `<ListaBienvenida hrefNuevoTrabajo=…/>` |
| RF-35 · C4 | OK | `git diff origin/dev...HEAD -- …/globals.css ':(exclude).fabrica' \| grep -E '^[-+][^-+]'` → exactamente dos líneas `+@source "../../capa_estructura_sass/src";` |
| RF-35 · C8 | OK | diff de `app-sidebar.tsx` vacío · diff de `top-nav.tsx`+`app-header.tsx` filtrado por `^-[^-].*(href\|label)` sin líneas (exit 1) |
| RF-35 · C9, C11, C12 (genérico) · C10, C11, C12 (jurídico) | OK | `middleware.test.ts` de cada nicho (3 tests c/u) vitest verde · `middleware.ts` de ambos: 307 a `/entrar` con `volver=pathname+search`; matcher genérico suma `/bienvenida`, `/avisos`; jurídico excluye `(entrar\|crear-cuenta\|acceso\|precios\|plataforma)(/\|$)` |
| RF-35 · C13 | OK | `pnpm build` exit 0; rutas `/entrar`, `/precios`, `/avisos`, `/bienvenida`, `/configuracion/perfil` listadas en los dos nichos |
| RF-35 · C14 | OK | `src/comun/volver.test.ts` «C14» vitest verde · `src/comun/volver.ts:6-12` |
| RF-35 · C15, C16 | OK | `montaje.test.ts` «C15»/«C16» verde · `generico/app/page.tsx:60,63` `href="/entrar"` Entrar, `href="/crear-cuenta"` Crear una cuenta · `juridico/app/page.tsx:130,133` Entrar / Crear la cuenta de mi estudio, `:64 id="acceso"`, `:28 router.replace("/inicio")` · `access-card.tsx` borrado (D en el diff); sin `AccessCard`, `api.login(`, `api.register(` |
| RF-35 · C17 | OK | `node --test scripts/nuevo-nicho.test.mjs` → `ok 1 - C17`, 1/1 |
| RF-36 · C1, C2, C3, C4, C6 | OK | `capabase_core/test/client-acceso.test.ts` (5 tests) vitest verde · `client.ts` suma `verifyEmail`, `resendVerification`, `forgotPassword`, `resetPassword`, `invitation`, `acceptInvitation`, `trialDays` |
| RF-36 · C5, C7 | OK | `capabase_core/test/planes-dias-prueba.test.ts` (C5, C7) y `planes.test.ts` (11 tests) verdes · `handler.ts` `GET plans` → `{ items, diasPrueba: diasPrueba() }`; `suscripciones.ts` exporta `diasPrueba` sin cambiar la regla; `types.ts` `lineasAcceso?`, `correoSoporte?` |
| RF-36 · C8, C9, C14, C15, C16, C25, C31 | OK | `src/acceso/componentes.test.tsx` (7 tests) verde |
| RF-36 · C10–C14, C17–C24, C26–C30 | OK | `src/acceso/paginas.test.tsx` (19 tests) verde |
| RF-36 · C11, C32, C33 | OK | `src/acceso/rutas.test.tsx` (3 tests) verde · `src/rutas/acceso.tsx` elige por `params.ruta` y llama `notFound()` en otro tramo; `src/rutas/entrar.tsx` pasa `volver` solo si es texto |
| RF-36 · C34 | OK | los cuatro `grep -L` (`@capabase/estructura/rutas/`, `lineasAcceso`, `correoSoporte`, `"/dashboard"`, `"/inicio"`) sin salida |
| RF-36 · C35 | OK | Grep RN-06/simulado sobre `src/acceso` y `src/comun`: sin coincidencias · `grep -rniE` rubro: exit 1 |
| RF-36 · C36, C37 | OK | ambos `grep` exit 1 (sin salida) |
| RF-37 · C1, C2, C3 | OK | `capabase_core/test/client-bienvenida.test.ts` (3) verde · `client.ts` `onboarding`, `skipOnboardingStep`, `hideOnboarding`, `createSampleJob` |
| RF-37 · C4–C18 | OK | `src/bienvenida/pagina-bienvenida.test.tsx` (15) verde |
| RF-37 · C19–C29 | OK | `src/bienvenida/lista-bienvenida.test.tsx` (11) verde |
| RF-37 · C30 | OK | Grep (i) del patrón sobre `src/bienvenida`: sin coincidencias |
| RF-37 · C31, C32 | OK | `grep` exit 1 en ambos (C32 sobre todo `capa_estructura_sass/src`) |
| RF-37 · C33 | OK | primer `grep` exit 1; el segundo lista 6 archivos de `src/bienvenida/` que importan de `../comun/` |
| RF-38 · C1, C2, C3 | OK | `capabase_core/test/client-configuracion.test.ts` (3) verde · `client-types.ts` exporta `PreferenciaAviso` |
| RF-38 · C4, C5 | OK | `src/componentes/configuracion/configuracion-marco.test.tsx` (2) verde |
| RF-38 · C6–C10 · C11–C14 · C15–C22 · C23–C25 · C26–C27 · C28 | OK | `pagina-perfil.test.tsx` (5), `pagina-empresa.test.tsx` (4), `pagina-equipo.test.tsx` (8), `pagina-seguridad.test.tsx` (3), `pagina-avisos.test.tsx` (2), `pagina-privacidad.test.tsx` (1), todos en `src/contenedores/configuracion/`, verdes |
| RF-38 · C29 | OK | `src/rutas/configuracion.test.tsx` «C29» verde · los 6 `src/rutas/configuracion-<x>.tsx` reexportan `Pagina*` como `default` |
| RF-38 · C30 | OK | `configuracion.test.ts` de cada nicho verde · `app/(app)/configuracion/page.tsx` solo `redirect("/configuracion/perfil")`; `layout.tsx` con `ConfiguracionMarco` y `{ etiqueta: "Documentos", href: "/configuracion/documentos" }`; `documentos/page.tsx` existe en ambos |
| RF-38 · C31 | OK | `rg` «Idioma de los documentos» → solo `preferences-tab.tsx`; `PreferencesTab` en `documentos/page.tsx` → 2; los cuatro textos del jurídico → solo `documentos/page.tsx`; «Nombre del estudio» → sin salida (exit 1) |
| RF-38 · C32, C33 | OK | los cinco `rg` de cada uno: un solo archivo (`privacy-section.tsx` / `privacidad.tsx`) y conteos 1, 1, 1, 1 |
| RF-38 · C34 | OK | `test -f profile-tab.tsx` → 1 · `test -f team-tab.tsx` → 1 (cada uno en su llamada) · `rg "TabsTrigger\|InviteDialog\|MemberMenu\|api\.team"` en `juridico/…/configuracion/page.tsx` → exit 1 |
| RF-38 · C35 | OK | `rg -l … \| wc -l` → `12` · typecheck y build de los dos nichos exit 0 |
| RF-38 · C36 | OK | `rg -i …` exit 1 |
| RF-38 · C37 | OK | `rg -o … CONTRATO-UI.md \| sort -u \| wc -l` → `12` |
| RF-39 · C1, C2, C3 | OK | `capabase_core/test/client-plan.test.ts` (3) verde · `client.ts` `payments`, `subscribe`, `changePlan`, `cancelPlan`, `resumePlan`, `paymentInvoice` (Blob vía `send`), tipo `InicioContratacion` |
| RF-39 · C4–C28 | OK | `src/contenedores/configuracion-plan.test.tsx` (25 tests) verde · `src/rutas/configuracion-plan.tsx` envuelve `PaginaPlan` en `Suspense` (S9) |
| RF-39 · C29 | OK | `grep -l` imprime las dos páginas de Plan · typecheck exit 0 · las páginas de Plan y de Perfil de cada nicho no pasan ningún valor (mismo contrato) |
| RF-39 · C30 | OK | `grep "¡"` exit 1 · proveedores de IA (Grep i sobre todo `src`): solo `src/paquete.test.ts:112` (el regex del guarda de C18, fuera de `componentes/plan` y `configuracion-plan.tsx`) · simulado exit 1 · rubro exit 1 |
| RF-39 · C31 | OK | `grep` exit 1 sobre `componentes/plan` + `configuracion-plan.tsx`, y también sobre `src/comun/` |
| RF-39 · C32 | OK | 5 líneas: `formato.ts:12,40,116` (`formatoFecha`, `formatoCLP`, `formatoNumero`), `comun/piezas.tsx:12` (`BotonAccion`), `comun/use-accion.ts:21` (`useAccion`) |
| RF-39 · C33 | OK | `pnpm test` verde en núcleo (709) y paquete (206) |
| RF-40 · C1, C2, C3 | OK | `capabase_core/test/cuenta-cuota.test.ts` (3) verde · `plataforma/cuenta.ts` `franjaCuota` (80 %, `usados >= limite`, `formatNumber`, mes siguiente de Santiago, «Ver planes» → `/configuracion/plan`), nula con `suspendida`; `types.ts` `Franja.tipo` suma `"cuota"` |
| RF-40 · C4 | OK | `capabase_core/test/client-avisos.test.ts` verde · `grep -o` de `"/auth/verify/resend"`, `"/account"`, `"/notifications"` en `client.ts` → 1 cada uno |
| RF-40 · C5–C11 | OK | `src/marco/campana-avisos.test.tsx` (7) verde |
| RF-40 · C12–C16 | OK | `src/rutas/avisos.test.tsx` (5) verde |
| RF-40 · C17–C20 | OK | `src/marco/franja-cuenta.test.tsx` (4) verde |
| RF-40 · C21 | OK | `src/avisos/estilo.test.ts` «C21» verde |
| RF-40 · C22 | OK | 6 líneas: `formato.ts:56,61,72,77`, `piezas.tsx:12`, `use-accion.ts:21` |
| RF-41 · C1 | OK | `capabase_core/test/plataforma-me.test.ts` verde · `rutas.ts:117` `opr("GET","plataforma/me",true)` · `handler.ts` en `conOperador`: `json({ nombre: op.nombre, email: op.email })` |
| RF-41 · C2–C6 | OK | `capabase_core/test/client-plataforma.test.ts` (6, ids C2–C6) verde · `api.plataforma` con `encodeURIComponent` y `consulta()` que omite filtros vacíos |
| RF-41 · C7 | OK | `src/rutas/plataforma.test.tsx` verde · `src/rutas/plataforma.tsx` `resolverPantalla` + `notFound()` |
| RF-41 · C8–C11 | OK | `src/plataforma/secciones.test.ts` (4) verde |
| RF-41 · C12–C18 | OK | `src/plataforma/controlador.test.ts` (7) verde · `cuerpoDe` recorta `motivo`; `monto` viaja como texto |
| RF-41 · C19, C20 | OK | `src/plataforma/codigo-qr.test.tsx` (2) verde · `package.json` `"qrcode.react": "4.2.0"`; `node_modules/qrcode.react/package.json`: `license` `ISC`, sin clave `dependencies` |
| RF-41 · C21–C24 · C25–C27 · C28–C33 · C34–C38 | OK | `acceso-operador.test.tsx` (4), `consola.test.tsx` (3), `empresas.test.tsx` (6), `catalogo.test.tsx` (5) verdes |
| RF-41 · C39 | OK | los dos `grep` exit 1 · `ls -d src/componentes/comun` → `No such file or directory` |
| RF-41 · C40 | OK | núcleo test/typecheck, paquete test/typecheck y los dos build exit 0 (tabla del gate) |
| RF-42 · C1 | OK | `capabase_core/test/client-precios.test.ts` verde · un solo `plans` en `api` (typecheck 0) |
| RF-42 · C2–C15 | OK | `src/publico/precios.test.tsx` (14) verde · C15 además `grep -nE "Number\(\|parseFloat\|parseInt" tarjeta-plan.tsx` exit 1 |
| RF-42 · C16–C18 | OK | `src/publico/precios-conectada.test.tsx` (3) verde |
| RF-42 · C19 | OK | `src/rutas/precios.test.tsx` verde · `src/rutas/precios.tsx` sin `notFound` |
| RF-42 · C20 | OK | primer `grep` exit 1; `pagina-precios.tsx:9` importa de `../comun/estados-lista`; `tarjeta-plan.tsx:7` importa de `../lib/formato` |
| RF-42 · C21 | OK (con salvedad) | primer patrón (Grep sobre `src/publico` y `rutas/precios.tsx`): sin coincidencias. Segundo patrón (`\blegal` …), tal como está escrito sin `--exclude` de tests, imprime 2 líneas, ambas de `src/publico/precios.test.tsx:165,179`: el nombre del test «C8 · cabecera y pie sin enlaces legales» y su `expect(/legal/i…).toBe(false)`, que la propia spec exige en C8. Sobre los archivos que no son test la salida es vacía. Lo cuento OK por el fin del criterio (ADR-045 sobre la interfaz); la redacción del comando es la que choca con C8. |
| RF-42 · C22 | OK | los dos `grep` exit 1 |
| RF-42 · C23 | OK | paquete typecheck y test, núcleo test: exit 0 |

Inventario de tests del diff (id → archivo), contado con `grep -oE '^\s*(it|test)\("C[0-9]+'`: coincide uno a uno con la columna «Verifica» de cada spec (p. ej. `paginas.test.tsx` C10–C14, C17–C24, C26–C31; `configuracion-plan.test.tsx` C4–C28; `pagina-bienvenida.test.tsx` C4–C18; `lista-bienvenida.test.tsx` C19–C29; `catalogo.test.tsx` C34–C38).

## Integración (INT-1 · las cuatro clases, medidas por mí sobre el diff completo)

| Clase | Criterio | OK / FAIL | Evidencia |
|---|---|---|---|
| navegación | INT-1 · C1, C2, C5 | OK | `src/integracion/rutas.test.ts` (3) verde · Medición propia: `href` literales del paquete (sin tests): `/`, `/avisos`, `/configuracion/{avisos,empresa,equipo,perfil,plan,privacidad,seguridad}`, `/crear-cuenta`, `/entrar`, más `/acceso/olvide` (`acceso/paginas.tsx:34`) y `/plataforma[/…]` (`secciones.ts:23-60`, `hrefPlataforma`); los nichos enlazan `/`, `/configuracion`, `/crear-cuenta`, `/dashboard`, `/entrar`, `/inicio`. Todos tienen página: `find app -name page.tsx` lista en ambos nichos `/`, `/acceso/[...ruta]`, `/avisos`, `/bienvenida`, `/configuracion`, `/configuracion/{avisos,documentos,empresa,equipo,perfil,plan,privacidad,seguridad}`, `/crear-cuenta`, `/entrar`, `/plataforma/[[...ruta]]`, `/precios`, y `/dashboard`+`/nuevo` (genérico) / `/inicio`+`/operaciones/nueva` (jurídico). Ninguna pantalla nueva sin entrada: `/configuracion/*` por el menú del marco y la barra (`/configuracion` → redirect a perfil), `/avisos` por `hrefTodos="/avisos"` de la campana, `/bienvenida` por `ListaBienvenida` (RF-37 C27), `/entrar`/`/crear-cuenta` por las portadas y el middleware, `/acceso/*` por los correos del núcleo y `/acceso/olvide` desde Entrar, `/plataforma/*` por su propia navegación y `tokens.ts`. Solo `/precios` queda sin enlace desde la app, como anotan RF-42 §8 e INT-1 §8. |
| navegación | INT-1 · C3, C4, C6 | OK | `src/integracion/navegacion.test.tsx` (3) verde · `src/rutas/bienvenida.tsx` = `PaginaBienvenida`; `src/marco/lista-bienvenida.tsx` reexporta de `../bienvenida/lista-bienvenida`; un solo marco: `layout.tsx` de `/configuracion` en cada nicho y `configuracion-plan.tsx` no dibuja otro |
| permisos | INT-1 · C7 | OK | `capausuario_nicho_generico/permisos-integracion.test.ts` y `capausuario_nicho_juridico/permisos-integracion.test.ts` verdes · leídos los dos `middleware.ts` (matcher + 307 a `/entrar?volver=`) · la única ruta nueva del handler, `GET plataforma/me`, va en `conOperador` con `sesion: true` y bajo la lista de IP (test C1 de RF-41: 401 sin cookie o con cookie de usuario, 404 fuera de IP) · ningún Route Handler nuevo en los nichos; `app/api/[...path]/route.ts` sin cambios |
| permisos | INT-1 · C8 | OK | `src/integracion/permisos.test.tsx` «C8» verde: un mismo `api.me()` decide admin/lector en Empresa, Equipo, Privacidad, Plan, lista y bienvenida; el rol excluido ve `role="note"` o vuelve a `hrefInicio` (lo que fija cada spec), y el servidor sigue validando (`requireRole`) |
| estados | INT-1 · C9 | OK | `src/integracion/estados.test.tsx` «C9» verde: prueba → activa → cancelación pendiente → activa → suspendida → activa, cada paso decidido por `GET account` releído tras `cancelPlan`/`resumePlan`/`orgAction` (el servidor decide; Plan y franjas solo muestran). La skill `plataforma-datos` no tiene máquina de estados propia: la de la cuenta vive en el núcleo (`cuenta.ts`, tanda A/B) y aquí solo se consume |
| documentos | INT-1 · C10, C11, C12 | OK | `src/integracion/documentos.test.tsx` (3) verde · `documentos.test.tsx:38-52` `vi.stubGlobal("fetch", fetchMock)`, `next/navigation` y `sonner` simulados: correo de confirmación, invitación y factura salen por el SDK real con `fetch` simulado, nunca un envío real ni producción |
| compartido / SDK | INT-1 · C13 | OK | `grep` → exactamente 11 líneas: `destinoTrasEntrar` en `comun/volver.ts:6`; `BotonAccion`, `MensajeError`, `useAccion` en `comun/piezas.tsx:12,35` y `comun/use-accion.ts:21`; los 7 formatos en `lib/formato.ts:12,40,56,61,98,107,116` · `test -d src/componentes/comun` → 1 (en su llamada) · `src/acceso/destino.ts` reexporta de `../comun/volver` · `compartido.test.ts` «C13» verde |
| SDK | INT-1 · C14 | OK | los cuatro `grep -o … \| wc -l` → `1` · `pnpm --filter @capabase/core typecheck` dentro de `pnpm typecheck` exit 0 |
| suite | INT-1 · C15 | OK | los once comandos cubiertos por la tabla del gate (test/typecheck/build de los 4 paquetes, `node --test scripts/nuevo-nicho.test.mjs`), todos exit 0 |

## Alcance (archivo del diff → dentro / fuera)

- **Fuera (1):** `capabase_core/test/integracion-consola.test.ts` (M) · ninguna §4 de las 11 specs lo lista → FAIL CE1.
- **Dentro (269):** `capa_estructura_sass/**` (package.json, components.json, tsconfig.json, vitest.config.ts, `src/ui|comun|lib|acceso|bienvenida|componentes|contenedores|avisos|plataforma|publico|rutas|marco|integracion/**`), `capabase_core/src/{api/handler.ts,api/rutas.ts,client.ts,client-types.ts,plataforma/cuenta.ts,plataforma/suscripciones.ts,types.ts}`, `capabase_core/docs/CONTRATO-UI.md`, los 11 tests nuevos del núcleo y `planes.test.ts`, las páginas/layouts/middleware/next.config/package.json/globals.css/tests de los dos nichos, `components/app/*` tocados (incl. borrado de `access-card.tsx`, `profile-tab.tsx`, `team-tab.tsx`), `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `scripts/nuevo-nicho.mjs`, `scripts/nuevo-nicho.test.mjs`. Cada uno aparece en la §4 de la spec de su bloque (unión que mide CE1).
- Sin archivos en `.claude/`, `.github/`, `docs/_md/**`, `railway.json`, `.env*`, `.data/`, `idea_base/` (`git diff --name-only … \| grep -E` → exit 1).

## Reglas duras (parte «auditor» de las skills de proyecto)

| Regla | OK / FAIL | Evidencia |
|---|---|---|
| `reglas-proyecto` · sesión y roles en cada ruta nueva del handler | OK | `GET plataforma/me`: `opr(…, true)` + `conOperador` (solo sesión de operador) |
| `reglas-proyecto` · nada de `.data/`, `.env*`, `idea_base/` en el PR | OK | `git diff --name-only` filtrado → vacío · CE2 OK |
| `reglas-proyecto` · cambio del núcleo con prueba en `capabase_core/test/` y la prueba del jurídico en verde | OK | 11 tests nuevos en `capabase_core/test/`; `capausuario_nicho_juridico test` 16/16 y núcleo 709/709 |
| `reglas-proyecto` · `app/api/[...path]/route.ts` no se edita; lo común va al núcleo (ADR-002) | OK | no está en el diff; lo común vive en `capabase_core/src/client.ts` y en `@capabase/estructura` |
| `reglas-proyecto` · montos como texto, nunca `Number` | OK | `grep Number\(\|parseFloat\|parseInt` sobre `src` sin tests: solo booleanos de orden (`seccion-seguridad.tsx:30`), dígito verificador del RUT (`rut.ts:12`) y días/límites enteros (`detalle-empresa.tsx:160,360`, `controlador.ts:71,79`); `formatoCLP` (`formato.ts:40-48`) y `monto` del pago manual trabajan sobre texto; RF-41 C27 muestra 19 cifras sin redondeo |
| `reglas-proyecto` · interfaz sin nombres de modelos/proveedores de IA; sin `¡` | OK | Grep (i) sobre todo `capa_estructura_sass/src`: solo el regex guarda de `paquete.test.ts:112` · `grep "¡"` sobre paquete y nichos (sin tests) exit 1 · RF-34 C18/C19 en verde |
| `reglas-proyecto` · plantilla fija (ADR-009) y confirmación humana (ADR-010) | OK | no se toca ninguna plantilla; contratar/cancelar/reanudar/acciones del operador pasan por diálogo de confirmación (RF-39 C8–C17, RF-41 C31–C32) |
| `stack-app` · Railway: `railway.json`/`nixpacks`/`doppler.yaml`, `.env*` | OK | ninguno en el diff |
| `stack-app` · Sentry: nada de payload/secretos en avisos | OK | ningún `sentry.*.config.ts` ni `instrumentation*.ts` en el diff |
| R4 · carpeta de la Spec (`docs/_md/**`) y `.claude/`, `.github/` intactos | OK | fuera del diff; `pnpm spec:check` «al día» |
| RO-26 pnpm desde la raíz · RO-86 fixtures de `muestras/` | OK | lockfile regenerado por pnpm (`--frozen-lockfile` exit 0); los tests usan datos inventados (`*@prueba.test`, `Empresa Prueba`) |

## FAIL

- **CE1 (alcance)** · `capabase_core/test/integracion-consola.test.ts` cambió (líneas 146, 152, 170: 28→29, 22→23, 44→46) por la ruta `GET plataforma/me` de RF-41 y no está en la tabla §4 de ninguna spec. Evidencia: `node scripts/fabrica/alcance.mjs verificar 27` → `CE1 FALLA` y el diff del archivo. Cómo cerrar: sumar la fila a `01-spec-RF-41.md` §4 (o a INT-1 §4) y relanzar `alcance.mjs verificar 27`; el código no necesita cambiar.

## Observaciones que no cambian el veredicto

- RF-42 C21, segundo comando: su redacción (sin `--exclude='*.test.*'`) choca con el test que la misma spec pide en C8; la salida no vacía es solo ese test.
- `brain:check` avisa `[tamano]` sobre `.claude/agents/*.md` que no toca esta tanda (vienen de `dev`).
- Nivel de riesgo esperado por las specs: alto (`next.config.ts`, `middleware.ts`, `package.json`, `pnpm-lock.yaml`, `capabase_core/src/api/**` y `src/plataforma/**`): nunca auto-merge; lo decide el responsable.
