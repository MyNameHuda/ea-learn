// GET /api/play/fetch?attempt=xxx&q=N: Fetch question N for an attempt
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import {
  getAttemptById,
  listQuizQuestions,
  getAnswerByQ,
  getQuizById,
  listAnsweredQuestionIdsForAttempt,
} from "@/lib/queries/data";

function deterministicShuffle<T extends { id: string }>(items: T[], seed: string): T[] {
  return [...items].sort((a, b) => {
    const ha = createHash("sha256").update(`${seed}:${a.id}`).digest("hex");
    const hb = createHash("sha256").update(`${seed}:${b.id}`).digest("hex");
    return ha.localeCompare(hb);
  });
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const attemptId = url.searchParams.get("attempt");
    const qNumStr = url.searchParams.get("q");
    if (!attemptId || !qNumStr) {
      return NextResponse.json({ error: "Missing params" }, { status: 400 });
    }
    const qNum = parseInt(qNumStr, 10);
    if (!Number.isInteger(qNum) || qNum < 1) {
      return NextResponse.json({ error: "Invalid question number" }, { status: 400 });
    }

    const attempt = await getAttemptById(attemptId);
    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
    }
    if (attempt.status !== "in_progress") {
      return NextResponse.json({ done: true, attemptId });
    }

    const [rawQuestions, quiz, answeredIds] = await Promise.all([
      listQuizQuestions(attempt.quizId),
      getQuizById(attempt.quizId),
      listAnsweredQuestionIdsForAttempt(attemptId),
    ]);

    const questions = quiz?.shuffleQuestions
      ? deterministicShuffle(rawQuestions, attempt.id)
      : rawQuestions;

    const question = questions[qNum - 1];
    if (!question) {
      return NextResponse.json({ done: true, attemptId });
    }

    const prevAnswer = await getAnswerByQ(attemptId, question.id);
    const answeredSet = new Set(answeredIds);

    return NextResponse.json({
      done: false,
      attempt: {
        attemptId: attempt.id,
        quizTitle: quiz?.title ?? "",
        subject: quiz?.subject ?? null,
        ageRange: quiz?.ageRange ?? "",
        childName: attempt.childName,
        childAvatar: attempt.childAvatar ?? "blue",
        startedAt: attempt.startedAt,
        total: questions.length,
        passThreshold: quiz?.passThreshold ?? 70,
        estimatedMinutes: quiz?.estimatedMinutes ?? null,
      },
      questionStatuses: questions.map((q, idx) => ({
        num: idx + 1,
        questionId: q.id,
        type: q.type,
        answered: answeredSet.has(q.id),
      })),
      question: {
        questionId: question.id,
        type: question.type,
        prompt: question.prompt,
        options: question.options,
        points: question.points,
        imageUrl: question.imageUrl ?? null,
        multiAnswer:
          question.type === "multiple_choice" &&
          Array.isArray(question.correctAnswer) &&
          question.correctAnswer.length > 1,
      },
      previousAnswer: prevAnswer,
    });
  } catch (e) {
    console.error("[play fetch]", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
