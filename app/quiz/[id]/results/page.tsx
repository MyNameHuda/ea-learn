import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import {
  getQuizById,
  listAttempts,
  getAttemptStats,
  getQuizAttemptBreakdowns,
  getQuizQuestionPerformance,
} from "@/lib/queries/data";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconClock,
  IconInbox,
  IconQrCode,
  IconTarget,
} from "@/components/Icon";
import { timeAgoID, durationID, durationFromMs } from "@/lib/utils";

const SORTS = [
  { key: "terbaru", label: "Terbaru" },
  { key: "skor-tinggi", label: "Skor Tertinggi" },
  { key: "skor-rendah", label: "Skor Terendah" },
  { key: "tercepat", label: "Tercepat" },
  { key: "terlambat", label: "Terlambat" },
  { key: "terlama", label: "Terlama" },
] as const;

type SortKey = (typeof SORTS)[number]["key"];
const SORT_KEYS = new Set<string>(SORTS.map((s) => s.key));

export default async function ResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sort?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;
  const quiz = await getQuizById(id);
  if (!quiz) notFound();
  if (quiz.userId !== session.user.id) notFound();

  const { sort } = await searchParams;
  const sortKey: SortKey =
    sort && SORT_KEYS.has(sort) ? (sort as SortKey) : "terbaru";

  const [attempts, stats, rawBreakdowns, performance] = await Promise.all([
    listAttempts(quiz.id),
    getAttemptStats(quiz.id),
    getQuizAttemptBreakdowns(quiz.id),
    getQuizQuestionPerformance(quiz.id),
  ]);

  const breakdowns = new Map(rawBreakdowns.map((b) => [b.attemptId, b]));
  const graded = attempts.filter(
    (a) => a.status === "graded" && a.totalScore != null,
  );
  const passCount = graded.filter((a) =>
    a.totalScore != null && a.maxScore > 0
      ? (a.totalScore / a.maxScore) * 100 >= quiz.passThreshold
      : false,
  ).length;
  const passRate =
    graded.length > 0 ? Math.round((passCount / graded.length) * 100) : 0;

  const pctOf = (a: (typeof attempts)[number]) =>
    a.totalScore != null && a.maxScore > 0
      ? (a.totalScore / a.maxScore) * 100
      : -1;
  const msOf = (a: (typeof attempts)[number]) => {
    if (!a.startedAt || !a.submittedAt) return Number.POSITIVE_INFINITY;
    const ms =
      new Date(a.submittedAt).getTime() - new Date(a.startedAt).getTime();
    return Number.isFinite(ms) ? ms : Number.POSITIVE_INFINITY;
  };
  const tsOf = (a: (typeof attempts)[number]) => {
    const iso = a.submittedAt ?? a.startedAt;
    if (!iso) return Number.NEGATIVE_INFINITY;
    const t = new Date(iso).getTime();
    return Number.isFinite(t) ? t : Number.NEGATIVE_INFINITY;
  };

  const sorted = [...attempts].sort((x, y) => {
    let primary = 0;
    switch (sortKey) {
      case "terlama":
        primary = tsOf(x) - tsOf(y);
        break;
      case "skor-tinggi":
        primary = pctOf(y) - pctOf(x);
        break;
      case "skor-rendah":
        primary = pctOf(x) - pctOf(y);
        break;
      case "tercepat":
        primary = msOf(x) - msOf(y);
        break;
      case "terlambat":
        primary = msOf(y) - msOf(x);
        break;
      default:
        primary = tsOf(y) - tsOf(x);
    }
    if (primary !== 0) return primary;
    const byTime = tsOf(y) - tsOf(x);
    if (byTime !== 0) return byTime;
    return x.childName.localeCompare(y.childName, "id");
  });

  const timed = attempts.filter((a) => durationID(a.startedAt, a.submittedAt));
  const fastestMs = timed.length ? Math.min(...timed.map(msOf)) : null;
  const slowestMs = timed.length ? Math.max(...timed.map(msOf)) : null;

  const numberedPerformance = performance.map((q, idx) => ({
    ...q,
    questionNumber: idx + 1,
  }));
  const attempted = numberedPerformance.filter((q) => q.answered > 0);
  const hardest = [...attempted]
    .map((q) => ({ ...q, rate: Math.round((q.correct / q.answered) * 100) }))
    .sort((x, y) => x.rate - y.rate || y.answered - x.answered);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <header className="editor-toolbar">
        <Link
          href="/hasil"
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
          Hasil
        </Link>
        <strong style={{ fontFamily: "var(--font-display)", fontSize: 14 }}>
          Analisis Kuis
        </strong>
        <Link
          href={`/quiz/${quiz.id}/share`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 13,
            fontWeight: 600,
            color: "var(--primary)",
          }}
        >
          <IconQrCode size={15} />
          Bagikan
        </Link>
      </header>

      <main
        className="animate-fade-in"
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 960,
          margin: "0 auto",
          padding: "20px 16px 48px",
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        {/* Solid Navy Hero KPI */}
        <section
          style={{
            background: "var(--brand-navy)",
            color: "#ffffff",
            borderRadius: 20,
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)", letterSpacing: "0.04em" }}>
            {(quiz.subject || "UMUM").toUpperCase()} · {quiz.ageRange.toUpperCase()}
          </div>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(20px, 3vw, 26px)",
              fontWeight: 700,
              margin: 0,
            }}
          >
            {quiz.title}
          </h1>
          <div style={{ fontSize: 13, color: "var(--sky-muted)" }}>
            {graded.length > 0
              ? `${passCount} dari ${graded.length} pengerjaan lulus KKM (${quiz.passThreshold}%)`
              : `Target KKM ${quiz.passThreshold}% · Belum ada pengerjaan yang dinilai`}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
              gap: 10,
              marginTop: 4,
            }}
          >
            <div style={{ background: "var(--sky-tile)", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, color: "#6ee7b7" }}>
                {graded.length > 0 ? `${passRate}%` : "—"}
              </div>
              <div style={{ fontSize: 12, color: "var(--sky-muted)" }}>Lulus KKM</div>
            </div>
            <div style={{ background: "var(--sky-tile)", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700 }}>
                {stats.avgScore !== null ? `${stats.avgScore}%` : "—"}
              </div>
              <div style={{ fontSize: 12, color: "var(--sky-muted)" }}>Rata-rata</div>
            </div>
            <div style={{ background: "var(--sky-tile)", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, color: "var(--accent)" }}>
                {fastestMs !== null ? durationFromMs(fastestMs) ?? "—" : "—"}
              </div>
              <div style={{ fontSize: 12, color: "var(--sky-muted)" }}>Tercepat</div>
            </div>
            <div style={{ background: "var(--sky-tile)", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700 }}>
                {slowestMs !== null ? durationFromMs(slowestMs) ?? "—" : `${stats.total}`}
              </div>
              <div style={{ fontSize: 12, color: "var(--sky-muted)" }}>
                {slowestMs !== null ? "Terlama" : "Attempt"}
              </div>
            </div>
          </div>
        </section>

        {/* Empty State */}
        {attempts.length === 0 ? (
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
              <IconInbox size={32} />
            </div>
            <h2 className="h-title" style={{ marginBottom: 8 }}>
              Belum ada pengerjaan
            </h2>
            <p className="t-muted" style={{ maxWidth: 320, marginBottom: 20 }}>
              Bagikan link atau Kartu QR ke anak dulu. Hasil akan muncul otomatis di
              sini begitu anak mengirim jawaban.
            </p>
            <Link href={`/quiz/${quiz.id}/share`} className="btn btn-primary" style={{ maxWidth: 240 }}>
              <IconQrCode size={16} />
              Bagikan &amp; QR Code
            </Link>
          </div>
        ) : (
          <>
            {/* Sort Pills */}
            {attempts.length > 1 && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} role="group" aria-label="Urutkan pengerjaan">
                {SORTS.map((s) => {
                  const active = s.key === sortKey;
                  return (
                    <Link
                      key={s.key}
                      href={`/quiz/${quiz.id}/results?sort=${s.key}`}
                      scroll={false}
                      style={{
                        padding: "7px 14px",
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
                      {s.label}
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Riwayat Pengerjaan Anak */}
            <section>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h2 className="h-section" style={{ margin: 0 }}>
                  Riwayat Pengerjaan Anak
                </h2>
                <span className="t-tag" style={{ borderRadius: 999 }}>
                  {attempts.length} attempt
                </span>
              </div>

              <div className="quiz-grid-2">
                {sorted.map((a) => {
                  const isGraded = a.status === "graded";
                  const pct =
                    isGraded && a.totalScore != null && a.maxScore > 0
                      ? Math.round((a.totalScore / a.maxScore) * 100)
                      : null;
                  const passed = pct !== null && pct >= quiz.passThreshold;
                  const dur = durationID(a.startedAt, a.submittedAt);
                  const bd = breakdowns.get(a.id);

                  return (
                    <Link
                      key={a.id}
                      href={`/quiz/${quiz.id}/results/${a.id}`}
                      className="card card-clickable"
                      style={{
                        padding: 16,
                        borderRadius: 16,
                        border: !isGraded
                          ? "1.5px solid var(--accent-border)"
                          : "1px solid var(--border-soft)",
                        boxShadow: "none",
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <strong style={{ fontSize: 15, color: "var(--text)" }}>
                          {a.childName}
                          {a.submittedAt && (
                            <span style={{ fontWeight: 400, fontSize: 12, color: "var(--text-muted)" }}>
                              {" · "}
                              {timeAgoID(a.submittedAt)}
                            </span>
                          )}
                        </strong>

                        {pct !== null ? (
                          <span
                            className={`t-tag ${passed ? "success" : "danger"}`}
                            style={{ borderRadius: 999 }}
                          >
                            {passed ? `Lulus ${pct}%` : `Perlu Latihan (${pct}%)`}
                          </span>
                        ) : (
                          <span className="t-tag warning" style={{ borderRadius: 999 }}>
                            Sedang Berjalan
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          fontSize: 12,
                          color: "var(--text-soft)",
                        }}
                      >
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <span>
                            Skor {a.totalScore ?? 0}/{a.maxScore}
                          </span>
                          {bd && bd.answered > 0 && (
                            <span>· {bd.correct}/{bd.answered} benar</span>
                          )}
                          {dur && (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                              · <IconClock size={12} /> {dur}
                            </span>
                          )}
                        </span>
                        <span
                          style={{
                            color: "var(--primary)",
                            fontWeight: 700,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            flexShrink: 0,
                          }}
                        >
                          Detail
                          <IconArrowRight size={13} />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Analisis Kesulitan per Soal (Nomor Asli) */}
            {hardest.length > 0 && (
              <section>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <h2 className="h-section" style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <IconTarget size={18} />
                    Analisis Kesulitan per Soal (Nomor Asli)
                  </h2>
                  <span className="t-tag" style={{ borderRadius: 999 }}>
                    {hardest.length} soal
                  </span>
                </div>
                <p className="t-soft" style={{ margin: "0 0 14px" }}>
                  Diurutkan dari soal yang paling sering salah agar mudah menentukan topik bahasan bersama anak.
                </p>

                <div className="quiz-grid-2">
                  {hardest.map((q) => {
                    const rate = q.rate;
                    const isHard = rate < 50;
                    const isMid = rate >= 50 && rate < 75;
                    const barColor = isHard
                      ? "var(--danger)"
                      : isMid
                      ? "var(--warning)"
                      : "var(--success)";
                    const badgeClass = isHard ? "danger" : isMid ? "warning" : "success";

                    return (
                      <div
                        key={q.questionId}
                        className="card"
                        style={{
                          padding: 16,
                          borderRadius: 16,
                          border: "1px solid var(--border-soft)",
                          boxShadow: "none",
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                          <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)", lineHeight: 1.4 }}>
                            Soal #{q.questionNumber} · {q.prompt}
                          </div>
                          <span
                            className={`t-tag ${badgeClass}`}
                            style={{ borderRadius: 999, flexShrink: 0 }}
                          >
                            {rate}% Benar
                          </span>
                        </div>

                        <div
                          style={{
                            height: 8,
                            borderRadius: 999,
                            background: "var(--bg-soft)",
                            overflow: "hidden",
                          }}
                          role="img"
                          aria-label={`${q.correct} benar dari ${q.answered} percobaan`}
                        >
                          <div
                            style={{
                              width: `${rate}%`,
                              height: "100%",
                              background: barColor,
                              borderRadius: 999,
                            }}
                          />
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12 }}>
                          <span className="t-soft">
                            {q.correct} benar · {q.answered - q.correct} salah dari {q.answered}×
                          </span>
                          {isHard ? (
                            <span style={{ color: "var(--danger-ink)", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                              <IconAlertTriangle size={13} />
                              Cocok dibahas bersama
                            </span>
                          ) : (
                            <span style={{ color: "var(--success-ink)", fontWeight: 600 }}>
                              {rate >= 75 ? "Sudah dikuasai" : "Perlu sedikit latihan"}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
