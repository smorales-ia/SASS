import type { Metadata } from "next"
import Link from "next/link"
import { nombreProductoDemo } from "@/lib/mock"

export const metadata: Metadata = { title: "Demostraciones" }

type Enlace = { etiqueta: string; href: string }
type Grupo = { titulo: string; descripcion: string; principal: Enlace; estados: Enlace[] }

const p = "/demo/plataforma"

const estadosLista = (ruta: string): Enlace[] => [
  { etiqueta: "Cargando", href: `${ruta}?estado=cargando` },
  { etiqueta: "Vacío", href: `${ruta}?estado=vacio` },
  { etiqueta: "Error de carga", href: `${ruta}?estado=error` },
]

const grupos: Grupo[] = [
  {
    titulo: "Entrar",
    descripcion: "Correo y contraseña, luego código de la app de autenticación o código de respaldo.",
    principal: { etiqueta: "Paso 1", href: `${p}/entrar` },
    estados: [
      { etiqueta: "Paso 2", href: `${p}/entrar?paso=2` },
      { etiqueta: "Con error", href: `${p}/entrar?fallo=1` },
      { etiqueta: "Paso 2 con error", href: `${p}/entrar?paso=2&fallo=1` },
    ],
  },
  {
    titulo: "Alta de operador",
    descripcion: "Nombre, contraseña y configuración de la app de autenticación con QR de ejemplo.",
    principal: { etiqueta: "Formulario", href: `${p}/alta` },
    estados: [
      { etiqueta: "Códigos de respaldo", href: `${p}/alta?paso=codigos` },
      { etiqueta: "Con error", href: `${p}/alta?fallo=1` },
    ],
  },
  { titulo: "Resumen", descripcion: "Indicadores, pruebas que terminan y pagos pendientes.", principal: { etiqueta: "Resumen", href: p }, estados: estadosLista(p) },
  { titulo: "Empresas", descripcion: "Búsqueda, filtros por estado y plan, y paginación.", principal: { etiqueta: "Lista", href: `${p}/empresas` }, estados: estadosLista(`${p}/empresas`) },
  {
    titulo: "Detalle de empresa",
    descripcion: "Pestañas y diálogos de cada acción con motivo obligatorio.",
    principal: { etiqueta: "Empresa activa", href: `${p}/empresas/emp_01` },
    estados: [
      { etiqueta: "Suspender", href: `${p}/empresas/emp_01?accion=suspender` },
      { etiqueta: "Reactivar", href: `${p}/empresas/emp_04?accion=reactivar` },
      { etiqueta: "Cambiar plan", href: `${p}/empresas/emp_01?accion=cambiar_plan` },
      { etiqueta: "Extender prueba", href: `${p}/empresas/emp_02?accion=extender_prueba` },
      { etiqueta: "Registrar pago manual", href: `${p}/empresas/emp_03?accion=pago_manual` },
      { etiqueta: "Sincronizar", href: `${p}/empresas/emp_01?accion=sincronizar` },
      { etiqueta: "Sincronizar con error", href: `${p}/empresas/emp_01?accion=sincronizar&fallo=1` },
      { etiqueta: "Entrar como soporte", href: `${p}/empresas/emp_01?accion=soporte` },
      { etiqueta: "Empresa en prueba", href: `${p}/empresas/emp_02` },
      { etiqueta: "Empresa suspendida", href: `${p}/empresas/emp_04` },
    ],
  },
  {
    titulo: "Planes",
    descripcion: "Tabla de planes y diálogo para crear o editar.",
    principal: { etiqueta: "Lista", href: `${p}/planes` },
    estados: [
      { etiqueta: "Nuevo plan", href: `${p}/planes?dialogo=nuevo` },
      { etiqueta: "Editar plan", href: `${p}/planes?dialogo=editar` },
      { etiqueta: "Guardar con error", href: `${p}/planes?dialogo=editar&fallo=1` },
      ...estadosLista(`${p}/planes`),
    ],
  },
  {
    titulo: "Cobros",
    descripcion: "Filtros por estado y período, factura y anulación de cobros manuales.",
    principal: { etiqueta: "Lista", href: `${p}/cobros` },
    estados: [
      { etiqueta: "Registrar factura", href: `${p}/cobros?dialogo=factura` },
      { etiqueta: "Anular", href: `${p}/cobros?dialogo=anular` },
      ...estadosLista(`${p}/cobros`),
    ],
  },
  {
    titulo: "Envíos de avisos",
    descripcion: "Envíos por canal con reintento de los fallidos.",
    principal: { etiqueta: "Lista", href: `${p}/avisos` },
    estados: [{ etiqueta: "Reintento con error", href: `${p}/avisos?fallo=1` }, ...estadosLista(`${p}/avisos`)],
  },
  { titulo: "Bitácora", descripcion: "Registro cronológico de acciones de operadores.", principal: { etiqueta: "Lista", href: `${p}/bitacora` }, estados: estadosLista(`${p}/bitacora`) },
  {
    titulo: "Operadores",
    descripcion: "Invitar y desactivar operadores. Tu fila no tiene acciones.",
    principal: { etiqueta: "Lista", href: `${p}/operadores` },
    estados: [
      { etiqueta: "Invitar", href: `${p}/operadores?dialogo=invitar` },
      { etiqueta: "Desactivar", href: `${p}/operadores?dialogo=desactivar` },
      { etiqueta: "Invitar con error", href: `${p}/operadores?dialogo=invitar&fallo=1` },
      ...estadosLista(`${p}/operadores`),
    ],
  },
]

const claseEnlace =
  "rounded-sm underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"

export default function DemoIndex() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">Demostraciones · producto de ejemplo: {nombreProductoDemo}</p>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">Plataforma: consola interna</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground text-pretty">
          Pantallas para quien vende y atiende el producto. Los datos son ficticios y cada acción simula una espera de 600 ms. Agrega{" "}
          <code className="rounded bg-muted px-1 font-mono text-xs">?fallo=1</code> a cualquier página para ver los mensajes de error.
        </p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2">
        {grupos.map((g) => (
          <li key={g.titulo} className="flex flex-col gap-3 rounded-lg border bg-card p-5">
            <div className="flex flex-col gap-1">
              <h2 className="font-semibold">
                <Link href={g.principal.href} className={claseEnlace}>
                  {g.titulo}
                </Link>
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{g.descripcion}</p>
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm" aria-label={`Estados de ${g.titulo}`}>
              <li>
                <Link href={g.principal.href} className={`${claseEnlace} text-primary`}>
                  {g.principal.etiqueta}
                </Link>
              </li>
              {g.estados.map((e) => (
                <li key={e.href}>
                  <Link href={e.href} className={`${claseEnlace} text-primary`}>
                    {e.etiqueta}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </main>
  )
}
