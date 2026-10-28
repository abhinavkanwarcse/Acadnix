"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  UserCheck,
  Save,
  Globe,
  Share2,
  ExternalLink,
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  Lock,
  Layers,
  GraduationCap,
  FolderGit2,
  Award,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import { Portfolio } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export default function PortfolioBuilderPage() {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [saved, setSaved] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Form State
  const [slug, setSlug] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");

  // Projects State
  const [projects, setProjects] = useState<any[]>([]);
  const [newProject, setNewProject] = useState({
    title: "",
    description: "",
    technologies: "",
    github_url: "",
    live_url: "",
  });

  // Skills
  const [skillsText, setSkillsText] = useState("");

  useEffect(() => {
    const p = DataStore.getPortfolio();
    setPortfolio(p);
    setSlug(p.slug);
    setIsPublic(p.is_public);
    setHeadline(p.headline);
    setBio(p.bio);
    setProjects(p.projects || []);
    // Flatten skills to comma string
    const allSkills = p.skills.flatMap((s) => s.items).join(", ");
    setSkillsText(allSkills);
  }, []);

  const handleSavePortfolio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;

    // Format skills
    const items = skillsText.split(",").map((s) => s.trim()).filter(Boolean);
    const updated = DataStore.updatePortfolio({
      slug,
      is_public: isPublic,
      headline,
      bio,
      projects,
      skills: [{ category: "Core Technologies", items }],
    });

    setPortfolio(updated);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleAddProject = () => {
    if (!newProject.title) return;
    const item = {
      title: newProject.title,
      description: newProject.description,
      technologies: newProject.technologies.split(",").map((t) => t.trim()).filter(Boolean),
      github_url: newProject.github_url || undefined,
      live_url: newProject.live_url || undefined,
    };
    setProjects([...projects, item]);
    setNewProject({
      title: "",
      description: "",
      technologies: "",
      github_url: "",
      live_url: "",
    });
  };

  const handleRemoveProject = (idx: number) => {
    setProjects(projects.filter((_, i) => i !== idx));
  };

  const handleCopyPublicLink = () => {
    const url = `${window.location.origin}/p/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-indigo-600" /> Student Portfolio Builder
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Organize engineering projects, verified technical skills, and share your public developer profile.
          </p>
        </div>

        {/* Public Share Link Control */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {isPublic ? (
            <button
              onClick={handleCopyPublicLink}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-xs shadow hover:bg-emerald-500 transition-colors flex items-center gap-1.5"
            >
              {copiedLink ? <CheckCircle2 className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              <span>{copiedLink ? "Link Copied!" : "Share Public Portfolio"}</span>
            </button>
          ) : (
            <span className="text-xs text-muted-foreground flex items-center gap-1.5 bg-secondary px-3 py-2 rounded-xl">
              <Lock className="w-3.5 h-3.5" /> Private (Publish below)
            </span>
          )}

          {isPublic && (
            <Link
              href={`/p/${slug}`}
              target="_blank"
              className="p-2.5 rounded-xl border bg-card hover:bg-secondary text-foreground text-xs"
              title="Open public preview"
            >
              <ExternalLink className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {saved && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>Portfolio details saved successfully!</span>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSavePortfolio} className="space-y-6">
        {/* Visibility & Custom Slug */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="font-bold text-base text-foreground flex items-center gap-2">
            <Globe className="w-4 h-4 text-indigo-600" /> Web Visibility & Custom URL Slug
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Portfolio Public Slug
              </label>
              <div className="flex items-center">
                <span className="px-3 py-2.5 bg-secondary border border-r-0 rounded-l-xl text-xs text-muted-foreground font-mono">
                  /p/
                </span>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                  className="w-full px-3 py-2.5 rounded-r-xl border bg-background text-foreground text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ borderColor: "var(--border)" }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Publish Status
              </label>
              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="publishToggle"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded border"
                />
                <label htmlFor="publishToggle" className="text-xs font-medium text-foreground cursor-pointer">
                  Make Portfolio Public (Shareable link accessible to recruiters)
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Bio & Headline */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="font-bold text-base text-foreground flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" /> Headline & Student Bio
          </h3>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Professional Headline
            </label>
            <input
              type="text"
              required
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g., Computer Science Undergraduate | Full-Stack & Systems Enthusiast"
              className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              About You / Student Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Summary of engineering interests, coding journey, and career aspirations..."
              className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Skills (Comma-separated)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="C++, TypeScript, React, Next.js, Node.js, PostgreSQL, Docker, Git"
              className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            />
          </div>
        </div>

        {/* Projects Section */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="font-bold text-base text-foreground flex items-center gap-2">
            <FolderGit2 className="w-4 h-4 text-indigo-600" /> Featured Engineering Projects
          </h3>

          <div className="space-y-3">
            {projects.map((proj, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl border bg-background flex items-start justify-between gap-3"
                style={{ borderColor: "var(--border)" }}
              >
                <div>
                  <h4 className="font-bold text-sm text-foreground">
                    {proj.title}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    {proj.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {proj.technologies?.map((tech: string, tIdx: number) => (
                      <span key={tIdx} className="text-[10px] font-semibold px-2 py-0.5 rounded bg-secondary text-foreground">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveProject(idx)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Add Project Sub-Form */}
          <div className="p-4 rounded-2xl bg-secondary/30 border border-dashed space-y-3" style={{ borderColor: "var(--border)" }}>
            <span className="text-xs font-bold text-foreground block">
              + Add Another Project
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Project Title"
                value={newProject.title}
                onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                className="px-3.5 py-2 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                style={{ borderColor: "var(--border)" }}
              />
              <input
                type="text"
                placeholder="Technologies (comma-separated, e.g. React, Go, Docker)"
                value={newProject.technologies}
                onChange={(e) => setNewProject({ ...newProject, technologies: e.target.value })}
                className="px-3.5 py-2 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                style={{ borderColor: "var(--border)" }}
              />
            </div>
            <textarea
              rows={2}
              placeholder="Short description of what the project does and key engineering decisions..."
              value={newProject.description}
              onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ borderColor: "var(--border)" }}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="url"
                placeholder="GitHub Repo URL (Optional)"
                value={newProject.github_url}
                onChange={(e) => setNewProject({ ...newProject, github_url: e.target.value })}
                className="px-3.5 py-2 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                style={{ borderColor: "var(--border)" }}
              />
              <input
                type="url"
                placeholder="Live Demo URL (Optional)"
                value={newProject.live_url}
                onChange={(e) => setNewProject({ ...newProject, live_url: e.target.value })}
                className="px-3.5 py-2 rounded-xl border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                style={{ borderColor: "var(--border)" }}
              />
            </div>
            <button
              type="button"
              onClick={handleAddProject}
              className="px-4 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground font-semibold text-xs transition-colors"
            >
              Add Project to List
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl gradient-brand text-white font-semibold text-sm shadow hover:opacity-95 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save Portfolio Changes
          </button>
        </div>
      </form>
    </div>
  );
}
