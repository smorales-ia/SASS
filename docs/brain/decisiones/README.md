# Decisiones del proyecto (ADR)

Una decisión por archivo: `ADR-nnn-<slug>.md`. Las decisiones de la fábrica viven aparte, en
`.fabrica/brain/decisiones/` (DF-nnn), y llegan solas con cada actualización de la fábrica.

| ADR | Decisión | Fecha |
|---|---|---|
| [001](ADR-001-nucleo-y-packs.md) | Un SaaS = núcleo `capabase_core` + pack declarativo + capa visual por nicho | 25-nov-2026 |
| [002](ADR-002-plantilla-fija-y-dinamica.md) | Dos modos de plantilla: fija (la IA solo lee) y dinámica (borrador redactado) | 25-nov-2026 |
| [003](ADR-003-revision-humana-sin-invencion.md) | Revisión humana obligatoria configurable y nada inventado (`______`) | 25-nov-2026 |
| [004](ADR-004-gateway-ia-y-lector-local.md) | Gateway de IA compatible con OpenAI y lector local sin IA de respaldo | 25-nov-2026 |
| [005](ADR-005-adaptadores-de-persistencia.md) | Persistencia, archivos e IA detrás de interfaces intercambiables | 25-nov-2026 |
| [006](ADR-006-adopcion-de-la-fabrica.md) | El proyecto usa la fábrica copiando lo esencial y mantiene su propio cerebro | 25-nov-2026 |
