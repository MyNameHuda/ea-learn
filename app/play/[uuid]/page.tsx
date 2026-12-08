import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getQuizByShareUuid,
  listQuizQuestions,
  getUserById,
  getUserSettings,
} from "@/lib/queries/data";
import { IconArrowRight, IconShield } from "@/components/Icon";
import { LogoMark } from "@/components/LogoMark";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ uuid: string }>;
}): Promise<Metadata> {
  const { uuid } = await params;
  const quiz = await getQuizByShareUuid(uuid);
  if (!quiz || quiz.status !== "ready") {
    return { title: "Kuis tidak ditemukan" };
  }
  const desc =
    quiz.description?.trim() ||
    `Kerjakan kuis latihan ${quiz.subject ? `${quiz.subject} ` : ""}(${quiz.ageRange}) langsung tanpa perlu bikin akun.`;
  return {
    title: quiz.title,
    description: desc,
    openGraph: {
      title: `${quiz.title} · EaLearn`,
      description: desc,
      type: "website",
      locale: "id_ID",
    },
    robots: { index: false, follow: false },
  };
}

export default async function PlayQuizPage({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const { uuid } = await params;
  const quiz = await getQuizByShareUuid(uuid);
  if (!quiz || quiz.status !== "ready") notFound();

  const [questions, creator, settings] = await Promise.all([
    listQuizQuestions(quiz.id),
    getUserById(quiz.userId),
    getUserSettings(quiz.userId),
  ]);

  const creatorLabel = settings.anonymousShare
    ? "Orang Tua"
    : (creator?.displayName ?? "Orang Tua");
  const pgCount = questions.filter((q) => q.type === "multiple_choice").length;
  const essayCount = questions.filter((q) => q.type === "essay").length;
  const estMinutes =
    quiz.estimatedMinutes ??
    Math.max(1, Math.ceil(pgCount * 1 + essayCount * 2.5));

  const compositionLabel =
    pgCount > 0 && essayCount > 0
      ? `${pgCount} PG · ${essayCount} Essay`
      : pgCount > 0
        ? `${pgCount} PG`
        : essayCount > 0
          ? `${essayCount} Essay`
          : "Belum ada soal";

  return (
    <div className="play-sky-page">
      <main
        className="animate-fade-in"
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 480,
          margin: "0 auto",
          padding: "36px 20px 44px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        {/* Crisp white emblem plate */}
        <div
          style={{
            width: 68,
            height: 68,
            borderRadius: 20,
            background: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 12px 28px rgba(0, 0, 0, 0.25)",
            marginBottom: 12,
          }}
        >
          <LogoMark size={42} />
        </div>
        <div
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 20,
            fontWeight: 800,
            color: "#ffffff",
            letterSpacing: "-0.02em",
            marginBottom: 22,
          }}
        >
          EaLearn
        </div>

        {/* Creator + subject pill */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "6px 14px",
            borderRadius: 999,
            background: "var(--sky-tile)",
            border: "1px solid var(--sky-border)",
            color: "var(--accent)",
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            marginBottom: 16,
          }}
        >
          DARI {creatorLabel.toUpperCase()}
          {quiz.subject ? ` · ${quiz.subject.toUpperCase()}` : ""}
        </div>

        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 28,
            fontWeight: 800,
            lineHeight: 1.25,
            color: "#ffffff",
            letterSpacing: "-0.02em",
            marginBottom: quiz.description?.trim() ? 10 : 24,
          }}
        >
          {quiz.title}
        </h1>

        {quiz.description?.trim() && (
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.6,
              color: "rgba(255, 255, 255, 0.82)",
              marginBottom: 24,
              maxWidth: 400,
            }}
          >
            {quiz.description.trim()}
          </p>
        )}

        {/* 3 night-sky stat tiles */}
        <div
          style={{
            width: "100%",
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 10,
            marginBottom: 20,
          }}
        >
          <div
            style={{
              background: "var(--sky-tile)",
              border: "1px solid var(--sky-border)",
              borderRadius: 16,
              padding: "14px 8px",
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 22,
                fontWeight: 800,
                color: "#ffffff",
                lineHeight: 1.15,
              }}
            >
              {questions.length} Soal
            </div>
            <div
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.78)",
                marginTop: 4,
                fontWeight: 600,
              }}
            >
              {compositionLabel}
            </div>
          </div>

          <div
            style={{
              background: "var(--sky-tile)",
              border: "1px solid var(--sky-border)",
              borderRadius: 16,
              padding: "14px 8px",
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 22,
                fontWeight: 800,
                color: "#ffffff",
                lineHeight: 1.15,
              }}
            >
              ±{estMinutes} Mnt
            </div>
            <div
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.78)",
                marginTop: 4,
                fontWeight: 600,
              }}
            >
              Estimasi
            </div>
          </div>

          <div
            style={{
              background: "var(--sky-tile)",
              border: "1px solid var(--sky-border)",
              borderRadius: 16,
              padding: "14px 8px",
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 18,
                fontWeight: 800,
                color: "#ffffff",
                lineHeight: 1.35,
              }}
            >
              {quiz.ageRange}
            </div>
            <div
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.78)",
                marginTop: 4,
                fontWeight: 600,
              }}
            >
              Target Usia
            </div>
          </div>
        </div>

        {/* Child safety trust card */}
        <div
          style={{
            width: "100%",
            background: "var(--sky-surface)",
            border: "1px solid var(--sky-border)",
            borderRadius: 16,
            padding: "14px 16px",
            display: "flex",
            alignItems: "flex-start",
            gap: 12,
            textAlign: "left",
            marginBottom: 24,
          }}
        >
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: "var(--sky-tile)",
              color: "var(--accent)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              marginTop: 2,
            }}
          >
            <IconShield size={18} />
          </span>
          <div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: "#ffffff",
                marginBottom: 2,
              }}
            >
              Tanpa Bikin Akun · Aman untuk Anak
            </div>
            <div
              style={{
                fontSize: 12,
                lineHeight: 1.5,
                color: "rgba(255, 255, 255, 0.78)",
              }}
            >
              Cukup ketik nama panggilanmu. Jawaban otomatis tersimpan di
              perangkat saat mengerjakan.
            </div>
          </div>
        </div>

        {/* Primary Warm Amber CTA */}
        {questions.length > 0 ? (
          <Link
            href={`/play/${uuid}/name`}
            style={{
              width: "100%",
              minHeight: 54,
              borderRadius: 16,
              background: "var(--accent)",
              color: "var(--accent-on-solid)",
              fontWeight: 800,
              fontSize: 16,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              boxShadow: "0 10px 24px rgba(0, 0, 0, 0.25)",
              transition: "transform 0.15s ease, background-color 0.15s ease",
            }}
          >
            <span>Mulai Sekarang</span>
            <IconArrowRight size={19} />
          </Link>
        ) : (
          <div
            style={{
              width: "100%",
              padding: "14px 16px",
              borderRadius: 14,
              background: "var(--sky-tile)",
              color: "rgba(255,255,255,0.85)",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            Kuis ini belum memiliki soal. Minta orang tua menambahkan soal
            terlebih dahulu.
          </div>
        )}

        <p
          style={{
            marginTop: 18,
            fontSize: 12,
            color: "rgba(255, 255, 255, 0.72)",
            lineHeight: 1.5,
          }}
        >
          Target lulus: {quiz.passThreshold}%
          {quiz.showExplanation ? " · Pembahasan tersedia di akhir kuis" : ""}
        </p>
      </main>
    </div>
  );
}
