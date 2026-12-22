"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { formatAuthError } from "@/lib/auth/authErrors";

export type UserRole = "guest" | "registered";

export interface AppUser {
  id: string;
  email: string | null;
  username: string | null;
  avatar_url: string | null;
  is_guest: boolean;
  role: UserRole;
}

interface AuthActionResult {
  error: string | null;
  retryAfterSeconds?: number | null;
}

interface SignUpResult extends AuthActionResult {
  needsEmailConfirmation?: boolean;
}

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (email: string, password: string, username: string) => Promise<SignUpResult>;
  resendConfirmation: (email: string) => Promise<AuthActionResult>;
  signOut: () => Promise<{ error: string | null }>;
  enterAsGuest: (username: string) => Promise<{ error: string | null }>;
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
    is_guest: !!profile.is_guest,
    role: profile.is_guest ? "guest" : "registered",
  };
}

function getEmailRedirectTo(): string | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }
  return `${window.location.origin}/auth/callback?next=/dashboard`;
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
      setUser(null);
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
    const supabase = getBrowserSupabase();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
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
    const supabase = getBrowserSupabase();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username },
        emailRedirectTo: getEmailRedirectTo(),
      },
    });

    if (error) {
      const formatted = formatAuthError(error.message);
      return {
        error: formatted.message,
        retryAfterSeconds: formatted.retryAfterSeconds,
        needsEmailConfirmation: false,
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
        needsEmailConfirmation: false,
      };
    }

    if (!data.session) {
      return {
        error: null,
        retryAfterSeconds: null,
        needsEmailConfirmation: true,
      };
    }

    await refreshProfile();
    return {
      error: null,
      retryAfterSeconds: null,
      needsEmailConfirmation: false,
    };
  }, [refreshProfile]);

  const resendConfirmation = useCallback(async (email: string) => {
    const supabase = getBrowserSupabase();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: getEmailRedirectTo() },
    });
    if (error) {
      const formatted = formatAuthError(error.message);
      return {
        error: formatted.message,
        retryAfterSeconds: formatted.retryAfterSeconds,
      };
    }
    return { error: null, retryAfterSeconds: null };
  }, []);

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
      resendConfirmation,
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
