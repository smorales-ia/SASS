# Pruebas en rojo · tarea 82

Estado: LISTA PARA CONSTRUIR

## Cn → test

Rutas: `core` = `capabase_core/test/embudo-conversion.test.ts`.

| Cn | Archivo | Caso | Falla con (hoy) |
|---|---|---|---|
| C1 | core | `C1 · crear cuenta con l avisa cuenta_creada con el token tal cual` | `llamadas al embudo: expected 0 to be greater than or equal to 1` |
| C2 | core | `C2 · sin l no hay ningún aviso` | el gemelo con `l` no avisa: `llamadas al embudo: expected 0 ...` |
| C3 | core | `C3 · l de más de 2 048 caracteres no se guarda ni avisa` | `llamadas al embudo: expected 0 ...` |
| C4 | `capa_estructura_sass/src/rutas/crear-cuenta.test.tsx` | `C4 · crear cuenta lleva l al alta y al inicio con Google` | el objeto de `register` no trae `"l": "tok.Prueba-123_abc"` |
| C5 | core | `C5 · el alta con Google conserva l` | `llamadas al embudo: expected 0 ...` |
| C6 | core | `C6 · firma HMAC de t y cuerpo` | `llamadas al embudo: expected 0 ...` |
| C7 | core | `C7 · solo el primer pago que calza avisa plan_contratado` | `llamadas al embudo: expected 0 ...` |
| C8 | core | `C8 · solo el cierre de la cancelación avisa cuenta_cancelada` | `llamadas al embudo: expected 0 ...` |
| C9 | core | `C9 · sin términos en el pack no se avisa` | el gemelo con términos no avisa |
| C10 | core | `C10 · 5xx reintenta dos veces y deja log` | `primer intento: expected [] to have a length of 1` |
| C11 | core | `C11 · error de red reintenta` | `expected [] to have a length of 2` |
| C12 | core | `C12 · 4xx no reintenta` | `llamadas con 400: expected [] to have a length of 1` |
| C13 | core | `C13 · un embudo caído no rompe el alta ni el pago` | `el alta intenta avisar: expected [] to have a length of 1` |
| C14 | core | `C14 · sin variables no se envía nada` | el gemelo con las tres variables no avisa |
| C15 | `capausuario_nicho_juridico/lib/legal.test.ts` | `C15 · la política dice el aviso al sitio de ventas` | `expected [ Array(1) ] to include 'Si llegaste desde nuestro sitio de ve…'` |

## Comandos corridos y resumen

```
cd capabase_core && pnpm exec vitest run test/embudo-conversion.test.ts            # 13 fallidos de 13
cd capa_estructura_sass && pnpm exec vitest run src/rutas/crear-cuenta.test.tsx    # 1 fallido de 1
cd capausuario_nicho_juridico && pnpm exec vitest run lib/legal.test.ts lib/retencion.test.ts   # legal: 1 fallido; retencion: 4 pasados
pnpm typecheck                                                                     # sin errores en los tests nuevos
```

`pnpm typecheck` falla en `capausuario_nicho_juridico` con 4 errores `Cannot find module '@sentry/nextjs'`
(`instrumentation*.ts`, `lib/errores*.ts`): es la instalación local, ningún archivo de esta tarea.

Ensayo de los montajes (copia temporal con `expect.soft`, ya borrada): todo lo que falló fue por avisos que no salen;
alta, Google, pago, `account/cancel`, `DELETE org` y las tareas respondieron como se esperaba.

## Sin test de vitest

| Cn | Motivo | Verificación |
|---|---|---|
| C16 | es sobre el diff | `git diff origin/dev...HEAD -- 'capausuario_nicho_juridico/lib/legal.ts' ':(exclude).fabrica'` sin líneas `+`/`-` con `version:`, `fecha:` o `preliminar:`; `pnpm --filter capausuario_nicho_juridico exec vitest run lib/retencion.test.ts` en verde |
| C17 | documentación | los cuatro `grep` de la spec sobre `capabase_core/docs/PRIVACIDAD.md` |
| C18 | documentación y diff | los cuatro `grep` de la spec |

## Lo que el constructor necesita saber de los tests

- El aviso sale por el `fetch` global, con `(url, init)`: `init.method`, `init.headers` y `init.body` como texto.
- Las esperas de reintento usan el `setTimeout` global (el de `node:timers/promises` no lo simula vitest; C10–C12).
- El aviso no puede depender de temporizadores ni de E/S real antes del primer intento (las pruebas lo esperan con
  `setImmediate`).
- El envío no se espera en la respuesta del alta ni en la aplicación del pago (C13).

## Candado

- `capabase_core/test/embudo-conversion.test.ts` (nuevo)
- `capa_estructura_sass/src/rutas/crear-cuenta.test.tsx` (nuevo)
- `capausuario_nicho_juridico/lib/legal.test.ts` (nuevo)
