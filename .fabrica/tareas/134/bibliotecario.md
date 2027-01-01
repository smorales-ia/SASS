# Bibliotecario · tarea 134 (borrador para el barrido, no es una decisión)

| ítem | firma | ¿existe? (o alias de) | destino propuesto (escalera) | evidencia (captura:línea) |
|---|---|---|---|---|
| director-01 (baja, factory) | `disparo/issue-decision-de-producto` | No: nueva, sin alias. `disparo/etiqueta-quitada-y-repuesta` es otro caso. `Grep` en `docs/brain/`, bitácora, `CLAUDE.md`, skills y brain de la fábrica: ninguna regla lo dice | `captura` (+ línea en la entrada de bitácora de #134). Va al buzón, no a issue pedido ni RO (esto es una copia). Aún no se envía: faltan síntoma, causa y prevención | `aprendizajes/09-director.json:17-28` |

## Notas para el barrido
- Relacionado, sin sumar ocurrencia (ningún ítem la trae): `spec/respuestas-sin-volver-a-la-spec`. #134 es el issue de su pedido (`decision-de-producto`, 2026-12-08). Sigue sin respuesta y la tarea quedó `bloqueada` en recepción (`00-recepcion.md:1`).
- Antecedente: el pie del issue ya decía «No le pongas `fabrica` hasta que la decisión esté en la Spec» (`scripts/fabrica/issues-pedidos.mjs:107`, `issue.md:26`) y aun así se disparó. El aviso escrito no bastó; el check sería de la fábrica.
- `09-director.json:25` usa `destino_sugerido: "codigo"`, que no está en la lista del esquema (`test`, `hook`, `check_ci`…). `validarCaptura` la da por válida, así que se incluye.

## Capturas inválidas
- Ninguna según `validarCaptura` (`00-recepcion.json` y `09-director.json`).

## `lecturas.no_encontrado`
- `00-recepcion.json:19-24`: «¿Por dónde entran al Spec las respuestas que el responsable deja en un issue?». Buscó en `docs/brain/INDICE.md` y en la plantilla `00-recepcion.md`.
  - Hallado en parte: `.claude/skills/fabrica/referencia.md:101` y `SKILL.md:328-336` (la spec de la tarea se rehace con `respuestas: issue.md`); el pie del issue pedido dice que la decisión entra primero a la Spec. No hallé quién la escribe fuera de una tarea.
  - Candidato (carril reglas): fila en `docs/brain/INDICE.md` y pregunta en `docs/brain/pruebas/bateria-ciega.json` (con `ambito`). No tocar los archivos de la fábrica.
