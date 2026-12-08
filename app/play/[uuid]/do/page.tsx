"use client";

import { Suspense, useState, useTransition, useEffect, useCallback } from "react";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/Toast";
import { LogoMark } from "@/components/LogoMark";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconSend,
} from "@/components/Icon";

type QuestionData = {
  questionId: string;
  type: "multiple_choice" | "essay";
  prompt: string;
  options?: string[];
  points: number;
  imageUrl?: string | null;
  multiAnswer?: boolean;
};

type QuestionStatus = {
  num: number;
  questionId: string;
  type: "multiple_choice" | "essay";
  answered: boolean;
};

type AttemptData = {
  attemptId: string;
  quizTitle: string;
  subject?: string | null;
  ageRange?: string;
  childName: string;
  childAvatar?: string;
  startedAt: string;
  total: number;
  passThreshold: number;
  estimatedMinutes?: number | null;
};

const AVATAR_COLORS: Record<string, { bg: string; fg: string }> = {
  blue: { bg: "#2558B0", fg: "#FFFFFF" },
  amber: { bg: "#F5B731", fg: "#4A2500" },
  green: { bg: "#18794E", fg: "#FFFFFF" },
  teal: { bg: "#1A7588", fg: "#FFFFFF" },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function formatElapsed(startedAt: string, nowMs: number): string {
  const start = new Date(startedAt).getTime();
  if (!Number.isFinite(start)) return "00:00";
  const diffSec = Math.max(0, Math.floor((nowMs - start) / 1000));
  const m = Math.floor(diffSec / 60);
  const s = diffSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function draftStorageKey(attemptId: string, questionId: string): string {
  return `ealearn_draft_${attemptId}_${questionId}`;
}

function clearAttemptDrafts(attemptId: string) {
  try {
    const prefix = `ealearn_draft_${attemptId}_`;
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(prefix)) keysToRemove.push(k);
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    /* ignore storage errors in restricted browsing */
  }
}

function LoadingSky() {
  return (
    <main
      className="play-sky-page"
      style={{
        alignItems: "center",
        justifyContent: "center",
        gap: 14,
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 16,
          background: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 10px 24px rgba(0, 0, 0, 0.2)",
        }}
      >
        <LogoMark size={34} />
      </div>
      <div style={{ fontSize: 14, color: "rgba(255,255,255,0.8)", fontWeight: 600 }}>
        Menyiapkan soal...
      </div>
    </main>
  );
}

function PlayDoInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams<{ uuid: string }>();
  const uuid = params?.uuid ?? "";
  const { showToast } = useToast();
  const attemptId = searchParams.get("attempt") ?? "";
  const rawQ = parseInt(searchParams.get("q") ?? "1", 10);
  const qNum = Number.isInteger(rawQ) && rawQ >= 1 ? rawQ : 1;

  const [data, setData] = useState<AttemptData | null>(null);
  const [question, setQuestion] = useState<QuestionData | null>(null);
  const [statuses, setStatuses] = useState<QuestionStatus[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [essay, setEssay] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [submitting, startSubmit] = useTransition();
  const [saving, startSave] = useTransition();

  // Live elapsed timer tick
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Fetch current question + statuses
  useEffect(() => {
    if (!attemptId) return;
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(
          `/api/play/fetch?attempt=${encodeURIComponent(attemptId)}&q=${qNum}`,
        );
        if (cancelled) return;
        if (!res.ok) {
          showToast("Gagal memuat soal", "error");
          return;
        }
        const json = await res.json();
        if (cancelled) return;
        if (json.done) {
          startSubmit(async () => {
            try {
              const r = await fetch("/api/play/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ attemptId }),
              });
              if (r.ok) {
                clearAttemptDrafts(attemptId);
                router.push(`/play/${uuid}/done?attempt=${attemptId}`);
              } else {
                const errData = await r.json().catch(() => ({}));
                showToast(
                  errData.error || "Gagal menyelesaikan kuis. Coba lagi.",
                  "error",
                );
              }
            } catch {
              showToast(
                "Koneksi terputus saat mengirim jawaban. Coba lagi.",
                "error",
              );
            }
          });
          return;
        }

        const loadedQ: QuestionData = json.question;
        setData(json.attempt);
        setQuestion(loadedQ);
        setStatuses(Array.isArray(json.questionStatuses) ? json.questionStatuses : []);
        setSelected(new Set());
        setEssay("");

        if (json.previousAnswer) {
          if (loadedQ.type === "multiple_choice") {
            try {
              const idx = JSON.parse(json.previousAnswer) as number[];
              setSelected(new Set(idx));
            } catch {
              /* ignore */
            }
          } else {
            setEssay(json.previousAnswer);
          }
        } else if (loadedQ.type === "essay") {
          try {
            const localDraft = window.localStorage.getItem(
              draftStorageKey(attemptId, loadedQ.questionId),
            );
            if (localDraft) {
              setEssay(localDraft);
            }
          } catch {
            /* ignore */
          }
        }
      } catch {
        if (!cancelled) {
          showToast("Koneksi terputus saat memuat soal", "error");
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId, qNum]);

  // Persist essay draft offline in localStorage
  useEffect(() => {
    if (!attemptId || !question || question.type !== "essay") return;
    try {
      const key = draftStorageKey(attemptId, question.questionId);
      if (essay.trim().length > 0) {
        window.localStorage.setItem(key, essay);
      } else {
        window.localStorage.removeItem(key);
      }
    } catch {
      /* ignore */
    }
  }, [attemptId, question, essay]);

  const draftSavedLocal =
    question?.type === "essay" && essay.trim().length > 0;

  const currentHasAnswer = question
    ? question.type === "multiple_choice"
      ? selected.size > 0
      : essay.trim().length > 0
    : false;

  const saveCurrentIfFilled = useCallback(async (): Promise<boolean> => {
    if (!question || !currentHasAnswer) return true;
    try {
      const saveRes = await fetch("/api/play/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          questionId: question.questionId,
          type: question.type,
          ...(question.type === "multiple_choice"
            ? { selectedIndices: Array.from(selected).sort((a, b) => a - b) }
            : { text: essay }),
        }),
      });
      if (!saveRes.ok) {
        const errData = await saveRes.json().catch(() => ({}));
        showToast(errData.error || "Gagal menyimpan jawaban", "error");
        return false;
      }
      setStatuses((prev) =>
        prev.map((st) =>
          st.questionId === question.questionId ? { ...st, answered: true } : st,
        ),
      );
      return true;
    } catch {
      showToast("Koneksi terputus saat menyimpan jawaban. Coba lagi.", "error");
      return false;
    }
  }, [attemptId, currentHasAnswer, essay, question, selected, showToast]);

  function navigateToQuestion(targetNum: number) {
    if (!data || targetNum < 1 || targetNum > data.total) return;
    if (targetNum === qNum) {
      setConfirmOpen(false);
      return;
    }
    startSave(async () => {
      const ok = await saveCurrentIfFilled();
      if (!ok) return;
      setConfirmOpen(false);
      router.push(`/play/${uuid}/do?attempt=${attemptId}&q=${targetNum}`);
    });
  }

  function handleOpenSubmitConfirm() {
    startSave(async () => {
      const ok = await saveCurrentIfFilled();
      if (!ok) return;
      setConfirmOpen(true);
    });
  }

  function handleFinalSubmit() {
    startSubmit(async () => {
      try {
        const r = await fetch("/api/play/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ attemptId }),
        });
        if (r.ok) {
          clearAttemptDrafts(attemptId);
          router.push(`/play/${uuid}/done?attempt=${attemptId}`);
        } else {
          const errData = await r.json().catch(() => ({}));
          showToast(errData.error || "Gagal mengirim kuis. Coba lagi.", "error");
        }
      } catch {
        showToast("Koneksi terputus saat mengirim kuis. Coba lagi.", "error");
      }
    });
  }

  if (!attemptId) {
    return (
      <main
        className="play-sky-page"
        style={{
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          textAlign: "center",
        }}
      >
        <div
          style={{
            background: "#ffffff",
            color: "var(--text)",
            borderRadius: 20,
            padding: 28,
            maxWidth: 380,
          }}
        >
          <p style={{ fontWeight: 700, marginBottom: 14 }}>
            Sesi kuis tidak ditemukan. Silakan mulai ulang dari halaman kuis.
          </p>
          <Link
            href={`/play/${uuid}`}
            className="btn btn-primary"
            style={{ width: "100%" }}
          >
            Kembali ke Halaman Kuis
          </Link>
        </div>
      </main>
    );
  }

  if (!question || !data) {
    return <LoadingSky />;
  }

  const totalQuestions = data.total;
  const effectiveStatuses: QuestionStatus[] =
    statuses.length > 0
      ? statuses.map((s) =>
          s.questionId === question.questionId && currentHasAnswer
            ? { ...s, answered: true }
            : s,
        )
      : Array.from({ length: totalQuestions }, (_, i) => ({
          num: i + 1,
          questionId: i + 1 === qNum ? question.questionId : `q-${i + 1}`,
          type: i + 1 === qNum ? question.type : "multiple_choice",
          answered: i + 1 === qNum ? currentHasAnswer : false,
        }));

  const answeredCount = effectiveStatuses.filter((s) => s.answered).length;
  const unansweredNums = effectiveStatuses
    .filter((s) => !s.answered)
    .map((s) => s.num);
  const progressPct = Math.round((answeredCount / Math.max(1, totalQuestions)) * 100);
  const elapsedLabel = formatElapsed(data.startedAt, nowMs);
  const avatarStyle =
    AVATAR_COLORS[data.childAvatar ?? "blue"] ?? AVATAR_COLORS.blue;

  return (
    <div className="play-tablet-layout">
      {/* ── TABLET / DESKTOP LEFT SIDEBAR (>=900px) ── */}
      <aside className="play-tablet-sidebar" aria-label="Navigasi soal">
        <div>
          {/* Brand + Quiz Title */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 18,
            }}
          >
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <LogoMark size={22} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 14,
                  fontWeight: 800,
                  color: "#ffffff",
                  lineHeight: 1.2,
                }}
              >
                EaLearn
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: "rgba(255,255,255,0.7)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {data.quizTitle}
              </div>
            </div>
          </div>

          {/* Child identity + timer card */}
          <div
            style={{
              background: "var(--sky-surface)",
              border: "1px solid var(--sky-border)",
              borderRadius: 16,
              padding: "12px 14px",
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 20,
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                background: avatarStyle.bg,
                color: avatarStyle.fg,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 13,
                flexShrink: 0,
              }}
            >
              {getInitials(data.childName)}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 14,
                  color: "#ffffff",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {data.childName}
              </div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 12,
                  color: "var(--accent)",
                  fontWeight: 700,
                }}
              >
                <IconClock size={12} />
                <span>{elapsedLabel}</span>
              </div>
            </div>
          </div>

          {/* Progress summary */}
          <div style={{ marginBottom: 14 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 11,
                fontWeight: 700,
                color: "rgba(255,255,255,0.78)",
                marginBottom: 6,
              }}
            >
              <span>NAVIGASI SOAL</span>
              <span>
                {answeredCount}/{totalQuestions} dijawab
              </span>
            </div>
            <div
              style={{
                height: 6,
                borderRadius: 999,
                background: "var(--sky-tile)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${progressPct}%`,
                  background: "var(--accent)",
                  borderRadius: 999,
                  transition: "width 0.3s ease",
                }}
              />
            </div>
          </div>

          {/* Clickable vertical question navigator */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {effectiveStatuses.map((st) => {
              const isCurrent = st.num === qNum;
              return (
                <button
                  key={st.num}
                  type="button"
                  disabled={saving || submitting}
                  onClick={() => navigateToQuestion(st.num)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 12px",
                    borderRadius: 12,
                    border: isCurrent
                      ? "1.5px solid var(--accent)"
                      : "1px solid transparent",
                    background: isCurrent
                      ? "var(--sky-tile)"
                      : "rgba(255,255,255,0.04)",
                    color: "#ffffff",
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "background-color 0.15s ease",
                  }}
                >
                  <span
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: "50%",
                      background: isCurrent
                        ? "var(--accent)"
                        : st.answered
                          ? "var(--success)"
                          : "var(--sky-tile)",
                      color: isCurrent
                        ? "var(--accent-on-solid)"
                        : "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {st.answered && !isCurrent ? <IconCheck size={13} /> : st.num}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: isCurrent ? 700 : 600 }}>
                      Soal #{st.num}
                    </div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.65)" }}>
                      {st.type === "essay" ? "Essay" : "Pilihan Ganda"} ·{" "}
                      {isCurrent
                        ? "Sedang dibuka"
                        : st.answered
                          ? "Dijawab"
                          : "Belum dijawab"}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom submit shortcut */}
        <div style={{ paddingTop: 18 }}>
          <button
            type="button"
            disabled={saving || submitting}
            onClick={handleOpenSubmitConfirm}
            style={{
              width: "100%",
              minHeight: 46,
              borderRadius: 14,
              border: "none",
              background: "var(--accent)",
              color: "var(--accent-on-solid)",
              fontWeight: 800,
              fontSize: 14,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              cursor: "pointer",
            }}
          >
            <IconSend size={15} />
            <span>Kirim Jawaban</span>
          </button>
        </div>
      </aside>

      {/* ── MOBILE NIGHT-SKY HUD (<900px) ── */}
      <header className="play-mobile-hud">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                background: avatarStyle.bg,
                color: avatarStyle.fg,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 11,
                flexShrink: 0,
              }}
            >
              {getInitials(data.childName)}
            </span>
            <div>
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 14,
                  fontWeight: 800,
                  color: "#ffffff",
                  lineHeight: 1.2,
                }}
              >
                Soal {qNum} dari {totalQuestions}
              </div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.72)" }}>
                {answeredCount}/{totalQuestions} terjawab
              </div>
            </div>
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "6px 10px",
              borderRadius: 999,
              background: "var(--sky-tile)",
              border: "1px solid var(--sky-border)",
              color: "var(--accent)",
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            <IconClock size={13} />
            <span>{elapsedLabel}</span>
          </div>
        </div>

        {/* Amber Progress Bar */}
        <div
          style={{
            height: 6,
            borderRadius: 999,
            background: "var(--sky-tile)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${Math.max(Math.round((qNum / totalQuestions) * 100), progressPct)}%`,
              background: "var(--accent)",
              borderRadius: 999,
              transition: "width 0.3s ease",
            }}
          />
        </div>

        {/* Clickable Question Number Pills */}
        <div
          style={{
            display: "flex",
            gap: 8,
            overflowX: "auto",
            paddingBottom: 2,
            scrollbarWidth: "none",
          }}
          role="navigation"
          aria-label="Pilih nomor soal"
        >
          {effectiveStatuses.map((st) => {
            const isCurrent = st.num === qNum;
            return (
              <button
                key={st.num}
                type="button"
                disabled={saving || submitting}
                onClick={() => navigateToQuestion(st.num)}
                style={{
                  flexShrink: 0,
                  minWidth: 42,
                  height: 36,
                  padding: "0 10px",
                  borderRadius: 999,
                  border: isCurrent
                    ? "2px solid var(--accent)"
                    : st.answered
                      ? "1.5px solid #2CA871"
                      : "1px solid var(--sky-border)",
                  background: isCurrent
                    ? "var(--accent)"
                    : st.answered
                      ? "rgba(24, 121, 78, 0.34)"
                      : "var(--sky-tile)",
                  color: isCurrent ? "var(--accent-on-solid)" : "#ffffff",
                  fontSize: 12,
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  cursor: "pointer",
                }}
              >
                <span>{st.num}</span>
                {st.type === "essay" && (
                  <span style={{ fontSize: 10, opacity: 0.85 }}>E</span>
                )}
                {st.answered && !isCurrent && <IconCheck size={11} />}
              </button>
            );
          })}
        </div>
      </header>

      {/* ── MAIN READING STAGE ── */}
      <main className="play-stage animate-fade-in">
        {/* High-Contrast White Reading Card */}
        <article className="play-reading-card">
          {/* Type & instruction strip */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
              marginBottom: 14,
            }}
          >
            <span
              className={`t-tag ${
                question.type === "multiple_choice" ? "primary" : "accent"
              }`}
              style={{ fontSize: 11, fontWeight: 800 }}
            >
              {question.type === "multiple_choice"
                ? "PILIHAN GANDA"
                : "SOAL ESSAY"}{" "}
              · {question.points} POIN
            </span>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: "var(--text-soft)",
              }}
            >
              {question.type === "multiple_choice"
                ? question.multiAnswer
                  ? "Pilih semua jawaban yang benar"
                  : "Pilih satu jawaban yang benar"
                : "Tulis jawabanmu dengan jelas"}
            </span>
          </div>

          {/* Question prompt */}
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 20,
              fontWeight: 700,
              lineHeight: 1.45,
              color: "var(--text)",
              marginBottom: question.imageUrl ? 16 : 22,
            }}
          >
            {question.prompt}
          </h1>

          {/* Optional figure */}
          {question.imageUrl && (
            <div
              style={{
                background: "var(--bg)",
                border: "1px solid var(--border-soft)",
                borderRadius: 16,
                padding: 12,
                marginBottom: 20,
                display: "flex",
                justifyContent: "center",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={question.imageUrl}
                alt="Gambar pendukung soal"
                style={{
                  maxWidth: "100%",
                  maxHeight: 280,
                  objectFit: "contain",
                  borderRadius: 10,
                  display: "block",
                }}
              />
            </div>
          )}

          {/* Answer Input Area */}
          {question.type === "multiple_choice" ? (
            <div className="play-options-grid">
              {question.options?.map((opt, i) => {
                const isSelected = selected.has(i);
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      if (question.multiAnswer) {
                        const nextSet = new Set(selected);
                        if (nextSet.has(i)) nextSet.delete(i);
                        else nextSet.add(i);
                        setSelected(nextSet);
                      } else {
                        setSelected(new Set([i]));
                      }
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      minHeight: 62,
                      padding: "14px 16px",
                      borderRadius: 16,
                      background: isSelected ? "var(--primary-soft)" : "#ffffff",
                      color: "var(--text)",
                      border: isSelected
                        ? "2px solid var(--primary)"
                        : "1.5px solid var(--border)",
                      cursor: "pointer",
                      textAlign: "left",
                      fontWeight: isSelected ? 700 : 500,
                      fontSize: 15,
                      lineHeight: 1.4,
                      transition:
                        "border-color 0.15s ease, background-color 0.15s ease",
                    }}
                  >
                    <span
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: "50%",
                        background: isSelected
                          ? "var(--primary)"
                          : "var(--bg-soft)",
                        color: isSelected ? "#ffffff" : "var(--brand-navy)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 800,
                        fontSize: 14,
                        flexShrink: 0,
                      }}
                    >
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span style={{ flex: 1 }}>
                      {opt || `Opsi ${i + 1}`}
                    </span>
                    {isSelected && (
                      <span
                        style={{
                          color: "var(--primary)",
                          display: "inline-flex",
                          flexShrink: 0,
                        }}
                        aria-hidden="true"
                      >
                        <IconCheck size={18} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div>
              <textarea
                className="form-control"
                rows={6}
                placeholder="Tulis jawabanmu di sini dengan lengkap..."
                value={essay}
                onChange={(e) => setEssay(e.target.value)}
                maxLength={1000}
                style={{
                  minHeight: 170,
                  fontSize: 15,
                  lineHeight: 1.65,
                  padding: "14px 16px",
                  borderRadius: 16,
                  background: "var(--bg)",
                  color: "var(--text)",
                }}
              />
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  marginTop: 8,
                  fontSize: 12,
                  color: "var(--text-muted)",
                  flexWrap: "wrap",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    color: draftSavedLocal
                      ? "var(--success-ink)"
                      : "var(--text-muted)",
                    fontWeight: draftSavedLocal ? 600 : 500,
                  }}
                >
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: "50%",
                      background: draftSavedLocal
                        ? "var(--success)"
                        : "var(--border)",
                    }}
                  />
                  {draftSavedLocal
                    ? "Tersimpan otomatis (aman offline)"
                    : "Jawaban otomatis tersimpan di perangkat"}
                </span>
                <span aria-live="polite" style={{ fontWeight: 600 }}>
                  {essay.length} / 1000 karakter
                </span>
              </div>
            </div>
          )}
        </article>

        {/* Bottom Prev / Next / Submit Controls */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <button
            type="button"
            disabled={qNum <= 1 || saving || submitting}
            onClick={() => navigateToQuestion(qNum - 1)}
            style={{
              minHeight: 52,
              padding: "0 18px",
              borderRadius: 14,
              border: "1px solid var(--sky-border)",
              background: "var(--sky-tile)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 14,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              cursor: qNum <= 1 ? "not-allowed" : "pointer",
              opacity: qNum <= 1 ? 0.42 : 1,
            }}
          >
            <IconArrowLeft size={16} />
            <span>Sebelumnya</span>
          </button>

          {qNum < totalQuestions ? (
            <button
              type="button"
              disabled={saving || submitting}
              onClick={() => navigateToQuestion(qNum + 1)}
              style={{
                flex: 1,
                maxWidth: 260,
                minHeight: 52,
                padding: "0 20px",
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
                cursor: saving ? "wait" : "pointer",
                boxShadow: "0 8px 20px rgba(0, 0, 0, 0.22)",
              }}
            >
              {saving && <span className="btn-spinner" aria-hidden="true" />}
              <span>{saving ? "Menyimpan..." : "Lanjut"}</span>
              {!saving && <IconArrowRight size={18} />}
            </button>
          ) : (
            <button
              type="button"
              disabled={saving || submitting}
              onClick={handleOpenSubmitConfirm}
              style={{
                flex: 1,
                maxWidth: 260,
                minHeight: 52,
                padding: "0 20px",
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
                cursor: saving || submitting ? "wait" : "pointer",
                boxShadow: "0 8px 20px rgba(0, 0, 0, 0.22)",
              }}
            >
              {saving && <span className="btn-spinner" aria-hidden="true" />}
              <span>{saving ? "Menyimpan..." : "Kirim Jawaban"}</span>
              {!saving && <IconSend size={16} />}
            </button>
          )}
        </div>
      </main>

      {/* ── SUBMIT CONFIRMATION MODAL ── */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-confirm-title"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(16, 34, 66, 0.78)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 400,
          }}
        >
          <div
            className="animate-slide-up"
            style={{
              width: "100%",
              maxWidth: 430,
              background: "#ffffff",
              color: "var(--text)",
              borderRadius: 24,
              padding: "26px 22px 22px",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.35)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 10,
              }}
            >
              <span
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background:
                    unansweredNums.length > 0
                      ? "var(--warning-soft)"
                      : "var(--success-soft)",
                  color:
                    unansweredNums.length > 0
                      ? "var(--warning-ink)"
                      : "var(--success-ink)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {unansweredNums.length > 0 ? (
                  <IconAlertTriangle size={20} />
                ) : (
                  <IconCheck size={20} />
                )}
              </span>
              <div>
                <h2
                  id="submit-confirm-title"
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 18,
                    fontWeight: 800,
                    margin: 0,
                  }}
                >
                  Siap kirim jawabanmu?
                </h2>
                <div style={{ fontSize: 13, color: "var(--text-soft)" }}>
                  <strong>{answeredCount}</strong> dari{" "}
                  <strong>{totalQuestions}</strong> soal sudah terjawab
                </div>
              </div>
            </div>

            {unansweredNums.length > 0 ? (
              <div
                style={{
                  background: "var(--accent-soft)",
                  border: "1px solid #F2D492",
                  borderRadius: 14,
                  padding: "12px 14px",
                  marginTop: 14,
                  marginBottom: 18,
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "var(--accent-ink)",
                    marginBottom: 8,
                  }}
                >
                  Ada {unansweredNums.length} soal yang belum dijawab. Ketuk
                  nomor untuk melompat ke soal tersebut:
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {unansweredNums.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => navigateToQuestion(num)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 999,
                        border: "1px solid #E2B857",
                        background: "#ffffff",
                        color: "var(--accent-ink)",
                        fontWeight: 700,
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      Soal #{num}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p
                style={{
                  fontSize: 13,
                  color: "var(--text-soft)",
                  lineHeight: 1.55,
                  marginTop: 10,
                  marginBottom: 20,
                }}
              >
                Semua soal sudah terisi dengan baik. Setelah dikirim, hasilnya
                langsung muncul di layar dan dikirim ke orang tua.
              </p>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                className="btn btn-secondary"
                style={{ flex: 1, minHeight: 48, borderRadius: 14 }}
              >
                Cek Lagi
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleFinalSubmit}
                style={{
                  flex: 1.3,
                  minHeight: 48,
                  borderRadius: 14,
                  border: "none",
                  background: "var(--accent)",
                  color: "var(--accent-on-solid)",
                  fontWeight: 800,
                  fontSize: 14,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  cursor: submitting ? "wait" : "pointer",
                }}
              >
                {submitting && (
                  <span className="btn-spinner" aria-hidden="true" />
                )}
                <span>{submitting ? "Mengirim..." : "Kirim Jawaban"}</span>
                {!submitting && <IconArrowRight size={16} />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PlayDoPage() {
  return (
    <Suspense fallback={<LoadingSky />}>
      <PlayDoInner />
    </Suspense>
  );
}
