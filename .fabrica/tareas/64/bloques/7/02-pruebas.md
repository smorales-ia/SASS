# Pruebas · tarea 64 · bloque 7/7 · integración (INT-1) · vuelta 0

Estado: rojo. 8 casos fallan por el comportamiento que falta; 15 pasan ya (vigilan la unión de los bloques 1 a 6).

## Cn → test

Archivos: **N** = `capabase_core/test/integracion-acceso-venta.test.ts` · **U** = `capa_estructura_sass/src/integracion/cierre2.test.tsx` · **J** = `capausuario_nicho_juridico/cierre2-integracion.test.ts`.

| Cn | Archivo | Nombre del caso | Falla con (hoy) |
|---|---|---|---|
| INT-1 · C1 | N | C1 · Google con el factor activo pide el código | `expected '/operaciones/abc' to be '/entrar'` |
| INT-1 · C2 | N | C2 · Google con la empresa que exige el factor lo inscribe | `expected '/inicio' to be '/entrar?volver=%2Finicio'` |
| INT-1 · C3 | N | C3 · Google: primero términos, después el código | 2.ª vuelta: `expected '/operaciones/abc' to be '/entrar'` |
| INT-1 · C4 | N | C4 · contraseña: primero términos, después el código | pasa |
| INT-1 · C5 | N | C5 · las sesiones de Google y del código se cierran por inactividad | `la vuelta de Google pide el código: expected null to be 'codigo'` |
| INT-1 · C6 | N | C6 · crear cuenta con Google cuenta en los 5 por hora por IP | `expected 201 to be 429` |
| INT-1 · C7 | U | C7 · Seguridad por rol con segundo factor e inactividad | pasa |
| INT-1 · C8 | N | C8 · rol, empresa y consola en las rutas de la tanda | pasa |
| INT-1 · C9 | N | C9 · RUTAS final de la tanda | pasa |
| INT-1 · C10 | J | C10 · páginas públicas de la tanda y las que piden sesión | pasa |
| INT-1 · C11 | U | C11 · la portada lleva a crear cuenta, contacto y textos legales | pasa |
| INT-1 · C12 | U | C12 · contacto enlaza los textos legales | pasa |
| INT-1 · C13 | U | C13 · crear cuenta con casilla y Google | pasa |
| INT-1 · C14 | U | C14 · tras el cierre por inactividad se vuelve a la pantalla con términos y código | pasa |
| INT-1 · C15 | U | C15 · Entrar toma el paso que deja la vuelta de Google | `findByText("Código de tu app de autenticación")` no aparece: sigue el formulario de correo |
| INT-1 · C16 | J | C16 · el nicho pasa los enlaces legales y la unidad | pasa |
| INT-1 · C17 | N y J | C17 · el original del trabajo se sirve en línea con su CSP · C17 · la API también lleva la CSP de los nichos | pasan |
| INT-1 · C18 | N | C18 · los correos de la tanda van solo a quien corresponde | pasa |
| INT-1 · C19 | N | C19 · contratar un plan de la semilla nueva cobra el total con IVA | pasa |
| INT-1 · C20 | N | C20 · una ruta y una tarea nuevas avisan a Sentry sin datos | pasa |
| INT-1 · C24 | N | C24 · Google limpia una cuenta sin confirmar y respeta la exigencia | `expected '/inicio' to be '/entrar?volver=%2Finicio'` |
| INT-1 · C25 | N | C25 · desactivar el factor cambia lo que pide Google | última vuelta: `expected '/inicio' to be '/entrar'` |

## Corrida

```
pnpm --filter @capabase/core exec vitest run test/integracion-acceso-venta.test.ts      → 7 fallan · 7 pasan (14)
pnpm --filter @capabase/estructura exec vitest run src/integracion/cierre2.test.tsx     → 1 falla  · 5 pasan (6)
pnpm --filter capausuario_nicho_juridico exec vitest run cierre2-integracion.test.ts    → 0 fallan · 3 pasan (3)
pnpm typecheck                                                                          → Done en los 4 paquetes
```

Las aserciones que vienen después del primer fallo en C1, C2, C3, C5, C6, C15, C24 y C25 no se han ejecutado contra una
implementación (el candado no dejó armar una copia de ensayo).

## Cn sin test (comandos, los mide el auditor)

- **C21:** los ocho comandos de suites, typecheck y build de la spec; es la corrida de todo el repo, no un caso de vitest.
- **C22:** los cuatro `vitest run` y los siete `grep -c -F` de la spec; miden casos de otros archivos.
- **C23:** `git diff origin/dev...HEAD --stat -- <seis archivos> ':(exclude).fabrica'` sin salida; mide el diff, no el código.

## Notas para el constructor

- **Lo que falta:** la vuelta de Google decide el paso del segundo factor (303 a `/entrar?volver=…#segundoFactor=…`),
  `POST auth/google/cuenta` cuenta con `pedidoPorIp("crear-cuenta", ip)` y `PaginaEntrar` lee el fragmento y lo borra
  con la URL intacta en ruta y consulta (C15 mira `window.location`).
- **C19 · diferencia con la spec:** dice que `GET account` responde `planId: "estudio"`; `Cuenta` no tiene ese campo (entrega
  `plan`). La prueba mide `plan.id`: la integración no agrega comportamiento (§1 de la spec).
- **C8:** `inactividadMinutos` sin guardar se lee como 480 (`?? 480`).

## Candado

- `capabase_core/test/integracion-acceso-venta.test.ts`
- `capa_estructura_sass/src/integracion/cierre2.test.tsx`
- `capausuario_nicho_juridico/cierre2-integracion.test.ts`
