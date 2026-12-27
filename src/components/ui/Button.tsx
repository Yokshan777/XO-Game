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
    "bg-gradient-warm text-white border border-transparent shadow-[0_10px_20px_-10px_rgba(180,123,71,0.45)] hover:bg-gradient-warm hover:shadow-[0_10px_24px_-10px_rgba(180,123,71,0.55)] focus-visible:ring-purple/40",
  secondary:
    "bg-gradient-cool text-white border border-transparent shadow-[0_10px_20px_-10px_rgba(91,112,134,0.45)] hover:bg-gradient-cool hover:shadow-[0_10px_24px_-10px_rgba(91,112,134,0.55)] focus-visible:ring-orange/40",
  accent:
    "bg-gradient-warm text-[#1d2432] border border-transparent shadow-[0_10px_20px_-10px_rgba(180,123,71,0.45)] hover:bg-gradient-warm hover:shadow-[0_10px_24px_-10px_rgba(180,123,71,0.55)] focus-visible:ring-mint/40",
  outline:
    "bg-surface text-foreground border border-border-strong hover:bg-subtle focus-visible:ring-purple/30",
  ghost:
    "bg-transparent text-muted hover:text-foreground hover:bg-subtle border border-transparent focus-visible:ring-purple/30",
  danger:
    "bg-danger text-white hover:opacity-90 border border-transparent focus-visible:ring-danger/40",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-xs font-semibold rounded-full gap-1.5",
  md: "h-11 px-5 text-sm font-semibold rounded-full gap-2",
  lg: "h-12 px-7 text-base font-semibold rounded-full gap-2.5",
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
          "inline-flex items-center justify-center transition-all duration-150 cursor-pointer select-none active:scale-[0.98]",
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
