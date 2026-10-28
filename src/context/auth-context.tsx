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
  ) => Promise<{ error?: string }>;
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
          }
        } catch (err) {
          console.warn("Supabase auth session fetch failed, falling back to local session", err);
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
            .single();
          if (prof) setProfile(prof);
        }
        setIsLoading(false);
        return {};
      } catch (err: any) {
        setIsLoading(false);
        return { error: err.message || "Failed to sign in" };
      }
    } else {
      // Demo authentication simulation
      const current = DataStore.getProfile();
      const updated = DataStore.updateProfile({ email });
      setUser({ id: current.id, email });
      setProfile(updated);
      setIsLoading(false);
      return {};
    }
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
        const supabase = createClient();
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
          return { error: error.message };
        }
        if (data.user) {
          setUser({ id: data.user.id, email: data.user.email || email });
        }
        setIsLoading(false);
        return {};
      } catch (err: any) {
        setIsLoading(false);
        return { error: err.message || "Failed to sign up" };
      }
    } else {
      // Demo registration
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
      } catch (err: any) {
        return { error: err.message };
      }
    }
    const updated = DataStore.updateProfile(data);
    setProfile(updated);
    return {};
  };

  const deleteAccount = async () => {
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
