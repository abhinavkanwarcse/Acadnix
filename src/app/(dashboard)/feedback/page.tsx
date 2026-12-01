"use client";

import React, { useState } from "react";
import {
  MessageSquare,
  Send,
  CheckCircle2,
  Bug,
  Sparkles,
  BookOpen,
  MessageCircle,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { DataStore } from "@/lib/data-store";
import { Feedback } from "@/lib/supabase/types";
import { cn, formatDate } from "@/lib/utils";

export default function FeedbackPage() {
  const { profile } = useAuth();
  const [feedbackList, setFeedbackList] = useState<Feedback[]>(() => DataStore.getFeedback());
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    category: "feature_request" as "bug" | "feature_request" | "academic_content" | "general",
    subject: "",
    message: "",
  });

  const loadFeedback = () => {
    const list = DataStore.getFeedback();
    setFeedbackList(list);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) return;

    setLoading(true);
    DataStore.submitFeedback({
      user_id: profile?.id || "demo-user-1",
      user_email: profile?.email || "student@acadnix.edu",
      category: form.category,
      subject: form.subject,
      message: form.message,
    });

    setLoading(false);
    setSubmitted(true);
    setForm({
      category: "feature_request",
      subject: "",
      message: "",
    });
    loadFeedback();
    setTimeout(() => setSubmitted(false), 4000);
  };

  const categoryIcons: Record<string, React.ElementType> = {
    bug: Bug,
    feature_request: Sparkles,
    academic_content: BookOpen,
    general: MessageCircle,
  };

  const statusColors: Record<string, string> = {
    new: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    reviewed: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    resolved: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-12">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <MessageSquare className="w-6 h-6 text-indigo-600" /> Student Feedback & Issue Reporting
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Have an idea for a new module or found a question inaccuracy? Your suggestions shape the next release of Acadnix.
        </p>
      </div>

      {submitted && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-sm flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>Thank you! Your feedback has been logged and sent to the platform administrators.</span>
        </div>
      )}

      {/* Main Feedback Form */}
      <div className="p-6 sm:p-8 rounded-3xl bg-card border shadow-sm space-y-5" style={{ borderColor: "var(--border)" }}>
        <h3 className="font-bold text-base text-foreground">
          Submit New Feedback
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5">
              Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { id: "feature_request", label: "Feature Idea" },
                { id: "academic_content", label: "Curriculum Doubt" },
                { id: "bug", label: "Bug Report" },
                { id: "general", label: "General Feedback" },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setForm({ ...form, category: c.id as "bug" | "feature_request" | "academic_content" | "general" })}
                  className={cn(
                    "py-2.5 px-3 rounded-xl border text-xs font-semibold text-center transition-all",
                    form.category === c.id
                      ? "bg-indigo-600 text-white shadow-sm border-indigo-600"
                      : "bg-background text-foreground hover:bg-secondary"
                  )}
                  style={{ borderColor: form.category === c.id ? undefined : "var(--border)" }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Subject Summary
            </label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="e.g., Support for LaTeX equations in course topic notes"
              className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Detailed Description
            </label>
            <textarea
              rows={4}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Provide constructive details, reproduction steps for bugs, or suggested enhancements..."
              className="w-full p-3.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl gradient-brand text-white font-semibold text-xs shadow-md hover:opacity-95 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {loading ? "Submitting..." : "Send Feedback"}
          </button>
        </form>
      </div>

      {/* User's Previous Submissions */}
      <div className="space-y-4">
        <h3 className="font-bold text-base text-foreground">
          Recent Community & Personal Feedback Submissions
        </h3>

        <div className="space-y-3">
          {feedbackList.map((item) => {
            const Icon = categoryIcons[item.category] || MessageCircle;

            return (
              <div
                key={item.id}
                className="p-5 rounded-2xl bg-card border shadow-sm space-y-2.5"
                style={{ borderColor: "var(--border)" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-secondary text-foreground">
                      <Icon className="w-4 h-4" />
                    </span>
                    <h4 className="font-bold text-sm text-foreground">
                      {item.subject}
                    </h4>
                  </div>
                  <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase", statusColors[item.status])}>
                    {item.status}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed pl-8">
                  {item.message}
                </p>

                {item.admin_notes && (
                  <div className="ml-8 p-3 rounded-xl bg-secondary/50 border text-xs text-foreground space-y-1" style={{ borderColor: "var(--border)" }}>
                    <span className="font-bold text-indigo-600 block">
                      Admin Response:
                    </span>
                    <p className="text-muted-foreground">{item.admin_notes}</p>
                  </div>
                )}

                <div className="pl-8 text-[10px] text-muted-foreground">
                  Submitted on {formatDate(item.created_at)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
