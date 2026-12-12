import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Award, Briefcase, FolderGit2, GraduationCap, ShieldCheck } from "lucide-react";
import { loadPublicCareerPassport } from "@/lib/data/student-profile";
import { PassportShareTools } from "@/components/student/passport-share-tools";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function PassportContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const passport = await loadPublicCareerPassport(slug);
  if (!passport) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="text-sm font-bold text-[#2563EB]">
          UniKate Digital Career Passport
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <PassportShareTools
            slug={slug}
            fullName={passport.fullName}
            headline={passport.headline}
            topSkills={passport.skills.map((s) => s.skill_name)}
            showPrintButton
          />
          <Badge variant="success">
            <ShieldCheck className="h-3.5 w-3.5" />
            Private Vault Protected
          </Badge>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E2E8F0] bg-[#EFF6FF] text-xl font-bold text-[#2563EB]">
            {passport.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={passport.avatarUrl}
                alt={passport.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              passport.fullName[0]?.toUpperCase() ?? "U"
            )}
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-[#0F172A]">{passport.fullName}</h1>
            {passport.headline ? (
              <p className="text-sm font-medium text-slate-700">{passport.headline}</p>
            ) : null}
            <p className="text-xs text-slate-500">
              {[passport.degree, passport.specialization, passport.institution, passport.graduationYear ? `Class of ${passport.graduationYear}` : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold text-[#2563EB]">
              {passport.githubUrl ? (
                <a href={passport.githubUrl} target="_blank" rel="noreferrer" className="hover:underline">
                  GitHub
                </a>
              ) : null}
              {passport.linkedinUrl ? (
                <a href={passport.linkedinUrl} target="_blank" rel="noreferrer" className="hover:underline">
                  LinkedIn
                </a>
              ) : null}
              {passport.portfolioUrl ? (
                <a href={passport.portfolioUrl} target="_blank" rel="noreferrer" className="hover:underline">
                  Portfolio
                </a>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      {passport.bio ? (
        <Card>
          <CardHeader><CardTitle>About</CardTitle></CardHeader>
          <CardContent className="text-sm leading-relaxed text-slate-700">{passport.bio}</CardContent>
        </Card>
      ) : null}

      {passport.visibleSections.skills !== false && passport.skills.length > 0 ? (
        <Card>
          <CardHeader><CardTitle>Skills</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {passport.skills.map((s) => (
              <Badge key={s.id}>{s.skill_name}</Badge>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {passport.visibleSections.education !== false && passport.education.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-[#2563EB]" />
              Education
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {passport.education.map((e) => (
              <div key={e.id} className="border-b border-[#E2E8F0] pb-2 last:border-none last:pb-0">
                <p className="text-sm font-semibold text-[#0F172A]">
                  {e.level} · {e.institution}
                </p>
                <p className="text-xs text-slate-500">
                  {[e.degree, e.board_or_university, e.end_year].filter(Boolean).join(" · ")}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {passport.visibleSections.projects !== false && passport.projects.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderGit2 className="h-4 w-4 text-[#2563EB]" />
              Projects
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {passport.projects.map((p) => (
              <div key={p.id} className="border-b border-[#E2E8F0] pb-3 last:border-none last:pb-0">
                <p className="text-sm font-semibold text-[#0F172A]">{p.title}</p>
                <p className="mt-1 text-xs text-slate-600">{p.summary}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {passport.visibleSections.internships !== false && passport.internships.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[#2563EB]" />
              Experience
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {passport.internships.map((i) => (
              <div key={i.id}>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {i.role_title} · {i.company_name}
                </p>
                {i.description ? (
                  <p className="text-xs text-slate-600">{i.description}</p>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {passport.visibleSections.achievements !== false && passport.achievements.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#10B981]" />
              Achievements
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {passport.achievements.map((a) => (
              <p key={a.id} className="text-sm text-[#0F172A]">
                <span className="font-semibold">{a.title}</span>
                {a.issuer ? <span className="text-slate-500"> — {a.issuer}</span> : null}
              </p>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

export default function PublicPassportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="min-h-screen bg-[#F8FAFC]">
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-slate-500">
            Loading Career Passport...
          </div>
        }
      >
        <PassportContent params={params} />
      </Suspense>
    </main>
  );
}
