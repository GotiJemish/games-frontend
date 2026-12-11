"use client";

import React, { useMemo, useState } from "react";
import {
  Dices,
  KeyRound,
  Search,
  Gavel,
  SkipForward,
  Eye,
  ClipboardList,
  CheckCircle2,
  Trophy,
  Sparkles,
} from "lucide-react";
import { useOptionalTheme } from "@/lib/use-theme";
import {
  CluedoBoardState,
  CluedoColor,
  ROOMS,
  ROOM_DEFS,
  ROOM_NAMES,
  SECRET_PASSAGES,
  SUSPECTS,
  SUSPECT_NAMES,
  WEAPONS,
  WEAPON_NAMES,
  cardLabel,
} from "../_lib/cluedoEngine";

interface CluedoBoardProps {
  boardState: CluedoBoardState;
  currentTurn: CluedoColor | null;
  myColor?: CluedoColor | null;
  isMyTurn: boolean;
  playerNames?: Partial<Record<CluedoColor, string>>;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

export const CLUEDO_COLOR_META: Record<
  CluedoColor,
  { name: string; fill: string; pill: string; text: string; short: string }
> = {
  SCARLET: {
    name: "Miss Scarlett",
    fill: "#dc2626",
    pill: "bg-rose-600",
    text: "text-rose-700 dark:text-rose-300",
    short: "SC",
  },
  MUSTARD: {
    name: "Col. Mustard",
    fill: "#ca8a04",
    pill: "bg-amber-600",
    text: "text-amber-700 dark:text-amber-300",
    short: "MU",
  },
  ORCHID: {
    name: "Dr. Orchid",
    fill: "#db2777",
    pill: "bg-pink-600",
    text: "text-pink-700 dark:text-pink-300",
    short: "OR",
  },
  GREEN: {
    name: "Rev. Green",
    fill: "#16a34a",
    pill: "bg-emerald-600",
    text: "text-emerald-700 dark:text-emerald-300",
    short: "GR",
  },
  PEACOCK: {
    name: "Mrs. Peacock",
    fill: "#2563eb",
    pill: "bg-blue-600",
    text: "text-blue-700 dark:text-blue-300",
    short: "PE",
  },
  PLUM: {
    name: "Prof. Plum",
    fill: "#7c3aed",
    pill: "bg-violet-600",
    text: "text-violet-700 dark:text-violet-300",
    short: "PL",
  },
};

const CELL = 28;

export function CluedoBoard({
  boardState,
  currentTurn,
  myColor,
  isMyTurn,
  playerNames,
  onAction,
}: CluedoBoardProps) {
  const themeCtx = useOptionalTheme();
  const isDark = (themeCtx?.theme ?? "dark") === "dark";

  const [sugSuspect, setSugSuspect] = useState<string>(SUSPECTS[0]);
  const [sugWeapon, setSugWeapon] = useState<string>(WEAPONS[0]);
  const [accSuspect, setAccSuspect] = useState<string>(SUSPECTS[0]);
  const [accWeapon, setAccWeapon] = useState<string>(WEAPONS[0]);
  const [accRoom, setAccRoom] = useState<string>(ROOMS[0]);
  const [showAccuse, setShowAccuse] = useState(false);
  const [manualNotes, setManualNotes] = useState<Record<string, boolean>>({});

  const activeColor = (currentTurn ?? boardState.turn_order[0]) as CluedoColor;
  const viewerColor = myColor && boardState.hands[myColor] ? myColor : activeColor;
  const seenSet = useMemo(
    () => new Set(boardState.cards_seen[viewerColor] ?? []),
    [boardState.cards_seen, viewerColor]
  );

  const reachCellSet = useMemo(
    () => new Set(boardState.reachable_cells.map(([r, c]) => `${r},${c}`)),
    [boardState.reachable_cells]
  );
  const reachRoomSet = useMemo(() => new Set(boardState.reachable_rooms), [boardState.reachable_rooms]);

  const activeTok = boardState.tokens[activeColor];
  const canPassage =
    isMyTurn &&
    boardState.phase === "move" &&
    !!activeTok?.room &&
    Boolean(SECRET_PASSAGES[activeTok.room]);

  const canSuggest =
    isMyTurn &&
    !!activeTok?.room &&
    (boardState.phase === "suggest_or_end" || (boardState.phase === "move" && !!activeTok.summoned));

  const isDisproving =
    isMyTurn &&
    boardState.phase === "disprove" &&
    boardState.pending_disprove?.disprover === activeColor;

  // Group suspect tokens on identical coordinates cleanly
  const renderedSuspects = useMemo(() => {
    const groups: Record<string, Array<{ s: CluedoColor; r: number; c: number }>> = {};
    SUSPECTS.forEach((s) => {
      const t = boardState.tokens[s];
      if (!t) return;
      const k = `${t.row},${t.col}`;
      (groups[k] ??= []).push({ s, r: t.row, c: t.col });
    });
    const out: Array<{ s: CluedoColor; px: number; py: number }> = [];
    Object.values(groups).forEach((arr) => {
      arr.forEach((item, idx) => {
        const bx = item.c * CELL + CELL / 2;
        const by = item.r * CELL + CELL / 2;
        if (arr.length === 1) {
          out.push({ s: item.s, px: bx, py: by });
        } else {
          const ang = (idx / arr.length) * Math.PI * 2;
          out.push({ s: item.s, px: bx + Math.cos(ang) * 9, py: by + Math.sin(ang) * 9 });
        }
      });
    });
    return out;
  }, [boardState.tokens]);

  const toggleNote = (cardId: string) => {
    setManualNotes((prev) => ({ ...prev, [cardId]: !prev[cardId] }));
  };

  const renderCheckPill = (id: string, label: string) => {
    const known = seenSet.has(id);
    const marked = manualNotes[id];
    return (
      <button
        key={id}
        type="button"
        onClick={() => toggleNote(id)}
        className={`flex items-center justify-between gap-1 px-2 py-1 rounded-md text-[11px] border text-left transition-colors cursor-pointer ${
          known
            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 line-through"
            : marked
            ? "bg-amber-500/15 border-amber-500/45 text-amber-800 dark:text-amber-200 font-semibold"
            : "bg-surface-subtle border-border-subtle text-foreground hover:border-border-strong"
        }`}
      >
        <span className="truncate">{label}</span>
        <span className="shrink-0 font-bold text-[10px]">{known ? "✓" : marked ? "?" : ""}</span>
      </button>
    );
  };

  // Manor blueprint SVG palette adapted smoothly to Light and Dark modes
  const svgPal = isDark
    ? {
        frameBg: "#0b1120",
        frameStroke: "#6366f1",
        hallwayBg: "#172033",
        hallwayStroke: "#293548",
        roomBg: "#1b1433",
        roomStroke: "#8b5cf6",
        roomFloorAccent: "rgba(139, 92, 246, 0.14)",
        roomText: "#ede9fe",
        doorFill: "#f59e0b",
        vaultBg: "#070b14",
        vaultSub: "#cbd5e1",
        passageText: "#fbbf24",
      }
    : {
        frameBg: "#dbe5f0",
        frameStroke: "#6366f1",
        hallwayBg: "#eef3f8",
        hallwayStroke: "#cbd5e1",
        roomBg: "#ede9fe",
        roomStroke: "#7c3aed",
        roomFloorAccent: "rgba(109, 40, 217, 0.08)",
        roomText: "#2e1065",
        doorFill: "#d97706",
        vaultBg: "#fefce8",
        vaultSub: "#78350f",
        passageText: "#b45309",
      };

  const boardPx = 19 * CELL;

  return (
    <div className="space-y-3">
      {/* Suspect Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {boardState.turn_order.map((c) => {
          const meta = CLUEDO_COLOR_META[c];
          const isTurn = currentTurn === c && boardState.phase !== "finished";
          const isElim = boardState.eliminated.includes(c);
          return (
            <div
              key={c}
              className={`rounded-xl px-2.5 py-2 border transition-all ${
                isElim
                  ? "bg-surface-subtle border-border opacity-50"
                  : isTurn
                  ? "bg-violet-500/15 border-violet-500 ring-1 ring-violet-500/50 shadow-sm"
                  : "bg-card/95 border-border"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`text-xs font-extrabold truncate ${meta.text}`}>
                  {playerNames?.[c] ?? meta.name}
                </span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold text-white ${meta.pill}`}>
                  {meta.short}
                </span>
              </div>
              <div className="text-[10px] text-muted-foreground mt-0.5 flex justify-between">
                <span>{(boardState.hands[c] ?? []).length} clues</span>
                <span className="truncate max-w-[80px] text-right">
                  {isElim
                    ? "Eliminated"
                    : boardState.tokens[c]?.room
                    ? ROOM_NAMES[boardState.tokens[c].room!]
                    : "Hallway"}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Private Disproof Event Toast */}
      {boardState.disproof_event && (
        <div className="rounded-xl bg-violet-500/15 border border-violet-400/40 px-4 py-2 text-xs text-violet-800 dark:text-violet-200 flex flex-wrap items-center gap-2">
          <Eye className="w-4 h-4 text-violet-700 dark:text-violet-300 shrink-0" />
          <span>{boardState.disproof_event.summary}</span>
          {boardState.disproof_event.card && boardState.disproof_event.for_player === viewerColor && (
            <strong className="ml-auto px-2.5 py-0.5 rounded bg-violet-600 text-white">
              Revealed Clue: {cardLabel(boardState.disproof_event.card)}
            </strong>
          )}
        </div>
      )}

      {/* Balanced 2-Column Workspace: Tudor Close 19x19 Manor Map (Left) + Action & Compact Notebook Desk (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Left: Tudor Close 19x19 Architectural Manor Blueprint */}
        <div className="lg:col-span-6 rounded-2xl bg-card/95 border border-border p-2.5 flex flex-col items-center justify-center surface-3d">
          <svg
            viewBox={`-4 -4 ${boardPx + 8} ${boardPx + 8}`}
            className="w-full max-w-[min(510px,calc(100vh-230px))] aspect-square select-none"
          >
            <rect
              x="-2"
              y="-2"
              width={boardPx + 4}
              height={boardPx + 4}
              rx="8"
              fill={svgPal.frameBg}
              stroke={svgPal.frameStroke}
              strokeWidth="1.5"
            />

            {/* Corridor Squares */}
            {Array.from({ length: 19 }, (_, r) =>
              Array.from({ length: 19 }, (_, c) => {
                if (r >= 7 && r <= 11 && c >= 7 && c <= 11) return null;
                const inRoom = Object.values(ROOM_DEFS).some(
                  ({ bounds: [r0, c0, r1, c1] }) => r >= r0 && r <= r1 && c >= c0 && c <= c1
                );
                if (inRoom) return null;
                const isReach = isMyTurn && boardState.phase === "rolled" && reachCellSet.has(`${r},${c}`);
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={c * CELL}
                    y={r * CELL}
                    width={CELL}
                    height={CELL}
                    fill={isReach ? "rgba(16,185,129,0.35)" : svgPal.hallwayBg}
                    stroke={isReach ? "#10b981" : svgPal.hallwayStroke}
                    strokeWidth={isReach ? 1.6 : 0.7}
                    className={isReach ? "cursor-pointer" : undefined}
                    onClick={() => isReach && onAction("move", { row: r, col: c })}
                  />
                );
              })
            )}

            {/* 9 Manor Rooms with subtle inlaid border & doorway thresholds */}
            {Object.entries(ROOM_DEFS).map(([rname, rdef]) => {
              const [r0, c0, r1, c1] = rdef.bounds;
              const rx = c0 * CELL;
              const ry = r0 * CELL;
              const rw = (c1 - c0 + 1) * CELL;
              const rh = (r1 - r0 + 1) * CELL;
              const isReach = isMyTurn && boardState.phase === "rolled" && reachRoomSet.has(rname);
              return (
                <g
                  key={rname}
                  onClick={() => isReach && onAction("move", { room: rname })}
                  className={isReach ? "cursor-pointer" : undefined}
                >
                  <rect
                    x={rx}
                    y={ry}
                    width={rw}
                    height={rh}
                    rx="5"
                    fill={isReach ? (isDark ? "#064e3b" : "#d1fae5") : svgPal.roomBg}
                    stroke={isReach ? "#10b981" : svgPal.roomStroke}
                    strokeWidth={isReach ? 2.5 : 1.4}
                  />
                  {/* Inner architectural wainscot molding */}
                  <rect
                    x={rx + 5}
                    y={ry + 5}
                    width={rw - 10}
                    height={rh - 10}
                    rx="3"
                    fill={svgPal.roomFloorAccent}
                    stroke={isReach ? "rgba(16,185,129,0.45)" : svgPal.roomStroke}
                    strokeOpacity="0.28"
                    strokeWidth="0.8"
                    pointerEvents="none"
                  />
                  <text
                    x={rx + rw / 2}
                    y={ry + 17}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill={isReach && !isDark ? "#065f46" : svgPal.roomText}
                    pointerEvents="none"
                  >
                    {ROOM_NAMES[rname]}
                  </text>
                  {SECRET_PASSAGES[rname] && (
                    <text
                      x={rx + rw / 2}
                      y={ry + rh - 8}
                      textAnchor="middle"
                      fontSize="8"
                      fontWeight="700"
                      fill={svgPal.passageText}
                      pointerEvents="none"
                    >
                      ⇄ {ROOM_NAMES[SECRET_PASSAGES[rname]]}
                    </text>
                  )}

                  {/* Doorway Threshold Markers */}
                  {rdef.doors.map(([dr, dc], di) => {
                    const cx = dc * CELL + CELL / 2;
                    const cy = dr * CELL + CELL / 2;
                    return (
                      <g key={di} pointerEvents="none">
                        <circle
                          cx={cx}
                          cy={cy}
                          r="3.2"
                          fill={svgPal.doorFill}
                          stroke={isDark ? "#0f172a" : "#ffffff"}
                          strokeWidth="1"
                          opacity="0.85"
                        />
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* Central Dr. Black Confidential Envelope Vault */}
            <g>
              <rect
                x={7 * CELL}
                y={7 * CELL}
                width={5 * CELL}
                height={5 * CELL}
                rx="7"
                fill={svgPal.vaultBg}
                stroke="#f59e0b"
                strokeWidth="1.8"
              />
              {/* Envelope flap decorative line */}
              <path
                d={`M ${7 * CELL + 6} ${7 * CELL + 12} L ${9.5 * CELL} ${9 * CELL - 4} L ${12 * CELL - 6} ${7 * CELL + 12}`}
                fill="none"
                stroke="rgba(245,158,11,0.35)"
                strokeWidth="1.2"
              />
              <circle cx={9.5 * CELL} cy={9 * CELL - 4} r="6.5" fill="#dc2626" stroke="#fbbf24" strokeWidth="1.2" />
              <text x={9.5 * CELL} y={10.2 * CELL} textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#d97706">
                CLUEDO
              </text>
              <text x={9.5 * CELL} y={11.15 * CELL} textAnchor="middle" fontSize="8" fontWeight="700" fill={svgPal.vaultSub}>
                Dr. Black Case File
              </text>
            </g>

            {/* Suspect Tokens */}
            {renderedSuspects.map(({ s, px, py }) => {
              const meta = CLUEDO_COLOR_META[s];
              const isCur = s === activeColor;
              return (
                <g key={s} pointerEvents="none">
                  {isCur && (
                    <circle
                      cx={px}
                      cy={py}
                      r={14}
                      fill="none"
                      stroke={meta.fill}
                      strokeOpacity="0.6"
                      strokeWidth="2"
                    />
                  )}
                  <circle
                    cx={px}
                    cy={py}
                    r={isCur ? 11 : 9}
                    fill={meta.fill}
                    stroke="#ffffff"
                    strokeWidth={isCur ? 2.4 : 1.5}
                  />
                  <text x={px} y={py + 3} textAnchor="middle" fontSize="8" fontWeight="900" fill="#ffffff">
                    {meta.short}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right: Unified Controls + Clue Hand + Compact 3-Grid Detective Notebook + Log */}
        <div className="lg:col-span-6 flex flex-col gap-2.5">
          {/* Case Solved Banner (Always crisp & visible at top of Action Desk when finished) */}
          {boardState.phase === "finished" && boardState.winner && (
            <div className="rounded-2xl bg-amber-500/15 border border-amber-500/50 p-4 space-y-1.5 text-xs surface-3d">
              <div className="font-extrabold text-amber-700 dark:text-amber-300 flex items-center gap-2 text-sm">
                <Trophy className="w-4 h-4 shrink-0" /> Case Solved by{" "}
                {playerNames?.[boardState.winner] ?? CLUEDO_COLOR_META[boardState.winner].name}!
              </div>
              {boardState.solution && (
                <div className="text-foreground flex flex-wrap items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Case File Solution:</span>
                  <strong>{cardLabel(boardState.solution.suspect)}</strong> •{" "}
                  <strong>{cardLabel(boardState.solution.weapon)}</strong> •{" "}
                  <strong>{cardLabel(boardState.solution.room)}</strong>
                </div>
              )}
            </div>
          )}

          {/* Turn Controls */}
          {isMyTurn && boardState.phase !== "finished" && (
            <div className="rounded-2xl bg-card/95 border border-violet-500/35 p-3.5 space-y-2.5 surface-3d">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                  Action Controls ({CLUEDO_COLOR_META[activeColor].name})
                </span>
                {activeTok?.room && (
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    In {ROOM_NAMES[activeTok.room]}
                  </span>
                )}
              </div>

              {boardState.phase === "move" && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onAction("roll", {})}
                    className="flex-1 min-w-[140px] py-2.5 px-3 rounded-xl bg-gradient-to-r from-violet-600 to-rose-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 btn-3d cursor-pointer"
                  >
                    <Dices className="w-4 h-4" /> Roll 2 Dice
                  </button>
                  {canPassage && (
                    <button
                      type="button"
                      onClick={() => onAction("passage", {})}
                      className="py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/45 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Secret Passage → {ROOM_NAMES[SECRET_PASSAGES[activeTok.room!]]}
                    </button>
                  )}
                </div>
              )}

              {boardState.phase === "rolled" && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground bg-surface-subtle border border-border-subtle rounded-xl p-2.5">
                  <div>
                    Rolled <strong className="text-heading">{boardState.last_roll?.join(" + ")} = {boardState.steps_left}</strong>. Click a green Room or corridor square.
                  </div>
                  <button
                    type="button"
                    onClick={() => onAction("end_turn", {})}
                    className="py-1.5 px-3 rounded-lg bg-pill-bg hover:bg-surface-hover border border-border text-foreground font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <SkipForward className="w-3.5 h-3.5" /> End Turn
                  </button>
                </div>
              )}

              {canSuggest && (
                <div className="space-y-2 pt-2 border-t border-border text-xs">
                  <div className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                    <Search className="w-3.5 h-3.5" /> Suggest Crime in {ROOM_NAMES[activeTok.room!]}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={sugSuspect}
                      onChange={(e) => setSugSuspect(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-input-bg border border-input-border text-foreground"
                    >
                      {SUSPECTS.map((s) => (
                        <option key={s} value={s}>{SUSPECT_NAMES[s]}</option>
                      ))}
                    </select>
                    <select
                      value={sugWeapon}
                      onChange={(e) => setSugWeapon(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-input-bg border border-input-border text-foreground"
                    >
                      {WEAPONS.map((w) => (
                        <option key={w} value={w}>{WEAPON_NAMES[w]}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onAction("suggest", { suspect: sugSuspect, weapon: sugWeapon })}
                      className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                    >
                      Make Suggestion
                    </button>
                    {boardState.phase === "suggest_or_end" && (
                      <button
                        type="button"
                        onClick={() => onAction("end_turn", {})}
                        className="px-3 py-2 rounded-xl bg-surface-subtle border border-border text-muted-foreground font-bold cursor-pointer"
                      >
                        Skip
                      </button>
                    )}
                  </div>
                </div>
              )}

              {isDisproving && boardState.pending_disprove && (
                <div className="space-y-2 rounded-xl bg-amber-500/15 border border-amber-500/45 p-3 text-xs">
                  <div className="font-bold text-amber-800 dark:text-amber-200">
                    Show 1 matching clue to disprove {CLUEDO_COLOR_META[boardState.pending_disprove.suggester].name}:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {boardState.pending_disprove.matches.map((card) => (
                      <button
                        key={card}
                        type="button"
                        onClick={() => onAction("disprove", { card })}
                        className="py-1.5 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                      >
                        Show {cardLabel(card)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {boardState.phase !== "disprove" && (
                <div className="pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setShowAccuse((v) => !v)}
                    className="w-full py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-700 dark:text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Gavel className="w-3.5 h-3.5" /> {showAccuse ? "Hide Final Accusation" : "Open Dr. Black Envelope (Accuse)"}
                  </button>
                  {showAccuse && (
                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <select
                        value={accSuspect}
                        onChange={(e) => setAccSuspect(e.target.value)}
                        className="w-full px-2 py-1.5 rounded bg-input-bg border border-input-border text-foreground"
                      >
                        {SUSPECTS.map((s) => <option key={s} value={s}>{SUSPECT_NAMES[s]}</option>)}
                      </select>
                      <select
                        value={accWeapon}
                        onChange={(e) => setAccWeapon(e.target.value)}
                        className="w-full px-2 py-1.5 rounded bg-input-bg border border-input-border text-foreground"
                      >
                        {WEAPONS.map((w) => <option key={w} value={w}>{WEAPON_NAMES[w]}</option>)}
                      </select>
                      <select
                        value={accRoom}
                        onChange={(e) => setAccRoom(e.target.value)}
                        className="w-full px-2 py-1.5 rounded bg-input-bg border border-input-border text-foreground"
                      >
                        {ROOMS.map((r) => <option key={r} value={r}>{ROOM_NAMES[r]}</option>)}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          onAction("accuse", { suspect: accSuspect, weapon: accWeapon, room: accRoom });
                          setShowAccuse(false);
                        }}
                        className="sm:col-span-3 w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold cursor-pointer"
                      >
                        Confirm Accusation!
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Your Dealt Clue Hand */}
          <div className="rounded-2xl bg-card/95 border border-border p-2.5 space-y-1.5 surface-3d">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {CLUEDO_COLOR_META[viewerColor].name}&apos;s Clues in Hand
            </div>
            <div className="flex flex-wrap gap-1">
              {(boardState.hands[viewerColor] ?? []).map((card) => (
                <span
                  key={card}
                  className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-bold text-emerald-700 dark:text-emerald-200 flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> {cardLabel(card)}
                </span>
              ))}
            </div>
          </div>

          {/* Compact Multi-Column Detective Notebook */}
          <div className="rounded-2xl bg-card/95 border border-border p-3 space-y-2 surface-3d">
            <div className="flex items-center justify-between">
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4" /> Detective Notebook
              </div>
              <span className="text-[10px] text-muted-foreground">Click clues to mark ?</span>
            </div>

            <div className="space-y-0.5">
              <div className="text-[10px] font-bold uppercase text-muted-foreground">Suspects (6)</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                {SUSPECTS.map((s) => renderCheckPill(s, SUSPECT_NAMES[s]))}
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="text-[10px] font-bold uppercase text-muted-foreground">Weapons (6)</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                {WEAPONS.map((w) => renderCheckPill(w, WEAPON_NAMES[w]))}
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="text-[10px] font-bold uppercase text-muted-foreground">Rooms (9)</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                {ROOMS.map((r) => renderCheckPill(r, ROOM_NAMES[r]))}
              </div>
            </div>
          </div>

          {/* Investigation Log (tucked cleanly in right column to avoid vertical gaps) */}
          <div className="rounded-2xl bg-card/95 border border-border p-2.5 space-y-1 surface-3d">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Investigation Log
            </div>
            <div className="max-h-24 overflow-y-auto space-y-1 text-xs text-muted-foreground">
              {[...boardState.disproof_log].reverse().map((line, i) => (
                <div key={i} className="border-b border-border-subtle pb-1">
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
