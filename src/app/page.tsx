import Link from "next/link";
import { Check, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-10 sm:px-6 sm:py-14">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        {/* Editorial Hero Copy */}
        <section className="flex flex-col items-start gap-5 lg:col-span-7">
          <Badge variant="mint">Real-Time Three-Mark Tic-Tac-Toe</Badge>
          <h1 className="font-display text-4xl font-bold leading-[1.12] tracking-tight text-foreground sm:text-5xl">
            Think three moves ahead in{" "}
            <span className="text-purple">If</span>{" "}
            <span className="text-orange">u can</span>
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Each player holds at most three marks on the board. On your fourth
            move, relocate one of your own marks—creating fast, strategic
            multiplayer matches with persistent chat.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/room/create">
              <Button variant="primary" size="lg">
                Create Room
              </Button>
            </Link>
            <Link href="/room/join">
              <Button variant="outline" size="lg">
                Join Room
              </Button>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-sm text-muted">
            <Link
              href="/login"
              className="font-medium hover:text-purple transition-colors"
            >
              Sign in
            </Link>
            <span>·</span>
            <Link
              href="/register"
              className="font-medium hover:text-purple transition-colors"
            >
              Create account
            </Link>
            <span>·</span>
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-1 font-medium hover:text-orange transition-colors"
            >
              <Trophy className="h-3.5 w-3.5 text-orange" aria-hidden="true" />
              Leaderboard
            </Link>
          </div>
        </section>

        {/* Split-Header Match Preview Card */}
        <section className="lg:col-span-5" aria-label="Gameplay preview">
          <Card padding="none" className="overflow-hidden">
            <div className="bg-[#25232B] px-6 pt-6 pb-8 text-white dark:bg-[#1C1A24]">
              <div className="flex items-center justify-between text-xs text-white/75">
                <span className="font-medium">Three-Mark Rule</span>
                <span className="rounded-full bg-orange px-3 py-0.5 text-xs font-semibold text-white">
                  3 Marks Max
                </span>
              </div>
              <h2 className="font-display mt-3 text-2xl font-bold leading-snug">
                Select, move &amp; outsmart your rival
              </h2>
            </div>

            <div className="-mt-4 rounded-t-3xl bg-surface p-6">
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { val: "X", highlight: true },
                  { val: null, highlight: false },
                  { val: "O", highlight: false },
                  { val: null, highlight: false },
                  { val: "X", highlight: false },
                  { val: "O", highlight: false },
                  { val: "O", highlight: false },
                  { val: null, highlight: false },
                  { val: "X", highlight: false },
                ].map((cell, i) => (
                  <div
                    key={i}
                    className={`relative flex aspect-square items-center justify-center rounded-2xl border-2 text-2xl font-bold ${
                      cell.highlight
                        ? "border-mint bg-mint-soft/60"
                        : "border-border bg-background"
                    }`}
                  >
                    {cell.val === "X" ? (
                      <span className="text-purple">X</span>
                    ) : cell.val === "O" ? (
                      <span className="text-orange">O</span>
                    ) : null}
                    {cell.highlight ? (
                      <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-mint text-[#17161c]">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between text-xs text-muted">
                <span className="font-semibold text-purple">Player X · #7048D8</span>
                <span className="font-semibold text-orange">Player O · #FF873D</span>
              </div>
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
