"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../ui/accordion";

const PREGUNTAS = [
  {
    id: "fin-prueba",
    pregunta: "¿Qué pasa al terminar la prueba?",
    respuesta:
      "Tu cuenta queda en solo lectura: puedes ver y descargar tus documentos. No borramos nada por el término de la prueba. Para seguir generando documentos, eliges un plan.",
  },
  {
    id: "cambiar-plan",
    pregunta: "¿Puedo cambiar de plan?",
    respuesta: "Sí. El cambio rige desde tu próximo período y no se cobran diferencias.",
  },
  {
    id: "como-pago",
    pregunta: "¿Cómo pago?",
    respuesta:
      "Con tarjeta, en la página segura de nuestro procesador de pagos. Si prefieres transferencia, escríbenos y la coordinamos. Cada pago tiene su factura y no guardamos datos de tu tarjeta.",
  },
  {
    id: "cancelar",
    pregunta: "¿Puedo cancelar?",
    respuesta: "Sí, cuando quieras. Tu plan sigue activo hasta el final del período pagado.",
  },
] as const;

/** Una pregunta frecuente con su respuesta */
export interface PreguntaFrecuente {
  pregunta: string;
  respuesta: string;
}

/**
 * Preguntas frecuentes en un acordeón que deja abrir varias a la vez. Sin `preguntas`, las cuatro de la página de
 * precios; la portada de venta pasa las del pack (RF-53).
 */
export function PreguntasFrecuentes({ preguntas }: { preguntas?: PreguntaFrecuente[] } = {}) {
  const items = preguntas ? preguntas.map((p, i) => ({ id: `pregunta-${i}`, ...p })) : PREGUNTAS;
  return (
    <section aria-labelledby="preguntas-frecuentes-titulo" className="grid gap-6 border-t pt-12 lg:grid-cols-[1fr_2fr] lg:gap-12">
      <h2 id="preguntas-frecuentes-titulo" className="text-xl font-semibold tracking-tight text-balance">
        Preguntas frecuentes
      </h2>
      <Accordion type="multiple" className="rounded-lg border bg-card px-5">
        {items.map((item) => (
          <AccordionItem key={item.id} value={item.id}>
            <AccordionTrigger>{item.pregunta}</AccordionTrigger>
            <AccordionContent className="text-pretty">{item.respuesta}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
