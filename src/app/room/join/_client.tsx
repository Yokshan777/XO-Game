"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { BrandMark } from "@/components/ui/BrandMark";

export default function JoinRoomClient() {
  const { user } = useAuth();
  const router = useRouter();
  const [roomCode, setRoomCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-12">
        <Card padding="lg" className="w-full max-w-md text-center">
          <BrandMark className="mx-auto mb-3 justify-center" />
          <h2 className="text-xl font-bold text-foreground">
            Sign in to join a room
          </h2>
          <p className="mt-2 text-sm text-muted">
            Sign in with your account to join a room.
          </p>
          <Link href="/login?next=/room/join" className="mt-5 block">
            <Button variant="primary" fullWidth>
              Sign in
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const code = roomCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setError("Please enter a valid 6-character room code.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode: code }),
      });

      const json = (await res.json()) as { roomCode?: string; error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to join room");
      }

      router.push(`/room/${json.roomCode ?? code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join room");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <Card padding="lg" className="w-full max-w-md">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-3">
            <BrandMark className="mb-2" />
            <h2 className="text-2xl font-bold text-foreground">
              Join Room
            </h2>
            <p className="text-muted text-center">
              Enter a room code to join an existing game.
            </p>
          </div>

          <form onSubmit={handleJoin} className="flex flex-col gap-4">
            <Input
              label="Room Code"
              placeholder="ABC123"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              required
              maxLength={6}
              error={error ?? undefined}
            />

            <Button
              type="submit"
              variant="primary"
              fullWidth
              disabled={loading}
            >
              {loading ? "Joining..." : "Join Room"}
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
