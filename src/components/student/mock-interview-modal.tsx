"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Bot,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type {
  MockInterviewMessage,
  MockInterviewTurnResult,
} from "@/lib/validation/mock-interview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form-primitives";

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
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

export function MockInterviewModal({
  jobId,
  jobTitle,
  companyName,
  onClose,
}: {
  jobId: string;
  jobTitle: string;
  companyName: string;
  onClose: () => void;
}) {
  const [roundFocus, setRoundFocus] = useState<"mixed" | "technical" | "behavioral">("mixed");
  const [started, setStarted] = useState(false);
  const [messages, setMessages] = useState<MockInterviewMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [latestEval, setLatestEval] = useState<MockInterviewTurnResult | null>(null);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const baseInputRef = useRef("");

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

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function speakText(text: string) {
    if (!voiceOutputEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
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
      setErrorMsg("Microphone dictation works best in Chrome or Edge. You can type anytime.");
      return;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    baseInputRef.current = inputText.trim();

    rec.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const chunk = event.results[i]?.[0]?.transcript;
        if (chunk) parts.push(chunk);
      }
      const spoken = parts.join(" ").trim();
      setInputText(baseInputRef.current ? `${baseInputRef.current} ${spoken}` : spoken);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  }

  async function runTurn(nextMessages: MockInterviewMessage[]) {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/student/mock-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId,
          roundFocus,
          messages: nextMessages,
        }),
      });
      const json = (await res.json().catch(() => null)) as
        | (MockInterviewTurnResult & { error?: string })
        | null;
      if (!res.ok || !json?.assistantReply) {
        setErrorMsg(json?.error ?? "Unable to continue mock interview.");
        return;
      }
      setStarted(true);
      setLatestEval(json);
      setMessages([
        ...nextMessages,
        { role: "assistant", content: json.assistantReply },
      ]);
      speakText(json.assistantReply);
    } catch {
      setErrorMsg("Network error contacting mock interviewer.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSendAnswer() {
    const trimmed = inputText.trim();
    if (!trimmed || loading) return;
    if (isListening) stopListening();
    const updated: MockInterviewMessage[] = [
      ...messages,
      { role: "user", content: trimmed },
    ];
    setMessages(updated);
    setInputText("");
    await runTurn(updated);
  }

  return (
    <div
      role="dialog"
      aria-label={`AI Mock Interview for ${jobTitle}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/65 p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
              <Bot className="h-5 w-5 text-[#2563EB]" />
              AI Mock Interview · {jobTitle}
            </h3>
            <p className="text-xs text-slate-500">
              {companyName} · Practice 5 tailored questions by typing or speaking 🎙️
            </p>
          </div>

          <div className="flex items-center gap-2">
            {latestEval ? (
              <Badge variant={latestEval.isComplete ? "success" : "navy"}>
                Q{latestEval.questionNumber}/5
              </Badge>
            ) : null}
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
                {voiceOutputEnabled ? "Voice On" : "Read Aloud"}
              </Button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mock interview"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        {!started ? (
          <div className="space-y-4 p-6">
            <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] p-4 text-sm text-[#0F172A]">
              <p className="font-semibold">Choose your mock interview focus:</p>
              <p className="mt-1 text-xs text-slate-600">
                Questions are tailored to {companyName}&apos;s required skills and your UniKate profile/projects. Weak areas automatically link to AI revision videos.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  {
                    key: "mixed",
                    title: "Balanced Mix",
                    desc: "Tech skills, projects, and scenario questions",
                  },
                  {
                    key: "technical",
                    title: "Technical Deep Dive",
                    desc: "Architecture, problem solving & stack fluency",
                  },
                  {
                    key: "behavioral",
                    title: "HR & Behavioral",
                    desc: "STAR stories, teamwork & ownership",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setRoundFocus(opt.key)}
                  className={`rounded-xl border p-3.5 text-left transition-colors ${
                    roundFocus === opt.key
                      ? "border-[#2563EB] bg-[#EFF6FF]"
                      : "border-[#E2E8F0] hover:bg-slate-50"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#0F172A]">{opt.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{opt.desc}</p>
                </button>
              ))}
            </div>

            {errorMsg ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {errorMsg}
              </div>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={loading}
                onClick={() => void runTurn([])}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Preparing Interview...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Start Mock Interview
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid flex-1 gap-4 overflow-y-auto p-5 lg:grid-cols-5">
            {/* Interview Chat */}
            <div className="flex flex-col space-y-3 lg:col-span-3">
              <div className="max-h-80 flex-1 space-y-3 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                {messages.map((m, idx) => (
                  <div
                    key={`${m.role}-${idx}`}
                    className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        m.role === "user"
                          ? "bg-[#2563EB] text-white"
                          : "border border-[#E2E8F0] bg-white text-[#0F172A]"
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))}
                {loading ? (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" />
                    Evaluating your answer &amp; preparing next question...
                  </div>
                ) : null}
              </div>

              {errorMsg ? (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {errorMsg}
                </div>
              ) : null}

              {!latestEval?.isComplete ? (
                <div className="space-y-2">
                  <Textarea
                    rows={3}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void handleSendAnswer();
                      }
                    }}
                    placeholder={
                      isListening
                        ? "🎙️ Listening to your interview answer..."
                        : "Type or speak your interview response..."
                    }
                    disabled={loading}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={isListening ? "destructive" : "outline"}
                      onClick={toggleListening}
                      disabled={loading || !speechInputSupported}
                    >
                      {isListening ? (
                        <>
                          <MicOff className="h-3.5 w-3.5" />
                          Stop Mic
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5" />
                          Speak Answer
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={loading || !inputText.trim()}
                      onClick={() => void handleSendAnswer()}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Submit Answer
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
                  Practice round complete! Review your improvement topics on the right or close to return to jobs.
                </div>
              )}
            </div>

            {/* Live Feedback & Revision Video Links */}
            <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 lg:col-span-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Live Coaching Feedback
                </p>
                {latestEval?.feedbackScore !== null &&
                latestEval?.feedbackScore !== undefined ? (
                  <Badge variant={latestEval.feedbackScore >= 75 ? "success" : "navy"}>
                    Score {latestEval.feedbackScore}/100
                  </Badge>
                ) : null}
              </div>

              {latestEval?.coachingNote ? (
                <div className="rounded-lg border border-blue-100 bg-white p-3 text-xs text-slate-700">
                  <p className="font-semibold text-[#0F172A]">Interviewer Note</p>
                  <p className="mt-1 leading-relaxed">{latestEval.coachingNote}</p>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Submit your first answer to receive real-time rubric feedback and targeted study recommendations.
                </p>
              )}

              {latestEval?.strengths && latestEval.strengths.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-emerald-700">Strengths</p>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
                    {latestEval.strengths.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {latestEval?.improvementTopics && latestEval.improvementTopics.length > 0 ? (
                <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Recommended Revision Videos
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {latestEval.improvementTopics.map((topic) => (
                      <Link
                        key={topic}
                        href={`/student/learning?skill=${encodeURIComponent(topic)}&jobId=${jobId}`}
                        className="inline-flex items-center justify-between rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-[#2563EB] hover:bg-[#EFF6FF]"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5" />
                          Learn {topic}
                        </span>
                        <span>&rarr;</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
