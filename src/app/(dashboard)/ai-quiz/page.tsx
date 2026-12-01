"use client";

import React, { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  BrainCircuit,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ChevronRight,
  ChevronLeft,
  Trophy,
  Award,
  AlertCircle,
  X,
} from "lucide-react";
import { QuizQuestion } from "@/lib/supabase/types";
import { DataStore } from "@/lib/data-store";
import { cn } from "@/lib/utils";

interface QuizAttemptSummary {
  topic: string;
  difficulty: string;
  score: number;
  total: number;
  date: string;
}

export default function AiQuizPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <Sparkles className="w-8 h-8 text-indigo-600 animate-pulse" />
        </div>
      }
    >
      <AiQuizContent />
    </Suspense>
  );
}

function AiQuizContent() {
  const searchParams = useSearchParams();
  const paramSubject = searchParams.get("subject");

  // Generator Form
  const [topic, setTopic] = useState(
    paramSubject ? `${paramSubject}: Core Concepts & Edge Cases` : "Operating Systems: Concurrency & Synchronization"
  );
  const [subject, setSubject] = useState(paramSubject || "Computer Science");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [model, setModel] = useState<string>("auto");
  const [sourceMaterial, setSourceMaterial] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Quiz Engine State
  const [quizState, setQuizState] = useState<"setup" | "generating" | "active" | "results">("setup");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [quizSourceInfo, setQuizSourceInfo] = useState<{
    provider?: string;
    isFallback?: boolean;
    source?: "gemini" | "curriculum_fallback" | "offline_demo";
    quotaExhausted?: boolean;
    notice?: string;
    model?: string;
    failoverOccurred?: boolean;
  }>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [pastAttempts, setPastAttempts] = useState<QuizAttemptSummary[]>(() => {
    if (typeof window === "undefined") return [];
    return DataStore.getQuizAttempts().map((a) => ({
      topic: a.quiz_title || "Practice Quiz",
      difficulty: "medium",
      score: a.score,
      total: a.total_questions,
      date: new Date(a.completed_at).toLocaleDateString([], { month: "short", day: "numeric" }),
    }));
  });

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setErrorMessage(null);
    setQuizState("generating");
    try {
      const response = await fetch("/api/ai/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          subject,
          difficulty,
          count: questionCount,
          model,
          documentContext: sourceMaterial.trim() || undefined,
        }),
      });

      const data = await response.json();
      if (data.questions && data.questions.length > 0) {
        setQuestions(data.questions);
        setQuizSourceInfo({
          provider: data.provider,
          isFallback: data.isFallback,
          source: data.source,
          quotaExhausted: data.quotaExhausted,
          notice: data.notice,
          model: data.model,
          failoverOccurred: data.failoverOccurred,
        });
        setCurrentIndex(0);
        setSelectedAnswers({});
        setQuizState("active");
      } else {
        setErrorMessage("Could not generate quiz for this topic. Please try rephrasing or selecting another topic.");
        setQuizState("setup");
      }
    } catch {
      setErrorMessage("Failed to communicate with the quiz generation service. Please check your connection and try again.");
      setQuizState("setup");
    }
  };

  const handleSelectOption = (optionIndex: number) => {
    setSelectedAnswers({
      ...selectedAnswers,
      [currentIndex]: optionIndex,
    });
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleSubmitQuiz = () => {
    let finalScore = 0;
    questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correct_index) {
        finalScore += 1;
      }
    });

    const newAttempt: QuizAttemptSummary = {
      topic,
      difficulty,
      score: finalScore,
      total: questions.length,
      date: "Just now",
    };

    DataStore.saveQuizAttempt({
      quiz_id: `quiz-${Date.now()}`,
      quiz_title: topic,
      score: finalScore,
      total_questions: questions.length,
      time_taken_seconds: 60,
      answers: {},
    });

    setPastAttempts([newAttempt, ...pastAttempts]);
    setQuizState("results");
  };

  // Score Calculation
  const currentScore = questions.reduce((acc, q, idx) => {
    return acc + (selectedAnswers[idx] === q.correct_index ? 1 : 0);
  }, 0);
  const accuracy = questions.length > 0 ? Math.round((currentScore / questions.length) * 100) : 0;

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <BrainCircuit className="w-6 h-6 text-indigo-600" /> AI Practice Quiz Generator
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Generate custom topic-specific multiple-choice assessments with immediate detailed explanations.
        </p>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="p-1 rounded-lg hover:bg-rose-500/20 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ===================== VIEW 1: SETUP & GENERATOR ===================== */}
      {quizState === "setup" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
            <h3 className="font-bold text-base text-foreground flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" /> Configure Practice Quiz
            </h3>

            <form onSubmit={handleGenerateQuiz} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Academic Topic or Concept
                </label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Two-Phase Locking Protocol, AVL Rotations..."
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Subject Domain
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g., Computer Science, Electrical"
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Difficulty Level
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as "easy" | "medium" | "hard")}
                    className="w-full px-3 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <option value="easy">Easy (Definitions & Syntax)</option>
                    <option value="medium">Medium (Analytical & Algorithms)</option>
                    <option value="hard">Hard (GATE Level Complexities)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  AI Model
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                >
                  <option value="auto">Auto (Recommended)</option>
                  <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite</option>
                  <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite</option>
                  <option value="gemini-3.8-flash">Gemini 3.8 Flash</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Number of Questions
                </label>
                <div className="flex gap-2">
                  {[3, 5, 8, 10].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setQuestionCount(count)}
                      className={cn(
                        "flex-1 py-2 rounded-xl text-xs font-bold transition-all",
                        questionCount === count
                          ? "bg-indigo-600 text-white shadow"
                          : "bg-secondary text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {count} Questions
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5 flex items-center justify-between">
                  <span>Source Material Grounding (Optional)</span>
                  <span className="text-[10px] text-muted-foreground font-normal">Notes, textbook excerpts, syllabus text</span>
                </label>
                <textarea
                  rows={2}
                  value={sourceMaterial}
                  onChange={(e) => setSourceMaterial(e.target.value)}
                  placeholder="Paste reference text or lecture notes to ground Gemini questions in your specific curriculum..."
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl gradient-brand text-white font-bold text-sm shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <Sparkles className="w-4 h-4" /> Generate Practice Quiz
              </button>
            </form>
          </div>

          {/* Past Attempts Summary */}
          <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
            <h3 className="font-bold text-base text-foreground flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" /> Recent Attempts
            </h3>

            <div className="space-y-3">
              {pastAttempts.map((att, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border bg-background text-xs space-y-1.5"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div className="font-semibold text-foreground line-clamp-1">
                    {att.topic}
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                    <span className="capitalize font-mono">{att.difficulty}</span>
                    <span className="font-bold text-indigo-600">
                      {att.score} / {att.total} ({Math.round((att.score / att.total) * 100)}%)
                    </span>
                  </div>
                  <span className="text-[10px] text-muted-foreground block">
                    {att.date}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================== VIEW 2: GENERATING SPINNER ===================== */}
      {quizState === "generating" && (
        <div className="p-16 rounded-3xl bg-card border shadow-sm text-center space-y-4" style={{ borderColor: "var(--border)" }}>
          <BrainCircuit className="w-12 h-12 text-indigo-600 animate-pulse mx-auto" />
          <h3 className="text-lg font-bold text-foreground">
            Formulating Academic Questions...
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Google Gemini is synthesizing {questionCount} multiple-choice questions on <strong>{topic}</strong> with verified answers and explanations.
          </p>
        </div>
      )}

      {/* ===================== VIEW 3: ACTIVE QUIZ TAKER ===================== */}
      {quizState === "active" && questions.length > 0 && (
        <div className="p-6 sm:p-8 rounded-3xl bg-card border shadow-sm space-y-6" style={{ borderColor: "var(--border)" }}>
          {/* Progress Header */}
          <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: "var(--border)" }}>
            <div>
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <h4 className="text-xs text-muted-foreground font-medium mt-0.5">
                Topic: {topic} ({difficulty})
              </h4>
            </div>

            <div className="text-xs font-bold bg-secondary px-3 py-1.5 rounded-xl">
              Answered: {Object.keys(selectedAnswers).length}/{questions.length}
            </div>
          </div>

          {/* Engine Source Banner */}
          {quizSourceInfo.isFallback ? (
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="font-medium">
                  {quizSourceInfo.quotaExhausted
                    ? "Gemini free-tier quota reached. Seamlessly playing with verified academic curriculum bank questions."
                    : "Playing with verified academic curriculum bank questions."}
                </span>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-200 uppercase tracking-wider shrink-0">
                Offline Curriculum
              </span>
            </div>
          ) : (
            <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  Generated dynamically with live Google Gemini ({quizSourceInfo.model || model}).
                  {quizSourceInfo.failoverOccurred && " (Failover used)"}
                </span>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 uppercase tracking-wider shrink-0">
                Live AI
              </span>
            </div>
          )}

          {/* Progress Bar */}
          <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            />
          </div>

          {/* Current Question */}
          <div className="space-y-4 pt-2">
            <h3 className="text-base sm:text-lg font-bold text-foreground leading-snug">
              {questions[currentIndex].question}
            </h3>

            {/* Answer Options */}
            <div className="space-y-2.5">
              {questions[currentIndex].options.map((opt, optIdx) => {
                const isSelected = selectedAnswers[currentIndex] === optIdx;
                return (
                  <button
                    key={optIdx}
                    onClick={() => handleSelectOption(optIdx)}
                    className={cn(
                      "w-full p-4 rounded-2xl border text-left text-xs sm:text-sm font-medium transition-all flex items-center justify-between cursor-pointer",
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
                        isSelected
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-muted-foreground/40"
                      )}
                    >
                      {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80 disabled:opacity-40 flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>

            {currentIndex === questions.length - 1 ? (
              <button
                onClick={handleSubmitQuiz}
                className="px-6 py-2.5 rounded-xl gradient-brand text-white font-bold text-xs shadow-md hover:opacity-95 transition-all flex items-center gap-1.5"
              >
                Submit Quiz <CheckCircle2 className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="px-5 py-2.5 rounded-xl gradient-brand text-white font-bold text-xs shadow-md hover:opacity-95 transition-all flex items-center gap-1.5"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ===================== VIEW 4: RESULTS & EXPLANATIONS ===================== */}
      {quizState === "results" && (
        <div className="space-y-6">
          {/* Score Header Card */}
          <div className="p-8 rounded-3xl bg-card border shadow-sm text-center space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="w-16 h-16 rounded-3xl gradient-brand text-white flex items-center justify-center mx-auto shadow-lg shadow-indigo-500/25">
              <Award className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-2xl font-black text-foreground">
                Quiz Completed!
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                {topic} • Difficulty: {difficulty}
              </p>
              <div className="flex items-center justify-center gap-2 mt-2.5">
                {quizSourceInfo.isFallback ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>
                      {quizSourceInfo.quotaExhausted
                        ? "Curriculum Bank (Gemini Quota Exceeded)"
                        : "Curriculum Bank (Offline)"}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Generated with Google Gemini ({model})</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center gap-6 pt-2">
              <div>
                <span className="text-3xl font-black text-indigo-600">
                  {currentScore} / {questions.length}
                </span>
                <span className="text-[11px] text-muted-foreground block font-medium">
                  Score
                </span>
              </div>
              <div className="h-10 w-px bg-border" />
              <div>
                <span className="text-3xl font-black text-emerald-600">
                  {accuracy}%
                </span>
                <span className="text-[11px] text-muted-foreground block font-medium">
                  Accuracy
                </span>
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => setQuizState("setup")}
                className="px-5 py-2.5 rounded-xl gradient-brand text-white font-semibold text-xs shadow hover:opacity-95 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Try Another Quiz
              </button>
            </div>
          </div>

          {/* Detailed Question Review with Explanations */}
          <div className="space-y-4">
            <h4 className="font-bold text-base text-foreground">
              Detailed Question Review & Explanations
            </h4>

            {questions.map((q, qIdx) => {
              const studentAnswer = selectedAnswers[qIdx];
              const isCorrect = studentAnswer === q.correct_index;

              return (
                <div
                  key={qIdx}
                  className="p-5 rounded-2xl bg-card border shadow-sm space-y-3"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-sm font-bold text-foreground">
                      {qIdx + 1}. {q.question}
                    </span>
                    {isCorrect ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-white flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3 h-3" /> Correct
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white flex items-center gap-1 shrink-0">
                        <XCircle className="w-3 h-3" /> Incorrect
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                    {q.options.map((opt, optIdx) => {
                      const isOptionCorrect = optIdx === q.correct_index;
                      const isOptionStudentChoice = optIdx === studentAnswer;

                      return (
                        <div
                          key={optIdx}
                          className={cn(
                            "p-2.5 rounded-xl border",
                            isOptionCorrect && "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 font-semibold",
                            isOptionStudentChoice && !isOptionCorrect && "border-rose-500 bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200",
                            !isOptionCorrect && !isOptionStudentChoice && "bg-secondary/40 text-muted-foreground"
                          )}
                          style={{ borderColor: isOptionCorrect || isOptionStudentChoice ? undefined : "var(--border)" }}
                        >
                          <span>{opt}</span>
                          {isOptionCorrect && <span className="block text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">✓ Correct Answer</span>}
                          {isOptionStudentChoice && !isOptionCorrect && <span className="block text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-0.5">✗ Your Choice</span>}
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-3 rounded-xl bg-secondary/50 text-xs text-muted-foreground space-y-1">
                    <span className="font-semibold text-foreground block">
                      💡 Explanation:
                    </span>
                    <p className="leading-relaxed">{q.explanation}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
