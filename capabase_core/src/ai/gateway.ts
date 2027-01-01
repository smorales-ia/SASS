/**
 * Gateway de IA: un solo enchufe compatible con la API de OpenAI (OpenRouter
 * por defecto). Cambiar de modelo es cambiar una variable de entorno.
 *
 *   LLM_BASE_URL   https://openrouter.ai/api/v1   (u otro endpoint compatible)
 *   LLM_API_KEY    clave del proveedor
 *   LLM_MODEL            modelo del nivel "Equilibrado"
 *   LLM_MODEL_FAST       modelo del nivel "Rápido"            (opcional)
 *   LLM_MODEL_PRECISE    modelo del nivel "Máxima precisión"  (opcional)
 *   LLM_MAX_TOKENS       tope de salida de cada llamada (entero positivo; 32000 si falta o no es válido)
 *
 * Con OpenRouter cada solicitud exige proveedores sin retención ni entrenamiento
 * (`provider: { data_collection: "deny", zdr: true }`); si ninguno cumple, la llamada falla.
 *
 * Sin LLM_API_KEY el sistema funciona igual con el lector local (heurístico):
 * nada se inventa, los datos que no encuentra quedan vacíos y marcados.
 */
import type { ProcessingLevel } from "../types";

export type ChatContent =
  | string
  | Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } }
      | { type: "file"; file: { filename: string; file_data: string } }
    >;

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: ChatContent;
}

export interface ChatOptions {
  level?: ProcessingLevel;
  json?: boolean;
  temperature?: number;
  maxTokens?: number;
}

export interface LlmGateway {
  readonly provider: string;
  readonly configured: boolean;
  chat(messages: ChatMessage[], opts?: ChatOptions): Promise<string>;
}

export interface GatewayConfig {
  baseUrl?: string;
  apiKey?: string;
  model?: string;
  modelFast?: string;
  modelPrecise?: string;
  /** Encabezados extra (OpenRouter acepta HTTP-Referer y X-Title) */
  headers?: Record<string, string>;
  timeoutMs?: number;
  /** Tope de salida de las llamadas que no pasan el suyo (por omisión, DEFAULT_MAX_TOKENS) */
  maxTokens?: number;
}

/** Tope de salida cuando `LLM_MAX_TOKENS` falta o no es un entero positivo (spec #108 · S1) */
export const DEFAULT_MAX_TOKENS = 32_000;

/** Exigencia de privacidad que OpenRouter aplica al elegir proveedor: no guardar ni entrenar con los datos (#108 · S3) */
const OPENROUTER_PRIVACY = { data_collection: "deny", zdr: true } as const;

/**
 * Una respuesta en modo JSON que el proveedor cortó por largo (`finish_reason: "length"`). `partial` es el texto que
 * alcanzó a llegar; no es enumerable ni va en el mensaje, para que no termine en un registro.
 */
export class TruncatedResponseError extends Error {
  declare readonly partial: string;
  constructor(partial: string) {
    super("La respuesta del servicio de IA llegó cortada");
    this.name = "TruncatedResponseError";
    Object.defineProperty(this, "partial", { value: partial, enumerable: false, writable: false });
  }
}

/** Error HTTP del proveedor que no se reintenta: dice solo el status, nunca el cuerpo */
class ProviderStatusError extends Error {
  constructor(status: number) {
    super(`El servicio de IA respondió ${status}`);
    this.name = "ProviderStatusError";
  }
}

/**
 * Entero positivo de una variable de entorno, con espacios alrededor admitidos; ausente, vacía o inválida (no solo
 * dígitos, `0`, fuera de rango) vale `fallback`. Lo usan `LLM_MAX_TOKENS` y `LLM_COTEJO_MAX_PARTES` (#152)
 */
export function parsePositiveInt(v: string | undefined, fallback: number): number {
  const t = v?.trim() ?? "";
  if (!/^\d+$/.test(t)) return fallback;
  const n = Number(t);
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
}

const parseMaxTokens = (v: string | undefined): number => parsePositiveInt(v, DEFAULT_MAX_TOKENS);

function isOpenRouter(baseUrl: string | undefined): boolean {
  try {
    const host = new URL(baseUrl ?? "").hostname.toLowerCase();
    return host === "openrouter.ai" || host.endsWith(".openrouter.ai");
  } catch {
    return false;
  }
}

export function gatewayFromEnv(env: NodeJS.ProcessEnv = process.env): LlmGateway {
  const apiKey = env.LLM_API_KEY?.trim();
  const model = env.LLM_MODEL?.trim();
  if (!apiKey || !model || env.LLM_PROVIDER === "local") return new LocalGateway();
  return new OpenAICompatibleGateway({
    baseUrl: env.LLM_BASE_URL?.trim() || "https://openrouter.ai/api/v1",
    apiKey,
    model,
    modelFast: env.LLM_MODEL_FAST?.trim(),
    modelPrecise: env.LLM_MODEL_PRECISE?.trim(),
    headers: env.LLM_APP_TITLE ? { "X-Title": env.LLM_APP_TITLE } : undefined,
    maxTokens: parseMaxTokens(env.LLM_MAX_TOKENS),
  });
}

export class OpenAICompatibleGateway implements LlmGateway {
  readonly provider = "openai-compatible";
  readonly configured = true;
  constructor(private cfg: GatewayConfig) {}

  private modelFor(level?: ProcessingLevel): string {
    if (level === "rapido" && this.cfg.modelFast) return this.cfg.modelFast;
    if (level === "maxima" && this.cfg.modelPrecise) return this.cfg.modelPrecise;
    return this.cfg.model!;
  }

  async chat(messages: ChatMessage[], opts: ChatOptions = {}): Promise<string> {
    const body: Record<string, unknown> = {
      model: this.modelFor(opts.level),
      messages,
      temperature: opts.temperature ?? 0,
      max_tokens: opts.maxTokens ?? this.cfg.maxTokens ?? DEFAULT_MAX_TOKENS,
    };
    if (opts.json) body.response_format = { type: "json_object" };
    // OpenRouter: solo proveedores sin retención ni entrenamiento; si ninguno cumple, la llamada falla (no se relaja)
    if (isOpenRouter(this.cfg.baseUrl)) body.provider = { ...OPENROUTER_PRIVACY };

    let lastErr: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), this.cfg.timeoutMs ?? 180_000);
      try {
        const res = await fetch(`${this.cfg.baseUrl!.replace(/\/$/, "")}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.cfg.apiKey}`,
            ...(this.cfg.headers ?? {}),
          },
          body: JSON.stringify(body),
          signal: ctrl.signal,
        });
        if (res.status === 429 || res.status >= 500) {
          lastErr = new Error(`Servicio de IA no disponible (${res.status})`);
          await sleep(1500 * (attempt + 1));
          continue;
        }
        if (!res.ok) {
          const txt = await res.text().catch(() => "");
          // Si el modelo no acepta response_format, reintenta sin él
          if (opts.json && res.status === 400 && /response_format/i.test(txt) && body.response_format) {
            delete body.response_format;
            continue;
          }
          // Si el modelo no acepta temperature, reintenta una vez sin ella
          if (res.status === 400 && /temperature/i.test(txt) && "temperature" in body) {
            delete body.temperature;
            continue;
          }
          // Sin el cuerpo: puede traer texto de los documentos o la clave (RF-48)
          throw new ProviderStatusError(res.status);
        }
        const data = (await res.json().catch(() => {
          throw new Error("La respuesta del servicio de IA no se pudo leer");
        })) as { choices?: Array<{ message?: { content?: string | null }; finish_reason?: string }> };
        const choice = data.choices?.[0];
        const content = choice?.message?.content;
        if (opts.json && choice?.finish_reason === "length") throw new TruncatedResponseError(typeof content === "string" ? content : "");
        if (typeof content !== "string") throw new Error("Respuesta vacía del servicio de IA");
        return content;
      } catch (e) {
        // Un error del proveedor (4xx) o una respuesta cortada no se arreglan repitiendo la misma solicitud
        if (e instanceof ProviderStatusError || e instanceof TruncatedResponseError) throw e;
        lastErr = e;
        if ((e as Error).name === "AbortError") await sleep(500);
        else if (attempt === 2) break;
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error("No se pudo contactar al servicio de IA");
  }
}

/** Modo local: no llama a ningún servicio externo. El motor usa el lector heurístico. */
export class LocalGateway implements LlmGateway {
  readonly provider = "local";
  readonly configured = false;
  async chat(): Promise<string> {
    throw new Error("La IA no está configurada; se usa el lector local");
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Extrae el primer objeto JSON de una respuesta (tolera ```json ... ``` y texto alrededor) */
export function parseJsonLoose<T = unknown>(s: string): T {
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : s;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("La respuesta no trae JSON");
  return JSON.parse(candidate.slice(start, end + 1)) as T;
}
