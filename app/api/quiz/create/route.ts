// POST /api/quiz/create â€” Create new quiz (draft)
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { createQuiz } from "@/lib/queries/data";

const createSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  subject: z.string().trim().max(50).optional(),
  ageRange: z
    .string()
    .trim()
    .min(1, "Usia target anak wajib diisi")
    .max(30, "Usia target anak maksimal 30 karakter"),
  passThreshold: z.number().int().min(10).max(100).optional(),
  estimatedMinutes: z.number().int().min(1).max(180).nullable().optional(),
  showExplanation: z.boolean().optional(),
  shuffleQuestions: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const quiz = await createQuiz({
      userId: session.user.id,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      subject: parsed.data.subject ?? null,
      ageRange: parsed.data.ageRange,
      passThreshold: parsed.data.passThreshold,
      estimatedMinutes: parsed.data.estimatedMinutes ?? null,
      showExplanation: parsed.data.showExplanation,
      shuffleQuestions: parsed.data.shuffleQuestions,
    });

    return NextResponse.json({
      id: quiz.id,
      title: quiz.title,
      shareUuid: quiz.shareUuid,
    });
  } catch (e) {
    console.error("[create quiz]", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
