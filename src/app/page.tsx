import { Button } from "@/components/ui/Button";
import Link from "next/link";

const DIAL_TICKS = Array.from({ length: 36 }, (_, i) => i);

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-14 px-4 py-12 sm:px-6 sm:py-16">
      <section className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
        <span className="inline-flex items-center rounded-full border border-border-strong bg-surface px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
          Real-Time Three-Mark Tic-Tac-Toe
        </span>
        <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          Think three moves ahead in If u can
        </h1>
        <p className="max-w-lg text-base leading-relaxed text-muted">
          A minimal, tactile multiplayer Tic-Tac-Toe where only your three most
          recent marks survive on the board.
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
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/login"
            className="text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            Sign in
          </Link>
          <span className="text-xs text-muted">·</span>
          <Link
            href="/register"
            className="text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            Create account
          </Link>
          <span className="text-xs text-muted">·</span>
          <Link
            href="/leaderboard"
            className="text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            Leaderboard
          </Link>
        </div>
      </section>

      {/* Espresso & Cream Split Showcase */}
      <section
        aria-label="Game mechanics overview"
        className="grid gap-6 md:grid-cols-2"
      >
        {/* Left Card: Radial Tick Dial + Blush Cream Lower Sheet */}
        <div className="flex flex-col overflow-hidden rounded-[28px] border border-border bg-[#2A0800] text-[#F4DBD8]">
          <div className="relative flex flex-col items-center justify-center px-6 py-10">
            <div className="relative flex h-44 w-44 items-center justify-center">
              <svg viewBox="0 0 160 160" className="h-full w-full" aria-hidden="true">
                {DIAL_TICKS.map((tick) => {
                  const angle = (tick * 10 * Math.PI) / 180;
                  const isActive = tick >= 14 && tick <= 22;
                  const inner = isActive ? 54 : 60;
                  const outer = 72;
                  const x1 = 80 + inner * Math.cos(angle);
                  const y1 = 80 + inner * Math.sin(angle);
                  const x2 = 80 + outer * Math.cos(angle);
                  const y2 = 80 + outer * Math.sin(angle);
                  return (
                    <line
                      key={tick}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isActive ? "#F4DBD8" : "rgba(190,168,167,0.28)"}
                      strokeWidth={isActive ? "2.4" : "1.2"}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>
              <div className="absolute flex flex-col items-center text-center">
                <span className="text-4xl font-light tracking-tight text-[#F4DBD8]">
                  3<span className="text-sm align-top text-[#BEA8A7] ml-0.5">max</span>
                </span>
                <span className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[#BEA8A7]">
                  Active Marks
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-6 rounded-t-[26px] bg-[#F4DBD8] px-6 py-6 text-[#2A0800]">
            <div className="text-center">
              <h2 className="text-xl font-semibold tracking-tight">
                Three-Mark Rule
              </h2>
              <p className="mt-1 text-xs text-[#775144]">
                No draws. Pure tactical foresight.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#BEA8A7] pt-4">
                <div>
                  <p className="text-xl font-light">4th</p>
                  <p className="text-[11px] text-[#775144]">Move Fades Oldest</p>
                </div>
                <div>
                  <p className="text-xl font-light">0</p>
                  <p className="text-[11px] text-[#775144]">Stalemate Draws</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1 rounded-full bg-[#2A0800] p-1 text-xs text-[#BEA8A7]">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#775144] font-medium text-[#F4DBD8]">
                  X
                </span>
                <span className="px-2.5 text-[#F4DBD8]">vs</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#471D12] font-medium text-[#C09891]">
                  O
                </span>
              </div>
              <Link href="/room/create">
                <span className="inline-flex h-10 items-center justify-center rounded-full bg-[#2A0800] px-6 text-sm font-medium text-[#F4DBD8] transition-colors hover:bg-[#3F140A]">
                  Play
                </span>
              </Link>
            </div>
          </div>
        </div>

        {/* Right Card: Organic Contour + Blush Cream Lower Sheet */}
        <div className="flex flex-col overflow-hidden rounded-[28px] border border-border bg-[#2A0800] text-[#F4DBD8]">
          <div className="relative flex flex-col items-center justify-center px-6 py-10">
            <span className="mb-3 text-[10px] uppercase tracking-[0.22em] text-[#BEA8A7]">
              Fast
            </span>
            <div className="flex items-center gap-4">
              <span className="-rotate-90 text-[10px] uppercase tracking-[0.2em] text-[#BEA8A7]">
                Tactical
              </span>
              <div className="relative flex h-36 w-36 items-center justify-center">
                <div
                  className="h-32 w-32 rounded-[44%_56%_62%_38%/48%_40%_60%_52%] border border-[#F4DBD8]/60"
                  style={{
                    background:
                      "radial-gradient(circle at 65% 32%, rgba(192,152,145,0.75), rgba(119,81,68,0.55) 55%, rgba(42,8,0,0.95) 85%)",
                  }}
                />
                <div className="absolute right-7 top-7 h-6 w-6 rounded-full bg-[#F4DBD8] shadow-sm" />
              </div>
              <span className="rotate-90 text-[10px] uppercase tracking-[0.2em] text-[#BEA8A7]">
                Realtime
              </span>
            </div>
            <span className="mt-3 text-[10px] uppercase tracking-[0.22em] text-[#BEA8A7]">
              Persistent
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-6 rounded-t-[26px] bg-[#F4DBD8] px-6 py-6 text-[#2A0800]">
            <div className="text-center">
              <h2 className="text-xl font-semibold tracking-tight">
                Live Rooms &amp; Chat
              </h2>
              <p className="mt-1 text-xs text-[#775144]">
                6-character room codes, live presence, and saved match history.
              </p>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 rounded-full bg-[#2A0800] px-4 py-2 text-xs text-[#F4DBD8]">
                <span className="h-2 w-2 rounded-full bg-[#C09891]" />
                <span>Realtime Sync</span>
              </div>
              <Link href="/room/join">
                <span className="inline-flex h-10 items-center justify-center rounded-full bg-[#2A0800] px-6 text-sm font-medium text-[#F4DBD8] transition-colors hover:bg-[#3F140A]">
                  Join
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
