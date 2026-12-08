/**
 * Data access layer: CRUD operations for all entities.
 * Wraps raw SQL with type-safe inputs/outputs.
 */

import { allRows, getRow, runSql, cuid, shareToken, now, type SQLInputValue } from "@/lib/db";
import {
  type UserRow,
  type ChildRow,
  type QuizRow,
  type QuestionRow,
  type AttemptRow,
  type AgeRange,
  type QuestionType,
  mapUser,
  mapChild,
  mapQuiz,
  mapQuestion,
  mapAttempt,
} from "@/lib/queries";

// =====================================================
// USERS
// =====================================================

export async function getUserById(id: string): Promise<UserRow | null> {
  const row = await getRow<Record<string, unknown>>(`SELECT * FROM users WHERE id = ?`, [id]);
  return row ? mapUser(row) : null;
}

export async function getUserByEmail(email: string): Promise<UserRow | null> {
  const row = await getRow<Record<string, unknown>>(
    `SELECT * FROM users WHERE email = ?`,
    [email.toLowerCase().trim()],
  );
  return row ? mapUser(row) : null;
}

export async function createUser(data: {
  email: string;
  passwordHash: string;
  displayName: string;
  authProvider?: string;
  emailVerified?: boolean;
}): Promise<UserRow> {
  const id = cuid();
  const nowIso = now();
  await runSql(
    `INSERT INTO users (id, email, password_hash, display_name, email_verified, auth_provider, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.email.toLowerCase().trim(),
      data.passwordHash,
      data.displayName,
      data.emailVerified ? 1 : 0,
      data.authProvider ?? "email",
      nowIso,
      nowIso,
    ],
  );
  /* Was `return getUserById(id)!`. The non-null assertion was there because
     the SQLite version was synchronous and could not return a Promise, with
     pg the call is async, and `!` on a Promise is both a lie and the reason
     TypeScript rejects the assignment to a UserRow return type. */
  return (await getUserById(id)) as UserRow;
}

// =====================================================
// CHILDREN
// =====================================================

export async function listChildren(userId: string): Promise<ChildRow[]> {
  const rows = await allRows<Record<string, unknown>>(
    `SELECT * FROM children WHERE user_id = ? ORDER BY created_at ASC`,
    [userId],
  );
  return rows.map(mapChild);
}

// =====================================================
// QUIZZES
// =====================================================

export async function listQuizzes(userId: string): Promise<QuizRow[]> {
  const rows = await allRows<Record<string, unknown>>(
    `SELECT * FROM quizzes WHERE user_id = ? ORDER BY updated_at DESC`,
    [userId],
  );
  return rows.map(mapQuiz);
}

export type QuizWithStatsRow = QuizRow & {
  questionCount: number;
  attemptCount: number;
  avgPct: number | null;
  passCount: number;
  gradedCount: number;
  pendingEssayCount: number;
};

/**
 * Single-query dashboard listing: fetches all quizzes for a parent along with
 * question, attempt, score, and pending essay review counts.
 */
export async function listQuizzesWithStats(userId: string): Promise<QuizWithStatsRow[]> {
  const rows = await allRows<Record<string, unknown>>(
    `SELECT q.*,
            (SELECT COUNT(*) FROM questions qs WHERE qs.quiz_id = q.id) AS question_count,
            (SELECT COUNT(*) FROM attempts a WHERE a.quiz_id = q.id AND a.submitted_at IS NOT NULL) AS attempt_count,
            (SELECT COUNT(*) FROM attempts a WHERE a.quiz_id = q.id AND a.status = 'graded') AS graded_count,
            (SELECT AVG(CAST(a.total_score AS REAL) / NULLIF(a.max_score, 0) * 100)
               FROM attempts a WHERE a.quiz_id = q.id AND a.status = 'graded') AS avg_pct,
            (SELECT COUNT(*) FROM attempts a
              WHERE a.quiz_id = q.id AND a.status = 'graded'
                AND CAST(a.total_score AS REAL) / NULLIF(a.max_score, 0) * 100 >= COALESCE(q.pass_threshold, 70)) AS pass_count,
            (SELECT COUNT(*) FROM answers ans
               JOIN attempts a ON a.id = ans.attempt_id
               JOIN questions qs ON qs.id = ans.question_id
              WHERE a.quiz_id = q.id
                AND a.submitted_at IS NOT NULL
                AND qs.type = 'essay'
                AND ans.final_score IS NULL) AS pending_essay_count
     FROM quizzes q
     WHERE q.user_id = ?
     ORDER BY q.updated_at DESC`,
    [userId],
  );
  return rows.map((r) => ({
    ...mapQuiz(r),
    questionCount: Number(r.question_count ?? 0),
    attemptCount: Number(r.attempt_count ?? 0),
    gradedCount: Number(r.graded_count ?? 0),
    avgPct: r.avg_pct != null ? Math.round(Number(r.avg_pct)) : null,
    passCount: Number(r.pass_count ?? 0),
    pendingEssayCount: Number(r.pending_essay_count ?? 0),
  }));
}

export type ParentSidebarSummary = {
  pendingEssayCount: number;
  firstPending: {
    attemptId: string;
    quizId: string;
    quizTitle: string;
    childName: string;
  } | null;
  childrenProgress: Array<{
    name: string;
    avgPct: number | null;
    attemptCount: number;
  }>;
};

export async function getParentSidebarSummary(userId: string): Promise<ParentSidebarSummary> {
  const [pendingRows, childRows] = await Promise.all([
    allRows<Record<string, unknown>>(
      `SELECT a.id AS attempt_id, q.id AS quiz_id, q.title AS quiz_title, a.child_name,
              COUNT(ans.id) AS pending_count
         FROM answers ans
         JOIN attempts a ON a.id = ans.attempt_id
         JOIN quizzes q ON q.id = a.quiz_id
         JOIN questions qs ON qs.id = ans.question_id
        WHERE q.user_id = ?
          AND a.submitted_at IS NOT NULL
          AND qs.type = 'essay'
          AND ans.final_score IS NULL
        GROUP BY a.id, q.id, q.title, a.child_name, a.submitted_at
        ORDER BY a.submitted_at DESC`,
      [userId],
    ),
    allRows<Record<string, unknown>>(
      `SELECT a.child_name,
              COUNT(*) AS attempt_count,
              AVG(CASE WHEN a.status = 'graded' AND a.max_score > 0
                       THEN CAST(a.total_score AS REAL) / a.max_score * 100
                       ELSE NULL END) AS avg_pct
         FROM attempts a
         JOIN quizzes q ON q.id = a.quiz_id
        WHERE q.user_id = ? AND a.submitted_at IS NOT NULL
        GROUP BY a.child_name
        ORDER BY MAX(a.submitted_at) DESC
        LIMIT 6`,
      [userId],
    ),
  ]);

  const pendingEssayCount = pendingRows.reduce(
    (sum, r) => sum + Number(r.pending_count ?? 0),
    0,
  );
  const first = pendingRows[0];

  return {
    pendingEssayCount,
    firstPending: first
      ? {
          attemptId: first.attempt_id as string,
          quizId: first.quiz_id as string,
          quizTitle: first.quiz_title as string,
          childName: first.child_name as string,
        }
      : null,
    childrenProgress: childRows.map((r) => ({
      name: r.child_name as string,
      attemptCount: Number(r.attempt_count ?? 0),
      avgPct: r.avg_pct != null ? Math.round(Number(r.avg_pct)) : null,
    })),
  };
}

export type ParentAnalyticsAttempt = {
  id: string;
  quizId: string;
  quizTitle: string;
  subject: string | null;
  ageRange: string;
  childName: string;
  totalScore: number | null;
  maxScore: number;
  pct: number | null;
  passThreshold: number;
  status: string;
  submittedAt: string | null;
  pendingEssays: number;
};

export async function listParentAnalyticsAttempts(
  userId: string,
): Promise<ParentAnalyticsAttempt[]> {
  const rows = await allRows<Record<string, unknown>>(
    `SELECT a.id, a.quiz_id, q.title AS quiz_title, q.subject, q.age_range,
            COALESCE(q.pass_threshold, 70) AS pass_threshold,
            a.child_name, a.total_score, a.max_score, a.status, a.submitted_at,
            (SELECT COUNT(*) FROM answers ans
               JOIN questions qs ON qs.id = ans.question_id
              WHERE ans.attempt_id = a.id
                AND qs.type = 'essay'
                AND ans.final_score IS NULL) AS pending_essays
       FROM attempts a
       JOIN quizzes q ON q.id = a.quiz_id
      WHERE q.user_id = ? AND a.submitted_at IS NOT NULL
      ORDER BY a.submitted_at DESC`,
    [userId],
  );
  return rows.map((r) => {
    const total = r.total_score != null ? Number(r.total_score) : null;
    const max = Number(r.max_score ?? 0);
    const pct = total != null && max > 0 ? Math.round((total / max) * 100) : null;
    return {
      id: r.id as string,
      quizId: r.quiz_id as string,
      quizTitle: r.quiz_title as string,
      subject: (r.subject as string) ?? null,
      ageRange: r.age_range as string,
      childName: r.child_name as string,
      totalScore: total,
      maxScore: max,
      pct,
      passThreshold: Number(r.pass_threshold ?? 70),
      status: r.status as string,
      submittedAt: (r.submitted_at as string) ?? null,
      pendingEssays: Number(r.pending_essays ?? 0),
    };
  });
}

export async function listQuizQuestionImageUrls(quizId: string): Promise<string[]> {
  const rows = await allRows<{ image_url: string }>(
    `SELECT image_url FROM questions WHERE quiz_id = ? AND image_url IS NOT NULL`,
    [quizId],
  );
  return rows.map((r) => r.image_url);
}

export async function listUserQuestionImageUrls(userId: string): Promise<string[]> {
  const rows = await allRows<{ image_url: string }>(
    `SELECT qs.image_url
     FROM questions qs
     JOIN quizzes q ON q.id = qs.quiz_id
     WHERE q.user_id = ? AND qs.image_url IS NOT NULL`,
    [userId],
  );
  return rows.map((r) => r.image_url);
}

export async function getQuizById(id: string): Promise<QuizRow | null> {
  const row = await getRow<Record<string, unknown>>(
    `SELECT * FROM quizzes WHERE id = ?`,
    [id],
  );
  return row ? mapQuiz(row) : null;
}

export async function getQuizByShareUuid(shareUuid: string): Promise<QuizRow | null> {
  const row = await getRow<Record<string, unknown>>(
    `SELECT * FROM quizzes WHERE share_uuid = ?`,
    [shareUuid],
  );
  return row ? mapQuiz(row) : null;
}

export async function listQuizQuestions(quizId: string): Promise<QuestionRow[]> {
  const rows = await allRows<Record<string, unknown>>(
    `SELECT * FROM questions WHERE quiz_id = ? ORDER BY order_index ASC`,
    [quizId],
  );
  return rows.map(mapQuestion);
}

export async function getQuizStats(
  quizId: string,
): Promise<{ questions: number; attempts: number }> {
  const qRow = await getRow<{ c: number }>(
    `SELECT COUNT(*) as c FROM questions WHERE quiz_id = ?`,
    [quizId],
  );
  const aRow = await getRow<{ c: number }>(
    `SELECT COUNT(*) as c FROM attempts WHERE quiz_id = ?`,
    [quizId],
  );
  return {
    questions: qRow?.c ?? 0,
    attempts: aRow?.c ?? 0,
  };
}

// =====================================================
// ATTEMPTS
// =====================================================

export async function listAttempts(quizId: string): Promise<AttemptRow[]> {
  const rows = await allRows<Record<string, unknown>>(
    // COALESCE so an attempt still in progress (submitted_at NULL) still sorts
    // by when the child started it, instead of collapsing to one arbitrary
    // position at the top or bottom of the timeline.
    `SELECT * FROM attempts
     WHERE quiz_id = ?
     ORDER BY COALESCE(submitted_at, started_at) DESC`,
    [quizId],
  );
  return rows.map(mapAttempt);
}

export async function getAttemptStats(
  quizId: string,
): Promise<{ total: number; avgScore: number | null; maxScore: number }> {
  const totalRow = await getRow<{ c: number }>(
    `SELECT COUNT(*) as c FROM attempts WHERE quiz_id = ?`,
    [quizId],
  );
  const avgRow = await getRow<{ a: number | null }>(
    `SELECT AVG(CAST(total_score AS REAL) / NULLIF(max_score, 0) * 100) as a
     FROM attempts WHERE quiz_id = ? AND status = 'graded'`,
    [quizId],
  );
  const maxRow = await getRow<{ s: number | null }>(
    `SELECT SUM(points) as s FROM questions WHERE quiz_id = ?`,
    [quizId],
  );

  return {
    total: totalRow?.c ?? 0,
    avgScore: avgRow?.a != null ? Math.round(avgRow.a) : null,
    maxScore: maxRow?.s ?? 0,
  };
}

/**
 * Per-attempt answer tally for the results timeline.
 *
 * Correctness is read off the grade already stored on each answer rather than
 * re-comparing the selected indices to the correct ones in SQL, JSON arrays
 * are not comparable in SQLite, and the grader has already done the work.
 * `final_score` wins over `auto_score` because a parent may have overridden an
 * essay after auto-grading.
 */
export type AttemptBreakdown = {
  attemptId: string;
  answered: number;
  correct: number;
};

export async function getQuizAttemptBreakdowns(quizId: string): Promise<AttemptBreakdown[]> {
  return (await allRows<Record<string, unknown>>(
    `SELECT a.attempt_id AS attempt_id,
            COUNT(*) AS answered,
            SUM(CASE WHEN COALESCE(a.final_score, a.auto_score, 0) > 0
                     THEN 1 ELSE 0 END) AS correct
     FROM answers a
     JOIN attempts t ON t.id = a.attempt_id
     WHERE t.quiz_id = ?
     GROUP BY a.attempt_id`,
    [quizId],
  )).map((r) => ({
    attemptId: r.attempt_id as string,
    answered: Number(r.answered ?? 0),
    correct: Number(r.correct ?? 0),
  }));
}

/**
 * How each question fared across every attempt on the quiz.
 *
 * This is the "soal mana yang paling sering dikeluarin" signal, a parent with
 * 2 attempts learns nothing from a score total, but immediately sees that one
 * specific question is the sticking point. Questions never attempted are kept
 * with answered = 0 rather than dropped.
 */
export type QuestionPerformance = {
  questionId: string;
  prompt: string;
  type: string;
  points: number;
  orderIndex: number;
  answered: number;
  correct: number;
};

export async function getQuizQuestionPerformance(quizId: string): Promise<QuestionPerformance[]> {
  return (await allRows<Record<string, unknown>>(
    `SELECT q.id AS question_id,
            q.prompt,
            q.type,
            q.points,
            q.order_index AS order_index,
            COUNT(a.question_id) AS answered,
            COALESCE(SUM(CASE WHEN COALESCE(a.final_score, a.auto_score, 0) > 0
                              THEN 1 ELSE 0 END), 0) AS correct
     FROM questions q
     LEFT JOIN (
       SELECT ans.question_id, ans.final_score, ans.auto_score
       FROM answers ans
       JOIN attempts t ON t.id = ans.attempt_id
       WHERE t.quiz_id = ? AND t.submitted_at IS NOT NULL
     ) a ON a.question_id = q.id
     WHERE q.quiz_id = ?
     GROUP BY q.id
     ORDER BY q.order_index`,
    [quizId, quizId],
  )).map((r) => ({
    questionId: r.question_id as string,
    prompt: r.prompt as string,
    type: r.type as string,
    points: Number(r.points ?? 0),
    orderIndex: Number(r.order_index ?? 0),
    answered: Number(r.answered ?? 0),
    correct: Number(r.correct ?? 0),
  }));
}

/**
 * Per-quiz results rollup for the /hasil overview, the page the topbar's
 * "Hasil" item was pointing at. That link used to be `/dashboard#hasil`, an
 * anchor that exists nowhere in the app, so the topbar item led nowhere.
 *
 * One query for the whole list: the overview would otherwise fan out into
 * listAttempts + getAttemptStats per quiz.
 */
export type QuizResultRollup = {
  id: string;
  title: string;
  subject: string | null;
  ageRange: string;
  status: string;
  passThreshold: number;
  attempts: number;
  gradedCount: number;
  pendingEssayCount: number;
  latestChild: string | null;
  latestPct: number | null;
  latestAt: string | null;
  avgPct: number | null;
  passCount: number;
};

export async function listQuizResultsRollup(userId: string): Promise<QuizResultRollup[]> {
  const rows = await allRows<Record<string, unknown>>(
    `SELECT q.id, q.title, q.subject, q.age_range, q.status,
            COALESCE(q.pass_threshold, 70) AS pass_threshold,
            (SELECT COUNT(*) FROM attempts a
              WHERE a.quiz_id = q.id AND a.submitted_at IS NOT NULL) AS attempts,
            (SELECT COUNT(*) FROM attempts a
              WHERE a.quiz_id = q.id AND a.status = 'graded') AS graded_count,
            (SELECT COUNT(*) FROM answers ans
               JOIN attempts a ON a.id = ans.attempt_id
               JOIN questions qs ON qs.id = ans.question_id
              WHERE a.quiz_id = q.id
                AND a.submitted_at IS NOT NULL
                AND qs.type = 'essay'
                AND ans.final_score IS NULL) AS pending_essay_count,
            (SELECT a.child_name FROM attempts a
              WHERE a.quiz_id = q.id AND a.submitted_at IS NOT NULL
              ORDER BY a.submitted_at DESC LIMIT 1) AS latest_child,
            (SELECT a.submitted_at FROM attempts a
              WHERE a.quiz_id = q.id AND a.submitted_at IS NOT NULL
              ORDER BY a.submitted_at DESC LIMIT 1) AS latest_at,
            (SELECT CAST(a.total_score AS REAL) / NULLIF(a.max_score, 0) * 100
              FROM attempts a
              WHERE a.quiz_id = q.id AND a.submitted_at IS NOT NULL
              ORDER BY a.submitted_at DESC LIMIT 1) AS latest_pct,
            (SELECT AVG(CAST(a.total_score AS REAL) / NULLIF(a.max_score, 0) * 100)
              FROM attempts a
              WHERE a.quiz_id = q.id AND a.status = 'graded') AS avg_pct,
            (SELECT COUNT(*) FROM attempts a
              WHERE a.quiz_id = q.id AND a.status = 'graded'
                AND CAST(a.total_score AS REAL) / NULLIF(a.max_score, 0) * 100 >= COALESCE(q.pass_threshold, 70)) AS pass_count
     FROM quizzes q
     WHERE q.user_id = ?
     ORDER BY CASE WHEN (SELECT MAX(a.submitted_at) FROM attempts a
                         WHERE a.quiz_id = q.id) IS NULL THEN 1 ELSE 0 END,
              (SELECT MAX(a.submitted_at) FROM attempts a
               WHERE a.quiz_id = q.id) DESC,
              q.updated_at DESC`,
    [userId],
  );

  return rows.map((r) => ({
    id: r.id as string,
    title: r.title as string,
    subject: (r.subject as string) ?? null,
    ageRange: r.age_range as string,
    status: r.status as string,
    passThreshold: Number(r.pass_threshold ?? 70),
    attempts: Number(r.attempts ?? 0),
    gradedCount: Number(r.graded_count ?? 0),
    pendingEssayCount: Number(r.pending_essay_count ?? 0),
    latestChild: (r.latest_child as string) ?? null,
    latestPct: r.latest_pct != null ? Math.round(Number(r.latest_pct)) : null,
    latestAt: (r.latest_at as string) ?? null,
    avgPct: r.avg_pct != null ? Math.round(Number(r.avg_pct)) : null,
    passCount: Number(r.pass_count ?? 0),
  }));
}

// =====================================================
// CHILD MANAGEMENT
// =====================================================

export async function createChild(data: {
  userId: string;
  name: string;
  ageRange: AgeRange;
  subjects?: string[];
}): Promise<ChildRow> {
  const id = cuid();
  const subjects = data.subjects ? JSON.stringify(data.subjects) : null;
  await runSql(
    `INSERT INTO children (id, user_id, name, age_range, subjects, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, data.userId, data.name, data.ageRange, subjects, now()],
  );
  const row = await getRow<Record<string, unknown>>("SELECT * FROM children WHERE id = ?", [id]);
  return mapChild(row!);
}

// =====================================================
// QUIZ CRUD (full)
// =====================================================

export async function createQuiz(data: {
  userId: string;
  title: string;
  description?: string | null;
  subject?: string | null;
  ageRange: AgeRange;
  passThreshold?: number;
  estimatedMinutes?: number | null;
  showExplanation?: boolean;
  shuffleQuestions?: boolean;
}): Promise<QuizRow> {
  const id = cuid();
  const shareUuid = shareToken();
  const nowIso = now();
  await runSql(
    `INSERT INTO quizzes (
       id, user_id, share_uuid, title, description, subject, age_range, status,
       pass_threshold, estimated_minutes, show_explanation, shuffle_questions,
       created_at, updated_at
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.userId,
      shareUuid,
      data.title,
      data.description ?? null,
      data.subject ?? null,
      data.ageRange,
      data.passThreshold ?? 70,
      data.estimatedMinutes ?? null,
      data.showExplanation === false ? 0 : 1,
      data.shuffleQuestions ? 1 : 0,
      nowIso,
      nowIso,
    ],
  );
  return (await getQuizById(id)) as QuizRow;
}

export async function updateQuiz(
  id: string,
  data: {
    title?: string;
    description?: string | null;
    subject?: string | null;
    ageRange?: AgeRange;
    passThreshold?: number;
    estimatedMinutes?: number | null;
    showExplanation?: boolean;
    shuffleQuestions?: boolean;
  },
) {
  const updates: string[] = [];
  const params: SQLInputValue[] = [];

  if (data.title !== undefined) {
    updates.push("title = ?");
    params.push(data.title);
  }
  if (data.description !== undefined) {
    updates.push("description = ?");
    params.push(data.description);
  }
  if (data.subject !== undefined) {
    updates.push("subject = ?");
    params.push(data.subject);
  }
  if (data.ageRange !== undefined) {
    updates.push("age_range = ?");
    params.push(data.ageRange);
  }
  if (data.passThreshold !== undefined) {
    updates.push("pass_threshold = ?");
    params.push(data.passThreshold);
  }
  if (data.estimatedMinutes !== undefined) {
    updates.push("estimated_minutes = ?");
    params.push(data.estimatedMinutes);
  }
  if (data.showExplanation !== undefined) {
    updates.push("show_explanation = ?");
    params.push(data.showExplanation ? 1 : 0);
  }
  if (data.shuffleQuestions !== undefined) {
    updates.push("shuffle_questions = ?");
    params.push(data.shuffleQuestions ? 1 : 0);
  }

  if (updates.length === 0) return;
  updates.push("updated_at = ?");
  params.push(now());
  params.push(id);

  await runSql(
    `UPDATE quizzes SET ${updates.join(", ")} WHERE id = ?`,
    params,
  );
}

export async function publishQuiz(id: string) {
  await runSql(
    `UPDATE quizzes SET status = 'ready', published_at = ?, updated_at = ? WHERE id = ?`,
    [now(), now(), id],
  );
}

export async function unpublishQuiz(id: string) {
  await runSql(
    `UPDATE quizzes SET status = 'draft', published_at = NULL, updated_at = ? WHERE id = ?`,
    [now(), id],
  );
}

export async function deleteQuiz(id: string) {
  await runSql(`DELETE FROM quizzes WHERE id = ?`, [id]);
}

// =====================================================
// QUESTIONS CRUD
// =====================================================

export async function addQuestion(data: {
  quizId: string;
  type: QuestionType;
  prompt: string;
  options?: string[] | null;
  correctAnswer?: number[] | null;
  keywords?: string[] | null;
  keywordWeights?: number[] | null;
  imageUrl?: string | null;
  explanation?: string | null;
  points?: number;
}): Promise<QuestionRow> {
  const id = cuid();
  const maxRow = await getRow<{ m: number }>(
    "SELECT COALESCE(MAX(order_index), 0) AS m FROM questions WHERE quiz_id = ?",
    [data.quizId],
  );
  const orderIndex = Number(maxRow?.m ?? 0) + 1;

  await runSql(
    `INSERT INTO questions (id, quiz_id, order_index, type, prompt, options, correct_answer, keywords, keyword_weights, image_url, explanation, points)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.quizId,
      orderIndex,
      data.type,
      data.prompt,
      data.options ? JSON.stringify(data.options) : null,
      data.correctAnswer ? JSON.stringify(data.correctAnswer) : null,
      data.keywords ? JSON.stringify(data.keywords) : null,
      data.keywordWeights ? JSON.stringify(data.keywordWeights) : null,
      data.imageUrl ?? null,
      data.explanation ?? null,
      data.points ?? 10,
    ],
  );

  // touch updated_at on quiz
  await runSql(`UPDATE quizzes SET updated_at = ? WHERE id = ?`, [now(), data.quizId]);

  const row = await getRow<Record<string, unknown>>(
    "SELECT * FROM questions WHERE id = ?",
    [id],
  );
  return mapQuestion(row!);
}

export async function getQuestionById(id: string): Promise<QuestionRow | null> {
  const row = await getRow<Record<string, unknown>>(
    `SELECT * FROM questions WHERE id = ?`,
    [id],
  );
  return row ? mapQuestion(row) : null;
}

export async function updateQuestion(
  id: string,
  data: {
    type?: QuestionType;
    prompt?: string;
    options?: string[] | null;
    correctAnswer?: number[] | null;
    keywords?: string[] | null;
    keywordWeights?: number[] | null;
    imageUrl?: string | null;
    explanation?: string | null;
    points?: number;
  },
) {
  const updates: string[] = [];
  const params: SQLInputValue[] = [];
  if (data.type !== undefined) {
    updates.push("type = ?");
    params.push(data.type);
  }
  if (data.prompt !== undefined) {
    updates.push("prompt = ?");
    params.push(data.prompt);
  }
  if (data.options !== undefined) {
    updates.push("options = ?");
    params.push(data.options ? JSON.stringify(data.options) : null);
  }
  if (data.correctAnswer !== undefined) {
    updates.push("correct_answer = ?");
    params.push(data.correctAnswer ? JSON.stringify(data.correctAnswer) : null);
  }
  if (data.keywords !== undefined) {
    updates.push("keywords = ?");
    params.push(data.keywords ? JSON.stringify(data.keywords) : null);
  }
  if (data.keywordWeights !== undefined) {
    updates.push("keyword_weights = ?");
    params.push(data.keywordWeights ? JSON.stringify(data.keywordWeights) : null);
  }
  if (data.imageUrl !== undefined) {
    updates.push("image_url = ?");
    params.push(data.imageUrl || null);
  }
  if (data.explanation !== undefined) {
    updates.push("explanation = ?");
    params.push(data.explanation || null);
  }
  if (data.points !== undefined) {
    updates.push("points = ?");
    params.push(data.points);
  }
  if (updates.length === 0) return;
  await runSql(`UPDATE questions SET ${updates.join(", ")} WHERE id = ?`, [...params, id]);
  // Touch parent quiz
  await runSql(
    `UPDATE quizzes SET updated_at = ? WHERE id = (SELECT quiz_id FROM questions WHERE id = ?)`,
    [now(), id],
  );
}

export async function reorderQuestions(quizId: string, orderedIds: string[]) {
  for (let i = 0; i < orderedIds.length; i++) {
    await runSql(
      `UPDATE questions SET order_index = ? WHERE id = ? AND quiz_id = ?`,
      [i + 1, orderedIds[i], quizId],
    );
  }
  await runSql(`UPDATE quizzes SET updated_at = ? WHERE id = ?`, [now(), quizId]);
}

export async function deleteQuestion(id: string) {
  const quizId = (await getRow<{ quiz_id: string }>(
    `SELECT quiz_id FROM questions WHERE id = ?`,
    [id],
  ))?.quiz_id;
  await runSql(`DELETE FROM questions WHERE id = ?`, [id]);
  if (quizId) {
    // Re-sequence remaining order_index values (1..N) so deleting a middle
    // question never leaves gaps or causes duplicate indices on future adds.
    await runSql(
      `WITH numbered AS (
         SELECT id, ROW_NUMBER() OVER (ORDER BY order_index ASC, id ASC) AS rn
         FROM questions
         WHERE quiz_id = ?
       )
       UPDATE questions q
       SET order_index = numbered.rn
       FROM numbered
       WHERE q.id = numbered.id`,
      [quizId],
    );
    await runSql(`UPDATE quizzes SET updated_at = ? WHERE id = ?`, [now(), quizId]);
  }
}

export async function countQuestionsByQuiz(quizId: string): Promise<number> {
  return (
    (await getRow<{ c: number }>(
      "SELECT COUNT(*) as c FROM questions WHERE quiz_id = ?",
      [quizId],
    ))?.c ?? 0
  );
}

export async function sumQuestionPoints(quizId: string): Promise<number> {
  return (
    (await getRow<{ s: number | null }>(
      "SELECT SUM(points) as s FROM questions WHERE quiz_id = ?",
      [quizId],
    ))?.s ?? 0
  );
}

// =====================================================
// ATTEMPTS
// =====================================================

export async function createAttempt(data: {
  quizId: string;
  childName: string;
  childAvatar?: string | null;
}): Promise<AttemptRow> {
  const id = cuid();
  const maxScore = await sumQuestionPoints(data.quizId);
  await runSql(
    `INSERT INTO attempts (id, quiz_id, child_name, child_avatar, max_score, status, started_at)
     VALUES (?, ?, ?, ?, ?, 'in_progress', ?)`,
    [id, data.quizId, data.childName, data.childAvatar ?? null, maxScore, now()],
  );
  return (await getAttemptById(id)) as AttemptRow;
}

export async function getAttemptById(id: string): Promise<AttemptRow | null> {
  const row = await getRow<Record<string, unknown>>(
    `SELECT * FROM attempts WHERE id = ?`,
    [id],
  );
  return row ? mapAttempt(row) : null;
}

export async function submitAttempt(id: string, totalScore: number) {
  await runSql(
    `UPDATE attempts
     SET status = 'submitted', total_score = ?, submitted_at = ?
     WHERE id = ?`,
    [totalScore, now(), id],
  );
}

export async function gradeAttempt(id: string, totalScore: number) {
  await runSql(
    `UPDATE attempts
     SET status = 'graded', total_score = ?, graded_at = ?
     WHERE id = ?`,
    [totalScore, now(), id],
  );
}

// =====================================================
// ANSWERS (with grading helpers)
// =====================================================

export type AnswerResult = Record<string, unknown> & {
  id: string;
  attempt_id: string;
  question_id: string;
  response: string;
  auto_score: number | null;
  final_score: number | null;
  parent_comment: string | null;
  created_at: string;
};

export async function saveAnswer(data: {
  attemptId: string;
  questionId: string;
  response: string;
}): Promise<AnswerResult> {
  const id = cuid();
  // UPSERT: if exists, update; else insert
  const existing = await getRow<{ id: string }>(
    `SELECT id FROM answers WHERE attempt_id = ? AND question_id = ?`,
    [data.attemptId, data.questionId],
  );
  if (existing) {
    await runSql(
      `UPDATE answers SET response = ? WHERE id = ?`,
      [data.response, existing.id],
    );
    return (await getRow<AnswerResult>(
      `SELECT * FROM answers WHERE id = ?`,
      [existing.id],
    )) as AnswerResult;
  }
  await runSql(
    `INSERT INTO answers (id, attempt_id, question_id, response, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [id, data.attemptId, data.questionId, data.response, now()],
  );
  return (await getRow<AnswerResult>(
    `SELECT * FROM answers WHERE id = ?`,
    [id],
  )) as AnswerResult;
}

export async function getAnswersForAttempt(attemptId: string): Promise<AnswerResult[]> {
  return allRows<AnswerResult>(
    `SELECT * FROM answers WHERE attempt_id = ?`,
    [attemptId],
  );
}

/**
 * Ringkasan jawaban untuk halaman hasil anak.
 *
 * Sengaja TIDAK mengambil `correct_answer` maupun `keywords`. Kunci jawaban
 * tidak pernah dibutuhkan di sisi anak, dan dengan tidak mengambil kolom itu
 * dari database, kebocoran tidak mungkin terjadi karena "lupa dihapus dari
 * respons", kolomnya memang tidak pernah ikut terbawa sama sekali.
 *
 * Yang dikembalikan sudah cukup untuk dua hal: menampilkan jawaban anak
 * sendiri, dan menentukan apakah jawaban itu benar. Untuk soal PG itu berarti
 * auto_score; untuk soal essay, nilainya belum final sampai orang tua
 * mereview, jadi final_score yang dipakai.
 *
 * LEFT JOIN dari questions ke answers supaya soal yang dilewati anak tetap
 * muncul di daftarnya, dengan jawaban null, bukan hilang dari daftar.
 */
export type ChildAnswerRow = {
  questionId: string;
  orderIndex: number;
  type: QuestionType;
  prompt: string;
  options: string[] | null;
  points: number;
  response: string | null;
  autoScore: number | null;
  finalScore: number | null;
  parentComment: string | null;
  explanation?: string | null;
};

export async function getAttemptSummaryForChild(
  attemptId: string,
  quizId: string,
): Promise<ChildAnswerRow[]> {
  const rows = await allRows<Record<string, unknown>>(
    `SELECT q.id AS question_id, q.order_index, q.type, q.prompt, q.options, q.points,
            q.explanation,
            a.response, a.auto_score, a.final_score, a.parent_comment
       FROM questions q
       LEFT JOIN answers a ON a.question_id = q.id AND a.attempt_id = ?
      WHERE q.quiz_id = ?
      ORDER BY q.order_index ASC`,
    [attemptId, quizId],
  );
  return rows.map((r) => ({
    questionId: r.question_id as string,
    orderIndex: Number(r.order_index ?? 0),
    type: r.type as QuestionType,
    prompt: (r.prompt as string) ?? "",
    options: r.options ? (JSON.parse(r.options as string) as string[]) : null,
    points: Number(r.points ?? 0),
    response: (r.response as string | null) ?? null,
    autoScore: r.auto_score === null || r.auto_score === undefined ? null : Number(r.auto_score),
    finalScore: r.final_score === null || r.final_score === undefined ? null : Number(r.final_score),
    parentComment: (r.parent_comment as string | null) ?? null,
    explanation: (r.explanation as string | null) ?? null,
  }));
}

export async function listAnsweredQuestionIdsForAttempt(
  attemptId: string,
): Promise<string[]> {
  const rows = await allRows<{ question_id: string; response: string }>(
    `SELECT question_id, response FROM answers WHERE attempt_id = ?`,
    [attemptId],
  );
  return rows
    .filter((r) => {
      const resp = (r.response ?? "").trim();
      return resp.length > 0 && resp !== "[]";
    })
    .map((r) => r.question_id);
}

export async function getAnswerWithQuestionForAttempt(
  attemptId: string,
  answerId: string,
): Promise<{ answer: AnswerResult; question: QuestionRow } | null> {
  const r = await getRow<Record<string, unknown>>(
    `SELECT a.id AS answer_id, a.attempt_id, a.question_id, a.response,
            a.auto_score, a.final_score, a.parent_comment, a.created_at,
            q.*
     FROM answers a
     JOIN questions q ON q.id = a.question_id
     WHERE a.attempt_id = ? AND a.id = ?`,
    [attemptId, answerId],
  );
  if (!r) return null;
  const answer = {
    id: r.answer_id as string,
    attempt_id: r.attempt_id as string,
    question_id: r.question_id as string,
    response: r.response as string,
    auto_score: r.auto_score as number | null,
    final_score: r.final_score as number | null,
    parent_comment: r.parent_comment as string | null,
    created_at: r.created_at as string,
  } as AnswerResult;
  return { answer, question: mapQuestion(r) };
}

/**
 * Full breakdown for the parent's AttemptDetail view: LEFT JOINs from
 * questions so skipped/unanswered questions remain visible instead of
 * disappearing from the review screen.
 */
export async function getQuestionsWithAnswersForAttempt(
  attemptId: string,
  quizId: string,
): Promise<Array<{ answer: AnswerResult | null; question: QuestionRow }>> {
  const rows = await allRows<Record<string, unknown>>(
    `SELECT a.id AS answer_id, a.attempt_id, a.question_id, a.response,
            a.auto_score, a.final_score, a.parent_comment, a.created_at,
            q.*
     FROM questions q
     LEFT JOIN answers a ON a.question_id = q.id AND a.attempt_id = ?
     WHERE q.quiz_id = ?
     ORDER BY q.order_index ASC`,
    [attemptId, quizId],
  );
  return rows.map((r) => {
    const answer: AnswerResult | null = r.answer_id
      ? ({
          id: r.answer_id as string,
          attempt_id: r.attempt_id as string,
          question_id: r.question_id as string,
          response: (r.response as string) ?? "",
          auto_score: r.auto_score != null ? Number(r.auto_score) : null,
          final_score: r.final_score != null ? Number(r.final_score) : null,
          parent_comment: (r.parent_comment as string | null) ?? null,
          created_at: (r.created_at as string) ?? "",
        } as AnswerResult)
      : null;
    return { answer, question: mapQuestion(r) };
  });
}

export async function getAnswersWithQuestionsForAttempt(
  attemptId: string,
): Promise<Array<{ answer: AnswerResult; question: QuestionRow }>> {
  const rows = await allRows<Record<string, unknown>>(
    `SELECT a.id AS answer_id, a.attempt_id, a.question_id, a.response,
            a.auto_score, a.final_score, a.parent_comment, a.created_at,
            q.*
     FROM answers a
     JOIN questions q ON q.id = a.question_id
     WHERE a.attempt_id = ?
     ORDER BY q.order_index ASC`,
    [attemptId],
  );
  return rows.map((r) => {
    const answer = {
      id: r.answer_id as string,
      attempt_id: r.attempt_id as string,
      question_id: r.question_id as string,
      response: r.response as string,
      auto_score: r.auto_score as number | null,
      final_score: r.final_score as number | null,
      parent_comment: r.parent_comment as string | null,
      created_at: r.created_at as string,
    } as AnswerResult;
    // Built with mapQuestion rather than a hand-written field list.
    //
    // The list that was here spelled out every column by hand, and it silently
    // omitted image_url, so the review screen showed a question with a figure
    // and no figure. Nothing warned about it: `as unknown as QuestionRow` makes
    // any shape legal. Reusing the shared mapper means a column added to the
    // questions table reaches this path without anyone remembering to edit a
    // second list.
    const question = mapQuestion(r);
    return { answer, question };
  });
}

export async function setAnswerAutoScore(answerId: string, score: number) {
  // Only `auto_score` is written here.
  //
  // This used to write `final_score` as well, which made the two columns mean
  // the same thing and quietly destroyed the distinction the whole review flow
  // depends on: `final_score` is the PARENT's decision, `auto_score` is the
  // machine's suggestion. Because auto-grade filled both, `final_score` was
  // never null, so "belum dinilai" and "sudah dinilai" looked identical. A
  // parent opening the review page saw a slider already carrying the
  // machine's number, and saving without touching it published that number as
  // if the parent had written it.
  //
  // Every reader already falls back with COALESCE(final_score, auto_score, 0),
  // so the total is unchanged. What changes is that an unreviewed answer is
  // finally identifiable as unreviewed.
  await runSql(`UPDATE answers SET auto_score = ? WHERE id = ?`, [score, answerId]);
}

export async function setAnswerParentReview(
  answerId: string,
  finalScore: number,
  parentComment: string | null,
  attemptId?: string,
) {
  if (attemptId) {
    await runSql(
      `UPDATE answers SET final_score = ?, parent_comment = ? WHERE id = ? AND attempt_id = ?`,
      [finalScore, parentComment, answerId, attemptId],
    );
    return;
  }
  await runSql(
    `UPDATE answers SET final_score = ?, parent_comment = ? WHERE id = ?`,
    [finalScore, parentComment, answerId],
  );
}

export async function getAnswerByQ(attemptId: string, questionId: string): Promise<string | null> {
  const row = await getRow<{ response: string }>(
    `SELECT response FROM answers WHERE attempt_id = ? AND question_id = ?`,
    [attemptId, questionId],
  );
  return row?.response ?? null;
}

export async function finalizeAttemptScore(attemptId: string, totalScore: number) {
  // `submitted_at` is recorded here and NOT in submitAttempt(), which nothing
  // ever called, so every attempt in the DB had submitted_at = NULL. That is
  // why the results page showed no timestamps and no completion time, and why
  // `ORDER BY submitted_at DESC` (listAttempts) had nothing to sort by.
  //
  // COALESCE matters: finalizeAttemptScore is called twice per attempt,
  // once on the child's submit (autoGradeAttempt) and again whenever a parent
  // reviews an essay later (reviewEssayAnswer). A plain assignment would let
  // that later review overwrite the real submit time, and the duration would
  // silently grow every time a parent saved a comment.
  await runSql(
    `UPDATE attempts
     SET total_score = ?, status = 'graded', graded_at = ?,
         submitted_at = COALESCE(submitted_at, ?)
     WHERE id = ?`,
    [totalScore, now(), now(), attemptId],
  );
}


// =====================================================
// PASSWORD
// =====================================================

export async function updateUserPassword(userId: string, passwordHash: string) {
  await runSql(
    `UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`,
    [passwordHash, now(), userId],
  );
}

export async function updateUserDisplayName(userId: string, displayName: string) {
  await runSql(
    `UPDATE users SET display_name = ?, updated_at = ? WHERE id = ?`,
    [displayName, now(), userId],
  );
}

export async function deleteUser(userId: string) {
  await runSql(`DELETE FROM users WHERE id = ?`, [userId]);
}

/**
 * Invalidate every session issued before this call.
 *
 * The session is a JWT, so changing password_hash does nothing to cookies that
 * are already in the wild, they keep working until they expire, 30 days
 * later. Bumping token_version makes the mismatch detectable: a token minted
 * with the old number no longer matches the row, and lib/auth.ts treats the
 * session as signed out.
 *
 * This is the "I think someone has my password" button actually working. With
 * the bump removed, a parent could reset a leaked password and the thief would
 * walk straight back in.
 */
export async function bumpTokenVersion(userId: string): Promise<number> {
  const row = await getRow<{ token_version: number }>(
    `UPDATE users SET token_version = token_version + 1, updated_at = ?
     WHERE id = ?
     RETURNING token_version`,
    [now(), userId],
  );
  return Number(row?.token_version ?? 0);
}

// =====================================================
// USER SETTINGS (notification + privacy preferences)
// =====================================================

export type UserSettings = {
  notifyEmail: boolean;
  notifyWhatsapp: boolean;
  notifyInapp: boolean;
  notifyAttempt: boolean;
  anonymousShare: boolean;
  allowAnalytics: boolean;
  allowMarketing: boolean;
};

/** The values a user gets before they have ever touched a toggle. Kept in one
 *  place so the DB defaults, this fallback and the UI copy cannot drift. */
export const SETTINGS_DEFAULTS: UserSettings = {
  notifyEmail: true,
  notifyWhatsapp: true,
  notifyInapp: true,
  notifyAttempt: true,
  anonymousShare: false,
  allowAnalytics: true,
  allowMarketing: false,
};

export async function getUserSettings(userId: string): Promise<UserSettings> {
  const row = await getRow<Record<string, unknown>>(
    `SELECT * FROM user_settings WHERE user_id = ?`,
    [userId],
  );
  if (!row) return { ...SETTINGS_DEFAULTS };
  const b = (v: unknown) => Boolean(v);
  return {
    notifyEmail: b(row.notify_email),
    notifyWhatsapp: b(row.notify_whatsapp),
    notifyInapp: b(row.notify_inapp),
    notifyAttempt: b(row.notify_attempt),
    anonymousShare: b(row.anonymous_share),
    allowAnalytics: b(row.allow_analytics),
    allowMarketing: b(row.allow_marketing),
  };
}

const SETTING_COLUMNS = {
  notifyEmail: "notify_email",
  notifyWhatsapp: "notify_whatsapp",
  notifyInapp: "notify_inapp",
  notifyAttempt: "notify_attempt",
  anonymousShare: "anonymous_share",
  allowAnalytics: "allow_analytics",
  allowMarketing: "allow_marketing",
} as const;

export type SettingKey = keyof typeof SETTING_COLUMNS;

export async function updateUserSettings(
  userId: string,
  patch: Partial<Record<SettingKey, boolean>>,
) {
  const entries = (Object.keys(patch) as SettingKey[]).filter(
    (k) => typeof patch[k] === "boolean",
  );
  if (entries.length === 0) return;

  // Upsert: the row is created on the first toggle the user flips, so a brand
  // new account never has to seed settings up front.
  const cols = entries.map((k) => SETTING_COLUMNS[k]);
  const values = entries.map((k) => (patch[k] ? 1 : 0));
  await runSql(
    `INSERT INTO user_settings (user_id, ${cols.join(", ")}, updated_at)
     VALUES (?, ${cols.map(() => "?").join(", ")}, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       ${cols.map((c) => `${c} = excluded.${c}`).join(", ")},
       updated_at = excluded.updated_at`,
    [userId, ...values, now()],
  );
}