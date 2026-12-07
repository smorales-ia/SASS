# Construcción · tarea 27 · bloque 7/9 (RF-41 · consola del operador) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/api/rutas.ts | M | `opr("GET", "plataforma/me", true)` (RF-41 · C1, Respuesta P1) |
| capabase_core/src/api/handler.ts | M | acción `GET plataforma/me` → `{ nombre, email }` del `op` de la sesión; la lista de IP y la sesión las pone el enrutador como en las demás rutas `plataforma/` |
| capabase_core/src/client.ts | M | `api.plataforma` con los 23 métodos de C2–C5 (ids con `encodeURIComponent`, filtros vacíos fuera del query, listas → `items`, factura con `FormData`); tipos `AccionEmpresaPlataforma`, `FiltroEmpresas`, `FiltroCobros` |
| capabase_core/src/client-types.ts | M | `OperadorActual`, `InvitacionOperador` (`enlace?`), `DatosAltaOperador`, `EnvioAvisoPlataforma`; re-exporta como tipo `OperadorPlataforma`, `CobroConsola`, `FilaBitacoraPlataforma` |
| capa_estructura_sass/package.json | M | `"qrcode.react": "4.2.0"` (ISC, sin dependencias, versión exacta; C20) |
| pnpm-lock.yaml | M | regenerado por `pnpm install` (+12 líneas, solo la dependencia de QR) |
| capa_estructura_sass/src/rutas/plataforma.tsx | M | `async`: resuelve `params.ruta` con `resolverPantalla`, `notFound()` si es `null`, y monta `ContenedorPlataforma` con `hrefInicio` dentro de `Suspense` (el alta usa `useSearchParams`) |
| capa_estructura_sass/src/lib/formato.ts | M | suma `formatoFechaHora` y `formatoPeriodo` (faltaban); lo existente no cambia |
| capa_estructura_sass/src/plataforma/secciones.ts | A | `resolverPantalla`, `hrefPlataforma`, `seccionDe`, `SECCIONES`, `accionesDisponibles`, `filtrarBitacora`, `idDePlan` |
| capa_estructura_sass/src/plataforma/controlador.ts | A | `crearControlador(api, { hrefInicio })`: llamadas al SDK, limpieza de espacios, cuerpos de cada ruta, avisos de éxito y destinos; 401 con sesión → `/plataforma/entrar`; en entrar y alta el 401 es error del formulario |
| capa_estructura_sass/src/plataforma/contenedor.tsx | A | `ContenedorPlataforma`: entrar (challenge en un `useRef`), alta (`t` con `useSearchParams`, sin `t` el texto del 410 sin llamar al SDK), consola (lee `me` antes que nada) y una sección por pantalla con `useCarga`; monta su `Toaster` |
| capa_estructura_sass/src/plataforma/comunes.tsx | A | `EncabezadoSeccion`, `CampoMotivo` (etiqueta exacta «Motivo»), `CampoConEtiqueta`, `Paginacion`, `MarcaPlataforma`, `copiarTexto`, `BotonCopiar` (sin temporizador) |
| capa_estructura_sass/src/plataforma/insignias.tsx | A | etiquetas y tonos de estado de cuenta, cobro y envío; canal; motivo de suspensión |
| capa_estructura_sass/src/plataforma/tabla-responsiva.tsx | A | una sola `<table>` que en móvil se dibuja como tarjetas (cada celda muestra su encabezado con `data-encabezado`); no duplica enlaces ni botones como el v0 |
| capa_estructura_sass/src/plataforma/codigo-qr.tsx | A | `CodigoQr` (`QRCodeSVG`, sin red) y `LIBRERIA_QR = "qrcode.react"` |
| capa_estructura_sass/src/plataforma/consola-plataforma.tsx | A | marco: «Ir al contenido», 7 secciones con `aria-current`, operador (nombre y correo), «Salir» con gerundio, menú móvil en `Sheet` |
| capa_estructura_sass/src/plataforma/entrar-operador.tsx | A | `MarcoAcceso` y `EntrarOperador` (paso 2 con `Campo` numérico, sin `input-otp`) |
| capa_estructura_sass/src/plataforma/alta-operador.tsx | A | `AltaOperador`: 8 caracteres, QR + clave en grupos de 4 con «Copiar», códigos de respaldo con copiar, .txt y enlace a entrar |
| capa_estructura_sass/src/plataforma/resumen-plataforma.tsx | A | `ResumenPlataforma` sin las dos listas que el núcleo no entrega |
| capa_estructura_sass/src/plataforma/lista-empresas.tsx | A | `ListaEmpresas`: búsqueda al pulsar Enter y filtros que se piden al servidor (`onFiltrar`), 10 por página, vacío y sin resultados |
| capa_estructura_sass/src/plataforma/detalle-empresa.tsx | A | `DetalleEmpresa` sobre el `DetalleEmpresa` del SDK: menú según el estado, 5 pestañas, 7 diálogos con motivo |
| capa_estructura_sass/src/plataforma/dialogo-accion.tsx | A | `DialogoAccion` con `useAccion`, `BotonAccion` y `MensajeError` de `src/comun/` |
| capa_estructura_sass/src/plataforma/lista-planes.tsx | A | `ListaPlanes` (crear, editar, ocultar; sin borrar) |
| capa_estructura_sass/src/plataforma/lista-cobros.tsx | A | `ListaCobros`: filtros al servidor, factura en todo cobro pagado sin factura, anular solo los manuales |
| capa_estructura_sass/src/plataforma/lista-envios-avisos.tsx | A | `ListaEnviosAvisos` con filtro al servidor y «Reintentar» en los fallidos |
| capa_estructura_sass/src/plataforma/bitacora-plataforma.tsx | A | `BitacoraPlataforma` agrupada por `claveDia` con `filtrarBitacora` |
| capa_estructura_sass/src/plataforma/lista-operadores.tsx | A | `ListaOperadores` con «(tú)» por correo (S9), invitar y el enlace con «Copiar enlace» cuando llega |
| capa_estructura_sass/src/plataforma/index.ts | A | exportaciones del grupo |

`src/comun/use-accion.ts`, `piezas.tsx` y `estados-lista.tsx` no cambiaron: alcanzó con lo que ya traían (`useAccion`, `mensajeDeError`, `correoValido`, `BotonAccion`, `MensajeError`, `Campo`, `CampoPassword`, `MINIMO_PASSWORD`, `ListaCargando`, `ListaError`, `ListaVacia`, `useCarga`; también `etiquetaRol` de `roles.ts` y `Alerta`).

## Criterios → test que lo cubre
Comandos: `pnpm --filter @capabase/core exec vitest run test/plataforma-me.test.ts test/client-plataforma.test.ts` y, en `capa_estructura_sass`, `pnpm exec vitest run src/plataforma src/rutas/plataforma.test.tsx`.
- C1 → `capabase_core/test/plataforma-me.test.ts` › «C1 · quién es el operador de la sesión» (verde)
- C2–C6 → `capabase_core/test/client-plataforma.test.ts` › C2 (dos casos), C3, C4, C5, C6 (verdes)
- C7 → `capa_estructura_sass/src/rutas/plataforma.test.tsx` › «C7 …» (**rojo por la prueba**, ver «Tests que creo mal»; con sus mismas aserciones en una copia temporal con el `beforeEach` entre llaves pasó, y la copia se borró)
- C8, C9, C11 → `src/plataforma/secciones.test.ts` (verdes)
- C10 → `src/plataforma/secciones.test.ts` › «C10 …» (**rojo por la prueba** en la última parte, ver abajo; las aserciones de `filtrarBitacora` pasan)
- C12–C18 → `src/plataforma/controlador.test.ts` (7 verdes)
- C19, C20 → `src/plataforma/codigo-qr.test.tsx` (verdes)
- C21–C24 → `src/plataforma/acceso-operador.test.tsx` (verdes)
- C25–C27 → `src/plataforma/consola.test.tsx` (verdes)
- C28–C33 → `src/plataforma/empresas.test.tsx` (verdes)
- C34–C38 → `src/plataforma/catalogo.test.tsx` (verdes)
- C39 → los dos `grep` no imprimen nada (salida 1) y `ls -d capa_estructura_sass/src/componentes/comun` responde «No such file or directory»
- C40 → `pnpm --filter @capabase/core typecheck` 0 · `pnpm --filter @capabase/estructura typecheck` 0 · `pnpm --filter capausuario_nicho_generico build` 0 · `pnpm --filter capausuario_nicho_juridico build` 0 (`/plataforma/[[...ruta]]` dinámica) · `pnpm lint` 0 · `pnpm --filter @capabase/estructura test`: 174/176 (fallan solo C7 y C10, por la prueba) · `pnpm --filter @capabase/core test`: 707/708 (falla `test/integracion-consola.test.ts` › C12, ver «Desvíos»)
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/27/01-spec.md` → «SIN PLANTILLAS», salida 0

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Prueba de otro bloque que cuenta las rutas (fuera de §4, no la toqué, FA-128):** `capabase_core/test/integracion-consola.test.ts:146` (de #22) afirma `expect(plat).toHaveLength(28)` y, más abajo, `conSesion` con largo 22. La ruta nueva que exige C1 las deja en 29 y 23, así que `pnpm --filter @capabase/core test` sale 1 y C40 no se cumple. Corregirla es cambiar `28` → `29` y `22` → `23` (la ruta nueva pasa además el recorrido de esa prueba: con la cookie de una empresa responde 401). La spec no la lista en §4, y tocarla rompería CE1. Decide el aprobador o el director: sumar la fila a §4 y cambiar los dos números, o dejarlo como pendiente del PR.
- **Tabla responsiva con un solo marcado** en vez de la tabla y las tarjetas duplicadas del v0. Causa: con las dos copias, C28 («un enlace "Empresa Prueba"», «10 enlaces distintos»), C34 (botón «Editar Básico» único) y C36 («un solo botón Reintentar») no pueden pasar en jsdom, y un lector de pantalla oiría cada fila dos veces. En móvil la fila se ve como tarjeta y cada celda muestra su encabezado.
- **«Entrar como soporte»:** el botón del diálogo dice «Entrar» (C33 lo busca con ese nombre exacto) y el título, «Entrar como soporte».
- **Etiqueta «Motivo»** sin el «(obligatorio)» del v0: C31 busca la etiqueta exacta «Motivo»; lo obligatorio va en la ayuda y en `aria-required`.
- **Período de Cobros** con un campo de mes (`type="month"`) en vez del selector del v0, que armaba los períodos desde la lista ya leída: con el filtro en el servidor (S6) esa lista se encoge al filtrar.
- **«Copiado»** queda hasta que cambia el texto: el v0 lo devolvía a «Copiar» con un temporizador, y C39 prohíbe `setTimeout`.
- Sin el aviso de 5 MB del PDF de la factura: el tope lo decide el núcleo (S5).

## Tests que creo mal (no los toqué: decide el aprobador)
- **`capa_estructura_sass/src/rutas/plataforma.test.tsx` › C7.** `beforeEach(() => notFound.mockClear())` devuelve el mock (`mockClear()` devuelve el propio `vi.fn`), y vitest toma la función que devuelve un `beforeEach` como limpieza tras la prueba: la llama, el mock lanza `NEXT_NOT_FOUND` y la prueba falla siempre, haga lo que haga el módulo. Comprobado con una copia temporal: con la flecha del `beforeEach` sin llaves falla igual; con llaves pasan todas las aserciones de C7 sobre este código. Propuesta: `beforeEach(() => { notFound.mockClear(); });`.
- **`capa_estructura_sass/src/plataforma/secciones.test.ts` › C10, línea 82:** `expect(claveDia("2026-12-02T03:00:00.000Z")).toBe("2026-12-01")`. En diciembre Chile continental está en horario de verano (UTC−3), así que las 03:00 UTC del 2 de diciembre son las 00:00 del **2** de diciembre en America/Santiago. `Intl` lo confirma (`2026-12-02, 12 a.m.`). La spec C10 arrastra el mismo supuesto de UTC−4. `claveDia` viene de un bloque anterior y es correcta: no la cambié. Propuesta: esperar `"2026-12-02"` para la segunda fila, o usar en la fila una hora que caiga en otro día con UTC−3 (por ejemplo `2026-12-02T02:00:00.000Z` → `2026-12-01`).
