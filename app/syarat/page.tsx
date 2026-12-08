import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/LogoMark";
import { ContactSupport } from "@/components/ContactSupport";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description: "Syarat dan ketentuan penggunaan platform kuis latihan EaLearn.",
};

export default function SyaratPage() {
  return (
    <>
      <div className="bg-aurora bg-aurora-dashboard" aria-hidden="true" />
      <div className="wide-shell animate-fade-in" style={{ maxWidth: 760 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 24,
          }}
        >
          <Link href="/" className="brand-logo" style={{ textDecoration: "none" }}>
            <LogoMark />
            <span>EaLearn</span>
          </Link>
          <Link href="/" className="text-link">
            ← Kembali ke Beranda
          </Link>
        </div>

        <article className="card" style={{ padding: 24, lineHeight: 1.75 }}>
          <h1 className="h-title" style={{ marginBottom: 4 }}>
            Syarat &amp; Ketentuan Penggunaan
          </h1>
          <p className="t-soft" style={{ marginBottom: 24 }}>
            Terakhir diperbarui: Desember 2026
          </p>

          <section style={{ marginBottom: 20 }}>
            <h2 className="h-section">1. Tujuan Layanan</h2>
            <p className="t-muted">
              EaLearn disediakan untuk membantu orang tua dan pendamping belajar
              membuat soal latihan bagi anak secara sederhana. Pendaftaran akun
              ditujukan bagi orang tua atau wali yang berusia dewasa.
            </p>
          </section>

          <section style={{ marginBottom: 20 }}>
            <h2 className="h-section">2. Tanggung Jawab Konten</h2>
            <p className="t-muted">
              Pengguna bertanggung jawab penuh atas soal, teks, dan gambar yang
              dibuat atau diunggah ke EaLearn. Pengguna dilarang mengunggah konten
              yang melanggar hukum, mengandung kekerasan, pornografi, ujaran
              kebencian, atau melanggar hak cipta pihak lain.
            </p>
          </section>

          <section style={{ marginBottom: 20 }}>
            <h2 className="h-section">3. Keamanan Akun &amp; Tautan Kuis</h2>
            <p className="t-muted">
              Jaga kerahasiaan password akun Anda dan bagikan tautan kuis hanya
              kepada anak atau pihak yang Anda tuju. Anda dapat melakukan{" "}
              <em>Unpublish</em> kapan saja untuk menutup akses tautan kuis.
            </p>
          </section>

          <section style={{ marginBottom: 24 }}>
            <h2 className="h-section">4. Ketersediaan Layanan</h2>
            <p className="t-muted">
              EaLearn disediakan sebagaimana adanya (<em>as is</em>) secara gratis.
              Kami berupaya menjaga keandalan layanan, namun tidak menjamin bebas
              gangguan jaringan atau pemeliharaan berkala. Lihat juga{" "}
              <Link href="/privasi" className="text-link" style={{ fontSize: 13 }}>
                Kebijakan Privasi
              </Link>{" "}
              kami.
            </p>
          </section>

          <ContactSupport
            title="Butuh bantuan?"
            note="Jika ada pertanyaan mengenai syarat penggunaan ini, hubungi tim EaLearn."
          />
        </article>
      </div>
    </>
  );
}
