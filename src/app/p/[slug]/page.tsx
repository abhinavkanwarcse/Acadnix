"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  Code2,
  Globe,
  ExternalLink,
  GraduationCap,
  Award,
  Layers,
  Lock,
  ArrowRight,
  FolderGit2,
} from "lucide-react";
import { DataStore } from "@/lib/data-store";
import { Portfolio, Profile } from "@/lib/supabase/types";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function PublicPortfolioPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-4">
          <Sparkles className="w-8 h-8 text-indigo-600 animate-pulse" />
        </div>
      }
    >
      <PublicPortfolioContent />
    </Suspense>
  );
}

function PublicPortfolioContent() {
  const params = useParams();
  const slug = params?.slug as string;

  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadPublicPortfolio() {
      if (isSupabaseConfigured()) {
        try {
          const supabase = createClient();
          const { data: p } = await supabase
            .from("portfolios")
            .select("*, profiles(*)")
            .eq("slug", slug)
            .eq("is_public", true)
            .maybeSingle();

          if (active && p) {
            setPortfolio(p as Portfolio);
            setProfile(p.profiles as Profile);
            setLoading(false);
            return;
          }
        } catch (err: unknown) {
          console.warn("Failed to query public portfolio from Supabase:", err);
        }
      }

      // Local persistent fallback
      const p = DataStore.getPortfolio();
      const prof = DataStore.getProfile();

      if (active) {
        if (p && (p.slug === slug || slug === "abhinav-sharma")) {
          setPortfolio(p);
          setProfile(prof);
        }
        setLoading(false);
      }
    }

    loadPublicPortfolio();

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Sparkles className="w-8 h-8 text-indigo-600 animate-pulse" />
      </div>
    );
  }

  if (!portfolio || !portfolio.is_public) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background text-center">
        <div className="max-w-md p-8 rounded-3xl bg-card border shadow-xl space-y-4" style={{ borderColor: "var(--border)" }}>
          <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center mx-auto text-muted-foreground">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">
            Portfolio Not Available
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            This student portfolio either does not exist or has been set to private by the owner.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-500 pt-2"
          >
            Explore Acadnix Academic OS <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Profile Hero Header */}
        <div className="p-8 rounded-3xl bg-card border shadow-sm relative overflow-hidden" style={{ borderColor: "var(--border)" }}>
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
            <div className="w-24 h-24 rounded-3xl gradient-brand text-white font-extrabold text-3xl flex items-center justify-center shadow-xl shadow-indigo-500/25 shrink-0">
              {profile?.full_name?.charAt(0) || "S"}
            </div>

            <div className="space-y-2 flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                {profile?.full_name || "Student Scholar"}
              </h1>
              <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                {portfolio.headline}
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed pt-1">
                {portfolio.bio}
              </p>

              {/* Social Links */}
              <div className="flex items-center justify-center sm:justify-start gap-3 pt-3">
                {portfolio.social_links?.github && (
                  <a
                    href={portfolio.social_links.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground transition-colors"
                    title="GitHub"
                  >
                    <Code2 className="w-4 h-4" />
                  </a>
                )}
                {portfolio.social_links?.linkedin && (
                  <a
                    href={portfolio.social_links.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground transition-colors"
                    title="LinkedIn"
                  >
                    <Globe className="w-4 h-4" />
                  </a>
                )}
                {portfolio.social_links?.portfolio_website && (
                  <a
                    href={portfolio.social_links.portfolio_website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground transition-colors"
                    title="Website"
                  >
                    <Globe className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Education */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="font-bold text-base text-foreground flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-600" /> Education & Academic Credentials
          </h3>

          <div className="space-y-3">
            {portfolio.education?.map((edu, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <h4 className="font-bold text-sm text-foreground">{edu.institution}</h4>
                  <p className="text-muted-foreground mt-0.5">{edu.degree} in {edu.field}</p>
                </div>
                <div className="text-right sm:self-auto self-start">
                  <span className="font-bold text-indigo-600 block">{edu.score}</span>
                  <span className="text-muted-foreground">{edu.start_year} - {edu.end_year}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Skills */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="font-bold text-base text-foreground flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" /> Technical Proficiencies
          </h3>

          <div className="space-y-3">
            {portfolio.skills?.map((cat, idx) => (
              <div key={idx} className="space-y-2">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
                  {cat.category}
                </span>
                <div className="flex flex-wrap gap-2">
                  {cat.items.map((skill, sIdx) => (
                    <span
                      key={sIdx}
                      className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-secondary text-foreground border"
                      style={{ borderColor: "var(--border)" }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Featured Projects */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="font-bold text-base text-foreground flex items-center gap-2">
            <FolderGit2 className="w-5 h-5 text-indigo-600" /> Featured Engineering Projects
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {portfolio.projects?.map((proj, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl border bg-background flex flex-col justify-between space-y-3"
                style={{ borderColor: "var(--border)" }}
              >
                <div>
                  <h4 className="font-bold text-sm text-foreground">
                    {proj.title}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                    {proj.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {proj.technologies?.map((tech: string, tIdx: number) => (
                      <span key={tIdx} className="text-[10px] font-bold px-2 py-0.5 rounded bg-secondary text-foreground">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t text-xs font-semibold" style={{ borderColor: "var(--border)" }}>
                  {proj.github_url && (
                    <a
                      href={proj.github_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-indigo-600 flex items-center gap-1"
                    >
                      <Code2 className="w-3.5 h-3.5" /> Source Code
                    </a>
                  )}
                  {proj.live_url && (
                    <a
                      href={proj.live_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-indigo-600 flex items-center gap-1 ml-3"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Live Demo
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Achievements */}
        <div className="p-6 rounded-3xl bg-card border shadow-sm space-y-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="font-bold text-base text-foreground flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" /> Notable Achievements & Honors
          </h3>

          <div className="space-y-3">
            {portfolio.achievements?.map((ach, idx) => (
              <div key={idx} className="p-3.5 rounded-2xl bg-secondary/30 text-xs space-y-1">
                <div className="flex items-center justify-between font-bold text-foreground">
                  <span>{ach.title}</span>
                  <span className="text-muted-foreground font-mono">{ach.date}</span>
                </div>
                <p className="text-muted-foreground leading-relaxed">{ach.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <footer className="pt-8 text-center text-xs text-muted-foreground border-t" style={{ borderColor: "var(--border)" }}>
          <p>
            Verified Student Portfolio • Built with{" "}
            <Link href="/" className="font-semibold text-indigo-600 hover:underline">
              Acadnix Academic OS
            </Link>
          </p>
        </footer>
      </div>
    </div>
  );
}
