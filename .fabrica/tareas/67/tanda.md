# Tanda #67 · Tanda: cierre 5 · carpeta del cliente, cola nocturna y envíos

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 8 · listos 0 · parciales 0 · bloqueados 0 · por hacer 8
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando smorales-ia responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | cola persistente | RF-79 | sí | spec | — | 0 | — |
| 2 | carpeta: volver a guardar y conectores | RF-76, RF-77 | no | spec | — | 0 | — |
| 3 | carpeta vigilada | RF-78 | no | spec | — | 0 | — |
| 4 | trabajo nocturno | RF-80 | no | spec | — | 0 | — |
| 5 | envío a notaría y correcciones | RF-81, RF-82 | no | spec | — | 0 | — |
| 6 | Flow | RF-43 | no | spec | — | 0 | — |
| 7 | Lemon Squeezy | RF-44 | no | spec | — | 0 | — |
| 8 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-79 | 1 | lista | — |
| RF-76 | 2 | lista | — |
| RF-77 | 2 | lista | — |
| RF-78 | 3 | lista | — |
| RF-80 | 4 | lista | — |
| RF-81 | 5 | lista | — |
| RF-82 | 5 | lista | — |
| RF-43 | 6 | BLOQUEADA | decisión de producto — ¿Cómo se reanuda un plan pagado con Flow, si su API no deshace `subscription/cancel` con `at_period_end=1` (RF-43) y la batería de RF-18 exige que `reanudar` llame al proveedor? |
| RF-44 | 7 | BLOQUEADA | decisión de producto — ¿Un pago de Lemon Squeezy (cobrado en USD por la variante, sin IVA chileno) queda como cobro en USD con la batería de RF-18 ajustada para ese adaptador, o como cobro en CLP por el total con IVA del plan? |
| INT-1 | 8 | lista | — |

## Preguntas para smorales-ia
- **RF-79** · P1 · ¿Una empresa sola puede usar los 2 lugares de un servidor cuando ninguna otra espera, o siempre de a uno (S1)? · **Bloquea:** no · **Se resuelve con:** Spec §1.15 RF-79 («ninguna empresa ocupa toda la capacidad»); se construye S1.
- **RF-79** · P2 · ¿«Se reintenta hasta 3 veces» son 3 corridas en total o 1 + 3 (S4)? · **Bloquea:** no · **Se resuelve con:** Spec §1.15 RF-79; se construye 1 + 3.
- **RF-77** · P1 · Textos nuevos que la Spec no fija (RF-29/RF-30 piden texto fijo; la skill `reglas-proyecto` §Mensajes prohíbe inventarlos). Propuesta, que el constructor usa tal cual mientras no haya respuesta:
- **RF-77** · sección: título «Carpeta de entrega».
- **RF-77** · estado interna: «Los documentos se guardan en la carpeta interna.».
- **RF-77** · campo: «Nombre de la carpeta».
- **RF-77** · botones: «Conectar OneDrive», «Conectar Google Drive», «Conectando…».
- **RF-77** · estado conectada: «Conectada a {proveedor} en la carpeta «{carpeta}». La conectó {correo} el {fecha}.», con los botones «Desconectar» y «Desconectando…».
- **RF-77** · estado vencida: «El acceso a {proveedor} venció. Los documentos se guardan en la carpeta interna hasta que la conectes de nuevo.», con el botón «Conectar de nuevo».
- **RF-77** · resultado de la vuelta: «La carpeta quedó conectada.» y «No se pudo conectar la carpeta. Inténtalo de nuevo.».
- **RF-77** · error del servidor: «Escribe el nombre de la carpeta.».
- **RF-77** · aviso `carpeta_vencida`: asunto «El acceso a tu carpeta venció» y cuerpo «El acceso de {empresa} a su carpeta en {proveedor} venció. Los documentos nuevos se guardan en la carpeta interna de {producto}. Conéctala de nuevo en {enlace}.».
- **RF-77** · P2 · Con una carpeta externa conectada, ¿la baja de una operación (RF-75) y el informe definitivo (RF-71) deben borrar en OneDrive o Google Drive lo que la app creó y sigue sin cambios, o lo externo se deja siempre (S6)? · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas. RF-75 dice «borra además sus archivos en la carpeta de la app» y RF-77 dice «nunca borra ni pisa un archivo que no creó».
- **RF-77** · P3 · ¿Las copias de los insumos van a la carpeta externa (S5) o solo los documentos aprobados? · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas (RN-11 y RF-76, Spec §1.13 y §1.15)
- **RF-78** · P1 · ¿El aviso dice asunto «Llegaron archivos a la carpeta de entrada» y cuerpo «Revisamos la carpeta de entrada de {empresa}. Archivos asociados: {asociados}. Archivos sin asociar: {sin_asociar}. Nada se aprobó: revisa los borradores en {enlace}.» (enlace a Inicio)? · **Bloquea:** no (se construye con este texto; RF-78 dice «avisa» sin texto y RF-30 no lo tiene) · **Se resuelve con:** «Respuestas» del issue #67; Spec §1.15 RF-78.
- **RF-78** · P2 · ¿Los motivos de la bitácora para lo no asociado son «No pudimos leer este archivo.», «No encontramos el {rótulo del campo que agrupa}.», «Trae más de un {rótulo del campo que agrupa} y no sabemos a cuál corresponde.», «Falta completar a mano: {rótulos}.» (sin nombre o sin mantenedor), el de formato del núcleo (`MOTIVO_FORMATO`) y el del tope de tamaño (`textoTope`)? Los tres primeros salen del lote del nicho (`lote.ts:67-71`) sin el término del rubro (ADR-045). · **Bloquea:** no · **Se resuelve con:** «Respuestas» del issue #67.
- **RF-78** · P3 · ¿El bloque de la pantalla dice título «Carpeta vigilada», descripción «Cada 15 minutos revisamos la carpeta de entrada y creamos o completamos borradores con los archivos que se pueden asociar. Nada se aprueba solo.», interruptor «Revisar la carpeta de entrada», campo «Carpeta de entrada» (ayuda «Ruta dentro de la carpeta de la empresa.»), botón «Guardar» y aviso de éxito «Carpeta vigilada guardada»? · **Bloquea:** no · **Se resuelve con:** «Respuestas» del issue #67; plan de cierre §4 («Pantallas nuevas con los componentes existentes»).
- **RF-80** · P1 · ¿Los textos de S7 quedan así? · **Bloquea:** no · **Se resuelve con:** el responsable en la revisión del PR (issue.md, Notas: «se resuelve con el supuesto más simple, escrito en la spec»).
- **RF-80** · P2 · ¿El correo de la mañana va a quien marcó cada operación (S6) o a los admins de la empresa, como el resumen mensual? · **Bloquea:** no · **Se resuelve con:** Spec RF-80 (no lo dice); queda S6.
- **RF-81** · P1 · ¿El mantenedor Notarías lleva más datos que nombre y correo (notario, dirección, teléfono)? · **Bloquea:** no · **Se resuelve con:** S1; agregar campos después no cambia el envío.
- **RF-81** · P2 · ¿Se adjunta la escritura en Word (S2) o en PDF? · **Bloquea:** no · **Se resuelve con:** S2 y la tabla «por confirmar».
- **RF-82** · P1 · ¿Se excluyen también números, porcentajes o identificadores (plazo, tasa, rol de avalúo, N° de operación)? RF-82 solo nombra RUT, montos, fechas, nombres, deslindes y superficies · **Bloquea:** no · **Se resuelve con:** S3; sumar una clave a `equivalences.exclude` del pack no cambia el núcleo.
- **RF-82** · P2 · ¿Hace falta una pantalla para ver, editar o borrar las equivalencias guardadas? · **Bloquea:** no · **Se resuelve con:** S5; hoy una aceptada solo se reemplaza por otra (C9).
- **RF-82** · P3 · ¿Un registro de `equivalencias` debe vencer con la retención de la empresa (RF-75)? · **Bloquea:** no · **Se resuelve con:** riesgo de datos de §6; hoy se borra con la baja de la empresa (C13).
- **RF-43** · BLOQUEADA: decisión de producto — ¿Cómo se reanuda un plan pagado con Flow, si su API no deshace `subscription/cancel` con `at_period_end=1` (RF-43) y la batería de RF-18 exige que `reanudar` llame al proveedor? · **Bloquea:** sí
- **RF-43** · P0 · La del encabezado (opciones A, B, C o D) · **Bloquea:** sí · **Se resuelve con:** Spec §1.10 (líneas 143-144), RF-24 y RF-43; `contrato.test-kit.ts:133-147`; referencia de Flow :36-55.
- **RF-43** · P1 · ¿Se mantiene `external_subscription_id` = id de la empresa aunque la referencia lo diga «único por comercio»? · **Bloquea:** no (se sigue la Spec y va a la tabla) · **Se resuelve con:** Spec RF-43 y referencia :46.
- **RF-43** · P2 · ¿La suscripción se crea en `iniciar` (S1) o en la vuelta, como el diseño §9.4? · **Bloquea:** no (S1: en `iniciar`, sin tocar el handler) · **Se resuelve con:** diseño :369, `contratar.ts:66-70` y `api/handler.ts:290-294`.
- **RF-44** · BLOQUEADA: decisión de producto — ¿Un pago de Lemon Squeezy (cobrado en USD por la variante, sin IVA chileno) queda como cobro en USD con la batería de RF-18 ajustada para ese adaptador, o como cobro en CLP por el total con IVA del plan? · **Bloquea:** sí
- **RF-44** · P0 · La del encabezado (opciones A, B o C) · **Bloquea:** sí · **Se resuelve con:** Spec RN-05, RF-18, RF-44 y RF-57; `contrato.test-kit.ts:86-89` y `:116`.
- **RF-44** · P1 · Con la opción A, ¿un plan con variante de Lemon Squeezy y sin `precioMensual` se contrata por Lemon Squeezy o sigue a cobro manual («A convenir», RN-07)? · **Bloquea:** no (S4: sigue a manual) · **Se resuelve con:** Spec RN-07 y RF-44.
- **RF-44** · P2 · ¿El perfil de un cliente de Lemon Squeezy sigue pidiendo giro y comuna? · **Bloquea:** no (S2: sí, solo cambia el RUT) · **Se resuelve con:** Spec RF-19 y RF-44.
- **RF-44** · P3 · ¿`precioUsd` se muestra en `/precios` (RF-42) y en Plan y facturación (RF-39) cuando el proveedor es Lemon Squeezy? · **Bloquea:** no (S3: no se muestra en esta tanda) · **Se resuelve con:** Spec RF-39, RF-42 y RF-44.
- **INT-1** · P1 · `01-spec-RF-76.md` C17 exige que `git diff origin/dev...HEAD -- capabase_core/src/tareas/tareas.ts` salga vacío, pero `01-spec-RF-80.md` §4 suma `noche` a ese archivo en el mismo PR: el auditor lo marcaría FALLA. ¿Se reescribe RF-76 · C17 como «`TAREAS` no suma ninguna tarea de RF-76», que C15 de aquí ya mide? · **Bloquea:** no · **Se resuelve con:** el director relanza el redactor de RF-76, o el auditor lee RF-76 · C17 por C15 (técnico; Spec §1.15 RF-76 no pide nada de `TAREAS`).
- **INT-1** · P2 · `01-spec-RF-78.md` C22 exige que `git diff origin/dev...HEAD -- … 'capabase_core/src/api'` salga vacío, pero RF-76, RF-77, RF-80, RF-81 y RF-82 tocan `capabase_core/src/api/` en el mismo PR. ¿Se reescribe RF-78 · C22 como «RF-78 no suma filas a `RUTAS`» (C15 de aquí fija la lista final) más el `git diff` de los `package.json` y el lockfile? · **Bloquea:** no · **Se resuelve con:** el director relanza el redactor de RF-78 (técnico).
- **INT-1** · P3 · Con la empresa conectada a OneDrive o Google Drive, ¿la carpeta de entrada de RF-78 se lee en esa carpeta externa o en la interna? `01-spec-RF-78.md` S2 la lista «por el conector de RF-77», pero el contrato de RF-77 solo escribe y consulta un nombre, y su §3 NO deja el listado a RF-78. Además, el permiso de Google `drive.file` (`01-spec-RF-77.md` S4, «permiso mínimo») no ve los archivos que deja el cliente. Supuesto de la tanda: la carpeta vigilada lee la interna (las pruebas de RF-78 solo usan `interna`), y esta spec no la prueba con una carpeta externa (§3 NO) · **Bloquea:** no · **Se resuelve con:** «Respuestas» del issue #67; Spec §1.15 RF-77 («permiso mínimo») y RF-78 («la carpeta de entrada elegida»).
- **INT-1** · P4 · `01-spec-RF-80.md` no suma el rótulo de `resumen_noche` a `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts`. Las preferencias lo mostrarían como «Resumen noche», y no con su asunto «Resultado de la noche» como los demás eventos (RF-77 y RF-78 sí lo suman). ¿Se agrega a la spec de RF-80? · **Bloquea:** no · **Se resuelve con:** el director relanza el redactor de RF-80 (técnico; Spec RF-30: texto fijo de cada aviso).
