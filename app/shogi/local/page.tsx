"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { ShogiBoard } from "../_components/ShogiBoard";
import {
  ShogiBoardState,
  ShogiColor,
  ShogiMove,
  createInitialBoardState,
  executeLocalMove,
  getNextTurn,
} from "../_lib/shogiEngine";
import { User, Play, Award, RotateCcw, ArrowLeft, Monitor, RefreshCw, Eye } from "lucide-react";

interface HistoryEntry {
  boardState: ShogiBoardState;
  currentTurn: ShogiColor;
  winner: ShogiColor | null;
}

export default function ShogiLocal() {
  const { setNavbarConfig } = useTheme();
  const [senteName, setSenteName] = useState("Player 1 (Black)");
  const [goteName, setGoteName] = useState("Player 2 (White)");
  const [isSetup, setIsSetup] = useState(true);

  const [boardState, setBoardState] = useState<ShogiBoardState>(() => createInitialBoardState());
  const [currentTurn, setCurrentTurn] = useState<ShogiColor>("SENTE");
  const [winner, setWinner] = useState<ShogiColor | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [logs, setLogs] = useState<string[]>(["New Shogi match started. Black (First) moves first."]);
  const [scores, setScores] = useState({ SENTE: 0, GOTE: 0 });
  const [autoFlip, setAutoFlip] = useState(false);
  const [showKanji, setShowKanji] = useState(false);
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
        backHref: "/shogi",
        backLabel: "Back to Shogi Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/shogi",
        backLabel: "Back to Shogi Lobby",
        onBackClick: null,
      });
    };
  }, [isSetup, setNavbarConfig]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [logs]);

  const resetBoard = () => {
    setBoardState(createInitialBoardState());
    setCurrentTurn("SENTE");
    setWinner(null);
    setHistory([]);
    setLogs(["New Shogi match started. Black (First) moves first."]);
  };

  const handleStartMatch = (e: React.FormEvent) => {
    e.preventDefault();
    setSenteName((prev) => prev.trim() || "Player 1 (Black)");
    setGoteName((prev) => prev.trim() || "Player 2 (White)");
    resetBoard();
    setIsSetup(false);
  };

  const handleMove = (move: ShogiMove) => {
    if (winner) return;
    const result = executeLocalMove(boardState, currentTurn, move);
    if (!result) return;

    setHistory((prev) => [...prev, { boardState, currentTurn, winner }]);
    setBoardState(result.state);
    setLogs((prev) => [...prev, result.description]);

    if (result.winner) {
      setWinner(result.winner);
      setScores((prev) => ({ ...prev, [result.winner!]: prev[result.winner!] + 1 }));
    } else {
      setCurrentTurn(getNextTurn(currentTurn));
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setBoardState(last.boardState);
    setCurrentTurn(last.currentTurn);
    setWinner(last.winner);
    setLogs((prev) => prev.slice(0, -1));
  };

  const perspective: ShogiColor = autoFlip ? currentTurn : "SENTE";
  const activePlayerName = currentTurn === "SENTE" ? senteName : goteName;

  return (
    <main className="flex-1 w-full bg-background text-foreground flex items-center justify-center px-4 py-5 md:px-6 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      {isSetup ? (
        <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 surface-3d relative z-10">
          <div className="text-center space-y-2 mb-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-[5px] bg-gradient-to-b from-emerald-500 to-teal-700 text-white border border-emerald-300/40 shadow-[0_4px_0_#065f46,0_12px_24px_-4px_rgba(16,185,129,0.4)] mb-2">
              <Monitor className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Local Pass &amp; Play</h2>
            <p className="text-slate-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider">Pass &amp; Play // 2P Local Shogi</p>
          </div>

          <form onSubmit={handleStartMatch} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">
                Black (Moves First)
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-amber-500" />
                <input
                  type="text"
                  required
                  value={senteName}
                  onChange={(e) => setSenteName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-amber-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">
                White (Moves Second)
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-rose-500" />
                <input
                  type="text"
                  required
                  value={goteName}
                  onChange={(e) => setGoteName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-rose-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Link href="/shogi" className="flex-1">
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
                <Play className="w-4 h-4 fill-current" /> Start Match
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="w-full max-w-6xl mx-auto z-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
          {/* Left: 9x9 Shogi Board & Komadai */}
          <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 sm:p-5 surface-3d">
            <ShogiBoard
              boardState={boardState}
              currentTurn={winner ? null : currentTurn}
              perspective={perspective}
              canInteract={!winner}
              showKanji={showKanji}
              onMove={handleMove}
            />
          </div>

          {/* Right: HUD Status, Controls & Move Log */}
          <div className="flex flex-col gap-4">
            <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-[3px] bg-emerald-500/15 border border-emerald-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-300">
                  SHOGI // LOCAL 2P
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  Moves: <strong className="text-slate-800 dark:text-cyan-200">{boardState.move_count ?? 0}</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="p-2.5 rounded-[4px] bg-slate-100 dark:bg-[#040914] border border-slate-200 dark:border-cyan-500/20">
                  <p className="font-mono text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400 truncate">{senteName}</p>
                  <p className="text-lg font-black text-slate-900 dark:text-cyan-50">{scores.SENTE}</p>
                </div>
                <div className="p-2.5 rounded-[4px] bg-slate-100 dark:bg-[#040914] border border-slate-200 dark:border-cyan-500/20">
                  <p className="font-mono text-[10px] font-bold uppercase text-rose-600 dark:text-rose-400 truncate">{goteName}</p>
                  <p className="text-lg font-black text-slate-900 dark:text-cyan-50">{scores.GOTE}</p>
                </div>
              </div>

              {winner ? (
                <div className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-[4px] bg-amber-500/15 border border-amber-500/40 text-sm font-black text-amber-700 dark:text-amber-300">
                  <Award className="w-5 h-5 text-amber-500" />
                  <span>{winner === "SENTE" ? senteName : goteName} Wins!</span>
                </div>
              ) : (
                <div className="font-mono text-xs font-bold flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] surface-3d-inset">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                  </span>
                  <span className="truncate">
                    Turn: <strong className={currentTurn === "SENTE" ? "text-amber-600 dark:text-amber-400" : "text-rose-600 dark:text-rose-400"}>{activePlayerName}</strong>
                  </span>
                  {boardState.in_check && (
                    <span className="ml-1 px-1.5 py-0.5 rounded bg-red-500/20 text-red-600 dark:text-red-400 text-[10px] font-black">CHECK</span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  className="py-2.5 px-3 rounded-[4px] bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 border border-slate-300 dark:border-cyan-500/30 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-cyan-100 btn-3d disabled:opacity-40 cursor-pointer"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={resetBoard}
                  className="py-2.5 px-3 rounded-[4px] bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 border border-slate-300 dark:border-cyan-500/30 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-cyan-100 btn-3d cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
                <button
                  type="button"
                  onClick={() => setAutoFlip((v) => !v)}
                  className={`py-2 px-3 rounded-[4px] border font-mono text-[10px] font-bold uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5 ${
                    autoFlip
                      ? "bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300"
                      : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Auto-Flip: {autoFlip ? "On" : "Off"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowKanji((v) => !v)}
                  className={`py-2 px-3 rounded-[4px] border font-mono text-[10px] font-bold uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5 ${
                    showKanji
                      ? "bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300"
                      : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" /> {showKanji ? "Kanji" : "English"}
                </button>
              </div>
            </div>

            <div className="bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d flex flex-col h-64">
              <h4 className="font-mono text-[10px] font-black uppercase text-slate-500 dark:text-cyan-400/80 tracking-widest border-b border-slate-200 dark:border-cyan-500/20 pb-2">
                Move History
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
