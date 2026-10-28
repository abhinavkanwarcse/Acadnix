"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BrainCircuit,
  Clock,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Award,
  Sparkles,
  Shuffle,
  BookOpen,
} from "lucide-react";
import confetti from "canvas-confetti";
import { DataStore } from "@/lib/data-store";
import { QuizQuestion } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const topicPacks: Record<string, QuizQuestion[]> = {
  "Data Structures & Algorithms": [
    {
      id: "qc-dsa-1",
      question: "Which data structure is primarily used in Breadth-First Search (BFS) graph traversal?",
      options: ["Stack", "Queue", "Priority Queue", "Binary Search Tree"],
      correct_index: 1,
      explanation: "BFS explores nodes level-by-level in First-In-First-Out (FIFO) order using a Queue.",
    },
    {
      id: "qc-dsa-2",
      question: "What is the amortized cost per insertion in a dynamic array (like std::vector or ArrayList)?",
      options: ["O(1)", "O(log N)", "O(N)", "O(N log N)"],
      correct_index: 0,
      explanation: "Even though array doubling takes O(N), it happens infrequently enough that the amortized cost per push is O(1).",
    },
    {
      id: "qc-dsa-3",
      question: "What is the worst-case lookup time in a hash table with separate chaining if all elements hash to the same bucket?",
      options: ["O(1)", "O(log N)", "O(N)", "O(N^2)"],
      correct_index: 2,
      explanation: "When all elements collide into one bucket linked-list, searching degrades to linear O(N) scan.",
    },
  ],
  "Operating Systems": [
    {
      id: "qc-os-1",
      question: "Which condition is NOT one of Coffman's four necessary conditions for deadlock?",
      options: ["Mutual Exclusion", "Hold and Wait", "Preemption Allowed", "Circular Wait"],
      correct_index: 2,
      explanation: "Deadlock requires 'No Preemption'. If preemption is allowed, deadlocks cannot persist.",
    },
    {
      id: "qc-os-2",
      question: "What is Belady's Anomaly in memory management?",
      options: [
        "Increasing page frames increases page faults in FIFO",
        "Decreasing page frames increases hit ratio",
        "LRU algorithm behaving worse than optimal replacement",
        "Thrashing caused by excessive swapping",
      ],
      correct_index: 0,
      explanation: "Belady's Anomaly describes cases where allocating more physical page frames leads to more page faults in FIFO replacement.",
    },
    {
      id: "qc-os-3",
      question: "Which system call creates a new duplicate process in POSIX-compliant systems?",
      options: ["exec()", "fork()", "pthread_create()", "wait()"],
      correct_index: 1,
      explanation: "fork() creates an exact duplicate child process with separate copy-on-write virtual address space.",
    },
  ],
  "Database Management Systems": [
    {
      id: "qc-db-1",
      question: "Which ACID property guarantees that partial transactions are never committed to permanent storage?",
      options: ["Atomicity", "Consistency", "Isolation", "Durability"],
      correct_index: 0,
      explanation: "Atomicity ensures 'all-or-nothing' execution: either all operations commit or the transaction rolls back completely.",
    },
    {
      id: "qc-db-2",
      question: "In Boyce-Codd Normal Form (BCNF), for every functional dependency X -> Y, what must X be?",
      options: ["Candidate Key or Superkey", "Primary Key strictly", "Foreign Key", "Any non-null attribute"],
      correct_index: 0,
      explanation: "BCNF requires that every non-trivial functional dependency has a determinant X that is a Superkey.",
    },
    {
      id: "qc-db-3",
      question: "What type of lock prevents concurrent readers and concurrent writers on a data item?",
      options: ["Shared Lock (S)", "Exclusive Lock (X)", "Intent Lock (IS)", "Optimistic Lock"],
      correct_index: 1,
      explanation: "An Exclusive Lock (X) grants exclusive write permission and blocks all other shared and exclusive locks.",
    },
  ],
};

export default function QuizChallengePage() {
  const [gameState, setGameState] = useState<"setup" | "playing" | "results">("setup");
  const [selectedTopic, setSelectedTopic] = useState<string>("Data Structures & Algorithms");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [isGenerating, setIsGenerating] = useState(false);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [startTime, setStartTime] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const handleStartChallenge = async (topicKey?: string) => {
    const key = topicKey || selectedTopic;
    setIsGenerating(true);
    try {
      const response = await fetch("/api/ai/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: key,
          subject: "Computer Science",
          difficulty,
          count: 5,
          model: "auto",
        }),
      });
      const data = await response.json();
      if (data.questions && data.questions.length > 0) {
        setQuestions(data.questions);
      } else {
        const pack = topicPacks[key] || topicPacks["Data Structures & Algorithms"];
        setQuestions(pack);
      }
    } catch (err) {
      console.warn("Quiz Challenge generation fallback:", err);
      const pack = topicPacks[key] || topicPacks["Data Structures & Algorithms"];
      setQuestions(pack);
    } finally {
      setIsGenerating(false);
      setCurrentIndex(0);
      setSelectedAnswers({});
      setStartTime(Date.now());
      setGameState("playing");
    }
  };

  const handleRandomTopic = () => {
    const keys = Object.keys(topicPacks);
    const randomKey = keys[Math.floor(Math.random() * keys.length)];
    setSelectedTopic(randomKey);
    handleStartChallenge(randomKey);
  };

  const handleSelectOption = (idx: number) => {
    setSelectedAnswers({
      ...selectedAnswers,
      [currentIndex]: idx,
    });
  };

  const handleFinishChallenge = () => {
    const totalElapsed = Math.round((Date.now() - startTime) / 1000);
    setElapsedSeconds(totalElapsed);

    let correct = 0;
    questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correct_index) correct += 1;
    });

    const score = correct * 100;

    DataStore.saveGameAttempt({
      game_type: "quiz_challenge",
      subject: selectedTopic,
      difficulty,
      score,
      correct_count: correct,
      incorrect_count: questions.length - correct,
      response_speed_ms: Math.round((totalElapsed * 1000) / questions.length),
      elapsed_time_seconds: totalElapsed,
    });

    if (correct >= 2) {
      try {
        confetti({ particleCount: 70, spread: 60 });
      } catch {}
    }

    setGameState("results");
  };

  const currentScore = questions.reduce((acc, q, idx) => {
    return acc + (selectedAnswers[idx] === q.correct_index ? 1 : 0);
  }, 0);

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-12">
      <Link
        href="/games"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium"
      >
        <ChevronLeft className="w-4 h-4" /> Back to Games Arena
      </Link>

      {/* ===================== VIEW 1: SETUP ===================== */}
      {gameState === "setup" && (
        <div className="p-8 sm:p-10 rounded-3xl bg-card border shadow-lg space-y-6" style={{ borderColor: "var(--border)" }}>
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-3xl gradient-brand text-white flex items-center justify-center mx-auto shadow-xl shadow-indigo-500/25 mb-3">
              <BrainCircuit className="w-8 h-8" />
            </div>
            <h2 className="text-3xl font-extrabold text-foreground">
              Quiz Challenge Mode
            </h2>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Select an academic topic to test in-depth mastery, or roll random questions.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Choose Topic Domain
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {Object.keys(topicPacks).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedTopic(t)}
                    className={cn(
                      "p-3.5 rounded-2xl border text-left text-xs font-bold transition-all",
                      selectedTopic === t
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25 border-indigo-600"
                        : "bg-background text-foreground hover:bg-secondary"
                    )}
                    style={{ borderColor: selectedTopic === t ? undefined : "var(--border)" }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Difficulty Level
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                style={{ borderColor: "var(--border)" }}
              >
                <option value="easy">Easy (Core Definitions)</option>
                <option value="medium">Medium (Analytical & Algorithms)</option>
                <option value="hard">Hard (GATE Level Depth)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <button
              onClick={() => handleStartChallenge()}
              disabled={isGenerating}
              className="flex-1 py-3 px-6 rounded-2xl gradient-brand text-white font-bold text-xs shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" /> Generating Questions with Gemini...
                </>
              ) : (
                <>
                  Start Challenge <CheckCircle2 className="w-4 h-4" />
                </>
              )}
            </button>
            <button
              onClick={handleRandomTopic}
              disabled={isGenerating}
              className="py-3 px-5 rounded-2xl bg-secondary text-foreground font-semibold text-xs hover:bg-secondary/80 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Shuffle className="w-3.5 h-3.5" /> Random Topic
            </button>
          </div>
        </div>
      )}

      {/* ===================== VIEW 2: ACTIVE QUESTION ===================== */}
      {gameState === "playing" && questions.length > 0 && (
        <div className="p-6 sm:p-8 rounded-3xl bg-card border shadow-xl space-y-6" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: "var(--border)" }}>
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span className="text-xs font-semibold bg-secondary px-3 py-1 rounded-full text-foreground">
              {selectedTopic}
            </span>
          </div>

          <h3 className="text-base sm:text-lg font-extrabold text-foreground leading-snug">
            {questions[currentIndex].question}
          </h3>

          <div className="space-y-3">
            {questions[currentIndex].options.map((opt, optIdx) => {
              const isSelected = selectedAnswers[currentIndex] === optIdx;
              return (
                <button
                  key={optIdx}
                  onClick={() => handleSelectOption(optIdx)}
                  className={cn(
                    "w-full p-4 rounded-2xl border text-left text-xs sm:text-sm font-semibold transition-all flex items-center justify-between cursor-pointer",
                    isSelected
                      ? "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-600 text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-500/20"
                      : "bg-background hover:bg-secondary/40 text-foreground"
                  )}
                  style={{ borderColor: isSelected ? undefined : "var(--border)" }}
                >
                  <span>{opt}</span>
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ml-3",
                      isSelected ? "border-indigo-600 bg-indigo-600 text-white" : "border-muted-foreground/40"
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
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80 disabled:opacity-40"
            >
              Previous
            </button>

            {currentIndex === questions.length - 1 ? (
              <button
                onClick={handleFinishChallenge}
                className="px-6 py-2.5 rounded-xl gradient-brand text-white font-bold text-xs shadow-md hover:opacity-95"
              >
                Complete Challenge
              </button>
            ) : (
              <button
                onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                className="px-5 py-2.5 rounded-xl gradient-brand text-white font-bold text-xs shadow-md hover:opacity-95"
              >
                Next Question
              </button>
            )}
          </div>
        </div>
      )}

      {/* ===================== VIEW 3: RESULTS & EXPLANATIONS ===================== */}
      {gameState === "results" && (
        <div className="p-8 sm:p-10 rounded-3xl bg-card border shadow-xl space-y-6" style={{ borderColor: "var(--border)" }}>
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-3xl gradient-brand text-white flex items-center justify-center mx-auto shadow-xl shadow-indigo-500/25">
              <Award className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-black text-foreground">
              Challenge Finished!
            </h3>
            <p className="text-xs text-muted-foreground">
              {selectedTopic} • Completed in {elapsedSeconds}s
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-secondary/40 text-center">
            <span className="text-3xl font-black text-indigo-600">
              {currentScore * 100} Points
            </span>
            <span className="text-xs text-muted-foreground block mt-1">
              {currentScore} of {questions.length} correct ({Math.round((currentScore / questions.length) * 100)}% accuracy)
            </span>
          </div>

          {/* Solutions Breakdown */}
          <div className="space-y-3 text-left">
            <h4 className="font-bold text-sm text-foreground">Detailed Solutions:</h4>
            {questions.map((q, idx) => {
              const studentChoice = selectedAnswers[idx];
              const isCorrect = studentChoice === q.correct_index;

              return (
                <div key={idx} className="p-3.5 rounded-xl border bg-background text-xs space-y-1.5" style={{ borderColor: "var(--border)" }}>
                  <div className="flex items-center justify-between font-bold text-foreground">
                    <span>{idx + 1}. {q.question}</span>
                    <span className={cn(isCorrect ? "text-emerald-600" : "text-rose-600")}>
                      {isCorrect ? "Correct" : "Incorrect"}
                    </span>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    <strong>Solution:</strong> {q.explanation}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex justify-center gap-3 pt-3">
            <button
              onClick={() => setGameState("setup")}
              className="py-2.5 px-5 rounded-xl gradient-brand text-white font-bold text-xs shadow hover:opacity-95"
            >
              Play Another Topic
            </button>
            <Link
              href="/games"
              className="py-2.5 px-5 rounded-xl bg-secondary text-foreground font-semibold text-xs hover:bg-secondary/80 flex items-center justify-center"
            >
              Games Arena
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
