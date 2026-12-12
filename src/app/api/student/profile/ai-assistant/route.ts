import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getAuthContext } from "@/lib/auth/session";
import { normalizeSkillName } from "@/lib/auth/validation";
import { recomputeProfileCompletion } from "@/lib/data/student-profile";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  aiProfileGeminiResponseSchema,
  aiProfileSaveRequestSchema,
  aiProfileTurnRequestSchema,
  mergeExtractedProfileDraft,
  type AiProfileDraft,
} from "@/lib/validation/profile-assistant";

function buildAssistantSystemPrompt(currentDraft: AiProfileDraft): string {
  return [
    "You are UniKate's AI Profile Assistant helping a university student build their Academic & Professional Profile conversationally (by typing or voice).",
    "Your goal is to ask concise, friendly, structured questions ONE topic at a time and extract every profile fact the student shares into `extractedPatch`.",
    "",
    "Topics to cover in a natural progression (skipping topics already well-filled in currentDraft unless the student brings them up):",
    "1. academic_basics: Institution/college, university, degree/course, specialization, current semester, graduation year, CGPA or percentage.",
    "2. headline_bio: Short professional headline and 2-3 sentence career summary/bio.",
    "3. skills: Technical skills (languages, frameworks, tools, proficiency) and soft skills.",
    "4. projects_experience: Key projects (title, summary, tech stack) and internships (company, role, dates, skills).",
    "5. awards_certs: Certifications (title, issuer) and hackathons/awards/achievements.",
    "6. career_prefs: Career interests, preferred job roles, preferred work locations, and GitHub/LinkedIn/Portfolio links.",
    "",
    "Rules:",
    "- NEVER invent, assume, or fabricate facts not explicitly stated by the student.",
    "- If the student asks to skip a question or says 'none', acknowledge warmly and move to the next unfilled topic.",
    "- Keep `assistantReply` concise (1-3 sentences) so it reads nicely in chat and sounds natural when read aloud via text-to-speech.",
    "- Extract dates in YYYY-MM-DD format when known (or YYYY-MM-01 if only month/year is given).",
    "- Only include fields inside `extractedPatch` that were newly mentioned or updated in this turn.",
    "- When all essential topics are either filled or skipped, set `isComplete` to true and tell the student they can review the captured summary and click 'Save Captured Data to Profile'.",
    "",
    `Current captured profile draft JSON:\n${JSON.stringify(currentDraft)}`,
    "",
    "Respond ONLY with valid JSON matching this exact structure:",
    JSON.stringify({
      assistantReply: "Your conversational reply and next question",
      nextTopic: "academic_basics",
      isComplete: false,
      extractedPatch: {
        fullName: null,
        phone: null,
        headline: null,
        bio: null,
        institution: null,
        university: null,
        degree: null,
        specialization: null,
        currentSemester: null,
        graduationYear: null,
        cgpa: null,
        percentage: null,
        githubUrl: null,
        linkedinUrl: null,
        portfolioUrl: null,
        softSkills: [],
        careerInterests: [],
        preferredRoles: [],
        preferredLocations: [],
        technicalSkills: [
          { skillName: "TypeScript", category: "technical", proficiencyLevel: "intermediate" },
        ],
        projects: [{ title: "Example", summary: "...", techStack: ["React"] }],
        internships: [
          {
            companyName: "Acme",
            roleTitle: "Intern",
            startDate: "2025-05-01",
            endDate: "2025-07-31",
            isCurrent: false,
            description: "...",
            skillsUsed: ["SQL"],
          },
        ],
        certifications: [
          { title: "AWS Cloud Practitioner", issuingOrganization: "AWS", issueDate: "2025-02-01" },
        ],
        achievements: [
          { title: "Hackathon Finalist", category: "hackathon", issuer: "UniKate", description: "..." },
        ],
      },
    }),
  ].join("\n");
}

function normalizeIsoDate(raw: string | null | undefined, fallbackToday = false): string | null {
  const value = (raw ?? "").trim();
  if (!value) {
    return fallbackToday ? new Date().toISOString().slice(0, 10) : null;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (/^\d{4}-\d{2}$/.test(value)) return `${value}-01`;
  if (/^\d{4}$/.test(value)) return `${value}-01-01`;

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return fallbackToday ? new Date().toISOString().slice(0, 10) : null;
}

function cleanArrayMerge(existing: string[] | null | undefined, incoming: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [...(existing ?? []), ...incoming]) {
    const trimmed = item.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured for AI Profile Assistant." },
      { status: 503 }
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsedRequest = aiProfileTurnRequestSchema.safeParse(rawBody);
  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: parsedRequest.error.issues[0]?.message ?? "Invalid conversation payload." },
      { status: 400 }
    );
  }

  const { messages, currentDraft } = parsedRequest.data;
  const transcriptText = messages
    .map((m) => `${m.role === "user" ? "Student" : "UniKate AI"}: ${m.content}`)
    .join("\n\n");

  try {
    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${buildAssistantSystemPrompt(currentDraft)}\n\nConversation so far:\n${transcriptText}`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        temperature: 0.25,
      },
    });

    const rawJsonText = response.text?.trim();
    if (!rawJsonText) {
      return NextResponse.json(
        { error: "AI assistant returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    let decoded: unknown;
    try {
      decoded = JSON.parse(rawJsonText);
    } catch {
      return NextResponse.json(
        { error: "AI assistant returned malformed JSON. Please rephrase and try again." },
        { status: 502 }
      );
    }

    const parsedReply = aiProfileGeminiResponseSchema.safeParse(decoded);
    if (!parsedReply.success) {
      return NextResponse.json(
        { error: "AI assistant output failed validation. Please try again." },
        { status: 502 }
      );
    }

    const mergedDraft = mergeExtractedProfileDraft(
      currentDraft,
      parsedReply.data.extractedPatch
    );

    return NextResponse.json({
      assistantReply: parsedReply.data.assistantReply,
      nextTopic: parsedReply.data.nextTopic,
      isComplete: parsedReply.data.isComplete,
      extractedDraft: mergedDraft,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to run AI Profile Assistant." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = aiProfileSaveRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile draft payload." },
      { status: 400 }
    );
  }

  const d = parsed.data.draft;
  const supabase = await createSupabaseServerClient();

  const [
    { data: existingProfile },
    { data: existingStudentProfile },
    { data: existingProjects },
    { data: existingInternships },
    { data: existingCerts },
    { data: existingAchievements },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", ctx.userId)
      .maybeSingle(),
    supabase
      .from("student_profiles")
      .select("*")
      .eq("user_id", ctx.userId)
      .maybeSingle(),
    supabase
      .from("projects")
      .select("title")
      .eq("student_id", ctx.userId),
    supabase
      .from("internships")
      .select("company_name, role_title")
      .eq("student_id", ctx.userId),
    supabase
      .from("certifications")
      .select("title")
      .eq("student_id", ctx.userId),
    supabase
      .from("achievements")
      .select("title")
      .eq("student_id", ctx.userId),
  ]);

  if (d.fullName || d.phone) {
    const { error: profileErr } = await supabase
      .from("profiles")
      .update({
        full_name: d.fullName ?? existingProfile?.full_name ?? ctx.profile.full_name,
        phone: d.phone ?? existingProfile?.phone ?? null,
      })
      .eq("id", ctx.userId);
    if (profileErr) {
      return NextResponse.json({ error: profileErr.message }, { status: 500 });
    }
  }

  const { error: spErr } = await supabase.from("student_profiles").upsert(
    {
      user_id: ctx.userId,
      headline: d.headline ?? existingStudentProfile?.headline ?? null,
      bio: d.bio ?? existingStudentProfile?.bio ?? null,
      institution: d.institution ?? existingStudentProfile?.institution ?? null,
      university: d.university ?? existingStudentProfile?.university ?? null,
      degree: d.degree ?? existingStudentProfile?.degree ?? null,
      specialization:
        d.specialization ?? existingStudentProfile?.specialization ?? null,
      current_semester:
        d.currentSemester ?? existingStudentProfile?.current_semester ?? null,
      graduation_year:
        d.graduationYear ?? existingStudentProfile?.graduation_year ?? null,
      cgpa: d.cgpa ?? existingStudentProfile?.cgpa ?? null,
      percentage: d.percentage ?? existingStudentProfile?.percentage ?? null,
      github_url: d.githubUrl ?? existingStudentProfile?.github_url ?? null,
      linkedin_url: d.linkedinUrl ?? existingStudentProfile?.linkedin_url ?? null,
      portfolio_url: d.portfolioUrl ?? existingStudentProfile?.portfolio_url ?? null,
      soft_skills: cleanArrayMerge(existingStudentProfile?.soft_skills, d.softSkills),
      career_interests: cleanArrayMerge(
        existingStudentProfile?.career_interests,
        d.careerInterests
      ),
      preferred_roles: cleanArrayMerge(
        existingStudentProfile?.preferred_roles,
        d.preferredRoles
      ),
      preferred_locations: cleanArrayMerge(
        existingStudentProfile?.preferred_locations,
        d.preferredLocations
      ),
    },
    { onConflict: "user_id" }
  );

  if (spErr) {
    return NextResponse.json({ error: spErr.message }, { status: 500 });
  }

  for (const skill of d.technicalSkills) {
    const normalized = normalizeSkillName(skill.skillName);
    if (!normalized) continue;
    await supabase.from("student_skills").upsert(
      {
        student_id: ctx.userId,
        skill_name: skill.skillName,
        normalized_name: normalized,
        category: skill.category,
        proficiency_level: skill.proficiencyLevel,
        source: "ai_extracted",
      },
      { onConflict: "student_id,normalized_name" }
    );
  }

  const existingProjectTitles = new Set(
    (existingProjects ?? []).map((p) => p.title.trim().toLowerCase())
  );
  for (const proj of d.projects) {
    const key = proj.title.trim().toLowerCase();
    if (!key || existingProjectTitles.has(key)) continue;
    existingProjectTitles.add(key);
    await supabase.from("projects").insert({
      student_id: ctx.userId,
      title: proj.title.trim(),
      summary: (proj.summary || proj.title).trim(),
      tech_stack: proj.techStack,
    });
  }

  const existingInternshipKeys = new Set(
    (existingInternships ?? []).map(
      (i) => `${i.company_name.trim().toLowerCase()}::${i.role_title.trim().toLowerCase()}`
    )
  );
  for (const intern of d.internships) {
    const key = `${intern.companyName.trim().toLowerCase()}::${intern.roleTitle
      .trim()
      .toLowerCase()}`;
    if (!key || existingInternshipKeys.has(key)) continue;
    existingInternshipKeys.add(key);
    await supabase.from("internships").insert({
      student_id: ctx.userId,
      company_name: intern.companyName.trim(),
      role_title: intern.roleTitle.trim(),
      start_date: normalizeIsoDate(intern.startDate, true) ?? "2025-01-01",
      end_date: intern.isCurrent ? null : normalizeIsoDate(intern.endDate, false),
      is_current: Boolean(intern.isCurrent),
      description: intern.description.trim() || null,
      skills_used: intern.skillsUsed,
    });
  }

  const existingCertTitles = new Set(
    (existingCerts ?? []).map((c) => c.title.trim().toLowerCase())
  );
  for (const cert of d.certifications) {
    const key = cert.title.trim().toLowerCase();
    if (!key || existingCertTitles.has(key)) continue;
    existingCertTitles.add(key);
    await supabase.from("certifications").insert({
      student_id: ctx.userId,
      title: cert.title.trim(),
      issuing_organization: cert.issuingOrganization.trim() || "Self-reported",
      issue_date: normalizeIsoDate(cert.issueDate, false),
    });
  }

  const existingAchievementTitles = new Set(
    (existingAchievements ?? []).map((a) => a.title.trim().toLowerCase())
  );
  for (const ach of d.achievements) {
    const key = ach.title.trim().toLowerCase();
    if (!key || existingAchievementTitles.has(key)) continue;
    existingAchievementTitles.add(key);
    await supabase.from("achievements").insert({
      student_id: ctx.userId,
      title: ach.title.trim(),
      category: ach.category,
      issuer: ach.issuer.trim() || null,
      description: ach.description.trim() || null,
    });
  }

  const profileCompletion = await recomputeProfileCompletion(ctx.userId);
  revalidatePath("/student/profile");
  revalidatePath("/student");

  return NextResponse.json({
    saved: true,
    profileCompletion,
    message: "AI-captured profile details saved successfully.",
  });
}
