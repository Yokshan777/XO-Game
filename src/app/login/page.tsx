"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { AuthForm } from "./_form";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

export default function LoginPage() {
  const { enterAsGuest, user, loading } = useAuth();
  const router = useRouter();
  const [guestUsername, setGuestUsername] = useState("");
  const [showGuestInput, setShowGuestInput] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);
  const [guestLoading, setGuestLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.push("/dashboard");
    }
  }, [user, router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const message = params.get("authError");
    if (message) {
      setAuthError(message);
    }
  }, []);

  const handleGuestEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestUsername.trim()) {
      setGuestError("Please enter a username");
      return;
    }
    setGuestError(null);
    setGuestLoading(true);
    try {
      const { error } = await enterAsGuest(guestUsername.trim());
      if (error) {
        setGuestError(error);
      }
    } finally {
      setGuestLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-purple border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col items-center justify-center bg-background px-4 py-10">
      <Card padding="lg" className="w-full max-w-md">
        <div className="flex flex-col gap-5">
          <AuthForm
            mode="login"
            initialError={authError}
            onGuestEntry={() => setShowGuestInput((prev) => !prev)}
          />

          {showGuestInput ? (
            <form
              onSubmit={handleGuestEntry}
              className="flex flex-col gap-3 border-t border-border pt-5"
            >
              <p className="text-center text-xs font-medium text-muted">
                Choose a display name for this session
              </p>
              <Input
                placeholder="Guest Username"
                value={guestUsername}
                onChange={(e) => setGuestUsername(e.target.value)}
                error={guestError ?? undefined}
                aria-label="Guest Username"
              />
              <div className="flex gap-2">
                <Button
                  type="submit"
                  variant="secondary"
                  fullWidth
                  disabled={guestLoading}
                >
                  {guestLoading ? "Entering..." : "Continue as Guest"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowGuestInput(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
