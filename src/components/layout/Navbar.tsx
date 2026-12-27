"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/components/auth/AuthProvider";
import { usePathname } from "next/navigation";

export function Navbar() {
  const { user, signOut, loading } = useAuth();
  const pathname = usePathname();

  if (loading) {
    return null;
  }

  const isAuthPage = pathname === "/login" || pathname === "/register";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/80 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link
          href="/"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple/40 shrink-0"
        >
          <BrandMark />
        </Link>

        {user ? (
          <nav aria-label="Primary navigation" className="flex items-center gap-1.5 sm:gap-2.5">
            {!isAuthPage && (
              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-muted transition-colors hover:bg-subtle hover:text-foreground"
              >
                <Trophy className="h-3.5 w-3.5 text-orange" aria-hidden="true" />
                <span className="hidden sm:inline">Leaderboard</span>
              </Link>
            )}
            {!isAuthPage && (
              <Link
                href="/dashboard"
                className="hidden sm:inline-flex rounded-full px-3 py-1.5 text-xs sm:text-sm font-medium text-muted transition-colors hover:bg-subtle hover:text-foreground"
              >
                Dashboard
              </Link>
            )}
            <ThemeToggle />
            <Button variant="outline" size="sm" onClick={() => signOut()}>
              Sign out
            </Button>
          </nav>
        ) : (
          <nav aria-label="Primary navigation" className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-muted transition-colors hover:bg-subtle hover:text-foreground"
            >
              <Trophy className="h-3.5 w-3.5 text-orange" aria-hidden="true" />
              <span className="hidden sm:inline">Leaderboard</span>
            </Link>
            <ThemeToggle />
            {!isAuthPage && (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="px-3 text-xs sm:px-4 sm:text-sm">
                    Log in
                  </Button>
                </Link>
                <Link href="/register" className="hidden sm:inline-flex">
                  <Button variant="primary" size="sm" className="px-3 text-xs sm:px-4 sm:text-sm">
                    Sign up
                  </Button>
                </Link>
              </>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
