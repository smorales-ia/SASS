# Pruebas en rojo · tarea 66 · bloque 3/7 · RF-69 y RF-70

Estado: LISTO

Abreviaturas: `N/` = `capabase_core/test/` · `J/` = `capausuario_nicho_juridico/`. «404» = `expected 404 to be 200` (la ruta no existe).

## Cn → test
| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| RF-69 · C1 | `N/correo-entrada.test.ts` | C1 · cada empresa tiene una dirección propia y estable | 404 (`GET inbox`) |
| RF-69 · C2 | idem | C2 · sin las variables o sin inbound no existe y el cotejo a mano sigue | 404 en el gemelo de presencia |
| RF-69 · C3–C6 | idem | C3 · secreto, tope y JSON… · C4 · destinatario desconocido… · C5 · mayúsculas… · C6 · cuenta suspendida… | 404 (`GET inbox` para la dirección) |
| RF-69 · C7 | idem (Memory, File y Postgres) | C7 · coincidencia única: coteja, asocia y avisa una sola vez | 404 |
| RF-69 · C8–C11 | idem | C8 · se asocia por RUT… · C9 · descarga fallida… · C10 · … ReplyTo y References · C11 · un editor o admin verificado… | 404 |
| RF-69 · C12, C13 | idem | C12 · un correo cotejado lleva a la etapa de revisión… · C13 · el aviso va al responsable… | 404 |
| RF-69 · C14–C20 | idem | C14 · … Por asociar · C15 · sin clave… · C16 · asociar a mano… · C17 · … solo vincula · C18 · rol… · C19 · descartar… · C20 · … 30 días… | 404 |
| RF-69 · C21 | idem | C21 · sin términos del rubro en lo común | `expected [] to deeply equal ArrayContaining` (faltan `src/entrada/*.ts`) |
| RF-69 · C22 | `N/aislamiento.test.ts` | C1, C4, C7 de la matriz y «C22 · el correo de A está sembrado y solo A lo lista» | falta `POST entrada/correo/:secreto` en `RUTAS`; casos sin ruta; `GET inbox` 404 |
| RF-69 · C23 y RF-70 · C22 | `N/solo-lectura.test.ts` | C1 · C8 · cuenta suspendida… | `expected [ …(32) ] to deeply equal [ …(35) ]` |
| RF-69 · C25 | `J/tests/correo-entrada.test.ts` | C25 · el pack declara el correo de entrada | `expected undefined to deeply equal {…}` |
| RF-69 · C26, C27 | idem | C26 · un visto bueno de la mutuaria… · C27 · el reenvío de la editora… | 404 (`GET inbox`) |
| RF-69 · C28 | `J/lib/por-asociar.test.ts` | C28 · textos de Por asociar | `Cannot find module './por-asociar'` (lo crea la spec) |
| RF-70 · C1–C16 | `N/respuesta.test.ts` | C1 … C16, con los nombres de la spec | `{"error":"Ruta no encontrada"}: expected 404 to be 200/400/403/409/502` |
| RF-70 · C17, C19 | `N/correo.test.ts` | C17 · brevo con copia… · C19 · webhook con copia… | `sender` sin `name`; faltan `cc`, `responderA`, `cabeceras` |
| RF-70 · C18, C20 | idem | C18 · brevo sin campos nuevos… · C20 · consola sin direcciones completas | ya pasan: miden que no cambie lo de hoy |
| RF-70 · C21 | `N/aislamiento.test.ts` | C4 de la matriz (los dos casos `ajeno` de `reply`) | casos sin ruta en `RUTAS` |
| RF-70 · C23 | `J/tests/correo-entrada.test.ts` | C23 · el cotejo visto-bueno declara el destinatario | `expected [] to deeply equal [['visto-bueno', …]]` |
| RF-70 · C30 | `N/respuesta.test.ts` | C30 · sin términos del rubro en lo común | `falta capabase_core/src/engine/respuesta.ts` |

Los casos que hoy caen en la primera aserción (404 o módulo ausente) no han ejecutado el resto de sus aserciones.

## Comandos corridos
- `pnpm --filter @capabase/core exec vitest run test/correo-entrada.test.ts test/respuesta.test.ts test/correo.test.ts test/solo-lectura.test.ts test/aislamiento.test.ts`
  → 91 casos: 40 pasados, 51 fallidos (5 archivos en rojo).
- `pnpm --filter capausuario_nicho_juridico exec vitest run tests/correo-entrada.test.ts lib/por-asociar.test.ts`
  → 4 fallidos; `lib/por-asociar.test.ts` no carga (módulo ausente).
- `pnpm typecheck` → único error: `lib/por-asociar.test.ts(3,64): TS2307 Cannot find module './por-asociar'`.

## Criterios sin test
El nicho no monta componentes con vitest; se miden con los comandos de la spec:
- RF-69 · C24 (`CONTRATO-UI.md`, `rg`), C29 y C30 (pantalla y barra lateral, `rg` y `git diff`).
- RF-70 · C24–C29 (pantalla Cotejo, `rg`, lectura y `git diff`; el ancho a 375 px, en las capturas del PR).

## Lo que las pruebas suponen (para el constructor)
- En `correos_entrada` se leen los campos `id`, `jobId`, `messageId`, `deMiembro` y `attachmentPath`; `attachmentPath` es la
  ruta que entiende `app.storage.exists`. El estado (`asociado`) se busca entre los valores, sin fijar el nombre del campo.
- La fecha de recepción sale del reloj de JavaScript (C20 la mueve con `vi.setSystemTime`); `limpieza` usa su `ahora`.
- Igualdad exacta de claves: la respuesta del `GET …/reply` (RF-70 · C1–C3) y `correo` del cotejo en RF-69 · C7
  (`{ messageId, asunto, de }`, sin claves con `undefined`).
- Los casos de aislamiento van en `aislamiento.test.ts` (el candado no deja escribir `casos-*.ts`): no hacen falta
  `casos-correo-entrada.ts` ni `casos-respuesta.ts` de §4. Si se crean, sus claves repetidas se ignoran.
- Los packs de `aislamiento.test.ts` y `solo-lectura.test.ts` declaran `inbound` para que las rutas de `inbox` existan.

## Candado (el constructor no puede editarlos)
- `capabase_core/test/correo-entrada.test.ts` (nuevo)
- `capabase_core/test/respuesta.test.ts` (nuevo)
- `capabase_core/test/correo.test.ts`
- `capabase_core/test/aislamiento.test.ts`
- `capabase_core/test/solo-lectura.test.ts`
- `capausuario_nicho_juridico/tests/correo-entrada.test.ts` (nuevo)
- `capausuario_nicho_juridico/lib/por-asociar.test.ts` (nuevo)

## Vuelta 2 · pendientes de la aprobación

| Pendiente | Archivo | Cambio |
|---|---|---|
| Espía de correo contaminado por el registro (C1, C6–C8, C11–C16 de RF-70) | `capabase_core/test/respuesta.test.ts` | `enviar.mockClear()` en `armar()` tras el login; aserciones sin cambios (RO-99) |
| Lista de rutas públicas (RF-69 · C3) | `capabase_core/test/integracion-acceso-venta.test.ts`, `integracion-cobro.test.ts`, `integracion-cuentas.test.ts` | suman `POST entrada/correo/:secreto` |

Con el constructor de la vuelta 1 ya en la rama, estos casos deben pasar (no hay rojo nuevo):

- `pnpm --filter @capabase/core exec vitest run test/respuesta.test.ts test/integracion-acceso-venta.test.ts test/integracion-cobro.test.ts test/integracion-cuentas.test.ts` → 4 archivos, 55 pasados, 0 fallidos.
- `pnpm typecheck` → sin errores.
- `node scripts/fabrica/alcance.mjs verificar 66 --sin-brain` → CE1 y CE2 OK.

**Candado (se suman):** `capabase_core/test/integracion-acceso-venta.test.ts`, `capabase_core/test/integracion-cobro.test.ts`, `capabase_core/test/integracion-cuentas.test.ts` (`respuesta.test.ts` ya estaba).
