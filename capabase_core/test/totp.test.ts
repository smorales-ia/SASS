/**
 * RF-14 · TOTP (RFC 6238) y secreto cifrado. Datos inventados; sin red ni base.
 */
import { describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { base32Decode, base32Encode, decryptSecret, encryptSecret, totp, verifyTotp } from "../src/plataforma/totp";

const RFC = Buffer.from("12345678901234567890");

describe("RF-14 · TOTP", () => {
  it("C1 · vectores del RFC 6238", () => {
    const casos: Array<[number, string]> = [
      [59, "287082"],
      [1111111109, "081804"],
      [1111111111, "050471"],
      [1234567890, "005924"],
      [2000000000, "279037"],
      [20000000000, "353130"],
    ];
    for (const [s, esperado] of casos) expect(totp(RFC, s), `s=${s}`).toBe(esperado);
    expect(base32Encode(RFC)).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    expect(Buffer.from(base32Decode("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ")).equals(RFC)).toBe(true);
  });

  it("C2 · ventana ±1 y código ya usado", () => {
    const s = 1111111111;
    const P = 37037037;
    const cod = (paso: number) => totp(RFC, paso * 30);
    expect(verifyTotp(RFC, cod(P - 1), s)).toBe(P - 1);
    expect(verifyTotp(RFC, cod(P), s)).toBe(P);
    expect(verifyTotp(RFC, cod(P + 1), s)).toBe(P + 1);
    expect(verifyTotp(RFC, cod(P - 2), s)).toBeNull();
    expect(verifyTotp(RFC, cod(P + 2), s)).toBeNull();
    expect(verifyTotp(RFC, cod(P - 1), s, P)).toBeNull();
    expect(verifyTotp(RFC, cod(P), s, P)).toBeNull();
    expect(verifyTotp(RFC, cod(P + 1), s, P)).toBe(P + 1);
  });

  it("C3 · secreto cifrado con AES-256-GCM y HKDF", () => {
    const secreto = randomBytes(20);
    const a = encryptSecret(secreto, "s") as unknown;
    const b = encryptSecret(secreto, "s") as unknown;
    const txt = (c: unknown) => (typeof c === "string" ? c : JSON.stringify(c));
    expect(Buffer.from(decryptSecret(a as never, "s")).equals(secreto)).toBe(true);
    expect(Buffer.from(decryptSecret(b as never, "s")).equals(secreto)).toBe(true);
    expect(txt(a)).not.toBe(txt(b));
    for (const c of [a, b]) {
      const t = txt(c);
      expect(t).not.toContain(secreto.toString("hex"));
      expect(t).not.toContain(secreto.toString("base64"));
      expect(t).not.toContain(base32Encode(secreto));
    }
    expect(() => decryptSecret(a as never, "otra")).toThrow();
    const fuente = readFileSync(path.join(__dirname, "../src/plataforma/totp.ts"), "utf8").toLowerCase();
    expect(fuente).toContain("aes-256-gcm");
    expect(fuente).toContain("hkdf");
  });
});
