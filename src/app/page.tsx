"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  GraduationCap,
  Bot,
  Gamepad2,
  Trophy,
  Target,
  Code2,
  Shield,
  Layers,
  LogIn,
  UserPlus,
  Sun,
  Moon,
  Award,
  Check,
  ExternalLink,
  Heart,
  Crown,
  Flame,
  LayoutDashboard,
} from "lucide-react";
import { useTheme } from "@/context/theme-context";
import { useAuth } from "@/context/auth-context";
import { AcadnixLogo } from "@/components/brand/acadnix-logo";
import { Hero3DBackground } from "@/components/landing/hero-3d-background";
import { Acadnix3DStage } from "@/components/landing/acadnix-3d-stage";

type TabType = "academics" | "ai" | "games" | "career" | "portfolio";

export default function LandingPage() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("academics");

  const coreModules = [
    {
      id: "academics",
      label: "Courses & Syllabus OS",
      icon: GraduationCap,
      badge: "Core Academic",
      color: "from-blue-500 to-indigo-600",
      description: "Break complex university subjects into structured units and topics with real-time percentage completion calculation.",
      features: [
        "Dynamic subject & unit breakdown with custom topics",
        "Exact syllabus percentage algorithm tracking progress",
        "Spaced repetition revision tracker with status toggles",
        "Personal PDF and lecture notes repository with tag filters"
      ],
      previewStats: { stat1: "6 Subjects", stat2: "84% Done", stat3: "12 Topics Due" },
    },
    {
      id: "ai",
      label: "AI Study Assistant & Quizzes",
      icon: Bot,
      badge: "Powered by Latest Gemini 3.8 Flash",
      color: "from-indigo-500 to-purple-600",
      description: "Harness Google Gemini AI to demystify complex engineering formulas, generate high-yield revision summaries, and generate instant tests.",
      features: [
        "In-depth concept explainers adapted to your semester level",
        "One-click exam revision flashcard & formula sheet synthesis",
        "Dynamic AI quiz generator directly from your syllabus topics",
        "Instant score analytics and step-by-step solution breakdowns"
      ],
      previewStats: { stat1: "Sub-second AI", stat2: "5 Questions", stat3: "100% Free" },
    },
    {
      id: "games",
      label: "Games Arena & Daily Challenge",
      icon: Trophy,
      badge: "Competitive",
      color: "from-amber-500 to-orange-600",
      description: "Sharpen engineering reflexes with timed competitive games and official daily challenges tied to a live leaderboard.",
      features: [
        "Official Daily Challenge: 3 questions, 10 pts each (Max 30)",
        "Strict 1-attempt rule with server-side anti-cheat verification",
        "Fastest Finger First with 15-second timer & combo multipliers",
        "Quiz Challenge arcade with dynamic lives, streaks & animations"
      ],
      previewStats: { stat1: "Top 3% Rank", stat2: "28/30 Today", stat3: "3x Streak" },
    },
    {
      id: "career",
      label: "GATE, DSA & Placement Hub",
      icon: Target,
      badge: "Career Accelerators",
      color: "from-emerald-500 to-teal-600",
      description: "All-in-one preparation suite for competitive exams and campus placements with structured topic pipelines.",
      features: [
        "Complete GATE CSE & engineering branch subject syllabus tracker",
        "LeetCode / GFG algorithmic problem tracker with difficulty ratings",
        "Placement application kanban pipeline from OA to Offer Letter",
        "Interview rounds logging with CTC and feedback notes"
      ],
      previewStats: { stat1: "150+ DSA Solved", stat2: "GATE 72%", stat3: "4 Interviews" },
    },
    {
      id: "portfolio",
      label: "Public Student Portfolio",
      icon: Award,
      badge: "Shareable Link",
      color: "from-rose-500 to-pink-600",
      description: "Generate a polished, recruiter-ready public portfolio website with a single click at acadnix.com/p/yourname.",
      features: [
        "Showcase academic CGPA, verified skills, and GitHub projects",
        "Display certifications, achievements, and contact handles",
        "Public shareable URL for resumes, LinkedIn, and applications",
        "Full privacy controls to enable or hide your profile at will"
      ],
      previewStats: { stat1: "/p/abhinav", stat2: "Verified", stat3: "Recruiter Ready" },
    },
  ];

  const currentTab = coreModules.find((m) => m.id === activeTab) || coreModules[0];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative selection:bg-indigo-500/20 selection:text-indigo-500 overflow-x-hidden">
      {/* =========================================================================
          BACKGROUND: Interactive 3D Perspective Grid, Neon Orbs & 3D Acadnix Logo
         ========================================================================= */}
      <Hero3DBackground />

      {/* =========================================================================
          STICKY TOP NAVIGATION HEADER
         ========================================================================= */}
      <header className="sticky top-0 z-40 w-full border-b backdrop-blur-xl bg-background/75 transition-all" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          {/* Brand Logo & Creator Attribution */}
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3 group">
              <AcadnixLogo size="lg" className="group-hover:scale-105 transition-transform" />
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 bg-clip-text text-transparent">
                    Acadnix
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                    OS v1.0
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground font-medium hidden sm:inline-block">
                  Your Personal Academic Operating System
                </span>
              </div>
            </Link>

            <div className="hidden lg:flex items-center gap-1.5 ml-4 pl-4 border-l text-xs text-muted-foreground" style={{ borderColor: "var(--border)" }}>
              <Crown className="w-3.5 h-3.5 text-amber-500" />
              <span>Designed by <strong className="text-foreground font-semibold">Abhinav Kanwar</strong></span>
            </div>
          </div>

          {/* Quick Links & CTA Buttons */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-2 sm:p-2.5 rounded-xl border bg-card/60 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              style={{ borderColor: "var(--border)" }}
              aria-label="Toggle theme"
              title={`Switch to ${resolvedTheme === "dark" ? "Light" : "Dark"} mode`}
            >
              {resolvedTheme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            {/* Primary Login Button */}
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-4 py-2 sm:py-2.5 rounded-xl border border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 text-indigo-600 dark:text-indigo-300 font-semibold text-xs sm:text-sm shadow-sm transition-all"
            >
              <LogIn className="w-4 h-4" />
              <span>Login</span>
            </Link>

            {/* Launch / Dashboard Button */}
            <Link
              href={user ? "/dashboard" : "/login?redirect=/dashboard"}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl gradient-brand text-white font-semibold text-xs sm:text-sm shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:opacity-95 transition-all group"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden xs:inline">{user ? "Open Dashboard" : "Get Started"}</span>
              <span className="xs:hidden">Enter</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </header>

      {/* =========================================================================
          HERO SECTION: Colorful Split Hero with Interactive 3D Acadnix Model
         ========================================================================= */}
      <section className="relative z-10 pt-10 pb-16 md:pt-16 md:pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Column: Headline, Description & Vibrant CTAs */}
            <div className="lg:col-span-7 text-center lg:text-left">
              {/* Creator & Platform Tag Badge */}
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-indigo-500/15 via-fuchsia-500/15 to-cyan-500/15 border border-indigo-500/30 shadow-sm mb-6">
                <span className="flex h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
                <span className="text-foreground font-medium">
                  Designed & Engineered by <strong className="bg-gradient-to-r from-indigo-500 to-fuchsia-500 bg-clip-text text-transparent font-bold">Abhinav Kanwar</strong>
                </span>
                <span className="text-muted-foreground hidden sm:inline">•</span>
                <span className="text-muted-foreground hidden sm:flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-500" /> ₹0 Budget OS
                </span>
              </div>

              {/* Main App Title & Tagline */}
              <h1 className="text-4xl sm:text-5xl xl:text-6xl font-black tracking-tight leading-[1.08]">
                Your Personal{" "}
                <span className="bg-gradient-to-r from-indigo-500 via-fuchsia-500 to-cyan-400 bg-clip-text text-transparent">
                  Academic Operating System
                </span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
                Say goodbye to scattered notebooks, unorganized PDFs, and last-minute exam panic.
                <strong className="text-foreground"> Acadnix</strong> unifies syllabus & SGPA tracking, Google Gemini AI acceleration, sandboxed JS & C++20 DSA solving, GATE prep, and campus placements in one vibrant 3D-inspired command center.
              </p>

              {/* Action CTAs (Login & Enter) */}
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 max-w-md mx-auto lg:max-w-none">
                <Link
                  href="/login"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-600 text-white font-bold text-sm shadow-xl shadow-indigo-500/30 hover:shadow-fuchsia-500/40 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login to Your Account</span>
                </Link>

                <Link
                  href="/dashboard"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-sm shadow-xl shadow-cyan-500/25 hover:shadow-cyan-500/40 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Explore Acadnix OS</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href="/register"
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl border bg-card/75 backdrop-blur-md hover:bg-secondary font-semibold text-sm hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
                  style={{ borderColor: "var(--border)" }}
                >
                  <UserPlus className="w-4 h-4 text-indigo-500" />
                  <span>Create Free Account</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Interactive 3D Acadnix Holo-Cube Model */}
            <div className="lg:col-span-5 flex items-center justify-center">
              <Acadnix3DStage />
            </div>
          </div>

          {/* Quick Metrics & Pillars */}
          <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 max-w-6xl mx-auto text-left">
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-indigo-500/15 via-card/85 to-purple-500/10 backdrop-blur-md border border-indigo-500/25 glow-card hover:-translate-y-1.5 transition-all duration-300">
              <div className="flex items-center justify-between">
                <span className="text-xs text-indigo-600 dark:text-indigo-300 font-bold uppercase tracking-wider">Engine</span>
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md">
                  <Bot className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-black text-foreground mt-2">Gemini 3.8 Flash</div>
              <div className="text-xs text-muted-foreground mt-0.5">Latest AI study & reasoning</div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-cyan-500/15 via-card/85 to-blue-500/10 backdrop-blur-md border border-cyan-500/25 glow-card hover:-translate-y-1.5 transition-all duration-300">
              <div className="flex items-center justify-between">
                <span className="text-xs text-cyan-600 dark:text-cyan-300 font-bold uppercase tracking-wider">Database</span>
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md">
                  <Shield className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-black text-foreground mt-2">PostgreSQL</div>
              <div className="text-xs text-muted-foreground mt-0.5">Supabase Auth + 18 RLS tables</div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-500/15 via-card/85 to-teal-500/10 backdrop-blur-md border border-emerald-500/25 glow-card hover:-translate-y-1.5 transition-all duration-300">
              <div className="flex items-center justify-between">
                <span className="text-xs text-emerald-600 dark:text-emerald-300 font-bold uppercase tracking-wider">Cost</span>
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md">
                  <Flame className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2">₹0 / Free</div>
              <div className="text-xs text-muted-foreground mt-0.5">Student budget friendly</div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-500/15 via-card/85 to-rose-500/10 backdrop-blur-md border border-amber-500/25 glow-card hover:-translate-y-1.5 transition-all duration-300">
              <div className="flex items-center justify-between">
                <span className="text-xs text-amber-600 dark:text-amber-300 font-bold uppercase tracking-wider">Architect</span>
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-rose-500 flex items-center justify-center text-white shadow-md">
                  <Crown className="w-4 h-4" />
                </div>
              </div>
              <div className="text-lg sm:text-xl font-bold text-foreground mt-2 truncate">Abhinav Kanwar</div>
              <div className="text-xs text-muted-foreground mt-0.5">Lead Architect & Designer</div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          INTERACTIVE OS SHOWCASE: "HOW ACADNIX WORKS"
         ========================================================================= */}
      <section className="relative z-10 py-16 bg-card/40 border-y backdrop-blur-md" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 mb-3">
              <Layers className="w-3.5 h-3.5" />
              <span>Explore The Operating System</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              What Acadnix Does & How It Works
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mt-2">
              Click the modules below to preview how Acadnix replaces chaotic student workflows with an automated, intelligent ecosystem.
            </p>
          </div>

          {/* Module Selector Tabs */}
          <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-4 scrollbar-none">
            {coreModules.map((module) => {
              const Icon = module.icon;
              const isActive = activeTab === module.id;
              return (
                <button
                  key={module.id}
                  onClick={() => setActiveTab(module.id as TabType)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "gradient-brand text-white shadow-lg shadow-indigo-500/25 scale-102"
                      : "bg-card border hover:bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                  style={!isActive ? { borderColor: "var(--border)" } : {}}
                >
                  <Icon className="w-4 h-4" />
                  <span>{module.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Module Live Showcase Card */}
          <div className="mt-6 p-6 sm:p-10 rounded-3xl bg-card/90 border shadow-2xl relative overflow-hidden" style={{ borderColor: "var(--border)" }}>
            <div className={`absolute -top-24 -right-24 w-72 h-72 rounded-full bg-gradient-to-br ${currentTab.color} opacity-15 blur-3xl pointer-events-none transition-all duration-500`} />
            <div className={`h-1.5 w-full absolute top-0 left-0 bg-gradient-to-r ${currentTab.color}`} />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative">
              
              {/* Left Column: Module Description & Key Capabilities */}
              <div className="lg:col-span-7 flex flex-col justify-center">
                <div className="flex items-center gap-2.5 mb-3">
                  <span className={`text-xs font-bold px-3 py-1 rounded-lg bg-gradient-to-r ${currentTab.color} text-white shadow-sm`}>
                    {currentTab.badge}
                  </span>
                  <span className="text-xs text-muted-foreground font-medium">
                    Integrated Acadnix Subsystem
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground mb-3">
                  {currentTab.label}
                </h3>

                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-6">
                  {currentTab.description}
                </p>

                {/* Feature Bullet Checklist */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                  {currentTab.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span className="text-xs sm:text-sm text-foreground/90 font-medium">
                        {feat}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Direct Action Link */}
                <div className="flex items-center gap-3">
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl gradient-brand text-white text-xs sm:text-sm font-bold shadow-md hover:opacity-95 transition-all"
                  >
                    <span>Launch This Module in Acadnix</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border bg-secondary/50 hover:bg-secondary text-xs sm:text-sm font-semibold transition-colors"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <LogIn className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Login</span>
                  </Link>
                </div>
              </div>

              {/* Right Column: Simulated Visual Interface */}
              <div className="lg:col-span-5" style={{ perspective: "900px" }}>
                <div className="p-6 rounded-2xl bg-gradient-to-br from-secondary/70 via-card/80 to-secondary/50 border backdrop-blur-md relative shadow-xl hover:[transform:rotateY(-4deg)_rotateX(3deg)] transition-transform duration-300" style={{ borderColor: "var(--border)" }}>
                  
                  {/* Top Mock Window Header */}
                  <div className="flex items-center justify-between pb-4 border-b mb-5" style={{ borderColor: "var(--border)" }}>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                      <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                      <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                    </div>
                    <span className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
                      acadnix://os/{activeTab}
                    </span>
                    <div className="w-3 h-3" />
                  </div>

                  {/* Mock Metrics Display */}
                  <div className="grid grid-cols-3 gap-2.5 mb-5">
                    <div className="p-3 rounded-xl bg-card border text-center" style={{ borderColor: "var(--border)" }}>
                      <div className="text-xs text-muted-foreground">Status</div>
                      <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 mt-1">{currentTab.previewStats.stat1}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-card border text-center" style={{ borderColor: "var(--border)" }}>
                      <div className="text-xs text-muted-foreground">Metric</div>
                      <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1">{currentTab.previewStats.stat2}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-card border text-center" style={{ borderColor: "var(--border)" }}>
                      <div className="text-xs text-muted-foreground">Alert</div>
                      <div className="text-xs font-bold text-purple-600 dark:text-purple-400 mt-1">{currentTab.previewStats.stat3}</div>
                    </div>
                  </div>

                  {/* Mock Interactive Content Card */}
                  <div className="p-4 rounded-xl bg-card border flex items-center gap-3.5 shadow-sm" style={{ borderColor: "var(--border)" }}>
                    <div className="w-10 h-10 rounded-xl gradient-brand text-white flex items-center justify-center shrink-0 shadow-md">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-foreground">Interactive OS Ready</div>
                      <div className="text-[11px] text-muted-foreground">Live synchronization with your PostgreSQL cloud storage</div>
                    </div>
                  </div>

                  {/* Designer Credit Note inside mock */}
                  <div className="mt-4 pt-3 border-t flex items-center justify-between text-[11px] text-muted-foreground" style={{ borderColor: "var(--border)" }}>
                    <span>Architecture: Next.js 16 + Turbopack</span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">By Abhinav Kanwar</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          ALL WORKS AT A GLANCE: 6 CORE FEATURE PILLARS
         ========================================================================= */}
      <section className="py-20 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Everything An Engineering Student Needs
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mt-3">
              One login, zero clutter. Engineered to take you from first semester basics to high-paying software offers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* 1. Courses & Syllabus */}
            <div className="p-7 rounded-3xl bg-gradient-to-br from-blue-500/10 via-card/85 to-indigo-500/10 backdrop-blur-md border border-blue-500/25 glow-card group hover:-translate-y-1.5 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/25 mb-5 group-hover:scale-110 group-hover:rotate-3 transition-transform">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">
                Courses & Syllabus OS
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Break subjects into units and topics, predict your SGPA, and monitor 75% attendance recovery targets before exams.
              </p>
            </div>

            {/* 2. AI Study Assistant */}
            <div className="p-7 rounded-3xl bg-gradient-to-br from-indigo-500/10 via-card/85 to-purple-500/10 backdrop-blur-md border border-purple-500/25 glow-card group hover:-translate-y-1.5 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25 mb-5 group-hover:scale-110 group-hover:rotate-3 transition-transform">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">
                Gemini 3.8 Flash AI Study Assistant
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Upload study notes, persist chat history, and generate formula cheat sheets, flashcards, and practical code analogies.
              </p>
            </div>

            {/* 3. Games Arena & Speed Quizzes */}
            <div className="p-7 rounded-3xl bg-gradient-to-br from-rose-500/10 via-card/85 to-pink-500/10 backdrop-blur-md border border-rose-500/25 glow-card group hover:-translate-y-1.5 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-lg shadow-rose-500/25 mb-5 group-hover:scale-110 group-hover:rotate-3 transition-transform">
                <Gamepad2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">
                Fastest Finger First & Games
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Gamified learning with 15-second response timers, speed bonuses, and dynamic streak combos that make exam revision genuinely fun.
              </p>
            </div>

            {/* 4. Daily Challenge & Leaderboard */}
            <div className="p-7 rounded-3xl bg-gradient-to-br from-amber-500/10 via-card/85 to-orange-500/10 backdrop-blur-md border border-amber-500/25 glow-card group hover:-translate-y-1.5 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-lg shadow-amber-500/25 mb-5 group-hover:scale-110 group-hover:rotate-3 transition-transform">
                <Trophy className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">
                Official Daily Challenge
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                3 daily curated questions (max 30 points). Strict 1-attempt rule evaluated server-side to maintain a genuine, tamper-free global student leaderboard.
              </p>
            </div>

            {/* 5. GATE Exam Tracker */}
            <div className="p-7 rounded-3xl bg-gradient-to-br from-emerald-500/10 via-card/85 to-teal-500/10 backdrop-blur-md border border-emerald-500/25 glow-card group hover:-translate-y-1.5 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/25 mb-5 group-hover:scale-110 group-hover:rotate-3 transition-transform">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">
                GATE Preparation Roadmap
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Track full GATE CSE syllabus subjects like OS, DBMS, Algorithms, Theory of Computation, and Engineering Mathematics with spaced repetition revision status.
              </p>
            </div>

            {/* 6. DSA & Placement Pipeline */}
            <div className="p-7 rounded-3xl bg-gradient-to-br from-cyan-500/10 via-card/85 to-blue-500/10 backdrop-blur-md border border-cyan-500/25 glow-card group hover:-translate-y-1.5 transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-white flex items-center justify-center shadow-lg shadow-cyan-500/25 mb-5 group-hover:scale-110 group-hover:rotate-3 transition-transform">
                <Code2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">
                DSA & Placement Pipeline
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Solve DSA in proctored fullscreen mode with live JS & C++20 code execution, sync LeetCode stats, and track placement offers.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* =========================================================================
          CREATOR SPOTLIGHT: DESIGNED BY ABHINAV KANWAR
         ========================================================================= */}
      <section className="py-16 relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-indigo-900/30 via-card to-purple-900/20 border backdrop-blur-xl relative overflow-hidden text-center sm:text-left flex flex-col sm:flex-row items-center gap-8 shadow-2xl" style={{ borderColor: "var(--border)" }}>
            
            {/* Creator Avatar & Emblem */}
            <div className="relative shrink-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl gradient-brand flex items-center justify-center text-white text-3xl font-black shadow-xl shadow-indigo-500/30">
                AK
              </div>
              <div className="absolute -bottom-2 -right-2 p-1.5 rounded-xl bg-amber-500 text-slate-950 shadow-md">
                <Crown className="w-4 h-4" />
              </div>
            </div>

            {/* Creator Bio & Mission */}
            <div className="flex-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Founder & Lead Architect</span>
              </div>
              
              <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                Designed & Architected by <span className="bg-gradient-to-r from-indigo-500 to-purple-600 bg-clip-text text-transparent">Abhinav Kanwar</span>
              </h3>
              
              <p className="mt-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                &ldquo;Acadnix was born out of a desire to eliminate the chaos that every engineering student faces: juggling 6 subjects, lost lecture notes, scattered LeetCode solutions, and upcoming placement tests. I built Acadnix to be the single operating system that keeps you organized, inspired, and competitive throughout college.&rdquo;
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3 justify-center sm:justify-start">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-brand text-white text-xs font-bold shadow-md hover:opacity-95 transition-all"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Login to Acadnix</span>
                </Link>
                <Link
                  href="/portfolio"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border bg-card hover:bg-secondary text-xs font-semibold transition-colors"
                  style={{ borderColor: "var(--border)" }}
                >
                  <span>View Student Portfolios</span>
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                </Link>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* =========================================================================
          FINAL CALL TO ACTION BANNER (WITH LOGIN FOCUS)
         ========================================================================= */}
      <section className="py-16 relative z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="p-10 sm:p-14 rounded-3xl bg-gradient-to-br from-indigo-500/15 via-card/90 to-fuchsia-500/15 border border-indigo-500/30 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-72 h-72 bg-cyan-400/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-72 h-72 bg-fuchsia-500/20 rounded-full blur-3xl pointer-events-none" />

            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-500 via-fuchsia-500 to-cyan-400 bg-clip-text text-transparent max-w-2xl mx-auto">
              Ready to Upgrade Your Academic Life?
            </h2>

            <p className="mt-4 text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
              Join thousands of engineering students mastering their semester courses, GATE, and campus placements with Acadnix.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                href="/login"
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl gradient-brand text-white font-bold text-sm shadow-xl shadow-indigo-500/25 hover:opacity-95 transition-all flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Login to Acadnix</span>
              </Link>
              <Link
                href="/register"
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl border bg-secondary/60 hover:bg-secondary font-semibold text-sm transition-colors flex items-center justify-center gap-2"
                style={{ borderColor: "var(--border)" }}
              >
                <span>Create Free Student Account</span>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          FOOTER WITH CREATOR ATTRIBUTION & APP DETAILS
         ========================================================================= */}
      <footer className="mt-auto py-10 border-t relative z-10 text-xs text-muted-foreground bg-background/80 backdrop-blur-md" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-1">
            <div className="flex items-center gap-2">
              <AcadnixLogo size="sm" />
              <span className="font-extrabold text-foreground text-sm tracking-tight">Acadnix</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary font-medium">Academic OS</span>
            </div>
            <p className="text-center md:text-left">
              Designed & Architected with <Heart className="w-3.5 h-3.5 inline text-rose-500 fill-rose-500 mx-0.5" /> by{" "}
              <strong className="text-foreground">Abhinav Kanwar</strong>.
            </p>
            <p className="text-[11px] text-muted-foreground/80">
              © 2026 Acadnix. Powered by Google Gemini 3.8 Flash & Supabase PostgreSQL.
            </p>
          </div>

          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-foreground font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
              <LogIn className="w-3.5 h-3.5" />
              <span>Login</span>
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Register
            </Link>
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
            <Link href="/feedback" className="hover:text-foreground">
              Feedback
            </Link>
            <Link href="/portfolio" className="hover:text-foreground">
              Portfolios
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
