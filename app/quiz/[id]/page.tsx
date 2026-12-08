import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import {
  getQuizById,
  listQuizQuestions,
  listAttempts,
  getAttemptStats,
} from "@/lib/queries/data";
import {
  IconArrowLeft,
  IconArrowRight,
  IconChart,
  IconEdit,
  IconExternalLink,
  IconQrCode,
} from "@/components/Icon";
import { timeAgoID, durationID } from "@/lib/utils";
import { PublishButton } from "@/components/PublishButton";

export default async function QuizDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;
  const quiz = await getQuizById(id);
  if (!quiz) notFound();
  if (quiz.userId !== session.user.id) notFound();

  const [questions, attempts, attemptStats] = await Promise.all([
    listQuizQuestions(quiz.id),
    listAttempts(quiz.id),
    getAttemptStats(quiz.id),
  ]);

  const isDraft = quiz.status === "draft";
  const pgCount = questions.filter((q) => q.type === "multiple_choice").length;
  const essayCount = questions.filter((q) => q.type === "essay").length;
  const graded = attempts.filter((a) => a.status === "graded" && a.totalScore != null);
  const passCount = graded.filter((a) =>
    a.totalScore != null && a.maxScore > 0
      ? (a.totalScore / a.maxScore) * 100 >= quiz.passThreshold
      : false,
  ).length;
  const passRate = graded.length > 0 ? Math.round((passCount / graded.length) * 100) : null;
  const estMinutes = quiz.estimatedMinutes ?? Math.max(1, Math.ceil(questions.length * 1.5));

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <header className="editor-toolbar">
        <Link
          href="/dashboard"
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
          Dashboard
        </Link>
        <div
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 14,
            fontWeight: 700,
            color: "var(--text)",
          }}
        >
          Detail Kuis
        </div>
        <Link
          href={`/quiz/${quiz.id}/edit`}
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: "var(--primary)",
          }}
        >
          Edit
        </Link>
      </header>

      <main
        className="animate-fade-in"
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 720,
          margin: "0 auto",
          padding: "20px 16px 48px",
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        {/* Solid Deep Navy Hero Card */}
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
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span
              style={{
                padding: "4px 12px",
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
                background: isDraft ? "var(--sky-tile)" : "var(--success-soft)",
                color: isDraft ? "#ffffff" : "var(--success-ink)",
              }}
            >
              {isDraft ? "Draft" : "Published"}
            </span>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--sky-muted)" }}>
              {quiz.subject || "Umum"} · {quiz.ageRange}
            </span>
          </div>

          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(20px, 3.5vw, 26px)",
              fontWeight: 700,
              margin: 0,
              lineHeight: 1.25,
            }}
          >
            {quiz.title}
          </h1>

          {quiz.description && (
            <p style={{ margin: 0, fontSize: 13, color: "var(--sky-muted)", lineHeight: 1.55 }}>
              {quiz.description}
            </p>
          )}

          <div style={{ fontSize: 12, color: "var(--sky-muted)" }}>
            {questions.length} Soal ({pgCount} PG · {essayCount} Essay) · Target KKM {quiz.passThreshold}% · ±{estMinutes} Menit
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginTop: 4 }}>
            <div style={{ background: "var(--sky-tile)", borderRadius: 12, padding: "10px 12px" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700 }}>
                {attemptStats.total}
              </div>
              <div style={{ fontSize: 12, color: "var(--sky-muted)" }}>Attempt</div>
            </div>
            <div style={{ background: "var(--sky-tile)", borderRadius: 12, padding: "10px 12px" }}>
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 22,
                  fontWeight: 700,
                  color: "var(--accent)",
                }}
              >
                {attemptStats.avgScore !== null ? `${attemptStats.avgScore}%` : "—"}
              </div>
              <div style={{ fontSize: 12, color: "var(--sky-muted)" }}>Rata-rata</div>
            </div>
            <div style={{ background: "var(--sky-tile)", borderRadius: 12, padding: "10px 12px" }}>
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 22,
                  fontWeight: 700,
                  color: "#6ee7b7",
                }}
              >
                {passRate !== null ? `${passRate}%` : "—"}
              </div>
              <div style={{ fontSize: 12, color: "var(--sky-muted)" }}>Lulus KKM</div>
            </div>
          </div>
        </section>

        {/* 2x2 Quick Action Grid */}
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)",
            gap: 12,
          }}
        >
          <Link
            href={`/quiz/${quiz.id}/edit`}
            className="card card-clickable"
            style={{
              padding: 16,
              borderRadius: 16,
              border: "1px solid var(--border-soft)",
              boxShadow: "none",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <span style={{ color: "var(--primary)", display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 14 }}>
              <IconEdit size={16} />
              Edit Soal
            </span>
            <span className="t-soft">Ubah / tambah {questions.length} soal</span>
          </Link>

          <Link
            href={`/quiz/${quiz.id}/share`}
            className="card card-clickable"
            style={{
              padding: 16,
              borderRadius: 16,
              background: "var(--accent-soft)",
              border: "1px solid var(--accent-border)",
              boxShadow: "none",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <span style={{ color: "var(--accent-ink)", display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 14 }}>
              <IconQrCode size={16} />
              Bagikan &amp; QR
            </span>
            <span style={{ fontSize: 12, color: "var(--warning-ink)" }}>
              {isDraft ? "Publish dulu untuk bagikan" : "Link WA & kartu QR"}
            </span>
          </Link>

          <Link
            href={`/quiz/${quiz.id}/results`}
            className="card card-clickable"
            style={{
              padding: 16,
              borderRadius: 16,
              border: "1px solid var(--border-soft)",
              boxShadow: "none",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <span style={{ color: "var(--success-ink)", display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 14 }}>
              <IconChart size={16} />
              Analisis Hasil
            </span>
            <span className="t-soft">{attemptStats.total} attempt &amp; analisis soal</span>
          </Link>

          {!isDraft ? (
            <Link
              href={`/play/${quiz.shareUuid}`}
              target="_blank"
              rel="noopener noreferrer"
              className="card card-clickable"
              style={{
                padding: 16,
                borderRadius: 16,
                border: "1px solid var(--border-soft)",
                boxShadow: "none",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <span style={{ color: "var(--info-ink)", display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 14 }}>
                <IconExternalLink size={16} />
                Pratinjau Anak
              </span>
              <span className="t-soft">Buka tampilan layar anak</span>
            </Link>
          ) : (
            <div
              className="card"
              style={{
                padding: 16,
                borderRadius: 16,
                border: "1px dashed var(--border)",
                boxShadow: "none",
                opacity: 0.72,
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <span style={{ color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 14 }}>
                <IconExternalLink size={16} />
                Pratinjau Anak
              </span>
              <span className="t-soft">Publish dulu agar bisa dibuka</span>
            </div>
          )}
        </section>

        {/* Recent Child Activity */}
        <section>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 12,
            }}
          >
            <h2 className="h-section" style={{ margin: 0, fontSize: 15 }}>
              Aktivitas Terbaru Anak
            </h2>
            {attempts.length > 0 && (
              <Link
                href={`/quiz/${quiz.id}/results`}
                style={{ fontSize: 12, fontWeight: 700, color: "var(--primary)", display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                Lihat semua ({attempts.length})
                <IconArrowRight size={13} />
              </Link>
            )}
          </div>

          {attempts.length === 0 ? (
            <div
              className="card"
              style={{
                padding: 20,
                borderRadius: 16,
                border: "1px solid var(--border-soft)",
                boxShadow: "none",
                textAlign: "center",
              }}
            >
              <p className="t-muted" style={{ margin: 0, fontSize: 13 }}>
                Belum ada anak yang mengerjakan kuis ini. Bagikan link atau QR Code
                saat kuis sudah dipublish.
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {attempts.slice(0, 3).map((a) => {
                const pct =
                  a.totalScore != null && a.maxScore > 0
                    ? Math.round((a.totalScore / a.maxScore) * 100)
                    : null;
                const passed = pct !== null && pct >= quiz.passThreshold;
                const dur = durationID(a.startedAt, a.submittedAt);

                return (
                  <Link
                    key={a.id}
                    href={`/quiz/${quiz.id}/results/${a.id}`}
                    className="card card-clickable"
                    style={{
                      padding: 16,
                      borderRadius: 14,
                      border: "1px solid var(--border-soft)",
                      boxShadow: "none",
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>
                        {a.childName}
                        {a.submittedAt && (
                          <span style={{ fontWeight: 400, color: "var(--text-muted)", fontSize: 12 }}>
                            {" · "}
                            {timeAgoID(a.submittedAt)}
                          </span>
                        )}
                      </span>
                      {pct !== null ? (
                        <span
                          className={`t-tag ${passed ? "success" : "danger"}`}
                          style={{ borderRadius: 999 }}
                        >
                          {passed ? `Lulus ${pct}%` : `Perlu Latihan (${pct}%)`}
                        </span>
                      ) : (
                        <span className="t-tag warning" style={{ borderRadius: 999 }}>
                          Sedang dikerjakan
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-soft)" }}>
                      Skor {a.totalScore ?? 0}/{a.maxScore}
                      {dur ? ` · Selesai dalam ${dur}` : ""} · Buka detail &amp; review →
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Publish / Unpublish Control Card */}
        <section
          className="card"
          style={{
            padding: 16,
            borderRadius: 16,
            border: "1px solid var(--border-soft)",
            boxShadow: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>
              {isDraft ? "Kuis masih berstatus Draft" : "Kuis aktif & bisa dibuka anak"}
            </div>
            <div className="t-soft">
              {isDraft
                ? "Publish sekarang agar link & QR Code bisa dikerjakan anak."
                : "Kamu bisa mengembalikan ke Draft kapan saja untuk menutup akses."}
            </div>
          </div>
          <PublishButton
            quizId={quiz.id}
            status={quiz.status}
            variant={isDraft ? "primary" : "ghost"}
            label={isDraft ? "Publish Kuis" : "Jadikan Draft"}
          />
        </section>
      </main>
    </div>
  );
}
