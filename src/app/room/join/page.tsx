"use client";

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

export default function JoinRoomPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [roomCode, setRoomCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return null;
  }

  const handleJoin = async (e: React.FormEvent) => {
    const supabase = getSupabase();
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const code = roomCode.trim().toUpperCase();

      // Look up the room
      const { data: room, error: roomError } = await supabase
        .from("rooms")
        .select("id, room_code, status, created_by")
        .eq("room_code", code)
        .single();

      if (roomError || !room) {
        throw new Error("Room not found");
      }

      if (room.status !== "waiting") {
        throw new Error("Room is not accepting new players");
      }

      // Check if user is already a participant
      const { data: existing } = await supabase
        .from("room_participants")
        .select("*")
        .eq("room_id", room.id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (existing) {
        router.push(`/room/${room.room_code}`);
        return;
      }

      // Check if room already has 2 participants
      const { count } = await supabase
        .from("room_participants")
        .select("*", { head: true, count: "exact" })
        .eq("room_id, room_id", room.id);

      if (count && count >= 2) {
        throw new Error("Room is full");
      }

      // Determine symbol: if creator exists, new player is O; otherwise X
      const playerSymbol = room.created_by === user.id ? "X" : "O";

      const { error: participantError } = await supabase
        .from("room_participants")
        .insert({
          room_id: room.id,
          user_id: user.id,
          player_symbol: playerSymbol,
        });

      if (participantError) {
        throw participantError;
      }

      // If this is the second player, initialize the game and set status to active
      if (playerSymbol === "O") {
        const { error: gameError } = await supabase.from("games").insert({
          room_id: room.id,
          board_state: [],
          current_turn: "X",
          game_status: "active",
          move_count: 0,
        });

        if (gameError) {
          throw gameError;
        }

        await supabase
          .from("rooms")
          .update({ status: "active", updated_at: new Date().toISOString() })
          .eq("id", room.id);
      }

      router.push(`/room/${room.room_code}`);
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
            <h2 className="text-2xl font-bold text-foreground">Join Room</h2>
            <p className="text-muted text-center">
              Enter a room code to join an existing game.
            </p>
          </div>

          <form onSubmit={handleJoin} className="flex flex-col gap-4">
            <Input
              label="Room Code"
              placeholder="ABC123"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
              required
              maxLength={6}
              error={error ? "Invalid room code" : undefined}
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
