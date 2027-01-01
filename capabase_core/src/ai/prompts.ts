import type { CompareConfig, DocumentTypeDef, FieldDef, JobParams, OutputTemplate } from "../types";
import type { ChatContent, ChatMessage } from "./gateway";
import type { SourceDoc } from "./heuristic";
import { splitText } from "./lectura";

export interface VisionDoc {
  name: string;
  mime: string;
  base64: string;
}

/** Una parte de un documento largo: la `k` de `n` (desde 1) */
export interface DocPart {
  k: number;
  n: number;
}

function docBlock(d: SourceDoc, text: string, part?: DocPart): string {
  return `<documento nombre="${d.name}"${part ? ` parte="${part.k} de ${part.n}"` : ""}${d.documentType ? ` tipo="${d.documentType}"` : ""}>\n${text}\n</documento>`;
}

/** Cada documento va entero: uno de más de 60.000 caracteres, en partes consecutivas (tarea #108) */
function docsXml(docs: SourceDoc[]): string {
  return docs
    .map((d) => {
      const parts = splitText(d.text);
      if (parts.length === 1) return docBlock(d, d.text);
      return parts.map((t, i) => docBlock(d, t, { k: i + 1, n: parts.length })).join("\n\n");
    })
    .join("\n\n");
}

function attachVision(text: string, vision: VisionDoc[]): ChatContent {
  if (!vision.length) return text;
  return [
    { type: "text", text },
    ...vision.map((v) =>
      v.mime === "application/pdf"
        ? ({ type: "file", file: { filename: v.name, file_data: `data:application/pdf;base64,${v.base64}` } } as const)
        : ({ type: "image_url", image_url: { url: `data:${v.mime};base64,${v.base64}` } } as const),
    ),
  ];
}

export function extractionMessages(opts: {
  fields: FieldDef[];
  docs: SourceDoc[];
  vision: VisionDoc[];
  documentTypes: DocumentTypeDef[];
  domainInstructions?: string;
}): ChatMessage[] {
  const fieldSpec = opts.fields.map((f) => ({
    key: f.key,
    label: f.label,
    type: f.type,
    ...(f.options ? { options: f.options } : {}),
    ...(f.hint ? { hint: f.hint } : {}),
    ...(f.unit ? { unit: f.unit } : {}),
  }));
  const system = [
    "Eres un lector de documentos de precisión. Tu única tarea es encontrar datos en los documentos entregados.",
    "Reglas inquebrantables:",
    "1. Nunca inventes ni deduzcas un dato que no esté escrito. Si no está, value = null.",
    "2. Copia los montos con TODOS sus decimales, tal como aparecen.",
    "3. Para cada dato indica el archivo exacto de donde lo sacaste (source) y una cita literal breve (quote).",
    "4. confidence entre 0 y 1: baja si el texto es poco legible, ambiguo o hay dos valores distintos.",
    "5. Si hay dos valores distintos para un mismo dato, elige el del documento principal y explica en note.",
    "6. Clasifica cada archivo en uno de los tipos de documento indicados.",
    "Responde SOLO con JSON válido con esta forma:",
    '{"fields": {"<key>": {"value": string|null, "source": string|null, "quote": string|null, "confidence": number, "note": string|null}}, "classification": {"<nombre de archivo>": "<id de tipo>"}}',
  ].join("\n");
  const user = [
    opts.domainInstructions ? `Contexto del dominio:\n${opts.domainInstructions}\n` : "",
    `Tipos de documento posibles:\n${JSON.stringify(opts.documentTypes.map((t) => ({ id: t.id, name: t.name, description: t.description })))}`,
    `\nDatos a encontrar:\n${JSON.stringify(fieldSpec)}`,
    `\nFormatos: number/money/percent con punto decimal o como aparezcan; date en formato AAAA-MM-DD si es posible; boolean "true"/"false"; enum uno de options.`,
    `\nDocumentos:\n${docsXml(opts.docs)}`,
    opts.vision.length ? `\nAdemás se adjuntan ${opts.vision.length} documento(s) escaneado(s) o imagen(es): ${opts.vision.map((v) => v.name).join(", ")}.` : "",
  ].join("\n");
  return [
    { role: "system", content: system },
    { role: "user", content: attachVision(user, opts.vision) },
  ];
}

const LENGTH_TEXT = { breve: "breve (alrededor de una página)", estandar: "de extensión estándar (dos a tres páginas)", detallado: "detallado (todo lo relevante, sin relleno)" };

export function draftMessages(opts: {
  template: OutputTemplate;
  docs: SourceDoc[];
  vision: VisionDoc[];
  params: JobParams;
  extracted: Record<string, string>;
}): ChatMessage[] {
  const p = opts.params;
  const system = [
    "Eres un redactor profesional que elabora documentos a partir de documentos fuente.",
    "Reglas inquebrantables:",
    "1. Usa solo información presente en los documentos fuente. Nunca inventes nombres, cifras, fechas ni hechos.",
    "2. Si falta información para una sección, escribe [Completar: <qué falta>].",
    "3. Conserva las cifras exactamente como aparecen.",
    "4. Tono profesional y sobrio. Sin signos de exclamación.",
    "5. Responde SOLO con el documento en Markdown (títulos con #, listas, tablas Markdown). Sin comentarios antes ni después.",
  ].join("\n");
  const user = [
    `Documento a elaborar: ${opts.template.name}.`,
    opts.template.prompt ?? opts.template.description,
    opts.template.sections?.length ? `Secciones, en este orden: ${opts.template.sections.join(" · ")}.` : "",
    `Idioma del resultado: ${p.language ?? "español"}. Extensión: ${LENGTH_TEXT[p.length ?? "estandar"]}.`,
    p.instructions?.trim() ? `Instrucciones adicionales del usuario: ${p.instructions.trim()}` : "",
    Object.keys(opts.extracted).length ? `Datos ya verificados por el usuario (prevalecen sobre los documentos):\n${JSON.stringify(opts.extracted, null, 1)}` : "",
    `\nDocumentos fuente:\n${docsXml(opts.docs)}`,
  ]
    .filter(Boolean)
    .join("\n");
  return [
    { role: "system", content: system },
    { role: "user", content: attachVision(user, opts.vision) },
  ];
}

/** Con `part`, `doc.text` es solo esa parte del documento (el cotejo de un documento largo va una parte por llamada) */
export function compareMessages(opts: { config: CompareConfig; expected: Array<{ key: string; label: string; expected: string }>; doc: SourceDoc; vision: VisionDoc[]; part?: DocPart }): ChatMessage[] {
  const system = [
    "Eres un revisor de documentos. Debes encontrar en el documento a revisar el valor que tiene cada dato de la lista.",
    "No juzgues si calza: solo transcribe literalmente lo que dice el documento. Si el dato no aparece o es ilegible, found = null.",
    'Responde SOLO con JSON: {"items": {"<key>": {"found": string|null, "quote": string|null}}}',
  ].join("\n");
  const user = [
    `Revisión: ${opts.config.name}.`,
    `Datos a buscar:\n${JSON.stringify(opts.expected.map(({ key, label }) => ({ key, label })))}`,
    `\nDocumento a revisar:\n${opts.part ? docBlock(opts.doc, opts.doc.text, opts.part) : docsXml([opts.doc])}`,
  ].join("\n");
  return [
    { role: "system", content: system },
    { role: "user", content: attachVision(user, opts.vision) },
  ];
}

export function observationsMessages(opts: { config: CompareConfig; mismatches: Array<{ label: string; expected: string; found: string | null }> }): ChatMessage[] {
  return [
    {
      role: "system",
      content:
        "Redactas respuestas de correo profesionales, breves y sobrias, en español, sin signos de exclamación. Solo usas los datos entregados. Responde con el texto del correo, sin asunto ni comentarios.",
    },
    {
      role: "user",
      content: `${opts.config.observationsPrompt ?? "Redacta un correo breve que indique las observaciones encontradas y pida su corrección."}\n\nDiferencias encontradas:\n${opts.mismatches
        .map((m) => `- ${m.label}: dice "${m.found ?? "no se pudo leer"}", debe decir "${m.expected}"`)
        .join("\n")}`,
    },
  ];
}
