"use client";

import { createContext, useContext, useEffect, useState } from "react";

export interface TrailItem {
  label: string;
  href?: string;
}

const TrailContext = createContext<{ items: TrailItem[]; setItems: (items: TrailItem[]) => void } | null>(null);

export function TrailProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<TrailItem[]>([]);
  return <TrailContext.Provider value={{ items, setItems }}>{children}</TrailContext.Provider>;
}

export function useTrailItems() {
  return useContext(TrailContext)?.items ?? [];
}

/** Declara las migas de pan de la página actual */
export function useTrail(items: TrailItem[]) {
  const ctx = useContext(TrailContext);
  const setItems = ctx?.setItems;
  const key = JSON.stringify(items);
  useEffect(() => {
    setItems?.(JSON.parse(key) as TrailItem[]);
  }, [key, setItems]);
}
