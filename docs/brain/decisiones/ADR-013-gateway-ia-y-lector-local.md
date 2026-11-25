# ADR-013 · Gateway de IA y lector local

- **Fecha:** 25-nov-2026 · **Decidió:** el responsable · **Estado:** vigente

**Decisión.**
- La IA se usa por un gateway compatible con la API de OpenAI (OpenRouter por defecto): `LLM_BASE_URL`, `LLM_API_KEY`,
  `LLM_MODEL`, `LLM_MODEL_FAST`, `LLM_MODEL_PRECISE`. Cambiar de modelo es cambiar una variable.
- Sin clave, el núcleo usa su lector local (rótulo → valor en texto y planillas) y borradores extractivos: el sistema
  funciona desde el día uno y sirve de respaldo si la IA falla.
- La interfaz nunca nombra modelos ni proveedores: solo niveles Rápido, Equilibrado y Máxima precisión.

**Consecuencias.** Documentos con tablas en columnas o escaneados necesitan la IA activada; el lector local lo dice.
