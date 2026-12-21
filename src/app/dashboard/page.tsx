"use client";

import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { BrandMark } from "@/components/ui/BrandMark";

export default function DashboardPage() {
  const { user, signOut, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple"></div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <BrandMark className="mb-2" />
            <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={user.role === "guest" ? "neutral" : "mint"}>
              {user.role === "guest" ? "Guest" : "Registered"}
            </Badge>
            <Button variant="outline" onClick={() => signOut()}>
              Sign out
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card padding="md">
            <h3 className="text-sm font-semibold text-muted">Profile</h3>
            <p className="text-lg font-bold text-foreground mt-1">
              {user.username ?? "Player"}
            </p>
            <p className="text-xs text-muted">{user.email ?? "No email"}</p>
          </Card>

          <Card padding="md">
            <h3 className="text-sm font-semibold text-muted">Create Room</h3>
            <p className="text-xs text-muted mt-1">
              Start a new three-mark Tic-Tac-Toe room.
            </p>
            <Button variant="primary" fullWidth disabled>
              Create Room
            </Button>
          </Card>

          <Card padding="md">
            <h3 className="text-sm font-semibold text-muted">Join Room</h3>
            <p className="text-xs text-muted mt-1">
              Enter a room code to join an existing game.
            </p>
            <Button variant="outline" fullWidth disabled>
              Join Room
            </Button>
          </Card>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <Card padding="md">
            <h3 className="text-sm font-semibold text-muted">Active Rooms</h3>
            <p className="text-xs text-muted">No active rooms.</p>
          </Card>
          <Card padding="md">
            <h3 className="text-sm font-semibold text-muted">Match History</h3>
            <p className="text-xs text-muted">No completed matches yet.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
