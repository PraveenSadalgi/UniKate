import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAuthenticatedContext } from "@/lib/auth/session";
import { loadAuthorizedInterviewRoom } from "@/lib/data/interview-room";
import { InterviewRoomClient } from "@/components/interview/interview-room-client";

async function InterviewRoomLoader({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const ctx = await requireAuthenticatedContext();
  const { sessionId } = await params;
  const bundle = await loadAuthorizedInterviewRoom(sessionId, ctx);

  if (!bundle) {
    notFound();
  }

  return <InterviewRoomClient bundle={bundle} currentUserId={ctx.userId} />;
}

export default function InterviewRoomPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  return (
    <main className="min-h-screen bg-[#F8FAFC]">
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500">
            Verifying interview room authorization...
          </div>
        }
      >
        <InterviewRoomLoader params={params} />
      </Suspense>
    </main>
  );
}
