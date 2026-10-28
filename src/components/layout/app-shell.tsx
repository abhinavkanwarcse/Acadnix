"use client";

import React, { useState } from "react";
import { Sidebar } from "./sidebar";
import { TopNavbar } from "./top-navbar";
import { MobileNav } from "./mobile-nav";
import { useAuth } from "@/context/auth-context";
import Link from "next/link";
import { AlertCircle, Key } from "lucide-react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { isSupabaseLive } = useAuth();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Mobile Navigation Drawer */}
      <MobileNav
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNavbar onToggleMobileNav={() => setMobileNavOpen(true)} />

        {/* Demo / Offline Notice Banner if Supabase is not configured */}
        {!isSupabaseLive && (
          <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-b border-amber-500/20 px-4 py-1.5 flex items-center justify-between text-xs text-amber-800 dark:text-amber-300">
            <div className="flex items-center gap-2 truncate">
              <Key className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="truncate">
                Running in <strong>Interactive Demo & Local Persistence Mode</strong>. Changes persist in your browser. Connect Supabase in <code className="bg-amber-100 dark:bg-amber-950 px-1 py-0.5 rounded font-mono text-[11px]">.env.local</code> for cloud sync.
              </span>
            </div>
            <Link
              href="/profile"
              className="underline font-semibold ml-2 shrink-0 hover:text-amber-950 dark:hover:text-amber-100"
            >
              Learn More
            </Link>
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
