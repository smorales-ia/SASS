"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment } from "react";
import { LogOutIcon, MenuIcon, SettingsIcon } from "lucide-react";
import { useSession } from "@/components/app/session-provider";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSidebar } from "@/components/ui/sidebar";
import { signOut } from "@/lib/auth";
import { initials } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/jobs";

type Crumb = { label: string; href?: string };

function crumbsFor(pathname: string): Crumb[] {
  const home: Crumb = { label: "Inicio", href: "/dashboard" };
  if (pathname.startsWith("/nuevo")) return [home, { label: "Nuevo documento" }];
  if (pathname.startsWith("/historial")) return [home, { label: "Historial" }];
  if (pathname.startsWith("/configuracion")) return [home, { label: "Configuración" }];
  if (pathname.startsWith("/trabajos/")) {
    const [, , id, sub] = pathname.split("/");
    if (sub === "proceso") return [home, { label: "Historial", href: "/historial" }, { label: "Documento", href: `/trabajos/${id}` }, { label: "Progreso" }];
    return [home, { label: "Historial", href: "/historial" }, { label: "Documento" }];
  }
  return [{ label: "Inicio" }];
}

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { toggleSidebar } = useSidebar();
  const { user, org } = useSession();
  const crumbs = crumbsFor(pathname);

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-card px-3 md:px-5">
      <Button variant="ghost" size="icon" onClick={toggleSidebar} aria-label="Abrir o cerrar el menú">
        <MenuIcon aria-hidden />
      </Button>
      <Breadcrumb className="min-w-0 flex-1">
        <BreadcrumbList className="flex-nowrap">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <Fragment key={`${c.label}-${i}`}>
                {i > 0 && <BreadcrumbSeparator className={last ? undefined : "hidden sm:block"} />}
                <BreadcrumbItem className={last ? "min-w-0" : "hidden sm:inline-flex"}>
                  {c.href && !last ? (
                    <BreadcrumbLink asChild>
                      <Link href={c.href}>{c.label}</Link>
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbPage className="truncate font-semibold">{c.label}</BreadcrumbPage>
                  )}
                </BreadcrumbItem>
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
      <ThemeToggle />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-9 gap-2 px-1.5" aria-label={`Cuenta de ${user.name}`}>
            <Avatar className="size-7">
              <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">{initials(user.name)}</AvatarFallback>
            </Avatar>
            <span className="hidden max-w-36 truncate text-sm font-medium lg:inline">{user.name}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="font-normal">
            <p className="truncate font-semibold text-foreground">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            <p className="truncate text-xs text-muted-foreground">
              {org.name} · {ROLE_LABELS[user.role]}
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/configuracion">
              <SettingsIcon aria-hidden />
              Configuración
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void signOut(router)}>
            <LogOutIcon aria-hidden />
            Cerrar sesión
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
