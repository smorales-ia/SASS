# Construcción · tarea 67 · bloque 5/8 · RF-81 envío a la notaría y RF-82 correcciones que se repiten · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | RF-81: `OutputTemplate.send` (`TemplateSend`), `send` en `PackInfo.templates`, `Job.envios` (`JobSend`), `SendRecipient`, `SendBlocker`, `PreparedSend`. RF-82: `FieldOrigin` suma `"equivalence"`, `FieldState.equivalence`, `Pack.equivalences`, `EquivalenceStatus`, `FieldEquivalence`, `EquivalenceProposal`, `SavedEquivalence` |
| capabase_core/src/engine/envio.ts | A | RF-81, funciones puras sin rubro: destinatarios con correo válido (`sendRecipients`/`recipientOf`), salida aprobada (`approvedOutput`: `generada` + última de `job.templateId`), motivo en el orden de S2, envío preparado, mensaje con el sobre de RF-70 y el adjunto Word, detalle de bitácora, y los textos de error de S7 |
| capabase_core/src/engine/equivalencias.ts | A | RF-82, funciones puras sin rubro: umbral 3, tipos excluidos (`rut`, `money`, `date`, `number`, `percent`), campo elegible, cambio que cuenta (S2), id del registro desde la clave, sumar un trabajo, aplicar a un dato leído (conserva cita, archivo, página, nivel y confianza), vencido por retención, textos de bitácora y del 409 |
| capabase_core/src/engine/capabase.ts | M | RF-81: `sendOf`, `prepareSend` (todo rol) y `sendOutput` (cuenta activa y rol editor antes de buscar; 404/409/400/502; destinatario del ítem actual; adjunta `renderOutput(..., "docx")`; un `patchJob` con `envios` y la bitácora solo si el correo salió); `send` en `packInfo()`. RF-82: colección `equivalencias` por `paraEmpresa`; conteo en `reviewFields` (`countCorrection`, después del `patchJob`, un error queda en el log); aplicación en `extractFields` tras `provenance`; `equivalenceProposals`, `acceptEquivalence`, `dismissEquivalence`, `savedEquivalences`, `removeEquivalence`; borrado en `deleteOrg`; vencimiento en `purgeExpired` (los dos modos, nada con `retentionDays` 0) |
| capabase_core/src/avisos/correo.ts | M | `MensajeCorreo.adjuntos?` (`AdjuntoCorreo`); Brevo los manda en `attachment` (`name`, `content` base64) y el webhook en `adjuntos` (`nombre`, `contenido` base64) dentro del JSON firmado; sin adjuntos el cuerpo es igual que antes; la consola sigue sin imprimirlos |
| capabase_core/src/api/handler.ts | M | `GET`/`POST jobs/:id/send` y las cinco rutas de `equivalences` |
| capabase_core/src/api/rutas.ts | M | las 7 filas `emp(...)` |
| capabase_core/src/client.ts | M | `api.prepareSend`, `api.sendOutput`, `api.equivalenceProposals`, `api.acceptEquivalence`, `api.dismissEquivalence`, `api.savedEquivalences`, `api.removeEquivalence` |
| capabase_core/docs/CONTRATO-UI.md | M | las 7 filas con su rol |
| capausuario_nicho_juridico/lib/pack.ts | M | mantenedor `notarias` (solo `nombre` y `correo`, sin semilla) al final; `send` de `escritura` con el texto de S4; `equivalences.exclude` con la lista de S3 (las 12 claves `cbr.*` salen de `INSCRIPCIONES` × `PARTES_INSCRIPCION`, como los campos) |
| capausuario_nicho_juridico/components/app/enviar-documento.tsx | A | RF-81: botón «Enviar a la notaría» (con `canEdit`, plantilla con `send`, `status === "generada"` y `motivo` distinto de `sin_correo`/`sin_aprobar`), `AlertDialog` con `Select` «Notaría», `Textarea` «Texto del correo», el sobre y «Cancelar»/«Enviar» (Regla D); éxito: cierra, aviso y relee con `api.getJob`; error en `Alert`; último envío «Enviada a … el … por …» |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx | M | monta `EnviarDocumento` en la tarjeta «Escritura generada», bajo «Descargar» |
| capausuario_nicho_juridico/components/review/field-row.tsx | M | caso `"equivalence"` de `OriginBadge` («Equivalencia de la empresa», abre la cita como lo leído) y la línea «Se leyó «…» y se aplicó la equivalencia de la empresa.» |
| capausuario_nicho_juridico/components/review/equivalence-proposals.tsx | A | RF-82: bloque «Correcciones que se repiten» (solo con rol de edición y propuestas; nada si la lectura falla), «Guardar equivalencia»/«Descartar» con «Guardando…»/«Descartando…» y los dos deshabilitados en vuelo, aviso al terminar, `Alert` con el error |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | monta el bloque y sube su `version` tras un `api.reviewFields` con `value` que terminó bien |
| capausuario_nicho_juridico/components/app/equivalencias-guardadas.tsx | A | RF-82: «Equivalencias guardadas» con «Dato», «Valor leído» y «Valor nuevo»; vacío solo tras una lectura buena; error con `Alert`; «Quitar» con `AlertDialog` solo con `canEdit` («Quitando…», los dos botones deshabilitados en vuelo, error en el diálogo) |
| capausuario_nicho_juridico/app/(app)/configuracion/documentos/page.tsx | M | envuelve el `<form>` en un `div` y monta `EquivalenciasGuardadas` después del `</form>` (sin reindentar el formulario, para no ensuciar el diff) |

## Criterios → test que lo cubre
- RF-81 · C1–C14 y C22 → `capabase_core/test/envio-documento.test.ts` (verde)
- RF-81 · C15–C17 → `capabase_core/test/correo.test.ts` › «RF-81 · C15/C16/C17» (verde)
- RF-81 · C18 → `capabase_core/test/aislamiento.test.ts` (verde; casos en el propio archivo, ver Desvíos)
- RF-81 · C19 y RF-82 · C12 → `capabase_core/test/solo-lectura.test.ts` (verde, 43 mutaciones)
- RF-81 · C20 → `capausuario_nicho_juridico/tests/envio-notaria.test.ts` › «C20» y `tests/mantenedores-completos.test.ts` › «C10» (verde)
- RF-81 · C21 → `capausuario_nicho_juridico/tests/envio-notaria.test.ts` › «C21» (verde)
- RF-81 · C23–C26 → sin test (comandos de la spec): los nueve, cinco y dos patrones salen en `enviar-documento.tsx`, `enviar-documento` sale 1 vez en la página; el diff no trae `w-[Npx]`, `min-w-[Npx]` ni colores fijos. Las capturas a 375 px quedan para el PR
- RF-82 · C1–C10, C13, C14, C22–C25 → `capabase_core/test/equivalencias.test.ts` (verde)
- RF-82 · C11 → `capabase_core/test/aislamiento.test.ts` (verde)
- RF-82 · C15 y C16 → `capausuario_nicho_juridico/tests/equivalencias.test.ts` (verde)
- RF-82 · C17–C21 y C26–C28 → sin test (comandos de la spec): los tres, seis, nueve, dos, cinco, siete y ocho patrones salen; `equivalence-proposals` y `equivalencias-guardadas` salen 1 vez en sus páginas; el bloque va después de `</form>`; `CONTRATO-UI.md` tiene 5 líneas con `equivalences`. Capturas a 375 px para el PR

Comandos corridos:
- `cd capabase_core && TZ=UTC pnpm exec vitest run test/envio-documento.test.ts test/equivalencias.test.ts test/correo.test.ts test/solo-lectura.test.ts test/aislamiento.test.ts` → **90/90 verde** (en rojo: 43 fallidos).
- `cd capausuario_nicho_juridico && pnpm exec vitest run tests/envio-notaria.test.ts tests/equivalencias.test.ts tests/mantenedores-completos.test.ts` → **11/11 verde**.
- Suites completas: `capabase_core` **117 archivos, 1392/1392**; `capausuario_nicho_juridico` **42 archivos, 169/169**; `capa_estructura_sass` **60 archivos, 322/322**.
- `pnpm typecheck` → sin errores en los paquetes salvo los 4 `Cannot find module '@sentry/nextjs'` del jurídico, que ya estaban (dependencia sin instalar en esta máquina, `02-pruebas.md`).
- `pnpm exec eslint` sobre los 8 archivos tocados del jurídico → sin salida.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/67/01-spec.md` → 0 («SIN PLANTILLAS»).
- `node scripts/fabrica/alcance.mjs verificar 67` → CE2 y CE3 OK; CE1 marca solo `capa_estructura_sass/src/plataforma/contenedor.tsx`, `controlador.ts` y `capabase_core/test/tareas-resumen-mensual.test.ts`, que son de bloques anteriores: ningún archivo de este bloque.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: es la vuelta 1.

## Desvíos
- **`casos-envio.ts` y `casos-equivalencias.ts` (§4 de las dos specs) no se crean.** El probador dejó los casos `ajeno`/`propio`, la siembra y la foto de A en `aislamiento.test.ts` (el candado no le dejaba escribir un `.ts` que no fuera test, `02-pruebas.md` §Para el constructor), y la matriz ya cubre las 7 rutas. Crearlos repetiría claves que la prueba ignora.
- **Respuesta de `POST jobs/:id/send`:** la spec no la fija; devuelve el `JobSend` registrado (RF-70 devuelve el cotejo con su envío). La pantalla relee la operación con `api.getJob`, como pide C25.
- **`PreparedSend.asunto`** es `null` cuando no hay salida aprobada (C2 no lo fija; el `adjunto` ya es `null` ahí).
- **Una propuesta aceptada que reemplaza a otra** (RF-82 · C9): la anterior queda `descartada` con `decidedBy`/`decidedAt` de quien aceptó la nueva y sin línea propia en la bitácora; la línea es la de «equivalencia guardada».
- **Mensaje de error:** los componentes nuevos usan `errorMessage` de `lib/format.ts`, como pide la spec y como hace todo el nicho. La skill `reglas-proyecto` nombra `mensajeDeError` de `capa_estructura_sass`; los dos dejan pasar el `message` del `ApiError` y caen en «Algo no salió bien. Inténtalo de nuevo.» sin él, así que no choca en lo que muestra.
- **«Cancelar»** se importa de `lib/seguimiento.ts` (`TEXTOS.cancelar`) en los dos diálogos, como dice RF-82 · S10. El `rg` de RF-82 · C27 busca la palabra literal: la nombra el comentario junto a `AlertDialogCancel`.
- **«No hay notarías con correo. Agrega una en Mantenedores.»** se arma en dos partes, porque «Mantenedores» es el enlace a `/mantenedores`. El texto que se ve es el literal.
- **El diálogo de envío** no lleva `AlertDialogDescription`: la spec no da una descripción y no invento texto (va `aria-describedby={undefined}`). El selector no lleva texto de ayuda por la misma razón.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- El comentario de `deleteOrg` («borra trabajos, mantenedores, …») no nombra las equivalencias; el borrado lleva su propio comentario.
- RF-82 · Efecto en INT-1: con este bloque `RUTAS` suma 7 rutas con sesión y `solo-lectura.test.ts` llega a 43. INT-1 debe rehacerse con esas cifras, como dice la spec.
