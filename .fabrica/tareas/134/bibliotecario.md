# Bibliotecario · tarea 134 (borrador para el barrido, no es una decisión)

| ítem | firma | ¿existe? (o alias de) | destino propuesto (escalera) | evidencia (captura:línea) |
|---|---|---|---|---|
| redactor-spec-01 (media, factory) | `factory/pedido-de-cambiar-la-spec-sin-quien-la-escriba` | No: nueva | Bitácora (entrada de #134) + buzón de salida, firma `enviada` (trae síntoma, causa y prevención). Sin RO ni issue pedido: es copia | `aprendizajes/01-redactor-spec.json:28-48` |
| director-02 (media, factory) | `candado/spec-no-editable-por-la-factory` | Alias de la anterior (mismo hecho; `candado` no es dominio del esquema) | Sumar como ocurrencia de la misma lección; un solo pedido en el buzón | `aprendizajes/09-director.json:30-43` |
| director-01 (baja, factory) | `disparo/issue-decision-de-producto` | No: nueva, sin alias | `captura` + línea en la bitácora. Aún no va al buzón: faltan síntoma, causa y prevención | `aprendizajes/09-director.json:16-29` |
| redactor-spec-02 (media, proyecto) | `spec/respuestas-sin-volver-a-la-spec` | Sí (`captura`; #134 es el issue de su pedido del 2026-12-08) | Sumar ocurrencia. Sin pedido nuevo. Duda para smorales-ia (abajo) | `aprendizajes/01-redactor-spec.json:49-63` |
| redactor-spec-03 (media, proyecto) | `spec/reglas-de-issues-posteriores-sin-spec` | Alias de `spec/respuestas-sin-volver-a-la-spec` (su destino ya anota decisiones de #63, #90 y #92); cerca de `spec/suscripcion-viva-sin-definicion` | Sumar ocurrencia; anotar RF-21, RF-23 y RF-24 en el destino | `aprendizajes/01-redactor-spec.json:64-79` |

## Duda para smorales-ia
- Respondiste que sí a actualizar la Especificación (#134), pero la fábrica no puede escribir ese documento. La tarea quedó detenida con los textos listos en §5 de `.fabrica/tareas/134/01-spec.md`: ¿los aplicas tú fuera de la fábrica, o prefieres otra vía?

## Notas para el barrido
- Búsqueda en `docs/brain/`, bitácora, `CLAUDE.md`, skills y `.fabrica/brain/`: ninguna regla dice por dónde entra un cambio a la Spec ni qué hacer con un issue de decisión disparado. Solo consta que está cerrada y es riesgo alto (`.claude/hooks/candado.mjs:107`, `.claude/agents/constructor.md:50`, `referencia.md:171`).
- Antecedente: el pie del issue ya decía «No le pongas `fabrica` hasta que la decisión esté en la Spec» (`issue.md:26`) y aun así se disparó. El aviso invita además a esperar que alguien la escriba sin decir quién. El check (recepción o `issue.mjs revisar`) es de la fábrica: no se toca en esta copia.
- `spec/respuestas-transversales-en-tanda` (#18) es otro tema; no suma aquí.

## Capturas inválidas
- Ninguna según `validarCaptura` (`00-recepcion.json`, `01-redactor-spec.json`, `09-director.json`).

## `lecturas.no_encontrado`
- `00-recepcion.json:19-25`: por dónde entran a la Spec las respuestas de un issue fuera de una tanda.
- `01-redactor-spec.json:19-25`: quién escribe la Spec cuando se pide que lo haga una tarea de la fábrica.
- Son la misma pregunta. Candidato (carril reglas): fila en `docs/brain/INDICE.md` («los agentes no la escriben») y pregunta en `docs/brain/pruebas/bateria-ciega.json` (con `ambito`). Sin tocar archivos de la fábrica.
