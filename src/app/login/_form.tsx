"use client";

import { useFormStatus } from "react-dom";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { useAuth } from "@/components/auth/AuthProvider";

type Mode = "login" | "register";

interface AuthFormProps {
  mode: Mode;
  onGuestEntry: () => void;
}

export function AuthForm({ mode, onGuestEntry }: AuthFormProps) {
  const { signIn, signUp, loading } = useAuth();
  const { pending } = useFormStatus();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isLogin = mode === "login";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isLogin) {
      const { error: err } = await signIn(email, password);
      if (err) setError(err);
    } else {
      if (!username) {
        setError("Username is required");
        return;
      }
      const { error: err } = await signUp(email, password, username);
      if (err) setError(err);
    }
  };

  return (
    <Card padding="lg">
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
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            error={error && isLogin ? "Invalid email or password" : undefined}
          />

          {!isLogin && (
            <Input
              label="Username"
              placeholder="Choose a username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          )}

          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            error={!isLogin && error ? "Signup failed" : undefined}
          />

          {error && !isLogin && <p className="text-xs text-danger">{error}</p>}

          <Button type="submit" variant="primary" fullWidth disabled={loading || pending}>
            {isLogin ? "Sign in" : "Create account"}
          </Button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-surface px-2 text-muted">Or continue as guest</span>
          </div>
        </div>

        <Button variant="outline" fullWidth onClick={onGuestEntry}>
          Play as guest
        </Button>
      </div>
    </Card>
  );
}
