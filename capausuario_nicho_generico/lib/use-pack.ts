"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type PackInfo } from "@capabase/core/client";

let cache: PackInfo | null = null;
let inflight: Promise<PackInfo> | null = null;

function loadPack(): Promise<PackInfo> {
  if (cache) return Promise.resolve(cache);
  inflight ??= api.pack().then((p) => (cache = p)).finally(() => (inflight = null));
  return inflight;
}

/** Plantillas y datos del nicho (se piden una vez por sesión del navegador) */
export function usePack() {
  const [pack, setPack] = useState<PackInfo | null>(cache);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    setError(null);
    loadPack()
      .then(setPack)
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!cache) reload();
  }, [reload]);

  return { pack, error, reload };
}
