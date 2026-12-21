"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export type UserRole = "guest" | "registered";

export interface AppUser {
  id: string;
  email: string | null;
  username: string | null;
  avatar_url: string | null;
  is_guest: boolean;
  role: UserRole;
}

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, username: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<{ error: string | null }>;
  enterAsGuest: (username: string) => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface RawProfile {
  id: string;
  email: string;
  username: string;
  avatar_url: string | null;
  is_guest: boolean;
  created_at: string;
  updated_at: string;
}

function mapProfile(profile: RawProfile): AppUser {
  return {
    id: profile.id,
    email: profile.email ?? null,
    username: profile.username ?? null,
    avatar_url: profile.avatar_url ?? null,
    is_guest: !!profile.is_guest,
    role: profile.is_guest ? "guest" : "registered",
  };
}

/** Lazily initialize the browser Supabase client to avoid SSR errors. */
let _browserSupabase: ReturnType<typeof createBrowserSupabaseClient> | null = null;
function getBrowserSupabase() {
  if (!_browserSupabase) {
    _browserSupabase = createBrowserSupabaseClient();
  }
  return _browserSupabase;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const supabase = getBrowserSupabase();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      setUser(null);
      setLoading(false);
      return;
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("id, email, username, avatar_url, is_guest, created_at, updated_at")
      .eq("id", session.user.id)
      .single() as {
        data: RawProfile | null;
        error: { message: string } | null;
      };

    if (error || !profile) {
      setUser(null);
    } else {
      setUser(mapProfile(profile));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const supabase = getBrowserSupabase();
    refreshProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event) => {
      const e = event as string;
      if (e === "SIGNED_IN" || e === "TOKEN_REFRESHED") {
        await refreshProfile();
      } else if (e === "SIGNED_OUT") {
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, [refreshProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const supabase = getBrowserSupabase();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    await refreshProfile();
    return { error: null };
  }, [refreshProfile]);

  const signUp = useCallback(async (email: string, password: string, username: string) => {
    const supabase = getBrowserSupabase();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });
    if (error) return { error: error.message };
    await refreshProfile();
    return { error: null };
  }, [refreshProfile]);

  const signOut = useCallback(async () => {
    const supabase = getBrowserSupabase();
    const { error } = await supabase.auth.signOut();
    if (error) return { error: error.message };
    setUser(null);
    setLoading(false);
    return { error: null };
  }, []);

  const enterAsGuest = useCallback(async (username: string) => {
    const supabase = getBrowserSupabase();
    const { error } = await supabase.auth.signInAnonymously({
      options: { data: { username, is_guest: true } },
    });
    if (error) return { error: error.message };
    await refreshProfile();
    return { error: null };
  }, [refreshProfile]);

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      signIn,
      signUp,
      signOut,
      enterAsGuest,
      refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
