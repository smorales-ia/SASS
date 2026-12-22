# capa_estructura_sass · la capa estructural de todo SaaS

Lo que todo SaaS de la fábrica necesita para venderse a empresas y que se construye una sola vez: multiempresa,
sesiones, autenticación, administración de la plataforma, cobro, interfaces comunes, bienvenida automatizada y
avisos automatizados.

Hoy esta carpeta tiene el **diseño y el plan**. Después de la tanda C también será el paquete de pantallas comunes
`@capabase/estructura` (código en `src/`), que montan todos los nichos.

| Archivo | Qué es | Para quién |
|---|---|---|
| [01-diseno-construccion.md](01-diseno-construccion.md) | Diseño de cada pieza: qué, cómo, dónde vive y por qué | La fábrica y el responsable |
| [02-plan-construccion-tandas.md](02-plan-construccion-tandas.md) | Plan: paso 0 + 3 tandas, issues listos para pegar, qué hace el responsable y cuándo | El responsable |
| [03-requisitos-para-la-spec.md](03-requisitos-para-la-spec.md) | Requisitos RF/RN listos para insertar en la Spec (la fábrica solo construye lo que está en la Spec) | Paso 0 y la fábrica |
| [04-prompts-v0.md](04-prompts-v0.md) | Prompt base + 7 prompts de v0 para todas las pantallas comunes | El responsable, en v0 |
| [05-fabrica-lista.md](05-fabrica-lista.md) | Si la fábrica de este proyecto ya puede construir las tandas, y qué falta | El responsable |
| [06-plan-cierre-tandas.md](06-plan-cierre-tandas.md) | Plan vigente para completar el producto: 5 tandas y la última etapa del responsable (ADR-050) | El responsable y la fábrica |
| [referencias/](referencias/) | Apuntes de APIs para construir sin red: Mercado Pago, Flow, Lemon Squeezy, correo de entrada de Brevo y OneDrive | La fábrica |
| [v0/](v0/) | El código que entregó v0, tal cual, un proyecto Next por grupo (acceso, bienvenida, configuracion, plan, avisos, plataforma, publico). Fuera del workspace de pnpm: no se compila ni se prueba con el gate | Lo usa la tanda C como fuente visual |

**Orden de uso:** leer 05 → hacer el paso 0 de 02 → crear el issue de la tanda A → mientras corre, pegar los prompts
de 04 en v0 → tanda B → tanda C → cierre.

**Manda la Spec:** si algo de estos archivos choca con la Spec (`docs/_md/…Especificacion_v*.md`), gana la Spec.
