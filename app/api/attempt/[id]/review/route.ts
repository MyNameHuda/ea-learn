// POST /api/attempt/[id]/review: Parent essay review
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  getAttemptById,
  getQuizById,
  getAnswerWithQuestionForAttempt,
} from "@/lib/queries/data";
import { reviewEssayAnswer } from "@/lib/grading";

const schema = z.object({
  answerId: z.string().min(1),
  finalScore: z.number().int().min(0),
  parentComment: z.string().max(500).nullable().optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const attempt = await getAttemptById((await params).id);
    if (!attempt) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const quiz = await getQuizById(attempt.quizId);
    if (!quiz || quiz.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    // Verify that the target answer actually belongs to this attempt (prevents IDOR)
    // and check the question's max points before applying the review.
    const target = await getAnswerWithQuestionForAttempt(
      attempt.id,
      parsed.data.answerId,
    );
    if (!target) {
      return NextResponse.json(
        { error: "Jawaban tidak ditemukan pada attempt ini" },
        { status: 404 },
      );
    }

    if (parsed.data.finalScore > target.question.points) {
      return NextResponse.json(
        {
          error: `Nilai maksimal untuk soal ini adalah ${target.question.points}`,
        },
        { status: 400 },
      );
    }

    const result = await reviewEssayAnswer(
      parsed.data.answerId,
      parsed.data.finalScore,
      parsed.data.parentComment ?? null,
      attempt.id,
    );

    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    console.error("[review essay]", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
