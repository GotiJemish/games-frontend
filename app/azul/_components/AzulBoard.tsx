"use client";

import React, { useState } from "react";
import {
  AzulBoardState,
  AzulColor,
  FLOOR_PENALTIES,
  PLAYER_STYLE,
  TILE_STYLE,
  TileType,
  WALL_PATTERN,
  canPlaceOnRow,
} from "../_lib/azulEngine";
import { Sparkles, X } from "lucide-react";

interface AzulBoardProps {
  boardState: AzulBoardState;
  currentTurn: AzulColor | null;
  activeColor: AzulColor | null;
  playerNames: Record<string, string>;
  canInteract: boolean;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

interface DraftSelection {
  source: "factory" | "center";
  factoryIdx?: number;
  tileColor: TileType;
  count: number;
}

export function AzulBoard({
  boardState,
  currentTurn,
  activeColor,
  playerNames,
  canInteract,
  onAction,
}: AzulBoardProps) {
  const [selectedDraft, setSelectedDraft] = useState<DraftSelection | null>(null);

  const viewColor = activeColor ?? currentTurn ?? boardState.turn_order[0];
  const activeDraft = canInteract && boardState.phase === "draft" ? selectedDraft : null;

  // Put viewer's own board first, followed by remaining turn order
  const orderedBoards = [
    ...boardState.turn_order.filter((c) => c === viewColor),
    ...boardState.turn_order.filter((c) => c !== viewColor),
  ];

  const handleSelectTile = (source: "factory" | "center", tileColor: string, count: number, factoryIdx?: number) => {
    if (!canInteract || boardState.phase !== "draft" || tileColor === "FIRST") return;
    if (
      activeDraft &&
      activeDraft.source === source &&
      activeDraft.factoryIdx === factoryIdx &&
      activeDraft.tileColor === tileColor
    ) {
      setSelectedDraft(null);
      return;
    }
    setSelectedDraft({ source, factoryIdx, tileColor: tileColor as TileType, count });
  };

  const handleDropRow = (rowIdx: number) => {
    if (!activeDraft || !currentTurn) return;
    const pb = boardState.players[currentTurn];
    if (!canPlaceOnRow(pb, rowIdx, activeDraft.tileColor)) return;
    onAction("draft_tiles", {
      source: activeDraft.source,
      factory_idx: activeDraft.factoryIdx,
      tile_color: activeDraft.tileColor,
      target_row: rowIdx,
    });
    setSelectedDraft(null);
  };

  return (
    <div className="w-full flex flex-col gap-3.5 select-none">
      {/* Turn Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-card border border-cyan-500/30 rounded-[6px] surface-3d-inset">
        <div className="flex items-center gap-2.5">
          {currentTurn && <span className={`w-3.5 h-3.5 rounded-full ${PLAYER_STYLE[currentTurn].dot}`} />}
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-100">
            {boardState.winner
              ? `${playerNames[boardState.winner] || boardState.winner} Wins (${boardState.players[boardState.winner].score} pts)!`
              : activeDraft
                ? `${playerNames[currentTurn!] || currentTurn} • Selected ${activeDraft.count}× ${TILE_STYLE[activeDraft.tileColor].label} — Click Pattern Row or Floor`
                : `Round ${boardState.round_num} • ${playerNames[currentTurn!] || currentTurn} — Draft a Color from Any Factory or Center`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-muted-foreground">
            Bag: {boardState.bag.length} • Lid: {boardState.discard.length}
          </span>
          {activeDraft && (
            <button
              type="button"
              onClick={() => setSelectedDraft(null)}
              className="px-2.5 py-1 rounded-[4px] bg-surface-subtle hover:bg-surface-hover text-foreground text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3" /> Cancel Draft
            </button>
          )}
        </div>
      </div>

      {/* Factories & Center Tile Arena */}
      <div className="bg-card border border-cyan-500/30 rounded-[6px] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-center gap-4">
          {boardState.factories.map((fac, fIdx) => {
            const counts: Record<string, number> = {};
            for (const t of fac) counts[t] = (counts[t] || 0) + 1;
            return (
              <div
                key={`fac-${fIdx}`}
                className={`w-24 h-24 rounded-full border-2 flex items-center justify-center p-2 transition-all ${
                  fac.length === 0
                    ? "bg-surface-subtle border-slate-800/50 opacity-40"
                    : "bg-card/95 border-amber-500/40 shadow-[inset_0_2px_8px_rgba(245,158,11,0.15)]"
                }`}
              >
                {fac.length === 0 ? (
                  <span className="text-[9px] font-mono text-slate-500">EMPTY</span>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    {fac.map((t, tIdx) => {
                      const st = TILE_STYLE[t];
                      const isSel =
                        activeDraft?.source === "factory" &&
                        activeDraft.factoryIdx === fIdx &&
                        activeDraft.tileColor === t;
                      return (
                        <button
                          key={`ft-${fIdx}-${tIdx}`}
                          type="button"
                          disabled={!canInteract}
                          onClick={() => handleSelectTile("factory", t, counts[t], fIdx)}
                          className={`w-8 h-8 rounded-[4px] border font-bold text-xs flex items-center justify-center transition-all ${st.filled} ${
                            isSel ? "ring-2 ring-cyan-300 scale-110" : canInteract ? "cursor-pointer hover:scale-105" : ""
                          }`}
                          title={`${st.label} (Takes all ${counts[t]})`}
                        >
                          {st.pattern}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Center Pool */}
        <div className="p-3 rounded-[6px] bg-surface-subtle border border-border flex flex-wrap items-center justify-center gap-2 min-h-[56px]">
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground mr-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-cyan-600 dark:text-cyan-400" /> Center Pool:
          </span>
          {boardState.center.length === 0 ? (
            <span className="text-xs text-slate-500 italic">Empty</span>
          ) : (
            (() => {
              const centerCounts: Record<string, number> = {};
              for (const t of boardState.center) centerCounts[t] = (centerCounts[t] || 0) + 1;
              return boardState.center.map((t, idx) => {
                const st = TILE_STYLE[t];
                const isFirst = t === "FIRST";
                const isSel = activeDraft?.source === "center" && activeDraft.tileColor === t;
                return (
                  <button
                    key={`ctr-${idx}-${t}`}
                    type="button"
                    disabled={!canInteract || isFirst}
                    onClick={() => handleSelectTile("center", t, centerCounts[t])}
                    className={`w-8 h-8 rounded-[4px] border font-bold text-xs flex items-center justify-center transition-all ${st.filled} ${
                      isSel ? "ring-2 ring-cyan-300 scale-110" : !isFirst && canInteract ? "cursor-pointer hover:scale-105" : "opacity-90"
                    }`}
                    title={isFirst ? "First Player Marker (-1 Floor)" : `${st.label} (Takes all ${centerCounts[t]})`}
                  >
                    {st.pattern}
                  </button>
                );
              });
            })()
          )}
        </div>
      </div>

      {/* Player Boards (Pattern Lines + 5x5 Mosaic Wall + Floor Line) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {orderedBoards.map((pCol) => {
          const pb = boardState.players[pCol];
          const isTurn = currentTurn === pCol;
          const canDropOnThisBoard = Boolean(activeDraft && currentTurn === pCol);

          return (
            <div
              key={`pb-${pCol}`}
              className={`bg-card border rounded-[6px] p-3.5 space-y-3 transition-all ${
                isTurn ? "border-cyan-400/70 shadow-lg" : "border-border"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${PLAYER_STYLE[pCol].dot}`} />
                  <span className="text-xs font-black text-white">
                    {playerNames[pCol] || pCol} {pCol === viewColor ? "(You)" : ""}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 font-mono text-xs font-black">
                  {pb.score} pts
                </span>
              </div>

              {/* Pattern Lines (Left) + Arrow + 5x5 Mosaic Wall (Right) */}
              <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
                {/* 5 Pattern Rows */}
                <div className="flex flex-col gap-1.5 shrink-0">
                  {pb.pattern_lines.map((line, rIdx) => {
                    const cap = rIdx + 1;
                    const validDrop = canDropOnThisBoard && canPlaceOnRow(pb, rIdx, activeDraft!.tileColor);
                    return (
                      <div
                        key={`pl-${pCol}-${rIdx}`}
                        onClick={() => {
                          if (validDrop) handleDropRow(rIdx);
                        }}
                        className={`flex items-center justify-end gap-1 px-1.5 py-0.5 rounded-[4px] border transition-all ${
                          validDrop
                            ? "border-cyan-400 bg-cyan-500/15 cursor-pointer hover:bg-cyan-500/25"
                            : "border-transparent"
                        }`}
                      >
                        {Array.from({ length: cap }).map((_, slotIdx) => {
                          // Right-aligned fill
                          const filledFromRight = slotIdx >= cap - line.count;
                          const st = filledFromRight && line.color ? TILE_STYLE[line.color] : null;
                          return (
                            <div
                              key={slotIdx}
                              className={`w-6 h-6 rounded-[3px] border text-[10px] font-bold flex items-center justify-center ${
                                st
                                  ? st.filled
                                  : validDrop
                                    ? "border-cyan-400/60 bg-card"
                                    : "border-border bg-surface-subtle"
                              }`}
                            >
                              {st ? st.pattern : ""}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>

                {/* Mosaic 5x5 Wall */}
                <div className="flex flex-col gap-1.5 shrink-0 pl-2 border-l border-border">
                  {WALL_PATTERN.map((rowColors, rIdx) => (
                    <div key={`wrow-${pCol}-${rIdx}`} className="flex items-center gap-1">
                      {rowColors.map((tColor, cIdx) => {
                        const isTiled = pb.wall[rIdx][cIdx];
                        const st = TILE_STYLE[tColor];
                        return (
                          <div
                            key={`wc-${rIdx}-${cIdx}`}
                            className={`w-6 h-6 rounded-[3px] border text-[10px] font-bold flex items-center justify-center ${
                              isTiled ? st.filled : `${st.ghost} opacity-55`
                            }`}
                            title={`${st.label} (${isTiled ? "Tiled" : "Empty"})`}
                          >
                            {st.pattern}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Floor Line */}
              <div
                onClick={() => {
                  if (canDropOnThisBoard) handleDropRow(-1);
                }}
                className={`p-2 rounded-[4px] border flex items-center justify-between gap-2 transition-all ${
                  canDropOnThisBoard
                    ? "border-rose-400/60 bg-rose-500/10 cursor-pointer hover:bg-rose-500/20"
                    : "border-border bg-surface-subtle"
                }`}
              >
                <span className="text-[10px] font-mono font-bold text-muted-foreground">FLOOR:</span>
                <div className="flex items-center gap-1">
                  {FLOOR_PENALTIES.map((pen, idx) => {
                    const ft = pb.floor[idx];
                    const st = ft ? TILE_STYLE[ft] : null;
                    return (
                      <div
                        key={`fl-${idx}`}
                        className={`w-6 h-6 rounded-[3px] border text-[9px] font-mono font-black flex items-center justify-center ${
                          st ? st.filled : "border-border bg-card text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {st ? st.pattern : pen}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
