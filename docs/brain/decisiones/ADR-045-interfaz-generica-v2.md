# ADR-045 · La interfaz del nicho genérico adopta el diseño v2: barra superior, tema claro único y texto sin nicho

- **Fecha:** 28-nov-2026 · **Decidió:** el responsable (diseño) y el equipo técnico (integración) · **Estado:** vigente

**Decisión.** `capausuario_nicho_generico` reemplaza su interfaz por el diseño que el responsable prototipó fuera del repo
(«catálogo de recetas», «mis asistentes», asistente por pasos y ejecución con tres estados) adaptado al contrato de UI
(`capabase_core/docs/CONTRATO-UI.md`). Lo que cambia: navegación en una **barra superior** (Inicio · Plantillas ·
Historial · Configuración) en vez de la barra lateral; **tema claro único** con fondo cálido `#f8f7f4`, primario
`#0f4c81` y tokens semánticos `warning`/`success` para avisos de borrador y estados listos; una pantalla nueva
`/plantillas` (catálogo con filtros por categoría y detalle de cada plantilla); el asistente pasa a cuatro pasos
(Plantilla → Archivos → Procesamiento → Entrega) con confirmación explícita de que el resultado es un borrador que una
persona revisa antes de usarlo; el resultado se muestra como hoja con cabecera de la organización y columna de acciones.
Lo que no cambia: el contrato con el núcleo (SDK `api`, endpoints, flujo de estados, sondeo cada 1,5 s), `lib/pack.ts`,
`lib/capabase.ts`, la ruta `app/api/[...path]`, `next.config.ts` y `railway.json`. Se descartó del prototipo todo lo
simulado (datos de ejemplo, temporizadores, entidad «asistente» con prompt propio, cuotas de páginas, enlaces a
términos inexistentes) y su stack `@base-ui/react` + Next 16: las primitivas siguen siendo las de `radix-ui` que la app
ya tenía, con el mismo estilo `nova`, y solo se suman piezas puras (`field`, `empty`, `spinner`). Las fuentes son la pila
del sistema con las variables `--font-heading`, `--font-serif` y `--font-mono` listas para cambiarlas en un solo lugar;
no se cargan fuentes remotas en el build.

**Texto genérico.** Toda la interfaz usa `pack.branding` (`productName`, `tagline`, `jobNoun`) y vocabulario de
«documentos», «archivos», «organización» y «miembros». Ningún término de rubro (ni del prototipo, que nació con textos de
un sector) queda en pantallas, metadatos, comentarios, nombres de archivo ni datos de demostración; el PR que integra el
diseño deja el `grep` en cero como evidencia y esa comprobación se repite en cada cambio de la interfaz.

**Consecuencias.** Se retiran `next-themes` y el conmutador de modo oscuro: el diseño es claro y así se mantiene hasta que
exista una paleta oscura diseñada, no derivada. La paleta anterior (azul marino `#0B2447` y naranja `#E88C30`) deja de
ser la oficial de este nicho; el jurídico conserva la suya. `/plantillas` entra al `matcher` del middleware. El prototipo
sigue siendo la fuente visual: un ajuste de diseño se vuelve a traer de allí y se adapta con estas mismas reglas, nunca al
revés.
