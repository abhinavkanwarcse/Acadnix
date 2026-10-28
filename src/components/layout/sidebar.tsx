"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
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
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

export function Sidebar() {
  const pathname = usePathname();
  const { profile } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  const navigation: NavGroup[] = [
    {
      group: "Overview",
      items: [
        { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      ],
    },
    {
      group: "Academics",
      items: [
        { name: "Courses & Syllabus", href: "/courses", icon: GraduationCap },
        { name: "Study Resources", href: "/resources", icon: FolderOpen },
        { name: "Planner & Revision", href: "/planner", icon: CalendarCheck },
        { name: "AI Study Assistant", href: "/ai-assistant", icon: Bot, badge: "Gemini" },
        { name: "AI Quiz Generator", href: "/ai-quiz", icon: BrainCircuit },
        { name: "Learning Analytics", href: "/analytics", icon: BarChart3 },
      ],
    },
    {
      group: "Practice",
      items: [
        { name: "Games", href: "/games", icon: Gamepad2 },
        { name: "Daily Challenge & Rank", href: "/daily-challenge", icon: Trophy, badge: "Daily" },
        { name: "GATE Preparation", href: "/gate", icon: Target },
        { name: "DSA Tracker", href: "/dsa", icon: Code2 },
        { name: "Placement Preparation", href: "/placement", icon: Briefcase },
      ],
    },
    {
      group: "Personal",
      items: [
        { name: "Portfolio", href: "/portfolio", icon: UserCheck },
        { name: "Profile & Settings", href: "/profile", icon: Settings },
        { name: "Feedback", href: "/feedback", icon: MessageSquare },
      ],
    },
  ];

  // Show Admin Dashboard only to authorized administrators
  if (profile?.role === "admin") {
    navigation.push({
      group: "Administration",
      items: [
        { name: "Admin Dashboard", href: "/admin", icon: ShieldAlert, badge: "Admin" },
      ],
    });
  }

  return (
    <aside
      className={cn(
        "hidden md:flex flex-col border-r bg-card transition-all duration-300 relative z-30 select-none",
        collapsed ? "w-20" : "w-64"
      )}
      style={{ borderColor: "var(--border)" }}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between h-16 px-4 border-b" style={{ borderColor: "var(--border)" }}>
        <Link href="/dashboard" className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-xl gradient-brand flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-indigo-500 to-purple-600 bg-clip-text text-transparent">
                Acadnix
              </span>
              <span className="text-[10px] text-muted-foreground font-medium -mt-1">
                Academic OS
              </span>
            </div>
          )}
        </Link>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Nav Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navigation.map((section) => (
          <div key={section.group} className="space-y-1">
            {!collapsed && (
              <p className="px-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                {section.group}
              </p>
            )}
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all group relative",
                    isActive
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/70"
                  )}
                  title={collapsed ? item.name : undefined}
                >
                  <Icon className={cn("w-5 h-5 shrink-0", isActive ? "text-white" : "group-hover:text-indigo-500")} />
                  {!collapsed && (
                    <span className="truncate flex-1">{item.name}</span>
                  )}
                  {!collapsed && item.badge && (
                    <span
                      className={cn(
                        "text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0",
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      {/* User Quick Info at bottom */}
      <div className="p-3 border-t" style={{ borderColor: "var(--border)" }}>
        <Link
          href="/profile"
          className="flex items-center gap-3 p-2 rounded-xl hover:bg-secondary transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 text-white font-semibold flex items-center justify-center shrink-0 text-sm">
            {profile?.full_name?.charAt(0) || "U"}
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-sm font-medium text-foreground truncate">
                {profile?.full_name || "Student"}
              </span>
              <span className="text-xs text-muted-foreground truncate">
                {profile?.college || "College Student"}
              </span>
            </div>
          )}
        </Link>
      </div>
    </aside>
  );
}
