/**
 * Ayudante de pruebas (tarea 136 · RO-99): busca un correo enviado por asunto y destinatario, nunca por su posición
 * en la lista de envíos. Así, un correo nuevo que la app mande antes o después no rompe la prueba que lee otro.
 * La lista es de objetos con la forma de `MensajeCorreo` (`src/avisos/correo.ts`): basta con `para` y `asunto`.
 */

/** Lo que identifica un correo en una prueba */
export interface CorreoBuscado {
  asunto: string;
  para: string;
}

type ConAsuntoYPara = { asunto: string; para: string };

/** Todos los correos con ese asunto y ese destinatario, en el orden en que se enviaron (puede ser `[]`) */
export function correosCon<T extends ConAsuntoYPara>(lista: readonly T[], buscado: CorreoBuscado): T[] {
  return lista.filter((c) => c.asunto === buscado.asunto && c.para === buscado.para);
}

/** El único correo con ese asunto y ese destinatario; con cero o con más de uno lanza un `Error` que nombra lo buscado */
export function correoCon<T extends ConAsuntoYPara>(lista: readonly T[], buscado: CorreoBuscado): T {
  const hallados = correosCon(lista, buscado);
  if (hallados.length !== 1) {
    const enviados = lista.map((c) => `«${c.asunto}» a ${c.para}`).join("; ") || "ninguno";
    throw new Error(
      `Se esperaba un solo correo con asunto «${buscado.asunto}» para ${buscado.para} y hay ${hallados.length}. Enviados: ${enviados}`,
    );
  }
  return hallados[0] as T;
}
