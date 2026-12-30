"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Gamepad2,
  Trophy,
  Shield,
  Dices,
  TrendingUp,
  CircleDot,
  Crown,
  Hash,
  Sparkles,
  Building2,
  Disc,
  Swords,
  Hexagon,
  Crosshair,
  Search,
  Castle,
  TrainFront,
  Grid3X3,
  Trees,
  Factory,
  Type,
  Layers,
  Spade
} from "lucide-react";
import { useGameConfig } from "@/lib/use-game-config";
import { Button } from "./_components/button";
import { Card } from "./_components/card";
import { GoogleAdSlot } from "./_components/google-ad";

const ARCADE_GAMES = [
    {
      id: "ludo",
      name: "Classic Ludo",
      description: "Roll 6s, navigate the path, capture opponent tokens, and race home in this classic 2-4 player board game.",
      route: "/ludo",
      icon: Dices,
      color: "from-rose-500 to-orange-600",
      accentColor: "text-rose-600 dark:text-rose-400",
      bgGradient: "bg-rose-500/10 dark:bg-rose-500/20",
      borderColor: "border-rose-500/25 hover:border-rose-500/60",
      shadow: "hover:shadow-rose-500/20",
      badge: "Fast Matches"
    },
    {
      id: "snake-ladder",
      name: "Snakes & Ladders",
      description: "Climb mighty ladders to speed ahead, but beware of slithering snakes that drop you back down in this exciting race to 100.",
      route: "/snake-ladder",
      icon: TrendingUp,
      color: "from-emerald-500 to-teal-600",
      accentColor: "text-emerald-600 dark:text-emerald-400",
      bgGradient: "bg-emerald-500/10 dark:bg-emerald-500/20",
      borderColor: "border-emerald-500/25 hover:border-emerald-500/60",
      shadow: "hover:shadow-emerald-500/20",
      badge: "Popular Game"
    },
    {
      id: "go",
      name: "Go (Weiqi)",
      description: "Place stones to capture territory, encircle opponent groups, and dominate the board in the ancient 2-player game of strategy.",
      route: "/go",
      icon: CircleDot,
      color: "from-slate-700 to-zinc-900",
      accentColor: "text-slate-700 dark:text-zinc-300",
      bgGradient: "bg-slate-500/10 dark:bg-slate-500/20",
      borderColor: "border-slate-500/25 hover:border-slate-500/60",
      shadow: "hover:shadow-slate-500/20",
      badge: "Pure Strategy"
    },
    {
      id: "chess",
      name: "Royal Chess",
      description: "Command your army, control the center, execute tactics, and checkmate the enemy king in the ultimate battle of wits.",
      route: "/chess",
      icon: Crown,
      color: "from-indigo-500 to-purple-650",
      accentColor: "text-indigo-600 dark:text-indigo-400",
      bgGradient: "bg-indigo-500/10 dark:bg-indigo-500/20",
      borderColor: "border-indigo-500/25 hover:border-indigo-500/60",
      shadow: "hover:shadow-indigo-500/20",
      badge: "Ultimate Wits"
    },
    {
      id: "tic-tac-toe",
      name: "Tic-Tac-Toe",
      description: "Get three marks in a line (row, column, or diagonal) to win in this quick 3x3 layout classic.",
      route: "/tic-tac-toe",
      icon: Hash,
      color: "from-fuchsia-500 to-pink-600",
      accentColor: "text-fuchsia-600 dark:text-fuchsia-400",
      bgGradient: "bg-fuchsia-500/10 dark:bg-fuchsia-500/20",
      borderColor: "border-fuchsia-500/25 hover:border-fuchsia-500/60",
      shadow: "hover:shadow-fuchsia-500/20",
      badge: "Quick Rounds"
    },
    {
      id: "bingo",
      name: "Royal Bingo",
      description: "Cross out numbers randomly announced and race to spell B-I-N-G-O horizontally, vertically, or diagonally.",
      route: "/bingo",
      icon: Sparkles,
      color: "from-blue-500 to-indigo-600",
      accentColor: "text-blue-600 dark:text-blue-400",
      bgGradient: "bg-blue-500/10 dark:bg-blue-500/20",
      borderColor: "border-blue-500/25 hover:border-blue-500/60",
      shadow: "hover:shadow-blue-500/20",
      badge: "Classic Board"
    },
    {
      id: "monopoly",
      name: "Monopoly Royale",
      description: "Purchase properties, construct hotels, pay rent, trade with players, and bankrupt your competition in the classic real-estate game.",
      route: "/monopoly",
      icon: Building2,
      color: "from-amber-500 to-orange-600",
      accentColor: "text-amber-600 dark:text-amber-400",
      bgGradient: "bg-amber-500/10 dark:bg-amber-500/20",
      borderColor: "border-amber-500/25 hover:border-amber-500/60",
      shadow: "hover:shadow-amber-500/20",
      badge: "Real Estate"
    },
    {
      id: "checkers",
      name: "Classic Checkers",
      description: "Jump, capture, and king your pieces on the 8x8 board. Eliminate all opponent pieces to claim victory!",
      route: "/checkers",
      icon: Disc,
      color: "from-red-600 to-amber-500",
      accentColor: "text-red-600 dark:text-red-400",
      bgGradient: "bg-red-500/10 dark:bg-red-500/20",
      borderColor: "border-red-500/25 hover:border-red-500/60",
      shadow: "hover:shadow-red-500/20",
      badge: "Tactical Jumps"
    },
    {
      id: "shogi",
      name: "Royal Shogi",
      description: "Command Japanese chess pieces, capture and drop enemies back as allies, and promote inside the enemy camp.",
      route: "/shogi",
      icon: Swords,
      color: "from-amber-500 to-orange-600",
      accentColor: "text-amber-600 dark:text-amber-400",
      bgGradient: "bg-amber-500/10 dark:bg-amber-500/20",
      borderColor: "border-amber-500/25 hover:border-amber-500/60",
      shadow: "hover:shadow-amber-500/20",
      badge: "9×9 Drops"
    },
    {
      id: "chaturanga",
      name: "Chaturanga",
      description: "Ancient Indian chess with old rules: 1-square Advisor, 2-square jumping Elephant, and Stalemate or Bare King wins.",
      route: "/chaturanga",
      icon: Crown,
      color: "from-yellow-600 to-amber-700",
      accentColor: "text-amber-600 dark:text-amber-400",
      bgGradient: "bg-amber-500/10 dark:bg-amber-500/20",
      borderColor: "border-amber-500/25 hover:border-amber-500/60",
      shadow: "hover:shadow-amber-500/20",
      badge: "Old Rules"
    },
    {
      id: "catan",
      name: "Settlers of Catan",
      description: "Harvest resources on the 19-hex island, trade at coastal ports, build roads and cities, and reach 10 Victory Points.",
      route: "/catan",
      icon: Hexagon,
      color: "from-amber-500 to-emerald-600",
      accentColor: "text-emerald-600 dark:text-emerald-400",
      bgGradient: "bg-emerald-500/10 dark:bg-emerald-500/20",
      borderColor: "border-emerald-500/25 hover:border-emerald-500/60",
      shadow: "hover:shadow-emerald-500/20",
      badge: "2-4 Players"
    },
    {
      id: "risk",
      name: "Risk",
      description: "Deploy armies across 42 global territories, hold continents for bonus troops, roll attack dice, and conquer the world.",
      route: "/risk",
      icon: Crosshair,
      color: "from-rose-600 to-amber-600",
      accentColor: "text-rose-600 dark:text-rose-400",
      bgGradient: "bg-rose-500/10 dark:bg-rose-500/20",
      borderColor: "border-rose-500/25 hover:border-rose-500/60",
      shadow: "hover:shadow-rose-500/20",
      badge: "2-6 Players"
    },
    {
      id: "clue",
      name: "Clue",
      description: "Explore the 9 rooms of Tudor Mansion, summon suspects, disprove theories secretly, and crack the Case File.",
      route: "/clue",
      icon: Search,
      color: "from-violet-600 to-rose-600",
      accentColor: "text-violet-600 dark:text-violet-400",
      bgGradient: "bg-violet-500/10 dark:bg-violet-500/20",
      borderColor: "border-violet-500/25 hover:border-violet-500/60",
      shadow: "hover:shadow-violet-500/20",
      badge: "2-6 Players"
    },
    {
      id: "backgammon",
      name: "Backgammon",
      description: "Race 15 checkers home across 24 points, hit lonely blots onto the bar, and bear off first for Gammon wins.",
      route: "/backgammon",
      icon: Dices,
      color: "from-amber-500 to-orange-600",
      accentColor: "text-amber-600 dark:text-amber-400",
      bgGradient: "bg-amber-500/10 dark:bg-amber-500/20",
      borderColor: "border-amber-500/25 hover:border-amber-500/60",
      shadow: "hover:shadow-amber-500/20",
      badge: "2 Players"
    },
    {
      id: "carcassonne",
      name: "Carcassonne",
      description: "Place 72 medieval landscape tiles, claim cities, roads, and monasteries with meeples, and score majority features.",
      route: "/carcassonne",
      icon: Castle,
      color: "from-emerald-500 to-cyan-600",
      accentColor: "text-emerald-600 dark:text-emerald-400",
      bgGradient: "bg-emerald-500/10 dark:bg-emerald-500/20",
      borderColor: "border-emerald-500/25 hover:border-emerald-500/60",
      shadow: "hover:shadow-emerald-500/20",
      badge: "2-5 Players"
    },
    {
      id: "ticket-to-ride",
      name: "Ticket to Ride",
      description: "Collect Train Cards, claim tracks across 36 North American cities, complete Destination Tickets, and earn Longest Route.",
      route: "/ticket-to-ride",
      icon: TrainFront,
      color: "from-sky-500 to-indigo-600",
      accentColor: "text-sky-600 dark:text-sky-400",
      bgGradient: "bg-sky-500/10 dark:bg-sky-500/20",
      borderColor: "border-sky-500/25 hover:border-sky-500/60",
      shadow: "hover:shadow-sky-500/20",
      badge: "2-5 Players"
    },
    {
      id: "azul",
      name: "Azul",
      description: "Draft glazed ceramic tiles from shared Factories, arrange Pattern Lines, and complete 5×5 Portuguese mosaic Walls.",
      route: "/azul",
      icon: Grid3X3,
      color: "from-cyan-500 to-blue-600",
      accentColor: "text-cyan-600 dark:text-cyan-400",
      bgGradient: "bg-cyan-500/10 dark:bg-cyan-500/20",
      borderColor: "border-cyan-500/25 hover:border-cyan-500/60",
      shadow: "hover:shadow-cyan-500/20",
      badge: "2-4 Players"
    },
    {
      id: "cascadia",
      name: "Cascadia",
      description: "Draft Pacific Northwest habitat tiles and wildlife tokens, build sweeping ecological corridors, and earn Keystone bonuses.",
      route: "/cascadia",
      icon: Trees,
      color: "from-emerald-500 to-teal-600",
      accentColor: "text-emerald-600 dark:text-emerald-400",
      bgGradient: "bg-emerald-500/10 dark:bg-emerald-500/20",
      borderColor: "border-emerald-500/25 hover:border-emerald-500/60",
      shadow: "hover:shadow-emerald-500/20",
      badge: "2-4 Players"
    },
    {
      id: "gloomhaven",
      name: "Gloomhaven",
      description: "Tactical card-driven dungeon delve across The Black Barrow. Coordinate 2–4 Mercenaries, breach doors, and slay dungeon foes.",
      route: "/gloomhaven",
      icon: Swords,
      color: "from-orange-500 to-rose-600",
      accentColor: "text-orange-600 dark:text-orange-400",
      bgGradient: "bg-orange-500/10 dark:bg-orange-500/20",
      borderColor: "border-orange-500/25 hover:border-orange-500/60",
      shadow: "hover:shadow-orange-500/20",
      badge: "2-4 Co-op"
    },
    {
      id: "brass-birmingham",
      name: "Brass: Birmingham",
      description: "Build Coal, Iron, Beer, Cotton, Manufactures & Pottery across West Midlands Canal and Rail Eras.",
      route: "/brass-birmingham",
      icon: Factory,
      color: "from-amber-500 to-orange-600",
      accentColor: "text-amber-600 dark:text-amber-400",
      bgGradient: "bg-amber-500/10 dark:bg-amber-500/20",
      borderColor: "border-amber-500/25 hover:border-amber-500/60",
      shadow: "hover:shadow-amber-500/20",
      badge: "2-4 Players"
    },
    {
      id: "pachisi",
      name: "Pachisi",
      description: "Royal Indian cross-and-circle race. Cast 6 cowrie shells for 25s, capture opponents, and shelter on 12 Castles.",
      route: "/pachisi",
      icon: Sparkles,
      color: "from-amber-500 to-rose-600",
      accentColor: "text-amber-600 dark:text-amber-400",
      bgGradient: "bg-amber-500/10 dark:bg-amber-500/20",
      borderColor: "border-amber-500/25 hover:border-amber-500/60",
      shadow: "hover:shadow-amber-500/20",
      badge: "2-4 Players"
    },
    {
      id: "scrabble",
      name: "Scrabble",
      description: "Build interlocking English words across a 15×15 board with Triple Word multipliers, wildcards, and 50-pt Bingos.",
      route: "/scrabble",
      icon: Type,
      color: "from-emerald-500 to-teal-600",
      accentColor: "text-emerald-600 dark:text-emerald-400",
      bgGradient: "bg-emerald-500/10 dark:bg-emerald-500/20",
      borderColor: "border-emerald-500/25 hover:border-emerald-500/60",
      shadow: "hover:shadow-emerald-500/20",
      badge: "2-4 Players"
    },
    {
      id: "cluedo",
      name: "Cluedo",
      description: "Solve Dr. Black's murder at Tudor Close with Dr. Orchid, Rev. Green, Lead Piping & Spanner clues.",
      route: "/cluedo",
      icon: Search,
      color: "from-violet-600 to-pink-600",
      accentColor: "text-violet-600 dark:text-violet-400",
      bgGradient: "bg-violet-500/10 dark:bg-violet-500/20",
      borderColor: "border-violet-500/25 hover:border-violet-500/60",
      shadow: "hover:shadow-violet-500/20",
      badge: "2-6 Players"
    },
    {
      id: "jenga",
      name: "Jenga",
      description: "Rotate the 18-story 3D wooden tower 360°, test block friction, pull smoothly, and stack without toppling.",
      route: "/jenga",
      icon: Layers,
      color: "from-amber-500 to-orange-600",
      accentColor: "text-amber-600 dark:text-amber-400",
      bgGradient: "bg-amber-500/10 dark:bg-amber-500/20",
      borderColor: "border-amber-500/25 hover:border-amber-500/60",
      shadow: "hover:shadow-amber-500/20",
      badge: "2-6 Players"
    },
    {
      id: "mindicoat",
      name: "MindiCoat",
      description: "4-player Indian trick-taking partnership card game. Trigger Cut-Hukum trump and capture all four 10s!",
      route: "/mindicoat",
      icon: Spade,
      color: "from-emerald-500 to-teal-600",
      accentColor: "text-emerald-600 dark:text-emerald-400",
      bgGradient: "bg-emerald-500/10 dark:bg-emerald-500/20",
      borderColor: "border-emerald-500/25 hover:border-emerald-500/60",
      shadow: "hover:shadow-emerald-500/20",
      badge: "4P Cards"
    },
    {
      id: "teen-patti",
      name: "Teen Patti",
      description: "2-6 player Indian 3-card Poker. Play Blind or Seen, call Side Shows, and chase a Pure Sequence or Trail!",
      route: "/teen-patti",
      icon: Sparkles,
      color: "from-purple-600 to-rose-600",
      accentColor: "text-purple-600 dark:text-purple-400",
      bgGradient: "bg-purple-500/10 dark:bg-purple-500/20",
      borderColor: "border-purple-500/25 hover:border-purple-500/60",
      shadow: "hover:shadow-purple-500/20",
      badge: "2-6P Poker"
    }
];

export default function GameLobby() {
  const { config: allConfigs } = useGameConfig();

  const visibleGames = useMemo(() => {
    if (!Array.isArray(allConfigs)) return ARCADE_GAMES;
    const configs: Record<string, boolean> = {};
    for (const cfg of allConfigs as { id: string; is_public: boolean }[]) {
      configs[cfg.id] = cfg.is_public;
    }
    return ARCADE_GAMES.filter((game) => configs[game.id] ?? true);
  }, [allConfigs]);

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center px-4 py-10 md:p-10 transition-colors duration-300 relative overflow-hidden">
      {/* 3D Futuristic Holo-Grid & Scanline Backdrop */}
      <div className="absolute inset-0 arcade-3d-grid pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-60" />

      {/* Admin Button */}
      <div className="absolute top-4 right-4 z-20">
        <Link href="/admin">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Shield className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />}
          >
            Admin Console
          </Button>
        </Link>
      </div>

      {/* Ambient Cyber Depth Glows */}
      <div className="absolute top-[-18%] left-[-10%] w-[55%] aspect-square rounded-full bg-cyan-500/12 dark:bg-cyan-500/15 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-18%] right-[-10%] w-[55%] aspect-square rounded-full bg-indigo-500/12 dark:bg-indigo-600/18 blur-[130px] pointer-events-none" />

      <div className="w-full max-w-7xl z-10 space-y-12">
        {/* 3D Holographic Hero Header */}
        <div className="text-center space-y-5 pt-4">
          <div className="flex justify-center">
            <div className="hero-cube-scene w-20 h-20 flex items-center justify-center">
              <div className="hero-cube">
                {/* Front */}
                <div
                  className="hero-cube-face bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-700 border border-cyan-200/70 flex items-center justify-center text-white shadow-[0_0_24px_rgba(6,182,212,0.5)]"
                  style={{ transform: "translateZ(32px)" }}
                >
                  <Gamepad2 className="w-8 h-8 drop-shadow" />
                </div>
                {/* Back */}
                <div
                  className="hero-cube-face bg-gradient-to-br from-indigo-600 to-cyan-700 border border-cyan-300/40 flex items-center justify-center text-white/95"
                  style={{ transform: "rotateY(180deg) translateZ(32px)" }}
                >
                  <Trophy className="w-7 h-7" />
                </div>
                {/* Right */}
                <div
                  className="hero-cube-face bg-gradient-to-b from-sky-500 to-indigo-900 border border-cyan-300/35"
                  style={{ transform: "rotateY(90deg) translateZ(32px)" }}
                />
                {/* Left */}
                <div
                  className="hero-cube-face bg-gradient-to-b from-cyan-300 to-sky-700 border border-cyan-200/45"
                  style={{ transform: "rotateY(-90deg) translateZ(32px)" }}
                />
                {/* Top */}
                <div
                  className="hero-cube-face bg-gradient-to-br from-cyan-200 to-sky-400 border border-white/60"
                  style={{ transform: "rotateX(90deg) translateZ(32px)" }}
                />
                {/* Bottom */}
                <div
                  className="hero-cube-face bg-slate-950 border border-cyan-500/40"
                  style={{ transform: "rotateX(-90deg) translateZ(32px)" }}
                />
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-[4px] bg-card/90 border border-accent-border font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-accent surface-3d">
            <span className="w-2 h-2 rounded-full bg-accent shadow-[0_0_8px_var(--accent)] animate-pulse inline-block" />
            NEXUS // 3D MULTIPLAYER PROTOCOL
          </div>

          <h1 className="text-4xl md:text-6xl font-black tracking-tight bg-gradient-to-b from-slate-950 via-sky-700 to-indigo-700 dark:from-white dark:via-cyan-200 dark:to-sky-400 bg-clip-text text-transparent">
            Web Board Arcade
          </h1>
          <p className="text-muted-foreground text-base md:text-lg max-w-xl mx-auto leading-relaxed">
            Experience classic board games online with real-time multiplayer lobbies or local pass &amp; play on a single device.
          </p>
        </div>

        {/* 3D Game Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-7">
          {visibleGames.map((game) => (
            <Card
              key={game.id}
              name={game.name}
              description={game.description}
              route={game.route}
              color={game.color}
              accentColor={game.accentColor}
              bgGradient={game.bgGradient}
              borderColor={game.borderColor}
              shadow={game.shadow}
              badge={game.badge}
              icon={game.icon}
              buttonText="Play Game"
            />
          ))}
        </div>

        {/* Google AdSense Home Inline Slot */}
        <GoogleAdSlot placement="home-inline" format="horizontal" />

        {/* Footer */}
        <div className="flex flex-wrap justify-center items-center gap-4 md:gap-6 text-xs font-mono text-muted-foreground border-t border-border pt-7 select-none">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-card/85 border border-accent-border">
            <Trophy className="w-3.5 h-3.5 text-accent" />
            <span className="font-bold uppercase tracking-wider">Leaderboards // Online Soon</span>
          </div>
          <span className="hidden sm:inline text-accent/50">•</span>
          <span className="font-semibold uppercase tracking-wider">Fast, Light, &amp; Offline-First Mode Enabled</span>
        </div>
      </div>
    </main>
  );
}
