# ADR-009 · Plantilla fija y plantilla dinámica

- **Fecha:** 25-nov-2026 · **Decidió:** el responsable · **Estado:** vigente
- **Origen:** caso del primer cliente jurídico (la escritura nunca se redacta con IA)

**Decisión.**
- `mode: "fixed"`: Word con etiquetas docxtemplater (o `renderBlocks`); mismos datos → mismo texto, verificable por la
  huella `hash` de cada salida. La IA solo lee datos. Para corregir, se corrigen los datos y se genera de nuevo.
- `mode: "dynamic"`: la IA redacta un borrador; sin clave de IA, borrador extractivo local. Siempre lleva el aviso de
  borrador que requiere revisión humana.
- Cada organización puede subir su propia plantilla Word (su matriz); se valida antes de aceptarla.

**Consecuencias.** Ninguna pantalla de una plantilla fija ofrece redactar con IA ni "otra versión con instrucciones".
