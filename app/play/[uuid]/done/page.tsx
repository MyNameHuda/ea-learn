import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import {
  getAttemptById,
  getAttemptSummaryForChild,
  getQuizByShareUuid,
} from "@/lib/queries/data";
import { buildChildSummary, tallyChildSummary } from "@/lib/grading";
import { durationID } from "@/lib/utils";
import {
  IconArrowRight,
  IconCheck,
  IconClock,
  IconMessageCircle,
  IconSparkles,
  IconTrophy,
  IconX,
  IconZap,
} from "@/components/Icon";
import { LogoMark } from "@/components/LogoMark";

const LIGHT_STATUS_STYLE: Record<
  string,
  {
    label: string;
    bg: string;
    fg: string;
    Icon: typeof IconCheck;
  }
> = {
  correct: {
    label: "Benar",
    bg: "#E9F7F0",
    fg: "#105838",
    Icon: IconCheck,
  },
  wrong: {
    label: "Salah",
    bg: "#FDECEC",
    fg: "#9B231B",
    Icon: IconX,
  },
  partial: {
    label: "Sebagian Benar",
    bg: "#FEF6E2",
    fg: "#7A4600",
    Icon: IconZap,
  },
  pending: {
    label: "Menunggu Review",
    bg: "#EBF2FE",
    fg: "#1B3663",
    Icon: IconClock,
  },
};

export default async function PlayDonePage({
  params,
  searchParams,
}: {
  params: Promise<{ uuid: string }>;
  searchParams: Promise<{ attempt?: string }>;
}) {
  const { uuid } = await params;
  const { attempt: attemptId } = await searchParams;
  if (!attemptId) {
    redirect(`/play/${uuid}`);
  }

  const quiz = await getQuizByShareUuid(uuid);
  if (!quiz) notFound();

  const attempt = await getAttemptById(attemptId);
  if (!attempt) notFound();
  if (attempt.quizId !== quiz.id) notFound();

  // Ringkasan jawaban anak: soal, jawaban anak sendiri, status, catatan orang tua,
  // dan pembahasan opsional. Kunci jawaban (correct_answer / keywords) tidak pernah
  // diambil oleh getAttemptSummaryForChild().
  const summary = buildChildSummary(
    await getAttemptSummaryForChild(attempt.id, quiz.id),
  );
  const tally = tallyChildSummary(summary);
  const pgItems = summary.filter((a) => a.type === "multiple_choice");
  const pgCorrect = pgItems.filter((a) => a.status === "correct").length;
  const essayItems = summary.filter((a) => a.type === "essay");
  const essayPending = essayItems.filter((a) => a.status === "pending").length;
  const essayGraded = essayItems.length - essayPending;

  const hasPendingEssay = essayPending > 0;
  const isAllPendingEssay = hasPendingEssay && pgItems.length === 0;

  const parentNotes = summary.filter((a) => Boolean(a.parentComment));

  const total = attempt.totalScore ?? 0;
  const max = attempt.maxScore;
  const pct = max > 0 ? Math.round((total / max) * 100) : 0;
  const passThreshold = quiz.passThreshold ?? 70;
  const passed = pct >= passThreshold;
  const durationLabel =
    durationID(attempt.startedAt, attempt.submittedAt) ?? "< 1 mnt";

  return (
    <div className="play-sky-page">
      <main
        className="animate-fade-in"
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 640,
          margin: "0 auto",
          padding: "28px 16px 56px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        {/* Top brand lockup */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 24,
          }}
        >
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 6px 16px rgba(0,0,0,0.2)",
            }}
          >
            <LogoMark size={24} />
          </span>
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 18,
              fontWeight: 800,
              color: "#ffffff",
            }}
          >
            EaLearn
          </span>
        </div>

        {/* Celebratory Hero */}
        <div
          style={{
            width: 80,
            height: 80,
            borderRadius: 24,
            background: "var(--sky-tile)",
            border: "1.5px solid var(--sky-border)",
            color: "var(--accent)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 16,
            boxShadow: "0 12px 28px rgba(0,0,0,0.22)",
          }}
        >
          {isAllPendingEssay ? (
            <IconClock size={38} />
          ) : passed ? (
            <IconTrophy size={38} />
          ) : (
            <IconZap size={38} />
          )}
        </div>

        {/* Status Pill */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 14px",
            borderRadius: 999,
            background: isAllPendingEssay
              ? "var(--sky-tile)"
              : passed
                ? "var(--accent)"
                : "var(--sky-tile)",
            border:
              isAllPendingEssay || !passed
                ? "1px solid var(--sky-border)"
                : "none",
            color:
              !isAllPendingEssay && passed
                ? "var(--accent-on-solid)"
                : "var(--accent)",
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: "0.05em",
            textTransform: "uppercase",
            marginBottom: 12,
          }}
        >
          {isAllPendingEssay
            ? "MENUNGGU REVIEW ORANG TUA"
            : hasPendingEssay
              ? `SKOR SEMENTARA · ${pct}%`
              : passed
                ? `LULUS KKM · ${pct}%`
                : `SKOR ${pct}% · TARGET KKM ${passThreshold}%`}
        </div>

        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 30,
            fontWeight: 800,
            lineHeight: 1.2,
            color: "#ffffff",
            textAlign: "center",
            marginBottom: 6,
            letterSpacing: "-0.02em",
          }}
        >
          {isAllPendingEssay
            ? `Kuis Selesai, ${attempt.childName}!`
            : passed
              ? `Hebat, ${attempt.childName}!`
              : `Tetap Semangat, ${attempt.childName}!`}
        </h1>

        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.84)",
            textAlign: "center",
            lineHeight: 1.55,
            maxWidth: 440,
            marginBottom: 22,
          }}
        >
          {isAllPendingEssay
            ? "Semua jawaban essay kamu sudah tersimpan dan menunggu dinilai orang tua."
            : hasPendingEssay
              ? "Pilihan ganda sudah dinilai otomatis. Nilai akhir akan terbarui setelah orang tua mereview jawaban essay."
              : passed
                ? `Kamu berhasil mencapai target KKM ${passThreshold}% pada kuis "${quiz.title}".`
                : `Bagus sudah menyelesaikan "${quiz.title}"! Cek ringkasan di bawah dan coba lagi supaya makin jago.`}
        </p>

        {/* Big Score Banner */}
        <div
          style={{
            width: "100%",
            background: "var(--sky-surface)",
            border: "1px solid var(--sky-border)",
            borderRadius: 20,
            padding: "20px 18px",
            marginBottom: 18,
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: "rgba(255,255,255,0.72)",
              marginBottom: 4,
            }}
          >
            {isAllPendingEssay
              ? "STATUS PENILAIAN"
              : hasPendingEssay
                ? "SKOR SEMENTARA"
                : "SKOR AKHIR"}
          </div>
          {isAllPendingEssay ? (
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 24,
                fontWeight: 800,
                color: "var(--accent)",
                marginBottom: 14,
              }}
            >
              Menunggu Review Orang Tua
            </div>
          ) : (
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 48,
                fontWeight: 800,
                lineHeight: 1.05,
                color: "#ffffff",
                marginBottom: 14,
              }}
            >
              {total}
              <span
                style={{
                  fontSize: 22,
                  color: "rgba(255,255,255,0.65)",
                  fontWeight: 700,
                }}
              >
                {" "}
                / {max} Poin
              </span>
            </div>
          )}

          {/* 3 Stat Tiles */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 10,
            }}
          >
            <div
              style={{
                background: "var(--sky-tile)",
                border: "1px solid var(--sky-border)",
                borderRadius: 14,
                padding: "12px 8px",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 18,
                  fontWeight: 800,
                  color: "#ffffff",
                }}
              >
                {pgItems.length > 0 ? `${pgCorrect}/${pgItems.length}` : "—"}
              </div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.76)" }}>
                PG Benar
              </div>
            </div>

            <div
              style={{
                background: "var(--sky-tile)",
                border: "1px solid var(--sky-border)",
                borderRadius: 14,
                padding: "12px 8px",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 18,
                  fontWeight: 800,
                  color: hasPendingEssay ? "var(--accent)" : "#ffffff",
                }}
              >
                {essayItems.length === 0
                  ? "Tidak ada"
                  : hasPendingEssay
                    ? `${essayPending} Pending`
                    : `${essayGraded} Dinilai`}
              </div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.76)" }}>
                Status Essay
              </div>
            </div>

            <div
              style={{
                background: "var(--sky-tile)",
                border: "1px solid var(--sky-border)",
                borderRadius: 14,
                padding: "12px 8px",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 18,
                  fontWeight: 800,
                  color: "#ffffff",
                }}
              >
                {durationLabel}
              </div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.76)" }}>
                Durasi
              </div>
            </div>
          </div>
        </div>

        {/* Warm Cream Parent Notes Card (shown prominently when parent commented) */}
        {parentNotes.length > 0 && (
          <section
            style={{
              width: "100%",
              background: "#FEF6E2",
              border: "1.5px solid #F2D492",
              borderRadius: 20,
              padding: "18px 20px",
              color: "#4A2500",
              marginBottom: 20,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: 15,
                marginBottom: 10,
              }}
            >
              <IconMessageCircle size={18} />
              <span>Catatan Penyemangat dari Orang Tua</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {parentNotes.map((note) => (
                <div
                  key={note.index}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #F2D492",
                    borderRadius: 12,
                    padding: "10px 12px",
                    fontSize: 13,
                    lineHeight: 1.55,
                    color: "#4A2500",
                  }}
                >
                  <strong style={{ color: "#7A4600" }}>
                    Soal #{note.index}:
                  </strong>{" "}
                  {note.parentComment}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* High-Contrast White Summary Sheet */}
        {summary.length > 0 && (
          <section
            style={{
              width: "100%",
              background: "#ffffff",
              color: "var(--text)",
              borderRadius: 24,
              padding: "24px 20px",
              boxShadow: "0 14px 36px rgba(0, 0, 0, 0.24)",
              marginBottom: 24,
            }}
          >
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
              <h2
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 18,
                  fontWeight: 800,
                  color: "var(--text)",
                  margin: 0,
                }}
              >
                Ringkasan Jawaban
              </h2>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <span className="t-tag success" style={{ fontSize: 11 }}>
                  {tally.correct} benar
                </span>
                {tally.wrong > 0 && (
                  <span className="t-tag danger" style={{ fontSize: 11 }}>
                    {tally.wrong} salah
                  </span>
                )}
                {tally.partial > 0 && (
                  <span className="t-tag warning" style={{ fontSize: 11 }}>
                    {tally.partial} sebagian benar
                  </span>
                )}
                {tally.pending > 0 && (
                  <span className="t-tag primary" style={{ fontSize: 11 }}>
                    {tally.pending} menunggu review
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {summary.map((a) => {
                const st =
                  LIGHT_STATUS_STYLE[a.status] ?? LIGHT_STATUS_STYLE.pending;
                return (
                  <div
                    key={a.index}
                    style={{
                      border: "1px solid var(--border-soft)",
                      borderRadius: 16,
                      padding: 16,
                      background: "var(--bg)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        marginBottom: 10,
                        flexWrap: "wrap",
                      }}
                    >
                      <span
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: "50%",
                          background: "var(--brand-navy)",
                          color: "#ffffff",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 800,
                          fontSize: 12,
                          flexShrink: 0,
                        }}
                      >
                        {a.index}
                      </span>

                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          padding: "4px 10px",
                          borderRadius: 999,
                          background: st.bg,
                          color: st.fg,
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        <st.Icon size={12} />
                        {st.label}
                      </span>

                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: "var(--text-muted)",
                          marginLeft: "auto",
                        }}
                      >
                        {a.type === "essay" ? "Essay" : "Pilihan Ganda"} ·{" "}
                        {a.points} poin
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: "var(--text)",
                        lineHeight: 1.45,
                        marginBottom: 8,
                      }}
                    >
                      {a.prompt}
                    </div>

                    <div
                      style={{
                        background: "#ffffff",
                        border: "1px solid var(--border-soft)",
                        borderRadius: 12,
                        padding: "10px 12px",
                        fontSize: 13,
                        lineHeight: 1.5,
                        color: "var(--text)",
                      }}
                    >
                      <span
                        style={{
                          color: "var(--text-muted)",
                          fontWeight: 600,
                        }}
                      >
                        Jawabanmu:{" "}
                      </span>
                      <span style={{ fontWeight: 600 }}>
                        {a.given ?? "Tidak dijawab"}
                      </span>
                    </div>

                    {a.scoreLabel && (
                      <div
                        style={{
                          fontSize: 12,
                          color: "var(--primary-ink)",
                          fontWeight: 700,
                          marginTop: 8,
                        }}
                      >
                        Nilai essay dari orang tua: {a.scoreLabel}
                      </div>
                    )}

                    {a.parentComment && (
                      <div
                        style={{
                          marginTop: 8,
                          padding: "10px 12px",
                          borderRadius: 12,
                          background: "#FEF6E2",
                          border: "1px solid #F2D492",
                          fontSize: 12,
                          lineHeight: 1.55,
                          color: "#4A2500",
                        }}
                      >
                        <strong style={{ color: "#7A4600" }}>
                          Catatan orang tua:{" "}
                        </strong>
                        <span>{a.parentComment}</span>
                      </div>
                    )}

                    {quiz.showExplanation && a.explanation && (
                      <div
                        style={{
                          marginTop: 8,
                          padding: "10px 12px",
                          borderRadius: 12,
                          background: "#F0F9FA",
                          border: "1px solid #B8E1E8",
                          fontSize: 12,
                          lineHeight: 1.55,
                          color: "#12505D",
                        }}
                      >
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            fontWeight: 800,
                            marginBottom: 2,
                          }}
                        >
                          <IconSparkles size={13} />
                          <span>Pembahasan:</span>
                        </div>{" "}
                        <span>{a.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Distinct bottom actions */}
        <div
          style={{
            width: "100%",
            maxWidth: 420,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <Link
            href={`/play/${uuid}`}
            style={{
              width: "100%",
              minHeight: 52,
              borderRadius: 14,
              background: "var(--accent)",
              color: "var(--accent-on-solid)",
              fontWeight: 800,
              fontSize: 15,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              boxShadow: "0 10px 24px rgba(0,0,0,0.22)",
            }}
          >
            <span>Kerjakan Ulang</span>
            <IconArrowRight size={17} />
          </Link>

          <Link
            href="/"
            style={{
              width: "100%",
              minHeight: 48,
              borderRadius: 14,
              background: "var(--sky-tile)",
              border: "1px solid var(--sky-border)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 14,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            Ke Beranda EaLearn
          </Link>
        </div>

        <p
          style={{
            marginTop: 18,
            fontSize: 12,
            color: "rgba(255,255,255,0.72)",
            textAlign: "center",
            maxWidth: 380,
            lineHeight: 1.5,
          }}
        >
          {hasPendingEssay
            ? "Hasil sudah terkirim ke orang tua. Buka lagi tautan ini setelah essay selesai direview untuk melihat nilai akhir."
            : "Hasil belajarmu sudah otomatis tersimpan di dasbor orang tua."}
        </p>
      </main>
    </div>
  );
}
