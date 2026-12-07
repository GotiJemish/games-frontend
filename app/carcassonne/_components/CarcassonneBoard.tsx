"use client";

import React, { useMemo, useState } from "react";
import {
  COLOR_STYLES,
  CarcBoardState,
  CarcColor,
  getValidPlacements,
} from "../_lib/carcassonneEngine";
import { CarcassonneTile } from "./CarcassonneTile";
import { RotateCw, SkipForward, Layers } from "lucide-react";

interface CarcassonneBoardProps {
  boardState: CarcBoardState;
  currentTurn: CarcColor | null;
  playerNames: Record<string, string>;
  canInteract: boolean;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

export function CarcassonneBoard({
  boardState,
  currentTurn,
  playerNames,
  canInteract,
  onAction,
}: CarcassonneBoardProps) {
  const [rot, setRot] = useState(0);

  const phase = boardState.phase;
  const placed = boardState.placed;

  const validPlacements = useMemo(() => {
    if (!canInteract || phase !== "place_tile" || !boardState.current_tile) return [];
    return getValidPlacements(placed, boardState.current_tile);
  }, [canInteract, phase, boardState.current_tile, placed]);

  // Slots valid at current rotation vs any other rotation
  const slotMap = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const v of validPlacements) {
      const k = `${v.row},${v.col}`;
      const list = map.get(k) || [];
      list.push(v.rot);
      map.set(k, list);
    }
    return map;
  }, [validPlacements]);

  // Compute dynamic bounding box centered cleanly around placed tiles + 1-cell border
  const bounds = useMemo(() => {
    let minR = 0;
    let maxR = 0;
    let minC = 0;
    let maxC = 0;
    for (const k of Object.keys(placed)) {
      const [r, c] = k.split(",").map(Number);
      minR = Math.min(minR, r);
      maxR = Math.max(maxR, r);
      minC = Math.min(minC, c);
      maxC = Math.max(maxC, c);
    }
    return {
      minR: minR - 1,
      maxR: maxR + 1,
      minC: minC - 1,
      maxC: maxC + 1,
    };
  }, [placed]);

  const rows: number[] = [];
  for (let r = bounds.minR; r <= bounds.maxR; r++) rows.push(r);
  const cols: number[] = [];
  for (let c = bounds.minC; c <= bounds.maxC; c++) cols.push(c);

  const lastKey = boardState.last_placed ? `${boardState.last_placed[0]},${boardState.last_placed[1]}` : null;

  const handleSlotClick = (r: number, c: number) => {
    if (!canInteract || phase !== "place_tile") return;
    const rots = slotMap.get(`${r},${c}`);
    if (!rots || rots.length === 0) return;
    if (rots.includes(rot)) {
      onAction("place_tile", { row: r, col: c, rot });
    } else {
      // Auto-select valid rotation if user clicks a gold-highlighted alternate-rotation slot
      onAction("place_tile", { row: r, col: c, rot: rots[0] });
    }
  };

  return (
    <div className="w-full flex flex-col gap-3.5 select-none">
      {/* Turn Bar + Current Tile Preview */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[5px] surface-3d-inset">
        <div className="flex items-center gap-3">
          {currentTurn && <span className={`w-3.5 h-3.5 rounded-full ${COLOR_STYLES[currentTurn].dot}`} />}
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-cyan-100">
              {boardState.winner
                ? `${playerNames[boardState.winner] || boardState.winner} Wins (${boardState.scores[boardState.winner]} pts)!`
                : phase === "place_tile"
                  ? `${playerNames[currentTurn!] || currentTurn} • Place Landscape Tile`
                  : `${playerNames[currentTurn!] || currentTurn} • Claim Feature with Meeple`}
            </p>
            <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
              <Layers className="w-3 h-3" /> Tiles left in deck: {boardState.deck.length}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {phase === "place_tile" && boardState.current_tile && (
            <div className="flex items-center gap-2.5 bg-[#081122] border border-cyan-500/35 rounded-[5px] px-2.5 py-1.5">
              <div className="w-11 h-11 rounded-[4px] overflow-hidden border border-slate-600 shrink-0">
                <CarcassonneTile tileId={boardState.current_tile} rot={rot} />
              </div>
              <button
                type="button"
                onClick={() => setRot((r) => (r + 1) % 4)}
                className="px-2.5 py-1.5 rounded-[4px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" /> Rotate
              </button>
            </div>
          )}

          {canInteract && phase === "place_meeple" && (
            <div className="flex flex-wrap items-center gap-1.5">
              {boardState.claimable_features.map((fid) => (
                <button
                  key={fid}
                  type="button"
                  onClick={() => onAction("place_meeple", { feature_id: fid })}
                  className="px-2.5 py-1.5 rounded-[4px] bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  Claim {fid.replace("_", " ")}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onAction("skip_meeple")}
                className="px-3 py-1.5 rounded-[4px] bg-slate-700 hover:bg-slate-600 text-white font-mono text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" /> Skip Meeple
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Expandable Carcassonne Kingdom Map */}
      <div className="w-full bg-[#06131f] border-2 border-cyan-500/35 rounded-[6px] p-3 shadow-xl overflow-auto max-h-[650px]">
        <div
          className="grid gap-1 mx-auto w-fit"
          style={{
            gridTemplateColumns: `repeat(${cols.length}, minmax(68px, 82px))`,
          }}
        >
          {rows.map((r) =>
            cols.map((c) => {
              const k = `${r},${c}`;
              const tile = placed[k];
              const rots = slotMap.get(k);
              const matchesCurrentRot = Boolean(rots && rots.includes(rot));
              const matchesAnyRot = Boolean(rots && rots.length > 0);
              const isLast = lastKey === k;

              if (tile) {
                return (
                  <div
                    key={k}
                    className={`aspect-square rounded-[4px] overflow-hidden relative ${
                      isLast ? "ring-2 ring-cyan-400 shadow-lg" : "border border-slate-900"
                    }`}
                  >
                    <CarcassonneTile
                      tileId={tile.tile_id}
                      rot={tile.rot}
                      meeple={tile.meeple}
                      claimableFeatures={canInteract && phase === "place_meeple" && isLast ? boardState.claimable_features : undefined}
                      onClaimFeature={(fid) => onAction("place_meeple", { feature_id: fid })}
                    />
                  </div>
                );
              }

              if (matchesAnyRot) {
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleSlotClick(r, c)}
                    className={`aspect-square rounded-[4px] border-2 border-dashed flex flex-col items-center justify-center transition-all cursor-pointer ${
                      matchesCurrentRot
                        ? "bg-emerald-500/25 border-emerald-400 hover:bg-emerald-500/40 text-emerald-200"
                        : "bg-amber-500/15 border-amber-400/60 hover:bg-amber-500/30 text-amber-200"
                    }`}
                  >
                    <span className="font-mono text-[10px] font-black uppercase">
                      {matchesCurrentRot ? "Place" : "Fit ↻"}
                    </span>
                  </button>
                );
              }

              return (
                <div
                  key={k}
                  className="aspect-square rounded-[4px] bg-slate-950/30 border border-slate-900/40"
                />
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
