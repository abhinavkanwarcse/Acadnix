"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Code2,
  Plus,
  Search,
  CheckCircle2,
  RotateCcw,
  ExternalLink,
  Edit2,
  Trash2,
  FileText,
  X,
  Layers,
  Sparkles,
  Trophy,
  Flame,
  RefreshCw,
  Link2,
  Unlink,
  Download,
  AlertCircle,
  Maximize2,
  ShieldAlert,
  Clock,
  Check,
  Play,
  Terminal,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import {
  DsaProblem,
  DsaPlatform,
  DsaDifficulty,
  DsaStatus,
  LeetCodeStatsData,
} from "@/lib/supabase/types";
import { cn, formatDuration } from "@/lib/utils";

export default function DsaTrackerPage() {
  const [problems, setProblems] = useState<DsaProblem[]>(() => DataStore.getDsaProblems());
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

  // LeetCode Connect & Stat Analyzer State
  const [lcStats, setLcStats] = useState<LeetCodeStatsData | null>(() => DataStore.getLeetCodeStats());
  const [lcUsernameInput, setLcUsernameInput] = useState<string>(() => DataStore.getLeetCodeStats()?.profile.username || "");
  const [lcLoading, setLcLoading] = useState(false);
  const [lcError, setLcError] = useState<string | null>(null);
  const [lcNotice, setLcNotice] = useState<string | null>(null);

  // Fullscreen Proctored DSA Solve State
  const [solvingProblem, setSolvingProblem] = useState<DsaProblem | null>(null);
  const [solveLanguage, setSolveLanguage] = useState<"javascript" | "cpp" | "python" | "java" | "typescript">("javascript");
  const [solveCode, setSolveCode] = useState("");
  const [solveNotes, setSolveNotes] = useState("");
  const [solveSeconds, setSolveSeconds] = useState(0);
  const [runOutput, setRunOutput] = useState<string[]>([]);
  const [runStdin, setRunStdin] = useState("");
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [showTestCases, setShowTestCases] = useState(false);
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [testCases, setTestCases] = useState<
    Array<{ id: string; input: string; expected: string; actual?: string; passed?: boolean; error?: string }>
  >([{ id: "tc-1", input: "", expected: "" }]);
  const [isFullscreenActive, setIsFullscreenActive] = useState(false);
  const [fullscreenBlockedByExit, setFullscreenBlockedByExit] = useState(false);
  const [focusLostOverlay, setFocusLostOverlay] = useState(false);
  const [nativeFullscreenUnsupported, setNativeFullscreenUnsupported] = useState(false);
  const wasFullscreenEnteredRef = useRef(false);
  const lastViolationAtRef = useRef<number>(0);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [fullscreenExitCount, setFullscreenExitCount] = useState(0);
  const [pasteWarning, setPasteWarning] = useState(false);

  const totalViolations = tabSwitchCount + fullscreenExitCount;
  const sessionInvalidated = totalViolations >= 3;

  const requestEnterFullscreen = async () => {
    if (typeof document === "undefined") return;
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      const active = Boolean(document.fullscreenElement);
      if (active) {
        wasFullscreenEnteredRef.current = true;
        setIsFullscreenActive(true);
        setFullscreenBlockedByExit(false);
        setNativeFullscreenUnsupported(false);
      } else {
        setIsFullscreenActive(false);
        setNativeFullscreenUnsupported(true);
      }
    } catch {
      // Browser/webview blocked native OS fullscreen — keep full-viewport proctored workspace usable
      setIsFullscreenActive(false);
      setNativeFullscreenUnsupported(true);
    }
  };

  const buildStarterCode = (prob: DsaProblem, lang: "javascript" | "cpp" | "python" | "java" | "typescript") => {
    if (lang === "cpp") {
      return `// Problem: ${prob.title} (${prob.difficulty})\n// Pattern: ${prob.category}\n#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    cout << "Testing ${prob.title}..." << "\\n";\n    return 0;\n}\n`;
    }
    if (lang === "python") {
      return `# Problem: ${prob.title} (${prob.difficulty})\n# Pattern: ${prob.category}\nimport sys\n\ndef solve():\n    data = sys.stdin.read().strip()\n    print("Testing ${prob.title}...")\n    if data:\n        print("Input:", data)\n\nif __name__ == "__main__":\n    solve()\n`;
    }
    if (lang === "java") {
      return `// Problem: ${prob.title} (${prob.difficulty})\n// Pattern: ${prob.category}\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        System.out.println("Testing ${prob.title}...");\n        if (sc.hasNextLine()) {\n            System.out.println("Input: " + sc.nextLine());\n        }\n        sc.close();\n    }\n}\n`;
    }
    return `// Problem: ${prob.title} (${prob.difficulty})\n// Pattern: ${prob.category}\n\nfunction solve() {\n  // Write & test your JavaScript solution here\n  console.log("Testing ${prob.title}...");\n  return true;\n}\n\nconsole.log("Result:", solve());\n`;
  };

  const getSavedDraft = (probId: string, lang: string): string | null => {
    try {
      const raw = localStorage.getItem("acadnix_dsa_drafts");
      if (!raw) return null;
      const drafts = JSON.parse(raw) as Record<string, string>;
      return typeof drafts[`${probId}:${lang}`] === "string" ? drafts[`${probId}:${lang}`] : null;
    } catch {
      return null;
    }
  };

  const saveDraft = (probId: string, lang: string, code: string) => {
    try {
      const raw = localStorage.getItem("acadnix_dsa_drafts");
      const drafts = raw ? (JSON.parse(raw) as Record<string, string>) : {};
      drafts[`${probId}:${lang}`] = code;
      localStorage.setItem("acadnix_dsa_drafts", JSON.stringify(drafts));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleStartFullscreenSolve = async (prob: DsaProblem) => {
    wasFullscreenEnteredRef.current = false;
    lastViolationAtRef.current = 0;
    setFullscreenBlockedByExit(false);
    setFocusLostOverlay(false);
    setNativeFullscreenUnsupported(false);
    setSolveNotes(prob.notes || "");
    setRunOutput([]);
    setRunStdin("");
    setShowTestCases(false);
    setTestCases([{ id: "tc-1", input: "", expected: "" }]);
    setSolveCode(getSavedDraft(prob.id, solveLanguage) ?? buildStarterCode(prob, solveLanguage));
    setSolveSeconds(0);
    setTabSwitchCount(0);
    setFullscreenExitCount(0);
    setPasteWarning(false);
    setSolvingProblem(prob);
    await requestEnterFullscreen();
  };

  const handleResumeProctoredSession = async () => {
    setFocusLostOverlay(false);
    await requestEnterFullscreen();
  };

  const executeCodeRun = async (
    lang: "javascript" | "cpp" | "python" | "java" | "typescript",
    code: string,
    stdin: string
  ): Promise<{ ok: boolean; stage: "compile" | "run"; stdout: string; stderr: string; ms: number; runner: string }> => {
    if (lang === "cpp" || lang === "python" || lang === "java") {
      const res = await fetch("/api/dsa/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: lang, code, stdin }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        stage?: "compile" | "run";
        stdout?: string;
        stderr?: string;
        exitCode?: number | null;
        ms?: number;
        runner?: string;
        error?: string;
      };
      if (!res.ok || data.error) {
        return {
          ok: false,
          stage: "run",
          stdout: "",
          stderr: data.error || `HTTP ${res.status}`,
          ms: 0,
          runner: lang,
        };
      }
      return {
        ok: Boolean(data.ok),
        stage: data.stage || "run",
        stdout: data.stdout || "",
        stderr: data.stderr || (data.ok ? "" : `Exited with code ${data.exitCode ?? "unknown"}`),
        ms: data.ms ?? 0,
        runner: data.runner || lang,
      };
    }

    return await new Promise((resolve) => {
      const workerSource = `
        const logs = [];
        const stdinVal = ${JSON.stringify(stdin)};
        console.log = (...args) => {
          logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
        };
        console.error = (...args) => {
          logs.push('ERROR: ' + args.map(a => String(a)).join(' '));
        };
        try {
          const t0 = performance.now();
          const fn = new Function('stdin', ${JSON.stringify(code)});
          fn(stdinVal);
          const ms = Math.round(performance.now() - t0);
          postMessage({ ok: true, logs, ms });
        } catch (err) {
          postMessage({ ok: false, logs, error: err && err.message ? err.message : String(err) });
        }
      `;
      const blob = new Blob([workerSource], { type: "application/javascript" });
      const workerUrl = URL.createObjectURL(blob);
      const worker = new Worker(workerUrl);

      const timeoutId = setTimeout(() => {
        worker.terminate();
        URL.revokeObjectURL(workerUrl);
        resolve({
          ok: false,
          stage: "run",
          stdout: "",
          stderr: "Execution timed out after 2000ms (possible infinite loop).",
          ms: 2000,
          runner: "web-worker",
        });
      }, 2000);

      worker.onmessage = (e) => {
        clearTimeout(timeoutId);
        worker.terminate();
        URL.revokeObjectURL(workerUrl);
        const { ok, logs, ms, error } = e.data as { ok: boolean; logs: string[]; ms?: number; error?: string };
        resolve({
          ok,
          stage: "run",
          stdout: logs.join("\n"),
          stderr: error || "",
          ms: ms ?? 0,
          runner: "web-worker",
        });
      };

      worker.onerror = (err) => {
        clearTimeout(timeoutId);
        worker.terminate();
        URL.revokeObjectURL(workerUrl);
        resolve({
          ok: false,
          stage: "compile",
          stdout: "",
          stderr: err.message,
          ms: 0,
          runner: "web-worker",
        });
      };
    });
  };

  const handleRunCode = async () => {
    setIsRunningCode(true);
    setRunOutput([
      solveLanguage === "javascript" || solveLanguage === "typescript"
        ? "Running in sandboxed Web Worker..."
        : `Executing ${solveLanguage.toUpperCase()}...`,
    ]);

    try {
      const result = await executeCodeRun(solveLanguage, solveCode, runStdin);
      const lines: string[] = [];
      if (result.stdout) {
        lines.push(...result.stdout.replace(/\r\n/g, "\n").trimEnd().split("\n"));
      }
      if (result.stderr) {
        const prefix = result.stage === "compile" ? "❌ Compile Error:" : "❌ Runtime Error:";
        lines.push(prefix, ...result.stderr.replace(/\r\n/g, "\n").trimEnd().split("\n"));
      }
      if (result.ok) {
        if (!result.stdout && !result.stderr) {
          lines.push("(No output)");
        }
        lines.push(`✓ Finished in ${result.ms} ms (${result.runner})`);
      }
      setRunOutput(lines);
    } catch (err) {
      setRunOutput([`❌ Execution failed: ${err instanceof Error ? err.message : "Network error"}`]);
    } finally {
      setIsRunningCode(false);
    }
  };

  const handleRunTestCases = async () => {
    if (testCases.length === 0) return;
    setIsRunningTests(true);
    try {
      const updated = [];
      for (const tc of testCases) {
        const res = await executeCodeRun(solveLanguage, solveCode, tc.input);
        const actual = res.stdout.replace(/\r\n/g, "\n").trim();
        const expected = tc.expected.replace(/\r\n/g, "\n").trim();
        const passed = res.ok && (expected === "" ? true : actual === expected);
        updated.push({
          ...tc,
          actual: res.ok ? actual || "(empty)" : res.stderr,
          passed,
          error: res.ok ? undefined : res.stderr,
        });
      }
      setTestCases(updated);
    } finally {
      setIsRunningTests(false);
    }
  };

  const handleFinishFullscreenSolve = async (newStatus?: DsaStatus) => {
    if (solvingProblem && newStatus && !sessionInvalidated) {
      const summaryNote = solveNotes.trim()
        ? `${solveNotes.trim()} [Solved in ${formatDuration(solveSeconds)} • Tab switches: ${tabSwitchCount}]`
        : `Solved in Fullscreen Focus Mode (${formatDuration(solveSeconds)} • Tab switches: ${tabSwitchCount})`;
      DataStore.saveDsaProblem({
        ...solvingProblem,
        status: newStatus,
        notes: summaryNote,
      });
      loadData();
    }
    wasFullscreenEnteredRef.current = false;
    setFullscreenBlockedByExit(false);
    setFocusLostOverlay(false);
    setSolvingProblem(null);
    if (typeof document !== "undefined" && document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // ignore exit errors
      }
    }
  };

  useEffect(() => {
    if (!solvingProblem) return;

    const timer = setInterval(() => {
      setSolveSeconds((prev) => prev + 1);
    }, 1000);

    const recordTabOrWindowViolation = () => {
      const now = Date.now();
      if (now - lastViolationAtRef.current < 400) return;
      lastViolationAtRef.current = now;
      setTabSwitchCount((prev) => prev + 1);
      setFocusLostOverlay(true);
    };

    const handleFullscreenChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreenActive(fs);
      if (fs) {
        wasFullscreenEnteredRef.current = true;
        setFullscreenBlockedByExit(false);
        setNativeFullscreenUnsupported(false);
      } else if (wasFullscreenEnteredRef.current) {
        setFullscreenExitCount((prev) => prev + 1);
        setFullscreenBlockedByExit(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordTabOrWindowViolation();
      }
    };

    const handleWindowBlur = () => {
      recordTabOrWindowViolation();
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      clearInterval(timer);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [solvingProblem]);

  const [form, setForm] = useState({
    title: "",
    problem_url: "",
    platform: "LeetCode" as DsaPlatform,
    category: "Arrays & Hashing",
    difficulty: "Medium" as DsaDifficulty,
    status: "solved" as DsaStatus,
    notes: "",
  });

  const loadData = () => {
    setProblems(DataStore.getDsaProblems());
  };

  const handleConnectLeetCode = async (e?: React.FormEvent, usernameOverride?: string) => {
    if (e) e.preventDefault();
    const targetUsername = (usernameOverride ?? lcUsernameInput).trim();
    if (!targetUsername) return;

    setLcLoading(true);
    setLcError(null);
    setLcNotice(null);

    try {
      const res = await fetch("/api/dsa/leetcode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: targetUsername }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setLcError(data.error || "Could not fetch LeetCode profile.");
      } else {
        DataStore.saveLeetCodeStats(data as LeetCodeStatsData);
        setLcStats(data as LeetCodeStatsData);
        setLcUsernameInput(data.profile.username);
      }
    } catch {
      setLcError("Network error while connecting to LeetCode.");
    } finally {
      setLcLoading(false);
    }
  };

  const handleDisconnectLeetCode = () => {
    DataStore.clearLeetCodeStats();
    setLcStats(null);
    setLcUsernameInput("");
    setLcError(null);
    setLcNotice(null);
  };

  const handleImportLeetCodeSubmission = (sub: LeetCodeStatsData["recentSubmissions"][number]) => {
    const alreadyExists = problems.some(
      (p) => p.problem_url.replace(/\/+$/, "") === sub.url.replace(/\/+$/, "")
    );
    if (alreadyExists) return;

    DataStore.saveDsaProblem({
      title: sub.title,
      problem_url: sub.url,
      platform: "LeetCode",
      category: "LeetCode Sync",
      difficulty: "Medium",
      status: "solved",
      notes: "Imported from connected LeetCode AC submission",
    });
    loadData();
    setLcNotice(`Imported "${sub.title}" into your DSA Tracker.`);
  };

  const handleImportAllLeetCodeSubmissions = () => {
    if (!lcStats?.recentSubmissions?.length) return;
    let importedCount = 0;
    const existingUrls = new Set(problems.map((p) => p.problem_url.replace(/\/+$/, "")));

    lcStats.recentSubmissions.forEach((sub) => {
      const normalized = sub.url.replace(/\/+$/, "");
      if (!existingUrls.has(normalized)) {
        DataStore.saveDsaProblem({
          title: sub.title,
          problem_url: sub.url,
          platform: "LeetCode",
          category: "LeetCode Sync",
          difficulty: "Medium",
          status: "solved",
          notes: "Imported from connected LeetCode AC submission",
        });
        existingUrls.add(normalized);
        importedCount += 1;
      }
    });

    loadData();
    setLcNotice(
      importedCount > 0
        ? `Imported ${importedCount} new LeetCode problem${importedCount > 1 ? "s" : ""} into your tracker.`
        : "All recent accepted submissions are already in your DSA Tracker."
    );
  };

  // Metrics
  const solvedProblems = problems.filter((p) => p.status === "solved");
  const revisionNeededCount = problems.filter((p) => p.status === "revision_needed").length;
  const easyCount = solvedProblems.filter((p) => p.difficulty === "Easy").length;
  const mediumCount = solvedProblems.filter((p) => p.difficulty === "Medium").length;
  const hardCount = solvedProblems.filter((p) => p.difficulty === "Hard").length;

  const categories = useMemo(() => Array.from(new Set(problems.map((p) => p.category))), [problems]);

  const patternStats = useMemo(() => {
    const map: Record<string, { total: number; solved: number }> = {};
    problems.forEach((p) => {
      if (!map[p.category]) {
        map[p.category] = { total: 0, solved: 0 };
      }
      map[p.category].total += 1;
      if (p.status === "solved") map[p.category].solved += 1;
    });
    return Object.entries(map).map(([category, stats]) => ({
      category,
      ...stats,
      percentage: stats.total > 0 ? Math.round((stats.solved / stats.total) * 100) : 0,
    }));
  }, [problems]);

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

      {/* Connect LeetCode & Live Stat Analyzer */}
      <div className="p-5 sm:p-6 rounded-3xl bg-card border shadow-sm space-y-5" style={{ borderColor: "var(--border)" }}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                LeetCode Stat Analyzer &amp; Live Sync
                {lcStats && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    Connected: @{lcStats.profile.username}
                  </span>
                )}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Connect your public LeetCode handle to analyze difficulty distribution, top algorithmic tags, contest rating, and import recent accepted submissions.
              </p>
            </div>
          </div>

          <form onSubmit={handleConnectLeetCode} className="flex items-center gap-2 self-stretch md:self-auto">
            <div className="relative flex-1 md:w-52">
              <input
                type="text"
                value={lcUsernameInput}
                onChange={(e) => setLcUsernameInput(e.target.value)}
                placeholder="LeetCode username"
                className="w-full px-3.5 py-2 pl-8 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                style={{ borderColor: "var(--border)" }}
              />
              <Link2 className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
            <button
              type="submit"
              disabled={lcLoading || !lcUsernameInput.trim()}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shadow transition-colors disabled:opacity-50 flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", lcLoading && "animate-spin")} />
              <span>{lcLoading ? "Syncing..." : lcStats ? "Refresh" : "Connect"}</span>
            </button>
            {lcStats && (
              <button
                type="button"
                onClick={handleDisconnectLeetCode}
                className="p-2 rounded-xl bg-secondary hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                title="Disconnect LeetCode"
              >
                <Unlink className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>

        {lcError && (
          <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{lcError}</span>
          </div>
        )}

        {lcNotice && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs flex items-center justify-between gap-2">
            <span>{lcNotice}</span>
            <button onClick={() => setLcNotice(null)} className="underline text-[11px] cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {lcStats && (
          <div className="space-y-5 pt-2 border-t" style={{ borderColor: "var(--border)" }}>
            {/* Profile & Contest Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-secondary/40 border" style={{ borderColor: "var(--border)" }}>
                <span className="text-[11px] text-muted-foreground block">LeetCode Total Solved</span>
                <span className="text-xl font-black text-foreground mt-0.5 block">
                  {lcStats.stats.totalSolved}
                </span>
                <span className="text-[10px] text-muted-foreground mt-1 block">
                  Rank: {lcStats.profile.ranking ? `#${lcStats.profile.ranking.toLocaleString()}` : "—"}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-secondary/40 border" style={{ borderColor: "var(--border)" }}>
                <span className="text-[11px] text-muted-foreground block">Difficulty Split</span>
                <div className="flex items-center gap-2 text-xs font-bold mt-1.5">
                  <span className="text-emerald-600 dark:text-emerald-400">{lcStats.stats.easySolved}E</span>
                  <span>/</span>
                  <span className="text-amber-600 dark:text-amber-400">{lcStats.stats.mediumSolved}M</span>
                  <span>/</span>
                  <span className="text-rose-600 dark:text-rose-400">{lcStats.stats.hardSolved}H</span>
                </div>
                {lcStats.stats.totalSolved > 0 && (
                  <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden flex mt-2">
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${(lcStats.stats.easySolved / lcStats.stats.totalSolved) * 100}%` }}
                    />
                    <div
                      className="bg-amber-500 h-full"
                      style={{ width: `${(lcStats.stats.mediumSolved / lcStats.stats.totalSolved) * 100}%` }}
                    />
                    <div
                      className="bg-rose-500 h-full"
                      style={{ width: `${(lcStats.stats.hardSolved / lcStats.stats.totalSolved) * 100}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-secondary/40 border" style={{ borderColor: "var(--border)" }}>
                <span className="text-[11px] text-muted-foreground block">Contest Rating</span>
                <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-0.5 block">
                  {lcStats.contest ? lcStats.contest.rating : "Unrated"}
                </span>
                <span className="text-[10px] text-muted-foreground mt-1 block">
                  {lcStats.contest
                    ? `Top ${lcStats.contest.topPercentage}% • ${lcStats.contest.attendedContestsCount} contests`
                    : "No contest history"}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-secondary/40 border" style={{ borderColor: "var(--border)" }}>
                <span className="text-[11px] text-muted-foreground block">Activity &amp; Streak</span>
                <span className="text-xl font-black text-amber-600 dark:text-amber-400 mt-0.5 flex items-center gap-1">
                  <Flame className="w-4 h-4" /> {lcStats.profile.streak}d
                </span>
                <span className="text-[10px] text-muted-foreground mt-1 block">
                  {lcStats.profile.totalActiveDays} active days
                </span>
              </div>
            </div>

            {/* Top Algorithmic Tags */}
            {lcStats.topTags.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-foreground block">
                  Top Algorithmic Tags Analyzed
                </span>
                <div className="flex flex-wrap gap-2">
                  {lcStats.topTags.map((tag) => (
                    <span
                      key={tag.tagName}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-xl bg-secondary text-foreground border"
                      style={{ borderColor: "var(--border)" }}
                    >
                      {tag.tagName}{" "}
                      <span className="text-amber-600 dark:text-amber-400 font-bold">
                        ({tag.problemsSolved})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Accepted Submissions */}
            {lcStats.recentSubmissions.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground">
                    Recent Accepted LeetCode Submissions
                  </span>
                  <button
                    type="button"
                    onClick={handleImportAllLeetCodeSubmissions}
                    className="px-3 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> Import All New
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {lcStats.recentSubmissions.map((sub) => {
                    const isTracked = problems.some(
                      (p) => p.problem_url.replace(/\/+$/, "") === sub.url.replace(/\/+$/, "")
                    );

                    return (
                      <div
                        key={sub.id}
                        className="p-2.5 rounded-xl border bg-background flex items-center justify-between gap-2 text-xs"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <a
                          href={sub.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-foreground hover:text-indigo-600 truncate flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="truncate">{sub.title}</span>
                        </a>
                        {isTracked ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                            Tracked
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleImportLeetCodeSubmission(sub)}
                            className="text-[10px] font-bold px-2 py-1 rounded-lg bg-secondary hover:bg-indigo-600 hover:text-white text-foreground transition-colors shrink-0 cursor-pointer"
                          >
                            + Import
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Revision Alert Banner */}
      {revisionNeededCount > 0 && (
        <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-600 dark:text-purple-400 shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">
                {revisionNeededCount} Algorithmic Pattern{revisionNeededCount > 1 ? "s" : ""} Marked for Revision
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                Re-solve tricky edge cases and time-space optimizations to lock in interview readiness.
              </p>
            </div>
          </div>
          <button
            onClick={() => setStatusFilter(statusFilter === "revision_needed" ? "all" : "revision_needed")}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5",
              statusFilter === "revision_needed"
                ? "bg-purple-600 text-white shadow-md hover:bg-purple-700"
                : "bg-background border border-purple-500/40 text-purple-700 dark:text-purple-300 hover:bg-purple-500/10"
            )}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {statusFilter === "revision_needed" ? "Show All Problems" : "Review Marked Problems"}
          </button>
        </div>
      )}

      {/* Pattern Mastery Matrix */}
      {patternStats.length > 0 && (
        <div className="p-5 rounded-3xl bg-card border shadow-sm space-y-3" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-600" />
              <h3 className="text-sm font-bold text-foreground">Pattern Mastery Breakdown</h3>
              <span className="text-[11px] text-muted-foreground">({patternStats.length} topics)</span>
            </div>
            {categoryFilter !== "all" && (
              <button
                onClick={() => setCategoryFilter("all")}
                className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
              >
                Clear pattern filter ({categoryFilter})
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {patternStats.map((stat) => {
              const isSelected = categoryFilter === stat.category;
              return (
                <button
                  key={stat.category}
                  onClick={() => setCategoryFilter(isSelected ? "all" : stat.category)}
                  className={cn(
                    "p-3 rounded-2xl border text-left transition-all hover:scale-[1.02] cursor-pointer flex flex-col justify-between",
                    isSelected
                      ? "bg-cyan-500/10 border-cyan-500 ring-2 ring-cyan-500/20"
                      : "bg-background/60 hover:bg-background border-border/70"
                  )}
                >
                  <div>
                    <span className="text-xs font-bold text-foreground line-clamp-1 block" title={stat.category}>
                      {stat.category}
                    </span>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-1">
                      <span>{stat.solved}/{stat.total} solved</span>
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
                          ? "bg-cyan-500"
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
      )}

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

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border bg-background text-foreground text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Problems List */}
      <div className="space-y-3">
        {filteredProblems.length === 0 ? (
          <div className="text-center py-12 p-6 rounded-3xl bg-card border border-dashed text-muted-foreground" style={{ borderColor: "var(--border)" }}>
            <Code2 className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
            <h4 className="font-bold text-sm text-foreground">No DSA problems match your filters</h4>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Clear your filters or log a new algorithmic problem to track your progress.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setPlatformFilter("all");
                setDifficultyFilter("all");
                setStatusFilter("all");
                setCategoryFilter("all");
              }}
              className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold bg-secondary text-foreground hover:bg-secondary/80 transition-all cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          filteredProblems.map((prob) => {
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
                <button
                  type="button"
                  onClick={() => handleStartFullscreenSolve(prob)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold gradient-brand text-white shadow-sm hover:opacity-95 flex items-center gap-1 cursor-pointer"
                  title="Solve in Proctored Fullscreen Mode"
                >
                  <Maximize2 className="w-3.5 h-3.5" /> Solve
                </button>

                <a
                  href={prob.problem_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
                  title="Open Problem on Platform"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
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
        }))}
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
                    onChange={(e) => setForm({ ...form, platform: e.target.value as DsaPlatform })}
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
                    onChange={(e) => setForm({ ...form, difficulty: e.target.value as DsaDifficulty })}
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
                    onChange={(e) => setForm({ ...form, status: e.target.value as DsaStatus })}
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

      {/* PROCTORED FULLSCREEN DSA SOLVE WORKSPACE */}
      {solvingProblem && (
        <div
          className="fixed inset-0 z-[100] bg-white dark:bg-zinc-950 flex flex-col select-none overflow-hidden"
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Proctoring Top Bar */}
          <div className="px-4 sm:px-6 py-3 border-b bg-card flex flex-wrap items-center justify-between gap-3" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center gap-3 min-w-0">
              <div className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold flex items-center gap-1.5 shrink-0">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>
                  {isFullscreenActive
                    ? "Fullscreen Proctoring Active"
                    : nativeFullscreenUnsupported
                    ? "Full-Viewport Proctored Mode"
                    : "Fullscreen Exited"}
                </span>
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-foreground truncate">
                  {solvingProblem.title}
                </h3>
                <span className="text-[11px] text-muted-foreground">
                  {solvingProblem.platform} • {solvingProblem.category} • {solvingProblem.difficulty}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="px-3 py-1.5 rounded-xl bg-secondary text-foreground font-mono text-xs font-bold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                <span>{formatDuration(solveSeconds)}</span>
              </div>

              {(tabSwitchCount > 0 || fullscreenExitCount > 0) && (
                <div className="px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-[11px] font-bold">
                  Warnings: {tabSwitchCount} Tab Switch • {fullscreenExitCount} FS Exit
                </div>
              )}

              <button
                type="button"
                onClick={() => handleFinishFullscreenSolve()}
                className="px-3 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold cursor-pointer"
              >
                Exit Session
              </button>
            </div>
          </div>

          {/* Blocking Overlay on Fullscreen Exit, External Window/Browser Switch, or 3-Strike Invalidation */}
          {((fullscreenBlockedByExit && !isFullscreenActive) || focusLostOverlay || sessionInvalidated) && (
            <div className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
              <div className="max-w-md w-full p-6 sm:p-8 rounded-3xl bg-card border shadow-2xl text-center space-y-4" style={{ borderColor: "var(--border)" }}>
                <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-6 h-6" />
                </div>

                {sessionInvalidated ? (
                  <>
                    <h3 className="text-lg font-extrabold text-rose-600 dark:text-rose-400">
                      Attempt Invalidated (3 Proctoring Violations)
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Recorded {tabSwitchCount} tab/window switch{tabSwitchCount === 1 ? "" : "es"} and {fullscreenExitCount} fullscreen exit{fullscreenExitCount === 1 ? "" : "s"}. This attempt cannot be marked as solved.
                    </p>
                    <div className="flex items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => handleFinishFullscreenSolve()}
                        className="px-4 py-2.5 rounded-xl bg-secondary text-foreground text-xs font-semibold cursor-pointer"
                      >
                        Exit Session
                      </button>
                      <button
                        type="button"
                        onClick={() => solvingProblem && handleStartFullscreenSolve(solvingProblem)}
                        className="px-5 py-2.5 rounded-xl gradient-brand text-white text-xs font-bold shadow cursor-pointer flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Restart Clean Session
                      </button>
                    </div>
                  </>
                ) : focusLostOverlay ? (
                  <>
                    <h3 className="text-lg font-extrabold text-foreground">
                      Focus Lost — External Window Detected
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Switching to another browser or application is not allowed during proctored solving. Warning {totalViolations} of 3 ({3 - totalViolations} remaining before attempt invalidation).
                    </p>
                    <div className="flex items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => handleFinishFullscreenSolve()}
                        className="px-4 py-2.5 rounded-xl bg-secondary text-foreground text-xs font-semibold cursor-pointer"
                      >
                        End Session
                      </button>
                      <button
                        type="button"
                        onClick={handleResumeProctoredSession}
                        className="px-5 py-2.5 rounded-xl gradient-brand text-white text-xs font-bold shadow cursor-pointer flex items-center gap-1.5"
                      >
                        <Maximize2 className="w-3.5 h-3.5" /> Resume Proctored Session
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="text-lg font-extrabold text-foreground">
                      Fullscreen Required to Prevent Cheating
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      You exited fullscreen mode. Warning {totalViolations} of 3 ({3 - totalViolations} remaining before attempt invalidation).
                    </p>
                    <div className="flex items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => handleFinishFullscreenSolve()}
                        className="px-4 py-2.5 rounded-xl bg-secondary text-foreground text-xs font-semibold cursor-pointer"
                      >
                        End Session
                      </button>
                      <button
                        type="button"
                        onClick={requestEnterFullscreen}
                        className="px-5 py-2.5 rounded-xl gradient-brand text-white text-xs font-bold shadow cursor-pointer flex items-center gap-1.5"
                      >
                        <Maximize2 className="w-3.5 h-3.5" /> Re-enter Fullscreen
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Split Solve Workspace */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 sm:p-6 overflow-y-auto">
            {/* Left Problem Guide */}
            <div className="lg:col-span-4 p-5 rounded-3xl bg-card border space-y-4 flex flex-col justify-between" style={{ borderColor: "var(--border)" }}>
              <div className="space-y-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Proctored Focus Guidelines
                  </span>
                  <ul className="mt-2 space-y-2 text-xs text-muted-foreground">
                    <li>• Stay in Fullscreen mode until you finish solving.</li>
                    <li>• Copy-paste into the code pad is disabled to prevent cheating.</li>
                    <li>• Tab switches and window focus loss are monitored and logged.</li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-2xl bg-secondary/40 border space-y-1.5" style={{ borderColor: "var(--border)" }}>
                  <span className="text-xs font-bold text-foreground block">Pattern &amp; Hint</span>
                  <p className="text-xs text-muted-foreground">
                    Category: <strong>{solvingProblem.category}</strong>
                  </p>
                  {solvingProblem.notes && (
                    <p className="text-xs text-muted-foreground italic pt-1">
                      Saved Note: {solvingProblem.notes}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-foreground">
                    Time &amp; Space Complexity / Approach Notes
                  </label>
                  <textarea
                    rows={4}
                    value={solveNotes}
                    onChange={(e) => setSolveNotes(e.target.value)}
                    placeholder="e.g., O(N) time, O(N) space using single-pass hash map..."
                    className="w-full p-3 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 select-text"
                    style={{ borderColor: "var(--border)" }}
                  />
                </div>
              </div>

              <div className="pt-3 border-t text-[11px] text-muted-foreground" style={{ borderColor: "var(--border)" }}>
                Problem URL:{" "}
                <span className="font-mono text-foreground break-all">{solvingProblem.problem_url}</span>
              </div>
            </div>

            {/* Right Code Scratchpad */}
            <div className="lg:col-span-8 p-5 rounded-3xl bg-card border flex flex-col space-y-3" style={{ borderColor: "var(--border)" }}>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-bold text-foreground">Solution Scratchpad (Anti-Paste Protected)</span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={solveLanguage}
                    onChange={(e) => {
                      const nextLang = e.target.value as "javascript" | "cpp" | "python" | "java" | "typescript";
                      if (solvingProblem) {
                        saveDraft(solvingProblem.id, solveLanguage, solveCode);
                        setSolveCode(getSavedDraft(solvingProblem.id, nextLang) ?? buildStarterCode(solvingProblem, nextLang));
                      }
                      setSolveLanguage(nextLang);
                      setRunOutput([]);
                    }}
                    className="px-3 py-1.5 rounded-xl border bg-background text-foreground text-xs font-semibold"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <option value="javascript">JavaScript (Runnable)</option>
                    <option value="cpp">C++ (Runnable)</option>
                    <option value="python">Python 3 (Runnable)</option>
                    <option value="java">Java (Runnable)</option>
                    <option value="typescript">TypeScript</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowTestCases((prev) => !prev)}
                    className="px-3 py-1.5 rounded-xl border bg-secondary/60 hover:bg-secondary text-foreground text-xs font-semibold cursor-pointer"
                    style={{ borderColor: "var(--border)" }}
                  >
                    Test Cases ({testCases.length})
                  </button>
                  <button
                    type="button"
                    onClick={handleRunCode}
                    disabled={isRunningCode}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" /> {isRunningCode ? "Running..." : "Run Code"}
                  </button>
                </div>
              </div>

              {pasteWarning && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center justify-between">
                  <span>Paste blocked: Please type your solution manually in proctored mode.</span>
                  <button type="button" onClick={() => setPasteWarning(false)} className="underline text-[11px] cursor-pointer">
                    Dismiss
                  </button>
                </div>
              )}

              <textarea
                value={solveCode}
                onChange={(e) => {
                  const val = e.target.value;
                  setSolveCode(val);
                  if (solvingProblem) saveDraft(solvingProblem.id, solveLanguage, val);
                }}
                onPaste={(e) => {
                  e.preventDefault();
                  setPasteWarning(true);
                }}
                spellCheck={false}
                className="flex-1 min-h-[240px] w-full p-4 rounded-2xl border bg-background text-foreground font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 select-text resize-none"
                style={{ borderColor: "var(--border)" }}
              />

              {/* Custom Stdin for Compiled / Script Languages */}
              {(solveLanguage === "cpp" || solveLanguage === "python" || solveLanguage === "java") && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">
                    Standard Input (stdin, optional)
                  </label>
                  <textarea
                    value={runStdin}
                    onChange={(e) => setRunStdin(e.target.value)}
                    rows={2}
                    placeholder="Optional input for stdin / Scanner / cin..."
                    spellCheck={false}
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                    style={{ borderColor: "var(--border)" }}
                  />
                </div>
              )}

              {/* Custom Test Cases Runner */}
              {showTestCases && (
                <div className="p-3.5 rounded-2xl bg-secondary/40 border space-y-2.5 max-h-56 overflow-y-auto" style={{ borderColor: "var(--border)" }}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-muted-foreground">
                      Custom Test Cases
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setTestCases((prev) => [
                            ...prev,
                            { id: `tc-${Date.now()}`, input: "", expected: "" },
                          ])
                        }
                        className="px-2.5 py-1 rounded-lg border bg-card text-foreground text-[11px] font-semibold hover:bg-secondary cursor-pointer"
                        style={{ borderColor: "var(--border)" }}
                      >
                        + Add Case
                      </button>
                      <button
                        type="button"
                        onClick={handleRunTestCases}
                        disabled={isRunningTests}
                        className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                      >
                        {isRunningTests ? "Testing..." : "Run All Tests"}
                      </button>
                    </div>
                  </div>

                  {testCases.map((tc, idx) => (
                    <div key={tc.id} className="p-2.5 rounded-xl bg-card border space-y-2" style={{ borderColor: "var(--border)" }}>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-foreground">Case #{idx + 1}</span>
                        <div className="flex items-center gap-2">
                          {tc.passed !== undefined && (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                tc.passed
                                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                  : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                              }`}
                            >
                              {tc.passed ? "PASS" : "FAIL"}
                            </span>
                          )}
                          {testCases.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setTestCases((prev) => prev.filter((item) => item.id !== tc.id))}
                              className="text-[10px] text-rose-500 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={tc.input}
                          onChange={(e) =>
                            setTestCases((prev) =>
                              prev.map((item) => (item.id === tc.id ? { ...item, input: e.target.value } : item))
                            )
                          }
                          placeholder="Input (stdin)"
                          className="px-2.5 py-1.5 rounded-lg border bg-background text-foreground font-mono text-[11px]"
                          style={{ borderColor: "var(--border)" }}
                        />
                        <input
                          type="text"
                          value={tc.expected}
                          onChange={(e) =>
                            setTestCases((prev) =>
                              prev.map((item) => (item.id === tc.id ? { ...item, expected: e.target.value } : item))
                            )
                          }
                          placeholder="Expected stdout"
                          className="px-2.5 py-1.5 rounded-lg border bg-background text-foreground font-mono text-[11px]"
                          style={{ borderColor: "var(--border)" }}
                        />
                      </div>
                      {tc.actual !== undefined && (
                        <div className="text-[11px] font-mono text-muted-foreground">
                          Actual: <span className="text-foreground">{tc.actual}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Sandbox Execution Console */}
              {runOutput.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-secondary/50 border font-mono text-xs space-y-1 max-h-36 overflow-y-auto" style={{ borderColor: "var(--border)" }}>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-muted-foreground mb-1">
                    <Terminal className="w-3 h-3" /> Sandbox Console Output
                  </div>
                  {runOutput.map((line, i) => (
                    <div key={i} className="text-foreground whitespace-pre-wrap">
                      {line}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  type="button"
                  onClick={() => handleFinishFullscreenSolve("revision_needed")}
                  className="px-4 py-2.5 rounded-xl bg-purple-600/15 text-purple-700 dark:text-purple-300 border border-purple-500/30 font-bold text-xs hover:bg-purple-600/25 cursor-pointer flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Mark Needs Revision
                </button>
                <button
                  type="button"
                  onClick={() => handleFinishFullscreenSolve("solved")}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Save &amp; Mark Solved
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
