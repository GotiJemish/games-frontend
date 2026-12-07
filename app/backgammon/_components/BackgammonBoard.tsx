"use client";

import React, { useMemo, useState } from "react";
import { BgBoardState, BgColor, getLegalMoves, pipCount } from "../_lib/backgammonEngine";
import { Dices } from "lucide-react";

interface BackgammonBoardProps {
  boardState: BgBoardState;
  currentTurn: BgColor | null;
  playerNames: Record<string, string>;
  canInteract: boolean;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

// 920 x 540 crisp SVG coordinate layout
// Left Frame: 24..384 (pts 12..17 top, 11..6 bottom)
// Center Bar: 384..444 (width 60)
// Right Inner Field: 444..804 (pts 18..23 top Black home, pts 5..0 bottom White home)
// Bear-Off Tray: 822..900
const PT_WIDTH = 60;
const BAR_X = 384;
const BAR_W = 60;
const OFF_X = 824;
const OFF_W = 74;

function pointXCenter(pt: number): number {
  if (pt >= 12 && pt <= 17) return 24 + (pt - 12) * PT_WIDTH + PT_WIDTH / 2;
  if (pt >= 18 && pt <= 23) return BAR_X + BAR_W + (pt - 18) * PT_WIDTH + PT_WIDTH / 2;
  if (pt >= 6 && pt <= 11) return 24 + (11 - pt) * PT_WIDTH + PT_WIDTH / 2;
  // 0..5 bottom right (5 is next to bar, 0 is far right)
  return BAR_X + BAR_W + (5 - pt) * PT_WIDTH + PT_WIDTH / 2;
}

function isTopRow(pt: number): boolean {
  return pt >= 12;
}

export function BackgammonBoard({
  boardState,
  currentTurn,
  playerNames,
  canInteract,
  onAction,
}: BackgammonBoardProps) {
  const [selectedSrc, setSelectedSrc] = useState<number | null>(null);

  const phase = boardState.phase;
  const legalMoves = useMemo(() => {
    if (!canInteract || !currentTurn || phase !== "move") return [];
    return getLegalMoves(boardState, currentTurn);
  }, [boardState, currentTurn, canInteract, phase]);

  // Auto-require bar source when bar > 0 and legal moves start from -1
  const hasBarForced = useMemo(
    () => Boolean(currentTurn && boardState.bar[currentTurn] > 0 && legalMoves.some((m) => m.from_pt === -1)),
    [currentTurn, boardState.bar, legalMoves]
  );

  const effectiveSrc = useMemo(() => {
    if (!canInteract || !currentTurn || phase !== "move") return null;
    if (hasBarForced) return -1;
    if (selectedSrc !== null && legalMoves.some((m) => m.from_pt === selectedSrc)) {
      return selectedSrc;
    }
    return null;
  }, [canInteract, currentTurn, phase, hasBarForced, selectedSrc, legalMoves]);

  const validDestinations = useMemo(() => {
    const map = new Map<number, number[]>(); // to_pt -> dice options
    if (effectiveSrc === null) return map;
    for (const mv of legalMoves) {
      if (mv.from_pt === effectiveSrc) {
        const list = map.get(mv.to_pt) || [];
        if (!list.includes(mv.die)) list.push(mv.die);
        map.set(mv.to_pt, list);
      }
    }
    return map;
  }, [legalMoves, effectiveSrc]);

  const movableSources = useMemo(() => new Set(legalMoves.map((m) => m.from_pt)), [legalMoves]);

  const handlePointClick = (pt: number) => {
    if (!canInteract || !currentTurn || phase !== "move") return;
    if (effectiveSrc !== null && validDestinations.has(pt)) {
      const diceOpts = validDestinations.get(pt)!;
      onAction("move_checker", { from_pt: effectiveSrc, to_pt: pt, die: diceOpts[0] });
      setSelectedSrc(null);
      return;
    }
    if (movableSources.has(pt)) {
      setSelectedSrc(effectiveSrc === pt ? null : pt);
    }
  };

  const handleBearOffClick = () => {
    if (!canInteract || !currentTurn || phase !== "move" || effectiveSrc === null) return;
    if (validDestinations.has(24)) {
      const diceOpts = validDestinations.get(24)!;
      onAction("move_checker", { from_pt: effectiveSrc, to_pt: 24, die: diceOpts[0] });
      setSelectedSrc(null);
    }
  };

  const whitePips = pipCount(boardState, "WHITE");
  const blackPips = pipCount(boardState, "BLACK");

  // Compute remaining dice badges (show rolled pair; fade spent values)
  const diceDisplay = useMemo(() => {
    if (!boardState.dice.length) return [];
    const pool = [...boardState.dice_left];
    const full = boardState.dice[0] === boardState.dice[1]
      ? [boardState.dice[0], boardState.dice[0], boardState.dice[0], boardState.dice[0]]
      : boardState.dice;
    return full.map((val, idx) => {
      const pIdx = pool.indexOf(val);
      const active = pIdx !== -1;
      if (active) pool.splice(pIdx, 1);
      return { id: idx, val, active };
    });
  }, [boardState.dice, boardState.dice_left]);

  return (
    <div className="w-full flex flex-col gap-3.5 select-none">
      {/* Turn & Dice Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[5px] surface-3d-inset">
        <div className="flex items-center gap-2.5">
          {currentTurn && (
            <span
              className={`w-3.5 h-3.5 rounded-full border ${
                currentTurn === "WHITE" ? "bg-amber-50 border-amber-400" : "bg-slate-900 border-cyan-400"
              }`}
            />
          )}
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-cyan-100">
            {boardState.winner
              ? `${playerNames[boardState.winner] || boardState.winner} Wins (${boardState.win_type || "Single"})!`
              : phase === "roll"
                ? `${playerNames[currentTurn!] || currentTurn} • Roll 2 Dice`
                : hasBarForced
                  ? `${playerNames[currentTurn!] || currentTurn} • Re-enter Checker from BAR`
                  : `${playerNames[currentTurn!] || currentTurn} • Select Checker & Target Point`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Dice Badges */}
          {diceDisplay.length > 0 && (
            <div className="flex items-center gap-1.5">
              {diceDisplay.map((d) => (
                <div
                  key={d.id}
                  className={`w-8 h-8 rounded-[5px] border-2 font-mono text-sm font-black flex items-center justify-center transition-all ${
                    d.active
                      ? "bg-amber-400 text-slate-950 border-amber-200 shadow-md scale-105"
                      : "bg-slate-800/60 text-slate-500 border-slate-700 opacity-45"
                  }`}
                >
                  {d.val}
                </div>
              ))}
            </div>
          )}

          {canInteract && phase === "roll" && (
            <button
              type="button"
              onClick={() => onAction("roll_dice")}
              className="px-4 py-1.5 rounded-[4px] bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer btn-3d"
            >
              <Dices className="w-4 h-4" /> Roll Dice
            </button>
          )}
        </div>
      </div>

      {/* Pip Counter Ribbon */}
      <div className="grid grid-cols-2 gap-2 text-xs font-mono">
        <div className="px-3 py-2 rounded-[5px] bg-[#081122] border border-amber-500/30 flex items-center justify-between text-amber-100">
          <span className="font-bold">WHITE (Moves Counter-Clockwise → Bottom Right)</span>
          <span className="font-black text-amber-400">PIP {whitePips} • OFF {boardState.off.WHITE}/15</span>
        </div>
        <div className="px-3 py-2 rounded-[5px] bg-[#081122] border border-cyan-500/30 flex items-center justify-between text-cyan-100">
          <span className="font-bold">BLACK (Moves Clockwise → Top Right)</span>
          <span className="font-black text-cyan-400">PIP {blackPips} • OFF {boardState.off.BLACK}/15</span>
        </div>
      </div>

      {/* Classic Backgammon SVG Board */}
      <div className="bg-[#1b120b] border-2 border-amber-700/50 rounded-[8px] p-2 shadow-2xl overflow-hidden">
        <svg viewBox="0 0 920 540" className="w-full h-auto block rounded-[4px]">
          {/* Outer Wood Frame */}
          <rect x="0" y="0" width="920" height="540" rx="6" fill="#2c1a0e" />

          {/* Left Outer & Right Inner Playing Felt */}
          <rect x="24" y="24" width="360" height="492" fill="#0d2621" stroke="#5c3a21" strokeWidth="2" />
          <rect x={BAR_X + BAR_W} y="24" width="360" height="492" fill="#0d2621" stroke="#5c3a21" strokeWidth="2" />

          {/* Center Bar */}
          <rect x={BAR_X} y="24" width={BAR_W} height="492" fill="#3b2313" stroke="#5c3a21" strokeWidth="2" />
          <text x={BAR_X + BAR_W / 2} y="274" textAnchor="middle" fill="#a87c52" fontSize="11" fontWeight="900" fontFamily="monospace">
            BAR
          </text>

          {/* Bear-Off Tray (Right Side) */}
          <g onClick={handleBearOffClick} className={validDestinations.has(24) ? "cursor-pointer" : undefined}>
            <rect
              x={OFF_X}
              y="24"
              width={OFF_W}
              height="232"
              rx="4"
              fill={validDestinations.has(24) && currentTurn === "BLACK" ? "rgba(34, 211, 238, 0.25)" : "#160d07"}
              stroke={validDestinations.has(24) && currentTurn === "BLACK" ? "#22d3ee" : "#5c3a21"}
              strokeWidth={validDestinations.has(24) && currentTurn === "BLACK" ? 3 : 2}
            />
            <rect
              x={OFF_X}
              y="284"
              width={OFF_W}
              height="232"
              rx="4"
              fill={validDestinations.has(24) && currentTurn === "WHITE" ? "rgba(250, 204, 21, 0.25)" : "#160d07"}
              stroke={validDestinations.has(24) && currentTurn === "WHITE" ? "#facc15" : "#5c3a21"}
              strokeWidth={validDestinations.has(24) && currentTurn === "WHITE" ? 3 : 2}
            />
            <text x={OFF_X + OFF_W / 2} y="44" textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="800" fontFamily="monospace">
              BLACK OFF
            </text>
            <text x={OFF_X + OFF_W / 2} y="304" textAnchor="middle" fill="#fbbf24" fontSize="9" fontWeight="800" fontFamily="monospace">
              WHITE OFF
            </text>
            {/* Draw borne-off stacked chips */}
            {Array.from({ length: boardState.off.BLACK }).map((_, idx) => (
              <rect
                key={`off-b-${idx}`}
                x={OFF_X + 12}
                y={58 + idx * 12}
                width={OFF_W - 24}
                height="9"
                rx="3"
                fill="#1e293b"
                stroke="#38bdf8"
                strokeWidth="1"
              />
            ))}
            {Array.from({ length: boardState.off.WHITE }).map((_, idx) => (
              <rect
                key={`off-w-${idx}`}
                x={OFF_X + 12}
                y={500 - idx * 12}
                width={OFF_W - 24}
                height="9"
                rx="3"
                fill="#fef3c7"
                stroke="#d97706"
                strokeWidth="1"
              />
            ))}
          </g>

          {/* 24 Alternating Triangular Points + Checkers */}
          {Array.from({ length: 24 }).map((_, pt) => {
            const top = isTopRow(pt);
            const cx = pointXCenter(pt);
            const xLeft = cx - PT_WIDTH / 2;
            const xRight = cx + PT_WIDTH / 2;
            const yBase = top ? 24 : 516;
            const yTip = top ? 236 : 304;
            const isLight = pt % 2 === 0;
            const val = boardState.points[pt];
            const count = Math.abs(val);
            const owner: BgColor | null = val > 0 ? "WHITE" : val < 0 ? "BLACK" : null;

            const isSrc = effectiveSrc === pt;
            const isMovable = canInteract && movableSources.has(pt);
            const isDest = validDestinations.has(pt);

            const polyFill = isDest
              ? "rgba(250, 204, 21, 0.35)"
              : isSrc
                ? "rgba(34, 211, 238, 0.35)"
                : isLight
                  ? "#b45309"
                  : "#1e293b";

            const checkerMaxRender = Math.min(5, count);
            const spacing = count > 5 ? 34 : 38;

            return (
              <g
                key={`pt-${pt}`}
                onClick={() => handlePointClick(pt)}
                className={isDest || isMovable ? "cursor-pointer" : undefined}
              >
                <polygon
                  points={`${xLeft},${yBase} ${xRight},${yBase} ${cx},${yTip}`}
                  fill={polyFill}
                  stroke={isDest ? "#facc15" : isSrc ? "#22d3ee" : "#091513"}
                  strokeWidth={isDest || isSrc ? 2.5 : 1}
                />

                {/* Point number label along frame */}
                <text
                  x={cx}
                  y={top ? 16 : 534}
                  textAnchor="middle"
                  fill={isDest ? "#facc15" : "#a88b6d"}
                  fontSize="9"
                  fontWeight="800"
                  fontFamily="monospace"
                >
                  {pt + 1}
                </text>

                {/* Target halo at tip if valid destination */}
                {isDest && (
                  <circle cx={cx} cy={top ? yTip + 14 : yTip - 14} r="7" fill="#facc15" />
                )}

                {/* Checkers on this point */}
                {owner &&
                  Array.from({ length: checkerMaxRender }).map((__, idx) => {
                    const cy = top ? 46 + idx * spacing : 494 - idx * spacing;
                    const isTopChecker = idx === checkerMaxRender - 1;
                    return (
                      <g key={`chk-${pt}-${idx}`}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r="20"
                          fill={owner === "WHITE" ? "#f8fafc" : "#0f172a"}
                          stroke={
                            isTopChecker && isSrc
                              ? "#22d3ee"
                              : isTopChecker && isMovable
                                ? "#facc15"
                                : owner === "WHITE"
                                  ? "#b45309"
                                  : "#475569"
                          }
                          strokeWidth={isTopChecker && (isSrc || isMovable) ? 3 : 2}
                        />
                        <circle
                          cx={cx}
                          cy={cy}
                          r="14"
                          fill="none"
                          stroke={owner === "WHITE" ? "#cbd5e1" : "#334155"}
                          strokeWidth="1.2"
                        />
                        {isTopChecker && count > 5 && (
                          <text
                            x={cx}
                            y={cy + 4}
                            textAnchor="middle"
                            fill={owner === "WHITE" ? "#0f172a" : "#f8fafc"}
                            fontSize="12"
                            fontWeight="900"
                            fontFamily="monospace"
                          >
                            {count}
                          </text>
                        )}
                      </g>
                    );
                  })}
              </g>
            );
          })}

          {/* Bar Checkers */}
          {boardState.bar.WHITE > 0 && (
            <g>
              <circle
                cx={BAR_X + BAR_W / 2}
                cy="210"
                r="20"
                fill="#f8fafc"
                stroke={effectiveSrc === -1 && currentTurn === "WHITE" ? "#22d3ee" : "#b45309"}
                strokeWidth="3"
              />
              {boardState.bar.WHITE > 1 && (
                <text x={BAR_X + BAR_W / 2} y="214" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="900" fontFamily="monospace">
                  {boardState.bar.WHITE}
                </text>
              )}
            </g>
          )}
          {boardState.bar.BLACK > 0 && (
            <g>
              <circle
                cx={BAR_X + BAR_W / 2}
                cy="330"
                r="20"
                fill="#0f172a"
                stroke={effectiveSrc === -1 && currentTurn === "BLACK" ? "#22d3ee" : "#475569"}
                strokeWidth="3"
              />
              {boardState.bar.BLACK > 1 && (
                <text x={BAR_X + BAR_W / 2} y="334" textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="900" fontFamily="monospace">
                  {boardState.bar.BLACK}
                </text>
              )}
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
