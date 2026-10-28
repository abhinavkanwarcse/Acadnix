"use client";

import React, { useState, useEffect } from "react";
import {
  Target,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  RotateCcw,
  BookOpen,
  Edit2,
  Trash2,
  FileText,
  X,
  Sparkles,
  HelpCircle,
  Calendar,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import { GateTopic, GateTopicStatus } from "@/lib/supabase/types";
import { cn, formatDate } from "@/lib/utils";

export default function GateTrackerPage() {
  const [topics, setTopics] = useState<GateTopic[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");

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

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setTopics(DataStore.getGateTopics());
  };

  // Calculations
  const completedCount = topics.filter((t) => t.status === "completed").length;
  const inProgressCount = topics.filter((t) => t.status === "in_progress").length;
  const revisionNeededCount = topics.filter((t) => t.status === "revision_needed").length;
  const progressPercent = topics.length > 0 ? Math.round((completedCount / topics.length) * 100) : 0;

  // Distinct subjects
  const subjects = Array.from(new Set(topics.map((t) => t.subject)));

  // Filtered
  const filteredTopics = topics.filter((t) => {
    const matchesSearch =
      t.topic_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.section.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.subject.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || t.status === statusFilter;
    const matchesSubject = subjectFilter === "all" || t.subject === subjectFilter;
    return matchesSearch && matchesStatus && matchesSubject;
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

  const statusConfig: Record<GateTopicStatus, { label: string; color: string; icon: any }> = {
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
        {filteredTopics.map((topic) => {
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
        })}
      </div>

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
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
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
