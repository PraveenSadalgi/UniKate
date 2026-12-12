"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Minimize2,
  RotateCcw,
  Save,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { FullStudentProfile } from "@/lib/data/student-profile";
import {
  countCapturedProfileItems,
  EMPTY_AI_PROFILE_DRAFT,
  type AiProfileDraft,
  type ProfileAssistantMessage,
} from "@/lib/validation/profile-assistant";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form-primitives";

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  0: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const emptySubscribe = () => () => {};

function buildInitialDraft(data?: FullStudentProfile): AiProfileDraft {
  if (!data) return EMPTY_AI_PROFILE_DRAFT;
  const sp = data.studentProfile;
  return {
    fullName: data.profile.full_name || null,
    phone: data.profile.phone || null,
    headline: sp?.headline || null,
    bio: sp?.bio || null,
    institution: sp?.institution || null,
    university: sp?.university || null,
    degree: sp?.degree || null,
    specialization: sp?.specialization || null,
    currentSemester: sp?.current_semester ?? null,
    graduationYear: sp?.graduation_year ?? null,
    cgpa: sp?.cgpa ?? null,
    percentage: sp?.percentage ?? null,
    githubUrl: sp?.github_url || null,
    linkedinUrl: sp?.linkedin_url || null,
    portfolioUrl: sp?.portfolio_url || null,
    softSkills: sp?.soft_skills ?? [],
    careerInterests: sp?.career_interests ?? [],
    preferredRoles: sp?.preferred_roles ?? [],
    preferredLocations: sp?.preferred_locations ?? [],
    technicalSkills: data.skills.map((s) => ({
      skillName: s.skill_name,
      category:
        s.category === "soft" || s.category === "tool" || s.category === "domain"
          ? s.category
          : "technical",
      proficiencyLevel:
        s.proficiency_level === "beginner" || s.proficiency_level === "advanced"
          ? s.proficiency_level
          : "intermediate",
    })),
    projects: data.projects.map((p) => ({
      title: p.title,
      summary: p.summary,
      techStack: p.tech_stack ?? [],
    })),
    internships: data.internships.map((i) => ({
      companyName: i.company_name,
      roleTitle: i.role_title,
      startDate: i.start_date,
      endDate: i.end_date ?? "",
      isCurrent: i.is_current,
      description: i.description ?? "",
      skillsUsed: i.skills_used ?? [],
    })),
    certifications: data.certifications.map((c) => ({
      title: c.title,
      issuingOrganization: c.issuing_organization,
      issueDate: c.issue_date ?? "",
    })),
    achievements: data.achievements.map((a) => ({
      title: a.title,
      category:
        a.category === "hackathon" ||
        a.category === "competition" ||
        a.category === "publication" ||
        a.category === "leadership"
          ? a.category
          : "award",
      issuer: a.issuer ?? "",
      description: a.description ?? "",
    })),
  };
}

function buildOpeningQuestion(draft: AiProfileDraft): string {
  if (!draft.institution || !draft.degree) {
    return "Hey there! 👋🤖 I'm UniBot — tap the mic 🎙️ or type to fill your profile together! First up 🎓: what college & university are you at, what degree/specialization are you studying, and what's your graduation year & CGPA?";
  }
  if (draft.technicalSkills.length === 0) {
    return `Hey ${draft.fullName ?? "rockstar"}! 👋✨ I already see ${draft.degree}${draft.institution ? ` at ${draft.institution}` : ""} 🎓. Tell or speak to me ⚡: what programming languages, tools, and soft skills should we showcase on your profile?`;
  }
  return `Hey ${draft.fullName ?? "there"}! 🚀🤖 Tell or speak to me 🎙️ about a cool project 🛠️, internship 💼, hackathon win 🏆, or dream job role 🎯 you'd like me to add to your profile!`;
}

export function StudentAiProfileAssistant({
  initialData,
  onSaved,
  open: controlledOpen,
  onOpenChange,
}: {
  initialData?: FullStudentProfile;
  onSaved?: (profileCompletion: number) => void;
  open?: boolean;
  onOpenChange?: (nextOpen: boolean) => void;
}) {
  const router = useRouter();
  const initialDraft = buildInitialDraft(initialData);

  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isOpen = controlledOpen ?? uncontrolledOpen;

  function setIsOpen(next: boolean) {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  }

  const [draft, setDraft] = useState<AiProfileDraft>(initialDraft);
  const [messages, setMessages] = useState<ProfileAssistantMessage[]>(() => [
    { role: "assistant", content: buildOpeningQuestion(initialDraft) },
  ]);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const baseInputBeforeSpeechRef = useRef("");
  const assistantContainerRef = useRef<HTMLDivElement | null>(null);
  const onOpenChangeRef = useRef(onOpenChange);

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (assistantContainerRef.current?.contains(target)) return;
      if (
        target instanceof Element &&
        target.closest("[data-ai-buddy-trigger='true']")
      ) {
        return;
      }
      setUncontrolledOpen(false);
      onOpenChangeRef.current?.(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setUncontrolledOpen(false);
        onOpenChangeRef.current?.(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const speechInputSupported = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(getSpeechRecognitionCtor()),
    () => false
  );

  const speechOutputSupported = useSyncExternalStore(
    emptySubscribe,
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => false
  );

  function speakText(text: string) {
    if (!voiceOutputEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    // Strip emoji characters for smoother TTS pronunciation
    const cleanForSpeech = text.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "").trim();
    if (!cleanForSpeech) return;
    const utterance = new SpeechSynthesisUtterance(cleanForSpeech);
    utterance.rate = 1.02;
    window.speechSynthesis.speak(utterance);
  }

  function stopListening() {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsListening(false);
  }

  function toggleListening() {
    setErrorMsg(null);
    if (isListening) {
      stopListening();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorMsg(
        "🎙️ Voice input is not supported in this browser. Please type your response or try Chrome/Edge!"
      );
      return;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    const recognition = new Ctor();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;
    baseInputBeforeSpeechRef.current = inputText.trim();

    recognition.onresult = (event) => {
      const pieces: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        if (res?.[0]?.transcript) {
          pieces.push(res[0].transcript);
        }
      }
      const spoken = pieces.join(" ").trim();
      const prefix = baseInputBeforeSpeechRef.current;
      setInputText(prefix ? `${prefix} ${spoken}` : spoken);
    };

    recognition.onerror = (event) => {
      if (event.error !== "aborted") {
        setErrorMsg(`⚠️ Voice capture error: ${event.error}. Feel free to keep typing!`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setErrorMsg("⚠️ Could not start microphone capture. Check browser mic permissions.");
      setIsListening(false);
    }
  }

  async function handleSendTurn(overrideText?: string) {
    const content = (overrideText ?? inputText).trim();
    if (!content || isSending) return;

    if (isListening) {
      stopListening();
    }

    setErrorMsg(null);
    setSaveSuccess(null);

    const nextMessages: ProfileAssistantMessage[] = [
      ...messages,
      { role: "user", content },
    ];
    setMessages(nextMessages);
    setInputText("");
    setIsSending(true);

    try {
      const response = await fetch("/api/student/profile/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.slice(-20),
          currentDraft: draft,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        assistantReply?: string;
        isComplete?: boolean;
        extractedDraft?: AiProfileDraft;
        error?: string;
      } | null;

      if (!response.ok || !payload?.assistantReply || !payload?.extractedDraft) {
        setErrorMsg(payload?.error ?? "😕 Assistant could not process your answer.");
        return;
      }

      setDraft(payload.extractedDraft);
      setIsComplete(Boolean(payload.isComplete));
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: payload.assistantReply! },
      ]);
      speakText(payload.assistantReply);
    } catch {
      setErrorMsg("🌐 Network error while contacting AI Profile Assistant.");
    } finally {
      setIsSending(false);
    }
  }

  async function handleSaveDraft() {
    if (isSaving) return;
    setErrorMsg(null);
    setSaveSuccess(null);
    setIsSaving(true);

    try {
      const response = await fetch("/api/student/profile/ai-assistant", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft }),
      });

      const payload = (await response.json().catch(() => null)) as {
        saved?: boolean;
        profileCompletion?: number;
        message?: string;
        error?: string;
      } | null;

      if (!response.ok || !payload?.saved) {
        setErrorMsg(payload?.error ?? "Failed to save captured profile fields.");
        return;
      }

      const completion = payload.profileCompletion ?? 0;
      setSaveSuccess(
        `🎉 ${payload.message ?? "Saved!"} Profile completion is now ${completion}% 🚀`
      );
      router.refresh();
      onSaved?.(completion);
    } catch {
      setErrorMsg("🌐 Network error while saving profile data.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleResetSession() {
    if (isListening) stopListening();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    const freshDraft = buildInitialDraft(initialData);
    setDraft(freshDraft);
    setMessages([{ role: "assistant", content: buildOpeningQuestion(freshDraft) }]);
    setInputText("");
    setIsComplete(false);
    setErrorMsg(null);
    setSaveSuccess(null);
  }

  const capturedCount = countCapturedProfileItems(draft);

  return (
    <div ref={assistantContainerRef}>
      {/* Expandable Floating AI Panel anchored above the bottom-right doodle */}
      {isOpen ? (
        <div
          role="dialog"
          aria-label="UniBot AI Profile Assistant"
          className="fixed bottom-24 right-5 z-50 flex max-h-[82vh] w-[calc(100vw-2.5rem)] max-w-3xl flex-col overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-2xl"
        >
          {/* Floating Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-100 bg-gradient-to-r from-[#EFF6FF] via-indigo-50/70 to-violet-50/70 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-indigo-600 text-xl shadow-sm">
                <span role="img" aria-label="Robot mascot">
                  🤖
                </span>
              </div>
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#0F172A]">
                  UniBot Profile Buddy ✨
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    🎙️ Voice + 💬 Chat
                  </span>
                </h3>
                <p className="text-xs text-slate-600">
                  Tell me your story &amp; I&apos;ll auto-fill your profile! 🚀
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {speechOutputSupported ? (
                <Button
                  type="button"
                  size="sm"
                  variant={voiceOutputEnabled ? "default" : "outline"}
                  onClick={() => {
                    const next = !voiceOutputEnabled;
                    setVoiceOutputEnabled(next);
                    if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
                      window.speechSynthesis.cancel();
                    }
                  }}
                >
                  {voiceOutputEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  {voiceOutputEnabled ? "🔊 On" : "🔈 Read"}
                </Button>
              ) : null}
              <Button type="button" size="sm" variant="ghost" onClick={handleResetSession}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setIsOpen(false)}
                aria-label="Minimize AI Profile Assistant"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                Minimize
              </Button>
            </div>
          </div>

          {/* Body: Chat + Live Preview */}
          <div className="grid flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-5">
            {/* Conversation Column */}
            <div className="flex flex-col space-y-3 lg:col-span-3">
              <div className="max-h-72 space-y-3 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-slate-50/40 p-3.5">
                {messages.map((msg, idx) => (
                  <div
                    key={`${msg.role}-${idx}`}
                    className={`flex gap-2 ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {msg.role === "assistant" ? (
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm shadow-xs">
                        🤖
                      </div>
                    ) : null}
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "rounded-br-sm bg-[#2563EB] text-white"
                          : "rounded-bl-sm border border-[#E2E8F0] bg-white text-[#0F172A] shadow-2xs"
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}
                {isSending ? (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" />
                    <span>✨ Thinking &amp; organizing your details...</span>
                  </div>
                ) : null}
              </div>

              {errorMsg ? (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                >
                  {errorMsg}
                </div>
              ) : null}

              {saveSuccess ? (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {saveSuccess}
                </div>
              ) : null}

              <div className="space-y-2">
                <Textarea
                  rows={2}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendTurn();
                    }
                  }}
                  placeholder={
                    isListening
                      ? "🎙️ Listening... speak clearly, then hit Send 🚀"
                      : "💬 Type your answer or click 🎙️ Speak to talk..."
                  }
                  disabled={isSending}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={isListening ? "destructive" : "outline"}
                      onClick={toggleListening}
                      disabled={isSending}
                      title={
                        speechInputSupported
                          ? "Dictate answer using your microphone"
                          : "Speech recognition unavailable in this browser"
                      }
                    >
                      {isListening ? (
                        <>
                          <MicOff className="h-3.5 w-3.5" />
                          🔴 Stop Mic
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5" />
                          🎙️ Speak
                        </>
                      )}
                    </Button>
                    {isListening ? (
                      <span className="animate-pulse text-xs font-medium text-red-600">
                        🎙️ Recording...
                      </span>
                    ) : !speechInputSupported ? (
                      <span className="text-[11px] text-slate-500">
                        💡 Mic works best in Chrome/Edge
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={isSending}
                      onClick={() =>
                        void handleSendTurn("Skip this question and ask the next one.")
                      }
                    >
                      ⏭️ Skip
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={isSending || !inputText.trim()}
                      onClick={() => void handleSendTurn()}
                    >
                      {isSending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Send 🚀
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Structured Preview Column */}
            <div className="flex flex-col justify-between space-y-3 rounded-xl border border-[#E2E8F0] bg-slate-50/50 p-3.5 lg:col-span-2">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    📋 Live Profile Draft
                  </p>
                  <Badge variant={isComplete ? "success" : "navy"}>
                    ✨ {capturedCount} fields
                  </Badge>
                </div>

                <div className="max-h-60 space-y-2 overflow-y-auto text-xs text-slate-600">
                  {draft.institution || draft.degree ? (
                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <p className="font-semibold text-[#0F172A]">🎓 Academics</p>
                      <p>
                        {[draft.degree, draft.specialization].filter(Boolean).join(" · ") ||
                          "Degree pending"}
                      </p>
                      <p className="text-slate-500">
                        {[
                          draft.institution,
                          draft.graduationYear ? `Class of ${draft.graduationYear}` : null,
                          draft.cgpa !== null ? `CGPA ${draft.cgpa}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  ) : null}

                  {draft.headline ? (
                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <p className="font-semibold text-[#0F172A]">💡 Headline</p>
                      <p>{draft.headline}</p>
                    </div>
                  ) : null}

                  {draft.technicalSkills.length > 0 ? (
                    <div>
                      <p className="mb-1 font-semibold text-[#0F172A]">
                        ⚡ Skills ({draft.technicalSkills.length})
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {draft.technicalSkills.slice(0, 10).map((s) => (
                          <Badge key={s.skillName} variant="navy">
                            {s.skillName}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {draft.projects.length > 0 ? (
                    <div>
                      <p className="font-semibold text-[#0F172A]">
                        🛠️ Projects ({draft.projects.length})
                      </p>
                      <ul className="list-disc pl-4 text-slate-600">
                        {draft.projects.slice(0, 3).map((p) => (
                          <li key={p.title}>{p.title}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {draft.internships.length > 0 ? (
                    <div>
                      <p className="font-semibold text-[#0F172A]">
                        💼 Internships ({draft.internships.length})
                      </p>
                      <ul className="list-disc pl-4 text-slate-600">
                        {draft.internships.slice(0, 3).map((i) => (
                          <li key={`${i.companyName}-${i.roleTitle}`}>
                            {i.roleTitle} at {i.companyName}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {draft.certifications.length > 0 || draft.achievements.length > 0 ? (
                    <p className="text-slate-600">
                      📜 {draft.certifications.length} certs · 🏆 {draft.achievements.length}{" "}
                      awards
                    </p>
                  ) : null}

                  {draft.preferredRoles.length > 0 || draft.preferredLocations.length > 0 ? (
                    <p className="text-slate-600">
                      🎯{" "}
                      {[...draft.preferredRoles, ...draft.preferredLocations]
                        .slice(0, 4)
                        .join(", ")}
                    </p>
                  ) : null}
                </div>
              </div>

              <Button
                type="button"
                variant="success"
                className="w-full"
                disabled={isSaving || capturedCount === 0}
                onClick={() => void handleSaveDraft()}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving to Profile...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    ✅ Save to Profile ✨
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Floating Mascot Doodle anchored at Bottom-Right */}
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-label="Toggle AI Profile Buddy"
          className="group relative flex items-center gap-3 rounded-full border-2 border-white bg-gradient-to-r from-[#2563EB] via-indigo-600 to-violet-600 py-2.5 pl-3 pr-4 text-white shadow-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-blue-300"
        >
          <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-2xl backdrop-blur-xs transition-transform duration-200 group-hover:rotate-6 group-hover:scale-110">
            <span role="img" aria-hidden="true">
              {isOpen ? "💬" : "🤖"}
            </span>
            <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full border border-white bg-emerald-400" />
            </span>
          </span>

          <div className="text-left">
            <div className="flex items-center gap-1.5 text-sm font-bold leading-tight">
              <span>{isOpen ? "Close UniBot" : "AI Profile Buddy"}</span>
              <span aria-hidden="true">{isOpen ? "👇" : "✨"}</span>
            </div>
            <div className="text-[11px] font-medium text-blue-100">
              {isListening
                ? "🎙️ Listening now..."
                : capturedCount > 0
                  ? `🎙️ Talk or Type · 🎯 ${capturedCount} filled`
                  : "🎙️ Tap to chat or speak!"}
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
