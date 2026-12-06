# Spec · tarea 27 · Tanda C · RF-35 · Montaje en los nichos

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Bloque:** 1 «paquete y montaje» (con RF-34, base)

## 1. Objetivo
Los dos nichos (`capausuario_nicho_generico` y `capausuario_nicho_juridico`) y todo nicho que cree
`scripts/nuevo-nicho.mjs` montan las rutas y piezas comunes de `@capabase/estructura`: dependencia, compilación,
fuente de Tailwind, protección de sesión en el middleware y un punto de montaje fijo por ruta y por pieza. Cada nicho
conserva su navegación y su paleta. Así los bloques 2 a 8 de la tanda llenan las pantallas sin volver a tocar el montaje.

## 2. Contexto (fuentes)
- Spec §1.9 · **RF-35** (montaje: rutas, `transpilePackages`, fuente de Tailwind, `matcher`, `<CampanaAvisos/>`,
  `<FranjaCuenta/>`, `<ListaBienvenida/>`, navegación y paleta, `scripts/nuevo-nicho.mjs`). Leída por el mapa
  (fila RF-35 → línea 136, §1.9). Sin ⚠ en el mapa.
- Spec §1.9 · RF-34 (el paquete en sí, mismo bloque) · RF-36…RF-42 (el contenido de cada ruta, bloques 2–8).
- RN-06 (textos fijos en español sobrio): este requisito no agrega textos visibles.
- ADR-034 (pantallas comunes en `@capabase/estructura`, montadas por cada nicho; consola `/plataforma` dentro de cada SaaS).
- ADR-045 (genérico: barra superior Inicio · Plantillas · Historial · Configuración; `next.config.ts` y `railway.json` no cambian salvo lo que pide un requisito).
- Diseño `capa_estructura_sass/01-diseno-construccion.md` §13.1 (`@source` hacia `capa_estructura_sass/src`) y §13.2
  (rutas `/acceso/verificar|olvide|restablecer|invitacion`; sesión: pública, usuario u operador por ruta). No es la Spec:
  sirve de detalle donde la Spec dice `/acceso/*` y «rutas con sesión».
- Código medido (FA-48): `capausuario_nicho_generico/middleware.ts:19` (matcher por lista, ya incluye `/configuracion/:path*`);
  `capausuario_nicho_juridico/middleware.ts:20` (matcher «todo menos `/`, api y estáticos»: hoy redirige `/entrar`,
  `/precios` y `/plataforma` a la portada); `next.config.ts:5` de ambos (`transpilePackages: ["@capabase/core"]`);
  `pnpm-workspace.yaml` (sin `capa_estructura_sass`); `scripts/nuevo-nicho.mjs` (copia el genérico pero deja
  `sessionCookieName("generico")` en el middleware del nicho nuevo); `capabase_core/src/plataforma/operadores.ts:65`
  (la consola usa otra cookie, `operadorCookieName`, validada por la API en `src/api/handler.ts:354`). Ninguna ruta común
  existe aún en los nichos (Glob).

## 3. Alcance
**SÍ**
- Los dos nichos dependen de `@capabase/estructura` (`workspace:*`) y el workspace de pnpm incluye `capa_estructura_sass`.
- `transpilePackages` de los dos `next.config.ts` suma `@capabase/estructura`; el resto de la configuración no cambia.
- El `app/globals.css` de cada nicho agrega `@source "../../capa_estructura_sass/src";` y no cambia ninguna otra línea (paleta).
- Punto de montaje por ruta: cada nicho tiene un archivo de página por cada ruta común de RF-35 que re-exporta por
  defecto el módulo del paquete `@capabase/estructura/rutas/<módulo>` (tabla de §5 · C5). `/acceso/*` y `/plataforma/**`
  se montan con un segmento comodín (`[...ruta]` y `[[...ruta]]`).
- Punto de montaje por pieza: `CampanaAvisos` en la barra del nicho (genérico: `components/app/top-nav.tsx`; jurídico:
  `components/app/app-header.tsx`), `FranjaCuenta` en `app/(app)/layout.tsx` y `ListaBienvenida` en el inicio (genérico:
  `app/(app)/dashboard/page.tsx`; jurídico: `app/(app)/inicio/page.tsx`), importadas de `@capabase/estructura/marco`.
- El paquete expone esos módulos: `capa_estructura_sass/src/rutas/<módulo>.tsx` (14) y `capa_estructura_sass/src/marco/`
  (3 piezas y su índice), con `exports` `./rutas/*` y `./marco` en `capa_estructura_sass/package.json`. En este bloque cada
  módulo de ruta llama a `notFound()` y cada pieza devuelve `null`, sin texto visible (S1); los bloques 2–8 cambian el
  cuerpo sin cambiar la ruta del archivo ni el nombre exportado.
- `matcher` de los dos middleware: protege con la cookie de sesión de usuario `/bienvenida`, `/avisos` y
  `/configuracion/*` (más lo que ya protegía) y **no** intercepta las públicas (`/entrar`, `/crear-cuenta`, `/acceso/*`,
  `/precios`) ni `/plataforma/**` (sesión de operador, la valida la API: S3).
- `scripts/nuevo-nicho.mjs`: el nicho nuevo nace con todo lo anterior y su middleware usa `sessionCookieName("<nombre>")`.
- `capausuario_nicho_generico` gana el script `test` con `vitest` (el jurídico ya lo tiene) para correr sus pruebas.

**NO**
- El contenido de cada pantalla y de cada pieza (→ RF-36 acceso, RF-37 bienvenida y `ListaBienvenida`, RF-38
  configuración, RF-39 plan, RF-40 campana, franjas y `/avisos`, RF-41 `/plataforma`, RF-42 `/precios`; misma tanda #27 ·
  Spec §1.9). Los módulos de `src/rutas/` y `src/marco/` quedan aquí solo como punto de montaje.
- Crear el paquete (su `package.json` base, dependencias, `tsconfig`, `src/ui/`, índice) (→ RF-34, mismo bloque · Spec §1.9).
  Este requisito solo agrega `exports` `./rutas/*` y `./marco` y, si RF-34 no lo hizo, la línea del workspace.
- Cambiar el destino del redirect sin sesión (sigue siendo `/`), la cookie o la lógica del middleware: solo cambia el `matcher`.
- Proteger `/plataforma/**` en el middleware con la cookie de operador (RF-41 decide la pantalla de entrada del operador).
- Tocar la lista de enlaces de la navegación (`NAV` de `top-nav.tsx`; `components/app/app-sidebar.tsx` del jurídico), la
  portada `app/page.tsx`, la página actual `app/(app)/configuracion/page.tsx`, `lib/pack.ts`, `app/api/[...path]/route.ts`,
  `railway.json`, las otras claves de `next.config.ts` o las variables de tema de `globals.css`.
- Tocar `capabase_core` (no hace falta ningún método del SDK para montar).
- Corregir el `railway.json` que copia `nuevo-nicho.mjs` (filtra por `capausuario_nicho_generico`): defecto previo, va a §8.
- Dependencias nuevas fuera de `@capabase/estructura` (workspace) y `vitest` en el genérico (misma versión que el jurídico, `^5.1.2`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `pnpm-workspace.yaml` | modificar | agrega `capa_estructura_sass` (si RF-34 ya lo agregó en este bloque, no se repite) |
| `pnpm-lock.yaml` | modificar | enlace del workspace y `vitest` del genérico |
| `capa_estructura_sass/package.json` | modificar | (lo crea RF-34 en este bloque) `exports` `./rutas/*` → `./src/rutas/*.tsx` y `./marco` → `./src/marco/index.ts` |
| `capa_estructura_sass/src/rutas/entrar.tsx` | crear | módulo de ruta `/entrar` |
| `capa_estructura_sass/src/rutas/crear-cuenta.tsx` | crear | módulo de ruta `/crear-cuenta` |
| `capa_estructura_sass/src/rutas/acceso.tsx` | crear | módulo de ruta `/acceso/*` (recibe `params.ruta`) |
| `capa_estructura_sass/src/rutas/precios.tsx` | crear | módulo de ruta `/precios` |
| `capa_estructura_sass/src/rutas/bienvenida.tsx` | crear | módulo de ruta `/bienvenida` |
| `capa_estructura_sass/src/rutas/configuracion-perfil.tsx` | crear | módulo de ruta `/configuracion/perfil` |
| `capa_estructura_sass/src/rutas/configuracion-empresa.tsx` | crear | módulo de ruta `/configuracion/empresa` |
| `capa_estructura_sass/src/rutas/configuracion-equipo.tsx` | crear | módulo de ruta `/configuracion/equipo` |
| `capa_estructura_sass/src/rutas/configuracion-seguridad.tsx` | crear | módulo de ruta `/configuracion/seguridad` |
| `capa_estructura_sass/src/rutas/configuracion-avisos.tsx` | crear | módulo de ruta `/configuracion/avisos` |
| `capa_estructura_sass/src/rutas/configuracion-plan.tsx` | crear | módulo de ruta `/configuracion/plan` |
| `capa_estructura_sass/src/rutas/configuracion-privacidad.tsx` | crear | módulo de ruta `/configuracion/privacidad` |
| `capa_estructura_sass/src/rutas/avisos.tsx` | crear | módulo de ruta `/avisos` |
| `capa_estructura_sass/src/rutas/plataforma.tsx` | crear | módulo de ruta `/plataforma/**` (recibe `params.ruta`) |
| `capa_estructura_sass/src/marco/index.ts` | crear | exporta `CampanaAvisos`, `FranjaCuenta`, `ListaBienvenida` |
| `capa_estructura_sass/src/marco/campana-avisos.tsx` | crear | punto de montaje de `CampanaAvisos` |
| `capa_estructura_sass/src/marco/franja-cuenta.tsx` | crear | punto de montaje de `FranjaCuenta` |
| `capa_estructura_sass/src/marco/lista-bienvenida.tsx` | crear | punto de montaje de `ListaBienvenida` |
| `capausuario_nicho_generico/package.json` | modificar | dependencia `@capabase/estructura: workspace:*`; script `test` y `vitest` |
| `capausuario_nicho_generico/next.config.ts` | modificar | `transpilePackages` |
| `capausuario_nicho_generico/app/globals.css` | modificar | línea `@source` |
| `capausuario_nicho_generico/middleware.ts` | modificar | `matcher` |
| `capausuario_nicho_generico/middleware.test.ts` | crear | C9, C11 (genérico) |
| `capausuario_nicho_generico/montaje.test.ts` | crear | C1, C2, C3, C5, C6, C7 (genérico) |
| `capausuario_nicho_generico/app/(app)/layout.tsx` | modificar | `<FranjaCuenta/>` |
| `capausuario_nicho_generico/components/app/top-nav.tsx` | modificar | `<CampanaAvisos/>` (sin tocar `NAV`) |
| `capausuario_nicho_generico/app/(app)/dashboard/page.tsx` | modificar | `<ListaBienvenida/>` |
| `capausuario_nicho_generico/app/entrar/page.tsx` | crear | re-exporta `rutas/entrar` |
| `capausuario_nicho_generico/app/crear-cuenta/page.tsx` | crear | re-exporta `rutas/crear-cuenta` |
| `capausuario_nicho_generico/app/acceso/[...ruta]/page.tsx` | crear | re-exporta `rutas/acceso` |
| `capausuario_nicho_generico/app/precios/page.tsx` | crear | re-exporta `rutas/precios` |
| `capausuario_nicho_generico/app/bienvenida/page.tsx` | crear | re-exporta `rutas/bienvenida` |
| `capausuario_nicho_generico/app/(app)/configuracion/perfil/page.tsx` | crear | re-exporta `rutas/configuracion-perfil` |
| `capausuario_nicho_generico/app/(app)/configuracion/empresa/page.tsx` | crear | re-exporta `rutas/configuracion-empresa` |
| `capausuario_nicho_generico/app/(app)/configuracion/equipo/page.tsx` | crear | re-exporta `rutas/configuracion-equipo` |
| `capausuario_nicho_generico/app/(app)/configuracion/seguridad/page.tsx` | crear | re-exporta `rutas/configuracion-seguridad` |
| `capausuario_nicho_generico/app/(app)/configuracion/avisos/page.tsx` | crear | re-exporta `rutas/configuracion-avisos` |
| `capausuario_nicho_generico/app/(app)/configuracion/plan/page.tsx` | crear | re-exporta `rutas/configuracion-plan` |
| `capausuario_nicho_generico/app/(app)/configuracion/privacidad/page.tsx` | crear | re-exporta `rutas/configuracion-privacidad` |
| `capausuario_nicho_generico/app/(app)/avisos/page.tsx` | crear | re-exporta `rutas/avisos` |
| `capausuario_nicho_generico/app/plataforma/[[...ruta]]/page.tsx` | crear | re-exporta `rutas/plataforma` |
| `capausuario_nicho_juridico/package.json` | modificar | dependencia `@capabase/estructura: workspace:*` |
| `capausuario_nicho_juridico/next.config.ts` | modificar | `transpilePackages` |
| `capausuario_nicho_juridico/app/globals.css` | modificar | línea `@source` |
| `capausuario_nicho_juridico/middleware.ts` | modificar | `matcher` (excluye públicas y `/plataforma`) |
| `capausuario_nicho_juridico/middleware.test.ts` | crear | C10, C11 (jurídico) |
| `capausuario_nicho_juridico/montaje.test.ts` | crear | C1, C2, C3, C5, C6, C7 (jurídico) |
| `capausuario_nicho_juridico/app/(app)/layout.tsx` | modificar | `<FranjaCuenta/>` |
| `capausuario_nicho_juridico/components/app/app-header.tsx` | modificar | `<CampanaAvisos/>` |
| `capausuario_nicho_juridico/app/(app)/inicio/page.tsx` | modificar | `<ListaBienvenida/>` |
| `capausuario_nicho_juridico/app/entrar/page.tsx` | crear | re-exporta `rutas/entrar` |
| `capausuario_nicho_juridico/app/crear-cuenta/page.tsx` | crear | re-exporta `rutas/crear-cuenta` |
| `capausuario_nicho_juridico/app/acceso/[...ruta]/page.tsx` | crear | re-exporta `rutas/acceso` |
| `capausuario_nicho_juridico/app/precios/page.tsx` | crear | re-exporta `rutas/precios` |
| `capausuario_nicho_juridico/app/bienvenida/page.tsx` | crear | re-exporta `rutas/bienvenida` |
| `capausuario_nicho_juridico/app/(app)/configuracion/perfil/page.tsx` | crear | re-exporta `rutas/configuracion-perfil` |
| `capausuario_nicho_juridico/app/(app)/configuracion/empresa/page.tsx` | crear | re-exporta `rutas/configuracion-empresa` |
| `capausuario_nicho_juridico/app/(app)/configuracion/equipo/page.tsx` | crear | re-exporta `rutas/configuracion-equipo` |
| `capausuario_nicho_juridico/app/(app)/configuracion/seguridad/page.tsx` | crear | re-exporta `rutas/configuracion-seguridad` |
| `capausuario_nicho_juridico/app/(app)/configuracion/avisos/page.tsx` | crear | re-exporta `rutas/configuracion-avisos` |
| `capausuario_nicho_juridico/app/(app)/configuracion/plan/page.tsx` | crear | re-exporta `rutas/configuracion-plan` |
| `capausuario_nicho_juridico/app/(app)/configuracion/privacidad/page.tsx` | crear | re-exporta `rutas/configuracion-privacidad` |
| `capausuario_nicho_juridico/app/(app)/avisos/page.tsx` | crear | re-exporta `rutas/avisos` |
| `capausuario_nicho_juridico/app/plataforma/[[...ruta]]/page.tsx` | crear | re-exporta `rutas/plataforma` |
| `scripts/nuevo-nicho.mjs` | modificar | cookie del middleware con el nombre del nicho nuevo |
| `scripts/nuevo-nicho.test.mjs` | crear | C12 (runner de Node) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (RF-35; con varias RF en el bloque se citan «RF-35 · Cn»). No aplica Regla D ni mensaje canónico de
error: el montaje no agrega mutaciones ni textos (los traen RF-36…RF-42).

- **C1** · Dado el repo tras el bloque · Cuando se leen `pnpm-workspace.yaml` y el `package.json` de cada nicho ·
  Entonces `packages` incluye `capa_estructura_sass` y `dependencies["@capabase/estructura"]` vale `"workspace:*"` en los dos nichos
  · **Verifica:** `capausuario_nicho_generico/montaje.test.ts` y `capausuario_nicho_juridico/montaje.test.ts` › «C1 · dependencia del paquete»
- **C2** · Dado el `next.config.ts` de cada nicho · Cuando se importa su `default` · Entonces `transpilePackages` es
  `["@capabase/core", "@capabase/estructura"]` (en cualquier orden) y `serverExternalPackages` y `experimental` siguen
  iguales a los de `dev` (`["pdfkit","unpdf","exceljs","mammoth","docx","docxtemplater","pizzip","pg"]` y
  `{ serverActions: { bodySizeLimit: "30mb" } }`)
  · **Verifica:** `montaje.test.ts` de cada nicho › «C2 · transpilePackages»
- **C3** · Dado el `app/globals.css` de cada nicho · Cuando se lee · Entonces contiene exactamente una vez la línea
  `@source "../../capa_estructura_sass/src";`
  · **Verifica:** `montaje.test.ts` de cada nicho › «C3 · fuente de Tailwind»
- **C4** · Dado el diff de la rama · Cuando se corre
  `git diff origin/dev...HEAD -- capausuario_nicho_generico/app/globals.css capausuario_nicho_juridico/app/globals.css ':(exclude).fabrica' | grep -E '^[-+][^-+]'`
  · Entonces la salida son exactamente dos líneas, ambas `+@source "../../capa_estructura_sass/src";` (ninguna variable de tema quitada ni cambiada: la paleta se conserva)
  · **Verifica:** el comando y su salida literal (no es vitest: compara contra la rama de integración).
- **C5** · Dado cada nicho · Cuando se lee cada archivo de la tabla · Entonces el archivo existe, re-exporta por defecto
  desde `@capabase/estructura/rutas/<módulo>` (p. ej. `export { default } from "@capabase/estructura/rutas/entrar";`) y
  `capa_estructura_sass/src/rutas/<módulo>.tsx` existe con un `export default`:
  | Ruta | Archivo del nicho (bajo `app/`) | `<módulo>` |
  |---|---|---|
  | `/entrar` | `entrar/page.tsx` | `entrar` |
  | `/crear-cuenta` | `crear-cuenta/page.tsx` | `crear-cuenta` |
  | `/acceso/*` | `acceso/[...ruta]/page.tsx` | `acceso` |
  | `/precios` | `precios/page.tsx` | `precios` |
  | `/bienvenida` | `bienvenida/page.tsx` | `bienvenida` |
  | `/configuracion/<x>` (x = perfil, empresa, equipo, seguridad, avisos, plan, privacidad) | `(app)/configuracion/<x>/page.tsx` | `configuracion-<x>` |
  | `/avisos` | `(app)/avisos/page.tsx` | `avisos` |
  | `/plataforma/**` | `plataforma/[[...ruta]]/page.tsx` | `plataforma` |
  · **Verifica:** `montaje.test.ts` de cada nicho › «C5 · rutas comunes montadas» (lee los archivos relativos al propio
  test, para que siga valiendo en el nicho que copia `nuevo-nicho.mjs`)
- **C6** · Dado el marco de cada nicho · Cuando se leen sus archivos · Entonces `components/app/top-nav.tsx` (genérico) y
  `components/app/app-header.tsx` (jurídico) importan `CampanaAvisos` de `@capabase/estructura/marco` y renderizan
  `<CampanaAvisos`; y el `app/(app)/layout.tsx` de cada nicho importa `FranjaCuenta` de `@capabase/estructura/marco` y renderiza `<FranjaCuenta`
  · **Verifica:** `montaje.test.ts` de cada nicho › «C6 · piezas del marco»
- **C7** · Dado el inicio de cada nicho · Cuando se lee · Entonces `app/(app)/dashboard/page.tsx` (genérico) y
  `app/(app)/inicio/page.tsx` (jurídico) importan `ListaBienvenida` de `@capabase/estructura/marco` y renderizan `<ListaBienvenida`
  · **Verifica:** `montaje.test.ts` de cada nicho › «C7 · lista de bienvenida en el inicio»
- **C8** · Dado el diff de la rama · Cuando se corren
  `git diff origin/dev...HEAD -- capausuario_nicho_juridico/components/app/app-sidebar.tsx ':(exclude).fabrica'` y
  `git diff origin/dev...HEAD -- capausuario_nicho_generico/components/app/top-nav.tsx capausuario_nicho_juridico/components/app/app-header.tsx ':(exclude).fabrica' | grep -E '^-[^-].*(href|label)'`
  · Entonces las dos salidas están vacías (la navegación de cada nicho no pierde ni cambia un enlace)
  · **Verifica:** los dos comandos y su salida vacía (no es vitest: compara contra la rama de integración).
- **C9** · Dado el `middleware.ts` del genérico · Cuando se evalúa su `config` contra cada ruta (p. ej. con
  `unstable_doesMiddlewareMatch` de `next/experimental/testing/server`) · Entonces intercepta `/bienvenida`, `/avisos`,
  `/configuracion/perfil`, `/configuracion/plan`, `/dashboard`, `/plantillas`, `/historial` y `/trabajos/abc` y **no**
  intercepta `/`, `/entrar`, `/crear-cuenta`, `/acceso/olvide`, `/acceso/invitacion`, `/precios`, `/plataforma`, `/plataforma/empresas` ni `/api/health`
  · **Verifica:** `capausuario_nicho_generico/middleware.test.ts` › «C9 · matcher del genérico»
- **C10** · Dado el `middleware.ts` del jurídico · Cuando se evalúa su `config` contra cada ruta · Entonces intercepta
  `/bienvenida`, `/avisos`, `/configuracion/equipo`, `/configuracion`, `/inicio` y `/operaciones/abc` y **no** intercepta
  `/`, `/entrar`, `/crear-cuenta`, `/acceso/restablecer`, `/acceso/verificar`, `/precios`, `/plataforma`, `/plataforma/bitacora`, `/api/health` ni `/favicon.ico`
  · **Verifica:** `capausuario_nicho_juridico/middleware.test.ts` › «C10 · matcher del jurídico»
- **C11** · Dado cada nicho y una petición `GET http://localhost/avisos` · Cuando se llama a `middleware(req)` sin cookies
  · Entonces responde 307 con `location` de ruta `/`; y con la cookie `sessionCookieName(pack.id)` presente (valor
  `prueba`) responde sin redirección (cabecera `x-middleware-next: 1`)
  · **Verifica:** `middleware.test.ts` de cada nicho › «C11 · sin sesión vuelve a la portada» (el nombre de la cookie se
  calcula con `pack.id` de `lib/pack.ts`, no escrito a mano, para que la copia de `nuevo-nicho.mjs` siga valiendo)
- **C12** · Dado el repo sin `capausuario_nicho_pruebamontaje` · Cuando se corre
  `node scripts/nuevo-nicho.mjs pruebamontaje "Producto de prueba" 3999` · Entonces sale con código 0 y la carpeta nueva
  tiene: `middleware.ts` con `sessionCookieName("pruebamontaje")` y sin `sessionCookieName("generico")`;
  `package.json` con `@capabase/estructura: workspace:*`; `next.config.ts` con `@capabase/estructura` en `transpilePackages`;
  `app/globals.css` con la línea `@source` de C3; los 14 archivos de página de C5; y `<CampanaAvisos`, `<FranjaCuenta` y
  `<ListaBienvenida` en los mismos archivos que el genérico (C6, C7). La prueba borra la carpeta al terminar, pase o falle
  · **Verifica:** `node --test scripts/nuevo-nicho.test.mjs` › «C12 · el nicho nuevo nace con todo montado» (runner de
  Node: `pnpm test` solo recorre los paquetes del workspace)
- **C13** · Dado el bloque construido · Cuando se corren `pnpm --filter capausuario_nicho_generico build` y
  `pnpm --filter capausuario_nicho_juridico build` · Entonces los dos salen con código 0 (Next resuelve
  `@capabase/estructura/rutas/*` y `@capabase/estructura/marco` y la lista de rutas del build incluye `/entrar`, `/precios`,
  `/avisos`, `/bienvenida` y `/configuracion/perfil`)
  · **Verifica:** los dos comandos y su salida (no es vitest: compila la app entera).

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. Sin escrituras a la base ni a un orquestador; C12 escribe una carpeta temporal en la raíz
  del repo y la borra (si quedara, el glob `capausuario_nicho_*` del workspace la tomaría: la prueba la borra en `after`).
- **Riesgo de seguridad:** el `matcher` decide qué pantallas exigen cookie. Abrir de más `/configuracion/*`, `/avisos` o
  `/bienvenida` las dejaría sin redirección (la API igual exige sesión); C9–C11 lo fijan. `/plataforma/**` queda fuera del
  redirect de usuario a propósito: con él, un operador sin sesión de usuario no llegaría a su entrada (S3). Para el revisor
  de seguridad: ninguna ruta nueva del handler; nada de `.data/`, `.env*` ni `idea_base/`.
- **Nivel esperado: alto** (contrato de riesgo y skill `stack-app`): `next.config.ts` (configuración del framework),
  `middleware.ts` (middleware de autenticación), `package.json` y `pnpm-lock.yaml` de los dos nichos. Nunca auto-merge.
  Lo subiría aún más (o lo haría bloquear) tocar `railway.json` o `capabase_core/src/**`, que este requisito excluye.
- **S1** · En este bloque los 14 módulos de `src/rutas/` llaman a `notFound()` de `next/navigation` y las 3 piezas de
  `src/marco/` devuelven `null`: RF-35 va en el bloque 1 (base) y sus pantallas y piezas se construyen en los bloques 2–8
  (`00-recepcion.md` §Bloques de la tanda). Ningún criterio prueba ese cuerpo provisorio, para que las pruebas del bloque 1
  sigan en verde cuando los bloques siguientes lo reemplacen.
- **S2** · Convención para las specs RF-36…RF-42 de esta tanda: cada pantalla se conecta llenando su módulo
  `capa_estructura_sass/src/rutas/<módulo>.tsx` (tabla de C5) y cada pieza su archivo de `src/marco/`, sin cambiar la ruta
  ni el nombre exportado; así los archivos de página de los nichos no se vuelven a tocar. Fuente: Spec RF-35 (los nichos
  re-exportan) y RF-34 (contenedores en el paquete).
- **S3** · La sesión de operador usa otra cookie (`operadorCookieName`, `capabase_core/src/plataforma/operadores.ts:65`) y la
  valida la API (`capabase_core/src/api/handler.ts:354`); diseño §13.2 marca `/plataforma/**` con sesión «operador», no «usuario».
- **S4** · `/bienvenida` va fuera del grupo `(app)` (sin el marco del nicho) porque RF-37 pide «asistente a pantalla
  completa»; `/configuracion/*` y `/avisos` van dentro de `(app)` para mostrarse con la navegación del nicho (RF-35
  «conservando su navegación»).
- **S5** · El genérico no tenía pruebas (sin `vitest` ni script `test`); se agregan con la versión del jurídico (`^5.1.2`).
  Las del jurídico siguen en `tests/`; las nuevas van co-ubicadas en la raíz de cada nicho (skill `spec-factory` §5).

## 7. Preguntas abiertas
- P1 · ¿El redirect sin sesión debería ir a `/entrar` en vez de a la portada `/`? · **Bloquea:** no · **Se resuelve con:**
  Spec RF-35 no cambia el destino; diseño §13.2 dice que la portada enlaza a `/entrar`. Se mantiene `/`.
- P2 · ¿La consola necesita una redirección en el middleware para `/plataforma/**` sin cookie de operador? · **Bloquea:** no ·
  **Se resuelve con:** spec de RF-41 de esta tanda (Spec RF-41 «entrar en dos pasos»); RF-35 solo la deja fuera del redirect de usuario.
- P3 · `/configuracion/privacidad` re-exporta un módulo del paquete; si RF-38 decide que «la actual, movida aquí» sigue
  siendo código del nicho, su spec cambia ese archivo de página del nicho · **Bloquea:** no · **Se resuelve con:** spec de RF-38 (Spec RF-38).

## 8. Fuera de la Spec
- Cambiar la portada de cada nicho para que enlace a `/entrar` y `/crear-cuenta` (diseño §13.2; la Spec RF-35 no lo pide;
  lo podría tomar la spec de RF-36).
- El `railway.json` que copia `scripts/nuevo-nicho.mjs` sigue con `--filter capausuario_nicho_generico`: defecto previo
  medido en el código, no lo pide RF-35.
- Retirar o redirigir la página actual `/configuracion` con pestañas (RF-38 la reemplaza).
