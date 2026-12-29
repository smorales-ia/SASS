"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api, ApiError, type PackInfo, type Session } from "@capabase/core/client";
import { entradaPorInactividad } from "@capabase/estructura/marco";
import { Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/format";

interface SessionContextValue {
  session: Session;
  pack: PackInfo;
  /** Vuelve a pedir la sesión (tras cambiar el nombre, la organización, etc.) */
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  canEdit: boolean;
  isAdmin: boolean;
}

const SessionContext = createContext<SessionContextValue | null>(null);

/** La pantalla donde está la persona, para volver a ella tras entrar (RF-52) */
const rutaActual = () => window.location.pathname + window.location.search;

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession debe usarse dentro de SessionProvider");
  return ctx;
}

/** Guard del lado del cliente: confirma la sesión con la API y carga el pack del nicho. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [pack, setPack] = useState<PackInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [s, p] = await Promise.all([api.me(), api.pack()]);
      setSession(s);
      setPack(p);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        // cierre por inactividad (RF-52): a Entrar con el aviso y la vuelta a esta pantalla; otro 401, al inicio
        router.replace(entradaPorInactividad(e.code, rutaActual()) ?? "/");
        return;
      }
      setError(errorMessage(e, "No pudimos confirmar tu sesión."));
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onUnauthorized = (e: Event) => {
      // cierre por inactividad (RF-52): Entrar ya muestra su aviso, sin el genérico
      const destino = entradaPorInactividad((e as CustomEvent<{ code?: string } | null>).detail?.code, rutaActual());
      if (destino) {
        router.replace(destino);
        return;
      }
      toast.error("Tu sesión terminó. Vuelve a entrar.");
      router.replace("/");
    };
    window.addEventListener("capabase:unauthorized", onUnauthorized);
    return () => window.removeEventListener("capabase:unauthorized", onUnauthorized);
  }, [router]);

  const refresh = useCallback(async () => {
    try {
      setSession(await api.me());
    } catch {
      /* el evento de no autorizado se encarga */
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      router.replace("/");
      router.refresh();
    }
  }, [router]);

  if (error) {
    return (
      <FullScreenMessage>
        <p className="text-base font-medium">{error}</p>
        <Button onClick={() => void load()}>Reintentar</Button>
      </FullScreenMessage>
    );
  }

  if (!session || !pack) {
    return (
      <FullScreenMessage>
        <p className="text-sm text-muted-foreground" role="status">
          Verificando tu sesión…
        </p>
      </FullScreenMessage>
    );
  }

  const value: SessionContextValue = {
    session,
    pack,
    refresh,
    logout,
    canEdit: session.user.role !== "lector",
    isAdmin: session.user.role === "admin",
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

function FullScreenMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <span className="flex size-11 items-center justify-center rounded-lg bg-ink text-ink-foreground">
        <Scale className="size-5" aria-hidden />
      </span>
      {children}
    </div>
  );
}
