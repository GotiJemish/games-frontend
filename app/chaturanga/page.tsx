"use client";

import { Monitor, Globe, Shield, AlertCircle, Crown } from "lucide-react";
import { useGameConfig } from "@/lib/use-game-config";
import { Card } from "../_components/card";
import { GameGate } from "../_components/game-gate";
import { BackgroundBlur } from "../_components/utils";

export default function ChaturangaLobby() {
  const modes = [
    {
      id: "ai",
      name: "Play vs. Computer",
      description: "Test your strategy against the classical Chaturanga AI across Easy, Medium, and Hard difficulty levels.",
      route: "/chaturanga/ai",
      icon: Shield,
      color: "from-amber-600 to-yellow-600",
      accentColor: "text-amber-600 dark:text-amber-400",
      bgGradient: "bg-amber-500/10 dark:bg-amber-500/20",
      borderColor: "border-amber-500/25 hover:border-amber-500/60",
      shadow: "shadow-amber-500/10 hover:shadow-amber-500/25",
      badge: "Single Player",
    },
    {
      id: "local",
      name: "Pass & Play",
      description: "Play classical 2-player Chaturanga on one Ashtāpada board with authentic old promotion, stalemate, and bare-king rules.",
      route: "/chaturanga/local",
      icon: Monitor,
      color: "from-emerald-600 to-teal-600",
      accentColor: "text-emerald-600 dark:text-emerald-400",
      bgGradient: "bg-emerald-500/10 dark:bg-emerald-500/20",
      borderColor: "border-emerald-500/25 hover:border-emerald-500/60",
      shadow: "shadow-emerald-500/10 hover:shadow-emerald-500/25",
      badge: "Local 2P",
    },
    {
      id: "online",
      name: "Online Multiplayer",
      description: "Host or join real-time Chaturanga rooms on the 8×8 Ashtāpada board with live moves and chat.",
      route: "/chaturanga/online",
      icon: Globe,
      color: "from-orange-600 to-rose-600",
      accentColor: "text-orange-600 dark:text-orange-400",
      bgGradient: "bg-orange-500/10 dark:bg-orange-500/20",
      borderColor: "border-orange-500/25 hover:border-orange-500/60",
      shadow: "shadow-orange-500/10 hover:shadow-orange-500/25",
      badge: "Real-time",
    },
  ];

  const { config, loading } = useGameConfig("chaturanga");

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

        <div className="w-full max-w-5xl z-10 space-y-10">
          {/* Header */}
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-[6px] bg-gradient-to-b from-amber-500 to-orange-700 text-white border border-amber-300/40 shadow-[0_5px_0_#9a3412,0_14px_24px_-6px_rgba(245,158,11,0.45)] mb-2">
              <Crown className="w-8 h-8" />
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-amber-600 dark:from-amber-400 via-yellow-500 dark:via-yellow-300 to-orange-600 dark:to-orange-400 bg-clip-text text-transparent">
              Chaturanga (Old Rules)
            </h1>
            <p className="text-slate-500 dark:text-zinc-400 text-base max-w-2xl mx-auto">
              Ancient Indian Ashtāpada chess: 1-square diagonal Advisor, 2-square jumping Elephant, 1-step Pawn promotion to Advisor, and victory by Checkmate, Stalemate, or Bare King.
            </p>
          </div>

          {/* Game Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {visibleModes.length === 0 ? (
              <div className="md:col-span-3 text-center py-12 bg-white dark:bg-zinc-900/80 border border-zinc-300 dark:border-zinc-700/80 rounded-[6px] p-8 surface-3d">
                <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-1">No Modes Available</h3>
                <p className="text-zinc-500 dark:text-zinc-400 text-xs">All play modes are currently offline. Please check back later.</p>
              </div>
            ) : (
              visibleModes.map((mode) => (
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
              ))
            )}
          </div>
        </div>
      </main>
    </GameGate>
  );
}
