"use client";

import Link from "next/link";

export function Footer() {
  return (
    <footer
      className="border-t border-border bg-surface/80 backdrop-blur-sm pt-8 pb-4"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-6 px-4 sm:px-6 sm:flex-row">
        <div className="flex flex-col items-center gap-2 sm:text-left">
          <Link href="/" className="flex items-center gap-2.5">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface"
              aria-hidden="true"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5"
                  stroke="var(--color-purple)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <circle
                  cx="16"
                  cy="16"
                  r="4.2"
                  stroke="var(--color-orange)"
                  strokeWidth="2.8"
                />
              </svg>
            </span>
            <span className="text-base font-bold tracking-tight text-foreground">
              If u can
            </span>
          </Link>
          <p className="text-xs text-muted">
            Real-time Three-Mark Tic-Tac-Toe · Persistent chat · Leaderboards
          </p>
        </div>

        <nav className="flex items-center gap-6 text-xs font-medium uppercase tracking-[0.2em] text-muted">
          <Link
            href="/"
            className="text-foreground hover:text-purple transition-colors"
          >
            Home
          </Link>
          <Link
            href="/leaderboard"
            className="text-foreground hover:text-purple transition-colors"
          >
            Leaderboard
          </Link>
          <Link
            href="/dashboard"
            className="text-foreground hover:text-purple transition-colors"
          >
            Dashboard
          </Link>
        </nav>
      </div>
    </footer>
  );
}
