"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { JengaTowerBoard, JENGA_COLOR_META } from "../_components/JengaTowerBoard";
import {
  JENGA_COLORS,
  JengaBoardState,
  JengaColor,
  applyJengaAction,
  createInitialJengaBoard,
} from "../_lib/jengaEngine";
import { ArrowLeft, Layers, RotateCcw, Users } from "lucide-react";

export default function JengaLocal() {
  const { setNavbarConfig } = useTheme();
  const [playerCount, setPlayerCount] = useState(2);
  const [playerNamesInput, setPlayerNamesInput] = useState<string[]>([
    "Player 1",
    "Player 2",
    "Player 3",
    "Player 4",
    "Player 5",
    "Player 6",
  ]);
  const [started, setStarted] = useState(false);
  const [boardState, setBoardState] = useState<JengaBoardState | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleReset = useCallback(() => {
    setStarted(false);
    setBoardState(null);
    setErrorMsg("");
  }, []);

  useEffect(() => {
    if (started) {
      setNavbarConfig({ backLabel: "Reset Setup", onBackClick: handleReset, backHref: null });
    } else {
      setNavbarConfig({ backHref: "/jenga", backLabel: "Back to Jenga Lobby", onBackClick: null });
    }
    return () => {
      setNavbarConfig({ backHref: "/jenga", backLabel: "Back to Jenga Lobby", onBackClick: null });
    };
  }, [started, setNavbarConfig, handleReset]);

  const startGame = () => {
    const activeColors = JENGA_COLORS.slice(0, playerCount);
    setBoardState(createInitialJengaBoard(activeColors, "medium"));
    setStarted(true);
    setErrorMsg("");
  };

  const handleExtract = (blockId: string, precision: number) => {
    if (!boardState || !boardState.currentTurn) return;
    const { nextState, success, message } = applyJengaAction(
      boardState,
      boardState.currentTurn,
      "extract",
      { blockId, precision }
    );
    if (!success) {
      setErrorMsg(message);
      return;
    }
    setErrorMsg("");
    setBoardState(nextState);
  };

  const handlePlace = (slot: number) => {
    if (!boardState || !boardState.currentTurn) return;
    const { nextState, success, message } = applyJengaAction(
      boardState,
      boardState.currentTurn,
      "place",
      { slot }
    );
    if (!success) {
      setErrorMsg(message);
      return;
    }
    setErrorMsg("");
    setBoardState(nextState);
  };

  const playerNames: Partial<Record<JengaColor, string>> = {};
  if (boardState) {
    boardState.playerOrder.forEach((col, i) => {
      playerNames[col] = playerNamesInput[i]?.trim() || JENGA_COLOR_META[col].label;
    });
  }

  return (
    <div className="min-h-screen relative overflow-hidden py-8 px-4">
      <BackgroundBlur />
      <div className="max-w-6xl mx-auto relative z-10">
        {!started ? (
          <div className="max-w-md mx-auto rounded-2xl bg-card/95 border border-border p-6 surface-3d mt-8">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 mb-3">
                <Layers className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-black text-heading">Jenga — Pass & Play</h1>
              <p className="text-xs text-muted-foreground mt-1">
                Pick 2–6 builders to take turns extracting blocks on one screen.
              </p>
            </div>

            <div className="mb-5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-2">
                <Users className="w-3.5 h-3.5" />
                Players ({playerCount})
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[2, 3, 4, 5, 6].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setPlayerCount(cnt)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      playerCount === cnt
                        ? "bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 border-amber-400"
                        : "bg-pill-bg text-muted-foreground border-pill-border hover:border-border-strong"
                    }`}
                  >
                    {cnt}P
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 mb-6">
              {JENGA_COLORS.slice(0, playerCount).map((col, idx) => (
                <div key={col} className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded text-[10px] font-bold w-16 text-center ${JENGA_COLOR_META[col].badge}`}>
                    {JENGA_COLOR_META[col].label}
                  </span>
                  <input
                    type="text"
                    value={playerNamesInput[idx]}
                    onChange={(e) => {
                      const next = [...playerNamesInput];
                      next[idx] = e.target.value;
                      setPlayerNamesInput(next);
                    }}
                    className="flex-1 rounded-lg bg-input-bg border border-input-border px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-amber-500"
                    placeholder={`Player ${idx + 1}`}
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={startGame}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 cursor-pointer"
            >
              Start Pass & Play
            </button>

            <div className="mt-4 text-center">
              <Link href="/jenga" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Jenga Modes
              </Link>
            </div>
          </div>
        ) : boardState ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-black text-heading">Jenga — Pass & Play</h1>
              <button
                type="button"
                onClick={startGame}
                className="px-3 py-1.5 rounded-xl bg-card hover:bg-surface-hover border border-border text-xs font-bold text-foreground flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restart Tower
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-600 dark:text-rose-200 font-semibold">
                {errorMsg}
              </div>
            )}

            <JengaTowerBoard
              boardState={boardState}
              playerNames={playerNames}
              canAct={boardState.phase !== "collapsed"}
              onExtract={handleExtract}
              onPlace={handlePlace}
              onRestart={startGame}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
