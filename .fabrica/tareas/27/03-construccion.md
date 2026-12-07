# Construcción · tarea 27 · bloque 6/9 · RF-40 Avisos y franjas · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/cuenta.ts | M | Franja `cuota` en `GET account` (`franjaCuota`): solo con límites y fuera de `suspendida`; desde `uso × 100 ≥ límite × 80` y bajo el límite, «Usaste {usados} de {limite}…hasta el 1 de {mes}.»; con `uso ≥ límite`, «Llegaste al límite de {limite}…el 1 de {mes} o al cambiar de plan.»; acción «Ver planes» → `/configuracion/plan`. Va tras `prueba`/`pago_pendiente` y antes de `correo_sin_verificar` y `soporte`. Números con `formatNumber` (punto de miles) y {mes} = mes siguiente al de `santiagoMonth`, con `formatMonthLong` sin el año. Reutiliza `util/chile.ts` sin cambiarlo (§3 NO). Las demás franjas no cambian. |
| capabase_core/src/types.ts | M | `"cuota"` en `Franja["tipo"]`. |
| capabase_core/src/client.ts | M | `notifications()`, `readNotification(id)` (con `encodeURIComponent`) y `readAllNotifications()`. `account()` y `resendVerification()` ya existían (bloques 4 y 2): se reutilizan, sin duplicar. |
| capabase_core/src/client-types.ts | M | Exporta `AvisoApp` (el tipo de `avisos/avisos.ts`, sin copiarlo). |
| capa_estructura_sass/src/avisos/aviso-de-api.ts | A | `Aviso` de pantalla, `avisoDeApi` (asunto → título, cuerpo → texto, creado → fecha, leído = `estado === "leido"`) y `conAvisoLeido` / `conTodoLeido`, que comparten los dos contenedores para actualizar la lista sin volver a pedirla. |
| capa_estructura_sass/src/avisos/use-abrir-aviso.ts | A | De v0, sin `useRouter` ni navegación (Respuesta RF-40 · P2): abrir un aviso sin leer lo marca leído; error por aviso con `mensajeDeError` de `src/comun/`. |
| capa_estructura_sass/src/avisos/campana-avisos.tsx | A | `CampanaAvisos` por props desde v0: insignia «9+», panel `Popover` con los 5 más recientes, «Marcar todo como leído» (`BotonAccion` con «Marcando…»), «Reintentar» (`BotonAccion` con «Reintentando…»), «Ver todos». Prop nueva `onAbrirPanel` para recargar al abrir. |
| capa_estructura_sass/src/avisos/pagina-avisos.tsx | A | `PaginaAvisos` por props desde v0: resumen, filtro `ToggleGroup` «Todos» / «Sin leer (n)», grupos por día, marcar leído y marcar todo. Carga, error y vacíos con `ListaCargando`, `ListaError` y `ListaVacia` de `src/comun/` (en vez del `EstadoMensaje` propio de v0). |
| capa_estructura_sass/src/avisos/franja-cuenta.tsx | A | `FranjaCuenta` por props desde v0: soporte fija arriba con `role="status"`, el resto en la sección «Estado de tu cuenta», «Importante: » oculto solo en `pago_pendiente` y `suspendida`, enlace solo si el servidor manda `accion`. La acción de la suspendida pasa de `text-destructive-foreground` a `text-background` (Respuesta RF-34 · P1). Botón «Reenviar» en la franja de correo sin verificar con «Reenviando…», resultado `role="status"` y error `role="alert"`. |
| capa_estructura_sass/src/marco/campana-avisos.tsx | M | Contenedor sin props: `useCarga(api.notifications)` al montar, `recargar` al abrir el panel; contador = `unread`. |
| capa_estructura_sass/src/marco/franja-cuenta.tsx | M | Contenedor sin props: `useCarga(api.account)`; sin franjas o con error no dibuja nada (S5). |
| capa_estructura_sass/src/rutas/avisos.tsx | M | Deja `notFound()`: `default` cliente que carga `api.notifications` y dibuja `PaginaAvisos`. Ruta y nombre exportado sin cambio. |
| capa_estructura_sass/src/lib/formato.ts | M | Suma `formatoHora`, `formatoFechaRelativa` (desde una semana usa `formatoFechaLarga`, que ya existía), `claveDia` y `etiquetaDia`, de v0. Lo existente no cambia. |
| capa_estructura_sass/src/comun/estados-lista.tsx | M | Solo suma: `titulo` opcional en `ListaError` («No pudimos cargar tus avisos», C16) y `children` opcional en `ListaVacia` (botón «Ver todos», C13). Sin esos props se dibuja igual que antes. |

No se tocaron (reutilizados tal cual): `src/comun/use-accion.ts` (su `setError(null)` ya sirve para limpiar el error) y `src/comun/piezas.tsx`.

## Criterios → test que lo cubre
- C1, C2, C3 → `capabase_core/test/cuenta-cuota.test.ts` (3/3 con `pnpm exec vitest run test/cuenta-cuota.test.ts`).
- C4 → `capabase_core/test/client-avisos.test.ts` (1/1).
- C5–C11 → `capa_estructura_sass/src/marco/campana-avisos.test.tsx` (7/7).
- C12–C16 → `capa_estructura_sass/src/rutas/avisos.test.tsx` (5/5).
- C17–C20 → `capa_estructura_sass/src/marco/franja-cuenta.test.tsx` (4/4).
- C21 → `capa_estructura_sass/src/avisos/estilo.test.ts` (1/1).
- C22 → el comando de la spec imprime una línea por nombre: `formatoHora`, `formatoFechaRelativa`, `claveDia` y `etiquetaDia` en `src/lib/formato.ts`; `BotonAccion` en `src/comun/piezas.tsx`; `useAccion` en `src/comun/use-accion.ts`.
- Suites completas: `pnpm --filter @capabase/core test` → 53 archivos, 701/701. `pnpm exec vitest run` en `capa_estructura_sass` → 22 archivos, 144/144 (corrido 4 veces: ver Desvíos). Nichos: genérico 11/11 y jurídico 15/15. `pnpm typecheck` (4 proyectos) → salida 0. `pnpm lint` → verde. `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/27/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Campana: error y vacío con el marcado de v0, no con `ListaError`/`ListaVacia`.** C11 exige que el `role="alert"` tenga exactamente el texto del error, y `ListaError` pone el rol en el contenedor, que incluye el texto del botón «Reintentar». Cambiar dónde va el rol en `ListaError` alteraría lo que ya usan los bloques 4 y 5. La campana usa `BotonAccion` de `src/comun/` para «Reintentar» y «Marcar todo como leído»; la página sí usa los tres estados de lista.
- **Una palabra del comentario tropezó con RF-34 · C18** (la lista de nombres de IA, sin distinguir mayúsculas, incluye una palabra que en español es una forma de «llamar»). Se cambió la redacción del comentario; ningún texto visible cambió.
- **Prueba intermitente de otro bloque:** en una de cuatro corridas de la suite de estructura fallaron RF-39 · C5 y C9 (`src/contenedores/configuracion-plan.test.tsx`, bloque 5). Sola pasa 25/25 y las otras tres corridas completas salen 144/144. Este bloque no toca ese archivo ni lo que importa. Queda como nota para el gate.

## Notas fuera de alcance (FA-128)
- La pregunta abierta §7 P1 (etiqueta de `pago_pendiente`) sigue igual: el texto del núcleo no se tocó.
- `capabase_core/docs/CONTRATO-UI.md` no documenta todavía `notifications`, `readNotification` ni `readAllNotifications` (§3 NO, §8).
- Una empresa con un plan de `trabajosMes: 0` mostraría «Llegaste al límite de 0 trabajos…» siempre; el catálogo actual no tiene un plan así y la spec no lo pide.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
