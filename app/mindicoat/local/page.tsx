"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { MindiCoatBoard } from "../_components/MindiCoatBoard";
import {
  MINDI_SEATS,
  MINDI_SEAT_META,
  MindiBoardState,
  MindiSeat,
  initializeMindiState,
  playCardLocal,
} from "../_lib/mindiEngine";
import {
  ArrowLeft,
  Award,
  Lock,
  Monitor,
  Play,
  RefreshCw,
  Sparkles,
  Users,
} from "lucide-react";

export default function MindiCoatLocal() {
  const { setNavbarConfig } = useTheme();
  const [isStarted, setIsStarted] = useState(false);
  const [privacyCurtain, setPrivacyCurtain] = useState(true);
  const [isHandRevealed, setIsHandRevealed] = useState(false);
  const [isResolvingTrick, setIsResolvingTrick] = useState(false);
  const [names, setNames] = useState<Record<MindiSeat, string>>({
    SOUTH: "South (Royal 1)",
    WEST: "West (Crimson 1)",
    NORTH: "North (Royal 2)",
    EAST: "East (Crimson 2)",
  });
  const [boardState, setBoardState] = useState<MindiBoardState | null>(null);
  const logRef = useRef<HTMLDivElement | null>(null);
  const trickTimerRef = useRef<number | null>(null);

  const clearTrickTimer = () => {
    if (trickTimerRef.current !== null) {
      window.clearTimeout(trickTimerRef.current);
      trickTimerRef.current = null;
    }
  };

  useEffect(() => clearTrickTimer, []);

  const handleLeave = useCallback(() => {
    clearTrickTimer();
    setIsStarted(false);
    setBoardState(null);
    setIsHandRevealed(false);
    setIsResolvingTrick(false);
  }, []);

  useEffect(() => {
    if (isStarted) {
      setNavbarConfig({ backLabel: "Exit Table", onBackClick: handleLeave, backHref: null });
    } else {
      setNavbarConfig({ backHref: "/mindicoat", backLabel: "Back to MindiCoat Lobby", onBackClick: null });
    }
    return () => {
      setNavbarConfig({ backHref: "/mindicoat", backLabel: "Back to MindiCoat Lobby", onBackClick: null });
    };
  }, [isStarted, setNavbarConfig, handleLeave]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [boardState?.logs]);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    clearTrickTimer();
    setBoardState(initializeMindiState("local", "SOUTH"));
    setIsResolvingTrick(false);
    setIsHandRevealed(!privacyCurtain);
    setIsStarted(true);
  };

  const handlePlayCard = (card: string) => {
    if (!boardState || !boardState.turn_seat || isResolvingTrick) return;
    const { nextState, error, trickCompleted } = playCardLocal(boardState, boardState.turn_seat, card);
    if (error) return;
    setBoardState(nextState);

    if (privacyCurtain) {
      if (trickCompleted && nextState.phase === "playing") {
        setIsResolvingTrick(true);
        clearTrickTimer();
        trickTimerRef.current = window.setTimeout(() => {
          setIsResolvingTrick(false);
          setIsHandRevealed(false);
        }, 1150);
      } else if (nextState.phase === "playing") {
        setIsHandRevealed(false);
      }
    }
  };

  const handleNewHand = () => {
    clearTrickTimer();
    setBoardState(initializeMindiState("local", "SOUTH"));
    setIsResolvingTrick(false);
    setIsHandRevealed(!privacyCurtain);
  };

  const players = MINDI_SEATS.map((s) => ({
    color: s,
    username: names[s].trim() || MINDI_SEAT_META[s].label,
  }));

  const viewerSeat: MindiSeat = boardState?.turn_seat ?? "SOUTH";

  return (
    <main className="flex-1 w-full bg-background text-foreground flex items-center justify-center px-4 py-4 md:px-6 transition-colors duration-300 relative overflow-x-hidden">
      <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      {!isStarted || !boardState ? (
        <div className="w-full max-w-lg bg-card/95 backdrop-blur-xl border border-border rounded-[6px] p-6 sm:p-8 surface-3d relative z-10">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-[5px] bg-gradient-to-b from-amber-500 to-orange-600 text-white shadow-xl mb-3">
              <Users className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-black tracking-tight bg-gradient-to-r from-amber-600 dark:from-amber-300 via-orange-500 dark:via-orange-300 to-emerald-600 dark:to-emerald-300 bg-clip-text text-transparent">
              Pass &amp; Play
            </h1>
            <p className="text-muted-foreground font-mono text-[11px] uppercase tracking-wider mt-1">
              Local 4-Player Offline // MindiCoat Table
            </p>
          </div>

          <form onSubmit={handleStart} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MINDI_SEATS.map((s) => (
                <div key={s}>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    {MINDI_SEAT_META[s].label} ({MINDI_SEAT_META[s].teamName})
                  </label>
                  <input
                    type="text"
                    required
                    value={names[s]}
                    onChange={(e) => setNames((prev) => ({ ...prev, [s]: e.target.value }))}
                    className="w-full bg-surface-subtle border border-border rounded-[4px] px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                </div>
              ))}
            </div>

            <label className="flex items-center justify-between gap-3 rounded-[5px] border border-border bg-surface-subtle px-3.5 py-2.5 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-heading">Pass-Device Privacy Curtain</div>
                  <div className="text-[11px] text-muted-foreground">
                    Hide hand between turns so players don&apos;t peek
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={privacyCurtain}
                onChange={(e) => setPrivacyCurtain(e.target.checked)}
                className="w-4 h-4 accent-amber-500 cursor-pointer"
              />
            </label>

            <div className="flex gap-3 pt-1">
              <Link href="/mindicoat" className="flex-1">
                <button
                  type="button"
                  className="w-full bg-surface-subtle hover:bg-surface-hover text-foreground font-bold rounded-[4px] py-3 flex items-center justify-center gap-2 border border-border cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              </Link>
              <button
                type="submit"
                className="flex-[2] bg-gradient-to-r from-amber-500 to-orange-600 hover:opacity-95 text-white font-bold rounded-[4px] py-3 flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" /> Start MindiCoat
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="w-full max-w-[1160px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start relative z-10">
          <MindiCoatBoard
            boardState={boardState}
            players={players}
            viewerSeat={viewerSeat}
            canPlay={boardState.phase === "playing" && !isResolvingTrick}
            onPlayCard={handlePlayCard}
            requirePrivacyCurtain={privacyCurtain && !isResolvingTrick}
            isHandRevealed={!privacyCurtain || isHandRevealed}
            onRevealHand={() => setIsHandRevealed(true)}
          />

          <div className="space-y-4">
            <div className="bg-card/95 border border-border rounded-[6px] p-4 surface-3d space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-heading flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-amber-500" /> Local Table
                </span>
                <button
                  type="button"
                  onClick={handleNewHand}
                  className="px-2.5 py-1 rounded-[4px] bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 font-mono text-[10px] font-bold uppercase tracking-wider hover:bg-amber-500/25 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Deal New Hand
                </button>
              </div>

              {boardState.winner && (
                <div className="p-3 rounded-[5px] bg-emerald-500/15 border border-emerald-500/35 text-emerald-600 dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-2">
                  <Award className="w-4 h-4" />
                  <span>
                    {boardState.winner === "TEAM_A" ? "Team Royal Wins!" : "Team Crimson Wins!"}
                    {boardState.kot ? " (MindiKot!)" : ""}
                  </span>
                </div>
              )}
            </div>

            <div className="bg-card/95 border border-border rounded-[6px] p-4 surface-3d flex flex-col h-[360px]">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-heading mb-2.5 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" /> Trick Telemetry
              </h2>
              <div
                ref={logRef}
                className="flex-1 overflow-y-auto space-y-1.5 rounded-[4px] border border-border bg-surface-subtle p-3 font-mono text-[11px] text-muted-foreground"
              >
                {boardState.logs.map((line, i) => (
                  <div key={i} className="border-b border-border/50 pb-1 last:border-0">
                    {line}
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
