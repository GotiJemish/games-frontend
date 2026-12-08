"use client";

import React, { useMemo, useState } from "react";
import { Swords, Footprints, Heart, Shield, Flame, Lock, Coins, SkipForward, Skull } from "lucide-react";
import {
  ELEMENTS,
  ElementType,
  GhColor,
  GloomhavenBoardState,
  MERCENARY_CLASSES,
  coordKey,
  hexDist,
  parseCoord,
  reachableHexes,
} from "../_lib/gloomhavenEngine";

interface GloomhavenBoardProps {
  boardState: GloomhavenBoardState;
  currentTurn: GhColor | null;
  myColor?: GhColor | null;
  isMyTurn: boolean;
  playerNames?: Partial<Record<GhColor, string>>;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

export const GH_COLOR_META: Record<
  GhColor,
  { label: string; short: string; fill: string; border: string; pill: string; text: string }
> = {
  RED: { label: "Inox Brute", short: "BR", fill: "#be123c", border: "#fda4af", pill: "bg-rose-600", text: "text-rose-300" },
  BLUE: { label: "Spellweaver", short: "SW", fill: "#0369a1", border: "#7dd3fc", pill: "bg-sky-600", text: "text-sky-300" },
  GREEN: { label: "Scoundrel", short: "SC", fill: "#15803d", border: "#86efac", pill: "bg-emerald-600", text: "text-emerald-300" },
  YELLOW: { label: "Cragheart", short: "CH", fill: "#b45309", border: "#fcd34d", pill: "bg-amber-600", text: "text-amber-300" },
};

const ELEMENT_META: Record<ElementType, { label: string; color: string }> = {
  FIRE: { label: "Fire", color: "text-orange-400 border-orange-500/50 bg-orange-500/20" },
  ICE: { label: "Ice", color: "text-cyan-300 border-cyan-400/50 bg-cyan-500/20" },
  AIR: { label: "Air", color: "text-slate-200 border-slate-400/50 bg-slate-500/20" },
  EARTH: { label: "Earth", color: "text-lime-400 border-lime-500/50 bg-lime-500/20" },
  LIGHT: { label: "Light", color: "text-amber-300 border-amber-400/50 bg-amber-500/20" },
  DARK: { label: "Dark", color: "text-violet-300 border-violet-500/50 bg-violet-500/20" },
};

function hexVertices(cx: number, cy: number, r: number): Array<[number, number]> {
  return [-90, -30, 30, 90, 150, 210].map((deg) => {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  });
}

function ptsString(pts: Array<[number, number]>): string {
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

function axialToPixel(q: number, r: number, size: number): [number, number] {
  return [size * Math.sqrt(3) * (q + r / 2), size * 1.5 * r];
}

export function GloomhavenBoard({
  boardState,
  currentTurn,
  myColor,
  isMyTurn,
  playerNames,
  onAction,
}: GloomhavenBoardProps) {
  const [pickedCards, setPickedCards] = useState<string[]>([]);
  const [initCardId, setInitCardId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    cardId: string;
    half: "top" | "bottom";
    mode: "card" | "basic";
    kind: "move" | "attack";
    value: number;
    range: number;
    jump?: boolean;
  } | null>(null);

  const activeColor: GhColor = (currentTurn ?? myColor ?? boardState.turn_order[0]) as GhColor;
  const activeMerc = boardState.mercenaries[activeColor];
  const actingCardList = activeMerc ? MERCENARY_CLASSES[activeColor].cards : [];

  // Reachable / Targetable hex highlights while player is aiming Move or Attack
  const { moveTargets, attackTargets } = useMemo(() => {
    if (!isMyTurn || boardState.phase !== "play_turn" || !pendingAction || !activeMerc) {
      return { moveTargets: new Set<string>(), attackTargets: new Set<string>() };
    }
    if (pendingAction.kind === "move") {
      return {
        moveTargets: reachableHexes(boardState, activeMerc.q, activeMerc.r, pendingAction.value, Boolean(pendingAction.jump), false),
        attackTargets: new Set<string>(),
      };
    }
    const atkSet = new Set<string>();
    Object.values(boardState.monsters).forEach((m) => {
      if (m.hp > 0 && hexDist(activeMerc.q, activeMerc.r, m.q, m.r) <= pendingAction.range) {
        atkSet.add(coordKey(m.q, m.r));
      }
    });
    return { moveTargets: new Set<string>(), attackTargets: atkSet };
  }, [isMyTurn, boardState, pendingAction, activeMerc]);

  const HEX_R = 26;
  const { viewBox, hexList } = useMemo(() => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const list = Object.entries(boardState.tiles).map(([k, t]) => {
      const [q, r] = parseCoord(k);
      const [cx, cy] = axialToPixel(q, r, HEX_R);
      minX = Math.min(minX, cx);
      maxX = Math.max(maxX, cx);
      minY = Math.min(minY, cy);
      maxY = Math.max(maxY, cy);
      return { key: k, q, r, cx, cy, tile: t };
    });
    const pad = HEX_R * 1.45;
    return {
      viewBox: `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(maxX - minX + pad * 2).toFixed(1)} ${(maxY - minY + pad * 2).toFixed(1)}`,
      hexList: list,
    };
  }, [boardState.tiles]);

  const togglePickCard = (cid: string) => {
    setPickedCards((prev) => {
      if (prev.includes(cid)) {
        const nxt = prev.filter((x) => x !== cid);
        if (initCardId === cid) setInitCardId(nxt[0] ?? null);
        return nxt;
      }
      if (prev.length >= 2) {
        setInitCardId(cid);
        return [prev[1], cid];
      }
      const nxt = [...prev, cid];
      if (!initCardId) setInitCardId(cid);
      return nxt;
    });
  };

  const handleLockCards = () => {
    if (pickedCards.length !== 2) return;
    onAction("select_cards", {
      card1_id: pickedCards[0],
      card2_id: pickedCards[1],
      initiative_card_id: initCardId ?? pickedCards[0],
    });
    setPickedCards([]);
    setInitCardId(null);
  };

  const handleClickHalf = (cardId: string, half: "top" | "bottom", mode: "card" | "basic") => {
    const cdef = actingCardList.find((c) => c.id === cardId);
    if (!cdef) return;
    const spec =
      mode === "basic"
        ? half === "top"
          ? { kind: "attack" as const, value: 2, range: 1 }
          : { kind: "move" as const, value: 2, jump: false }
        : cdef[half];

    if (spec.kind === "move" || spec.kind === "attack") {
      setPendingAction({
        cardId,
        half,
        mode,
        kind: spec.kind,
        value: spec.value,
        range: "range" in spec && spec.range ? spec.range : 1,
        jump: "jump" in spec ? Boolean(spec.jump) : false,
      });
    } else {
      setPendingAction(null);
      onAction("play_half", { card_id: cardId, half, mode });
    }
  };

  const handleHexClick = (q: number, r: number) => {
    if (!pendingAction || !isMyTurn || boardState.phase !== "play_turn") return;
    const k = coordKey(q, r);
    if (pendingAction.kind === "move" && moveTargets.has(k)) {
      onAction("play_half", {
        card_id: pendingAction.cardId,
        half: pendingAction.half,
        mode: pendingAction.mode,
        target_q: q,
        target_r: r,
      });
      setPendingAction(null);
    } else if (pendingAction.kind === "attack" && attackTargets.has(k)) {
      onAction("play_half", {
        card_id: pendingAction.cardId,
        half: pendingAction.half,
        mode: pendingAction.mode,
        target_q: q,
        target_r: r,
      });
      setPendingAction(null);
    }
  };

  const aliveMons = Object.values(boardState.monsters).filter((m) => m.hp > 0);
  const monMap = useMemo(() => {
    const map: Record<string, typeof aliveMons[number]> = {};
    aliveMons.forEach((m) => { map[coordKey(m.q, m.r)] = m; });
    return map;
  }, [aliveMons]);

  const mercMap = useMemo(() => {
    const map: Record<string, GhColor> = {};
    boardState.turn_order.forEach((c) => {
      const m = boardState.mercenaries[c];
      if (m && !m.exhausted) map[coordKey(m.q, m.r)] = c;
    });
    return map;
  }, [boardState.mercenaries, boardState.turn_order]);

  return (
    <div className="space-y-4">
      {/* Top Scenario Banner + Elements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-6 rounded-2xl bg-card/95 border border-orange-500/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-1.5">
              <Swords className="w-4 h-4" />
              {boardState.scenario_name} • Round {boardState.round}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {boardState.phase === "finished"
                ? boardState.outcome === "victory"
                  ? "🏆 Black Barrow Cleared — Victory!"
                  : "💀 Party Exhausted — Scenario Failed"
                : isMyTurn
                ? boardState.phase === "select_cards"
                  ? `${playerNames?.[activeColor] ?? activeColor}: Choose 2 Ability Cards or Rest`
                  : `${playerNames?.[activeColor] ?? activeColor}: Play Top + Bottom Actions`
                : `Waiting for ${playerNames?.[activeColor] ?? activeColor}...`}
            </div>
          </div>
          <div className="text-xs text-muted-foreground flex gap-3">
            <span>Rooms: <strong className="text-amber-600 dark:text-amber-300">{boardState.revealed_rooms.length}/3</strong></span>
            <span>Enemies: <strong className="text-rose-300">{aliveMons.length}</strong></span>
          </div>
        </div>

        {/* Elements Infusion Strip */}
        <div className="lg:col-span-6 rounded-2xl bg-card/95 border border-border p-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Elements:</span>
          <div className="flex flex-wrap gap-1.5">
            {ELEMENTS.map((el) => {
              const lvl = boardState.elements[el] ?? 0;
              const meta = ELEMENT_META[el];
              return (
                <div
                  key={el}
                  className={`px-2 py-1 rounded-lg border text-[10px] font-bold ${
                    lvl === 2
                      ? meta.color
                      : lvl === 1
                      ? `${meta.color} opacity-60`
                      : "bg-slate-900/70 border-slate-800 text-slate-500"
                  }`}
                >
                  {meta.label} {lvl === 2 ? "● Strong" : lvl === 1 ? "◐ Waning" : "○"}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Party Status Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {boardState.turn_order.map((c) => {
          const m = boardState.mercenaries[c];
          const meta = GH_COLOR_META[c];
          const isTurn = currentTurn === c && boardState.phase !== "finished";
          return (
            <div
              key={c}
              className={`rounded-xl p-3 border ${
                m.exhausted
                  ? "bg-surface-subtle border-border opacity-55"
                  : isTurn
                  ? "bg-[#111b33] border-orange-400 ring-1 ring-orange-400/50"
                  : "bg-card/95 border-border"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`text-xs font-extrabold ${meta.text}`}>
                  {playerNames?.[c] ?? meta.label}
                </span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold text-white ${meta.pill}`}>
                  {meta.short}
                </span>
              </div>
              <div className="text-[11px] text-muted-foreground">{m.class_name}</div>
              <div className="mt-2 flex items-center justify-between text-xs text-foreground">
                <span className="flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  <strong>{m.hp}</strong>/{m.max_hp}
                </span>
                {m.shield > 0 && (
                  <span className="flex items-center gap-0.5 text-sky-700 dark:text-sky-300 font-bold">
                    <Shield className="w-3 h-3" /> {m.shield}
                  </span>
                )}
                <span className="flex items-center gap-1 text-amber-600 dark:text-amber-300">
                  <Coins className="w-3 h-3" /> {m.gold}g
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground">
                <span>Hand: <strong className="text-white">{m.hand.length}</strong></span>
                <span>Disc: <strong>{m.discard.length}</strong></span>
                <span>Lost: <strong className="text-rose-300">{m.lost.length}</strong></span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split: Dungeon Hex Grid + Active Monster Cards / Combat Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 rounded-2xl bg-card border border-orange-500/25 p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-heading flex items-center gap-2">
              {pendingAction ? (
                <span className="text-amber-600 dark:text-amber-300 animate-pulse">
                  Click a highlighted hex to {pendingAction.kind.toUpperCase()} ({pendingAction.value})
                </span>
              ) : (
                "Black Barrow Crypt — Axial Hex Map"
              )}
            </span>
            {pendingAction && (
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="px-2.5 py-1 rounded-lg bg-surface-subtle hover:bg-surface-hover text-foreground text-xs font-bold"
              >
                Cancel Aim
              </button>
            )}
          </div>

          <div className="w-full rounded-xl bg-gradient-to-b from-slate-950 to-[#0c111e] border border-border overflow-hidden">
            <svg viewBox={viewBox} className="w-full h-[330px] sm:h-[400px] select-none" preserveAspectRatio="xMidYMid meet">
              {hexList.map(({ key, q, r, cx, cy, tile }) => {
                const verts = hexVertices(cx, cy, HEX_R - 1);
                const isMove = moveTargets.has(key);
                const isAtk = attackTargets.has(key);
                const mercC = mercMap[key];
                const mon = monMap[key];

                let fill = tile.open ? "#1e293b" : "#090d16";
                if (tile.terrain === "OBSTACLE") fill = tile.open ? "#334155" : "#0f172a";
                if (tile.terrain === "TRAP" && tile.open) fill = "#451a03";
                if (tile.terrain === "DOOR") fill = tile.open ? "#3f2e18" : "#78350f";

                let stroke = tile.open ? "#475569" : "#1e293b";
                if (tile.terrain === "DOOR" && !tile.open) stroke = "#f59e0b";
                if (isMove) stroke = "#34d399";
                if (isAtk) stroke = "#f43f5e";

                return (
                  <g
                    key={key}
                    onClick={() => handleHexClick(q, r)}
                    className={isMove || isAtk ? "cursor-pointer" : undefined}
                  >
                    <polygon
                      points={ptsString(verts)}
                      fill={isMove ? "rgba(16,185,129,0.28)" : isAtk ? "rgba(244,63,94,0.35)" : fill}
                      stroke={stroke}
                      strokeWidth={isMove || isAtk ? 2.4 : 1.1}
                    />
                    {tile.terrain === "OBSTACLE" && tile.open && (
                      <text x={cx} y={cy + 3.5} textAnchor="middle" fontSize={11} fill="#94a3b8">🪨</text>
                    )}
                    {tile.terrain === "TRAP" && tile.open && (
                      <text x={cx} y={cy + 3.5} textAnchor="middle" fontSize={11} fill="#fb923c">⚠</text>
                    )}
                    {tile.terrain === "DOOR" && !tile.open && (
                      <text x={cx} y={cy + 3.5} textAnchor="middle" fontSize={11} fill="#fbbf24">🚪</text>
                    )}
                    {tile.open && tile.coin && !mon && !mercC && (
                      <circle cx={cx} cy={cy} r={5} fill="#fbbf24" stroke="#78350f" strokeWidth={1.2} />
                    )}
                    {tile.open && tile.treasure && !mon && !mercC && (
                      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={12}>💎</text>
                    )}

                    {/* Monster token */}
                    {mon && (
                      <g>
                        <circle
                          cx={cx}
                          cy={cy - 2}
                          r={13}
                          fill={mon.elite ? "#7f1d1d" : "#450a0a"}
                          stroke={isAtk ? "#fde047" : mon.elite ? "#fbbf24" : "#f87171"}
                          strokeWidth={isAtk ? 2.4 : 1.6}
                        />
                        <text x={cx} y={cy + 1.5} textAnchor="middle" fontSize={9} fontWeight={800} fill="#fecaca">
                          {mon.kind === "CULTIST_BOSS" ? "BOSS" : mon.kind === "BANDIT_ARCHER" ? "ARC" : mon.kind === "LIVING_BONES" ? "BON" : "GRD"}
                        </text>
                        <rect x={cx - 11} y={cy + 9} width={22} height={7} rx={3} fill="#020617" />
                        <text x={cx} y={cy + 14.5} textAnchor="middle" fontSize={6.5} fontWeight={800} fill="#fda4af">
                          {mon.hp}/{mon.max_hp}
                        </text>
                      </g>
                    )}

                    {/* Mercenary token */}
                    {mercC && (
                      <g>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={13}
                          fill={GH_COLOR_META[mercC].fill}
                          stroke={currentTurn === mercC ? "#ffffff" : GH_COLOR_META[mercC].border}
                          strokeWidth={currentTurn === mercC ? 2.5 : 1.6}
                        />
                        <text x={cx} y={cy + 3.5} textAnchor="middle" fontSize={9.5} fontWeight={900} fill="#ffffff">
                          {GH_COLOR_META[mercC].short}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
            <span>🚪 Door (Step onto to reveal next room)</span>
            <span>🪨 Pillar (Jump only)</span>
            <span>⚠ Spike Trap (-3 HP unless Jump)</span>
            <span>💎 Treasure Chest (+15g, +10 XP)</span>
          </div>
        </div>

        {/* Right: Initiative Order + Monster Actions + Log */}
        <div className="lg:col-span-4 space-y-3">
          {boardState.initiative_order.length > 0 && (
            <div className="rounded-2xl bg-card/95 border border-border p-3 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Round {boardState.round} Initiative Order
              </div>
              <div className="flex flex-wrap gap-1.5">
                {boardState.initiative_order.map((actor, idx) => {
                  const isCur = idx === boardState.initiative_idx - 1 && boardState.phase === "play_turn";
                  const done = idx < boardState.initiative_idx - 1;
                  return (
                    <span
                      key={`${actor.id}-${idx}`}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                        isCur
                          ? "bg-orange-500/25 border-orange-400 text-orange-200"
                          : done
                          ? "bg-card border-border text-slate-500 line-through"
                          : actor.type === "MONSTER"
                          ? "bg-rose-950/60 border-rose-500/40 text-rose-300"
                          : "bg-card border-border text-foreground"
                      }`}
                    >
                      {String(actor.init).padStart(2, "0")} • {actor.id.replace("_", " ")}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {Object.keys(boardState.monster_actions).length > 0 && (
            <div className="rounded-2xl bg-card/95 border border-rose-500/30 p-3 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <Skull className="w-3.5 h-3.5" /> Monster Action Cards
              </div>
              {Object.entries(boardState.monster_actions).map(([kind, act]) => (
                <div key={kind} className="text-xs text-foreground bg-card/90 border border-border rounded-lg px-2.5 py-1.5">
                  <span className="font-bold text-rose-300">[{act.init}] {kind.replace("_", " ")}:</span>{" "}
                  <span>{act.desc}</span>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-2xl bg-card/95 border border-border p-3 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Dungeon Combat Log
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1 text-xs text-muted-foreground">
              {[...boardState.combat_log].reverse().map((line, i) => (
                <div key={i} className="border-b border-slate-800/50 pb-1">
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Hand / Active Action Panel */}
      {isMyTurn && activeMerc && boardState.phase === "select_cards" && (
        <div className="rounded-2xl bg-card/95 border border-emerald-500/35 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-heading">
                {playerNames?.[activeColor] ?? activeMerc.class_name} — Select 2 Ability Cards
              </h3>
              <p className="text-xs text-muted-foreground">
                Click 2 cards from your Hand ({pickedCards.length}/2 selected). Click Initiative # on either card to lead!
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeMerc.discard.length >= 2 && (
                <>
                  <button
                    type="button"
                    onClick={() => onAction("short_rest", {})}
                    className="px-3 py-2 rounded-xl bg-surface-subtle hover:bg-surface-hover border border-border text-foreground text-xs font-bold"
                  >
                    Short Rest (Lose 1 Rand)
                  </button>
                  <button
                    type="button"
                    onClick={() => onAction("long_rest", {})}
                    className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold"
                  >
                    Long Rest (+2 HP, Init 99)
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={pickedCards.length !== 2}
                onClick={handleLockCards}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-rose-600 disabled:opacity-40 text-white text-xs font-extrabold flex items-center gap-1.5 btn-3d"
              >
                <Lock className="w-3.5 h-3.5" /> Lock 2 Cards
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {activeMerc.hand.map((cid) => {
              const card = actingCardList.find((c) => c.id === cid);
              if (!card) return null;
              const isPicked = pickedCards.includes(cid);
              const isLead = initCardId === cid;
              return (
                <div
                  key={cid}
                  onClick={() => togglePickCard(cid)}
                  className={`rounded-xl p-3 border cursor-pointer transition-all space-y-1.5 ${
                    isPicked
                      ? "bg-orange-500/15 border-orange-400 shadow-lg shadow-orange-500/10"
                      : "bg-card/90 border-border hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-white truncate">{card.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isPicked) setInitCardId(cid);
                      }}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                        isLead && isPicked
                          ? "bg-amber-500 text-slate-950 border-amber-300"
                          : "bg-pill-bg text-muted-foreground border-pill-border"
                      }`}
                    >
                      Init {card.init}
                    </button>
                  </div>
                  <div className="text-[11px] bg-surface-subtle border border-border rounded-lg px-2 py-1 text-foreground">
                    <span className="text-rose-600 dark:text-rose-400 font-bold">TOP:</span> {card.top.desc}
                  </div>
                  <div className="text-[11px] bg-surface-subtle border border-border rounded-lg px-2 py-1 text-foreground">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">BOT:</span> {card.bottom.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Turn 2-Card Top + Bottom Execution Panel */}
      {isMyTurn && activeMerc && boardState.phase === "play_turn" && (
        <div className="rounded-2xl bg-card/95 border border-orange-500/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-heading">
              {playerNames?.[activeColor] ?? activeMerc.class_name} — Active Turn (1 Top + 1 Bottom)
            </h3>
            <div className="flex items-center gap-3 text-xs">
              <span className={activeMerc.top_used ? "text-slate-500 line-through" : "text-rose-300 font-bold"}>
                Top: {activeMerc.top_used ? "Done" : "Available"}
              </span>
              <span className={activeMerc.bottom_used ? "text-slate-500 line-through" : "text-emerald-300 font-bold"}>
                Bottom: {activeMerc.bottom_used ? "Done" : "Available"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setPendingAction(null);
                  onAction("end_turn", {});
                }}
                className="px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-surface-hover border border-border text-foreground font-bold flex items-center gap-1"
              >
                <SkipForward className="w-3.5 h-3.5" /> End Turn
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeMerc.selected_cards.map((cid) => {
              const card = actingCardList.find((c) => c.id === cid);
              const used = activeMerc.used_card_ids.includes(cid);
              if (!card) return null;
              return (
                <div
                  key={cid}
                  className={`rounded-xl p-3 border space-y-2 ${
                    used ? "bg-surface-subtle border-border opacity-50" : "bg-card/90 border-border"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-extrabold text-white">
                    <span>{card.name}</span>
                    <span className="text-amber-600 dark:text-amber-300">Init {card.init}</span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={used || activeMerc.top_used}
                      onClick={() => handleClickHalf(cid, "top", "card")}
                      className="flex-1 text-left rounded-lg p-2 bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-35 border border-rose-500/40 text-xs text-rose-100"
                    >
                      <div className="font-bold flex items-center gap-1 text-rose-300">
                        <Flame className="w-3 h-3" /> TOP: {card.top.desc}
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={used || activeMerc.top_used}
                      onClick={() => handleClickHalf(cid, "top", "basic")}
                      className="px-2.5 rounded-lg bg-surface-subtle hover:bg-surface-hover disabled:opacity-35 border border-border text-foreground text-[11px] font-bold text-slate-200"
                    >
                      Atk 2
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={used || activeMerc.bottom_used}
                      onClick={() => handleClickHalf(cid, "bottom", "card")}
                      className="flex-1 text-left rounded-lg p-2 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-35 border border-emerald-500/40 text-xs text-emerald-100"
                    >
                      <div className="font-bold flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                        <Footprints className="w-3 h-3" /> BOT: {card.bottom.desc}
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={used || activeMerc.bottom_used}
                      onClick={() => handleClickHalf(cid, "bottom", "basic")}
                      className="px-2.5 rounded-lg bg-surface-subtle hover:bg-surface-hover disabled:opacity-35 border border-border text-foreground text-[11px] font-bold text-slate-200"
                    >
                      Move 2
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
