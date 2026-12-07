"use client";

import React, { useMemo, useState } from "react";
import {
  ChaturangaBoardState,
  ChaturangaColor,
  ChaturangaMove,
  findKing,
  getPieceMeta,
  getPieceOwner,
} from "../_lib/chaturangaEngine";

interface ChaturangaBoardProps {
  boardState: ChaturangaBoardState;
  currentTurn: ChaturangaColor | null;
  perspective?: ChaturangaColor;
  canInteract: boolean;
  onMove: (move: ChaturangaMove) => void;
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"];

// Sacred Ashtāpada marked squares (corners, edge centers, central 2x2)
const ASHTAPADA_MARKS = new Set([0, 3, 4, 7, 24, 27, 28, 31, 32, 35, 36, 39, 56, 59, 60, 63]);

export function ChaturangaBoard({
  boardState,
  currentTurn,
  perspective = "WHITE",
  canInteract,
  onMove,
}: ChaturangaBoardProps) {
  const [selectedSquare, setSelectedSquare] = useState<number | null>(null);
  const legalMoves = useMemo(() => boardState.legal_moves ?? [], [boardState.legal_moves]);

  const validTargets = useMemo(() => {
    const set = new Set<number>();
    if (!canInteract || !currentTurn || selectedSquare === null) return set;
    for (const mv of legalMoves) {
      if (mv.from_pos === selectedSquare) {
        set.add(mv.to_pos);
      }
    }
    return set;
  }, [canInteract, currentTurn, selectedSquare, legalMoves]);

  const kingInCheckIdx = useMemo(() => {
    if (!boardState.in_check) return null;
    return findKing(boardState.board, boardState.in_check);
  }, [boardState.board, boardState.in_check]);

  const displayIndices = useMemo(() => {
    const out: number[] = [];
    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const idx = perspective === "WHITE" ? vr * 8 + vc : (7 - vr) * 8 + (7 - vc);
        out.push(idx);
      }
    }
    return out;
  }, [perspective]);

  const displayedFiles = perspective === "WHITE" ? FILES : [...FILES].reverse();
  const displayedRanks = perspective === "WHITE" ? RANKS : [...RANKS].reverse();

  const handleSquareClick = (idx: number) => {
    if (!canInteract || !currentTurn) return;

    if (selectedSquare !== null && validTargets.has(idx)) {
      onMove({ from_pos: selectedSquare, to_pos: idx });
      setSelectedSquare(null);
      return;
    }

    const piece = boardState.board[idx];
    if (piece && getPieceOwner(piece) === currentTurn) {
      setSelectedSquare(selectedSquare === idx ? null : idx);
    } else {
      setSelectedSquare(null);
    }
  };

  return (
    <div className="w-full max-w-[520px] mx-auto select-none">
      <div className="bg-gradient-to-b from-amber-100 to-amber-200 dark:from-[#1f170f] dark:to-[#130e08] border-2 border-amber-800/60 dark:border-amber-600/45 rounded-[6px] p-2.5 sm:p-4 shadow-xl">
        <div className="flex items-stretch">
          {/* Left Rank Labels */}
          <div className="w-5 grid grid-rows-8 pr-1">
            {displayedRanks.map((r) => (
              <div key={r} className="flex items-center justify-center font-mono text-[10px] font-bold text-amber-900/75 dark:text-amber-300/75">
                {r}
              </div>
            ))}
          </div>

          {/* 8x8 Ashtāpada Board */}
          <div className="flex-1 aspect-square grid grid-cols-8 grid-rows-8 border-2 border-amber-900/75 dark:border-amber-500/40 bg-amber-50/75 dark:bg-[#23190f]">
            {displayIndices.map((idx) => {
              const row = Math.floor(idx / 8);
              const col = idx % 8;
              const isDarkShade = (row + col) % 2 === 1;
              const isMarked = ASHTAPADA_MARKS.has(idx);
              const piece = boardState.board[idx];
              const owner = getPieceOwner(piece);
              const meta = piece ? getPieceMeta(piece) : null;
              const isSelected = selectedSquare === idx;
              const isTarget = validTargets.has(idx);
              const isLast = boardState.last_move?.from === idx || boardState.last_move?.to === idx;
              const isCheckedKing = kingInCheckIdx === idx;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSquareClick(idx)}
                  className={`relative border border-amber-900/35 dark:border-amber-500/20 flex items-center justify-center p-0.5 sm:p-1 transition-colors
                    ${isCheckedKing
                      ? "bg-red-500/35 ring-2 ring-inset ring-red-500 animate-pulse"
                      : isSelected
                        ? "bg-cyan-500/30 ring-2 ring-inset ring-cyan-400"
                        : isLast
                          ? "bg-amber-400/30 dark:bg-amber-500/20"
                          : isTarget
                            ? "bg-emerald-500/20 hover:bg-emerald-500/35 cursor-pointer"
                            : isDarkShade
                              ? "bg-amber-200/55 dark:bg-[#1a130b]"
                              : "bg-amber-50/60 dark:bg-[#271d12]"
                    }
                    ${!isTarget && owner === currentTurn && canInteract ? "hover:bg-amber-400/25 cursor-pointer" : ""}
                  `}
                >
                  {/* Ashtapada cross mark */}
                  {isMarked && (
                    <span className="absolute inset-0 flex items-center justify-center text-amber-800/20 dark:text-amber-400/15 font-mono text-lg sm:text-2xl pointer-events-none">
                      ×
                    </span>
                  )}

                  {/* Valid empty square dot */}
                  {isTarget && !piece && (
                    <span className="w-3 h-3 rounded-full bg-emerald-500/85 shadow-[0_0_8px_rgba(16,185,129,0.75)] z-10 pointer-events-none" />
                  )}

                  {/* Capture target ring */}
                  {isTarget && piece && (
                    <span className="absolute inset-0.5 rounded-[4px] border-2 border-rose-500 z-20 pointer-events-none" />
                  )}

                  {/* Piece Token */}
                  {piece && meta && (
                    <div
                      title={`${owner === "WHITE" ? "White" : "Black"} ${meta.english} (${meta.sanskrit}) — ${meta.moveHint}`}
                      className={`relative z-10 w-full h-full rounded-[4px] border flex flex-col items-center justify-center leading-none shadow-sm transition-transform
                        ${owner === "WHITE"
                          ? "bg-gradient-to-b from-[#fffdf7] to-[#efe2c4] border-amber-700/45 text-slate-900"
                          : "bg-gradient-to-b from-slate-800 to-slate-950 border-amber-500/45 text-amber-100"
                        }
                      `}
                    >
                      <span className="text-sm sm:text-lg leading-none">{meta.symbol}</span>
                      <span className="text-[7px] sm:text-[8px] font-extrabold tracking-tight opacity-85 truncate max-w-full px-0.5">
                        {meta.english}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom File Labels */}
        <div className="grid grid-cols-8 pl-5 mt-1">
          {displayedFiles.map((f) => (
            <div key={f} className="text-center font-mono text-[10px] font-bold text-amber-900/75 dark:text-amber-300/75">
              {f}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
