#!/usr/bin/env node
/**
 * Verificador del Cierre 6 (#68): comprueba desde fuera, sin un solo secreto, que un ambiente desplegado quedó como
 * debe. Solo hace peticiones GET públicas, así que corre igual en la nube, en el PC o en una sesión de la fábrica.
 *
 *   node scripts/cierre/verificar-produccion.mjs <url> [--planes] [--legal] [--cabeceras] [--salud] [--json]
 *
 * Sin banderas corre las cuatro comprobaciones. Sale 0 si todas pasan y 1 si alguna falla, para poder encadenarlo.
 * Lo que NO comprueba, porque exige sesión: el usuario de demostración, los cobros y la consola del operador.
 */
import { readFileSync } from "node:fs";

const TIEMPO_MS = 20_000;
const OBJETIVO = new URL("./planes-objetivo.json", import.meta.url);

const args = process.argv.slice(2);
const url = args.find((a) => !a.startsWith("--"));
const pide = (n) => args.includes(`--${n}`);
const soloJson = pide("json");
const todas = !["planes", "legal", "cabeceras", "salud"].some(pide);

if (!url) {
  console.error("Falta la URL del ambiente, p. ej.: node scripts/cierre/verificar-produccion.mjs https://mi-app.example.com");
  process.exit(2);
}
const base = url.replace(/\/$/, "");

/** Una petición GET con tope de tiempo; nunca manda credenciales ni cabeceras propias */
async function traer(ruta) {
  const corte = AbortSignal.timeout(TIEMPO_MS);
  const res = await fetch(`${base}${ruta}`, { redirect: "follow", signal: corte });
  return { status: res.status, cabeceras: res.headers, texto: await res.text() };
}

const hallazgos = [];
const anotar = (paso, ok, detalle) => hallazgos.push({ paso, ok, detalle });

/** El ambiente responde y sirve el pack que corresponde; de paso dice si la lectura con IA está encendida */
async function salud() {
  try {
    const { status, texto } = await traer("/api/health");
    const j = JSON.parse(texto);
    anotar("salud", status === 200 && j.ok === true, `status ${status} · pack «${j.pack ?? "?"}» · lectura ${j.ai ?? "?"}`);
    if (j.ai === "local") anotar("lectura con IA", false, "responde «local»: la lectura con IA está apagada en este ambiente (falta LLM_API_KEY)");
  } catch (e) {
    anotar("salud", false, `no respondió: ${e instanceof Error ? e.name : "error"}`);
  }
}

/** Los planes publicados calzan con los decididos, campo por campo */
async function planes() {
  const esperado = JSON.parse(readFileSync(OBJETIVO, "utf8"));
  let vivos;
  try {
    const { texto } = await traer("/api/plans");
    vivos = JSON.parse(texto);
  } catch (e) {
    return anotar("planes", false, `no se pudieron leer: ${e instanceof Error ? e.name : "error"}`);
  }

  const porId = new Map((vivos.items ?? []).map((p) => [p.id, p]));
  for (const q of esperado.planes) {
    const p = porId.get(q.id);
    if (!p) {
      anotar(`plan ${q.id}`, false, "no existe en este ambiente: hay que crearlo");
      continue;
    }
    porId.delete(q.id);
    const difiere = [];
    if (p.nombre !== q.nombre) difiere.push(`nombre «${p.nombre}» → «${q.nombre}»`);
    if ((p.descripcion ?? "") !== q.descripcion) difiere.push("descripción");
    if ((p.precioMensual ?? "") !== q.precioMensual) difiere.push(`precio «${p.precioMensual || "vacío"}» → «${q.precioMensual}»`);
    if (p.limites?.trabajosMes !== q.limites.trabajosMes) difiere.push(`trabajos al mes ${p.limites?.trabajosMes} → ${q.limites.trabajosMes}`);
    if (p.limites?.miembros !== q.limites.miembros) difiere.push(`miembros ${p.limites?.miembros} → ${q.limites.miembros}`);
    if (p.visible !== q.visible) difiere.push(`visible ${p.visible} → ${q.visible}`);
    if (p.orden !== q.orden) difiere.push(`orden ${p.orden} → ${q.orden}`);
    anotar(`plan ${q.id}`, difiere.length === 0, difiere.length ? `hay que corregir: ${difiere.join(" · ")}` : "al día");
  }
  for (const [id, p] of porId) {
    const retirar = (esperado._retirar ?? []).find((r) => r.id === id);
    anotar(`plan ${id}`, false, `sobra${p.visible ? " y está visible" : ""}: ${retirar ? retirar.porque : "no está en la tabla decidida"}`);
  }
  anotar("días de prueba", vivos.diasPrueba === esperado.diasPrueba, `${vivos.diasPrueba} (se esperan ${esperado.diasPrueba})`);
}

/** Los textos legales ya no son borrador y no les quedan huecos sin llenar */
async function legal() {
  for (const ruta of ["/terminos", "/privacidad"]) {
    try {
      const { status, texto } = await traer(ruta);
      const problemas = [];
      if (status !== 200) problemas.push(`status ${status}`);
      if (/Versi[oó]n preliminar/i.test(texto)) problemas.push("dice «Versión preliminar»");
      if (/_{6,}/.test(texto)) problemas.push("tiene huecos sin llenar (______)");
      anotar(`legal ${ruta}`, problemas.length === 0, problemas.length ? problemas.join(" · ") : "definitivo y sin huecos");
    } catch (e) {
      anotar(`legal ${ruta}`, false, `no respondió: ${e instanceof Error ? e.name : "error"}`);
    }
  }
}

/** Las cabeceras de seguridad de RF-46 en la portada */
async function cabeceras() {
  try {
    const { cabeceras: h } = await traer("/");
    const hsts = h.get("strict-transport-security") ?? "";
    const csp = h.get("content-security-policy") ?? "";
    anotar("HSTS", /max-age=\d{6,}/.test(hsts), hsts || "no viene");
    anotar("CSP", csp.length > 0, csp ? `declarada (${csp.length} caracteres)` : "no viene");
    if (csp) anotar("CSP · sin 'unsafe-eval'", !csp.includes("unsafe-eval"), csp.includes("unsafe-eval") ? "la política permite eval" : "bien");
  } catch (e) {
    anotar("cabeceras", false, `no respondieron: ${e instanceof Error ? e.name : "error"}`);
  }
}

if (todas || pide("salud")) await salud();
if (todas || pide("planes")) await planes();
if (todas || pide("legal")) await legal();
if (todas || pide("cabeceras")) await cabeceras();

const fallan = hallazgos.filter((h) => !h.ok);
if (soloJson) {
  console.log(JSON.stringify({ url: base, ok: fallan.length === 0, hallazgos }, null, 2));
} else {
  console.log(`\nCierre 6 · ${base}\n`);
  for (const h of hallazgos) console.log(`  ${h.ok ? "PASA" : "FALLA"}  ${h.paso} — ${h.detalle}`);
  console.log(`\n${fallan.length === 0 ? "PASA: el ambiente quedó como debe." : `FALLA: quedan ${fallan.length} de ${hallazgos.length} por resolver.`}\n`);
}
process.exit(fallan.length === 0 ? 0 : 1);
