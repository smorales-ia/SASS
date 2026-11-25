"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileTextIcon } from "lucide-react";
import { api, ApiError, type Org, type PublicUser, type Session } from "@capabase/core/client";
import { ErrorState } from "@/components/app/error-state";

interface SessionContextValue {
  user: PublicUser;
  org: Org;
  isAdmin: boolean;
  canEdit: boolean;
  setUser: (u: PublicUser) => void;
  setOrg: (o: Org) => void;
  refresh: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}

/** Guard cliente: valida la sesión con la API y vuelve a la portada si terminó. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setSession(await api.me());
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        router.replace("/");
        return;
      }
      setError(e instanceof Error ? e.message : "No pudimos comprobar tu sesión.");
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onUnauthorized = () => router.replace("/");
    window.addEventListener("capabase:unauthorized", onUnauthorized);
    return () => window.removeEventListener("capabase:unauthorized", onUnauthorized);
  }, [router]);

  const value = useMemo<SessionContextValue | null>(() => {
    if (!session) return null;
    return {
      user: session.user,
      org: session.org,
      isAdmin: session.user.role === "admin",
      canEdit: session.user.role !== "lector",
      setUser: (user) => setSession((s) => (s ? { ...s, user } : s)),
      setOrg: (org) => setSession((s) => (s ? { ...s, org } : s)),
      refresh: load,
    };
  }, [session, load]);

  if (error) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <ErrorState title="No pudimos abrir tu espacio de trabajo" description={error} onRetry={load} preserved />
      </div>
    );
  }

  if (!value) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 text-muted-foreground" role="status" aria-live="polite">
        <FileTextIcon className="size-8 animate-pulse text-primary" aria-hidden />
        <p className="text-sm">Abriendo tu espacio de trabajo…</p>
      </div>
    );
  }

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
