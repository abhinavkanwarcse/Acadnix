"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  X,
  Sparkles,
  LayoutDashboard,
  GraduationCap,
  FolderOpen,
  CalendarCheck,
  Bot,
  BrainCircuit,
  BarChart3,
  Gamepad2,
  Trophy,
  Target,
  Code2,
  Briefcase,
  UserCheck,
  Settings,
  MessageSquare,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileNav({ isOpen, onClose }: MobileNavProps) {
  const pathname = usePathname();
  const { profile } = useAuth();

  if (!isOpen) return null;

  const links = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Courses & Syllabus", href: "/courses", icon: GraduationCap },
    { name: "Study Resources", href: "/resources", icon: FolderOpen },
    { name: "Planner & Revision", href: "/planner", icon: CalendarCheck },
    { name: "AI Study Assistant", href: "/ai-assistant", icon: Bot },
    { name: "AI Quiz Generator", href: "/ai-quiz", icon: BrainCircuit },
    { name: "Learning Analytics", href: "/analytics", icon: BarChart3 },
    { name: "Practice Arena & Games", href: "/games", icon: Gamepad2 },
    { name: "Daily Challenge & Rank", href: "/daily-challenge", icon: Trophy },
    { name: "GATE Preparation", href: "/gate", icon: Target },
    { name: "DSA Tracker", href: "/dsa", icon: Code2 },
    { name: "Placement Preparation", href: "/placement", icon: Briefcase },
    { name: "Student Portfolio", href: "/portfolio", icon: UserCheck },
    { name: "Profile & Settings", href: "/profile", icon: Settings },
    { name: "Feedback", href: "/feedback", icon: MessageSquare },
  ];

  if (profile?.role === "admin") {
    links.push({ name: "Admin Dashboard", href: "/admin", icon: ShieldAlert });
  }

  return (
    <div className="fixed inset-0 z-50 md:hidden flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Slide-out drawer */}
      <div className="relative w-4/5 max-w-xs bg-card h-full shadow-2xl flex flex-col z-50 overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl gradient-brand flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-bold text-lg bg-gradient-to-r from-indigo-500 to-purple-600 bg-clip-text text-transparent">
              Acadnix
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
            aria-label="Close Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 space-y-1 flex-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                  isActive
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{link.name}</span>
              </Link>
            );
          })}
        </div>

        <div className="p-4 border-t text-xs text-muted-foreground" style={{ borderColor: "var(--border)" }}>
          <p className="font-semibold text-foreground">{profile?.full_name || "Student"}</p>
          <p className="truncate">{profile?.email}</p>
        </div>
      </div>
    </div>
  );
}
