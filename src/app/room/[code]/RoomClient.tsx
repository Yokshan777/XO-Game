"use client";

import { useEffect, useState, useRef } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useAuth } from "@/components/auth/AuthProvider";
import { Board } from "@/components/game/Board";
import { Chat } from "@/components/chat/Chat";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { BrandMark } from "@/components/ui/BrandMark";
import type { Database } from "@/types/database";

type Room = Database["public"]["Tables"]["rooms"]["Row"];
type Participant = Database["public"]["Tables"]["room_participants"]["Row"];
type Game = Database["public"]["Tables"]["games"]["Row"];

let _supabase: ReturnType<typeof createBrowserSupabaseClient> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createBrowserSupabaseClient();
  }
  return _supabase;
}

interface RoomClientProps {
  initialRoom: Room;
  roomCode: string;
}

export function RoomClient({ initialRoom, roomCode }: RoomClientProps) {
  const { user } = useAuth();
  const supabase = getSupabase();
  const [room, setRoom] = useState<Room>(initialRoom);
  const [participants, setParticipants] = useState<Participant[]>(
    initialRoom.room_participants ?? []
  );
  const [game, setGame] = useState<Game | null>(
    (initialRoom.games as Game[])?.[0] ?? null
  );
  const [error, setError] = useState<string | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const myParticipant = participants.find((p) => p.user_id === user?.id);
  const mySymbol = myParticipant?.player_symbol;
  const isCreator = room.created_by === user?.id;
  const isFull = participants.length >= 2;

  // Join realtime channel
  useEffect(() => {
    const channel = supabase.channel(`room:${roomCode}`);

    channel
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "rooms",
          filter: `room_code=eq.${roomCode}`,
        },
        (payload) => {
          setRoom(payload.new as Room);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "room_participants",
          filter: `room_id=eq.${initialRoom.id}`,
        },
        (payload) => {
          setParticipants((prev) => [...prev, payload.new as Participant]);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "games",
          filter: `room_id=eq.${initialRoom.id}`,
        },
        (payload) => {
          setGame(payload.new as Game);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "games",
          filter: `room_id=eq.${initialRoom.id}`,
        },
        (payload) => {
          setGame(payload.new as Game);
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, roomCode, initialRoom.id]);

  const handleStartGame = async () => {
    if (!isCreator || !game) return;

    setError(null);

    try {
      const { error } = await supabase
        .from("games")
        .update({ game_status: "active" })
        .eq("id", game.id);

      if (error) throw error;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start game");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <BrandMark />
            <h1 className="text-xl font-bold text-foreground">Room {roomCode}</h1>
          </div>
          <div className="flex items-center gap-3">
            <Badge
              variant={isFull ? "mint" : "orange"}
            >
              {isFull ? "Ready" : "Waiting for opponent..."}
            </Badge>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-danger bg-danger-soft p-3 text-danger text-sm">
            {error}
          </div>
        )}

        {/* Player cards */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card padding="md" className="flex flex-col items-center gap-2">
            <h3 className="text-sm font-semibold text-muted">Player X</h3>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-purple/25 bg-purple-soft text-xl font-bold text-purple">
              X
            </div>
            <p className="text-sm font-medium text-foreground">
              {participants.find((p) => p.player_symbol === "X")?.user_id ? "Joined" : "Waiting..."}
            </p>
            {participants.find((p) => p.player_symbol === "X")?.user_id === user?.id && (
              <span className="text-xs text-purple">You</span>
            )}
          </Card>

          <Card padding="md" className="flex flex-col items-center gap-2">
            <h3 className="text-sm font-semibold text-muted">Player O</h3>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-orange/25 bg-orange-soft text-xl font-bold text-orange">
              O
            </div>
            <p className="text-sm font-medium text-foreground">
              {participants.find((p) => p.player_symbol === "O")?.user_id ? "Joined" : "Waiting..."}
            </p>
            {participants.find((p) => p.player_symbol === "O")?.user_id === user?.id && (
              <span className="text-xs text-orange">You</span>
            )}
          </Card>
        </div>

        {!isFull && (
          <div className="flex justify-center">
            <Button variant="outline" disabled onClick={handleStartGame}>
              Waiting for second player
            </Button>
          </div>
        )}

        {isFull && game && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card padding="none">
                <Board
                  roomId={room.id}
                  gameId={game.id}
                  boardState={game.board_state as unknown[]}
                  currentTurn={game.current_turn as "X" | "O"}
                  mySymbol={mySymbol as "X" | "O"}
                  gameStatus={game.game_status as string}
                  winner={game.winner as "X" | "O" | null}
                  participants={participants.map((p) => ({
                    user_id: p.user_id,
                    player_symbol: p.player_symbol,
                  }))}
                />
              </Card>
            </div>
            <div className="flex flex-col gap-6">
              <Card padding="md" className="flex-1">
                <h3 className="text-sm font-semibold text-muted">Chat</h3>
                <Chat roomId={room.id} />
              </Card>
            </div>
          </div>
        )}

        {!isFull && (
          <div className="flex justify-center py-8">
            <p className="text-muted">Waiting for opponent to join...</p>
          </div>
        )}
      </div>
    </div>
  );
}
