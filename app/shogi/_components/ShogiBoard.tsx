"use client";

import React, { useMemo, useState } from "react";
import {
  HAND_ORDER,
  ShogiBoardState,
  ShogiColor,
  ShogiMove,
  findKing,
  getPieceMeta,
  getPieceOwner,
} from "../_lib/shogiEngine";

interface ShogiBoardProps {
  boardState: ShogiBoardState;
  currentTurn: ShogiColor | null;
  perspective?: ShogiColor;
  canInteract: boolean;
  showKanji?: boolean;
  onMove: (move: ShogiMove) => void;
}

const RANK_LABELS = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];
const FILE_LABELS = ["9", "8", "7", "6", "5", "4", "3", "2", "1"];

export function ShogiBoard({
  boardState,
  currentTurn,
  perspective = "SENTE",
  canInteract,
  showKanji = false,
  onMove,
}: ShogiBoardProps) {
  const [selectedSquare, setSelectedSquare] = useState<number | null>(null);
  const [selectedHandPiece, setSelectedHandPiece] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from_pos: number;
    to_pos: number;
  } | null>(null);

  const activeColor = currentTurn;
  const legalMoves = useMemo(() => boardState.legal_moves ?? [], [boardState.legal_moves]);

  // Valid destinations for the currently selected board square or hand piece
  const validTargets = useMemo(() => {
    const map = new Map<number, { canKeep: boolean; canPromote: boolean }>();
    if (!canInteract || !activeColor) return map;

    if (selectedHandPiece !== null) {
      for (const mv of legalMoves) {
        if (mv.drop_piece === selectedHandPiece) {
          map.set(mv.to_pos, { canKeep: true, canPromote: false });
        }
      }
      return map;
    }

    if (selectedSquare !== null) {
      for (const mv of legalMoves) {
        if (mv.drop_piece === null && mv.from_pos === selectedSquare) {
          const prev = map.get(mv.to_pos) ?? { canKeep: false, canPromote: false };
          map.set(mv.to_pos, {
            canKeep: prev.canKeep || !mv.promote,
            canPromote: prev.canPromote || mv.promote,
          });
        }
      }
    }
    return map;
  }, [canInteract, activeColor, selectedHandPiece, selectedSquare, legalMoves]);

  const kingInCheckIdx = useMemo(() => {
    if (!boardState.in_check) return null;
    return findKing(boardState.board, boardState.in_check);
  }, [boardState.board, boardState.in_check]);

  const topSide: ShogiColor = perspective === "SENTE" ? "GOTE" : "SENTE";
  const bottomSide: ShogiColor = perspective;

  const displayIndices = useMemo(() => {
    const indices: number[] = [];
    for (let vr = 0; vr < 9; vr++) {
      for (let vc = 0; vc < 9; vc++) {
        const boardIdx = perspective === "SENTE" ? vr * 9 + vc : (8 - vr) * 9 + (8 - vc);
        indices.push(boardIdx);
      }
    }
    return indices;
  }, [perspective]);

  const topFiles = perspective === "SENTE" ? FILE_LABELS : [...FILE_LABELS].reverse();
  const rightRanks = perspective === "SENTE" ? RANK_LABELS : [...RANK_LABELS].reverse();

  const handleSquareClick = (idx: number) => {
    if (!canInteract || !activeColor || pendingPromotion) return;

    const targetInfo = validTargets.get(idx);
    if (targetInfo) {
      if (selectedHandPiece !== null) {
        onMove({ from_pos: null, to_pos: idx, promote: false, drop_piece: selectedHandPiece });
        setSelectedHandPiece(null);
        setSelectedSquare(null);
        return;
      }

      if (selectedSquare !== null) {
        if (targetInfo.canKeep && targetInfo.canPromote) {
          setPendingPromotion({ from_pos: selectedSquare, to_pos: idx });
          return;
        }
        onMove({
          from_pos: selectedSquare,
          to_pos: idx,
          promote: targetInfo.canPromote && !targetInfo.canKeep,
          drop_piece: null,
        });
        setSelectedSquare(null);
        setSelectedHandPiece(null);
        return;
      }
    }

    const piece = boardState.board[idx];
    const owner = getPieceOwner(piece);
    if (piece && owner === activeColor) {
      if (selectedSquare === idx) {
        setSelectedSquare(null);
      } else {
        setSelectedSquare(idx);
        setSelectedHandPiece(null);
      }
    } else {
      setSelectedSquare(null);
      setSelectedHandPiece(null);
    }
  };

  const handleHandClick = (side: ShogiColor, base: string) => {
    if (!canInteract || activeColor !== side || pendingPromotion) return;
    if ((boardState.hands?.[side]?.[base] ?? 0) <= 0) return;

    if (selectedHandPiece === base) {
      setSelectedHandPiece(null);
    } else {
      setSelectedHandPiece(base);
      setSelectedSquare(null);
    }
  };

  const renderHandTray = (side: ShogiColor, label: string) => {
    const hand = boardState.hands?.[side] ?? {};
    const isMyTurnSide = canInteract && activeColor === side;
    const isTop = side === topSide;

    return (
      <div
        className={`w-full rounded-[5px] border px-3 py-2 flex flex-wrap items-center justify-between gap-2 transition-colors
          ${isMyTurnSide
            ? "bg-amber-50/95 dark:bg-[#0d182d] border-amber-500/50 dark:border-cyan-400/50"
            : "bg-slate-100/90 dark:bg-[#060f1f] border-slate-300 dark:border-cyan-500/20"
          }
        `}
      >
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              side === "SENTE" ? "bg-amber-500 border border-amber-300" : "bg-slate-500 border border-slate-300"
            }`}
          />
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-700 dark:text-cyan-200">
            {label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 min-h-[30px]">
          {HAND_ORDER.filter((b) => (hand[b] ?? 0) > 0).length === 0 ? (
            <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 uppercase">No captured pieces</span>
          ) : (
            HAND_ORDER.map((base) => {
              const count = hand[base] ?? 0;
              if (count <= 0) return null;
              const meta = getPieceMeta(base);
              const isSelected = isMyTurnSide && selectedHandPiece === base;
              return (
                <button
                  key={base}
                  type="button"
                  disabled={!isMyTurnSide}
                  onClick={() => handleHandClick(side, base)}
                  title={`Drop ${meta.name}`}
                  className={`relative inline-flex items-center gap-1 px-2 py-1 rounded-[4px] border text-xs font-bold transition-all
                    ${isSelected
                      ? "bg-amber-500 text-slate-950 border-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.5)] scale-105 cursor-pointer"
                      : isMyTurnSide
                        ? "bg-amber-100 dark:bg-amber-950/60 border-amber-400/60 text-amber-950 dark:text-amber-200 hover:border-amber-500 cursor-pointer"
                        : "bg-white/70 dark:bg-slate-900/70 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 opacity-80 cursor-default"
                    }
                  `}
                >
                  <span className={isTop && showKanji ? "rotate-180 inline-block" : ""}>
                    {showKanji ? `${meta.kanji} ${meta.shortName}` : meta.shortName}
                  </span>
                  {count > 1 && (
                    <span className="font-mono text-[10px] font-black px-1 rounded bg-slate-900/15 dark:bg-black/40">
                      ×{count}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-[540px] mx-auto flex flex-col gap-2.5 select-none">
      {/* Top Player Hand */}
      {renderHandTray(topSide, topSide === "GOTE" ? "White (Second) Hand" : "Black (First) Hand")}

      {/* 9x9 Shogi Board Slab */}
      <div className="relative bg-gradient-to-b from-amber-100 to-amber-200 dark:from-[#1b1610] dark:to-[#120e09] border-2 border-amber-700/60 dark:border-amber-600/45 rounded-[6px] p-2.5 sm:p-3.5 shadow-xl">
        {/* Top File Numbers (9..1) */}
        <div className="grid grid-cols-9 pr-5 mb-1">
          {topFiles.map((f) => (
            <div key={f} className="text-center font-mono text-[10px] font-bold text-amber-900/70 dark:text-amber-300/70">
              {f}
            </div>
          ))}
        </div>

        <div className="flex items-stretch">
          {/* 9x9 Grid */}
          <div className="flex-1 aspect-square grid grid-cols-9 grid-rows-9 border border-amber-900/70 dark:border-amber-500/40 bg-amber-50/70 dark:bg-[#241b11]">
            {displayIndices.map((idx) => {
              const piece = boardState.board[idx];
              const owner = getPieceOwner(piece);
              const meta = piece ? getPieceMeta(piece) : null;
              const isSelected = selectedSquare === idx;
              const target = validTargets.get(idx);
              const isLastFrom = boardState.last_move?.from === idx;
              const isLastTo = boardState.last_move?.to === idx;
              const isCheckedKing = kingInCheckIdx === idx;
              const isOpponentPiece = owner !== null && owner !== perspective;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSquareClick(idx)}
                  className={`relative border border-amber-900/35 dark:border-amber-500/25 flex items-center justify-center p-[2px] sm:p-[3px] transition-colors
                    ${isCheckedKing
                      ? "bg-red-500/35 ring-2 ring-inset ring-red-500 animate-pulse"
                      : isSelected
                        ? "bg-cyan-500/30 ring-2 ring-inset ring-cyan-400"
                        : isLastTo
                          ? "bg-amber-400/35 dark:bg-amber-500/25"
                          : isLastFrom
                            ? "bg-amber-300/20 dark:bg-amber-500/10"
                            : target
                              ? "bg-emerald-500/15 hover:bg-emerald-500/30 cursor-pointer"
                              : owner === activeColor && canInteract
                                ? "hover:bg-amber-400/25 cursor-pointer"
                                : "cursor-default"
                    }
                  `}
                >
                  {/* Valid empty drop / move dot */}
                  {target && !piece && (
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 shadow-[0_0_8px_rgba(16,185,129,0.7)] pointer-events-none" />
                  )}

                  {/* Capture target ring */}
                  {target && piece && (
                    <span className="absolute inset-0.5 rounded-[3px] border-2 border-rose-500/90 pointer-events-none z-20" />
                  )}

                  {/* Shogi Koma Piece Tile */}
                  {piece && meta && (
                    <div
                      title={meta.name}
                      style={{ clipPath: "polygon(50% 4%, 92% 24%, 87% 95%, 13% 95%, 8% 24%)" }}
                      className={`w-full h-full flex flex-col items-center justify-center leading-none shadow-sm transition-transform px-0.5
                        ${isOpponentPiece ? "rotate-180" : ""}
                        ${meta.promoted
                          ? "bg-gradient-to-b from-amber-200 to-amber-300 dark:from-amber-900/90 dark:to-amber-950 text-rose-700 dark:text-rose-400"
                          : "bg-gradient-to-b from-[#fff7e0] to-[#eed79c] dark:from-[#3d2e1e] dark:to-[#281d12] text-slate-900 dark:text-amber-100"
                        }
                      `}
                    >
                      {showKanji ? (
                        <>
                          <span className="text-[13px] sm:text-[17px] font-black tracking-tighter mt-1">
                            {meta.kanji}
                          </span>
                          <span className="font-mono text-[7px] sm:text-[8px] font-bold opacity-80 -mt-0.5">
                            {meta.shortName}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="font-mono text-[11px] sm:text-[14px] font-black tracking-tight mt-1">
                            {meta.abbr}
                          </span>
                          <span className="text-[7px] sm:text-[8.5px] font-extrabold tracking-tight opacity-85 truncate max-w-full">
                            {meta.shortName}
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Rank Kanji Labels (一..九) */}
          <div className="w-5 grid grid-rows-9 pl-1">
            {rightRanks.map((rk) => (
              <div key={rk} className="flex items-center justify-center font-mono text-[10px] font-bold text-amber-900/70 dark:text-amber-300/70">
                {rk}
              </div>
            ))}
          </div>
        </div>

        {/* Promotion Choice Overlay */}
        {pendingPromotion && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm z-30 flex items-center justify-center p-4 rounded-[6px]">
            <div className="bg-white dark:bg-[#081122] border border-slate-300 dark:border-cyan-500/40 rounded-[6px] p-5 max-w-xs w-full text-center space-y-4 surface-3d">
              <div className="space-y-1">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
                  Promotion Zone
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-cyan-50">Promote Piece?</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onMove({
                      from_pos: pendingPromotion.from_pos,
                      to_pos: pendingPromotion.to_pos,
                      promote: true,
                      drop_piece: null,
                    });
                    setPendingPromotion(null);
                    setSelectedSquare(null);
                  }}
                  className="py-2.5 px-3 rounded-[4px] bg-gradient-to-b from-amber-500 to-orange-600 text-white font-mono text-xs font-bold uppercase tracking-wider border border-amber-300/40 btn-3d cursor-pointer"
                >
                  Promote (+)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMove({
                      from_pos: pendingPromotion.from_pos,
                      to_pos: pendingPromotion.to_pos,
                      promote: false,
                      drop_piece: null,
                    });
                    setPendingPromotion(null);
                    setSelectedSquare(null);
                  }}
                  className="py-2.5 px-3 rounded-[4px] bg-gradient-to-b from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 text-slate-800 dark:text-cyan-100 font-mono text-xs font-bold uppercase tracking-wider border border-slate-300 dark:border-cyan-500/30 btn-3d cursor-pointer"
                >
                  Keep Unprom
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Player Hand */}
      {renderHandTray(bottomSide, bottomSide === "SENTE" ? "Black (First) Hand" : "White (Second) Hand")}
    </div>
  );
}
