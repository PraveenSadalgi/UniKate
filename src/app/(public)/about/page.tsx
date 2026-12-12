import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="space-y-3 rounded-2xl border border-[#DDE9E4] bg-[#F0F7F4] p-6 sm:p-8">
        <Badge>Team LoadBalancers</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
          About UniKate
        </h1>
        <p className="text-base leading-relaxed text-slate-600">
          UniKate was created to bridge the disconnect between academic learning, credential management, career discovery, and structured corporate recruitment.
        </p>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Design &amp; Security Principles</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600">
            <p>
              Private academic documents stay inside locked storage buckets and are shared strictly on student consent via short-lived signed URLs.
            </p>
            <p>
              Every portal action, company workspace, and interview room is independently authorized at the backend and database RLS layers.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Responsible AI Commitments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600">
            <p>
              Job compatibility scores are deterministic and explainable—never arbitrary AI percentages.
            </p>
            <p>
              Interview integrity monitoring follows <strong>Flag, not reject</strong>: no automatic rejections, no emotion or personality inference, and no default audio/video recording.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
