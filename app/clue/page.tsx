"use client";

import { Monitor, Globe, Shield, AlertCircle, Search } from "lucide-react";
import { useGameConfig } from "@/lib/use-game-config";
import { Card } from "../_components/card";
import { GameGate } from "../_components/game-gate";
import { BackgroundBlur } from "../_components/utils";

export default function ClueLobby() {
  const modes = [
    {
      id: "ai",
      name: "Play vs. Computer",
      description: "Investigate Tudor Mansion against 1–5 deductive AI suspects across Easy, Medium, and Hard difficulty.",
      route: "/clue/ai",
      icon: Shield,
      color: "from-violet-600 to-rose-600",
      accentColor: "text-violet-600 dark:text-violet-400",
      bgGradient: "bg-violet-500/10 dark:bg-violet-500/20",
      borderColor: "border-violet-500/25 hover:border-violet-500/60",
      shadow: "shadow-violet-500/10 hover:shadow-violet-500/25",
      badge: "Single Player",
    },
    {
      id: "local",
      name: "Pass & Play",
      description: "Solve the mystery locally with 2–6 detectives on one screen using the built-in hand privacy shield.",
      route: "/clue/local",
      icon: Monitor,
      color: "from-emerald-600 to-teal-600",
      accentColor: "text-emerald-600 dark:text-emerald-400",
      bgGradient: "bg-emerald-500/10 dark:bg-emerald-500/20",
      borderColor: "border-emerald-500/25 hover:border-emerald-500/60",
      shadow: "shadow-emerald-500/10 hover:shadow-emerald-500/25",
      badge: "Local 2-6P",
    },
    {
      id: "online",
      name: "Online Multiplayer",
      description: "Host or join 2–6 detective rooms in real time. Secretly disprove suspects and crack the Case File first.",
      route: "/clue/online",
      icon: Globe,
      color: "from-cyan-600 to-blue-600",
      accentColor: "text-cyan-600 dark:text-cyan-400",
      bgGradient: "bg-cyan-500/10 dark:bg-cyan-500/20",
      borderColor: "border-cyan-500/25 hover:border-cyan-500/60",
      shadow: "shadow-cyan-500/10 hover:shadow-cyan-500/25",
      badge: "Real-time",
    },
  ];

  const { config, loading } = useGameConfig("clue");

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
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-[6px] bg-gradient-to-b from-violet-500 to-rose-700 text-white border border-violet-300/40 shadow-[0_5px_0_#6d28d9,0_14px_24px_-6px_rgba(139,92,246,0.45)] mb-2">
              <Search className="w-8 h-8" />
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-violet-600 dark:from-violet-400 via-amber-500 dark:via-amber-400 to-cyan-600 dark:to-cyan-400 bg-clip-text text-transparent">
              Clue: Manor Mystery
            </h1>
            <p className="text-slate-500 dark:text-zinc-400 text-base max-w-2xl mx-auto">
              Search the 9 rooms of Tudor Mansion, summon suspects, track secret disproofs in your notebook, and unmask who committed the crime!
            </p>
          </div>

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
