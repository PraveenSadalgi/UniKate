import { normalizeSkillName } from "@/lib/auth/validation";

/**
 * Deterministic alias map so equivalent skill spellings match consistently
 * without arbitrary AI scoring.
 */
const SKILL_ALIASES: Record<string, string> = {
  js: "javascript",
  "javascript es6": "javascript",
  ts: "typescript",
  reactjs: "react",
  "react.js": "react",
  nextjs: "next.js",
  "next js": "next.js",
  nodejs: "node.js",
  "node js": "node.js",
  node: "node.js",
  postgres: "postgresql",
  psql: "postgresql",
  py: "python",
  k8s: "kubernetes",
  "tailwind css": "tailwindcss",
  tailwind: "tailwindcss",
  "c++": "cpp",
  "c#": "csharp",
  ml: "machine learning",
  ai: "artificial intelligence",
};

export function canonicalizeSkill(raw: string): string {
  const norm = normalizeSkillName(raw);
  return SKILL_ALIASES[norm] ?? norm;
}

export interface JobMatchingJobInput {
  id: string;
  title: string;
  location: string;
  workplaceType: "on_site" | "hybrid" | "remote";
  minCgpa: number | null;
  minPercentage: number | null;
  minExperienceYears: number;
  eligibleGraduationYears: number[];
  applicationDeadline: string | null;
  eligibleCourses: Array<{ degree: string; specialization: string | null }>;
  requiredSkills: Array<{ skillName: string; isMandatory: boolean }>;
}

export interface JobMatchingStudentInput {
  degree: string | null;
  specialization: string | null;
  graduationYear: number | null;
  cgpa: number | null;
  percentage: number | null;
  skills: string[];
  projectTechStacks: string[][];
  projectCount: number;
  internshipMonths: number;
  certifications: Array<{ title: string; skillsCovered: string[] }>;
  careerInterests: string[];
  preferredRoles: string[];
  preferredLocations: string[];
  hasResume: boolean;
}

export interface CompatibilityBreakdown {
  isEligible: boolean;
  eligibilityFailures: string[];
  totalScore: number; // 0..100
  technicalSkillScore: number; // 0..40
  educationScore: number; // 0..25
  projectResumeScore: number; // 0..20
  certificationScore: number; // 0..10
  careerInterestScore: number; // 0..5
  matchedSkills: string[];
  missingSkills: string[];
  explanation: {
    summary: string;
    disclaimer: string;
    weights: {
      technicalSkills: 40;
      education: 25;
      projectsAndResume: 20;
      certifications: 10;
      careerInterest: 5;
    };
  };
}

function roundOneDecimal(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Deterministic, documented, and reproducible job compatibility scoring.
 * 1. Evaluates mandatory eligibility requirements first.
 * 2. Computes weighted score across:
 *    - Technical skill relevance: 40%
 *    - Educational relevance: 25%
 *    - Projects & resume relevance: 20%
 *    - Certification relevance: 10%
 *    - Career interest alignment: 5%
 */
export function evaluateJobCompatibility(
  job: JobMatchingJobInput,
  student: JobMatchingStudentInput,
  nowMs = Date.now()
): CompatibilityBreakdown {
  const eligibilityFailures: string[] = [];

  // 1. Deadline check
  if (job.applicationDeadline) {
    const deadlineMs = new Date(job.applicationDeadline).getTime();
    if (Number.isFinite(deadlineMs) && deadlineMs < nowMs) {
      eligibilityFailures.push("Application deadline has passed.");
    }
  }

  // 2. Graduation year check
  if (job.eligibleGraduationYears.length > 0) {
    if (
      !student.graduationYear ||
      !job.eligibleGraduationYears.includes(student.graduationYear)
    ) {
      eligibilityFailures.push(
        `Requires graduation year: ${job.eligibleGraduationYears.join(", ")}.`
      );
    }
  }

  // 3. Academic score cutoffs
  if (job.minCgpa !== null) {
    if (student.cgpa === null || student.cgpa < job.minCgpa) {
      eligibilityFailures.push(`Requires minimum CGPA of ${job.minCgpa}.`);
    }
  }
  if (job.minPercentage !== null) {
    if (student.percentage === null || student.percentage < job.minPercentage) {
      eligibilityFailures.push(
        `Requires minimum academic percentage of ${job.minPercentage}%.`
      );
    }
  }

  // 4. Course / degree eligibility
  let courseMatched = job.eligibleCourses.length === 0;
  let specializationMatched = false;
  if (job.eligibleCourses.length > 0) {
    const stuDeg = normalizeSkillName(student.degree ?? "");
    const stuSpec = normalizeSkillName(student.specialization ?? "");
    for (const c of job.eligibleCourses) {
      const reqDeg = normalizeSkillName(c.degree);
      const reqSpec = c.specialization ? normalizeSkillName(c.specialization) : "";
      const degOk =
        Boolean(stuDeg) && (stuDeg.includes(reqDeg) || reqDeg.includes(stuDeg));
      const specOk =
        !reqSpec ||
        (Boolean(stuSpec) && (stuSpec.includes(reqSpec) || reqSpec.includes(stuSpec)));
      if (degOk && specOk) {
        courseMatched = true;
        if (reqSpec && specOk) specializationMatched = true;
        break;
      }
    }
    if (!courseMatched) {
      const allowed = job.eligibleCourses
        .map((c) => (c.specialization ? `${c.degree} (${c.specialization})` : c.degree))
        .join(", ");
      eligibilityFailures.push(`Requires eligible degree: ${allowed}.`);
    }
  }

  // 5. Experience check
  const studentExpYears = student.internshipMonths / 12;
  if (job.minExperienceYears > 0 && studentExpYears < job.minExperienceYears) {
    eligibilityFailures.push(
      `Requires at least ${job.minExperienceYears} year(s) of experience.`
    );
  }

  const isEligible = eligibilityFailures.length === 0;

  // --- Weighted Scoring (40 / 25 / 20 / 10 / 5) ---

  // A. Technical Skill Relevance (40%)
  const studentSkillSet = new Set(student.skills.map(canonicalizeSkill));
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  let totalWeight = 0;
  let earnedWeight = 0;
  for (const req of job.requiredSkills) {
    const canon = canonicalizeSkill(req.skillName);
    const weight = req.isMandatory ? 2 : 1;
    totalWeight += weight;
    if (studentSkillSet.has(canon)) {
      earnedWeight += weight;
      matchedSkills.push(req.skillName);
    } else {
      missingSkills.push(req.skillName);
    }
  }

  const technicalSkillScore =
    totalWeight > 0
      ? roundOneDecimal((earnedWeight / totalWeight) * 40)
      : studentSkillSet.size > 0
        ? 30
        : 15;

  // B. Educational Relevance (25%)
  let educationScore = 0;
  if (courseMatched && student.degree) {
    educationScore += specializationMatched ? 18 : 15;
  } else if (student.degree) {
    educationScore += 8;
  }
  if (student.cgpa !== null) {
    educationScore += Math.min(7, (student.cgpa / 10) * 7);
  } else if (student.percentage !== null) {
    educationScore += Math.min(7, (student.percentage / 100) * 7);
  }
  educationScore = roundOneDecimal(Math.min(25, educationScore));

  // C. Projects & Resume Relevance (20%)
  const jobSkillCanonSet = new Set(
    job.requiredSkills.map((s) => canonicalizeSkill(s.skillName))
  );
  const projectStackCanon = new Set(
    student.projectTechStacks.flat().map(canonicalizeSkill)
  );
  let projectOverlapCount = 0;
  for (const sk of jobSkillCanonSet) {
    if (projectStackCanon.has(sk)) projectOverlapCount += 1;
  }

  const projectRelevanceRatio =
    jobSkillCanonSet.size > 0
      ? Math.min(1, projectOverlapCount / Math.min(jobSkillCanonSet.size, 3))
      : student.projectCount > 0
        ? 0.8
        : 0;
  const projectScorePart =
    projectRelevanceRatio * 10 + (student.projectCount > 0 ? 4 : 0);
  const resumeScorePart = student.hasResume ? 6 : 0;
  const projectResumeScore = roundOneDecimal(
    Math.min(20, projectScorePart + resumeScorePart)
  );

  // D. Certification Relevance (10%)
  let certMatchCount = 0;
  for (const cert of student.certifications) {
    const certTokens = [
      cert.title,
      ...cert.skillsCovered,
    ].map(canonicalizeSkill);
    const hasOverlap = Array.from(jobSkillCanonSet).some((reqSk) =>
      certTokens.some((ct) => ct.includes(reqSk) || reqSk.includes(ct))
    );
    if (hasOverlap) certMatchCount += 1;
  }
  const certificationScore = roundOneDecimal(
    Math.min(
      10,
      certMatchCount * 4 + (student.certifications.length > 0 ? 2 : 0)
    )
  );

  // E. Career Interest Alignment (5%)
  const titleNorm = normalizeSkillName(job.title);
  const locNorm = normalizeSkillName(job.location);
  const roleOrInterestMatch = [
    ...student.careerInterests,
    ...student.preferredRoles,
  ].some((item) => {
    const n = normalizeSkillName(item);
    return n && (titleNorm.includes(n) || n.includes(titleNorm));
  });
  const locationMatch =
    job.workplaceType === "remote" ||
    student.preferredLocations.some((l) => {
      const n = normalizeSkillName(l);
      return n && (locNorm.includes(n) || n === "remote");
    });

  const careerInterestScore = roundOneDecimal(
    (roleOrInterestMatch ? 3 : 0) + (locationMatch ? 2 : 0)
  );

  const totalScore = roundOneDecimal(
    Math.min(
      100,
      technicalSkillScore +
        educationScore +
        projectResumeScore +
        certificationScore +
        careerInterestScore
    )
  );

  const summary = isEligible
    ? `You meet all mandatory eligibility checks and match ${matchedSkills.length} of ${job.requiredSkills.length} listed skill(s).`
    : `Mandatory eligibility check(s) not met: ${eligibilityFailures.join(" ")}`;

  return {
    isEligible,
    eligibilityFailures,
    totalScore,
    technicalSkillScore,
    educationScore,
    projectResumeScore,
    certificationScore,
    careerInterestScore,
    matchedSkills,
    missingSkills,
    explanation: {
      summary,
      disclaimer:
        "Compatibility scores represent profile alignment based on deterministic weights, not the probability of getting hired.",
      weights: {
        technicalSkills: 40,
        education: 25,
        projectsAndResume: 20,
        certifications: 10,
        careerInterest: 5,
      },
    },
  };
}
