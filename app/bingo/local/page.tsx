"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { User, RotateCcw, Award, Play, Monitor, ArrowLeft } from "lucide-react";

export default function BingoLocal() {
  const { setNavbarConfig } = useTheme();
  const [p1Name, setP1Name] = useState("Player 1");
  const [p2Name, setP2Name] = useState("Player 2");
  const [isSetup, setIsSetup] = useState(true);

  // Gameplay State
  const [board1, setBoard1] = useState<number[]>([]);
  const [board2, setBoard2] = useState<number[]>([]);
  const [crossed, setCrossed] = useState<number[]>([]);
  const [isP1Next, setIsP1Next] = useState(true);
  const [winner, setWinner] = useState<string | null>(null); // "BLUE", "RED", "DRAW", or null
  const [scores, setScores] = useState({ BLUE: 0, RED: 0, DRAWS: 0 });
  const [lines, setLines] = useState({ BLUE: 0, RED: 0 });
  const [logs, setLogs] = useState<string[]>([]);



  const winningCombos = [
    [0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [10, 11, 12, 13, 14], [15, 16, 17, 18, 19], [20, 21, 22, 23, 24], // Rows
    [0, 5, 10, 15, 20], [1, 6, 11, 16, 21], [2, 7, 12, 17, 22], [3, 8, 13, 18, 23], [4, 9, 14, 19, 24], // Cols
    [0, 6, 12, 18, 24], [4, 8, 12, 16, 20] // Diags
  ];

  const calculateLinesLocal = (board: number[], crossedList: number[]) => {
    if (board.length === 0) return 0;
    const crossedSet = new Set(crossedList);
    let count = 0;
    for (const combo of winningCombos) {
      if (combo.every(idx => crossedSet.has(board[idx]))) {
        count++;
      }
    }
    return count;
  };

  const shuffleBoard = () => {
    const arr = Array.from({ length: 25 }, (_, i) => i + 1);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(randomFloat() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  // Seeded/standard random utility
  const randomFloat = () => {
    return Math.random();
  };

  const handleStartGame = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSetup(false);
    resetGame();
    setScores({ BLUE: 0, RED: 0, DRAWS: 0 });
  };

  const resetGame = () => {
    const b1 = shuffleBoard();
    const b2 = shuffleBoard();
    setBoard1(b1);
    setBoard2(b2);
    setCrossed([]);
    setIsP1Next(true);
    setWinner(null);
    setLines({ BLUE: 0, RED: 0 });
    setLogs(["New game started."]);
  };

  const handleNumberSelect = (num: number) => {
    if (crossed.includes(num) || winner) return;

    const activePlayerName = isP1Next ? p1Name : p2Name;
    const activeColor = isP1Next ? "BLUE" : "RED";
    const nextCrossed = [...crossed, num];
    setCrossed(nextCrossed);

    const l1 = calculateLinesLocal(board1, nextCrossed);
    const l2 = calculateLinesLocal(board2, nextCrossed);
    setLines({ BLUE: l1, RED: l2 });

    const logMsg = `${activePlayerName} (${activeColor}) selected number ${num}`;
    const nextLogs = [logMsg, ...logs];
    setLogs(nextLogs);

    // Winner check: 5 lines to win
    if (l1 >= 5 || l2 >= 5) {
      if (l1 >= 5 && l2 >= 5) {
        if (l1 > l2) {
          setWinner("BLUE");
          setLogs(prev => [`🎉 Game Over! ${p1Name} (BLUE) wins with more lines!`, ...prev]);
          setScores(prev => ({ ...prev, BLUE: prev.BLUE + 1 }));
        } else if (l2 > l1) {
          setWinner("RED");
          setLogs(prev => [`🎉 Game Over! ${p2Name} (RED) wins with more lines!`, ...prev]);
          setScores(prev => ({ ...prev, RED: prev.RED + 1 }));
        } else {
          setWinner("DRAW");
          setLogs(prev => [`🤝 Game Over! It's a DRAW! Both reached equal lines.`, ...prev]);
          setScores(prev => ({ ...prev, DRAWS: prev.DRAWS + 1 }));
        }
      } else if (l1 >= 5) {
        setWinner("BLUE");
        setLogs(prev => [`🎉 Game Over! ${p1Name} (BLUE) wins!`, ...prev]);
        setScores(prev => ({ ...prev, BLUE: prev.BLUE + 1 }));
      } else {
        setWinner("RED");
        setLogs(prev => [`🎉 Game Over! ${p2Name} (RED) wins!`, ...prev]);
        setScores(prev => ({ ...prev, RED: prev.RED + 1 }));
      }
    } else {
      setIsP1Next(!isP1Next);
    }
  };

  useEffect(() => {
    if (!isSetup) {
      setNavbarConfig({
        backLabel: "Setup Players",
        onBackClick: () => setIsSetup(true),
        backHref: null,
      });
    } else {
      setNavbarConfig({
        backHref: "/bingo",
        backLabel: "Back to Bingo Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/bingo",
        backLabel: "Back to Bingo Lobby",
        onBackClick: null,
      });
    };
  }, [isSetup, setNavbarConfig]);

  const getBingoLetters = (linesCount: number) => {
    const letters = ["B", "I", "N", "G", "O"];
    return (
      <div className="flex gap-1.5 justify-center my-2.5">
        {letters.map((l, i) => {
          const isActive = linesCount > i;
          return (
            <span
              key={i}
              className={`w-8 h-8 rounded-[4px] flex items-center justify-center font-mono text-xs font-black transition-all border duration-300
                ${isActive 
                  ? "bg-amber-500 border-amber-300 text-slate-950 shadow-[0_3px_0_#b45309,0_8px_16px_-4px_rgba(245,158,11,0.45)] scale-105" 
                  : "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/20 text-slate-400 dark:text-slate-600 surface-3d-inset"
                }
              `}
            >
              {l}
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <main className="flex-1 w-full bg-background text-foreground flex items-center justify-center px-4 py-5 md:px-6 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      {isSetup ? (
        /* Lobby Configuration Form */
        <div className="w-full max-w-md bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-6 sm:p-7 surface-3d relative z-10">
          <div className="text-center space-y-2 mb-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-[5px] bg-gradient-to-b from-emerald-500 to-teal-700 text-white border border-emerald-300/40 shadow-[0_4px_0_#065f46,0_12px_24px_-4px_rgba(16,185,129,0.4)] mb-2">
              <Monitor className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-cyan-50">Local Pass &amp; Play</h2>
            <p className="text-slate-500 dark:text-zinc-400 text-xs font-mono uppercase tracking-wider">Pass &amp; Play // 2P Local Bingo</p>
          </div>
          <form onSubmit={handleStartGame} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Player 1 (Blue)</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-blue-500" />
                <input
                  type="text"
                  required
                  value={p1Name}
                  onChange={(e) => setP1Name(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-blue-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                />
              </div>
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 mb-2">Player 2 (Red)</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-red-500" />
                <input
                  type="text"
                  required
                  value={p2Name}
                  onChange={(e) => setP2Name(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] text-sm font-mono outline-none focus:ring-2 focus:ring-red-500/40 transition-all text-slate-900 dark:text-cyan-50 surface-3d-inset"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Link href="/bingo" className="flex-1">
                <button
                  type="button"
                  className="w-full bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 text-slate-800 dark:text-cyan-100 font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer transition-all border border-slate-300 dark:border-cyan-500/30 btn-3d"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              </Link>
              <button
                type="submit"
                className="flex-[2] bg-gradient-to-r from-blue-600 to-emerald-600 hover:brightness-110 text-white font-bold font-mono text-xs uppercase tracking-wider rounded-[4px] py-3.5 flex items-center justify-center gap-2 cursor-pointer border border-emerald-300/40 btn-3d transition-all"
              >
                <Play className="w-4 h-4 fill-current" /> Start Match
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* Main Gameplay Panel */
        <div className="w-full max-w-6xl mx-auto z-10 flex flex-col xl:flex-row gap-6 items-stretch justify-center">
          {/* Left: Player 1 Board */}
          <div className="flex-1 bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 sm:p-6 surface-3d flex flex-col justify-between items-center text-center">
            <div>
              <h3 className="text-xl font-black text-blue-600 dark:text-blue-400 truncate max-w-64">{p1Name}</h3>
              <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-widest font-bold mt-0.5">Wins: {scores.BLUE}</p>
              {getBingoLetters(lines.BLUE)}
            </div>

            {/* Grid 5x5 */}
            <div className="w-full max-w-sm aspect-square grid grid-cols-5 gap-2 my-5">
              {board1.map((num, idx) => {
                const isCrossed = crossed.includes(num);
                const isMyTurn = isP1Next && !winner;
                return (
                  <button
                    key={idx}
                    onClick={() => handleNumberSelect(num)}
                    disabled={isCrossed || !!winner || !isMyTurn}
                    className={`w-full aspect-square rounded-[4px] border flex items-center justify-center font-mono text-base font-extrabold transition-all duration-200 active:scale-95
                      ${isCrossed 
                        ? "bg-blue-500/15 border-blue-500/50 text-blue-600 dark:text-blue-400 line-through decoration-blue-500 decoration-2" 
                        : isMyTurn 
                          ? "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/25 hover:border-blue-500 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-cyan-300 cursor-pointer surface-3d-inset" 
                          : "bg-slate-100/60 dark:bg-[#040914]/50 border-slate-200 dark:border-cyan-500/15 opacity-70 cursor-not-allowed"
                      }
                    `}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            <div className="font-mono text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Completed Lines: <strong className="text-blue-600 dark:text-blue-400 text-sm">{lines.BLUE}</strong> / 5
            </div>
          </div>

          {/* Middle: Control center & feed */}
          <div className="w-full xl:w-72 flex flex-col gap-5 justify-between items-center">
            <div className="w-full bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d text-center space-y-3">
              {winner ? (
                <div className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-[4px] bg-amber-500/15 border border-amber-500/40 text-sm font-black text-amber-700 dark:text-amber-300">
                  <Award className="w-5 h-5 text-amber-500" />
                  <span>
                    {winner === "DRAW" ? "It's a Draw!" : `${winner === "BLUE" ? p1Name : p2Name} Wins!`}
                  </span>
                </div>
              ) : (
                <div className="font-mono text-xs font-bold flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[4px] surface-3d-inset">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span>
                    Turn: <strong className={isP1Next ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}>{isP1Next ? p1Name : p2Name}</strong>
                  </span>
                </div>
              )}

              <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest">Draws Counter: {scores.DRAWS}</p>
            </div>

            {/* Feed logs */}
            <div className="w-full h-48 bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-4 surface-3d flex flex-col justify-between">
              <h4 className="font-mono text-[10px] font-black uppercase text-slate-500 dark:text-cyan-400/80 tracking-widest border-b border-slate-200 dark:border-cyan-500/20 pb-2">Logs</h4>
              <div className="flex-1 overflow-y-auto mt-2 space-y-1.5 text-[11px] font-semibold pr-1">
                {logs.map((l, idx) => (
                  <div key={idx} className="p-2 rounded-[4px] bg-slate-100 dark:bg-[#040914] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-cyan-500/20">
                    {l}
                  </div>
                ))}
              </div>
            </div>

            {/* Controls buttons */}
            <div className="flex flex-col gap-2.5 w-full">
              <button onClick={resetGame} className="w-full py-3 bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 border border-slate-300 dark:border-cyan-500/30 font-mono text-xs font-bold uppercase tracking-wider rounded-[4px] text-slate-800 dark:text-cyan-100 hover:border-emerald-500/60 btn-3d transition-all cursor-pointer">
                <RotateCcw className="w-4 h-4 inline mr-1.5" /> Reset Board
              </button>
              <button onClick={() => setIsSetup(true)} className="w-full py-3 bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 border border-slate-300 dark:border-cyan-500/30 font-mono text-xs font-bold uppercase tracking-wider rounded-[4px] text-slate-800 dark:text-cyan-100 hover:border-blue-500/60 btn-3d transition-all cursor-pointer">
                Setup Players
              </button>
            </div>
          </div>

          {/* Right: Player 2 Board */}
          <div className="flex-1 bg-white/95 dark:bg-[#081122]/95 backdrop-blur-xl border border-slate-300 dark:border-cyan-500/30 rounded-[6px] p-5 sm:p-6 surface-3d flex flex-col justify-between items-center text-center">
            <div>
              <h3 className="text-xl font-black text-red-600 dark:text-red-400 truncate max-w-64">{p2Name}</h3>
              <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-widest font-bold mt-0.5">Wins: {scores.RED}</p>
              {getBingoLetters(lines.RED)}
            </div>

            {/* Grid 5x5 */}
            <div className="w-full max-w-sm aspect-square grid grid-cols-5 gap-2 my-5">
              {board2.map((num, idx) => {
                const isCrossed = crossed.includes(num);
                const isMyTurn = !isP1Next && !winner;
                return (
                  <button
                    key={idx}
                    onClick={() => handleNumberSelect(num)}
                    disabled={isCrossed || !!winner || !isMyTurn}
                    className={`w-full aspect-square rounded-[4px] border flex items-center justify-center font-mono text-base font-extrabold transition-all duration-200 active:scale-95
                      ${isCrossed 
                        ? "bg-red-500/15 border-red-500/50 text-red-600 dark:text-red-400 line-through decoration-red-500 decoration-2" 
                        : isMyTurn 
                          ? "bg-slate-100 dark:bg-[#040914] border-slate-300 dark:border-cyan-500/25 hover:border-red-500 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 cursor-pointer surface-3d-inset" 
                          : "bg-slate-100/60 dark:bg-[#040914]/50 border-slate-200 dark:border-cyan-500/15 opacity-70 cursor-not-allowed"
                      }
                    `}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            <div className="font-mono text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Completed Lines: <strong className="text-red-600 dark:text-red-400 text-sm">{lines.RED}</strong> / 5
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
