import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeVariant = "neutral" | "purple" | "orange" | "mint" | "danger";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: "bg-subtle text-muted border-border",
  purple: "bg-purple-soft text-purple border-purple/25",
  orange: "bg-orange-soft text-orange border-orange/25",
  mint: "bg-mint-soft text-mint border-mint/30",
  danger: "bg-danger-soft text-danger border-danger/25",
};

export function Badge({
  className,
  variant = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
