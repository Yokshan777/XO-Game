import Link from "next/link";
import { BrandMark } from "@/components/ui/BrandMark";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/Button";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple/40"
        >
          <BrandMark />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-2 sm:gap-3"
        >
          <Link
            href="/leaderboard"
            className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-subtle hover:text-foreground sm:inline-flex"
          >
            Leaderboard
          </Link>
          <Link
            href="/dashboard"
            className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-subtle hover:text-foreground sm:inline-flex"
          >
            Dashboard
          </Link>
          <ThemeToggle />
          <Link href="/login" className="hidden sm:inline-flex">
            <Button variant="outline" size="sm">
              Sign in
            </Button>
          </Link>
        </nav>
      </div>
    </header>
  );
}
