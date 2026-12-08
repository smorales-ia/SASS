# Construcción · tarea 27 · bloque 2/9 (RF-36) · vuelta 2
Estado: LISTA

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capa_estructura_sass/src/comun/use-accion.ts | M | `useAccion(accion, opciones?)` con `OpcionesAccion.mantenerTrasExito`: sin el `finally`; `pendiente` se apaga siempre en la rama de error y, tras un éxito, solo si la opción no está. Sin la opción el comportamiento es el de la vuelta 1 |
| capa_estructura_sass/src/acceso/form-entrar.tsx | M | `useAccion(onEntrar, { mantenerTrasExito: true })`: tras `router.replace` el botón sigue «Entrando…» y deshabilitado |
| capa_estructura_sass/src/acceso/form-crear-cuenta.tsx | M | ídem con `onCrear` («Creando cuenta…») |
| capa_estructura_sass/src/acceso/tarjeta-invitacion.tsx | M | ídem con `onAceptar` («Aceptando…») |

`form-olvide.tsx`, `form-restablecer.tsx` y `estado-verificacion.tsx` no cambian: cambian de estado en la misma pantalla.
Los archivos de la vuelta 1 (núcleo, resto de `src/acceso`, `src/rutas`, páginas de los nichos) siguen como quedaron (ver commit 8e5cd41).

## Criterios → test que lo cubre
- C1, C2, C3, C4, C6 → `capabase_core/test/client-acceso.test.ts`; C5, C7 → `capabase_core/test/planes-dias-prueba.test.ts` (el núcleo no cambió en esta vuelta)
- C8, C9, C14 (formulario), C15, C16, C25, C31 → `capa_estructura_sass/src/acceso/componentes.test.tsx` (verde)
- C10, C11 (pantalla), C12, C13, C14 (contenedor), C17–C30 y el caso nuevo «C31 · el botón sigue en vuelo tras un éxito que navega» → `capa_estructura_sass/src/acceso/paginas.test.tsx` (verde)
- C11 (función), C32, C33 → `capa_estructura_sass/src/acceso/rutas.test.tsx` (verde)
- Paquete completo: `pnpm --filter @capabase/estructura exec vitest run` → 7 archivos, 50/50
- C35 → los dos patrones, corridos con Grep sobre `src/acceso` y `src/comun`: sin coincidencias (también los tests)
- C36, C37 → los greps de la spec: salida vacía (código 1)
- C34 → sin cambios desde la vuelta 1 (las páginas de los nichos no se tocaron)
- Además: `pnpm typecheck` (4 paquetes) sin errores; `pnpm lint` sin errores; `base-vigente.mjs revisar` → «SIN PLANTILLAS», código 0

## Pendientes del aprobador
- **[probador-rojo] C35 · `setTimeout` en `paginas.test.tsx:160`**: lo atendió el probador-rojo en el commit 65e6c95 (`await act(async () => {})`). Verificado: el primer patrón de C35 no encuentra nada en `src/acceso` ni `src/comun`, y «C14 · línea de días de prueba» sigue en verde.
- **[rev-ux] `use-accion.ts:26` · el botón se rehabilita tras un éxito que navega**: atendido con la opción `mantenerTrasExito`, tal como la sugería el pendiente, en los tres formularios que navegan. Lo cubre el caso nuevo de C31 en `paginas.test.tsx` (rojo antes, verde ahora); C12, C18, C21, C29, C30 y C31 de `componentes.test.tsx` siguen en verde (un error vuelve a habilitar el botón y muestra el mensaje).

## Desvíos
- Ninguno.

## Notas fuera de alcance (FA-128)
- Las de la vuelta 1 siguen en pie: RF-36 · P1 («1 días») abierta; ningún nicho llena `lineasAcceso` ni `correoSoporte`; `CONTRATO-UI.md` y `README.md` del núcleo no mencionan `diasPrueba` ni los métodos nuevos.
- Si `router.replace` no llegara a cambiar la pantalla (navegación cancelada), el botón quedaría en vuelo hasta recargar. Es el comportamiento que pide el pendiente; lo dejo anotado.

## Tests que creo mal
- Ninguno.
