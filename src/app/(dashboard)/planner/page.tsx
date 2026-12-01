"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  RotateCcw,
  Plus,
  Play,
  Pause,
  RotateCcw as ResetIcon,
  Trash2,
  AlertCircle,
  Calendar as CalendarIcon,
  Check,
  Flame,
  X,
  Sparkles,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import { Task, StudySession, RevisionItem, Course, TaskPriority } from "@/lib/supabase/types";
import { cn, formatDate, formatDuration } from "@/lib/utils";

export default function PlannerPage() {
  const [tasks, setTasks] = useState<Task[]>(() => DataStore.getTasks());
  const [studySessions, setStudySessions] = useState<StudySession[]>(() => DataStore.getStudySessions());
  const [revisionItems, setRevisionItems] = useState<RevisionItem[]>(() => DataStore.getRevisionItems());
  const [courses, setCourses] = useState<Course[]>(() => DataStore.getCourses());

  // Navigation tab inside Planner
  const [activeTab, setActiveTab] = useState<"tasks" | "timer" | "revision" | "timetable">("tasks");

  // Weekly Timetable State
  const [timetable, setTimetable] = useState<
    Array<{ id: string; day: string; timeSlot: string; subject: string; kind: "Lecture" | "Lab" | "Deep Work" }>
  >(() => {
    const defaults: Array<{ id: string; day: string; timeSlot: string; subject: string; kind: "Lecture" | "Lab" | "Deep Work" }> = [
      { id: "tt-1", day: "Mon", timeSlot: "09:00 - 10:30", subject: "Data Structures & Algorithms", kind: "Lecture" },
      { id: "tt-2", day: "Mon", timeSlot: "18:00 - 19:30", subject: "DSA LeetCode Practice", kind: "Deep Work" },
      { id: "tt-3", day: "Tue", timeSlot: "10:00 - 11:30", subject: "Operating Systems", kind: "Lecture" },
      { id: "tt-4", day: "Wed", timeSlot: "14:00 - 16:00", subject: "DBMS Lab", kind: "Lab" },
      { id: "tt-5", day: "Thu", timeSlot: "19:00 - 20:30", subject: "GATE CSE Revision", kind: "Deep Work" },
      { id: "tt-6", day: "Fri", timeSlot: "11:00 - 12:30", subject: "Computer Networks", kind: "Lecture" },
      { id: "tt-7", day: "Sat", timeSlot: "10:00 - 12:00", subject: "Timed GATE Mock / Contest", kind: "Deep Work" },
    ];
    if (typeof window === "undefined") return defaults;
    try {
      const raw = localStorage.getItem("acadnix_weekly_timetable");
      return raw ? JSON.parse(raw) : defaults;
    } catch {
      return defaults;
    }
  });
  const [ttForm, setTtForm] = useState({
    day: "Mon",
    timeSlot: "09:00 - 10:30",
    subject: "",
    kind: "Deep Work" as "Lecture" | "Lab" | "Deep Work",
  });

  // Filter Tasks
  const [taskFilter, setTaskFilter] = useState<"all" | "pending" | "completed" | "overdue">("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");

  // Timer State
  const [timerSeconds, setTimerSeconds] = useState(1500); // 25 min default pomodoro
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerMode, setTimerMode] = useState<"pomodoro" | "stopwatch">("pomodoro");
  const [selectedCourseForSession, setSelectedCourseForSession] = useState<string>("");
  const [sessionNotes, setSessionNotes] = useState("");
  const [timerNotification, setTimerNotification] = useState<string | null>(null);

  // Modals
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [revisionModalOpen, setRevisionModalOpen] = useState(false);

  const [todayStr] = useState<string>(() => new Date().toISOString().split("T")[0]);

  // Forms
  const [taskForm, setTaskForm] = useState(() => ({
    title: "",
    course_id: "",
    due_date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    priority: "medium" as TaskPriority,
    description: "",
  }));

  const [revisionForm, setRevisionForm] = useState(() => ({
    title: "",
    course_id: "",
    next_due_date: new Date().toISOString().split("T")[0],
  }));

  const playPomodoroChime = () => {
    if (typeof window === "undefined") return;
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      
      // Gentle harmonic chime (F#5, A5, D6)
      const notes = [
        { freq: 739.99, start: 0, duration: 0.4 },
        { freq: 880.00, start: 0.15, duration: 0.6 },
        { freq: 1174.66, start: 0.35, duration: 0.9 },
      ];
      
      notes.forEach(({ freq, start, duration }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        
        gain.gain.setValueAtTime(0.25, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      });
    } catch {
      // Audio context restricted or unavailable
    }
  };

  const loadData = useCallback(() => {
    setTasks(DataStore.getTasks());
    setStudySessions(DataStore.getStudySessions());
    setRevisionItems(DataStore.getRevisionItems());
    setCourses(DataStore.getCourses());
  }, []);

  const handleLogTimerSession = useCallback((durationOverride?: number) => {
    const duration = durationOverride || (timerMode === "stopwatch" ? timerSeconds : 1500 - timerSeconds);
    if (duration < 60) {
      setTimerNotification("⚠️ Study session was shorter than 1 minute and was not logged.");
      return;
    }

    const course = courses.find((c) => c.id === selectedCourseForSession);
    DataStore.addStudySession({
      course_id: selectedCourseForSession || null,
      course_name: course ? course.name : "General Study",
      duration_seconds: duration,
      started_at: new Date(Date.now() - duration * 1000).toISOString(),
      ended_at: new Date().toISOString(),
      notes: sessionNotes || null,
    });

    setSessionNotes("");
    setTimerRunning(false);
    if (timerMode === "pomodoro") setTimerSeconds(1500);
    else setTimerSeconds(0);

    setTimerNotification(`✅ Successfully logged ${formatDuration(duration)} study session!`);
    loadData();
  }, [courses, timerMode, timerSeconds, selectedCourseForSession, sessionNotes, loadData]);

  const logTimerRef = useRef(handleLogTimerSession);
  useEffect(() => {
    logTimerRef.current = handleLogTimerSession;
  }, [handleLogTimerSession]);

  // Timer interval effect
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (timerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (timerMode === "pomodoro") {
            if (prev <= 1) {
              setTimerRunning(false);
              logTimerRef.current(1500);
              playPomodoroChime();
              setTimerNotification("🎉 Pomodoro complete! 25-minute focused session saved.");
              return 1500;
            }
            return prev - 1;
          } else {
            return prev + 1;
          }
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerRunning, timerMode]);

  const handleToggleTask = (id: string) => {
    DataStore.toggleTask(id);
    loadData();
  };

  const handleDeleteTask = (id: string) => {
    DataStore.deleteTask(id);
    loadData();
  };

  const handleDeleteRevisionItem = (id: string) => {
    DataStore.deleteRevisionItem(id);
    loadData();
  };

  const handleAddTimetableSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ttForm.subject.trim()) return;
    const next = [
      ...timetable,
      {
        id: `tt-${Date.now()}`,
        day: ttForm.day,
        timeSlot: ttForm.timeSlot,
        subject: ttForm.subject.trim(),
        kind: ttForm.kind,
      },
    ];
    setTimetable(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("acadnix_weekly_timetable", JSON.stringify(next));
    }
    setTtForm({ ...ttForm, subject: "" });
  };

  const handleDeleteTimetableSlot = (id: string) => {
    const next = timetable.filter((s) => s.id !== id);
    setTimetable(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("acadnix_weekly_timetable", JSON.stringify(next));
    }
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title) return;

    const course = courses.find((c) => c.id === taskForm.course_id);
    DataStore.saveTask({
      title: taskForm.title,
      course_id: taskForm.course_id || null,
      course_name: course ? course.name : undefined,
      due_date: taskForm.due_date ? new Date(taskForm.due_date).toISOString() : null,
      priority: taskForm.priority,
      description: taskForm.description || null,
      is_completed: false,
      completed_at: null,
    });

    setTaskModalOpen(false);
    setTaskForm({
      title: "",
      course_id: "",
      due_date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
      priority: "medium",
      description: "",
    });
    loadData();
  };


  // Revision Handlers
  const handleMarkRevised = (id: string) => {
    DataStore.markRevised(id);
    loadData();
  };

  const handleAddRevisionItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisionForm.title) return;

    const course = courses.find((c) => c.id === revisionForm.course_id);
    DataStore.addRevisionItem({
      title: revisionForm.title,
      course_id: revisionForm.course_id || null,
      course_name: course ? course.name : undefined,
      topic_id: null,
      resource_id: null,
      next_due_date: revisionForm.next_due_date,
    });

    setRevisionModalOpen(false);
    setRevisionForm({
      title: "",
      course_id: "",
      next_due_date: new Date().toISOString().split("T")[0],
    });
    loadData();
  };

  // Filter Tasks logic
  const filteredTasks = tasks.filter((t) => {
    const isOverdue = Boolean(todayStr && t.due_date && t.due_date.split("T")[0] < todayStr && !t.is_completed);
    if (taskFilter === "pending" && t.is_completed) return false;
    if (taskFilter === "completed" && !t.is_completed) return false;
    if (taskFilter === "overdue" && !isOverdue) return false;
    if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
    return true;
  });

  const totalStudySeconds = studySessions.reduce((sum, s) => sum + s.duration_seconds, 0);
  const revisionDueCount = revisionItems.filter((r) => todayStr && r.next_due_date <= todayStr).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Academic Planner & Revision OS
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Organize daily tasks, log focused study sessions, and master spaced repetition.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {activeTab === "tasks" && (
            <button
              onClick={() => setTaskModalOpen(true)}
              className="px-4 py-2.5 rounded-xl gradient-brand text-white font-semibold text-sm shadow-md hover:opacity-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Task
            </button>
          )}
          {activeTab === "revision" && (
            <button
              onClick={() => setRevisionModalOpen(true)}
              className="px-4 py-2.5 rounded-xl gradient-brand text-white font-semibold text-sm shadow-md hover:opacity-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Revision Item
            </button>
          )}
        </div>
      </div>

      {/* Main Tab Controls */}
      <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: "var(--border)" }}>
        <button
          onClick={() => setActiveTab("tasks")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
            activeTab === "tasks"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
              : "bg-secondary text-muted-foreground hover:text-foreground"
          )}
        >
          <CalendarCheck className="w-4 h-4" />
          <span>Task Planner ({tasks.filter((t) => !t.is_completed).length} pending)</span>
        </button>

        <button
          onClick={() => setActiveTab("timer")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
            activeTab === "timer"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
              : "bg-secondary text-muted-foreground hover:text-foreground"
          )}
        >
          <Clock className="w-4 h-4" />
          <span>Study Timer & Sessions ({formatDuration(totalStudySeconds)} logged)</span>
        </button>

        <button
          onClick={() => setActiveTab("revision")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
            activeTab === "revision"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
              : "bg-secondary text-muted-foreground hover:text-foreground"
          )}
        >
          <RotateCcw className="w-4 h-4" />
          <span>Spaced Repetition ({revisionDueCount} due today)</span>
        </button>

        <button
          onClick={() => setActiveTab("timetable")}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
            activeTab === "timetable"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
              : "bg-secondary text-muted-foreground hover:text-foreground"
          )}
        >
          <CalendarIcon className="w-4 h-4" />
          <span>Weekly Timetable</span>
        </button>
      </div>

      {/* ===================== TAB 1: TASK PLANNER ===================== */}
      {activeTab === "tasks" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setTaskFilter("all")}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors",
                  taskFilter === "all" ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                All ({tasks.length})
              </button>
              <button
                onClick={() => setTaskFilter("pending")}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors",
                  taskFilter === "pending" ? "bg-indigo-600 text-white" : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                Pending ({tasks.filter((t) => !t.is_completed).length})
              </button>
              <button
                onClick={() => setTaskFilter("completed")}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors",
                  taskFilter === "completed" ? "bg-emerald-600 text-white" : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                Completed ({tasks.filter((t) => t.is_completed).length})
              </button>
              <button
                onClick={() => setTaskFilter("overdue")}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors",
                  taskFilter === "overdue" ? "bg-rose-600 text-white" : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                Overdue
              </button>
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            >
              <option value="all">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
          </div>

          {/* Task List */}
          {filteredTasks.length === 0 ? (
            <div className="text-center py-16 bg-card border rounded-3xl" style={{ borderColor: "var(--border)" }}>
              <CheckCircle2 className="w-12 h-12 text-muted-foreground mx-auto mb-2 opacity-40" />
              <h4 className="text-base font-semibold text-foreground">No Tasks In This View</h4>
              <p className="text-xs text-muted-foreground mt-1">
                You&apos;re all caught up! Add a new academic task to keep your momentum going.
              </p>
              <button
                onClick={() => setTaskModalOpen(true)}
                className="mt-4 px-4 py-2 rounded-xl gradient-brand text-white font-semibold text-xs shadow"
              >
                Add Task
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredTasks.map((task) => {
                const isOverdue = Boolean(todayStr && task.due_date && task.due_date.split("T")[0] < todayStr && !task.is_completed);
                const priorityColors: Record<TaskPriority, string> = {
                  high: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
                  medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
                  low: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
                };

                return (
                  <div
                    key={task.id}
                    className={cn(
                      "p-4 rounded-2xl bg-card border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:shadow-md transition-all",
                      task.is_completed && "opacity-70 bg-secondary/20"
                    )}
                    style={{ borderColor: "var(--border)" }}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {/* Checkbox button */}
                      <button
                        onClick={() => handleToggleTask(task.id)}
                        className={cn(
                          "w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-colors cursor-pointer",
                          task.is_completed
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "border-muted-foreground/40 hover:border-indigo-500 bg-background"
                        )}
                      >
                        {task.is_completed && <Check className="w-3.5 h-3.5" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={cn(
                              "text-sm font-semibold text-foreground",
                              task.is_completed && "line-through text-muted-foreground"
                            )}
                          >
                            {task.title}
                          </span>
                          <span
                            className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase",
                              priorityColors[task.priority]
                            )}
                          >
                            {task.priority}
                          </span>
                          {isOverdue && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white flex items-center gap-1">
                              <AlertCircle className="w-2.5 h-2.5" /> Overdue
                            </span>
                          )}
                        </div>

                        {task.description && (
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                            {task.description}
                          </p>
                        )}

                        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-2">
                          {task.course_name && (
                            <span className="font-medium text-foreground/80">
                              📚 {task.course_name}
                            </span>
                          )}
                          {task.due_date && (
                            <span className="flex items-center gap-1">
                              <CalendarIcon className="w-3 h-3" /> Due {formatDate(task.due_date)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 self-end sm:self-auto shrink-0"
                      title="Delete Task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 2: STUDY TIMER & SESSIONS ===================== */}
      {activeTab === "timer" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Interactive Stopwatch / Pomodoro */}
          <div className="lg:col-span-2 bg-card border rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col items-center text-center space-y-6" style={{ borderColor: "var(--border)" }}>
            {timerNotification && (
              <div className="w-full p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs font-semibold flex items-center justify-between shadow-sm">
                <span>{timerNotification}</span>
                <button
                  onClick={() => setTimerNotification(null)}
                  className="p-1 rounded-lg hover:bg-indigo-500/20 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-secondary">
              <button
                onClick={() => {
                  setTimerMode("pomodoro");
                  setTimerRunning(false);
                  setTimerSeconds(1500);
                }}
                className={cn(
                  "px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
                  timerMode === "pomodoro" ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"
                )}
              >
                Pomodoro Mode
              </button>
              <button
                onClick={() => {
                  setTimerMode("stopwatch");
                  setTimerRunning(false);
                  setTimerSeconds(0);
                }}
                className={cn(
                  "px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
                  timerMode === "stopwatch" ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"
                )}
              >
                Stopwatch Count-Up
              </button>
            </div>

            {/* Quick Presets for Pomodoro */}
            {timerMode === "pomodoro" && !timerRunning && (
              <div className="flex items-center gap-2 flex-wrap justify-center">
                {[
                  { label: "25m Focus", sec: 1500 },
                  { label: "50m Deep Work", sec: 3000 },
                  { label: "5m Short Break", sec: 300 },
                  { label: "15m Long Break", sec: 900 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => setTimerSeconds(preset.sec)}
                    className={cn(
                      "px-3 py-1 rounded-xl text-xs font-semibold border transition-all cursor-pointer",
                      timerSeconds === preset.sec
                        ? "bg-indigo-500/10 border-indigo-500 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-500/20 font-bold"
                        : "bg-background border-border/70 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}

            {/* Circular Timer Display */}
            <div className="w-64 h-64 rounded-full border-8 border-indigo-500/20 flex flex-col items-center justify-center relative shadow-inner">
              <span className="text-5xl font-black font-mono tracking-tight text-foreground">
                {formatDuration(timerSeconds)}
              </span>
              <span className="text-xs font-semibold text-muted-foreground mt-2 uppercase tracking-wider">
                {timerRunning ? "Focus Session in Progress" : "Ready to Focus"}
              </span>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setTimerRunning(!timerRunning)}
                className="px-6 py-3 rounded-2xl gradient-brand text-white font-bold text-sm shadow-lg shadow-indigo-500/25 hover:opacity-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {timerRunning ? "Pause Session" : "Start Studying"}
              </button>

              <button
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSeconds(timerMode === "pomodoro" ? 1500 : 0);
                }}
                className="p-3 rounded-2xl bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                title="Reset Timer"
              >
                <ResetIcon className="w-4 h-4" />
              </button>

              {timerSeconds > 0 && !timerRunning && (
                <button
                  onClick={() => handleLogTimerSession()}
                  className="px-4 py-3 rounded-2xl bg-emerald-600 text-white font-bold text-xs shadow hover:bg-emerald-500 transition-colors cursor-pointer"
                >
                  Save Study Session
                </button>
              )}
            </div>

            {/* Session Metadata Selection */}
            <div className="w-full max-w-md space-y-3 pt-2 text-left">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Tag Course / Subject
                </label>
                <select
                  value={selectedCourseForSession}
                  onChange={(e) => setSelectedCourseForSession(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                >
                  <option value="">General Study (No specific course)</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Session Notes (Optional)
                </label>
                <input
                  type="text"
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  placeholder="e.g., Solved 5 DP problems, reviewed chapter 4..."
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>
            </div>
          </div>

          {/* Right Col: Study History */}
          <div className="bg-card border rounded-3xl p-6 shadow-sm space-y-4 flex flex-col" style={{ borderColor: "var(--border)" }}>
            <h3 className="font-bold text-base text-foreground flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" /> Recorded Sessions
            </h3>

            <div className="p-3.5 rounded-2xl bg-secondary/50 text-center">
              <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                {formatDuration(totalStudySeconds)}
              </span>
              <span className="text-[11px] text-muted-foreground block font-medium mt-0.5">
                Total Estimated App Study Time
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[350px]">
              {studySessions.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-8">
                  No recorded study sessions yet. Start the timer to log your first session!
                </p>
              ) : (
                studySessions.map((session) => (
                  <div
                    key={session.id}
                    className="p-3 rounded-xl border bg-background text-xs space-y-1"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <div className="flex items-center justify-between font-semibold text-foreground">
                      <span>{session.course_name || "General Study"}</span>
                      <span className="text-indigo-600 font-bold">
                        {formatDuration(session.duration_seconds)}
                      </span>
                    </div>
                    {session.notes && (
                      <p className="text-muted-foreground italic line-clamp-1">
                        {session.notes}
                      </p>
                    )}
                    <span className="text-[10px] text-muted-foreground block">
                      {formatDate(session.ended_at)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 3: SPACED REPETITION ===================== */}
      {activeTab === "revision" && (
        <div className="space-y-4">
          {/* Due Today Banner */}
          {revisionDueCount > 0 && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    {revisionDueCount} Topic{revisionDueCount > 1 ? "s" : ""} Due for Spaced Revision Today
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300">
                      Priority Recall
                    </span>
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Active recall at targeted intervals prevents the forgetting curve and cements key concepts permanently.
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/30 shrink-0">
                {revisionDueCount} due
              </span>
            </div>
          )}

          <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-500/10 via-indigo-500/10 to-transparent border border-purple-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600" /> Spaced-Repetition System (SM-2 Inspired)
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5 max-w-xl">
                When you revise an item, its next review interval multiplies (1 day → 3 days → 7 days → 14 days → 30 days), cementing concepts into long-term memory.
              </p>
            </div>
            <button
              onClick={() => setRevisionModalOpen(true)}
              className="px-3.5 py-2 rounded-xl gradient-brand text-white font-semibold text-xs shadow hover:opacity-95 shrink-0 cursor-pointer"
            >
              Add Item to Revise
            </button>
          </div>

          {revisionItems.length === 0 ? (
            <div className="text-center py-16 bg-card border rounded-3xl" style={{ borderColor: "var(--border)" }}>
              <RotateCcw className="w-12 h-12 text-muted-foreground mx-auto mb-2 opacity-40" />
              <h4 className="text-base font-semibold text-foreground">No Spaced Repetition Items</h4>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Add formulas, definitions, and theorems you want to commit to long-term memory.
              </p>
              <button
                onClick={() => setRevisionModalOpen(true)}
                className="mt-4 px-4 py-2 rounded-xl gradient-brand text-white font-semibold text-xs shadow cursor-pointer"
              >
                Add Revision Item
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {revisionItems.map((item) => {
                const isDueToday = item.next_due_date <= todayStr;

                return (
                  <div
                    key={item.id}
                    className={cn(
                      "p-5 rounded-2xl bg-card border shadow-sm flex flex-col justify-between space-y-4 transition-all",
                      isDueToday && "border-amber-500/50 ring-1 ring-amber-500/20"
                    )}
                    style={{ borderColor: isDueToday ? undefined : "var(--border)" }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary text-foreground">
                          {item.course_name || "General Topic"}
                        </span>
                        {isDueToday ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-white flex items-center gap-1">
                            <AlertCircle className="w-2.5 h-2.5" /> Due Today
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-muted-foreground">
                            Due {item.next_due_date}
                          </span>
                        )}
                      </div>

                      <h4 className="font-bold text-sm text-foreground">
                        {item.title}
                      </h4>

                      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-mono bg-secondary px-2 py-0.5 rounded text-[11px]">
                          Interval: {item.interval_step}d
                        </span>
                        <span>Last: {formatDate(item.last_reviewed_at)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleMarkRevised(item.id)}
                        className="flex-1 py-2 px-3 rounded-xl gradient-brand text-white font-semibold text-xs shadow hover:opacity-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Revised</span>
                      </button>
                      <button
                        onClick={() => handleDeleteRevisionItem(item.id)}
                        className="p-2 rounded-xl text-muted-foreground hover:text-destructive hover:bg-secondary cursor-pointer"
                        title="Delete item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 4: WEEKLY STUDY TIMETABLE ===================== */}
      {activeTab === "timetable" && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddTimetableSlot}
            className="p-4 rounded-2xl bg-card border shadow-sm grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
            style={{ borderColor: "var(--border)" }}
          >
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Day</label>
              <select
                value={ttForm.day}
                onChange={(e) => setTtForm({ ...ttForm, day: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-xs font-semibold"
                style={{ borderColor: "var(--border)" }}
              >
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Time Slot</label>
              <input
                type="text"
                value={ttForm.timeSlot}
                onChange={(e) => setTtForm({ ...ttForm, timeSlot: e.target.value })}
                placeholder="09:00 - 10:30"
                className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-xs"
                style={{ borderColor: "var(--border)" }}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Subject / Study Block</label>
              <input
                type="text"
                required
                value={ttForm.subject}
                onChange={(e) => setTtForm({ ...ttForm, subject: e.target.value })}
                placeholder="e.g., Operating Systems Revision or DSA Practice"
                className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-xs"
                style={{ borderColor: "var(--border)" }}
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={ttForm.kind}
                onChange={(e) => setTtForm({ ...ttForm, kind: e.target.value as "Lecture" | "Lab" | "Deep Work" })}
                className="flex-1 px-2.5 py-2 rounded-xl border bg-background text-foreground text-xs font-semibold"
                style={{ borderColor: "var(--border)" }}
              >
                <option value="Deep Work">Deep Work</option>
                <option value="Lecture">Lecture</option>
                <option value="Lab">Lab</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl gradient-brand text-white font-bold text-xs shadow cursor-pointer shrink-0"
              >
                Add
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => {
              const slots = timetable.filter((s) => s.day === day);
              return (
                <div
                  key={day}
                  className="p-3.5 rounded-2xl bg-card border shadow-sm flex flex-col min-h-[190px] space-y-2.5"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: "var(--border)" }}>
                    <span className="text-xs font-extrabold text-foreground">{day}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-secondary text-muted-foreground">
                      {slots.length}
                    </span>
                  </div>

                  <div className="space-y-2 flex-1">
                    {slots.length === 0 ? (
                      <p className="text-[11px] text-muted-foreground italic text-center py-6">
                        Free day
                      </p>
                    ) : (
                      slots.map((slot) => (
                        <div
                          key={slot.id}
                          className="p-2.5 rounded-xl border bg-background space-y-1 group relative"
                          style={{ borderColor: "var(--border)" }}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className={cn(
                              "text-[9px] font-bold px-1.5 py-0.5 rounded uppercase",
                              slot.kind === "Deep Work"
                                ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                                : slot.kind === "Lab"
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            )}>
                              {slot.kind}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteTimetableSlot(slot.id)}
                              className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                              title="Remove slot"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="text-xs font-bold text-foreground line-clamp-2">
                            {slot.subject}
                          </div>
                          <div className="text-[10px] font-mono text-muted-foreground">
                            {slot.timeSlot}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ADD TASK MODAL */}
      {taskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--border)" }}>
              <h3 className="font-bold text-base text-foreground">
                Add Academic Task
              </h3>
              <button
                onClick={() => setTaskModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Task Title
                </label>
                <input
                  type="text"
                  required
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  placeholder="e.g., Complete Operating Systems Assignment 3"
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Related Course
                  </label>
                  <select
                    value={taskForm.course_id}
                    onChange={(e) => setTaskForm({ ...taskForm, course_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <option value="">None / General</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} ({c.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Priority
                  </label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as TaskPriority })}
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  required
                  value={taskForm.due_date}
                  onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Optional Description
                </label>
                <textarea
                  rows={2}
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  placeholder="Additional context or submission requirements..."
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl gradient-brand text-white text-xs font-semibold shadow hover:opacity-95"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD REVISION MODAL */}
      {revisionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--border)" }}>
              <h3 className="font-bold text-base text-foreground">
                Add Spaced Revision Item
              </h3>
              <button
                onClick={() => setRevisionModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddRevisionItem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Concept / Topic Name
                </label>
                <input
                  type="text"
                  required
                  value={revisionForm.title}
                  onChange={(e) => setRevisionForm({ ...revisionForm, title: e.target.value })}
                  placeholder="e.g., Red-Black Tree Balancing Cases"
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Related Course
                </label>
                <select
                  value={revisionForm.course_id}
                  onChange={(e) => setRevisionForm({ ...revisionForm, course_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                >
                  <option value="">None / General</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} ({c.name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  First Due Date
                </label>
                <input
                  type="date"
                  required
                  value={revisionForm.next_due_date}
                  onChange={(e) => setRevisionForm({ ...revisionForm, next_due_date: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  type="button"
                  onClick={() => setRevisionModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl gradient-brand text-white text-xs font-semibold shadow hover:opacity-95"
                >
                  Add to Queue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
