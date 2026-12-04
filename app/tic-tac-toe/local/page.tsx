"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { User, RotateCcw, Award, Sparkles, Play, ArrowLeft, Monitor } from "lucide-react";
import { BackgroundBlur } from "@/app/_components/utils";

const WINNING_COMBOS: number[][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Cols
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

const checkWinnerLocal = (currentBoard: (string | null)[]) => {
  for (const combo of WINNING_COMBOS) {
    const [a, b, c] = combo;
    if (currentBoard[a] && currentBoard[a] === currentBoard[b] && currentBoard[a] === currentBoard[c]) {
      return { winnerName: currentBoard[a], combo };
    }
  }
  if (currentBoard.every(cell => cell !== null)) {
    return { winnerName: "DRAW", combo: null };
  }
  return { winnerName: null, combo: null };
};

export default function TicTacToeLocal() {
  const [p1Name, setP1Name] = useState("Player 1");
  const [p2Name, setP2Name] = useState("Player 2");
  const [isSetup, setIsSetup] = useState(true);

  // Gameplay State
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);
  const [winner, setWinner] = useState<string | null>(null); // "X", "O", "DRAW", or null
  const [winningLine, setWinningLine] = useState<number[] | null>(null);
  const [scores, setScores] = useState({ X: 0, O: 0, DRAWS: 0 });
  const [logs, setLogs] = useState<string[]>([]);
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = 0;
    }
  }, [logs]);

  const handleCellClick = (index: number) => {
    if (board[index] || winner) return;

    const currentPlayer = isXNext ? "X" : "O";
    const currentPlayerName = isXNext ? p1Name : p2Name;
    const nextBoard = [...board];
    nextBoard[index] = currentPlayer;

    setBoard(nextBoard);

    const logMsg = `${currentPlayerName} placed ${currentPlayer} at cell ${index + 1}`;
    const result = checkWinnerLocal(nextBoard);

    if (result.winnerName) {
      setWinner(result.winnerName);
      if (result.combo) {
        setWinningLine(result.combo);
        const winPlayerName = result.winnerName === "X" ? p1Name : p2Name;
        setLogs(prev => [`Game Over! ${winPlayerName} (${result.winnerName}) wins!`, logMsg, ...prev]);
        setScores(prev => ({
          ...prev,
          [result.winnerName as "X" | "O"]: prev[result.winnerName as "X" | "O"] + 1
        }));
      } else {
        setLogs(prev => [`Game Over! It's a Draw!`, logMsg, ...prev]);
        setScores(prev => ({ ...prev, DRAWS: prev.DRAWS + 1 }));
      }
    } else {
      setLogs(prev => [logMsg, ...prev]);
      setIsXNext(!isXNext);
    }
  };

  const resetGame = () => {
    setBoard(Array(9).fill(null));
    setIsXNext(true);
    setWinner(null);
    setWinningLine(null);
    setLogs(["New game started."]);
  };

  const handleStartGame = (e: React.FormEvent) => {
    e.preventDefault();
    setP1Name(p1Name.trim() || "Player 1");
    setP2Name(p2Name.trim() || "Player 2");
    setIsSetup(false);
    resetGame();
    setScores({ X: 0, O: 0, DRAWS: 0 });
  };

  return (
    <main className="flex-1 w-full bg-background text-foreground flex items-center justify-center px-4 py-4 md:px-6 transition-colors duration-300 relative overflow-x-hidden">
      <div className="absolute inset-0 hud-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      {isSetup ? (
        <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 surface-3d relative z-10">
          <div className="text-center space-y-2 mb-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-[5px] bg-gradient-to-b from-cyan-500 to-teal-700 text-white border border-cyan-300/40 shadow-[0_4px_0_#155e75,0_12px_24px_-4px_rgba(6,182,212,0.4)] mb-2">
              <Monitor className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Local Pass &amp; Play</h2>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider">Offline 2P // Tic-Tac-Toe</p>
          </div>
          <form onSubmit={handleStartGame} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Player 1 (X)</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-fuchsia-500" />
                <input
                  type="text"
                  required
                  value={p1Name}
                  onChange={(e) => setP1Name(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono text-slate-900 dark:text-cyan-50 surface-3d-inset outline-none focus:ring-2 focus:ring-fuchsia-500/40 transition-all"
                />
              </div>
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Player 2 (O)</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-cyan-500" />
                <input
                  type="text"
                  required
                  value={p2Name}
                  onChange={(e) => setP2Name(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono text-slate-900 dark:text-cyan-50 surface-3d-inset outline-none focus:ring-2 focus:ring-cyan-500/40 transition-all"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Link href="/tic-tac-toe" className="flex-1">
                <button
                  type="button"
                  className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-zinc-700"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              </Link>
              <button
                type="submit"
                className="flex-[2] bg-gradient-to-r from-cyan-600 to-teal-600 hover:opacity-95 text-white font-bold rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-all active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" /> Start Match
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="w-full max-w-[1040px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] gap-6 items-stretch relative z-10">
          {/* Left Column: Board & Status */}
          <div className="flex flex-col items-center justify-center gap-3">
            {/* Compact Top HUD */}
            <div className="w-full max-w-[min(460px,calc(100vh-190px))] bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[5px] px-4 py-2.5 flex items-center justify-between gap-3 surface-3d backdrop-blur-xl">
              <span className="px-2 py-0.5 rounded-[3px] bg-cyan-500/15 border border-cyan-500/30 font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-700 dark:text-cyan-300">
                TTT // LOCAL
              </span>
              {winner ? (
                <div className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  {winner === "DRAW" ? "DRAW!" : `${winner === "X" ? p1Name : p2Name} WON!`}
                </div>
              ) : (
                <div className="font-mono text-xs font-bold flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500" />
                  </span>
                  <span className={isXNext ? "text-fuchsia-600 dark:text-fuchsia-400" : "text-cyan-600 dark:text-cyan-400"}>
                    TURN: {isXNext ? p1Name : p2Name} ({isXNext ? "X" : "O"})
                  </span>
                </div>
              )}
            </div>

            {/* Tic Tac Toe Grid */}
            <div className="relative w-full max-w-[min(460px,calc(100vh-190px))] aspect-square bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d backdrop-blur-xl flex items-center justify-center">
              <div className="w-full h-full grid grid-cols-3 grid-rows-3 gap-3">
                {board.map((cell, idx) => {
                  const isWinning = winningLine?.includes(idx);
                  return (
                    <button
                      key={idx}
                      onClick={() => handleCellClick(idx)}
                      disabled={!!cell || !!winner}
                      className={`w-full h-full rounded-[5px] border transition-all relative flex items-center justify-center text-4xl font-extrabold focus:outline-none cursor-pointer active:scale-95
                        ${cell === null ? "bg-slate-100/80 dark:bg-[#040914] border-slate-300 dark:border-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-900/80" : ""}
                        ${cell === "X" ? "border-fuchsia-500/30 text-fuchsia-500 bg-fuchsia-500/10" : ""}
                        ${cell === "O" ? "border-cyan-500/30 text-cyan-500 bg-cyan-500/10" : ""}
                        ${isWinning ? "ring-4 ring-amber-500 border-amber-500 shadow-lg shadow-amber-500/25" : ""}
                      `}
                    >
                      {cell === "X" && (
                        <svg className="w-14 h-14 animate-draw" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      )}
                      {cell === "O" && (
                        <svg className="w-12 h-12 animate-draw" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <circle cx="12" cy="12" r="9" />
                        </svg>
                      )}
                      {!cell && !winner && (
                        <div className="opacity-0 hover:opacity-25 absolute inset-0 flex items-center justify-center transition-opacity">
                          {isXNext ? (
                            <svg className="w-10 h-10 text-fuchsia-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                              <line x1="18" y1="6" x2="6" y2="18" />
                              <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                          ) : (
                            <svg className="w-9 h-9 text-cyan-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                              <circle cx="12" cy="12" r="9" />
                            </svg>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Desktop Command Deck */}
          <div className="flex flex-col gap-4 lg:h-[min(524px,calc(100vh-110px))]">
            <div className="bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d backdrop-blur-xl shrink-0 space-y-4">
              {/* Scoreboard */}
              <div className="grid grid-cols-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/20 rounded-[4px] p-3 text-center surface-3d-inset gap-2">
                <div className="border-r border-slate-200 dark:border-slate-800 pr-1">
                  <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 font-bold truncate">{p1Name} (X)</p>
                  <p className="text-xl font-extrabold text-fuchsia-500 mt-0.5">{scores.X}</p>
                </div>
                <div className="border-r border-slate-200 dark:border-slate-800 px-1">
                  <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 font-bold">DRAWS</p>
                  <p className="text-xl font-extrabold text-slate-600 dark:text-slate-300 mt-0.5">{scores.DRAWS}</p>
                </div>
                <div className="pl-1">
                  <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 font-bold truncate">{p2Name} (O)</p>
                  <p className="text-xl font-extrabold text-cyan-500 mt-0.5">{scores.O}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={resetGame}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 font-mono text-xs font-bold rounded-[4px] text-slate-800 dark:text-cyan-100 hover:border-cyan-500/60 active:scale-95 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Board
                </button>
                <button
                  onClick={() => setIsSetup(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-fuchsia-500/25 font-mono text-xs font-bold rounded-[4px] text-slate-800 dark:text-fuchsia-200 hover:border-fuchsia-500/60 active:scale-95 transition-all cursor-pointer"
                >
                  Setup Players
                </button>
              </div>
            </div>

            {/* Match Feed */}
            <div className="bg-white/95 dark:bg-[#081122]/90 border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 surface-3d backdrop-blur-xl flex-1 flex flex-col min-h-[220px] lg:min-h-0 overflow-hidden">
              <h3 className="font-mono text-xs font-bold tracking-widest uppercase text-slate-600 dark:text-cyan-300 pb-2.5 mb-3 border-b border-slate-200 dark:border-cyan-500/20 flex items-center gap-2 shrink-0">
                <Sparkles className="w-4 h-4 text-cyan-500" /> Match Feed
              </h3>
              <div ref={logContainerRef} className="flex-1 overflow-y-auto space-y-2 text-xs font-mono pr-1 border border-slate-300 dark:border-cyan-500/20 rounded-[4px] p-3 bg-slate-100 dark:bg-[#040914] surface-3d-inset">
                {logs.length === 0 ? (
                  <p className="text-slate-500 italic text-center py-6">No turns played yet.</p>
                ) : (
                  logs.map((log, i) => (
                    <div key={i} className="pb-1.5 border-b border-slate-200 dark:border-slate-800/70 last:border-0 text-slate-700 dark:text-slate-300 break-words">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
