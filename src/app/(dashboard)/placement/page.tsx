"use client";

import React, { useState, useEffect } from "react";
import {
  Briefcase,
  Plus,
  CheckCircle2,
  Clock,
  Building2,
  Trash2,
  Edit2,
  Check,
  X,
  Sparkles,
  BookOpen,
  DollarSign,
  TrendingUp,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import {
  PlacementCompany,
  PlacementChecklistItem,
  PlacementStatus,
} from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export default function PlacementPage() {
  const [companies, setCompanies] = useState<PlacementCompany[]>([]);
  const [checklists, setChecklists] = useState<PlacementChecklistItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("all");

  // Modals
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [itemModalOpen, setItemModalOpen] = useState(false);

  // Forms
  const [companyForm, setCompanyForm] = useState({
    name: "",
    target_role: "Software Development Engineer (SDE 1)",
    status: "wishlist" as PlacementStatus,
    package_lpa: 24.0,
    notes: "",
  });

  const [itemForm, setItemForm] = useState({
    category: "technical" as "aptitude" | "technical" | "hr" | "system_design",
    item_text: "",
    company_id: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setCompanies(DataStore.getPlacementCompanies());
    setChecklists(DataStore.getPlacementChecklists());
  };

  const handleToggleChecklist = (id: string) => {
    DataStore.togglePlacementChecklist(id);
    loadData();
  };

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyForm.name) return;

    DataStore.savePlacementCompany(companyForm);
    setCompanyModalOpen(false);
    setCompanyForm({
      name: "",
      target_role: "Software Development Engineer (SDE 1)",
      status: "wishlist",
      package_lpa: 24.0,
      notes: "",
    });
    loadData();
  };

  const handleDeleteCompany = (id: string) => {
    if (confirm("Delete this company from your recruitment pipeline?")) {
      DataStore.deletePlacementCompany(id);
      loadData();
    }
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.item_text) return;

    DataStore.savePlacementChecklist({
      category: itemForm.category,
      item_text: itemForm.item_text,
      company_id: itemForm.company_id || null,
      is_completed: false,
    });

    setItemModalOpen(false);
    setItemForm({
      category: "technical",
      item_text: "",
      company_id: "",
    });
    loadData();
  };

  const completedChecklistCount = checklists.filter((c) => c.is_completed).length;
  const checklistPercent = checklists.length > 0 ? Math.round((completedChecklistCount / checklists.length) * 100) : 0;

  const filteredChecklists = checklists.filter((c) => {
    if (activeCategory === "all") return true;
    return c.category === activeCategory;
  });

  const statusColors: Record<PlacementStatus, string> = {
    wishlist: "bg-secondary text-muted-foreground",
    applied: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20",
    interviewing: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
    offered: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
    rejected: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20",
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-purple-600" /> Placement & Interview OS
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Organize recruitment company pipelines, master core CS interview topics, and track aptitude.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setCompanyModalOpen(true)}
            className="px-4 py-2.5 rounded-xl gradient-brand text-white font-semibold text-xs shadow-md hover:opacity-95 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Building2 className="w-4 h-4" /> Add Company
          </button>
          <button
            onClick={() => setItemModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Checklist Task
          </button>
        </div>
      </div>

      {/* Progress Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-3xl bg-card border shadow-sm" style={{ borderColor: "var(--border)" }}>
        <div>
          <span className="text-xs text-muted-foreground block">Interview Readiness</span>
          <span className="text-2xl font-black text-foreground mt-0.5 block">{checklistPercent}%</span>
          <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden mt-2">
            <div className="bg-purple-600 h-full rounded-full transition-all" style={{ width: `${checklistPercent}%` }} />
          </div>
        </div>
        <div>
          <span className="text-xs text-muted-foreground block">Active Pipelines</span>
          <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-0.5 block">
            {companies.length} Companies
          </span>
          <span className="text-[11px] text-muted-foreground mt-2 block">Tracked applications</span>
        </div>
        <div>
          <span className="text-xs text-muted-foreground block">Interviewing</span>
          <span className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-0.5 block">
            {companies.filter((c) => c.status === "interviewing").length}
          </span>
          <span className="text-[11px] text-muted-foreground mt-2 block">Active technical rounds</span>
        </div>
        <div>
          <span className="text-xs text-muted-foreground block">Offers In Hand</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5 block">
            {companies.filter((c) => c.status === "offered").length}
          </span>
          <span className="text-[11px] text-muted-foreground mt-2 block">Verified selections</span>
        </div>
      </div>

      {/* SECTION 1: COMPANY PIPELINE CARDS */}
      <div className="space-y-4">
        <h3 className="font-bold text-base text-foreground flex items-center gap-2">
          <Building2 className="w-4 h-4 text-indigo-600" /> Target Company Application Pipeline
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {companies.map((company) => (
            <div
              key={company.id}
              className="p-5 rounded-2xl bg-card border shadow-sm flex flex-col justify-between hover:shadow-md transition-all space-y-4"
              style={{ borderColor: "var(--border)" }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full uppercase", statusColors[company.status])}>
                    {company.status}
                  </span>
                  <button
                    onClick={() => handleDeleteCompany(company.id)}
                    className="p-1 rounded-lg text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <h4 className="text-base font-bold text-foreground">
                  {company.name}
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Role: {company.target_role}
                </p>

                {company.package_lpa && (
                  <div className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Package: ₹{company.package_lpa} LPA
                  </div>
                )}

                {company.notes && (
                  <p className="text-xs text-muted-foreground mt-2 italic line-clamp-2 bg-secondary/40 p-2 rounded-xl">
                    {company.notes}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 2: INTERVIEW & APTITUDE CHECKLISTS */}
      <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-5" style={{ borderColor: "var(--border)" }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: "var(--border)" }}>
          <h3 className="font-bold text-base text-foreground flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Placement Preparation Checklists
          </h3>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: "all", label: "All Items" },
              { id: "technical", label: "Core Technical" },
              { id: "aptitude", label: "Quantitative Aptitude" },
              { id: "system_design", label: "System Design" },
              { id: "hr", label: "HR & STAR Method" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveCategory(tab.id)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors shrink-0",
                  activeCategory === tab.id
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredChecklists.map((item) => (
            <div
              key={item.id}
              className={cn(
                "p-3.5 rounded-2xl border bg-background flex items-center justify-between gap-3 hover:bg-secondary/20 transition-colors",
                item.is_completed && "opacity-70 bg-secondary/30"
              )}
              style={{ borderColor: "var(--border)" }}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <button
                  onClick={() => handleToggleChecklist(item.id)}
                  className={cn(
                    "w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer",
                    item.is_completed
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : "border-muted-foreground/40 hover:border-indigo-500 bg-background"
                  )}
                >
                  {item.is_completed && <Check className="w-3.5 h-3.5" />}
                </button>

                <span
                  className={cn(
                    "text-xs sm:text-sm font-semibold text-foreground truncate",
                    item.is_completed && "line-through text-muted-foreground"
                  )}
                >
                  {item.item_text}
                </span>
              </div>

              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary text-muted-foreground uppercase shrink-0">
                {item.category.replace("_", " ")}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ADD COMPANY MODAL */}
      {companyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--border)" }}>
              <h3 className="font-bold text-base text-foreground">
                Add Company to Pipeline
              </h3>
              <button
                onClick={() => setCompanyModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCompany} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  value={companyForm.name}
                  onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                  placeholder="e.g., Google, Amazon, Atlassian..."
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Target Role
                  </label>
                  <input
                    type="text"
                    required
                    value={companyForm.target_role}
                    onChange={(e) => setCompanyForm({ ...companyForm, target_role: e.target.value })}
                    placeholder="e.g., SDE 1"
                    className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Application Status
                  </label>
                  <select
                    value={companyForm.status}
                    onChange={(e) => setCompanyForm({ ...companyForm, status: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <option value="wishlist">Wishlist</option>
                    <option value="applied">Applied</option>
                    <option value="interviewing">Interviewing</option>
                    <option value="offered">Offered</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Package (LPA)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={companyForm.package_lpa}
                  onChange={(e) => setCompanyForm({ ...companyForm, package_lpa: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Preparation Notes
                </label>
                <textarea
                  rows={2}
                  value={companyForm.notes}
                  onChange={(e) => setCompanyForm({ ...companyForm, notes: e.target.value })}
                  placeholder="e.g., Leadership principles focus, graphs & DP rounds..."
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  type="button"
                  onClick={() => setCompanyModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl gradient-brand text-white text-xs font-semibold shadow hover:opacity-95"
                >
                  Save Company
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD CHECKLIST ITEM MODAL */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--border)" }}>
              <h3 className="font-bold text-base text-foreground">
                Add Preparation Checklist Item
              </h3>
              <button
                onClick={() => setItemModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Checklist Task Description
                </label>
                <input
                  type="text"
                  required
                  value={itemForm.item_text}
                  onChange={(e) => setItemForm({ ...itemForm, item_text: e.target.value })}
                  placeholder="e.g., Review Virtual Memory & Paging Numerical Problems"
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Category
                </label>
                <select
                  value={itemForm.category}
                  onChange={(e) => setItemForm({ ...itemForm, category: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                >
                  <option value="technical">Core Technical (OS, DBMS, Networks, OOP)</option>
                  <option value="aptitude">Quantitative & Logical Aptitude</option>
                  <option value="system_design">System Design & Architecture</option>
                  <option value="hr">Behavioral & HR (STAR Method)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl gradient-brand text-white text-xs font-semibold shadow hover:opacity-95"
                >
                  Add Checklist Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
