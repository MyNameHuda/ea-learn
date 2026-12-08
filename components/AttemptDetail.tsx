"use client";

import { useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/Toast";
import { matchKeyword } from "@/lib/keyword-match";
import {
  IconArrowLeft,
  IconCheck,
  IconExternalLink,
  IconShare,
  IconX,
} from "@/components/Icon";

export type AttemptAnswer = {
  id: string | null;
  question_id: string;
  question_index: number;
  prompt: string;
  type: "multiple_choice" | "essay";
  response: string | null;
  options?: string[];
  correct_answer?: number[];
  image_url?: string | null;
  keywords?: string[];
  keyword_weights?: number[];
  auto_score: number | null;
  final_score: number | null;
  parent_comment: string | null;
  points: number;
};

type QuizInfo = {
  id: string;
  title: string;
  share_uuid: string;
  pass_threshold?: number;
};

type AttemptInfo = {
  id: string;
  child_name: string;
  total_score: number;
  max_score: number;
  submitted_at: string | null;
};

export function AttemptDetail({
  quiz,
  attempt,
  answers,
}: {
  quiz: QuizInfo;
  attempt: AttemptInfo;
  answers: AttemptAnswer[];
}) {
  const { showToast } = useToast();
  const passThreshold = quiz.pass_threshold ?? 70;

  const [essayScores, setEssayScores] = useState<Record<string, number>>(
    () =>
      Object.fromEntries(
        answers
          .filter((a): a is AttemptAnswer & { id: string } => a.id !== null)
          .map((a) => [a.id, a.final_score ?? a.auto_score ?? 0]),
      ),
  );
  const [comments, setComments] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      answers
        .filter((a): a is AttemptAnswer & { id: string } => a.id !== null)
        .map((a) => [a.id, a.parent_comment ?? ""]),
    ),
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [copiedResult, setCopiedResult] = useState(false);
  const [totalScore, setTotalScore] = useState(attempt.total_score);
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(
    () =>
      new Set(
        answers
          .filter(
            (a): a is AttemptAnswer & { id: string } =>
              a.id !== null &&
              a.final_score !== null &&
              a.final_score !== undefined,
          )
          .map((a) => a.id),
      ),
  );

  async function saveReview(answerId: string) {
    setSavingId(answerId);
    try {
      const res = await fetch(`/api/attempt/${attempt.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answerId,
          finalScore: essayScores[answerId] ?? 0,
          parentComment: comments[answerId]?.trim()
            ? comments[answerId].trim()
            : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(
          `Nilai essay disimpan. Total skor: ${data.totalScore}/${data.maxScore}`,
          "success",
        );
        if (typeof data.totalScore === "number") {
          setTotalScore(data.totalScore);
        }
        setReviewedIds((prev) => new Set(prev).add(answerId));
      } else {
        showToast(data.error || "Gagal menyimpan review", "error");
      }
    } catch {
      showToast("Koneksi terputus saat menyimpan review", "error");
    } finally {
      setSavingId(null);
    }
  }

  async function shareResultToChild() {
    const resultUrl = `${window.location.origin}/play/${quiz.share_uuid}/done?attempt=${attempt.id}`;
    const nav = navigator as Navigator & {
      share?: (data: { title: string; text: string; url: string }) => Promise<void>;
    };
    if (nav.share) {
      try {
        await nav.share({
          title: `Hasil kuis: ${quiz.title}`,
          text: `Hai ${attempt.child_name}, ini hasil & catatan kuis "${quiz.title}" kamu:`,
          url: resultUrl,
        });
        return;
      } catch {
        // fall through
      }
    }
    try {
      await navigator.clipboard.writeText(resultUrl);
      setCopiedResult(true);
      showToast("Link hasil tersalin. Kirim ke anak agar bisa baca nilai & catatanmu.", "success");
      setTimeout(() => setCopiedResult(false), 2500);
    } catch {
      showToast("Gagal menyalin otomatis. Buka tautan hasil di bawah.", "info");
    }
  }

  const mcAnswers = answers.filter((a) => a.type === "multiple_choice");
  const essayAnswers = answers.filter((a) => a.type === "essay");
  const hasSplit = mcAnswers.length > 0 && essayAnswers.length > 0;

  const unreviewedEssays = essayAnswers.filter(
    (a) => a.id !== null && !reviewedIds.has(a.id),
  ).length;
  const pct =
    attempt.max_score > 0
      ? Math.round((totalScore / attempt.max_score) * 100)
      : 0;
  const passed = pct >= passThreshold;

  const isCorrectMC = (a: AttemptAnswer): boolean | null => {
    if (a.type !== "multiple_choice" || !a.correct_answer || a.response === null) {
      return null;
    }
    try {
      const got = JSON.parse(a.response || "[]") as number[];
      const want = a.correct_answer;
      return (
        got.length === want.length &&
        [...got]
          .sort((x, y) => x - y)
          .every((v, i) => v === [...want].sort((x, y) => x - y)[i])
      );
    } catch {
      return null;
    }
  };

  const renderMcCard = (a: AttemptAnswer) => {
    const mcCorrect = isCorrectMC(a);
    const isSkipped = a.id === null || !a.response || a.response === "[]";
    const got = (() => {
      try {
        return JSON.parse(a.response || "[]") as number[];
      } catch {
        return [];
      }
    })();

    const border = isSkipped
      ? "1px solid var(--border)"
      : mcCorrect
      ? "1.5px solid var(--success-border)"
      : "1.5px solid var(--danger-border)";

    return (
      <div
        key={a.question_id}
        className="card"
        style={{
          padding: 20,
          borderRadius: 16,
          border,
          boxShadow: "none",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
          <strong style={{ fontSize: 14, color: "var(--text)", lineHeight: 1.4 }}>
            Soal #{a.question_index} · {a.prompt}
          </strong>
          {isSkipped ? (
            <span className="t-tag" style={{ borderRadius: 999, flexShrink: 0 }}>
              Tidak Dijawab · 0/{a.points}p
            </span>
          ) : mcCorrect ? (
            <span className="t-tag success" style={{ borderRadius: 999, flexShrink: 0 }}>
              <IconCheck size={12} /> Benar · {a.points}/{a.points}p
            </span>
          ) : (
            <span className="t-tag danger" style={{ borderRadius: 999, flexShrink: 0 }}>
              <IconX size={12} /> Salah · 0/{a.points}p
            </span>
          )}
        </div>

        {a.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={a.image_url}
            alt="Gambar soal"
            style={{
              width: "100%",
              maxHeight: 200,
              objectFit: "contain",
              borderRadius: 12,
              border: "1px solid var(--border-soft)",
              background: "#fff",
            }}
          />
        )}

        {a.options && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {a.options.map((opt, i) => {
              const isGot = got.includes(i);
              const isKey = a.correct_answer?.includes(i);
              const letter = String.fromCharCode(65 + i);
              const bg = isKey
                ? "var(--success-soft)"
                : isGot
                ? "var(--danger-soft)"
                : "var(--bg)";
              const fg = isKey
                ? "var(--success-ink)"
                : isGot
                ? "var(--danger-ink)"
                : "var(--text-soft)";
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "8px 12px",
                    borderRadius: 10,
                    background: bg,
                    color: fg,
                    fontSize: 13,
                    fontWeight: isKey || isGot ? 600 : 400,
                  }}
                >
                  <span style={{ fontWeight: 700 }}>{letter}.</span>
                  <span style={{ flex: 1 }}>{opt}</span>
                  {isKey && <IconCheck size={14} />}
                  {isGot && !isKey && <IconX size={14} />}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderEssayCard = (a: AttemptAnswer) => {
    const answerId = a.id;
    const score = answerId ? (essayScores[answerId] ?? 0) : 0;
    const comment = answerId ? (comments[answerId] ?? "") : "";
    const isSavingThis = answerId !== null && savingId === answerId;
    const isReviewed = answerId !== null && reviewedIds.has(answerId);

    const presets = Array.from(
      new Set([
        Math.round(a.points * 0.5),
        Math.round(a.points * 0.75),
        Math.round(a.points * 0.9),
        a.points,
      ]),
    );

    const kwMatches = (a.keywords ?? [])
      .filter((kw) => kw.trim().length > 0)
      .map((kw) => ({
        kw,
        matched: a.response ? matchKeyword(a.response, kw) : false,
      }));
    const matchedCount = kwMatches.filter((k) => k.matched).length;

    const currentSavedContribution = a.final_score ?? a.auto_score ?? 0;
    const previewTotal = Math.max(
      0,
      Math.min(attempt.max_score, totalScore - currentSavedContribution + score),
    );
    const previewPct =
      attempt.max_score > 0
        ? Math.round((previewTotal / attempt.max_score) * 100)
        : 0;

    return (
      <div
        key={a.question_id}
        className="card"
        style={{
          padding: 24,
          borderRadius: 20,
          border: isReviewed
            ? "1.5px solid var(--success-border)"
            : "1.5px solid var(--accent-border)",
          boxShadow: "none",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700, margin: 0 }}>
            Penilaian Essay · Soal #{a.question_index}
          </h3>
          <span
            className={`t-tag ${isReviewed ? "success" : "accent"}`}
            style={{ borderRadius: 999, padding: "4px 12px" }}
          >
            {isReviewed ? `Dinilai · ${score}/${a.points}p` : `Maksimal ${a.points} Poin`}
          </span>
        </div>

        <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-soft)", lineHeight: 1.5 }}>
          Pertanyaan: {a.prompt}
        </div>

        {a.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={a.image_url}
            alt="Gambar soal"
            style={{
              width: "100%",
              maxHeight: 220,
              objectFit: "contain",
              borderRadius: 12,
              border: "1px solid var(--border-soft)",
              background: "#fff",
            }}
          />
        )}

        {/* Child Answer Box */}
        <div
          style={{
            padding: 16,
            borderRadius: 14,
            background: answerId ? "var(--bg)" : "var(--danger-soft)",
            border: "1px solid var(--border)",
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>
            JAWABAN {attempt.child_name.toUpperCase()}
          </div>
          <div style={{ fontSize: 15, color: "var(--text)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
            {a.response?.trim() || "(Tidak dijawab oleh anak)"}
          </div>
        </div>

        {answerId !== null && (
          <>
            {/* Smart Keyword Match Chips */}
            {kwMatches.length > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--success-ink)" }}>
                  Kata Kunci ({matchedCount}/{kwMatches.length} cocok):
                </span>
                {kwMatches.map((item, idx) => (
                  <span
                    key={idx}
                    className={`t-tag ${item.matched ? "success" : ""}`}
                    style={{ borderRadius: 999, padding: "3px 10px" }}
                  >
                    {item.matched ? "✓ " : ""}
                    {item.kw}
                  </span>
                ))}
              </div>
            )}

            {/* Score Slider + Quick Presets */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label htmlFor={`score-${answerId}`} style={{ fontSize: 14, fontWeight: 700 }}>
                  Beri Nilai Essay
                </label>
                <span
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 20,
                    fontWeight: 700,
                    color: "var(--primary)",
                  }}
                >
                  {score} / {a.points} Poin
                </span>
              </div>

              <input
                id={`score-${answerId}`}
                type="range"
                min={0}
                max={a.points}
                value={score}
                onChange={(e) =>
                  setEssayScores({
                    ...essayScores,
                    [answerId]: parseInt(e.target.value, 10),
                  })
                }
                style={{ width: "100%", accentColor: "var(--primary)", cursor: "pointer" }}
              />

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {presets.map((p) => {
                  const active = score === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() =>
                        setEssayScores({ ...essayScores, [answerId]: p })
                      }
                      style={{
                        padding: "6px 12px",
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: 700,
                        background: active ? "var(--primary)" : "var(--bg-soft)",
                        color: active ? "#ffffff" : "var(--text-soft)",
                      }}
                    >
                      {p} Poin{p === a.points ? " (Sempurna)" : ""}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Parent Encouragement Note */}
            <div>
              <label
                htmlFor={`comment-${answerId}`}
                style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 6 }}
              >
                Catatan &amp; Semangat untuk {attempt.child_name} (Tampil di halaman hasil anak)
              </label>
              <textarea
                id={`comment-${answerId}`}
                className="form-control"
                rows={3}
                maxLength={500}
                placeholder={`Misalnya: Hebat ${attempt.child_name}! Langkahnya sudah rapi dan mudah dipahami.`}
                value={comment}
                onChange={(e) =>
                  setComments({ ...comments, [answerId]: e.target.value })
                }
              />
            </div>

            {/* Preview + Save Button */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                paddingTop: 4,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--success-ink)" }}>
                Pratinjau skor akhir: {previewTotal}/{attempt.max_score} ({previewPct}% ·{" "}
                {previewPct >= passThreshold ? "Lulus KKM" : "Perlu Latihan"})
              </span>
              <button
                type="button"
                disabled={isSavingThis}
                onClick={() => saveReview(answerId)}
                className="btn btn-sm"
                style={{
                  width: "auto",
                  minHeight: 42,
                  padding: "8px 20px",
                  background: "var(--success)",
                  color: "#ffffff",
                  fontSize: 14,
                  fontWeight: 700,
                }}
              >
                {isSavingThis ? "Menyimpan..." : "Simpan Nilai Essay"}
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <header className="editor-toolbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link
            href={`/quiz/${quiz.id}/results`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 14,
              fontWeight: 600,
              color: "var(--primary)",
            }}
          >
            <IconArrowLeft size={16} />
            Analisis Kuis
          </Link>
          <span style={{ width: 1, height: 20, background: "var(--border)" }} aria-hidden="true" />
          <strong style={{ fontFamily: "var(--font-display)", fontSize: 15 }}>
            Review Jawaban · {attempt.child_name}
          </strong>
        </div>

        <button
          type="button"
          onClick={shareResultToChild}
          className="btn btn-primary btn-sm"
          style={{ width: "auto", minWidth: 0, padding: "8px 16px", fontSize: 13 }}
        >
          {copiedResult ? <IconCheck size={14} /> : <IconShare size={14} />}
          {copiedResult ? "Link Tersalin" : "Bagikan Hasil ke Anak"}
        </button>
      </header>

      <main
        className="animate-fade-in"
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 1220,
          margin: "0 auto",
          padding: "24px 16px 48px",
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        {/* Summary Strip */}
        <section
          className="card"
          style={{
            padding: "20px 24px",
            borderRadius: 20,
            border: "1px solid var(--border-soft)",
            boxShadow: "none",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 999,
                background: "var(--primary-soft)",
                color: "var(--primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "var(--font-display)",
                fontSize: 20,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {attempt.child_name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, margin: "0 0 2px" }}>
                {attempt.child_name} · {quiz.title}
              </h1>
              <div style={{ fontSize: 13, color: "var(--text-soft)" }}>
                {attempt.submitted_at
                  ? `Dikerjakan ${new Date(attempt.submitted_at).toLocaleString("id-ID")}`
                  : "Sedang dikerjakan"}
                {" · "}
                <Link
                  href={`/play/${quiz.share_uuid}/done?attempt=${attempt.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "var(--primary)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  Lihat layar hasil anak
                  <IconExternalLink size={12} />
                </Link>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)" }}>
                {unreviewedEssays > 0 ? "SKOR SEMENTARA" : "SKOR AKHIR"}
              </div>
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 26,
                  fontWeight: 700,
                  color: "var(--brand-navy)",
                  lineHeight: 1.15,
                }}
              >
                {totalScore} / {attempt.max_score}
              </div>
            </div>

            {unreviewedEssays > 0 ? (
              <span
                style={{
                  padding: "6px 12px",
                  borderRadius: 999,
                  background: "var(--accent)",
                  color: "var(--accent-on-solid)",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {unreviewedEssays} Essay Perlu Review
              </span>
            ) : (
              <span
                className={`t-tag ${passed ? "success" : "danger"}`}
                style={{ borderRadius: 999, padding: "6px 12px" }}
              >
                {pct}% · {passed ? "Lulus KKM" : "Perlu Latihan"}
              </span>
            )}
          </div>
        </section>

        {/* Main Breakdown — 2-Column Split when PG + Essay both exist */}
        {hasSplit ? (
          <div className="review-grid-2">
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <h2 className="h-section" style={{ margin: 0 }}>
                Pilihan Ganda ({mcAnswers.length} · Auto-Dinilai)
              </h2>
              {mcAnswers.map(renderMcCard)}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <h2 className="h-section" style={{ margin: 0 }}>
                Penilaian Essay ({essayAnswers.length})
              </h2>
              {essayAnswers.map(renderEssayCard)}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <h2 className="h-section" style={{ margin: 0 }}>
              Rincian Jawaban ({answers.length} Soal)
            </h2>
            {answers.map((a) =>
              a.type === "multiple_choice" ? renderMcCard(a) : renderEssayCard(a),
            )}
          </div>
        )}
      </main>
    </div>
  );
}
