"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Gamepad2,
  Zap,
  BrainCircuit,
  Trophy,
  ArrowRight,
  Clock,
  History,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import { GameAttempt } from "@/lib/supabase/types";
import { formatDate, cn } from "@/lib/utils";

export default function GamesHubPage() {
  const [fastestFingerAttempts] = useState<GameAttempt[]>(() => DataStore.getGameAttempts("fastest_finger"));
  const [quizChallengeAttempts] = useState<GameAttempt[]>(() => DataStore.getGameAttempts("quiz_challenge"));

  // Calculate Personal Records
  const bestFffScore = fastestFingerAttempts.reduce((max, a) => Math.max(max, a.score), 0);
  const bestFffSpeed = fastestFingerAttempts.reduce(
    (min, a) => (a.response_speed_ms > 0 ? Math.min(min, a.response_speed_ms) : min),
    fastestFingerAttempts.length > 0 ? fastestFingerAttempts[0].response_speed_ms : 0
  );

  const bestQcScore = quizChallengeAttempts.reduce((max, a) => Math.max(max, a.score), 0);

  const recentAttempts = useMemo(() => {
    return [...fastestFingerAttempts, ...quizChallengeAttempts]
      .sort((a, b) => new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime())
      .slice(0, 8);
  }, [fastestFingerAttempts, quizChallengeAttempts]);

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-500/20 mb-3">
          <Gamepad2 className="w-3.5 h-3.5" />
          <span>Interactive Student Practice Arena</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Academic Games & Speed Practice
        </h2>
        <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
          Sharpen conceptual reflexes, compete against your personal bests, and practise under simulated time pressure.
        </p>
      </div>

      {/* 2 Core Game Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* GAME 1: FASTEST FINGER FIRST */}
        <div className="p-7 rounded-3xl bg-card border shadow-sm hover:shadow-xl transition-all flex flex-col justify-between group relative overflow-hidden" style={{ borderColor: "var(--border)" }}>
          <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-rose-500/15 via-orange-500/10 to-transparent rounded-bl-full pointer-events-none" />

          <div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-500 to-orange-500 text-white flex items-center justify-center shadow-lg shadow-rose-500/25 mb-4 group-hover:scale-110 transition-transform">
              <Zap className="w-6 h-6" />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                Game 1 • Speed Mode
              </span>
              <span className="text-xs text-muted-foreground">10s / Question</span>
            </div>

            <h3 className="text-xl font-bold text-foreground mt-2">
              Fastest Finger First
            </h3>

            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              Test your recall speed and algorithmic reflexes. Score points based on a verified formula rewarding both <strong>accuracy</strong> and <strong>fractional reaction time</strong> in milliseconds.
            </p>

            <div className="grid grid-cols-2 gap-3 mt-6 p-3.5 rounded-2xl bg-secondary/50 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px]">Personal Best</span>
                <span className="font-extrabold text-foreground text-sm">
                  {bestFffScore > 0 ? `${bestFffScore} pts` : "No attempts yet"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Top Speed</span>
                <span className="font-extrabold text-indigo-600 text-sm">
                  {bestFffSpeed > 0 ? `${bestFffSpeed} ms` : "—"}
                </span>
              </div>
            </div>
          </div>

          <Link
            href="/games/fastest-finger"
            className="w-full mt-6 py-3 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-orange-600 text-white font-bold text-xs shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2"
          >
            Play Fastest Finger First <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* GAME 2: QUIZ CHALLENGE */}
        <div className="p-7 rounded-3xl bg-card border shadow-sm hover:shadow-xl transition-all flex flex-col justify-between group relative overflow-hidden" style={{ borderColor: "var(--border)" }}>
          <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-indigo-500/15 via-purple-500/10 to-transparent rounded-bl-full pointer-events-none" />

          <div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25 mb-4 group-hover:scale-110 transition-transform">
              <BrainCircuit className="w-6 h-6" />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                Game 2 • Challenge Rounds
              </span>
              <span className="text-xs text-muted-foreground">Topic Customizer</span>
            </div>

            <h3 className="text-xl font-bold text-foreground mt-2">
              Quiz Challenge
            </h3>

            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              Target specific academic subjects or randomized exam questions. Test comprehensive syllabus mastery with instant answer analysis and detailed solutions.
            </p>

            <div className="grid grid-cols-2 gap-3 mt-6 p-3.5 rounded-2xl bg-secondary/50 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px]">High Score</span>
                <span className="font-extrabold text-foreground text-sm">
                  {bestQcScore > 0 ? `${bestQcScore} pts` : "No attempts yet"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px]">Total Rounds</span>
                <span className="font-extrabold text-indigo-600 text-sm">
                  {quizChallengeAttempts.length} played
                </span>
              </div>
            </div>
          </div>

          <Link
            href="/games/quiz-challenge"
            className="w-full mt-6 py-3 px-4 rounded-xl gradient-brand text-white font-bold text-xs shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2"
          >
            Launch Quiz Challenge <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Official Daily Challenge Highlight Box */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-base text-foreground">
              Official Daily Competitive Challenge (30 Points Max)
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Strict rules: Exactly 3 questions, 10 pts per question, strictly 1 official attempt per day. Overall Leaderboard ranking.
            </p>
          </div>
        </div>

        <Link
          href="/daily-challenge"
          className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs shadow hover:bg-amber-400 transition-colors shrink-0"
        >
          Go to Daily Challenge & Leaderboard
        </Link>
      </div>

      {/* Recent Game Arena History */}
      <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-foreground flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600" /> Recent Game Arena History
          </h3>
          <span className="text-xs text-muted-foreground">
            {fastestFingerAttempts.length + quizChallengeAttempts.length} total rounds played
          </span>
        </div>

        {recentAttempts.length === 0 ? (
          <div className="text-center py-8 text-xs text-muted-foreground">
            No game sessions recorded yet. Launch Fastest Finger First or Quiz Challenge above to set your first personal best!
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentAttempts.map((attempt) => {
              const isFff = attempt.game_type === "fastest_finger";
              const totalQ = attempt.correct_count + attempt.incorrect_count;
              return (
                <div
                  key={attempt.id}
                  className="p-3.5 rounded-2xl border bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={cn(
                        "w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-white",
                        isFff ? "bg-gradient-to-tr from-rose-500 to-orange-500" : "gradient-brand"
                      )}
                    >
                      {isFff ? <Zap className="w-4 h-4" /> : <BrainCircuit className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-foreground truncate">
                        {isFff ? "Fastest Finger First" : `Quiz Challenge — ${attempt.subject}`}
                      </div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-2 flex-wrap">
                        <span>{attempt.correct_count}/{totalQ} correct</span>
                        {attempt.response_speed_ms > 0 && (
                          <span className="flex items-center gap-1">
                            • <Clock className="w-3 h-3" /> {attempt.response_speed_ms} ms avg
                          </span>
                        )}
                        <span>• {formatDate(attempt.completed_at)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                    <span className="text-xs font-extrabold px-2.5 py-1 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                      {attempt.score} pts
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
