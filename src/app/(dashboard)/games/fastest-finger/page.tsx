"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Zap,
  Clock,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Award,
  ChevronLeft,
  Sparkles,
} from "lucide-react";
import confetti from "canvas-confetti";
import { DataStore } from "@/lib/data-store";
import { QuizQuestion } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const gameQuestions: QuizQuestion[] = [
  {
    id: "fff-1",
    question: "What is the worst-case time complexity of accessing an element in an unsorted array?",
    options: ["O(1)", "O(log N)", "O(N)", "O(N^2)"],
    correct_index: 0,
    explanation: "Array indexing by position is a direct memory address calculation O(1).",
  },
  {
    id: "fff-2",
    question: "Which CPU scheduling algorithm is completely free of starvation?",
    options: ["Shortest Job First (SJF)", "Priority Scheduling", "Round Robin (RR)", "Multilevel Queue"],
    correct_index: 2,
    explanation: "Round Robin uses fixed time slices, guaranteeing every ready process CPU access within (N-1)*q time.",
  },
  {
    id: "fff-3",
    question: "In relational algebra, which operator selects rows matching a specific predicate?",
    options: ["Projection (π)", "Selection (σ)", "Join (⨝)", "Cartesian Product (×)"],
    correct_index: 1,
    explanation: "Sigma (σ) represents the selection operator filtering tuples based on a condition.",
  },
  {
    id: "fff-4",
    question: "What is the maximum number of nodes in a binary tree of height H (root at height 0)?",
    options: ["2^H", "2^(H+1) - 1", "2^H - 1", "H^2"],
    correct_index: 1,
    explanation: "A full binary tree has 1 + 2 + 4 + ... + 2^H = 2^(H+1) - 1 nodes.",
  },
  {
    id: "fff-5",
    question: "Which layer of the OSI model is responsible for end-to-end flow control and reliable delivery?",
    options: ["Network Layer", "Data Link Layer", "Transport Layer", "Session Layer"],
    correct_index: 2,
    explanation: "The Transport Layer (e.g. TCP) ensures end-to-end segmentation, flow control, and reliability.",
  },
];

export default function FastestFingerPage() {
  const [gameState, setGameState] = useState<"lobby" | "playing" | "summary">("lobby");
  const [questions, setQuestions] = useState<QuizQuestion[]>(gameQuestions);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [responseTimes, setResponseTimes] = useState<number[]>([]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  // 10s Timer State
  const QUESTION_TIME_MS = 10000;
  const [timeRemainingMs, setTimeRemainingMs] = useState(QUESTION_TIME_MS);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleFinishGame = useCallback((
    finalScore: number,
    finalCorrect: number,
    finalIncorrect: number,
    allTimes: number[]
  ) => {
    setGameState("summary");
    const avgSpeed = allTimes.length > 0 ? Math.round(allTimes.reduce((a, b) => a + b, 0) / allTimes.length) : 0;
    const totalElapsed = Math.round(allTimes.reduce((a, b) => a + b, 0) / 1000);

    DataStore.saveGameAttempt({
      game_type: "fastest_finger",
      subject: "Computer Science Core",
      difficulty: "Speed Blitz (10s)",
      score: finalScore,
      correct_count: finalCorrect,
      incorrect_count: finalIncorrect,
      response_speed_ms: avgSpeed,
      elapsed_time_seconds: totalElapsed,
    });

    if (finalScore >= 450) {
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
    }
  }, []);

  const handleAnswer = useCallback((optionIdx: number, isTimeout: boolean = false) => {
    if (selectedOption !== null) return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    const elapsedMs = Math.max(50, QUESTION_TIME_MS - timeRemainingMs);
    const responseSpeed = Math.min(QUESTION_TIME_MS, elapsedMs);
    setSelectedOption(optionIdx);

    const q = questions[currentIndex];
    const isCorrect = !isTimeout && optionIdx === q.correct_index;

    let pointsAwarded = 0;
    if (isCorrect) {
      const speedBonus = Math.round(((QUESTION_TIME_MS - responseSpeed) / QUESTION_TIME_MS) * 50);
      pointsAwarded = 100 + speedBonus;
      setScore((prev) => prev + pointsAwarded);
      setCorrectCount((prev) => prev + 1);
    } else {
      setIncorrectCount((prev) => prev + 1);
    }

    setResponseTimes((prev) => [...prev, responseSpeed]);

    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex((prev) => prev + 1);
        setSelectedOption(null);
        setTimeRemainingMs(QUESTION_TIME_MS);
      } else {
        handleFinishGame(
          score + pointsAwarded,
          correctCount + (isCorrect ? 1 : 0),
          incorrectCount + (!isCorrect ? 1 : 0),
          [...responseTimes, responseSpeed]
        );
      }
    }, 900);
  }, [
    selectedOption,
    timeRemainingMs,
    QUESTION_TIME_MS,
    questions,
    currentIndex,
    score,
    correctCount,
    incorrectCount,
    responseTimes,
    handleFinishGame,
  ]);

  const handleAnswerRef = useRef(handleAnswer);
  useEffect(() => {
    handleAnswerRef.current = handleAnswer;
  }, [handleAnswer]);

  // Start question timer
  useEffect(() => {
    if (gameState === "playing" && selectedOption === null) {
      const start = Date.now();
      startTimeRef.current = start;

      const timer = setInterval(() => {
        const elapsed = Date.now() - start;
        const remaining = Math.max(0, QUESTION_TIME_MS - elapsed);
        setTimeRemainingMs(remaining);

        if (remaining <= 0) {
          clearInterval(timer);
          handleAnswerRef.current(-1, true);
        }
      }, 50);
      timerRef.current = timer;

      return () => clearInterval(timer);
    }
  }, [gameState, currentIndex, selectedOption, QUESTION_TIME_MS]);

  const handleStartGame = async () => {
    setIsGenerating(true);
    try {
      const response = await fetch("/api/ai/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: "Computer Science Speed Round: Core Algorithms & Systems",
          subject: "Computer Science",
          difficulty: "medium",
          count: 5,
          model: "auto",
        }),
      });
      const data = await response.json();
      if (data.questions && data.questions.length >= 5) {
        setQuestions(data.questions.slice(0, 5));
      }
    } catch (err) {
      console.warn("Fastest Finger quiz fetch fallback to curriculum bank:", err);
    } finally {
      setIsGenerating(false);
      setGameState("playing");
      setCurrentIndex(0);
      setScore(0);
      setCorrectCount(0);
      setIncorrectCount(0);
      setResponseTimes([]);
      setSelectedOption(null);
      setTimeRemainingMs(QUESTION_TIME_MS);
    }
  };

  const currentQ = questions[currentIndex] || gameQuestions[0];
  const timerPercentage = (timeRemainingMs / QUESTION_TIME_MS) * 100;
  const avgSpeedMs =
    responseTimes.length > 0
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : 0;

  return (
    <div className="space-y-6 max-w-2xl mx-auto pb-12">
      <Link
        href="/games"
        prefetch={false}
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium"
      >
        <ChevronLeft className="w-4 h-4" /> Back to Games Arena
      </Link>

      {/* ===================== VIEW 1: LOBBY ===================== */}
      {gameState === "lobby" && (
        <div className="p-8 sm:p-10 rounded-3xl bg-card border shadow-lg text-center space-y-6" style={{ borderColor: "var(--border)" }}>
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-rose-500 to-orange-500 text-white flex items-center justify-center mx-auto shadow-xl shadow-rose-500/25">
            <Zap className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-rose-500">
              Game 1 • Real-Time Reaction Challenge
            </span>
            <h2 className="text-3xl font-extrabold text-foreground mt-1">
              Fastest Finger First
            </h2>
            <p className="text-xs text-muted-foreground mt-2 max-w-md mx-auto leading-relaxed">
              Answer 5 Gemini-generated core engineering questions as quickly as possible. You have only <strong>10 seconds per question</strong>.
            </p>
          </div>

          {/* Rules / Scoring Formula Box */}
          <div className="p-4 rounded-2xl bg-secondary/50 text-left text-xs space-y-2 border" style={{ borderColor: "var(--border)" }}>
            <span className="font-bold text-foreground block">
              📊 Documented Scoring Formula:
            </span>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li><strong>+100 base points</strong> for every correct answer</li>
              <li><strong>Up to +50 speed bonus points</strong> based on remaining fraction of time</li>
              <li><strong>0 points</strong> for incorrect answers or timeouts (penalizes blind clicking)</li>
            </ul>
          </div>

          <button
            onClick={handleStartGame}
            disabled={isGenerating}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-rose-600 to-orange-600 text-white font-extrabold text-sm shadow-xl shadow-rose-500/25 hover:opacity-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" /> Generating 5 Questions with Gemini...
              </>
            ) : (
              <>
                Start Speed Round <Zap className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      )}

      {/* ===================== VIEW 2: ACTIVE GAMEPLAY ===================== */}
      {gameState === "playing" && (
        <div className="p-6 sm:p-8 rounded-3xl bg-card border shadow-xl space-y-6" style={{ borderColor: "var(--border)" }}>
          {/* Header Stats */}
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-rose-500 uppercase tracking-wider">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span className="bg-secondary px-3 py-1 rounded-full text-foreground">
              Score: {score} pts
            </span>
          </div>

          {/* Animated 10s Timer Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono font-bold">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Clock className="w-3.5 h-3.5" /> {(timeRemainingMs / 1000).toFixed(1)}s
              </span>
              <span className={cn(timeRemainingMs < 3000 ? "text-rose-500 animate-pulse" : "text-muted-foreground")}>
                {timeRemainingMs < 3000 ? "Hurry!" : "Speed Bonus Active"}
              </span>
            </div>
            <div className="w-full bg-secondary h-3 rounded-full overflow-hidden p-0.5 border" style={{ borderColor: "var(--border)" }}>
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-75",
                  timeRemainingMs > 5000
                    ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                    : timeRemainingMs > 2500
                    ? "bg-gradient-to-r from-amber-500 to-orange-400"
                    : "bg-gradient-to-r from-rose-600 to-red-500"
                )}
                style={{ width: `${timerPercentage}%` }}
              />
            </div>
          </div>

          {/* Question Text */}
          <div className="py-2">
            <h3 className="text-lg sm:text-xl font-extrabold text-foreground leading-snug">
              {currentQ.question}
            </h3>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQ.options.map((opt, optIdx) => {
              const isSelected = selectedOption === optIdx;
              const isCorrectAnswer = optIdx === currentQ.correct_index;

              let styleClasses = "bg-background hover:bg-secondary/40 text-foreground";
              if (selectedOption !== null) {
                if (isCorrectAnswer) {
                  styleClasses = "bg-emerald-600 text-white border-emerald-600 shadow-md";
                } else if (isSelected && !isCorrectAnswer) {
                  styleClasses = "bg-rose-600 text-white border-rose-600 shadow-md";
                } else {
                  styleClasses = "opacity-40 bg-secondary/30 text-muted-foreground";
                }
              }

              return (
                <button
                  key={optIdx}
                  onClick={() => handleAnswer(optIdx)}
                  disabled={selectedOption !== null}
                  className={cn(
                    "p-4 rounded-2xl border text-left text-xs sm:text-sm font-semibold transition-all flex items-center justify-between cursor-pointer",
                    styleClasses
                  )}
                  style={{ borderColor: selectedOption === null ? "var(--border)" : undefined }}
                >
                  <span>{opt}</span>
                  {selectedOption !== null && isCorrectAnswer && (
                    <CheckCircle2 className="w-4 h-4 text-white shrink-0 ml-2" />
                  )}
                  {selectedOption !== null && isSelected && !isCorrectAnswer && (
                    <XCircle className="w-4 h-4 text-white shrink-0 ml-2" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================== VIEW 3: SUMMARY ===================== */}
      {gameState === "summary" && (
        <div className="p-8 sm:p-10 rounded-3xl bg-card border shadow-xl text-center space-y-6" style={{ borderColor: "var(--border)" }}>
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-rose-500 to-orange-500 text-white flex items-center justify-center mx-auto shadow-xl shadow-rose-500/25">
            <Award className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-2xl font-black text-foreground">
              Round Complete!
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Attempt saved to your learning records
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-secondary/40 text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">Final Score</span>
              <span className="text-xl font-black text-rose-600 dark:text-rose-400">
                {score} pts
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Accuracy</span>
              <span className="text-xl font-black text-foreground">
                {Math.round((correctCount / questions.length) * 100)}%
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Correct / Wrong</span>
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                {correctCount} / {incorrectCount}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Avg Response</span>
              <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                {avgSpeedMs} ms
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <button
              onClick={handleStartGame}
              disabled={isGenerating}
              className="py-3 px-6 rounded-xl bg-gradient-to-r from-rose-600 to-orange-600 text-white font-bold text-xs shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" /> Generating...
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4" /> Play Again
                </>
              )}
            </button>
            <Link
              href="/games"
              className="py-3 px-6 rounded-xl bg-secondary text-foreground font-semibold text-xs hover:bg-secondary/80 transition-colors flex items-center justify-center"
            >
              Back to Arena
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
