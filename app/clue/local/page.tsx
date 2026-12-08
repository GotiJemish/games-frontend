"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { ClueBoard } from "../_components/ClueBoard";
import {
  CLUE_COLORS,
  ClueBoardState,
  ClueColor,
  SUSPECT_META,
  createInitialClueState,
  executeLocalClueAction,
} from "../_lib/clueEngine";
import { Users, Play, Award, ArrowLeft, Shield, RotateCcw, Search } from "lucide-react";

export default function ClueLocal() {
  const { setNavbarConfig } = useTheme();
  const [playerCount, setPlayerCount] = useState(3);
  const [playerNamesInput, setPlayerNamesInput] = useState<string[]>([
    "Detective 1",
    "Detective 2",
    "Detective 3",
    "Detective 4",
    "Detective 5",
    "Detective 6",
  ]);
  const [started, setStarted] = useState(false);

  const [boardState, setBoardState] = useState<ClueBoardState | null>(null);
  const [currentTurn, setCurrentTurn] = useState<ClueColor>("SCARLET");
  const [activeColors, setActiveColors] = useState<ClueColor[]>([]);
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
        backHref: "/clue",
        backLabel: "Back to Clue Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/clue",
        backLabel: "Back to Clue Lobby",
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
    const colors = CLUE_COLORS.slice(0, playerCount);
    const namesMap: Record<string, string> = {};
    colors.forEach((c, idx) => {
      namesMap[c] = playerNamesInput[idx]?.trim() || SUSPECT_META[c].name;
    });
    const init = createInitialClueState(colors);
    setActiveColors(colors);
    setPlayerNamesMap(namesMap);
    setBoardState(init);
    setCurrentTurn(colors[0]);
    setStarted(true);
    setLogs([`Case file sealed! ${namesMap[colors[0]]} (${SUSPECT_META[colors[0]].name}) leads off.`]);
    setErrorMsg("");
  };

  const handleAction = (actionType: string, payload: Record<string, unknown> = {}) => {
    if (!boardState || boardState.phase === "finished") return;
    const res = executeLocalClueAction(boardState, currentTurn, actionType, payload);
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
              <h1 className="text-2xl font-extrabold text-heading tracking-tight">Pass &amp; Play Clue</h1>
              <p className="text-xs text-muted-foreground">
                Configure 2–6 detectives with built-in privacy handoffs between turns.
              </p>
            </div>

            <form onSubmit={handleStartLocal} className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                  Number of Detectives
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
                          : "bg-card/90 border-border text-muted-foreground hover:border-slate-500"
                      }`}
                    >
                      {cnt}P
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {CLUE_COLORS.slice(0, playerCount).map((col, idx) => (
                  <div key={col} className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-full shrink-0 border border-white/40 ${SUSPECT_META[col].dot}`} />
                    <span className="text-[11px] font-bold text-muted-foreground w-24 truncate">
                      {SUSPECT_META[col].name}
                    </span>
                    <input
                      type="text"
                      value={playerNamesInput[idx]}
                      onChange={(e) => {
                        const next = [...playerNamesInput];
                        next[idx] = e.target.value;
                        setPlayerNamesInput(next);
                      }}
                      placeholder={`Detective ${idx + 1}`}
                      maxLength={15}
                      className="flex-1 bg-card/90 border border-border rounded-[4px] px-3 py-1.5 text-xs text-heading outline-none focus:border-emerald-500"
                    />
                  </div>
                ))}
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-[4px] font-bold text-sm tracking-wide shadow-lg flex items-center justify-center gap-2 btn-3d"
              >
                <Play className="w-4 h-4 fill-white" /> Begin Investigation
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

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

        {boardState.phase === "finished" && (
          <div className="bg-amber-500/15 border border-amber-500/40 rounded-[6px] p-4 flex flex-wrap items-center justify-between gap-4 surface-3d">
            <div className="flex items-center gap-3">
              <Award className="w-7 h-7 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <h2 className="text-lg font-black text-heading">
                  {boardState.winner
                    ? `${playerNamesMap[boardState.winner] || SUSPECT_META[boardState.winner].name} Cracked the Case!`
                    : "Case Unsolved"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  The confidential Tudor Mansion file has been opened.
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
              <Link href="/clue" className="px-3.5 py-2 bg-slate-800 rounded-[4px] text-xs font-bold text-white flex items-center gap-1.5">
                <ArrowLeft className="w-3.5 h-3.5" /> Clue Lobby
              </Link>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-9 min-w-0">
            <ClueBoard
              boardState={boardState}
              currentTurn={currentTurn}
              activeColor={currentTurn}
              playerNames={playerNamesMap}
              canInteract={boardState.phase !== "finished"}
              isLocalMode={true}
              onAction={handleAction}
            />
          </div>

          <div className="xl:col-span-3 flex flex-col gap-3">
            <div className="bg-card border border-cyan-500/25 rounded-[6px] p-3.5 surface-3d space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">Detectives</h3>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Shield className="w-3 h-3" /> Pass &amp; Play
                </span>
              </div>
              <div className="space-y-1.5">
                {activeColors.map((c) => {
                  const isTurn = currentTurn === c;
                  const eliminated = boardState.eliminated.includes(c);
                  return (
                    <div
                      key={c}
                      className={`p-2 rounded-[4px] border transition-all ${
                        eliminated
                          ? "opacity-50 bg-surface-subtle border-border"
                          : isTurn
                            ? "bg-amber-500/15 border-amber-500/60"
                            : "bg-surface-subtle border-border"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${SUSPECT_META[c].dot}`} />
                          <span className="text-xs font-bold truncate text-white">{playerNamesMap[c]}</span>
                        </div>
                        <span className="text-[10px] font-bold text-muted-foreground">{SUSPECT_META[c].short}</span>
                      </div>
                      {eliminated && <p className="text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-0.5">False Accusation (Observer)</p>}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-card border border-cyan-500/25 rounded-[6px] p-3.5 surface-3d flex flex-col h-72">
              <div className="flex items-center gap-1.5 pb-2 border-b border-border mb-2">
                <Search className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">Investigation Log</h3>
              </div>
              <div ref={logContainerRef} className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-[11px]">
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
