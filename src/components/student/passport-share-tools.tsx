"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Copy, FileDown, Printer, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PassportShareTools({
  slug,
  fullName,
  headline,
  topSkills = [],
  showPrintButton = false,
  resumeHref,
}: {
  slug?: string | null;
  fullName: string;
  headline?: string | null;
  topSkills?: string[];
  showPrintButton?: boolean;
  resumeHref?: string;
}) {
  const [copiedType, setCopiedType] = useState<"link" | "pitch" | null>(null);

  function resolvePassportUrl(): string {
    if (!slug) return "";
    if (typeof window === "undefined") return `/passport/${slug}`;
    return `${window.location.origin}/passport/${slug}`;
  }

  async function handleCopyLink() {
    const url = resolvePassportUrl();
    if (!url || typeof navigator === "undefined" || !navigator.clipboard) return;
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopiedType("link");
    setTimeout(() => setCopiedType((c) => (c === "link" ? null : c)), 2000);
  }

  async function handleCopyPitch() {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    const url = resolvePassportUrl();
    const lines = [
      `${fullName}${headline ? ` — ${headline}` : ""}`,
      topSkills.length > 0 ? `Core Skills: ${topSkills.slice(0, 6).join(", ")}` : null,
      url ? `UniKate Career Passport: ${url}` : null,
    ].filter(Boolean);
    await navigator.clipboard.writeText(lines.join("\n")).catch(() => {});
    setCopiedType("pitch");
    setTimeout(() => setCopiedType((c) => (c === "pitch" ? null : c)), 2000);
  }

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      {slug ? (
        <Button type="button" size="sm" variant="outline" onClick={() => void handleCopyLink()}>
          {copiedType === "link" ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              Link Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy Passport Link
            </>
          )}
        </Button>
      ) : null}

      <Button type="button" size="sm" variant="outline" onClick={() => void handleCopyPitch()}>
        {copiedType === "pitch" ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            Share Card Copied
          </>
        ) : (
          <>
            <Share2 className="h-3.5 w-3.5" />
            Copy Share Card
          </>
        )}
      </Button>

      {resumeHref ? (
        <Link
          href={resumeHref}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
        >
          <FileDown className="h-3.5 w-3.5 text-[#2563EB]" />
          ATS Resume (PDF)
        </Link>
      ) : null}

      {showPrintButton ? (
        <Button
          type="button"
          size="sm"
          onClick={() => {
            if (typeof window !== "undefined") window.print();
          }}
        >
          <Printer className="h-3.5 w-3.5" />
          Download / Print PDF
        </Button>
      ) : null}
    </div>
  );
}
