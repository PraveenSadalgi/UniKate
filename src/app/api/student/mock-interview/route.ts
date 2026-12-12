import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  mockInterviewGeminiResponseSchema,
  mockInterviewRequestSchema,
} from "@/lib/validation/mock-interview";

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured for AI Mock Interviews." },
      { status: 503 }
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = mockInterviewRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid mock interview request." },
      { status: 400 }
    );
  }

  const { jobId, roundFocus, messages } = parsed.data;
  const supabase = await createSupabaseServerClient();

  const [
    { data: job, error: jobErr },
    { data: jobSkills },
    { data: studentProfile },
    { data: studentSkills },
    { data: projects },
  ] = await Promise.all([
    supabase
      .from("jobs")
      .select("id, title, description, responsibilities, employment_type, companies(name, industry)")
      .eq("id", jobId)
      .eq("status", "published")
      .maybeSingle(),
    supabase
      .from("job_required_skills")
      .select("skill_name, is_mandatory")
      .eq("job_id", jobId),
    supabase
      .from("student_profiles")
      .select("degree, specialization, headline")
      .eq("user_id", ctx.userId)
      .maybeSingle(),
    supabase
      .from("student_skills")
      .select("skill_name, proficiency_level")
      .eq("student_id", ctx.userId),
    supabase
      .from("projects")
      .select("title, tech_stack")
      .eq("student_id", ctx.userId)
      .limit(5),
  ]);

  if (jobErr || !job) {
    return NextResponse.json({ error: "Job posting not found." }, { status: 404 });
  }

  const companyRel = Array.isArray(job.companies) ? job.companies[0] : job.companies;
  const companyName =
    (companyRel as { name?: string } | null)?.name ?? "Hiring Company";

  const requiredSkills = (jobSkills ?? []).map(
    (s) => `${s.skill_name} (${s.is_mandatory ? "mandatory" : "preferred"})`
  );
  const candidateSkills = (studentSkills ?? []).map(
    (s) => `${s.skill_name} (${s.proficiency_level})`
  );
  const candidateProjects = (projects ?? []).map(
    (p) => `${p.title} [${(p.tech_stack ?? []).join(", ")}]`
  );

  const userTurns = messages.filter((m) => m.role === "user").length;
  const nextQNum = Math.min(5, userTurns + 1);

  const systemPrompt = [
    `You are an experienced, encouraging technical interviewer conducting a 5-question ${roundFocus} practice mock interview for the role "${job.title}" at "${companyName}".`,
    "",
    `Job Description: ${job.description.slice(0, 700)}`,
    `Job Responsibilities: ${(job.responsibilities ?? "").slice(0, 500)}`,
    `Required Skills: ${requiredSkills.join(", ") || "General software fundamentals"}`,
    "",
    `Candidate Profile: ${ctx.profile.full_name}, ${studentProfile?.degree ?? ""} ${studentProfile?.specialization ?? ""} (${studentProfile?.headline ?? ""})`,
    `Candidate Skills: ${candidateSkills.join(", ") || "Not specified yet"}`,
    `Candidate Projects: ${candidateProjects.join("; ") || "None listed"}`,
    "",
    "Instructions:",
    "- If there are NO prior user messages yet, welcome the candidate warmly and ask Question 1 tailored to this specific role and their background.",
    "- If the candidate just answered a question, first give 1-2 sentences of specific, constructive feedback in `coachingNote` and evaluate clarity/depth in `feedbackScore` (0-100), then ask the next crisp interview question in `assistantReply`.",
    "- Keep questions realistic, concise, and practical (covering core skills, project depth, problem-solving, or behavioral scenarios depending on `roundFocus`).",
    "- Populate `strengths` (concise bullets of what the candidate did well so far) and `improvementTopics` (concise 1-4 word study topic names like 'Docker Networking', 'SQL Indexing', 'System Design' that the student can generate an AI learning video for).",
    `- Current question index is ${nextQNum} of 5. After the 5th candidate answer (or if the user asks to end/finish), set \`isComplete: true\` and provide an encouraging final wrap-up in \`assistantReply\`.`,
    "- Never fabricate candidate claims or promise real hiring outcomes.",
    "",
    "Return ONLY valid JSON matching:",
    JSON.stringify({
      assistantReply: "Your reply and next interview question (or closing wrap-up)",
      questionNumber: nextQNum,
      isComplete: false,
      feedbackScore: userTurns > 0 ? 78 : null,
      strengths: ["Clear explanation of architecture"],
      improvementTopics: ["SQL Indexing", "Caching Strategies"],
      coachingNote: userTurns > 0 ? "Good use of concrete metrics; mention trade-offs next time." : null,
    }),
  ].join("\n");

  const conversationText =
    messages.length === 0
      ? "Start the mock interview with Question 1."
      : messages
          .map((m) => `${m.role === "user" ? "Candidate" : "Interviewer"}: ${m.content}`)
          .join("\n\n");

  try {
    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [{ text: `${systemPrompt}\n\nInterview Transcript:\n${conversationText}` }],
        },
      ],
      config: {
        responseMimeType: "application/json",
        temperature: 0.35,
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return NextResponse.json(
        { error: "Mock interviewer returned an empty response." },
        { status: 502 }
      );
    }

    let decoded: unknown;
    try {
      decoded = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { error: "Mock interviewer returned malformed JSON. Please try again." },
        { status: 502 }
      );
    }

    const validated = mockInterviewGeminiResponseSchema.safeParse(decoded);
    if (!validated.success) {
      return NextResponse.json(
        { error: "Mock interview response validation failed." },
        { status: 502 }
      );
    }

    return NextResponse.json(validated.data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to run mock interview turn." },
      { status: 500 }
    );
  }
}
