"use client";

import { Monitor, Globe, Shield, AlertCircle, Sparkles } from "lucide-react";
import { useGameConfig } from "@/lib/use-game-config";
import { Card } from "../_components/card";
import { GameGate } from "../_components/game-gate";
import { BackgroundBlur } from "../_components/utils";

export default function TeenPattiLobby() {
  const modes = [
    {
      id: "ai",
      name: "Play vs. Computer",
      description:
        "Challenge 1 to 5 smart Teen Patti bots. Play Blind or Seen, trigger Side Shows, raise the Chaal, and claim the Pot.",
      route: "/teen-patti/ai",
      icon: Shield,
      color: "from-purple-600 to-fuchsia-600",
      accentColor: "text-purple-600 dark:text-purple-400",
      bgGradient: "bg-purple-500/10 dark:bg-purple-500/20",
      borderColor: "border-purple-500/25 hover:border-purple-500/60",
      shadow: "shadow-purple-500/10 hover:shadow-purple-500/25",
      badge: "2-6 Players",
    },
    {
      id: "local",
      name: "Pass & Play",
      description:
        "Play 2 to 6 player Teen Patti offline on one device with Pass-Device Privacy Curtain and Trail-to-High-Card scoring.",
      route: "/teen-patti/local",
      icon: Monitor,
      color: "from-rose-500 to-amber-600",
      accentColor: "text-rose-600 dark:text-rose-400",
      bgGradient: "bg-rose-500/10 dark:bg-rose-500/20",
      borderColor: "border-rose-500/25 hover:border-rose-500/60",
      shadow: "shadow-rose-500/10 hover:shadow-rose-500/25",
      badge: "Local 2-6P",
    },
    {
      id: "online",
      name: "Online Multiplayer",
      description:
        "Host or join live 2 to 6 player Teen Patti tables, invite friends or fill seats with bots, and win showdowns in real time.",
      route: "/teen-patti/online",
      icon: Globe,
      color: "from-cyan-600 to-indigo-600",
      accentColor: "text-cyan-600 dark:text-cyan-400",
      bgGradient: "bg-cyan-500/10 dark:bg-cyan-500/20",
      borderColor: "border-cyan-500/25 hover:border-cyan-500/60",
      shadow: "shadow-cyan-500/10 hover:shadow-cyan-500/25",
      badge: "Real-time",
    },
  ];

  const { config, loading } = useGameConfig("teen-patti");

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
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-[6px] bg-gradient-to-b from-purple-600 to-rose-600 text-white border border-purple-300/40 shadow-[0_5px_0_#4c1d95,0_14px_24px_-6px_rgba(168,85,247,0.45)] mb-2">
              <Sparkles className="w-8 h-8" />
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-purple-600 dark:from-purple-400 via-rose-500 dark:via-rose-400 to-amber-500 bg-clip-text text-transparent">
              Royal Teen Patti
            </h1>
            <p className="text-muted-foreground text-base max-w-2xl mx-auto">
              Classic Indian 3-Card Poker with glowing neon cards. Bet Blind or Seen, challenge rivals with Side Shows, and chase a Pure Sequence or Trail!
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
