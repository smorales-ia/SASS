/**
 * Ayudante de pruebas (RF-14): da de alta un operador y entra con él por el flujo real (alta con TOTP, login y segundo
 * paso), sin atajos al store. Lo usan las pruebas del bloque de operadores, de la consola (RF-15…RF-17) y de INT-1.
 * Datos inventados; el correo y la base son los dobles de cada prueba.
 */
import type { Capabase } from "../../src/engine/capabase";
import type { createHandlers } from "../../src/api/handler";
import { createToken } from "../../src/auth/tokens";
import { base32Decode, totp, TOTP_PASO_S } from "../../src/plataforma/totp";

type Handlers = ReturnType<typeof createHandlers>;

/** Contraseña por omisión del operador de prueba */
export const CLAVE_OPERADOR_PRUEBA = "clave-op-123";

export interface OperadorDePrueba {
  /** `capabase_op_<pack>=<valor>`, lista para la cabecera `cookie` */
  cookie: string;
  id: string;
  /** Los 8 códigos de respaldo del alta, sin usar */
  backupCodes: string[];
}

async function llamar(h: Handlers, metodo: "GET" | "POST", ruta: string, init: { body?: unknown; ip?: string; cookie?: string } = {}): Promise<Response> {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      ...(init.ip ? { "x-forwarded-for": init.ip } : {}),
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return h[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

async function exigir(res: Response, paso: string): Promise<Record<string, unknown>> {
  const j = (await res.clone().json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(`entrarComoOperador: ${paso} respondió ${res.status} ${String(j.error ?? "")}`);
  return j;
}

/**
 * Crea el enlace de alta de `email`, completa el alta con `nombre` y entra en dos pasos. Para el segundo paso usa el
 * código del paso TOTP siguiente (el del alta ya quedó usado), que la ventana de ±1 acepta. Con
 * `CAPABASE_OPERADOR_IPS`, pasa una `ip` permitida.
 */
export async function entrarComoOperador(
  app: Capabase,
  handlers: Handlers,
  datos: { email: string; nombre: string; password?: string; ip?: string },
): Promise<OperadorDePrueba> {
  await app.whenReady();
  const email = datos.email.trim().toLowerCase();
  const password = datos.password ?? CLAVE_OPERADOR_PRUEBA;
  const ip = datos.ip;
  const { token } = await createToken(app.store, { tipo: "alta_operador", email });

  const { secret } = await exigir(await llamar(handlers, "GET", `plataforma/auth/setup/${token}`, { ip }), "GET setup");
  const secreto = base32Decode(String(secret));
  const ahora = Math.floor(Date.now() / 1000);
  const alta = await exigir(await llamar(handlers, "POST", `plataforma/auth/setup/${token}`, { ip, body: { name: datos.nombre, password, code: totp(secreto, ahora) } }), "POST setup");

  const { challenge } = await exigir(await llamar(handlers, "POST", "plataforma/auth/login", { ip, body: { email, password } }), "login");
  const res = await llamar(handlers, "POST", "plataforma/auth/totp", { ip, body: { challenge, code: totp(secreto, ahora + TOTP_PASO_S) } });
  await exigir(res, "totp");
  const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];

  const { items } = (await exigir(await llamar(handlers, "GET", "plataforma/operators", { ip, cookie }), "GET operators")) as { items: Array<{ id: string; email: string }> };
  const yo = items.find((o) => o.email === email);
  if (!yo) throw new Error("entrarComoOperador: el operador no aparece en la lista");
  return { cookie, id: yo.id, backupCodes: alta.backupCodes as string[] };
}
