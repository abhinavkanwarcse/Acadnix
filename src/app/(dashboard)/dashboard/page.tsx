"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  GraduationCap,
  CalendarCheck,
  RotateCcw,
  Trophy,
  Flame,
  Target,
  Code2,
  Briefcase,
  ArrowRight,
  Clock,
  AlertCircle,
  BrainCircuit,
  Bot,
  Check,
  Play,
  Zap,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { DataStore } from "@/lib/data-store";
import {
  Course,
  SyllabusTopic,
  Task,
  RevisionItem,
  DailyChallengeAttempt,
  DsaProblem,
  GateTopic,
  PlacementCompany,
} from "@/lib/supabase/types";
import { formatDuration, formatDate, cn } from "@/lib/utils";

export default function DashboardPage() {
  const { profile } = useAuth();

  const [courses] = useState<Course[]>(() => DataStore.getCourses());
  const [topics] = useState<SyllabusTopic[]>(() => DataStore.getTopics());
  const [tasks, setTasks] = useState<Task[]>(() => DataStore.getTasks());
  const [revisionItems, setRevisionItems] = useState<RevisionItem[]>(() => DataStore.getRevisionItems());
  const [dailyAttempt] = useState<DailyChallengeAttempt | null>(() => {
    const dc = DataStore.getDailyChallenge();
    return DataStore.getDailyChallengeAttempt(dc.id);
  });
  const [dsaProblems] = useState<DsaProblem[]>(() => DataStore.getDsaProblems());
  const [gateTopics] = useState<GateTopic[]>(() => DataStore.getGateTopics());
  const [placementCompanies] = useState<PlacementCompany[]>(() => DataStore.getPlacementCompanies());
  const [studySessionsCount] = useState<number>(() => DataStore.getStudySessions().length);
  const [totalStudySeconds] = useState<number>(() =>
    DataStore.getStudySessions().reduce((sum, s) => sum + s.duration_seconds, 0)
  );

  const [todayStr] = useState<string>(() => new Date().toISOString().split("T")[0]);

  const handleToggleTask = (id: string) => {
    DataStore.toggleTask(id);
    setTasks(DataStore.getTasks());
  };

  const handleMarkRevised = (id: string) => {
    DataStore.markRevised(id);
    setRevisionItems(DataStore.getRevisionItems());
  };

  // Calculations
  const completedTopicsCount = topics.filter((t) => t.status === "completed").length;
  const overallSyllabusPercent = topics.length > 0 ? Math.round((completedTopicsCount / topics.length) * 100) : 0;

  const incompleteTasks = tasks.filter((t) => !t.is_completed);
  const revisionDueToday = revisionItems.filter((r) => todayStr && r.next_due_date <= todayStr);

  const dsaSolved = dsaProblems.filter((p) => p.status === "solved");
  const gateCompleted = gateTopics.filter((g) => g.status === "completed");
  const gateProgressPercent = gateTopics.length > 0 ? Math.round((gateCompleted.length / gateTopics.length) * 100) : 0;

  // Daily Academic Targets Score
  const dailyTargetTotal = 4;
  let dailyTargetDone = 0;
  if (dailyAttempt) dailyTargetDone += 1;
  if (tasks.some((t) => t.is_completed)) dailyTargetDone += 1;
  if (revisionDueToday.length === 0 || revisionItems.some((r) => r.last_reviewed_at?.startsWith(todayStr))) dailyTargetDone += 1;
  if (studySessionsCount > 0) dailyTargetDone += 1;
  const dailyTargetPercent = Math.round((dailyTargetDone / dailyTargetTotal) * 100);

  return (
    <div className="space-y-8 pb-12">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 text-white shadow-xl">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-white border border-white/15 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Welcome back, {profile?.full_name?.split(" ")[0] || "Scholar"}!</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Academic Command Center
          </h2>
          <p className="text-xs sm:text-sm text-indigo-100/90 mt-1.5 leading-relaxed">
            {profile?.college || "College"} • {profile?.branch || "Engineering"} • Semester {profile?.semester || 5}
          </p>

          {/* Quick Action Shortcuts */}
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              href="/daily-challenge"
              className="px-3.5 py-2 rounded-xl bg-amber-500 text-black font-bold text-xs shadow hover:bg-amber-400 transition-colors flex items-center gap-1.5"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>{dailyAttempt ? `Challenge Done (${dailyAttempt.score}/30)` : "Daily Challenge (30 Pts)"}</span>
            </Link>

            <Link
              href="/planner"
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" /> Start Study Timer
            </Link>

            <Link
              href="/ai-assistant"
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
            >
              <Bot className="w-3.5 h-3.5" /> Ask Gemini AI
            </Link>

            <Link
              href="/ai-quiz"
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
            >
              <BrainCircuit className="w-3.5 h-3.5" /> Practice Quiz
            </Link>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Top 4 Key Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Syllabus Progress */}
        <Link
          href="/courses"
          className="p-5 rounded-2xl bg-card border shadow-sm hover:shadow-md transition-all group"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Overall Syllabus</span>
            <GraduationCap className="w-4 h-4 text-indigo-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {overallSyllabusPercent}%
          </div>
          <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden mt-3">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-300"
              style={{ width: `${overallSyllabusPercent}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground mt-2">
            {completedTopicsCount} of {topics.length} topics mastered
          </p>
        </Link>

        {/* Card 2: Tasks Due */}
        <Link
          href="/planner"
          className="p-5 rounded-2xl bg-card border shadow-sm hover:shadow-md transition-all group"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Pending Tasks</span>
            <CalendarCheck className="w-4 h-4 text-amber-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {incompleteTasks.length}
          </div>
          <p className="text-[11px] text-muted-foreground mt-4 flex items-center gap-1">
            <AlertCircle className="w-3 h-3 text-amber-500" />
            {todayStr ? tasks.filter((t) => t.due_date && t.due_date.split("T")[0] < todayStr && !t.is_completed).length : 0} overdue tasks
          </p>
        </Link>

        {/* Card 3: Revision Due */}
        <Link
          href="/planner"
          className="p-5 rounded-2xl bg-card border shadow-sm hover:shadow-md transition-all group"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Revision Due</span>
            <RotateCcw className="w-4 h-4 text-purple-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {revisionDueToday.length}
          </div>
          <p className="text-[11px] text-muted-foreground mt-4">
            Spaced repetition review queue
          </p>
        </Link>

        {/* Card 4: Focus Study Hours */}
        <Link
          href="/planner"
          className="p-5 rounded-2xl bg-card border shadow-sm hover:shadow-md transition-all group"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Estimated App Time</span>
            <Flame className="w-4 h-4 text-rose-500 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-black text-foreground">
            {formatDuration(totalStudySeconds)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-4">
            Across {studySessionsCount} recorded study sessions
          </p>
        </Link>
      </div>

      {/* Today's Academic Targets & Schedule Interactive Hub */}
      <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-5" style={{ borderColor: "var(--border)" }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
              <h3 className="font-bold text-base text-foreground">
                Today&apos;s Academic Targets &amp; Focus Plan
              </h3>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-secondary text-foreground">
                {dailyTargetDone}/{dailyTargetTotal} achieved
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Consistent daily momentum across quizzes, task completion, and spaced recall.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <div className="w-32 hidden sm:block">
              <div className="flex justify-between text-[11px] font-semibold text-muted-foreground mb-1">
                <span>Daily Score</span>
                <span>{dailyTargetPercent}%</span>
              </div>
              <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                <div
                  className="bg-amber-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${dailyTargetPercent}%` }}
                />
              </div>
            </div>

            <Link
              href="/planner"
              className="px-3.5 py-1.5 rounded-xl gradient-brand text-white text-xs font-semibold shadow hover:opacity-95 flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" /> Start Focus Session
            </Link>
          </div>
        </div>

        {/* 4 Daily Target Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Target 1: Daily Challenge */}
          <div className="p-3.5 rounded-2xl bg-secondary/30 border border-border/70 flex flex-col justify-between space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold text-foreground">Daily Challenge</span>
              </div>
              {dailyAttempt ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {dailyAttempt.score} Pts Done
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                  +30 XP Available
                </span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {dailyAttempt
                ? "Completed today! Great consistency streak."
                : "3 quick daily academic questions waiting."}
            </p>
            <Link
              href="/daily-challenge"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 self-start"
            >
              {dailyAttempt ? "Review Solutions" : "Attempt Challenge"} <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Target 2: Spaced Repetition Due */}
          <div className="p-3.5 rounded-2xl bg-secondary/30 border border-border/70 flex flex-col justify-between space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-purple-600" />
                <span className="text-xs font-bold text-foreground">Spaced Recall</span>
              </div>
              <span className={cn(
                "text-[10px] font-bold px-2 py-0.5 rounded-full",
                revisionDueToday.length > 0
                  ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
              )}>
                {revisionDueToday.length > 0 ? `${revisionDueToday.length} Due Today` : "Up to Date"}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground line-clamp-1">
              {revisionDueToday.length > 0
                ? `${revisionDueToday[0].title}`
                : "All review schedules are satisfied."}
            </p>
            {revisionDueToday.length > 0 ? (
              <button
                onClick={() => handleMarkRevised(revisionDueToday[0].id)}
                className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 self-start cursor-pointer"
              >
                Mark Revised (+Next Step) <ArrowRight className="w-3 h-3" />
              </button>
            ) : (
              <Link
                href="/planner"
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 self-start"
              >
                View Schedule <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>

          {/* Target 3: DSA Problem Practice */}
          <div className="p-3.5 rounded-2xl bg-secondary/30 border border-border/70 flex flex-col justify-between space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-cyan-600" />
                <span className="text-xs font-bold text-foreground">DSA Practice</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                {dsaSolved.length} Solved
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Master core patterns: Graphs, DP, Trees & Binary Search.
            </p>
            <Link
              href="/dsa"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 self-start"
            >
              Open Problem Sheet <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Target 4: Study Focus Session */}
          <div className="p-3.5 rounded-2xl bg-secondary/30 border border-border/70 flex flex-col justify-between space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-rose-500" />
                <span className="text-xs font-bold text-foreground">Focus Session</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                {formatDuration(totalStudySeconds)}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Deep work block with synthesized audio chime notifications.
            </p>
            <Link
              href="/planner"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 self-start"
            >
              Launch Pomodoro <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Main Grid: Active Courses & Tasks Due */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Course-wise Completion */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-foreground flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-indigo-600" /> Course Syllabus Status
            </h3>
            <Link
              href="/courses"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 flex items-center gap-1"
            >
              Manage Courses <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3 pt-1">
            {courses.map((course) => {
              const cTopics = topics.filter((t) => t.course_id === course.id);
              const cCompleted = cTopics.filter((t) => t.status === "completed").length;
              const pct = cTopics.length > 0 ? Math.round((cCompleted / cTopics.length) * 100) : 0;

              return (
                <div
                  key={course.id}
                  className="p-4 rounded-2xl border bg-background flex flex-col space-y-2 hover:border-indigo-500/50 transition-colors"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: course.color_tag }}
                      />
                      <span className="font-bold text-sm text-foreground">
                        {course.name}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-secondary text-muted-foreground">
                        {course.code}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-foreground">
                      {pct}%
                    </span>
                  </div>

                  <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: course.color_tag }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                    <span>{cCompleted} of {cTopics.length} topics finished</span>
                    <span>Sem {course.semester}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Col: Immediate Upcoming Tasks */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4 flex flex-col justify-between" style={{ borderColor: "var(--border)" }}>
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-amber-600" /> Upcoming Deadlines
              </h3>
              <Link
                href="/planner"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
              >
                View All
              </Link>
            </div>

            <div className="space-y-3">
              {incompleteTasks.slice(0, 4).map((task) => (
                <div
                  key={task.id}
                  className="p-3 rounded-xl border bg-background text-xs space-y-1 hover:border-foreground/20 transition-colors flex items-center justify-between gap-2"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="font-semibold text-foreground line-clamp-1">
                      {task.title}
                    </div>
                    <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                      <span>{task.course_name || "General"}</span>
                      <span>{formatDate(task.due_date)}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleToggleTask(task.id)}
                    className="w-5 h-5 rounded-md border border-muted-foreground/30 hover:border-emerald-500 hover:bg-emerald-500/10 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    title="Mark task completed"
                  >
                    <Check className="w-3 h-3 text-muted-foreground hover:text-emerald-600" />
                  </button>
                </div>
              ))}
              {incompleteTasks.length === 0 && (
                <p className="text-xs text-muted-foreground py-6 text-center">
                  No pending deadlines! Great job keeping on top of your tasks.
                </p>
              )}
            </div>
          </div>

          <Link
            href="/planner"
            className="w-full py-2.5 px-3 rounded-xl border border-dashed border-indigo-500/40 text-indigo-600 dark:text-indigo-400 font-semibold text-xs hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20 transition-colors text-center block mt-4"
          >
            + Create New Task
          </Link>
        </div>
      </div>

      {/* Career & Competitive Prep Progress Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* GATE Prep Card */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-3" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-600" /> GATE CS Tracker
            </h4>
            <Link href="/gate" className="text-xs font-semibold text-indigo-600">
              Details
            </Link>
          </div>
          <div className="text-2xl font-black text-foreground">
            {gateProgressPercent}%
          </div>
          <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-emerald-600 h-full rounded-full"
              style={{ width: `${gateProgressPercent}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {gateCompleted.length} of {gateTopics.length} syllabus topics prepared
          </p>
        </div>

        {/* DSA Tracker Card */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-3" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Code2 className="w-4 h-4 text-cyan-600" /> DSA Problem Log
            </h4>
            <Link href="/dsa" className="text-xs font-semibold text-indigo-600">
              Details
            </Link>
          </div>
          <div className="text-2xl font-black text-foreground">
            {dsaSolved.length} Solved
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-emerald-600 font-bold">
              {dsaProblems.filter((p) => p.difficulty === "Easy" && p.status === "solved").length} Easy
            </span>
            <span>•</span>
            <span className="text-amber-600 font-bold">
              {dsaProblems.filter((p) => p.difficulty === "Medium" && p.status === "solved").length} Med
            </span>
            <span>•</span>
            <span className="text-rose-600 font-bold">
              {dsaProblems.filter((p) => p.difficulty === "Hard" && p.status === "solved").length} Hard
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {dsaProblems.filter((p) => p.status === "revision_needed").length} algorithmic patterns marked for revision
          </p>
        </div>

        {/* Placement Pipeline Card */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-3" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-purple-600" /> Placement Target
            </h4>
            <Link href="/placement" className="text-xs font-semibold text-indigo-600">
              Details
            </Link>
          </div>
          <div className="text-2xl font-black text-foreground">
            {placementCompanies.length} Companies
          </div>
          <p className="text-xs text-muted-foreground">
            Active in interview pipelines & checklist preparation
          </p>
          <div className="pt-1">
            <Link
              href="/portfolio"
              className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
            >
              View Public Portfolio Link <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
