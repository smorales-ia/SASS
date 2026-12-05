export interface EntradaDemo {
  href: string;
  titulo: string;
  descripcion: string;
}

export interface GrupoDemo {
  id: string;
  titulo: string;
  entradas: EntradaDemo[];
}

export const gruposDemo: GrupoDemo[] = [
  {
    id: "acceso",
    titulo: "Acceso",
    entradas: [
      { href: "/demo/acceso/entrar", titulo: "Entrar", descripcion: "Formulario de ingreso. La acción simulada termina bien." },
      { href: "/demo/acceso/entrar/error", titulo: "Entrar con error", descripcion: "Muestra el error del servidor. Al tercer intento avisa del bloqueo temporal." },
      { href: "/demo/acceso/crear-cuenta", titulo: "Crear cuenta", descripcion: "Registro de empresa. Un correo @losaromos.cl simula una cuenta existente." },
      { href: "/demo/acceso/verificacion/verificando", titulo: "Verificando correo", descripcion: "Estado de carga mientras se confirma el enlace." },
      { href: "/demo/acceso/verificacion/listo", titulo: "Correo verificado", descripcion: "Confirmación con acceso al inicio." },
      { href: "/demo/acceso/verificacion/vencido", titulo: "Enlace de verificación vencido", descripcion: "Permite pedir un enlace nuevo." },
      { href: "/demo/acceso/olvide", titulo: "Olvidé mi contraseña", descripcion: "Formulario para pedir el enlace." },
      { href: "/demo/acceso/olvide/enviado", titulo: "Olvidé: enlace enviado", descripcion: "Mensaje único, exista o no el correo." },
      { href: "/demo/acceso/restablecer", titulo: "Restablecer contraseña", descripcion: "Contraseña nueva y repetición." },
      { href: "/demo/acceso/restablecer/listo", titulo: "Contraseña cambiada", descripcion: "Confirmación tras guardar." },
      { href: "/demo/acceso/restablecer/vencido", titulo: "Enlace de restablecer vencido", descripcion: "Permite pedir un enlace nuevo." },
      { href: "/demo/acceso/invitacion", titulo: "Invitación", descripcion: "Aceptar la invitación a una empresa." },
      { href: "/demo/acceso/invitacion/vencida", titulo: "Invitación vencida", descripcion: "Invitación vencida o anulada." },
    ],
  },
];
