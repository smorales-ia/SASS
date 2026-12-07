/** RUT chileno: formato 12.345.678-9 mientras se escribe y revisión del dígito verificador. */

function limpiarRut(valor: string): string {
  return valor.replace(/[^0-9kK]/g, "").toUpperCase();
}

/** Dígito verificador (módulo 11) de un cuerpo de solo dígitos. */
export function calcularDv(cuerpo: string): string {
  let suma = 0;
  let factor = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  if (resto === 11) return "0";
  if (resto === 10) return "K";
  return String(resto);
}

/** Da formato 12.345.678-9 mientras se escribe. */
export function formatearRut(valor: string): string {
  const limpio = limpiarRut(valor).slice(0, 9);
  if (limpio.length <= 1) return limpio;
  const cuerpo = limpio.slice(0, -1).replace(/\D/g, "");
  const dv = limpio.slice(-1);
  return `${cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}-${dv}`;
}

/** El problema de un RUT escrito, o `null` si es válido. */
export function validarRut(valor: string): string | null {
  const limpio = limpiarRut(valor);
  if (limpio.length === 0) return "Escribe el RUT de la empresa.";
  if (limpio.length < 8) return "El RUT está incompleto. Usa el formato 12.345.678-9.";
  const cuerpo = limpio.slice(0, -1);
  if (!/^\d+$/.test(cuerpo)) return "El RUT solo puede tener números antes del guion.";
  if (calcularDv(cuerpo) !== limpio.slice(-1)) {
    return "El dígito verificador no coincide. Revisa el RUT en tu documento tributario.";
  }
  return null;
}
