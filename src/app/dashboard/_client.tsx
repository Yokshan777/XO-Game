"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { ArrowRight, MessageSquare, Plus, Trophy, Users } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { PlayerStatistics } from "@/types/database";

interface DashboardRoomItem {
  id: string;
  room_code: string;
  status: string;
  updated_at: string;
  my_symbol: string;
  opponent_name: string | null;
  last_message: string | null;
}

interface DashboardMatchItem {
  id: string;
  game_id: string;
  result_type: "x_win" | "o_win" | "draw";
  winner_id: string | null;
  completed_at: string;
}

let _supabase: ReturnType<typeof createBrowserSupabaseClient> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createBrowserSupabaseClient();
  }
  return _supabase;
}

export default function DashboardClient() {
  const { user, signOut, loading } = useAuth();
  const [rooms, setRooms] = useState<DashboardRoomItem[]>([]);
  const [stats, setStats] = useState<PlayerStatistics | null>(null);
  const [matches, setMatches] = useState<DashboardMatchItem[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!user) return;
    const supabase = getSupabase();
    let active = true;

    const loadDashboard = async () => {
      setFetching(true);

      const { data: participations } = await supabase
        .from("room_participants")
        .select(
          "player_symbol, room_id, rooms(id, room_code, status, updated_at, room_participants(user_id, player_symbol, profiles(username)), messages(message, created_at))"
        )
        .eq("user_id", user.id)
        .order("joined_at", { ascending: false });

      if (active && participations) {
        const mappedRooms: DashboardRoomItem[] = [];
        for (const p of participations) {
          const r = (
            p as unknown as {
              rooms?: {
                id: string;
                room_code: string;
                status: string;
                updated_at: string;
                room_participants?: Array<{
                  user_id: string;
                  profiles?: { username?: string } | null;
                }>;
                messages?: Array<{ message: string; created_at: string }>;
              } | null;
            }
          ).rooms;

          if (!r) continue;
          const opponent = r.room_participants?.find(
            (rp) => rp.user_id !== user.id
          );
          const sortedMsgs = [...(r.messages ?? [])].sort(
            (a, b) =>
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );

          mappedRooms.push({
            id: r.id,
            room_code: r.room_code,
            status: r.status,
            updated_at: r.updated_at,
            my_symbol: p.player_symbol,
            opponent_name: opponent?.profiles?.username ?? null,
            last_message: sortedMsgs[0]?.message ?? null,
          });
        }
        mappedRooms.sort(
          (a, b) =>
            new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
        );
        setRooms(mappedRooms);
      }

      if (!user.is_guest) {
        const [{ data: statRow }, { data: matchRows }] = await Promise.all([
          supabase
            .from("player_statistics")
            .select("*")
            .eq("user_id", user.id)
            .maybeSingle(),
          supabase
            .from("match_results")
            .select("id, game_id, result_type, winner_id, completed_at")
            .or(`player_x_id.eq.${user.id},player_o_id.eq.${user.id}`)
            .order("completed_at", { ascending: false })
            .limit(10),
        ]);

        if (active) {
          setStats(statRow ?? null);
          setMatches((matchRows as DashboardMatchItem[]) ?? []);
        }
      }

      if (active) {
        setFetching(false);
      }
    };

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [user]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-purple border-t-transparent" />
          <p className="text-sm text-muted">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-foreground">Sign in required</h1>
        <p className="text-sm text-muted">
          Sign in or enter as a guest to access your If u can dashboard.
        </p>
        <Link href="/login">
          <Button variant="primary">Go to Sign in</Button>
        </Link>
      </div>
    );
  }

  const activeRooms = rooms.filter(
    (r) => r.status === "waiting" || r.status === "active"
  );
  const previousRooms = rooms.filter(
    (r) => r.status === "completed" || r.status === "archived"
  );
  const winRate =
    stats && stats.total_games > 0
      ? Math.round((stats.wins / stats.total_games) * 100)
      : 0;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-foreground">
              Welcome, {user.username ?? "Player"}
            </h1>
            <Badge variant={user.is_guest ? "neutral" : "mint"}>
              {user.is_guest ? "Guest" : "Registered"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted">
            {user.is_guest
              ? "Guest sessions support room play and chat. Register to save permanent stats."
              : "Manage your active matches, reopen saved rooms, and track your rank."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/leaderboard">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Trophy className="h-4 w-4 text-orange" aria-hidden="true" />
              Leaderboard
            </Button>
          </Link>
          <Button variant="ghost" size="sm" onClick={() => signOut()}>
            Sign out
          </Button>
        </div>
      </div>

      {/* Quick Actions & Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card padding="md" className="flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Create Room
            </h2>
            <p className="mt-1 text-xs text-muted">
              Start a new three-mark Tic-Tac-Toe room and invite a friend.
            </p>
          </div>
          <Link href="/room/create">
            <Button variant="primary" fullWidth className="gap-1.5">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Room
            </Button>
          </Link>
        </Card>

        <Card padding="md" className="flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Join Room
            </h2>
            <p className="mt-1 text-xs text-muted">
              Enter a 6-character room code to join an open match.
            </p>
          </div>
          <Link href="/room/join">
            <Button variant="secondary" fullWidth className="gap-1.5">
              <Users className="h-4 w-4" aria-hidden="true" />
              Join Room
            </Button>
          </Link>
        </Card>

        <Card padding="none" className="overflow-hidden sm:col-span-2 lg:col-span-1">
          <div className="bg-gradient-panel px-5 pt-5 pb-6 text-white sm:px-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                {user.is_guest ? "Guest Session" : "Your Record"}
              </h2>
              <Badge variant={user.is_guest ? "neutral" : "mint"}>
                {user.is_guest ? "Guest" : `${winRate}% Win`}
              </Badge>
            </div>

            {!user.is_guest ? (
              <div className="mt-4 flex items-center gap-5">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                  <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                    <circle
                      cx="40"
                      cy="40"
                      r="34"
                      fill="none"
                      stroke="rgba(255,255,255,0.14)"
                      strokeWidth="7"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="34"
                      fill="none"
                      stroke="#c38f5b"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 34}
                      strokeDashoffset={
                        2 * Math.PI * 34 * (1 - winRate / 100)
                      }
                    />
                  </svg>
                  <span className="absolute text-sm font-bold text-white">
                    {winRate}%
                  </span>
                </div>

                <div className="grid flex-1 grid-cols-2 gap-y-2 text-center">
                  <div className="border-r border-white/15 pr-2">
                    <p className="text-base font-bold text-mint">
                      {stats?.wins ?? 0}
                    </p>
                    <p className="text-[11px] text-white/70">Wins</p>
                  </div>
                  <div className="pl-2">
                    <p className="text-base font-bold text-white">
                      {stats?.losses ?? 0}
                    </p>
                    <p className="text-[11px] text-white/70">Losses</p>
                  </div>
                  <div className="border-r border-white/15 pr-2">
                    <p className="text-base font-bold text-white">
                      {stats?.draws ?? 0}
                    </p>
                    <p className="text-[11px] text-white/70">Draws</p>
                  </div>
                  <div className="pl-2">
                    <p className="text-base font-bold text-orange">
                      {stats?.total_games ?? 0}
                    </p>
                    <p className="text-[11px] text-white/70">Total</p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-white/75">
                Register an account to track permanent wins, losses, and
                leaderboard rank.
              </p>
            )}
          </div>
          <div className="-mt-3 rounded-t-3xl bg-surface px-5 py-3 text-center">
            <Link
              href="/leaderboard"
              className="text-xs font-semibold text-purple hover:underline"
            >
              View Global Leaderboard →
            </Link>
          </div>
        </Card>
      </div>

      {/* Active & Previous Rooms */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card padding="md" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">
              Active Rooms
            </h2>
            <Badge variant="purple">{activeRooms.length}</Badge>
          </div>
          {fetching ? (
            <p className="text-xs text-muted">Loading rooms...</p>
          ) : activeRooms.length === 0 ? (
            <p className="text-xs text-muted">
              No active rooms. Create or join one above.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {activeRooms.map((r) => (
                <Link
                  key={r.id}
                  href={`/room/${r.room_code}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3 transition-colors hover:border-purple/40 hover:bg-subtle"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-foreground">
                        {r.room_code}
                      </span>
                      <Badge
                        variant={r.status === "active" ? "mint" : "orange"}
                      >
                        {r.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      vs {r.opponent_name ?? "Waiting for opponent"}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card padding="md" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">
              Previous Rooms &amp; Conversations
            </h2>
            <Badge variant="neutral">{previousRooms.length}</Badge>
          </div>
          {fetching ? (
            <p className="text-xs text-muted">Loading saved rooms...</p>
          ) : previousRooms.length === 0 ? (
            <p className="text-xs text-muted">
              Completed rooms and their chat histories will appear here.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {previousRooms.map((r) => (
                <Link
                  key={r.id}
                  href={`/room/${r.room_code}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3 transition-colors hover:border-border-strong hover:bg-subtle"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-foreground">
                        {r.room_code}
                      </span>
                      <span className="text-xs text-muted">
                        vs {r.opponent_name ?? "Opponent"}
                      </span>
                    </div>
                    {r.last_message ? (
                      <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted">
                        <MessageSquare className="h-3 w-3 shrink-0" />
                        <span className="truncate">{r.last_message}</span>
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-muted">
                        Reopen room &amp; chat
                      </p>
                    )}
                  </div>
                  <span className="text-[11px] text-muted shrink-0">
                    {formatDistanceToNow(new Date(r.updated_at), {
                      addSuffix: true,
                    })}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Match History (Registered users) */}
      {!user.is_guest ? (
        <Card padding="md" className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-foreground">
            Recent Match History
          </h2>
          {matches.length === 0 ? (
            <p className="text-xs text-muted">No completed matches yet.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {matches.map((m) => {
                const isWin = m.winner_id === user.id;
                const isDraw = m.result_type === "draw";
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={isDraw ? "neutral" : isWin ? "mint" : "danger"}
                      >
                        {isDraw ? "Draw" : isWin ? "Victory" : "Defeat"}
                      </Badge>
                      <span className="text-xs text-muted">
                        {m.result_type === "x_win"
                          ? "Player X won"
                          : m.result_type === "o_win"
                            ? "Player O won"
                            : "Draw"}
                      </span>
                    </div>
                    <span className="text-xs text-muted">
                      {formatDistanceToNow(new Date(m.completed_at), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      ) : null}
    </div>
  );
}
