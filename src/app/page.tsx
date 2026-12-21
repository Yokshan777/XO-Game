import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-12 sm:px-6 sm:py-16">
      <section className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
        <Badge variant="mint">Real-Time Three-Mark Tic-Tac-Toe</Badge>
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          Think three moves ahead in{" "}
          <span className="text-purple">If</span>{" "}
          <span className="text-orange">u can</span>
        </h1>
        <p className="text-base leading-relaxed text-muted sm:text-lg">
          A real-time multiplayer three-mark Tic-Tac-Toe platform with
          persistent rooms, integrated chat, and competitive leaderboards.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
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
        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          <Link href="/login" className="text-sm text-muted hover:text-purple transition-colors">
            Sign in
          </Link>
          <span className="text-xs text-muted">·</span>
          <Link href="/register" className="text-sm text-muted hover:text-purple transition-colors">
            Create account
          </Link>
          <span className="text-xs text-muted">·</span>
          <Link href="/leaderboard" className="text-sm text-muted hover:text-purple transition-colors">
            Leaderboard
          </Link>
        </div>
      </section>

      <section
        aria-label="Design system preview"
        className="grid gap-4 sm:grid-cols-3"
      >
        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground">
              Player X
            </span>
            <Badge variant="purple">#7048D8</Badge>
          </div>
          <div className="flex h-16 items-center justify-center rounded-xl border border-purple/25 bg-purple-soft text-3xl font-bold text-purple">
            X
          </div>
          <p className="text-xs text-muted">
            Primary purple reserved for Player X marks and turn indicators.
          </p>
        </Card>

        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground">
              Player O
            </span>
            <Badge variant="orange">#FF873D</Badge>
          </div>
          <div className="flex h-16 items-center justify-center rounded-xl border border-orange/25 bg-orange-soft text-3xl font-bold text-orange">
            O
          </div>
          <p className="text-xs text-muted">
            Primary orange reserved for Player O marks and turn indicators.
          </p>
        </Card>

        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground">
              Highlights
            </span>
            <Badge variant="mint">#66BFA5</Badge>
          </div>
          <div className="flex h-16 items-center justify-center rounded-xl border border-mint/30 bg-mint-soft text-sm font-semibold text-mint">
            Selected &amp; Confirmed
          </div>
          <p className="text-xs text-muted">
            Soft mint for success states, mark selection, and confirmations.
          </p>
        </Card>
      </section>
    </div>
  );
}
