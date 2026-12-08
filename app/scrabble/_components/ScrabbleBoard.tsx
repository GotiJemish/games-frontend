"use client";

import React, { useMemo, useState } from "react";
import { Shuffle, RotateCcw, Send, ArrowLeftRight, SkipForward, Trophy, Star } from "lucide-react";
import {
  LETTER_POINTS,
  PREMIUM_GRID,
  PremiumCode,
  ScrabbleBoardState,
  ScrabbleColor,
  TilePlacementInput,
  evaluateScrabbleMove,
} from "../_lib/scrabbleEngine";

interface ScrabbleBoardProps {
  boardState: ScrabbleBoardState;
  currentTurn: ScrabbleColor | null;
  myColor?: ScrabbleColor | null;
  isMyTurn: boolean;
  playerNames?: Partial<Record<ScrabbleColor, string>>;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

export const SCRABBLE_COLOR_META: Record<
  ScrabbleColor,
  { pill: string; text: string; border: string }
> = {
  RED: { pill: "bg-rose-600", text: "text-rose-300", border: "border-rose-500/50" },
  BLUE: { pill: "bg-sky-600", text: "text-sky-300", border: "border-sky-500/50" },
  GREEN: { pill: "bg-emerald-600", text: "text-emerald-300", border: "border-emerald-500/50" },
  YELLOW: { pill: "bg-amber-600", text: "text-amber-300", border: "border-amber-500/50" },
};

const PREMIUM_CELL_STYLE: Record<PremiumCode, { bg: string; label: string }> = {
  TW: { bg: "bg-rose-700/90 text-rose-100 border-rose-400/50", label: "3W" },
  DW: { bg: "bg-pink-500/75 text-white border-pink-300/50", label: "2W" },
  TL: { bg: "bg-blue-700/90 text-blue-100 border-blue-400/50", label: "3L" },
  DL: { bg: "bg-sky-500/75 text-white border-sky-300/50", label: "2L" },
  CENTER: { bg: "bg-pink-600/85 text-amber-200 border-amber-300/70", label: "★" },
  "": { bg: "bg-[#1a2b24]/95 text-emerald-100/25 border-[#2c463b]", label: "" },
};

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function ScrabbleBoard({
  boardState,
  currentTurn,
  myColor,
  isMyTurn,
  playerNames,
  onAction,
}: ScrabbleBoardProps) {
  const [drafts, setDrafts] = useState<TilePlacementInput[]>([]);
  const [selectedRackIdx, setSelectedRackIdx] = useState<number | null>(null);
  const [swapMode, setSwapMode] = useState(false);
  const [swapIndices, setSwapIndices] = useState<number[]>([]);
  const [pendingBlankSquare, setPendingBlankSquare] = useState<{ r: number; c: number; rack_idx: number } | null>(null);

  const activeColor = (currentTurn ?? boardState.turn_order[0]) as ScrabbleColor;
  const viewerColor = myColor && boardState.racks[myColor] ? myColor : activeColor;
  const viewerRack = boardState.racks[viewerColor] ?? [];
  const usedRackSet = useMemo(() => new Set(drafts.map((d) => d.rack_idx)), [drafts]);

  const draftMap = useMemo(() => {
    const m = new Map<string, TilePlacementInput>();
    drafts.forEach((d) => m.set(`${d.r},${d.c}`, d));
    return m;
  }, [drafts]);

  const lastPlaySet = useMemo(
    () => new Set((boardState.last_play_coords ?? []).map(([r, c]) => `${r},${c}`)),
    [boardState.last_play_coords]
  );

  const movePreview = useMemo(() => {
    if (drafts.length === 0) return null;
    return evaluateScrabbleMove(boardState.grid, drafts);
  }, [boardState.grid, drafts]);

  const handleCellClick = (r: number, c: number) => {
    if (!isMyTurn || swapMode || boardState.phase === "finished") return;

    if (draftMap.has(`${r},${c}`)) {
      setDrafts((prev) => prev.filter((d) => !(d.r === r && d.c === c)));
      return;
    }
    if (boardState.grid[r][c] !== null) return;

    const ridx =
      selectedRackIdx !== null && !usedRackSet.has(selectedRackIdx) && selectedRackIdx < viewerRack.length
        ? selectedRackIdx
        : viewerRack.findIndex((_, idx) => !usedRackSet.has(idx));
    if (ridx === -1) return;

    const tile = viewerRack[ridx];
    if (tile === "?") {
      setPendingBlankSquare({ r, c, rack_idx: ridx });
      return;
    }
    setDrafts((prev) => {
      const used = new Set(prev.map((d) => d.rack_idx));
      const actualIdx = !used.has(ridx) ? ridx : viewerRack.findIndex((_, idx) => !used.has(idx));
      if (actualIdx === -1 || prev.some((d) => d.r === r && d.c === c)) return prev;
      const actualTile = viewerRack[actualIdx];
      if (actualTile === "?") return prev;
      return [...prev, { r, c, rack_idx: actualIdx, tile: actualTile }];
    });
    setSelectedRackIdx(null);
  };

  const handleBlankPick = (letter: string) => {
    if (!pendingBlankSquare) return;
    const { r, c, rack_idx } = pendingBlankSquare;
    setDrafts((prev) => [...prev, { r, c, rack_idx, tile: "?", as_letter: letter }]);
    setPendingBlankSquare(null);
    setSelectedRackIdx(null);
  };

  const handleRackClick = (idx: number) => {
    if (swapMode) {
      setSwapIndices((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));
      return;
    }
    if (usedRackSet.has(idx)) {
      setDrafts((prev) => prev.filter((d) => d.rack_idx !== idx));
      return;
    }
    setSelectedRackIdx((prev) => (prev === idx ? null : idx));
  };

  const handleSubmitPlay = () => {
    if (!movePreview?.valid) return;
    const payloadPl = drafts.map((d) => ({
      r: d.r,
      c: d.c,
      rack_idx: d.rack_idx,
      ...(d.as_letter ? { as_letter: d.as_letter } : {}),
    }));
    onAction("play", { placements: payloadPl });
    setDrafts([]);
    setSelectedRackIdx(null);
  };

  const handleConfirmSwap = () => {
    if (swapIndices.length === 0) return;
    onAction("swap", { rack_indices: swapIndices });
    setSwapIndices([]);
    setSwapMode(false);
    setDrafts([]);
  };

  const handleShuffleDraft = () => {
    setDrafts([]);
    setSelectedRackIdx(null);
  };

  return (
    <div className="space-y-4">
      {/* Top Scoreboard + Tile Bag Info */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
        {boardState.turn_order.map((c) => {
          const meta = SCRABBLE_COLOR_META[c];
          const isTurn = currentTurn === c && boardState.phase !== "finished";
          return (
            <div
              key={c}
              className={`rounded-xl p-3 border ${
                isTurn ? "bg-[#141f35] border-amber-400 ring-1 ring-amber-400/50" : "bg-card/95 border-border"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`text-xs font-extrabold truncate ${meta.text}`}>{playerNames?.[c] ?? c}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold text-white ${meta.pill}`}>
                  {boardState.scores[c] ?? 0} pts
                </span>
              </div>
              <div className="text-[11px] text-muted-foreground mt-1">
                Rack: {(boardState.racks[c] ?? []).length} tiles
              </div>
            </div>
          );
        })}

        <div className="rounded-xl p-3 border bg-card/95 border-border flex flex-col justify-center">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Tile Bag</div>
          <div className="text-sm font-extrabold text-amber-600 dark:text-amber-300">{boardState.bag.length} left</div>
          {boardState.winner && (
            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1 mt-0.5">
              <Trophy className="w-3.5 h-3.5" /> {playerNames?.[boardState.winner] ?? boardState.winner} Wins
            </div>
          )}
        </div>
      </div>

      {/* Main Layout: 15x15 Crossword Grid + Rack & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 rounded-2xl bg-[#101c17] border-2 border-emerald-700/40 p-2 sm:p-4 flex justify-center overflow-x-auto">
          <div
            style={{ gridTemplateColumns: "repeat(15, minmax(0, 1fr))" }}
            className="grid gap-0.5 sm:gap-1 w-full max-w-[560px] aspect-square"
          >
            {Array.from({ length: 15 }, (_, r) =>
              Array.from({ length: 15 }, (_, c) => {
                const committed = boardState.grid[r][c];
                const draft = draftMap.get(`${r},${c}`);
                const prem = PREMIUM_GRID[r][c];
                const pStyle = PREMIUM_CELL_STYLE[prem];
                const isRecent = lastPlaySet.has(`${r},${c}`);

                if (committed || draft) {
                  const displayLetter = draft ? (draft.as_letter ?? draft.tile) : committed!.letter;
                  const displayPts = draft
                    ? draft.tile === "?" ? 0 : LETTER_POINTS[draft.tile] ?? 0
                    : committed!.points;
                  const isBlank = draft ? draft.tile === "?" : committed!.is_blank;
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => handleCellClick(r, c)}
                      className={`relative rounded-[4px] flex items-center justify-center font-black text-xs sm:text-sm select-none shadow-sm border transition-transform ${
                        draft
                          ? "bg-gradient-to-br from-emerald-100 to-emerald-300 text-slate-950 border-emerald-500 scale-105 cursor-pointer"
                          : isRecent
                          ? "bg-gradient-to-br from-[#fef3c7] to-[#f5d084] text-slate-950 border-amber-400 ring-1 ring-amber-400"
                          : "bg-gradient-to-br from-[#fef9e7] to-[#e7cfa2] text-stone-900 border-amber-800/50"
                      }`}
                    >
                      <span className={isBlank ? "text-rose-700 underline decoration-dotted" : ""}>
                        {displayLetter}
                      </span>
                      <span className="absolute bottom-[1px] right-[2px] text-[7px] sm:text-[8px] font-bold opacity-80">
                        {displayPts}
                      </span>
                    </button>
                  );
                }

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleCellClick(r, c)}
                    className={`rounded-[4px] border flex items-center justify-center text-[9px] sm:text-[10px] font-extrabold select-none ${pStyle.bg} ${
                      isMyTurn && !swapMode ? "hover:brightness-125 cursor-pointer" : "cursor-default"
                    }`}
                  >
                    {prem === "CENTER" ? <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-200" /> : pStyle.label}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Rack, Preview & Actions */}
        <div className="lg:col-span-4 space-y-3">
          <div className="rounded-2xl bg-card/95 border border-emerald-500/30 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {playerNames?.[viewerColor] ?? viewerColor}&apos;s Tile Rack
              </h3>
              <span className="text-[11px] text-muted-foreground">
                {swapMode ? "Pick tiles to swap" : "Select tile then board cell"}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 bg-[#2a1a0f] border-2 border-amber-800/70 rounded-xl p-2 shadow-inner">
              {viewerRack.map((ch, idx) => {
                const isUsed = usedRackSet.has(idx);
                const isSel = selectedRackIdx === idx || (swapMode && swapIndices.includes(idx));
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleRackClick(idx)}
                    className={`relative aspect-square rounded-lg flex items-center justify-center font-black text-base transition-all border ${
                      isUsed
                        ? "opacity-25 bg-slate-800 border-border text-slate-500"
                        : isSel
                        ? "bg-gradient-to-br from-emerald-100 to-emerald-300 text-slate-950 border-emerald-400 -translate-y-1 shadow-md"
                        : "bg-gradient-to-br from-[#fef7e0] to-[#e3c68f] text-stone-900 border-amber-900/60 hover:-translate-y-0.5"
                    }`}
                  >
                    <span>{ch === "?" ? "★" : ch}</span>
                    <span className="absolute bottom-[1px] right-[3px] text-[8px] font-bold opacity-80">
                      {LETTER_POINTS[ch] ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>

            {movePreview && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-bold border ${
                  movePreview.valid
                    ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-200"
                    : "bg-rose-500/15 border-rose-500/40 text-rose-300"
                }`}
              >
                {movePreview.valid ? `Preview: ${movePreview.message}` : movePreview.message}
              </div>
            )}

            {isMyTurn && boardState.phase === "playing" && (
              <div className="space-y-2">
                {swapMode ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={swapIndices.length === 0 || boardState.bag.length < swapIndices.length}
                      onClick={handleConfirmSwap}
                      className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white text-xs font-extrabold"
                    >
                      Confirm Swap ({swapIndices.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => { setSwapMode(false); setSwapIndices([]); }}
                      className="px-3 py-2.5 rounded-xl bg-surface-subtle border border-border text-foreground text-xs font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={!movePreview?.valid}
                      onClick={handleSubmitPlay}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 disabled:opacity-40 text-white font-extrabold text-sm flex items-center justify-center gap-1.5 btn-3d"
                    >
                      <Send className="w-4 h-4" />
                      {movePreview?.valid ? `Play Word (+${movePreview.points} pts)` : "Place Tiles to Play"}
                    </button>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={handleShuffleDraft}
                        className="py-2 rounded-xl bg-surface-subtle hover:bg-surface-hover border border-border text-foreground text-xs font-bold flex items-center justify-center gap-1"
                      >
                        {drafts.length > 0 ? <RotateCcw className="w-3.5 h-3.5" /> : <Shuffle className="w-3.5 h-3.5" />}
                        {drafts.length > 0 ? "Recall" : "Clear"}
                      </button>
                      <button
                        type="button"
                        disabled={boardState.bag.length === 0}
                        onClick={() => { setDrafts([]); setSwapMode(true); setSwapIndices([]); }}
                        className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-border text-amber-300 text-xs font-bold flex items-center justify-center gap-1"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" /> Swap
                      </button>
                      <button
                        type="button"
                        onClick={() => { setDrafts([]); onAction("pass", {}); }}
                        className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-border text-rose-300 text-xs font-bold flex items-center justify-center gap-1"
                      >
                        <SkipForward className="w-3.5 h-3.5" /> Pass
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-card/95 border border-border p-3 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Word Ledger</div>
            <div className="max-h-44 overflow-y-auto space-y-1 text-xs text-muted-foreground">
              {[...boardState.log].reverse().map((line, i) => (
                <div key={i} className="border-b border-slate-800/50 pb-1">{line}</div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Blank Wildcard A-Z Modal */}
      {pendingBlankSquare && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-card border border-emerald-500/40 rounded-2xl p-5 max-w-xs w-full space-y-3">
            <h4 className="text-sm font-extrabold text-heading text-center">Choose Letter for Blank ★ Tile</h4>
            <div className="grid grid-cols-7 gap-1.5">
              {ALPHABET.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => handleBlankPick(l)}
                  className="py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-white text-xs font-extrabold border border-border"
                >
                  {l}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPendingBlankSquare(null)}
              className="w-full py-2 rounded-xl bg-card text-muted-foreground text-xs font-bold border border-border"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
