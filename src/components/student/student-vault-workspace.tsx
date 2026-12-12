"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Clock,
  Download,
  Eye,
  FileText,
  FolderLock,
  History,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { applyExtractedProfileDataAction } from "@/lib/actions/student-profile";
import type { StudentVaultData } from "@/lib/data/student-vault";
import {
  DOCUMENT_CATEGORIES,
  formatShareExpiryCountdown,
  validateVaultFile,
  type ExtractedDocumentPayload,
} from "@/lib/validation/student";
import type { DocumentCategory, DocumentRow } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Progress } from "@/components/ui/form-primitives";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getCategoryLabel(cat: string): string {
  return DOCUMENT_CATEGORIES.find((c) => c.value === cat)?.label ?? cat;
}

export function StudentVaultWorkspace({ data }: { data: StudentVaultData }) {
  const router = useRouter();
  const [tab, setTab] = useState<"vault" | "sharing" | "logs">("vault");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Upload state
  const [uploadCategory, setUploadCategory] = useState<DocumentCategory>("resume");
  const [uploadTitle, setUploadTitle] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Inline rename & preview state
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    mimeType: string;
    url: string;
  } | null>(null);

  // AI extraction consent & review modal
  const [extractConsentDoc, setExtractConsentDoc] = useState<DocumentRow | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractedReview, setExtractedReview] = useState<{
    payload: ExtractedDocumentPayload;
    disclaimer: string;
    selectedSkills: Record<string, boolean>;
    applyEducation: boolean;
  } | null>(null);
  const [savingExtracted, setSavingExtracted] = useState(false);

  // Request approval state
  const [expiryChoices, setExpiryChoices] = useState<Record<string, string>>({});
  const [docChoices, setDocChoices] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const kickoff = setTimeout(() => setNowMs(Date.now()), 0);
    const timer = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      clearTimeout(kickoff);
      clearInterval(timer);
    };
  }, []);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.documents.filter((doc) => {
      const catOk = categoryFilter === "all" || doc.category === categoryFilter;
      const textOk =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.file_name.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [data.documents, searchQuery, categoryFilter]);

  function handleFilePick(file: File | null) {
    if (!file) return;
    const validation = validateVaultFile(uploadCategory, file.type, file.size);
    if (!validation.valid) {
      setFeedback({ ok: false, msg: validation.error });
      setSelectedFile(null);
      return;
    }
    setFeedback(null);
    setSelectedFile(file);
    if (!uploadTitle.trim()) {
      setUploadTitle(file.name.replace(/\.[^.]+$/, ""));
    }
  }

  function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setFeedback({ ok: false, msg: "Select or drop a file first." });
      return;
    }
    const validation = validateVaultFile(
      uploadCategory,
      selectedFile.type,
      selectedFile.size
    );
    if (!validation.valid) {
      setFeedback({ ok: false, msg: validation.error });
      return;
    }

    setFeedback(null);
    setUploadProgress(5);

    const fd = new FormData();
    fd.append("file", selectedFile);
    fd.append("category", uploadCategory);
    fd.append("title", uploadTitle.trim());

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/documents");
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        setUploadProgress(Math.round((ev.loaded / ev.total) * 95));
      }
    };
    xhr.onload = () => {
      setUploadProgress(null);
      try {
        const res = JSON.parse(xhr.responseText) as { error?: string };
        if (xhr.status >= 200 && xhr.status < 300) {
          setSelectedFile(null);
          setUploadTitle("");
          setFeedback({ ok: true, msg: "Document uploaded to private vault." });
          router.refresh();
        } else {
          setFeedback({ ok: false, msg: res.error ?? "Upload failed." });
        }
      } catch {
        setFeedback({ ok: false, msg: "Unexpected server response." });
      }
    };
    xhr.onerror = () => {
      setUploadProgress(null);
      setFeedback({ ok: false, msg: "Network error during upload." });
    };
    xhr.send(fd);
  }

  async function handleSignedAccess(doc: DocumentRow, mode: "preview" | "download") {
    setBusyId(doc.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/documents/${doc.id}/signed-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const json = (await res.json()) as { signedUrl?: string; error?: string };
      if (!res.ok || !json.signedUrl) {
        setFeedback({ ok: false, msg: json.error ?? "Unable to access file." });
        return;
      }

      if (mode === "preview") {
        setPreviewDoc({
          title: doc.title,
          mimeType: doc.mime_type,
          url: json.signedUrl,
        });
      } else {
        window.open(json.signedUrl, "_blank", "noopener,noreferrer");
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleRenameSubmit(docId: string) {
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    setBusyId(docId);
    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ ok: false, msg: json.error ?? "Rename failed." });
      } else {
        setRenamingId(null);
        setFeedback({ ok: true, msg: "Document renamed." });
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleReplaceFile(doc: DocumentRow, file: File | null) {
    if (!file) return;
    const check = validateVaultFile(doc.category, file.type, file.size);
    if (!check.valid) {
      setFeedback({ ok: false, msg: check.error });
      return;
    }
    setBusyId(doc.id);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: "PATCH",
        body: fd,
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ ok: false, msg: json.error ?? "Replacement failed." });
      } else {
        setFeedback({ ok: true, msg: "Document file replaced." });
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(docId: string) {
    setBusyId(docId);
    try {
      const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ ok: false, msg: json.error ?? "Delete failed." });
      } else {
        setFeedback({ ok: true, msg: "Document deleted from vault." });
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function runAiExtraction(doc: DocumentRow) {
    setExtracting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/documents/${doc.id}/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentGranted: true }),
      });
      const json = (await res.json()) as {
        extracted?: ExtractedDocumentPayload;
        disclaimer?: string;
        error?: string;
      };
      if (!res.ok || !json.extracted) {
        setFeedback({ ok: false, msg: json.error ?? "AI extraction failed." });
        setExtractConsentDoc(null);
        return;
      }

      const selectedSkills: Record<string, boolean> = {};
      for (const s of json.extracted.skills) {
        selectedSkills[s] = true;
      }
      setExtractConsentDoc(null);
      setExtractedReview({
        payload: json.extracted,
        disclaimer: json.disclaimer ?? "",
        selectedSkills,
        applyEducation: true,
      });
      router.refresh();
    } finally {
      setExtracting(false);
    }
  }

  async function confirmApplyExtracted() {
    if (!extractedReview) return;
    setSavingExtracted(true);
    try {
      const chosenSkills = extractedReview.payload.skills.filter(
        (s) => extractedReview.selectedSkills[s]
      );
      const res = await applyExtractedProfileDataAction({
        skills: chosenSkills,
        institution: extractedReview.applyEducation
          ? extractedReview.payload.institution
          : null,
        degree: extractedReview.applyEducation
          ? extractedReview.payload.degree
          : null,
        certifications: extractedReview.payload.certifications.map((c) => ({
          title: c.title,
          issuer: c.issuer ?? "",
        })),
        projects: extractedReview.payload.projects.map((p) => ({
          title: p.title,
          summary: p.summary ?? "",
        })),
        achievements: extractedReview.payload.achievements,
      });
      setExtractedReview(null);
      setFeedback({ ok: res.ok, msg: res.message });
      router.refresh();
    } finally {
      setSavingExtracted(false);
    }
  }

  async function handleRequestDecision(
    requestId: string,
    decision: "approve" | "reject" | "revoke"
  ) {
    setBusyId(requestId);
    setFeedback(null);
    try {
      const daysRaw = expiryChoices[requestId] ?? "14";
      const expiresInDays = daysRaw === "never" ? null : Number(daysRaw);
      const res = await fetch(`/api/documents/requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          documentId: docChoices[requestId] || undefined,
          expiresInDays,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ ok: false, msg: json.error ?? "Action failed." });
      } else {
        setFeedback({ ok: true, msg: `Sharing request ${decision}d.` });
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  const pendingRequestsCount = data.requests.filter((r) => r.status === "pending").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart Academic Document Vault"
        description="Private encrypted storage with consent-based sharing, short-lived signed URLs, and opt-in AI extraction."
      />

      {feedback ? (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.msg}
        </div>
      ) : null}

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-emerald-200/70 pb-3">
        <button
          type="button"
          onClick={() => setTab("vault")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
            tab === "vault"
              ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm"
              : "border border-emerald-100 bg-white/90 text-slate-700 hover:bg-emerald-50/60"
          }`}
        >
          My Documents ({data.documents.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("sharing")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
            tab === "sharing"
              ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm"
              : "border border-emerald-100 bg-white/90 text-slate-700 hover:bg-emerald-50/60"
          }`}
        >
          Consent &amp; Sharing Requests
          {pendingRequestsCount > 0 ? (
            <Badge variant="warning">{pendingRequestsCount} pending</Badge>
          ) : null}
        </button>
        <button
          type="button"
          onClick={() => setTab("logs")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
            tab === "logs"
              ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm"
              : "border border-emerald-100 bg-white/90 text-slate-700 hover:bg-emerald-50/60"
          }`}
        >
          <History className="h-4 w-4" />
          Access History ({data.accessLogs.length})
        </button>
      </div>

      {/* Vault Tab */}
      {tab === "vault" ? (
        <div className="space-y-6">
          {/* Upload Card */}
          <Card className="overflow-hidden border-emerald-200/80">
            <div className="h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
            <CardHeader>
              <CardTitle>Upload Academic Document or Resume</CardTitle>
              <CardDescription>
                Stored in private Supabase Storage buckets; never accessible publicly without explicit permission.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpload} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="uploadCategory">Document category</Label>
                    <select
                      id="uploadCategory"
                      value={uploadCategory}
                      onChange={(e) =>
                        setUploadCategory(e.target.value as DocumentCategory)
                      }
                      className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
                    >
                      {DOCUMENT_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="uploadTitle">Document title</Label>
                    <Input
                      id="uploadTitle"
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                      placeholder="e.g., Semester 6 Marksheet"
                    />
                  </div>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    handleFilePick(e.dataTransfer.files?.[0] ?? null);
                  }}
                  className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                    dragActive
                      ? "border-[#2563EB] bg-[#EFF6FF]"
                      : "border-[#E2E8F0] bg-[#F8FAFC]"
                  }`}
                >
                  <UploadCloud className="mb-2 h-8 w-8 text-[#2563EB]" />
                  <p className="text-sm font-medium text-[#0F172A]">
                    {selectedFile
                      ? `${selectedFile.name} (${formatBytes(selectedFile.size)})`
                      : "Drag and drop your file here, or click to browse"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {uploadCategory === "resume"
                      ? "PDF, DOC, DOCX up to 15 MB"
                      : "PDF, PNG, JPEG, WEBP up to 25 MB"}
                  </p>
                  <label className="mt-3 cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-4 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50">
                    Choose File
                    <input
                      type="file"
                      onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
                      className="sr-only"
                    />
                  </label>
                </div>

                {uploadProgress !== null ? (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Uploading securely...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <Progress value={uploadProgress} />
                  </div>
                ) : null}

                <Button type="submit" disabled={!selectedFile || uploadProgress !== null}>
                  {uploadProgress !== null ? "Uploading..." : "Upload to Private Vault"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Search & Filter */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents by title or filename..."
                className="pl-9"
              />
            </div>
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
            >
              <option value="all">All categories</option>
              {DOCUMENT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* Document List */}
          {filteredDocs.length === 0 ? (
            <EmptyState
              icon={FolderLock}
              title="No documents match your filter"
              description="Upload academic marksheets, certificates, or resumes above to organize your Academic Vault."
            />
          ) : (
            <div className="space-y-3">
              {filteredDocs.map((doc) => (
                <Card key={doc.id}>
                  <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                        <FileText className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 space-y-1">
                        {renamingId === doc.id ? (
                          <div className="flex items-center gap-2">
                            <Input
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              className="h-8 text-sm"
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleRenameSubmit(doc.id)}
                            >
                              Save
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setRenamingId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <p className="truncate text-sm font-semibold text-[#0F172A]">
                            {doc.title}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <Badge>{getCategoryLabel(doc.category)}</Badge>
                          <span>{doc.file_name}</span>
                          <span>· {formatBytes(doc.file_size_bytes)}</span>
                          <span>· Status: {doc.status}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === doc.id}
                        onClick={() => handleSignedAccess(doc, "preview")}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === doc.id}
                        onClick={() => handleSignedAccess(doc, "download")}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setExtractConsentDoc(doc)}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        AI Extract
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setRenamingId(doc.id);
                          setRenameValue(doc.title);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Rename
                      </Button>
                      <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                        <RefreshCw className="h-3.5 w-3.5" />
                        Replace
                        <input
                          type="file"
                          onChange={(e) =>
                            handleReplaceFile(doc, e.target.files?.[0] ?? null)
                          }
                          className="sr-only"
                        />
                      </label>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busyId === doc.id}
                        onClick={() => handleDelete(doc.id)}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Consent & Sharing Tab */}
      {tab === "sharing" ? (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Incoming Recruiter Access Requests</CardTitle>
              <CardDescription>
                Approve with optional expiry, decline, or revoke recruiter access at any time.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.requests.length === 0 ? (
                <EmptyState
                  icon={FolderLock}
                  title="No document access requests"
                  description="When a company reviews your job application and requests an academic document, it will appear here for your approval."
                />
              ) : (
                data.requests.map((req) => (
                  <div
                    key={req.id}
                    className="space-y-3 rounded-xl border border-[#E2E8F0] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">
                          {req.companyName}
                        </p>
                        <p className="text-xs text-slate-600">
                          Requested:{" "}
                          {req.documentTitle ??
                            (req.requested_category
                              ? getCategoryLabel(req.requested_category)
                              : "Supporting document")}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Purpose: {req.purpose}
                        </p>
                      </div>
                      <Badge
                        variant={
                          req.status === "approved"
                            ? "success"
                            : req.status === "pending"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {req.status}
                      </Badge>
                    </div>

                    {req.status === "pending" ? (
                      <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-3">
                        {!req.document_id ? (
                          <select
                            value={docChoices[req.id] ?? ""}
                            onChange={(e) =>
                              setDocChoices((prev) => ({
                                ...prev,
                                [req.id]: e.target.value,
                              }))
                            }
                            className="h-8 rounded-md border border-[#E2E8F0] bg-white px-2 text-xs"
                          >
                            <option value="">Select matching document...</option>
                            {data.documents.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.title} ({getCategoryLabel(d.category)})
                              </option>
                            ))}
                          </select>
                        ) : null}

                        <select
                          aria-label="Access duration"
                          value={expiryChoices[req.id] ?? "14"}
                          onChange={(e) =>
                            setExpiryChoices((prev) => ({
                              ...prev,
                              [req.id]: e.target.value,
                            }))
                          }
                          className="h-8 rounded-md border border-[#E2E8F0] bg-white px-2 text-xs"
                        >
                          <option value="7">Expires in 7 days</option>
                          <option value="14">Expires in 14 days</option>
                          <option value="30">Expires in 30 days</option>
                          <option value="never">No automatic expiry</option>
                        </select>

                        <Button
                          type="button"
                          size="sm"
                          variant="success"
                          disabled={busyId === req.id}
                          onClick={() => handleRequestDecision(req.id, "approve")}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyId === req.id}
                          onClick={() => handleRequestDecision(req.id, "reject")}
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </div>
                    ) : req.status === "approved" ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                        {(() => {
                          const matchingPerm = data.permissions.find(
                            (p) =>
                              !p.revoked_at &&
                              p.company_id === req.company_id &&
                              (!req.document_id || p.document_id === req.document_id)
                          );
                          const statusInfo = formatShareExpiryCountdown(
                            matchingPerm?.expires_at ?? req.requested_expires_at,
                            matchingPerm?.revoked_at ?? null,
                            nowMs
                          );
                          return (
                            <Badge variant={statusInfo.tone}>
                              <Clock className="h-3 w-3" />
                              {statusInfo.label}
                            </Badge>
                          );
                        })()}
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={busyId === req.id}
                          onClick={() => handleRequestDecision(req.id, "revoke")}
                        >
                          Revoke Access
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active &amp; Historical Document Permissions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.permissions.length === 0 ? (
                <p className="text-sm text-slate-500">No permissions granted yet.</p>
              ) : (
                data.permissions.map((perm) => {
                  const countdown = formatShareExpiryCountdown(
                    perm.expires_at,
                    perm.revoked_at,
                    nowMs
                  );
                  return (
                    <div
                      key={perm.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#0F172A]">
                          {perm.documentTitle} &rarr; {perm.companyName}
                        </p>
                        <p className="text-xs text-slate-500">
                          Granted {new Date(perm.granted_at).toLocaleDateString()}
                          {perm.expires_at
                            ? ` · Expires ${new Date(perm.expires_at).toLocaleDateString()}`
                            : " · No expiry"}
                        </p>
                      </div>
                      <Badge variant={countdown.tone}>
                        <Clock className="h-3 w-3" />
                        {countdown.label}
                      </Badge>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Access Logs Tab */}
      {tab === "logs" ? (
        <Card>
          <CardHeader>
            <CardTitle>Document Access Audit Log</CardTitle>
            <CardDescription>
              Every short-lived preview, download, and AI extraction event is logged with timestamps.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.accessLogs.length === 0 ? (
              <p className="text-sm text-slate-500">No document access events logged yet.</p>
            ) : (
              data.accessLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-[#0F172A]">
                      {log.documentTitle} ·{" "}
                      <span className="text-[#2563EB]">{log.action}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      By {log.accessorName}
                      {log.companyName ? ` (${log.companyName})` : " (You)"}
                    </p>
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(log.accessed_at).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Preview Modal */}
      {previewDoc ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4">
          <div className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3">
              <p className="text-sm font-semibold text-[#0F172A]">
                {previewDoc.title} (Signed URL valid 120s)
              </p>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 bg-slate-100 p-2">
              {previewDoc.mimeType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewDoc.url}
                  alt={previewDoc.title}
                  className="mx-auto max-h-full object-contain"
                />
              ) : (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.title}
                  className="h-full w-full rounded-lg bg-white"
                />
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* AI Extraction Explicit Consent Dialog */}
      {extractConsentDoc ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center gap-2 text-[#2563EB]">
              <ShieldAlert className="h-5 w-5" />
              <h3 className="text-base font-bold text-[#0F172A]">
                Consent for AI Document Extraction
              </h3>
            </div>
            <p className="text-sm text-slate-600">
              You are about to send{" "}
              <strong className="text-[#0F172A]">{extractConsentDoc.title}</strong>{" "}
              to Google Gemini to extract skills, education, projects, and achievements.
            </p>
            <p className="mt-2 rounded-lg bg-[#EFF6FF] p-3 text-xs text-slate-700">
              AI extraction is assistive only and does not verify document authenticity. You will review and confirm every extracted field before your profile is updated.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={extracting}
                onClick={() => setExtractConsentDoc(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={extracting}
                onClick={() => runAiExtraction(extractConsentDoc)}
              >
                {extracting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Extracting...
                  </>
                ) : (
                  "I Consent — Extract Info"
                )}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* AI Extraction Review & Confirm Modal */}
      {extractedReview ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#0F172A]">
              Review Extracted Details Before Saving
            </h3>
            <p className="mt-1 text-xs text-amber-700">{extractedReview.disclaimer}</p>

            <div className="mt-4 space-y-4 text-sm">
              {extractedReview.payload.institution || extractedReview.payload.degree ? (
                <label className="flex items-start gap-2 rounded-lg border border-[#E2E8F0] p-3">
                  <input
                    type="checkbox"
                    checked={extractedReview.applyEducation}
                    onChange={(e) =>
                      setExtractedReview((prev) =>
                        prev ? { ...prev, applyEducation: e.target.checked } : null
                      )
                    }
                    className="mt-1 accent-[#2563EB]"
                  />
                  <div>
                    <p className="font-semibold text-[#0F172A]">Institution &amp; Degree</p>
                    <p className="text-xs text-slate-600">
                      {[extractedReview.payload.institution, extractedReview.payload.degree]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </label>
              ) : null}

              {extractedReview.payload.skills.length > 0 ? (
                <div className="space-y-2">
                  <p className="font-semibold text-[#0F172A]">Extracted Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {extractedReview.payload.skills.map((skill) => (
                      <label
                        key={skill}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] px-3 py-1 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(extractedReview.selectedSkills[skill])}
                          onChange={(e) =>
                            setExtractedReview((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    selectedSkills: {
                                      ...prev.selectedSkills,
                                      [skill]: e.target.checked,
                                    },
                                  }
                                : null
                            )
                          }
                          className="accent-[#2563EB]"
                        />
                        {skill}
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}

              {extractedReview.payload.certifications.length > 0 ? (
                <div>
                  <p className="font-semibold text-[#0F172A]">
                    Certifications ({extractedReview.payload.certifications.length})
                  </p>
                  <ul className="mt-1 list-disc pl-5 text-xs text-slate-600">
                    {extractedReview.payload.certifications.map((c, idx) => (
                      <li key={idx}>
                        {c.title} {c.issuer ? `— ${c.issuer}` : ""}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {extractedReview.payload.projects.length > 0 ? (
                <div>
                  <p className="font-semibold text-[#0F172A]">
                    Projects ({extractedReview.payload.projects.length})
                  </p>
                  <ul className="mt-1 list-disc pl-5 text-xs text-slate-600">
                    {extractedReview.payload.projects.map((p, idx) => (
                      <li key={idx}>{p.title}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={savingExtracted}
                onClick={() => setExtractedReview(null)}
              >
                Discard
              </Button>
              <Button
                type="button"
                disabled={savingExtracted}
                onClick={confirmApplyExtracted}
              >
                {savingExtracted ? "Saving..." : "Confirm & Save to Profile"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
