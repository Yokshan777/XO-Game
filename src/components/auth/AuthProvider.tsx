"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { formatAuthError } from "@/lib/auth/authErrors";
import { validateEmailAddress } from "@/lib/auth/emailValidation";

export type UserRole = "registered";

export interface AppUser {
  id: string;
  email: string | null;
  username: string | null;
  avatar_url: string | null;
  is_guest: false;
  role: UserRole;
  created_at?: string;
}

interface AuthActionResult {
  error: string | null;
  retryAfterSeconds?: number | null;
}

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (email: string, password: string, username: string) => Promise<AuthActionResult>;
  signOut: () => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface RawProfile {
  id: string;
  username: string;
  avatar_url: string | null;
  is_guest: boolean;
  created_at: string;
  updated_at: string;
}

function mapProfile(profile: RawProfile, email: string | null): AppUser {
  return {
    id: profile.id,
    email,
    username: profile.username ?? null,
    avatar_url: profile.avatar_url ?? null,
    is_guest: false,
    role: "registered",
    created_at: profile.created_at,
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
      .select("id, username, avatar_url, is_guest, created_at, updated_at")
      .eq("id", session.user.id)
      .single() as {
        data: RawProfile | null;
        error: { message: string } | null;
      };

    if (error || !profile) {
      const meta = session.user.user_metadata ?? {};
      setUser({
        id: session.user.id,
        email: session.user.email ?? null,
        username: (meta.username as string | undefined) ?? session.user.email?.split("@")[0] ?? "Player",
        avatar_url: (meta.avatar_url as string | undefined) ?? null,
        is_guest: false,
        role: "registered",
        created_at: session.user.created_at,
      });
    } else {
      setUser(mapProfile(profile, session.user.email ?? null));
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
    const emailCheck = validateEmailAddress(email);
    if (!emailCheck.valid) {
      return { error: emailCheck.error ?? "Invalid email address." };
    }

    const supabase = getBrowserSupabase();
    const { error } = await supabase.auth.signInWithPassword({
      email: emailCheck.normalized,
      password,
    });
    if (error) {
      const formatted = formatAuthError(error.message);
      return {
        error: formatted.message,
        retryAfterSeconds: formatted.retryAfterSeconds,
      };
    }
    await refreshProfile();
    return { error: null };
  }, [refreshProfile]);

  const signUp = useCallback(async (email: string, password: string, username: string) => {
    const emailCheck = validateEmailAddress(email);
    if (!emailCheck.valid) {
      return {
        error: emailCheck.error ?? "Invalid email address.",
        retryAfterSeconds: null,
      };
    }

    const cleanUsername = username.trim();
    if (cleanUsername.length < 3 || cleanUsername.length > 24) {
      return {
        error: "Username must be between 3 and 24 characters.",
        retryAfterSeconds: null,
      };
    }

    const supabase = getBrowserSupabase();
    const { data, error } = await supabase.auth.signUp({
      email: emailCheck.normalized,
      password,
      options: {
        data: { username: cleanUsername, is_guest: false },
      },
    });

    if (error) {
      const formatted = formatAuthError(error.message);
      return {
        error: formatted.message,
        retryAfterSeconds: formatted.retryAfterSeconds,
      };
    }

    // Supabase obfuscates duplicate signups by returning a user with no identities.
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return {
        error: "An account with this email already exists. Try logging in instead.",
        retryAfterSeconds: null,
      };
    }

    if (!data.session) {
      // If email confirmation is still enabled in Supabase, attempt direct sign-in or inform the user.
      return {
        error: "Account created, please log in.",
        retryAfterSeconds: null,
      };
    }

    await refreshProfile();
    return {
      error: null,
      retryAfterSeconds: null,
    };
  }, [refreshProfile]);

  const signOut = useCallback(async () => {
    const supabase = getBrowserSupabase();
    const { error } = await supabase.auth.signOut();
    if (error) return { error: error.message };
    setUser(null);
    setLoading(false);
    return { error: null };
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      signIn,
      signUp,
      signOut,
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
