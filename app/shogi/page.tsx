"use client";

import { Monitor, Globe, Shield, AlertCircle, Swords } from "lucide-react";
import { useGameConfig } from "@/lib/use-game-config";
import { Card } from "../_components/card";
import { GameGate } from "../_components/game-gate";
import { BackgroundBlur } from "../_components/utils";

export default function ShogiLobby() {
  const modes = [
    {
      id: "ai",
      name: "Play vs. Computer",
      description: "Challenge the Shogi AI engine with full drop and promotion rules across Easy, Medium, and Hard difficulty levels.",
      route: "/shogi/ai",
      icon: Shield,
      color: "from-amber-500 to-orange-600",
      accentColor: "text-amber-600 dark:text-amber-400",
      bgGradient: "bg-amber-500/10 dark:bg-amber-500/20",
      borderColor: "border-amber-500/25 hover:border-amber-500/60",
      shadow: "shadow-amber-500/10 hover:shadow-amber-500/25",
      badge: "Single Player",
    },
    {
      id: "local",
      name: "Pass & Play",
      description: "Play 2-player Shogi locally on one screen with captured piece drops, promotion prompts, and optional board flip.",
      route: "/shogi/local",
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
      description: "Host or join real-time Shogi rooms with live captured hand syncing, legal highlights, and lobby chat.",
      route: "/shogi/online",
      icon: Globe,
      color: "from-rose-600 to-amber-600",
      accentColor: "text-rose-600 dark:text-rose-400",
      bgGradient: "bg-rose-500/10 dark:bg-rose-500/20",
      borderColor: "border-rose-500/25 hover:border-rose-500/60",
      shadow: "shadow-rose-500/10 hover:shadow-rose-500/25",
      badge: "Real-time",
    },
  ];

  const { config, loading } = useGameConfig("shogi");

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

        <div className="w-full max-w-5xl z-10 space-y-12">
          {/* Header */}
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-[6px] bg-gradient-to-b from-amber-500 to-orange-700 text-white border border-amber-300/40 shadow-[0_5px_0_#9a3412,0_14px_24px_-6px_rgba(245,158,11,0.45)] mb-2">
              <Swords className="w-8 h-8" />
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-amber-600 dark:from-amber-400 via-orange-500 dark:via-orange-400 to-rose-600 dark:to-rose-400 bg-clip-text text-transparent">
              Royal Shogi
            </h1>
            <p className="text-slate-500 dark:text-zinc-400 text-base max-w-md mx-auto">
              Capture opponent pieces, drop them back onto the 9×9 battlefield, promote in the enemy camp, and checkmate the King.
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
