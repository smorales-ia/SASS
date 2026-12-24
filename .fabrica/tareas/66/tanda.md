# Tanda #66 · Tanda: cierre 4 · visto bueno, informe final y seguimiento

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 7 · listos 0 · parciales 0 · bloqueados 0 · por hacer 7
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando smorales-ia responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | etapas e informe final | RF-67, RF-71 | sí | spec | — | 0 | — |
| 2 | cotejo por mutuaria | RF-68 | no | spec | — | 0 | — |
| 3 | correo de visto bueno y respuesta | RF-69, RF-70 | no | spec | — | 0 | — |
| 4 | plazos y vencimientos | RF-72 | no | spec | — | 0 | — |
| 5 | seguimiento por enlace | RF-73 | no | spec | — | 0 | — |
| 6 | reportes, registro y eliminación | RF-74, RF-75 | no | spec | — | 0 | — |
| 7 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-67 | 1 | lista | — |
| RF-71 | 1 | lista | — |
| RF-68 | 2 | lista | — |
| RF-69 | 3 | lista | — |
| RF-70 | 3 | lista | — |
| RF-72 | 4 | lista | — |
| RF-73 | 5 | lista | — |
| RF-74 | 6 | lista | — |
| RF-75 | 6 | lista | — |
| INT-1 | 7 | lista | — |

## Preguntas para smorales-ia
- **RF-68** · P1 · ¿Una mutuaria puede agregar al cotejo datos fuera de la lista por omisión de RF-68, o solo elegir dentro de ella? · **Bloquea:** no · **Se resuelve con:** Spec §1.14 RF-68 («Cada mutuaria define qué datos se cotejan») y, mientras tanto, S1 (solo dentro de la lista).
- **RF-68** · P2 · ¿Las 9 claves de la lista por omisión (S1) son las que el abogado entiende por «régimen» y «fiador»? · **Bloquea:** no · **Se resuelve con:** Spec §1.14 RF-68 y `capa_estructura_sass/06-plan-cierre-tandas.md` §5 D («qué revisa en el visto bueno»).
- **RF-72** · P1 · ¿Aceptas estos textos nuevos, que la Spec no fija? Aviso `vencimiento_proximo`: asunto «Una fecha de vencimiento se acerca», cuerpo «La fecha «{plazo}» de «{trabajo}» vence el {fecha}, en {dias} días. Revisa los próximos vencimientos en {enlace}.» (con 1, «en 1 día»; el rótulo en preferencias es el asunto). Errores: «Revisa los plazos: hay una fecha no válida o una fecha agregada sin nombre.» y «Días de aviso no válidos». Operación: título «Plazos y vencimientos», descripción «Fechas con vencimiento de esta operación. Una fecha que no está en los documentos queda vacía.», «Agregar fecha», «Nombre de la fecha», «Fecha», «Quitar», «Guardar plazos» / «Guardando…», aviso «Plazos guardados». Inicio: «Próximos vencimientos», «Fechas que vencen en los próximos 14 días.», «Vence hoy», «Vence el {fecha} · en {n} días», «No hay fechas que venzan en los próximos 14 días.», «No pudimos cargar los vencimientos». Empresa: «Avisos de vencimiento», «Cuántos días antes de cada vencimiento avisamos al responsable de la operación.», «Días de aviso», ayuda «Separados por coma, por ejemplo 7, 1.», error «Escribe de uno a cuatro números entre 1 y 90, separados por coma.», aviso «Días de aviso guardados»; bitácora «plazos editados» y «días de aviso de vencimientos». · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-72 · P1; Spec §1.7 RF-29/RF-30; skill `reglas-proyecto` §Mensajes.
- **RF-72** · P2 · ¿Los topes de S4 (1 a 4 días, entre 1 y 90) y de S8 (20 fechas agregadas) te sirven? · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-72 · P2; Spec §1.14 RF-72 (no fija topes).
- **RF-72** · P3 · ¿Se avisa también el día del vencimiento o cuando ya venció (S5)? Hoy no. · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-72 · P3; Spec §1.14 RF-72.
- **RF-73** · P1 · ¿Aceptas estos textos nuevos, que la Spec no fija? Error público: «Este enlace de seguimiento venció o fue anulado. Pide uno nuevo a quien te lo envió.»; «El enlace no existe». Historia: «enlace de seguimiento creado» y «enlace de seguimiento anulado». Operación: título «Seguimiento por enlace» (nombre de RF-73), descripción «Un enlace de solo lectura con la etapa, las fechas y el próximo paso. No muestra documentos, montos, RUT ni datos de contacto. Vence a los 90 días.», «Crear enlace» / «Creando…», aviso «Enlace creado», etiqueta «Enlace», «Copiar enlace», aviso «Enlace copiado», ayuda «Copia el enlace ahora: no se vuelve a mostrar.», fila «Creado el {fecha} · Vence el {fecha}», «No hay enlaces vigentes.», «Anular», diálogo «¿Anular este enlace?» con «Quien lo tenga dejará de ver el seguimiento. No se puede deshacer.», «Cancelar» y «Anular enlace» / «Anulando…», aviso «Enlace anulado», error de carga «No pudimos cargar los enlaces». Página pública: «Seguimiento de la operación», «Operación {código}», «Etapa actual: {etapa}» («Sin dato» si falta), «Próximo paso: {etapa}», «Inicio: {fecha}», «{etapa} · desde el {fecha}», «Este enlace vence el {fecha}.», «Cargando el seguimiento…», «No pudimos mostrar el seguimiento». · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-73 · P1; skill `reglas-proyecto` §Mensajes.
- **RF-73** · P2 · ¿El enlace muestra también los plazos de RF-72 (nombre y fecha) además de las fechas de las etapas (S4)? Hoy no. · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-73 · P2; Spec §1.14 RF-73 («fechas» sin precisar).
- **RF-74** · P1 · ¿Aceptas estos textos nuevos, que la Spec no fija? Aviso `resumen_mensual`: asunto «Tu resumen mensual» (también su rótulo en preferencias), cuerpo «Este es el resumen de {mes} de {empresa}. Total de {unidad} del mes: {total}. Revisa el detalle en {enlace}.». Error «Mes no válido». Bitácora «reporte exportado» con «{n} filas» / «1 fila». Lista: «Exportar a Excel» / «Exportando…». Vista: título «Reportes», campo «Mes», secciones «Operaciones por mutuaria y etapa», «Tiempo por etapa» y «Datos corregidos por campo», vacío «No hay operaciones creadas en este mes.», error «No pudimos cargar el reporte», tiempos «{n} días» / «1 día». Menú: «Reportes». · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-74 · P1; Spec §1.7 RF-29/RF-30; skill `reglas-proyecto` §Mensajes.
- **RF-74** · P2 · ¿El lector también puede exportar a Excel (S1)? Hoy no. · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-74 · P2; Spec §1.14 RF-74 (no dice quién exporta) · RO-118.
- **RF-74** · P3 · ¿El resumen mensual llega por omisión y cada admin lo apaga (S8), o solo a quien lo encienda? · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-74 · P3; Spec §1.14 RF-74 «a los admins que lo tengan activo» · RF-27.
- **RF-75** · P1 · ¿Aceptas estos textos nuevos, que la Spec no fija? Bitácora: acciones «documento visto», «documento descargado», «lista exportada» (detalle «{n} filas»); título «Bitácora», «Desde», «Hasta», «Buscar», «Filtrar», «Anterior», «Siguiente», «{n} eventos», «No hay eventos con estos filtros.», «No pudimos cargar la bitácora». Error del servidor «Retención no válida»; etiqueta en la bitácora «al vencer la retención». Privacidad: «Qué hacer con las operaciones», «Borrarlas después del plazo», «Anonimizarlas después del plazo», «Conservarlas indefinidamente», «Plazo»; ayuda de borrar «Al vencer el plazo, contado desde la última modificación, se borra la operación con sus insumos, documentos, correos, enlaces y los archivos que la app guardó en tu carpeta.»; de anonimizar «Al vencer el plazo se borra todo eso y se conservan solo fechas, mutuaria, proyecto y tiempos de cada etapa.»; de indefinida «Las operaciones se conservan hasta que las borres.»; y el diálogo de borrar de C22. · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-75 · P1; skill `reglas-proyecto` §Mensajes.
- **RF-75** · P2 · ¿Se registra cada acceso aunque se repita (una imagen que se vuelve a mostrar deja otra línea) o se agrupan los repetidos de la misma persona y documento en unos minutos? Hoy, cada uno. · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-75 · P2; Spec §1.14 RF-75.
- **RF-75** · P3 · ¿Las empresas que ya existen pasan a 24 meses o conservan su plazo (S8)? Hoy lo conservan. · **Bloquea:** no · **Se resuelve con:** `issue.md` §Respuestas RF-75 · P3; plan §4 «Retención».
- **INT-1** · P1 · ¿Qué hecho registrado mueve solo cada etapa: el correo de visto bueno cotejado → «En visto bueno», la respuesta enviada → «Visto bueno dado» si todo calza o «Con reparos» si no, la carátula guardada → «En el Conservador» y el informe definitivo → «Informe final listo»? Hoy ninguno: las cambia la persona (S3). · **Bloquea:** no · **Se resuelve con:** Spec §1.14 RF-67 («La etapa solo avanza por un hecho registrado o por una persona»); `01-spec-RF-67.md` §3 NO, `01-spec-RF-70.md` S8 y `01-spec-RF-71.md` §6.
- **INT-1** · P2 · ¿La línea de bitácora de la exportación a Excel dice «reporte exportado» (`01-spec-RF-74.md` C4) o «lista exportada» (`01-spec-RF-75.md` C5)? Las dos están en el bloque 6 y no pueden cumplirse juntas; C4 de aquí acepta cualquiera de las dos, pero exige una sola línea. · **Bloquea:** no (para esta spec; el bloque 6 necesita la respuesta) · **Se resuelve con:** Spec §1.14 RF-75 («registra también … exportar documentos»), sin texto fijo; skill `reglas-proyecto` §Mensajes.
- **INT-1** · P3 · ¿El aviso del visto bueno recibido (`trabajo_listo`, RF-69 · S6) va al responsable asignado de RF-67, como el de vencimientos (RF-72 · S3), o a quien creó la operación, como dice hoy su spec? · **Bloquea:** no · **Se resuelve con:** Spec §1.14 RF-69 («se avisa», sin destinatario) y RF-67 («responsable asignado»).
