import Link from "next/link";
import { Trophy } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { LeaderboardTable } from "@/components/leaderboard/LeaderboardTable";
import { Button } from "@/components/ui/Button";
import type { LeaderboardEntry } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Leaderboard — If u can",
  description: "Registered players ranked by total wins and win percentage.",
};

export default async function LeaderboardPage() {
  const supabase = await createServerSupabaseClient();

  const { data } = await supabase
    .from("player_statistics")
    .select(
      "user_id, wins, losses, draws, total_games, profiles!inner(username, avatar_url, is_guest)"
    )
    .eq("profiles.is_guest", false)
    .gt("total_games", 0);

  const entries: LeaderboardEntry[] = (data ?? [])
    .map((row) => {
      const profile = (
        row as unknown as {
          profiles?: {
            username?: string;
            avatar_url?: string | null;
          } | null;
        }
      ).profiles;
      const winPct =
        row.total_games > 0 ? (row.wins / row.total_games) * 100 : 0;
      return {
        user_id: row.user_id,
        username: profile?.username ?? "Player",
        avatar_url: profile?.avatar_url ?? null,
        wins: row.wins,
        losses: row.losses,
        draws: row.draws,
        total_games: row.total_games,
        win_percentage: winPct,
        rank: 0,
      };
    })
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.win_percentage !== a.win_percentage) {
        return b.win_percentage - a.win_percentage;
      }
      return b.total_games - a.total_games;
    })
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-orange/25 bg-orange-soft">
            <Trophy className="h-5 w-5 text-orange" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              <span className="text-gradient-warm">Leaderboard</span>
            </h1>
            <p className="text-xs text-muted">
              Registered players ranked by total wins, then win percentage.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/dashboard">
            <Button variant="outline" size="sm">
              Dashboard
            </Button>
          </Link>
          <Link href="/room/create">
            <Button variant="primary" size="sm">
              Play Now
            </Button>
          </Link>
        </div>
      </div>

      <LeaderboardTable entries={entries} />
    </div>
  );
}
