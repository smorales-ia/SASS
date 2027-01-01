# Recepción · tarea 108 · Lectura con IA: no perder datos por respuestas cortadas ni documentos largos

- **Interfaz:** APP
- **Tipo:** fix · **Scope:** fabrica-saas-documental

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-65 | 195 (§1.13) · 1 | Origen y confianza por dato: un dato leído por IA o por el lector local guarda su origen. Sin ⚠. |
| RF-68 | 203 (§1.14) · 1 | Cotejo: un dato se da por no encontrado solo después de mirar todo el documento. Sin ⚠. |
| RF-45 | 159 (§1.11) · 1 | **Citado por el issue pero no corresponde**: RF-45 es «Archivos servidos sin riesgo», no lectura con IA. Ver Dudas. |
| ADR-013 | `docs/brain/decisiones/ADR-013-gateway-ia-y-lector-local.md` | Gateway compatible con OpenAI (OpenRouter por defecto); sin clave, lector local (C7). Vigente. |
| RO-86 | `docs/brain/reglas/comandos.md` | Fixtures desde `muestras/`, nunca `idea_base/`. |
| RO-99 | `docs/brain/reglas/tests.md` | Un cambio que solo agrega no rompe pruebas viejas. |

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| `capabase_core/src/ai/gateway.ts` | existe | Tope `max_tokens` fijo en 8000 (l. 83); `temperature` siempre enviada (l. 82); reintento sin `response_format` (l. 110); no mira `finish_reason`. |
| `capabase_core/src/ai/prompts.ts` | existe | `docsXml` (l. 13) arma los documentos que van al modelo; el tope de 60.000 caracteres lo redactor debe confirmarlo aquí. |
| `capabase_core/src/engine/capabase.ts` | existe | Usa `gateway.chat` (l. 3516 y 3793); reintento por grupos y lector local por grupo. Ruta de riesgo alto. |
| `capabase_core/test/` | existe (carpeta) | Pruebas con proveedor simulado, sin red (C1 a C7). Archivo nuevo a crear, p. ej. `ai-gateway.test.ts`. |
| `docs/brain/despliegue.md` | existe | El issue pide que explique `LLM_MAX_TOKENS` y la privacidad del proveedor. |
| `.env.example` | no encontrado (Glob `**/.env.example` sin resultados) | El issue dice que «los `.env.example` explican las variables». Si la spec exige crearlo, es riesgo alto (`.env*`). |

## Riesgo previsible
**alto**: `capabase_core/src/engine/capabase.ts` está en `engine/**`, que la skill `reglas-proyecto` marca como riesgo alto (afecta a todos los nichos). `capabase_core/src/ai/**` por sí solo sería bajo. Cualquier `.env*` que se toque también sube a alto. Ninguna ruta es del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`).

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número | El issue dice que va «después de los issues que tengan reservado ese archivo». No nombra ningún número ni spec. | issue #108, § Notas |

## Dudas
- **RF-45 no corresponde.** El cuerpo del issue lista «RF-45, RF-65, RF-68 (ADR-013)». Según la Spec (línea 159), RF-45 trata de archivos servidos sin riesgo. Supuesto: se usan RF-65 y RF-68 (y ADR-013); el redactor no pide RF-45. Se avisa al responsable para que corrija el issue.
- **Tres pedidos en uno.** Cubre la lectura (tope, reintentos por grupos, troceo de documentos, `temperature`, proveedor sin retención, registro sin texto) y el cotejo por partes. Propuesta si el redactor lo ve grande: partir en A) gateway y reintentos (C1, C2, C4, C5, C6, C7) y B) troceo y cotejo (C3). No bloquea.
- **Intentos máximos por grupo.** El issue lo deja «escrito en la spec». Supuesto: lo fija el redactor con el valor más simple y lo escribe en la spec.
- **Tope de 60.000 caracteres por documento.** Lo afirma el issue. La búsqueda no lo confirmó en `prompts.ts`. El redactor lo verifica antes de escribir la spec.
- **Dónde se explican las variables.** Supuesto: en `docs/brain/despliegue.md` (ya en el índice). No se crea `.env.example` salvo que la spec lo pida. `LLM_MAX_TOKENS` no es secreto: va al panel de Railway; las claves siguen en Doppler (skill `stack-app`).
- **Texto al usuario.** Un error del proveedor o del lector local no nombra modelos ni proveedores en pantalla (skill `reglas-proyecto`, y la interfaz nunca los nombra). El registro sin texto de documentos ni clave (C6) es backend.
- **Fixtures.** Las pruebas usan muestras ficticias de `muestras/` (RO-86), no `idea_base/`.
- Ninguna decisión de producto pendiente: el issue fija el comportamiento y deja al redactor los supuestos simples.
