"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/use-theme";
import { BackgroundBlur } from "../../_components/utils";
import { TeenPattiBoard } from "../_components/TeenPattiBoard";
import {
  TEEN_PATTI_SEATS,
  TeenPattiBoardState,
  TeenPattiSeat,
  initializeTeenPattiState,
  performTeenPattiLocalAction,
} from "../_lib/teenPattiEngine";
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

export default function TeenPattiLocal() {
  const { setNavbarConfig } = useTheme();
  const [isStarted, setIsStarted] = useState(false);
  const [playerCount, setPlayerCount] = useState<number>(3);
  const [privacyCurtain, setPrivacyCurtain] = useState(true);
  const [isHandRevealed, setIsHandRevealed] = useState(false);
  const [names, setNames] = useState<Record<TeenPattiSeat, string>>({
    PLAYER_1: "Player 1",
    PLAYER_2: "Player 2",
    PLAYER_3: "Player 3",
    PLAYER_4: "Player 4",
    PLAYER_5: "Player 5",
    PLAYER_6: "Player 6",
  });
  const [boardState, setBoardState] = useState<TeenPattiBoardState | null>(null);
  const logRef = useRef<HTMLDivElement | null>(null);

  const handleLeave = useCallback(() => {
    setIsStarted(false);
    setBoardState(null);
    setIsHandRevealed(false);
  }, []);

  useEffect(() => {
    if (isStarted) {
      setNavbarConfig({ backLabel: "Exit Table", onBackClick: handleLeave, backHref: null });
    } else {
      setNavbarConfig({
        backHref: "/teen-patti",
        backLabel: "Back to Teen Patti Lobby",
        onBackClick: null,
      });
    }
    return () => {
      setNavbarConfig({
        backHref: "/teen-patti",
        backLabel: "Back to Teen Patti Lobby",
        onBackClick: null,
      });
    };
  }, [isStarted, setNavbarConfig, handleLeave]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [boardState?.logs]);

  const activeSeats = TEEN_PATTI_SEATS.slice(0, playerCount);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    setBoardState(initializeTeenPattiState(activeSeats, "local"));
    setIsHandRevealed(!privacyCurtain);
    setIsStarted(true);
  };

  const handleAction = (
    action: "see_cards" | "bet" | "raise" | "pack" | "sideshow" | "show"
  ) => {
    if (!boardState || !boardState.turn_seat) return;
    const prevTurn = boardState.turn_seat;
    const { nextState, error } = performTeenPattiLocalAction(boardState, prevTurn, action);
    if (error) return;
    setBoardState(nextState);

    if (privacyCurtain && nextState.phase === "playing" && nextState.turn_seat !== prevTurn) {
      setIsHandRevealed(false);
    }
  };

  const handleNextHand = () => {
    if (!boardState) return;
    const { nextState } = performTeenPattiLocalAction(boardState, activeSeats[0], "new_hand");
    setBoardState(nextState);
    setIsHandRevealed(!privacyCurtain);
  };

  const players = activeSeats.map((s, i) => ({
    color: s,
    username: names[s].trim() || `Player ${i + 1}`,
  }));

  const viewerSeat: TeenPattiSeat = boardState?.turn_seat ?? activeSeats[0];

  return (
    <main className="flex-1 w-full bg-background text-foreground flex items-center justify-center px-4 py-4 md:px-6 transition-colors duration-300 relative overflow-x-hidden">
      <div className="absolute inset-0 arcade-3d-grid opacity-30 pointer-events-none" />
      <div className="absolute inset-0 hud-scanlines pointer-events-none opacity-45" />
      <BackgroundBlur />

      {!isStarted || !boardState ? (
        <div className="w-full max-w-lg bg-card/95 backdrop-blur-xl border border-border rounded-[6px] p-6 sm:p-8 surface-3d relative z-10">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-[5px] bg-gradient-to-b from-rose-500 to-amber-600 text-white shadow-xl mb-3">
              <Users className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-black tracking-tight bg-gradient-to-r from-rose-500 via-amber-500 to-purple-500 bg-clip-text text-transparent">
              Pass &amp; Play
            </h1>
            <p className="text-muted-foreground font-mono text-[11px] uppercase tracking-wider mt-1">
              Local 2-6 Players // Teen Patti Table
            </p>
          </div>

          <form onSubmit={handleStart} className="space-y-5">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Number of Players ({playerCount})
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPlayerCount(n)}
                    className={`py-2.5 rounded-[4px] border font-mono text-xs font-bold cursor-pointer ${
                      playerCount === n
                        ? "bg-rose-600 text-white border-transparent shadow"
                        : "bg-surface-subtle border-border text-muted-foreground"
                    }`}
                  >
                    {n}P
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {activeSeats.map((s, idx) => (
                <div key={s}>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    Player {idx + 1}
                  </label>
                  <input
                    type="text"
                    required
                    value={names[s]}
                    onChange={(e) => setNames((prev) => ({ ...prev, [s]: e.target.value }))}
                    className="w-full bg-surface-subtle border border-border rounded-[4px] px-3 py-2 text-xs font-mono"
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
                    Hide Seen cards between player turns
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={privacyCurtain}
                onChange={(e) => setPrivacyCurtain(e.target.checked)}
                className="w-4 h-4 accent-rose-500 cursor-pointer"
              />
            </label>

            <div className="flex gap-3 pt-1">
              <Link href="/teen-patti" className="flex-1">
                <button
                  type="button"
                  className="w-full bg-surface-subtle hover:bg-surface-hover text-foreground font-bold rounded-[4px] py-3 flex items-center justify-center gap-2 border border-border cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              </Link>
              <button
                type="submit"
                className="flex-[2] bg-gradient-to-r from-rose-500 to-amber-600 hover:opacity-95 text-white font-bold rounded-[4px] py-3 flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" /> Deal Teen Patti
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="w-full max-w-[1160px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start relative z-10">
          <TeenPattiBoard
            boardState={boardState}
            players={players}
            viewerSeat={viewerSeat}
            canAct={boardState.phase === "playing"}
            onAction={handleAction}
            requirePrivacyCurtain={privacyCurtain}
            isHandRevealed={!privacyCurtain || isHandRevealed}
            onRevealHand={() => setIsHandRevealed(true)}
          />

          <div className="space-y-4">
            <div className="bg-card/95 border border-border rounded-[6px] p-4 surface-3d space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-heading flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-rose-500" /> Local Table
                </span>
                <button
                  type="button"
                  onClick={handleNextHand}
                  className="px-2.5 py-1 rounded-[4px] bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 font-mono text-[10px] font-bold uppercase tracking-wider hover:bg-rose-500/25 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Next Hand
                </button>
              </div>

              {boardState.winner && (
                <div className="p-3 rounded-[5px] bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-300 font-bold text-xs flex items-center justify-center gap-2">
                  <Award className="w-4 h-4" />
                  <span>
                    Winner: {boardState.winner} ({boardState.winning_hand_name})
                  </span>
                </div>
              )}
            </div>

            <div className="bg-card/95 border border-border rounded-[6px] p-4 surface-3d flex flex-col h-[360px]">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-heading mb-2.5 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-rose-500" /> Betting Feed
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
