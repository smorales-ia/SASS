# Construcción · tarea 27 · bloque 2/9 (RF-36) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/suscripciones.ts | M | `diasPrueba()` pasa a `export` sin cambiar la regla (entero positivo o 14) |
| capabase_core/src/api/handler.ts | M | `GET plans` responde `{ items, diasPrueba: diasPrueba() }`; `items` igual. Ninguna otra ruta cambia |
| capabase_core/src/types.ts | M | `PackBranding.lineasAcceso?: string[]` y `correoSoporte?: string`. Llegan a `GET pack` por `packInfo()` sin tocar el motor |
| capabase_core/src/client.ts | M | `verifyEmail`, `resendVerification`, `forgotPassword`, `resetPassword`, `invitation`, `acceptInvitation` (token con `encodeURIComponent`) y `trialDays` (`diasPrueba` si es un entero > 0; si no, 0). Todos con el `request` que ya existía (credentials same-origin, ApiError) |
| capa_estructura_sass/src/comun/piezas.tsx | A | `BotonAccion`, `MensajeError` (`role="alert"`), `Campo`, `CampoPassword`, `RequisitoPassword`, `MINIMO_PASSWORD`, adaptados de v0 a las primitivas de `src/ui/` (alto `h-10` de v0 puesto por clase) |
| capa_estructura_sass/src/comun/use-accion.ts | A | `useAccion`, `correoValido`, `enfocarPrimerError` de v0, más `mensajeDeError` (lo usan `useAccion` y los contenedores, para no repetir el mensaje genérico) |
| capa_estructura_sass/src/comun/roles.ts | A | `etiquetaRol`, `descripcionRol` tipados con `Role` del SDK |
| capa_estructura_sass/src/acceso/acceso-marco.tsx | A | `AccesoMarco`, `Marca`, `Isotipo`; panel solo con líneas (máx. 3), pie solo con correo |
| capa_estructura_sass/src/acceso/partes.tsx | A | `EncabezadoTarjeta`, `EstadoMensaje`, `EnlaceTexto` (con `next/link`) |
| capa_estructura_sass/src/acceso/form-entrar.tsx | A | `FormEntrar` (sin `emailInicial`/`errorInicial` de v0: nadie los pasa) |
| capa_estructura_sass/src/acceso/form-crear-cuenta.tsx | A | `FormCrearCuenta`: cuatro campos, sin casilla ni `aceptaTerminos`; línea de prueba solo con `diasPrueba > 0` |
| capa_estructura_sass/src/acceso/estado-verificacion.tsx | A | `EstadoVerificacion` (verificando · listo · vencido con reenviar) |
| capa_estructura_sass/src/acceso/form-olvide.tsx | A | `FormOlvide` |
| capa_estructura_sass/src/acceso/form-restablecer.tsx | A | `FormRestablecer`; la prop `vencido` (en vez de `estadoInicial` de v0) deja que el contenedor pase al aviso al recibir 410 |
| capa_estructura_sass/src/acceso/tarjeta-invitacion.tsx | A | `TarjetaInvitacion`; con `estado="vencida"` la invitación es opcional (un 410 al leerla no trae datos) |
| capa_estructura_sass/src/acceso/destino.ts | A | reexporta `destinoTrasEntrar` de `src/comun/volver.ts` (bloque 1): una sola definición (FA-125, INT-1 · P2) |
| capa_estructura_sass/src/acceso/paginas.tsx | A | `ValoresAcceso` y los seis contenedores. `useUnaVez` (ref) evita gastar dos veces el enlace bajo StrictMode. 410 → aviso de vencido; otro error → `MensajeError` tal cual. `trialDays` que falla → sin línea y sin alerta |
| capa_estructura_sass/src/acceso/index.ts | A | exporta componentes, partes, contenedores, `ValoresAcceso` y `destinoTrasEntrar` |
| capa_estructura_sass/src/rutas/entrar.tsx | M | async: `volver` = `searchParams.volver` si es texto → `PaginaEntrar` |
| capa_estructura_sass/src/rutas/crear-cuenta.tsx | M | async → `PaginaCrearCuenta` (acepta `searchParams` y no lo usa) |
| capa_estructura_sass/src/rutas/acceso.tsx | M | async: un solo tramo `verificar`/`olvide`/`restablecer`/`invitacion` con `token` = `searchParams.t` o `""`; cualquier otro → `notFound()` |
| capausuario_nicho_generico/app/{entrar,crear-cuenta,acceso/[...ruta]}/page.tsx | M | pasan `productName`, `lineasAcceso`, `correoSoporte` de `pack.branding`, `hrefInicio="/dashboard"`, y `params`/`searchParams` |
| capausuario_nicho_juridico/app/{entrar,crear-cuenta,acceso/[...ruta]}/page.tsx | M | ídem con `hrefInicio="/inicio"` |

## Criterios → test que lo cubre
- C1, C2, C3, C4, C6 → `capabase_core/test/client-acceso.test.ts` (verde)
- C5, C7 → `capabase_core/test/planes-dias-prueba.test.ts` (verde); `planes.test.ts` verde. Suite completa del núcleo: 48 archivos, 688/688
- C8, C9, C14 (formulario), C15, C16, C25, C31 → `capa_estructura_sass/src/acceso/componentes.test.tsx` (verde)
- C10, C11 (pantalla), C12, C13, C14 (contenedor), C17–C24, C26–C30 → `capa_estructura_sass/src/acceso/paginas.test.tsx` (verde)
- C11 (función), C32, C33 → `capa_estructura_sass/src/acceso/rutas.test.tsx` (verde). Paquete completo: 7 archivos, 49/49
- C34 → los cinco `grep -L` de la spec: salida vacía
- C35 → el segundo grep: vacío. El primero imprime una línea, de un test bajo candado: ver «Tests que creo mal». En el código del bloque, vacío
- C36, C37 → los greps de la spec: salida vacía
- Además: `pnpm typecheck` (4 paquetes) código 0; `pnpm lint` código 0; pruebas de los nichos 10/10 y 14/14 (montaje de RF-35 sigue verde); `pnpm --filter capausuario_nicho_generico build` y `… juridico build` compilan (`/entrar` y `/acceso/[...ruta]` dinámicas, `/crear-cuenta` estática); `pnpm brain:check` 0 errores; `base-vigente.mjs revisar` → «SIN PLANTILLAS», código 0

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `destino.ts` reexporta `destinoTrasEntrar` de `src/comun/volver.ts` en vez de definir una segunda función (lo anota 02-pruebas.md y lo pide INT-1 · P2). La de `volver.ts` descarta además caracteres de control; los casos de C11 dan igual.
- `crear-cuenta` del nicho pasa `searchParams` como dice §3 («pasándole `params` y `searchParams`»). `/entrar` y `/crear-cuenta` no tienen segmentos, así que no se pasa `params`.
- Con un error que no es 410 al leer la invitación o al confirmar el correo, la pantalla muestra solo `MensajeError` dentro del marco (C22 y S4 no piden salida). Para leer la invitación, mientras carga se ve «Cargando la invitación…» (v0 no lo tiene; C28 pide que no se vea el botón).
- Los nombres de props que fijó el test (02-pruebas.md §Nombres) mandan sobre los de v0: `FormRestablecer` lleva `vencido` en vez de `estadoInicial`, y salen las props de demostración (`emailInicial`, `errorInicial`, `enviadoInicial`).

## Notas fuera de alcance (FA-128)
- La pregunta abierta RF-36 · P1 («1 días» en singular) sigue abierta: se usa el texto literal de la respuesta.
- `lineasAcceso` y `correoSoporte` no los llena ningún nicho (§3 NO): hoy el marco se dibuja sin panel ni pie.
- `capabase_core/docs/CONTRATO-UI.md` y `README.md` no mencionan `diasPrueba` ni los métodos nuevos (§8).

## Tests que creo mal (no los toqué: decide el aprobador)
- `capa_estructura_sass/src/acceso/paginas.test.tsx:160` (`await new Promise((r) => setTimeout(r, 0));`, caso «C14 · línea de días de prueba») hace que el primer comando de C35 no dé salida vacía: ese grep recorre `src/acceso` completo, también los tests. Propongo una de dos: (a) el probador cambia esa espera por `await act(async () => {})` de Testing Library, o un `waitFor` que espere el rechazo, sin `setTimeout`; o (b) el grep de C35 excluye los tests (`--exclude='*.test.*'`). El código del bloque no usa `setTimeout`.
