import { describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import type { Pack } from "../src/types";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Demo", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const call = (h: ReturnType<typeof createHandlers>, method: "GET" | "POST", p: string, init: { body?: unknown; cookie?: string } = {}) => {
  const req = new Request(`http://localhost/api/${p}`, {
    method,
    headers: { "Content-Type": "application/json", ...(init.cookie ? { cookie: init.cookie } : {}) },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  return h[method](req, { params: Promise.resolve({ path: p.split("/") }) });
};

describe("API HTTP del núcleo", () => {
  it("usa una cookie de sesión propia de cada pack", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "api-"));
    const app = new Capabase({
      pack,
      dataDir: tmp,
      store: new MemoryStore(),
      storage: new LocalStorage(path.join(tmp, "f")),
      gateway: new LocalGateway(),
      secret: "s",
      demo: { email: "demo@demo.cl", password: "demo12345", orgName: "Org", name: "Demo" },
    });
    const h = createHandlers(app);
    expect(sessionCookieName("demo")).toBe("cb_session_demo");

    const bad = await call(h, "POST", "auth/login", { body: { email: "demo@demo.cl", password: "mala-clave" } });
    expect(bad.status).toBe(401);

    const ok = await call(h, "POST", "auth/login", { body: { email: "demo@demo.cl", password: "demo12345" } });
    expect(ok.status).toBe(200);
    const setCookie = ok.headers.get("set-cookie") ?? "";
    expect(setCookie.startsWith("cb_session_demo=")).toBe(true);
    expect(setCookie).toContain("HttpOnly");
    const token = setCookie.split(";")[0];

    const me = await call(h, "GET", "auth/me", { cookie: token });
    expect(me.status).toBe(200);
    expect((await me.json()).user.email).toBe("demo@demo.cl");

    // la cookie de otro SaaS no abre este
    const other = await call(h, "GET", "auth/me", { cookie: token.replace("cb_session_demo", "cb_session_otro") });
    expect(other.status).toBe(401);

    const out = await call(h, "POST", "auth/logout", { cookie: token });
    expect(out.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});
