# Recepción · tarea 152 · Tope de llamadas en el cotejo con IA de documentos muy grandes (#108)

- **Interfaz:** APP
- **Tipo:** feat · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-68 · Cotejo por mutuaria | 212 · 1 (la fila; su sección §1.14 ocupa 207 · 14) | Es el requisito del cotejo que el issue toca. Sin ⚠. |
| RF-65 · Origen y confianza por dato | 204 · 1 (sección §1.13) | Implicada, no nombrada por el issue: el dato que sale del lector local (en vez de la IA) debe conservar su origen. La spec confirma. Sin ⚠. |

El issue no nombra RF ni RN; las filas salen de lo que toca (el cotejo por partes y el respaldo al lector local).

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| capabase_core/src/engine/capabase.ts | existe | Cotejo por partes (el issue cita 4002-4020, 479 y 3392; líneas no verificadas aquí). Aquí va el tope de partes y el paso al lector local sobre el texto completo. |
| capabase_core/src/engine/cotejo.ts | existe | `compareItem` con `ai = null` (el issue cita 20-45): el lector local sobre el texto completo. |
| capabase_core/src/ai/gateway.ts | existe | `parseMaxTokens` (línea 86) es el patrón de validación de `LLM_COTEJO_MAX_PARTES` (inválida o ausente = 10). |
| capabase_core/src/ai/lectura.ts | existe | Partes de 60.000 caracteres (el issue cita la línea 8; la búsqueda del número 60000 no lo encontró, la spec lo confirma). |
| capabase_core/src/ai/prompts.ts | existe | Junta las partes en un solo mensaje (issue 23-31): punto 4 del pedido, confirmar qué pasa si no cabe en el modelo y el respaldo. |
| capabase_core/test/ | existe | Prueba nueva del tope, del respaldo al lector local y del aviso (revisor-codigo lo exige). Las pruebas de la factory no aplican. |
| docs/brain/despliegue.md | existe | Documentar `LLM_COTEJO_MAX_PARTES` y el costo (tabla de variables `LLM_*`, línea 47 ya trae `LLM_MAX_TOKENS`). |

## Riesgo previsible
**alto.** `capabase_core/src/engine/capabase.ts` está en `capabase_core/src/engine/**`, riesgo alto por la skill `reglas-proyecto` (afecta a todos los nichos). No toca rutas de la candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`). La tarea no es de la llave de tanda (la cabecera del issue no trae «Llave de tanda»).

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| ninguno | El issue no deja nada a otro pedido. | issue.md, Cuerpo «Qué se pide» |

## Dudas
- **Aviso del lector local.** El issue pide «un aviso en el resultado de que se usó el lector local por el tamaño», sin texto ni campo. Si el aviso llega a pantalla, su texto tiene que venir de la Spec o del núcleo (skill `reglas-proyecto` §Mensajes, nunca inventado). La spec debe decir en qué campo va y su texto, o marcar que es dato técnico del resultado.
- **Cuándo cae al lector local.** El issue dice «lo que no se encuentra en esas partes». La spec debe fijar si el respaldo corre solo para los datos no hallados en las primeras 10 partes, o también si una parte falla. Se decide por criterio y se escribe como supuesto.
- **Cifras del issue.** 10 partes (≈600.000 caracteres) y ≈US$26 por cotejo son estimaciones del propio issue, no medidas. No bloquean (no hay «Listo cuando» que dependa de una medición fuera de la nube); la spec las cita como supuesto.
- **Punto 4 (lectura).** El issue pide «confirmar» qué pasa con un documento que no cabe. Es verificación del código: la spec la resuelve y la prueba la fija.
- **Sin «Listo cuando» explícito.** Se deriva de los cuatro puntos del pedido (tope, respaldo con aviso, documentación, revisión de la lectura).
- **Líneas del issue.** Las cifras de `capabase.ts` y `lectura.ts` no se verificaron en esta recepción; el redactor las contrasta con el código antes de citarlas.
