import "server-only";
import { defineCapabase } from "@capabase/core/server";
import { pack } from "./pack";
import { reportarError } from "./errores";

/** Motor del núcleo con el pack de este nicho (uno por proceso); `reportarError` avisa sus errores a Sentry (RF-48). */
export const { app, handlers } = defineCapabase({
  pack,
  reportarError,
  demo:
    process.env.DEMO_DISABLED === "true"
      ? false
      : {
          email: process.env.DEMO_EMAIL ?? "demo@escritura.local",
          password: process.env.DEMO_PASSWORD ?? "demo12345",
          orgName: "Estudio de demostración",
          name: "Abogado de demostración",
        },
});
