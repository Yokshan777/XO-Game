"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";
import { cn } from "@/lib/utils/cn";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme, mounted } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        mounted
          ? `Switch to ${theme === "dark" ? "light" : "dark"} mode`
          : "Toggle theme"
      }
      title={
        mounted
          ? `Switch to ${theme === "dark" ? "light" : "dark"} mode`
          : "Toggle theme"
      }
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground",
        "transition-colors duration-150 hover:bg-subtle hover:border-border-strong cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple/30",
        className
      )}
    >
      {mounted ? (
        theme === "dark" ? (
          <Sun className="h-4 w-4 text-orange" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 text-purple" aria-hidden="true" />
        )
      ) : (
        <span className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
