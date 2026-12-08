"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type {
  ParentAnalyticsAttempt,
  QuizResultRollup,
} from "@/lib/queries/data";
import {
  IconArrowRight,
  IconChart,
  IconClock,
  IconInbox,
  IconPenTool,
} from "@/components/Icon";
import { timeAgoID } from "@/lib/utils";

function subjectTone(subject: string | null) {
  const s = (subject ?? "").toLowerCase();
  if (s.includes("matematika")) return { bg: "var(--primary-soft)", fg: "var(--primary)" };
  if (s.includes("ipa") || s.includes("sains")) return { bg: "var(--info-soft)", fg: "var(--info-ink)" };
  if (s.includes("indonesia") || s.includes("inggris")) return { bg: "var(--accent-soft)", fg: "var(--accent-ink)" };
  return { bg: "var(--bg-soft)", fg: "var(--text-soft)" };
}

export function HasilClient({
  rollups,
  attempts,
  initialChild,
}: {
  rollups: QuizResultRollup[];
  attempts: ParentAnalyticsAttempt[];
  initialChild?: string;
}) {
  const uniqueChildren = useMemo(() => {
    const map = new Map<
      string,
      { name: string; count: number; graded: number; sumPct: number; pending: number }
    >();
    for (const a of attempts) {
      const cur = map.get(a.childName) ?? {
        name: a.childName,
        count: 0,
        graded: 0,
        sumPct: 0,
        pending: 0,
      };
      cur.count += 1;
      if (a.pct !== null && a.status === "graded") {
        cur.graded += 1;
        cur.sumPct += a.pct;
      }
      cur.pending += a.pendingEssays;
      map.set(a.childName, cur);
    }
    return Array.from(map.values()).map((c) => ({
      name: c.name,
      count: c.count,
      avgPct: c.graded > 0 ? Math.round(c.sumPct / c.graded) : null,
      pending: c.pending,
    }));
  }, [attempts]);

  const validInitial =
    initialChild && uniqueChildren.some((c) => c.name === initialChild)
      ? initialChild
      : "all";
  const [selectedChild, setSelectedChild] = useState<string>(validInitial);

  const filteredAttempts = useMemo(
    () =>
      selectedChild === "all"
        ? attempts
        : attempts.filter((a) => a.childName === selectedChild),
    [attempts, selectedChild],
  );

  const pendingQueue = useMemo(
    () => filteredAttempts.filter((a) => a.pendingEssays > 0),
    [filteredAttempts],
  );
  const totalPendingEssays = pendingQueue.reduce((s, a) => s + a.pendingEssays, 0);

  // Build up to 6 chronological trend buckets from graded attempts
  const trendBars = useMemo(() => {
    const graded = [...filteredAttempts]
      .filter((a) => a.pct !== null && a.submittedAt)
      .reverse();
    if (graded.length === 0) return [];
    const slice = graded.slice(-6);
    return slice.map((a, idx) => {
      const d = a.submittedAt ? new Date(a.submittedAt) : null;
      const label =
        d && !Number.isNaN(d.getTime())
          ? d.toLocaleDateString("id-ID", { day: "numeric", month: "short" })
          : `#${idx + 1}`;
      return {
        id: a.id,
        label: idx === slice.length - 1 ? "Terbaru" : label,
        pct: a.pct ?? 0,
        title: `${a.childName} · ${a.quizTitle}`,
      };
    });
  }, [filteredAttempts]);

  const trendDelta =
    trendBars.length >= 2
      ? trendBars[trendBars.length - 1].pct - trendBars[0].pct
      : null;

  // Filter quiz rollups when a specific child is chosen
  const displayedRollups = useMemo(() => {
    if (selectedChild === "all") return rollups;
    const byQuiz = new Map<string, ParentAnalyticsAttempt[]>();
    for (const a of filteredAttempts) {
      const list = byQuiz.get(a.quizId) ?? [];
      list.push(a);
      byQuiz.set(a.quizId, list);
    }
    return rollups
      .filter((r) => byQuiz.has(r.id))
      .map((r) => {
        const list = byQuiz.get(r.id) ?? [];
        const graded = list.filter((x) => x.pct !== null);
        const avgPct =
          graded.length > 0
            ? Math.round(graded.reduce((s, x) => s + (x.pct ?? 0), 0) / graded.length)
            : null;
        const passCount = graded.filter((x) => (x.pct ?? 0) >= r.passThreshold).length;
        const pendingEssayCount = list.reduce((s, x) => s + x.pendingEssays, 0);
        return {
          ...r,
          attempts: list.length,
          gradedCount: graded.length,
          avgPct,
          passCount,
          pendingEssayCount,
          latestChild: list[0]?.childName ?? null,
          latestPct: list[0]?.pct ?? null,
          latestAt: list[0]?.submittedAt ?? null,
        };
      });
  }, [rollups, filteredAttempts, selectedChild]);

  const withResults = displayedRollups.filter((r) => r.attempts > 0);
  const noResults = displayedRollups.filter((r) => r.attempts === 0);

  if (rollups.length === 0) {
    return (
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
          <IconInbox size={32} />
        </div>
        <h2 className="h-title" style={{ marginBottom: 8 }}>
          Belum ada kuis &amp; hasil
        </h2>
        <p className="t-muted" style={{ maxWidth: 320, marginBottom: 20 }}>
          Buat kuis pertamamu lalu bagikan ke anak. Semua grafik perkembangan dan
          hasil penilaian akan muncul otomatis di sini.
        </p>
        <Link href="/quiz/new" className="btn btn-primary" style={{ maxWidth: 240 }}>
          Buat Kuis Pertama
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Top Header + Child Filter Pills */}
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
            Hasil &amp; Perkembangan Belajar
          </h1>
          <p className="t-muted" style={{ margin: 0, fontSize: 14 }}>
            Pantau perkembangan tiap anak, tren skor terbaru, dan antrean review essay.
          </p>
        </div>

        {uniqueChildren.length > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} role="group" aria-label="Filter anak">
            <button
              type="button"
              onClick={() => setSelectedChild("all")}
              style={{
                padding: "8px 14px",
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                background: selectedChild === "all" ? "var(--brand-navy)" : "var(--card)",
                color: selectedChild === "all" ? "#ffffff" : "var(--text-soft)",
                border:
                  selectedChild === "all"
                    ? "1px solid var(--brand-navy)"
                    : "1px solid var(--border)",
              }}
            >
              Semua Anak ({attempts.length})
            </button>
            {uniqueChildren.map((c) => {
              const active = selectedChild === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedChild(c.name)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 600,
                    background: active ? "var(--brand-navy)" : "var(--card)",
                    color: active ? "#ffffff" : "var(--text-soft)",
                    border: active
                      ? "1px solid var(--brand-navy)"
                      : "1px solid var(--border)",
                  }}
                >
                  {c.name} ({c.count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Pending Essay Alert Banner */}
      {totalPendingEssays > 0 && pendingQueue[0] && (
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
              }}
            >
              {totalPendingEssays} ESSAY MENUNGGU
            </span>
            <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>
              {pendingQueue[0].childName} ({pendingQueue[0].quizTitle})
              {pendingQueue.length > 1 ? ` dan ${pendingQueue.length - 1} pengerjaan lainnya` : ""}{" "}
              menunggu nilai dan catatanmu.
            </span>
          </div>
          <Link
            href={`/quiz/${pendingQueue[0].quizId}/results/${pendingQueue[0].id}`}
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
            }}
          >
            Buka Antrean Review
            <IconArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* 2-Column Analytics Row: Score Trend Chart + Per-Child Summary */}
      {attempts.length > 0 && (
        <div className="analytics-grid-2">
          {/* Trend Chart */}
          <div
            className="card"
            style={{
              padding: 24,
              borderRadius: 20,
              border: "1px solid var(--border-soft)",
              boxShadow: "none",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div>
                <h2
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 16,
                    fontWeight: 700,
                    margin: "0 0 4px",
                    color: "var(--text)",
                  }}
                >
                  Tren Skor ({trendBars.length} Pengerjaan Terakhir)
                </h2>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color:
                      trendDelta !== null && trendDelta >= 0
                        ? "var(--success-ink)"
                        : "var(--text-soft)",
                  }}
                >
                  {trendDelta === null
                    ? "Kumpulkan minimal 2 hasil untuk melihat tren perkembangan"
                    : trendDelta >= 0
                    ? `+${trendDelta}% dibanding awal periode`
                    : `${trendDelta}% dibanding awal periode — yuk terus berlatih`}
                </div>
              </div>
              <span className="t-tag info" style={{ borderRadius: 999 }}>
                Analitik
              </span>
            </div>

            {trendBars.length > 0 ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${trendBars.length}, 1fr)`,
                  gap: 12,
                  alignItems: "end",
                  minHeight: 196,
                  paddingTop: 12,
                }}
              >
                {trendBars.map((bar, idx) => {
                  const isLatest = idx === trendBars.length - 1;
                  const heightPx = Math.max(24, Math.round((bar.pct / 100) * 144));
                  return (
                    <div
                      key={bar.id}
                      title={`${bar.title}: ${bar.pct}%`}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: isLatest ? 700 : 600,
                          color: isLatest ? "var(--primary)" : "var(--text-muted)",
                        }}
                      >
                        {bar.pct}%
                      </span>
                      <div
                        style={{
                          width: "100%",
                          maxWidth: 52,
                          height: heightPx,
                          borderRadius: 8,
                          background: isLatest
                            ? "var(--primary)"
                            : idx === trendBars.length - 2
                            ? "#4e82d6"
                            : "#c7d8f4",
                          transition: "height 0.25s ease",
                        }}
                      />
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: isLatest ? 700 : 500,
                          color: isLatest ? "var(--text)" : "var(--text-muted)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {bar.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="t-muted" style={{ margin: 0, fontSize: 13 }}>
                Belum ada skor dinilai pada filter ini.
              </p>
            )}
          </div>

          {/* Per-Child Summary */}
          <div
            className="card"
            style={{
              padding: 24,
              borderRadius: 20,
              border: "1px solid var(--border-soft)",
              boxShadow: "none",
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 16,
                fontWeight: 700,
                margin: 0,
                color: "var(--text)",
              }}
            >
              Ringkasan per Anak
            </h2>

            {uniqueChildren.map((kid) => {
              const active = selectedChild === kid.name;
              const strong = (kid.avgPct ?? 0) >= 80;
              return (
                <button
                  key={kid.name}
                  type="button"
                  onClick={() => setSelectedChild(active ? "all" : kid.name)}
                  style={{
                    textAlign: "left",
                    padding: 14,
                    borderRadius: 14,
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
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <strong style={{ fontSize: 14, color: "var(--text)" }}>{kid.name}</strong>
                    {kid.avgPct !== null && (
                      <span
                        className={`t-tag ${strong ? "success" : "primary"}`}
                        style={{ borderRadius: 999 }}
                      >
                        {kid.avgPct}% Rata-rata
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-soft)" }}>
                    {kid.count} kuis dikerjakan
                    {kid.pending > 0 ? ` · ${kid.pending} essay menunggu review` : " · Semua essay dinilai"}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Rekap Hasil per Kuis */}
      {withResults.length > 0 && (
        <section>
          <h2
            className="h-section"
            style={{ marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}
          >
            <IconChart size={18} />
            Rekap Hasil per Kuis ({withResults.length})
          </h2>

          <div className="quiz-grid-2">
            {withResults.map((r) => {
              const tone = subjectTone(r.subject);
              const passRate =
                r.gradedCount > 0
                  ? Math.round((r.passCount / r.gradedCount) * 100)
                  : 0;
              return (
                <div
                  key={r.id}
                  className="card"
                  style={{
                    padding: 20,
                    borderRadius: 20,
                    border: "1px solid var(--border-soft)",
                    boxShadow: "none",
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span
                      style={{
                        padding: "4px 12px",
                        borderRadius: 999,
                        background: tone.bg,
                        color: tone.fg,
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {r.subject || "Umum"} · {r.ageRange}
                    </span>
                    {r.pendingEssayCount > 0 ? (
                      <span className="t-tag warning" style={{ borderRadius: 999 }}>
                        {r.pendingEssayCount} Essay Perlu Review
                      </span>
                    ) : (
                      <span className="t-tag success" style={{ borderRadius: 999 }}>
                        Semua Dinilai
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: 18,
                      fontWeight: 700,
                      color: "var(--text)",
                    }}
                  >
                    {r.title}
                  </div>

                  <div style={{ fontSize: 13, color: "var(--text-soft)" }}>
                    {r.attempts} Attempt · Rata-rata {r.avgPct ?? "—"}% · {passRate}% Lulus KKM
                    {r.latestChild && (
                      <>
                        {" · "}Terakhir: {r.latestChild} ({timeAgoID(r.latestAt)})
                      </>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: "auto", paddingTop: 4 }}>
                    <Link
                      href={`/quiz/${r.id}/results`}
                      className="btn btn-primary btn-sm"
                      style={{ width: "auto", minWidth: 0, padding: "8px 16px" }}
                    >
                      Buka Analisis Kuis
                      <IconArrowRight size={14} />
                    </Link>
                    {r.pendingEssayCount > 0 ? (
                      <Link
                        href={`/quiz/${r.id}/results`}
                        className="btn btn-accent btn-sm"
                        style={{ width: "auto", minWidth: 0, padding: "8px 14px" }}
                      >
                        Review Essay ({r.pendingEssayCount})
                      </Link>
                    ) : (
                      <Link
                        href={`/quiz/${r.id}/share`}
                        className="btn btn-sm"
                        style={{
                          width: "auto",
                          minWidth: 0,
                          padding: "8px 14px",
                          background: "var(--bg-soft)",
                          color: "var(--brand-navy)",
                        }}
                      >
                        Bagikan Ulang
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Quizzes without attempts yet */}
      {noResults.length > 0 && selectedChild === "all" && (
        <section>
          <h2 className="h-section" style={{ marginBottom: 12 }}>
            Belum Ada Pengerjaan ({noResults.length})
          </h2>
          <div className="quiz-grid-2">
            {noResults.map((r) => (
              <Link
                key={r.id}
                href={`/quiz/${r.id}`}
                className="card card-clickable"
                style={{
                  padding: 16,
                  borderRadius: 16,
                  border: "1px solid var(--border-soft)",
                  boxShadow: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <span
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background: "var(--bg-soft)",
                    color: "var(--text-soft)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <IconPenTool size={18} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 14,
                      color: "var(--text)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {r.title}
                  </div>
                  <div className="t-soft" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <IconClock size={12} />
                    {r.status === "ready"
                      ? "Sudah dipublish, menunggu anak mengerjakan"
                      : "Masih draft, publish & bagikan dulu"}
                  </div>
                </div>
                <IconArrowRight size={15} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
