"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { BackgammonBoard } from "../_components/BackgammonBoard";
import {
  BgBoardState,
  BgColor,
  createInitialBackgammonState,
  executeLocalBackgammonAction,
} from "../_lib/backgammonEngine";
import { Users, Play, Award, ArrowLeft, Shield, RotateCcw, Dices } from "lucide-react";

export default function BackgammonLocal() {
  const { setNavbarConfig } = useTheme();
  const [whiteName, setWhiteName] = useState("White Player");
  const [blackName, setBlackName] = useState("Black Player");
  const [started, setStarted] = useState(false);

  const [boardState, setBoardState] = useState<BgBoardState | null>(null);
  const [currentTurn, setCurrentTurn] = useState<BgColor>("WHITE");
  const [logs, setLogs] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const logRef = useRef<HTMLDivElement | null>(null);

  const handleReset = useCallback(() => {
    setStarted(false);
    setBoardState(null);
    setLogs([]);
    setErrorMsg("");
  }, []);

  useEffect(() => {
    if (started) {
      setNavbarConfig({ backLabel: "New Setup", onBackClick: handleReset, backHref: null });
    } else {
      setNavbarConfig({ backHref: "/backgammon", backLabel: "Back to Backgammon Lobby", onBackClick: null });
    }
    return () => {
      setNavbarConfig({ backHref: "/backgammon", backLabel: "Back to Backgammon Lobby", onBackClick: null });
    };
  }, [started, setNavbarConfig, handleReset]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs]);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    setBoardState(createInitialBackgammonState());
    setCurrentTurn("WHITE");
    setStarted(true);
    setLogs([`Match begun! ${whiteName.trim() || "White"} rolls first.`]);
    setErrorMsg("");
  };

  const handleAction = (actionType: string, payload: Record<string, unknown> = {}) => {
    if (!boardState || boardState.phase === "finished") return;
    const res = executeLocalBackgammonAction(boardState, currentTurn, actionType, payload);
    if ("error" in res) {
      setErrorMsg(res.error);
      setTimeout(() => setErrorMsg(""), 4000);
      return;
    }
    setErrorMsg("");
    setBoardState(res.state);
    setCurrentTurn(res.nextTurn);
    setLogs((prev) => [...prev.slice(-40), res.message]);
  };

  if (!started || !boardState) {
    return (
      <main className="flex-1 w-full bg-background text-foreground flex flex-col items-center justify-center p-4 transition-colors duration-300 relative overflow-hidden">
        <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
        <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
        <BackgroundBlur />

        <div className="w-full max-w-md z-10">
          <div className="bg-card border border-cyan-500/30 rounded-[6px] p-6 md:p-8 shadow-2xl space-y-5 surface-3d">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-[6px] bg-gradient-to-b from-emerald-500 to-teal-700 text-white border border-emerald-300/40 flex items-center justify-center mx-auto shadow-[0_4px_0_#115e59]">
                <Users className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-extrabold text-heading tracking-tight">Pass &amp; Play Backgammon</h1>
              <p className="text-xs text-muted-foreground">Classic 2-player board with doubles, bar hitting, and bearing off.</p>
            </div>

            <form onSubmit={handleStart} className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1">White Name</label>
                <input
                  type="text"
                  value={whiteName}
                  onChange={(e) => setWhiteName(e.target.value)}
                  maxLength={15}
                  className="w-full bg-card/90 border border-border rounded-[4px] px-3 py-2 text-xs text-heading outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1">Black Name</label>
                <input
                  type="text"
                  value={blackName}
                  onChange={(e) => setBlackName(e.target.value)}
                  maxLength={15}
                  className="w-full bg-card/90 border border-border rounded-[4px] px-3 py-2 text-xs text-heading outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-[4px] font-bold text-sm tracking-wide shadow-lg flex items-center justify-center gap-2 btn-3d"
              >
                <Play className="w-4 h-4 fill-white" /> Start Match
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  const playerNames = { WHITE: whiteName.trim() || "White", BLACK: blackName.trim() || "Black" };

  return (
    <main className="flex-1 w-full bg-background text-foreground flex flex-col items-center p-3 md:p-5 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      <div className="w-full max-w-[1440px] z-10 flex flex-col gap-3">
        {errorMsg && (
          <div className="p-2.5 bg-rose-500/15 border border-rose-500/40 rounded-[4px] text-rose-400 text-xs font-bold text-center">
            {errorMsg}
          </div>
        )}

        {boardState.winner && (
          <div className="bg-amber-500/15 border border-amber-500/40 rounded-[6px] p-4 flex flex-wrap items-center justify-between gap-4 surface-3d">
            <div className="flex items-center gap-3">
              <Award className="w-7 h-7 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <h2 className="text-lg font-black text-heading">
                  {playerNames[boardState.winner]} Won ({boardState.win_type || "Single"})!
                </h2>
                <p className="text-xs text-muted-foreground">All 15 checkers borne off safely.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleReset} className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-[4px] text-xs font-bold flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5" /> Play Again
              </button>
              <Link href="/backgammon" className="px-3.5 py-2 bg-slate-800 rounded-[4px] text-xs font-bold text-white flex items-center gap-1.5">
                <ArrowLeft className="w-3.5 h-3.5" /> Lobby
              </Link>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-9 min-w-0">
            <BackgammonBoard
              boardState={boardState}
              currentTurn={currentTurn}
              playerNames={playerNames}
              canInteract={boardState.phase !== "finished"}
              onAction={handleAction}
            />
          </div>

          <div className="xl:col-span-3 flex flex-col gap-3">
            <div className="bg-card border border-cyan-500/25 rounded-[6px] p-3.5 surface-3d space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">Players</h3>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Shield className="w-3 h-3" /> Local 2P
                </span>
              </div>
              {(["WHITE", "BLACK"] as BgColor[]).map((col) => (
                <div
                  key={col}
                  className={`p-2 rounded-[4px] border flex items-center justify-between ${
                    currentTurn === col ? "bg-amber-500/15 border-amber-500/60" : "bg-surface-subtle border-border"
                  }`}
                >
                  <span className="text-xs font-bold text-white">{playerNames[col]} ({col})</span>
                  <span className="text-[11px] font-mono font-bold text-muted-foreground">{boardState.off[col]}/15 Off</span>
                </div>
              ))}
            </div>

            <div className="bg-card border border-cyan-500/25 rounded-[6px] p-3.5 surface-3d flex flex-col h-72">
              <div className="flex items-center gap-1.5 pb-2 border-b border-border mb-2">
                <Dices className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">Match Log</h3>
              </div>
              <div ref={logRef} className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-[11px]">
                {logs.map((line, i) => (
                  <p key={i} className="text-muted-foreground leading-snug">{line}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
