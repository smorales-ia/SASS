import Link from "next/link";
import { ArrowRight } from "lucide-react";

const GRUPOS: {
  titulo: string;
  descripcion: string;
  enlaces: { etiqueta: string; href: string; nota?: string }[];
}[] = [
  {
    titulo: "Perfil",
    descripcion: "Nombre, correo y cambio de contraseña.",
    enlaces: [
      { etiqueta: "Como administrador", href: "/demo/configuracion/perfil" },
      { etiqueta: "Como lector", href: "/demo/configuracion/perfil?rol=lector" },
      { etiqueta: "Correo sin confirmar", href: "/demo/configuracion/perfil?correo=sin-confirmar" },
    ],
  },
  {
    titulo: "Empresa",
    descripcion: "Nombre de la empresa y datos de facturación con validación de RUT.",
    enlaces: [
      { etiqueta: "Como administrador", href: "/demo/configuracion/empresa" },
      { etiqueta: "Como lector (solo lectura)", href: "/demo/configuracion/empresa?rol=lector" },
      { etiqueta: "Datos de facturación vacíos", href: "/demo/configuracion/empresa?caso=vacia" },
    ],
  },
  {
    titulo: "Equipo",
    descripcion: "Miembros, roles, invitaciones y límite del plan.",
    enlaces: [
      { etiqueta: "Como administrador", href: "/demo/configuracion/equipo" },
      { etiqueta: "Como lector (solo lectura)", href: "/demo/configuracion/equipo?rol=lector" },
      { etiqueta: "Con invitaciones pendientes", href: "/demo/configuracion/equipo?caso=invitaciones" },
      { etiqueta: "Límite del plan alcanzado", href: "/demo/configuracion/equipo?caso=limite" },
      { etiqueta: "Cargando", href: "/demo/configuracion/equipo?caso=cargando" },
      { etiqueta: "Error al cargar", href: "/demo/configuracion/equipo?caso=error" },
    ],
  },
  {
    titulo: "Seguridad",
    descripcion: "Sesiones activas y cierre de sesiones.",
    enlaces: [
      { etiqueta: "Varias sesiones", href: "/demo/configuracion/seguridad" },
      { etiqueta: "Como lector", href: "/demo/configuracion/seguridad?rol=lector" },
      { etiqueta: "Solo esta sesión", href: "/demo/configuracion/seguridad?caso=vacio" },
      { etiqueta: "Cargando", href: "/demo/configuracion/seguridad?caso=cargando" },
      { etiqueta: "Error al cargar", href: "/demo/configuracion/seguridad?caso=error" },
    ],
  },
  {
    titulo: "Avisos",
    descripcion: "Preferencias de avisos por correo con guardado inmediato.",
    enlaces: [
      { etiqueta: "Como administrador", href: "/demo/configuracion/avisos" },
      { etiqueta: "Como lector", href: "/demo/configuracion/avisos?rol=lector" },
      { etiqueta: "Sin preferencias", href: "/demo/configuracion/avisos?caso=vacio" },
      { etiqueta: "Cargando", href: "/demo/configuracion/avisos?caso=cargando" },
      { etiqueta: "Error al cargar", href: "/demo/configuracion/avisos?caso=error" },
    ],
  },
  {
    titulo: "Plan y Privacidad",
    descripcion: "Espacios reservados dentro del marco; se diseñan en otros grupos.",
    enlaces: [
      { etiqueta: "Plan", href: "/demo/configuracion/plan" },
      { etiqueta: "Privacidad", href: "/demo/configuracion/privacidad" },
    ],
  },
];

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">Demostraciones</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground text-pretty">
          Grupo configuración. Las acciones se simulan con un retardo de 600 ms. Para ver errores:
          invita un correo que ya es miembro, usa la contraseña actual «incorrecta» o cambia el aviso
          «Cuota del mes por agotarse».
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {GRUPOS.map((g) => (
          <section key={g.titulo} aria-labelledby={`g-${g.titulo}`} className="flex flex-col gap-3 rounded-lg border bg-card p-5">
            <div className="flex flex-col gap-1">
              <h2 id={`g-${g.titulo}`} className="font-semibold">
                {g.titulo}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{g.descripcion}</p>
            </div>
            <ul className="flex flex-col">
              {g.enlaces.map((e) => (
                <li key={e.href}>
                  <Link
                    href={e.href}
                    className="group flex items-center justify-between gap-3 rounded-md px-2 py-2 text-sm outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {e.etiqueta}
                    <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
