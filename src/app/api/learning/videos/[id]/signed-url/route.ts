import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as { download?: boolean };

  const supabase = await createSupabaseServerClient();
  const { data: video } = await supabase
    .from("generated_videos")
    .select("id, title, video_bucket, video_path, subtitle_bucket, subtitle_path")
    .eq("id", id)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!video) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }

  const admin = createSupabaseAdminClient();
  const safeFile = `${String(video.title).replace(/[^a-zA-Z0-9_-]+/g, "-")}.mp4`;

  const [videoSigned, subtitleSigned] = await Promise.all([
    admin.storage
      .from(video.video_bucket as string)
      .createSignedUrl(video.video_path as string, 300, {
        download: body.download ? safeFile : undefined,
      }),
    video.subtitle_bucket && video.subtitle_path
      ? admin.storage
          .from(video.subtitle_bucket as string)
          .createSignedUrl(video.subtitle_path as string, 300)
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (videoSigned.error || !videoSigned.data?.signedUrl) {
    return NextResponse.json(
      { error: videoSigned.error?.message ?? "Failed to sign video URL." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    videoUrl: videoSigned.data.signedUrl,
    subtitleUrl: subtitleSigned.data?.signedUrl ?? null,
    expiresInSeconds: 300,
  });
}
