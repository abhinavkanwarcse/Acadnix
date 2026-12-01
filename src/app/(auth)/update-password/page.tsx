"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Sparkles, CheckCircle2, AlertCircle, Eye, EyeOff } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { AcadnixLogo } from "@/components/brand/acadnix-logo";
import { Hero3DBackground } from "@/components/landing/hero-3d-background";

export default function UpdatePasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-4 bg-background">
          <Sparkles className="w-8 h-8 text-indigo-600 animate-pulse" />
        </div>
      }
    >
      <UpdatePasswordContent />
    </Suspense>
  );
}

function UpdatePasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get("code");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verifyingSession, setVerifyingSession] = useState(() => isSupabaseConfigured());
  const [hasRecoverySession, setHasRecoverySession] = useState(() => !isSupabaseConfigured());
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();
    let active = true;

    async function initRecovery() {
      try {
        if (code) {
          const { error: exchErr } = await supabase.auth.exchangeCodeForSession(code);
          if (exchErr && active) {
            setError("This password reset link is invalid or has expired. Please request a new one.");
            setVerifyingSession(false);
            return;
          }
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (active) {
          setHasRecoverySession(Boolean(session));
          setVerifyingSession(false);
        }
      } catch {
        if (active) {
          setVerifyingSession(false);
        }
      }
    }

    initRecovery();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN" || session) {
        setHasRecoverySession(true);
        setVerifyingSession(false);
        setError(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [code]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError(null);

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { error: updateErr } = await supabase.auth.updateUser({
          password,
        });
        if (updateErr) {
          setError(updateErr.message);
          setLoading(false);
          return;
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to update password");
        setLoading(false);
        return;
      }
    }

    setLoading(false);
    setSuccess(true);
    setTimeout(() => {
      router.refresh();
      router.push("/dashboard");
    }, 1500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background relative overflow-hidden">
      <Hero3DBackground />
      <div className="w-full max-w-md bg-card/90 backdrop-blur-xl border border-indigo-500/25 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative mb-3">
            <div className="absolute -inset-1.5 rounded-2xl bg-gradient-to-r from-indigo-500/40 via-purple-500/40 to-cyan-400/40 blur-md" />
            <AcadnixLogo size="lg" className="relative w-14 h-14 rounded-2xl" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-500 via-fuchsia-500 to-cyan-400 bg-clip-text text-transparent">
            Set New Password
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Choose a strong, secure password for your Acadnix account
          </p>
        </div>

        {verifyingSession ? (
          <div className="py-8 text-center space-y-3">
            <Sparkles className="w-8 h-8 text-indigo-600 animate-pulse mx-auto" />
            <p className="text-xs text-muted-foreground">Verifying password recovery session...</p>
          </div>
        ) : success ? (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/20 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h3 className="font-semibold text-emerald-800 dark:text-emerald-300 text-sm">
              Password Updated Successfully!
            </h3>
            <p className="text-xs text-muted-foreground">
              Redirecting you to your dashboard...
            </p>
          </div>
        ) : !hasRecoverySession ? (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
            <h3 className="font-semibold text-foreground text-sm">
              Recovery Session Missing or Expired
            </h3>
            <p className="text-xs text-muted-foreground">
              {error || "Please open this page from the password reset link sent to your email, or request a new reset link."}
            </p>
            <div className="pt-1 flex items-center justify-center gap-3">
              <Link
                href="/forgot-password"
                className="px-4 py-2 rounded-xl gradient-brand text-white font-semibold text-xs shadow hover:opacity-95"
              >
                Request Reset Link
              </Link>
              <Link
                href="/login"
                className="px-4 py-2 rounded-xl bg-secondary text-foreground font-semibold text-xs hover:bg-secondary/80"
              >
                Back to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-destructive/10 text-destructive text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all pr-10"
                  style={{ borderColor: "var(--border)" }}
                  placeholder="Min 6 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Confirm New Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                style={{ borderColor: "var(--border)" }}
                placeholder="Repeat new password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl gradient-brand text-white font-semibold text-sm shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
