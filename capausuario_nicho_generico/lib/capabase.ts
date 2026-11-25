import "server-only";
import { defineCapabase } from "@capabase/core/server";
import { pack } from "./pack";

/** Motor del núcleo con el pack de este nicho (uno por proceso). */
export const { app, handlers } = defineCapabase({
  pack,
  demo:
    process.env.DEMO_DISABLED === "true"
      ? false
      : {
          email: process.env.DEMO_EMAIL ?? "demo@generador.local",
          password: process.env.DEMO_PASSWORD ?? "demo12345",
          orgName: "Organización de demostración",
          name: "Usuario de demostración",
        },
});
