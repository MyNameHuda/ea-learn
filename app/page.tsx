import Link from "next/link";
import {
  IconArrowRight,
  IconChart,
  IconCheck,
  IconClipboard,
  IconFlask,
  IconList,
  IconPenTool,
  IconQrCode,
  IconSend,
  IconShield,
} from "@/components/Icon";
import { LogoMark } from "@/components/LogoMark";

const isDev = process.env.NODE_ENV !== "production";

const features = [
  {
    icon: IconClipboard,
    title: "Pilihan Ganda, Essay & Pembahasan",
    desc: "Susun hingga 50 soal per kuis, lengkapi dengan gambar diagram serta pembahasan yang tampil otomatis di akhir kuis.",
    color: "var(--primary)",
    bg: "var(--primary-soft)",
  },
  {
    icon: IconQrCode,
    title: "Bagikan Link WhatsApp & Kartu QR",
    desc: "Kirim lewat WhatsApp atau cetak kartu QR. Anak langsung membuka kuis di HP atau tablet tanpa daftar akun.",
    color: "var(--accent-ink)",
    bg: "var(--accent-soft)",
  },
  {
    icon: IconChart,
    title: "Auto-Grade & Review Essay Hangat",
    desc: "Pilihan ganda dinilai seketika. Untuk essay, beri nilai dengan bantuan deteksi kata kunci dan tulis catatan semangat untuk anak.",
    color: "var(--success-ink)",
    bg: "var(--success-soft)",
  },
];

const steps = [
  {
    num: 1,
    icon: IconList,
    title: "Daftar 30 Detik",
    desc: "Cukup email dan password orang tua, langsung masuk dashboard.",
  },
  {
    num: 2,
    icon: IconPenTool,
    title: "Buat Soal & Pembahasan",
    desc: "Tambah PG atau essay, atur KKM dan pembahasan untuk anak.",
  },
  {
    num: 3,
    icon: IconSend,
    title: "Bagikan Link / QR",
    desc: "Kirim via WhatsApp atau scan QR langsung dari perangkat anak.",
  },
  {
    num: 4,
    icon: IconChart,
    title: "Pantau & Beri Catatan",
    desc: "Lihat tren skor mingguan, analisis soal tersulit, dan nilai essay.",
  },
];

export default function HomePage() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--text)" }}>
      {/* Sticky Top Navbar */}
      <header className="landing-nav">
        <div className="landing-nav__inner">
          <Link href="/" className="brand-logo" style={{ color: "var(--brand-navy)" }}>
            <span
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: "var(--primary-soft)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 4,
              }}
            >
              <LogoMark size={30} />
            </span>
            <span style={{ fontSize: 20, fontWeight: 700 }}>EaLearn</span>
          </Link>

          <nav className="landing-nav__links" aria-label="Navigasi halaman utama">
            <a href="#fitur" style={{ color: "var(--text-soft)" }}>
              Fitur Utama
            </a>
            <a href="#cara-pakai" style={{ color: "var(--text-soft)" }}>
              Cara Kerja
            </a>
            <Link href="/privasi" style={{ color: "var(--text-soft)" }}>
              Privasi
            </Link>
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Link
              href="/login"
              className="btn btn-ghost btn-sm"
              style={{ width: "auto", minWidth: 0, padding: "8px 14px", fontWeight: 600 }}
            >
              Masuk
            </Link>
            <Link
              href="/signup"
              className="btn btn-primary btn-sm"
              style={{ width: "auto", minWidth: 0, padding: "8px 16px", fontWeight: 700 }}
            >
              Mulai Gratis
            </Link>
          </div>
        </div>
      </header>

      <main className="wide-shell animate-fade-in" style={{ paddingTop: 32, paddingBottom: 48 }}>
        {/* Asymmetric Hero with Dual Parent + Child Preview */}
        <section className="landing-hero-grid" style={{ paddingBottom: 40 }}>
          <div>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 14px",
                borderRadius: 999,
                background: "var(--primary-soft)",
                color: "var(--primary)",
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 16,
              }}
            >
              <IconShield size={14} />
              Untuk Orang Tua &amp; Anak Indonesia
            </span>

            <h1
              className="h-display"
              style={{
                fontSize: "clamp(30px, 5vw, 44px)",
                lineHeight: 1.14,
                marginBottom: 16,
                color: "var(--text)",
              }}
            >
              Buat kuis latihan untuk anak,{" "}
              <span style={{ color: "var(--primary)" }}>dalam 5 menit.</span>
            </h1>

            <p
              className="t-muted"
              style={{
                fontSize: 16,
                lineHeight: 1.65,
                marginBottom: 24,
                maxWidth: 520,
              }}
            >
              Susun latihan pilihan ganda &amp; essay yang hangat, bagikan lewat
              WhatsApp atau QR Code, lalu pantau perkembangan belajar anak dari
              satu layar tanpa perlu bikin akun untuk anak.
            </p>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 12,
                marginBottom: 24,
              }}
            >
              <Link
                href="/signup"
                className="btn btn-primary"
                style={{ minHeight: 50, padding: "12px 24px", fontWeight: 700 }}
              >
                Mulai Gratis Sekarang
                <IconArrowRight size={16} />
              </Link>
              <Link
                href="/login"
                className="btn btn-outline"
                style={{ minHeight: 50, padding: "12px 22px", fontWeight: 600 }}
              >
                Sudah Punya Akun
              </Link>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 16,
                fontSize: 13,
                fontWeight: 600,
                color: "var(--text-soft)",
              }}
            >
              {["Gratis selamanya", "Tanpa install app", "Anak tanpa login"].map((item) => (
                <span
                  key={item}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <span
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 999,
                      background: "var(--success-soft)",
                      color: "var(--success-ink)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    aria-hidden="true"
                  >
                    <IconCheck size={12} />
                  </span>
                  {item}
                </span>
              ))}
            </div>
          </div>

          {/* Product Preview Showcase Card (Parent + Child Experience) */}
          <div
            style={{
              background: "var(--card)",
              borderRadius: 24,
              border: "1px solid var(--border-soft)",
              padding: 20,
              boxShadow: "var(--shadow-lg)",
            }}
            aria-label="Pratinjau tampilan EaLearn untuk orang tua dan anak"
          >
            {/* Parent Top Strip */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                paddingBottom: 14,
                marginBottom: 16,
                borderBottom: "1px solid var(--border-soft)",
                flexWrap: "wrap",
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)" }}>
                  DASHBOARD ORANG TUA
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 16,
                    fontWeight: 700,
                    color: "var(--text)",
                  }}
                >
                  Pecahan &amp; Desimal Dasar
                </div>
              </div>
              <span className="t-tag success" style={{ borderRadius: 999, padding: "4px 12px" }}>
                Published · 86% Rata-rata
              </span>
            </div>

            {/* Child Night-Sky Mini Preview */}
            <div
              style={{
                background: "var(--sky-bg)",
                borderRadius: 18,
                padding: 16,
                color: "#fff",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 10,
                }}
              >
                <span>Layar Anak · Soal 3 dari 5</span>
                <span
                  style={{
                    background: "var(--success-soft)",
                    color: "var(--success-ink)",
                    padding: "2px 8px",
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  Tersimpan
                </span>
              </div>

              {/* Mini Progress Bar */}
              <div
                style={{
                  height: 6,
                  borderRadius: 999,
                  background: "var(--sky-tile)",
                  overflow: "hidden",
                  marginBottom: 14,
                }}
              >
                <div style={{ width: "60%", height: "100%", background: "var(--accent)" }} />
              </div>

              {/* High-Contrast White Reading Card */}
              <div
                style={{
                  background: "#fff",
                  color: "var(--text)",
                  borderRadius: 14,
                  padding: 14,
                }}
              >
                <div
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 14,
                    fontWeight: 700,
                    marginBottom: 10,
                    lineHeight: 1.4,
                  }}
                >
                  Hasil dari 1/2 + 1/4 adalah...
                </div>

                {/* Fraction Visual Bar */}
                <div
                  style={{
                    display: "flex",
                    gap: 4,
                    padding: 8,
                    borderRadius: 10,
                    background: "var(--bg)",
                    justifyContent: "center",
                    marginBottom: 10,
                  }}
                  aria-hidden="true"
                >
                  <div style={{ width: 92, height: 22, borderRadius: 6, background: "var(--primary)" }} />
                  <div style={{ width: 46, height: 22, borderRadius: 6, background: "var(--accent)" }} />
                  <div style={{ width: 46, height: 22, borderRadius: 6, background: "var(--border)" }} />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div
                    style={{
                      padding: "8px 10px",
                      borderRadius: 10,
                      border: "1px solid var(--border)",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "var(--text-soft)",
                    }}
                  >
                    A. 2/6
                  </div>
                  <div
                    style={{
                      padding: "8px 10px",
                      borderRadius: 10,
                      border: "2px solid var(--primary)",
                      background: "var(--primary-soft)",
                      fontSize: 13,
                      fontWeight: 700,
                      color: "var(--primary-ink)",
                    }}
                  >
                    B. 3/4
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Strip */}
        <section
          style={{
            background: "var(--card)",
            border: "1px solid var(--border-soft)",
            borderRadius: 20,
            padding: "20px 24px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 16,
            textAlign: "center",
            marginBottom: 44,
            boxShadow: "var(--shadow-xs)",
          }}
        >
          {[
            { num: "5 Menit", label: "Susun & publish kuis" },
            { num: "QR & Link", label: "Sekali klik ke anak" },
            { num: "Otomatis", label: "Auto-grade PG + pembahasan" },
            { num: "100%", label: "Gratis & ramah keluarga" },
          ].map((s) => (
            <div key={s.label}>
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 22,
                  fontWeight: 700,
                  color: "var(--primary)",
                }}
              >
                {s.num}
              </div>
              <div className="t-soft" style={{ marginTop: 2 }}>
                {s.label}
              </div>
            </div>
          ))}
        </section>

        {/* 3-Column Feature Bento */}
        <section id="fitur" style={{ marginBottom: 48 }}>
          <div style={{ textAlign: "center", maxWidth: 560, margin: "0 auto 28px" }}>
            <h2 className="h-title" style={{ marginBottom: 8 }}>
              Dirancang khusus untuk belajar di rumah
            </h2>
            <p className="t-muted">
              Bukan sistem sekolah yang rumit — semua alat yang orang tua butuhkan
              untuk mendampingi latihan anak sehari-hari.
            </p>
          </div>

          <div className="landing-bento-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="card"
                  style={{
                    padding: 24,
                    border: "1px solid var(--border-soft)",
                    borderRadius: 20,
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                  }}
                >
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      background: f.bg,
                      color: f.color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon size={22} />
                  </div>
                  <h3
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: 17,
                      fontWeight: 700,
                      margin: 0,
                      color: "var(--text)",
                    }}
                  >
                    {f.title}
                  </h3>
                  <p className="t-muted" style={{ margin: 0, fontSize: 14 }}>
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4-Step Journey */}
        <section id="cara-pakai" style={{ marginBottom: 48 }}>
          <div style={{ textAlign: "center", maxWidth: 520, margin: "0 auto 24px" }}>
            <h2 className="h-title" style={{ marginBottom: 8 }}>
              Mulai dalam 4 langkah mudah
            </h2>
            <p className="t-muted">
              Dari membuat soal sampai membaca catatan semangat, semuanya mengalir
              tanpa hambatan.
            </p>
          </div>
          <div className="landing-steps">
            {steps.map((step) => (
              <div
                key={step.num}
                className="card landing-step"
                style={{
                  border: "1px solid var(--border-soft)",
                  borderRadius: 18,
                  padding: 20,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 12,
                  }}
                >
                  <div className="landing-step__num" style={{ marginBottom: 0 }}>
                    {step.num}
                  </div>
                  <span style={{ color: "var(--primary)", opacity: 0.85 }} aria-hidden="true">
                    <step.icon size={20} />
                  </span>
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-display)",
                    fontWeight: 700,
                    marginBottom: 6,
                    fontSize: 15,
                    color: "var(--text)",
                  }}
                >
                  {step.title}
                </div>
                <div className="t-muted" style={{ fontSize: 13, lineHeight: 1.55 }}>
                  {step.desc}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Dev notice */}
        {isDev && (
          <div className="card-soft" style={{ marginBottom: 24, fontSize: 13 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <span style={{ color: "var(--accent-ink)", flexShrink: 0, marginTop: 2 }}>
                <IconFlask size={16} />
              </span>
              <div>
                <strong style={{ color: "var(--text)" }}>Mode pengembangan:</strong>{" "}
                Jalankan <code>npm run db:seed</code> untuk mengisi data kuis &amp;
                hasil contoh.
              </div>
            </div>
          </div>
        )}

        {/* Solid Deep Navy Final CTA */}
        <section
          style={{
            background: "var(--brand-navy)",
            borderRadius: 24,
            padding: "40px 24px",
            textAlign: "center",
            color: "#ffffff",
            boxShadow: "var(--shadow-lg)",
          }}
        >
          <h2
            style={{
              fontFamily: "var(--font-display)",
              color: "#ffffff",
              fontSize: "clamp(22px, 4vw, 28px)",
              fontWeight: 700,
              margin: "0 0 8px",
            }}
          >
            Siap menemani latihan belajar anak hari ini?
          </h2>
          <p style={{ color: "var(--sky-muted)", margin: "0 auto 24px", maxWidth: 460 }}>
            Gratis selamanya, tanpa install aplikasi, dan anak bisa langsung
            mengerjakan dari HP atau tablet.
          </p>
          <Link
            href="/signup"
            className="btn btn-accent"
            style={{ maxWidth: 280, margin: "0 auto", minHeight: 50 }}
          >
            Buat Kuis Pertama Gratis
            <IconArrowRight size={16} />
          </Link>
        </section>

        <footer
          className="t-soft"
          style={{
            marginTop: 32,
            paddingTop: 20,
            borderTop: "1px solid var(--border-soft)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            fontSize: 12,
          }}
        >
          <span>EaLearn · Ruang belajar hangat untuk orang tua &amp; anak Indonesia</span>
          <div style={{ display: "flex", gap: 20 }}>
            <Link href="/privasi" className="text-link" style={{ fontSize: 12 }}>
              Kebijakan Privasi
            </Link>
            <Link href="/syarat" className="text-link" style={{ fontSize: 12 }}>
              Syarat &amp; Ketentuan
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
