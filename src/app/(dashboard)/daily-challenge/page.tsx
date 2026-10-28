"use client";

import React, { useState, useEffect } from "react";
import {
  Trophy,
  Award,
  Clock,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  Flame,
  Sparkles,
} from "lucide-react";
import confetti from "canvas-confetti";
import { useAuth } from "@/context/auth-context";
import { DataStore } from "@/lib/data-store";
import { DailyChallenge, DailyChallengeAttempt, LeaderboardEntry } from "@/lib/supabase/types";
import { cn, formatDuration, formatDate } from "@/lib/utils";

export default function DailyChallengePage() {
  const { profile } = useAuth();

  const [challenge, setChallenge] = useState<DailyChallenge | null>(null);
  const [existingAttempt, setExistingAttempt] = useState<DailyChallengeAttempt | null>(null);
  const [solutionsReview, setSolutionsReview] = useState<any[] | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  // Taker State
  const [isTakingTest, setIsTakingTest] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [testStartTime, setTestStartTime] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadChallengeData();
  }, []);

  const loadChallengeData = async () => {
    let dc = DataStore.getDailyChallenge();
    try {
      const response = await fetch("/api/challenge/today");
      const data = await response.json();
      if (data.success && data.questions) {
        dc = {
          id: data.id,
          challenge_date: data.challenge_date,
          questions: data.questions,
        };
      }
    } catch (e) {
      console.warn("Failed to load /api/challenge/today, falling back to local store", e);
    }

    const dca = DataStore.getDailyChallengeAttempt(dc.id);
    setChallenge(dc);
    setExistingAttempt(dca);

    // If attempt already completed, fetch authoritative review explanations
    if (dca) {
      try {
        const revRes = await fetch(
          `/api/challenge/review?challenge_id=${dc.id}&user_id=${profile?.id || "demo-user-1"}`
        );
        const revData = await revRes.json();
        if (revData.success && revData.solutions) {
          setSolutionsReview(revData.solutions);
        }
      } catch (err) {
        console.warn("Could not load challenge review:", err);
      }
    }

    // Load and rank overall leaderboard
    const allAttempts = DataStore.getAllDailyChallengeAttempts();

    // Documented Ranking Rule:
    // 1. Score DESC (Higher score first)
    // 2. Time Taken ASC (Faster completion wins tie)
    // 3. Submitted At ASC (Earlier submission wins secondary tie)
    const sorted = [...allAttempts].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.time_taken_seconds !== b.time_taken_seconds) return a.time_taken_seconds - b.time_taken_seconds;
      return new Date(a.submitted_at).getTime() - new Date(b.submitted_at).getTime();
    });

    const entries: LeaderboardEntry[] = sorted.map((att, idx) => ({
      rank: idx + 1,
      user_id: att.user_id,
      display_name: att.user_name || "Scholar",
      college: att.user_id === profile?.id ? profile?.college || "NIT" : "Engineering Institute",
      score: att.score,
      time_taken_seconds: att.time_taken_seconds,
      submitted_at: att.submitted_at,
    }));

    setLeaderboard(entries);
  };

  const handleStartAttempt = () => {
    if (existingAttempt) {
      alert("You have already completed today's official Daily Challenge!");
      return;
    }
    setIsTakingTest(true);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setTestStartTime(Date.now());
  };

  const handleOptionSelect = (qId: string, optIdx: number) => {
    setSelectedAnswers({
      ...selectedAnswers,
      [qId]: optIdx,
    });
  };

  const handleSubmitAttempt = async () => {
    if (!challenge || submitting) return;
    setSubmitting(true);

    const timeTaken = Math.max(1, Math.round((Date.now() - testStartTime) / 1000));

    try {
      // Server-side validation endpoint
      const response = await fetch("/api/challenge/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challenge_id: challenge.id,
          user_id: profile?.id || "demo-user-1",
          user_name: profile?.full_name || "Abhinav Sharma",
          answers: selectedAnswers,
          time_taken_seconds: timeTaken,
        }),
      });

      const result = await response.json();

      if (result.success) {
        // Save verified attempt locally
        DataStore.submitDailyChallenge({
          challenge_id: challenge.id,
          user_id: profile?.id || "demo-user-1",
          user_name: profile?.full_name || "Abhinav Sharma",
          score: result.score,
          correct_count: result.correct_count,
          time_taken_seconds: timeTaken,
        });

        if (result.score === 30) {
          try {
            confetti({ particleCount: 100, spread: 80 });
          } catch {}
        }
      }
    } catch (err) {
      console.error("Submission failed, fallback saving", err);
    } finally {
      setSubmitting(false);
      setIsTakingTest(false);
      loadChallengeData();
    }
  };

  const questions = challenge?.questions || [];
  const currentQ = questions[currentQuestionIndex];

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-12">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-500/20 mb-3">
          <Trophy className="w-3.5 h-3.5" />
          <span>Official Competition Mode</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Daily Challenge & Overall Leaderboard
        </h2>
        <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
          One daily set of 3 curated multiple-choice engineering questions. Strict 1-attempt rule. Official verified ranking.
        </p>
      </div>

      {/* Official Rules Box */}
      <div className="p-4 rounded-2xl bg-secondary/50 border flex items-start gap-3 text-xs text-muted-foreground" style={{ borderColor: "var(--border)" }}>
        <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-foreground">Official Regulations:</span>{" "}
          3 questions per daily challenge • 10 points per correct answer • <strong>30 points max</strong> •{" "}
          Strictly 1 official attempt per authenticated student per challenge day. Server-side validation guarantees rank integrity. Tie-breakers: Higher Score → Lowest Time Taken.
        </div>
      </div>

      {/* ===================== VIEW 1: CHALLENGE BANNER / ACTIVE TEST ===================== */}
      {!isTakingTest ? (
        <div className="p-6 sm:p-8 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-foreground">
                  Today&apos;s Official Academic Challenge
                </h3>
                {existingAttempt ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-white flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Attempt Completed
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-white animate-pulse">
                    Available Now
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Date: {challenge?.challenge_date || "Today"} • 3 Core CS & Engineering Questions
              </p>
            </div>

            {existingAttempt ? (
              <div className="text-right sm:self-auto self-start bg-secondary/70 p-3 rounded-2xl border" style={{ borderColor: "var(--border)" }}>
                <span className="text-[10px] text-muted-foreground block font-bold uppercase">
                  Your Official Result
                </span>
                <span className="text-xl font-black text-amber-600 dark:text-amber-400">
                  {existingAttempt.score} / 30 pts
                </span>
                <span className="text-[11px] text-muted-foreground block mt-0.5">
                  Finished in {existingAttempt.time_taken_seconds}s
                </span>
              </div>
            ) : (
              <button
                onClick={handleStartAttempt}
                className="px-6 py-3 rounded-2xl bg-amber-500 text-black font-extrabold text-xs shadow-lg hover:bg-amber-400 transition-colors flex items-center gap-2 self-start sm:self-auto cursor-pointer"
              >
                <Trophy className="w-4 h-4" /> Start Official Challenge (30 Pts)
              </button>
            )}
          </div>

          {/* Post-Submission Verified Solutions & Explanations */}
          {existingAttempt && solutionsReview && (
            <div className="pt-6 border-t space-y-4" style={{ borderColor: "var(--border)" }}>
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-sm text-foreground flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  Official Question Review & Verified Explanations
                </h4>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-full border border-emerald-500/20">
                  Authoritative Answers Unlocked
                </span>
              </div>

              <div className="space-y-3">
                {challenge?.questions.map((q, idx) => {
                  const sol = solutionsReview.find((s) => s.question_id === q.id);
                  const correctIdx = sol ? sol.correct_index : undefined;
                  const correctOptText = correctIdx !== undefined ? q.options[correctIdx] : "";

                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-2xl bg-secondary/30 border space-y-2 text-xs"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-foreground">
                          {idx + 1}. {q.question}
                        </span>
                      </div>

                      {correctOptText && (
                        <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-500/20">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Correct Answer: {correctOptText}</span>
                        </div>
                      )}

                      {sol?.explanation && (
                        <p className="text-muted-foreground leading-relaxed pl-1 pt-1">
                          <strong className="text-foreground">Official Explanation:</strong>{" "}
                          {sol.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ACTIVE TEST TAKER */
        <div className="p-6 sm:p-8 rounded-3xl bg-card border shadow-xl space-y-6" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: "var(--border)" }}>
            <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">
              Question {currentQuestionIndex + 1} of 3
            </span>
            <span className="text-xs font-mono font-bold bg-secondary px-3 py-1 rounded-full text-foreground">
              Official Attempt in Progress
            </span>
          </div>

          <h3 className="text-base sm:text-lg font-extrabold text-foreground leading-snug">
            {currentQ.question}
          </h3>

          <div className="space-y-3">
            {currentQ.options.map((opt, optIdx) => {
              const isSelected = selectedAnswers[currentQ.id] === optIdx;
              return (
                <button
                  key={optIdx}
                  onClick={() => handleOptionSelect(currentQ.id, optIdx)}
                  className={cn(
                    "w-full p-4 rounded-2xl border text-left text-xs sm:text-sm font-semibold transition-all flex items-center justify-between cursor-pointer",
                    isSelected
                      ? "bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/20"
                      : "bg-background hover:bg-secondary/40 text-foreground"
                  )}
                  style={{ borderColor: isSelected ? undefined : "var(--border)" }}
                >
                  <span>{opt}</span>
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ml-3",
                      isSelected ? "border-amber-500 bg-amber-500 text-white" : "border-muted-foreground/40"
                    )}
                  >
                    {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <button
              onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
              className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80 disabled:opacity-40 flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>

            {currentQuestionIndex === 2 ? (
              <button
                onClick={handleSubmitAttempt}
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-amber-500 text-black font-extrabold text-xs shadow-md hover:bg-amber-400 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                {submitting ? "Verifying..." : "Submit Official Attempt"}
                <CheckCircle2 className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => setCurrentQuestionIndex((prev) => Math.min(2, prev + 1))}
                className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-extrabold text-xs shadow-md hover:bg-amber-400 transition-all flex items-center gap-1.5"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ===================== VIEW 2: OVERALL LEADERBOARD ===================== */}
      <div className="p-6 sm:p-8 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: "var(--border)" }}>
          <div>
            <h3 className="font-extrabold text-lg text-foreground flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" /> Overall Leaderboard
            </h3>
            <p className="text-xs text-muted-foreground">
              Official participant rankings based on points and response speed.
            </p>
          </div>

          <div className="text-[11px] text-muted-foreground font-mono bg-secondary px-3 py-1 rounded-xl self-start sm:self-auto">
            Tie-Break: Score DESC → Time ASC
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-muted-foreground uppercase text-[10px] tracking-wider" style={{ borderColor: "var(--border)" }}>
                <th className="py-3 px-3">Rank</th>
                <th className="py-3 px-3">Student Participant</th>
                <th className="py-3 px-3">Institution</th>
                <th className="py-3 px-3 text-right">Official Score</th>
                <th className="py-3 px-3 text-right">Time Taken</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--border)" }}>
              {leaderboard.map((entry) => {
                const isMe = entry.user_id === profile?.id || entry.user_id === "demo-user-1";
                const rankBadgeColors: Record<number, string> = {
                  1: "bg-amber-500 text-black font-black",
                  2: "bg-slate-300 dark:bg-slate-600 text-foreground font-black",
                  3: "bg-amber-700 text-white font-black",
                };

                return (
                  <tr
                    key={entry.rank}
                    className={cn(
                      "hover:bg-secondary/30 transition-colors",
                      isMe && "bg-amber-500/10 font-bold"
                    )}
                  >
                    <td className="py-3.5 px-3">
                      {rankBadgeColors[entry.rank] ? (
                        <span className={cn("w-6 h-6 rounded-full inline-flex items-center justify-center text-xs shadow-sm", rankBadgeColors[entry.rank])}>
                          {entry.rank}
                        </span>
                      ) : (
                        <span className="text-muted-foreground font-mono pl-2">
                          #{entry.rank}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground">
                          {entry.display_name}
                        </span>
                        {isMe && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500 text-black">
                            You
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 text-muted-foreground">
                      {entry.college || "NIT"}
                    </td>

                    <td className="py-3.5 px-3 text-right font-black text-foreground">
                      <span className="text-amber-600 dark:text-amber-400">
                        {entry.score}
                      </span>{" "}
                      <span className="text-[10px] text-muted-foreground font-normal">/ 30</span>
                    </td>

                    <td className="py-3.5 px-3 text-right font-mono text-muted-foreground">
                      {entry.time_taken_seconds}s
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
