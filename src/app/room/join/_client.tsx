"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { BrandMark } from "@/components/ui/BrandMark";

let _supabase: ReturnType<typeof createBrowserSupabaseClient> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createBrowserSupabaseClient();
  }
  return _supabase;
}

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
            Sign in with your account or enter quickly as a guest.
          </p>
          <Link href="/login" className="mt-5 block">
            <Button variant="primary" fullWidth>
              Sign in / Play as Guest
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const handleJoin = async (e: React.FormEvent) => {
    const supabase = getSupabase();
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const code = roomCode.trim().toUpperCase();
      const { data, error: rpcError } = await supabase.rpc("join_room_by_code", {
        p_room_code: code,
      });

      if (rpcError) throw new Error(rpcError.message);

      const joinedCode = (data as { room_code?: string })?.room_code ?? code;
      router.push(`/room/${joinedCode}`);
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
              <span className="text-gradient-cool">Join</span> Room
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
