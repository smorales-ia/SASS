"use client";

import { FranjaCuenta } from "@capabase/estructura/marco";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppHeader } from "@/components/app/app-header";
import { AppSidebar } from "@/components/app/app-sidebar";
import { TrailProvider } from "@/components/app/trail";
import { SessionProvider } from "@/components/session-provider";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <TrailProvider>
        <SidebarProvider defaultOpen>
          <AppSidebar />
          <SidebarInset className="min-w-0 bg-background">
            <AppHeader />
            <FranjaCuenta />
            <main id="contenido" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
              {children}
            </main>
          </SidebarInset>
        </SidebarProvider>
      </TrailProvider>
    </SessionProvider>
  );
}
