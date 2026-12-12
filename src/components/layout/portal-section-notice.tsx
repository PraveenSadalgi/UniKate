import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/dashboard-primitives";

export function PortalSectionNotice({
  title,
  description,
  phaseLabel,
  plannedCapabilities,
  backHref,
}: {
  title: string;
  description: string;
  phaseLabel: string;
  plannedCapabilities: string[];
  backHref: string;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Overview
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <div className="mb-2 flex items-center gap-2">
            <Badge>{phaseLabel}</Badge>
            <Badge variant="neutral">Route Active</Badge>
          </div>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#0F766E]" />
            Scheduled Module Capabilities
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-slate-600">
            {plannedCapabilities.map((item) => (
              <li
                key={item}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[#0F172A]"
              >
                {item}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
