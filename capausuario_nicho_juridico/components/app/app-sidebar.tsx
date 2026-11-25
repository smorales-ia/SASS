"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenCheck, FileStack, FolderTree, Home, ListChecks, Plus, Settings, ShieldCheck } from "lucide-react";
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

const WORK = [
  { href: "/inicio", label: "Inicio", icon: Home },
  { href: "/operaciones/nueva", label: "Nueva operación", icon: Plus },
  { href: "/operaciones", label: "Operaciones", icon: ListChecks },
  { href: "/carpeta", label: "Mi carpeta", icon: FolderTree },
];
const STUDIO = [
  { href: "/mantenedores", label: "Mantenedores", icon: BookOpenCheck },
  { href: "/plantillas", label: "Plantillas", icon: FileStack },
  { href: "/configuracion", label: "Configuración", icon: Settings },
];

function isActive(pathname: string, href: string) {
  if (href === "/operaciones") return pathname === "/operaciones" || (pathname.startsWith("/operaciones/") && !pathname.startsWith("/operaciones/nueva"));
  return pathname === href || pathname.startsWith(href + "/");
}

export function AppSidebar() {
  const pathname = usePathname();
  const { session } = useSession();
  const { setOpenMobile } = useSidebar();

  const renderItems = (items: typeof WORK) =>
    items.map((item) => (
      <SidebarMenuItem key={item.href}>
        <SidebarMenuButton asChild isActive={isActive(pathname, item.href)} tooltip={item.label}>
          <Link href={item.href} onClick={() => setOpenMobile(false)}>
            <item.icon aria-hidden />
            <span>{item.label}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ));

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link
          href="/inicio"
          className="flex items-center gap-2 rounded-md px-1 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          onClick={() => setOpenMobile(false)}
        >
          <BrandMark />
          <span className="flex min-w-0 flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="font-heading text-[0.95rem] font-semibold text-sidebar-primary">Escritura en un clic</span>
            <span className="truncate text-xs text-sidebar-foreground/70">{session.org.name}</span>
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60">Trabajo</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(WORK)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60">Estudio</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(STUDIO)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <div
          className="flex items-center gap-2 rounded-md border border-sidebar-border bg-sidebar-accent/60 px-2.5 py-2 text-xs text-sidebar-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:px-0"
          title="Nada sale sin tu aprobación"
        >
          <ShieldCheck className="size-4 shrink-0 text-gold" aria-hidden />
          <span className="group-data-[collapsible=icon]:sr-only">Nada sale sin tu aprobación</span>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
