"use client";

import React, { useMemo, useState } from "react";
import { RotateCcw, RotateCw, Sparkles, RefreshCw, SkipForward, Trees, Compass } from "lucide-react";
import {
  CascadiaBoardState,
  CascColor,
  HABITATS,
  Habitat,
  HexTile,
  Wildlife,
  canPlaceWildlifeCoords,
  parseCoord,
  scoreAllPlayers,
  validTileCoords,
} from "../_lib/cascadiaEngine";

interface CascadiaBoardProps {
  boardState: CascadiaBoardState;
  currentTurn: CascColor | null;
  myColor?: CascColor | null;
  isMyTurn: boolean;
  playerNames?: Partial<Record<CascColor, string>>;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

export const CASC_COLOR_META: Record<
  CascColor,
  { label: string; bg: string; border: string; text: string; pill: string }
> = {
  RED: {
    label: "Redwood",
    bg: "bg-rose-500/20",
    border: "border-rose-500/50",
    text: "text-rose-300",
    pill: "bg-rose-600",
  },
  BLUE: {
    label: "Glacier",
    bg: "bg-sky-500/20",
    border: "border-sky-500/50",
    text: "text-sky-300",
    pill: "bg-sky-600",
  },
  GREEN: {
    label: "Cascade",
    bg: "bg-emerald-500/20",
    border: "border-emerald-500/50",
    text: "text-emerald-300",
    pill: "bg-emerald-600",
  },
  YELLOW: {
    label: "Meadow",
    bg: "bg-amber-500/20",
    border: "border-amber-500/50",
    text: "text-amber-300",
    pill: "bg-amber-600",
  },
};

const HABITAT_STYLE: Record<Habitat, { fill: string; stroke: string; short: string; label: string }> = {
  MOUNTAIN: { fill: "#64748b", stroke: "#cbd5e1", short: "M", label: "Mountain" },
  FOREST: { fill: "#15803d", stroke: "#4ade80", short: "F", label: "Forest" },
  PRAIRIE: { fill: "#ca8a04", stroke: "#fde047", short: "P", label: "Prairie" },
  WETLAND: { fill: "#4d7c0f", stroke: "#bef264", short: "W", label: "Wetland" },
  RIVER: { fill: "#0284c7", stroke: "#7dd3fc", short: "R", label: "River" },
};

const WILDLIFE_STYLE: Record<
  Wildlife,
  { fill: string; border: string; text: string; code: string; icon: string; name: string; rule: string }
> = {
  BEAR: {
    fill: "#7c2d12",
    border: "#fb923c",
    text: "#ffedd5",
    code: "B",
    icon: "🐻",
    name: "Bear",
    rule: "Exact pairs (size 2): 1/2/3/4+ pairs = 4/11/19/27 pts",
  },
  ELK: {
    fill: "#854d0e",
    border: "#facc15",
    text: "#fef9c3",
    code: "E",
    icon: "🦌",
    name: "Elk",
    rule: "Contiguous herds: 1=2, 2=5, 3=9, 4+=13 pts",
  },
  SALMON: {
    fill: "#9f1239",
    border: "#fb7185",
    text: "#ffe4e6",
    code: "S",
    icon: "🐟",
    name: "Salmon",
    rule: "Runs (no tile has >2 adj Salmon): 1=2, 2=5, 3=8, 4=12, 5+=16 pts",
  },
  HAWK: {
    fill: "#075985",
    border: "#38bdf8",
    text: "#e0f2fe",
    code: "H",
    icon: "🦅",
    name: "Hawk",
    rule: "Solo isolated Hawks: 1..8 = 2/5/8/11/14/18/22/26 pts",
  },
  FOX: {
    fill: "#c2410c",
    border: "#fdba74",
    text: "#fff7ed",
    code: "F",
    icon: "🦊",
    name: "Fox",
    rule: "+1 pt per distinct adjacent non-Fox wildlife species",
  },
};

function hexVertices(cx: number, cy: number, r: number): Array<[number, number]> {
  const angles = [-90, -30, 30, 90, 150, 210];
  return angles.map((deg) => {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  });
}

function ptsString(pts: Array<[number, number]>): string {
  return pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
}

function axialToPixel(q: number, r: number, size: number): [number, number] {
  const x = size * Math.sqrt(3) * (q + r / 2);
  const y = size * 1.5 * r;
  return [x, y];
}

function HexTileSvg({
  cx,
  cy,
  radius,
  tile,
  rotOverride,
  highlight,
  hostHighlight,
  onClick,
  muted,
}: {
  cx: number;
  cy: number;
  radius: number;
  tile: Pick<HexTile, "habitats" | "allowed" | "keystone" | "rot" | "wildlife">;
  rotOverride?: number;
  highlight?: "selected" | "legal";
  hostHighlight?: boolean;
  onClick?: () => void;
  muted?: boolean;
}) {
  const verts = hexVertices(cx, cy, radius);
  const rot = (((rotOverride ?? tile.rot) || 0) % 6 + 6) % 6;

  // Pointy-top half-polygons matching edge_habitat() exactly:
  // edges 0,1,2 rotated by rot belong to habitats[0]; edges 3,4,5 belong to habitats[1]
  const rightHalfVerts = [0, 1, 2, 3].map((k) => verts[(k + rot) % 6]);
  const leftHalfVerts = [3, 4, 5, 0].map((k) => verts[(k + rot) % 6]);

  const h0 = HABITAT_STYLE[tile.habitats[0]];
  const h1 = HABITAT_STYLE[tile.habitats[1]];
  const isSingle = tile.habitats[0] === tile.habitats[1];

  const strokeColor = hostHighlight
    ? "#facc15"
    : highlight === "selected"
    ? "#34d399"
    : "#0f172a";

  return (
    <g
      onClick={onClick}
      className={onClick ? "cursor-pointer" : undefined}
      opacity={muted ? 0.65 : 1}
    >
      {isSingle ? (
        <polygon points={ptsString(verts)} fill={h0.fill} />
      ) : (
        <>
          <polygon points={ptsString(rightHalfVerts)} fill={h0.fill} />
          <polygon points={ptsString(leftHalfVerts)} fill={h1.fill} />
          <line
            x1={verts[rot % 6][0]}
            y1={verts[rot % 6][1]}
            x2={verts[(3 + rot) % 6][0]}
            y2={verts[(3 + rot) % 6][1]}
            stroke="rgba(15,23,42,0.55)"
            strokeWidth={1.2}
          />
        </>
      )}

      <polygon
        points={ptsString(verts)}
        fill="none"
        stroke={strokeColor}
        strokeWidth={hostHighlight ? 3.2 : highlight === "selected" ? 2.6 : 1.6}
      />

      {/* Habitat edge markers */}
      {!isSingle ? (
        <>
          <text
            x={((rightHalfVerts[1][0] + rightHalfVerts[2][0]) / 2) * 0.74 + cx * 0.26}
            y={((rightHalfVerts[1][1] + rightHalfVerts[2][1]) / 2) * 0.74 + cy * 0.26 + 3}
            textAnchor="middle"
            fontSize={8}
            fontWeight={700}
            fill="rgba(255,255,255,0.78)"
            pointerEvents="none"
          >
            {h0.short}
          </text>
          <text
            x={((leftHalfVerts[1][0] + leftHalfVerts[2][0]) / 2) * 0.74 + cx * 0.26}
            y={((leftHalfVerts[1][1] + leftHalfVerts[2][1]) / 2) * 0.74 + cy * 0.26 + 3}
            textAnchor="middle"
            fontSize={8}
            fontWeight={700}
            fill="rgba(255,255,255,0.78)"
            pointerEvents="none"
          >
            {h1.short}
          </text>
        </>
      ) : (
        <text
          x={cx}
          y={cy - radius * 0.62}
          textAnchor="middle"
          fontSize={8.5}
          fontWeight={700}
          fill="rgba(255,255,255,0.75)"
          pointerEvents="none"
        >
          {h0.short}
        </text>
      )}

      {/* Keystone pinecone badge */}
      {tile.keystone && (
        <g pointerEvents="none">
          <circle
            cx={cx}
            cy={cy + radius * 0.63}
            r={6.5}
            fill="#0f172a"
            stroke="#fbbf24"
            strokeWidth={1.2}
          />
          <text x={cx} y={cy + radius * 0.63 + 2.8} textAnchor="middle" fontSize={7.5} fill="#fbbf24">
            ★
          </text>
        </g>
      )}

      {/* Placed wildlife token OR allowed animal sockets */}
      {tile.wildlife ? (
        <g pointerEvents="none">
          <circle
            cx={cx}
            cy={cy}
            r={radius * 0.43}
            fill={WILDLIFE_STYLE[tile.wildlife].fill}
            stroke={WILDLIFE_STYLE[tile.wildlife].border}
            strokeWidth={2}
          />
          <text
            x={cx}
            y={cy + 3.5}
            textAnchor="middle"
            fontSize={12.5}
            fontWeight={700}
            fill={WILDLIFE_STYLE[tile.wildlife].text}
          >
            {WILDLIFE_STYLE[tile.wildlife].icon}
          </text>
        </g>
      ) : (
        <g pointerEvents="none">
          {tile.allowed.map((w, idx) => {
            const spacing = 14;
            const sx = cx + (idx - (tile.allowed.length - 1) / 2) * spacing;
            const sy = cy;
            const ws = WILDLIFE_STYLE[w];
            return (
              <g key={w}>
                <circle
                  cx={sx}
                  cy={sy}
                  r={6.4}
                  fill="rgba(15,23,42,0.85)"
                  stroke={ws.border}
                  strokeWidth={1.3}
                />
                <text x={sx} y={sy + 2.8} textAnchor="middle" fontSize={7.5} fontWeight={800} fill={ws.text}>
                  {ws.code}
                </text>
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
}

export function CascadiaBoard({
  boardState,
  currentTurn,
  myColor,
  isMyTurn,
  playerNames,
  onAction,
}: CascadiaBoardProps) {
  const [selectedTileIdx, setSelectedTileIdx] = useState<number>(0);
  const [selectedWildIdx, setSelectedWildIdx] = useState<number>(0);
  const [mixWithToken, setMixWithToken] = useState<boolean>(false);
  const [tileRot, setTileRot] = useState<number>(0);
  const [viewedPlayer, setViewedPlayer] = useState<CascColor | null>(null);
  const [showScoringGuide, setShowScoringGuide] = useState<boolean>(true);

  const activeColor: CascColor = (currentTurn ?? boardState.turn_order[0]) as CascColor;
  const displayPlayer: CascColor =
    viewedPlayer && boardState.players[viewedPlayer]
      ? viewedPlayer
      : myColor && boardState.players[myColor] && !isMyTurn
      ? myColor
      : activeColor;

  const activeBoard = boardState.players[activeColor];
  const displayBoard = boardState.players[displayPlayer] ?? activeBoard;
  const activeTokens = activeBoard?.nature_tokens ?? 0;

  // Detect 3-of-a-kind overpopulation
  const overpopTriple = useMemo(() => {
    const counts: Partial<Record<Wildlife, number>> = {};
    boardState.market.forEach((m) => {
      if (m.wildlife) counts[m.wildlife] = (counts[m.wildlife] ?? 0) + 1;
    });
    return (Object.entries(counts).find(([, c]) => c === 3)?.[0] as Wildlife | undefined) ?? null;
  }, [boardState.market]);

  const effectiveWildIdx = mixWithToken && activeTokens >= 1 ? selectedWildIdx : selectedTileIdx;
  const selectedPairValid =
    !!boardState.market[selectedTileIdx]?.tile && !!boardState.market[effectiveWildIdx]?.wildlife;

  const liveScores = useMemo(
    () => boardState.final_scores ?? scoreAllPlayers(boardState),
    [boardState]
  );

  const legalTileCoords = useMemo(() => {
    if (!isMyTurn || boardState.phase !== "place_tile" || displayPlayer !== activeColor) return [];
    return validTileCoords(displayBoard.grid);
  }, [isMyTurn, boardState.phase, displayPlayer, activeColor, displayBoard.grid]);

  const hostableWildCoords = useMemo(() => {
    if (
      !isMyTurn ||
      boardState.phase !== "place_wildlife" ||
      !boardState.pending_wildlife ||
      displayPlayer !== activeColor
    ) {
      return new Set<string>();
    }
    return new Set(canPlaceWildlifeCoords(displayBoard.grid, boardState.pending_wildlife));
  }, [isMyTurn, boardState.phase, boardState.pending_wildlife, displayPlayer, activeColor, displayBoard.grid]);

  // Dynamic SVG bounding box around placed tiles + legal empty slots
  const HEX_R = 34;
  const { viewBox, placedPixels, legalPixels } = useMemo(() => {
    const placed: Array<{ key: string; q: number; r: number; cx: number; cy: number; tile: HexTile }> = [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    Object.entries(displayBoard.grid).forEach(([key, tile]) => {
      const [q, r] = parseCoord(key);
      const [cx, cy] = axialToPixel(q, r, HEX_R);
      placed.push({ key, q, r, cx, cy, tile });
      minX = Math.min(minX, cx);
      maxX = Math.max(maxX, cx);
      minY = Math.min(minY, cy);
      maxY = Math.max(maxY, cy);
    });

    const legal: Array<{ key: string; q: number; r: number; cx: number; cy: number }> = [];
    legalTileCoords.forEach(([q, r]) => {
      const [cx, cy] = axialToPixel(q, r, HEX_R);
      legal.push({ key: `${q},${r}`, q, r, cx, cy });
      minX = Math.min(minX, cx);
      maxX = Math.max(maxX, cx);
      minY = Math.min(minY, cy);
      maxY = Math.max(maxY, cy);
    });

    if (!Number.isFinite(minX)) {
      return { viewBox: "-140 -140 280 280", placedPixels: [], legalPixels: [] };
    }

    const pad = HEX_R * 1.45;
    const vb = `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(maxX - minX + pad * 2).toFixed(1)} ${(maxY - minY + pad * 2).toFixed(1)}`;
    return { viewBox: vb, placedPixels: placed, legalPixels: legal };
  }, [displayBoard.grid, legalTileCoords]);

  const handleSelectPair = (idx: number) => {
    setSelectedTileIdx(idx);
    if (!mixWithToken) {
      setSelectedWildIdx(idx);
    }
  };

  const handleDraftToCoord = (q: number, r: number) => {
    if (!isMyTurn || boardState.phase !== "place_tile" || !selectedPairValid) return;
    onAction("place_tile", {
      tile_idx: selectedTileIdx,
      wildlife_idx: effectiveWildIdx,
      q,
      r,
      rot: tileRot,
    });
  };

  const roundsRemaining = Math.ceil(boardState.turns_left / Math.max(1, boardState.turn_order.length));
  const selectedTile = boardState.market[selectedTileIdx]?.tile;

  return (
    <div className="space-y-4">
      {/* Top Status & Player Score Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 rounded-2xl bg-card/95 border border-emerald-500/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <Trees className="w-3.5 h-3.5" />
              {boardState.phase === "finished"
                ? "Final Ecosystem Scored"
                : isMyTurn
                ? boardState.phase === "place_tile"
                  ? "Step 1: Draft Tile + Wildlife & Click Dashed Hex"
                  : `Step 2: Place ${boardState.pending_wildlife ?? "Wildlife"} on Highlighted Hex`
                : `Waiting for ${playerNames?.[activeColor] ?? activeColor}`}
            </div>
            <div className="text-xs text-muted-foreground mt-1 flex flex-wrap items-center gap-3">
              <span>
                Deck: <strong className="text-white">{boardState.tile_deck.length}</strong>
              </span>
              <span>
                Bag: <strong className="text-white">{boardState.wildlife_bag.length}</strong>
              </span>
              <span>
                Rounds left: <strong className="text-emerald-700 dark:text-emerald-300">{roundsRemaining}</strong>
              </span>
              {isMyTurn && (
                <span>
                  Your 🌲 Tokens: <strong className="text-amber-600 dark:text-amber-300">{activeTokens}</strong>
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowScoringGuide((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-surface-hover text-foreground text-xs font-semibold border border-border flex items-center gap-1.5"
          >
            <Compass className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            {showScoringGuide ? "Hide Guide" : "Scoring Guide"}
          </button>
        </div>

        {/* Player Score Tabs */}
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {boardState.turn_order.map((c) => {
            const meta = CASC_COLOR_META[c];
            const pb = boardState.players[c];
            const sc = liveScores[c];
            const isViewing = displayPlayer === c;
            const isTurn = currentTurn === c && boardState.phase !== "finished";
            return (
              <button
                key={c}
                type="button"
                onClick={() => setViewedPlayer(c)}
                className={`rounded-xl p-2.5 text-left border transition-all ${
                  isViewing
                    ? `${meta.bg} ${meta.border} ring-2 ring-emerald-400/70`
                    : "bg-card/90 border-border hover:border-border-strong"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-xs font-extrabold truncate ${meta.text}`}>
                    {playerNames?.[c] ?? c}
                  </span>
                  {isTurn && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  )}
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>
                    Pts <strong className="text-white">{sc?.total ?? 0}</strong>
                  </span>
                  <span>
                    🌲 <strong className="text-amber-600 dark:text-amber-300">{pb?.nature_tokens ?? 0}</strong>
                  </span>
                  <span className="text-muted-foreground">{Object.keys(pb?.grid ?? {}).length} hex</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Finished Banner / Detailed Final Breakdown */}
      {boardState.phase === "finished" && boardState.final_scores && (
        <div className="rounded-2xl bg-card/95 border border-amber-500/40 p-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-lg font-extrabold text-amber-600 dark:text-amber-300">
              🏆 {playerNames?.[boardState.winner as CascColor] ?? boardState.winner} Wins Cascadia!
            </h3>
            <span className="text-xs text-muted-foreground">
              Includes Wildlife Cards (A), Longest Habitat Corridors, Majority Bonuses & Nature Tokens
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-foreground border-collapse">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-1.5 pr-3">Player</th>
                  <th className="py-1.5 px-2">🐻 Bear</th>
                  <th className="py-1.5 px-2">🦌 Elk</th>
                  <th className="py-1.5 px-2">🐟 Salmon</th>
                  <th className="py-1.5 px-2">🦅 Hawk</th>
                  <th className="py-1.5 px-2">🦊 Fox</th>
                  <th className="py-1.5 px-2">Corridors</th>
                  <th className="py-1.5 px-2">Majority</th>
                  <th className="py-1.5 px-2">🌲 Tokens</th>
                  <th className="py-1.5 pl-2 font-bold text-heading">Total</th>
                </tr>
              </thead>
              <tbody>
                {boardState.turn_order.map((c) => {
                  const s = boardState.final_scores![c];
                  return (
                    <tr
                      key={c}
                      className={`border-b border-slate-800/70 ${
                        boardState.winner === c ? "bg-amber-500/10 font-bold" : ""
                      }`}
                    >
                      <td className={`py-2 pr-3 ${CASC_COLOR_META[c].text}`}>
                        {playerNames?.[c] ?? c}
                      </td>
                      <td className="py-2 px-2">{s.wildlife_breakdown.BEAR}</td>
                      <td className="py-2 px-2">{s.wildlife_breakdown.ELK}</td>
                      <td className="py-2 px-2">{s.wildlife_breakdown.SALMON}</td>
                      <td className="py-2 px-2">{s.wildlife_breakdown.HAWK}</td>
                      <td className="py-2 px-2">{s.wildlife_breakdown.FOX}</td>
                      <td className="py-2 px-2">{s.habitats}</td>
                      <td className="py-2 px-2">{s.majority_bonus}</td>
                      <td className="py-2 px-2 text-amber-600 dark:text-amber-300">{s.tokens}</td>
                      <td className="py-2 pl-2 text-emerald-700 dark:text-emerald-300 text-sm">{s.total}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Main Layout: Market Sidebar + Hex Ecosystem */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Market & Drafting Controls */}
        <div className="lg:col-span-4 rounded-2xl bg-card/95 border border-border p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-heading">
              Cascadia Market
            </h3>
            {isMyTurn && boardState.phase === "place_tile" && activeTokens >= 1 && (
              <button
                type="button"
                onClick={() => {
                  const next = !mixWithToken;
                  setMixWithToken(next);
                  if (!next) setSelectedWildIdx(selectedTileIdx);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 transition-all ${
                  mixWithToken
                    ? "bg-amber-500/20 border-amber-400 text-amber-200"
                    : "bg-pill-bg border-pill-border text-muted-foreground hover:border-amber-400/60"
                }`}
              >
                <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                {mixWithToken ? "Mixing Slots (-1 🌲)" : "Mix Any Slot (1 🌲)"}
              </button>
            )}
          </div>

          {/* 4 Market Pairs */}
          <div className="grid grid-cols-2 gap-2.5">
            {boardState.market.map((slot, idx) => {
              const isTileSelected = selectedTileIdx === idx && boardState.phase === "place_tile";
              const isWildSelected = effectiveWildIdx === idx && boardState.phase === "place_tile";
              return (
                <div
                  key={idx}
                  onClick={() => handleSelectPair(idx)}
                  className={`rounded-xl p-2 border transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                    isTileSelected
                      ? "bg-emerald-500/15 border-emerald-400 shadow-lg shadow-emerald-500/10"
                      : "bg-card/90 border-border hover:border-slate-600"
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                    <span>Pair #{idx + 1}</span>
                    {isTileSelected && <span className="text-emerald-700 dark:text-emerald-300">TILE</span>}
                  </div>

                  {slot.tile ? (
                    <svg width="76" height="72" viewBox="-40 -38 80 76">
                      <HexTileSvg
                        cx={0}
                        cy={0}
                        radius={32}
                        tile={{ ...slot.tile, rot: isTileSelected ? tileRot : 0, wildlife: null }}
                        highlight={isTileSelected ? "selected" : undefined}
                      />
                    </svg>
                  ) : (
                    <div className="h-[72px] flex items-center justify-center text-xs text-slate-500">
                      Empty
                    </div>
                  )}

                  {slot.wildlife ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (mixWithToken && activeTokens >= 1) {
                          setSelectedWildIdx(idx);
                        } else {
                          handleSelectPair(idx);
                        }
                      }}
                      className={`w-full rounded-lg py-1 px-2 border flex items-center justify-center gap-1.5 text-xs font-bold transition-all ${
                        isWildSelected
                          ? "bg-amber-500/20 border-amber-400 text-amber-100"
                          : "bg-surface-subtle border-border text-foreground hover:border-slate-500"
                      }`}
                    >
                      <span>{WILDLIFE_STYLE[slot.wildlife].icon}</span>
                      <span>{WILDLIFE_STYLE[slot.wildlife].name}</span>
                    </button>
                  ) : (
                    <div className="text-[11px] text-slate-500 py-1">No wildlife</div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Rotation + Token / Overpopulation Controls */}
          {isMyTurn && boardState.phase === "place_tile" && (
            <div className="space-y-2.5 pt-1 border-t border-border">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  Tile Rotation ({tileRot * 60}°):
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTileRot((r) => (r + 5) % 6)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold border border-border flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> -60°
                  </button>
                  <button
                    type="button"
                    onClick={() => setTileRot((r) => (r + 1) % 6)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold border border-border flex items-center gap-1"
                  >
                    <RotateCw className="w-3.5 h-3.5" /> +60°
                  </button>
                </div>
              </div>

              {selectedTile && (
                <div className="text-[11px] text-muted-foreground bg-card/90 border border-border rounded-lg px-2.5 py-1.5">
                  Selected:{" "}
                  <strong className="text-white">
                    {selectedTile.keystone ? "★ Keystone " : ""}
                    {selectedTile.habitats.map((h) => HABITAT_STYLE[h].label).join(" / ")}
                  </strong>{" "}
                  +{" "}
                  <strong className="text-amber-600 dark:text-amber-300">
                    {boardState.market[effectiveWildIdx]?.wildlife ?? "—"}
                  </strong>
                  {mixWithToken && effectiveWildIdx !== selectedTileIdx && " (costs 1 🌲)"}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {overpopTriple && !boardState.overpop_used_this_turn && (
                  <button
                    type="button"
                    onClick={() => onAction("clear_overpop", {})}
                    className="flex-1 py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Clear 3× {WILDLIFE_STYLE[overpopTriple].name}
                  </button>
                )}

                {activeTokens >= 1 && (
                  <button
                    type="button"
                    onClick={() => onAction("spend_token_wipe", {})}
                    className="flex-1 py-2 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Wipe All 4 (1 🌲)
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Place Wildlife Prompt */}
          {isMyTurn && boardState.phase === "place_wildlife" && boardState.pending_wildlife && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/50 p-3 space-y-2">
              <div className="text-xs font-bold text-amber-200 flex items-center gap-2">
                <span className="text-base">{WILDLIFE_STYLE[boardState.pending_wildlife].icon}</span>
                Click a gold-ringed hex on your Ecosystem to place{" "}
                {WILDLIFE_STYLE[boardState.pending_wildlife].name}.
              </div>
              <button
                type="button"
                onClick={() => onAction("skip_wildlife", {})}
                className="w-full py-2 rounded-xl bg-card hover:bg-surface-hover border border-border text-foreground text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <SkipForward className="w-3.5 h-3.5" /> Return {WILDLIFE_STYLE[boardState.pending_wildlife].name} to Bag
              </button>
            </div>
          )}

          {/* Habitat Corridor Summary for Viewed Player */}
          <div className="rounded-xl bg-card/80 border border-border p-3 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {playerNames?.[displayPlayer] ?? displayPlayer} Longest Corridors
            </div>
            <div className="grid grid-cols-5 gap-1 text-center">
              {HABITATS.map((h) => (
                <div key={h} className="rounded-lg bg-surface-subtle border border-border py-1.5 px-1">
                  <div
                    className="w-2.5 h-2.5 rounded-full mx-auto mb-1"
                    style={{ backgroundColor: HABITAT_STYLE[h].fill }}
                  />
                  <div className="text-[10px] text-muted-foreground">{HABITAT_STYLE[h].short}</div>
                  <div className="text-xs font-extrabold text-white">
                    {liveScores[displayPlayer]?.habitat_lengths[h] ?? 0}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Interactive Hex Ecosystem */}
        <div className="lg:col-span-8 rounded-2xl bg-card border border-emerald-500/25 p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-heading flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-[11px] text-white ${CASC_COLOR_META[displayPlayer].pill}`}>
                  {playerNames?.[displayPlayer] ?? displayPlayer}
                </span>
                Ecosystem ({Object.keys(displayBoard.grid).length} tiles)
              </h3>
              {displayPlayer !== activeColor && isMyTurn && (
                <button
                  type="button"
                  onClick={() => setViewedPlayer(activeColor)}
                  className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline mt-0.5"
                >
                  Switch back to your active Ecosystem ({activeColor})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
              {HABITATS.map((h) => (
                <span key={h} className="flex items-center gap-1">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block"
                    style={{ backgroundColor: HABITAT_STYLE[h].fill }}
                  />
                  {HABITAT_STYLE[h].label}
                </span>
              ))}
            </div>
          </div>

          <div className="w-full rounded-xl bg-gradient-to-b from-slate-950/90 to-[#061522] border border-slate-800/80 overflow-hidden">
            <svg
              viewBox={viewBox}
              className="w-full h-[380px] sm:h-[460px] select-none"
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Legal placement empty slots */}
              {legalPixels.map(({ key, q, r, cx, cy }) => {
                const verts = hexVertices(cx, cy, HEX_R - 2);
                return (
                  <g
                    key={`legal-${key}`}
                    onClick={() => handleDraftToCoord(q, r)}
                    className="cursor-pointer group"
                  >
                    <polygon
                      points={ptsString(verts)}
                      fill="rgba(16,185,129,0.10)"
                      stroke="#34d399"
                      strokeDasharray="4 3"
                      strokeWidth={1.6}
                    />
                    <text
                      x={cx}
                      y={cy + 4}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={700}
                      fill="#6ee7b7"
                    >
                      +
                    </text>
                  </g>
                );
              })}

              {/* Placed habitat tiles */}
              {placedPixels.map(({ key, q, r, cx, cy, tile }) => {
                const isHost = hostableWildCoords.has(key);
                return (
                  <HexTileSvg
                    key={key}
                    cx={cx}
                    cy={cy}
                    radius={HEX_R - 1}
                    tile={tile}
                    hostHighlight={isHost}
                    onClick={isHost ? () => onAction("place_wildlife", { q, r }) : undefined}
                  />
                );
              })}
            </svg>
          </div>

          {/* Wildlife Scoring Reference (Card Set A) */}
          {showScoringGuide && (
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-1">
              {(Object.keys(WILDLIFE_STYLE) as Wildlife[]).map((w) => {
                const st = WILDLIFE_STYLE[w];
                return (
                  <div
                    key={w}
                    className="rounded-xl bg-card/90 border border-border p-2 text-[11px] leading-snug"
                  >
                    <div className="font-bold text-heading flex items-center justify-between">
                      <span>
                        {st.icon} {st.name}
                      </span>
                      <span className="text-emerald-700 dark:text-emerald-300">
                        {liveScores[displayPlayer]?.wildlife_breakdown[w] ?? 0}p
                      </span>
                    </div>
                    <p className="text-muted-foreground mt-0.5 text-[10px]">{st.rule}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
