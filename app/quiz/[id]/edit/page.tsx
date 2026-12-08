import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getQuizById, listQuizQuestions } from "@/lib/queries/data";
import { QuizEditor, type QuizQuestion } from "@/components/QuizEditor";

export default async function QuizEditPage({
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

  const rawQuestions = await listQuizQuestions(id);
  const initialQuestions: QuizQuestion[] = rawQuestions.map((q) => ({
    id: q.id,
    type: q.type,
    prompt: q.prompt,
    options: q.options ?? undefined,
    correctAnswer: q.correctAnswer ?? undefined,
    keywords: q.keywords ?? undefined,
    keywordWeights: q.keywordWeights ?? undefined,
    imageUrl: q.imageUrl ?? null,
    explanation: q.explanation ?? null,
    points: q.points,
    orderIndex: q.orderIndex,
  }));

  return (
    <QuizEditor
      quiz={{
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        subject: quiz.subject,
        ageRange: quiz.ageRange,
        status: quiz.status,
        shareUuid: quiz.shareUuid,
        passThreshold: quiz.passThreshold,
        estimatedMinutes: quiz.estimatedMinutes,
        showExplanation: quiz.showExplanation,
        shuffleQuestions: quiz.shuffleQuestions,
      }}
      initialQuestions={initialQuestions}
    />
  );
}
