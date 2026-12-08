"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";
import type { QuizWithStatsRow, ParentSidebarSummary } from "@/lib/queries/data";
import {
  IconArrowRight,
  IconChart,
  IconClipboard,
  IconEdit,
  IconPlus,
  IconQrCode,
  IconSearch,
  IconTrash,
  IconX,
} from "@/components/Icon";
import { timeAgoID } from "@/lib/utils";

type FilterKey = "all" | "ready" | "draft" | `subj:${string}`;

function subjectBadgeTone(subject: string | null) {
  const s = (subject ?? "").toLowerCase();
  if (s.includes("matematika")) return { bg: "var(--primary-soft)", fg: "var(--primary)" };
  if (s.includes("ipa") || s.includes("sains")) return { bg: "var(--info-soft)", fg: "var(--info-ink)" };
  if (s.includes("indonesia") || s.includes("inggris")) return { bg: "var(--accent-soft)", fg: "var(--accent-ink)" };
  return { bg: "var(--bg-soft)", fg: "var(--text-soft)" };
}

export function DashboardClient({
  firstName,
  quizzes,
  summary,
}: {
  firstName: string;
  quizzes: QuizWithStatsRow[];
  summary: ParentSidebarSummary;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();

  const readyCount = quizzes.filter((q) => q.status === "ready").length;
  const draftCount = quizzes.filter((q) => q.status === "draft").length;
  const totalAttempts = quizzes.reduce((s, q) => s + q.attemptCount, 0);
  const totalGraded = quizzes.reduce((s, q) => s + q.gradedCount, 0);
  const totalPassed = quizzes.reduce((s, q) => s + q.passCount, 0);
  const overallPassRate = totalGraded > 0 ? Math.round((totalPassed / totalGraded) * 100) : null;

  const avgScores = quizzes.filter((q) => q.avgPct !== null);
  const overallAvg =
    avgScores.length > 0
      ? Math.round(
          avgScores.reduce((s, q) => s + (q.avgPct ?? 0), 0) / avgScores.length,
        )
      : null;

  const subjects = useMemo(() => {
    const set = new Set<string>();
    for (const q of quizzes) {
      if (q.subject?.trim()) set.add(q.subject.trim());
    }
    return Array.from(set).slice(0, 4);
  }, [quizzes]);

  const filtered = useMemo(() => {
    const qText = query.trim().toLowerCase();
    return quizzes.filter((q) => {
      if (filter === "ready" && q.status !== "ready") return false;
      if (filter === "draft" && q.status !== "draft") return false;
      if (filter.startsWith("subj:")) {
        const wanted = filter.slice(5);
        if ((q.subject?.trim() ?? "") !== wanted) return false;
      }
      if (qText) {
        const hay = `${q.title} ${q.subject ?? ""} ${q.ageRange}`.toLowerCase();
        if (!hay.includes(qText)) return false;
      }
      return true;
    });
  }, [quizzes, filter, query]);

  function handleDelete(quiz: QuizWithStatsRow) {
    startDelete(async () => {
      const res = await fetch(`/api/quiz/${quiz.id}/delete`, { method: "DELETE" });
      if (res.ok) {
        showToast(`"${quiz.title}" dihapus`, "info");
        setConfirmDeleteId(null);
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Gagal menghapus kuis", "error");
        setConfirmDeleteId(null);
      }
    });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Top Header + Live Search */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1
            className="h-title"
            style={{ fontSize: "clamp(22px, 3vw, 28px)", margin: "0 0 4px" }}
          >
            Halo, {firstName}
          </h1>
          <p className="t-muted" style={{ margin: 0, fontSize: 14 }}>
            {quizzes.length === 0
              ? "Yuk mulai buat kuis latihan pertamamu dalam 5 menit."
              : `${readyCount} kuis aktif · ${summary.pendingEssayCount} jawaban essay menunggu penilaian`}
          </p>
        </div>

        <div style={{ position: "relative", width: "100%", maxWidth: 340 }}>
          <span
            style={{
              position: "absolute",
              left: 14,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text-muted)",
              display: "flex",
              pointerEvents: "none",
            }}
            aria-hidden="true"
          >
            <IconSearch size={16} />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul kuis, mapel, atau jenjang..."
            aria-label="Cari kuis"
            className="form-control"
            style={{
              paddingLeft: 40,
              borderRadius: 999,
              minHeight: 42,
              fontSize: 14,
              background: "var(--card)",
            }}
          />
        </div>
      </div>

      {/* Pending Essay Review Priority Banner */}
      {summary.pendingEssayCount > 0 && summary.firstPending && (
        <div
          style={{
            background: "var(--accent-soft)",
            border: "1px solid var(--accent-border)",
            borderRadius: 16,
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span
              style={{
                background: "var(--accent)",
                color: "var(--accent-on-solid)",
                fontSize: 11,
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: 999,
                letterSpacing: "0.03em",
              }}
            >
              PERLU REVIEW
            </span>
            <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>
              {summary.pendingEssayCount} jawaban essay (terbaru: {summary.firstPending.childName} —{" "}
              {summary.firstPending.quizTitle}) menunggu penilaianmu.
            </span>
          </div>

          <Link
            href={`/quiz/${summary.firstPending.quizId}/results/${summary.firstPending.attemptId}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              borderRadius: 10,
              background: "#ffffff",
              border: "1px solid var(--accent-border)",
              color: "var(--accent-ink)",
              fontSize: 13,
              fontWeight: 700,
              whiteSpace: "nowrap",
            }}
          >
            Review Sekarang
            <IconArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="kpi-grid-4">
        <div
          className="card"
          style={{
            padding: 18,
            borderRadius: 16,
            border: "1px solid var(--border-soft)",
            boxShadow: "none",
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.04em" }}>
            TOTAL KUIS
          </div>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 28,
              fontWeight: 700,
              color: "var(--text)",
              lineHeight: 1.2,
              marginTop: 4,
            }}
          >
            {quizzes.length}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-soft)", marginTop: 4 }}>
            {readyCount} aktif · {draftCount} draft
          </div>
        </div>

        <div
          className="card"
          style={{
            padding: 18,
            borderRadius: 16,
            border: "1px solid var(--border-soft)",
            boxShadow: "none",
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.04em" }}>
            TOTAL PENGERJAAN
          </div>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 28,
              fontWeight: 700,
              color: "var(--primary)",
              lineHeight: 1.2,
              marginTop: 4,
            }}
          >
            {totalAttempts}
          </div>
          <div style={{ fontSize: 12, color: "var(--success-ink)", fontWeight: 600, marginTop: 4 }}>
            {totalGraded > 0 ? `${totalGraded} sudah dinilai` : "Siap dibagikan"}
          </div>
        </div>

        <div
          className="card"
          style={{
            padding: 18,
            borderRadius: 16,
            border: "1px solid var(--border-soft)",
            boxShadow: "none",
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.04em" }}>
            RATA-RATA SKOR
          </div>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 28,
              fontWeight: 700,
              color: "var(--success)",
              lineHeight: 1.2,
              marginTop: 4,
            }}
          >
            {overallAvg !== null ? `${overallAvg}%` : "—"}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-soft)", marginTop: 4 }}>
            {overallPassRate !== null ? `Tingkat lulus ${overallPassRate}%` : "Belum ada nilai"}
          </div>
        </div>

        <div
          className="card"
          style={{
            padding: 18,
            borderRadius: 16,
            border: "1px solid var(--border-soft)",
            boxShadow: "none",
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.04em" }}>
            MENUNGGU REVIEW
          </div>
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 28,
              fontWeight: 700,
              color: summary.pendingEssayCount > 0 ? "var(--warning)" : "var(--text)",
              lineHeight: 1.2,
              marginTop: 4,
            }}
          >
            {summary.pendingEssayCount}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-soft)", marginTop: 4 }}>
            Soal essay anak
          </div>
        </div>
      </div>

      {/* Filter Chips */}
      {quizzes.length > 0 && (
        <div
          id="daftar-kuis"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            overflowX: "auto",
            paddingBottom: 2,
          }}
          role="group"
          aria-label="Filter daftar kuis"
        >
          {(
            [
              { key: "all", label: `Semua (${quizzes.length})` },
              { key: "ready", label: `Published (${readyCount})` },
              { key: "draft", label: `Draft (${draftCount})` },
              ...subjects.map((s) => ({ key: `subj:${s}` as FilterKey, label: s })),
            ] as Array<{ key: FilterKey; label: string }>
          ).map((chip) => {
            const active = filter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setFilter(chip.key)}
                style={{
                  padding: "8px 14px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  background: active ? "var(--brand-navy)" : "var(--card)",
                  color: active ? "#ffffff" : "var(--text-soft)",
                  border: active ? "1px solid var(--brand-navy)" : "1px solid var(--border)",
                  transition: "background-color 0.15s ease, color 0.15s ease",
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Empty State: No quizzes at all */}
      {quizzes.length === 0 ? (
        <div
          className="empty-state"
          style={{
            background: "var(--card)",
            borderRadius: 20,
            border: "1px solid var(--border-soft)",
            padding: "48px 24px",
          }}
        >
          <div className="empty-state-icon">
            <IconClipboard size={32} />
          </div>
          <h2 className="h-title" style={{ marginBottom: 8 }}>
            Belum ada kuis
          </h2>
          <p className="t-muted" style={{ marginBottom: 20, maxWidth: 340 }}>
            Yuk buat kuis latihan pertamamu. Hanya butuh 5 menit, lalu langsung
            bagikan link atau QR Code ke anak.
          </p>
          <Link href="/quiz/new" className="btn btn-primary" style={{ maxWidth: 240 }}>
            <IconPlus size={16} />
            Buat Kuis Pertama
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="card"
          style={{
            textAlign: "center",
            padding: "36px 20px",
            borderRadius: 20,
            border: "1px solid var(--border-soft)",
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 6 }}>
            Tidak ada kuis yang cocok
          </div>
          <p className="t-muted" style={{ marginBottom: 16 }}>
            Coba kata kunci lain atau tampilkan semua kuis.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
            className="btn btn-outline btn-sm"
            style={{ width: "auto" }}
          >
            Tampilkan Semua Kuis
          </button>
        </div>
      ) : (
        <div className="quiz-grid-2">
          {filtered.map((q) => {
            const isDraft = q.status === "draft";
            const tone = subjectBadgeTone(q.subject);
            const isConfirming = confirmDeleteId === q.id;

            return (
              <div
                key={q.id}
                className="card"
                style={{
                  padding: 20,
                  borderRadius: 20,
                  border: isDraft
                    ? "1.5px dashed var(--border)"
                    : "1px solid var(--border-soft)",
                  boxShadow: "none",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                {/* Top row: Subject + Status */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      padding: "4px 12px",
                      borderRadius: 999,
                      background: tone.bg,
                      color: tone.fg,
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {q.subject || "Umum"} · {q.ageRange}
                  </span>

                  {q.pendingEssayCount > 0 ? (
                    <span className="t-tag warning" style={{ borderRadius: 999, padding: "4px 10px" }}>
                      {q.pendingEssayCount} Essay Perlu Review
                    </span>
                  ) : isDraft ? (
                    <span className="t-tag" style={{ borderRadius: 999, padding: "4px 10px" }}>
                      Draft
                    </span>
                  ) : (
                    <span className="t-tag success" style={{ borderRadius: 999, padding: "4px 10px" }}>
                      ● Published
                    </span>
                  )}
                </div>

                {/* Title + Meta */}
                <div>
                  <Link
                    href={`/quiz/${q.id}`}
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: 18,
                      fontWeight: 700,
                      color: "var(--text)",
                      display: "block",
                      lineHeight: 1.3,
                      marginBottom: 4,
                    }}
                  >
                    {q.title}
                  </Link>
                  <div style={{ fontSize: 13, color: "var(--text-soft)" }}>
                    {q.questionCount} soal
                    {!isDraft && (
                      <>
                        {" · "}
                        {q.attemptCount} attempt
                        {q.avgPct !== null && ` · Rata-rata ${q.avgPct}%`}
                      </>
                    )}
                    {isDraft && " · Belum dipublikasikan"}
                    {q.updatedAt && ` · ${timeAgoID(q.updatedAt)}`}
                  </div>
                </div>

                {/* Action Row */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                    marginTop: "auto",
                    paddingTop: 4,
                  }}
                >
                  {isDraft ? (
                    <>
                      <Link
                        href={`/quiz/${q.id}/edit`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "8px 14px",
                          borderRadius: 10,
                          background: "var(--brand-navy)",
                          color: "#ffffff",
                          fontSize: 13,
                          fontWeight: 700,
                        }}
                      >
                        Lanjutkan Edit
                        <IconArrowRight size={14} />
                      </Link>
                      <Link
                        href={`/quiz/${q.id}`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "8px 14px",
                          borderRadius: 10,
                          background: "var(--bg-soft)",
                          color: "var(--text-soft)",
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        Detail
                      </Link>
                    </>
                  ) : (
                    <>
                      {q.pendingEssayCount > 0 ? (
                        <Link
                          href={`/quiz/${q.id}/results`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "8px 14px",
                            borderRadius: 10,
                            background: "var(--accent)",
                            color: "var(--accent-on-solid)",
                            fontSize: 13,
                            fontWeight: 700,
                          }}
                        >
                          Review Essay ({q.pendingEssayCount})
                          <IconArrowRight size={14} />
                        </Link>
                      ) : (
                        <Link
                          href={`/quiz/${q.id}/share`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "8px 14px",
                            borderRadius: 10,
                            background: "var(--primary)",
                            color: "#ffffff",
                            fontSize: 13,
                            fontWeight: 700,
                          }}
                        >
                          <IconQrCode size={14} />
                          Bagikan &amp; QR
                        </Link>
                      )}
                      <Link
                        href={`/quiz/${q.id}/results`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "8px 14px",
                          borderRadius: 10,
                          background: "var(--bg-soft)",
                          color: "var(--primary-ink)",
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        <IconChart size={14} />
                        Hasil ({q.attemptCount})
                      </Link>
                      <Link
                        href={`/quiz/${q.id}/edit`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "8px 12px",
                          borderRadius: 10,
                          background: "var(--card)",
                          border: "1px solid var(--border)",
                          color: "var(--text-soft)",
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        <IconEdit size={13} />
                        Edit
                      </Link>
                    </>
                  )}

                  <div style={{ flex: 1 }} />

                  {isConfirming ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => handleDelete(q)}
                        style={{
                          padding: "7px 12px",
                          borderRadius: 8,
                          background: "var(--danger)",
                          color: "#ffffff",
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {deleting ? "..." : "Ya, Hapus"}
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmDeleteId(null)}
                        aria-label="Batal hapus"
                        style={{
                          padding: "7px 8px",
                          borderRadius: 8,
                          background: "var(--bg-soft)",
                          color: "var(--text-soft)",
                          display: "inline-flex",
                        }}
                      >
                        <IconX size={14} />
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(q.id)}
                      aria-label={`Hapus kuis ${q.title}`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        padding: "8px 10px",
                        borderRadius: 10,
                        background: "var(--danger-soft)",
                        color: "var(--danger-ink)",
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      <IconTrash size={13} />
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
