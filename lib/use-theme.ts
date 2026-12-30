"use client";

import React, { createContext, useContext, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

export type Theme = "light" | "dark";

const STORAGE_KEY = "theme";
const THEME_CHANGE_EVENT = "theme-change";

interface NavbarConfig {
  backHref: string | null;
  backLabel: string | null;
  showBack: boolean;
  onBackClick: ((e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void) | null;
}

interface ThemeContextType {
  theme: Theme;
  toggle: () => void;
  mounted: boolean;
  navbarConfig: NavbarConfig;
  setNavbarConfig: (config: Partial<NavbarConfig>) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function applyDocumentTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
}

function getDefaultNavbarConfig(path: string): NavbarConfig {
  if (path === "/") {
    return {
      backHref: "/",
      backLabel: "Back",
      showBack: false,
      onBackClick: null,
    };
  }

  const parts = path.split("/").filter(Boolean);
  if (parts.length === 1) {
    return {
      backHref: "/",
      backLabel: "Back to Arcade",
      showBack: true,
      onBackClick: null,
    };
  }

  const game = parts[0];
  const gameNames: Record<string, string> = {
    ludo: "Ludo",
    chess: "Chess",
    go: "Go",
    "snake-ladder": "Snakes & Ladders",
    "tic-tac-toe": "Tic-Tac-Toe",
    bingo: "Bingo",
    shogi: "Shogi",
    chaturanga: "Chaturanga",
    catan: "Catan",
    risk: "Risk",
    clue: "Clue",
    backgammon: "Backgammon",
    carcassonne: "Carcassonne",
    "ticket-to-ride": "Ticket to Ride",
    azul: "Azul",
    cascadia: "Cascadia",
    gloomhaven: "Gloomhaven",
    "brass-birmingham": "Brass: Birmingham",
    pachisi: "Pachisi",
    scrabble: "Scrabble",
    cluedo: "Cluedo",
    jenga: "Jenga",
    mindicoat: "MindiCoat",
    "teen-patti": "Teen Patti",
  };
  const gameName = gameNames[game] || game.charAt(0).toUpperCase() + game.slice(1);

  return {
    backHref: `/${game}`,
    backLabel: `Back to ${gameName} Lobby`,
    showBack: true,
    onBackClick: null,
  };
}

const subscribeNoop = () => () => {};

function subscribeTheme(onStoreChange: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const handleMediaChange = () => {
    if (!window.localStorage.getItem(STORAGE_KEY)) {
      onStoreChange();
    }
  };
  mq.addEventListener("change", handleMediaChange);
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  return () => {
    mq.removeEventListener("change", handleMediaChange);
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
  };
}

function getThemeSnapshot(): Theme {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") {
    return stored;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getThemeServerSnapshot(): Theme {
  return "light";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const pathname = usePathname();

  const [navbarOverride, setNavbarOverride] = useState<{
    pathname: string;
    config: Partial<NavbarConfig>;
  } | null>(null);

  const navbarConfig = useMemo<NavbarConfig>(() => {
    const base = getDefaultNavbarConfig(pathname);
    if (navbarOverride && navbarOverride.pathname === pathname) {
      return { ...base, ...navbarOverride.config };
    }
    return base;
  }, [pathname, navbarOverride]);

  useEffect(() => {
    applyDocumentTheme(theme);
  }, [theme]);

  const toggle = useCallback(() => {
    const next: Theme = getThemeSnapshot() === "dark" ? "light" : "dark";
    window.localStorage.setItem(STORAGE_KEY, next);
    applyDocumentTheme(next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, []);

  const setNavbarConfig = useCallback(
    (config: Partial<NavbarConfig>) => {
      setNavbarOverride((prev) => ({
        pathname,
        config: prev && prev.pathname === pathname ? { ...prev.config, ...config } : config,
      }));
    },
    [pathname]
  );

  const contextValue = useMemo(
    () => ({ theme, toggle, mounted, navbarConfig, setNavbarConfig }),
    [theme, toggle, mounted, navbarConfig, setNavbarConfig]
  );

  return React.createElement(ThemeContext.Provider, { value: contextValue }, children);
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

export function useOptionalTheme() {
  return useContext(ThemeContext);
}

