# Bibliotecario · tarea 151 · modo tarea (borrador para el barrido, no es una decisión)

| Ítem | Firma | ¿Existe? (o alias de) | Destino propuesto (escalera) | Evidencia |
|---|---|---|---|---|
| recepcion-01 | `proyecto/textos-legales-pendientes` | Alias de `spec/texto-legal-plazos-humanos` (captura, con issue pedido AA7; ya reúne `producto/textos-legales-pendientes-de-responsable`) | Sumar la ocurrencia, sin texto nuevo. Las dos preguntas (definir «no disponible»; texto de la Ley 21.719) son de #151: se responden en su bloqueo, sin otro issue pedido | `aprendizajes/00-recepcion.json:31-44` |

Notas para el barrido:
- La evidencia de recepcion-01 cita `issue.md:24` (es el punto 6, Precios); la devolución está en `issue.md:21` y la Ley 21.719 en `issue.md:25`.
- `issue.md:21` trae su propia salida («o quitar la parte proporcional si no se puede definir»): contrastar si esa pregunta hacía falta (FA-189).

## Capturas inválidas (se saltan)
- `aprendizajes/09-director.json` (director-01), según `.fabrica/aprendizajes.schema.json`:
  - `resumen` tiene 501 caracteres (máximo 200).
  - `reglas_relacionadas` trae `DF-111` y `FA-189`, que no cumplen el patrón (solo RO, ADR, CI, RN, RF, D).
- Si el director la corrige antes del barrido: `director/bloqueo-parcial-en-recepcion` no está en el libro mayor ni en el buzón.
  Ya lo cubre en parte FA-189 (`.fabrica/brain/reglas.md:80`); chocan con ella `.claude/skills/fabrica/SKILL.md:36-37` y
  `.claude/agents/recepcion.md:44`. Alcance `factory`: para ir al buzón le faltan `sintoma`, `causa_raiz` y `prevencion`.

## `lecturas.no_encontrado` (`aprendizajes/00-recepcion.json:19-28`)
- «¿Qué archivo de prueba es el de #115?»: `docs/brain/INDICE.md:49` nombra solo `lib/legal.test.ts`; también existe
  `capausuario_nicho_juridico/legal.test.ts` (textos de #64). Candidato: completar la fila del índice y una pregunta de batería.
- «¿Redacción literal de la Ley 21.719 vigente desde el 1-dic-2026?»: no se halló en el brain; el texto actual está en
  `capausuario_nicho_juridico/lib/legal.ts:249`. Es dato que debe dar `<responsable>`: candidata a pregunta cuando él la responda.
