# Construcción · tarea 27 · bloque 8/9 (RF-42 · precios) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/client.ts | — | Sin cambios: `api.plans()` (línea 251, bloque 5), `api.trialDays()` (línea 141) y `api.pack()` ya existen con el endpoint de la spec (FA-125, §3 SÍ «se reutiliza sin cambios») |
| capa_estructura_sass/src/lib/formato.ts | — | Sin cambios: `formatoCLP` y `formatoNumero` ya existen (bloques 5 y 7) |
| capa_estructura_sass/src/publico/cabecera-publica.tsx | A | `CabeceraPublica` desde v0. La marca es enlace solo con `hrefInicio` y nombre: mientras carga queda vacía y sin enlace (S3), para no dejar un enlace sin nombre accesible |
| capa_estructura_sass/src/publico/tarjeta-plan.tsx | A | `TarjetaPlan` y `TarjetaPlanSkeleton` desde v0; precio con `formatoCLP` sobre el texto y límites con `formatoNumero` de `../lib/formato` (RN-05, INT-1 · P3); singular «miembro»; botones de 40 px de alto |
| capa_estructura_sass/src/publico/preguntas-frecuentes.tsx | A | `PreguntasFrecuentes` con los cuatro textos del prompt §8 y el `Accordion` de `src/ui/` |
| capa_estructura_sass/src/publico/pie-publico.tsx | A | `PiePublico` solo con el nombre del producto: sin enlaces de términos ni privacidad ni su `nav` (Respuesta RF-42 · P3) |
| capa_estructura_sass/src/publico/pagina-precios.tsx | A | `PaginaPrecios` con las props de §3: filtro `visible` y orden por `orden`, línea de días de prueba solo con `n > 0` y «día» con 1, carga (`role="status"` + esqueletos, `aria-busy` en la sección), error con «Reintentar» (`ListaError` de `src/comun/estados-lista.tsx`, que usa `BotonAccion` + `useAccion`) y vacío con «Contactar» |
| capa_estructura_sass/src/publico/cargar-precios.ts | A | `cargarPrecios(sdk)` (pack, plans y trialDays en paralelo; trialDays que falla → 0) y `destinoContacto(correo)` (`mailto:` o `/crear-cuenta`) |
| capa_estructura_sass/src/publico/precios-conectada.tsx | A | `PaginaPreciosConectada` (`"use client"`): `useCarga` de `src/comun/estados-lista.tsx` con `cargarPrecios(api)`; «Reintentar» = `recargar` (vuelve a llamar a `cargarPrecios(api)` sin pasar por «cargando») |
| capa_estructura_sass/src/publico/index.ts | A | exportaciones del grupo |
| capa_estructura_sass/src/rutas/precios.tsx | M | deja `notFound()` y dibuja `PaginaPreciosConectada`; sin props del nicho |

Código nuevo: 386 líneas (sin tests), bajo el límite de 400 de `frenos.limite_lineas_riesgo`.

## Criterios → test que lo cubre
Comandos: `pnpm --filter @capabase/core exec vitest run test/client-precios.test.ts` → 1/1 · `pnpm exec vitest run src/publico src/rutas/precios.test.tsx` (en `capa_estructura_sass`) → 17/18 (falla C19, ver «Tests que creo mal»).
- C1 → `capabase_core/test/client-precios.test.ts` › «C1 · lectura pública de planes» (verde; sin cambios en `client.ts`)
- C2, C3, C4 → `src/publico/precios.test.tsx` › «C2 · cargar precios», «C3 · errores de la carga», «C4 · destino de Contactar» (verdes)
- C5–C15 → `src/publico/precios.test.tsx` › C5 … C15 (verdes). C15 además: `grep -nE "Number\(|parseFloat|parseInt" capa_estructura_sass/src/publico/tarjeta-plan.tsx` → sin salida, código 1
- C16, C17, C18 → `src/publico/precios-conectada.test.tsx` (verdes)
- C19 → `src/rutas/precios.test.tsx` › «C19 · la ruta /precios dibuja la página»: **rojo por el test**. Las aserciones de pantalla (textos y enlaces, líneas 31-36) pasan; falla en la línea 38 al leer el archivo. Lo que mide esa parte, medido a mano: `grep -c notFound capa_estructura_sass/src/rutas/precios.tsx` → 0, y la primera línea no vacía de `precios-conectada.tsx` es `"use client";`
- C20 → (a) sin salida, código 1 · (b) `9:import { ListaError } from "../comun/estados-lista";` · (c) `7:import { formatoCLP, formatoNumero } from "../lib/formato";`
- C21 → el primer `grep` sin salida (código 1). El segundo imprime 2 líneas, las dos del test del candado `src/publico/precios.test.tsx` (165 y 179, «enlaces legales» y `/legal/i`); sobre el código del bloque no imprime nada (ver «Tests que creo mal»)
- C22 → los dos `grep` sin salida, código 1
- C23 → `pnpm --filter @capabase/estructura typecheck` 0 · `pnpm --filter @capabase/estructura test` 32/33 archivos, 193/194 (solo C19) · `pnpm --filter @capabase/core test` 56 archivos, 709/709 · `pnpm typecheck` (raíz) 0. RF-34 C18–C21 (`src/paquete.test.ts`) verdes
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/27/01-spec.md` → «SIN PLANTILLAS», salida 0

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **«Reintentar» por `ListaError`:** §3 SÍ pide «Reintentar» con `BotonAccion` y `useAccion` de `src/comun/`. `src/comun/estados-lista.tsx` ya tiene `ListaError` (título opcional, error tal como viene, `BotonAccion` + `useAccion` con «Reintentando…» y el error nuevo del reintento), que hace justo eso: lo reutilicé (FA-125) en vez de escribir una tercera copia del mismo bloque. Cumple C12, C13 y C18, y C20 (b) imprime la línea del import de `../comun/`. Su aspecto es el de las listas del paquete (centrado, borde punteado), no el del v0 (alineado a la izquierda).
- **Contenedor con `useCarga`:** la carga y el reintento usan `useCarga` de `src/comun/estados-lista.tsx` (una carga por montaje aun bajo StrictMode; `recargar` no pasa por «cargando», lo que mantiene el botón en vuelo de C18).
- **Marca sin enlace mientras no hay nombre** (S3 dice «marca vacía»): sin `productName` se dibuja vacía y sin enlace; con nombre, enlace a `/`.

## Tests que creo mal (no los toqué: decide el aprobador)
- **`capa_estructura_sass/src/rutas/precios.test.tsx:38` y `:40` (C19).** `readFileSync(new URL("./precios.tsx", import.meta.url), "utf8")` lanza `TypeError: The URL must be of scheme file` bajo `// @vitest-environment jsdom`: el `URL` global de jsdom resuelve la ruta relativa a un `http:` aunque `import.meta.url` sea `file:///…/src/rutas/precios.test.tsx` (medido con una prueba temporal ya borrada: `import.meta.url` = `file:///…`, `new URL("./precios.tsx", import.meta.url).protocol` = `http:`). En la etapa 2 no salió porque la prueba caía antes, en `notFound()`. El código no puede arreglarlo sin parchar un global. **Propuesta:** leer con `path.resolve(__dirname, "./precios.tsx")` y `path.resolve(__dirname, "../publico/precios-conectada.tsx")`, igual que `src/plataforma/codigo-qr.test.tsx:14` (o `import { URL } from "node:url"`). Con eso, las dos aserciones de archivo se cumplen (medido arriba con `grep`).
- **C21, segundo comando (spec §5, no un test vitest).** No lleva `--exclude='*.test.tsx'` como el primero, así que encuentra «legal» en el propio test del candado `src/publico/precios.test.tsx:165` (nombre del caso «C8 · cabecera y pie sin enlaces legales») y `:179` (`/legal/i`). **Propuesta:** el auditor lo corre con `--exclude='*.test.tsx'` (el `paquete.test.ts` › C19 de RF-34 ya excluye los tests y sale verde), o el probador-rojo renombra el caso («sin enlaces de términos ni privacidad») y la expresión.

## Notas (fuera de alcance, FA-128)
- Ninguna pieza de los bloques 1, 2, 5 y 7 faltaba: `api.plans`, `api.trialDays`, `branding.correoSoporte`, `BotonAccion`, `useAccion`, `useCarga`, `ListaError`, `formatoCLP`, `formatoNumero`, `Accordion`, `Button` (`asChild`, `outline`, `ghost`, `sm`) y `Skeleton`, y los dos `app/precios/page.tsx` del nicho ya montan `@capabase/estructura/rutas/precios`.
- `src/publico/index.ts` no se exporta desde `src/index.ts` ni hay `exports` `./publico` en el `package.json` (§3 NO): el grupo solo se usa por la ruta.
