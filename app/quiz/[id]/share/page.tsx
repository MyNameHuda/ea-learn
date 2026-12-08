import { redirect, notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import {
  getQuizById,
  listQuizQuestions,
  getUserSettings,
} from "@/lib/queries/data";
import ShareActions from "@/components/ShareActions";
import { QuizQrCard } from "@/components/QuizQrCard";
import { PublishButton } from "@/components/PublishButton";
import {
  IconArrowLeft,
  IconClock,
  IconExternalLink,
  IconShield,
} from "@/components/Icon";

export default async function ShareQuizPage({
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

  const [questions, settings] = await Promise.all([
    listQuizQuestions(quiz.id),
    getUserSettings(session.user.id),
  ]);

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto =
    h.get("x-forwarded-proto") ??
    (host?.startsWith("localhost") ? "http" : "https");
  const inferredOrigin = host ? `${proto}://${host}` : null;
  const baseUrl = (
    process.env.NEXTAUTH_URL ||
    inferredOrigin ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");
  const shareLink = `${baseUrl}/play/${quiz.shareUuid}`;

  const isDraft = quiz.status !== "ready";

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <header className="editor-toolbar no-print">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link
            href={`/quiz/${quiz.id}`}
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
            Detail Kuis
          </Link>
          <span style={{ width: 1, height: 20, background: "var(--border)" }} aria-hidden="true" />
          <strong style={{ fontFamily: "var(--font-display)", fontSize: 15 }}>
            Bagikan Kuis &amp; QR Code
          </strong>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            className={`t-tag ${isDraft ? "" : "success"}`}
            style={{ borderRadius: 999, padding: "5px 12px" }}
          >
            {isDraft ? "Draft" : "● Published"}
          </span>
          {!isDraft && (
            <Link
              href={`/play/${quiz.shareUuid}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-sm hidden sm:inline-flex"
              style={{ width: "auto", minWidth: 0, padding: "7px 14px", fontSize: 13 }}
            >
              <IconExternalLink size={14} />
              Pratinjau Layar Anak
            </Link>
          )}
        </div>
      </header>

      <main
        className="animate-fade-in"
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 1120,
          margin: "0 auto",
          padding: "28px 16px 48px",
        }}
      >
        {isDraft ? (
          <div
            className="card"
            style={{
              maxWidth: 520,
              margin: "32px auto",
              padding: 32,
              borderRadius: 24,
              border: "1px solid var(--border-soft)",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 14,
            }}
          >
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 999,
                background: "var(--accent-soft)",
                color: "var(--accent-ink)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IconClock size={32} />
            </div>
            <h1 className="h-title" style={{ margin: 0 }}>
              Kuis Belum Dipublish
            </h1>
            <p className="t-muted" style={{ margin: 0, maxWidth: 380 }}>
              Link dan QR Code anak baru aktif setelah kuis dipublish. Pastikan
              soal sudah lengkap, lalu klik tombol di bawah.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginTop: 8 }}>
              <PublishButton quizId={quiz.id} status={quiz.status} label="Publish Kuis Sekarang" />
              <Link
                href={`/quiz/${quiz.id}/edit`}
                className="btn btn-outline"
                style={{ width: "auto" }}
              >
                Periksa Soal Dulu
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="no-print" style={{ marginBottom: 20 }}>
              <h1
                className="h-title"
                style={{ margin: "0 0 4px", fontSize: 24 }}
              >
                Kuis siap dishare!
              </h1>
              <p className="t-muted" style={{ margin: 0, fontSize: 14 }}>
                Minta anak scan QR Code di sebelah kiri atau kirim link kuis
                langsung melalui pesan.
              </p>
            </div>
            <div className="share-grid-2">
            {/* Left: Real Scannable QR Code Card */}
            <QuizQrCard
              shareUrl={shareLink}
              title={quiz.title}
              subject={quiz.subject}
              ageRange={quiz.ageRange}
              questionCount={questions.length}
            />

            {/* Right: Link, Channels & Privacy Status */}
            <div className="no-print" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <ShareActions shareUrl={shareLink} title={quiz.title} />

              {/* Privacy Status Card (anonymousShare) */}
              <div
                className="card"
                style={{
                  padding: 20,
                  borderRadius: 16,
                  border: settings.anonymousShare
                    ? "1.5px solid var(--success-border)"
                    : "1px solid var(--border-soft)",
                  background: settings.anonymousShare ? "var(--success-soft)" : "var(--card)",
                  boxShadow: "none",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span
                    className={`t-tag ${settings.anonymousShare ? "success" : ""}`}
                    style={{ borderRadius: 999, padding: "4px 10px" }}
                  >
                    <IconShield size={12} />
                    {settings.anonymousShare ? "Privasi Anonim Aktif" : "Nama Pembuat Ditampilkan"}
                  </span>
                  <strong style={{ fontSize: 14, color: "var(--text)" }}>
                    Mode Berbagi Anonim (anonymousShare)
                  </strong>
                </div>
                <p style={{ margin: 0, fontSize: 13, color: "var(--text-soft)", lineHeight: 1.55 }}>
                  {settings.anonymousShare
                    ? 'Nama akunmu disembunyikan di halaman kuis anak — anak hanya melihat label "Dari Orang Tua".'
                    : "Nama tampilan akunmu tampil di halaman pembuka kuis anak. Kamu bisa menyembunyikannya kapan saja."}
                </p>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                    paddingTop: 4,
                  }}
                >
                  <Link
                    href="/profile/privasi"
                    style={{ fontSize: 13, fontWeight: 700, color: "var(--primary)" }}
                  >
                    Atur Privasi Berbagi →
                  </Link>
                  <PublishButton
                    quizId={quiz.id}
                    status={quiz.status}
                    variant="ghost"
                    label="Jadikan Draft (Unpublish)"
                  />
                </div>
              </div>
            </div>
          </div>
          </>
        )}
      </main>
    </div>
  );
}
