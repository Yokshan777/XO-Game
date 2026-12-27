import { cn } from "@/lib/utils/cn";

export function BrandMark({
  className,
  showWordmark = true,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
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
      {showWordmark ? (
        <span className="text-base font-bold tracking-tight text-foreground">
          If u can
        </span>
      ) : null}
    </span>
  );
}
