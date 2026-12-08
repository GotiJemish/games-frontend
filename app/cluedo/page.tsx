"use client";

import { Monitor, Globe, Shield, AlertCircle, Search } from "lucide-react";
import { useGameConfig } from "@/lib/use-game-config";
import { Card } from "../_components/card";
import { GameGate } from "../_components/game-gate";
import { BackgroundBlur } from "../_components/utils";

export default function CluedoLobby() {
  const modes = [
    {
      id: "ai",
      name: "Play vs. Computer",
      description:
        "Investigate Dr. Black's murder at Tudor Close against 1–5 deductive AI suspects across Easy, Medium, and Hard difficulty.",
      route: "/cluedo/ai",
      icon: Shield,
      color: "from-violet-600 to-pink-600",
      accentColor: "text-violet-600 dark:text-violet-400",
      bgGradient: "bg-violet-500/10 dark:bg-violet-500/20",
      borderColor: "border-violet-500/25 hover:border-violet-500/60",
      shadow: "shadow-violet-500/10 hover:shadow-violet-500/25",
      badge: "Single Player",
    },
    {
      id: "local",
      name: "Pass & Play",
      description:
        "Explore the 9 rooms of Tudor Close locally with 2–6 detectives, secret disproval clues, and deduction notebooks.",
      route: "/cluedo/local",
      icon: Monitor,
      color: "from-indigo-600 to-violet-600",
      accentColor: "text-indigo-600 dark:text-indigo-400",
      bgGradient: "bg-indigo-500/10 dark:bg-indigo-500/20",
      borderColor: "border-indigo-500/25 hover:border-indigo-500/60",
      shadow: "shadow-indigo-500/10 hover:shadow-indigo-500/25",
      badge: "Local 2-6P",
    },
    {
      id: "online",
      name: "Online Multiplayer",
      description:
        "Host or join 2–6 suspect Cluedo investigations in real time with private disproof reveals and room chat.",
      route: "/cluedo/online",
      icon: Globe,
      color: "from-rose-600 to-violet-600",
      accentColor: "text-rose-600 dark:text-rose-400",
      bgGradient: "bg-rose-500/10 dark:bg-rose-500/20",
      borderColor: "border-rose-500/25 hover:border-rose-500/60",
      shadow: "shadow-rose-500/10 hover:shadow-rose-500/25",
      badge: "Real-time",
    },
  ];

  const { config, loading } = useGameConfig("cluedo");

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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/25 text-violet-500 dark:text-violet-300 text-xs font-semibold uppercase tracking-wider mb-1">
              <Search className="w-3.5 h-3.5" /> Classic British Whodunit Mystery
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground">
              Cluedo:{" "}
              <span className="bg-gradient-to-r from-violet-400 via-pink-400 to-amber-300 bg-clip-text text-transparent">
                Tudor Close
              </span>
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
              Uncover who murdered Dr. Black, which weapon (Dagger, Lead Piping, Spanner, Candlestick, Revolver, or Rope) was used, and in which room of Tudor Close.
            </p>
          </div>

          {visibleModes.length === 0 ? (
            <div className="flex flex-col items-center gap-3 text-center py-12 text-muted-foreground">
              <AlertCircle className="w-10 h-10 opacity-50" />
              <p className="font-semibold">All game modes for Cluedo are currently disabled.</p>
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
