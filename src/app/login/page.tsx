"use client";

import { useAuth } from "@/components/auth/AuthProvider";
import { AuthForm } from "./_form";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

export default function LoginPage() {
  const { enterAsGuest, user, loading } = useAuth();
  const router = useRouter();
  const [guestUsername, setGuestUsername] = useState("");
  const [showGuestInput, setShowGuestInput] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.push("/dashboard");
    }
  }, [user, router]);

  const handleGuestEntry = async () => {
    if (!guestUsername.trim()) {
      setGuestError("Please enter a username");
      return;
    }
    setGuestError(null);
    const { error } = await enterAsGuest(guestUsername.trim());
    if (error) {
      setGuestError(error);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple"></div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <Card padding="lg" className="w-full max-w-md">
        <div className="flex flex-col gap-6">
          <AuthForm mode="login" onGuestEntry={() => setShowGuestInput(true)} />

          {showGuestInput ? (
            <div className="flex flex-col gap-3 pt-4 border-t border-border">
              <p className="text-sm font-medium text-foreground">
                Enter a username to play as a guest
              </p>
              <Input
                label="Username"
                placeholder="Player"
                value={guestUsername}
                onChange={(e) => setGuestUsername(e.target.value)}
              />
              {guestError && <p className="text-xs text-danger">{guestError}</p>}
              <div className="flex gap-2">
                <Button variant="primary" onClick={handleGuestEntry} disabled={loading}>
                  Continue
                </Button>
                <Button variant="ghost" onClick={() => setShowGuestInput(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </Card>
    </div>
  );
}

