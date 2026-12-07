"use client";

import React, { useMemo, useState } from "react";
import {
  CATAN_TOPOLOGY,
  COLOR_STYLES,
  CatanBoardState,
  CatanColor,
  RESOURCE_META,
  RESOURCES,
  ResourceType,
  canBuildRoad,
  canBuildSettlement,
  canPlaceSettlementSetup,
  getPlayerTradeRate,
} from "../_lib/catanEngine";
import { Dices, Shield, Sparkles, ArrowRightLeft } from "lucide-react";

export type BuildMode = "none" | "road" | "settlement" | "city";

interface CatanBoardProps {
  boardState: CatanBoardState;
  currentTurn: CatanColor | null;
  activeColor: CatanColor | null;
  playerNames: Record<string, string>;
  canInteract: boolean;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

const HEX_RADIUS = 58;

function hexPolygonPoints(cx: number, cy: number, r = HEX_RADIUS): string {
  const pts: string[] = [];
  for (let k = 0; k < 6; k++) {
    const ang = ((60 * k + 30) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(ang)).toFixed(1)},${(cy + r * Math.sin(ang)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function pipDots(num: number): number {
  return 6 - Math.abs(7 - num);
}

export function CatanBoard({
  boardState,
  currentTurn,
  activeColor,
  playerNames,
  canInteract,
  onAction,
}: CatanBoardProps) {
  const [buildMode, setBuildMode] = useState<BuildMode>("none");
  const [giveRes, setGiveRes] = useState<ResourceType>("wood");
  const [getRes, setGetRes] = useState<ResourceType>("brick");
  const [yopR1, setYopR1] = useState<ResourceType>("ore");
  const [yopR2, setYopR2] = useState<ResourceType>("wheat");
  const [monoRes, setMonoRes] = useState<ResourceType>("ore");
  const [showDevPanel, setShowDevPanel] = useState(false);

  const phase = boardState.phase;
  const viewColor = activeColor ?? currentTurn ?? boardState.turn_order[0];
  const myState = boardState.players[viewColor];
  const res = myState?.resources ?? { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };

  const effectiveMode: BuildMode = useMemo(() => {
    if (!canInteract || !currentTurn) return "none";
    if (phase === "setup_settlement") return "settlement";
    if (phase === "setup_road" || boardState.free_roads_left > 0) return "road";
    if (phase === "main") return buildMode;
    return "none";
  }, [canInteract, currentTurn, phase, boardState.free_roads_left, buildMode]);

  const legalVertices = useMemo(() => {
    const set = new Set<number>();
    if (!canInteract || !currentTurn) return set;
    if (effectiveMode === "settlement") {
      for (const v of CATAN_TOPOLOGY.vertices) {
        if (phase === "setup_settlement" ? canPlaceSettlementSetup(boardState, v.id) : canBuildSettlement(boardState, currentTurn, v.id)) {
          set.add(v.id);
        }
      }
    } else if (effectiveMode === "city") {
      for (const [vStr, s] of Object.entries(boardState.settlements)) {
        if (s.color === currentTurn && s.type === "settlement") set.add(Number(vStr));
      }
    }
    return set;
  }, [canInteract, currentTurn, effectiveMode, phase, boardState]);

  const legalEdges = useMemo(() => {
    const set = new Set<number>();
    if (!canInteract || !currentTurn || effectiveMode !== "road") return set;
    const touchV = phase === "setup_road" ? boardState.pending_setup_vertex : null;
    for (const e of CATAN_TOPOLOGY.edges) {
      if (canBuildRoad(boardState, currentTurn, e.id, touchV)) set.add(e.id);
    }
    return set;
  }, [canInteract, currentTurn, effectiveMode, phase, boardState]);

  const handleVertexClick = (vId: number) => {
    if (!legalVertices.has(vId)) return;
    if (phase === "setup_settlement") {
      onAction("place_settlement", { vertex_id: vId });
    } else if (effectiveMode === "settlement") {
      onAction("build_settlement", { vertex_id: vId });
      setBuildMode("none");
    } else if (effectiveMode === "city") {
      onAction("build_city", { vertex_id: vId });
      setBuildMode("none");
    }
  };

  const handleEdgeClick = (eId: number) => {
    if (!legalEdges.has(eId)) return;
    if (phase === "setup_road") {
      onAction("place_road", { edge_id: eId });
    } else {
      onAction("build_road", { edge_id: eId });
      if (boardState.free_roads_left <= 1) setBuildMode("none");
    }
  };

  const handleHexClick = (hId: number) => {
    if (!canInteract || phase !== "robber" || hId === boardState.robber_hex) return;
    onAction("move_robber", { hex_id: hId });
  };

  const tradeRate = getPlayerTradeRate(boardState, viewColor, giveRes);
  const canAffordRoad = boardState.free_roads_left > 0 || (res.wood >= 1 && res.brick >= 1);
  const canAffordSett = res.wood >= 1 && res.brick >= 1 && res.sheep >= 1 && res.wheat >= 1;
  const canAffordCity = res.wheat >= 2 && res.ore >= 3;
  const canAffordDev = res.sheep >= 1 && res.wheat >= 1 && res.ore >= 1 && boardState.dev_deck.length > 0;

  return (
    <div className="w-full flex flex-col gap-4 select-none">
      {/* Top Action Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[5px] surface-3d-inset">
        <div className="flex items-center gap-2.5">
          {currentTurn && <span className={`w-3 h-3 rounded-full ${COLOR_STYLES[currentTurn].dot}`} />}
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-cyan-100">
            {boardState.winner
              ? `${playerNames[boardState.winner] || boardState.winner} Wins!`
              : phase === "setup_settlement"
                ? `${playerNames[currentTurn!] || currentTurn}: Place a Starting Settlement`
                : phase === "setup_road"
                  ? `${playerNames[currentTurn!] || currentTurn}: Place Connected Starting Road`
                  : phase === "roll"
                    ? `${playerNames[currentTurn!] || currentTurn}: Roll the Dice`
                    : phase === "robber"
                      ? `${playerNames[currentTurn!] || currentTurn}: Click a Hex to Move the Robber`
                      : boardState.free_roads_left > 0
                        ? `Road Building: Place ${boardState.free_roads_left} Free Road(s)`
                        : `${playerNames[currentTurn!] || currentTurn}: Build, Trade, or End Turn`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {boardState.last_dice && (
            <span className="px-2.5 py-1 rounded-[4px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-cyan-500/30 font-mono text-xs font-black text-amber-600 dark:text-amber-300">
              🎲 {boardState.last_dice[0]} + {boardState.last_dice[1]} = {boardState.last_dice[0] + boardState.last_dice[1]}
            </span>
          )}
          {canInteract && phase === "roll" && (
            <button
              type="button"
              onClick={() => onAction("roll_dice")}
              className="px-4 py-2 rounded-[4px] bg-gradient-to-r from-amber-500 to-orange-600 text-white font-mono text-xs font-bold uppercase tracking-wider border border-amber-300/40 btn-3d cursor-pointer flex items-center gap-1.5"
            >
              <Dices className="w-4 h-4" /> Roll Dice
            </button>
          )}
          {canInteract && phase === "main" && (
            <button
              type="button"
              onClick={() => {
                setBuildMode("none");
                onAction("end_turn");
              }}
              className="px-4 py-2 rounded-[4px] bg-gradient-to-r from-indigo-600 to-cyan-600 text-white font-mono text-xs font-bold uppercase tracking-wider border border-cyan-300/40 btn-3d cursor-pointer"
            >
              End Turn
            </button>
          )}
        </div>
      </div>

      {/* SVG Catan Island */}
      <div className="w-full bg-gradient-to-b from-sky-600 to-blue-800 dark:from-[#08253b] dark:to-[#041423] border-2 border-cyan-500/35 rounded-[6px] p-2 sm:p-3 shadow-xl overflow-hidden">
        <svg viewBox="-305 -265 610 530" className="w-full h-auto max-h-[520px] mx-auto block">
          {/* Outer ocean glow ring */}
          <circle cx="0" cy="0" r="245" fill="rgba(14, 165, 233, 0.08)" stroke="rgba(125, 211, 252, 0.22)" strokeWidth="2" />

          {/* Coastal Harbor Ports */}
          {CATAN_TOPOLOGY.ports.map((port) => {
            const [v1, v2] = port.vertices;
            const p1 = CATAN_TOPOLOGY.vertices[v1];
            const p2 = CATAN_TOPOLOGY.vertices[v2];
            const isGeneric = port.type === "3:1";
            const label = isGeneric ? "3:1 ?" : `2:1 ${RESOURCE_META[port.type as ResourceType].label}`;
            const fill = isGeneric ? "#1e293b" : RESOURCE_META[port.type as ResourceType].fill;
            return (
              <g key={`port-${port.id}`}>
                <line x1={p1.x} y1={p1.y} x2={port.x} y2={port.y} stroke="#d6b984" strokeWidth="3" strokeDasharray="4 3" />
                <line x1={p2.x} y1={p2.y} x2={port.x} y2={port.y} stroke="#d6b984" strokeWidth="3" strokeDasharray="4 3" />
                <rect x={port.x - 27} y={port.y - 11} width="54" height="22" rx="5" fill={fill} stroke="#f8fafc" strokeWidth="1.5" />
                <text x={port.x} y={port.y + 4} textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800" fontFamily="monospace">
                  {label}
                </text>
              </g>
            );
          })}

          {/* 19 Resource Hexes */}
          {boardState.hexes.map((hx) => {
            const [cx, cy] = CATAN_TOPOLOGY.hexCenters[hx.id];
            const meta = RESOURCE_META[hx.resource];
            const isRobberHere = boardState.robber_hex === hx.id;
            const canMoveRobberHere = canInteract && phase === "robber" && !isRobberHere;
            const isRedNum = hx.number === 6 || hx.number === 8;

            return (
              <g
                key={`hex-${hx.id}`}
                onClick={() => handleHexClick(hx.id)}
                className={canMoveRobberHere ? "cursor-pointer" : undefined}
              >
                <polygon
                  points={hexPolygonPoints(cx, cy)}
                  fill={meta.fill}
                  stroke={canMoveRobberHere ? "#facc15" : meta.stroke}
                  strokeWidth={canMoveRobberHere ? 3.5 : 2.5}
                />
                <text x={cx} y={cy - 20} textAnchor="middle" fontSize="14">
                  {meta.emoji}
                </text>
                <text x={cx} y={cy - 6} textAnchor="middle" fill="rgba(255,255,255,0.88)" fontSize="8.5" fontWeight="800" fontFamily="monospace">
                  {meta.label.toUpperCase()}
                </text>

                {hx.number !== null && (
                  <g>
                    <circle cx={cx} cy={cy + 16} r="17" fill="#fef3c7" stroke="#92400e" strokeWidth="1.8" />
                    <text
                      x={cx}
                      y={cy + 19}
                      textAnchor="middle"
                      fill={isRedNum ? "#dc2626" : "#0f172a"}
                      fontSize="14"
                      fontWeight="900"
                      fontFamily="monospace"
                    >
                      {hx.number}
                    </text>
                    <text
                      x={cx}
                      y={cy + 29}
                      textAnchor="middle"
                      fill={isRedNum ? "#dc2626" : "#475569"}
                      fontSize="7"
                      fontWeight="900"
                    >
                      {"•".repeat(pipDots(hx.number))}
                    </text>
                  </g>
                )}

                {isRobberHere && (
                  <g>
                    <circle cx={cx} cy={cy + 15} r="15" fill="#111827" stroke="#facc15" strokeWidth="2.5" opacity="0.95" />
                    <text x={cx} y={cy + 20} textAnchor="middle" fill="#facc15" fontSize="13" fontWeight="900" fontFamily="monospace">
                      R
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* 72 Road Edges */}
          {CATAN_TOPOLOGY.edges.map((edge) => {
            const p1 = CATAN_TOPOLOGY.vertices[edge.v1];
            const p2 = CATAN_TOPOLOGY.vertices[edge.v2];
            const owner = boardState.roads[String(edge.id)];
            const isLegal = legalEdges.has(edge.id);

            if (!owner && !isLegal) return null;

            return (
              <g key={`edge-${edge.id}`} onClick={() => handleEdgeClick(edge.id)} className={isLegal ? "cursor-pointer" : undefined}>
                {/* Hit box */}
                <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="transparent" strokeWidth="16" />
                {owner ? (
                  <>
                    <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={COLOR_STYLES[owner].stroke} strokeWidth="9" strokeLinecap="round" />
                    <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={COLOR_STYLES[owner].fill} strokeWidth="5.5" strokeLinecap="round" />
                  </>
                ) : (
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#34d399"
                    strokeWidth="6"
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                  />
                )}
              </g>
            );
          })}

          {/* 54 Settlement / City Vertices */}
          {CATAN_TOPOLOGY.vertices.map((v) => {
            const occ = boardState.settlements[String(v.id)];
            const isLegal = legalVertices.has(v.id);

            if (!occ && !isLegal) return null;

            return (
              <g key={`v-${v.id}`} onClick={() => handleVertexClick(v.id)} className={isLegal ? "cursor-pointer" : undefined}>
                <circle cx={v.x} cy={v.y} r="15" fill="transparent" />
                {occ ? (
                  occ.type === "city" ? (
                    <g>
                      <rect
                        x={v.x - 10}
                        y={v.y - 10}
                        width="20"
                        height="20"
                        rx="3"
                        fill={COLOR_STYLES[occ.color].fill}
                        stroke={isLegal ? "#facc15" : COLOR_STYLES[occ.color].stroke}
                        strokeWidth={isLegal ? 3 : 2}
                      />
                      <text
                        x={v.x}
                        y={v.y + 4}
                        textAnchor="middle"
                        fill={occ.color === "WHITE" ? "#0f172a" : "#ffffff"}
                        fontSize="11"
                        fontWeight="900"
                        fontFamily="monospace"
                      >
                        C
                      </text>
                    </g>
                  ) : (
                    <g>
                      <polygon
                        points={`${v.x},${v.y - 11} ${v.x + 10},${v.y - 2} ${v.x + 8},${v.y + 10} ${v.x - 8},${v.y + 10} ${v.x - 10},${v.y - 2}`}
                        fill={COLOR_STYLES[occ.color].fill}
                        stroke={isLegal ? "#facc15" : COLOR_STYLES[occ.color].stroke}
                        strokeWidth={isLegal ? 3 : 2}
                      />
                    </g>
                  )
                ) : (
                  <circle cx={v.x} cy={v.y} r="7.5" fill="#10b981" stroke="#ecfdf5" strokeWidth="2" />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Player Resource Hand + Build & Trade Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Hand & Build Bar */}
        <div className="bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[5px] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80">
              {playerNames[viewColor] || viewColor} Resources
            </span>
            <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
              Dev Deck: {boardState.dev_deck.length}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {RESOURCES.map((r) => (
              <div
                key={r}
                className="p-2 rounded-[4px] bg-white dark:bg-[#081122] border border-slate-200 dark:border-cyan-500/20 text-center"
              >
                <div className="text-base leading-none">{RESOURCE_META[r].emoji}</div>
                <div className="font-mono text-sm font-black text-slate-900 dark:text-cyan-50 mt-1">{res[r]}</div>
                <div className="font-mono text-[9px] uppercase text-slate-500 dark:text-slate-400">{RESOURCE_META[r].label}</div>
              </div>
            ))}
          </div>

          {/* Build Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            <button
              type="button"
              disabled={!canInteract || phase !== "main" || !canAffordRoad}
              onClick={() => setBuildMode((m) => (m === "road" ? "none" : "road"))}
              title="1 Wood + 1 Brick"
              className={`py-2 px-2 rounded-[4px] border font-mono text-[10px] font-bold uppercase cursor-pointer disabled:opacity-40 ${
                effectiveMode === "road"
                  ? "bg-amber-500 text-slate-950 border-amber-300"
                  : "bg-white dark:bg-[#081122] border-slate-300 dark:border-cyan-500/25 text-slate-700 dark:text-cyan-100"
              }`}
            >
              Road (W+B)
            </button>
            <button
              type="button"
              disabled={!canInteract || phase !== "main" || !canAffordSett}
              onClick={() => setBuildMode((m) => (m === "settlement" ? "none" : "settlement"))}
              title="1 Wood + 1 Brick + 1 Sheep + 1 Wheat"
              className={`py-2 px-2 rounded-[4px] border font-mono text-[10px] font-bold uppercase cursor-pointer disabled:opacity-40 ${
                effectiveMode === "settlement"
                  ? "bg-amber-500 text-slate-950 border-amber-300"
                  : "bg-white dark:bg-[#081122] border-slate-300 dark:border-cyan-500/25 text-slate-700 dark:text-cyan-100"
              }`}
            >
              Settle (4)
            </button>
            <button
              type="button"
              disabled={!canInteract || phase !== "main" || !canAffordCity}
              onClick={() => setBuildMode((m) => (m === "city" ? "none" : "city"))}
              title="2 Wheat + 3 Ore"
              className={`py-2 px-2 rounded-[4px] border font-mono text-[10px] font-bold uppercase cursor-pointer disabled:opacity-40 ${
                effectiveMode === "city"
                  ? "bg-amber-500 text-slate-950 border-amber-300"
                  : "bg-white dark:bg-[#081122] border-slate-300 dark:border-cyan-500/25 text-slate-700 dark:text-cyan-100"
              }`}
            >
              City (2W+3O)
            </button>
            <button
              type="button"
              disabled={!canInteract || phase !== "main" || !canAffordDev}
              onClick={() => onAction("buy_dev_card")}
              title="1 Sheep + 1 Wheat + 1 Ore"
              className="py-2 px-2 rounded-[4px] border bg-white dark:bg-[#081122] border-slate-300 dark:border-cyan-500/25 text-slate-700 dark:text-cyan-100 font-mono text-[10px] font-bold uppercase cursor-pointer disabled:opacity-40 hover:border-purple-500/60"
            >
              + Dev Card
            </button>
          </div>
        </div>

        {/* Maritime Trade + Dev Cards */}
        <div className="bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[5px] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 flex items-center gap-1.5">
              <ArrowRightLeft className="w-3.5 h-3.5 text-cyan-500" /> Maritime Trade ({tradeRate}:1)
            </span>
            <button
              type="button"
              onClick={() => setShowDevPanel((v) => !v)}
              className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-[3px] border border-purple-500/40 bg-purple-500/15 text-purple-700 dark:text-purple-300 cursor-pointer flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" /> Dev Cards ({myState?.dev_cards.length ?? 0})
            </button>
          </div>

          {!showDevPanel ? (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={giveRes}
                onChange={(e) => setGiveRes(e.target.value as ResourceType)}
                className="flex-1 px-2.5 py-2 rounded-[4px] bg-white dark:bg-[#081122] border border-slate-300 dark:border-cyan-500/25 font-mono text-xs text-slate-900 dark:text-cyan-50"
              >
                {RESOURCES.map((r) => (
                  <option key={r} value={r}>
                    Give {getPlayerTradeRate(boardState, viewColor, r)} {RESOURCE_META[r].label}
                  </option>
                ))}
              </select>
              <span className="font-mono text-xs font-bold text-slate-500">→</span>
              <select
                value={getRes}
                onChange={(e) => setGetRes(e.target.value as ResourceType)}
                className="flex-1 px-2.5 py-2 rounded-[4px] bg-white dark:bg-[#081122] border border-slate-300 dark:border-cyan-500/25 font-mono text-xs text-slate-900 dark:text-cyan-50"
              >
                {RESOURCES.map((r) => (
                  <option key={r} value={r}>
                    Get 1 {RESOURCE_META[r].label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!canInteract || phase !== "main" || giveRes === getRes || res[giveRes] < tradeRate}
                onClick={() => onAction("bank_trade", { give: giveRes, receive: getRes })}
                className="w-full py-2 rounded-[4px] bg-cyan-600 hover:bg-cyan-700 disabled:opacity-40 text-white font-mono text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Trade {tradeRate} {RESOURCE_META[giveRes].label} for 1 {RESOURCE_META[getRes].label}
              </button>
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              {myState?.dev_cards.length === 0 && myState?.new_dev_cards.length === 0 ? (
                <p className="font-mono text-[11px] text-slate-400 italic">No development cards held yet.</p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {myState?.dev_cards.includes("knight") && (
                      <button
                        type="button"
                        disabled={!canInteract || phase !== "main" || boardState.played_dev_this_turn}
                        onClick={() => onAction("play_knight")}
                        className="px-2.5 py-1.5 rounded-[4px] bg-rose-600 text-white font-mono text-[10px] font-bold uppercase disabled:opacity-40 cursor-pointer flex items-center gap-1"
                      >
                        <Shield className="w-3 h-3" /> Play Knight (×{myState.dev_cards.filter((c) => c === "knight").length})
                      </button>
                    )}
                    {myState?.dev_cards.includes("road_building") && (
                      <button
                        type="button"
                        disabled={!canInteract || phase !== "main" || boardState.played_dev_this_turn}
                        onClick={() => onAction("play_road_building")}
                        className="px-2.5 py-1.5 rounded-[4px] bg-amber-600 text-white font-mono text-[10px] font-bold uppercase disabled:opacity-40 cursor-pointer"
                      >
                        Road Building
                      </button>
                    )}
                    {myState?.dev_cards.includes("victory_point") && (
                      <span className="px-2.5 py-1.5 rounded-[4px] bg-emerald-600/20 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold uppercase">
                        VP Cards: +{myState.dev_cards.filter((c) => c === "victory_point").length}
                      </span>
                    )}
                  </div>
                  {myState?.dev_cards.includes("year_of_plenty") && (
                    <div className="flex items-center gap-1.5">
                      <select value={yopR1} onChange={(e) => setYopR1(e.target.value as ResourceType)} className="px-2 py-1 rounded bg-white dark:bg-[#081122] border border-slate-300 dark:border-cyan-500/25 font-mono text-[10px]">
                        {RESOURCES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                      <select value={yopR2} onChange={(e) => setYopR2(e.target.value as ResourceType)} className="px-2 py-1 rounded bg-white dark:bg-[#081122] border border-slate-300 dark:border-cyan-500/25 font-mono text-[10px]">
                        {RESOURCES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                      <button
                        type="button"
                        disabled={!canInteract || phase !== "main" || boardState.played_dev_this_turn}
                        onClick={() => onAction("play_year_of_plenty", { res1: yopR1, res2: yopR2 })}
                        className="px-2 py-1 rounded bg-indigo-600 text-white font-mono text-[10px] font-bold uppercase disabled:opacity-40 cursor-pointer"
                      >
                        Year of Plenty
                      </button>
                    </div>
                  )}
                  {myState?.dev_cards.includes("monopoly") && (
                    <div className="flex items-center gap-1.5">
                      <select value={monoRes} onChange={(e) => setMonoRes(e.target.value as ResourceType)} className="px-2 py-1 rounded bg-white dark:bg-[#081122] border border-slate-300 dark:border-cyan-500/25 font-mono text-[10px]">
                        {RESOURCES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                      <button
                        type="button"
                        disabled={!canInteract || phase !== "main" || boardState.played_dev_this_turn}
                        onClick={() => onAction("play_monopoly", { resource: monoRes })}
                        className="px-2 py-1 rounded bg-purple-600 text-white font-mono text-[10px] font-bold uppercase disabled:opacity-40 cursor-pointer"
                      >
                        Monopoly
                      </button>
                    </div>
                  )}
                  {myState && myState.new_dev_cards.length > 0 && (
                    <p className="font-mono text-[10px] text-slate-400">
                      Bought this turn (ready next turn): {myState.new_dev_cards.length}
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
