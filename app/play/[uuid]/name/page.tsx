"use client";

import { useState, useTransition } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/Toast";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconShield,
  IconSparkles,
} from "@/components/Icon";
import { LogoMark } from "@/components/LogoMark";

type AvatarKey = "blue" | "amber" | "green" | "teal";

const AVATAR_OPTIONS: Array<{
  key: AvatarKey;
  label: string;
  bg: string;
  fg: string;
}> = [
  { key: "blue", label: "Biru", bg: "#2558B0", fg: "#FFFFFF" },
  { key: "amber", label: "Kuning", bg: "#F5B731", fg: "#4A2500" },
  { key: "green", label: "Hijau", bg: "#18794E", fg: "#FFFFFF" },
  { key: "teal", label: "Toska", bg: "#1A7588", fg: "#FFFFFF" },
];

function getInitials(raw: string): string {
  const parts = raw.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function PlayNamePage() {
  const router = useRouter();
  const params = useParams<{ uuid: string }>();
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<AvatarKey>("blue");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedSwatch =
    AVATAR_OPTIONS.find((a) => a.key === avatar) ?? AVATAR_OPTIONS[0];
  const initials = getInitials(name);

  function validate(): string | null {
    if (!name.trim()) return "Nama panggilan wajib diisi";
    if (name.trim().length < 2) return "Nama minimal 2 karakter";
    if (name.trim().length > 20) return "Nama maksimal 20 karakter";
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    startTransition(async () => {
      try {
        const res = await fetch("/api/play/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shareUuid: params.uuid,
            childName: name.trim(),
            childAvatar: avatar,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Gagal mulai kuis");
          showToast(data.error || "Gagal mulai kuis", "error");
          return;
        }
        router.push(`/play/${params.uuid}/do?attempt=${data.attemptId}&q=1`);
      } catch {
        setError("Koneksi terputus. Coba tekan tombol mulai lagi.");
        showToast("Koneksi terputus", "error");
      }
    });
  };

  return (
    <div className="play-sky-page">
      <header
        style={{
          width: "100%",
          maxWidth: 520,
          margin: "0 auto",
          padding: "18px 20px 0",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Link
          href={`/play/${params.uuid}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            color: "rgba(255, 255, 255, 0.85)",
            fontSize: 13,
            fontWeight: 600,
            padding: "8px 4px",
          }}
        >
          <IconArrowLeft size={16} />
          <span>Kembali ke info kuis</span>
        </Link>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            color: "#ffffff",
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            fontSize: 15,
          }}
        >
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LogoMark size={18} />
          </span>
          <span>EaLearn</span>
        </div>
      </header>

      <main
        className="animate-fade-in"
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px 16px 40px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 430,
            background: "#ffffff",
            color: "var(--text)",
            borderRadius: 24,
            padding: "30px 24px 26px",
            boxShadow: "0 18px 44px rgba(0, 0, 0, 0.28)",
          }}
        >
          {/* Live avatar preview */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginBottom: 16,
            }}
          >
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: "50%",
                background: selectedSwatch.bg,
                color: selectedSwatch.fg,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "var(--font-display)",
                fontSize: 24,
                fontWeight: 800,
                boxShadow: "0 8px 20px rgba(20, 31, 51, 0.16)",
                transition: "background-color 0.2s ease, color 0.2s ease",
              }}
              aria-hidden="true"
            >
              {initials ? initials : <IconSparkles size={28} />}
            </div>
          </div>

          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 22,
              fontWeight: 800,
              color: "var(--text)",
              textAlign: "center",
              marginBottom: 6,
              letterSpacing: "-0.02em",
            }}
          >
            Siapa nama panggilanmu?
          </h1>
          <p
            style={{
              fontSize: 13,
              color: "var(--text-soft)",
              textAlign: "center",
              lineHeight: 1.5,
              marginBottom: 22,
            }}
          >
            Biar orang tua tahu hasil belajarmu pada kuis ini.
          </p>

          <form onSubmit={handleSubmit}>
            {/* Name input */}
            <div style={{ marginBottom: 18 }}>
              <label
                htmlFor="child-name-input"
                style={{
                  display: "block",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--text-soft)",
                  marginBottom: 6,
                }}
              >
                Nama Panggilan
              </label>
              <input
                id="child-name-input"
                type="text"
                className="form-control"
                placeholder="Contoh: Naya, Rafa, atau Bima"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                autoFocus
                maxLength={20}
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  padding: "14px 16px",
                  borderRadius: 14,
                  borderColor: error ? "var(--danger)" : "var(--border)",
                }}
              />
              {error && (
                <div
                  role="alert"
                  style={{
                    marginTop: 8,
                    padding: "8px 12px",
                    borderRadius: 10,
                    background: "var(--danger-soft)",
                    color: "var(--danger-ink)",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {error}
                </div>
              )}
            </div>

            {/* 4-Color Avatar Picker */}
            <div style={{ marginBottom: 22 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--text-soft)",
                  marginBottom: 8,
                }}
              >
                Pilih Warna Avatarmu
              </div>
              <div
                role="radiogroup"
                aria-label="Pilih warna avatar"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  gap: 8,
                }}
              >
                {AVATAR_OPTIONS.map((opt) => {
                  const active = opt.key === avatar;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setAvatar(opt.key)}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 6,
                        padding: "10px 6px",
                        borderRadius: 14,
                        border: active
                          ? `2px solid ${opt.bg}`
                          : "1.5px solid var(--border-soft)",
                        background: active ? "var(--bg)" : "#ffffff",
                        cursor: "pointer",
                        transition: "border-color 0.15s ease, background-color 0.15s ease",
                      }}
                    >
                      <span
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: "50%",
                          background: opt.bg,
                          color: opt.fg,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 800,
                          fontSize: 12,
                        }}
                      >
                        {active ? (
                          <IconCheck size={16} />
                        ) : (
                          initials ? initials.slice(0, 1) : opt.label[0]
                        )}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: active ? 700 : 600,
                          color: active ? "var(--text)" : "var(--text-soft)",
                        }}
                      >
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              style={{
                width: "100%",
                minHeight: 52,
                borderRadius: 14,
                border: "none",
                background: "var(--accent)",
                color: "var(--accent-on-solid)",
                fontWeight: 800,
                fontSize: 15,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                cursor: isPending ? "wait" : "pointer",
                opacity: isPending ? 0.8 : 1,
                boxShadow: "0 6px 16px rgba(245, 183, 49, 0.32)",
              }}
            >
              {isPending && (
                <span className="btn-spinner" aria-hidden="true" />
              )}
              <span>{isPending ? "Menyiapkan Soal..." : "Lanjut ke Soal #1"}</span>
              {!isPending && <IconArrowRight size={18} />}
            </button>
          </form>

          <div
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: "1px solid var(--border-soft)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              fontSize: 12,
              color: "var(--text-muted)",
            }}
          >
            <IconShield size={14} />
            <span>Tidak perlu email atau password. Aman untuk anak.</span>
          </div>
        </div>
      </main>
    </div>
  );
}
