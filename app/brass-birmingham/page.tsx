"use client";

import { Monitor, Globe, Shield, AlertCircle, Factory } from "lucide-react";
import { useGameConfig } from "@/lib/use-game-config";
import { Card } from "../_components/card";
import { GameGate } from "../_components/game-gate";
import { BackgroundBlur } from "../_components/utils";

export default function BrassLobby() {
  const modes = [
    {
      id: "ai",
      name: "Play vs. Computer",
      description:
        "Compete against 1–3 industrial AI magnates across the Canal & Rail Eras on Easy, Medium, and Hard difficulty.",
      route: "/brass-birmingham/ai",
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
      description:
        "Build Coal Mines, Iron Works, Breweries, Cotton Mills, and Rail networks locally across 2–4 industrialists.",
      route: "/brass-birmingham/local",
      icon: Monitor,
      color: "from-yellow-600 to-amber-600",
      accentColor: "text-yellow-600 dark:text-yellow-400",
      bgGradient: "bg-yellow-500/10 dark:bg-yellow-500/20",
      borderColor: "border-yellow-500/25 hover:border-yellow-500/60",
      shadow: "shadow-yellow-500/10 hover:shadow-yellow-500/25",
      badge: "Local 2-4P",
    },
    {
      id: "online",
      name: "Online Multiplayer",
      description:
        "Host or join 2–4 player West Midlands economic battles in real time with dynamic turn-order spend and room chat.",
      route: "/brass-birmingham/online",
      icon: Globe,
      color: "from-orange-600 to-rose-600",
      accentColor: "text-orange-600 dark:text-orange-400",
      bgGradient: "bg-orange-500/10 dark:bg-orange-500/20",
      borderColor: "border-orange-500/25 hover:border-orange-500/60",
      shadow: "shadow-orange-500/10 hover:shadow-orange-500/25",
      badge: "Real-time",
    },
  ];

  const { config, loading } = useGameConfig("brass-birmingham");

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
              <Factory className="w-3.5 h-3.5" /> West Midlands Industrial Strategy
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground">
              Brass:{" "}
              <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-300 bg-clip-text text-transparent">
                Birmingham
              </span>
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
              Spend cards to build Coal, Iron, Beer, Cotton, Manufactures, and Pottery across the Midlands during the Canal &amp; Rail Eras. Manage Loans, Markets, and spend-based Turn Order.
            </p>
          </div>

          {visibleModes.length === 0 ? (
            <div className="flex flex-col items-center gap-3 text-center py-12 text-muted-foreground">
              <AlertCircle className="w-10 h-10 opacity-50" />
              <p className="font-semibold">All game modes for Brass: Birmingham are currently disabled.</p>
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
