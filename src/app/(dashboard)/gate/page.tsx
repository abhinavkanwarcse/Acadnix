"use client";

import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import {
  Target,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  RotateCcw,
  Edit2,
  FileText,
  X,
  BookOpen,
  AlertCircle,
  Sparkles,
  Timer,
  Play,
  Trophy,
  XCircle,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import { GateTopic, GateTopicStatus, QuizQuestion, QuizAttempt } from "@/lib/supabase/types";
import { cn, formatDuration, formatDate } from "@/lib/utils";

const GATE_FALLBACK_QUESTIONS: QuizQuestion[] = [
  {
    id: "gate-mq-1",
    question: "Which of the following languages is NOT context-free?",
    options: [
      "{ a^n b^n | n >= 0 }",
      "{ a^n b^m c^m d^n | n,m >= 0 }",
      "{ a^n b^n c^n | n >= 0 }",
      "{ w w^R | w in {a,b}* }",
    ],
    correct_index: 2,
    explanation: "{ a^n b^n c^n | n >= 0 } requires comparing three independent counts simultaneously, which fails the Pumping Lemma for CFLs and requires a Context-Sensitive Language.",
  },
  {
    id: "gate-mq-2",
    question: "In a 4-stage instruction pipeline with stage delays 15ns, 20ns, 25ns, and 18ns (register overhead 2ns), what is the minimum clock cycle period?",
    options: ["20ns", "25ns", "27ns", "78ns"],
    correct_index: 2,
    explanation: "Clock cycle period = max(stage delays) + register overhead = 25ns + 2ns = 27ns.",
  },
  {
    id: "gate-mq-3",
    question: "What is the worst-case time complexity to build a binary heap from an unsorted array of N elements using Floyd's algorithm?",
    options: ["O(N log N)", "O(N)", "O(log N)", "O(N^2)"],
    correct_index: 1,
    explanation: "Bottom-up heapify processes nodes from floor(N/2) down to 1, summing to O(N) total swaps.",
  },
  {
    id: "gate-mq-4",
    question: "A system uses 32-bit virtual addresses and 4 KB page size. What is the number of pages in the virtual address space?",
    options: ["2^12", "2^18", "2^20", "2^22"],
    correct_index: 2,
    explanation: "Page size = 4 KB = 2^12 bytes. Number of pages = 2^32 / 2^12 = 2^20 pages.",
  },
  {
    id: "gate-mq-5",
    question: "Which schedule is guaranteed to be free from cascading aborts and also conflict-serializable?",
    options: [
      "Basic Two-Phase Locking (2PL)",
      "Strict Two-Phase Locking (Strict 2PL)",
      "View-Serializable Schedule",
      "Read-Uncommitted Schedule",
    ],
    correct_index: 1,
    explanation: "Strict 2PL holds all exclusive (X) locks until commit/abort, guaranteeing strictness (no cascading aborts) and conflict serializability.",
  },
];

export default function GateTrackerPage() {
  const [topics, setTopics] = useState<GateTopic[]>(() => DataStore.getGateTopics());
  const [activeTab, setActiveTab] = useState<"syllabus" | "mock">("syllabus");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [onlyRevisionDue, setOnlyRevisionDue] = useState<boolean>(false);

  // GATE Mock Test State
  const [mockSubject, setMockSubject] = useState<string>("Full GATE CSE Syllabus");
  const [mockCount, setMockCount] = useState<number>(5);
  const [mockStage, setMockStage] = useState<"setup" | "loading" | "active" | "results">("setup");
  const [mockQuestions, setMockQuestions] = useState<QuizQuestion[]>([]);
  const [mockIndex, setMockIndex] = useState(0);
  const [mockAnswers, setMockAnswers] = useState<Record<number, number>>({});
  const [mockSecondsLeft, setMockSecondsLeft] = useState(600);
  const [mockDurationTotal, setMockDurationTotal] = useState(600);
  const [mockHistory, setMockHistory] = useState<QuizAttempt[]>(() =>
    DataStore.getQuizAttempts().filter((a) => a.quiz_title?.startsWith("GATE Mock:"))
  );

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<GateTopic | null>(null);
  const [notesModalTopic, setNotesModalTopic] = useState<GateTopic | null>(null);
  const [notesText, setNotesText] = useState("");

  const [form, setForm] = useState({
    subject: "Computer Science",
    section: "Algorithms",
    topic_name: "",
    status: "not_started" as GateTopicStatus,
    notes: "",
    revision_date: "",
  });

  const loadData = () => {
    setTopics(DataStore.getGateTopics());
  };

  const handleFinishMockTest = useCallback(() => {
    let correct = 0;
    mockQuestions.forEach((q, idx) => {
      if (mockAnswers[idx] === q.correct_index) correct += 1;
    });

    const elapsed = Math.max(1, mockDurationTotal - mockSecondsLeft);
    DataStore.saveQuizAttempt({
      quiz_id: `gate-mock-${Date.now()}`,
      quiz_title: `GATE Mock: ${mockSubject}`,
      score: correct,
      total_questions: mockQuestions.length,
      time_taken_seconds: elapsed,
      answers: {},
    });

    setMockHistory(
      DataStore.getQuizAttempts().filter((a) => a.quiz_title?.startsWith("GATE Mock:"))
    );
    setMockStage("results");
  }, [mockQuestions, mockAnswers, mockDurationTotal, mockSecondsLeft, mockSubject]);

  const finishMockRef = useRef(handleFinishMockTest);
  useEffect(() => {
    finishMockRef.current = handleFinishMockTest;
  }, [handleFinishMockTest]);

  useEffect(() => {
    if (mockStage !== "active") return;
    const timer = setInterval(() => {
      setMockSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finishMockRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [mockStage]);

  const handleStartMockTest = async () => {
    setMockStage("loading");
    const totalSecs = mockCount * 120; // 2 minutes per GATE question
    setMockDurationTotal(totalSecs);
    setMockSecondsLeft(totalSecs);

    try {
      const res = await fetch("/api/ai/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: mockSubject === "Full GATE CSE Syllabus"
            ? "GATE CSE Core: Algorithms, Operating Systems, DBMS, Computer Networks, TOC & COA"
            : `GATE CSE: ${mockSubject}`,
          subject: "GATE Computer Science",
          difficulty: "hard",
          count: mockCount,
          model: "auto",
        }),
      });
      const data = await res.json();
      if (data.questions && data.questions.length > 0) {
        setMockQuestions(data.questions.slice(0, mockCount));
      } else {
        setMockQuestions(GATE_FALLBACK_QUESTIONS.slice(0, mockCount));
      }
    } catch {
      setMockQuestions(GATE_FALLBACK_QUESTIONS.slice(0, mockCount));
    }

    setMockIndex(0);
    setMockAnswers({});
    setMockStage("active");
  };

  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  // Calculations
  const completedCount = topics.filter((t) => t.status === "completed").length;
  const inProgressCount = topics.filter((t) => t.status === "in_progress").length;
  const revisionNeededCount = topics.filter((t) => t.status === "revision_needed").length;
  const progressPercent = topics.length > 0 ? Math.round((completedCount / topics.length) * 100) : 0;

  const dueForRevision = useMemo(() => {
    return topics.filter(
      (t) => (t.revision_date && t.revision_date <= todayStr) || t.status === "revision_needed"
    );
  }, [topics, todayStr]);

  // Distinct subjects
  const subjects = useMemo(() => Array.from(new Set(topics.map((t) => t.subject))), [topics]);

  // Subject-wise stats matrix
  const subjectStats = useMemo(() => {
    const map: Record<string, { total: number; completed: number; inProgress: number; revision: number }> = {};
    topics.forEach((t) => {
      if (!map[t.subject]) {
        map[t.subject] = { total: 0, completed: 0, inProgress: 0, revision: 0 };
      }
      map[t.subject].total += 1;
      if (t.status === "completed") map[t.subject].completed += 1;
      if (t.status === "in_progress") map[t.subject].inProgress += 1;
      if (t.status === "revision_needed") map[t.subject].revision += 1;
    });
    return Object.entries(map).map(([subject, stats]) => ({
      subject,
      ...stats,
      percentage: stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0,
    }));
  }, [topics]);

  // Filtered
  const filteredTopics = topics.filter((t) => {
    const matchesSearch =
      t.topic_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.section.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.subject.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || t.status === statusFilter;
    const matchesSubject = subjectFilter === "all" || t.subject === subjectFilter;
    const matchesDue = !onlyRevisionDue || ((t.revision_date && t.revision_date <= todayStr) || t.status === "revision_needed");
    return matchesSearch && matchesStatus && matchesSubject && matchesDue;
  });

  const handleOpenAddModal = () => {
    setEditingTopic(null);
    setForm({
      subject: "Computer Science",
      section: "Algorithms",
      topic_name: "",
      status: "not_started",
      notes: "",
      revision_date: "",
    });
    setModalOpen(true);
  };

  const handleOpenEditModal = (t: GateTopic) => {
    setEditingTopic(t);
    setForm({
      subject: t.subject,
      section: t.section,
      topic_name: t.topic_name,
      status: t.status,
      notes: t.notes || "",
      revision_date: t.revision_date || "",
    });
    setModalOpen(true);
  };

  const handleSaveTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.topic_name) return;

    if (editingTopic) {
      DataStore.saveGateTopic({
        ...form,
        id: editingTopic.id,
      });
    } else {
      DataStore.saveGateTopic(form);
    }

    setModalOpen(false);
    loadData();
  };

  const handleCycleStatus = (t: GateTopic) => {
    const cycleMap: Record<GateTopicStatus, GateTopicStatus> = {
      not_started: "in_progress",
      in_progress: "completed",
      completed: "revision_needed",
      revision_needed: "not_started",
    };
    DataStore.saveGateTopic({
      ...t,
      status: cycleMap[t.status],
    });
    loadData();
  };

  const statusConfig: Record<GateTopicStatus, { label: string; color: string; icon: React.ElementType }> = {
    not_started: { label: "Not Started", color: "bg-secondary text-muted-foreground", icon: Clock },
    in_progress: { label: "In Progress", color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20", icon: Clock },
    completed: { label: "Completed", color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20", icon: CheckCircle2 },
    revision_needed: { label: "Revision Needed", color: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20", icon: RotateCcw },
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Target className="w-6 h-6 text-emerald-600" /> GATE Exam Preparation Tracker
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Syllabus tracker for Graduate Aptitude Test in Engineering. Plan revision schedules and track mastery.
          </p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="px-4 py-2.5 rounded-xl gradient-brand text-white font-semibold text-sm shadow-md hover:opacity-95 transition-all flex items-center gap-2 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add GATE Topic
        </button>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: "var(--border)" }}>
        <button
          onClick={() => setActiveTab("syllabus")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
            activeTab === "syllabus"
              ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
              : "bg-secondary text-muted-foreground hover:text-foreground"
          )}
        >
          <BookOpen className="w-4 h-4" />
          <span>Syllabus &amp; Revision Tracker ({topics.length})</span>
        </button>
        <button
          onClick={() => setActiveTab("mock")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
            activeTab === "mock"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20"
              : "bg-secondary text-muted-foreground hover:text-foreground"
          )}
        >
          <Timer className="w-4 h-4" />
          <span>GATE Mock Test (Timed Exam)</span>
        </button>
      </div>

      {activeTab === "syllabus" ? (
        <>

      {/* Progress Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-3xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
        <div>
          <span className="text-xs text-muted-foreground block">Overall Syllabus Prepared</span>
          <span className="text-2xl font-black text-foreground mt-0.5 block">{progressPercent}%</span>
          <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden mt-2">
            <div className="bg-emerald-600 h-full rounded-full transition-all" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
        <div>
          <span className="text-xs text-muted-foreground block">Completed Topics</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5 block">{completedCount}</span>
          <span className="text-[11px] text-muted-foreground mt-2 block">Of {topics.length} total topics</span>
        </div>
        <div>
          <span className="text-xs text-muted-foreground block">Currently In Progress</span>
          <span className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-0.5 block">{inProgressCount}</span>
          <span className="text-[11px] text-muted-foreground mt-2 block">Active study chapters</span>
        </div>
        <div>
          <span className="text-xs text-muted-foreground block">Marked for Revision</span>
          <span className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-0.5 block">{revisionNeededCount}</span>
          <span className="text-[11px] text-muted-foreground mt-2 block">Review before mocks</span>
        </div>
      </div>

      {/* Revision Due Alert */}
      {dueForRevision.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                {dueForRevision.length} Topic{dueForRevision.length > 1 ? "s" : ""} Due for GATE Revision
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  Priority
                </span>
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                Active recall schedule indicates these chapters need revision to solidify recall before mock tests.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setOnlyRevisionDue(!onlyRevisionDue);
              if (!onlyRevisionDue) setStatusFilter("all");
            }}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5",
              onlyRevisionDue
                ? "bg-amber-600 text-white shadow-md hover:bg-amber-700"
                : "bg-background border border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10"
            )}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {onlyRevisionDue ? "Show All Topics" : "Filter Due Topics"}
          </button>
        </div>
      )}

      {/* Subject-Wise Mastery Matrix */}
      <div className="p-5 rounded-3xl bg-card border shadow-sm space-y-3" style={{ borderColor: "var(--border)" }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-500" />
            <h3 className="text-sm font-bold text-foreground">Subject Mastery Matrix</h3>
            <span className="text-[11px] text-muted-foreground">({subjects.length} disciplines)</span>
          </div>
          {subjectFilter !== "all" && (
            <button
              onClick={() => setSubjectFilter("all")}
              className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
            >
              Clear filter ({subjectFilter})
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {subjectStats.map((stat) => {
            const isSelected = subjectFilter === stat.subject;
            return (
              <button
                key={stat.subject}
                onClick={() => setSubjectFilter(isSelected ? "all" : stat.subject)}
                className={cn(
                  "p-3 rounded-2xl border text-left transition-all hover:scale-[1.02] cursor-pointer flex flex-col justify-between",
                  isSelected
                    ? "bg-indigo-500/10 border-indigo-500 ring-2 ring-indigo-500/20"
                    : "bg-background/60 hover:bg-background border-border/70"
                )}
              >
                <div>
                  <span className="text-xs font-bold text-foreground line-clamp-1 block" title={stat.subject}>
                    {stat.subject}
                  </span>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-1">
                    <span>{stat.completed}/{stat.total} done</span>
                    <span className="font-semibold text-foreground">{stat.percentage}%</span>
                  </div>
                </div>
                <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden mt-2">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      stat.percentage === 100
                        ? "bg-emerald-500"
                        : stat.percentage > 40
                        ? "bg-indigo-500"
                        : "bg-amber-500"
                    )}
                    style={{ width: `${stat.percentage}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-4 rounded-2xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topic, section, or subject..."
            className="w-full px-3.5 py-2 pl-9 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            style={{ borderColor: "var(--border)" }}
          />
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            style={{ borderColor: "var(--border)" }}
          >
            <option value="all">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            style={{ borderColor: "var(--border)" }}
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="in_progress">In Progress</option>
            <option value="revision_needed">Revision Needed</option>
            <option value="not_started">Not Started</option>
          </select>
        </div>
      </div>

      {/* Topics List */}
      <div className="space-y-3">
        {filteredTopics.length === 0 ? (
          <div className="text-center py-12 p-6 rounded-3xl bg-card border border-dashed text-muted-foreground" style={{ borderColor: "var(--border)" }}>
            <Target className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
            <h4 className="font-bold text-sm text-foreground">No GATE topics match your filter</h4>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Try clearing your search query, choosing a different subject filter, or adding a new topic for your syllabus.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
                setSubjectFilter("all");
                setOnlyRevisionDue(false);
              }}
              className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold bg-secondary text-foreground hover:bg-secondary/80 transition-all cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          filteredTopics.map((topic) => {
          const cfg = statusConfig[topic.status];
          const Icon = cfg.icon;

          return (
            <div
              key={topic.id}
              className="p-4 rounded-2xl bg-card border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:shadow-md transition-all"
              style={{ borderColor: "var(--border)" }}
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <button
                  onClick={() => handleCycleStatus(topic)}
                  className="mt-0.5 shrink-0"
                  title="Click to advance status"
                >
                  <Icon className={cn("w-5 h-5 hover:scale-110 transition-transform", cfg.color)} />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-foreground">
                      {topic.topic_name}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary text-foreground">
                      {topic.subject} • {topic.section}
                    </span>
                    <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full", cfg.color)}>
                      {cfg.label}
                    </span>
                  </div>

                  {topic.notes && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-1 italic">
                      Key Note: {topic.notes}
                    </p>
                  )}

                  {topic.revision_date && (
                    <span className="text-[11px] text-muted-foreground mt-1 block">
                      Next Revision: {topic.revision_date}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                <button
                  onClick={() => {
                    setNotesModalTopic(topic);
                    setNotesText(topic.notes || "");
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-secondary hover:bg-secondary/80 text-foreground flex items-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5" /> Notes
                </button>
                <button
                  onClick={() => handleOpenEditModal(topic)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
                  title="Edit"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        }))}
      </div>
        </>
      ) : (
        /* ===================== GATE TIMED MOCK TEST MODE ===================== */
        <div className="space-y-6">
          {mockStage === "setup" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 p-6 rounded-3xl bg-card border shadow-sm space-y-5" style={{ borderColor: "var(--border)" }}>
                <div>
                  <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                    <Timer className="w-5 h-5 text-indigo-600" /> Configure Timed GATE CSE Mock
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Simulate real GATE exam pressure: 2 minutes per question, official +2 / -0.66 marking breakdown, and instant solution review.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1.5">
                      Exam Scope / Subject
                    </label>
                    <select
                      value={mockSubject}
                      onChange={(e) => setMockSubject(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <option value="Full GATE CSE Syllabus">Full GATE CSE Syllabus</option>
                      {subjects.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1.5">
                      Questions &amp; Time Limit
                    </label>
                    <select
                      value={mockCount}
                      onChange={(e) => setMockCount(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <option value={5}>5 Questions (10 Minutes)</option>
                      <option value={10}>10 Questions (20 Minutes)</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={handleStartMockTest}
                  className="px-6 py-3 rounded-2xl gradient-brand text-white font-bold text-xs shadow-lg hover:opacity-95 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4" /> Start Timed GATE Mock Test
                </button>
              </div>

              <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
                <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500" /> Mock Test History
                </h4>
                {mockHistory.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-6 text-center">
                    No GATE mock tests completed yet. Start your first timed mock!
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-64 overflow-y-auto">
                    {mockHistory.slice(0, 6).map((att) => (
                      <div
                        key={att.id}
                        className="p-3 rounded-2xl border bg-background text-xs space-y-1"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <div className="font-bold text-foreground line-clamp-1">{att.quiz_title}</div>
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {att.score}/{att.total_questions} correct ({Math.round((att.score / att.total_questions) * 100)}%)
                          </span>
                          <span>{formatDate(att.completed_at)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {mockStage === "loading" && (
            <div className="p-12 rounded-3xl bg-card border text-center space-y-3" style={{ borderColor: "var(--border)" }}>
              <Sparkles className="w-10 h-10 text-indigo-600 animate-spin mx-auto" />
              <h3 className="font-bold text-base text-foreground">Generating GATE-Level Assessment...</h3>
              <p className="text-xs text-muted-foreground">Preparing {mockCount} analytical questions for {mockSubject}.</p>
            </div>
          )}

          {mockStage === "active" && mockQuestions[mockIndex] && (
            <div className="p-6 sm:p-8 rounded-3xl bg-card border shadow-sm space-y-6" style={{ borderColor: "var(--border)" }}>
              <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: "var(--border)" }}>
                <div>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    Question {mockIndex + 1} of {mockQuestions.length}
                  </span>
                  <div className="text-[11px] text-muted-foreground">{mockSubject} • +2 / -0.66 Marks</div>
                </div>
                <div className={cn(
                  "px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold flex items-center gap-1.5 border",
                  mockSecondsLeft < 60
                    ? "bg-rose-500/10 border-rose-500/30 text-rose-600 animate-pulse"
                    : "bg-secondary text-foreground"
                )}>
                  <Clock className="w-3.5 h-3.5" />
                  <span>{formatDuration(mockSecondsLeft)}</span>
                </div>
              </div>

              <h3 className="text-base sm:text-lg font-bold text-foreground leading-relaxed">
                {mockQuestions[mockIndex].question}
              </h3>

              <div className="space-y-2.5">
                {mockQuestions[mockIndex].options.map((opt, optIdx) => {
                  const isSelected = mockAnswers[mockIndex] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      onClick={() => setMockAnswers({ ...mockAnswers, [mockIndex]: optIdx })}
                      className={cn(
                        "w-full text-left p-4 rounded-2xl border text-xs sm:text-sm font-medium transition-all cursor-pointer",
                        isSelected
                          ? "bg-indigo-600/10 border-indigo-600 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-600/20"
                          : "bg-background hover:bg-secondary/50 text-foreground"
                      )}
                      style={{ borderColor: isSelected ? undefined : "var(--border)" }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-4 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  onClick={() => setMockIndex((prev) => Math.max(0, prev - 1))}
                  disabled={mockIndex === 0}
                  className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                {mockIndex === mockQuestions.length - 1 ? (
                  <button
                    onClick={handleFinishMockTest}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow cursor-pointer"
                  >
                    Submit GATE Mock
                  </button>
                ) : (
                  <button
                    onClick={() => setMockIndex((prev) => Math.min(mockQuestions.length - 1, prev + 1))}
                    className="px-5 py-2.5 rounded-xl gradient-brand text-white font-bold text-xs shadow cursor-pointer"
                  >
                    Next Question
                  </button>
                )}
              </div>
            </div>
          )}

          {mockStage === "results" && (() => {
            let correct = 0;
            let wrong = 0;
            mockQuestions.forEach((q, idx) => {
              if (mockAnswers[idx] === undefined) return;
              if (mockAnswers[idx] === q.correct_index) correct += 1;
              else wrong += 1;
            });
            const gateMarks = Math.max(0, Number((correct * 2 - wrong * 0.66).toFixed(2)));
            const maxMarks = mockQuestions.length * 2;

            return (
              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-card border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderColor: "var(--border)" }}>
                  <div>
                    <span className="text-xs font-bold uppercase text-indigo-600 dark:text-indigo-400">
                      GATE Mock Test Result
                    </span>
                    <h3 className="text-2xl font-black text-foreground mt-1">
                      {gateMarks} / {maxMarks} Marks
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      {correct} Correct (+{correct * 2}) • {wrong} Incorrect (-{(wrong * 0.66).toFixed(2)}) • {mockQuestions.length - correct - wrong} Unattempted
                    </p>
                  </div>
                  <button
                    onClick={() => setMockStage("setup")}
                    className="px-5 py-2.5 rounded-xl gradient-brand text-white font-bold text-xs shadow cursor-pointer self-start sm:self-auto"
                  >
                    Take Another Mock
                  </button>
                </div>

                <div className="space-y-3">
                  {mockQuestions.map((q, idx) => {
                    const userChoice = mockAnswers[idx];
                    const isCorrect = userChoice === q.correct_index;
                    return (
                      <div key={q.id || idx} className="p-5 rounded-2xl bg-card border space-y-2" style={{ borderColor: "var(--border)" }}>
                        <div className="flex items-start gap-2">
                          {isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                          )}
                          <h4 className="text-sm font-bold text-foreground">
                            Q{idx + 1}. {q.question}
                          </h4>
                        </div>
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                          Correct Answer: {q.options[q.correct_index]}
                        </p>
                        {q.explanation && (
                          <p className="text-xs text-muted-foreground bg-secondary/40 p-3 rounded-xl">
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ADD/EDIT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--border)" }}>
              <h3 className="font-bold text-base text-foreground">
                {editingTopic ? "Edit GATE Topic" : "Add GATE Topic"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTopic} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="e.g., Algorithms"
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Section
                  </label>
                  <input
                    type="text"
                    required
                    value={form.section}
                    onChange={(e) => setForm({ ...form, section: e.target.value })}
                    placeholder="e.g., Graph Algorithms"
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Topic Name
                </label>
                <input
                  type="text"
                  required
                  value={form.topic_name}
                  onChange={(e) => setForm({ ...form, topic_name: e.target.value })}
                  placeholder="e.g., Bellman-Ford Negative Cycle Detection"
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Current Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as GateTopicStatus })}
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <option value="not_started">Not Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="revision_needed">Revision Needed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Revision Date
                  </label>
                  <input
                    type="date"
                    value={form.revision_date}
                    onChange={(e) => setForm({ ...form, revision_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Key theorems, formulas, or standard problem variants..."
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl gradient-brand text-white text-xs font-semibold shadow hover:opacity-95"
                >
                  Save Topic
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NOTES MODAL */}
      {notesModalTopic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--border)" }}>
              <div>
                <h3 className="font-bold text-base text-foreground">
                  GATE Topic Notes
                </h3>
                <p className="text-xs text-muted-foreground">{notesModalTopic.topic_name}</p>
              </div>
              <button
                onClick={() => setNotesModalTopic(null)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <textarea
              rows={6}
              value={notesText}
              onChange={(e) => setNotesText(e.target.value)}
              placeholder="Record formula derivations, corner cases, and exam insights..."
              className="w-full p-3.5 rounded-xl border bg-background text-foreground text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            />

            <div className="flex justify-end gap-2 pt-2 border-t" style={{ borderColor: "var(--border)" }}>
              <button
                type="button"
                onClick={() => setNotesModalTopic(null)}
                className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  DataStore.saveGateTopic({ ...notesModalTopic, notes: notesText });
                  setNotesModalTopic(null);
                  loadData();
                }}
                className="px-4 py-2 rounded-xl gradient-brand text-white text-xs font-semibold shadow hover:opacity-95"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
