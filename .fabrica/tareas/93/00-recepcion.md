# Recepción · tarea #93 · Escritura: no cortar textos largos ni generar sin una persona de la operación

**Interfaz:** APP (`interfaces`, capítulo de Spec 1)
**Tipo:** fix (etiqueta `bug`) · **Scope:** fabrica-saas-documental
**Carril previsto:** completo (toca código de `capabase_core/` y, probablemente, de `capausuario_nicho_juridico/`)

## Requisitos

| Requisito | Qué dice (en una línea) | Mapa de la Spec | Nota |
|---|---|---|---|
| RN-10 | La escritura sale solo de una matriz vigente de la mutuaria de la operación; sin matriz, no se genera nada | línea 182 (§1.13), 1 línea | Relacionado con la regla de matriz que el pedido pide reforzar |
| RF-59 | Segundo comprador: mismos datos y reglas que el primero; la plantilla de ejemplo, el cotejo, el informe y los nombres de archivo lo consideran | línea 189 (§1.13) | Citado por el issue; el pedido solo lo toca si el segundo comprador entra en el aviso (C4) |
| RF-61 | Mantenedores completos (bancos, apoderados, proyectos) | línea 191 (§1.13) | **No describe el cambio pedido.** Ver Dudas |

Requisitos implícitos sin fila propia en la Spec (ver Dudas): RF-60 (fiador, mandatario y personas con su texto en la escritura, línea 190) y RF-58 (validación de etiquetas al subir la matriz, línea 188). Ningún ⚠ en el mapa para estos IDs.

Criterios del issue (C1..C6) son la base de la spec: límite de `longtext` a 30.000 con 400 que nombra el campo, aviso de persona sin etiqueta en la matriz al revisar y al generar, y compatibilidad con operaciones guardadas antes.

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `capabase_core/src/engine/values.ts` | existe | línea 46: `case "longtext": return s.slice(0, 4000);` es el corte silencioso que el pedido quita |
| `capabase_core/src/types.ts` | existe | tipo `longtext` (línea 14); el límite nuevo y su 400 se declaran aquí o en el motor |
| `capabase_core/src/engine/cross-check.ts` | existe | trata `longtext` en la validación cruzada (línea 24) |
| `capabase_core/src/plantillas/matrices.ts` | existe | `missingTags`/`extraTags` (líneas 136-141) y el mensaje `sinMatriz` (línea 22): base para el aviso de persona sin etiqueta |
| `capabase_core/src/render/docx.ts` | existe | generación del Word; el aviso debe impedir crear el documento |
| `capabase_core/src/api/handler.ts` y `capabase_core/src/api/rutas.ts` | existen | ruta que responde 400 con campo, largo y máximo; la fila de la ruta y su sesión/rol deben quedar como exige RO-118 |
| `capausuario_nicho_juridico/lib/pack.ts` | existe | el pack declara qué grupos son personas que no pueden faltar (el pedido lo pide por pack, sin términos del rubro en el núcleo) |
| `capabase_core/test/matrices.test.ts` | existe | prueba de etiquetas de matriz (C3, C4, C5) |
| `capabase_core/test/integracion-escritura.test.ts` | existe | prueba de generación completa (C1, C5) |
| Formulario de la operación (pantalla que muestra el 400 sin perder lo escrito) | **no ubicado** | el redactor debe ubicar la pantalla del nicho jurídico antes de fijar la lista; no se supone una ruta |

Ningún archivo nuevo previsto; si la spec crea un test nuevo, va en `capabase_core/test/` y no se sube a `*.check.mjs`.

## Riesgo previsible

- Toca `capabase_core/src/engine/values.ts` y `capabase_core/src/api/**`: según la skill `reglas-proyecto`, `engine/**` y `api/**` son **riesgo alto** (afectan a todos los nichos). Lo nombro para el revisor-riesgo.
- Toca la capa de servidor (`app/api/**` o `api/**`): riesgo medio por la referencia; el juicio final es del revisor-riesgo.
- Ninguna ruta del candado por agente (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`) aparece en el alcance previsto.
- Datos: el pedido usa solo ficticios (fiador «ficticio» de C3). No hay datos de clientes en el issue; no hubo adjuntos.

## Pedidos hermanos

Ninguno. El cuerpo del issue no nombra otro pedido ni otro número, y no remite a «otro pedido» ni a «pedido k». No busqué más allá del issue y de los ADR que cita (ADR-045 es de la interfaz del nicho genérico y no lo remite a otro pedido).

## Dudas

1. **Los RF citados no describen el cambio.** El issue pide RF-59, RF-61 y RN-10. RF-61 (mantenedores completos) no tiene nada que ver con el límite de texto ni con la persona faltante. El redactor debe decidir si la pieza del fiador/mandatario se apoya en RF-60 o en RN-10, o si la Spec le falta un RF nuevo. Responsable: `smorales-ia` (no bloquea: el issue trae criterios C1..C6).
2. **Límite de 30.000 caracteres:** la Spec no fija ningún largo para `longtext`; hoy el código corta a 4.000 (`values.ts:46`). El pedido lo fija en 30.000. Lo tomo como requisito del issue, no como decisión de producto, y la spec lo escribe como supuesto explícito.
3. **Aviso de persona sin etiqueta («La operación tiene fiador, pero la matriz no lo incluye…»):** el texto viene literal en el issue, así que es canónico para la pantalla y no se inventa. Pero la Spec no tiene RF que obligue a bloquear la generación por esto; RF-58 solo dice que al subir una matriz se muestran las etiquetas que faltan. Queda para la spec como criterio del issue.
4. **Pantalla del formulario** (el que muestra el 400 sin perder lo escrito): no ubicada en esta recepción. El redactor la busca con Glob antes de fijar la lista de archivos.
5. **Partir el pedido:** el issue mezcla dos cosas (límite de texto y revisión de personas). Si el responsable prefiere una RF por tarea, conviene partir en dos: (a) límite de `longtext`; (b) aviso de persona sin etiqueta. Se construye como está, salvo que `smorales-ia` lo pida.

No hay `BLOQUEADO`: el issue es claro en lo que pide y los criterios C1..C6 bastan para la spec.
