# Pruebas en rojo · tarea 64 · bloque 2/7 «límites por IP e inactividad» (RF-47, RF-52)

Vuelta 0. Ninguna spec pide `*.check.mjs`; todo son pruebas de la app.

## Cn → test

### RF-47 · `capabase_core/test/intentos-ip.test.ts` (nuevo)
| Cn | Caso | Falla con |
|---|---|---|
| C1 | C1 · 30 fallos con correos distintos bloquean la IP | `expected 200 to be 429` |
| C2 | C2 · otra IP sigue entrando | `expected 200 to be 429` (gemelo: la IP bloqueada) |
| C3 | C3 · 29 fallos no bloquean | `expected 200 to be 429` (gemelo: el fallo 30 sí bloquea) |
| C4 | C4 · el bloqueo por IP dura 15 minutos | `expected 200 to be 429` |
| C5 | C5 · solo cuentan los fallos de la ventana | `expected 200 to be 429` (gemelo: la ventana nueva también bloquea) |
| C6 | C6 · entrar bien no borra el conteo por IP | `expected 200 to be 429` |
| C7 | C7 · crear cuenta admite 5 por hora por IP | `expected 201 to be 429` |
| C8 | C8 · la hora de crear cuenta se renueva | `expected 201 to be 429` (gemelo antes de cumplir la hora) |
| C9 | C9 · recuperar admite 10 por hora por IP | `expected 200 to be 429` |
| C10 | C10 · la hora de recuperar se renueva | `expected 200 to be 429` (gemelo antes de cumplir la hora) |
| C11 | C11 · intentos guarda la IP solo como huella | `expected 2 to be greater than 2` (solo los dos registros de RF-05) |
| C12 | C12 · la limpieza respeta la hora de crear cuenta | `expected 201 to be 429` |
| C13 | C13 · el conteo por IP se comparte entre servidores | `expected 200 to be 429` |
| C16 | C16 · crear cuenta comparte un solo cupo por IP | `intentos.pedidoPorIp is not a function` (método que la spec crea) |

### RF-52
| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/inactividad.test.ts` | C1 · ocho horas por omisión | `expected undefined to be 480` |
| C2 | idem | C2 · el admin elige el plazo | bitácora sin «cierre por inactividad: 480 → 30»: `inactividadMinutos: — → 30` |
| C3 | idem | C3 · plazo no válido | `45: expected 200 to be 400` |
| C4 | idem | C4 · solo el admin cambia el plazo | `expected undefined to be 480` |
| C5 | idem | C5 · cierre según el plazo de la empresa | `30 · pasado el plazo: expected 200 to be 401` |
| C6 | idem | C6 · nunca | `expected 200 to be 401` (gemelo con plazo 30) |
| C7 | idem | C7 · el plazo se cuenta desde el último uso | `expected 200 to be 401` |
| C8 | idem | C8 · un cierre por inactividad no se revierte | `expected 200 to be 401` |
| C9 | idem | C9 · la lista no muestra sesiones inactivas | la lista trae 2 sesiones y se espera 1 |
| C19 | idem | C19 · otro cierre conserva el 401 genérico | `expected 200 to be 401` (gemelo: la sesión sin uso) |
| C10 | `capabase_core/test/client-inactividad.test.ts` | C10 · el evento lleva el código | `expected [] to deeply equal [ 'sesion_inactiva' ]` |
| C11 | `capa_estructura_sass/src/comun/volver.test.ts` | C11 · entrada por inactividad | `entradaPorInactividad is not a function` (export que la spec crea) |
| C12 | `capa_estructura_sass/src/acceso/rutas.test.tsx` | C12 · entrar recibe el motivo | `expected undefined to be 'inactividad'` |
| C13 | `capa_estructura_sass/src/acceso/paginas.test.tsx` | C13 · aviso de cierre por inactividad | `Unable to find … Tu sesión se cerró por inactividad.` |
| C15 | `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx` | C15 · plazo actual | `Unable to find role="region" and name "Cierre por inactividad"` |
| C16 | idem | C16 · guardar el plazo | idem |
| C17 | idem | C17 · error al guardar el plazo | idem |
| C18 | idem | C18 · sin admin solo se ve | idem |

## Comandos y resumen
- `(cd capabase_core && pnpm exec vitest run test/intentos-ip.test.ts test/inactividad.test.ts test/client-inactividad.test.ts)`
  → 25 fallidos, 0 pasados.
- `(cd capa_estructura_sass && pnpm exec vitest run src/comun/volver.test.ts src/acceso/rutas.test.tsx src/acceso/paginas.test.tsx src/contenedores/configuracion/pagina-seguridad.test.tsx)`
  → 7 fallidos (los nuevos), 26 pasados (los casos que ya existían).
- Guarda RF-47 · C14, hoy: `pnpm --filter @capabase/core exec vitest run test/intentos.test.ts test/tareas.test.ts` → 35 pasados;
  los 12 nombres de caso imprimen `1`.
- `pnpm typecheck` se detiene en el núcleo. Errores, todos de mis tests y por lo que falta:
  - `capabase_core`: `test/intentos-ip.test.ts` TS2339 `pedidoPorIp` no existe en `Intentos` (3 líneas).
  - `@capabase/estructura` (corrido aparte): `src/comun/volver.test.ts` TS2305 sin `entradaPorInactividad`.
  - `capausuario_nicho_juridico` (corrido aparte): sin errores.
  Se resuelven con las firmas `pedidoPorIp(tipo: "crear-cuenta" | "recuperar", ip: string): Promise<void>` y
  `entradaPorInactividad(code: string | undefined, rutaActual: string): string | null`.

## Cn sin test
| Cn | Motivo | Verificación |
|---|---|---|
| RF-47 · C14 | la spec lo mide con comandos: que las pruebas viejas sigan con su nombre y en verde | el `vitest` de arriba y los 12 `grep -c -F` de la spec |
| RF-47 · C15 | es un `.md` | los cuatro `grep -c -F` de la spec sobre `capabase_core/docs/PRIVACIDAD.md` (hoy imprimen 0) |
| RF-52 · C14 | el nicho no tiene `jsdom` ni Testing Library | `grep -c "entradaPorInactividad" capausuario_nicho_juridico/components/session-provider.tsx` (≥ 3; hoy 0) y `pnpm --filter capausuario_nicho_juridico typecheck` |

## Notas para el constructor
- En `pagina-seguridad.test.tsx` agregué `updateSettings` al mock y `org.settings: {}` al `me` simulado de los casos RF-38
  (la API real siempre trae `settings`); sus aserciones no cambian.
- C15 a C18 buscan la tarjeta como región con nombre «Cierre por inactividad» (lo que da `TarjetaSeccion`), el control
  como `combobox` con la etiqueta de la spec y el error como `role="alert"` dentro de la tarjeta.
- C16 entrega a `updateSettings` una respuesta `{ id, name, settings: { inactividadMinutos: 30 } }`.

## Vuelta 2 · pruebas viejas ajustadas (pendientes `[probador-rojo]` de `06-aprobacion.json`)
RF-52 (480 min por omisión) y RF-47 (5 altas por hora por IP) cambian a propósito lo que estas pruebas daban por hecho.
Ninguna aserción cambió: solo la preparación (RO-99). RF-52: la empresa del caso guarda `inactividadMinutos: 0` directo
en el store (sin entrada de bitácora). RF-47: cada `POST auth/register` manda su propia `x-real-ip` `203.0.113.<n>`.
Todos los archivos son de `capabase_core/test/`. «Fallaba con» se midió antes del ajuste, con el código ya construido.

| Cn que lo pide | Archivo | Caso | Fallaba con |
|---|---|---|---|
| RF-52 · C5 | `sesiones.test.ts` | C6 · la sesión vence a los 14 días | `expected 401 to be 200` |
| RF-52 · C5 | `bienvenida-secuencia.test.ts` | C18 · al vencer la prueba… | `expected 401 to be 200` |
| RF-52 · C5 | `cobro-morosidad.test.ts` | C6 · día 10 sin pago… | `expected 401 to be 200` |
| RF-47 · C7 | `cobro-morosidad.test.ts` | C16 · cobros sincroniza activas… | `expected 429 to be 201` |
| RF-47 · C7 | `cobro-morosidad-cierre.test.ts` | C18 · cobros sincroniza las suspendidas… | `expected 429 to be 201` |
| RF-47 · C7 | `cuenta-cuota.test.ts` | C2 · bordes y textos de la franja… | `expected 429 to be 201` |
| RF-52 · C5 | `integracion-cobro-seguro.test.ts` | C2, C6 | `expected 401 to be 200` |
| RF-52 · C5 | `integracion-cobro.test.ts` | C2, C3, C4 (C8 sin tocar) | `expected 401 to be 200` / `expected undefined to be 'activa'` |
| RF-52 · C5 | `invitaciones.test.ts` | C12, C13 | `expected 1 to be greater than or equal to 2` / `expected 401 to be 200` |
| RF-52 · C5 | `limites.test.ts` | C12 · una invitación vencida… | `expected 401 to be 201` |
| RF-52 · C5 | `suscripcion.test.ts` | C4, C10 | `expected 401 to be 200` |
| RF-52 · C5 | `verificacion.test.ts` | C6 · el enlace vence a las 24 horas | 401 en `auth/me` (línea 198) |

- `TZ=UTC pnpm exec vitest run` en `capabase_core`: antes 17 fallidos y 834 pasados (11 archivos); después 851 pasados,
  0 fallidos (70 archivos), incluidos los 25 de `intentos-ip`, `inactividad` y `client-inactividad`.
- `pnpm typecheck`: los 4 paquetes sin errores.
- No hay rojo nuevo en esta vuelta: la construcción ya existe y los pendientes piden dejar en verde las pruebas viejas.

## Candado
El constructor no puede editarlos:
- `capabase_core/test/sesiones.test.ts`
- `capabase_core/test/bienvenida-secuencia.test.ts`
- `capabase_core/test/cobro-morosidad.test.ts`
- `capabase_core/test/cobro-morosidad-cierre.test.ts`
- `capabase_core/test/cuenta-cuota.test.ts`
- `capabase_core/test/integracion-cobro-seguro.test.ts`
- `capabase_core/test/integracion-cobro.test.ts`
- `capabase_core/test/invitaciones.test.ts`
- `capabase_core/test/limites.test.ts`
- `capabase_core/test/suscripcion.test.ts`
- `capabase_core/test/verificacion.test.ts`
- `capabase_core/test/intentos-ip.test.ts`
- `capabase_core/test/inactividad.test.ts`
- `capabase_core/test/client-inactividad.test.ts`
- `capa_estructura_sass/src/comun/volver.test.ts`
- `capa_estructura_sass/src/acceso/rutas.test.tsx`
- `capa_estructura_sass/src/acceso/paginas.test.tsx`
- `capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.test.tsx`
