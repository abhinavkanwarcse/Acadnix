"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Users,
  GraduationCap,
  CalendarCheck,
  Trophy,
  MessageSquare,
  CheckCircle2,
  Clock,
  Sparkles,
  Lock,
  ArrowRight,
  Save,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { DataStore } from "@/lib/data-store";
import { Feedback } from "@/lib/supabase/types";
import { cn, formatDate } from "@/lib/utils";

export default function AdminDashboardPage() {
  const { profile } = useAuth();
  const [feedbackList, setFeedbackList] = useState<Feedback[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<"new" | "reviewed" | "resolved">("new");
  const [adminNote, setAdminNote] = useState("");

  useEffect(() => {
    loadFeedback();
  }, []);

  const loadFeedback = () => {
    setFeedbackList(DataStore.getFeedback());
  };

  // Security Gate: Check if user has administrative rights
  const isAdmin = profile?.role === "admin";

  if (!isAdmin) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="max-w-md p-8 rounded-3xl bg-card border shadow-xl text-center space-y-4" style={{ borderColor: "var(--border)" }}>
          <div className="w-14 h-14 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-foreground">
            Administrative Access Restricted
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            The Administration Dashboard requires verified server-side administrator credentials. Your student account does not have sufficient clearance to access this module.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl gradient-brand text-white font-semibold text-xs shadow"
          >
            Return to Student Dashboard <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  // Admin stats
  const courses = DataStore.getCourses();
  const tasks = DataStore.getTasks();
  const attempts = DataStore.getAllDailyChallengeAttempts();
  const pendingFeedback = feedbackList.filter((f) => f.status === "new");

  const handleUpdateFeedback = (id: string) => {
    DataStore.updateFeedbackStatus(id, editStatus, adminNote);
    setEditingId(null);
    loadFeedback();
  };

  const statusColors: Record<string, string> = {
    new: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    reviewed: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    resolved: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-500/20 mb-3">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Restricted Admin Console</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Platform Administration Dashboard
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor platform metrics, manage user feedback reports, and inspect operational status.
        </p>
      </div>

      {/* Platform Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
          <div className="text-xs text-muted-foreground flex items-center justify-between">
            <span>Total Courses Created</span>
            <GraduationCap className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-foreground mt-1">
            {courses.length}
          </div>
          <span className="text-[11px] text-muted-foreground mt-2 block">Across semesters</span>
        </div>

        <div className="p-5 rounded-2xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
          <div className="text-xs text-muted-foreground flex items-center justify-between">
            <span>Tasks Created</span>
            <CalendarCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-foreground mt-1">
            {tasks.length}
          </div>
          <span className="text-[11px] text-muted-foreground mt-2 block">Student productivity items</span>
        </div>

        <div className="p-5 rounded-2xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
          <div className="text-xs text-muted-foreground flex items-center justify-between">
            <span>Daily Challenge Takers</span>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-foreground mt-1">
            {attempts.length}
          </div>
          <span className="text-[11px] text-muted-foreground mt-2 block">Official submissions</span>
        </div>

        <div className="p-5 rounded-2xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
          <div className="text-xs text-muted-foreground flex items-center justify-between">
            <span>Pending Feedback</span>
            <MessageSquare className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-foreground mt-1">
            {pendingFeedback.length}
          </div>
          <span className="text-[11px] text-muted-foreground mt-2 block">Requires admin review</span>
        </div>
      </div>

      {/* Feedback Management Table */}
      <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
        <h3 className="font-bold text-base text-foreground flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-indigo-600" /> Student Feedback & Bug Review Queue
        </h3>

        <div className="space-y-4">
          {feedbackList.map((item) => (
            <div
              key={item.id}
              className="p-5 rounded-2xl border bg-background space-y-3"
              style={{ borderColor: "var(--border)" }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-foreground">
                      {item.subject}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-secondary text-foreground uppercase">
                      {item.category.replace("_", " ")}
                    </span>
                    <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase", statusColors[item.status])}>
                      {item.status}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground block mt-0.5">
                    From: {item.user_email || "Anonymous Student"} • {formatDate(item.created_at)}
                  </span>
                </div>

                <button
                  onClick={() => {
                    setEditingId(editingId === item.id ? null : item.id);
                    setEditStatus(item.status);
                    setAdminNote(item.admin_notes || "");
                  }}
                  className="px-3 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold self-start sm:self-auto"
                >
                  {editingId === item.id ? "Close Editor" : "Manage / Reply"}
                </button>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed bg-secondary/30 p-3 rounded-xl">
                {item.message}
              </p>

              {item.admin_notes && editingId !== item.id && (
                <div className="text-xs text-foreground bg-purple-500/5 p-3 rounded-xl border border-purple-500/20">
                  <span className="font-bold text-purple-700 dark:text-purple-300 block mb-0.5">
                    Saved Admin Response:
                  </span>
                  <p className="text-muted-foreground">{item.admin_notes}</p>
                </div>
              )}

              {/* Status Update / Reply Form */}
              {editingId === item.id && (
                <div className="p-4 rounded-xl border bg-secondary/40 space-y-3 pt-3" style={{ borderColor: "var(--border)" }}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Update Status
                      </label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <option value="new">New (Unreviewed)</option>
                        <option value="reviewed">Under Review</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-foreground mb-1">
                        Admin Note / Resolution Response
                      </label>
                      <input
                        type="text"
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="e.g., Fixed in latest deployment, will include in v1.1..."
                        className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        style={{ borderColor: "var(--border)" }}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateFeedback(item.id)}
                      className="px-4 py-1.5 rounded-lg gradient-brand text-white text-xs font-semibold shadow flex items-center gap-1"
                    >
                      <Save className="w-3.5 h-3.5" /> Save Status
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
