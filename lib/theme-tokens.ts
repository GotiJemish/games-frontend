import type { Theme } from "./use-theme";

export interface ThemePalette {
  background: string;
  foreground: string;
  card: string;
  surface: string;
  surfaceSubtle: string;
  mutedForeground: string;
  border: string;
  accent: string;
  boardCanvas: string;
  boardSurface: string;
  boardStroke: string;
  boardLabel: string;
}

export const THEME_PALETTES: Record<Theme, ThemePalette> = {
  light: {
    background: "#eaf1f8",
    foreground: "#0f172a",
    card: "#ffffff",
    surface: "#ffffff",
    surfaceSubtle: "#eff4fa",
    mutedForeground: "#475569",
    border: "#cbd5e1",
    accent: "#0284c7",
    boardCanvas: "#dbe6f3",
    boardSurface: "#e8f0f9",
    boardStroke: "#94a3b8",
    boardLabel: "#1e293b",
  },
  dark: {
    background: "#030712",
    foreground: "#f1f5f9",
    card: "#091122",
    surface: "#0b1325",
    surfaceSubtle: "#050a16",
    mutedForeground: "#94a3b8",
    border: "rgba(56, 189, 248, 0.2)",
    accent: "#06b6d4",
    boardCanvas: "#040a18",
    boardSurface: "#081122",
    boardStroke: "#334155",
    boardLabel: "#e2e8f0",
  },
};

export function getThemePalette(theme: Theme): ThemePalette {
  return THEME_PALETTES[theme];
}
