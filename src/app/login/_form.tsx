"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { BrandMark } from "@/components/ui/BrandMark";
import { useAuth } from "@/components/auth/AuthProvider";

type Mode = "login" | "register";

interface AuthFormProps {
  mode: Mode;
  onGuestEntry: () => void;
}

export function AuthForm({ mode, onGuestEntry }: AuthFormProps) {
  const { signIn, signUp, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isLogin = mode === "login";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (isLogin) {
        const { error: err } = await signIn(email, password);
        if (err) setError(err);
      } else {
        if (!username.trim()) {
          setError("Username is required");
          return;
        }
        const { error: err } = await signUp(email, password, username.trim());
        if (err) setError(err);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center text-center gap-2">
        <div className="mb-1 flex h-14 w-14 items-center justify-center rounded-full border border-border bg-subtle">
          <BrandMark showWordmark={false} />
        </div>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-muted">
          If u can
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          {isLogin ? "Welcome Back!" : "Create Account"}
        </h1>
        <p className="text-sm text-muted">
          {isLogin
            ? "Ready to challenge your opponent?"
            : "Join If u can to save rooms, chat & stats."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          placeholder="Email Address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          aria-label="Email Address"
        />

        {!isLogin && (
          <Input
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            aria-label="Username"
          />
        )}

        <Input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          aria-label="Password"
        />

        {error ? (
          <p className="text-center text-xs font-medium text-danger" role="alert">
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          disabled={loading || submitting}
        >
          {submitting
            ? isLogin
              ? "Signing in..."
              : "Creating..."
            : isLogin
              ? "Log In"
              : "Create Account"}
        </Button>
      </form>

      <div className="text-center text-sm">
        {isLogin ? (
          <Link
            href="/register"
            className="font-semibold text-foreground hover:text-purple transition-colors"
          >
            Create Account
          </Link>
        ) : (
          <Link
            href="/login"
            className="font-semibold text-foreground hover:text-purple transition-colors"
          >
            Already have an account? Log In
          </Link>
        )}
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-surface px-3 text-muted">or</span>
        </div>
      </div>

      <Button variant="outline" fullWidth onClick={onGuestEntry}>
        Play as Guest
      </Button>
    </div>
  );
}
