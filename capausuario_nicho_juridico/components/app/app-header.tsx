"use client";

import Link from "next/link";
import { Fragment } from "react";
import { ChevronDown, LogOut, Menu, Settings } from "lucide-react";
import { CampanaAvisos } from "@capabase/estructura/marco";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { ThemeToggle } from "@/components/app/theme-toggle";
import { useTrailItems } from "@/components/app/trail";
import { useSession } from "@/components/session-provider";
import { initials } from "@/lib/format";

export const ROLE_LABEL = { admin: "Administración", editor: "Edición", lector: "Solo lectura" } as const;

export function AppHeader() {
  const items = useTrailItems();
  const { session, logout } = useSession();
  const { toggleSidebar } = useSidebar();
  const { user } = session;
  const last = items[items.length - 1];
  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="ghost" size="icon" aria-label="Mostrar u ocultar el menú" onClick={toggleSidebar}>
          <Menu aria-hidden />
        </Button>
        <nav aria-label="Ubicación" className="hidden min-w-0 items-center gap-2 text-sm text-muted-foreground sm:flex">
          <Link href="/inicio" className="shrink-0 hover:text-link">
            Espacio de trabajo
          </Link>
          {items.map((it, i) => {
            const isLast = i === items.length - 1;
            return (
              <Fragment key={`${it.label}-${i}`}>
                <span aria-hidden>/</span>
                {isLast || !it.href ? (
                  <span className={isLast ? "truncate font-medium text-foreground" : "truncate"} aria-current={isLast ? "page" : undefined}>
                    {it.label}
                  </span>
                ) : (
                  <Link href={it.href} className="hidden truncate hover:text-link md:inline">
                    {it.label}
                  </Link>
                )}
              </Fragment>
            );
          })}
        </nav>
        <span className="truncate text-sm font-semibold text-primary sm:hidden">{last?.label ?? "Escritura en un clic"}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <ThemeToggle />
        <CampanaAvisos />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-2" aria-label={`Menú de ${user.name}`}>
              <Avatar className="size-8">
                <AvatarFallback className="bg-muted text-xs font-semibold text-primary">{initials(user.name)}</AvatarFallback>
              </Avatar>
              <ChevronDown className="hidden size-4 sm:block" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="flex flex-col gap-0.5">
              <span className="truncate text-sm font-medium text-foreground">{user.name}</span>
              <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {session.org.name} · {ROLE_LABEL[user.role]}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/configuracion">
                <Settings aria-hidden />
                Configuración
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void logout()}>
              <LogOut aria-hidden />
              Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
