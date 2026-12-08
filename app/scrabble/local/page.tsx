"use client";

import React, { useState, useEffect } from "react";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { ScrabbleBoard, SCRABBLE_COLOR_META } from "../_components/ScrabbleBoard";
import {
  SCRABBLE_COLORS,
  ScrabbleBoardState,
  ScrabbleColor,
  createInitialScrabbleState,
  executeLocalScrabbleAction,
} from "../_lib/scrabbleEngine";
import { Type, Users, RotateCcw, Award } from "lucide-react";

export default function ScrabbleLocal() {
  const { setNavbarConfig } = useTheme();
  const [playerCount, setPlayerCount] = useState(2);
  const [isPlaying, setIsPlaying] = useState(false);
  const [boardState, setBoardState] = useState<ScrabbleBoardState | null>(null);
  const [currentTurn, setCurrentTurn] = useState<ScrabbleColor>("RED");
  const [statusLog, setStatusLog] = useState<string[]>([]);

  useEffect(() => {
    if (isPlaying) {
      setNavbarConfig({ backLabel: "Reset Setup", onBackClick: () => setIsPlaying(false), backHref: null });
    } else {
      setNavbarConfig({ backHref: "/scrabble", backLabel: "Back to Scrabble Lobby", onBackClick: null });
    }
    return () => {
      setNavbarConfig({ backHref: "/scrabble", backLabel: "Back to Scrabble Lobby", onBackClick: null });
    };
  }, [isPlaying, setNavbarConfig]);

  const startLocalGame = () => {
    const active = SCRABBLE_COLORS.slice(0, playerCount);
    const initial = createInitialScrabbleState(active, "local");
    setBoardState(initial);
    setCurrentTurn(active[0]);
    setStatusLog([`${playerCount}-player Scrabble match started. Cover Center ★ first!`]);
    setIsPlaying(true);
  };

  const handleAction = (actionType: string, payload: Record<string, unknown> = {}) => {
    if (!boardState || boardState.phase === "finished") return;
    const res = executeLocalScrabbleAction(boardState, currentTurn, actionType, payload);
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
        <div className="relative z-10 w-full max-w-md bg-card border border-emerald-500/30 rounded-3xl p-8 shadow-2xl space-y-6 surface-3d">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto">
              <Type className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h1 className="text-2xl font-extrabold text-heading">Scrabble — Pass &amp; Play</h1>
            <p className="text-xs text-muted-foreground">
              Select 2–4 players. Build words across Triple Word &amp; Double Letter bonus squares.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Players
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[2, 3, 4].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setPlayerCount(cnt)}
                  className={`py-2.5 rounded-xl text-sm font-bold border ${
                    playerCount === cnt
                      ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-emerald-400 btn-3d"
                      : "bg-card/90 border-border text-muted-foreground"
                  }`}
                >
                  {cnt} Players
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={startLocalGame}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold text-sm tracking-wide shadow-lg btn-3d"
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
            <span className={`px-2.5 py-1 rounded-full font-bold text-heading ${SCRABBLE_COLOR_META[currentTurn].pill}`}>
              {currentTurn}&apos;s Turn
            </span>
            <span className="truncate max-w-md">{statusLog[0] ?? "Select a rack tile and click the board."}</span>
          </div>

          <div className="flex items-center gap-2">
            {boardState.winner && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-extrabold">
                <Award className="w-3.5 h-3.5" /> Winner: {boardState.winner}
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

        <ScrabbleBoard
          boardState={boardState}
          currentTurn={currentTurn}
          isMyTurn={boardState.phase !== "finished"}
          onAction={handleAction}
        />
      </div>
    </main>
  );
}
