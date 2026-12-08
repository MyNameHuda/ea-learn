import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserSettings } from "@/lib/queries/data";
import { SettingsShell } from "@/components/SettingsShell";
import { PreferenceSettings } from "@/components/PreferenceSettings";

export default async function NotifikasiPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const settings = await getUserSettings(session.user.id);

  return (
    <SettingsShell
      title="Notifikasi"
      subtitle="Daftar kanal notifikasi yang sedang disiapkan untuk pembaruan berikutnya."
    >
      <PreferenceSettings initial={settings} mode="notification" />
    </SettingsShell>
  );
}
