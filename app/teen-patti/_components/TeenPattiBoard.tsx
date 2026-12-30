"use client";

import React, { memo } from "react";
import {
  Coins,
  Crown,
  Eye,
  Flame,
  Lock,
  ShieldAlert,
  Sparkles,
  Swords,
} from "lucide-react";
import {
  NeonCardBack,
  NeonPlayingCard,
} from "../../mindicoat/_components/NeonPlayingCard";
import {
  MAX_CHAAL_LIMIT,
  TP_SEAT_META,
  TeenPattiBoardState,
  TeenPattiSeat,
  evaluateTeenPattiHand,
  getActiveSeats,
  getBetCost,
  getPrevActiveSeat,
} from "../_lib/teenPattiEngine";

interface PlayerRosterItem {
  username: string;
  color: TeenPattiSeat;
}

interface TeenPattiBoardProps {
  boardState: TeenPattiBoardState;
  players: PlayerRosterItem[];
  viewerSeat: TeenPattiSeat;
  canAct: boolean;
  onAction: (action: "see_cards" | "bet" | "raise" | "pack" | "sideshow" | "show") => void;
  requirePrivacyCurtain?: boolean;
  isHandRevealed?: boolean;
  onRevealHand?: () => void;
}

export const TeenPattiBoard = memo(function TeenPattiBoard({
  boardState,
  players,
  viewerSeat,
  canAct,
  onAction,
  requirePrivacyCurtain = false,
  isHandRevealed = true,
  onRevealHand,
}: TeenPattiBoardProps) {
  const activeSeats = getActiveSeats(boardState);
  const viewerCards = boardState.hands?.[viewerSeat] || [];
  const viewerSeen = Boolean(boardState.seen?.[viewerSeat]);
  const viewerPacked = (boardState.packed || []).includes(viewerSeat);
  const viewerHandEval = viewerCards.length === 3 ? evaluateTeenPattiHand(viewerCards) : null;

  const isFinished = boardState.phase === "finished";
  const revealedSet = new Set(boardState.revealed_seats || []);
  const packedSet = new Set(boardState.packed || []);

  const betCost = getBetCost(boardState, viewerSeat, false);
  const raiseCost = getBetCost(boardState, viewerSeat, true);
  const canRaise =
    canAct &&
    !viewerPacked &&
    boardState.current_stake * 2 <= MAX_CHAAL_LIMIT &&
    (boardState.chips?.[viewerSeat] ?? 0) > 0;

  const prevActive = getPrevActiveSeat(boardState, viewerSeat);
  const canSideShow =
    canAct &&
    !viewerPacked &&
    activeSeats.length >= 3 &&
    viewerSeen &&
    Boolean(prevActive && boardState.seen?.[prevActive]);

  const canShow = canAct && !viewerPacked && activeSeats.length === 2;

  const getPlayerName = (seat: TeenPattiSeat) =>
    players.find((p) => p.color === seat)?.username || TP_SEAT_META[seat]?.label || seat;

  const opponents = (boardState.seats || []).filter((s) => s !== viewerSeat);

  return (
    <div className="w-full space-y-3">
      {/* Pot & Stake Header HUD */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-card/95 border border-border rounded-[6px] p-3 surface-3d">
        <div className="flex items-center justify-between rounded-[5px] border border-amber-500/35 bg-amber-500/10 px-3 py-2">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-500" />
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Total Pot
              </div>
              <div className="text-sm font-black text-heading">₹{boardState.pot}</div>
            </div>
          </div>
          <span className="font-mono text-[10px] uppercase text-muted-foreground">
            Hand #{boardState.hand_number}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center rounded-[5px] border border-border bg-surface-subtle px-3 py-2 text-center">
          <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            Current Blind / Chaal
          </div>
          <div className="text-xs font-black text-heading mt-0.5">
            Blind: <span className="text-purple-500">₹{boardState.current_stake}</span> • Chaal:{" "}
            <span className="text-rose-500">₹{boardState.current_stake * 2}</span>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-[5px] border border-purple-500/35 bg-purple-500/10 px-3 py-2">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
              Active Players
            </div>
            <div className="text-sm font-black text-heading">
              {activeSeats.length} / {boardState.seats.length}
            </div>
          </div>
          <span className="font-mono text-[10px] text-muted-foreground">Max ₹{MAX_CHAAL_LIMIT}</span>
        </div>
      </div>

      {/* Midnight Neon Card Table */}
      <div className="relative rounded-[8px] border-2 border-purple-500/35 bg-gradient-to-br from-[#0e142d] via-[#131937] to-[#090d1f] p-3.5 sm:p-5 surface-3d overflow-hidden space-y-4">
        <div
          className="pointer-events-none absolute inset-3 rounded-[6px] border border-purple-400/20"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[70%] h-44 rounded-full bg-purple-600/15 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[70%] h-44 rounded-full bg-rose-600/15 blur-3xl"
          aria-hidden
        />

        {/* Opponent Seats Grid */}
        <div
          className={`relative z-10 grid gap-2.5 ${
            opponents.length <= 1
              ? "grid-cols-1 max-w-sm mx-auto"
              : opponents.length === 2
              ? "grid-cols-1 sm:grid-cols-2"
              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {opponents.map((seat) => {
            const isPacked = packedSet.has(seat);
            const isTurn = boardState.phase === "playing" && boardState.turn_seat === seat;
            const isSeen = Boolean(boardState.seen?.[seat]);
            const isWinner = isFinished && (boardState.winner || "").includes(seat);
            const showOpponentCards = isFinished && revealedSet.has(seat);
            const oppCards = boardState.hands?.[seat] || [];
            const meta = TP_SEAT_META[seat];

            return (
              <div
                key={seat}
                className={`rounded-[7px] border p-3 backdrop-blur-md transition-all duration-300 ${
                  isWinner
                    ? "border-amber-400 bg-amber-500/15 ring-2 ring-amber-400/60"
                    : isTurn
                    ? "border-purple-400 bg-purple-500/15 ring-2 ring-purple-400/50 shadow-[0_0_20px_-4px_rgba(192,38,211,0.55)]"
                    : isPacked
                    ? "border-white/10 bg-slate-950/45 opacity-55"
                    : "border-white/15 bg-slate-950/75"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta?.dotClass || "bg-purple-500"} ${
                        isTurn ? "animate-ping" : ""
                      }`}
                    />
                    <span className="text-xs font-bold text-white truncate">
                      {getPlayerName(seat)}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-[3px] ${
                      isWinner
                        ? "bg-amber-400 text-slate-950"
                        : isPacked
                        ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                        : isSeen
                        ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                        : "bg-purple-500/20 text-purple-200 border border-purple-500/40"
                    }`}
                  >
                    {isWinner ? "WINNER" : isPacked ? "PACKED" : isSeen ? "SEEN" : "BLIND"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  {showOpponentCards ? (
                    <div className="flex items-center gap-1 mindi-card-enter">
                      {oppCards.map((card) => (
                        <NeonPlayingCard
                          key={card}
                          card={card}
                          compact
                          isWinner={isWinner}
                          className="!w-[46px] !h-[66px]"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center -space-x-2 h-11">
                      {[0, 1, 2].map((idx) => (
                        <NeonCardBack key={idx} className="w-7 h-10" />
                      ))}
                    </div>
                  )}

                  <div className="text-right font-mono">
                    <div className="text-xs font-black text-amber-300">
                      ₹{boardState.chips?.[seat] ?? 0}
                    </div>
                    <div className="text-[10px] text-slate-300">
                      In Pot: ₹{boardState.contributions?.[seat] ?? 0}
                    </div>
                    {showOpponentCards && oppCards.length === 3 && (
                      <div className="text-[10px] font-bold text-purple-300 mt-0.5">
                        {evaluateTeenPattiHand(oppCards).name}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Center Showdown Banner */}
        {isFinished && boardState.winner && (
          <div className="relative z-10 rounded-[7px] border border-amber-400/50 bg-black/50 backdrop-blur-sm p-4 text-center space-y-1.5 mindi-card-enter">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-amber-400 text-slate-950 shadow-[0_0_24px_rgba(250,204,21,0.75)]">
              <Crown className="w-6 h-6" />
            </div>
            <div className="text-lg font-black text-white">
              {boardState.winner
                .split(",")
                .map((s) => getPlayerName(s.trim() as TeenPattiSeat))
                .join(" & ")}{" "}
              Won ₹{boardState.pot}!
            </div>
            <div className="font-mono text-xs font-bold text-amber-300">
              Winning Hand: {boardState.winning_hand_name}
            </div>
          </div>
        )}

        {/* Bottom Viewer Seat & Neon Cards */}
        <div
          className={`relative z-10 rounded-[7px] border p-3.5 transition-all ${
            !isFinished && boardState.turn_seat === viewerSeat
              ? "border-purple-400 bg-slate-950/85 ring-2 ring-purple-400/45"
              : "border-white/15 bg-slate-950/75"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  TP_SEAT_META[viewerSeat]?.dotClass || "bg-purple-500"
                }`}
              />
              <span className="text-sm font-extrabold text-white">
                {getPlayerName(viewerSeat)}
              </span>
              <span className="px-2 py-0.5 rounded-[4px] bg-amber-400/15 border border-amber-400/40 font-mono text-[11px] font-bold text-amber-300">
                ₹{boardState.chips?.[viewerSeat] ?? 0}
              </span>
              <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded-[3px] bg-white/10 text-purple-200">
                {viewerPacked ? "PACKED" : viewerSeen ? "SEEN" : "BLIND"}
              </span>
            </div>

            {viewerSeen && viewerHandEval && (!requirePrivacyCurtain || isHandRevealed) && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-purple-500/20 border border-purple-400/45 font-mono text-[11px] font-bold text-purple-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                {viewerHandEval.name}
              </span>
            )}
          </div>

          {requirePrivacyCurtain && !isHandRevealed && !isFinished ? (
            <div className="py-7 flex flex-col items-center justify-center gap-3 text-center">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-amber-300">
                <Lock className="w-4 h-4" />
                <span>Pass device to {getPlayerName(viewerSeat)}</span>
              </div>
              <button
                type="button"
                onClick={onRevealHand}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[5px] bg-gradient-to-b from-purple-600 to-indigo-700 text-white font-mono text-xs font-bold uppercase tracking-wider cursor-pointer btn-3d"
              >
                <Eye className="w-4 h-4" /> Take Turn ({getPlayerName(viewerSeat)})
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Viewer 3 Cards — Shown Face Up only when Seen or Showdown! */}
              <div className="flex items-center justify-center gap-2.5 sm:gap-3.5 py-1">
                {viewerSeen || (isFinished && revealedSet.has(viewerSeat)) ? (
                  viewerCards.map((card) => (
                    <NeonPlayingCard
                      key={card}
                      card={card}
                      isWinner={isFinished && (boardState.winner || "").includes(viewerSeat)}
                      className="mindi-card-enter"
                    />
                  ))
                ) : (
                  [0, 1, 2].map((idx) => (
                    <NeonCardBack
                      key={idx}
                      className="w-[68px] h-[98px] sm:w-[82px] sm:h-[118px] rounded-[8px]"
                    />
                  ))
                )}
              </div>

              {/* Action Controls */}
              {!isFinished && !viewerPacked && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {!viewerSeen && (
                    <button
                      type="button"
                      onClick={() => onAction("see_cards")}
                      className="px-3.5 py-2 rounded-[5px] bg-gradient-to-b from-cyan-500 to-blue-700 text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer btn-3d"
                    >
                      <Eye className="w-3.5 h-3.5" /> See Cards
                    </button>
                  )}

                  {canAct && (
                    <>
                      <button
                        type="button"
                        onClick={() => onAction("bet")}
                        className="px-4 py-2 rounded-[5px] bg-gradient-to-b from-purple-600 to-indigo-700 text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer btn-3d"
                      >
                        <Coins className="w-3.5 h-3.5" />{" "}
                        {viewerSeen ? `Chaal ₹${betCost}` : `Blind ₹${betCost}`}
                      </button>

                      {canRaise && (
                        <button
                          type="button"
                          onClick={() => onAction("raise")}
                          className="px-3.5 py-2 rounded-[5px] bg-gradient-to-b from-amber-500 to-orange-600 text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer btn-3d"
                        >
                          <Flame className="w-3.5 h-3.5" /> 2x Raise (₹{raiseCost})
                        </button>
                      )}

                      {canSideShow && (
                        <button
                          type="button"
                          onClick={() => onAction("sideshow")}
                          className="px-3.5 py-2 rounded-[5px] bg-gradient-to-b from-teal-500 to-emerald-700 text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer btn-3d"
                        >
                          <Swords className="w-3.5 h-3.5" /> Side Show (₹{betCost})
                        </button>
                      )}

                      {canShow && (
                        <button
                          type="button"
                          onClick={() => onAction("show")}
                          className="px-4 py-2 rounded-[5px] bg-gradient-to-b from-emerald-500 to-teal-700 text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer btn-3d"
                        >
                          <Crown className="w-3.5 h-3.5" /> Show (₹{betCost})
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onAction("pack")}
                        className="px-3.5 py-2 rounded-[5px] bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/45 text-rose-300 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" /> Pack
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
