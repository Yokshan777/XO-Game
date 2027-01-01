"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Gamepad2,
  Link2,
  LogOut,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Wifi,
  WifiOff,
} from "lucide-react";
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

interface RoomClientProps {
  initialRoom: Room;
  roomCode: string;
}

export function RoomClient({ initialRoom, roomCode }: RoomClientProps) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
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
  const [leaving, setLeaving] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Mobile independently collapsible sections (Game expanded, Chat collapsed by default)
  const [mobileGameOpen, setMobileGameOpen] = useState(true);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const playerX = participants.find((p) => p.player_symbol === "X");
  const playerO = participants.find((p) => p.player_symbol === "O");
  const myParticipant = participants.find((p) => p.user_id === user?.id);
  const mySymbol = myParticipant?.player_symbol;
  const isFull = participants.length >= 2;

  const playerXName =
    playerX?.profiles?.username ??
    (playerX ? "Player X" : "Waiting for player...");
  const playerOName =
    playerO?.profiles?.username ??
    (playerO ? "Player O" : "Waiting for player...");

  const playerXOnline = playerX ? onlineUserIds.has(playerX.user_id) : false;
  const playerOOnline = playerO ? onlineUserIds.has(playerO.user_id) : false;
  const isClosed = room.status === "closed" || room.status === "archived";
  const isCompleted =
    room.status === "completed" || game?.game_status === "completed";
  const opponent = participants.find((p) => p.user_id !== user?.id);
  const opponentOnline = opponent ? onlineUserIds.has(opponent.user_id) : false;
  const isPlayerDisconnected =
    Boolean(myParticipant) && isFull && !isClosed && !isCompleted && !opponentOnline;
  const unauthorizedThirdPlayer = Boolean(user && isFull && !myParticipant);

  const roomStatusBadge = (() => {
    if (isClosed) {
      return <Badge variant="danger">Room Closed</Badge>;
    }
    if (isCompleted) {
      return <Badge variant="mint">Match Completed</Badge>;
    }
    if (isPlayerDisconnected) {
      return <Badge variant="orange">Player Disconnected</Badge>;
    }
    if (isFull && game?.game_status === "active") {
      return <Badge variant="mint">Active Match</Badge>;
    }
    if (isFull) {
      return <Badge variant="mint">Ready to Play</Badge>;
    }
    return <Badge variant="orange">Waiting for Opponent</Badge>;
  })();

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
      const res = await fetch("/api/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Could not join room");
      await refreshRoomState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join room");
    } finally {
      setJoining(false);
    }
  };

  const handleLeaveOrCloseRoom = async () => {
    setLeaving(true);
    setError(null);
    try {
      const endpoint = isFull
        ? `/api/rooms/${roomCode}/leave`
        : `/api/rooms/${roomCode}/close`;
      const res = await fetch(endpoint, { method: "POST" });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Could not close room");
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not leave room");
      setLeaving(false);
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
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-5 sm:px-6">
        {/* Room Header */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <BrandMark showWordmark={false} />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-foreground sm:text-xl">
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
            {roomStatusBadge}
            {!isClosed && (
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
            )}
            {myParticipant && !isClosed && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLeaveOrCloseRoom}
                disabled={leaving}
                className="gap-1.5 text-danger hover:text-danger"
              >
                <LogOut className="h-3.5 w-3.5" />
                {leaving ? "Closing..." : isFull ? "Leave Room" : "Close Room"}
              </Button>
            )}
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
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <Card padding="sm" className="flex items-center justify-between gap-2 sm:p-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border border-purple/25 bg-purple-soft text-base sm:text-lg font-bold text-purple">
                X
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-xs sm:text-sm font-semibold text-foreground">
                    {playerXName}
                  </p>
                  {playerX?.user_id === user?.id ? (
                    <Badge variant="purple" className="hidden sm:inline-flex">
                      You
                    </Badge>
                  ) : null}
                </div>
                <p className="text-[11px] text-muted">Player X</p>
              </div>
            </div>
            {playerX ? (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted shrink-0"
                title={playerXOnline ? "Online" : "Away"}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    playerXOnline ? "bg-mint" : "bg-border-strong"
                  }`}
                />
                <span className="hidden sm:inline">
                  {playerXOnline ? "Online" : "Away"}
                </span>
              </span>
            ) : null}
          </Card>

          <Card padding="sm" className="flex items-center justify-between gap-2 sm:p-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border border-orange/25 bg-orange-soft text-base sm:text-lg font-bold text-orange">
                O
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-xs sm:text-sm font-semibold text-foreground">
                    {playerOName}
                  </p>
                  {playerO?.user_id === user?.id ? (
                    <Badge variant="orange" className="hidden sm:inline-flex">
                      You
                    </Badge>
                  ) : null}
                </div>
                <p className="text-[11px] text-muted">Player O</p>
              </div>
            </div>
            {playerO ? (
              <span
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted shrink-0"
                title={playerOOnline ? "Online" : "Away"}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    playerOOnline ? "bg-mint" : "bg-border-strong"
                  }`}
                />
                <span className="hidden sm:inline">
                  {playerOOnline ? "Online" : "Away"}
                </span>
              </span>
            ) : null}
          </Card>
        </div>

        {/* Room Closed / Unauthorized 3rd Player / Waiting / Join Prompt */}
        {isClosed ? (
          <Card padding="lg" className="flex flex-col items-center gap-4 text-center">
            <p className="text-base font-semibold text-foreground">
              This room is closed
            </p>
            <p className="text-xs text-muted max-w-md">
              This match has ended or was closed by a player. Create a new room to play again.
            </p>
            <Link href="/dashboard">
              <Button variant="primary">Back to Dashboard</Button>
            </Link>
          </Card>
        ) : unauthorizedThirdPlayer ? (
          <Card padding="lg" className="flex flex-col items-center gap-4 text-center">
            <ShieldAlert className="h-8 w-8 text-danger" aria-hidden="true" />
            <p className="text-base font-semibold text-foreground">
              Room is full (2/2 players)
            </p>
            <p className="text-xs text-muted max-w-md">
              Only the two assigned players can participate in this private room.
            </p>
            <Link href="/dashboard">
              <Button variant="primary">Back to Dashboard</Button>
            </Link>
          </Card>
        ) : !isFull && (
          <Card padding="lg" className="flex flex-col items-center gap-4 text-center">
            {!authLoading && !user ? (
              <>
                <p className="text-sm font-medium text-foreground">
                  Sign in with your account to join this room.
                </p>
                <Link href={`/login?next=/room/${roomCode}`}>
                  <Button variant="primary">Sign in</Button>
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

        {/* Active / Completed Game + Integrated Chat
            Desktop: Board prominently displayed with Chat directly underneath.
            Mobile: Independently collapsible Game (default open) & Chat (default collapsed),
            both kept mounted to preserve board state, scroll position, drafts, and subscriptions. */}
        {isFull && game && !isClosed && !unauthorizedThirdPlayer ? (
          <div className="flex flex-col gap-4">
            {/* Mobile Game Collapsible Header */}
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setMobileGameOpen((v) => !v)}
                aria-expanded={mobileGameOpen}
                className="flex w-full items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3 text-left text-sm font-semibold text-foreground transition-colors hover:bg-subtle cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Gamepad2 className="h-4 w-4 text-purple" aria-hidden="true" />
                  Game Board
                  <Badge
                    variant={
                      game.current_turn === "X" ? "purple" : "orange"
                    }
                  >
                    Turn: {game.current_turn}
                  </Badge>
                </span>
                {mobileGameOpen ? (
                  <ChevronUp className="h-4 w-4 text-muted" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted" />
                )}
              </button>
            </div>

            <div className={mobileGameOpen ? "block" : "hidden lg:block"}>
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

            {/* Mobile Chat Collapsible Header */}
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setMobileChatOpen((v) => !v)}
                aria-expanded={mobileChatOpen}
                className="flex w-full items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3 text-left text-sm font-semibold text-foreground transition-colors hover:bg-subtle cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <MessageSquare
                    className="h-4 w-4 text-orange"
                    aria-hidden="true"
                  />
                  Room Chat
                  {unreadChatCount > 0 ? (
                    <Badge variant="mint">{unreadChatCount} new</Badge>
                  ) : null}
                </span>
                {mobileChatOpen ? (
                  <ChevronUp className="h-4 w-4 text-muted" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted" />
                )}
              </button>
            </div>

            <div className={mobileChatOpen ? "block" : "hidden lg:block"}>
              <Chat
                roomId={room.id}
                isExpanded={isDesktop || mobileChatOpen}
                onUnreadCountChange={setUnreadChatCount}
              />
            </div>
          </div>
        ) : myParticipant ? (
          /* Allow participants in waiting rooms to still chat */
          <Chat
            roomId={room.id}
            isExpanded={true}
            onUnreadCountChange={setUnreadChatCount}
          />
        ) : null}
      </div>
    </div>
  );
}
