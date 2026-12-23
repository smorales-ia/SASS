/**
 * Mensajes de la página de contacto (Spec RF-54). Es el único módulo que abre la colección global `contactos`: recibe
 * un mensaje (validación, campo trampa, guardar y avisar a los operadores), lo lista para la consola, lo marca como
 * respondido y borra los de más de 12 meses (tarea `limpieza`, RF-28).
 *
 * - No guarda la IP de quien escribe: el límite de 5 por hora vive en `intentos` con la IP resumida (`auth/intentos.ts`).
 * - El correo a los operadores no lleva el mensaje ni los datos de contacto (minimización): solo la empresa y el enlace
 *   a la consola. Un correo que falla queda en el log sin datos de quien escribe y no cambia la respuesta.
 */
import type { Collection, Store } from "../store/store";
import { type Correo, botonCorreo, htmlCorreo } from "../avisos/correo";
import { TEXTO_CONTACTO_OPERADOR, armarTexto } from "../avisos/textos";
import { HttpError, newId, nowIso } from "../util/misc";
import { enlaceApp } from "./acciones";
import type { OperadorPublico } from "./operadores";

/** Un mensaje guardado de la página de contacto */
export interface Contacto {
  id: string;
  nombre: string;
  correo: string;
  empresa: string;
  /** Opcional: sin teléfono, la clave no está */
  telefono?: string;
  mensaje: string;
  /** Cuándo llegó (ISO 8601, UTC) */
  creado: string;
  /** Cuándo un operador lo marcó como respondido (ISO 8601, UTC); sin la clave, pendiente */
  respondido?: string;
  /** Id del operador que lo marcó */
  respondidoPor?: string;
}

/** Lo que llega en `POST contacto`; `sitio` es el campo trampa */
export interface EntradaContacto {
  nombre?: unknown;
  correo?: unknown;
  empresa?: unknown;
  telefono?: unknown;
  mensaje?: unknown;
  sitio?: unknown;
}

/** Respuesta al visitante: la misma con un mensaje guardado o descartado por el campo trampa */
export const MENSAJE_CONTACTO_RECIBIDO = "Recibimos tu mensaje. Te respondemos por correo.";
/** Respuesta 413 de un cuerpo más grande que el tope de la ruta */
export const MENSAJE_CONTACTO_LARGO = "El mensaje es demasiado largo. Acórtalo y vuelve a enviarlo.";
/** Ruta de la sección de la consola: va en el enlace del correo a los operadores */
export const PANTALLA_CONTACTOS = "/plataforma/contactos";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const NO_EXISTE = "No encontramos lo que buscas";

const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export interface ContactosConfig {
  store: Store;
  correo: Correo;
  /** Nombre del producto (`pack.branding.productName`): va en el correo a los operadores */
  producto: string;
  /** Los operadores de la plataforma; solo los activos reciben el correo */
  operadores: () => Promise<OperadorPublico[]>;
}

export class Contactos {
  constructor(private o: ContactosConfig) {}

  private get col(): Collection<Contacto> {
    return this.o.store.collection<Contacto>("contactos");
  }

  /**
   * Recibe un mensaje: con el campo trampa lleno, lo descarta sin guardar ni avisar; si falta un campo, 400 con su texto
   * y nada guardado; si no, lo guarda y avisa a cada operador activo
   */
  async recibir(input: EntradaContacto): Promise<{ mensaje: string }> {
    if (texto(input.sitio)) return { mensaje: MENSAJE_CONTACTO_RECIBIDO };
    const nombre = texto(input.nombre);
    const correo = texto(input.correo);
    const empresa = texto(input.empresa);
    const telefono = texto(input.telefono);
    const mensaje = texto(input.mensaje);
    if (!nombre) throw new HttpError(400, "Escribe tu nombre.");
    if (!correo) throw new HttpError(400, "Escribe tu correo.");
    if (!EMAIL_RE.test(correo)) throw new HttpError(400, "Escribe un correo válido, por ejemplo nombre@empresa.cl.");
    if (!empresa) throw new HttpError(400, "Escribe el nombre de tu empresa.");
    if (!mensaje) throw new HttpError(400, "Escribe tu mensaje.");
    const registro: Contacto = { id: newId("ct_"), nombre, correo, empresa, ...(telefono ? { telefono } : {}), mensaje, creado: nowIso() };
    await this.col.insert(registro);
    await this.avisar(empresa);
    return { mensaje: MENSAJE_CONTACTO_RECIBIDO };
  }

  /** Correo a cada operador activo. Un envío que falla deja una línea en el log, sin datos de quien escribe */
  private async avisar(empresa: string): Promise<void> {
    const producto = this.o.producto;
    const enlace = enlaceApp(PANTALLA_CONTACTOS);
    const { asunto, cuerpo } = armarTexto(TEXTO_CONTACTO_OPERADOR, { empresa, producto, enlace });
    const html = htmlCorreo(asunto, cuerpo, botonCorreo("contacto_operador", enlace, producto), producto);
    let activos: OperadorPublico[];
    try {
      activos = (await this.o.operadores()).filter((op) => op.activo);
    } catch (e) {
      console.error(`[capabase] no se pudo leer la lista de operadores para avisar de un contacto: ${(e as Error)?.message ?? "error inesperado"}`);
      return;
    }
    for (const op of activos) {
      try {
        await this.o.correo.enviar({ para: op.email, asunto, texto: cuerpo, html });
      } catch (e) {
        console.error(`[capabase] no se pudo enviar el aviso de contacto a un operador (${this.o.correo.proveedor}): ${(e as Error)?.message ?? "error inesperado"}`);
      }
    }
  }

  /** Todos los mensajes, del más nuevo al más viejo */
  async listar(): Promise<Contacto[]> {
    return (await this.col.find()).sort((a, b) => b.creado.localeCompare(a.creado));
  }

  /** Marca un mensaje como respondido; repetirlo no cambia la primera fecha. Uno inexistente, 404 */
  async marcarRespondido(op: Pick<OperadorPublico, "id">, id: string): Promise<void> {
    const actual = await this.col.get(id);
    if (!actual) throw new HttpError(404, NO_EXISTE);
    if (actual.respondido) return;
    await this.col.update(id, (c) => {
      if (c.respondido) return;
      c.respondido = nowIso();
      c.respondidoPor = op.id;
    });
  }

  /** Tarea `limpieza` (RF-28): borra los mensajes de más de 12 meses de calendario desde `creado` (UTC); devuelve cuántos */
  async borrarViejos(ahora: Date): Promise<number> {
    const limite = new Date(ahora.getTime());
    limite.setUTCFullYear(limite.getUTCFullYear() - 1);
    const corte = limite.toISOString();
    let n = 0;
    for (const c of await this.col.find((x) => typeof x.creado === "string" && x.creado < corte)) {
      if (await this.col.remove(c.id)) n++;
    }
    return n;
  }
}
