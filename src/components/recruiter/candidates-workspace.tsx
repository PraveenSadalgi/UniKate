"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, UserCheck } from "lucide-react";
import type { RecruiterApplicationView } from "@/lib/data/recruiter";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/form-primitives";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";

export function CandidatesDirectoryWorkspace({
  applications,
}: {
  applications: RecruiterApplicationView[];
}) {
  const [query, setQuery] = useState("");
  const [degreeFilter, setDegreeFilter] = useState("all");

  // Deduplicate candidates across company applications
  const candidates = useMemo(() => {
    const map = new Map<string, RecruiterApplicationView>();
    for (const app of applications) {
      if (!map.has(app.student_id)) {
        map.set(app.student_id, app);
      }
    }
    return Array.from(map.values());
  }, [applications]);

  const degrees = useMemo(() => {
    const set = new Set<string>();
    for (const c of candidates) {
      if (c.degree) set.add(c.degree);
    }
    return Array.from(set);
  }, [candidates]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return candidates.filter((c) => {
      const degOk = degreeFilter === "all" || c.degree === degreeFilter;
      const textOk =
        !q ||
        c.studentName.toLowerCase().includes(q) ||
        (c.institution ?? "").toLowerCase().includes(q) ||
        c.skills.some((s) => s.toLowerCase().includes(q));
      return degOk && textOk;
    });
  }, [candidates, query, degreeFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Candidate Directory"
        description="Explore candidates who have applied to your company roles, filter by qualifications, and review consented credentials."
        actions={
          <Link
            href="/recruiter/applications"
            className="inline-flex items-center rounded-lg bg-[#B45309] px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
          >
            Open Full ATS Pipeline
          </Link>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search candidates by name, college, or skill..."
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter by degree"
          value={degreeFilter}
          onChange={(e) => setDegreeFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
        >
          <option value="all">All degrees</option>
          {degrees.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No candidates found"
          description="Candidates appear here once they apply to one of your published job postings."
          actionLabel="Manage Job Postings"
          actionHref="/recruiter/jobs"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((c) => (
            <Card key={c.student_id}>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#0F172A]">
                      {c.studentName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {[c.degree, c.specialization, c.institution, c.graduationYear]
                        .filter(Boolean)
                        .join(" · ") || c.studentEmail}
                    </p>
                  </div>
                  {c.cgpa ? <Badge variant="success">CGPA {c.cgpa}</Badge> : null}
                </div>

                {c.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {c.skills.slice(0, 8).map((s) => (
                      <Badge key={s}>{s}</Badge>
                    ))}
                  </div>
                ) : null}

                <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs">
                  <span className="text-slate-500">
                    {c.permittedDocuments.length} shared document(s)
                  </span>
                  <Link
                    href="/recruiter/applications"
                    className="font-semibold text-[#0F766E] hover:underline"
                  >
                    Review in ATS &rarr;
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
