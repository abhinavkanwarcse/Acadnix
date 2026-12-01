"use client";

import React, { useState, useRef } from "react";
import {
  FolderOpen,
  Search,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Download,
  Trash2,
  Tag,
  Upload,
  X,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import { StudyResource, ResourceCategory, Course } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export default function StudyResourcesPage() {
  const [resources, setResources] = useState<StudyResource[]>(() => DataStore.getResources());
  const [courses, setCourses] = useState<Course[]>(() => DataStore.getCourses());
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  // Modal
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    title: "",
    category: "notes" as ResourceCategory,
    course_id: "",
    external_link: "",
    description: "",
    file_type: "application/pdf",
  });

  const loadData = () => {
    setResources(DataStore.getResources());
    setCourses(DataStore.getCourses());
  };

  const handleToggleBookmark = (id: string) => {
    DataStore.toggleBookmarkResource(id);
    loadData();
  };

  const handleDeleteResource = (id: string) => {
    if (confirm("Are you sure you want to delete this resource?")) {
      DataStore.deleteResource(id);
      loadData();
    }
  };

  const handleSaveResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) return;

    // Simulate upload progress for realistic micro-interaction
    setUploadProgress(15);
    const localFileUrl = selectedFile ? URL.createObjectURL(selectedFile) : null;
    const fileSize = selectedFile ? selectedFile.size : 2400000;
    const fileType = selectedFile ? selectedFile.type || "application/pdf" : formData.file_type;

    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev === null) return 100;
        if (prev >= 90) {
          clearInterval(interval);
          setTimeout(() => {
            DataStore.saveResource({
              title: formData.title,
              category: formData.category,
              course_id: formData.course_id || null,
              topic_id: null,
              external_link: formData.external_link || null,
              file_url: formData.external_link ? null : (localFileUrl || "/docs/sample-study-material.pdf"),
              file_type: formData.external_link ? "link" : fileType,
              file_size_bytes: formData.external_link ? null : fileSize,
              description: formData.description || null,
            });
            setUploadProgress(null);
            setUploadModalOpen(false);
            setSelectedFile(null);
            setFormData({
              title: "",
              category: "notes",
              course_id: "",
              external_link: "",
              description: "",
              file_type: "application/pdf",
            });
            loadData();
          }, 300);
          return 100;
        }
        return prev + 25;
      });
    }, 120);
  };

  const categoryLabels: Record<ResourceCategory, { label: string; color: string }> = {
    notes: { label: "Lecture Notes", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
    pyq: { label: "Previous Year (PYQ)", color: "bg-purple-500/10 text-purple-600 dark:text-purple-400" },
    lab_manual: { label: "Lab Manual", color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
    viva: { label: "Viva Questions", color: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
    assignment: { label: "Assignment", color: "bg-rose-500/10 text-rose-600 dark:text-rose-400" },
    external_link: { label: "Web Resource", color: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400" },
  };

  const filteredResources = resources.filter((res) => {
    const matchesSearch =
      res.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (res.description && res.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === "all" || res.category === categoryFilter;
    const matchesCourse = courseFilter === "all" || res.course_id === courseFilter;
    const matchesBookmark = !onlyBookmarked || res.is_bookmarked;
    return matchesSearch && matchesCategory && matchesCourse && matchesBookmark;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Academic Study Resources
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Organize lecture notes, previous year question papers, lab manuals, and web links.
          </p>
        </div>
        <button
          onClick={() => setUploadModalOpen(true)}
          className="px-4 py-2.5 rounded-xl gradient-brand text-white font-semibold text-sm shadow-md hover:opacity-95 transition-all flex items-center gap-2 self-start cursor-pointer"
        >
          <Upload className="w-4 h-4" /> Add Resource / Document
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-card border shadow-sm space-y-3" style={{ borderColor: "var(--border)" }}>
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by document title, topic, or keyword..."
              className="w-full px-3.5 py-2 pl-9 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              style={{ borderColor: "var(--border)" }}
            />
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          </div>

          {/* Course Dropdown Filter */}
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border bg-background text-foreground text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            style={{ borderColor: "var(--border)" }}
          >
            <option value="all">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>

          {/* Bookmarked Filter Pill */}
          <button
            onClick={() => setOnlyBookmarked(!onlyBookmarked)}
            className={cn(
              "px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0",
              onlyBookmarked
                ? "bg-amber-500 text-white shadow-sm"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            )}
          >
            <Bookmark className="w-3.5 h-3.5" /> Bookmarked Only
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none pt-1 border-t" style={{ borderColor: "var(--border)" }}>
          <button
            onClick={() => setCategoryFilter("all")}
            className={cn(
              "px-3 py-1 rounded-xl text-xs font-semibold transition-colors shrink-0",
              categoryFilter === "all"
                ? "bg-foreground text-background"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            )}
          >
            All Categories ({resources.length})
          </button>
          {Object.entries(categoryLabels).map(([catKey, { label }]) => {
            const count = resources.filter((r) => r.category === catKey).length;
            return (
              <button
                key={catKey}
                onClick={() => setCategoryFilter(catKey)}
                className={cn(
                  "px-3 py-1 rounded-xl text-xs font-semibold transition-colors shrink-0",
                  categoryFilter === catKey
                    ? "bg-indigo-600 text-white"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Resources Cards Grid */}
      {filteredResources.length === 0 ? (
        <div className="text-center py-16 bg-card border rounded-3xl" style={{ borderColor: "var(--border)" }}>
          <FolderOpen className="w-12 h-12 text-muted-foreground mx-auto mb-2 opacity-40" />
          <h4 className="text-base font-semibold text-foreground">No Resources Found</h4>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {searchQuery || categoryFilter !== "all" || courseFilter !== "all"
              ? "No items match your active filters. Try resetting them."
              : "Upload notes, previous exam papers, or save useful study links for easy access."}
          </p>
          <button
            onClick={() => setUploadModalOpen(true)}
            className="mt-4 px-4 py-2 rounded-xl gradient-brand text-white font-semibold text-xs shadow"
          >
            Add First Resource
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredResources.map((res) => {
            const course = courses.find((c) => c.id === res.course_id);
            const badge = categoryLabels[res.category] || { label: res.category, color: "bg-secondary text-foreground" };

            return (
              <div
                key={res.id}
                className="p-5 rounded-2xl bg-card border shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
                style={{ borderColor: "var(--border)" }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full", badge.color)}>
                      {badge.label}
                    </span>
                    <button
                      onClick={() => handleToggleBookmark(res.id)}
                      className="p-1 rounded-lg text-muted-foreground hover:text-amber-500 transition-colors"
                      title={res.is_bookmarked ? "Remove Bookmark" : "Bookmark Resource"}
                    >
                      {res.is_bookmarked ? (
                        <BookmarkCheck className="w-4 h-4 text-amber-500 fill-amber-500" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <h4 className="font-bold text-sm text-foreground group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2">
                    {res.title}
                  </h4>

                  {res.description && (
                    <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">
                      {res.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t flex items-center justify-between text-xs text-muted-foreground" style={{ borderColor: "var(--border)" }}>
                  <div className="flex items-center gap-1.5 font-medium truncate max-w-[150px]">
                    <Tag className="w-3 h-3 text-indigo-500 shrink-0" />
                    <span className="truncate">{course ? course.code : "General"}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    {res.external_link ? (
                      <a
                        href={res.external_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground font-semibold text-[11px] flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" /> Visit
                      </a>
                    ) : res.file_url && !res.file_url.startsWith("/docs/") ? (
                      <a
                        href={res.file_url}
                        download={res.title}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 font-semibold text-[11px] flex items-center gap-1 hover:bg-indigo-100"
                      >
                        <Download className="w-3 h-3" /> Download
                      </a>
                    ) : (
                      <button
                        onClick={() => {
                          const content = `# ${res.title}\n\nCategory: ${badge.label}\nCourse: ${course ? `${course.code} — ${course.name}` : "General"}\n\n## Summary & Study Notes\n${res.description || "Curated Acadnix study material."}\n`;
                          const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `${res.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                          URL.revokeObjectURL(url);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 font-semibold text-[11px] flex items-center gap-1 hover:bg-indigo-100 cursor-pointer"
                      >
                        <Download className="w-3 h-3" /> Download
                      </button>
                    )}

                    <button
                      onClick={() => handleDeleteResource(res.id)}
                      className="p-1 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* UPLOAD MODAL */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-card border rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--border)" }}>
              <h3 className="font-bold text-base text-foreground">
                Add Academic Resource
              </h3>
              <button
                onClick={() => setUploadModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveResource} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Resource Title
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Computer Networks Midterm Solved PYQ"
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as ResourceCategory })}
                    className="w-full px-3 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <option value="notes">Notes / PDF</option>
                    <option value="pyq">Previous Year Questions</option>
                    <option value="lab_manual">Lab Manual</option>
                    <option value="viva">Viva Cheat Sheet</option>
                    <option value="assignment">Assignment</option>
                    <option value="external_link">External Web Link</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Related Course
                  </label>
                  <select
                    value={formData.course_id}
                    onChange={(e) => setFormData({ ...formData, course_id: e.target.value })}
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
              </div>

              {formData.category === "external_link" ? (
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Web URL
                  </label>
                  <input
                    type="url"
                    required
                    value={formData.external_link}
                    onChange={(e) => setFormData({ ...formData, external_link: e.target.value })}
                    placeholder="https://example.com/study-material"
                    className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ borderColor: "var(--border)" }}
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Attach Document / File
                  </label>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.txt,image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setSelectedFile(file);
                        if (!formData.title) {
                          setFormData((prev) => ({ ...prev, title: file.name.replace(/\.[^/.]+$/, "") }));
                        }
                      }
                    }}
                  />
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border border-dashed rounded-xl p-4 text-center bg-secondary/30 hover:bg-secondary/50 cursor-pointer transition-colors"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <Upload className="w-6 h-6 text-indigo-500 mx-auto mb-1" />
                    <span className="text-xs font-semibold text-foreground block">
                      {selectedFile ? selectedFile.name : "Choose PDF, DOCX, or Image"}
                    </span>
                    <span className="text-[10px] text-muted-foreground block mt-0.5">
                      {selectedFile ? `${Math.round(selectedFile.size / 1024)} KB attached` : "Max file size: 25MB (Local & Cloud Storage)"}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Optional Description
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Summary of what this document covers..."
                  className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>

              {uploadProgress !== null && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs font-medium text-foreground">
                    <span>Uploading document...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-indigo-600 h-full rounded-full transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t" style={{ borderColor: "var(--border)" }}>
                <button
                  type="button"
                  disabled={uploadProgress !== null}
                  onClick={() => setUploadModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-secondary text-foreground text-xs font-semibold hover:bg-secondary/80"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadProgress !== null}
                  className="px-4 py-2 rounded-xl gradient-brand text-white text-xs font-semibold shadow hover:opacity-95"
                >
                  Save Resource
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
