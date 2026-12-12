import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  buildVideoChapters,
  type VideoChapterView,
} from "@/lib/learning/chapters";
import type { DocumentRow, LearningGenerationRequestRow } from "@/types/database";

export interface QuizQuestionPublicView {
  id: string;
  question_order: number;
  prompt: string;
  options: string[];
}

export interface QuizAttemptView {
  id: string;
  score_percent: number;
  correct_count: number;
  total_questions: number;
  submitted_at: string;
}

export interface GeneratedVideoView {
  id: string;
  request_id: string;
  title: string;
  topic: string;
  summary: string | null;
  learning_objectives: string[];
  key_concepts: string[];
  chapters: VideoChapterView[];
  duration_seconds: number;
  thumbnailSignedUrl: string | null;
  created_at: string;
  quiz: {
    id: string;
    title: string;
    question_count: number;
    questions: QuizQuestionPublicView[];
    attempts: QuizAttemptView[];
  } | null;
}

export interface StudentLearningBundle {
  requests: LearningGenerationRequestRow[];
  videos: GeneratedVideoView[];
  vaultPdfs: Pick<DocumentRow, "id" | "title" | "file_name" | "category">[];
}

export async function loadStudentLearningData(
  studentId: string
): Promise<StudentLearningBundle> {
  const supabase = await createSupabaseServerClient();

  const [reqsRes, videosRes, pdfsRes] = await Promise.all([
    supabase
      .from("learning_generation_requests")
      .select("*")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("generated_videos")
      .select("*")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false }),
    supabase
      .from("documents")
      .select("id, title, file_name, category")
      .eq("student_id", studentId)
      .eq("mime_type", "application/pdf")
      .order("created_at", { ascending: false }),
  ]);

  const videoRows = videosRes.data ?? [];
  const videoIds = videoRows.map((v) => v.id as string);

  let quizzesData: Array<Record<string, unknown>> = [];
  let questionsData: Array<Record<string, unknown>> = [];
  let attemptsData: Array<Record<string, unknown>> = [];

  if (videoIds.length > 0) {
    const { data: qRows } = await supabase
      .from("quizzes")
      .select("id, video_id, title, question_count")
      .in("video_id", videoIds);
    quizzesData = qRows ?? [];

    const quizIds = quizzesData.map((q) => q.id as string);
    if (quizIds.length > 0) {
      const [qqRes, attRes] = await Promise.all([
        // Never query quiz_question_answers here; answer keys stay server-only
        supabase
          .from("quiz_questions")
          .select("id, quiz_id, question_order, prompt, options")
          .in("quiz_id", quizIds)
          .order("question_order", { ascending: true }),
        supabase
          .from("quiz_attempts")
          .select("id, quiz_id, score_percent, correct_count, total_questions, submitted_at")
          .in("quiz_id", quizIds)
          .eq("student_id", studentId)
          .order("submitted_at", { ascending: false }),
      ]);
      questionsData = qqRes.data ?? [];
      attemptsData = attRes.data ?? [];
    }
  }

  const admin =
    process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL
      ? createSupabaseAdminClient()
      : null;

  const videos: GeneratedVideoView[] = await Promise.all(
    videoRows.map(async (v) => {
      let thumbUrl: string | null = null;
      if (admin && v.thumbnail_bucket && v.thumbnail_path) {
        const { data: signed } = await admin.storage
          .from(v.thumbnail_bucket as string)
          .createSignedUrl(v.thumbnail_path as string, 300);
        thumbUrl = signed?.signedUrl ?? null;
      }

      const quizRow = quizzesData.find((q) => q.video_id === v.id) ?? null;
      const quizId = quizRow?.id as string | undefined;

      return {
        id: v.id as string,
        request_id: v.request_id as string,
        title: v.title as string,
        topic: v.topic as string,
        summary: (v.summary as string | null) ?? null,
        learning_objectives: (v.learning_objectives as string[]) ?? [],
        key_concepts: (v.key_concepts as string[]) ?? [],
        chapters: buildVideoChapters(
          v.storyboard_json,
          Number(v.duration_seconds ?? 0)
        ),
        duration_seconds: Number(v.duration_seconds ?? 0),
        thumbnailSignedUrl: thumbUrl,
        created_at: v.created_at as string,
        quiz: quizRow
          ? {
              id: quizRow.id as string,
              title: quizRow.title as string,
              question_count: Number(quizRow.question_count ?? 0),
              questions: questionsData
                .filter((qq) => qq.quiz_id === quizId)
                .map((qq) => ({
                  id: qq.id as string,
                  question_order: Number(qq.question_order),
                  prompt: qq.prompt as string,
                  options: (qq.options as string[]) ?? [],
                })),
              attempts: attemptsData
                .filter((a) => a.quiz_id === quizId)
                .map((a) => ({
                  id: a.id as string,
                  score_percent: Number(a.score_percent),
                  correct_count: Number(a.correct_count),
                  total_questions: Number(a.total_questions),
                  submitted_at: a.submitted_at as string,
                })),
            }
          : null,
      };
    })
  );

  return {
    requests: (reqsRes.data ?? []) as LearningGenerationRequestRow[],
    videos,
    vaultPdfs: (pdfsRes.data ?? []) as StudentLearningBundle["vaultPdfs"],
  };
}
