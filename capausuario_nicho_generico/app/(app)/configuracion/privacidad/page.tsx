import ConfiguracionPrivacidad from "@capabase/estructura/rutas/configuracion-privacidad";
import { PrivacySection } from "@/components/app/settings/privacy-section";

export default function ConfiguracionPrivacidadPage() {
  return (
    <ConfiguracionPrivacidad>
      <PrivacySection />
    </ConfiguracionPrivacidad>
  );
}
