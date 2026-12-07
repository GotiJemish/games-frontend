"use client";

import { Monitor, Globe, Shield, AlertCircle, Sparkles } from "lucide-react";
import { useGameConfig } from "@/lib/use-game-config";
import { Card } from "../_components/card";
import { GameGate } from "../_components/game-gate";
import { BackgroundBlur } from "../_components/utils";

export default function PachisiLobby() {
  const modes = [
    {
      id: "ai",
      name: "Play vs. Computer",
      description:
        "Cast 6 cowrie shells against 1–3 strategic royal Chaupar AI challengers across Easy, Medium, and Hard difficulty.",
      route: "/pachisi/ai",
      icon: Shield,
      color: "from-amber-500 to-rose-600",
      accentColor: "text-amber-600 dark:text-amber-400",
      bgGradient: "bg-amber-500/10 dark:bg-amber-500/20",
      borderColor: "border-amber-500/25 hover:border-amber-500/60",
      shadow: "shadow-amber-500/10 hover:shadow-amber-500/25",
      badge: "Single Player",
    },
    {
      id: "local",
      name: "Pass & Play",
      description:
        "Race 4 pieces out from the Charkoni, capture rivals, shelter on 12 Castles, and roll Grace 25s locally with 2–4 players.",
      route: "/pachisi/local",
      icon: Monitor,
      color: "from-rose-600 to-amber-600",
      accentColor: "text-rose-600 dark:text-rose-400",
      bgGradient: "bg-rose-500/10 dark:bg-rose-500/20",
      borderColor: "border-rose-500/25 hover:border-rose-500/60",
      shadow: "shadow-rose-500/10 hover:shadow-rose-500/25",
      badge: "Local 2-4P",
    },
    {
      id: "online",
      name: "Online Multiplayer",
      description:
        "Host or join 2–4 player traditional Indian Pachisi rooms in real time with cowrie rolls and room chat.",
      route: "/pachisi/online",
      icon: Globe,
      color: "from-indigo-600 to-amber-600",
      accentColor: "text-indigo-600 dark:text-indigo-400",
      bgGradient: "bg-indigo-500/10 dark:bg-indigo-500/20",
      borderColor: "border-indigo-500/25 hover:border-indigo-500/60",
      shadow: "shadow-indigo-500/10 hover:shadow-indigo-500/25",
      badge: "Real-time",
    },
  ];

  const { config, loading } = useGameConfig("pachisi");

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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-500 dark:text-amber-300 text-xs font-semibold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" /> Royal Indian Cross &amp; Circle Race
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground">
              Royal{" "}
              <span className="bg-gradient-to-r from-amber-400 via-rose-400 to-yellow-300 bg-clip-text text-transparent">
                Pachisi
              </span>
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
              Cast six cowrie shells for Chhakka (6), Dus (10), Bara (12), and Pachis (25), guard your pieces on 12 embroidered Castles, and return all four home to the Charkoni.
            </p>
          </div>

          {visibleModes.length === 0 ? (
            <div className="flex flex-col items-center gap-3 text-center py-12 text-muted-foreground">
              <AlertCircle className="w-10 h-10 opacity-50" />
              <p className="font-semibold">All game modes for Pachisi are currently disabled.</p>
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
