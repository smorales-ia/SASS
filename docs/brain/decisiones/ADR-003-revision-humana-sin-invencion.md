# ADR-003 · Revisión humana y nada inventado

- **Fecha:** 25-nov-2026 · **Decidió:** el responsable · **Estado:** vigente

**Decisión.**
- Cada plantilla declara `review`: `required` (se detiene a revisar), `optional` o `none`.
- Los campos `humanReview` (criterio profesional) siempre exigen confirmación explícita; también los de confianza baja
  y los obligatorios vacíos. El motor rechaza aprobar si falta confirmar algo o hay errores de validación.
- Lo que no está en los documentos queda vacío y marcado; en el Word sale `______`. La cita de la IA se coteja con el
  texto fuente y, si no aparece, baja la confianza.
- Cada corrección queda versionada (quién, cuándo, de qué a qué) y cada trabajo guarda su bitácora.

**Consecuencias.** Nada se genera, entrega ni envía sin la aprobación de una persona.
