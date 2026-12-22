"use client";

import { forwardRef, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, type, ...props }, ref) => {
    const inputId = id ?? props.name;
    const isPassword = type === "password";
    const [showPassword, setShowPassword] = useState(false);

    return (
      <div className="flex flex-col gap-1.5">
        {label ? (
          <label
            htmlFor={inputId}
            className="pl-2 text-xs font-semibold uppercase tracking-wide text-muted"
          >
            {label}
          </label>
        ) : null}
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            type={isPassword && showPassword ? "text" : type}
            className={cn(
              "h-11 w-full rounded-full border border-border-strong bg-surface px-4 text-sm text-foreground placeholder:text-muted/75",
              "transition-colors duration-150",
              "focus:outline-none focus:border-purple focus:ring-2 focus:ring-purple/20",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              isPassword && "pr-11",
              error && "border-danger focus:border-danger focus:ring-danger/20",
              className
            )}
            aria-invalid={error ? "true" : undefined}
            {...props}
          />
          {isPassword ? (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:text-foreground transition-colors cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          ) : null}
        </div>
        {error ? (
          <p className="pl-2 text-xs text-danger" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p className="pl-2 text-xs text-muted">{hint}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
