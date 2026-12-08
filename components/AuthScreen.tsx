"use client";

import Link from "next/link";
import { AuthForm, ForgotPasswordNote } from "@/components/AuthForm";
import { LogoMark } from "@/components/LogoMark";
import { IconCheck } from "@/components/Icon";

/**
 * EaLearn v6 Auth Screen:
 * - Desktop (>=1024px): Split-screen with solid Deep Navy brand panel on the
 *   left and an elevated clean white card on the right.
 * - Mobile (<1024px): Focused compact header + white card straight above the
 *   fold so fields are immediately reachable with zero decorative scrolling.
 */
export function AuthScreen({
  mode,
  initialEmail = "",
  notice,
}: {
  mode: "login" | "signup";
  initialEmail?: string;
  notice?: string | null;
}) {
  const isSignup = mode === "signup";

  return (
    <div className="auth-split animate-fade-in">
      {/* Desktop Navy Brand Panel */}
      <aside className="auth-split__brand" aria-label="Tentang EaLearn">
        <div>
          <Link href="/" className="brand-logo" style={{ color: "#ffffff", marginBottom: 48 }}>
            <LogoMark onDark size={42} />
            <span style={{ fontSize: 22, fontWeight: 700 }}>EaLearn</span>
          </Link>

          <span
            style={{
              display: "inline-block",
              padding: "6px 14px",
              borderRadius: 999,
              background: "var(--sky-tile)",
              color: "var(--accent)",
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 16,
            }}
          >
            RUANG BELAJAR KELUARGA
          </span>

          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 34,
              fontWeight: 700,
              lineHeight: 1.2,
              margin: "0 0 16px",
              color: "#ffffff",
            }}
          >
            Belajar jadi momen hangat bersama anak.
          </h2>
          <p
            style={{
              color: "var(--sky-muted)",
              fontSize: 15,
              lineHeight: 1.65,
              margin: "0 0 32px",
              maxWidth: 420,
            }}
          >
            Susun kuis latihan dalam hitungan menit, kirim lewat WhatsApp atau QR
            Code, lalu beri nilai essay serta catatan penyemangat untuk anak.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              "Soal Pilihan Ganda, Essay, Lampiran Gambar & Pembahasan",
              "Anak langsung mengerjakan dari HP atau tablet tanpa daftar akun",
              "Analisis soal tersulit & tren perkembangan skor per anak",
            ].map((point) => (
              <div
                key={point}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  fontSize: 14,
                  color: "#ffffff",
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 999,
                    background: "var(--sky-tile)",
                    color: "var(--accent)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <IconCheck size={14} />
                </span>
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            padding: 18,
            borderRadius: 16,
            background: "var(--sky-card)",
            border: "1px solid var(--sky-border)",
            fontSize: 13,
            color: "var(--sky-muted)",
            lineHeight: 1.55,
          }}
        >
          <strong style={{ color: "#ffffff", display: "block", marginBottom: 4 }}>
            Privasi keluarga terjaga
          </strong>
          Nama akun orang tua bisa disembunyikan di halaman anak melalui mode{" "}
          <em>Berbagi Anonim</em> kapan saja.
        </div>
      </aside>

      {/* Form Column */}
      <main className="auth-split__form-col">
        <div
          className="auth-mobile-logo"
          style={{ marginBottom: 20, display: "flex", justifyContent: "center" }}
        >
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
            <span>EaLearn</span>
          </Link>
        </div>

        <div className="auth-split__card">
          <div style={{ marginBottom: 24 }}>
            <h1 className="h-title" style={{ marginBottom: 6 }}>
              {isSignup ? "Buat Akun Orang Tua" : "Selamat Datang Kembali"}
            </h1>
            <p className="t-muted" style={{ margin: 0, fontSize: 14 }}>
              {isSignup
                ? "Daftar gratis dalam 30 detik. Tidak perlu kode verifikasi."
                : "Masuk untuk melanjutkan membuat kuis dan memantau hasil anak."}
            </p>
          </div>

          <AuthForm mode={mode} initialEmail={initialEmail} notice={notice} />

          {!isSignup && <ForgotPasswordNote />}
        </div>
      </main>
    </div>
  );
}
