"use client";

import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { Crown, Eye, Lock, Sparkles } from "lucide-react";
import {
  LastTrickInfo,
  MINDI_SEATS,
  MINDI_SEAT_META,
  MindiBoardState,
  MindiSeat,
  SUIT_META,
  formatCardLabel,
  getLegalCards,
} from "../_lib/mindiEngine";
import { NeonCardBack, NeonPlayingCard } from "./NeonPlayingCard";

interface PlayerRosterItem {
  username: string;
  color: MindiSeat;
}

interface MindiCoatBoardProps {
  boardState: MindiBoardState;
  players: PlayerRosterItem[];
  /** Seat rendered at the bottom of the screen. */
  viewerSeat: MindiSeat;
  /** Whether the viewer can currently click legal cards in `viewerSeat`'s hand. */
  canPlay: boolean;
  onPlayCard: (card: string) => void;
  /** Optional privacy curtain for local Pass & Play so players don't see each other's hands. */
  requirePrivacyCurtain?: boolean;
  isHandRevealed?: boolean;
  onRevealHand?: () => void;
}

export const MindiCoatBoard = memo(function MindiCoatBoard({
  boardState,
  players,
  viewerSeat,
  canPlay,
  onPlayCard,
  requirePrivacyCurtain = false,
  isHandRevealed = true,
  onRevealHand,
}: MindiCoatBoardProps) {
  const viewerIdx = MINDI_SEATS.indexOf(viewerSeat);
  const seatBottom = MINDI_SEATS[viewerIdx];
  const seatLeft = MINDI_SEATS[(viewerIdx + 1) % 4];
  const seatTop = MINDI_SEATS[(viewerIdx + 2) % 4];
  const seatRight = MINDI_SEATS[(viewerIdx + 3) % 4];

  // Smoothly hold completed 4-card trick on the felt briefly so players see the 4th card & winner
  const [heldTrick, setHeldTrick] = useState<LastTrickInfo | null>(null);
  const lastSeenTrickNumRef = useRef<number>(boardState.last_trick?.trick_number ?? 0);

  // Instant optimistic lock to prevent double-clicks while server processes WebSocket play_card
  const [optimisticCard, setOptimisticCard] = useState<string | null>(null);

  const bottomHand = useMemo(
    () => boardState.hands?.[seatBottom] || [],
    [boardState.hands, seatBottom]
  );

  useEffect(() => {
    if (optimisticCard && (!canPlay || !bottomHand.includes(optimisticCard))) {
      setOptimisticCard(null);
    }
  }, [bottomHand, canPlay, optimisticCard]);

  useEffect(() => {
    const latest = boardState.last_trick;
    if (!latest) return;

    if (latest.trick_number !== lastSeenTrickNumRef.current) {
      lastSeenTrickNumRef.current = latest.trick_number;
      if (boardState.current_trick.length === 0) {
        setHeldTrick(latest);
        const timer = window.setTimeout(() => {
          setHeldTrick((curr) => (curr?.trick_number === latest.trick_number ? null : curr));
        }, 1150);
        return () => window.clearTimeout(timer);
      }
    }
  }, [boardState.last_trick, boardState.current_trick.length]);

  // Clear held trick immediately if next trick starts
  const activeTrick = boardState.current_trick;
  const showingHeldTrick = activeTrick.length === 0 && heldTrick !== null;
  const displayedCards = showingHeldTrick ? heldTrick.cards : activeTrick;
  const winningSeatInDisplay = showingHeldTrick ? heldTrick.winner : null;

  const getPlayerName = (seat: MindiSeat) =>
    players.find((p) => p.color === seat)?.username || MINDI_SEAT_META[seat].label;

  const getTrickCard = (seat: MindiSeat) =>
    displayedCards.find((t) => t.seat === seat)?.card ?? null;

  const legalCards = useMemo(
    () => (canPlay && !optimisticCard ? getLegalCards(boardState, seatBottom) : []),
    [boardState, canPlay, optimisticCard, seatBottom]
  );

  const trumpMeta = boardState.trump_suit ? SUIT_META[boardState.trump_suit] : null;
  const leadMeta = boardState.lead_suit ? SUIT_META[boardState.lead_suit] : null;

  const handleCardSelect = (card: string) => {
    if (!canPlay || optimisticCard || !legalCards.includes(card)) return;
    setOptimisticCard(card);
    onPlayCard(card);
  };

  const renderOpponentSeat = (seat: MindiSeat, tag: string) => {
    const count = boardState.hands?.[seat]?.length ?? 0;
    const isTurn =
      boardState.phase === "playing" &&
      boardState.turn_seat === seat &&
      !showingHeldTrick;
    const meta = MINDI_SEAT_META[seat];
    const fanCount = Math.min(5, count);

    return (
      <div
        className={`rounded-[7px] border px-3 py-2 backdrop-blur-md transition-all duration-300 ${
          isTurn
            ? "border-purple-400 bg-purple-500/15 ring-2 ring-purple-400/50 shadow-[0_0_20px_-4px_rgba(192,38,211,0.55)]"
            : "border-white/15 bg-slate-950/70"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotClass} ${
                isTurn ? "animate-ping" : ""
              }`}
            />
            <span className="text-xs font-bold text-white truncate">{getPlayerName(seat)}</span>
          </div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-[3px] bg-white/10 text-purple-200 shrink-0">
            {tag}
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex items-center -space-x-3 h-7">
            {Array.from({ length: fanCount }).map((_, idx) => (
              <NeonCardBack key={idx} className="w-5 h-7" />
            ))}
          </div>
          <div className="text-right">
            <div className="font-mono text-[10px] text-slate-300">{meta.teamName}</div>
            <div className="font-mono text-[10px] font-bold text-purple-300">{count} cards</div>
          </div>
        </div>
      </div>
    );
  };

  const renderTenBadge = (c: string) => {
    const meta = SUIT_META[c.slice(-1) as keyof typeof SUIT_META];
    const isRed = meta?.isRed;
    return (
      <span
        key={c}
        className={`px-1.5 py-0.5 rounded-[4px] bg-[#0b1024] border font-mono text-[11px] font-black shadow ${
          isRed
            ? "border-rose-500 text-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.4)]"
            : "border-purple-500 text-purple-300 shadow-[0_0_8px_rgba(168,85,247,0.4)]"
        }`}
      >
        {formatCardLabel(c)}
      </span>
    );
  };

  return (
    <div className="w-full space-y-3">
      {/* Top Team Scoreboard & Hukum Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-card/95 border border-border rounded-[6px] p-3 surface-3d">
        {/* Team A (South + North) */}
        <div className="flex items-center justify-between rounded-[5px] border border-purple-500/35 bg-purple-500/10 px-3 py-2">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
              Team Royal (S + N)
            </div>
            <div className="text-xs font-extrabold text-heading">
              Tricks: {boardState.tricks_won.TEAM_A} / 13
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1">
            {boardState.mindis.TEAM_A.length === 0 ? (
              <span className="font-mono text-[11px] text-muted-foreground">0 Mindis</span>
            ) : (
              boardState.mindis.TEAM_A.map(renderTenBadge)
            )}
          </div>
        </div>

        {/* Center Hukum / Trick Pill */}
        <div className="flex flex-col items-center justify-center rounded-[5px] border border-border bg-surface-subtle px-3 py-2 text-center">
          <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            Trick {boardState.trick_number} / 13{" "}
            {leadMeta ? (
              <span className={leadMeta.isRed ? "text-rose-500 font-bold" : "text-purple-500 font-bold"}>
                • Lead {leadMeta.symbol}
              </span>
            ) : (
              ""
            )}
          </div>
          {trumpMeta ? (
            <div className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-black text-heading">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Hukum:</span>
              <span className={trumpMeta.isRed ? "text-rose-500 text-sm" : "text-purple-500 text-sm"}>
                {trumpMeta.symbol} {trumpMeta.name}
              </span>
            </div>
          ) : (
            <div className="mt-0.5 font-mono text-[11px] font-bold text-purple-600 dark:text-purple-300">
              Cut-Hukum Open (First void sets trump)
            </div>
          )}
        </div>

        {/* Team B (West + East) */}
        <div className="flex items-center justify-between rounded-[5px] border border-rose-500/35 bg-rose-500/10 px-3 py-2">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
              Team Crimson (W + E)
            </div>
            <div className="text-xs font-extrabold text-heading">
              Tricks: {boardState.tricks_won.TEAM_B} / 13
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1">
            {boardState.mindis.TEAM_B.length === 0 ? (
              <span className="font-mono text-[11px] text-muted-foreground">0 Mindis</span>
            ) : (
              boardState.mindis.TEAM_B.map(renderTenBadge)
            )}
          </div>
        </div>
      </div>

      {/* Neon Brick & Midnight Velvet Card Arena */}
      <div className="relative rounded-[8px] border-2 border-purple-500/35 bg-gradient-to-br from-[#0e142d] via-[#131937] to-[#090d1f] p-3 sm:p-5 surface-3d overflow-hidden">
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

        <div className="relative z-10 space-y-4">
          {/* Top Partner Seat */}
          <div className="max-w-xs mx-auto">{renderOpponentSeat(seatTop, "Partner")}</div>

          {/* Middle Row: Left Opponent + Center Trick Felt + Right Opponent */}
          <div className="grid grid-cols-1 md:grid-cols-[195px_minmax(0,1fr)_195px] items-center gap-3">
            <div>{renderOpponentSeat(seatLeft, "Opponent")}</div>

            {/* Center Trick Zone */}
            <div className="min-h-[245px] sm:min-h-[268px] rounded-[8px] border border-white/15 bg-black/35 backdrop-blur-sm p-3 flex flex-col items-center justify-center relative">
              {boardState.phase === "finished" && !showingHeldTrick && boardState.winner ? (
                <div className="text-center space-y-2 py-4 mindi-card-enter">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-400 text-slate-950 shadow-[0_0_24px_rgba(250,204,21,0.7)]">
                    <Crown className="w-6 h-6" />
                  </div>
                  <div className="text-lg font-black text-white">
                    {boardState.winner === "TEAM_A" ? "Team Royal Wins!" : "Team Crimson Wins!"}
                  </div>
                  <div className="font-mono text-xs text-amber-300 font-bold">
                    {boardState.kot
                      ? "MINDIKOT! Captured all 4 Tens!"
                      : `${boardState.mindis.TEAM_A.length} - ${boardState.mindis.TEAM_B.length} Mindis • ${boardState.tricks_won.TEAM_A} - ${boardState.tricks_won.TEAM_B} Tricks`}
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 grid-rows-3 place-items-center gap-1.5 w-full max-w-[270px]">
                    <div className="col-start-2 row-start-1">
                      {getTrickCard(seatTop) ? (
                        <NeonPlayingCard
                          key={`trick-${seatTop}-${getTrickCard(seatTop)}`}
                          card={getTrickCard(seatTop)!}
                          compact
                          isWinner={winningSeatInDisplay === seatTop}
                          className="mindi-card-enter"
                        />
                      ) : (
                        <div className="w-[62px] h-[88px] sm:w-[72px] sm:h-[102px] rounded-[7px] border border-dashed border-white/15 flex items-center justify-center text-[10px] font-mono text-white/35">
                          N
                        </div>
                      )}
                    </div>
                    <div className="col-start-1 row-start-2">
                      {getTrickCard(seatLeft) ? (
                        <NeonPlayingCard
                          key={`trick-${seatLeft}-${getTrickCard(seatLeft)}`}
                          card={getTrickCard(seatLeft)!}
                          compact
                          isWinner={winningSeatInDisplay === seatLeft}
                          className="mindi-card-enter"
                        />
                      ) : (
                        <div className="w-[62px] h-[88px] sm:w-[72px] sm:h-[102px] rounded-[7px] border border-dashed border-white/15 flex items-center justify-center text-[10px] font-mono text-white/35">
                          W
                        </div>
                      )}
                    </div>
                    <div className="col-start-2 row-start-2 flex flex-col items-center justify-center text-center px-1">
                      {showingHeldTrick && heldTrick ? (
                        <div className="px-2 py-1 rounded-[4px] bg-amber-400/20 border border-amber-400/50 text-amber-300 font-mono text-[9px] font-bold uppercase tracking-wider leading-tight">
                          {getPlayerName(heldTrick.winner)} Won!
                        </div>
                      ) : (
                        <span className="font-mono text-[9px] uppercase tracking-widest text-purple-200/70">
                          {leadMeta ? (
                            <span className={leadMeta.isRed ? "text-rose-400 font-bold" : "text-purple-300 font-bold"}>
                              Lead {leadMeta.symbol}
                            </span>
                          ) : (
                            "Lead"
                          )}
                        </span>
                      )}
                    </div>
                    <div className="col-start-3 row-start-2">
                      {getTrickCard(seatRight) ? (
                        <NeonPlayingCard
                          key={`trick-${seatRight}-${getTrickCard(seatRight)}`}
                          card={getTrickCard(seatRight)!}
                          compact
                          isWinner={winningSeatInDisplay === seatRight}
                          className="mindi-card-enter"
                        />
                      ) : (
                        <div className="w-[62px] h-[88px] sm:w-[72px] sm:h-[102px] rounded-[7px] border border-dashed border-white/15 flex items-center justify-center text-[10px] font-mono text-white/35">
                          E
                        </div>
                      )}
                    </div>
                    <div className="col-start-2 row-start-3">
                      {getTrickCard(seatBottom) ? (
                        <NeonPlayingCard
                          key={`trick-${seatBottom}-${getTrickCard(seatBottom)}`}
                          card={getTrickCard(seatBottom)!}
                          compact
                          isWinner={winningSeatInDisplay === seatBottom}
                          className="mindi-card-enter"
                        />
                      ) : (
                        <div className="w-[62px] h-[88px] sm:w-[72px] sm:h-[102px] rounded-[7px] border border-dashed border-white/15 flex items-center justify-center text-[10px] font-mono text-white/35">
                          YOU
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {boardState.last_trick && !showingHeldTrick && boardState.phase === "playing" && activeTrick.length === 0 && (
                <div className="mt-2 font-mono text-[10px] text-purple-200/90 bg-black/50 px-2.5 py-1 rounded-[4px] border border-purple-400/25">
                  Last Trick #{boardState.last_trick.trick_number}:{" "}
                  <strong>{getPlayerName(boardState.last_trick.winner)}</strong>
                  {boardState.last_trick.mindis.length > 0
                    ? ` (+${boardState.last_trick.mindis.join(", ")})`
                    : ""}
                </div>
              )}
            </div>

            <div>{renderOpponentSeat(seatRight, "Opponent")}</div>
          </div>

          {/* Bottom Viewer Hand */}
          <div className="rounded-[7px] border border-white/15 bg-slate-950/75 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${MINDI_SEAT_META[seatBottom].dotClass}`} />
                <span className="text-xs font-extrabold text-white">
                  {getPlayerName(seatBottom)} ({MINDI_SEAT_META[seatBottom].label})
                </span>
                <span className="font-mono text-[10px] text-purple-200/80">
                  • {MINDI_SEAT_META[seatBottom].teamName}
                </span>
              </div>
              {canPlay && !showingHeldTrick && (
                <span className="px-2 py-0.5 rounded-[4px] bg-purple-500/20 border border-purple-400/45 font-mono text-[10px] font-bold uppercase tracking-wider text-purple-200 animate-pulse">
                  {optimisticCard
                    ? `Playing ${formatCardLabel(optimisticCard)}...`
                    : legalCards.length === 1
                    ? `Tap ${formatCardLabel(legalCards[0])} to play`
                    : "Your Turn — Tap a glowing card"}
                </span>
              )}
            </div>

            {requirePrivacyCurtain && !isHandRevealed ? (
              <div className="py-7 flex flex-col items-center justify-center gap-3 text-center">
                <div className="inline-flex items-center gap-2 text-xs font-mono text-amber-300">
                  <Lock className="w-4 h-4" />
                  <span>Pass device to {getPlayerName(seatBottom)}</span>
                </div>
                <button
                  type="button"
                  onClick={onRevealHand}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-[5px] bg-gradient-to-b from-purple-600 to-indigo-700 text-white font-mono text-xs font-bold uppercase tracking-wider cursor-pointer btn-3d"
                >
                  <Eye className="w-4 h-4" /> Reveal {getPlayerName(seatBottom)}&apos;s Cards ({bottomHand.length})
                </button>
              </div>
            ) : bottomHand.length === 0 ? (
              <div className="py-4 text-center font-mono text-xs text-white/60">
                No cards remaining in hand.
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-3 pb-1">
                {bottomHand.map((card) => {
                  const isLegal = canPlay && !showingHeldTrick && !optimisticCard && legalCards.includes(card);
                  const isPending = optimisticCard === card;
                  return (
                    <NeonPlayingCard
                      key={card}
                      card={card}
                      interactive={isLegal}
                      dimmed={(canPlay && !isLegal) || isPending}
                      onClick={() => handleCardSelect(card)}
                      className={isPending ? "scale-90 opacity-35 -translate-y-4" : ""}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
