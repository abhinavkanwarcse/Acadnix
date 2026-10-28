"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { useAuth } from "@/context/auth-context";
import { Sparkles, ShieldAlert, Lock, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !user) {
      router.push(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [user, isLoading, router, pathname]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background">
        <div className="w-12 h-12 rounded-2xl gradient-brand flex items-center justify-center text-white shadow-xl shadow-indigo-500/25 mb-4 animate-bounce">
          <Sparkles className="w-6 h-6" />
        </div>
        <p className="text-xs font-semibold text-muted-foreground animate-pulse">
          Verifying Acadnix session & loading academic workspace...
        </p>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect via useEffect
  }

  // Authorization check for admin routes
  if (pathname.startsWith("/admin") && profile?.role !== "admin") {
    return (
      <AppShell>
        <div className="min-h-[60vh] flex items-center justify-center p-4">
          <div className="max-w-md p-8 rounded-3xl bg-card border shadow-xl text-center space-y-4" style={{ borderColor: "var(--border)" }}>
            <div className="w-14 h-14 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-foreground">
              403 Forbidden: Administrator Authorization Required
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              You are authenticated as <strong>{profile?.email}</strong> with role <strong>{profile?.role || "student"}</strong>. Administrative privileges are restricted to verified staff.
            </p>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl gradient-brand text-white font-semibold text-xs shadow hover:opacity-95"
            >
              Back to Student Dashboard <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return <AppShell>{children}</AppShell>;
}
