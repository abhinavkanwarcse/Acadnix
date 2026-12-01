"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bot,
  Send,
  Sparkles,
  BookOpen,
  Copy,
  Check,
  Layers,
  FileText,
  AlertCircle,
  Lightbulb,
  Paperclip,
  X,
  Trash2,
  Upload,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { DataStore } from "@/lib/data-store";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  provider?: string;
  notice?: string;
  isFallback?: boolean;
  source?: "gemini" | "curriculum_fallback" | "offline_demo";
  quotaExhausted?: boolean;
  model?: string;
  failoverOccurred?: boolean;
}

let messageIdCounter = 0;
function createMessageId(prefix: string): string {
  messageIdCounter += 1;
  return `${prefix}-${messageIdCounter}`;
}

export default function AiAssistantPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[calc(100vh-8rem)] flex items-center justify-center">
          <Sparkles className="w-8 h-8 text-indigo-600 animate-pulse" />
        </div>
      }
    >
      <AiAssistantContent />
    </Suspense>
  );
}

function AiAssistantContent() {
  const { profile } = useAuth();
  const searchParams = useSearchParams();
  const initialSubject = searchParams.get("subject") || "Computer Science & Engineering";

  const [subject, setSubject] = useState<string>(initialSubject);
  const [availableSubjects] = useState<string[]>(() => {
    const courseNames = DataStore.getCourses().map((c) => c.name);
    return Array.from(
      new Set([
        "Computer Science & Engineering",
        "GATE CSE",
        "DSA & Competitive Programming",
        ...courseNames,
      ])
    );
  });

  const welcomeMessage: ChatMessage = {
    id: "msg-welcome",
    role: "assistant",
    content: `👋 Hello ${profile?.full_name?.split(" ")[0] || "Scholar"}! I am your **Acadnix AI Study Assistant**, powered by **Google Gemini** with intelligent automatic failover.

I can help you:
- **Deconstruct complex engineering concepts** (Operating Systems, DBMS, DSA, Networks)
- **Generate exam-focused revision summaries**
- **Draft flashcards** for spaced repetition
- **Answer specific syllabus doubts** at your preferred difficulty level

What topic would you like to explore today?`,
    timestamp: "Just now",
  };

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (typeof window === "undefined") return [welcomeMessage];
    try {
      const saved = localStorage.getItem("acadnix_ai_chat_history");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [welcomeMessage];
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem("acadnix_ai_chat_history", JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore storage errors
    }
  }, [messages]);

  const handleClearChat = () => {
    setMessages([welcomeMessage]);
    if (typeof window !== "undefined") {
      localStorage.removeItem("acadnix_ai_chat_history");
    }
  };

  const handleUploadContextFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDocumentContext(reader.result.slice(0, 3000));
      }
    };
    reader.readAsText(file);
  };

  const [inputMessage, setInputMessage] = useState("");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("intermediate");
  const [mode, setMode] = useState<"explain" | "revision_notes" | "flashcards" | "summarize">("explain");
  const [model, setModel] = useState<string>("auto");
  const [documentContext, setDocumentContext] = useState<string>("");
  const [showContextBox, setShowContextBox] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const suggestedQuestions = [
    "Explain Banker's Algorithm with an example allocation matrix",
    "How does BCNF decomposition guarantee lossless join?",
    "Derive the time complexity of QuickSelect average case",
    "Explain Virtual Memory Paging vs Segmentation",
  ];

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim() || loading) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsgId = createMessageId("user");

    const userMsg: ChatMessage = {
      id: userMsgId,
      role: "user",
      content: text,
      timestamp: timeStr,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          subject,
          difficulty,
          mode,
          model,
          documentContext: documentContext.trim() || undefined,
        }),
      });

      const data = await response.json();
      const aiMsgId = createMessageId("ai");

      const aiMsg: ChatMessage = {
        id: aiMsgId,
        role: "assistant",
        content: data.reply || "Sorry, I could not generate a response.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        provider: data.provider,
        notice: data.notice,
        isFallback: data.isFallback,
        source: data.source,
        quotaExhausted: data.quotaExhausted,
        model: data.model,
        failoverOccurred: data.failoverOccurred,
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      const errMsgId = createMessageId("err");
      const errorMsg: ChatMessage = {
        id: errMsgId,
        role: "assistant",
        content: "⚠️ An error occurred while contacting the AI engine. Please check your network connection and try again.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
      {/* Header & Mode Selectors */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4" style={{ borderColor: "var(--border)" }}>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Bot className="w-6 h-6 text-indigo-600" /> AI Study Assistant
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
              Google Gemini Powered
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Select explanation depth and response mode for tailored academic learning.
          </p>
        </div>

        {/* Subject, Model & Difficulty Selectors */}
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {/* Subject Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">Subject:</span>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 max-w-[180px]"
              style={{ borderColor: "var(--border)" }}
            >
              {availableSubjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          {/* Model Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">Model:</span>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            >
              <option value="auto">Auto (Recommended)</option>
              <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite</option>
              <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite</option>
              <option value="gemini-3.8-flash">Gemini 3.8 Flash</option>
            </select>
          </div>

          {/* Difficulty Pill */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">Depth:</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as "beginner" | "intermediate" | "advanced")}
              className="px-2.5 py-1.5 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            >
              <option value="beginner">Beginner (Intuition)</option>
              <option value="intermediate">Intermediate (Exam/Code)</option>
              <option value="advanced">Advanced (Proofs/GATE)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mode Buttons & Attach Context */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: "explain", label: "Concept Explanation", icon: Lightbulb },
            { id: "revision_notes", label: "Quick Revision Notes", icon: FileText },
            { id: "flashcards", label: "Flashcards Generator", icon: Layers },
            { id: "summarize", label: "Executive Summary", icon: BookOpen },
          ].map((m) => {
            const Icon = m.icon;
            const isSelected = mode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setMode(m.id as "explain" | "revision_notes" | "flashcards" | "summarize")}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer",
                  isSelected
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {messages.length > 1 && (
            <button
              type="button"
              onClick={handleClearChat}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 border bg-background border-border text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
              title="Clear saved chat history"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear Chat</span>
            </button>
          )}
          <button
            onClick={() => setShowContextBox(!showContextBox)}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors shrink-0 cursor-pointer",
              documentContext.trim()
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                : showContextBox
                ? "bg-secondary border-border text-foreground"
                : "bg-background border-border text-muted-foreground hover:text-foreground"
            )}
          >
            <Paperclip className="w-3.5 h-3.5" />
            <span>
              {documentContext.trim()
                ? `Notes Attached (${documentContext.trim().length} chars)`
                : "Attach Study Notes"}
            </span>
          </button>
        </div>
      </div>

      {/* Collapsible Study Material Context Drawer */}
      {showContextBox && (
        <div className="p-3.5 rounded-2xl bg-card border shadow-sm space-y-2" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-bold text-foreground">
              Ground AI in Your Lecture Notes / Syllabus Text (Optional)
            </span>
            <div className="flex items-center gap-2">
              <label className="px-2.5 py-1 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground text-[11px] font-semibold flex items-center gap-1 cursor-pointer">
                <Upload className="w-3 h-3" /> Load .txt / .md
                <input
                  type="file"
                  accept=".txt,.md,.csv,.json"
                  onChange={handleUploadContextFile}
                  className="hidden"
                />
              </label>
              {documentContext && (
                <button
                  onClick={() => setDocumentContext("")}
                  className="text-[11px] font-semibold text-destructive hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => setShowContextBox(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <textarea
            rows={3}
            value={documentContext}
            onChange={(e) => setDocumentContext(e.target.value)}
            placeholder="Paste textbook excerpts, lecture slides, or problem statements here. Acadnix AI will ground its explanations and summaries directly in this material..."
            className="w-full p-2.5 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            style={{ borderColor: "var(--border)" }}
          />
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              "flex gap-3 max-w-3xl",
              msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
            )}
          >
            <div
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold shadow-sm",
                msg.role === "user"
                  ? "gradient-brand text-white"
                  : "bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20"
              )}
            >
              {msg.role === "user" ? "You" : <Bot className="w-4 h-4" />}
            </div>

            <div
              className={cn(
                "p-4 rounded-2xl text-xs sm:text-sm leading-relaxed relative group shadow-sm border",
                msg.role === "user"
                  ? "bg-indigo-600 text-white border-indigo-600 rounded-tr-none"
                  : "bg-card text-foreground rounded-tl-none"
              )}
              style={{ borderColor: msg.role === "user" ? undefined : "var(--border)" }}
            >
              {/* Distinct Badge for Genuine Gemini vs Offline Fallback vs Demo */}
              {msg.role === "assistant" && msg.id !== "msg-welcome" && (
                <div className="mb-2.5">
                  {msg.isFallback ? (
                    msg.quotaExhausted ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                        <AlertCircle className="w-3 h-3 text-amber-500 shrink-0" />
                        <span>Offline Curriculum Bank (Gemini Quota Exceeded)</span>
                      </span>
                    ) : msg.source === "offline_demo" ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                        <BookOpen className="w-3 h-3 text-blue-500 shrink-0" />
                        <span>Curriculum Engine (Demo Mode)</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-secondary text-muted-foreground border">
                        <BookOpen className="w-3 h-3 text-muted-foreground shrink-0" />
                        <span>Offline Curriculum Fallback</span>
                      </span>
                    )
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        <Sparkles className="w-3 h-3 text-emerald-500 shrink-0" />
                        <span>Live Google Gemini ({msg.model || model})</span>
                      </span>
                      {msg.failoverOccurred && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                          Auto-Failover Active
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="whitespace-pre-wrap">{msg.content}</div>

              {/* Friendly Notice: Highlighted box if quota exhausted, or subtle tip otherwise */}
              {msg.notice && (
                msg.quotaExhausted ? (
                  <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2 shadow-sm">
                    <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="font-bold block text-amber-900 dark:text-amber-100">
                        Google Gemini Free-Tier Quota Exceeded
                      </span>
                      <span className="leading-relaxed opacity-95 block">
                        {msg.notice}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2.5 pt-2 border-t border-border/50 text-[10px] text-muted-foreground italic flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                    <span>{msg.notice}</span>
                  </div>
                )
              )}

              <div className="mt-2 flex items-center justify-between text-[10px] opacity-70">
                <span>{msg.timestamp}</span>
                {msg.role === "assistant" && (
                  <button
                    onClick={() => handleCopy(msg.id, msg.content)}
                    className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors ml-2"
                    title="Copy response"
                  >
                    {copiedId === msg.id ? (
                      <Check className="w-3 h-3 text-emerald-500" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 mr-auto max-w-md">
            <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 animate-spin" />
            </div>
            <div className="p-4 rounded-2xl bg-card border text-xs text-muted-foreground flex items-center gap-2" style={{ borderColor: "var(--border)" }}>
              <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
              <span>Analyzing academic concepts with Google Gemini...</span>
            </div>
          </div>
        )}
      </div>

      {/* Suggested Questions */}
      {messages.length <= 2 && (
        <div className="space-y-1.5 pt-1">
          <span className="text-[11px] font-semibold text-muted-foreground">
            Frequently Explored Academic Questions:
          </span>
          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(q)}
                className="text-left text-xs px-3 py-1.5 rounded-xl border bg-card/60 hover:bg-card text-foreground/90 transition-colors"
                style={{ borderColor: "var(--border)" }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Box */}
      <div className="pt-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="relative flex items-center"
        >
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            disabled={loading}
            placeholder={`Ask a question or request ${mode.replace("_", " ")}...`}
            className="w-full px-4 py-3.5 pr-14 rounded-2xl border bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            style={{ borderColor: "var(--border)" }}
          />
          <button
            type="submit"
            disabled={!inputMessage.trim() || loading}
            className="absolute right-2.5 p-2 rounded-xl gradient-brand text-white disabled:opacity-40 shadow transition-all hover:opacity-95"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <p className="text-[10px] text-muted-foreground text-center mt-2">
          Requests are processed server-side via Google Gemini. External AI provider terms apply.
        </p>
      </div>
    </div>
  );
}
