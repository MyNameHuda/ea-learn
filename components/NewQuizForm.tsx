"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";
import { IconArrowRight } from "@/components/Icon";

const SUBJECT_PRESETS = [
  "Matematika",
  "IPA",
  "B. Indonesia",
  "IPS",
  "B. Inggris",
];

const AGE_PRESETS = ["TK B", "SD 1–3", "SD 4–6", "SMP 7–9"];

const KKM_OPTIONS = [60, 70, 75, 80, 85];
const DURATION_OPTIONS = [
  { label: "Otomatis", value: null },
  { label: "5 Menit", value: 5 },
  { label: "10 Menit", value: 10 },
  { label: "15 Menit", value: 15 },
  { label: "20 Menit", value: 20 },
  { label: "30 Menit", value: 30 },
];

export function NewQuizForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState("");
  const [ageRange, setAgeRange] = useState("");
  const [passThreshold, setPassThreshold] = useState(70);
  const [estimatedMinutes, setEstimatedMinutes] = useState<number | null>(15);
  const [showExplanation, setShowExplanation] = useState(true);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [ageError, setAgeError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length < 1) {
      setError("Judul kuis wajib diisi.");
      showToast("Judul kuis wajib diisi", "error");
      return;
    }
    if (trimmed.length > 100) {
      setError("Judul maksimal 100 karakter.");
      showToast("Judul maksimal 100 karakter", "error");
      return;
    }
    setError(null);

    if (!ageRange.trim()) {
      setAgeError("Isi jenjang atau usia target anak, misalnya SD 4–6 atau 9-12 tahun.");
      showToast("Target jenjang / usia wajib diisi", "error");
      return;
    }
    setAgeError(null);

    startTransition(async () => {
      try {
        const res = await fetch("/api/quiz/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: trimmed,
            description: description.trim() || undefined,
            subject: subject.trim() || undefined,
            ageRange: ageRange.trim(),
            passThreshold,
            estimatedMinutes,
            showExplanation,
            shuffleQuestions,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.id) {
          const msg = data?.error || "Gagal membuat kuis";
          setError(msg);
          showToast(msg, "error");
          return;
        }
        showToast("Kuis dibuat. Lanjut tambah soal.", "success");
        router.push(`/quiz/${data.id}/edit`);
      } catch {
        const msg = "Koneksi gagal, coba lagi";
        setError(msg);
        showToast(msg, "error");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Card 1: Info Dasar */}
      <div
        className="card"
        style={{
          padding: 20,
          borderRadius: 20,
          border: "1px solid var(--border-soft)",
          boxShadow: "none",
        }}
      >
        <div className="form-group">
          <label htmlFor="title">
            Judul Kuis <span style={{ color: "var(--danger-ink)" }}>*</span>
          </label>
          <input
            id="title"
            type="text"
            className="form-control"
            placeholder="Misalnya: Latihan Pecahan & Desimal Kelas 5"
            value={title}
            maxLength={100}
            aria-invalid={!!error}
            aria-describedby={error ? "title-error" : undefined}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
          />
          {error && (
            <p id="title-error" className="input-error" role="alert">
              {error}
            </p>
          )}
        </div>

        {/* Mata Pelajaran + Quick-Pick Chips */}
        <div className="form-group">
          <label htmlFor="subject">Mata Pelajaran (Pilih Cepat atau Ketik Sendiri)</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
            {SUBJECT_PRESETS.map((preset) => {
              const selected = subject.trim().toLowerCase() === preset.toLowerCase();
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSubject(selected ? "" : preset)}
                  style={{
                    padding: "7px 14px",
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 600,
                    background: selected ? "var(--primary)" : "var(--bg-soft)",
                    color: selected ? "#ffffff" : "var(--text-soft)",
                    border: selected ? "1px solid var(--primary)" : "1px solid transparent",
                  }}
                >
                  {preset}
                </button>
              );
            })}
          </div>
          <input
            id="subject"
            type="text"
            className="form-control"
            placeholder="Atau ketik mapel lain: Agama, PPKn, Seni..."
            value={subject}
            maxLength={50}
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>

        {/* Target Jenjang / Usia + Quick-Pick Chips */}
        <div className="form-group">
          <label htmlFor="ageRange">
            Target Jenjang / Usia <span style={{ color: "var(--danger-ink)" }}>*</span>
          </label>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(84px, 1fr))",
              gap: 8,
              marginBottom: 10,
            }}
          >
            {AGE_PRESETS.map((preset) => {
              const selected = ageRange.trim().toLowerCase() === preset.toLowerCase();
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setAgeRange(preset);
                    if (ageError) setAgeError(null);
                  }}
                  style={{
                    minHeight: 38,
                    padding: "6px 10px",
                    borderRadius: 10,
                    fontSize: 12,
                    fontWeight: selected ? 700 : 600,
                    background: selected ? "var(--primary-soft)" : "var(--bg-soft)",
                    color: selected ? "var(--primary)" : "var(--text-soft)",
                    border: selected ? "1.5px solid var(--primary)" : "1px solid transparent",
                  }}
                >
                  {preset}
                </button>
              );
            })}
          </div>
          <input
            id="ageRange"
            type="text"
            className="form-control"
            placeholder="Misalnya: Kelas 5 SD, 9-12 tahun, TK B"
            value={ageRange}
            maxLength={30}
            aria-invalid={!!ageError}
            aria-describedby={ageError ? "age-error" : undefined}
            onChange={(e) => {
              setAgeRange(e.target.value);
              if (ageError) setAgeError(null);
            }}
          />
          {ageError && (
            <p id="age-error" className="input-error" role="alert">
              {ageError}
            </p>
          )}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="desc">Catatan Singkat untuk Anak (Opsional)</label>
          <textarea
            id="desc"
            className="form-control"
            placeholder="Misalnya: Kerjakan dengan teliti ya Nak, siapkan kertas coretan..."
            rows={2}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>

      {/* Card 2: Pengaturan Kuis (Opsional) */}
      <div
        className="card"
        style={{
          padding: 20,
          borderRadius: 20,
          border: "1px solid var(--border-soft)",
          boxShadow: "none",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: "var(--text)" }}>
            Pengaturan Kuis (Opsional)
          </h3>
          <span className="t-tag info" style={{ borderRadius: 999 }}>
            Bisa diubah nanti
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div>
            <label
              htmlFor="kkm"
              style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-soft)", marginBottom: 6 }}
            >
              Target KKM (Batas Lulus)
            </label>
            <select
              id="kkm"
              className="form-control"
              value={passThreshold}
              onChange={(e) => setPassThreshold(Number(e.target.value))}
              style={{ minHeight: 42, padding: "8px 12px", fontSize: 14, fontWeight: 600 }}
            >
              {KKM_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v}% (Lulus)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="duration"
              style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-soft)", marginBottom: 6 }}
            >
              Estimasi Durasi
            </label>
            <select
              id="duration"
              className="form-control"
              value={estimatedMinutes ?? ""}
              onChange={(e) =>
                setEstimatedMinutes(e.target.value ? Number(e.target.value) : null)
              }
              style={{ minHeight: 42, padding: "8px 12px", fontSize: 14, fontWeight: 600 }}
            >
              {DURATION_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value ?? ""}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Switch 1: Pembahasan */}
        <label
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            cursor: "pointer",
            paddingTop: 4,
          }}
        >
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>
              Tampilkan pembahasan di akhir kuis
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Anak bisa membaca pembahasan yang kamu tulis setelah selesai.
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={showExplanation}
            onClick={() => setShowExplanation((v) => !v)}
            style={{
              width: 46,
              height: 26,
              borderRadius: 999,
              background: showExplanation ? "var(--success)" : "var(--border)",
              position: "relative",
              flexShrink: 0,
              transition: "background-color 0.2s ease",
            }}
          >
            <span
              style={{
                position: "absolute",
                top: 3,
                left: showExplanation ? 23 : 3,
                width: 20,
                height: 20,
                borderRadius: 999,
                background: "#ffffff",
                boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                transition: "left 0.2s ease",
              }}
            />
          </button>
        </label>

        {/* Switch 2: Acak soal */}
        <label
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            cursor: "pointer",
            paddingTop: 4,
            borderTop: "1px solid var(--border-soft)",
          }}
        >
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>
              Acak urutan soal tiap percobaan
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Cocok jika anak mengulang kuis agar tidak sekadar menghafal posisi.
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={shuffleQuestions}
            onClick={() => setShuffleQuestions((v) => !v)}
            style={{
              width: 46,
              height: 26,
              borderRadius: 999,
              background: shuffleQuestions ? "var(--primary)" : "var(--border)",
              position: "relative",
              flexShrink: 0,
              transition: "background-color 0.2s ease",
            }}
          >
            <span
              style={{
                position: "absolute",
                top: 3,
                left: shuffleQuestions ? 23 : 3,
                width: 20,
                height: 20,
                borderRadius: 999,
                background: "#ffffff",
                boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                transition: "left 0.2s ease",
              }}
            />
          </button>
        </label>
      </div>

      {/* Submit */}
      <button
        type="submit"
        className="btn btn-primary btn-block"
        style={{ minHeight: 50, fontSize: 15, fontWeight: 700 }}
        disabled={isPending}
      >
        {isPending && <span className="btn-spinner" aria-hidden="true" />}
        {isPending ? "Menyimpan..." : "Lanjut Tambah Soal"}
        {!isPending && <IconArrowRight size={16} />}
      </button>
    </form>
  );
}
