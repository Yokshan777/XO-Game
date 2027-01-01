"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BrandMark } from "@/components/ui/BrandMark";

let _supabase: ReturnType<typeof createBrowserSupabaseClient> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createBrowserSupabaseClient();
  }
  return _supabase;
}

export default function CreateRoomClient() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-12">
        <Card padding="lg" className="w-full max-w-md text-center">
          <BrandMark className="mx-auto mb-3 justify-center" />
          <h2 className="text-xl font-bold text-foreground">
            Sign in to create a room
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

  const handleCreate = async () => {
    const supabase = getSupabase();
    setLoading(true);
    setError(null);

    try {
      const { data, error: rpcError } = await supabase.rpc("create_room", {
        p_game_type: "xo_three_mark",
      });

      if (rpcError) throw new Error(rpcError.message);

      const createdCode = (data as { room?: { room_code?: string } })?.room?.room_code;
      if (!createdCode) {
        throw new Error("Room code was not returned");
      }

      setRoomCode(createdCode);
      router.push(`/room/${createdCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create room");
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
              <span className="text-gradient-warm">Create</span> Room
            </h2>
            <p className="text-muted text-center">
              Start a new three-mark Tic-Tac-Toe game. You&apos;ll play as Player X.
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-danger bg-danger-soft p-3 text-danger text-sm">
              {error}
            </div>
          )}

          <Button
            variant="primary"
            fullWidth
            onClick={handleCreate}
            disabled={loading}
            className="mt-4"
          >
            {loading ? "Creating room..." : "Create Room"}
          </Button>

          {roomCode && (
            <div className="flex flex-col gap-3 pt-4 border-t border-border">
              <p className="text-sm font-medium text-foreground">
                Room created! Share this code with your opponent:
              </p>
              <div className="flex items-center gap-2">
                <span className="flex-1 px-3 py-2 rounded-xl border border-border bg-surface font-mono text-sm">
                  {roomCode}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigator.clipboard.writeText(roomCode)}
                >
                  Copy
                </Button>
              </div>
              <p className="text-xs text-muted">
                Your opponent can join at /room/{roomCode}
              </p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
