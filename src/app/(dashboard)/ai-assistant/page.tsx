"use client";

import React, { useState } from "react";
import {
  Bot,
  Send,
  Sparkles,
  BookOpen,
  Copy,
  Check,
  RotateCcw,
  Layers,
  FileText,
  HelpCircle,
  AlertCircle,
  Lightbulb,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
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

export default function AiAssistantPage() {
  const { profile } = useAuth();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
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
    },
  ]);

  const [inputMessage, setInputMessage] = useState("");
  const [subject, setSubject] = useState("Computer Science & Engineering");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("intermediate");
  const [mode, setMode] = useState<"explain" | "revision_notes" | "flashcards" | "summarize">("explain");
  const [model, setModel] = useState<string>("auto");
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

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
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
        }),
      });

      const data = await response.json();

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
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
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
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

        {/* Model & Difficulty Selectors */}
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {/* Model Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">Model:</span>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as any)}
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
              onChange={(e) => setDifficulty(e.target.value as any)}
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

      {/* Mode Buttons */}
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
              onClick={() => setMode(m.id as any)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0",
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
