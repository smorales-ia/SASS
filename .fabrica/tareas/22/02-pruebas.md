# Pruebas en rojo · tarea 22 · bloque 5/6 · bienvenida (RF-31, RF-32, RF-33)

Comando: `pnpm exec vitest run <archivo>` desde `capabase_core/` (y desde `capausuario_nicho_juridico/` para C10 de RF-32), más `pnpm typecheck` desde la raíz (sale 0 en los tres paquetes).

| Archivo | Pasados / fallidos |
|---|---|
| `capabase_core/test/bienvenida.test.ts` | 1 / 16 |
| `capabase_core/test/muestra.test.ts` | 1 / 8 |
| `capabase_core/test/bienvenida-secuencia.test.ts` | 0 / 25 |
| `capausuario_nicho_juridico/tests/muestra.test.ts` | 0 / 1 |
| `capabase_core/test/verificacion.test.ts` (C1, C8, C9 de RF-06 reescritos) | 14 / 3 |
| `capabase_core/test/integracion-cuentas.test.ts` (C4, C5, C6 reescritos) | 11 / 3 |
| `capabase_core/test/integracion-consola.test.ts` (C13 reescrito) | 7 / 0 (ver nota) |

Los casos fallan por: ruta inexistente (404 en vez de 200, 201, 400, 402, 403 o 500), `Cannot find module` de `bienvenida/estado` o `bienvenida/secuencia` (módulos que las specs crean; se importan al usarlos para que cada caso falle por su aserción), o la aserción de comportamiento que falta (sin correo `bienvenida` tras el registro, `armarTexto` sin «1 día», `emitir` a admins sin acotar por `uid`, «Mi organización» aún en `engine/capabase.ts`).

## RF-31 · `capabase_core/test/bienvenida.test.ts`
| Cn | Caso | Falla con |
|---|---|---|
| C1 | `C1 · empresa nueva: solo el paso empresa está hecho` | `expected 404 to be 200` |
| C2 | `C2 · el nombre por omisión no cuenta como definido` | `expected 404 to be 200` |
| C3 | `C3 · una invitación, aunque se anule, completa el paso equipo` | `expected 404 to be 200` |
| C4 | `C4 · otra persona en la empresa completa el paso equipo` | `expected 404 to be 200` |
| C5 | `C5 · un trabajo con documentos, en cualquier estado, es trabajo generado` | `Cannot find module .../bienvenida/estado` |
| C6 | `C6 · las marcas sostienen los pasos sin datos` | `Cannot find module .../bienvenida/estado` |
| C7 | `C7 · la marca se escribe una vez y conserva lo demás` | `Cannot find module .../bienvenida/estado` |
| C8 | `C8 · sin datos no se marca y omitir no es una marca` | `expected 404 to be 200` |
| C9 | `C9 · listo cuando los otros tres pasos están hechos` | `expected 404 to be 200` |
| C10 | `C10 · el admin omite el paso equipo` | `expected 404 to be 200` |
| C11 | `C11 · solo el paso equipo se puede omitir` | `{"paso":"empresa"}: expected 404 to be 400` |
| C12 | `C12 · el admin oculta la lista para toda la empresa` | `expected 404 to be 200` |
| C13 | `C13 · cualquier rol lee y solo el admin omite u oculta` | `expected 404 to be 200` |
| C14 | `C14 · sin sesión responde 401` | pasa ya (el handler responde 401 antes de resolver la ruta); su gemelo de presencia son los GET con sesión de C1 y C13 |
| C15 | `C15 · con la cuenta suspendida la bienvenida sigue disponible` | `expected [404,404,404] to deeply equal [200,200,200]` |
| C16 | `C16 · los datos de otra empresa no cuentan` | `expected 404 to be 200` |
| C18 | `C18 · textos únicos y tokens solo por auth/tokens` | `expected ['engine/capabase.ts'] to deeply equal ['bienvenida/estado.ts']` |

## RF-32 · `capabase_core/test/muestra.test.ts` y `capausuario_nicho_juridico/tests/muestra.test.ts`
| Cn | Caso | Falla con |
|---|---|---|
| C1 | `C1 · la ruta está en RUTAS con sesión de empresa` | `la ruta POST onboarding/sample-job está en RUTAS: expected undefined to be defined` |
| C2 | `C2 · crea un trabajo con los archivos de muestra y devuelve su id` | `expected 404 to be 201` |
| C3 | `C3 · sin muestras en el pack responde 404 y no crea nada` | `expected '{"error":"Ruta no encontrada"}' to be '{"error":"Este producto no tiene docu…'` |
| C4 | `C4 · el lector no crea el trabajo de muestra y el editor sí` | `expected 404 to be 403` |
| C5 | `C5 · con la cuenta suspendida responde 402 sin crear el trabajo` | `expected 404 to be 402` |
| C6 | `C6 · con el cupo del mes agotado responde 402 limite_trabajos` | `expected 404 to be 402` |
| C7 | `C7 · si falta un archivo de muestra no queda un trabajo a medias` | `expected 404 to be 500` |
| C8 | `C8 · el trabajo de muestra queda en la empresa de la sesión` | `expected 404 to be 201` |
| C10 | `C10 · el nicho jurídico crea el trabajo de muestra con sus muestras/` (jurídico) | `expected 404 to be 201` |
| C11 | `C11 · la sesión de soporte no crea el trabajo de muestra` | pasa ya (el handler da 403 a toda no-GET de soporte antes de la ruta); gemelo de presencia: el editor 201 de C4 |

## RF-33 · `capabase_core/test/bienvenida-secuencia.test.ts`
| Cn | Caso | Falla con |
|---|---|---|
| C1 | `C1 · crear la cuenta emite bienvenida` | `expected [] to have a length of 2 but got +0` |
| C2 | `C2 · los días de la bienvenida salen de CAPABASE_DIAS_PRUEBA` | `hay un aviso bienvenida de canal app: expected undefined to be defined` |
| C3 | `C3 · con un día de prueba dice 1 día` | `hay un aviso bienvenida de canal app: expected undefined to be defined` |
| C4 | `C4 · un error del aviso no impide crear la cuenta` | `register intentó emitir bienvenida: expected false to be true` |
| C5 a C12 | tarea `bienvenida` (recordatorio, una vez, ventana 72 h a 7 días, trabajo generado, marca, marcas) | `Cannot find module .../bienvenida/secuencia` |
| C13 | `C13 · un aviso a admins con uid va solo a ese admin` | `expected [...] to have a length of 2 but got 4` |
| C14 | `C14 · un día en singular sin cambiar la plantilla` | `expected 'Tu prueba termina en 1 días' to be 'Tu prueba termina en 1 día'` |
| C15 a C23 | tarea `prueba` (aviso previo, una vez, «1 día», cierre y `prueba_terminada`, no repetir, ya vencida, 7 días, otros estados, sin suscripción) | `Cannot find module .../bienvenida/secuencia` |
| C24 | `C24 · POST plataforma/tareas corre prueba y bienvenida` | `expected [] to have a length of 2 but got +0` |
| C25 | `C25 · la secuencia reutiliza el cierre y el cálculo` | `existe bienvenida/secuencia.ts: expected undefined to be defined` |

## Pruebas existentes reescritas (spec RF-33 §4)
- `verificacion.test.ts` C1, C8, C9: el correo `bienvenida` pasa a ser el segundo tras «Confirma tu correo» (fallan hoy: llega 1 correo, no 2). Fuera de la lista de la spec, por necesidad (FA-128): C11 ya no afirma `estado.intentos` igual a 1 sino que «Confirma tu correo» no se reintenta (el doble ahora guarda `asuntos`), porque con el aviso nuevo pendiente el contador total subiría; no quita ningún caso.
- `integracion-cuentas.test.ts` C4 (5 correos, «Tu cuenta en Producto Prueba está lista» segundo, con su botón «Abrir Producto Prueba»), C5 (los tokens salen de los correos con `?t=`) y C6 (el reintento también reenvía `bienvenida`, 2 correos nuevos sin suponer el orden). Fallan hoy por el conteo de correos.
- `integracion-consola.test.ts` C13: los correos de Ana tras la suspensión se toman sin los de registro; pasa hoy y seguirá pasando (no hay otra forma de dejarlo en rojo sin romper la intención).

## Cn sin test propio y por qué
- RF-31 C17 y RF-32 C9: dependen de `capabase_core/test/aislamiento/casos-bienvenida.ts` y `casos-muestra.ts`, que no son `.test.ts` y mi candado no los deja escribir. Los crea el constructor (spec §4). Comando: `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` (sin `FAIL`, con `FileStore` y `PostgresStore`). Con las rutas nuevas y sin sus casos, «C4 · una ruta con sesión sin caso hace fallar la matriz» queda en rojo hasta que existan.
- RF-31 C19, RF-32 C10 (parte de typecheck), RF-33 C26: son comandos. RF-31 C19: `pnpm --filter @capabase/core test`. RF-32 C10: `pnpm --filter @capabase/core typecheck` y `pnpm --filter capausuario_nicho_juridico typecheck`. RF-33 C26: `pnpm --filter @capabase/core test` y `git diff origin/dev...HEAD -- capabase_core/test/verificacion.test.ts capabase_core/test/integracion-cuentas.test.ts capabase_core/test/integracion-consola.test.ts ':(exclude).fabrica' | grep -c '^-.*it("'` (debe imprimir 0: no quité ningún `it("`).

## Avisos para el constructor y el responsable
- **Contradicción en la spec de RF-31 C12:** pide los cuatro `hecho` iguales a los del cuerpo de C1 con una editora insertada en la empresa, pero la regla de `equipo` (y C4) cuenta más de una persona como hecho. El test afirma lo que el alcance dice («ocultar no cambia ningún `hecho`»: los `hecho` de las dos respuestas igualan a los del GET previo) y no el literal imposible. C13 compara el GET de editor y lector con el de Ana, no con el cuerpo de C1, por lo mismo.
- `muestras` no está en el tipo `Pack` hasta que la spec lo agregue: los packs de `muestra.test.ts` se arman con un cast a `Pack` para que `pnpm typecheck` pase hoy y siga pasando después.
- C7 y C8 de RF-31 cuentan escrituras a `orgs` con un espía sobre `store.collection("orgs")`: `marcarPasosHechos` debe escribir por esa colección (no por otro camino) y, sin nada que marcar, no escribir.
- Forma que fija `bienvenida-secuencia.test.ts`: `tareaBienvenida(deps, ahora)` y `tareaPrueba(deps, ahora)` de `bienvenida/secuencia.ts`, con `deps = { store, avisos, suscripciones }`; `tareaPrueba` devuelve `{ suspendidas }`.

## Candado
Archivos de test creados o tocados (el constructor no puede editarlos):
- `capabase_core/test/bienvenida.test.ts`
- `capabase_core/test/muestra.test.ts`
- `capabase_core/test/bienvenida-secuencia.test.ts`
- `capausuario_nicho_juridico/tests/muestra.test.ts`
- `capabase_core/test/verificacion.test.ts`
- `capabase_core/test/integracion-cuentas.test.ts`
- `capabase_core/test/integracion-consola.test.ts`

## Vuelta 2 · pendientes del aprobador (solo tests, sin cambiar código)
- `capabase_core/test/verificacion.test.ts` «C19 · reenviar anula el enlace anterior»: espera 2 mensajes tras el registro (confirmación y bienvenida), toma `primero` y `nuevo` del primero y el segundo con asunto «Confirma tu correo» y espera 3 tras el reenvío. Mismo nombre y mismas aserciones.
- `capabase_core/test/integracion-cuentas.test.ts` «C22 · …»: nuevo ayudante `ultimoConfirma` (último correo al destinatario con asunto «Confirma tu correo») para el token de `auth/verify` de Olga; cada `m.esperar(n)` del caso sube en 1 (3, 4, 5, 6).
- Comando: `pnpm --filter @capabase/core exec vitest run test/verificacion.test.ts test/integracion-cuentas.test.ts` → 31 pasados / 0 fallidos (antes: 2 fallidos, C19 y C22).
- `pnpm --filter @capabase/core test` → 667 pasados / 0 fallidos (44 archivos); `git diff origin/dev...HEAD -- <3 tests> ':(exclude).fabrica' | grep -c '^-.*it("'` imprime 0; `pnpm typecheck` sin errores.
- Estos casos quedan en verde porque el código (RF-33 · C1) ya está; no hay rojo que mostrar: es un ajuste de aserciones.
- Candado: sin cambios a la lista (`verificacion.test.ts` e `integracion-cuentas.test.ts` ya figuran).
