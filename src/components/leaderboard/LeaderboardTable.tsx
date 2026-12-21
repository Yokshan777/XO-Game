"use client";

import { useAuth } from "@/components/auth/AuthProvider";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { LeaderboardEntry } from "@/types/database";

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
}

export function LeaderboardTable({ entries }: LeaderboardTableProps) {
  const { user } = useAuth();

  if (entries.length === 0) {
    return (
      <Card padding="lg" className="text-center">
        <p className="text-sm font-medium text-foreground">
          No ranked matches yet
        </p>
        <p className="mt-1 text-xs text-muted">
          Complete matches with a registered account to appear on the
          leaderboard.
        </p>
      </Card>
    );
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-subtle/60 text-xs font-semibold uppercase tracking-wider text-muted">
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Player</th>
              <th className="px-4 py-3 text-right">Wins</th>
              <th className="px-4 py-3 text-right">Losses</th>
              <th className="px-4 py-3 text-right hidden sm:table-cell">Draws</th>
              <th className="px-4 py-3 text-right hidden sm:table-cell">Games</th>
              <th className="px-4 py-3 text-right">Win %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {entries.map((entry) => {
              const isMe = user?.id === entry.user_id;
              const initial = (entry.username?.[0] ?? "P").toUpperCase();

              return (
                <tr
                  key={entry.user_id}
                  className={
                    isMe
                      ? "bg-mint-soft/40 font-medium"
                      : "hover:bg-subtle/40 transition-colors"
                  }
                >
                  <td className="px-4 py-3 font-mono text-xs font-bold">
                    {entry.rank <= 3 ? (
                      <Badge
                        variant={
                          entry.rank === 1
                            ? "mint"
                            : entry.rank === 2
                              ? "purple"
                              : "orange"
                        }
                      >
                        #{entry.rank}
                      </Badge>
                    ) : (
                      <span className="text-muted">#{entry.rank}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-subtle text-xs font-bold text-foreground">
                        {initial}
                      </span>
                      <span className="truncate max-w-[160px] text-foreground">
                        {entry.username}
                      </span>
                      {isMe ? <Badge variant="mint">You</Badge> : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-mint">
                    {entry.wins}
                  </td>
                  <td className="px-4 py-3 text-right text-muted">
                    {entry.losses}
                  </td>
                  <td className="px-4 py-3 text-right text-muted hidden sm:table-cell">
                    {entry.draws}
                  </td>
                  <td className="px-4 py-3 text-right text-muted hidden sm:table-cell">
                    {entry.total_games}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-foreground">
                    {entry.win_percentage.toFixed(1)}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
