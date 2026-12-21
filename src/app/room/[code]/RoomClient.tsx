"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Link2, RefreshCw, Wifi, WifiOff } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useAuth } from "@/components/auth/AuthProvider";
import { useRealtimeRoom } from "@/hooks/useRealtimeRoom";
import { Board } from "@/components/game/Board";
import { Chat } from "@/components/chat/Chat";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { BrandMark } from "@/components/ui/BrandMark";
import type { Database } from "@/types/database";

type Room = Database["public"]["Tables"]["rooms"]["Row"];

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
  const { user, loading: authLoading } = useAuth();
  const {
    room,
    participants,
    game,
    connectionStatus,
    onlineUserIds,
    refreshRoomState,
  } = useRealtimeRoom({
    initialRoom,
    roomCode,
    userId: user?.id,
    username: user?.username,
  });

  const [joining, setJoining] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const playerX = participants.find((p) => p.player_symbol === "X");
  const playerO = participants.find((p) => p.player_symbol === "O");
  const myParticipant = participants.find((p) => p.user_id === user?.id);
  const mySymbol = myParticipant?.player_symbol;
  const isFull = participants.length >= 2;

  const playerXName =
    playerX?.profiles?.username ?? (playerX ? "Player X" : "Waiting for player...");
  const playerOName =
    playerO?.profiles?.username ?? (playerO ? "Player O" : "Waiting for player...");

  const playerXOnline = playerX ? onlineUserIds.has(playerX.user_id) : false;
  const playerOOnline = playerO ? onlineUserIds.has(playerO.user_id) : false;

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(roomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyInviteLink = async () => {
    const inviteUrl = `${window.location.origin}/room/${roomCode}`;
    await navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleJoinAsOpponent = async () => {
    setJoining(true);
    setError(null);
    try {
      const supabase = getSupabase();
      const { error: rpcError } = await supabase.rpc("join_room_by_code", {
        p_room_code: roomCode,
      });
      if (rpcError) throw new Error(rpcError.message);
      await refreshRoomState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join room");
    } finally {
      setJoining(false);
    }
  };

  const connectionBadge = (() => {
    switch (connectionStatus) {
      case "connected":
        return (
          <Badge variant="mint" className="gap-1.5">
            <Wifi className="h-3 w-3" aria-hidden="true" />
            Live
          </Badge>
        );
      case "reconnecting":
      case "connecting":
        return (
          <Badge variant="orange" className="gap-1.5">
            <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
            {connectionStatus === "connecting" ? "Connecting" : "Reconnecting"}
          </Badge>
        );
      case "offline":
        return (
          <Badge variant="danger" className="gap-1.5">
            <WifiOff className="h-3 w-3" aria-hidden="true" />
            Offline
          </Badge>
        );
    }
  })();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <BrandMark showWordmark={false} />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-foreground">
                  Room{" "}
                  <span className="font-mono tracking-wider">{roomCode}</span>
                </h1>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-surface text-muted hover:text-foreground hover:bg-subtle transition-colors cursor-pointer"
                  aria-label="Copy room code"
                  title="Copy room code"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-mint" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <p className="text-xs text-muted">
                If u can · Three-Mark Tic-Tac-Toe
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {connectionBadge}
            <Badge variant={isFull ? "mint" : "orange"}>
              {isFull ? "Match Ready" : "Waiting for Player 2"}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyInviteLink}
              className="gap-1.5"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-mint" />
                  Copied Link
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  Invite Link
                </>
              )}
            </Button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger-soft p-3 text-sm text-danger"
          >
            {error}
          </div>
        )}

        {/* Player Identity & Presence Cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Card padding="md" className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-purple/25 bg-purple-soft text-lg font-bold text-purple">
                X
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {playerXName}
                  </p>
                  {playerX?.user_id === user?.id ? (
                    <Badge variant="purple">You</Badge>
                  ) : null}
                  {playerX?.profiles?.is_guest ? (
                    <Badge variant="neutral">Guest</Badge>
                  ) : null}
                </div>
                <p className="text-xs text-muted">Player X</p>
              </div>
            </div>
            {playerX ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted shrink-0">
                <span
                  className={`h-2 w-2 rounded-full ${
                    playerXOnline ? "bg-mint" : "bg-border-strong"
                  }`}
                />
                {playerXOnline ? "Online" : "Away"}
              </span>
            ) : null}
          </Card>

          <Card padding="md" className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-orange/25 bg-orange-soft text-lg font-bold text-orange">
                O
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {playerOName}
                  </p>
                  {playerO?.user_id === user?.id ? (
                    <Badge variant="orange">You</Badge>
                  ) : null}
                  {playerO?.profiles?.is_guest ? (
                    <Badge variant="neutral">Guest</Badge>
                  ) : null}
                </div>
                <p className="text-xs text-muted">Player O</p>
              </div>
            </div>
            {playerO ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted shrink-0">
                <span
                  className={`h-2 w-2 rounded-full ${
                    playerOOnline ? "bg-mint" : "bg-border-strong"
                  }`}
                />
                {playerOOnline ? "Online" : "Away"}
              </span>
            ) : null}
          </Card>
        </div>

        {/* Waiting state or Join prompt */}
        {!isFull && (
          <Card padding="lg" className="flex flex-col items-center gap-4 text-center">
            {!authLoading && !user ? (
              <>
                <p className="text-sm font-medium text-foreground">
                  Sign in or enter as a guest to join this room.
                </p>
                <Link href="/login">
                  <Button variant="primary">Sign in / Play as Guest</Button>
                </Link>
              </>
            ) : !myParticipant && room.status === "waiting" ? (
              <>
                <p className="text-sm font-medium text-foreground">
                  A seat is open! Join as Player O to start the match.
                </p>
                <Button
                  variant="secondary"
                  onClick={handleJoinAsOpponent}
                  disabled={joining}
                >
                  {joining ? "Joining..." : "Join as Player O"}
                </Button>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-foreground">
                  Waiting for your opponent to join…
                </p>
                <p className="text-xs text-muted max-w-md">
                  Share room code{" "}
                  <span className="font-mono font-semibold text-foreground">
                    {roomCode}
                  </span>{" "}
                  or click <strong>Invite Link</strong> above. The match will
                  start automatically as soon as Player O joins.
                </p>
              </>
            )}
          </Card>
        )}

        {/* Active / Completed Game + Chat */}
        {isFull && game && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Board
                roomId={room.id}
                gameId={game.id}
                boardState={game.board_state}
                currentTurn={game.current_turn as "X" | "O"}
                mySymbol={mySymbol as "X" | "O" | undefined}
                gameStatus={game.game_status}
                winner={game.winner}
                moveCount={game.move_count}
                playerXName={playerXName}
                playerOName={playerOName}
              />
            </div>
            <div className="flex flex-col">
              <Chat roomId={room.id} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
