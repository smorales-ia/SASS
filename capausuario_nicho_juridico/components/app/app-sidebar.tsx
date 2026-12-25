"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenCheck, ChartColumn, FileStack, FolderTree, Home, Inbox, ListChecks, Plus, Settings, ShieldCheck } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { BrandMark } from "@/components/app/brand";
import { useSession } from "@/components/session-provider";

export const WORK_LINKS = [
  { href: "/inicio", label: "Inicio", icon: Home },
  { href: "/operaciones/nueva", label: "Nueva operación", icon: Plus },
  { href: "/operaciones", label: "Operaciones", icon: ListChecks },
  // #66 RF-69: correos de visto bueno que llegaron y no se asociaron solos a una operación
  { href: "/operaciones/por-asociar", label: "Por asociar", icon: Inbox },
  { href: "/carpeta", label: "Mi carpeta", icon: FolderTree },
  // #66 RF-74: la vista mensual, para cualquier rol
  { href: "/reportes", label: "Reportes", icon: ChartColumn },
];
export const STUDIO_LINKS = [
  { href: "/mantenedores", label: "Mantenedores", icon: BookOpenCheck },
  { href: "/plantillas", label: "Plantillas", icon: FileStack },
  { href: "/configuracion", label: "Configuración", icon: Settings },
];

export function isActive(pathname: string, href: string) {
  if (href === "/operaciones")
    return pathname === "/operaciones" || (pathname.startsWith("/operaciones/") && !pathname.startsWith("/operaciones/nueva") && !pathname.startsWith("/operaciones/por-asociar"));
  return pathname === href || pathname.startsWith(href + "/");
}

export function AppSidebar() {
  const pathname = usePathname();
  const { session } = useSession();
  const { setOpenMobile } = useSidebar();

  const renderItems = (items: typeof WORK_LINKS) =>
    items.map((item) => (
      <SidebarMenuItem key={item.href}>
        <SidebarMenuButton asChild isActive={isActive(pathname, item.href)} tooltip={item.label} className="h-10 font-medium data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-primary">
          <Link href={item.href} onClick={() => setOpenMobile(false)}>
            <item.icon aria-hidden />
            <span>{item.label}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ));

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="px-3 pt-4 pb-3">
        <Link
          href="/inicio"
          className="flex items-center gap-3 rounded-md px-1 py-1 text-sidebar-primary outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          onClick={() => setOpenMobile(false)}
        >
          <BrandMark />
          <span className="flex min-w-0 flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="text-sm font-bold tracking-tight">Escritura en un clic</span>
            <span className="truncate text-xs font-normal text-sidebar-foreground/70">{session.org.name}</span>
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="px-3">
          <SidebarGroupLabel className="px-2 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">Espacio de trabajo</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">{renderItems(WORK_LINKS)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup className="px-3">
          <SidebarGroupLabel className="px-2 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">Estudio</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">{renderItems(STUDIO_LINKS)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4 group-data-[collapsible=icon]:p-2">
        <div
          className="rounded-lg border border-sidebar-border bg-muted p-3 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0"
          title="Nada sale sin tu aprobación"
        >
          <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-primary group-data-[collapsible=icon]:mb-0">
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            <span className="group-data-[collapsible=icon]:sr-only">Espacio privado</span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground group-data-[collapsible=icon]:sr-only">
            Tus documentos son tuyos. La escritura sale de tu plantilla fija y nada se genera ni se envía sin tu aprobación.
          </p>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
