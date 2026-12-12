"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import type { FullStudentProfile } from "@/lib/data/student-profile";
import { Button } from "@/components/ui/button";

export function AtsResumeSheet({ data }: { data: FullStudentProfile }) {
  const sp = data.studentProfile;
  const technicalSkills = data.skills.map((s) => s.skill_name);
  const softSkills = sp?.soft_skills ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Screen-only toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/student/profile"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0F172A]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Profile
          </Link>
          <span className="text-xs text-slate-400">
            ATS-friendly single-column format ready for Print &rarr; Save as PDF
          </span>
        </div>
        <Button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined") window.print();
          }}
        >
          <Printer className="h-4 w-4" />
          Download / Print ATS PDF
        </Button>
      </div>

      {/* Printable ATS Resume Sheet */}
      <article
        data-keep-light="true"
        className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-[#0F172A] shadow-xs print:border-none print:p-0 print:shadow-none"
      >
        {/* Header */}
        <header className="border-b-2 border-[#0F172A] pb-3">
          <h1 className="text-2xl font-bold tracking-tight">
            {data.profile.full_name || "UniKate Student"}
          </h1>
          {sp?.headline ? (
            <p className="mt-0.5 text-sm font-medium text-slate-700">{sp.headline}</p>
          ) : null}
          <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
            <span>{data.profile.email}</span>
            {data.profile.phone ? <span>· {data.profile.phone}</span> : null}
            {sp?.github_url ? <span>· GitHub: {sp.github_url}</span> : null}
            {sp?.linkedin_url ? <span>· LinkedIn: {sp.linkedin_url}</span> : null}
            {sp?.portfolio_url ? <span>· Portfolio: {sp.portfolio_url}</span> : null}
          </p>
        </header>

        {/* Summary */}
        {sp?.bio ? (
          <section className="mt-4">
            <h2 className="border-b border-slate-300 pb-0.5 text-xs font-bold uppercase tracking-wider text-slate-800">
              Summary
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{sp.bio}</p>
          </section>
        ) : null}

        {/* Education */}
        <section className="mt-4">
          <h2 className="border-b border-slate-300 pb-0.5 text-xs font-bold uppercase tracking-wider text-slate-800">
            Education
          </h2>
          <div className="mt-1.5 space-y-2">
            {sp?.institution || sp?.degree ? (
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold">
                    {sp.institution ?? "University / College"}
                    {sp.university ? ` (${sp.university})` : ""}
                  </p>
                  <p className="text-slate-700">
                    {[sp.degree, sp.specialization].filter(Boolean).join(" — ")}
                    {sp.cgpa !== null && sp.cgpa !== undefined
                      ? ` · CGPA: ${sp.cgpa}/10`
                      : sp.percentage !== null && sp.percentage !== undefined
                        ? ` · Score: ${sp.percentage}%`
                        : ""}
                  </p>
                </div>
                {sp.graduation_year ? (
                  <span className="font-medium text-slate-600">
                    Expected {sp.graduation_year}
                  </span>
                ) : null}
              </div>
            ) : null}

            {data.education.map((edu) => (
              <div key={edu.id} className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold">
                    {edu.level} — {edu.institution}
                  </p>
                  <p className="text-slate-600">
                    {[edu.degree, edu.board_or_university, edu.score_value ? `${edu.score_value} ${edu.score_scale ?? ""}` : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {edu.end_year ? (
                  <span className="text-slate-600">{edu.end_year}</span>
                ) : null}
              </div>
            ))}
          </div>
        </section>

        {/* Skills */}
        {technicalSkills.length > 0 || softSkills.length > 0 ? (
          <section className="mt-4">
            <h2 className="border-b border-slate-300 pb-0.5 text-xs font-bold uppercase tracking-wider text-slate-800">
              Skills
            </h2>
            <div className="mt-1.5 space-y-1 text-xs text-slate-700">
              {technicalSkills.length > 0 ? (
                <p>
                  <span className="font-semibold text-[#0F172A]">Technical &amp; Tools: </span>
                  {technicalSkills.join(", ")}
                </p>
              ) : null}
              {softSkills.length > 0 ? (
                <p>
                  <span className="font-semibold text-[#0F172A]">Soft Skills: </span>
                  {softSkills.join(", ")}
                </p>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* Experience / Internships */}
        {data.internships.length > 0 ? (
          <section className="mt-4">
            <h2 className="border-b border-slate-300 pb-0.5 text-xs font-bold uppercase tracking-wider text-slate-800">
              Experience &amp; Internships
            </h2>
            <div className="mt-1.5 space-y-2.5">
              {data.internships.map((intern) => (
                <div key={intern.id} className="text-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold">
                      {intern.role_title} — {intern.company_name}
                    </p>
                    <span className="text-slate-600">
                      {intern.start_date} – {intern.is_current ? "Present" : intern.end_date ?? ""}
                    </span>
                  </div>
                  {intern.description ? (
                    <p className="mt-0.5 text-slate-700">{intern.description}</p>
                  ) : null}
                  {intern.skills_used && intern.skills_used.length > 0 ? (
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Stack: {intern.skills_used.join(", ")}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Projects */}
        {data.projects.length > 0 ? (
          <section className="mt-4">
            <h2 className="border-b border-slate-300 pb-0.5 text-xs font-bold uppercase tracking-wider text-slate-800">
              Projects
            </h2>
            <div className="mt-1.5 space-y-2.5">
              {data.projects.map((proj) => (
                <div key={proj.id} className="text-xs">
                  <p className="font-bold">
                    {proj.title}
                    {proj.tech_stack && proj.tech_stack.length > 0
                      ? ` (${proj.tech_stack.join(", ")})`
                      : ""}
                  </p>
                  <p className="mt-0.5 text-slate-700">{proj.summary}</p>
                  {proj.highlights && proj.highlights.length > 0 ? (
                    <ul className="mt-0.5 list-disc pl-4 text-slate-600">
                      {proj.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Certifications */}
        {data.certifications.length > 0 ? (
          <section className="mt-4">
            <h2 className="border-b border-slate-300 pb-0.5 text-xs font-bold uppercase tracking-wider text-slate-800">
              Certifications
            </h2>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
              {data.certifications.map((cert) => (
                <li key={cert.id}>
                  <span className="font-semibold text-[#0F172A]">{cert.title}</span> —{" "}
                  {cert.issuing_organization}
                  {cert.issue_date ? ` (${cert.issue_date})` : ""}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Achievements */}
        {data.achievements.length > 0 ? (
          <section className="mt-4">
            <h2 className="border-b border-slate-300 pb-0.5 text-xs font-bold uppercase tracking-wider text-slate-800">
              Achievements &amp; Awards
            </h2>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
              {data.achievements.map((ach) => (
                <li key={ach.id}>
                  <span className="font-semibold text-[#0F172A]">{ach.title}</span>
                  {ach.issuer ? ` — ${ach.issuer}` : ""}
                  {ach.description ? `: ${ach.description}` : ""}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </article>
    </div>
  );
}
