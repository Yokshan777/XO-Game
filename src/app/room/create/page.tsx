"use client";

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

export default function CreateRoomPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);

  if (!user) {
    return null;
  }

  const generateRoomCode = (): string => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let result = "";
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const handleCreate = async () => {
    const supabase = getSupabase();
    setLoading(true);
    setError(null);

    try {
      // Try up to 5 times to generate a unique room code
      let room: { id: string; room_code: string } | null = null;
      let lastError: Error | null = null;

      for (let attempt = 0; attempt < 5; attempt++) {
        const code = generateRoomCode();

        const { data, error: insertError } = await supabase
          .from("rooms")
          .insert({
            room_code: code,
            game_type: "xo_three_mark",
            status: "waiting",
            created_by: user.id,
          })
          .select("id, room_code")
          .single();

        if (insertError) {
          lastError = insertError;
          continue;
        }

        room = data;
        break;
      }

      if (!room) {
        throw lastError ?? new Error("Failed to create room");
      }

      // Add creator as Player X participant
      const { error: participantError } = await supabase
        .from("room_participants")
        .insert({
          room_id: room.id,
          user_id: user.id,
          player_symbol: "X",
        });

      if (participantError) {
        // Clean up the room if participant insert fails
        await supabase.from("rooms").delete().eq("id", room.id);
        throw participantError;
      }

      // Initialize the game
      const { error: gameError } = await supabase.from("games").insert({
        room_id: room.id,
        board_state: [],
        current_turn: "X",
        game_status: "waiting",
        move_count: 0,
      });

      if (gameError) {
        throw gameError;
      }

      setRoomCode(room.room_code);
      router.push(`/room/${room.room_code}`);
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
            <h2 className="text-2xl font-bold text-foreground">Create Room</h2>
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
                <span className="flex-1 px-3 py-2 rounded-xl border border-border bg-surface text-mono text-sm">
                  {roomCode}
                </span>
                <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(roomCode)}>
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
