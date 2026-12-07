"use client";

import React, { useMemo, useState } from "react";
import {
  COLOR_STYLES,
  CONTINENTS,
  RiskBoardState,
  RiskColor,
  TERRITORIES,
  areConnectedOwned,
  findValidCardSet,
} from "../_lib/riskEngine";
import { TERRITORY_POLYGONS } from "../_lib/riskMapPolygons";
import { Swords, Shield, ArrowRightLeft, Layers } from "lucide-react";

interface RiskBoardProps {
  boardState: RiskBoardState;
  currentTurn: RiskColor | null;
  activeColor: RiskColor | null;
  playerNames: Record<string, string>;
  canInteract: boolean;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

export function RiskBoard({
  boardState,
  currentTurn,
  activeColor,
  playerNames,
  canInteract,
  onAction,
}: RiskBoardProps) {
  const [selectedSrc, setSelectedSrc] = useState<number | null>(null);
  const [selectedDst, setSelectedDst] = useState<number | null>(null);
  const [deployStep, setDeployStep] = useState<number>(1);
  const [attackDice, setAttackDice] = useState<number>(3);
  const [fortifyAmount, setFortifyAmount] = useState<number>(1);
  const [occupyAmount, setOccupyAmount] = useState<number>(1);

  const phase = boardState.phase;
  const terr = boardState.territories;
  const viewColor = activeColor ?? currentTurn ?? boardState.turn_order[0];
  const myCards = boardState.players[viewColor]?.cards ?? [];
  const validCardSet = findValidCardSet(myCards);

  const safeSrc = useMemo(() => {
    if (selectedSrc === null || !currentTurn) return null;
    return terr[selectedSrc]?.owner === currentTurn ? selectedSrc : null;
  }, [selectedSrc, currentTurn, terr]);

  const safeDst = useMemo(() => {
    if (selectedDst === null || safeSrc === null || !currentTurn) return null;
    if (phase === "attack") {
      return TERRITORIES[safeSrc].neighbors.includes(selectedDst) && terr[selectedDst]?.owner !== currentTurn
        ? selectedDst
        : null;
    }
    if (phase === "fortify") {
      return areConnectedOwned(terr, currentTurn, safeSrc, selectedDst) ? selectedDst : null;
    }
    return null;
  }, [selectedDst, safeSrc, currentTurn, phase, terr]);

  const highlightTargets = useMemo(() => {
    const set = new Set<number>();
    if (!canInteract || !currentTurn || safeSrc === null) return set;
    if (phase === "attack" && terr[safeSrc].troops >= 2) {
      for (const nid of TERRITORIES[safeSrc].neighbors) {
        if (terr[nid].owner !== currentTurn) set.add(nid);
      }
    } else if (phase === "fortify" && terr[safeSrc].troops >= 2) {
      for (const t of terr) {
        if (t.id !== safeSrc && t.owner === currentTurn && areConnectedOwned(terr, currentTurn, safeSrc, t.id)) {
          set.add(t.id);
        }
      }
    }
    return set;
  }, [canInteract, currentTurn, safeSrc, phase, terr]);

  // Cross-water / non-contiguous links drawn underneath continent polygons
  const seaConnections = useMemo(() => {
    const islandIds = new Set([2, 13, 15, 25, 32, 38, 39]);
    const extraNonAdjacentLinks = new Set(["26-34", "18-35"]);
    const pairs: [number, number][] = [];
    for (const t of TERRITORIES) {
      for (const nid of t.neighbors) {
        if (t.id < nid && !(t.id === 0 && nid === 29)) {
          const other = TERRITORIES[nid];
          const key = `${t.id}-${nid}`;
          if (
            t.continent !== other.continent ||
            islandIds.has(t.id) ||
            islandIds.has(nid) ||
            extraNonAdjacentLinks.has(key)
          ) {
            pairs.push([t.id, nid]);
          }
        }
      }
    }
    return pairs;
  }, []);

  const handleTerritoryClick = (tid: number) => {
    if (!canInteract || !currentTurn || boardState.winner) return;

    if (phase === "reinforce") {
      if (terr[tid].owner !== currentTurn) return;
      const amt = deployStep === -1 ? boardState.reinforcements : Math.min(deployStep, boardState.reinforcements);
      onAction("place_troops", { territory_id: tid, amount: Math.max(1, amt) });
      return;
    }

    if (phase === "attack") {
      if (terr[tid].owner === currentTurn) {
        if (terr[tid].troops >= 2) {
          setSelectedSrc(safeSrc === tid ? null : tid);
          setSelectedDst(null);
        }
      } else if (safeSrc !== null && highlightTargets.has(tid)) {
        const maxD = Math.min(3, terr[safeSrc].troops - 1);
        onAction("attack", { from_id: safeSrc, to_id: tid, dice: Math.min(attackDice, maxD) });
      }
      return;
    }

    if (phase === "fortify") {
      if (terr[tid].owner !== currentTurn) return;
      if (safeSrc === null) {
        if (terr[tid].troops >= 2) {
          setSelectedSrc(tid);
          setSelectedDst(null);
          setFortifyAmount(Math.max(1, Math.floor((terr[tid].troops - 1) / 2)));
        }
      } else if (safeSrc === tid) {
        setSelectedSrc(null);
        setSelectedDst(null);
      } else if (highlightTargets.has(tid)) {
        setSelectedDst(tid);
      } else if (terr[tid].troops >= 2) {
        setSelectedSrc(tid);
        setSelectedDst(null);
        setFortifyAmount(Math.max(1, Math.floor((terr[tid].troops - 1) / 2)));
      }
    }
  };

  const pendingOcc = boardState.pending_occupy;
  const clampedOccAmount = pendingOcc
    ? Math.max(pendingOcc.min_troops, Math.min(pendingOcc.max_troops, occupyAmount))
    : 1;

  return (
    <div className="w-full flex flex-col gap-3.5 select-none">
      {/* Phase & Command Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[5px] surface-3d-inset">
        <div className="flex items-center gap-2.5">
          {currentTurn && <span className={`w-3 h-3 rounded-full ${COLOR_STYLES[currentTurn].dot}`} />}
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-cyan-100">
            {boardState.winner
              ? `${playerNames[boardState.winner] || boardState.winner} Wins World Domination!`
              : phase === "reinforce"
                ? `${playerNames[currentTurn!] || currentTurn} • Reinforce (${boardState.reinforcements} troops left)`
                : phase === "occupy" && pendingOcc
                  ? `${playerNames[currentTurn!] || currentTurn} • Occupy ${TERRITORIES[pendingOcc.to_id].name}`
                  : phase === "attack"
                    ? `${playerNames[currentTurn!] || currentTurn} • Attack Phase`
                    : `${playerNames[currentTurn!] || currentTurn} • Fortify Phase`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canInteract && phase === "reinforce" && (
            <div className="flex items-center gap-1">
              {[1, 5, -1].map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => setDeployStep(step)}
                  className={`px-2.5 py-1 rounded-[4px] border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                    deployStep === step
                      ? "bg-amber-500 text-slate-950 border-amber-300"
                      : "bg-white dark:bg-[#081122] border-slate-300 dark:border-cyan-500/25 text-slate-700 dark:text-cyan-100"
                  }`}
                >
                  {step === -1 ? "All" : `+${step}`}
                </button>
              ))}
            </div>
          )}

          {canInteract && phase === "attack" && (
            <>
              <div className="flex items-center gap-1">
                <span className="font-mono text-[10px] text-slate-500 uppercase mr-1">Dice:</span>
                {[1, 2, 3].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setAttackDice(d)}
                    className={`w-6 h-6 rounded-[3px] border font-mono text-[11px] font-bold cursor-pointer ${
                      attackDice === d
                        ? "bg-rose-600 text-white border-rose-400"
                        : "bg-white dark:bg-[#081122] border-slate-300 dark:border-cyan-500/25 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedSrc(null);
                  setSelectedDst(null);
                  onAction("end_attack");
                }}
                className="px-3 py-1.5 rounded-[4px] bg-indigo-600 hover:bg-indigo-700 text-white font-mono text-[10px] font-bold uppercase tracking-wider cursor-pointer"
              >
                Next: Fortify
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedSrc(null);
                  setSelectedDst(null);
                  onAction("end_turn");
                }}
                className="px-3 py-1.5 rounded-[4px] bg-slate-700 hover:bg-slate-800 text-white font-mono text-[10px] font-bold uppercase tracking-wider cursor-pointer"
              >
                End Turn
              </button>
            </>
          )}

          {canInteract && phase === "fortify" && (
            <button
              type="button"
              onClick={() => {
                setSelectedSrc(null);
                setSelectedDst(null);
                onAction("end_turn");
              }}
              className="px-3.5 py-1.5 rounded-[4px] bg-gradient-to-r from-indigo-600 to-cyan-600 text-white font-mono text-[10px] font-bold uppercase tracking-wider cursor-pointer"
            >
              Skip / End Turn
            </button>
          )}
        </div>
      </div>

      {/* Interactive SVG World Map with Country Boundaries */}
      <div className="relative w-full bg-[#041122] border-2 border-cyan-500/35 rounded-[6px] p-1.5 sm:p-2 shadow-xl overflow-hidden">
        <svg viewBox="0 0 1000 540" className="w-full h-auto block rounded-[4px]">
          <defs>
            <radialGradient id="riskOceanGrad" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#0d2a47" />
              <stop offset="100%" stopColor="#030b16" />
            </radialGradient>
          </defs>

          {/* Deep Ocean Backdrop */}
          <rect x="0" y="0" width="1000" height="540" fill="url(#riskOceanGrad)" />

          {/* Latitude / Longitude Cartographic Grid */}
          <g stroke="rgba(56, 189, 248, 0.08)" strokeWidth="1">
            {[90, 180, 270, 360, 450].map((y) => (
              <line key={`lat-${y}`} x1="0" y1={y} x2="1000" y2={y} strokeDasharray={y === 270 ? "6 4" : undefined} />
            ))}
            {[166, 333, 500, 666, 833].map((x) => (
              <line key={`lon-${x}`} x1={x} y1="0" x2={x} y2="540" />
            ))}
          </g>

          {/* Sea Lanes & Cross-Border Routes (under landmass polygons so lines cross water cleanly) */}
          {seaConnections.map(([a, b]) => {
            const pa = TERRITORY_POLYGONS[a];
            const pb = TERRITORY_POLYGONS[b];
            const isHighlighted =
              (safeSrc === a && highlightTargets.has(b)) ||
              (safeSrc === b && highlightTargets.has(a));
            return (
              <line
                key={`sea-${a}-${b}`}
                x1={pa.cx}
                y1={pa.cy}
                x2={pb.cx}
                y2={pb.cy}
                stroke={isHighlighted ? "#facc15" : "rgba(125, 211, 252, 0.55)"}
                strokeWidth={isHighlighted ? 2.8 : 1.5}
                strokeDasharray="5 4"
              />
            );
          })}

          {/* Wrap-around Alaska <-> Kamchatka Pacific Sea Lane */}
          <line x1="0" y1={TERRITORY_POLYGONS[0].cy} x2={TERRITORY_POLYGONS[0].cx} y2={TERRITORY_POLYGONS[0].cy} stroke="rgba(125, 211, 252, 0.65)" strokeWidth="1.8" strokeDasharray="5 4" />
          <line x1={TERRITORY_POLYGONS[29].cx} y1={TERRITORY_POLYGONS[29].cy} x2="1000" y2={TERRITORY_POLYGONS[29].cy} stroke="rgba(125, 211, 252, 0.65)" strokeWidth="1.8" strokeDasharray="5 4" />
          <text x="8" y={TERRITORY_POLYGONS[0].cy - 10} fill="rgba(125, 211, 252, 0.78)" fontSize="8" fontFamily="monospace" fontWeight="bold">◄ TO KAMCHATKA</text>
          <text x="992" y={TERRITORY_POLYGONS[29].cy - 10} textAnchor="end" fill="rgba(125, 211, 252, 0.78)" fontSize="8" fontFamily="monospace" fontWeight="bold">TO ALASKA ►</text>

          {/* Subtle Ocean Continent Labels */}
          <g fontFamily="monospace" fontSize="9" fontWeight="800" opacity="0.65">
            <text x="68" y="255" fill="#f59e0b">N. AMERICA (+5)</text>
            <text x="155" y="458" fill="#ef4444">S. AMERICA (+2)</text>
            <text x="360" y="185" fill="#3b82f6">EUROPE (+5)</text>
            <text x="385" y="440" fill="#a855f7">AFRICA (+3)</text>
            <text x="660" y="388" fill="#22c55e">ASIA (+7)</text>
            <text x="772" y="516" fill="#14b8a6">AUSTRALIA (+2)</text>
          </g>

          {/* 42 Real Natural Earth Risk Territories with Country Borders */}
          {TERRITORIES.map((meta) => {
            const st = terr[meta.id];
            const cont = CONTINENTS[meta.continent];
            const colStyle = COLOR_STYLES[st.owner];
            const poly = TERRITORY_POLYGONS[meta.id];
            const isSrc = safeSrc === meta.id;
            const isDst = safeDst === meta.id;
            const isTarget = highlightTargets.has(meta.id);
            const isOwnReinforce = canInteract && phase === "reinforce" && st.owner === currentTurn;
            const isClickable =
              isOwnReinforce ||
              isTarget ||
              (canInteract && (phase === "attack" || phase === "fortify") && st.owner === currentTurn && st.troops >= 2);

            const borderColor = isSrc
              ? "#22d3ee"
              : isDst
                ? "#facc15"
                : isTarget
                  ? phase === "attack"
                    ? "#fb7185"
                    : "#34d399"
                  : "#07101d";

            return (
              <g
                key={meta.id}
                onClick={() => handleTerritoryClick(meta.id)}
                className={isClickable ? "cursor-pointer group" : undefined}
              >
                <title>{`${meta.name} (${cont.name} +${cont.bonus}) — ${st.owner}: ${st.troops} troops`}</title>

                {/* Country / Region Boundary Sub-Polygons */}
                {poly.subpaths.map((sp, spIdx) => (
                  <path
                    key={`${meta.id}-p-${spIdx}`}
                    d={sp}
                    fill={colStyle.fill}
                    fillOpacity={isSrc || isDst ? 0.92 : isTarget ? 0.85 : 0.72}
                    stroke={borderColor}
                    strokeWidth={isSrc || isDst || isTarget ? 1.8 : 0.85}
                    strokeDasharray={isTarget && !isDst ? "4 2" : undefined}
                    strokeLinejoin="round"
                    className={isClickable ? "transition-opacity group-hover:opacity-95" : undefined}
                  />
                ))}

                {/* Highlight active attack/fortify beam over polygon borders */}
                {isSrc && safeDst === null && isTarget === false && (
                  <circle
                    cx={poly.cx}
                    cy={poly.cy}
                    r="16"
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="2"
                    strokeDasharray="3 2"
                  />
                )}

                {/* Continent Indicator Ring + Army Counter Badge */}
                <circle cx={poly.cx} cy={poly.cy} r="11.5" fill={cont.ring} opacity="0.95" />
                <circle cx={poly.cx} cy={poly.cy} r="9" fill="#081122" stroke={colStyle.fill} strokeWidth="2.2" />

                {/* Troop Count */}
                <text
                  x={poly.cx}
                  y={poly.cy + 3.5}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10.5"
                  fontWeight="900"
                  fontFamily="monospace"
                >
                  {st.troops}
                </text>

                {/* Compact Territory Abbr Tag */}
                <rect x={poly.cx - 13} y={poly.cy + 12} width="26" height="10" rx="2.5" fill="rgba(4, 10, 22, 0.82)" />
                <text
                  x={poly.cx}
                  y={poly.cy + 19.5}
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize="7"
                  fontWeight="800"
                  fontFamily="monospace"
                >
                  {meta.abbr}
                </text>
              </g>
            );
          })}

          {/* Active Attack / Fortify Vector Arrow Overlay */}
          {safeSrc !== null &&
            highlightTargets.size > 0 &&
            Array.from(highlightTargets).map((tid) => {
              const pSrc = TERRITORY_POLYGONS[safeSrc];
              const pDst = TERRITORY_POLYGONS[tid];
              // Skip wrap-around center line for Alaska <-> Kamchatka
              if ((safeSrc === 0 && tid === 29) || (safeSrc === 29 && tid === 0)) return null;
              return (
                <line
                  key={`vec-${safeSrc}-${tid}`}
                  x1={pSrc.cx}
                  y1={pSrc.cy}
                  x2={pDst.cx}
                  y2={pDst.cy}
                  stroke={phase === "attack" ? "rgba(251, 113, 133, 0.85)" : "rgba(52, 211, 153, 0.85)"}
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  pointerEvents="none"
                />
              );
            })}
        </svg>

        {/* Occupy Conquest Modal */}
        {canInteract && phase === "occupy" && pendingOcc && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm z-20 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#081122] border border-slate-300 dark:border-cyan-500/40 rounded-[6px] p-5 max-w-sm w-full space-y-4 surface-3d text-center">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                  Territory Captured!
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-cyan-50">
                  Advance into {TERRITORIES[pendingOcc.to_id].name}
                </h3>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Move between {pendingOcc.min_troops} and {pendingOcc.max_troops} troops
                </p>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={pendingOcc.min_troops}
                  max={pendingOcc.max_troops}
                  value={clampedOccAmount}
                  onChange={(e) => setOccupyAmount(Number(e.target.value))}
                  className="flex-1 accent-amber-500"
                />
                <span className="font-mono text-lg font-black text-amber-600 dark:text-amber-300 w-10">
                  {clampedOccAmount}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onAction("occupy", { amount: pendingOcc.min_troops })}
                  className="py-2 rounded-[4px] border border-slate-300 dark:border-cyan-500/30 font-mono text-xs font-bold cursor-pointer"
                >
                  Min ({pendingOcc.min_troops})
                </button>
                <button
                  type="button"
                  onClick={() => onAction("occupy", { amount: clampedOccAmount })}
                  className="py-2 rounded-[4px] bg-gradient-to-r from-amber-500 to-orange-600 text-white font-mono text-xs font-bold uppercase cursor-pointer"
                >
                  Move {clampedOccAmount}
                </button>
                <button
                  type="button"
                  onClick={() => onAction("occupy", { amount: pendingOcc.max_troops })}
                  className="py-2 rounded-[4px] border border-slate-300 dark:border-cyan-500/30 font-mono text-xs font-bold cursor-pointer"
                >
                  Max ({pendingOcc.max_troops})
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Strip: Fortify Transfer / Battle Report / Risk Cards / Continents */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Left: Fortify Slider or Last Battle */}
        <div className="bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[5px] p-3.5 space-y-2.5">
          {canInteract && phase === "fortify" && safeSrc !== null && safeDst !== null ? (
            <div className="space-y-2">
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <ArrowRightLeft className="w-3.5 h-3.5" />
                Fortify: {TERRITORIES[safeSrc].name} → {TERRITORIES[safeDst].name}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={1}
                  max={Math.max(1, terr[safeSrc].troops - 1)}
                  value={Math.min(fortifyAmount, Math.max(1, terr[safeSrc].troops - 1))}
                  onChange={(e) => setFortifyAmount(Number(e.target.value))}
                  className="flex-1 accent-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    const amt = Math.min(fortifyAmount, Math.max(1, terr[safeSrc].troops - 1));
                    setSelectedSrc(null);
                    setSelectedDst(null);
                    onAction("fortify", { from_id: safeSrc, to_id: safeDst, amount: amt });
                  }}
                  className="px-3 py-1.5 rounded-[4px] bg-emerald-600 text-white font-mono text-xs font-bold uppercase cursor-pointer"
                >
                  Move {Math.min(fortifyAmount, Math.max(1, terr[safeSrc].troops - 1))}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 text-rose-500" /> Last Battle
              </div>
              {boardState.last_battle ? (
                <div className="font-mono text-xs text-slate-700 dark:text-slate-200 space-y-1">
                  <p className="font-bold">
                    {boardState.last_battle.from} → {boardState.last_battle.to}
                  </p>
                  <p className="text-[11px]">
                    Dice: [{boardState.last_battle.att_rolls.join(", ")}] vs [{boardState.last_battle.def_rolls.join(", ")}] ·
                    Losses: Att -{boardState.last_battle.att_loss}, Def -{boardState.last_battle.def_loss}
                  </p>
                </div>
              ) : (
                <p className="font-mono text-[11px] text-slate-400 italic">
                  {phase === "reinforce"
                    ? "Click your territories to deploy reinforcement troops."
                    : phase === "attack"
                      ? "Click your territory (2+ troops), then click an adjacent enemy."
                      : "Click a source territory (2+ troops), then a connected ally to fortify."}
                </p>
              )}
            </div>
          )}

          {/* Continent Bonuses */}
          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200 dark:border-cyan-500/20">
            {Object.values(CONTINENTS).map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-white dark:bg-[#081122] border border-slate-200 dark:border-cyan-500/20 font-mono text-[9px] font-bold text-slate-600 dark:text-slate-300"
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.ring }} />
                {c.name} +{c.bonus}
              </span>
            ))}
          </div>
        </div>

        {/* Right: Risk Territory Cards */}
        <div className="bg-slate-100 dark:bg-[#040914] border border-slate-300 dark:border-cyan-500/25 rounded-[5px] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-500" /> Risk Cards ({myCards.length})
            </span>
            {canInteract && phase === "reinforce" && validCardSet && (
              <button
                type="button"
                onClick={() => onAction("trade_cards", { indices: validCardSet })}
                className="px-2.5 py-1 rounded-[4px] bg-gradient-to-r from-amber-500 to-orange-600 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
              >
                Trade Set
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 min-h-[34px]">
            {myCards.length === 0 ? (
              <span className="font-mono text-[11px] text-slate-400 italic">Conquer a territory to draw a Risk card at turn end.</span>
            ) : (
              myCards.map((c, idx) => (
                <span
                  key={idx}
                  className="px-2 py-1 rounded-[4px] bg-white dark:bg-[#081122] border border-slate-300 dark:border-cyan-500/25 font-mono text-[10px] font-bold uppercase text-slate-700 dark:text-cyan-100 flex items-center gap-1"
                >
                  <Shield className="w-3 h-3 text-amber-500" />
                  {c.type}
                  {c.territory_id !== null ? ` (${TERRITORIES[c.territory_id].abbr})` : ""}
                </span>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
