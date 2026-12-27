"use client";

import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ThemeContext,
  type ThemeContextValue,
  useTheme,
} from "./ThemeProvider";

interface ThemeWipeProps {
  children: ReactNode;
}

/**
 * ThemeWipe re-provides the theme context with a wipe-coordinated toggleTheme.
 * When a theme toggle is triggered (e.g. from ThemeToggle), a full-screen
 * diagonal curtain sweeps across the viewport. The actual theme flips at the
 * visual midpoint of the wipe so the user sees a smooth transition between
 * moods instead of an instant flash.
 *
 * Respects prefers-reduced-motion by flipping the theme immediately.
 */
export function ThemeWipe({ children }: ThemeWipeProps) {
  const { theme, toggleTheme: baseToggle, mounted } = useTheme();
  const baseCtx = useContext(ThemeContext);
  const [wiping, setWiping] = useState(false);
  const [wipeDir, setWipeDir] = useState<"to-dark" | "to-light">("to-dark");
  const [wipeProgress, setWipeProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const midpointRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const WIPE_DURATION = 420;

  const handleToggle = useCallback(() => {
    if (wiping) return;

    const next = theme === "dark" ? "light" : "dark";
    setWipeDir(next === "dark" ? "to-dark" : "to-light");
    setWiping(true);
    setWipeProgress(0);
    startTimeRef.current = null;

    if (reduceMotion) {
      baseToggle();
      setWiping(false);
      return;
    }

    // Flip the actual theme at the visual midpoint of the wipe
    midpointRef.current = setTimeout(() => {
      baseToggle();
    }, WIPE_DURATION / 2);

    const animate = (now: number) => {
      if (!startTimeRef.current) startTimeRef.current = now;
      const elapsed = now - startTimeRef.current;
      const progress = Math.min(elapsed / WIPE_DURATION, 1);

      // Ease-out cubic: snappy start, gentle settle
      const eased = 1 - Math.pow(1 - progress, 3);
      setWipeProgress(eased);

      if (progress >= 1) {
        setWiping(false);
        rafRef.current = null;
        startTimeRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
  }, [theme, baseToggle, wiping, reduceMotion]);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      if (midpointRef.current) {
        clearTimeout(midpointRef.current);
      }
    };
  }, []);

  const value: ThemeContextValue = {
    theme,
    setTheme: baseCtx?.setTheme ?? (() => {}),
    toggleTheme: handleToggle,
    mounted,
  };

  if (!mounted) {
    return (
      <ThemeContext.Provider value={value}>
        {children}
      </ThemeContext.Provider>
    );
  }

  const isWipingToDark = wipeDir === "to-dark";
  // Wipe starts fully off-screen and sweeps across:
  //   to-dark:   translateX(-100%) → translateX(100%)
  //   to-light:  translateX(100%)  → translateX(-100%)
  const translateStart = isWipingToDark ? -100 : 100;
  const translateEnd = isWipingToDark ? 100 : -100;
  const currentTranslate = translateStart + wipeProgress * (translateEnd - translateStart);

  return (
    <ThemeContext.Provider value={value}>
      {children}

      {wiping && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden"
          data-wipe-direction={wipeDir}
        >
          {/* Diagonal curtain: 200% wide/tall so it covers the viewport at any angle */}
          <div
            className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] bg-gradient-panel"
            style={{
              transform: `translateX(${currentTranslate}%)`,
            }}
          />
        </div>
      )}
    </ThemeContext.Provider>
  );
}
