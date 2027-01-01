/**
 * Utilidades de localización chilena: RUT, números es-CL y montos en palabras
 * según la convención notarial ("trescientos veintiuno coma treinta y siete").
 * Sin dependencias: se puede usar en el navegador y en el servidor.
 */

// ───────────────────────── RUT ─────────────────────────

export function cleanRut(rut: string): string {
  return rut.replace(/[^0-9kK]/g, "").toUpperCase();
}

export function rutCheckDigit(body: string | number): string {
  const digits = String(body).replace(/\D/g, "");
  let sum = 0;
  let mul = 2;
  for (let i = digits.length - 1; i >= 0; i--) {
    sum += Number(digits[i]) * mul;
    mul = mul === 7 ? 2 : mul + 1;
  }
  const res = 11 - (sum % 11);
  return res === 11 ? "0" : res === 10 ? "K" : String(res);
}

export function isValidRut(rut: string | null | undefined): boolean {
  if (!rut) return false;
  const c = cleanRut(rut);
  if (c.length < 2) return false;
  const body = c.slice(0, -1);
  const dv = c.slice(-1);
  if (!/^\d+$/.test(body)) return false;
  return rutCheckDigit(body) === dv;
}

/** "12345678-5" → "12.345.678-5" */
export function formatRut(rut: string | null | undefined): string {
  if (!rut) return "";
  const c = cleanRut(rut);
  if (c.length < 2) return rut;
  const body = c.slice(0, -1);
  const dv = c.slice(-1);
  return `${body.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}-${dv}`;
}

// ───────────────────────── Números ─────────────────────────

/**
 * Interpreta números escritos a la chilena o a la inglesa y devuelve el canónico
 * con punto decimal y sin separador de miles: "2.400,50" → "2400.5", "0.063" → "0.063".
 * Devuelve null si no hay número. Con `keepZeros` (campo con `keepDecimals`, tarea #95) un texto conserva los ceros a la
 * derecha de sus decimales: "10,02566400" → "10.02566400"; un número de planilla no los trae.
 */
export function parseNumber(input: string | number | null | undefined, opts: NumberOptions = {}): string | null {
  if (input === null || input === undefined) return null;
  if (typeof input === "number") return Number.isFinite(input) ? trimZeros(String(input)) : null;
  let s = String(input).trim();
  if (!s) return null;
  s = s.replace(/\s/g, "").replace(/(UF|U\.F\.|\$|CLP|%|m2|m²|USD)/gi, "");
  const m = s.match(/-?[\d.,]+/);
  if (!m) return null;
  s = m[0].replace(/[.,]+$/, "");
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma >= 0 && lastDot >= 0) {
    // el separador que aparece último es el decimal
    if (lastComma > lastDot) s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
  } else if (lastComma >= 0) {
    const parts = s.split(",");
    // "1,650" con 3 decimales exactos y más de un grupo → miles; si no, decimal
    s = parts.length > 2 ? parts.join("") : s.replace(",", ".");
  } else if (lastDot >= 0) {
    const parts = s.split(".");
    // "2.400" o "1.234.567" → miles (convención chilena); "0.063", "10.025664" → decimal
    const looksThousands = parts.length > 2 || (parts.length === 2 && parts[1].length === 3 && parts[0] !== "0" && parts[0] !== "-0");
    if (looksThousands) s = parts.join("");
  }
  if (!/^-?\d*(\.\d+)?$/.test(s) || s === "" || s === "-") return null;
  return opts.keepZeros ? trimLeadingZeros(s) : trimZeros(s);
}

/** Opciones de lectura y formato de un número (tarea #95) */
export interface NumberOptions {
  /** Conserva los ceros a la derecha de los decimales de un texto */
  keepZeros?: boolean;
}

/** Como `trimZeros`, pero solo quita los ceros a la izquierda de la parte entera */
function trimLeadingZeros(s: string): string {
  if (!s.includes(".")) return s.replace(/^(-?)0+(?=\d)/, "$1");
  const [i, d] = s.split(".");
  return `${i.replace(/^(-?)0+(?=\d)/, "$1") || "0"}.${d}`;
}

function trimZeros(s: string): string {
  if (!s.includes(".")) return s.replace(/^(-?)0+(?=\d)/, "$1");
  let [i, d] = s.split(".");
  i = i.replace(/^(-?)0+(?=\d)/, "$1") || "0";
  d = d.replace(/0+$/, "");
  return d ? `${i}.${d}` : i;
}

/** Formatea un canónico en es-CL sin perder decimales: "2400.5" → "2.400,50" (decimals=2) */
export function formatNumber(canonical: string | number | null | undefined, decimals?: number, opts: NumberOptions = {}): string {
  if (canonical === null || canonical === undefined || canonical === "") return "";
  const c = parseNumber(typeof canonical === "number" ? canonical : String(canonical), opts);
  if (c === null) return String(canonical);
  const neg = c.startsWith("-");
  let [i, d = ""] = (neg ? c.slice(1) : c).split(".");
  if (decimals !== undefined) {
    if (d.length < decimals) d = d.padEnd(decimals, "0");
    // nunca se redondea un dato legal: si trae más decimales que los pedidos, se muestran todos
  }
  const int = i.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${neg ? "-" : ""}${int}${d ? "," + d : ""}`;
}

/** Suma exacta de canónicos decimales (sin errores de punto flotante) */
export function sumDecimals(values: Array<string | null | undefined>): string {
  const nums = values.filter((v): v is string => !!v && parseNumber(v) !== null).map((v) => parseNumber(v)!);
  const scale = Math.max(0, ...nums.map((n) => (n.split(".")[1] ?? "").length));
  let total = 0n;
  for (const n of nums) total += toScaled(n, scale);
  return fromScaled(total, scale);
}

export function equalDecimals(a: string | null | undefined, b: string | null | undefined): boolean {
  const pa = parseNumber(a ?? null);
  const pb = parseNumber(b ?? null);
  if (pa === null || pb === null) return false;
  const scale = Math.max((pa.split(".")[1] ?? "").length, (pb.split(".")[1] ?? "").length);
  return toScaled(pa, scale) === toScaled(pb, scale);
}

function toScaled(n: string, scale: number): bigint {
  const neg = n.startsWith("-");
  const [i, d = ""] = (neg ? n.slice(1) : n).split(".");
  const v = BigInt(i + d.padEnd(scale, "0"));
  return neg ? -v : v;
}

function fromScaled(v: bigint, scale: number): string {
  const neg = v < 0n;
  let s = (neg ? -v : v).toString().padStart(scale + 1, "0");
  const out = scale ? `${s.slice(0, -scale)}.${s.slice(-scale)}` : s;
  return (neg ? "-" : "") + trimZeros(out);
}

// ───────────────────────── Números en palabras ─────────────────────────

const UNITS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
const TENS = ["", "", "veinte", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const HUNDREDS = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];

export interface WordsOptions {
  /** Género del sustantivo que acompaña: "Unidades de Fomento" es femenino → "doscientas una" */
  feminine?: boolean;
}

function below100(n: number, o: WordsOptions, apocope: boolean): string {
  if (n < 30) {
    let w = UNITS[n];
    if (n === 1) w = o.feminine ? "una" : apocope ? "un" : "uno";
    if (n === 21) w = o.feminine ? "veintiuna" : apocope ? "veintiún" : "veintiuno";
    return w;
  }
  const t = Math.floor(n / 10);
  const u = n % 10;
  if (u === 0) return TENS[t];
  const unit = u === 1 ? (o.feminine ? "una" : apocope ? "un" : "uno") : UNITS[u];
  return `${TENS[t]} y ${unit}`;
}

function below1000(n: number, o: WordsOptions, apocope: boolean): string {
  if (n === 100) return "cien";
  const h = Math.floor(n / 100);
  const r = n % 100;
  let hw = HUNDREDS[h];
  if (o.feminine && h > 1) hw = hw.replace("ientos", "ientas");
  const parts = [hw, r ? below100(r, o, apocope) : ""].filter(Boolean);
  return parts.join(" ");
}

/** Entero no negativo en palabras (hasta billones). */
export function integerToWords(input: number | bigint | string, o: WordsOptions = {}, apocope = false): string {
  let n = BigInt(String(input).replace(/\D/g, "") || "0");
  if (n === 0n) return "cero";
  const groups: number[] = [];
  while (n > 0n) {
    groups.push(Number(n % 1000n));
    n /= 1000n;
  }
  // groups[0]=unidades, [1]=miles, [2]=millones, [3]=miles de millones, [4]=billones
  const words: string[] = [];
  for (let g = groups.length - 1; g >= 0; g--) {
    const v = groups[g];
    if (!v) continue;
    const isMillionLevel = g === 2 || g === 4;
    const isThousand = g === 1 || g === 3;
    if (isThousand) {
      if (v !== 1) words.push(below1000(v, o, true));
      words.push("mil");
      if (g === 3 && !groups[2]) words.push("millones");
    } else if (isMillionLevel) {
      // "millones" es masculino: "veintiún millones", "un millón"
      const mo = { feminine: false };
      words.push(v === 1 ? "un" : below1000(v, mo, true));
      words.push(g === 2 ? (v === 1 && !groups[3] ? "millón" : "millones") : v === 1 ? "billón" : "billones");
    } else {
      words.push(below1000(v, o, apocope));
    }
  }
  return words.join(" ").replace(/\s+/g, " ").trim();
}

/**
 * RUT en palabras: el cuerpo, «guion» y el dígito verificador ("k" si es K).
 * "11.111.111-1" → "once millones ciento once mil ciento once guion uno". Vacío o con dígito inválido → null.
 */
export function rutToWords(rut: string | null | undefined): string | null {
  if (!rut || !isValidRut(rut)) return null;
  const c = cleanRut(rut);
  const dv = c.slice(-1);
  return `${integerToWords(c.slice(0, -1))} guion ${dv === "K" ? "k" : integerToWords(dv)}`;
}

/**
 * Número decimal en palabras, convención notarial chilena:
 * "321.37" → "trescientos veintiuno coma treinta y siete"; "91.03" → "noventa y uno coma cero tres".
 * Los ceros a la izquierda de la parte decimal se leen uno a uno.
 */
export function numberToWords(canonical: string | number | null | undefined, o: WordsOptions = {}): string {
  const c = parseNumber(canonical === undefined ? null : (canonical as string | number | null));
  if (c === null) return "";
  const neg = c.startsWith("-");
  const [i, d] = (neg ? c.slice(1) : c).split(".");
  let out = integerToWords(i, o);
  if (d) {
    const lead = d.match(/^0*/)![0].length;
    const rest = d.slice(lead);
    const decWords = [...Array(lead).fill("cero"), rest ? integerToWords(rest, o) : ""].filter(Boolean).join(" ");
    out += ` coma ${decWords}`;
  }
  return (neg ? "menos " : "") + out;
}

/** Igual que numberToWords pero fuerza los decimales indicados ("67.02" con 2 → "sesenta y siete coma cero dos") */
export function numberToWordsFixed(canonical: string | number | null | undefined, decimals: number, o: WordsOptions = {}): string {
  const c = parseNumber(canonical === undefined ? null : (canonical as string | number | null));
  if (c === null) return "";
  const [i, d = ""] = c.replace("-", "").split(".");
  const dec = d.length >= decimals ? d : d.padEnd(decimals, "0");
  if (!decimals && !d) return numberToWords(i, o);
  const lead = dec.match(/^0*/)![0].length;
  const rest = dec.slice(lead);
  const decWords = [...Array(lead).fill("cero"), rest ? integerToWords(rest, o) : ""].filter(Boolean).join(" ");
  return `${c.startsWith("-") ? "menos " : ""}${integerToWords(i, o)} coma ${decWords}`;
}

// ───────────────────────── Fechas ─────────────────────────

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Acepta "23-01-2026", "23/01/2026", "2026-01-23", "23 de enero de 2026" → ISO "2026-01-23" */
export function parseDate(input: string | null | undefined): string | null {
  if (!input) return null;
  const s = String(input).trim().toLowerCase();
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (m) {
    const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    return iso(y, +m[2], +m[1]);
  }
  m = s.match(/(\d{1,2})\s+de\s+([a-záéíóú]+)\s+(?:de|del)\s+(\d{4})/);
  if (m) {
    const mi = MONTHS.indexOf(m[2]);
    if (mi >= 0) return iso(+m[3], mi + 1, +m[1]);
  }
  return null;
}

function iso(y: number, mo: number, d: number): string | null {
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** "2026-01-23" → "23 de enero de 2026" */
export function formatDateLong(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const m = isoDate.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoDate;
  return `${+m[3]} de ${MONTHS[+m[2] - 1]} de ${m[1]}`;
}

/** Período "2026-12" → "diciembre de 2026"; un texto que no es AAAA-MM vuelve tal cual */
export function formatMonthLong(periodo: string | null | undefined): string {
  if (!periodo) return "";
  const m = periodo.match(/^(\d{4})-(\d{2})$/);
  if (!m || +m[2] < 1 || +m[2] > 12) return periodo;
  return `${MONTHS[+m[2] - 1]} de ${m[1]}`;
}

/** "2026-01-23" → "veintitrés de enero de dos mil veintiséis" */
export function formatDateWords(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const m = isoDate.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoDate;
  return `${integerToWords(+m[3], {}, true)} de ${MONTHS[+m[2] - 1]} de ${integerToWords(+m[1])}`;
}

/** "2026-01-23" → "23-01-2026" */
export function formatDateShort(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const m = isoDate.match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : isoDate;
}

// El único formateador de America/Santiago del núcleo (RF-28, tarea 63): día, hora y minuto de un instante, con su cambio
// de horario. Todo cálculo de «día de Santiago» pasa por las funciones de abajo.
let santiagoFmt: Intl.DateTimeFormat | null = null;

/** Las partes de un instante en America/Santiago (hora 00 a 23); `null` si no es una fecha */
function santiagoParts(at: Date | string | number): { year: string; month: string; day: string; hour: string; minute: string } | null {
  const d = at instanceof Date ? at : new Date(at);
  if (Number.isNaN(d.getTime())) return null;
  santiagoFmt ??= new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(santiagoFmt.formatToParts(d).map((x) => [x.type, x.value]));
  if (!p.year || !p.month || !p.day || !p.hour || !p.minute) return null;
  return { year: p.year, month: p.month, day: p.day, hour: p.hour, minute: p.minute };
}

/**
 * Mes calendario de America/Santiago (con su cambio de horario) al que pertenece un instante: "AAAA-MM". Un instante del
 * 1 de diciembre a las 02:30 UTC es el 30 de noviembre a las 23:30 en Santiago → "2026-11". `null` si no es una fecha.
 */
export function santiagoMonth(at: Date | string | number): string | null {
  const p = santiagoParts(at);
  return p ? `${p.year}-${p.month}` : null;
}

/** Día de America/Santiago de un instante: "AAAA-MM-DD" (21-nov-2026 02:30 UTC → "2026-11-20"). `null` si no es una fecha */
export function santiagoDay(at: Date | string | number): string | null {
  const p = santiagoParts(at);
  return p ? `${p.year}-${p.month}-${p.day}` : null;
}

/** Día "AAAA-MM-DD", hora "HH" (00 a 23) y minuto "MM" de un instante en America/Santiago. `null` si no es una fecha */
export function santiagoDateTime(at: Date | string | number): { dia: string; hora: string; minuto: string } | null {
  const p = santiagoParts(at);
  return p ? { dia: `${p.year}-${p.month}-${p.day}`, hora: p.hour, minuto: p.minute } : null;
}

// ───────────────────────── Ordinales de cláusulas ─────────────────────────

const ORD_F = ["", "PRIMERA", "SEGUNDA", "TERCERA", "CUARTA", "QUINTA", "SEXTA", "SÉPTIMA", "OCTAVA", "NOVENA", "DÉCIMA", "UNDÉCIMA", "DUODÉCIMA", "DÉCIMA TERCERA", "DÉCIMA CUARTA", "DÉCIMA QUINTA", "DÉCIMA SEXTA", "DÉCIMA SÉPTIMA", "DÉCIMA OCTAVA", "DÉCIMA NOVENA", "VIGÉSIMA"];
const ORD_TENS_F = ["", "", "VIGÉSIMA", "TRIGÉSIMA", "CUADRAGÉSIMA", "QUINCUAGÉSIMA"];
const ORD_UNITS_F = ["", "PRIMERA", "SEGUNDA", "TERCERA", "CUARTA", "QUINTA", "SEXTA", "SÉPTIMA", "OCTAVA", "NOVENA"];

/** 1 → "PRIMERA", 23 → "VIGÉSIMA TERCERA" (femenino); masculino con feminine=false */
export function ordinal(n: number, feminine = true): string {
  let w: string;
  if (n <= 20) w = ORD_F[n];
  else w = `${ORD_TENS_F[Math.floor(n / 10)]}${n % 10 ? " " + ORD_UNITS_F[n % 10] : ""}`;
  if (!feminine) w = w.replace(/A\b/g, "O").replace(/PRIMERO\b/, "PRIMERO");
  return w;
}
