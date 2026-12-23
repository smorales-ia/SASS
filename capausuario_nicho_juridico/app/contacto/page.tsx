import Contacto from "@capabase/estructura/rutas/contacto";

/** Página pública de contacto (RF-54); el pie enlaza los términos y la privacidad (RF-55). */
export default function ContactoPage() {
  return <Contacto hrefTerminos="/terminos" hrefPrivacidad="/privacidad" />;
}
