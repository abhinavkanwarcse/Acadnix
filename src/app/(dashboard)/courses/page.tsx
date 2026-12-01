"use client";

import React, { useState, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Plus,
  BookOpen,
  CheckCircle2,
  Clock,
  RotateCcw,
  Edit2,
  Trash2,
  Search,
  FileText,
  Save,
  X,
  Bot,
  BrainCircuit,
  Calculator,
  AlertTriangle,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import { Course, SyllabusTopic, TopicStatus } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>(() => DataStore.getCourses());
  const [topics, setTopics] = useState<SyllabusTopic[]>(() => DataStore.getTopics());
  const [activeView, setActiveView] = useState<"syllabus" | "sgpa">("syllabus");
  const [courseMetrics, setCourseMetrics] = useState<
    Record<string, { credits: number; gradePoints: number; attended: number; totalClasses: number }>
  >(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = localStorage.getItem("acadnix_course_academics");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(() => {
    const loaded = DataStore.getCourses();
    return loaded.length > 0 ? loaded[0].id : null;
  });

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [semesterFilter, setSemesterFilter] = useState<number | "all">("all");

  const availableSemesters = useMemo(
    () => Array.from(new Set(courses.map((c) => c.semester))).sort((a, b) => a - b),
    [courses]
  );

  const displayedCourses = useMemo(
    () => (semesterFilter === "all" ? courses : courses.filter((c) => c.semester === semesterFilter)),
    [courses, semesterFilter]
  );

  // Modals & Dialogs
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editingTopic, setEditingTopic] = useState<SyllabusTopic | null>(null);
  const [notesModalTopic, setNotesModalTopic] = useState<SyllabusTopic | null>(null);
  const [topicNotesText, setTopicNotesText] = useState("");

  // Course Form
  const [courseForm, setCourseForm] = useState({
    name: "",
    code: "",
    semester: 5,
    description: "",
    color_tag: "#4f46e5",
  });

  // Topic Form
  const [topicForm, setTopicForm] = useState({
    unit_number: 1,
    unit_title: "Unit 1: Fundamentals",
    topic_name: "",
    status: "not_started" as TopicStatus,
    notes: "",
    revision_status: false,
  });

  const loadData = useCallback(() => {
    const loadedCourses = DataStore.getCourses();
    const loadedTopics = DataStore.getTopics();
    setCourses(loadedCourses);
    setTopics(loadedTopics);
    setSelectedCourseId((prev) => (prev ? prev : loadedCourses[0]?.id || null));
  }, []);

  const selectedCourse =
    displayedCourses.find((c) => c.id === selectedCourseId) || displayedCourses[0] || courses[0];

  // Calculate course completion
  const courseTopics = topics.filter((t) => t.course_id === selectedCourse?.id);
  const completedTopicsCount = courseTopics.filter((t) => t.status === "completed").length;
  const inProgressTopicsCount = courseTopics.filter((t) => t.status === "in_progress").length;
  const courseProgress = courseTopics.length > 0 ? Math.round((completedTopicsCount / courseTopics.length) * 100) : 0;

  // Filtered topics for current course
  const filteredTopics = courseTopics.filter((t) => {
    const matchesSearch = t.topic_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.unit_title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "needs_revision" ? t.revision_status : t.status === statusFilter);
    return matchesSearch && matchesStatus;
  });

  // Group by units
  const unitsMap = filteredTopics.reduce((acc, topic) => {
    const key = `Unit ${topic.unit_number}: ${topic.unit_title}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(topic);
    return acc;
  }, {} as Record<string, SyllabusTopic[]>);

  // Course CRUD Handlers
  const openNewCourseModal = () => {
    setEditingCourse(null);
    setCourseForm({
      name: "",
      code: "",
      semester: 5,
      description: "",
      color_tag: "#4f46e5",
    });
    setCourseModalOpen(true);
  };

  const openEditCourseModal = (course: Course) => {
    setEditingCourse(course);
    setCourseForm({
      name: course.name,
      code: course.code,
      semester: course.semester,
      description: course.description || "",
      color_tag: course.color_tag,
    });
    setCourseModalOpen(true);
  };

  const handleSaveCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseForm.name || !courseForm.code) return;

    if (editingCourse) {
      DataStore.saveCourse({ ...courseForm, id: editingCourse.id });
    } else {
      const created = DataStore.saveCourse(courseForm);
      setSelectedCourseId(created.id);
    }
    setCourseModalOpen(false);
    loadData();
  };

  const handleDeleteCourse = (id: string) => {
    if (confirm("Are you sure you want to delete this course and all its syllabus topics?")) {
      DataStore.deleteCourse(id);
      loadData();
      if (selectedCourseId === id) {
        const remaining = courses.filter((c) => c.id !== id);
        setSelectedCourseId(remaining.length > 0 ? remaining[0].id : null);
      }
    }
  };

  // Topic CRUD Handlers
  const openNewTopicModal = () => {
    if (!selectedCourse) return;
    setEditingTopic(null);
    setTopicForm({
      unit_number: 1,
      unit_title: "Unit 1: Core Concepts",
      topic_name: "",
      status: "not_started",
      notes: "",
      revision_status: false,
    });
    setTopicModalOpen(true);
  };

  const openEditTopicModal = (topic: SyllabusTopic) => {
    setEditingTopic(topic);
    setTopicForm({
      unit_number: topic.unit_number,
      unit_title: topic.unit_title,
      topic_name: topic.topic_name,
      status: topic.status,
      notes: topic.notes || "",
      revision_status: topic.revision_status,
    });
    setTopicModalOpen(true);
  };

  const handleSaveTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !topicForm.topic_name) return;

    if (editingTopic) {
      DataStore.saveTopic({
        ...topicForm,
        id: editingTopic.id,
        course_id: selectedCourse.id,
      });
    } else {
      DataStore.saveTopic({
        ...topicForm,
        course_id: selectedCourse.id,
      });
    }
    setTopicModalOpen(false);
    loadData();
  };

  const handleCycleStatus = (topic: SyllabusTopic) => {
    const nextStatusMap: Record<TopicStatus, TopicStatus> = {
      not_started: "in_progress",
      in_progress: "completed",
      completed: "not_started",
    };
    const nextStatus = nextStatusMap[topic.status];
    DataStore.saveTopic({
      ...topic,
      status: nextStatus,
    });
    loadData();
  };

  const handleToggleRevision = (topic: SyllabusTopic) => {
    DataStore.saveTopic({
      ...topic,
      revision_status: !topic.revision_status,
    });
    loadData();
  };

  const handleDeleteTopic = (id: string) => {
    DataStore.deleteTopic(id);
    loadData();
  };

  const handleOpenNotes = (topic: SyllabusTopic) => {
    setNotesModalTopic(topic);
    setTopicNotesText(topic.notes || "");
  };

  const handleSaveNotes = () => {
    if (notesModalTopic) {
      DataStore.saveTopic({
        ...notesModalTopic,
        notes: topicNotesText,
      });
      setNotesModalTopic(null);
      loadData();
    }
  };

  const getMetric = (courseId: string) =>
    courseMetrics[courseId] || { credits: 4, gradePoints: 9, attended: 18, totalClasses: 22 };

  const updateMetric = (
    courseId: string,
    patch: Partial<{ credits: number; gradePoints: number; attended: number; totalClasses: number }>
  ) => {
    setCourseMetrics((prev) => {
      const current = prev[courseId] || { credits: 4, gradePoints: 9, attended: 18, totalClasses: 22 };
      const next = { ...prev, [courseId]: { ...current, ...patch } };
      if (typeof window !== "undefined") {
        localStorage.setItem("acadnix_course_academics", JSON.stringify(next));
      }
      return next;
    });
  };

  const sgpaStats = useMemo(() => {
    let totalCredits = 0;
    let weightedPoints = 0;
    let below75Count = 0;
    displayedCourses.forEach((c) => {
      const m = courseMetrics[c.id] || { credits: 4, gradePoints: 9, attended: 18, totalClasses: 22 };
      totalCredits += m.credits;
      weightedPoints += m.credits * m.gradePoints;
      const pct = m.totalClasses > 0 ? (m.attended / m.totalClasses) * 100 : 100;
      if (pct < 75) below75Count += 1;
    });
    const sgpa = totalCredits > 0 ? (weightedPoints / totalCredits).toFixed(2) : "0.00";
    return { totalCredits, sgpa, below75Count };
  }, [displayedCourses, courseMetrics]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Courses & Syllabus Tracker
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Organize academic subjects, track unit-wise progress, and revise key topics.
          </p>
        </div>
        <button
          onClick={openNewCourseModal}
          className="px-4 py-2.5 rounded-xl gradient-brand text-white font-semibold text-sm shadow-md hover:opacity-95 transition-all flex items-center gap-2 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add New Course
        </button>
      </div>

      {/* View Switcher */}
      <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: "var(--border)" }}>
        <button
          onClick={() => setActiveView("syllabus")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
            activeView === "syllabus"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20"
              : "bg-secondary text-muted-foreground hover:text-foreground"
          )}
        >
          <BookOpen className="w-4 h-4" />
          <span>Syllabus Tracker</span>
        </button>
        <button
          onClick={() => setActiveView("sgpa")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
            activeView === "sgpa"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20"
              : "bg-secondary text-muted-foreground hover:text-foreground"
          )}
        >
          <Calculator className="w-4 h-4" />
          <span>SGPA Predictor &amp; 75% Attendance</span>
        </button>
      </div>

      {/* Semester Filter Bar */}
      {availableSemesters.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-muted-foreground mr-1">Semester:</span>
          <button
            onClick={() => setSemesterFilter("all")}
            className={cn(
              "px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer",
              semesterFilter === "all"
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            )}
          >
            All ({courses.length})
          </button>
          {availableSemesters.map((sem) => (
            <button
              key={sem}
              onClick={() => setSemesterFilter(sem)}
              className={cn(
                "px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer",
                semesterFilter === sem
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              )}
            >
              Sem {sem} ({courses.filter((c) => c.semester === sem).length})
            </button>
          ))}
        </div>
      )}

      {activeView === "sgpa" ? (
        /* ===================== SGPA & ATTENDANCE TRACKER ===================== */
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-3xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
            <div>
              <span className="text-xs text-muted-foreground block">Predicted SGPA</span>
              <span className="text-3xl font-black text-indigo-600 dark:text-indigo-400 mt-0.5 block">
                {sgpaStats.sgpa} <span className="text-sm font-semibold text-muted-foreground">/ 10.0</span>
              </span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Total Semester Credits</span>
              <span className="text-3xl font-black text-foreground mt-0.5 block">
                {sgpaStats.totalCredits}
              </span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Attendance Alerts (&lt;75%)</span>
              <span className={cn(
                "text-3xl font-black mt-0.5 block",
                sgpaStats.below75Count > 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"
              )}>
                {sgpaStats.below75Count} {sgpaStats.below75Count === 1 ? "Course" : "Courses"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayedCourses.map((c) => {
              const m = getMetric(c.id);
              const attPct = m.totalClasses > 0 ? Math.round((m.attended / m.totalClasses) * 100) : 100;
              const isLowAtt = attPct < 75;
              const neededFor75 = isLowAtt
                ? Math.max(0, Math.ceil(3 * m.totalClasses - 4 * m.attended))
                : 0;

              return (
                <div
                  key={c.id}
                  className={cn(
                    "p-5 rounded-2xl bg-card border shadow-sm space-y-4",
                    isLowAtt && "border-rose-500/40 ring-1 ring-rose-500/15"
                  )}
                  style={{ borderColor: isLowAtt ? undefined : "var(--border)" }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-secondary text-foreground">
                        {c.code} • Sem {c.semester}
                      </span>
                      <h4 className="font-bold text-sm text-foreground mt-1.5">{c.name}</h4>
                    </div>
                    <span className={cn(
                      "text-xs font-extrabold px-2.5 py-1 rounded-xl",
                      isLowAtt
                        ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                        : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    )}>
                      {attPct}% Att.
                    </span>
                  </div>

                  {/* Credits & Target Grade */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                        Credits
                      </label>
                      <select
                        value={m.credits}
                        onChange={(e) => updateMetric(c.id, { credits: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 rounded-xl border bg-background text-foreground text-xs font-semibold"
                        style={{ borderColor: "var(--border)" }}
                      >
                        {[1, 2, 3, 4, 5].map((cr) => (
                          <option key={cr} value={cr}>{cr} Credits</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                        Target / Expected Grade
                      </label>
                      <select
                        value={m.gradePoints}
                        onChange={(e) => updateMetric(c.id, { gradePoints: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 rounded-xl border bg-background text-foreground text-xs font-semibold"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <option value={10}>O / A+ (10)</option>
                        <option value={9}>A (9)</option>
                        <option value={8}>B+ (8)</option>
                        <option value={7}>B (7)</option>
                        <option value={6}>C (6)</option>
                        <option value={5}>P (5)</option>
                      </select>
                    </div>
                  </div>

                  {/* Attendance Controls */}
                  <div className="p-3 rounded-2xl bg-secondary/40 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-semibold text-foreground block">
                        Classes: {m.attended} / {m.totalClasses}
                      </span>
                      {isLowAtt ? (
                        <span className="text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1 mt-0.5">
                          <AlertTriangle className="w-3 h-3" /> Attend next {neededFor75} in a row for 75%
                        </span>
                      ) : (
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                          Safe (&ge; 75% requirement)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateMetric(c.id, { attended: m.attended + 1, totalClasses: m.totalClasses + 1 })}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-500 cursor-pointer"
                      >
                        + Present
                      </button>
                      <button
                        type="button"
                        onClick={() => updateMetric(c.id, { totalClasses: m.totalClasses + 1 })}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px] hover:bg-rose-500 cursor-pointer"
                      >
                        + Absent
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          {/* Courses Horizontal Tabs / Cards */}
      <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
        {displayedCourses.map((c) => {
          const isSelected = selectedCourse?.id === c.id;
          const cTopics = topics.filter((t) => t.course_id === c.id);
          const cCompleted = cTopics.filter((t) => t.status === "completed").length;
          const pct = cTopics.length > 0 ? Math.round((cCompleted / cTopics.length) * 100) : 0;

          return (
            <button
              key={c.id}
              onClick={() => setSelectedCourseId(c.id)}
              className={cn(
                "flex flex-col text-left p-3.5 rounded-2xl border min-w-[200px] sm:min-w-[230px] transition-all cursor-pointer relative overflow-hidden",
                isSelected
                  ? "bg-card border-indigo-500 shadow-md ring-2 ring-indigo-500/20"
                  : "bg-card/60 hover:bg-card hover:border-foreground/20"
              )}
              style={{ borderColor: isSelected ? undefined : "var(--border)" }}
            >
              <div
                className="w-2 h-full absolute left-0 top-0"
                style={{ backgroundColor: c.color_tag }}
              />
              <div className="flex items-center justify-between pl-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-secondary text-foreground uppercase">
                  {c.code}
                </span>
                <span className="text-xs font-semibold text-muted-foreground">
                  Sem {c.semester}
                </span>
              </div>
              <h4 className="font-bold text-sm text-foreground mt-2 pl-2 truncate">
                {c.name}
              </h4>
              <div className="flex items-center justify-between text-xs text-muted-foreground mt-3 pl-2">
                <span>{pct}% done</span>
                <span>{cCompleted}/{cTopics.length} topics</span>
              </div>
              {/* Mini progress bar */}
              <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden mt-1.5 ml-2">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: c.color_tag }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Selected Course Panel */}
      {selectedCourse ? (
        <div className="bg-card border rounded-3xl p-5 sm:p-7 shadow-sm space-y-6" style={{ borderColor: "var(--border)" }}>
          {/* Course Details & Summary Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-start gap-3.5">
              <div
                className="w-12 h-12 rounded-2xl text-white flex items-center justify-center font-bold text-lg shadow-md shrink-0"
                style={{ backgroundColor: selectedCourse.color_tag }}
              >
                {selectedCourse.code.slice(0, 2)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold text-foreground">
                    {selectedCourse.name}
                  </h3>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-secondary text-muted-foreground">
                    {selectedCourse.code}
                  </span>
                </div>
                {selectedCourse.description && (
                  <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
                    {selectedCourse.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
              <Link
                href={`/ai-assistant?subject=${encodeURIComponent(selectedCourse.name)}`}
                className="px-3 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground font-semibold text-xs transition-colors flex items-center gap-1.5"
                title="Ask AI Study Assistant about this course"
              >
                <Bot className="w-3.5 h-3.5 text-indigo-500" /> Ask AI
              </Link>
              <Link
                href={`/ai-quiz?subject=${encodeURIComponent(selectedCourse.name)}`}
                className="px-3 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground font-semibold text-xs transition-colors flex items-center gap-1.5"
                title="Generate an AI Practice Quiz for this course"
              >
                <BrainCircuit className="w-3.5 h-3.5 text-purple-500" /> Practice Quiz
              </Link>
              <button
                onClick={() => openEditCourseModal(selectedCourse)}
                className="p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                title="Edit Course Details"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDeleteCourse(selectedCourse.id)}
                className="p-2 rounded-xl hover:bg-destructive/10 text-destructive transition-colors"
                title="Delete Course"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={openNewTopicModal}
                className="px-3.5 py-2 rounded-xl gradient-brand text-white font-semibold text-xs shadow hover:opacity-95 transition-all flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Topic
              </button>
            </div>
          </div>

          {/* Progress Overview Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-secondary/50">
            <div>
              <div className="text-xs text-muted-foreground">Syllabus Completion</div>
              <div className="text-xl font-bold text-foreground mt-0.5">
                {courseProgress}%
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Completed Topics</div>
              <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {completedTopicsCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">In Progress</div>
              <div className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                {inProgressTopicsCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Total Units & Topics</div>
              <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                {courseTopics.length} topics
              </div>
            </div>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics or unit names..."
                className="w-full px-3.5 py-2 pl-9 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                style={{ borderColor: "var(--border)" }}
              />
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setStatusFilter("all")}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors",
                  statusFilter === "all" ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                All Topics ({courseTopics.length})
              </button>
              <button
                onClick={() => setStatusFilter("completed")}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors",
                  statusFilter === "completed" ? "bg-emerald-600 text-white" : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                Completed ({completedTopicsCount})
              </button>
              <button
                onClick={() => setStatusFilter("in_progress")}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors",
                  statusFilter === "in_progress" ? "bg-amber-600 text-white" : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                In Progress ({inProgressTopicsCount})
              </button>
              <button
                onClick={() => setStatusFilter("needs_revision")}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors",
                  statusFilter === "needs_revision" ? "bg-indigo-600 text-white" : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                Needs Revision ({courseTopics.filter((t) => t.revision_status).length})
              </button>
            </div>
          </div>

          {/* Unit-wise Topic Listings */}
          <div className="space-y-6">
            {Object.keys(unitsMap).length === 0 ? (
              <div className="text-center py-12 border rounded-2xl border-dashed" style={{ borderColor: "var(--border)" }}>
                <BookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-2 opacity-50" />
                <h4 className="text-sm font-semibold text-foreground">No Topics Found</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  {searchQuery ? "Try refining your search keyword" : "Add the first syllabus topic to this course"}
                </p>
                <button
                  onClick={openNewTopicModal}
                  className="mt-4 px-4 py-2 rounded-xl gradient-brand text-white font-semibold text-xs shadow"
                >
                  Add Topic
                </button>
              </div>
            ) : (
              Object.entries(unitsMap).map(([unitTitle, topicsList]) => (
                <div key={unitTitle} className="border rounded-2xl overflow-hidden" style={{ borderColor: "var(--border)" }}>
                  <div className="px-4 py-3 bg-secondary/50 font-bold text-xs text-foreground flex items-center justify-between border-b" style={{ borderColor: "var(--border)" }}>
                    <span>{unitTitle}</span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {topicsList.filter((t) => t.status === "completed").length}/{topicsList.length} done
                    </span>
                  </div>

                  <div className="divide-y" style={{ borderColor: "var(--border)" }}>
                    {topicsList.map((topic) => (
                      <div
                        key={topic.id}
                        className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-secondary/20 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          {/* 1-Click Interactive Status Cycle */}
                          <button
                            onClick={() => handleCycleStatus(topic)}
                            className="mt-0.5 shrink-0"
                            title={`Status: ${topic.status} (Click to advance)`}
                          >
                            {topic.status === "completed" ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500 hover:scale-110 transition-transform" />
                            ) : topic.status === "in_progress" ? (
                              <Clock className="w-5 h-5 text-amber-500 hover:scale-110 transition-transform" />
                            ) : (
                              <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/40 hover:border-indigo-500 transition-colors" />
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={cn(
                                  "text-sm font-semibold text-foreground",
                                  topic.status === "completed" && "line-through text-muted-foreground"
                                )}
                              >
                                {topic.topic_name}
                              </span>
                              {topic.revision_status && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                                  <RotateCcw className="w-2.5 h-2.5" /> Revision Marked
                                </span>
                              )}
                            </div>
                            {topic.notes && (
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-1 italic">
                                Note: {topic.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                          <button
                            onClick={() => handleOpenNotes(topic)}
                            className={cn(
                              "px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors",
                              topic.notes
                                ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20"
                                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                            )}
                            title="Notes"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Notes</span>
                          </button>

                          <button
                            onClick={() => handleToggleRevision(topic)}
                            className={cn(
                              "px-2.5 py-1 rounded-lg text-xs font-medium transition-colors",
                              topic.revision_status
                                ? "bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300"
                                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                            )}
                            title="Toggle Revision Status"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => openEditTopicModal(topic)}
                            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteTopic(topic.id)}
                            className="p-1 rounded-lg text-destructive hover:bg-destructive/10"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="text-center py-16 bg-card border rounded-3xl" style={{ borderColor: "var(--border)" }}>
          <GraduationCap className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-40" />
          <h3 className="text-lg font-bold text-foreground">No Courses Added Yet</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Create your first academic course (e.g. Operating Systems, Data Structures) to begin tracking your semester syllabus.
          </p>
          <button
            onClick={openNewCourseModal}
            className="mt-4 px-5 py-2.5 rounded-xl gradient-brand text-white font-semibold text-sm shadow"
          >
            Create Course
          </button>
        </div>
      )}
        </>
      )}

      {/* COURSE MODAL */}
      {courseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--border)" }}>
              <h3 className="font-bold text-base text-foreground">
                {editingCourse ? "Edit Course" : "Add Academic Course"}
              </h3>
              <button
                onClick={() => setCourseModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Course Name
                </label>
                <input
                  type="text"
                  required
                  value={courseForm.name}
                  onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                  placeholder="e.g., Computer Networks"
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Course Code
                  </label>
                  <input
                    type="text"
                    required
                    value={courseForm.code}
                    onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                    placeholder="e.g., CS304"
                    className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Semester
                  </label>
                  <select
                    value={courseForm.semester}
                    onChange={(e) => setCourseForm({ ...courseForm, semester: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Optional Description
                </label>
                <textarea
                  rows={2}
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  placeholder="Brief syllabus outline or course objectives..."
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Color Tag
                </label>
                <div className="flex items-center gap-3">
                  {["#4f46e5", "#059669", "#d97706", "#dc2626", "#7c3aed", "#0891b2"].map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setCourseForm({ ...courseForm, color_tag: color })}
                      className={cn(
                        "w-7 h-7 rounded-full transition-transform",
                        courseForm.color_tag === color && "ring-2 ring-offset-2 ring-foreground scale-110"
                      )}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  type="button"
                  onClick={() => setCourseModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl gradient-brand text-white text-xs font-semibold shadow hover:opacity-95"
                >
                  {editingCourse ? "Save Changes" : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOPIC MODAL */}
      {topicModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--border)" }}>
              <h3 className="font-bold text-base text-foreground">
                {editingTopic ? "Edit Topic" : "Add Syllabus Topic"}
              </h3>
              <button
                onClick={() => setTopicModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTopic} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Unit Number
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    required
                    value={topicForm.unit_number}
                    onChange={(e) => setTopicForm({ ...topicForm, unit_number: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Unit Title
                  </label>
                  <input
                    type="text"
                    required
                    value={topicForm.unit_title}
                    onChange={(e) => setTopicForm({ ...topicForm, unit_title: e.target.value })}
                    placeholder="e.g., Unit 1: Network Layer"
                    className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                  value={topicForm.topic_name}
                  onChange={(e) => setTopicForm({ ...topicForm, topic_name: e.target.value })}
                  placeholder="e.g., Routing Algorithms (OSPF, BGP, RIP)"
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Initial Status
                </label>
                <select
                  value={topicForm.status}
                  onChange={(e) => setTopicForm({ ...topicForm, status: e.target.value as TopicStatus })}
                  className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                >
                  <option value="not_started">Not Started</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Optional Notes
                </label>
                <textarea
                  rows={2}
                  value={topicForm.notes}
                  onChange={(e) => setTopicForm({ ...topicForm, notes: e.target.value })}
                  placeholder="Key formulas, textbook pages, or reminders..."
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="topicRevisionCheck"
                  checked={topicForm.revision_status}
                  onChange={(e) => setTopicForm({ ...topicForm, revision_status: e.target.checked })}
                  className="rounded border text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="topicRevisionCheck" className="text-xs font-medium text-foreground cursor-pointer">
                  Mark for spaced-repetition revision queue
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  type="button"
                  onClick={() => setTopicModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl gradient-brand text-white text-xs font-semibold shadow hover:opacity-95"
                >
                  {editingTopic ? "Save Changes" : "Add Topic"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOPIC NOTES MODAL */}
      {notesModalTopic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--border)" }}>
              <div>
                <h3 className="font-bold text-base text-foreground">
                  Topic Notes
                </h3>
                <p className="text-xs text-muted-foreground">
                  {notesModalTopic.topic_name}
                </p>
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
              value={topicNotesText}
              onChange={(e) => setTopicNotesText(e.target.value)}
              placeholder="Write your quick revision points, key theorems, or page references here..."
              className="w-full p-3.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs leading-relaxed"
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
                onClick={handleSaveNotes}
                className="px-4 py-2 rounded-xl gradient-brand text-white text-xs font-semibold shadow hover:opacity-95 flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
