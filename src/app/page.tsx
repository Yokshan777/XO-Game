import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export const metadata = {
  title: "If u can — Multiplayer Tic-Tac-Toe",
  description:
    "Play real-time three-mark Tic-Tac-Toe with friends across devices, complete with persistent rooms, integrated chat, and leaderboards.",
};

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-10 sm:px-6 sm:py-14">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        {/* Editorial Hero Copy */}
        <section className="flex flex-col items-start gap-6 lg:col-span-7">
          <h1 className="font-display text-4xl font-bold leading-[1.12] tracking-tight text-foreground sm:text-5xl">
            If u can: think three moves ahead
          </h1>

          <div className="flex flex-wrap items-center gap-3">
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
        </section>

        {/* How to Play */}
        <section className="lg:col-span-12 mt-8 border-t border-border pt-8">
          <h2 className="text-xl font-bold text-foreground mb-4">How to play</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="text-sm font-semibold text-foreground mb-2">1. Place your marks</h3>
              <p className="text-sm text-muted leading-relaxed">
                On your turn, place your mark (X or O) in any empty cell. You
                can have up to <span className="font-semibold">3 marks</span> on
                the board at once.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="text-sm font-semibold text-foreground mb-2">2. Move after 3 marks</h3>
              <p className="text-sm text-muted leading-relaxed">
                Once you have 3 marks on the board, you must{" "}
                <span className="font-semibold">move one</span>: remove one of
                your existing marks and place it in an empty cell. You can never
                have more than 3 marks.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="text-sm font-semibold text-foreground mb-2">3. Win by line</h3>
              <p className="text-sm text-muted leading-relaxed">
                Get <span className="font-semibold">3 of your marks in a
                straight line</span> — horizontal, vertical, or diagonal — to win
                the match.
              </p>
            </div>
          </div>
        </section>

        {/* Split-Header Match Preview Card */}
        <section className="lg:col-span-5" aria-label="Gameplay preview">
          <Card padding="none" className="overflow-hidden">
            <div className="bg-gradient-panel px-6 pt-6 pb-8 text-white sm:px-6">
              <div className="flex items-center justify-between text-xs text-white/75">
                <span className="font-medium">Three-Mark Rule</span>
                <span className="rounded-full bg-mint px-3 py-0.5 text-xs font-bold text-[#1d2432]">
                  3 Marks Max
                </span>
              </div>
              <h2 className="font-display mt-3 text-2xl font-bold leading-snug text-white">
                Select, move &amp; outsmart your rival
              </h2>
            </div>

            <div className="-mt-4 rounded-t-3xl bg-surface p-6 sm:p-8">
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
                      <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-mint text-[#1d2432]">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between text-xs text-muted">
                <span className="font-semibold text-purple">Player X</span>
                <span className="font-semibold text-orange">Player O</span>
              </div>
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
