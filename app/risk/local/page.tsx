"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { RiskBoard } from "../_components/RiskBoard";
import {
  RISK_COLORS,
  COLOR_STYLES,
  RiskBoardState,
  RiskColor,
  createInitialRiskState,
  executeLocalRiskAction,
} from "../_lib/riskEngine";
import { Users, Play, Award, ArrowLeft, Shield, RotateCcw, Swords } from "lucide-react";

export default function RiskLocal() {
  const { setNavbarConfig } = useTheme();
  const [playerCount, setPlayerCount] = useState(3);
  const [playerNamesInput, setPlayerNamesInput] = useState<string[]>([
    "Commander 1",
    "Commander 2",
    "Commander 3",
    "Commander 4",
    "Commander 5",
    "Commander 6",
  ]);
  const [started, setStarted] = useState(false);

  const [boardState, setBoardState] = useState<RiskBoardState | null>(null);
  const [currentTurn, setCurrentTurn] = useState<RiskColor>("RED");
  const [activeColors, setActiveColors] = useState<RiskColor[]>([]);
  const [playerNamesMap, setPlayerNamesMap] = useState<Record<string, string>>({});
  const [logs, setLogs] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  const handleResetToSetup = useCallback(() => {
    setStarted(false);
    setBoardState(null);
    setLogs([]);
    setErrorMsg("");
  }, []);

  useEffect(() => {
    if (started) {
      setNavbarConfig({
        backLabel: "New Setup",
        onBackClick: handleResetToSetup,
        backHref: null,
      });
    } else {
      setNavbarConfig({
        backHref: "/risk",
        backLabel: "Back to Risk Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/risk",
        backLabel: "Back to Risk Lobby",
        onBackClick: null,
      });
    };
  }, [started, setNavbarConfig, handleResetToSetup]);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const handleStartLocal = (e: React.FormEvent) => {
    e.preventDefault();
    const colors = RISK_COLORS.slice(0, playerCount);
    const namesMap: Record<string, string> = {};
    colors.forEach((c, idx) => {
      namesMap[c] = playerNamesInput[idx]?.trim() || `Commander ${idx + 1}`;
    });
    const init = createInitialRiskState(colors);
    setActiveColors(colors);
    setPlayerNamesMap(namesMap);
    setBoardState(init);
    setCurrentTurn(colors[0]);
    setStarted(true);
    setLogs([
      `World campaign started with ${playerCount} commanders. ${namesMap[colors[0]]} begins with +${init.reinforcements} troops.`,
    ]);
    setErrorMsg("");
  };

  const handleAction = (actionType: string, payload: Record<string, unknown> = {}) => {
    if (!boardState || boardState.winner) return;
    const res = executeLocalRiskAction(boardState, currentTurn, actionType, payload);
    if ("error" in res) {
      setErrorMsg(res.error);
      setTimeout(() => setErrorMsg(""), 4000);
      return;
    }
    setErrorMsg("");
    setBoardState(res.state);
    setCurrentTurn(res.nextTurn);
    setLogs((prev) => [...prev.slice(-40), `${playerNamesMap[currentTurn] || currentTurn}: ${res.message}`]);
  };

  if (!started || !boardState) {
    return (
      <main className="flex-1 w-full bg-background text-foreground flex flex-col items-center justify-center p-4 transition-colors duration-300 relative overflow-hidden">
        <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
        <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
        <BackgroundBlur />

        <div className="w-full max-w-md z-10">
          <div className="bg-white/95 dark:bg-zinc-900/95 border border-zinc-300 dark:border-zinc-700/80 rounded-[6px] p-6 md:p-8 shadow-2xl space-y-5 surface-3d">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-[6px] bg-gradient-to-b from-emerald-500 to-teal-700 text-white border border-emerald-300/40 flex items-center justify-center mx-auto shadow-[0_4px_0_#115e59]">
                <Users className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
                Pass &amp; Play Risk
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Configure 2–6 local commanders for shared-screen world domination.
              </p>
            </div>

            <form onSubmit={handleStartLocal} className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block mb-1.5">
                  Number of Commanders
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {[2, 3, 4, 5, 6].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setPlayerCount(cnt)}
                      className={`py-2 rounded-[4px] font-bold text-xs border transition-all ${
                        playerCount === cnt
                          ? "bg-gradient-to-r from-emerald-600 to-teal-600 border-emerald-300/40 text-white shadow-md btn-3d"
                          : "bg-slate-900/90 border-slate-700 text-slate-300 hover:border-slate-500"
                      }`}
                    >
                      {cnt}P
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {RISK_COLORS.slice(0, playerCount).map((col, idx) => (
                  <div key={col} className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-full shrink-0 ${COLOR_STYLES[col].dot}`} />
                    <input
                      type="text"
                      value={playerNamesInput[idx]}
                      onChange={(e) => {
                        const next = [...playerNamesInput];
                        next[idx] = e.target.value;
                        setPlayerNamesInput(next);
                      }}
                      placeholder={`Commander ${idx + 1}`}
                      maxLength={15}
                      className="flex-1 bg-zinc-100 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-[4px] px-3 py-1.5 text-xs text-zinc-900 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                ))}
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-[4px] font-bold text-sm tracking-wide shadow-lg flex items-center justify-center gap-2 btn-3d"
              >
                <Play className="w-4 h-4 fill-white" /> Start Campaign
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  const territoryCounts: Record<string, number> = {};
  const troopCounts: Record<string, number> = {};
  for (const t of boardState.territories) {
    territoryCounts[t.owner] = (territoryCounts[t.owner] || 0) + 1;
    troopCounts[t.owner] = (troopCounts[t.owner] || 0) + t.troops;
  }

  return (
    <main className="flex-1 w-full bg-background text-foreground flex flex-col items-center p-3 md:p-5 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      <div className="w-full max-w-[1440px] z-10 flex flex-col gap-3">
        {errorMsg && (
          <div className="p-2.5 bg-rose-500/15 border border-rose-500/40 rounded-[4px] text-rose-500 dark:text-rose-300 text-xs font-bold text-center">
            {errorMsg}
          </div>
        )}

        {boardState.winner && (
          <div className="bg-amber-500/15 border border-amber-500/40 rounded-[6px] p-4 flex flex-wrap items-center justify-between gap-4 surface-3d">
            <div className="flex items-center gap-3">
              <Award className="w-7 h-7 text-amber-500 shrink-0" />
              <div>
                <h2 className="text-lg font-black text-zinc-900 dark:text-white">
                  {playerNamesMap[boardState.winner] || boardState.winner} Conquered the World!
                </h2>
                <p className="text-xs text-zinc-600 dark:text-zinc-300">
                  Total Domination achieved across all 42 territories.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetToSetup}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-[4px] text-xs font-bold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Play Again
              </button>
              <Link
                href="/risk"
                className="px-3.5 py-2 bg-zinc-200 dark:bg-zinc-800 rounded-[4px] text-xs font-bold flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Risk Lobby
              </Link>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-9 min-w-0">
            <RiskBoard
              boardState={boardState}
              currentTurn={currentTurn}
              activeColor={currentTurn}
              playerNames={playerNamesMap}
              canInteract={!boardState.winner}
              onAction={handleAction}
            />
          </div>

          <div className="xl:col-span-3 flex flex-col gap-3">
            <div className="bg-white/95 dark:bg-zinc-900/95 border border-zinc-300 dark:border-zinc-700/80 rounded-[6px] p-3.5 surface-3d space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Commanders
                </h3>
                <span className="text-[11px] font-bold text-emerald-500 flex items-center gap-1">
                  <Shield className="w-3 h-3" /> Pass &amp; Play
                </span>
              </div>

              <div className="space-y-2">
                {activeColors.map((c) => {
                  const isTurn = currentTurn === c;
                  const tCount = territoryCounts[c] || 0;
                  const armyCount = troopCounts[c] || 0;
                  const cardCount = boardState.players?.[c]?.cards?.length || 0;
                  const eliminated = tCount === 0;
                  return (
                    <div
                      key={c}
                      className={`p-2 rounded-[4px] border transition-all ${
                        eliminated
                          ? "opacity-45 bg-zinc-100/50 dark:bg-zinc-950/30 border-zinc-200 dark:border-zinc-800/40"
                          : isTurn
                            ? "bg-amber-500/10 border-amber-500/50"
                            : "bg-zinc-100/80 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${COLOR_STYLES[c].dot}`} />
                          <span className="text-xs font-bold truncate text-zinc-900 dark:text-white">
                            {playerNamesMap[c]}
                          </span>
                        </div>
                        <span className="text-[11px] font-black text-zinc-700 dark:text-zinc-200">
                          {tCount} Terr
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">
                        <span>{armyCount} Armies</span>
                        <span>{cardCount} Cards</span>
                        {eliminated && <span className="text-rose-500 font-bold">ELIMINATED</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white/95 dark:bg-zinc-900/95 border border-zinc-300 dark:border-zinc-700/80 rounded-[6px] p-3.5 surface-3d flex flex-col h-72">
              <div className="flex items-center gap-1.5 pb-2 border-b border-zinc-200 dark:border-zinc-800 mb-2">
                <Swords className="w-3.5 h-3.5 text-emerald-500" />
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Battle Log
                </h3>
              </div>
              <div ref={logContainerRef} className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-[11px]">
                {logs.map((line, i) => (
                  <p key={i} className="text-zinc-700 dark:text-zinc-300 leading-snug">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
