"use client";

import { Monitor, Globe, Shield, AlertCircle, Swords } from "lucide-react";
import { useGameConfig } from "@/lib/use-game-config";
import { Card } from "../_components/card";
import { GameGate } from "../_components/game-gate";
import { BackgroundBlur } from "../_components/utils";

export default function GloomhavenLobby() {
  const modes = [
    {
      id: "ai",
      name: "Play vs. Computer",
      description:
        "Lead a party of Brute, Spellweaver, Scoundrel, or Cragheart alongside AI allies against Black Barrow monsters.",
      route: "/gloomhaven/ai",
      icon: Shield,
      color: "from-orange-500 to-rose-600",
      accentColor: "text-orange-600 dark:text-orange-400",
      bgGradient: "bg-orange-500/10 dark:bg-orange-500/20",
      borderColor: "border-orange-500/25 hover:border-orange-500/60",
      shadow: "shadow-orange-500/10 hover:shadow-orange-500/25",
      badge: "Co-op AI",
    },
    {
      id: "local",
      name: "Pass & Play",
      description:
        "Coordinate 2–4 Mercenaries locally. Choose 2 ability cards each round, breach Doors, and defeat the Barrow Necromancer.",
      route: "/gloomhaven/local",
      icon: Monitor,
      color: "from-amber-600 to-orange-600",
      accentColor: "text-amber-600 dark:text-amber-400",
      bgGradient: "bg-amber-500/10 dark:bg-amber-500/20",
      borderColor: "border-amber-500/25 hover:border-amber-500/60",
      shadow: "shadow-amber-500/10 hover:shadow-amber-500/25",
      badge: "Local 2-4P",
    },
    {
      id: "online",
      name: "Online Co-op",
      description:
        "Host or join 2–4 player tactical dungeon delves in real time with shared Initiative Order, Element infusion, and party chat.",
      route: "/gloomhaven/online",
      icon: Globe,
      color: "from-rose-600 to-indigo-600",
      accentColor: "text-rose-600 dark:text-rose-400",
      bgGradient: "bg-rose-500/10 dark:bg-rose-500/20",
      borderColor: "border-rose-500/25 hover:border-rose-500/60",
      shadow: "shadow-rose-500/10 hover:shadow-rose-500/25",
      badge: "Real-time",
    },
  ];

  const { config, loading } = useGameConfig("gloomhaven");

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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/25 text-orange-500 dark:text-orange-300 text-xs font-semibold uppercase tracking-wider mb-1">
              <Swords className="w-3.5 h-3.5" /> Tactical Card-Driven Dungeon Delve
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground">
              Gloomhaven{" "}
              <span className="bg-gradient-to-r from-orange-400 via-rose-400 to-amber-400 bg-clip-text text-transparent">
                Black Barrow
              </span>
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
              Select two ability cards per round, juggle Initiative Order, infuse elemental magic, breach crypt doors, and clear the Black Barrow without exhausting your hand.
            </p>
          </div>

          {visibleModes.length === 0 ? (
            <div className="flex flex-col items-center gap-3 text-center py-12 text-muted-foreground">
              <AlertCircle className="w-10 h-10 opacity-50" />
              <p className="font-semibold">All game modes for Gloomhaven are currently disabled.</p>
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
                  buttonText="Enter Crypt"
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </GameGate>
  );
}
