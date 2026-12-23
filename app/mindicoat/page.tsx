"use client";

import { Monitor, Globe, Shield, AlertCircle, Spade } from "lucide-react";
import { useGameConfig } from "@/lib/use-game-config";
import { Card } from "../_components/card";
import { GameGate } from "../_components/game-gate";
import { BackgroundBlur } from "../_components/utils";

export default function MindiCoatLobby() {
  const modes = [
    {
      id: "ai",
      name: "Play vs. Computer",
      description:
        "Team up with an AI partner against 2 AI opponents. Capture 10s (Mindis) using Cut-Hukum across Easy, Medium, and Hard.",
      route: "/mindicoat/ai",
      icon: Shield,
      color: "from-emerald-500 to-teal-600",
      accentColor: "text-emerald-600 dark:text-emerald-400",
      bgGradient: "bg-emerald-500/10 dark:bg-emerald-500/20",
      borderColor: "border-emerald-500/25 hover:border-emerald-500/60",
      shadow: "shadow-emerald-500/10 hover:shadow-emerald-500/25",
      badge: "1P + 3 Bots",
    },
    {
      id: "local",
      name: "Pass & Play",
      description:
        "Play 4-player partnership MindiCoat offline on a single device with pass-device hand privacy and Cut-Hukum trump rules.",
      route: "/mindicoat/local",
      icon: Monitor,
      color: "from-amber-500 to-orange-600",
      accentColor: "text-amber-600 dark:text-amber-400",
      bgGradient: "bg-amber-500/10 dark:bg-amber-500/20",
      borderColor: "border-amber-500/25 hover:border-amber-500/60",
      shadow: "shadow-amber-500/10 hover:shadow-amber-500/25",
      badge: "Local 4P",
    },
    {
      id: "online",
      name: "Online Multiplayer",
      description:
        "Host or join live 4-player MindiCoat tables, fill empty seats with AI bots if needed, and sweep all 4 Tens for a MindiKot.",
      route: "/mindicoat/online",
      icon: Globe,
      color: "from-cyan-600 to-indigo-600",
      accentColor: "text-cyan-600 dark:text-cyan-400",
      bgGradient: "bg-cyan-500/10 dark:bg-cyan-500/20",
      borderColor: "border-cyan-500/25 hover:border-cyan-500/60",
      shadow: "shadow-cyan-500/10 hover:shadow-cyan-500/25",
      badge: "Real-time 4P",
    },
  ];

  const { config, loading } = useGameConfig("mindicoat");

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
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-[6px] bg-gradient-to-b from-emerald-500 to-teal-700 text-white border border-emerald-300/40 shadow-[0_5px_0_#115e59,0_14px_24px_-6px_rgba(16,185,129,0.45)] mb-2">
              <Spade className="w-8 h-8" />
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-600 dark:from-emerald-400 via-teal-500 dark:via-cyan-300 to-amber-600 dark:to-amber-400 bg-clip-text text-transparent">
              MindiCoat (Dehla Pakad)
            </h1>
            <p className="text-muted-foreground text-base max-w-2xl mx-auto">
              Classic 4-player Indian trick-taking partnership card game. Follow suit, trigger Cut-Hukum trump on the first void, and capture all four 10s!
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {visibleModes.length === 0 ? (
              <div className="md:col-span-3 text-center py-12 bg-card/85 border border-border rounded-[6px] p-8 surface-3d">
                <AlertCircle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-heading mb-1">No Modes Available</h3>
                <p className="text-muted-foreground text-xs">
                  All play modes are currently offline. Please check back later.
                </p>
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
