// POST /api/quiz/[id]/question/reorder: Persist question order
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  getQuizById,
  listQuizQuestions,
  reorderQuestions,
} from "@/lib/queries/data";

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1).max(50),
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

    const { id } = await params;
    const quiz = await getQuizById(id);
    if (!quiz) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (quiz.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const existing = await listQuizQuestions(id);
    const existingSet = new Set(existing.map((q) => q.id));
    if (
      parsed.data.orderedIds.length !== existing.length ||
      parsed.data.orderedIds.some((qid) => !existingSet.has(qid))
    ) {
      return NextResponse.json(
        { error: "Daftar soal tidak cocok dengan kuis ini" },
        { status: 400 },
      );
    }

    await reorderQuestions(id, parsed.data.orderedIds);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[reorder questions]", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
