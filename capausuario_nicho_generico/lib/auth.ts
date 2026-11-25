"use client";

import { api } from "@capabase/core/client";

type RouterLike = { replace: (href: string) => void; refresh: () => void };

/** Cierra la sesión en la API y vuelve a la portada */
export async function signOut(router: RouterLike) {
  try {
    await api.logout();
  } catch {
    /* aunque falle la red, se vuelve a la portada */
  }
  router.replace("/");
  router.refresh();
}
