"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, CheckCircle2, AlertCircle } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { AcadnixLogo } from "@/components/brand/acadnix-logo";
import { Hero3DBackground } from "@/components/landing/hero-3d-background";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSupabaseLive = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (isSupabaseLive) {
      try {
        const supabase = createClient();
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
        });
        if (resetErr) {
          if (resetErr.message.toLowerCase().includes("rate limit")) {
            setError(
              "Supabase free-tier email rate limit exceeded (2 emails/hour). Please wait and try again, configure custom SMTP in Supabase, or use Instant Demo Sign-In."
            );
          } else {
            setError(resetErr.message);
          }
          setLoading(false);
          return;
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to send reset link");
        setLoading(false);
        return;
      }
    }

    setLoading(false);
    setSubmitted(true);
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
            Reset Password
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Enter your email to receive a password recovery link
          </p>
        </div>

        {submitted ? (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/20 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h3 className="font-semibold text-emerald-800 dark:text-emerald-300 text-sm">
              Password Reset Link Dispatched
            </h3>
            <p className="text-xs text-muted-foreground">
              If an account exists for <strong>{email}</strong>, we have sent instructions to reset your password.
            </p>
            {!isSupabaseLive && (
              <div className="pt-1">
                <Link
                  href="/update-password"
                  className="inline-block px-4 py-2 rounded-xl gradient-brand text-white font-semibold text-xs shadow hover:opacity-95"
                >
                  Continue to Set New Password (Demo Mode)
                </Link>
              </div>
            )}
            <Link
              href="/login"
              className="inline-block mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
            >
              Return to Sign In
            </Link>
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
                Registered Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all pl-10"
                  style={{ borderColor: "var(--border)" }}
                  placeholder="student@college.edu"
                />
                <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl gradient-brand text-white font-semibold text-sm shadow-md hover:opacity-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>

            <div className="text-center pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
