"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FilePlus2Icon, HistoryIcon, HouseIcon, SettingsIcon, ShieldCheckIcon } from "lucide-react";
import { BrandMark } from "@/components/app/brand-mark";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const NAV = [
  { href: "/dashboard", label: "Inicio", icon: HouseIcon, match: ["/dashboard"] },
  { href: "/nuevo", label: "Nuevo documento", icon: FilePlus2Icon, match: ["/nuevo"] },
  { href: "/historial", label: "Historial", icon: HistoryIcon, match: ["/historial", "/trabajos"] },
  { href: "/configuracion", label: "Configuración", icon: SettingsIcon, match: ["/configuracion"] },
];

const ACTIVE_MARK =
  "relative data-[active=true]:font-semibold data-[active=true]:before:absolute data-[active=true]:before:inset-y-2 data-[active=true]:before:left-0 data-[active=true]:before:w-1 data-[active=true]:before:rounded-full data-[active=true]:before:bg-sidebar-primary";

export function AppSidebar() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar>
      <SidebarHeader className="px-3 py-4">
        <Link
          href="/dashboard"
          className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          onClick={() => setOpenMobile(false)}
          aria-label="Generador de documentos, ir al inicio"
        >
          <BrandMark />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Secciones">
              <SidebarMenu>
                {NAV.map((item) => {
                  const active = item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild isActive={active} size="lg" className={ACTIVE_MARK}>
                        <Link href={item.href} aria-current={active ? "page" : undefined} onClick={() => setOpenMobile(false)}>
                          <item.icon aria-hidden />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-3">
        <div className="flex items-start gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent p-3 text-xs">
          <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-sidebar-primary" aria-hidden />
          <div>
            <p className="font-semibold">Espacio privado y cifrado</p>
            <p className="text-sidebar-foreground/80">Tus documentos son tuyos. No los usamos para entrenar modelos.</p>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
