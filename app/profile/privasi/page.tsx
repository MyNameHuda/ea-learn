import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserSettings } from "@/lib/queries/data";
import { SettingsShell } from "@/components/SettingsShell";
import { PreferenceSettings } from "@/components/PreferenceSettings";

export default async function PrivasiPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const settings = await getUserSettings(session.user.id);

  return (
    <SettingsShell
      title="Privasi & Data"
      subtitle="Atur apa yang terlihat di link kuis dan pelajari bagaimana EaLearn melindungi datamu."
    >
      <PreferenceSettings initial={settings} mode="privacy" />

      <div
        className="card"
        style={{ padding: 14, marginTop: 24, lineHeight: 1.7 }}
      >
        <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
          Data yang disimpan EaLearn
        </h4>
        <ul
          className="t-soft"
          style={{ fontSize: 12, margin: 0, paddingLeft: 18, display: "grid", gap: 6 }}
        >
          <li>Email dan nama tampilan akun orang tua.</li>
          <li>
            Kuis yang kamu buat, lengkap dengan soal, gambar soal, dan kunci jawabannya.
          </li>
          <li>
            Nama yang diketik anak sendiri, skor, komentar review, dan waktu pengerjaan setiap attempt.
          </li>
        </ul>
        <p className="t-soft" style={{ fontSize: 12, marginTop: 10, lineHeight: 1.6 }}>
          Data anak tidak pernah dibagikan ke pihak ketiga. Kamu dapat menghapus
          akun beserta seluruh kuis dan hasil kapan saja melalui halaman{" "}
          <Link href="/profile/akun" className="text-link" style={{ fontSize: 12 }}>
            Akun &amp; Keamanan
          </Link>
          .
        </p>
        <div style={{ display: "flex", gap: 16, marginTop: 12, flexWrap: "wrap" }}>
          <Link href="/privasi" className="text-link" style={{ fontSize: 12 }}>
            Baca Kebijakan Privasi
          </Link>
          <Link href="/syarat" className="text-link" style={{ fontSize: 12 }}>
            Syarat &amp; Ketentuan
          </Link>
        </div>
      </div>
    </SettingsShell>
  );
}
