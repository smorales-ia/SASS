# Pruebas · bloque 8/8 · integración (INT-1)

Los bloques 1 a 7 ya están construidos, así que las pruebas de integración nacen en verde: no hay comportamiento nuevo que falte. El rojo no aplica (la spec dice «no agrega comportamiento»); lo que se midió es que cada Cn pasa contra el código real y que los criterios de ruta (C10, C12, C17) sí fallarían si faltara una marca.

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | capabase_core/test/integracion-cuentas.test.ts | C1 · cuenta nueva: prueba, verificación e invitar | pasa (sin código pendiente) |
| C2 | idem | C2 · la invitación aceptada deja una persona verificada con sesión | pasa |
| C3 | idem | C3 · restablecer cierra las sesiones de la persona y la avisa | pasa |
| C4 | idem | C4 · los correos de la tanda salen por Brevo con su texto y su botón | pasa |
| C5 | idem | C5 · ningún token en claro queda en la base | pasa |
| C6 | idem | C6 · un correo con token que falla no se reintenta y uno sin token sí | pasa |
| C7 | idem | C7 · catálogo, textos y preferencias dicen lo mismo | pasa |
| C8 | idem | C8 · un aviso de seguridad llega aunque se intente apagar | pasa |
| C9 | idem | C9 · el límite de miembros cuenta invitaciones pendientes y anuladas | pasa |
| C10 | idem | C10 · RUTAS trae las rutas de toda la tanda con su marca (+ comando) | pasa |
| C11 | idem | C11 · lo que ve y hace cada rol de la app | pasa |
| C16 | idem | C16 · la baja borra lo de la empresa en las colecciones nuevas y no toca otra | pasa |
| C17 | idem | C17 · capabase.ts solo cablea los módulos de la tanda (+ comando) | pasa |
| C22 | idem | C22 · la invitación de otra empresa al mismo correo sobrevive a la baja de A | pasa |
| C12 | capabase_core/test/integracion-consola.test.ts | C12 · la consola rechaza la sesión de una empresa | pasa |
| C13 | idem | C13 · suspender deja solo lectura, reactivar la devuelve y ambos avisan | pasa |
| C14 | idem | C14 · la consola no expone los enlaces con token ni los reintenta | pasa |
| C18 | idem | C18 · invitar a otro operador manda su correo por Brevo sin dejarlo en avisos | pasa |
| C19 | idem | C19 · soporte entra en solo lectura, queda en la bitácora y avisa aunque se intente apagar | pasa |
| C20 | idem | C20 · invitar a otro operador con Brevo caído responde 502 y anula el enlace | pasa |
| C21 | idem | C21 · la baja borra lo de la empresa y conserva sus cobros y la bitácora de plataforma | pasa |

## Comandos
- `pnpm --filter @capabase/core exec vitest run integracion` → 2 archivos, 21 pasados, 0 fallidos.
- `pnpm typecheck` → sin errores (core, genérico y jurídico).

## Cn sin test de vitest (se miden con comando)
- C10 (parte del comando): `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose`, código 0. La parte de `RUTAS` sí está en el test.
- C15: `pnpm --filter @capabase/core test`, `pnpm --filter capausuario_nicho_juridico test`, `pnpm typecheck` y el `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'` sin salida. Es una suite completa y un diff, no un caso.
- C17 tiene además su caso en vitest (lee `capabase.ts` y aplica el patrón); el grep `-c` de la spec queda como verificación equivalente.

## Diferencias entre la spec y el código real (reporto, no cambio código)
- C12: `POST auth/login` no devuelve `token` en el cuerpo; el test toma el token del valor de la cookie de sesión y lo usa como `Authorization: Bearer`.
- C19: `by` de la bitácora de la empresa es «Operador Prueba (operador de la plataforma)», no «Operador Prueba» exacto; el test usa «contiene».
- `GET auth/sessions` devuelve un arreglo, no `{ items }`; el test acepta ambos.

## Candado
- capabase_core/test/integracion-cuentas.test.ts
- capabase_core/test/integracion-consola.test.ts
