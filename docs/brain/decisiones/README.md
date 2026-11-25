# Decisiones del proyecto (ADR)

Una decisión por archivo: `ADR-nnn-<slug>.md`. Las decisiones de la fábrica viven aparte, en
`.fabrica/brain/decisiones/` (DF-nnn), y llegan solas con cada actualización de la fábrica.

**Numeración:** las del proyecto van desde la **901**. Un DF de la fábrica lleva el número de la decisión de la que
salió en su proyecto de origen, así que un ADR propio con ese mismo número se leería como su fuente (el cerebro de la
fábrica exigiría una línea «→ DF-nnn» y el gate fallaría). El rango 900 no choca con los DF.

| ADR | Decisión | Fecha |
|---|---|---|
| [901](ADR-901-nucleo-y-packs.md) | Un SaaS = núcleo `capabase_core` + pack declarativo + capa visual por nicho | 25-nov-2026 |
| [902](ADR-902-plantilla-fija-y-dinamica.md) | Dos modos de plantilla: fija (la IA solo lee) y dinámica (borrador redactado) | 25-nov-2026 |
| [903](ADR-903-revision-humana-sin-invencion.md) | Revisión humana obligatoria configurable y nada inventado (`______`) | 25-nov-2026 |
| [904](ADR-904-gateway-ia-y-lector-local.md) | Gateway de IA compatible con OpenAI y lector local sin IA de respaldo | 25-nov-2026 |
| [905](ADR-905-adaptadores-de-persistencia.md) | Persistencia, archivos e IA detrás de interfaces intercambiables | 25-nov-2026 |
| [906](ADR-906-adopcion-de-la-fabrica.md) | El proyecto usa la fábrica copiando lo esencial y mantiene su propio cerebro | 25-nov-2026 |
