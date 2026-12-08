// DELETE /api/quiz/[id]/delete: Delete a quiz
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getQuizById,
  deleteQuiz,
  listQuizQuestionImageUrls,
} from "@/lib/queries/data";
import { deleteCloudinaryImagesByUrls } from "@/lib/cloudinary";

export async function DELETE(
  _req: Request,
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

    const imageUrls = await listQuizQuestionImageUrls(id);
    await deleteQuiz(id);
    await deleteCloudinaryImagesByUrls(imageUrls);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[delete quiz]", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
