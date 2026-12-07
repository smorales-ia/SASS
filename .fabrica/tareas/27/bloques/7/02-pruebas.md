# Pruebas en rojo · tarea 27 · bloque 7/9 · RF-41 (consola del operador)

## Cn → test → falla con
| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/plataforma-me.test.ts` | C1 · quién es el operador de la sesión | `expected 404 to be 200` (la ruta `GET plataforma/me` no existe) |
| C2 | `capabase_core/test/client-plataforma.test.ts` | C2 · lecturas de la consola · C2 · las listas resuelven con el arreglo items | `Cannot read properties of undefined (reading 'me')` (`api.plataforma` no existe) |
| C3 | `capabase_core/test/client-plataforma.test.ts` | C3 · alta y entrada del operador | `Cannot read properties of undefined (reading 'setupInfo')` |
| C4 | `capabase_core/test/client-plataforma.test.ts` | C4 · acciones sobre una empresa | `Cannot read properties of undefined (reading 'orgAction')` |
| C5 | `capabase_core/test/client-plataforma.test.ts` | C5 · planes, cobros, avisos y operadores | `Cannot read properties of undefined (reading 'createPlan')` |
| C6 | `capabase_core/test/client-plataforma.test.ts` | C6 · errores tal como llegan e ids codificados | `Cannot read properties of undefined (reading 'me')` |
| C7 | `capa_estructura_sass/src/rutas/plataforma.test.tsx` | C7 · el módulo de ruta resuelve o responde no encontrado | `Cannot find module '/src/plataforma/contenedor'` (módulo que crea la spec) |
| C8–C11 | `capa_estructura_sass/src/plataforma/secciones.test.ts` | C8 · pantallas y enlaces · C9 · acciones según el estado · C10 · búsqueda y días de la bitácora · C11 · id de un plan nuevo | `Cannot find module './secciones'` (módulo que crea la spec) |
| C12–C18 | `capa_estructura_sass/src/plataforma/controlador.test.ts` | C12 · entrar en dos pasos · C13 · alta del operador · C14 · operador de la sesión y sin sesión vuelve a entrar · C15 · acciones sobre una empresa con motivo · C16 · entrar como soporte… y salir · C17 · crear y editar un plan · C18 · cobros, avisos y operadores | `Cannot find module './controlador'` |
| C19, C20 | `capa_estructura_sass/src/plataforma/codigo-qr.test.tsx` | C19 · el QR se dibuja sin red · C20 · una dependencia de QR MIT o ISC, sin dependencias y con versión exacta | `Failed to resolve import "./codigo-qr"` |
| C21–C24 | `capa_estructura_sass/src/plataforma/acceso-operador.test.tsx` | C21 · entrar, paso 1 · C22 · entrar, paso 2 con app o respaldo · C23 · alta, formulario · C24 · alta, códigos de respaldo y enlace vencido | `Failed to resolve import "./alta-operador"` |
| C25–C27 | `capa_estructura_sass/src/plataforma/consola.test.tsx` | C25 · marco con el operador de la sesión · C26 · sin sesión de operador va a entrar · C27 · resumen con montos como texto | `Failed to resolve import "./contenedor"` |
| C28–C33 | `capa_estructura_sass/src/plataforma/empresas.test.tsx` | C28 · lista de empresas con búsqueda en el servidor · C29 · detalle de empresa, resumen · C30 · detalle de empresa vacío y con registros, pestañas · C31 · diálogo de acción con motivo obligatorio · C32 · formularios de las acciones · C33 · entrar como soporte lleva al inicio del nicho | `Failed to resolve import "./contenedor"` |
| C34–C38 | `capa_estructura_sass/src/plataforma/catalogo.test.tsx` | C34 · planes · C35 · cobros · C36 · avisos y bitácora · C37 · operadores con «(tú)» y enlace de invitación · C38 · listas vacías y con error | `Failed to resolve import "./bitacora-plataforma"` |

Los 8 archivos de `capa_estructura_sass` fallan hoy por importar módulos que la spec manda crear (§4); solo los dos del
núcleo llegan a una aserción (C1 con 404, C2–C6 con `api.plataforma` indefinido), que es el comportamiento que falta.
Con los módulos creados, las aserciones de pantalla no se pudieron medir en rojo: las revisará el constructor al ponerlas en verde.

## Comando y resumen
- `pnpm --filter @capabase/core exec vitest run test/plataforma-me.test.ts test/client-plataforma.test.ts` → 2 archivos fallidos, 7 casos fallidos, 0 pasados.
- `pnpm exec vitest run src/plataforma src/rutas/plataforma.test.tsx` (en `capa_estructura_sass`) → 8 archivos fallidos (sin casos: import de módulos por crear), 0 pasados.
- `pnpm exec tsc --noEmit` en ambos paquetes: de mis archivos solo quedan errores por lo que la spec crea (`Cannot find module` de `./contenedor`, `./secciones`, etc.; `api.plataforma` inexistente), que desaparecen al construir. Sin otros errores de tipos.

## Supuestos de nombres (la spec no los fija; el constructor puede ajustarlos con el diseño, no con los tests)
- `crearControlador(api, { hrefInicio })` recibe el `api` completo (`api.pack` y `api.plataforma.*`); `datos` de `completarAlta` lleva los 8 códigos (suelto o en un objeto; el test busca cada código en el JSON).
- `hrefPlataforma(pantalla)` recibe el objeto de `resolverPantalla`; `accionesDisponibles(estado)` devuelve objetos con `etiqueta` y `deshabilitada`.
- Props como en el v0: `ListaEmpresas` (`empresas`, `planes`, `hrefEmpresa`), `DetalleEmpresa` (`datos` = detalle del SDK, `planes`, `hrefVolver`, `onSuspender`, `onReactivar`, `onCambiarPlan`, `onExtenderPrueba`, `onRegistrarPago`, `onSincronizar`, `onEntrarSoporte`), `ListaPlanes` (`planes`, `onGuardar`), `ListaCobros` (`cobros`, `hrefEmpresa`, `onRegistrarFactura`, `onAnular`), `ListaEnviosAvisos` (`envios`, `onReintentarEnvio`), `BitacoraPlataforma` (`entradas`), `ListaOperadores` (`operadores`); todas con `error` y `onReintentar`. `ContenedorPlataforma` recibe `pantalla` y `hrefInicio`; se importa de `./contenedor`.
- Las filas de las listas se buscan dentro del `<table>` de escritorio (el v0 dibuja además tarjetas móviles con los mismos botones). Los textos se comparan con `document.body.textContent`; no hay `jest-dom` en el paquete.
- Menús y diálogos de Radix: el test define `hasPointerCapture`, `scrollIntoView` y `ResizeObserver` y usa `pointerEventsCheck: 0`.

## Cn sin test de vitest
- **C39** (reglas del paquete): se mide con los tres comandos de la spec (`grep -rnE "localStorage|…" … ; grep -rnE "(^|[^-])w-\[[0-9]{3,}px\]…" … ; ls -d capa_estructura_sass/src/componentes/comun`); no es testeable con vitest y la spec ya trae el comando.
- **C40** (comandos): se mide con los seis comandos `pnpm --filter … test|typecheck|build` de la spec.

## Candado
Archivos de test creados (el constructor no puede editarlos):
- `capabase_core/test/plataforma-me.test.ts`
- `capabase_core/test/client-plataforma.test.ts`
- `capa_estructura_sass/src/rutas/plataforma.test.tsx`
- `capa_estructura_sass/src/plataforma/secciones.test.ts`
- `capa_estructura_sass/src/plataforma/controlador.test.ts`
- `capa_estructura_sass/src/plataforma/codigo-qr.test.tsx`
- `capa_estructura_sass/src/plataforma/acceso-operador.test.tsx`
- `capa_estructura_sass/src/plataforma/consola.test.tsx`
- `capa_estructura_sass/src/plataforma/empresas.test.tsx`
- `capa_estructura_sass/src/plataforma/catalogo.test.tsx`
