"use client";

import React, { useState, useEffect } from "react";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { GloomhavenBoard, GH_COLOR_META } from "../_components/GloomhavenBoard";
import {
  GH_COLORS,
  GhColor,
  GloomhavenBoardState,
  createInitialGloomhavenState,
  executeLocalGloomhavenAction,
} from "../_lib/gloomhavenEngine";
import { Swords, Users, RotateCcw, Award } from "lucide-react";

export default function GloomhavenLocal() {
  const { setNavbarConfig } = useTheme();
  const [playerCount, setPlayerCount] = useState(2);
  const [isPlaying, setIsPlaying] = useState(false);
  const [boardState, setBoardState] = useState<GloomhavenBoardState | null>(null);
  const [currentTurn, setCurrentTurn] = useState<GhColor>("RED");
  const [statusLog, setStatusLog] = useState<string[]>([]);

  useEffect(() => {
    if (isPlaying) {
      setNavbarConfig({
        backLabel: "Reset Setup",
        onBackClick: () => setIsPlaying(false),
        backHref: null,
      });
    } else {
      setNavbarConfig({ backHref: "/gloomhaven", backLabel: "Back to Gloomhaven Lobby", onBackClick: null });
    }
    return () => {
      setNavbarConfig({ backHref: "/gloomhaven", backLabel: "Back to Gloomhaven Lobby", onBackClick: null });
    };
  }, [isPlaying, setNavbarConfig]);

  const startLocalGame = () => {
    const active = GH_COLORS.slice(0, playerCount);
    const initial = createInitialGloomhavenState(active, "medium");
    setBoardState(initial);
    setCurrentTurn(active[0]);
    setStatusLog(["Party entered The Black Barrow. Pick 2 cards per mercenary!"]);
    setIsPlaying(true);
  };

  const handleAction = (actionType: string, payload: Record<string, unknown> = {}) => {
    if (!boardState || boardState.phase === "finished") return;
    const res = executeLocalGloomhavenAction(boardState, currentTurn, actionType, payload);
    if (!res.success) {
      setStatusLog((prev) => [`⚠ ${res.message}`, ...prev].slice(0, 10));
      return;
    }
    setBoardState(res.state);
    if (res.nextColor) setCurrentTurn(res.nextColor);
    setStatusLog((prev) => [res.message, ...prev].slice(0, 10));
  };

  if (!isPlaying || !boardState) {
    return (
      <main className="flex-1 w-full bg-background text-foreground flex flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden">
        <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
        <BackgroundBlur />
        <div className="relative z-10 w-full max-w-md bg-card border border-orange-500/30 rounded-3xl p-8 shadow-2xl space-y-6 surface-3d">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center mx-auto">
              <Swords className="w-6 h-6 text-orange-400" />
            </div>
            <h1 className="text-2xl font-extrabold text-heading">Gloomhaven — Pass &amp; Play</h1>
            <p className="text-xs text-muted-foreground">
              Assemble 2–4 Mercenaries (Brute, Spellweaver, Scoundrel, Cragheart) to conquer Scenario #1: Black Barrow.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-orange-400" /> Party Size
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[2, 3, 4].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setPlayerCount(cnt)}
                  className={`py-2.5 rounded-xl text-sm font-bold border transition-all ${
                    playerCount === cnt
                      ? "bg-gradient-to-r from-orange-500 to-rose-600 text-white border-orange-400 btn-3d"
                      : "bg-card/90 border-border text-muted-foreground hover:border-orange-500/50"
                  }`}
                >
                  {cnt} Heroes
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={startLocalGame}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-rose-600 hover:from-orange-400 hover:to-rose-500 text-white font-extrabold text-sm tracking-wide shadow-lg btn-3d"
          >
            Enter The Black Barrow
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 w-full bg-background text-foreground p-3 sm:p-6 relative overflow-x-hidden">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-card/95 border border-border rounded-2xl px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className={`px-2.5 py-1 rounded-full font-bold text-heading ${GH_COLOR_META[currentTurn].pill}`}>
              {GH_COLOR_META[currentTurn].label}&apos;s Turn
            </span>
            <span className="truncate max-w-md">{statusLog[0] ?? "Pick 2 cards."}</span>
          </div>

          <div className="flex items-center gap-2">
            {boardState.outcome && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-extrabold">
                <Award className="w-3.5 h-3.5" /> {boardState.outcome === "victory" ? "Victory!" : "Defeat"}
              </span>
            )}
            <button
              type="button"
              onClick={startLocalGame}
              className="px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-surface-hover text-foreground text-xs font-bold border border-border flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restart
            </button>
          </div>
        </div>

        <GloomhavenBoard
          boardState={boardState}
          currentTurn={currentTurn}
          isMyTurn={boardState.phase !== "finished"}
          onAction={handleAction}
        />
      </div>
    </main>
  );
}
