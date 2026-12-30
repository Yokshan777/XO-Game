"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { BrandMark } from "@/components/ui/BrandMark";
import { useAuth } from "@/components/auth/AuthProvider";

type Mode = "login" | "register";

interface AuthFormProps {
  mode: Mode;
  initialError?: string | null;
}

export function AuthForm({
  mode,
  initialError = null,
}: AuthFormProps) {
  const { signIn, signUp, loading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(initialError);
  const [success, setSuccess] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const isLogin = mode === "login";

  useEffect(() => {
    if (initialError) {
      setError(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      setCooldown((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const trimmedEmail = email.trim();
  const trimmedUsername = username.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isLogin && !trimmedUsername) {
      setError("Username is required");
      return;
    }

    if (cooldown > 0) {
      setError(`Please wait ${cooldown} seconds before trying again.`);
      return;
    }

    setSubmitting(true);

    try {
      if (isLogin) {
        const { error: err, retryAfterSeconds } = await signIn(
          trimmedEmail,
          password
        );
        if (err) {
          setError(err);
          if (retryAfterSeconds) {
            setCooldown(retryAfterSeconds);
          }
          setSubmitting(false);
          return;
        }
        setSuccess("Welcome back! Redirecting to dashboard...");
        router.replace("/dashboard");
      } else {
        const { error: err, retryAfterSeconds } = await signUp(
          trimmedEmail,
          password,
          trimmedUsername
        );

        if (err) {
          setError(err);
          if (retryAfterSeconds) {
            setCooldown(retryAfterSeconds);
          }
          setSubmitting(false);
          return;
        }
        setSuccess("Account created! Redirecting to dashboard...");
        router.replace("/dashboard");
      }
    } catch {
      setError("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  };

  const cooldownLabel =
    cooldown > 0 ? `Try again in ${cooldown}s` : null;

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
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          aria-label="Email Address"
        />

        {!isLogin && (
          <Input
            placeholder="Username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            aria-label="Username"
          />
        )}

        <Input
          placeholder="Password"
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          aria-label="Password"
        />

        {success ? (
          <div
            role="status"
            className="rounded-xl border border-mint/50 bg-mint-soft/20 px-4 py-3 text-center text-sm font-medium text-foreground"
          >
            {success}
          </div>
        ) : null}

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
          disabled={loading || submitting || Boolean(success) || cooldown > 0}
        >
          {success
            ? "Redirecting..."
            : submitting
              ? isLogin
                ? "Signing in..."
                : "Creating..."
              : cooldownLabel
                ? cooldownLabel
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
    </div>
  );
}
