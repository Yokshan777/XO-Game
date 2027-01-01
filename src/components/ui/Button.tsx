import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "accent"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#2A0800] text-[#F4DBD8] hover:bg-[#3F140A] dark:bg-[#F4DBD8] dark:text-[#2A0800] dark:hover:bg-[#E8C8C4] border border-transparent focus-visible:ring-foreground/30",
  secondary:
    "bg-[#775144] text-[#F4DBD8] hover:bg-[#614035] border border-transparent focus-visible:ring-foreground/30",
  accent:
    "bg-[#C09891] text-[#2A0800] hover:bg-[#B08780] border border-transparent focus-visible:ring-foreground/30",
  outline:
    "bg-surface text-foreground border border-border-strong hover:bg-subtle focus-visible:ring-foreground/25",
  ghost:
    "bg-transparent text-muted hover:text-foreground hover:bg-subtle border border-transparent focus-visible:ring-foreground/25",
  danger:
    "bg-danger text-white hover:opacity-90 border border-transparent focus-visible:ring-danger/40",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm rounded-full gap-1.5",
  md: "h-10 px-5 text-sm rounded-full gap-2",
  lg: "h-12 px-7 text-base rounded-full gap-2.5",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      fullWidth = false,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-colors duration-150 cursor-pointer select-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none",
          variantClasses[variant],
          sizeClasses[size],
          fullWidth && "w-full",
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
