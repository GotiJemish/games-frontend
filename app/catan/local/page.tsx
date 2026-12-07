"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { CatanBoard } from "../_components/CatanBoard";
import {
  CATAN_COLORS,
  COLOR_STYLES,
  CatanBoardState,
  CatanColor,
  RESOURCES,
  createInitialCatanState,
  executeLocalCatanAction,
} from "../_lib/catanEngine";
import { User, Play, Award, RotateCcw, ArrowLeft, Monitor, Route, Shield } from "lucide-react";

export default function CatanLocal() {
  const { setNavbarConfig } = useTheme();
  const [playerCount, setPlayerCount] = useState(2);
  const [names, setNames] = useState<string[]>(["Player 1", "Player 2", "Player 3", "Player 4"]);
  const [isSetup, setIsSetup] = useState(true);

  const [boardState, setBoardState] = useState<CatanBoardState>(() => createInitialCatanState(["RED", "BLUE"]));
  const [currentTurn, setCurrentTurn] = useState<CatanColor>("RED");
  const [logs, setLogs] = useState<string[]>(["Catan started. Snake-draft setup: place starting settlements and roads."]);
  const [errorMsg, setErrorMsg] = useState("");
  const feedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isSetup) {
      setNavbarConfig({
        backLabel: "Setup Players",
        onBackClick: () => setIsSetup(true),
        backHref: null,
      });
    } else {
      setNavbarConfig({
        backHref: "/catan",
        backLabel: "Back to Catan Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/catan",
        backLabel: "Back to Catan Lobby",
        onBackClick: null,
      });
    };
  }, [isSetup, setNavbarConfig]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [logs]);

  const activeColors = CATAN_COLORS.slice(0, playerCount);
  const playerNames: Record<string, string> = {};
  activeColors.forEach((col, i) => {
    playerNames[col] = names[i]?.trim() || COLOR_STYLES[col].label;
  });

  const resetMatch = () => {
    const colors = CATAN_COLORS.slice(0, playerCount);
    setBoardState(createInitialCatanState(colors));
    setCurrentTurn(colors[0]);
    setLogs(["New Catan island generated. Place starting settlements and roads."]);
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    resetMatch();
    setIsSetup(false);
  };

  const handleAction = (actionType: string, payload: Record<string, unknown> = {}) => {
    if (boardState.winner) return;
    const res = executeLocalCatanAction(boardState, currentTurn, actionType, payload);
    if ("error" in res) {
      setErrorMsg(res.error);
      setTimeout(() => setErrorMsg(""), 3500);
      return;
    }
    setBoardState(res.state);
    setCurrentTurn(res.nextTurn);
    setLogs((prev) => [...prev, res.message]);
  };

  return (
    <main className="flex-1 w-full bg-background text-foreground flex items-center justify-center px-4 py-5 md:px-6 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      {errorMsg && (
        <div className="fixed bottom-6 left-6 z-50 bg-red-600 text-white font-semibold py-3 px-5 rounded-[4px] border border-red-400/40 shadow-xl text-sm">
          {errorMsg}
        </div>
      )}

      {isSetup ? (
        <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 surface-3d relative z-10">
          <div className="text-center space-y-2 mb-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-[5px] bg-gradient-to-b from-emerald-500 to-teal-700 text-white border border-emerald-300/40 shadow-[0_4px_0_#065f46,0_12px_24px_-4px_rgba(16,185,129,0.4)] mb-2">
              <Monitor className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Local Pass &amp; Play</h2>
            <p className="text-slate-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider">Pass &amp; Play // 2–4 Players Catan</p>
          </div>

          <form onSubmit={handleStart} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">
                Number of Players
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPlayerCount(n)}
                    className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold uppercase cursor-pointer ${
                      playerCount === n
                        ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-300/40 btn-3d"
                        : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {n} Players
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {activeColors.map((col, idx) => (
                <div key={col} className="relative">
                  <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={names[idx]}
                    onChange={(e) => {
                      const copy = [...names];
                      copy[idx] = e.target.value;
                      setNames(copy);
                    }}
                    placeholder={`${COLOR_STYLES[col].label} Player`}
                    className="w-full pl-10 pr-20 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none text-slate-900 dark:text-cyan-50 surface-3d-inset"
                  />
                  <span className={`absolute right-2.5 top-2 px-2 py-0.5 rounded-[3px] border font-mono text-[10px] font-bold ${COLOR_STYLES[col].pill}`}>
                    {col}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-3 pt-2">
              <Link href="/catan" className="flex-1">
                <button
                  type="button"
                  className="w-full bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 text-slate-800 dark:text-cyan-100 font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-slate-300 dark:border-cyan-500/30 btn-3d"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              </Link>
              <button
                type="submit"
                className="flex-[2] bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-emerald-300/40 btn-3d transition-all"
              >
                <Play className="w-4 h-4 fill-current" /> Start Island
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="w-full max-w-7xl mx-auto z-10 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_330px] gap-5 items-start">
          <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 sm:p-5 surface-3d">
            <CatanBoard
              boardState={boardState}
              currentTurn={boardState.winner ? null : currentTurn}
              activeColor={currentTurn}
              playerNames={playerNames}
              canInteract={!boardState.winner}
              onAction={handleAction}
            />
          </div>

          <div className="flex flex-col gap-4">
            {/* Scoreboard */}
            <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-[3px] bg-amber-500/15 border border-amber-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-300">
                  CATAN // TARGET 10 VP
                </span>
                <button
                  type="button"
                  onClick={resetMatch}
                  className="px-2.5 py-1 rounded-[4px] border border-slate-300 dark:border-cyan-500/25 font-mono text-[10px] font-bold uppercase cursor-pointer flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> New Map
                </button>
              </div>

              {boardState.winner && (
                <div className="inline-flex items-center justify-center gap-2 w-full px-3 py-2 rounded-[4px] bg-amber-500/15 border border-amber-500/40 text-sm font-black text-amber-700 dark:text-amber-300">
                  <Award className="w-5 h-5 text-amber-500" />
                  <span>{playerNames[boardState.winner]} Wins (10+ VP)!</span>
                </div>
              )}

              <div className="space-y-2">
                {boardState.turn_order.map((col) => {
                  const ps = boardState.players[col];
                  const cards = RESOURCES.reduce((acc, r) => acc + (ps?.resources[r] ?? 0), 0);
                  const isTurn = !boardState.winner && currentTurn === col;
                  return (
                    <div
                      key={col}
                      className={`p-2.5 rounded-[4px] border flex items-center justify-between gap-2 ${
                        isTurn
                          ? "bg-amber-500/10 border-amber-500/45"
                          : "bg-slate-100 dark:bg-[#040914] border-slate-200 dark:border-cyan-500/20"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${COLOR_STYLES[col].dot}`} />
                          <span className="text-xs font-bold truncate text-slate-900 dark:text-cyan-50">{playerNames[col]}</span>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1 font-mono text-[9px] text-slate-500 dark:text-slate-400">
                          <span>Cards: {cards}</span>
                          <span>· Knights: {ps?.knights ?? 0}</span>
                          {boardState.longest_road_holder === col && (
                            <span className="text-amber-600 dark:text-amber-400 font-bold inline-flex items-center gap-0.5">
                              · <Route className="w-2.5 h-2.5" /> LR (+2)
                            </span>
                          )}
                          {boardState.largest_army_holder === col && (
                            <span className="text-rose-600 dark:text-rose-400 font-bold inline-flex items-center gap-0.5">
                              · <Shield className="w-2.5 h-2.5" /> LA (+2)
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-mono text-base font-black text-amber-600 dark:text-amber-300 shrink-0">
                        {ps?.vp ?? 0} VP
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d flex flex-col h-72">
              <h4 className="font-mono text-[10px] font-black uppercase text-slate-500 dark:text-cyan-400/80 tracking-widest border-b border-slate-200 dark:border-cyan-500/20 pb-2">
                Island Log
              </h4>
              <div ref={feedRef} className="flex-1 overflow-y-auto mt-2.5 space-y-1.5 text-[11px] font-mono pr-1">
                {logs.map((entry, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-[4px] bg-slate-100 dark:bg-[#040914] border border-slate-200 dark:border-cyan-500/20 text-slate-700 dark:text-slate-300"
                  >
                    {entry}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
