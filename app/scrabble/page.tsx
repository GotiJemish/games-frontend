"use client";

import { Monitor, Globe, Shield, AlertCircle, Type } from "lucide-react";
import { useGameConfig } from "@/lib/use-game-config";
import { Card } from "../_components/card";
import { GameGate } from "../_components/game-gate";
import { BackgroundBlur } from "../_components/utils";

export default function ScrabbleLobby() {
  const modes = [
    {
      id: "ai",
      name: "Play vs. Computer",
      description:
        "Challenge 1–3 dictionary-backed word AI opponents across Easy, Medium, and Hard difficulty.",
      route: "/scrabble/ai",
      icon: Shield,
      color: "from-emerald-500 to-teal-600",
      accentColor: "text-emerald-600 dark:text-emerald-400",
      bgGradient: "bg-emerald-500/10 dark:bg-emerald-500/20",
      borderColor: "border-emerald-500/25 hover:border-emerald-500/60",
      shadow: "shadow-emerald-500/10 hover:shadow-emerald-500/25",
      badge: "Single Player",
    },
    {
      id: "local",
      name: "Pass & Play",
      description:
        "Craft crosswords on a 15×15 Triple Word board locally with 2–4 players using the classic 100-tile bag.",
      route: "/scrabble/local",
      icon: Monitor,
      color: "from-teal-600 to-cyan-600",
      accentColor: "text-teal-600 dark:text-teal-400",
      bgGradient: "bg-teal-500/10 dark:bg-teal-500/20",
      borderColor: "border-teal-500/25 hover:border-teal-500/60",
      shadow: "shadow-teal-500/10 hover:shadow-teal-500/25",
      badge: "Local 2-4P",
    },
    {
      id: "online",
      name: "Online Multiplayer",
      description:
        "Host or join 2–4 player Scrabble matches in real time with live score previews, blank wildcards, and room chat.",
      route: "/scrabble/online",
      icon: Globe,
      color: "from-indigo-600 to-emerald-600",
      accentColor: "text-indigo-600 dark:text-indigo-400",
      bgGradient: "bg-indigo-500/10 dark:bg-indigo-500/20",
      borderColor: "border-indigo-500/25 hover:border-indigo-500/60",
      shadow: "shadow-indigo-500/10 hover:shadow-indigo-500/25",
      badge: "Real-time",
    },
  ];

  const { config, loading } = useGameConfig("scrabble");

  const visibleModes = modes.filter((mode) => {
    if (!config) return true;
    return config.modes_enabled.includes(mode.id);
  });

  return (
    <GameGate config={config} loading={loading}>
      <main className="flex-1 w-full bg-background text-foreground flex flex-col items-center justify-center p-4 md:p-8 transition-colors duration-300 relative overflow-hidden">
        <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
        <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
        <BackgroundBlur />

        <div className="relative z-10 w-full max-w-5xl flex flex-col items-center gap-8 md:gap-10">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 dark:text-emerald-300 text-xs font-semibold uppercase tracking-wider mb-1">
              <Type className="w-3.5 h-3.5" /> Classic 15×15 Crossword Strategy
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground">
              Classic{" "}
              <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent">
                Scrabble
              </span>
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
              Form interlocking words across Triple Word and Double Letter squares using 100 wooden tiles, wildcard ★ blanks, and +50 Bingo bonuses.
            </p>
          </div>

          {visibleModes.length === 0 ? (
            <div className="flex flex-col items-center gap-3 text-center py-12 text-muted-foreground">
              <AlertCircle className="w-10 h-10 opacity-50" />
              <p className="font-semibold">All game modes for Scrabble are currently disabled.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-2">
              {visibleModes.map((mode) => (
                <Card
                  key={mode.id}
                  name={mode.name}
                  description={mode.description}
                  route={mode.route}
                  color={mode.color}
                  accentColor={mode.accentColor}
                  bgGradient={mode.bgGradient}
                  borderColor={mode.borderColor}
                  shadow={mode.shadow}
                  badge={mode.badge}
                  icon={mode.icon}
                  buttonText="Play Mode"
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </GameGate>
  );
}
