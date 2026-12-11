import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recomputeProfileCompletion } from "@/lib/data/student-profile";
import {
  sanitizeStorageFileName,
  validateVaultFile,
} from "@/lib/validation/student";
import type { DocumentRow } from "@/types/database";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();

  const { data: existingData } = await supabase
    .from("documents")
    .select("*")
    .eq("id", id)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!existingData) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  const existing = existingData as DocumentRow;

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Replacement file is required." }, { status: 400 });
    }

    const fileCheck = validateVaultFile(existing.category, file.type, file.size);
    if (!fileCheck.valid) {
      return NextResponse.json({ error: fileCheck.error }, { status: 400 });
    }

    const safeName = sanitizeStorageFileName(file.name);
    const newPath = `${ctx.userId}/${existing.id}/${crypto.randomUUID().slice(0, 8)}-${safeName}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadErr } = await supabase.storage
      .from(fileCheck.bucket)
      .upload(newPath, buffer, { contentType: file.type, upsert: false });

    if (uploadErr) {
      return NextResponse.json({ error: uploadErr.message }, { status: 500 });
    }

    const { data: updated, error: updateErr } = await supabase
      .from("documents")
      .update({
        storage_bucket: fileCheck.bucket,
        storage_path: newPath,
        file_name: file.name,
        mime_type: file.type,
        file_size_bytes: file.size,
      })
      .eq("id", existing.id)
      .eq("student_id", ctx.userId)
      .select("*")
      .single();

    if (updateErr) {
      await supabase.storage.from(fileCheck.bucket).remove([newPath]);
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    await supabase.storage
      .from(existing.storage_bucket)
      .remove([existing.storage_path]);

    return NextResponse.json({ document: updated });
  }

  const body = (await request.json().catch(() => ({}))) as { title?: string };
  const nextTitle = typeof body.title === "string" ? body.title.trim() : "";
  if (!nextTitle || nextTitle.length > 180) {
    return NextResponse.json(
      { error: "Title must be between 1 and 180 characters." },
      { status: 400 }
    );
  }

  const { data: updated, error } = await supabase
    .from("documents")
    .update({ title: nextTitle })
    .eq("id", existing.id)
    .eq("student_id", ctx.userId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ document: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();

  const { data: existing } = await supabase
    .from("documents")
    .select("id, storage_bucket, storage_path")
    .eq("id", id)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const { error: delErr } = await supabase
    .from("documents")
    .delete()
    .eq("id", id)
    .eq("student_id", ctx.userId);

  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  await supabase.storage
    .from(existing.storage_bucket as string)
    .remove([existing.storage_path as string]);

  await recomputeProfileCompletion(ctx.userId);
  return NextResponse.json({ deleted: true });
}
