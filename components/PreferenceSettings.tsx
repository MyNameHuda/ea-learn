"use client";

/**
 * Notification + privacy preferences.
 *
 * Active settings (currently `anonymousShare`) persist immediately on change
 * and roll back on failure. Channels that are not wired to a delivery backend
 * yet are explicitly marked "Segera hadir" and disabled so the UI never
 * pretends a toggle works when nothing reads it.
 */
import { useState, useTransition } from "react";
import Link from "next/link";
import { useToast } from "@/components/Toast";
import { ToggleRow, SettingsCard } from "@/components/SettingsShell";
import { IconChevronRight, IconShield } from "@/components/Icon";
import type { UserSettings, SettingKey } from "@/lib/queries/data";

type SettingRowDef = {
  key: SettingKey;
  title: string;
  desc: string;
  comingSoon?: boolean;
};

const NOTIFICATION_ROWS: SettingRowDef[] = [
  {
    key: "notifyAttempt",
    title: "Saat anak selesai kuis",
    desc: "Kabar otomatis begitu anak menekan tombol kirim jawaban.",
    comingSoon: true,
  },
  {
    key: "notifyEmail",
    title: "Email",
    desc: "Ringkasan hasil belajar anak dikirim langsung ke email kamu.",
    comingSoon: true,
  },
  {
    key: "notifyWhatsapp",
    title: "WhatsApp",
    desc: "Kirim notifikasi ringkasan cepat lewat WhatsApp.",
    comingSoon: true,
  },
  {
    key: "notifyInapp",
    title: "Notifikasi di aplikasi",
    desc: "Tampil sebagai lonceng pengingat di dalam dasbor.",
    comingSoon: true,
  },
];

const PRIVACY_ACTIVE_ROW: SettingRowDef = {
  key: "anonymousShare",
  title: "Mode Berbagi Anonim",
  desc: "Sembunyikan nama profilmu di halaman kuis anak — tampilkan \"Dari Orang Tua\" sebagai gantinya.",
};

const PRIVACY_COMING_SOON_ROWS: SettingRowDef[] = [
  {
    key: "allowAnalytics",
    title: "Bantu kami memperbaiki aplikasi",
    desc: "Kirim data pemakaian anonim tanpa isi jawaban anak.",
    comingSoon: true,
  },
  {
    key: "allowMarketing",
    title: "Info fitur baru",
    desc: "Kabar fitur baru dan tips belajar bersama anak.",
    comingSoon: true,
  },
];

export function PreferenceSettings({
  initial,
  mode,
}: {
  initial: UserSettings;
  mode: "notification" | "privacy";
}) {
  const [settings, setSettings] = useState<UserSettings>(initial);
  const [saving, startSave] = useTransition();
  const { showToast } = useToast();

  function toggle(key: SettingKey, next: boolean) {
    const prev = settings;
    setSettings((s) => ({ ...s, [key]: next }));
    startSave(async () => {
      try {
        const res = await fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [key]: next }),
        });
        if (!res.ok) {
          setSettings(prev);
          const data = await res.json().catch(() => ({}));
          showToast(data.error || "Gagal menyimpan pengaturan", "error");
        } else {
          showToast(
            next
              ? "Mode berbagi anonim diaktifkan"
              : "Nama profil akan tampil di halaman kuis",
            "success",
          );
        }
      } catch {
        setSettings(prev);
        showToast("Koneksi terputus saat menyimpan pengaturan", "error");
      }
    });
  }

  return (
    <div style={{ opacity: saving ? 0.85 : 1, transition: "opacity 0.15s ease" }}>
      {mode === "notification" ? (
        <>
          <div className="alert alert-info" style={{ marginBottom: 18 }}>
            <div>
              Fitur notifikasi otomatis (Email, WhatsApp, dan lonceng in-app)
              sedang dalam pengembangan. Untuk sementara, pantau hasil dan
              antrean review essay anak langsung di menu <strong>Hasil</strong>.
            </div>
          </div>

          <SettingsCard
            title="Kanal notifikasi"
            desc="Kanal di bawah akan otomatis tersedia begitu layanan notifikasi resmi dirilis."
          >
            {NOTIFICATION_ROWS.map((r, i) => (
              <div
                key={r.key}
                style={{
                  borderBottom:
                    i < NOTIFICATION_ROWS.length - 1
                      ? "1px solid var(--border-soft)"
                      : "none",
                }}
              >
                <ToggleRow
                  title={r.title}
                  desc={r.desc}
                  checked={settings[r.key]}
                  disabled={saving}
                  comingSoon={r.comingSoon}
                  onChange={(next) => toggle(r.key, next)}
                />
              </div>
            ))}
          </SettingsCard>
        </>
      ) : (
        <>
          <SettingsCard
            title="Pengaturan Aktif"
            desc="Berlaku langsung untuk seluruh link kuis dan kartu QR yang kamu bagikan ke anak."
            activeBorder={settings.anonymousShare}
          >
            <ToggleRow
              title={PRIVACY_ACTIVE_ROW.title}
              desc={PRIVACY_ACTIVE_ROW.desc}
              checked={settings.anonymousShare}
              disabled={saving}
              highlightActive
              onChange={(next) => toggle("anonymousShare", next)}
            />
          </SettingsCard>

          <SettingsCard
            title="Preferensi Data Tambahan"
            desc="Kontrol tambahan yang akan hadir di pembaruan berikutnya."
          >
            {PRIVACY_COMING_SOON_ROWS.map((r, i) => (
              <div
                key={r.key}
                style={{
                  borderBottom:
                    i < PRIVACY_COMING_SOON_ROWS.length - 1
                      ? "1px solid var(--border-soft)"
                      : "none",
                }}
              >
                <ToggleRow
                  title={r.title}
                  desc={r.desc}
                  checked={settings[r.key]}
                  disabled={saving}
                  comingSoon={r.comingSoon}
                  onChange={(next) => toggle(r.key, next)}
                />
              </div>
            ))}
          </SettingsCard>

          <p
            style={{
              fontSize: 12,
              lineHeight: 1.6,
              textAlign: "center",
              color: "var(--text-muted)",
              marginBottom: 22,
            }}
          >
            {saving
              ? "Menyimpan perubahan…"
              : "Perubahan pada pengaturan aktif langsung tersimpan."}
          </p>

          <SettingsCard title="Dokumen Hukum & Perlindungan Anak">
            <Link
              href="/privasi"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 18px",
                borderBottom: "1px solid var(--border-soft)",
                color: "var(--text)",
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                <IconShield size={17} />
                Kebijakan Privasi EaLearn
              </span>
              <IconChevronRight size={16} />
            </Link>
            <Link
              href="/syarat"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 18px",
                color: "var(--text)",
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                <IconShield size={17} />
                Syarat &amp; Ketentuan Penggunaan
              </span>
              <IconChevronRight size={16} />
            </Link>
          </SettingsCard>
        </>
      )}
    </div>
  );
}
