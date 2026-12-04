"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { useTheme } from "@/lib/use-theme";

interface NavbarProps {
  /** Where the left "Back" link points. Defaults to using context config. */
  backHref?: string;
  /** Label shown inside the back pill. Defaults to using context config. */
  backLabel?: string;
  /** Set to false to hide the back link. Defaults to using context config. */
  showBack?: boolean;
  /** Custom back button click handler. */
  onBackClick?: (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
}

/**
 * Sticky top bar with a left "Back" pill and a right theme toggle.
 *
 * Reads layout configuration dynamically from the ThemeContext, allowing
 * pages to dynamically customize back actions, labels, or suppress back links.
 */
export function Navbar({
  backHref,
  backLabel,
  showBack,
  onBackClick,
}: NavbarProps) {
  let context;
  try {
    context = useTheme();
  } catch (e) {
    // Fail-safe if rendered outside ThemeProvider
  }

  const activeShowBack = showBack !== undefined ? showBack : (context?.navbarConfig.showBack ?? true);
  const activeBackHref = backHref !== undefined ? backHref : (context?.navbarConfig.backHref ?? "/");
  const activeBackLabel = backLabel !== undefined ? backLabel : (context?.navbarConfig.backLabel ?? "Back");
  const activeOnBackClick = onBackClick !== undefined ? onBackClick : (context?.navbarConfig.onBackClick ?? null);

  return (
    <header className="sticky top-0 z-30 w-full backdrop-blur-xl bg-slate-50/85 dark:bg-[#040914]/85 border-b border-cyan-500/25 dark:border-cyan-400/20 shadow-[0_4px_24px_-6px_rgba(6,182,212,0.18)] dark:shadow-[0_6px_28px_-6px_rgba(0,0,0,0.75)]">
      <div className="w-full max-w-7xl mx-auto flex items-center justify-between px-4 md:px-6 py-3">
        {activeShowBack ? (
          activeOnBackClick ? (
            <button
              onClick={activeOnBackClick}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-b from-white to-slate-100 dark:from-slate-900 dark:to-slate-950 border border-slate-300 dark:border-cyan-500/30 rounded-[4px] font-mono text-slate-700 dark:text-cyan-100 hover:border-cyan-500/70 hover:text-cyan-700 dark:hover:text-cyan-300 cursor-pointer btn-3d transition-all text-xs font-bold uppercase tracking-wider"
            >
              <ArrowLeft className="w-4 h-4" /> {activeBackLabel}
            </button>
          ) : (
            <Link
              href={activeBackHref ?? "/"}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-b from-white to-slate-100 dark:from-slate-900 dark:to-slate-950 border border-slate-300 dark:border-cyan-500/30 rounded-[4px] font-mono text-slate-700 dark:text-cyan-100 hover:border-cyan-500/70 hover:text-cyan-700 dark:hover:text-cyan-300 cursor-pointer btn-3d transition-all text-xs font-bold uppercase tracking-wider"
            >
              <ArrowLeft className="w-4 h-4" /> {activeBackLabel}
            </Link>
          )
        ) : (
          <Link
            href="/"
            className="inline-flex items-center gap-3 select-none group"
          >
            <span className="w-8 h-8 rounded-[4px] bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-600 border border-cyan-200/60 text-white font-mono text-xs font-black flex items-center justify-center shadow-[0_3px_0_#1e3a8a,0_0_14px_rgba(6,182,212,0.45)]">
              3D
            </span>
            <span className="flex flex-col">
              <span className="text-xs font-black uppercase tracking-[0.2em] text-slate-800 dark:text-cyan-50 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors">
                Web Board Arcade
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-cyan-600 dark:text-cyan-400/80">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                NEXUS // ONLINE
              </span>
            </span>
          </Link>
        )}
        <ThemeToggle />
      </div>
    </header>
  );
}
