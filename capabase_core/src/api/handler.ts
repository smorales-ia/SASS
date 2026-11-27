/**
 * API HTTP completa del núcleo, con Request/Response estándar (Next.js App
 * Router, Hono, Bun, etc.). Cada SaaS la monta con un solo archivo:
 *
 *   // app/api/[...path]/route.ts
 *   import { handlers } from "@/lib/capabase";
 *   export const { GET, POST, PATCH, PUT, DELETE } = handlers;
 */
import type { Capabase } from "../engine/capabase";
import type { OutputFormat, Role, Session } from "../types";
import { HttpError } from "../util/misc";
import { sessionCookieName } from "../index";

/** Firma compatible con la validación de tipos de rutas de Next.js 15 (`app/api/[...path]/route.ts`) */
type Ctx = { params: Promise<{ path: string[] }> };
type Handler = (req: Request, ctx: Ctx) => Promise<Response>;

function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
}

function readCookie(req: Request, name: string): string | null {
  const raw = req.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

function sessionCookie(name: string, token: string, maxAgeSec: number) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${name}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`;
}

async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}

function contentDisposition(fileName: string, inline: boolean) {
  const ascii = fileName.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "'");
  return `${inline ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

export function createHandlers(app: Capabase): { GET: Handler; POST: Handler; PATCH: Handler; PUT: Handler; DELETE: Handler } {
  const COOKIE = sessionCookieName(app.pack.id);
  const handle: Handler = async (req, ctx) => {
    try {
      await app.whenReady();
      const url = new URL(req.url);
      let segs: string[] | undefined;
      if (ctx?.params) segs = (await ctx.params).path;
      if (!segs) segs = url.pathname.replace(/^\/?api\/?/, "").split("/").filter(Boolean);
      segs = segs.map(decodeURIComponent);
      const method = req.method.toUpperCase();
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";

      // ── públicas ──
      if (segs[0] === "health") return json({ ok: true, pack: app.pack.id, ai: app.gateway.provider });
      if (segs[0] === "pack" && method === "GET") return json(app.packInfo());
      if (segs[0] === "auth") {
        if (segs[1] === "login" && method === "POST") {
          const b = await body<{ email: string; password: string }>(req);
          const { token, session } = await app.login(b.email, b.password, ip);
          return json(session, 200, { "Set-Cookie": sessionCookie(COOKIE, token, 14 * 86400) });
        }
        if (segs[1] === "register" && method === "POST") {
          if (process.env.CAPABASE_ALLOW_SIGNUP === "false") throw new HttpError(403, "El registro está cerrado. Pide una invitación a tu administrador.");
          const b = await body<{ orgName: string; name: string; email: string; password: string }>(req);
          const { token, session } = await app.register(b);
          return json(session, 201, { "Set-Cookie": sessionCookie(COOKIE, token, 14 * 86400) });
        }
        if (segs[1] === "logout" && method === "POST") return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(COOKIE, "", 0) });
      }

      // ── con sesión ──
      const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
      const s: Session | null = await app.session(bearer || readCookie(req, COOKIE));
      if (!s) throw new HttpError(401, "Tu sesión terminó. Vuelve a entrar.");

      // Protección CSRF básica para cookies: las mutaciones deben venir del mismo origen
      if (method !== "GET" && !bearer) {
        const origin = req.headers.get("origin");
        if (origin && new URL(origin).host !== (req.headers.get("x-forwarded-host") ?? url.host)) throw new HttpError(403, "Origen no permitido");
      }

      const [a, b, c, d] = segs;
      switch (a) {
        case "auth":
          if (b === "me" && method === "GET") return json(s);
          if (b === "profile" && method === "PATCH") return json(await app.updateProfile(s, await body(req)));
          break;
        case "stats":
          return json(await app.stats(s));
        case "team":
          if (!b && method === "GET") return json(await app.team(s));
          if (!b && method === "POST") return json(await app.invite(s, await body(req)), 201);
          if (b && c === "reset-password" && method === "POST") return json(await app.resetMemberPassword(s, b));
          if (b && method === "PATCH") return json(await app.setRole(s, b, (await body<{ role: Role }>(req)).role));
          if (b && method === "DELETE") return (await app.removeMember(s, b), json({ ok: true }));
          break;
        case "org":
          if (b === "export" && method === "GET") {
            const ex = await app.exportOrg(s);
            return new Response(new Uint8Array(ex.data), { headers: { "Content-Type": "application/zip", "Content-Disposition": contentDisposition(ex.fileName, false), "Cache-Control": "private, no-store" } });
          }
          if (!b && method === "DELETE") {
            await app.deleteOrg(s, String((await body<{ confirmacion?: string }>(req)).confirmacion ?? ""));
            return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(COOKIE, "", 0) });
          }
          break;
        case "audit":
          if (!b && method === "GET") {
            const q = url.searchParams;
            return json(await app.audit(s, { from: q.get("from") ?? undefined, to: q.get("to") ?? undefined, limit: Number(q.get("limit") ?? 100), page: Number(q.get("page") ?? 1) }));
          }
          break;
        case "settings":
          if (method === "GET") return json(s.org);
          if (method === "PATCH") return json(await app.updateSettings(s, await body(req)));
          break;
        case "templates":
          if (!b && method === "GET") return json(await app.listTemplates(s));
          if (b && c === "docx" && method === "GET") {
            const t = await app.templateDocx(s, b);
            return new Response(new Uint8Array(t.data), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Content-Disposition": contentDisposition(t.fileName, false), "X-Template-Custom": String(t.custom) } });
          }
          if (b && c === "docx" && (method === "PUT" || method === "POST")) {
            const form = await req.formData();
            const f = form.get("file");
            if (!f || typeof f === "string") throw new HttpError(400, "Adjunta el archivo Word");
            return json(await app.setTemplateDocx(s, b, Buffer.from(await f.arrayBuffer())));
          }
          if (b && c === "docx" && method === "DELETE") return json(await app.resetTemplateDocx(s, b));
          break;
        case "folder":
          if (method === "GET") return json(await app.browseFolder(s, url.searchParams.get("path") ?? ""));
          break;
        case "catalogs":
          if (b && !c && method === "GET") return json(await app.listCatalog(s, b));
          if (b && !c && method === "POST") return json(await app.createCatalogItem(s, b, await body(req)), 201);
          if (b && c && (method === "PATCH" || method === "PUT")) return json(await app.updateCatalogItem(s, b, c, await body(req)));
          if (b && c && method === "DELETE") return (await app.deleteCatalogItem(s, b, c), json({ ok: true }));
          break;
        case "jobs": {
          if (!b) {
            if (method === "GET") {
              const q = url.searchParams;
              return json(
                await app.listJobs(s, {
                  search: q.get("q") ?? undefined,
                  status: q.get("status") ?? undefined,
                  templateId: q.get("template") ?? undefined,
                  from: q.get("from") ?? undefined,
                  to: q.get("to") ?? undefined,
                  page: Number(q.get("page") ?? 1),
                  pageSize: Number(q.get("pageSize") ?? 20),
                }),
              );
            }
            if (method === "POST") return json(await app.createJob(s, await body(req)), 201);
            break;
          }
          const id = b;
          if (!c) {
            if (method === "GET") return json(await app.getJob(s, id));
            if (method === "PATCH") return json(await app.updateJob(s, id, await body(req)));
            if (method === "DELETE") return (await app.deleteJob(s, id), json({ ok: true }));
            break;
          }
          if (c === "files") {
            if (!d && method === "POST") {
              const form = await req.formData();
              const files = await Promise.all(
                form
                  .getAll("files")
                  .filter((f): f is File => typeof f !== "string")
                  .map(async (f) => ({ name: f.name, mime: f.type, data: Buffer.from(await f.arrayBuffer()) })),
              );
              if (!files.length) throw new HttpError(400, "No llegó ningún archivo");
              return json(await app.addFiles(s, id, files));
            }
            if (d && segs[4] === "text" && method === "GET") return json(await app.fileText(s, id, d));
            if (d && method === "GET") {
              const { file, data } = await app.fileContent(s, id, d);
              return new Response(new Uint8Array(data), { headers: { "Content-Type": file.mime, "Content-Disposition": contentDisposition(file.name, url.searchParams.get("download") !== "1"), "Cache-Control": "private, no-store" } });
            }
            if (d && method === "DELETE") return json(await app.removeFile(s, id, d));
          }
          if (c === "folder") {
            if (!d && method === "GET") return json(await app.folderListing(s, id));
            if (d === "import" && method === "POST") return json(await app.importFromFolder(s, id, (await body<{ paths: string[] }>(req)).paths ?? []));
          }
          if (c === "process" && method === "POST") return json(await app.process(s, id));
          if (c === "fields" && method === "PATCH") return json(await app.reviewFields(s, id, (await body<{ changes: Record<string, { value?: string | null; confirmed?: boolean }> }>(req)).changes ?? {}));
          if (c === "approve" && method === "POST") return json(await app.approve(s, id));
          if (c === "regenerate" && method === "POST") return json(await app.regenerate(s, id, (await body<{ params?: Record<string, string> }>(req)).params));
          if (c === "cancel" && method === "POST") return json(await app.cancel(s, id));
          if (c === "feedback" && method === "POST") {
            const fb = await body<{ rating: "up" | "down"; comment?: string }>(req);
            return json(await app.feedback(s, id, fb.rating === "down" ? "down" : "up", fb.comment));
          }
          if (c === "compare" && method === "POST") {
            const form = await req.formData();
            const f = form.get("file");
            if (!f || typeof f === "string") throw new HttpError(400, "Adjunta el documento a cotejar");
            const configId = String(form.get("configId") ?? app.pack.compare?.[0]?.id ?? "");
            return json(await app.compare(s, id, configId, { name: f.name, data: Buffer.from(await f.arrayBuffer()) }));
          }
          if (c === "outputs" && d && method === "GET") {
            const fmt = (url.searchParams.get("format") ?? "docx") as OutputFormat | "blocks";
            if (!["docx", "pdf", "md", "html", "blocks"].includes(fmt)) throw new HttpError(400, "Formato no soportado");
            const out = await app.renderOutput(s, id, d, fmt);
            if (fmt === "blocks") return json(out.data);
            const inline = url.searchParams.get("download") !== "1";
            const payload = typeof out.data === "string" ? out.data : new Uint8Array(out.data as Buffer);
            return new Response(payload, { headers: { "Content-Type": out.mime, "Content-Disposition": contentDisposition(out.fileName, inline), "Cache-Control": "private, no-store" } });
          }
          break;
        }
      }
      throw new HttpError(404, "Ruta no encontrada");
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, code: e.code }, e.status);
      console.error("[capabase] error inesperado:", e);
      return json({ error: "Algo no salió bien. Inténtalo de nuevo en unos segundos." }, 500);
    }
  };
  return { GET: handle, POST: handle, PATCH: handle, PUT: handle, DELETE: handle };
}
