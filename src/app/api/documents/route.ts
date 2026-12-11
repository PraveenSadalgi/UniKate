import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recomputeProfileCompletion } from "@/lib/data/student-profile";
import {
  documentCategoryEnum,
  sanitizeStorageFileName,
  validateVaultFile,
} from "@/lib/validation/student";

export async function GET(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const queryText = searchParams.get("q")?.trim();

  const supabase = await createSupabaseServerClient();
  let dbQuery = supabase
    .from("documents")
    .select("*")
    .eq("student_id", ctx.userId)
    .order("created_at", { ascending: false });

  if (category && category !== "all") {
    dbQuery = dbQuery.eq("category", category);
  }
  if (queryText) {
    dbQuery = dbQuery.or(`title.ilike.%${queryText}%,file_name.ilike.%${queryText}%`);
  }

  const { data, error } = await dbQuery;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ documents: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const rawCategory = String(formData.get("category") ?? "");
  const rawTitle = String(formData.get("title") ?? "").trim();

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "A file is required." }, { status: 400 });
  }

  const catResult = documentCategoryEnum.safeParse(rawCategory);
  if (!catResult.success) {
    return NextResponse.json({ error: "Invalid document category." }, { status: 400 });
  }

  const fileCheck = validateVaultFile(catResult.data, file.type, file.size);
  if (!fileCheck.valid) {
    return NextResponse.json({ error: fileCheck.error }, { status: 400 });
  }

  const docId = crypto.randomUUID();
  const safeName = sanitizeStorageFileName(file.name);
  const storagePath = `${ctx.userId}/${docId}/${safeName}`;
  const title = rawTitle || safeName.replace(/\.[^.]+$/, "");

  const supabase = await createSupabaseServerClient();
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from(fileCheck.bucket)
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { data: inserted, error: dbError } = await supabase
    .from("documents")
    .insert({
      id: docId,
      student_id: ctx.userId,
      title,
      category: catResult.data,
      status: "uploaded",
      storage_bucket: fileCheck.bucket,
      storage_path: storagePath,
      file_name: file.name,
      mime_type: file.type,
      file_size_bytes: file.size,
    })
    .select("*")
    .single();

  if (dbError) {
    // Clean up orphaned storage file if metadata insert fails
    await supabase.storage.from(fileCheck.bucket).remove([storagePath]);
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  await recomputeProfileCompletion(ctx.userId);
  return NextResponse.json({ document: inserted }, { status: 201 });
}
