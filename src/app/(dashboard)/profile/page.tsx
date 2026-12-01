"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import {
  User,
  GraduationCap,
  Sparkles,
  Save,
  CheckCircle2,
  Trash2,
  Key,
  Plus,
  X,
  AlertTriangle,
} from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();
  const { profile, updateProfile, deleteAccount, isSupabaseLive } = useAuth();

  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [college, setCollege] = useState(profile?.college || "");
  const [degree, setDegree] = useState(profile?.degree || "B.Tech");
  const [branch, setBranch] = useState(profile?.branch || "");
  const [academicYear, setAcademicYear] = useState(profile?.academic_year || 3);
  const [semester, setSemester] = useState(profile?.semester || 5);
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || "");
  const [learningGoals, setLearningGoals] = useState<string[]>(
    profile?.learning_goals || []
  );
  const [newGoal, setNewGoal] = useState("");

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const handleAddGoal = () => {
    if (newGoal.trim() && !learningGoals.includes(newGoal.trim())) {
      setLearningGoals([...learningGoals, newGoal.trim()]);
      setNewGoal("");
    }
  };

  const handleRemoveGoal = (index: number) => {
    setLearningGoals(learningGoals.filter((_, i) => i !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    await updateProfile({
      full_name: fullName,
      college,
      degree,
      branch,
      academic_year: Number(academicYear),
      semester: Number(semester),
      avatar_url: avatarUrl,
      learning_goals: learningGoals,
    });

    setSaving(false);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  const handleDeleteAccount = async () => {
    await deleteAccount();
    router.push("/login");
  };

  return (
    <div className="space-y-8 max-w-4xl pb-12">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Student Profile & Academic Settings
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your personal information, college details, and target learning milestones.
        </p>
      </div>

      {/* Backend Connection Card */}
      <div className="p-4 rounded-2xl bg-card border shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4" style={{ borderColor: "var(--border)" }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
              Database & Storage Provider:
              {isSupabaseLive ? (
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  Supabase Live Cloud
                </span>
              ) : (
                <span className="text-xs font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-full border border-amber-500/20">
                  Local Browser Persistence (Ready for Supabase)
                </span>
              )}
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isSupabaseLive
                ? "Your academic records and private storage buckets are synced to PostgreSQL with Row-Level Security."
                : "Add your SUPABASE_URL and SUPABASE_ANON_KEY to .env.local to link your remote Supabase project at ₹0 free tier."}
            </p>
          </div>
        </div>
        <div className="text-xs text-muted-foreground bg-secondary px-3 py-1.5 rounded-xl font-mono shrink-0">
          Role: <strong className="text-foreground">{profile?.role || "student"}</strong>
        </div>
      </div>

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>Your profile has been saved successfully!</span>
        </div>
      )}

      {/* Profile Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Basic Personal Info */}
        <div className="p-6 rounded-2xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <User className="w-4 h-4 text-indigo-600" /> Personal Identity
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                style={{ borderColor: "var(--border)" }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">
                Email Address (Account ID)
              </label>
              <input
                type="email"
                value={profile?.email || ""}
                disabled
                className="w-full px-3.5 py-2.5 rounded-xl border bg-secondary/50 text-muted-foreground text-sm cursor-not-allowed"
                style={{ borderColor: "var(--border)" }}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">
              Avatar Image URL
            </label>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              style={{ borderColor: "var(--border)" }}
            />
          </div>
        </div>

        {/* Academic Details */}
        <div className="p-6 rounded-2xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-indigo-600" /> College & Curriculum
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">
                College / University
              </label>
              <input
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                style={{ borderColor: "var(--border)" }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">
                Branch / Specialization
              </label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                style={{ borderColor: "var(--border)" }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">
                Degree Program
              </label>
              <select
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                style={{ borderColor: "var(--border)" }}
              >
                <option value="B.Tech">B.Tech</option>
                <option value="B.E.">B.E.</option>
                <option value="BCA">BCA</option>
                <option value="MCA">MCA</option>
                <option value="M.Tech">M.Tech</option>
                <option value="B.Sc">B.Sc</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">
                Academic Year
              </label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                style={{ borderColor: "var(--border)" }}
              >
                <option value={1}>1st Year</option>
                <option value={2}>2nd Year</option>
                <option value={3}>3rd Year</option>
                <option value={4}>4th Year</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">
                Current Semester
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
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
        </div>

        {/* Academic Goals */}
        <div className="p-6 rounded-2xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" /> Learning Goals & Targets
          </h3>

          <div className="flex gap-2">
            <input
              type="text"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddGoal();
                }
              }}
              placeholder="e.g., Score 9.0+ SGPA, Solve 200 LeetCode problems..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              style={{ borderColor: "var(--border)" }}
            />
            <button
              type="button"
              onClick={handleAddGoal}
              className="px-4 py-2.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-sm font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {learningGoals.map((goal, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 text-xs font-medium"
              >
                {goal}
                <button
                  type="button"
                  onClick={() => handleRemoveGoal(idx)}
                  className="hover:text-indigo-900 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl gradient-brand text-white font-semibold text-sm shadow-md hover:opacity-95 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving Changes..." : "Save Profile"}
          </button>
        </div>
      </form>

      {/* Danger Zone: Account Deletion */}
      <div className="p-6 rounded-2xl bg-destructive/5 border border-destructive/20 space-y-4">
        <h3 className="text-base font-semibold text-destructive flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> Danger Zone: Account & Data Management
        </h3>
        <p className="text-xs text-muted-foreground">
          Deleting your account will purge your courses, tasks, quiz records, and DSA progress from both local storage and the database. This action is permanent and cannot be undone.
        </p>

        {deleteConfirmOpen ? (
          <div className="p-4 rounded-xl bg-background border border-destructive/30 space-y-3">
            <p className="text-xs font-semibold text-destructive">
              Are you sure you want to delete your Acadnix account? All your personal academic data will be wiped immediately.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="px-4 py-2 rounded-xl bg-destructive text-white text-xs font-semibold hover:bg-destructive/90 transition-colors"
              >
                Yes, Delete My Account
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(true)}
            className="px-4 py-2 rounded-xl border border-destructive/30 text-destructive text-xs font-semibold hover:bg-destructive/10 transition-colors flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" /> Request Account & Data Deletion
          </button>
        )}
      </div>
    </div>
  );
}
