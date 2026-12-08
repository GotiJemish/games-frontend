"use client";

import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/lib/use-theme";

export function ThemeToggle() {
  const { theme, toggle, mounted } = useTheme();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}
      title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}
      className="p-2.5 bg-gradient-to-b from-surface to-surface-subtle border border-border hover:border-accent-border rounded-[4px] text-foreground hover:text-accent cursor-pointer btn-3d transition-all"
    >
      {/* Defer the icon until mounted so SSR markup matches the very first
          client render (avoids the "hydration mismatch" warning). */}
      {mounted ? (
        theme === "dark" ? (
          <Sun className="w-5 h-5" />
        ) : (
          <Moon className="w-5 h-5" />
        )
      ) : (
        <span className="w-5 h-5 inline-block" aria-hidden />
      )}
    </button>
  );
}
