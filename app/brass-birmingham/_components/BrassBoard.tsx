"use client";

import React, { useMemo, useState } from "react";
import { Factory, Train, Wrench, Beer, Landmark, Compass, Coins, TrendingUp, Trophy } from "lucide-react";
import {
  BrassBoardState,
  BrassColor,
  INDUSTRIES,
  INDUSTRY_SPECS,
  IndustryKind,
  NODES,
  coalPrice,
  connectedComponent,
  ironPrice,
  playerNetworkNodes,
} from "../_lib/brassEngine";

interface BrassBoardProps {
  boardState: BrassBoardState;
  currentTurn: BrassColor | null;
  myColor?: BrassColor | null;
  isMyTurn: boolean;
  playerNames?: Partial<Record<BrassColor, string>>;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

export const BRASS_COLOR_META: Record<
  BrassColor,
  { label: string; fill: string; border: string; pill: string; text: string }
> = {
  RED: { label: "Red", fill: "#be123c", border: "#fda4af", pill: "bg-rose-600", text: "text-rose-300" },
  BLUE: { label: "Blue", fill: "#0284c7", border: "#7dd3fc", pill: "bg-sky-600", text: "text-sky-300" },
  GREEN: { label: "Green", fill: "#15803d", border: "#86efac", pill: "bg-emerald-600", text: "text-emerald-300" },
  YELLOW: { label: "Amber", fill: "#d97706", border: "#fde047", pill: "bg-amber-600", text: "text-amber-300" },
};

const IND_SHORT: Record<IndustryKind, { short: string; fill: string; label: string }> = {
  COAL: { short: "C", fill: "#334155", label: "Coal" },
  IRON: { short: "I", fill: "#b45309", label: "Iron" },
  BREWERY: { short: "B", fill: "#ca8a04", label: "Brew" },
  COTTON: { short: "T", fill: "#0284c7", label: "Cotton" },
  MANUF: { short: "M", fill: "#7c3aed", label: "Manuf" },
  POTTERY: { short: "P", fill: "#0f766e", label: "Pottery" },
};

type ActionMode = "build" | "network" | "develop" | "sell";

export function BrassBoard({
  boardState,
  currentTurn,
  myColor,
  isMyTurn,
  playerNames,
  onAction,
}: BrassBoardProps) {
  const [selectedCardIdx, setSelectedCardIdx] = useState<number>(0);
  const [mode, setMode] = useState<ActionMode>("build");
  const [devInds, setDevInds] = useState<IndustryKind[]>([]);
  const [chosenBuildInd, setChosenBuildInd] = useState<IndustryKind | null>(null);
  const [firstRailEdge, setFirstRailEdge] = useState<string | null>(null);
  const [doubleRail, setDoubleRail] = useState<boolean>(false);

  const activeColor: BrassColor = (currentTurn ?? boardState.turn_order[0]) as BrassColor;
  const activePlayer = boardState.players[activeColor];
  const viewerColor: BrassColor = myColor && boardState.players[myColor] ? myColor : activeColor;
  const viewerPlayer = boardState.players[viewerColor] ?? activePlayer;
  const safeCardIdx = Math.min(selectedCardIdx, Math.max(0, (viewerPlayer?.hand.length ?? 1) - 1));
  const activeCard = activePlayer?.hand[safeCardIdx];

  const netNodes = useMemo(
    () => (activePlayer ? playerNetworkNodes(boardState, activeColor) : new Set<string>()),
    [boardState, activeColor, activePlayer]
  );

  // List sellable unflipped goods for active player
  const sellableItems = useMemo(() => {
    const items: Array<{ cityId: string; slotIdx: number; industry: IndustryKind; level: number; vp: number; merchants: string[] }> = [];
    Object.entries(boardState.cities).forEach(([cid, cs]) => {
      const comp = connectedComponent(boardState, cid);
      cs.slots.forEach((sl, sidx) => {
        const t = sl.tile;
        if (t && t.owner === activeColor && !t.flipped && (t.industry === "COTTON" || t.industry === "MANUF" || t.industry === "POTTERY")) {
          const matchingMers = Object.entries(boardState.merchants)
            .filter(([mid, m]) => comp.has(mid) && m.accept.includes(t.industry))
            .map(([mid]) => mid);
          if (matchingMers.length > 0) {
            items.push({ cityId: cid, slotIdx: sidx, industry: t.industry, level: t.level, vp: t.vp, merchants: matchingMers });
          }
        }
      });
    });
    return items;
  }, [boardState, activeColor]);

  const canClickEdge = (eid: string) => {
    if (!isMyTurn || mode !== "network" || !activeCard) return false;
    const e = boardState.edges[eid];
    if (!e || e.owner) return false;
    if (boardState.era === "CANAL" && !e.canal) return false;
    if (boardState.era === "RAIL" && !e.rail) return false;
    if (netNodes.size > 0 && !netNodes.has(e.a) && !netNodes.has(e.b)) return false;
    return true;
  };

  const handleEdgeClick = (eid: string) => {
    if (!canClickEdge(eid)) return;
    if (boardState.era === "RAIL" && doubleRail) {
      if (!firstRailEdge) {
        setFirstRailEdge(eid);
        return;
      }
      if (firstRailEdge !== eid) {
        onAction("network", { card_idx: safeCardIdx, edge_id: firstRailEdge, edge_id_2: eid });
        setFirstRailEdge(null);
        return;
      }
    }
    onAction("network", { card_idx: safeCardIdx, edge_id: eid });
    setFirstRailEdge(null);
  };

  const handleSlotClick = (cityId: string, slotIdx: number, allowed: IndustryKind[]) => {
    if (!isMyTurn || mode !== "build" || !activeCard) return;
    const ind =
      chosenBuildInd && allowed.includes(chosenBuildInd)
        ? chosenBuildInd
        : activeCard.kind === "INDUSTRY" && activeCard.industry && allowed.includes(activeCard.industry)
        ? activeCard.industry
        : allowed[0];
    onAction("build", { card_idx: safeCardIdx, city_id: cityId, slot_idx: slotIdx, industry: ind });
  };

  const toggleDevInd = (ind: IndustryKind) => {
    setDevInds((prev) => (prev.includes(ind) ? prev.filter((x) => x !== ind) : prev.length < 2 ? [...prev, ind] : [prev[1], ind]));
  };

  return (
    <div className="space-y-4">
      {/* Top Status & Market Trackers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-6 rounded-2xl bg-card/95 border border-amber-500/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <Factory className="w-4 h-4" />
              {boardState.era === "CANAL" ? "Canal Era" : "Rail Era"} • Round {boardState.round}
            </div>
            <div className="text-xs text-muted-foreground mt-1 flex flex-wrap gap-3">
              <span>
                Turn: <strong className={BRASS_COLOR_META[activeColor].text}>{playerNames?.[activeColor] ?? activeColor}</strong> ({boardState.actions_left} act)
              </span>
              <span>Deck: <strong className="text-white">{boardState.draw_deck.length}</strong></span>
              <span>Order: <strong className="text-foreground">{boardState.turn_order.join(" → ")}</strong></span>
            </div>
          </div>
          {boardState.phase === "finished" && boardState.winner && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-extrabold">
              <Trophy className="w-3.5 h-3.5" /> {playerNames?.[boardState.winner] ?? boardState.winner} Wins!
            </span>
          )}
        </div>

        {/* Coal & Iron Markets */}
        <div className="lg:col-span-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-card/95 border border-border p-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase text-muted-foreground">Coal Market</div>
              <div className="text-xs text-foreground">
                Stock: <strong className="text-white">{boardState.coal_market}/14</strong> • Buy: <strong className="text-amber-600 dark:text-amber-300">£{coalPrice(boardState.coal_market)}</strong>
              </div>
            </div>
            <div className="flex flex-wrap gap-0.5 max-w-[70px] justify-end">
              {Array.from({ length: 14 }, (_, i) => (
                <span key={i} className={`w-2 h-2 rounded-xs ${i < boardState.coal_market ? "bg-slate-400" : "bg-slate-800"}`} />
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-card/95 border border-border p-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase text-muted-foreground">Iron Market</div>
              <div className="text-xs text-foreground">
                Stock: <strong className="text-white">{boardState.iron_market}/10</strong> • Buy: <strong className="text-orange-300">£{ironPrice(boardState.iron_market)}</strong>
              </div>
            </div>
            <div className="flex flex-wrap gap-0.5 max-w-[60px] justify-end">
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} className={`w-2 h-2 rounded-xs ${i < boardState.iron_market ? "bg-orange-400" : "bg-slate-800"}`} />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Player Status Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {boardState.turn_order.map((c) => {
          const ps = boardState.players[c];
          const meta = BRASS_COLOR_META[c];
          const isTurn = currentTurn === c && boardState.phase !== "finished";
          return (
            <div
              key={c}
              className={`rounded-xl p-3 border ${
                isTurn ? "bg-[#111b33] border-amber-400 ring-1 ring-amber-400/50" : "bg-card/95 border-border"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`text-xs font-extrabold ${meta.text}`}>{playerNames?.[c] ?? c}</span>
                <span className="text-xs font-black text-amber-600 dark:text-amber-300">{ps.vp} VP</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-foreground">
                <span className="flex items-center gap-1"><Coins className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> £{ps.cash}</span>
                <span className="flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> {ps.income >= 0 ? `+£${ps.income}` : `-£${Math.abs(ps.income)}`}</span>
                <span className="text-[11px] text-muted-foreground">Spent £{ps.spent_this_round}</span>
              </div>
              <div className="mt-2 grid grid-cols-6 gap-1 text-center text-[9px]">
                {INDUSTRIES.map((ind) => (
                  <div key={ind} className="rounded bg-card/90 border border-border py-0.5">
                    <div className="text-muted-foreground">{IND_SHORT[ind].short}</div>
                    <div className="font-bold text-heading">L{Math.min(4, ps.mat_next[ind] + 1)}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split: Midlands SVG Board + Right Action & Hand Console */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Midlands Network SVG */}
        <div className="xl:col-span-8 rounded-2xl bg-card border border-amber-500/25 p-3 space-y-2">
          <div className="w-full rounded-xl bg-gradient-to-br from-[#0f172a] via-[#131d2f] to-[#0a1120] border border-border overflow-hidden">
            <svg viewBox="0 0 950 740" className="w-full h-[430px] sm:h-[520px] select-none" preserveAspectRatio="xMidYMid meet">
              {/* Edges (Canals / Rails) */}
              {Object.values(boardState.edges).map((e) => {
                const na = NODES[e.a];
                const nb = NODES[e.b];
                const legal = canClickEdge(e.id);
                const isFirst = firstRailEdge === e.id;
                let stroke = "#334155";
                let width = 3;
                let dash: string | undefined = !e.canal ? "6 4" : undefined;

                if (e.owner) {
                  stroke = BRASS_COLOR_META[e.owner].fill;
                  width = e.era_kind === "RAIL" ? 6.5 : 5.5;
                  dash = undefined;
                } else if (isFirst) {
                  stroke = "#fbbf24";
                  width = 6;
                } else if (legal) {
                  stroke = "#34d399";
                  width = 5;
                }

                return (
                  <g
                    key={e.id}
                    onClick={() => handleEdgeClick(e.id)}
                    className={legal ? "cursor-pointer" : undefined}
                  >
                    <line x1={na.x} y1={na.y} x2={nb.x} y2={nb.y} stroke="transparent" strokeWidth={16} />
                    <line x1={na.x} y1={na.y} x2={nb.x} y2={nb.y} stroke={stroke} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" />
                  </g>
                );
              })}

              {/* Cities, Farms & Merchants */}
              {Object.entries(NODES).map(([nid, n]) => {
                if (n.kind === "MERCHANT") {
                  const m = boardState.merchants[nid];
                  return (
                    <g key={nid}>
                      <rect x={n.x - 46} y={n.y - 24} width={92} height={48} rx={10} fill="#1e1b4b" stroke="#f59e0b" strokeWidth={1.8} />
                      <text x={n.x} y={n.y - 8} textAnchor="middle" fontSize={10} fontWeight={800} fill="#fde68a">
                        {n.name.toUpperCase()}
                      </text>
                      <text x={n.x} y={n.y + 6} textAnchor="middle" fontSize={9} fontWeight={700} fill="#cbd5e1">
                        {m.accept.map((x) => IND_SHORT[x].label).join("/")}
                      </text>
                      <text x={n.x} y={n.y + 18} textAnchor="middle" fontSize={9} fontWeight={700} fill={m.beer ? "#fbbf24" : "#64748b"}>
                        {m.beer ? `🍺 +${n.beer_bonus?.val}${n.beer_bonus?.kind}` : "Beer Claimed"}
                      </text>
                    </g>
                  );
                }

                const cs = boardState.cities[nid];
                const slots = cs?.slots ?? [];
                const w = Math.max(82, slots.length * 28 + 16);
                const isCardCity = activeCard?.kind === "LOCATION" && activeCard.city === nid;
                return (
                  <g key={nid}>
                    <rect
                      x={n.x - w / 2}
                      y={n.y - 26}
                      width={w}
                      height={50}
                      rx={10}
                      fill={n.kind === "FARM" ? "#14261a" : "#0f172a"}
                      stroke={isCardCity ? "#34d399" : n.kind === "FARM" ? "#4ade80" : "#64748b"}
                      strokeWidth={isCardCity ? 2.4 : 1.5}
                    />
                    <text x={n.x} y={n.y - 11} textAnchor="middle" fontSize={9.5} fontWeight={800} fill="#f8fafc">
                      {n.name}
                    </text>

                    {slots.map((sl, sidx) => {
                      const sx = n.x + (sidx - (slots.length - 1) / 2) * 28;
                      const sy = n.y + 8;
                      const t = sl.tile;
                      if (t) {
                        const meta = BRASS_COLOR_META[t.owner];
                        const rem = t.cubes ?? t.barrels ?? 0;
                        return (
                          <g key={sidx}>
                            <rect
                              x={sx - 12}
                              y={sy - 11}
                              width={24}
                              height={22}
                              rx={4}
                              fill={meta.fill}
                              stroke={t.flipped ? "#fbbf24" : "#ffffff"}
                              strokeWidth={t.flipped ? 2 : 1.2}
                            />
                            <text x={sx} y={sy + 1} textAnchor="middle" fontSize={8.5} fontWeight={900} fill="#ffffff">
                              {IND_SHORT[t.industry].short}{t.level}
                            </text>
                            <text x={sx} y={sy + 9} textAnchor="middle" fontSize={6.5} fontWeight={700} fill="#fef3c7">
                              {t.flipped ? `${t.vp}★` : rem > 0 ? `•${rem}` : ""}
                            </text>
                          </g>
                        );
                      }

                      const canClick = isMyTurn && mode === "build";
                      return (
                        <g
                          key={sidx}
                          onClick={() => handleSlotClick(nid, sidx, sl.allowed)}
                          className={canClick ? "cursor-pointer" : undefined}
                        >
                          <rect
                            x={sx - 12}
                            y={sy - 11}
                            width={24}
                            height={22}
                            rx={4}
                            fill={IND_SHORT[sl.allowed[0]].fill}
                            stroke={canClick ? "#34d399" : "#94a3b8"}
                            strokeDasharray={canClick ? "3 2" : undefined}
                            strokeWidth={1.2}
                          />
                          <text x={sx} y={sy + 3} textAnchor="middle" fontSize={8} fontWeight={800} fill="#f8fafc">
                            {sl.allowed.map((a) => IND_SHORT[a].short).join("/")}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
            <span>C: Coal</span>
            <span>I: Iron</span>
            <span>B: Brewery</span>
            <span>T: Cotton Mill</span>
            <span>M: Manufactures</span>
            <span>P: Pottery</span>
            <span>★: Flipped Tile (scores VP + Link stars)</span>
          </div>
        </div>

        {/* Right: Card Hand + Action Controls + Activity Log */}
        <div className="xl:col-span-4 space-y-3">
          {/* Player Hand */}
          <div className="rounded-2xl bg-card/95 border border-border p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-white">
                {playerNames?.[viewerColor] ?? viewerColor}&apos;s Hand ({viewerPlayer?.hand.length ?? 0})
              </span>
              <span className="text-[11px] text-amber-600 dark:text-amber-300">Click card to spend</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(viewerPlayer?.hand ?? []).map((card, idx) => (
                <button
                  key={`${card.label}-${idx}`}
                  type="button"
                  onClick={() => setSelectedCardIdx(idx)}
                  className={`rounded-lg px-2.5 py-2 text-left text-xs font-bold border transition-all ${
                    safeCardIdx === idx
                      ? "bg-amber-500/20 border-amber-400 text-amber-100"
                      : "bg-card/90 border-border text-muted-foreground hover:border-slate-600"
                  }`}
                >
                  <div className="text-[9px] uppercase text-muted-foreground">{card.kind}</div>
                  <div className="truncate">{card.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 6 Brass Actions Console */}
          {isMyTurn && boardState.phase === "playing" && (
            <div className="rounded-2xl bg-card/95 border border-amber-500/35 p-3.5 space-y-3">
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => { setMode("build"); setFirstRailEdge(null); }}
                  className={`py-2 px-2 rounded-lg text-xs font-bold border flex items-center justify-center gap-1 ${
                    mode === "build" ? "bg-amber-500/25 border-amber-400 text-amber-200" : "bg-card border-border text-muted-foreground"
                  }`}
                >
                  <Factory className="w-3.5 h-3.5" /> Build
                </button>
                <button
                  type="button"
                  onClick={() => { setMode("network"); setFirstRailEdge(null); }}
                  className={`py-2 px-2 rounded-lg text-xs font-bold border flex items-center justify-center gap-1 ${
                    mode === "network" ? "bg-cyan-500/25 border-cyan-400 text-cyan-200" : "bg-card border-border text-muted-foreground"
                  }`}
                >
                  <Train className="w-3.5 h-3.5" /> Network
                </button>
                <button
                  type="button"
                  onClick={() => { setMode("sell"); setFirstRailEdge(null); }}
                  className={`py-2 px-2 rounded-lg text-xs font-bold border flex items-center justify-center gap-1 ${
                    mode === "sell" ? "bg-emerald-500/25 border-emerald-400 text-emerald-200" : "bg-card border-border text-muted-foreground"
                  }`}
                >
                  <Beer className="w-3.5 h-3.5" /> Sell
                </button>
                <button
                  type="button"
                  onClick={() => setMode("develop")}
                  className={`py-2 px-2 rounded-lg text-xs font-bold border flex items-center justify-center gap-1 ${
                    mode === "develop" ? "bg-violet-500/25 border-violet-400 text-violet-200" : "bg-card border-border text-muted-foreground"
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" /> Develop
                </button>
                <button
                  type="button"
                  onClick={() => onAction("loan", { card_idx: safeCardIdx })}
                  className="py-2 px-2 rounded-lg text-xs font-bold bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 flex items-center justify-center gap-1"
                >
                  <Landmark className="w-3.5 h-3.5" /> Loan +£30
                </button>
                <button
                  type="button"
                  disabled={activePlayer.hand.length < 3}
                  onClick={() => onAction("scout", { card_idx: safeCardIdx })}
                  className="py-2 px-2 rounded-lg text-xs font-bold bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-40 border border-sky-500/40 text-sky-200 flex items-center justify-center gap-1"
                >
                  <Compass className="w-3.5 h-3.5" /> Scout
                </button>
              </div>

              {mode === "build" && (
                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <div>Optional preferred dual-slot industry, then click a highlighted slot on the map:</div>
                  <div className="flex flex-wrap gap-1">
                    {INDUSTRIES.map((ind) => {
                      const lvlIdx = activePlayer.mat_next[ind];
                      const sp = lvlIdx < 4 ? INDUSTRY_SPECS[ind][lvlIdx] : null;
                      return (
                        <button
                          key={ind}
                          type="button"
                          onClick={() => setChosenBuildInd((prev) => (prev === ind ? null : ind))}
                          className={`px-2 py-1 rounded border text-[10px] font-bold ${
                            chosenBuildInd === ind ? "bg-emerald-500/25 border-emerald-400 text-white" : "bg-card border-border text-muted-foreground"
                          }`}
                        >
                          {IND_SHORT[ind].label} {sp ? `(£${sp.cost})` : "Max"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {mode === "network" && (
                <div className="text-xs text-muted-foreground space-y-1.5">
                  <div>
                    Click a green route on the map ({boardState.era === "CANAL" ? "Canal £3" : doubleRail ? "Double Rail £15 + 2 Coal + 1 Beer" : "Rail £5 + 1 Coal"}).
                  </div>
                  {boardState.era === "RAIL" && (
                    <button
                      type="button"
                      onClick={() => { setDoubleRail((d) => !d); setFirstRailEdge(null); }}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${
                        doubleRail ? "bg-amber-500/25 border-amber-400 text-amber-200" : "bg-card border-border text-muted-foreground"
                      }`}
                    >
                      {doubleRail ? "Double Rail Active (Pick 2 links)" : "Enable Double Rail (£15+2C+Beer)"}
                    </button>
                  )}
                </div>
              )}

              {mode === "develop" && (
                <div className="space-y-2 text-xs">
                  <div className="text-muted-foreground">Select 1–2 lowest tiles to Develop (costs 1 Iron each):</div>
                  <div className="flex flex-wrap gap-1">
                    {INDUSTRIES.map((ind) => (
                      <button
                        key={ind}
                        type="button"
                        onClick={() => toggleDevInd(ind)}
                        className={`px-2 py-1 rounded border text-[11px] font-bold ${
                          devInds.includes(ind) ? "bg-violet-500/30 border-violet-400 text-white" : "bg-card border-border text-muted-foreground"
                        }`}
                      >
                        {IND_SHORT[ind].label} (L{Math.min(4, activePlayer.mat_next[ind] + 1)})
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={devInds.length === 0}
                    onClick={() => { onAction("develop", { card_idx: safeCardIdx, industries: devInds }); setDevInds([]); }}
                    className="w-full py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white font-bold"
                  >
                    Confirm Develop ({devInds.length} tile{devInds.length === 1 ? "" : "s"})
                  </button>
                </div>
              )}

              {mode === "sell" && (
                <div className="space-y-1.5 text-xs">
                  {sellableItems.length === 0 ? (
                    <div className="text-muted-foreground">No unflipped Cotton, Manufactures, or Pottery linked to an accepting Merchant.</div>
                  ) : (
                    sellableItems.map((it) => (
                      <div key={`${it.cityId}-${it.slotIdx}`} className="rounded-lg bg-card border border-border p-2 space-y-1">
                        <div className="font-bold text-heading">
                          {NODES[it.cityId].name} — L{it.level} {IND_SHORT[it.industry].label} (+{it.vp} VP)
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {it.merchants.map((mid) => (
                            <button
                              key={mid}
                              type="button"
                              onClick={() => onAction("sell", { card_idx: safeCardIdx, city_id: it.cityId, slot_idx: it.slotIdx, merchant_id: mid })}
                              className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                            >
                              Sell → {NODES[mid].name}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Industrial Ledger Log */}
          <div className="rounded-2xl bg-card/95 border border-border p-3 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Industrial Ledger</div>
            <div className="max-h-36 overflow-y-auto space-y-1 text-xs text-muted-foreground">
              {[...boardState.log].reverse().map((line, i) => (
                <div key={i} className="border-b border-slate-800/50 pb-1">{line}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
