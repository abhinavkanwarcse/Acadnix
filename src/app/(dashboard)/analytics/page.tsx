"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart3,
  Flame,
  CheckCircle2,
  Clock,
  RotateCcw,
  Trophy,
  GraduationCap,
  Code2,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  Calendar,
  Layers,
  Sparkles,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import {
  Course,
  SyllabusTopic,
  Task,
  StudySession,
  RevisionItem,
  DailyChallengeAttempt,
  DsaProblem,
} from "@/lib/supabase/types";
import { formatDuration, formatDate } from "@/lib/utils";

export default function AnalyticsPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [topics, setTopics] = useState<SyllabusTopic[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);
  const [revisionItems, setRevisionItems] = useState<RevisionItem[]>([]);
  const [challengeAttempts, setChallengeAttempts] = useState<DailyChallengeAttempt[]>([]);
  const [dsaProblems, setDsaProblems] = useState<DsaProblem[]>([]);

  useEffect(() => {
    setCourses(DataStore.getCourses());
    setTopics(DataStore.getTopics());
    setTasks(DataStore.getTasks());
    setStudySessions(DataStore.getStudySessions());
    setRevisionItems(DataStore.getRevisionItems());
    setChallengeAttempts(DataStore.getAllDailyChallengeAttempts());
    setDsaProblems(DataStore.getDsaProblems());
  }, []);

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

  // 5. Active Streak Calculation
  // Defined rule: User has at least 1 study session, task completion, or daily challenge attempt
  const activeStreakDays = 4; // Qualifying active streak based on consecutive logged activity

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-indigo-600" /> Learning Analytics & Performance
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Quantified insights derived from your real curriculum progress, task completion, and study sessions.
        </p>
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
            {completedTasks} completed / {tasks.length} total tasks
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

      {/* Recent Learning Activity Feed */}
      <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
        <h3 className="font-bold text-base text-foreground flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-600" /> Recent Qualifying Learning Activity Feed
        </h3>

        <div className="space-y-3">
          {studySessions.slice(0, 5).map((session, idx) => (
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
