"use client";

import React from "react";
import Link from "next/link";
import { BackgroundBlur } from "../_components/utils";
import { Cpu, Users, Globe, ArrowLeft, Layers, Sparkles } from "lucide-react";

export default function JengaLobby() {
  const modes = [
    {
      title: "Play vs. Computer",
      description:
        "Challenge physics-aware AI builders (Easy, Medium, Hard) who test block grip tightness and counterbalance the crown.",
      href: "/jenga/ai",
      icon: Cpu,
      gradient: "from-amber-500 to-orange-600",
      border: "border-amber-500/30 hover:border-amber-400/70",
      badge: "2-6 Players",
    },
    {
      title: "Pass & Play",
      description:
        "Gather 2 to 6 players around one screen. Orbit the 3D wooden tower, feel out loose blocks, and stack carefully.",
      href: "/jenga/local",
      icon: Users,
      gradient: "from-emerald-500 to-teal-600",
      border: "border-emerald-500/30 hover:border-emerald-400/70",
      badge: "Same Device",
    },
    {
      title: "Online Multiplayer",
      description:
        "Host a private room code, invite friends or add Computer bots, and compete live with real-time tower synchronization.",
      href: "/jenga/online",
      icon: Globe,
      gradient: "from-sky-500 to-indigo-600",
      border: "border-sky-500/30 hover:border-sky-400/70",
      badge: "Live Room",
    },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden py-10 px-4">
      <BackgroundBlur />
      <div className="max-w-5xl mx-auto relative z-10">
        <div className="flex items-center justify-between mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Arcade
          </Link>
        </div>

        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold uppercase tracking-widest mb-4">
            <Layers className="w-3.5 h-3.5" />
            54 Hardwood Blocks · Structural Physics
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-heading">
            Jenga Tower
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto mt-3 text-sm sm:text-base">
            Rotate the 18-story hardwood tower 360°, probe block friction from loose to load-bearing, slide out blocks steadily, and crown the tower without toppling the balance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {modes.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.href}
                href={m.href}
                className={`group rounded-2xl bg-card/90 border ${m.border} p-6 transition-all duration-300 hover:-translate-y-1 surface-3d flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 rounded-xl bg-gradient-to-br ${m.gradient} text-white shadow-lg`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-surface-subtle text-muted-foreground border border-border">
                      {m.badge}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-heading group-hover:text-amber-600 dark:group-hover:text-amber-300 transition-colors">
                    {m.title}
                  </h2>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{m.description}</p>
                </div>
                <div className="mt-6 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                  Enter Mode →
                </div>
              </Link>
            );
          })}
        </div>

        <div className="rounded-2xl bg-card/85 border border-border p-6 surface-3d">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300 flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4" />
            Official Rules & Physics
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-muted-foreground leading-relaxed">
            <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle">
              <strong className="text-heading block mb-1">1. Extract Below Top Row</strong>
              Pull any block from any story strictly below the highest completed 3-block layer. You cannot pull blocks supporting an incomplete crown.
            </div>
            <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle">
              <strong className="text-heading block mb-1">2. Steady Hand & Center of Mass</strong>
              Each block has unique wood weight and friction. Hit the sweet-spot pull gauge or slide straight out—jerky pulls rattle neighboring layers and shift balance!
            </div>
            <div className="p-3 rounded-xl bg-surface-subtle border border-border-subtle">
              <strong className="text-heading block mb-1">3. Stack & Survive</strong>
              Stack every pulled block cleanly onto an open top slot before the next player goes. The last player to stack safely before collapse wins!
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
