"use client";

import React, { useState, useEffect } from "react";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { CluedoBoard, CLUEDO_COLOR_META } from "../_components/CluedoBoard";
import {
  CLUEDO_COLORS,
  CluedoBoardState,
  CluedoColor,
  createInitialCluedoState,
  executeLocalCluedoAction,
} from "../_lib/cluedoEngine";
import { Search, Users, RotateCcw, Award } from "lucide-react";

export default function CluedoLocal() {
  const { setNavbarConfig } = useTheme();
  const [playerCount, setPlayerCount] = useState(3);
  const [isPlaying, setIsPlaying] = useState(false);
  const [boardState, setBoardState] = useState<CluedoBoardState | null>(null);
  const [currentTurn, setCurrentTurn] = useState<CluedoColor>("SCARLET");
  const [statusLog, setStatusLog] = useState<string[]>([]);

  useEffect(() => {
    if (isPlaying) {
      setNavbarConfig({ backLabel: "Reset Setup", onBackClick: () => setIsPlaying(false), backHref: null });
    } else {
      setNavbarConfig({ backHref: "/cluedo", backLabel: "Back to Cluedo Lobby", onBackClick: null });
    }
    return () => {
      setNavbarConfig({ backHref: "/cluedo", backLabel: "Back to Cluedo Lobby", onBackClick: null });
    };
  }, [isPlaying, setNavbarConfig]);

  const startLocalGame = () => {
    const active = CLUEDO_COLORS.slice(0, playerCount);
    const initial = createInitialCluedoState(active, "local");
    setBoardState(initial);
    setCurrentTurn(active[0]);
    setStatusLog(["Dr. Black investigation started! Miss Scarlett rolls first."]);
    setIsPlaying(true);
  };

  const handleAction = (actionType: string, payload: Record<string, unknown> = {}) => {
    if (!boardState || boardState.phase === "finished") return;
    const res = executeLocalCluedoAction(boardState, currentTurn, actionType, payload);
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
        <div className="relative z-10 w-full max-w-md bg-card border border-violet-500/30 rounded-3xl p-8 shadow-2xl space-y-6 surface-3d">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 border border-violet-500/40 flex items-center justify-center mx-auto">
              <Search className="w-6 h-6 text-violet-600 dark:text-violet-400" />
            </div>
            <h1 className="text-2xl font-extrabold text-heading">Cluedo — Pass &amp; Play</h1>
            <p className="text-xs text-muted-foreground">
              Select 2–6 suspects to investigate Dr. Black&apos;s murder across Tudor Close.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" /> Suspects
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[2, 3, 4, 5, 6].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setPlayerCount(cnt)}
                  className={`py-2.5 rounded-xl text-sm font-bold border ${
                    playerCount === cnt
                      ? "bg-gradient-to-r from-violet-600 to-pink-600 text-white border-violet-400 btn-3d"
                      : "bg-card/90 border-border text-muted-foreground"
                  }`}
                >
                  {cnt}P
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={startLocalGame}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white font-extrabold text-sm tracking-wide shadow-lg btn-3d"
          >
            Start Pass &amp; Play
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 w-full bg-background text-foreground p-3 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-card/95 border border-border rounded-2xl px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className={`px-2.5 py-1 rounded-full font-bold text-white ${CLUEDO_COLOR_META[currentTurn].pill}`}>
              {CLUEDO_COLOR_META[currentTurn].name}&apos;s Turn
            </span>
            <span className="truncate max-w-md">{statusLog[0] ?? "Roll dice or use a Secret Passage."}</span>
          </div>

          <div className="flex items-center gap-2">
            {boardState.winner && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-700 dark:text-amber-300 text-xs font-extrabold">
                <Award className="w-3.5 h-3.5" /> Winner: {CLUEDO_COLOR_META[boardState.winner].name}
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

        <CluedoBoard
          boardState={boardState}
          currentTurn={currentTurn}
          isMyTurn={boardState.phase !== "finished"}
          onAction={handleAction}
        />
      </div>
    </main>
  );
}
