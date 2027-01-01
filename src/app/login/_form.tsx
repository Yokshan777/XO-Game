"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/components/auth/AuthProvider";
import { validateEmailAddress } from "@/lib/auth/emailValidation";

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
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const redirectTarget =
    nextPath && nextPath.startsWith("/") ? nextPath : "/dashboard";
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

    const emailCheck = validateEmailAddress(trimmedEmail);
    if (!emailCheck.valid) {
      setError(emailCheck.error ?? "Please enter a valid email address.");
      return;
    }

    if (!isLogin) {
      if (!trimmedUsername) {
        setError("Username is required.");
        return;
      }
      if (trimmedUsername.length < 3 || trimmedUsername.length > 24) {
        setError("Username must be between 3 and 24 characters.");
        return;
      }
      if (!/^[a-zA-Z0-9_-]+$/.test(trimmedUsername)) {
        setError("Username can only contain letters, numbers, underscores, and hyphens.");
        return;
      }
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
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
          emailCheck.normalized,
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
        setSuccess("Welcome back! Redirecting...");
        router.replace(redirectTarget);
      } else {
        const { error: err, retryAfterSeconds } = await signUp(
          emailCheck.normalized,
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
        setSuccess("Account created! Redirecting...");
        router.replace(redirectTarget);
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
      <div>
        <h2 className="text-2xl font-bold text-foreground">
          {isLogin ? "Sign in" : "Create account"}
        </h2>
        <p className="text-muted">
          {isLogin
            ? "Welcome back to If u can"
            : "Join the If u can platform"}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Email"
          placeholder="you@example.com"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        {!isLogin && (
          <Input
            label="Username"
            placeholder="Choose a username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        )}

        <Input
          label="Password"
          placeholder="••••••••"
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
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
                  ? "Sign in"
                  : "Create account"}
        </Button>
      </form>

      <div className="text-center text-sm">
        {isLogin ? (
          <Link
            href="/register"
            className="font-semibold text-foreground hover:text-purple transition-colors"
          >
            Create account
          </Link>
        ) : (
          <Link
            href="/login"
            className="font-semibold text-foreground hover:text-purple transition-colors"
          >
            Already have an account? Sign in
          </Link>
        )}
      </div>
    </div>
  );
}
