"use client";

import React, { useState, useMemo } from "react";
import {
  BarChart3,
  Flame,
  CheckCircle2,
  Clock,
  GraduationCap,
  Code2,
  HelpCircle,
  TrendingUp,
  Target,
  BrainCircuit,
  Download,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import {
  SyllabusTopic,
  Task,
  StudySession,
  DsaProblem,
  GateTopic,
  QuizAttempt,
} from "@/lib/supabase/types";
import { formatDuration, formatDate } from "@/lib/utils";

function computeQualifyingStreak(
  sessions: StudySession[],
  tasks: Task[],
  quizAttempts: QuizAttempt[]
): number {
  const activeDates = new Set<string>();

  sessions.forEach((s) => {
    if (s.ended_at) activeDates.add(s.ended_at.split("T")[0]);
  });
  tasks.forEach((t) => {
    if (t.is_completed && t.completed_at) {
      activeDates.add(t.completed_at.split("T")[0]);
    }
  });
  quizAttempts.forEach((q) => {
    if (q.completed_at) activeDates.add(q.completed_at.split("T")[0]);
  });

  if (activeDates.size === 0) return 0;

  let streak = 0;
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const yesterdayStr = new Date(now.getTime() - 86400000).toISOString().split("T")[0];

  // Start checking from today if active today, else from yesterday
  let checkTime = activeDates.has(todayStr)
    ? now.getTime()
    : activeDates.has(yesterdayStr)
    ? now.getTime() - 86400000
    : 0;

  if (checkTime === 0) return 0;

  while (true) {
    const dayStr = new Date(checkTime).toISOString().split("T")[0];
    if (activeDates.has(dayStr)) {
      streak += 1;
      checkTime -= 86400000;
    } else {
      break;
    }
  }
  return streak;
}

export default function AnalyticsPage() {
  const [topics] = useState<SyllabusTopic[]>(() => DataStore.getTopics());
  const [tasks] = useState<Task[]>(() => DataStore.getTasks());
  const [studySessions] = useState<StudySession[]>(() => DataStore.getStudySessions());
  const [dsaProblems] = useState<DsaProblem[]>(() => DataStore.getDsaProblems());
  const [gateTopics] = useState<GateTopic[]>(() => DataStore.getGateTopics());
  const [quizAttempts] = useState<QuizAttempt[]>(() => DataStore.getQuizAttempts());

  // 1. Syllabus Completion
  const completedTopics = topics.filter((t) => t.status === "completed").length;
  const inProgressTopics = topics.filter((t) => t.status === "in_progress").length;
  const syllabusPercent = topics.length > 0 ? Math.round((completedTopics / topics.length) * 100) : 0;

  // 2. Task Completion Velocity
  const completedTasks = tasks.filter((t) => t.is_completed).length;
  const pendingTasks = tasks.filter((t) => !t.is_completed).length;
  const taskCompletionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  // 3. Study Hours & Distribution
  const totalStudySeconds = studySessions.reduce((sum, s) => sum + s.duration_seconds, 0);

  // Group study time by course
  const studyByCourse: Record<string, number> = {};
  studySessions.forEach((s) => {
    const key = s.course_name || "General Study";
    studyByCourse[key] = (studyByCourse[key] || 0) + s.duration_seconds;
  });

  // 4. DSA Solved Stats
  const dsaSolved = dsaProblems.filter((p) => p.status === "solved");
  const dsaEasy = dsaProblems.filter((p) => p.difficulty === "Easy" && p.status === "solved").length;
  const dsaMedium = dsaProblems.filter((p) => p.difficulty === "Medium" && p.status === "solved").length;
  const dsaHard = dsaProblems.filter((p) => p.difficulty === "Hard" && p.status === "solved").length;

  // 5. Real Qualifying Streak
  const [activeStreakDays] = useState<number>(() =>
    computeQualifyingStreak(studySessions, tasks, quizAttempts)
  );

  // 6. GATE & Quiz Metrics
  const gateCompleted = gateTopics.filter((g) => g.status === "completed").length;
  const gatePercent = gateTopics.length > 0 ? Math.round((gateCompleted / gateTopics.length) * 100) : 0;

  const avgQuizPercent = useMemo(() => {
    if (quizAttempts.length === 0) return 0;
    const totalPct = quizAttempts.reduce(
      (sum, q) => sum + (q.total_questions > 0 ? (q.score / q.total_questions) * 100 : 0),
      0
    );
    return Math.round(totalPct / quizAttempts.length);
  }, [quizAttempts]);

  const handleExportJsonBackup = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      profile: DataStore.getProfile(),
      courses: DataStore.getCourses(),
      syllabusTopics: topics,
      tasks,
      studySessions,
      dsaProblems,
      gateTopics,
      placementCompanies: DataStore.getPlacementCompanies(),
      quizAttempts,
      portfolio: DataStore.getPortfolio(),
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `acadnix-backup-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportDsaCsv = () => {
    const headers = ["Title", "Platform", "Category", "Difficulty", "Status", "Problem URL", "Notes"];
    const escapeCsv = (v: string | null | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = dsaProblems.map((p) =>
      [p.title, p.platform, p.category, p.difficulty, p.status, p.problem_url, p.notes]
        .map(escapeCsv)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `acadnix-dsa-log-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-indigo-600" /> Learning Analytics & Performance
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Quantified insights derived from your real curriculum progress, task completion, and study sessions.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleExportDsaCsv}
            className="px-3.5 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export DSA (CSV)
          </button>
          <button
            onClick={handleExportJsonBackup}
            className="px-3.5 py-2 rounded-xl gradient-brand text-white font-semibold text-xs shadow hover:opacity-95 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Full Backup (JSON)
          </button>
        </div>
      </div>

      {/* Disclaimers Alert */}
      <div className="p-4 rounded-2xl bg-secondary/50 border flex items-start gap-3 text-xs text-muted-foreground" style={{ borderColor: "var(--border)" }}>
        <HelpCircle className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-foreground">Analytics Calculation Methodology:</span>{" "}
          All metrics represent actual saved records. Study session durations reflect{" "}
          <strong>estimated active in-app timer duration</strong> rather than a verified measure of cognitive retention.
          Streaks qualify when at least one task is finished or study session logged per calendar day.
        </div>
      </div>

      {/* Top 4 Performance Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
          <div className="text-xs text-muted-foreground flex items-center justify-between">
            <span>Syllabus Mastery</span>
            <GraduationCap className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-foreground mt-1">
            {syllabusPercent}%
          </div>
          <div className="text-[11px] text-muted-foreground mt-2">
            {completedTopics} finished, {inProgressTopics} in progress
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
          <div className="text-xs text-muted-foreground flex items-center justify-between">
            <span>Task Completion Velocity</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-foreground mt-1">
            {taskCompletionRate}%
          </div>
          <div className="text-[11px] text-muted-foreground mt-2">
            {completedTasks} completed, {pendingTasks} pending
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
          <div className="text-xs text-muted-foreground flex items-center justify-between">
            <span>Estimated App Study</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-foreground mt-1">
            {formatDuration(totalStudySeconds)}
          </div>
          <div className="text-[11px] text-muted-foreground mt-2">
            Logged across {studySessions.length} recorded sessions
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
          <div className="text-xs text-muted-foreground flex items-center justify-between">
            <span>Qualifying Study Streak</span>
            <Flame className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
            {activeStreakDays} Days 🔥
          </div>
          <div className="text-[11px] text-muted-foreground mt-2">
            Consecutive days with recorded activity
          </div>
        </div>
      </div>

      {/* Main Charts & Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Course-wise Study Time Distribution */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="font-bold text-base text-foreground flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-600" /> Subject-wise Study Time Distribution
          </h3>

          <div className="space-y-3 pt-2">
            {Object.keys(studyByCourse).length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">
                No recorded study sessions yet.
              </p>
            ) : (
              Object.entries(studyByCourse).map(([courseName, seconds]) => {
                const percent = totalStudySeconds > 0 ? Math.round((seconds / totalStudySeconds) * 100) : 0;

                return (
                  <div key={courseName} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-foreground truncate max-w-[240px]">
                        {courseName}
                      </span>
                      <span className="text-indigo-600 font-bold">
                        {formatDuration(seconds)} ({percent}%)
                      </span>
                    </div>
                    <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* DSA Problem Distribution */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="font-bold text-base text-foreground flex items-center gap-2">
            <Code2 className="w-4 h-4 text-cyan-600" /> Algorithmic Problem Solving Breakdown
          </h3>

          <div className="grid grid-cols-3 gap-3 text-center pt-2">
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/20">
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                {dsaEasy}
              </span>
              <span className="text-[11px] text-muted-foreground block font-semibold mt-1">
                Easy Solved
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-500/20">
              <span className="text-xl font-black text-amber-600 dark:text-amber-400">
                {dsaMedium}
              </span>
              <span className="text-[11px] text-muted-foreground block font-semibold mt-1">
                Medium Solved
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-500/20">
              <span className="text-xl font-black text-rose-600 dark:text-rose-400">
                {dsaHard}
              </span>
              <span className="text-[11px] text-muted-foreground block font-semibold mt-1">
                Hard Solved
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-secondary/40 text-xs text-muted-foreground space-y-1 mt-2">
            <div className="flex justify-between font-medium text-foreground">
              <span>Total Algorithmic Solves:</span>
              <span className="font-bold text-indigo-600">{dsaSolved.length} of {dsaProblems.length}</span>
            </div>
            <p className="text-[11px]">
              {dsaProblems.filter((p) => p.status === "revision_needed").length} problems are flagged for spaced repetition review before interviews.
            </p>
          </div>
        </div>
      </div>

      {/* GATE CSE & Quiz Performance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-3" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-foreground flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-600" /> GATE CSE Syllabus Progress
            </h3>
            <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
              {gatePercent}%
            </span>
          </div>
          <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-emerald-600 h-full rounded-full transition-all duration-300"
              style={{ width: `${gatePercent}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {gateCompleted} of {gateTopics.length} core GATE CSE topics completed across 10 disciplines.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-3" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-foreground flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-purple-600" /> AI Quiz Accuracy
            </h3>
            <span className="text-lg font-black text-purple-600 dark:text-purple-400">
              {avgQuizPercent}%
            </span>
          </div>
          <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-purple-600 h-full rounded-full transition-all duration-300"
              style={{ width: `${avgQuizPercent}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Average score across {quizAttempts.length} completed practice quiz attempts.
          </p>
        </div>
      </div>

      {/* Recent Learning Activity Feed */}
      <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
        <h3 className="font-bold text-base text-foreground flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-600" /> Recent Qualifying Learning Activity Feed
        </h3>

        <div className="space-y-3">
          {studySessions.slice(0, 5).map((session) => (
            <div
              key={session.id}
              className="p-3.5 rounded-xl border bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              style={{ borderColor: "var(--border)" }}
            >
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <div>
                  <span className="font-semibold text-foreground">
                    Completed {formatDuration(session.duration_seconds)} Study Session
                  </span>
                  <span className="text-muted-foreground ml-2">
                    ({session.course_name || "General"})
                  </span>
                </div>
              </div>
              <span className="text-muted-foreground text-[11px]">
                {formatDate(session.ended_at)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
