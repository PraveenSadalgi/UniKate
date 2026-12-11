import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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

  const { data: video } = await supabase
    .from("generated_videos")
    .select(
      "id, video_bucket, video_path, thumbnail_bucket, thumbnail_path, subtitle_bucket, subtitle_path"
    )
    .eq("id", id)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!video) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }

  const { error: delErr } = await supabase
    .from("generated_videos")
    .delete()
    .eq("id", id)
    .eq("student_id", ctx.userId);

  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  const admin = createSupabaseAdminClient();
  const removals: Promise<unknown>[] = [
    admin.storage.from(video.video_bucket as string).remove([video.video_path as string]),
  ];
  if (video.thumbnail_bucket && video.thumbnail_path) {
    removals.push(
      admin.storage
        .from(video.thumbnail_bucket as string)
        .remove([video.thumbnail_path as string])
    );
  }
  if (video.subtitle_bucket && video.subtitle_path) {
    removals.push(
      admin.storage
        .from(video.subtitle_bucket as string)
        .remove([video.subtitle_path as string])
    );
  }
  await Promise.allSettled(removals);

  return NextResponse.json({ deleted: true });
}
