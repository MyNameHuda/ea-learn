"use client";

import { useState, useTransition, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/Toast";
import {
  IconArrowDown,
  IconArrowLeft,
  IconArrowUp,
  IconCheck,
  IconClipboard,
  IconCopy,
  IconExternalLink,
  IconPenTool,
  IconPlus,
  IconSliders,
  IconTrash,
  IconX,
} from "@/components/Icon";
import { QuestionImageField } from "@/components/QuestionImageField";

export type QuizQuestion = {
  id: string;
  type: "multiple_choice" | "essay";
  prompt: string;
  options?: string[];
  correctAnswer?: number[];
  keywords?: string[];
  keywordWeights?: number[];
  imageUrl?: string | null;
  explanation?: string | null;
  points: number;
  orderIndex: number;
};

export type QuizForEdit = {
  id: string;
  title: string;
  description: string | null;
  subject: string | null;
  ageRange: string;
  status: string;
  shareUuid: string;
  passThreshold: number;
  estimatedMinutes: number | null;
  showExplanation: boolean;
  shuffleQuestions: boolean;
};

function isQuestionComplete(q: QuizQuestion): boolean {
  if (!q.prompt.trim()) return false;
  if (q.type === "multiple_choice") {
    const filled = (q.options ?? []).filter((o) => o.trim().length > 0);
    return filled.length >= 2 && (q.correctAnswer?.length ?? 0) >= 1;
  }
  return (q.keywords ?? []).some((k) => k.trim().length > 0);
}

function nowTimeHHMM(): string {
  return new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function QuizEditor({
  quiz,
  initialQuestions,
}: {
  quiz: QuizForEdit;
  initialQuestions: QuizQuestion[];
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [title, setTitle] = useState(quiz.title);
  const [description, setDescription] = useState(quiz.description ?? "");
  const [subject, setSubject] = useState(quiz.subject ?? "");
  const [ageRange, setAgeRange] = useState(quiz.ageRange);
  const [passThreshold, setPassThreshold] = useState(quiz.passThreshold);
  const [estimatedMinutes, setEstimatedMinutes] = useState<number | null>(
    quiz.estimatedMinutes,
  );
  const [showExplanation, setShowExplanation] = useState(quiz.showExplanation);
  const [shuffleQuestions, setShuffleQuestions] = useState(quiz.shuffleQuestions);

  const [showSettings, setShowSettings] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>(initialQuestions);
  const [activeId, setActiveId] = useState<string | null>(
    initialQuestions[0]?.id ?? null,
  );
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("saved");
  const [savedAt, setSavedAt] = useState<string>("");

  const [isPublishing, startPublish] = useTransition();
  const [isPending, startTransition] = useTransition();

  const savedRef = useRef<Map<string, QuizQuestion>>(
    new Map(initialQuestions.map((q) => [q.id, q])),
  );
  const metaInitialRef = useRef({
    title: quiz.title,
    description: quiz.description ?? "",
    subject: quiz.subject ?? "",
    ageRange: quiz.ageRange,
    passThreshold: quiz.passThreshold,
    estimatedMinutes: quiz.estimatedMinutes,
    showExplanation: quiz.showExplanation,
    shuffleQuestions: quiz.shuffleQuestions,
  });

  const isDraft = quiz.status === "draft";
  const totalPoints = questions.reduce((s, q) => s + q.points, 0);
  const activeQuestion =
    questions.find((q) => q.id === activeId) ?? questions[0] ?? null;
  const activeIndex = activeQuestion
    ? questions.findIndex((q) => q.id === activeQuestion.id)
    : -1;

  async function saveMeta() {
    setSaveState("saving");
    try {
      const res = await fetch(`/api/quiz/${quiz.id}/update`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || quiz.title,
          description: description.trim() || null,
          subject: subject.trim() || null,
          ageRange: ageRange.trim() || quiz.ageRange,
          passThreshold,
          estimatedMinutes,
          showExplanation,
          shuffleQuestions,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(
          data?.error
            ? `Gagal menyimpan info kuis: ${data.error}`
            : "Gagal menyimpan info kuis.",
          "error",
        );
        setSaveState("idle");
      } else {
        metaInitialRef.current = {
          title,
          description,
          subject,
          ageRange,
          passThreshold,
          estimatedMinutes,
          showExplanation,
          shuffleQuestions,
        };
        setSaveState("saved");
        setSavedAt(nowTimeHHMM());
      }
    } catch {
      showToast("Koneksi gagal saat menyimpan info kuis.", "error");
      setSaveState("idle");
    }
  }

  useEffect(() => {
    const prev = metaInitialRef.current;
    const dirty =
      title !== prev.title ||
      description !== prev.description ||
      subject !== prev.subject ||
      ageRange !== prev.ageRange ||
      passThreshold !== prev.passThreshold ||
      estimatedMinutes !== prev.estimatedMinutes ||
      showExplanation !== prev.showExplanation ||
      shuffleQuestions !== prev.shuffleQuestions;

    if (!dirty) return;
    const timer = setTimeout(() => {
      saveMeta();
    }, 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    title,
    description,
    subject,
    ageRange,
    passThreshold,
    estimatedMinutes,
    showExplanation,
    shuffleQuestions,
  ]);

  async function addQuestion(
    type: "multiple_choice" | "essay",
    preset?: Partial<QuizQuestion>,
  ) {
    setSaveState("saving");
    const body =
      type === "multiple_choice"
        ? {
            type: "multiple_choice",
            prompt: preset?.prompt ?? "",
            options: preset?.options ?? ["", "", "", ""],
            correctAnswer: preset?.correctAnswer ?? [0],
            imageUrl: preset?.imageUrl ?? null,
            explanation: preset?.explanation ?? null,
            points: preset?.points ?? 10,
          }
        : {
            type: "essay",
            prompt: preset?.prompt ?? "",
            keywords: preset?.keywords ?? [""],
            keywordWeights: preset?.keywordWeights ?? [1],
            imageUrl: preset?.imageUrl ?? null,
            explanation: preset?.explanation ?? null,
            points: preset?.points ?? 20,
          };
    const res = await fetch(`/api/quiz/${quiz.id}/question`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (data.question) {
      setQuestions((prev) => [...prev, data.question]);
      savedRef.current.set(data.question.id, data.question);
      setActiveId(data.question.id);
      setSaveState("saved");
      setSavedAt(nowTimeHHMM());
      showToast(preset ? "Soal diduplikasi" : "Soal ditambahkan", "success");
    } else {
      setSaveState("idle");
      showToast(data.error || "Gagal menambah soal", "error");
    }
  }

  async function updateQuestion(updated: QuizQuestion) {
    setQuestions((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
    setSaveState("saving");
    const body: Record<string, unknown> = {
      prompt: updated.prompt,
      points: updated.points,
      imageUrl: updated.imageUrl ?? null,
      explanation: updated.explanation ?? null,
    };
    if (updated.type === "multiple_choice") {
      body.type = "multiple_choice";
      body.options = updated.options;
      body.correctAnswer = updated.correctAnswer;
    } else {
      body.type = "essay";
      body.keywords = updated.keywords;
      body.keywordWeights = updated.keywordWeights;
    }
    let res: Response;
    try {
      res = await fetch(`/api/quiz/${quiz.id}/question/${updated.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch {
      const saved = savedRef.current.get(updated.id);
      if (saved) {
        setQuestions((qs) => qs.map((q) => (q.id === updated.id ? saved : q)));
      }
      setSaveState("idle");
      showToast("Koneksi terputus. Perubahan soal belum tersimpan.", "error");
      return;
    }

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const saved = savedRef.current.get(updated.id);
      if (saved) {
        setQuestions((qs) => qs.map((q) => (q.id === updated.id ? saved : q)));
      }
      setSaveState("idle");
      showToast(
        data?.error
          ? `Gagal menyimpan soal: ${data.error}`
          : "Gagal menyimpan soal. Perubahan belum tersimpan.",
        "error",
      );
      return;
    }
    savedRef.current.set(updated.id, updated);
    setSaveState("saved");
    setSavedAt(nowTimeHHMM());
  }

  async function moveQuestion(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= questions.length) return;
    const prevList = [...questions];
    const nextList = [...questions];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(target, 0, moved);
    const reindexed = nextList.map((q, i) => ({ ...q, orderIndex: i + 1 }));
    setQuestions(reindexed);
    setSaveState("saving");

    try {
      const res = await fetch(`/api/quiz/${quiz.id}/question/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: reindexed.map((q) => q.id) }),
      });
      if (!res.ok) {
        setQuestions(prevList);
        setSaveState("idle");
        showToast("Gagal mengubah urutan soal", "error");
        return;
      }
      setSaveState("saved");
      setSavedAt(nowTimeHHMM());
    } catch {
      setQuestions(prevList);
      setSaveState("idle");
      showToast("Koneksi terputus saat mengurutkan soal", "error");
    }
  }

  async function deleteQuestion(qid: string) {
    if (!confirm("Hapus soal ini?")) return;
    try {
      const res = await fetch(`/api/quiz/${quiz.id}/question/${qid}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data?.error || "Gagal menghapus soal", "error");
        return;
      }
      savedRef.current.delete(qid);
      const next = questions.filter((q) => q.id !== qid);
      setQuestions(next);
      if (activeId === qid) {
        setActiveId(next[0]?.id ?? null);
      }
      setSavedAt(nowTimeHHMM());
      showToast("Soal dihapus", "info");
    } catch {
      showToast("Koneksi terputus saat menghapus soal", "error");
    }
  }

  async function togglePublish() {
    startPublish(async () => {
      const res = await fetch(`/api/quiz/${quiz.id}/publish`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        showToast(
          data.status === "ready"
            ? "Kuis dipublikasikan! Siap dibagikan ke anak."
            : "Kuis dikembalikan ke Draft.",
          "success",
        );
        router.refresh();
      } else {
        showToast(data.error || "Gagal mengubah status kuis", "error");
      }
    });
  }

  async function deleteQuiz() {
    if (!confirm("Hapus kuis ini permanen? Semua hasil anak ikut terhapus.")) return;
    startTransition(async () => {
      const res = await fetch(`/api/quiz/${quiz.id}/delete`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast("Kuis dihapus", "info");
        router.push("/dashboard");
      }
    });
  }

  return (
    <div className="editor-shell">
      {/* Top Toolbar */}
      <header className="editor-toolbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: 1 }}>
          <Link
            href={`/quiz/${quiz.id}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 14,
              fontWeight: 600,
              color: "var(--primary)",
              flexShrink: 0,
            }}
            aria-label="Kembali ke detail kuis"
          >
            <IconArrowLeft size={16} />
            <span className="hidden sm:inline">Detail</span>
          </Link>

          <span
            style={{ width: 1, height: 20, background: "var(--border)", flexShrink: 0 }}
            aria-hidden="true"
          />

          <div style={{ minWidth: 0, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <strong
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 15,
                color: "var(--text)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                maxWidth: 260,
              }}
            >
              {title || "Tanpa Judul"}
            </strong>
            <button
              type="button"
              onClick={() => setShowSettings((v) => !v)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "4px 10px",
                borderRadius: 999,
                background: showSettings ? "var(--brand-navy)" : "var(--primary-soft)",
                color: showSettings ? "#ffffff" : "var(--primary)",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              <IconSliders size={12} />
              Info &amp; KKM
            </button>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "5px 10px",
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              background: saveState === "saving" ? "var(--accent-soft)" : "var(--success-soft)",
              color: saveState === "saving" ? "var(--accent-ink)" : "var(--success-ink)",
            }}
            aria-live="polite"
          >
            <IconCheck size={12} />
            {saveState === "saving"
              ? "Menyimpan..."
              : savedAt
              ? `Tersimpan ${savedAt}`
              : "Tersimpan"}
          </span>

          {!isDraft && (
            <Link
              href={`/play/${quiz.shareUuid}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-sm hidden md:inline-flex"
              style={{ width: "auto", minWidth: 0, padding: "7px 14px", fontSize: 13 }}
            >
              <IconExternalLink size={14} />
              Pratinjau Anak
            </Link>
          )}

          <button
            type="button"
            onClick={togglePublish}
            disabled={isPublishing || questions.length === 0}
            className="btn btn-primary btn-sm"
            style={{ width: "auto", minWidth: 0, padding: "8px 16px", fontSize: 13, fontWeight: 700 }}
          >
            {isPublishing ? "..." : isDraft ? "Publish Kuis" : "Unpublish"}
          </button>
        </div>
      </header>

      {/* Collapsible Quiz Metadata & Settings Drawer */}
      {showSettings && (
        <div
          style={{
            background: "var(--card)",
            borderBottom: "1px solid var(--border-soft)",
            padding: "20px 24px",
          }}
        >
          <div style={{ maxWidth: 960, margin: "0 auto", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontFamily: "var(--font-display)", fontSize: 15 }}>
                Info &amp; Pengaturan Kuis
              </strong>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="btn-icon"
                aria-label="Tutup pengaturan kuis"
              >
                <IconX size={16} />
              </button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <div>
                <label htmlFor="ed-title" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  Judul Kuis
                </label>
                <input
                  id="ed-title"
                  type="text"
                  className="form-control"
                  value={title}
                  maxLength={100}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="ed-subject" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  Mata Pelajaran
                </label>
                <input
                  id="ed-subject"
                  type="text"
                  className="form-control"
                  placeholder="Misalnya: Matematika"
                  value={subject}
                  maxLength={50}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="ed-age" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  Target Jenjang / Usia
                </label>
                <input
                  id="ed-age"
                  type="text"
                  className="form-control"
                  placeholder="Misalnya: SD 4–6"
                  value={ageRange}
                  maxLength={30}
                  onChange={(e) => setAgeRange(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="ed-kkm" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  Target KKM
                </label>
                <select
                  id="ed-kkm"
                  className="form-control"
                  value={passThreshold}
                  onChange={(e) => setPassThreshold(Number(e.target.value))}
                >
                  {[60, 70, 75, 80, 85].map((v) => (
                    <option key={v} value={v}>
                      {v}% (Lulus)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ed-dur" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  Estimasi Durasi
                </label>
                <select
                  id="ed-dur"
                  className="form-control"
                  value={estimatedMinutes ?? ""}
                  onChange={(e) =>
                    setEstimatedMinutes(e.target.value ? Number(e.target.value) : null)
                  }
                >
                  <option value="">Otomatis</option>
                  {[5, 10, 15, 20, 30].map((m) => (
                    <option key={m} value={m}>
                      {m} Menit
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="ed-desc" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Catatan untuk Anak (Opsional)
              </label>
              <textarea
                id="ed-desc"
                className="form-control"
                rows={2}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "center" }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={showExplanation}
                  onChange={(e) => setShowExplanation(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: "var(--success)" }}
                />
                Tampilkan pembahasan di akhir kuis
              </label>

              <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: "var(--primary)" }}
                />
                Acak urutan soal tiap percobaan
              </label>

              <div style={{ flex: 1 }} />

              <button
                type="button"
                onClick={deleteQuiz}
                disabled={isPending}
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--danger-ink)",
                  background: "var(--danger-soft)",
                  padding: "7px 12px",
                  borderRadius: 8,
                }}
              >
                Hapus Kuis Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Horizontal Question Switcher (<1024px) */}
      {questions.length > 0 && (
        <div className="editor-mobile-pills" role="tablist" aria-label="Pilih soal">
          {questions.map((q, i) => {
            const active = activeQuestion?.id === q.id;
            const complete = isQuestionComplete(q);
            return (
              <button
                key={q.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveId(q.id)}
                style={{
                  height: 36,
                  padding: "0 12px",
                  borderRadius: 10,
                  fontSize: 12,
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  background: active
                    ? "var(--primary)"
                    : complete
                    ? "var(--success-soft)"
                    : "var(--accent-soft)",
                  color: active
                    ? "#ffffff"
                    : complete
                    ? "var(--success-ink)"
                    : "var(--accent-ink)",
                }}
              >
                #{i + 1}
                {q.type === "essay" ? " E" : ""}
                {active ? " ●" : complete ? " ✓" : ""}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Split Area */}
      <div className="editor-split">
        {/* Desktop Left Sidebar — Daftar Soal */}
        <aside className="editor-sidebar" aria-label="Daftar soal">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <strong style={{ fontSize: 14, color: "var(--text)" }}>
                Daftar Soal ({questions.length})
              </strong>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)" }}>
                Total {totalPoints} Poin
              </span>
            </div>

            {questions.length === 0 && (
              <div
                style={{
                  padding: 16,
                  borderRadius: 12,
                  background: "var(--bg)",
                  fontSize: 12,
                  color: "var(--text-muted)",
                  textAlign: "center",
                }}
              >
                Belum ada soal. Klik tombol di bawah untuk menambah soal PG atau
                Essay.
              </div>
            )}

            {questions.map((q, i) => {
              const active = activeQuestion?.id === q.id;
              const complete = isQuestionComplete(q);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setActiveId(q.id)}
                  style={{
                    textAlign: "left",
                    padding: 12,
                    borderRadius: 12,
                    background: active ? "var(--primary-soft)" : "var(--bg)",
                    border: active
                      ? "1.5px solid var(--primary)"
                      : "1px solid var(--border-soft)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    width: "100%",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: active ? "var(--primary)" : "var(--text-soft)",
                      }}
                    >
                      #{i + 1}
                    </span>
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 600,
                        background:
                          q.type === "essay"
                            ? "var(--accent-soft)"
                            : complete
                            ? "var(--success-soft)"
                            : "#ffffff",
                        color:
                          q.type === "essay"
                            ? "var(--accent-ink)"
                            : complete
                            ? "var(--success-ink)"
                            : "var(--text-muted)",
                      }}
                    >
                      {q.type === "essay" ? "Essay" : "PG"} · {q.points}p{" "}
                      {complete ? "✓" : ""}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: active ? 600 : 400,
                      color: active ? "var(--text)" : "var(--text-soft)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {q.prompt.trim() || "(Pertanyaan masih kosong)"}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop Bottom Add Buttons */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 16 }}>
            <button
              type="button"
              onClick={() => addQuestion("multiple_choice")}
              style={{
                height: 40,
                borderRadius: 10,
                background: "var(--primary-soft)",
                color: "var(--primary)",
                fontSize: 12,
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
              }}
            >
              <IconPlus size={14} /> Soal PG
            </button>
            <button
              type="button"
              onClick={() => addQuestion("essay")}
              style={{
                height: 40,
                borderRadius: 10,
                background: "var(--accent-soft)",
                border: "1px solid var(--accent-border)",
                color: "var(--accent-ink)",
                fontSize: 12,
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
              }}
            >
              <IconPlus size={14} /> Soal Essay
            </button>
          </div>
        </aside>

        {/* Main Active Question Canvas */}
        <main className="editor-canvas animate-fade-in">
          {!activeQuestion ? (
            <div
              className="empty-state"
              style={{
                background: "var(--card)",
                borderRadius: 20,
                border: "1px solid var(--border-soft)",
                padding: "56px 24px",
              }}
            >
              <div className="empty-state-icon">
                <IconClipboard size={32} />
              </div>
              <h2 className="h-title" style={{ marginBottom: 8 }}>
                Belum ada soal
              </h2>
              <p className="t-muted" style={{ marginBottom: 20, maxWidth: 320 }}>
                Tambahkan soal pilihan ganda atau essay pertamamu untuk mulai menyusun kuis.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                <button
                  type="button"
                  onClick={() => addQuestion("multiple_choice")}
                  className="btn btn-primary"
                  style={{ width: "auto" }}
                >
                  <IconPlus size={16} /> Tambah Soal PG
                </button>
                <button
                  type="button"
                  onClick={() => addQuestion("essay")}
                  className="btn btn-accent"
                  style={{ width: "auto" }}
                >
                  <IconPlus size={16} /> Tambah Soal Essay
                </button>
              </div>
            </div>
          ) : (
            <ActiveQuestionForm
              key={activeQuestion.id}
              question={activeQuestion}
              index={activeIndex}
              total={questions.length}
              onChange={(updated) => updateQuestion(updated)}
              onMoveUp={() => moveQuestion(activeIndex, -1)}
              onMoveDown={() => moveQuestion(activeIndex, 1)}
              onDuplicate={() =>
                addQuestion(activeQuestion.type, {
                  prompt: activeQuestion.prompt,
                  options: activeQuestion.options
                    ? [...activeQuestion.options]
                    : undefined,
                  correctAnswer: activeQuestion.correctAnswer
                    ? [...activeQuestion.correctAnswer]
                    : undefined,
                  keywords: activeQuestion.keywords
                    ? [...activeQuestion.keywords]
                    : undefined,
                  keywordWeights: activeQuestion.keywordWeights
                    ? [...activeQuestion.keywordWeights]
                    : undefined,
                  explanation: activeQuestion.explanation ?? null,
                  points: activeQuestion.points,
                })
              }
              onDelete={() => deleteQuestion(activeQuestion.id)}
            />
          )}
        </main>
      </div>

      {/* Mobile Sticky Add Bar (<1024px) */}
      <div className="editor-mobile-bottom">
        <button
          type="button"
          onClick={() => addQuestion("multiple_choice")}
          style={{
            height: 44,
            borderRadius: 12,
            background: "var(--primary-soft)",
            color: "var(--primary)",
            fontSize: 14,
            fontWeight: 700,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          <IconPlus size={16} /> Soal PG
        </button>
        <button
          type="button"
          onClick={() => addQuestion("essay")}
          style={{
            height: 44,
            borderRadius: 12,
            background: "var(--accent-soft)",
            border: "1px solid var(--accent-border)",
            color: "var(--accent-ink)",
            fontSize: 14,
            fontWeight: 700,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          <IconPlus size={16} /> Soal Essay
        </button>
      </div>
    </div>
  );
}

function ActiveQuestionForm({
  question,
  index,
  total,
  onChange,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
}: {
  question: QuizQuestion;
  index: number;
  total: number;
  onChange: (q: QuizQuestion) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const [local, setLocal] = useState(question);
  const [pointsText, setPointsText] = useState(String(question.points));
  const [prevQuestion, setPrevQuestion] = useState(question);

  if (prevQuestion !== question) {
    setPrevQuestion(question);
    setLocal(question);
    setPointsText(String(question.points));
  }

  function commitPoints() {
    const trimmed = pointsText.trim();
    if (!trimmed) {
      // Restore last saved value if user leaves the field completely empty.
      setPointsText(String(question.points));
      if (local.points !== question.points) {
        setLocal({ ...local, points: question.points });
      }
      return;
    }
    const parsed = parseInt(trimmed, 10);
    const clamped = Number.isNaN(parsed)
      ? question.points
      : Math.max(1, Math.min(100, parsed));
    setPointsText(String(clamped));
    const updated = { ...local, points: clamped };
    setLocal(updated);
    if (clamped !== question.points) {
      onChange(updated);
    }
  }

  return (
    <div
      className="card"
      style={{
        padding: 24,
        borderRadius: 20,
        border: "1px solid var(--border-soft)",
        boxShadow: "none",
        display: "flex",
        flexDirection: "column",
        gap: 20,
      }}
    >
      {/* Card Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 20,
              fontWeight: 700,
              margin: 0,
              color: "var(--text)",
            }}
          >
            Soal #{index + 1} · {question.type === "multiple_choice" ? "Pilihan Ganda" : "Essay"}
          </h2>
          <span
            className={`t-tag ${question.type === "multiple_choice" ? "info" : "accent"}`}
            style={{ borderRadius: 999, padding: "4px 10px" }}
          >
            {question.type === "multiple_choice" ? (
              <>
                <IconClipboard size={12} /> Auto-dinilai sistem
              </>
            ) : (
              <>
                <IconPenTool size={12} /> Dinilai orang tua
              </>
            )}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 8,
              background: "var(--bg)",
              border: "1px solid var(--border)",
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            <span>Poin:</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={3}
              value={pointsText}
              placeholder={String(question.points)}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/[^\d]/g, "");
                setPointsText(digitsOnly);
                if (digitsOnly !== "") {
                  const parsed = parseInt(digitsOnly, 10);
                  if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 100) {
                    setLocal((prev) => ({ ...prev, points: parsed }));
                  }
                }
              }}
              onBlur={commitPoints}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.currentTarget.blur();
                }
              }}
              aria-label="Bobot poin soal (1 sampai 100)"
              style={{
                width: 48,
                border: "none",
                background: "transparent",
                fontWeight: 700,
                fontSize: 13,
                textAlign: "center",
                color: "var(--text)",
              }}
            />
          </label>

          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0}
            className="btn-icon"
            title="Pindah ke atas"
            aria-label="Pindah soal ke atas"
            style={{ opacity: index === 0 ? 0.4 : 1 }}
          >
            <IconArrowUp size={15} />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index === total - 1}
            className="btn-icon"
            title="Pindah ke bawah"
            aria-label="Pindah soal ke bawah"
            style={{ opacity: index === total - 1 ? 0.4 : 1 }}
          >
            <IconArrowDown size={15} />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            className="btn-icon"
            title="Duplikat soal"
            aria-label="Duplikat soal"
          >
            <IconCopy size={15} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="btn-icon"
            title="Hapus soal"
            aria-label="Hapus soal"
            style={{ background: "var(--danger-soft)", color: "var(--danger-ink)" }}
          >
            <IconTrash size={15} />
          </button>
        </div>
      </div>

      {/* Prompt */}
      <div>
        <label
          htmlFor={`prompt-${question.id}`}
          style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 6, color: "var(--text)" }}
        >
          Pertanyaan *
        </label>
        <textarea
          id={`prompt-${question.id}`}
          className="form-control"
          rows={3}
          placeholder="Tulis pertanyaan yang jelas untuk anak..."
          value={local.prompt}
          maxLength={500}
          onChange={(e) => setLocal({ ...local, prompt: e.target.value })}
          onBlur={() => onChange(local)}
          style={{ fontSize: 15, background: "var(--bg)" }}
        />
      </div>

      {/* Image Upload */}
      <div>
        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: "var(--text)" }}>
          Lampiran Gambar / Diagram (Opsional)
        </div>
        <QuestionImageField
          value={local.imageUrl}
          onChange={(url) => {
            const updated = { ...local, imageUrl: url };
            setLocal(updated);
            onChange(updated);
          }}
        />
      </div>

      {/* Options or Essay Keywords */}
      {question.type === "multiple_choice" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text)" }}>
              Pilihan Jawaban (Pilih 1 Kunci Benar)
            </span>
            {local.options && local.options.length < 6 && (
              <button
                type="button"
                onClick={() => {
                  const updated = {
                    ...local,
                    options: [...(local.options ?? []), ""],
                  };
                  setLocal(updated);
                  onChange(updated);
                }}
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--primary)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <IconPlus size={13} /> Tambah Opsi {String.fromCharCode(65 + local.options.length)}
              </button>
            )}
          </div>

          {local.options?.map((opt, i) => {
            const isCorrect = (local.correctAnswer ?? [])[0] === i;
            const letter = String.fromCharCode(65 + i);
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "8px 12px",
                  borderRadius: 12,
                  background: isCorrect ? "var(--success-soft)" : "#ffffff",
                  border: isCorrect
                    ? "1.5px solid var(--success)"
                    : "1px solid var(--border)",
                }}
              >
                <input
                  type="radio"
                  name={`correct-${question.id}`}
                  checked={isCorrect}
                  onChange={() => {
                    const updated = { ...local, correctAnswer: [i] };
                    setLocal(updated);
                    onChange(updated);
                  }}
                  aria-label={`Opsi ${letter} sebagai kunci benar`}
                  style={{
                    width: 18,
                    height: 18,
                    accentColor: "var(--success)",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 14,
                    color: isCorrect ? "var(--success-ink)" : "var(--text-muted)",
                    width: 20,
                  }}
                >
                  {letter}.
                </span>
                <input
                  type="text"
                  placeholder={`Tulis jawaban opsi ${letter}...`}
                  value={opt}
                  maxLength={200}
                  aria-label={`Teks opsi ${letter}`}
                  onChange={(e) => {
                    const newOpts = [...(local.options ?? [])];
                    newOpts[i] = e.target.value;
                    setLocal({ ...local, options: newOpts });
                  }}
                  onBlur={() => onChange(local)}
                  style={{
                    flex: 1,
                    border: "none",
                    background: "transparent",
                    fontSize: 14,
                    fontWeight: isCorrect ? 700 : 400,
                    color: "var(--text)",
                    minHeight: 34,
                  }}
                />
                {isCorrect && (
                  <span
                    style={{
                      padding: "3px 10px",
                      borderRadius: 999,
                      background: "var(--success)",
                      color: "#ffffff",
                      fontSize: 11,
                      fontWeight: 700,
                      whiteSpace: "nowrap",
                    }}
                  >
                    Kunci Benar
                  </span>
                )}
                {local.options && local.options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextCorrect = (local.correctAnswer ?? [])
                        .filter((x) => x !== i)
                        .map((x) => (x > i ? x - 1 : x));
                      const updated = {
                        ...local,
                        options: local.options!.filter((_, idx) => idx !== i),
                        correctAnswer: nextCorrect.length > 0 ? nextCorrect : [0],
                      };
                      setLocal(updated);
                      onChange(updated);
                    }}
                    title="Hapus opsi"
                    aria-label={`Hapus opsi ${letter}`}
                    style={{ color: "var(--text-muted)", padding: 4 }}
                  >
                    <IconX size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text)" }}>
              Kata Kunci Penilaian Otomatis (Membantu Saran Nilai)
            </span>
            {local.keywords && local.keywords.length < 10 && (
              <button
                type="button"
                onClick={() => {
                  const updated = {
                    ...local,
                    keywords: [...(local.keywords ?? []), ""],
                    keywordWeights: [...(local.keywordWeights ?? []), 1],
                  };
                  setLocal(updated);
                  onChange(updated);
                }}
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--primary)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <IconPlus size={13} /> Tambah Kata Kunci
              </button>
            )}
          </div>

          {local.keywords?.map((kw, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="text"
                className="form-control"
                placeholder={`Kata kunci ${i + 1}, misal: KPK`}
                value={kw}
                maxLength={50}
                onChange={(e) => {
                  const kws = [...(local.keywords ?? [])];
                  kws[i] = e.target.value;
                  setLocal({ ...local, keywords: kws });
                }}
                onBlur={() => onChange(local)}
                style={{ flex: 1, minHeight: 40, padding: "8px 12px", fontSize: 14 }}
              />
              <select
                value={local.keywordWeights?.[i] ?? 1}
                aria-label={`Bobot kata kunci ${i + 1}`}
                onChange={(e) => {
                  const weights = [...(local.keywordWeights ?? [])];
                  weights[i] = parseInt(e.target.value, 10);
                  const updated = { ...local, keywordWeights: weights };
                  setLocal(updated);
                  onChange(updated);
                }}
                className="form-control"
                style={{ width: 96, minHeight: 40, padding: "6px 8px", fontSize: 13 }}
              >
                {[1, 2, 3, 4, 5].map((w) => (
                  <option key={w} value={w}>
                    Bobot {w}
                  </option>
                ))}
              </select>
              {local.keywords && local.keywords.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const updated = {
                      ...local,
                      keywords: local.keywords!.filter((_, idx) => idx !== i),
                      keywordWeights: (local.keywordWeights ?? []).filter(
                        (_, idx) => idx !== i,
                      ),
                    };
                    setLocal(updated);
                    onChange(updated);
                  }}
                  aria-label="Hapus kata kunci"
                  style={{ color: "var(--text-muted)", padding: 6 }}
                >
                  <IconX size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pembahasan Soal (UX v6) */}
      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            marginBottom: 6,
            flexWrap: "wrap",
          }}
        >
          <label
            htmlFor={`expl-${question.id}`}
            style={{ fontSize: 12, fontWeight: 700, color: "var(--info-ink)" }}
          >
            Pembahasan Soal untuk Anak (Opsional)
          </label>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            Ditampilkan setelah anak selesai mengerjakan
          </span>
        </div>
        <textarea
          id={`expl-${question.id}`}
          className="form-control"
          rows={2}
          maxLength={1000}
          placeholder="Misalnya: Samakan penyebutnya terlebih dahulu: 1/2 = 2/4, lalu jumlahkan 2/4 + 1/4 = 3/4."
          value={local.explanation ?? ""}
          onChange={(e) =>
            setLocal({ ...local, explanation: e.target.value || null })
          }
          onBlur={() => onChange(local)}
          style={{
            background: "#f0f9fa",
            borderColor: "var(--info-border)",
            fontSize: 14,
          }}
        />
      </div>
    </div>
  );
}
