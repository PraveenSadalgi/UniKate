import { NextResponse } from "next/server";
import { getAuthContext, hasActiveCompanyAccess } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { STORAGE_BUCKETS } from "@/types/database";

const ALLOWED_LOGO_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];
const MAX_LOGO_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "recruiter") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const companyId = String(formData.get("companyId") ?? "");

  if (!hasActiveCompanyAccess(ctx, companyId, ["company_owner", "hiring_manager"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Logo file is required." }, { status: 400 });
  }
  if (!ALLOWED_LOGO_MIMES.includes(file.type)) {
    return NextResponse.json(
      { error: "Logo must be PNG, JPEG, or WEBP." },
      { status: 400 }
    );
  }
  if (file.size <= 0 || file.size > MAX_LOGO_BYTES) {
    return NextResponse.json(
      { error: "Logo must be under 5 MB." },
      { status: 400 }
    );
  }

  const ext =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : "jpg";
  const path = `${companyId}/logo-${Date.now()}.${ext}`;

  const supabase = await createSupabaseServerClient();
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error: upErr } = await supabase.storage
    .from(STORAGE_BUCKETS.PUBLIC.COMPANY_LOGOS)
    .upload(path, buffer, { contentType: file.type, upsert: true });

  if (upErr) {
    return NextResponse.json({ error: upErr.message }, { status: 500 });
  }

  const {
    data: { publicUrl },
  } = supabase.storage
    .from(STORAGE_BUCKETS.PUBLIC.COMPANY_LOGOS)
    .getPublicUrl(path);

  const { error: dbErr } = await supabase
    .from("companies")
    .update({ logo_url: publicUrl })
    .eq("id", companyId);

  if (dbErr) {
    return NextResponse.json({ error: dbErr.message }, { status: 500 });
  }

  return NextResponse.json({ logoUrl: publicUrl });
}
