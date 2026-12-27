import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingClasses: Record<NonNullable<CardProps["padding"]>, string> = {
  none: "",
  sm: "p-4",
  md: "p-6",
  lg: "p-8",
};

export function Card({
  className,
  padding = "md",
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-border bg-surface text-foreground shadow-[0_24px_60px_-34px_rgba(60,45,30,0.25)] dark:shadow-[0_28px_70px_-36px_rgba(0,0,0,0.8)]",
        paddingClasses[padding],
        className
      )}
      {...props}
    />
  );
}
