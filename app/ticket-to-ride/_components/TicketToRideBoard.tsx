"use client";

import React, { useMemo, useState } from "react";
import {
  CARD_VISUAL,
  CITIES,
  PLAYER_STYLES,
  ROUTES,
  RouteMeta,
  TICKETS,
  TRAIN_CARD_COLORS,
  TtrBoardState,
  TtrColor,
  areCitiesConnected,
  getPaymentOptions,
} from "../_lib/ttrEngine";
import { NA_LAND_PATHS } from "../_lib/ttrMapPaths";
import { Layers, Ticket, Eye, EyeOff, CheckCircle2, TrainFront } from "lucide-react";

interface TicketToRideBoardProps {
  boardState: TtrBoardState;
  currentTurn: TtrColor | null;
  activeColor: TtrColor | null;
  playerNames: Record<string, string>;
  canInteract: boolean;
  isLocalMode?: boolean;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

export function TicketToRideBoard({
  boardState,
  currentTurn,
  activeColor,
  playerNames,
  canInteract,
  isLocalMode = false,
  onAction,
}: TicketToRideBoardProps) {
  const [selectedTickets, setSelectedTickets] = useState<number[]>([]);
  const [pendingGrayRoute, setPendingGrayRoute] = useState<RouteMeta | null>(null);
  const [privacyTurnKey, setPrivacyTurnKey] = useState<string | null>(null);

  const phase = boardState.phase;
  const viewColor = activeColor ?? currentTurn ?? boardState.turn_order[0];
  const curTurnKey = `${currentTurn ?? ""}-${phase}-${boardState.draws_left}`;
  const isPrivacyRevealed = !isLocalMode || privacyTurnKey === curTurnKey;

  const myHand = useMemo(() => boardState.hands?.[viewColor] ?? [], [boardState.hands, viewColor]);
  const myTickets = boardState.tickets?.[viewColor] ?? [];

  const handCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of TRAIN_CARD_COLORS) counts[c] = 0;
    for (const card of myHand) counts[card] = (counts[card] || 0) + 1;
    return counts;
  }, [myHand]);

  // Compute claimable routes when active player is at start of play phase
  const claimableMap = useMemo(() => {
    const map = new Map<number, ReturnType<typeof getPaymentOptions>>();
    if (!canInteract || phase !== "play" || boardState.draws_left !== 2 || !currentTurn) return map;
    const trains = boardState.trains_left[currentTurn] ?? 0;
    const nPlayers = boardState.turn_order.length;
    const hand = boardState.hands[currentTurn] || [];

    for (const r of ROUTES) {
      if (boardState.claimed_routes[r.id] !== null || trains < r.length) continue;
      if (r.is_double) {
        const pair = [r.city1, r.city2].sort().join("|");
        const sibOwners = ROUTES.filter(
          (sr) => sr.id !== r.id && [sr.city1, sr.city2].sort().join("|") === pair && boardState.claimed_routes[sr.id] !== null
        ).map((sr) => boardState.claimed_routes[sr.id]);
        if ((nPlayers <= 3 && sibOwners.length > 0) || sibOwners.includes(currentTurn)) continue;
      }
      const opts = getPaymentOptions(hand, r.length, r.color);
      if (opts.length > 0) map.set(r.id, opts);
    }
    return map;
  }, [canInteract, phase, boardState, currentTurn]);

  const highlightedCities = useMemo(() => {
    const set = new Set<string>();
    if (phase === "keep_tickets" && canInteract) {
      for (const tid of boardState.pending_tickets || []) {
        const tm = TICKETS[tid];
        if (tm) {
          set.add(tm.city1);
          set.add(tm.city2);
        }
      }
    }
    return set;
  }, [phase, canInteract, boardState.pending_tickets]);

  const handleRouteClick = (r: RouteMeta) => {
    const opts = claimableMap.get(r.id);
    if (!opts || opts.length === 0) return;
    if (r.color === "GRAY" && opts.length > 1) {
      setPendingGrayRoute(r);
      return;
    }
    onAction("claim_route", { route_id: r.id, pay_color: opts[0].color });
  };

  const toggleKeepTicket = (idx: number) => {
    setSelectedTickets((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
    );
  };

  return (
    <div className="w-full flex flex-col gap-3 select-none">
      {/* Turn Status & Card Market Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 bg-card border border-cyan-500/30 rounded-[6px] surface-3d-inset">
        <div className="flex items-center gap-2.5">
          {currentTurn && <span className={`w-3.5 h-3.5 rounded-full ${PLAYER_STYLES[currentTurn].dot}`} />}
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-100">
              {boardState.winner
                ? `${playerNames[boardState.winner] || boardState.winner} Wins (${boardState.scores[boardState.winner]} pts)!`
                : phase === "keep_tickets"
                  ? `${playerNames[currentTurn!] || currentTurn} • Select at least ${boardState.min_keep} Destination Ticket(s)`
                  : `${playerNames[currentTurn!] || currentTurn} • ${
                      boardState.draws_left === 1 ? "Draw 1 More Train Card" : "Claim Route, Draw Cards, or Draw Tickets"
                    }`}
            </p>
            <p className="font-mono text-[10px] text-muted-foreground mt-0.5">
              {boardState.final_turns_left !== null
                ? `FINAL ROUND • ${boardState.final_turns_left} turn(s) remaining`
                : `Deck: ${boardState.train_deck.length} Trains • ${boardState.ticket_deck.length} Tickets`}
            </p>
          </div>
        </div>

        {/* Face-Up 5-Card Market + Blind Deck + Tickets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {boardState.market.map((card, idx) => {
            const cv = CARD_VISUAL[card];
            const disabled =
              !canInteract ||
              phase !== "play" ||
              (card === "LOCO" && boardState.draws_left === 1);
            return (
              <button
                key={`mkt-${idx}-${card}`}
                type="button"
                disabled={disabled}
                onClick={() => onAction("draw_market", { index: idx })}
                className={`px-2.5 py-1.5 rounded-[4px] border text-[11px] font-black font-mono transition-all ${cv.badge} ${
                  disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer hover:scale-105 shadow-sm"
                }`}
              >
                {cv.label}
              </button>
            );
          })}

          <button
            type="button"
            disabled={!canInteract || phase !== "play"}
            onClick={() => onAction("draw_deck")}
            className="px-3 py-1.5 rounded-[4px] bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-200 font-mono text-[11px] font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" /> Deck
          </button>

          <button
            type="button"
            disabled={!canInteract || phase !== "play" || boardState.draws_left !== 2 || !boardState.ticket_deck.length}
            onClick={() => {
              setSelectedTickets([]);
              onAction("draw_tickets");
            }}
            className="px-3 py-1.5 rounded-[4px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono text-[11px] font-black flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          >
            <Ticket className="w-3.5 h-3.5" /> Tickets
          </button>
        </div>
      </div>

      {/* Opening / Mid-Game Destination Ticket Selector */}
      {canInteract && phase === "keep_tickets" && boardState.pending_tickets.length > 0 && (
        <div className="bg-amber-500/15 border border-amber-400/50 rounded-[6px] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-black uppercase text-amber-600 dark:text-amber-300">
              Choose at least {boardState.min_keep} Destination Ticket(s) to Keep
            </p>
            <button
              type="button"
              disabled={selectedTickets.length < boardState.min_keep}
              onClick={() => {
                const chosen = [...selectedTickets];
                setSelectedTickets([]);
                onAction("keep_tickets", { indices: chosen });
              }}
              className="px-3.5 py-1.5 rounded-[4px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono text-xs font-black disabled:opacity-40 cursor-pointer"
            >
              Confirm ({selectedTickets.length}/{boardState.pending_tickets.length})
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {boardState.pending_tickets.map((tid, idx) => {
              const tm = TICKETS[tid];
              const picked = selectedTickets.includes(idx);
              return (
                <button
                  key={tid}
                  type="button"
                  onClick={() => toggleKeepTicket(idx)}
                  className={`p-2.5 rounded-[5px] border text-left transition-all cursor-pointer ${
                    picked
                      ? "bg-emerald-500/20 border-emerald-400 text-white"
                      : "bg-card/90 border-border text-muted-foreground hover:border-slate-500"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{tm.city1} ↔ {tm.city2}</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black">
                      +{tm.points}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Gray Route Card Color Payment Picker */}
      {pendingGrayRoute && (
        <div className="bg-cyan-500/15 border border-cyan-400/50 rounded-[6px] p-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-cyan-200">
            Claim Gray track <strong>{pendingGrayRoute.city1} ↔ {pendingGrayRoute.city2}</strong> ({pendingGrayRoute.length} cars) using:
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {getPaymentOptions(myHand, pendingGrayRoute.length, "GRAY").map((opt) => (
              <button
                key={opt.color}
                type="button"
                onClick={() => {
                  const rid = pendingGrayRoute.id;
                  setPendingGrayRoute(null);
                  onAction("claim_route", { route_id: rid, pay_color: opt.color });
                }}
                className={`px-2.5 py-1 rounded-[4px] border text-[11px] font-mono font-black cursor-pointer ${CARD_VISUAL[opt.color].badge}`}
              >
                {opt.colorUsed} {opt.color}
                {opt.locoUsed > 0 ? ` + ${opt.locoUsed} Wild` : ""}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPendingGrayRoute(null)}
              className="px-2.5 py-1 rounded-[4px] bg-surface-subtle border border-border text-muted-foreground text-[11px] font-bold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Real Natural Earth North America Railway Map */}
      <div className="bg-card border-2 border-cyan-500/35 rounded-[6px] p-1.5 shadow-2xl overflow-hidden">
        <svg viewBox="0 0 1000 560" className="w-full h-auto block rounded-[4px]">
          <defs>
            <radialGradient id="ttrOcean" cx="50%" cy="50%" r="68%">
              <stop offset="0%" stopColor="#0f2942" />
              <stop offset="100%" stopColor="#030b16" />
            </radialGradient>
          </defs>
          <rect x="0" y="0" width="1000" height="560" fill="url(#ttrOcean)" />

          {/* Real North America Coastlines */}
          {NA_LAND_PATHS.map((p, idx) => (
            <path
              key={`na-${idx}`}
              d={p.d}
              fill={p.admin === "United States of America" ? "#1e293b" : "#131c2e"}
              stroke="#334155"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          ))}

          {/* Railway Tracks (Unclaimed dashed segments + Claimed vivid rail beds) */}
          {ROUTES.map((r) => {
            const p1 = CITIES[r.city1];
            const p2 = CITIES[r.city2];
            if (!p1 || !p2) return null;
            const dx = p2[0] - p1[0];
            const dy = p2[1] - p1[1];
            const dist = Math.hypot(dx, dy) || 1;
            const nx = -dy / dist;
            const ny = dx / dist;
            const offset = r.is_double ? (r.slot === 0 ? -4.2 : 4.2) : 0;
            const x1 = p1[0] + nx * offset;
            const y1 = p1[1] + ny * offset;
            const x2 = p2[0] + nx * offset;
            const y2 = p2[1] + ny * offset;

            const owner = boardState.claimed_routes[r.id];
            const isClaimable = claimableMap.has(r.id);
            const trackColor = owner ? PLAYER_STYLES[owner].fill : CARD_VISUAL[r.color].hex;

            return (
              <g
                key={`route-${r.id}`}
                onClick={() => {
                  if (isClaimable) handleRouteClick(r);
                }}
                className={isClaimable ? "cursor-pointer" : undefined}
              >
                <title>
                  {`${r.city1} ↔ ${r.city2} • Length ${r.length} (${r.color})${owner ? ` — Claimed by ${owner}` : isClaimable ? " — Click to Claim!" : ""}`}
                </title>
                {/* Wide invisible hit target for easy track clicking */}
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="10" />

                {owner ? (
                  <>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffffff" strokeWidth="5.8" strokeLinecap="round" opacity="0.85" />
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={trackColor} strokeWidth="3.8" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    {isClaimable && (
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#facc15" strokeWidth="6.5" opacity="0.7" strokeLinecap="round" />
                    )}
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={trackColor}
                      strokeWidth="3.2"
                      strokeDasharray="6 3"
                      opacity={isClaimable ? 1 : 0.72}
                    />
                  </>
                )}

                {/* Tiny route length badge at midpoint */}
                {(!owner || isClaimable) && (
                  <circle
                    cx={(x1 + x2) / 2}
                    cy={(y1 + y2) / 2}
                    r="5.2"
                    fill={isClaimable ? "#facc15" : "#09111f"}
                    stroke={trackColor}
                    strokeWidth="1.2"
                  />
                )}
                {(!owner || isClaimable) && (
                  <text
                    x={(x1 + x2) / 2}
                    y={(y1 + y2) / 2 + 2.5}
                    textAnchor="middle"
                    fill={isClaimable ? "#0f172a" : "#e2e8f0"}
                    fontSize="6.5"
                    fontWeight="900"
                    fontFamily="monospace"
                    pointerEvents="none"
                  >
                    {r.length}
                  </text>
                )}
              </g>
            );
          })}

          {/* 36 Cities */}
          {Object.entries(CITIES).map(([name, [cx, cy]]) => {
            const isTicketCity = highlightedCities.has(name);
            return (
              <g key={name} pointerEvents="none">
                {isTicketCity && (
                  <circle cx={cx} cy={cy} r="10.5" fill="none" stroke="#facc15" strokeWidth="2.5" />
                )}
                <circle cx={cx} cy={cy} r="5.2" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
                <text
                  x={cx}
                  y={cy - 7.5}
                  textAnchor="middle"
                  fill="#ffffff"
                  stroke="#020617"
                  strokeWidth="2.5"
                  paintOrder="stroke"
                  fontSize="8.5"
                  fontWeight="800"
                  fontFamily="sans-serif"
                >
                  {name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Private Hand + Active Destination Tickets */}
      <div className="bg-card border border-cyan-500/25 rounded-[6px] p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrainFront className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <h3 className="font-mono text-xs font-black uppercase text-cyan-200">
              {playerNames[viewColor] || viewColor}&apos;s Train Cards &amp; Tickets
            </h3>
          </div>
          {isLocalMode && (
            <button
              type="button"
              onClick={() => setPrivacyTurnKey(isPrivacyRevealed ? null : curTurnKey)}
              className="px-2.5 py-1 rounded-[4px] bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-mono font-bold text-cyan-300 flex items-center gap-1 cursor-pointer"
            >
              {isPrivacyRevealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              {isPrivacyRevealed ? "Hide Hand" : "Reveal Hand"}
            </button>
          )}
        </div>

        {!isPrivacyRevealed ? (
          <div className="py-5 text-center border border-dashed border-border rounded-[4px]">
            <p className="text-xs text-muted-foreground">
              Pass device to <strong>{playerNames[viewColor] || viewColor}</strong> and tap &quot;Reveal Hand&quot;.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {TRAIN_CARD_COLORS.map((c) => (
                <div
                  key={c}
                  className={`px-2.5 py-1 rounded-[4px] border text-[11px] font-mono font-black flex items-center gap-1.5 ${CARD_VISUAL[c].badge} ${
                    handCounts[c] === 0 ? "opacity-35" : ""
                  }`}
                >
                  <span>{CARD_VISUAL[c].label}</span>
                  <span>×{handCounts[c]}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 pt-2 border-t border-border">
              {myTickets.map((tid) => {
                const tm = TICKETS[tid];
                const done = areCitiesConnected(boardState.claimed_routes, viewColor, tm.city1, tm.city2);
                return (
                  <div
                    key={tid}
                    className={`px-2.5 py-1.5 rounded-[4px] border text-[11px] flex items-center justify-between gap-2 ${
                      done
                        ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-200"
                        : "bg-card/90 border-border text-foreground"
                    }`}
                  >
                    <span className="truncate font-semibold">{tm.city1} ↔ {tm.city2}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                      <span className="font-mono font-black text-amber-600 dark:text-amber-300">+{tm.points}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
