import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/LogoMark";
import { ContactSupport } from "@/components/ContactSupport";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Bagaimana EaLearn mengumpulkan, menyimpan, melindungi, dan menghapus data akun orang tua dan hasil latihan anak.",
};

export default function PublicPrivasiPage() {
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
            Kebijakan Privasi EaLearn
          </h1>
          <p className="t-soft" style={{ marginBottom: 24 }}>
            Terakhir diperbarui: Desember 2026
          </p>

          <section style={{ marginBottom: 20 }}>
            <h2 className="h-section">1. Data yang Kami Kumpulkan</h2>
            <p className="t-muted">
              EaLearn hanya mengumpulkan data minimum yang dibutuhkan agar orang tua
              dapat membuat kuis dan melihat hasil belajar anaknya:
            </p>
            <ul className="t-muted" style={{ paddingLeft: 20 }}>
              <li>
                <strong>Akun orang tua:</strong> nama tampilan, alamat email, dan
                password dalam bentuk hash terenkripsi (bcrypt).
              </li>
              <li>
                <strong>Konten kuis:</strong> judul, deskripsi, mata pelajaran,
                target usia/kelas, soal, opsi, kata kunci, dan gambar soal yang
                diunggah orang tua.
              </li>
              <li>
                <strong>Data pengerjaan anak:</strong> anak tidak membuat akun.
                EaLearn hanya mencatat nama panggilan yang diketik anak saat mulai
                kuis, jawaban, skor, komentar review orang tua, serta waktu mulai
                dan selesai kuis.
              </li>
            </ul>
          </section>

          <section style={{ marginBottom: 20 }}>
            <h2 className="h-section">2. Penggunaan &amp; Perlindungan Data Anak</h2>
            <p className="t-muted">
              Seluruh data kuis dan hasil anak semata-mata digunakan untuk
              menampilkan hasil latihan kepada pemilik akun pembuat kuis. Kami tidak
              menjual, menyewakan, atau membagikan data pengguna maupun data anak
              kepada pihak ketiga atau jaringan iklan. Halaman pengerjaan anak
              (`/play/*`) tidak diindeks oleh mesin pencari dan hanya dapat dibuka
              lewat tautan acak yang dibagikan orang tua.
            </p>
          </section>

          <section style={{ marginBottom: 20 }}>
            <h2 className="h-section">3. Penyimpanan &amp; Keamanan</h2>
            <p className="t-muted">
              Data terstruktur disimpan pada database PostgreSQL terkelola dengan
              koneksi terenkripsi TLS. Gambar soal disimpan di layanan penyimpanan
              media Cloudinary. Sesi masuk menggunakan token JWT terenkripsi yang
              otomatis dicabut apabila pengguna mengganti password.
            </p>
          </section>

          <section style={{ marginBottom: 24 }}>
            <h2 className="h-section">4. Hak Pemilik Data &amp; Penghapusan</h2>
            <p className="t-muted">
              Sesuai prinsip perlindungan data pribadi, Anda berhak mengubah nama
              tampilan, menyembunyikan nama pembuat kuis di halaman anak, menghapus
              kuis tertentu, maupun menghapus akun beserta seluruh kuis, jawaban
              anak, dan gambar soal secara permanen kapan saja melalui menu{" "}
              <strong>Profil → Akun &amp; Keamanan</strong>.
            </p>
          </section>

          <ContactSupport
            title="Pertanyaan soal privasi?"
            note="Hubungi kami langsung jika ada pertanyaan terkait data pribadi atau permintaan penghapusan data."
          />
        </article>
      </div>
    </>
  );
}
