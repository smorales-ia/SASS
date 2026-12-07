import { FranjaCuenta } from "@capabase/estructura/marco";
import { SessionProvider } from "@/components/app/session-provider";
import { TopNav } from "@/components/app/top-nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <div className="flex min-h-svh flex-col">
        <TopNav />
        <FranjaCuenta />
        <main id="contenido" className="flex-1">
          {children}
        </main>
      </div>
    </SessionProvider>
  );
}
