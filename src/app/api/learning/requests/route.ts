import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadStudentLearningData } from "@/lib/data/student-learning";
import { sanitizeStorageFileName } from "@/lib/validation/student";
import {
  learningRequestSchema,
  MAX_ACTIVE_GENERATIONS_PER_STUDENT,
  validateLearningPdfFile,
} from "@/lib/validation/learning";
import { STORAGE_BUCKETS } from "@/types/database";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await loadStudentLearningData(ctx.userId);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const sourceType = String(formData.get("sourceType") ?? "topic");
  const topicPrompt = String(formData.get("topicPrompt") ?? "");
  const explanationLevel = String(formData.get("explanationLevel") ?? "intermediate");
  const language = String(formData.get("language") ?? "en");
  const targetDurationSeconds = Number(formData.get("targetDurationSeconds") ?? 180);
  const voiceId = String(formData.get("voiceId") ?? "en-US-AriaNeural");
  const sourceDocumentId =
    String(formData.get("sourceDocumentId") ?? "").trim() || null;
  const linkedSkill = String(formData.get("linkedSkill") ?? "").trim() || null;
  const linkedJobId = String(formData.get("linkedJobId") ?? "").trim() || null;
  const pdfFile = formData.get("pdfFile");

  const parsed = learningRequestSchema.safeParse({
    sourceType,
    topicPrompt,
    explanationLevel,
    language,
    targetDurationSeconds,
    voiceId,
    sourceDocumentId,
    linkedSkill,
    linkedJobId,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid learning request." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();

  // Enforce per-student active generation rate limit
  const { count: activeCount } = await supabase
    .from("learning_generation_requests")
    .select("id", { count: "exact", head: true })
    .eq("student_id", ctx.userId)
    .not("status", "in", "(completed,failed)");

  if ((activeCount ?? 0) >= MAX_ACTIVE_GENERATIONS_PER_STUDENT) {
    return NextResponse.json(
      {
        error: `You already have ${MAX_ACTIVE_GENERATIONS_PER_STUDENT} active video generation requests in progress. Please wait for one to finish.`,
      },
      { status: 429 }
    );
  }

  const requestId = crypto.randomUUID();
  let sourceStorageBucket: "learning-inputs" | null = null;
  let sourceStoragePath: string | null = null;
  let resolvedDocId = parsed.data.sourceDocumentId ?? null;

  if (parsed.data.sourceType === "pdf") {
    if (pdfFile instanceof File && pdfFile.size > 0) {
      const check = validateLearningPdfFile(pdfFile.type, pdfFile.size);
      if (!check.valid) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      const safeName = sanitizeStorageFileName(pdfFile.name);
      sourceStorageBucket = STORAGE_BUCKETS.PRIVATE.LEARNING_INPUTS;
      sourceStoragePath = `${ctx.userId}/${requestId}/${safeName}`;
      const buffer = Buffer.from(await pdfFile.arrayBuffer());

      const { error: upErr } = await supabase.storage
        .from(sourceStorageBucket)
        .upload(sourceStoragePath, buffer, {
          contentType: "application/pdf",
          upsert: false,
        });

      if (upErr) {
        return NextResponse.json({ error: upErr.message }, { status: 500 });
      }
    } else if (resolvedDocId) {
      // Copy/reference an existing vault PDF into learning-inputs or read its path
      const { data: docRow } = await supabase
        .from("documents")
        .select("id, storage_bucket, storage_path, mime_type, file_name")
        .eq("id", resolvedDocId)
        .eq("student_id", ctx.userId)
        .maybeSingle();

      if (!docRow || docRow.mime_type !== "application/pdf") {
        return NextResponse.json(
          { error: "Selected Academic Vault document must be a PDF you own." },
          { status: 400 }
        );
      }

      const { data: blob, error: dlErr } = await supabase.storage
        .from(docRow.storage_bucket as string)
        .download(docRow.storage_path as string);

      if (dlErr || !blob) {
        return NextResponse.json(
          { error: "Could not read selected Academic Vault PDF." },
          { status: 500 }
        );
      }

      sourceStorageBucket = STORAGE_BUCKETS.PRIVATE.LEARNING_INPUTS;
      sourceStoragePath = `${ctx.userId}/${requestId}/${sanitizeStorageFileName(docRow.file_name as string)}`;
      const { error: upErr } = await supabase.storage
        .from(sourceStorageBucket)
        .upload(sourceStoragePath, Buffer.from(await blob.arrayBuffer()), {
          contentType: "application/pdf",
          upsert: false,
        });

      if (upErr) {
        return NextResponse.json({ error: upErr.message }, { status: 500 });
      }
    } else {
      return NextResponse.json(
        { error: "Upload a PDF or select an existing PDF from your Academic Vault." },
        { status: 400 }
      );
    }
  } else {
    resolvedDocId = null;
  }

  const { data: created, error: insErr } = await supabase
    .from("learning_generation_requests")
    .insert({
      id: requestId,
      student_id: ctx.userId,
      source_type: parsed.data.sourceType,
      topic_prompt: parsed.data.topicPrompt,
      source_document_id: resolvedDocId,
      source_storage_bucket: sourceStorageBucket,
      source_storage_path: sourceStoragePath,
      explanation_level: parsed.data.explanationLevel,
      language: parsed.data.language,
      target_duration_seconds: parsed.data.targetDurationSeconds,
      voice_id: parsed.data.voiceId,
      linked_skill: parsed.data.linkedSkill ?? null,
      linked_job_id: parsed.data.linkedJobId ?? null,
      status: "queued",
      progress_percent: 0,
      current_stage_message: "Queued for Python video generation worker.",
    })
    .select("*")
    .single();

  if (insErr) {
    if (sourceStorageBucket && sourceStoragePath) {
      await supabase.storage.from(sourceStorageBucket).remove([sourceStoragePath]);
    }
    return NextResponse.json({ error: insErr.message }, { status: 500 });
  }

  return NextResponse.json({ request: created }, { status: 201 });
}
