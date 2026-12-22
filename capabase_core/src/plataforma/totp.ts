/**
 * Segundo factor de los operadores (Spec RF-14): TOTP del RFC 6238 (HMAC-SHA-1, 6 dígitos, paso de 30 s, ventana de
 * ±1 paso), el base32 del RFC 4648 en que se muestra el secreto y el cifrado del secreto guardado: AES-256-GCM con una
 * llave de 32 bytes derivada por HKDF (SHA-256) del secreto con que firma el motor. Solo `node:crypto`.
 */
import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";

/** El texto del código errado: una sola fuente para los operadores (RF-14) y las personas (RF-51) */
export const CODIGO_NO_VALIDO = "El código no es válido. Revisa tu app de autenticación y vuelve a intentar.";

/** Segundos de cada paso */
export const TOTP_PASO_S = 30;
const DIGITOS = 6;
/** Pasos aceptados a cada lado del actual */
const VENTANA = 1;

/** Paso TOTP de un instante en segundos (epoch) */
export const pasoTotp = (segundos: number) => Math.floor(segundos / TOTP_PASO_S);

function codigoDePaso(secreto: Uint8Array, paso: number): string {
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(paso));
  const h = createHmac("sha1", secreto).update(contador).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 10 ** DIGITOS).padStart(DIGITOS, "0");
}

/** El código TOTP de un secreto en un instante (segundos epoch) */
export function totp(secreto: Uint8Array, segundos: number): string {
  return codigoDePaso(secreto, pasoTotp(segundos));
}

/**
 * El paso en que vale `codigo` dentro de la ventana ±1 del instante `segundos`, o `null`. Con `ultimoPaso`, un paso igual
 * o anterior a él no se acepta (el código ya se usó).
 */
export function verifyTotp(secreto: Uint8Array, codigo: string, segundos: number, ultimoPaso?: number | null): number | null {
  const c = String(codigo ?? "").trim();
  if (!/^\d{6}$/.test(c)) return null;
  const actual = pasoTotp(segundos);
  for (let paso = actual - VENTANA; paso <= actual + VENTANA; paso++) {
    if (ultimoPaso != null && paso <= ultimoPaso) continue;
    if (timingSafeEqual(Buffer.from(codigoDePaso(secreto, paso)), Buffer.from(c))) return paso;
  }
  return null;
}

// ───────────────────────── base32 (RFC 4648, sin relleno) ─────────────────────────
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(datos: Uint8Array): string {
  let bits = 0;
  let valor = 0;
  let out = "";
  for (const byte of datos) {
    valor = ((valor << 8) | byte) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      out += B32[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(valor << (5 - bits)) & 31];
  return out;
}

/** Decodifica base32 (sin distinguir mayúsculas; ignora espacios y `=`); un carácter ajeno lanza */
export function base32Decode(texto: string): Buffer {
  let bits = 0;
  let valor = 0;
  const out: number[] = [];
  for (const ch of String(texto ?? "").toUpperCase().replace(/[\s=]/g, "")) {
    const i = B32.indexOf(ch);
    if (i < 0) throw new Error("Texto base32 no válido");
    valor = ((valor << 5) | i) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      out.push((valor >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

// ───────────────────────── códigos de respaldo ─────────────────────────

/**
 * `cantidad` códigos de respaldo distintos de 16 caracteres base32 en grupos de 4 (80 bits cada uno): los operadores
 * reciben 8 (RF-14) y las personas de una empresa 10 (RF-51)
 */
export function nuevosCodigosRespaldo(cantidad: number): string[] {
  const codigos = new Set<string>();
  while (codigos.size < cantidad) codigos.add(base32Encode(randomBytes(10)).match(/.{4}/g)!.join("-"));
  return [...codigos];
}

/** Huella SHA-256 (hexadecimal) de un código de respaldo, sin espacios ni guiones y en mayúsculas: lo único que se guarda */
export const hashCodigoRespaldo = (codigo: string) =>
  createHash("sha256").update(`respaldo:${codigo.replace(/[\s-]/g, "").toUpperCase()}`).digest("hex");

// ───────────────────────── secreto cifrado ─────────────────────────
const VERSION = "v1";
const INFO_HKDF = "capabase:operador:totp";

/** Llave AES de 32 bytes: HKDF (SHA-256) del secreto con que firma el motor */
function llave(secretoMotor: string): Buffer {
  return Buffer.from(hkdfSync("sha256", secretoMotor, Buffer.alloc(0), INFO_HKDF, 32));
}

/** Cifra el secreto TOTP con AES-256-GCM: `v1.<iv>.<tag>.<cifrado>` en base64url, con un iv nuevo en cada llamada */
export function encryptSecret(secreto: Uint8Array, secretoMotor: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", llave(secretoMotor), iv);
  const cifrado = Buffer.concat([c.update(secreto), c.final()]);
  return [VERSION, iv, c.getAuthTag(), cifrado].map((x) => (typeof x === "string" ? x : x.toString("base64url"))).join(".");
}

/** Descifra lo de `encryptSecret`; con otra llave o un texto alterado, lanza */
export function decryptSecret(cifrado: string, secretoMotor: string): Buffer {
  const [v, iv, tag, datos] = String(cifrado ?? "").split(".");
  if (v !== VERSION || !iv || !tag || datos === undefined) throw new Error("Secreto cifrado no válido");
  const d = createDecipheriv("aes-256-gcm", llave(secretoMotor), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(datos, "base64url")), d.final()]);
}
