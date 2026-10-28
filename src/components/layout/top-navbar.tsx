"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Sun,
  Moon,
  Search,
  Trophy,
  LogOut,
  User,
  ShieldCheck,
  CheckCircle2,
  Bell,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { DataStore } from "@/lib/data-store";

interface TopNavbarProps {
  onToggleMobileNav: () => void;
}

const routeTitles: Record<string, string> = {
  "/dashboard": "Overview & Academic Dashboard",
  "/courses": "Courses & Syllabus Tracker",
  "/resources": "Academic Study Resources",
  "/planner": "Planner, Sessions & Revision",
  "/ai-assistant": "AI Study Assistant (Gemini)",
  "/ai-quiz": "AI Quiz Generator",
  "/analytics": "Learning Analytics & Insights",
  "/games": "Practice Arena & Timed Games",
  "/games/fastest-finger": "Fastest Finger First (Game 1)",
  "/games/quiz-challenge": "Quiz Challenge (Game 2)",
  "/daily-challenge": "Daily Challenge & Overall Leaderboard",
  "/gate": "GATE Exam Preparation Tracker",
  "/dsa": "Data Structures & Algorithms Tracker",
  "/placement": "Placement & Interview Preparation",
  "/portfolio": "Student Portfolio Builder",
  "/profile": "Account Profile & Settings",
  "/feedback": "Student Feedback & Suggestions",
  "/admin": "Platform Administration Dashboard",
};

export function TopNavbar({ onToggleMobileNav }: TopNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, signOut } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const title = routeTitles[pathname] || "Acadnix Platform";

  // Check if today's daily challenge is completed
  const todayChallenge = DataStore.getDailyChallenge();
  const todayAttempt = DataStore.getDailyChallengeAttempt(todayChallenge.id);

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
  };

  return (
    <header className="h-16 border-b bg-card/80 backdrop-blur-md sticky top-0 z-20 px-4 md:px-6 flex items-center justify-between" style={{ borderColor: "var(--border)" }}>
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobileNav}
          className="md:hidden p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-base md:text-lg font-bold text-foreground tracking-tight">
            {title}
          </h1>
          <p className="hidden md:block text-[11px] text-muted-foreground font-medium">
            Acadnix Academic OS
          </p>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 md:gap-3">
        {/* Daily Challenge Badge */}
        <Link
          href="/daily-challenge"
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition-colors"
          title="Daily Challenge Status"
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>Daily Challenge</span>
          {todayAttempt ? (
            <span className="flex items-center gap-1 text-[10px] bg-emerald-500 text-white px-1.5 py-0.2 rounded-full">
              <CheckCircle2 className="w-2.5 h-2.5" /> Done ({todayAttempt.score}/30)
            </span>
          ) : (
            <span className="text-[10px] bg-amber-500 text-white px-1.5 py-0.2 rounded-full">
              Available
            </span>
          )}
        </Link>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Toggle Dark/Light Mode"
          title={resolvedTheme === "dark" ? "Switch to Light Theme" : "Switch to Dark Theme"}
        >
          {resolvedTheme === "dark" ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-600" />
          )}
        </button>

        {/* User Dropdown */}
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-secondary transition-colors"
          >
            <div className="w-8 h-8 rounded-full gradient-brand text-white font-semibold flex items-center justify-center text-xs shadow-sm">
              {profile?.full_name?.charAt(0) || "U"}
            </div>
            <span className="hidden lg:inline text-xs font-medium text-foreground max-w-[120px] truncate">
              {profile?.full_name?.split(" ")[0] || "User"}
            </span>
          </button>

          {userMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setUserMenuOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-card border shadow-xl py-2 z-40 text-sm" style={{ borderColor: "var(--border)" }}>
                <div className="px-4 py-2 border-b" style={{ borderColor: "var(--border)" }}>
                  <p className="font-semibold text-foreground truncate">
                    {profile?.full_name || "Student"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {profile?.email}
                  </p>
                  {profile?.role === "admin" && (
                    <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                      <ShieldCheck className="w-3 h-3" /> Administrator
                    </span>
                  )}
                </div>

                <div className="py-1">
                  <Link
                    href="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <User className="w-4 h-4" />
                    <span>Profile & Settings</span>
                  </Link>
                  <Link
                    href="/portfolio"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>My Public Portfolio</span>
                  </Link>
                </div>

                <div className="border-t pt-1" style={{ borderColor: "var(--border)" }}>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-left font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
