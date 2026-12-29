# Bibliotecario · tarea #82 · borrador para el barrido (no decide nada)

Tarea bloqueada en spec, 0 vueltas. Copia de la fábrica (`es_fabrica: false`). Ninguna firma propuesta existe tal cual
en el libro mayor ni en sus alias.

| Ítem | Firma propuesta | ¿Existe? (o alias de) | Destino propuesto (escalera) | Evidencia (captura:línea) |
|---|---|---|---|---|
| redactor-spec-01 · aviso con correo a un tercero contra la política de privacidad | `spec/privacidad-envio-a-tercero` | Alias de `texto-legal/promesa-que-el-nucleo-no-cumple`: la regla ya está en `reglas-proyecto` §Mensajes (línea 34) | Sumar ocurrencia sin texto nuevo y sin fuga (la spec lo frenó antes de construir); cuenta como regla aplicada. La decisión sigue en el issue | 01-redactor-spec.json:29 |
| redactor-spec-02 · el aviso de conversión no tiene RF en la Spec | `spec/requisito-sin-rf` | No (0 coincidencias de «embudo» en `docs/_md`) | Decisión de producto ya preguntada en el bloqueo: solo historia, sin issue pedido nuevo | 01-redactor-spec.json:51 |
| recepcion-01 · el pedido nombra §1.10 como pantallas y son proveedores de pago | `spec/cita-del-pedido-no-coincide` | No (distinta de `spec/cita-linea-issue-envejece`, que es por líneas corridas) | captura (costo bajo, 1 tarea) | 00-recepcion.json:31 |
| redactor-spec-03 · el pedido cita RN-09 con un contenido que no es el suyo | `spec/cita-del-pedido-no-coincide` | Se funde con la fila anterior (misma causa: cita de memoria). El tipo `dato_brain_falso` no aplica: el dato errado está en el issue, no en el brain | captura, una sola ocurrencia por la tarea | 01-redactor-spec.json:68 |
| redactor-spec-04 · el nicho genérico no guarda `privacidadAceptadaEn` | `spec/privacidad-sin-fecha-generico` | No | Solo historia: supuesto a resolver cuando se rehaga la spec | 01-redactor-spec.json:83 |

## Capturas inválidas (se saltan)
- `09-director.json`: no cumple `.fabrica/aprendizajes.schema.json`. `items[0].resumen` e `items[1].resumen` pasan el largo
  máximo, e `items[0].reglas_relacionadas[0]` = `DF-037` no calza con el patrón admitido. Sus dos ítems no se enrutan.
  Para el barrido: `director-02` trata lo mismo que `redactor-spec-01`; `director-01` (etiqueta de disparo quitada y
  repuesta, alcance `factory`) queda sin recoger y, sin síntoma ni causa, tampoco podría ir al buzón.

## `lecturas.no_encontrado`
- 00-recepcion.json:23 · diseño del lado del embudo (§9): está en otro repositorio (`smorales-ia/sitio_embudo_venta`).
  `docs/brain/trabajo-con-el-responsable.md:60` nombra ese repo, pero no ese documento. Candidata: una línea en el índice.
- 01-redactor-spec.json:21 · «un envío de datos personales a un tercero nuevo exige revisar la política de privacidad»:
  `reglas-proyecto` §Mensajes solo lo dice al revés. Candidatas (carril reglas): ampliar esa línea con «y todo envío nuevo a
  un tercero se contrasta con `lib/legal.ts` y `PRIVACIDAD.md`», y una pregunta para `docs/brain/pruebas/bateria-ciega.json`.
