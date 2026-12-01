"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Profile } from "@/lib/supabase/types";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { DataStore } from "@/lib/data-store";

interface AuthUser {
  id: string;
  email: string;
}

interface AuthContextType {
  user: AuthUser | null;
  profile: Profile | null;
  isLoading: boolean;
  isSupabaseLive: boolean;
  signIn: (email: string, password?: string) => Promise<{ error?: string }>;
  signInDemo: () => Promise<void>;
  signUp: (
    email: string,
    password?: string,
    metadata?: {
      full_name?: string;
      college?: string;
      degree?: string;
      branch?: string;
      semester?: number;
    }
  ) => Promise<{ error?: string; requiresConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<Profile>) => Promise<{ error?: string }>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const isSupabaseLive = isSupabaseConfigured();

  useEffect(() => {
    async function initAuth() {
      if (isSupabaseLive) {
        try {
          const supabase = createClient();
          const {
            data: { session },
          } = await supabase.auth.getSession();

          if (session?.user) {
            setUser({ id: session.user.id, email: session.user.email || "" });
            // Fetch profile
            const { data: prof } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", session.user.id)
              .single();
            if (prof) {
              setProfile(prof);
            }
            void DataStore.syncWithRemote(session.user.id);
          } else if (typeof document !== "undefined" && document.cookie.includes("acadnix_demo_mode=true")) {
            const storedProfile = DataStore.getProfile();
            setUser({ id: storedProfile.id, email: storedProfile.email });
            setProfile(storedProfile);
          }
        } catch (err) {
          console.warn("Supabase auth session fetch failed, falling back to local session", err);
          if (typeof document !== "undefined" && document.cookie.includes("acadnix_demo_mode=true")) {
            const storedProfile = DataStore.getProfile();
            setUser({ id: storedProfile.id, email: storedProfile.email });
            setProfile(storedProfile);
          }
        }
      } else {
        // Fallback to local persistent demo session
        const storedProfile = DataStore.getProfile();
        setUser({ id: storedProfile.id, email: storedProfile.email });
        setProfile(storedProfile);
      }
      setIsLoading(false);
    }

    initAuth();
  }, [isSupabaseLive]);

  const signIn = async (email: string, password?: string) => {
    setIsLoading(true);
    if (isSupabaseLive && password) {
      try {
        if (typeof document !== "undefined") {
          document.cookie = "acadnix_demo_mode=; path=/; max-age=0; SameSite=Lax";
        }
        const supabase = createClient();
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          setIsLoading(false);
          return { error: error.message };
        }
        if (data.user) {
          setUser({ id: data.user.id, email: data.user.email || email });
          const { data: prof } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", data.user.id)
            .maybeSingle();
          if (prof) {
            setProfile(prof);
          } else {
            const fallbackProf = DataStore.updateProfile({ id: data.user.id, email: data.user.email || email });
            setProfile(fallbackProf);
          }
          void DataStore.syncWithRemote(data.user.id);
        }
        setIsLoading(false);
        return {};
      } catch (err: unknown) {
        setIsLoading(false);
        return { error: err instanceof Error ? err.message : "Failed to sign in" };
      }
    } else {
      // Demo authentication simulation
      if (typeof document !== "undefined") {
        document.cookie = "acadnix_demo_mode=true; path=/; max-age=86400; SameSite=Lax";
      }
      const current = DataStore.getProfile();
      const updated = DataStore.updateProfile({ email });
      setUser({ id: current.id, email });
      setProfile(updated);
      setIsLoading(false);
      return {};
    }
  };

  const signInDemo = async () => {
    setIsLoading(true);
    if (typeof document !== "undefined") {
      document.cookie = "acadnix_demo_mode=true; path=/; max-age=86400; SameSite=Lax";
    }
    const current = DataStore.getProfile();
    const demoEmail = current.email || "student@acadnix.edu";
    const updated = DataStore.updateProfile({ email: demoEmail });
    setUser({ id: updated.id, email: demoEmail });
    setProfile(updated);
    setIsLoading(false);
  };

  const signUp = async (
    email: string,
    password?: string,
    metadata?: {
      full_name?: string;
      college?: string;
      degree?: string;
      branch?: string;
      semester?: number;
    }
  ) => {
    setIsLoading(true);
    if (isSupabaseLive && password) {
      try {
        if (typeof document !== "undefined") {
          document.cookie = "acadnix_demo_mode=; path=/; max-age=0; SameSite=Lax";
        }
        const supabase = createClient();

        // Try server-side admin registration first to avoid Supabase free-tier email rate limits
        const regRes = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password,
            full_name: metadata?.full_name || email.split("@")[0],
            college: metadata?.college || "",
            degree: metadata?.degree || "B.Tech",
            branch: metadata?.branch || "",
            semester: metadata?.semester || 1,
          }),
        });

        if (regRes.status !== 501) {
          const regData = await regRes.json();
          if (!regRes.ok) {
            setIsLoading(false);
            return { error: regData.error || "Failed to create account" };
          }
          // Account created & confirmed on server — sign in immediately
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (signInError) {
            setIsLoading(false);
            return { error: signInError.message };
          }
          if (signInData.user) {
            setUser({ id: signInData.user.id, email: signInData.user.email || email });
            const { data: prof } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", signInData.user.id)
              .maybeSingle();
            if (prof) {
              setProfile(prof);
            } else {
              const localProf = DataStore.updateProfile({
                id: signInData.user.id,
                email: signInData.user.email || email,
                full_name: metadata?.full_name || email.split("@")[0],
                college: metadata?.college || "",
                degree: metadata?.degree || "B.Tech",
                branch: metadata?.branch || "",
                semester: metadata?.semester || 1,
              });
              setProfile(localProf);
            }
            void DataStore.syncWithRemote(signInData.user.id);
          }
          setIsLoading(false);
          return {};
        }

        // Fallback to standard client signUp if service role key is not configured
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: metadata?.full_name,
              college: metadata?.college,
              degree: metadata?.degree,
              branch: metadata?.branch,
              semester: metadata?.semester,
            },
          },
        });
        if (error) {
          setIsLoading(false);
          if (error.message.toLowerCase().includes("rate limit")) {
            return {
              error:
                "Supabase confirmation email rate limit exceeded. Please try again later or use Instant Demo Sign-In.",
            };
          }
          return { error: error.message };
        }
        if (data.user && !data.session) {
          // Email confirmation required by Supabase project settings
          setIsLoading(false);
          return { requiresConfirmation: true };
        }
        if (data.user && data.session) {
          setUser({ id: data.user.id, email: data.user.email || email });
          const profilePayload = {
            id: data.user.id,
            email: data.user.email || email,
            full_name: metadata?.full_name || email.split("@")[0],
            college: metadata?.college || "",
            degree: metadata?.degree || "B.Tech",
            branch: metadata?.branch || "",
            semester: metadata?.semester || 1,
          };
          await supabase.from("profiles").upsert(profilePayload);
          const localProf = DataStore.updateProfile(profilePayload);
          setProfile(localProf);
          void DataStore.syncWithRemote(data.user.id);
        }
        setIsLoading(false);
        return {};
      } catch (err: unknown) {
        setIsLoading(false);
        return { error: err instanceof Error ? err.message : "Failed to sign up" };
      }
    } else {
      // Demo registration
      if (typeof document !== "undefined") {
        document.cookie = "acadnix_demo_mode=true; path=/; max-age=86400; SameSite=Lax";
      }
      const newProfile = DataStore.updateProfile({
        email,
        full_name: metadata?.full_name || email.split("@")[0],
        college: metadata?.college || "",
        degree: metadata?.degree || "",
        branch: metadata?.branch || "",
        semester: metadata?.semester || 1,
      });
      setUser({ id: newProfile.id, email });
      setProfile(newProfile);
      setIsLoading(false);
      return {};
    }
  };

  const signOut = async () => {
    if (typeof document !== "undefined") {
      document.cookie = "acadnix_demo_mode=; path=/; max-age=0; SameSite=Lax";
    }
    if (isSupabaseLive) {
      try {
        const supabase = createClient();
        await supabase.auth.signOut();
      } catch (err) {
        console.error("Sign out error", err);
      }
    }
    setUser(null);
    setProfile(null);
  };

  const updateProfile = async (data: Partial<Profile>) => {
    if (isSupabaseLive && user) {
      try {
        const supabase = createClient();
        const { error } = await supabase
          .from("profiles")
          .update({ ...data, updated_at: new Date().toISOString() })
          .eq("id", user.id);
        if (error) return { error: error.message };
      } catch (err: unknown) {
        return { error: err instanceof Error ? err.message : "Failed to update profile" };
      }
    }
    const updated = DataStore.updateProfile(data);
    setProfile(updated);
    return {};
  };

  const deleteAccount = async () => {
    if (typeof document !== "undefined") {
      document.cookie = "acadnix_demo_mode=; path=/; max-age=0; SameSite=Lax";
    }
    if (isSupabaseLive && user) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    localStorage.clear();
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isLoading,
        isSupabaseLive,
        signIn,
        signInDemo,
        signUp,
        signOut,
        updateProfile,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
