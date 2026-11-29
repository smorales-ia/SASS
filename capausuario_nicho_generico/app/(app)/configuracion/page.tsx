"use client";

import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { PreferencesTab } from "@/components/app/settings/preferences-tab";
import { ProfileTab } from "@/components/app/settings/profile-tab";
import { TeamTab } from "@/components/app/settings/team-tab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const TABS = ["perfil", "equipo", "preferencias"] as const;
type Tab = (typeof TABS)[number];

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <Settings />
    </Suspense>
  );
}

function Settings() {
  const router = useRouter();
  const pathname = usePathname();
  const raw = useSearchParams().get("tab");
  const tab: Tab = TABS.includes(raw as Tab) ? (raw as Tab) : "perfil";

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      <PageHeader title="Configuración" description="Tu perfil, las personas de tu organización y las preferencias de los documentos." />
      <Tabs value={tab} onValueChange={(v) => router.replace(`${pathname}?tab=${v}`, { scroll: false })}>
        <TabsList className="h-10 w-full bg-card ring-1 ring-border sm:w-fit">
          <TabsTrigger value="perfil" className="px-4">
            Perfil
          </TabsTrigger>
          <TabsTrigger value="equipo" className="px-4">
            Equipo
          </TabsTrigger>
          <TabsTrigger value="preferencias" className="px-4">
            Preferencias
          </TabsTrigger>
        </TabsList>
        <TabsContent value="perfil" className="mt-4">
          <ProfileTab />
        </TabsContent>
        <TabsContent value="equipo" className="mt-4">
          <TeamTab />
        </TabsContent>
        <TabsContent value="preferencias" className="mt-4">
          <PreferencesTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
