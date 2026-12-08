"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOutIcon, MenuIcon, SettingsIcon, ShieldCheckIcon } from "lucide-react";
import { CampanaAvisos } from "@capabase/estructura/marco";
import { BrandLogo } from "@/components/app/brand-logo";
import { useSession } from "@/components/app/session-provider";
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
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { signOut } from "@/lib/auth";
import { initials } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/jobs";
import { usePack } from "@/lib/use-pack";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", label: "Inicio", match: ["/dashboard"] },
  { href: "/plantillas", label: "Plantillas", match: ["/plantillas", "/nuevo"] },
  { href: "/historial", label: "Historial", match: ["/historial", "/trabajos"] },
  { href: "/configuracion", label: "Configuración", match: ["/configuracion"] },
];

function isActive(pathname: string, match: string[]) {
  return match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
}

/** Barra superior fija: marca, secciones, nota de privacidad y menú de la cuenta */
export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, org } = useSession();
  const { pack } = usePack();
  const [menuOpen, setMenuOpen] = useState(false);
  const productName = pack?.branding.productName ?? "";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 md:px-6">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <Button variant="ghost" size="icon" className="md:hidden" aria-label="Abrir el menú" onClick={() => setMenuOpen(true)}>
            <MenuIcon aria-hidden />
          </Button>
          <SheetContent side="left" className="w-72">
            <SheetHeader>
              <SheetTitle>
                <BrandLogo name={productName} />
              </SheetTitle>
            </SheetHeader>
            <nav aria-label="Secciones" className="flex flex-col gap-1 px-2">
              {LINKS.map((link) => {
                const active = isActive(pathname, link.match);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
            <p className="mt-auto flex items-start gap-2 px-4 pb-4 text-xs text-muted-foreground">
              <ShieldCheckIcon className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
              Espacio privado de {org.name}. No entrenamos modelos con tus datos.
            </p>
          </SheetContent>
        </Sheet>

        <Link href="/dashboard" aria-label={`${productName || "Inicio"}, ir al inicio`} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <BrandLogo name={productName} />
        </Link>

        <nav className="ml-2 hidden items-center gap-1 md:flex" aria-label="Secciones">
          {LINKS.map((link) => {
            const active = isActive(pathname, link.match);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex">
            <ShieldCheckIcon className="size-3.5 text-success" aria-hidden />
            No entrenamos modelos con tus datos
          </span>
          <CampanaAvisos />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-9 gap-2 px-1.5" aria-label={`Cuenta de ${user.name}`}>
                <Avatar size="sm">
                  <AvatarFallback className="bg-primary text-[11px] font-semibold text-primary-foreground">{initials(user.name)}</AvatarFallback>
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
        </div>
      </div>
    </header>
  );
}
