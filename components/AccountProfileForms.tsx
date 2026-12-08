"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useToast } from "@/components/Toast";
import {
  IconCheck,
  IconTrash,
  IconAlertTriangle,
  IconEye,
  IconEyeOff,
} from "@/components/Icon";

export function EditProfileForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();

  const dirty = name.trim() !== initialName.trim();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Nama minimal 2 karakter");
      return;
    }
    if (trimmed.length > 60) {
      setError("Nama maksimal 60 karakter");
      return;
    }
    startSave(async () => {
      try {
        const res = await fetch("/api/account/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ displayName: trimmed }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.error || "Gagal menyimpan nama");
          return;
        }
        showToast("Nama tampilan diperbarui", "success");
        router.refresh();
      } catch {
        setError("Koneksi terputus, coba lagi.");
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate style={{ marginBottom: 24 }}>
      <div className="card" style={{ padding: 16 }}>
        <div className="form-group" style={{ marginBottom: 12 }}>
          <label
            htmlFor="ep-display-name"
            style={{ fontSize: 12, fontWeight: 600, marginBottom: 4, display: "block" }}
          >
            Nama tampilan
          </label>
          <input
            id="ep-display-name"
            type="text"
            className="form-control"
            value={name}
            maxLength={60}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "ep-name-err" : undefined}
          />
          {error && (
            <div
              id="ep-name-err"
              style={{ fontSize: 11, color: "var(--danger-ink)", marginTop: 4 }}
            >
              {error}
            </div>
          )}
        </div>
        <button
          type="submit"
          disabled={saving || !dirty}
          className="btn btn-primary btn-sm"
          style={{ width: "auto" }}
        >
          <IconCheck size={14} />
          {saving ? "Menyimpan..." : "Simpan Nama"}
        </button>
      </div>
    </form>
  );
}

export function DeleteAccountSection() {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!password) {
      setError("Masukkan password sekarang untuk konfirmasi.");
      return;
    }
    startDelete(async () => {
      try {
        const res = await fetch("/api/account/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentPassword: password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.error || "Gagal menghapus akun.");
          return;
        }
        showToast("Akun dan seluruh data berhasil dihapus.", "info");
        await signOut({ callbackUrl: "/login?accountDeleted=1" });
      } catch {
        setError("Koneksi terputus, coba lagi.");
      }
    });
  }

  return (
    <section style={{ marginTop: 28 }}>
      <h3 className="h-section" style={{ marginBottom: 8, color: "var(--danger-ink)" }}>
        Zona Berbahaya
      </h3>
      <div
        className="card"
        style={{
          padding: 16,
          border: "1px solid #eec7c1",
          background: "var(--card)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 10,
            marginBottom: 12,
          }}
        >
          <span style={{ color: "var(--danger-ink)", flexShrink: 0, marginTop: 2 }}>
            <IconAlertTriangle size={18} />
          </span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: "var(--danger-ink)" }}>
              Hapus Akun Permanen
            </div>
            <p className="t-soft" style={{ fontSize: 12, margin: "4px 0 0", lineHeight: 1.6 }}>
              Seluruh kuis, soal, gambar soal, dan riwayat hasil anak di akun ini
              akan dihapus permanen dan tidak bisa dikembalikan.
            </p>
          </div>
        </div>

        {!open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="btn btn-sm"
            style={{
              width: "auto",
              background: "var(--danger-soft)",
              color: "var(--danger-ink)",
            }}
          >
            <IconTrash size={14} />
            Hapus Akun Saya
          </button>
        ) : (
          <form onSubmit={submit} noValidate>
            <div className="form-group" style={{ marginBottom: 12 }}>
              <label
                htmlFor="da-password"
                style={{ fontSize: 12, fontWeight: 600, marginBottom: 4, display: "block" }}
              >
                Konfirmasi dengan password sekarang
              </label>
              <div style={{ position: "relative" }}>
                <input
                  id="da-password"
                  type={showPw ? "text" : "password"}
                  className="form-control"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  autoComplete="current-password"
                  style={{ paddingRight: 44 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Sembunyikan password" : "Tampilkan password"}
                  style={{
                    position: "absolute",
                    right: 4,
                    top: "50%",
                    transform: "translateY(-50%)",
                    width: 36,
                    height: 36,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--text-muted)",
                    borderRadius: 8,
                  }}
                >
                  {showPw ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
              {error && (
                <div style={{ fontSize: 11, color: "var(--danger-ink)", marginTop: 4 }}>
                  {error}
                </div>
              )}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="submit"
                disabled={deleting || !password}
                className="btn btn-danger btn-sm"
                style={{ width: "auto" }}
              >
                <IconTrash size={14} />
                {deleting ? "Menghapus..." : "Ya, Hapus Permanen"}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setOpen(false);
                  setPassword("");
                  setError(null);
                }}
                className="btn btn-ghost btn-sm"
                style={{ width: "auto" }}
              >
                Batal
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
