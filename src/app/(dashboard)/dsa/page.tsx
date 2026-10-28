"use client";

import React, { useState, useEffect } from "react";
import {
  Code2,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  RotateCcw,
  ExternalLink,
  Edit2,
  Trash2,
  FileText,
  X,
  Sparkles,
  Award,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import { DsaProblem, DsaPlatform, DsaDifficulty, DsaStatus } from "@/lib/supabase/types";
import { cn, formatDate } from "@/lib/utils";

export default function DsaTrackerPage() {
  const [problems, setProblems] = useState<DsaProblem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [difficultyFilter, setDifficultyFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProblem, setEditingProblem] = useState<DsaProblem | null>(null);
  const [notesModalProblem, setNotesModalProblem] = useState<DsaProblem | null>(null);
  const [notesText, setNotesText] = useState("");

  const [form, setForm] = useState({
    title: "",
    problem_url: "",
    platform: "LeetCode" as DsaPlatform,
    category: "Arrays & Hashing",
    difficulty: "Medium" as DsaDifficulty,
    status: "solved" as DsaStatus,
    notes: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setProblems(DataStore.getDsaProblems());
  };

  // Metrics
  const solvedProblems = problems.filter((p) => p.status === "solved");
  const easyCount = solvedProblems.filter((p) => p.difficulty === "Easy").length;
  const mediumCount = solvedProblems.filter((p) => p.difficulty === "Medium").length;
  const hardCount = solvedProblems.filter((p) => p.difficulty === "Hard").length;

  const categories = Array.from(new Set(problems.map((p) => p.category)));

  // Filtered
  const filteredProblems = problems.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlatform = platformFilter === "all" || p.platform === platformFilter;
    const matchesDifficulty = difficultyFilter === "all" || p.difficulty === difficultyFilter;
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    const matchesCategory = categoryFilter === "all" || p.category === categoryFilter;
    return matchesSearch && matchesPlatform && matchesDifficulty && matchesStatus && matchesCategory;
  });

  const handleOpenAddModal = () => {
    setEditingProblem(null);
    setForm({
      title: "",
      problem_url: "",
      platform: "LeetCode",
      category: "Arrays & Hashing",
      difficulty: "Medium",
      status: "solved",
      notes: "",
    });
    setModalOpen(true);
  };

  const handleOpenEditModal = (p: DsaProblem) => {
    setEditingProblem(p);
    setForm({
      title: p.title,
      problem_url: p.problem_url,
      platform: p.platform,
      category: p.category,
      difficulty: p.difficulty,
      status: p.status,
      notes: p.notes || "",
    });
    setModalOpen(true);
  };

  const handleSaveProblem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.problem_url) return;

    if (editingProblem) {
      DataStore.saveDsaProblem({
        ...form,
        id: editingProblem.id,
      });
    } else {
      DataStore.saveDsaProblem(form);
    }

    setModalOpen(false);
    loadData();
  };

  const handleToggleStatus = (p: DsaProblem) => {
    const cycleMap: Record<DsaStatus, DsaStatus> = {
      not_started: "attempted",
      attempted: "solved",
      solved: "revision_needed",
      revision_needed: "not_started",
    };
    DataStore.saveDsaProblem({
      ...p,
      status: cycleMap[p.status],
    });
    loadData();
  };

  const handleDeleteProblem = (id: string) => {
    if (confirm("Delete this problem record?")) {
      DataStore.deleteDsaProblem(id);
      loadData();
    }
  };

  const difficultyColors: Record<DsaDifficulty, string> = {
    Easy: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
    Medium: "text-amber-600 bg-amber-500/10 border-amber-500/20",
    Hard: "text-rose-600 bg-rose-500/10 border-rose-500/20",
  };

  const statusLabels: Record<DsaStatus, { label: string; color: string }> = {
    not_started: { label: "Not Started", color: "bg-secondary text-muted-foreground" },
    attempted: { label: "Attempted", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
    solved: { label: "Solved", color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
    revision_needed: { label: "Needs Revision", color: "bg-purple-500/10 text-purple-600 dark:text-purple-400" },
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Code2 className="w-6 h-6 text-cyan-600" /> DSA Problem Tracker
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Log algorithmic coding problems from LeetCode, GFG, and HackerRank. Track patterns and revision.
          </p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="px-4 py-2.5 rounded-xl gradient-brand text-white font-semibold text-sm shadow-md hover:opacity-95 transition-all flex items-center gap-2 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Log New Problem
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-3xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
        <div>
          <span className="text-xs text-muted-foreground block">Total Solved</span>
          <span className="text-2xl font-black text-foreground mt-0.5 block">{solvedProblems.length}</span>
          <span className="text-[11px] text-muted-foreground mt-2 block">Of {problems.length} tracked problems</span>
        </div>
        <div>
          <span className="text-xs text-muted-foreground block">Easy Solved</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5 block">{easyCount}</span>
          <span className="text-[11px] text-muted-foreground mt-2 block">Foundational patterns</span>
        </div>
        <div>
          <span className="text-xs text-muted-foreground block">Medium Solved</span>
          <span className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-0.5 block">{mediumCount}</span>
          <span className="text-[11px] text-muted-foreground mt-2 block">Interview standard</span>
        </div>
        <div>
          <span className="text-xs text-muted-foreground block">Hard Solved</span>
          <span className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-0.5 block">{hardCount}</span>
          <span className="text-[11px] text-muted-foreground mt-2 block">Advanced algorithmic depth</span>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="p-4 rounded-2xl bg-card border shadow-sm space-y-3" style={{ borderColor: "var(--border)" }}>
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search problem title or algorithmic category..."
              className="w-full px-3.5 py-2 pl-9 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            />
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            >
              <option value="all">All Platforms</option>
              <option value="LeetCode">LeetCode</option>
              <option value="GeeksforGeeks">GeeksforGeeks</option>
              <option value="HackerRank">HackerRank</option>
              <option value="Codeforces">Codeforces</option>
            </select>

            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            >
              <option value="all">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            >
              <option value="all">All Statuses</option>
              <option value="solved">Solved</option>
              <option value="revision_needed">Needs Revision</option>
              <option value="attempted">Attempted</option>
              <option value="not_started">Not Started</option>
            </select>
          </div>
        </div>
      </div>

      {/* Problems List */}
      <div className="space-y-3">
        {filteredProblems.map((prob) => {
          const statusCfg = statusLabels[prob.status];

          return (
            <div
              key={prob.id}
              className="p-4 rounded-2xl bg-card border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:shadow-md transition-all"
              style={{ borderColor: "var(--border)" }}
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <button
                  onClick={() => handleToggleStatus(prob)}
                  className="mt-0.5 shrink-0"
                  title="Click to cycle status"
                >
                  {prob.status === "solved" ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 hover:scale-110 transition-transform" />
                  ) : prob.status === "revision_needed" ? (
                    <RotateCcw className="w-5 h-5 text-purple-500 hover:scale-110 transition-transform" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/40 hover:border-indigo-500 transition-colors" />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-foreground">
                      {prob.title}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary text-foreground">
                      {prob.platform} • {prob.category}
                    </span>
                    <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full border", difficultyColors[prob.difficulty])}>
                      {prob.difficulty}
                    </span>
                    <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full", statusCfg.color)}>
                      {statusCfg.label}
                    </span>
                  </div>

                  {prob.notes && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-1 italic">
                      Approach: {prob.notes}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                <a
                  href={prob.problem_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-secondary hover:bg-secondary/80 text-foreground flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Solve
                </a>

                <button
                  onClick={() => {
                    setNotesModalProblem(prob);
                    setNotesText(prob.notes || "");
                  }}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
                  title="Approach Notes"
                >
                  <FileText className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => handleOpenEditModal(prob)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
                  title="Edit"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => handleDeleteProblem(prob.id)}
                  className="p-1 rounded-lg text-destructive hover:bg-destructive/10"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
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
                {editingProblem ? "Edit DSA Problem" : "Log DSA Problem"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProblem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Problem Name
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Trapping Rain Water"
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Problem URL (External Link)
                </label>
                <input
                  type="url"
                  required
                  value={form.problem_url}
                  onChange={(e) => setForm({ ...form, problem_url: e.target.value })}
                  placeholder="https://leetcode.com/problems/..."
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Platform
                  </label>
                  <select
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <option value="LeetCode">LeetCode</option>
                    <option value="GeeksforGeeks">GeeksforGeeks</option>
                    <option value="HackerRank">HackerRank</option>
                    <option value="Codeforces">Codeforces</option>
                    <option value="CodeChef">CodeChef</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Difficulty
                  </label>
                  <select
                    value={form.difficulty}
                    onChange={(e) => setForm({ ...form, difficulty: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Category / Pattern
                  </label>
                  <input
                    type="text"
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g., Dynamic Programming"
                    className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <option value="solved">Solved</option>
                    <option value="revision_needed">Needs Revision</option>
                    <option value="attempted">Attempted</option>
                    <option value="not_started">Not Started</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Approach Notes (Time & Space Complexity)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="e.g., Two pointers from left and right. O(N) time, O(1) auxiliary space..."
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
                  Save Problem
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NOTES MODAL */}
      {notesModalProblem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--border)" }}>
              <div>
                <h3 className="font-bold text-base text-foreground">
                  Approach & Complexity Notes
                </h3>
                <p className="text-xs text-muted-foreground">{notesModalProblem.title}</p>
              </div>
              <button
                onClick={() => setNotesModalProblem(null)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <textarea
              rows={6}
              value={notesText}
              onChange={(e) => setNotesText(e.target.value)}
              placeholder="Record your algorithmic approach, code templates, or tricky edge cases..."
              className="w-full p-3.5 rounded-xl border bg-background text-foreground text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            />

            <div className="flex justify-end gap-2 pt-2 border-t" style={{ borderColor: "var(--border)" }}>
              <button
                type="button"
                onClick={() => setNotesModalProblem(null)}
                className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  DataStore.saveDsaProblem({ ...notesModalProblem, notes: notesText });
                  setNotesModalProblem(null);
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
