"use client";

import React, { useMemo, useState } from "react";
import {
  CENTER_BOUNDS,
  ClueBoardState,
  ClueColor,
  GRID_SIZE,
  ROOMS,
  ROOM_DEFS,
  ROOM_NAMES,
  SECRET_PASSAGES,
  SUSPECTS,
  SUSPECT_META,
  WEAPONS,
  WEAPON_NAMES,
  cardLabel,
} from "../_lib/clueEngine";
import { Dice5, Search, ShieldAlert, KeyRound, Eye, EyeOff, CheckCircle2, HelpCircle } from "lucide-react";

interface ClueBoardProps {
  boardState: ClueBoardState;
  currentTurn: ClueColor | null;
  activeColor: ClueColor | null;
  playerNames: Record<string, string>;
  canInteract: boolean;
  isLocalMode?: boolean;
  onAction: (actionType: string, payload?: Record<string, unknown>) => void;
}

const CELL = 30;
const BOARD_PX = GRID_SIZE * CELL; // 570 x 570 crisp architectural blueprint

export function ClueBoard({
  boardState,
  currentTurn,
  activeColor,
  playerNames,
  canInteract,
  isLocalMode = false,
  onAction,
}: ClueBoardProps) {
  const [sugSuspect, setSugSuspect] = useState<ClueColor>("SCARLET");
  const [sugWeapon, setSugWeapon] = useState<string>("CANDLESTICK");
  const [showAccuseModal, setShowAccuseModal] = useState(false);
  const [accSuspect, setAccSuspect] = useState<ClueColor>("SCARLET");
  const [accWeapon, setAccWeapon] = useState<string>("CANDLESTICK");
  const [accRoom, setAccRoom] = useState<string>("STUDY");
  const [privacyUnlockedFor, setPrivacyUnlockedFor] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, Record<string, "sus" | "cleared" | undefined>>>({});

  const phase = boardState.phase;
  const viewColor = activeColor ?? currentTurn ?? boardState.turn_order[0];
  const turnKey = `${currentTurn ?? ""}-${phase}-${boardState.disproof_log.length}`;
  const isPrivacyRevealed = !isLocalMode || privacyUnlockedFor === turnKey;

  const myHand = boardState.hands?.[viewColor] ?? [];
  const mySeen = useMemo(() => new Set(boardState.cards_seen?.[viewColor] ?? []), [boardState.cards_seen, viewColor]);

  const reachCellSet = useMemo(() => {
    const s = new Set<string>();
    for (const [r, c] of boardState.reachable_cells || []) {
      s.add(`${r},${c}`);
    }
    return s;
  }, [boardState.reachable_cells]);

  const reachRoomSet = useMemo(() => new Set(boardState.reachable_rooms || []), [boardState.reachable_rooms]);

  const corridorCells = useMemo(() => {
    const list: { r: number; c: number; isDoor: boolean }[] = [];
    const doorSet = new Set<string>();
    for (const rdef of Object.values(ROOM_DEFS)) {
      for (const [dr, dc] of rdef.doors) {
        doorSet.add(`${dr},${dc}`);
      }
    }
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (
          r >= CENTER_BOUNDS[0] &&
          r <= CENTER_BOUNDS[2] &&
          c >= CENTER_BOUNDS[1] &&
          c <= CENTER_BOUNDS[3]
        ) {
          continue;
        }
        let inRoom = false;
        for (const rdef of Object.values(ROOM_DEFS)) {
          const [r0, c0, r1, c1] = rdef.bounds;
          if (r >= r0 && r <= r1 && c >= c0 && c <= c1) {
            inRoom = true;
            break;
          }
        }
        if (!inRoom) {
          list.push({ r, c, isDoor: doorSet.has(`${r},${c}`) });
        }
      }
    }
    return list;
  }, []);

  const curToken = currentTurn ? boardState.tokens[currentTurn] : null;
  const curRoom = curToken?.room ?? null;
  const canRoll = canInteract && phase === "move" && boardState.last_roll === null;
  const canSecretPassage =
    canInteract && phase === "move" && boardState.last_roll === null && curRoom !== null && curRoom in SECRET_PASSAGES;
  const canSuggestNow =
    canInteract &&
    curRoom !== null &&
    (phase === "suggest" || (phase === "move" && boardState.last_roll === null && Boolean(curToken?.summoned)));
  const canEndTurn =
    canInteract &&
    (phase === "suggest" ||
      phase === "post_suggest" ||
      (phase === "move" && boardState.last_roll !== null && boardState.reachable_cells.length === 0 && boardState.reachable_rooms.length === 0));
  const pendingDisprove = boardState.pending_disprove;
  const isMyDisprove = canInteract && phase === "disprove" && pendingDisprove?.disprover === currentTurn;

  const toggleNote = (card: string) => {
    if (mySeen.has(card)) return;
    setNotes((prev) => {
      const playerNotes = { ...(prev[viewColor] || {}) };
      const cur = playerNotes[card];
      if (!cur) playerNotes[card] = "cleared";
      else if (cur === "cleared") playerNotes[card] = "sus";
      else delete playerNotes[card];
      return { ...prev, [viewColor]: playerNotes };
    });
  };

  // Arrange tokens positioned inside each room vs corridor cleanly
  const roomTokensMap = useMemo(() => {
    const map: Record<string, ClueColor[]> = {};
    for (const s of SUSPECTS) {
      const t = boardState.tokens[s];
      if (t?.room) {
        if (!map[t.room]) map[t.room] = [];
        map[t.room].push(s);
      }
    }
    return map;
  }, [boardState.tokens]);

  return (
    <div className="w-full flex flex-col gap-3.5 select-none">
      {/* Phase & Action Command Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-100 dark:bg-[#040914] border border-border rounded-[5px] surface-3d-inset">
        <div className="flex items-center gap-2.5">
          {currentTurn && <span className={`w-3 h-3 rounded-full ${SUSPECT_META[currentTurn].dot}`} />}
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-cyan-100">
            {boardState.winner
              ? `${playerNames[boardState.winner] || SUSPECT_META[boardState.winner].name} Solved the Mystery!`
              : phase === "finished"
                ? "Mystery Closed (Case File Opened)"
                : phase === "disprove" && pendingDisprove
                  ? `${playerNames[pendingDisprove.disprover] || SUSPECT_META[pendingDisprove.disprover].name} • Disprove Suggestion`
                  : phase === "suggest" && curRoom
                    ? `${playerNames[currentTurn!] || SUSPECT_META[currentTurn!].name} • Make Suggestion in ${ROOM_NAMES[curRoom]}`
                    : boardState.last_roll
                      ? `${playerNames[currentTurn!] || SUSPECT_META[currentTurn!].name} • Rolled ${boardState.last_roll[0]}+${boardState.last_roll[1]}=${boardState.steps_left} (Pick Square/Room)`
                      : `${playerNames[currentTurn!] || SUSPECT_META[currentTurn!].name} • Detective Turn`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canRoll && (
            <button
              type="button"
              onClick={() => onAction("roll_dice")}
              className="px-3.5 py-1.5 rounded-[4px] bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-mono text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer btn-3d"
            >
              <Dice5 className="w-3.5 h-3.5" /> Roll 2d6
            </button>
          )}

          {canSecretPassage && curRoom && (
            <button
              type="button"
              onClick={() => onAction("secret_passage")}
              className="px-3 py-1.5 rounded-[4px] bg-purple-600 hover:bg-purple-500 text-white font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" /> Passage to {ROOM_NAMES[SECRET_PASSAGES[curRoom]]}
            </button>
          )}

          {canInteract && ["move", "suggest", "post_suggest"].includes(phase) && !boardState.eliminated.includes(currentTurn!) && (
            <button
              type="button"
              onClick={() => setShowAccuseModal(true)}
              className="px-3 py-1.5 rounded-[4px] bg-rose-600 hover:bg-rose-500 text-white font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Accuse
            </button>
          )}

          {canEndTurn && (
            <button
              type="button"
              onClick={() => onAction("end_turn")}
              className="px-3.5 py-1.5 rounded-[4px] bg-slate-700 hover:bg-slate-600 text-white font-mono text-[10px] font-bold uppercase tracking-wider cursor-pointer"
            >
              End Turn
            </button>
          )}
        </div>
      </div>

      {/* Prompt for Disproving Suggestion */}
      {isMyDisprove && pendingDisprove && (
        <div className="bg-amber-500/15 border border-amber-500/50 rounded-[6px] p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase text-amber-600 dark:text-amber-300">
              Secret Disproof Needed ({SUSPECT_META[pendingDisprove.suggester].name})
            </p>
            <p className="text-[11px] text-foreground mt-0.5">
              They suggested <strong>{SUSPECT_META[pendingDisprove.suspect as ClueColor]?.name}</strong> with the{" "}
              <strong>{WEAPON_NAMES[pendingDisprove.weapon]}</strong> in the <strong>{ROOM_NAMES[pendingDisprove.room]}</strong>.
              Choose 1 card to privately reveal:
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingDisprove.matching.map((card) => (
              <button
                key={card}
                type="button"
                onClick={() => onAction("disprove_suggestion", { card })}
                className="px-3 py-1.5 rounded-[4px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono text-xs font-black cursor-pointer"
              >
                Show {cardLabel(card)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Suggestion Builder Bar */}
      {canSuggestNow && curRoom && (
        <div className="bg-indigo-500/15 border border-indigo-400/40 rounded-[6px] p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-200">
            <Search className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>Suggest in {ROOM_NAMES[curRoom]}:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sugSuspect}
              onChange={(e) => setSugSuspect(e.target.value as ClueColor)}
              className="bg-card border border-border rounded-[4px] px-2.5 py-1.5 text-xs text-heading font-semibold"
            >
              {SUSPECTS.map((s) => (
                <option key={s} value={s}>
                  {SUSPECT_META[s].name}
                </option>
              ))}
            </select>
            <select
              value={sugWeapon}
              onChange={(e) => setSugWeapon(e.target.value)}
              className="bg-card border border-border rounded-[4px] px-2.5 py-1.5 text-xs text-heading font-semibold"
            >
              {WEAPONS.map((w) => (
                <option key={w} value={w}>
                  {WEAPON_NAMES[w]}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onAction("make_suggestion", { suspect: sugSuspect, weapon: sugWeapon })}
              className="px-3.5 py-1.5 rounded-[4px] bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Suggest
            </button>
          </div>
        </div>
      )}

      {/* Main Board + Private Notebook Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Tudor Mansion 19x19 Architectural Floorplan */}
        <div className="lg:col-span-7 bg-card border-2 border-cyan-500/35 rounded-[6px] p-2 shadow-xl overflow-hidden">
          <svg viewBox={`0 0 ${BOARD_PX} ${BOARD_PX}`} className="w-full h-auto block rounded-[4px]">
            <rect x="0" y="0" width={BOARD_PX} height={BOARD_PX} fill="#0b1526" />

            {/* Corridor Squares */}
            {corridorCells.map(({ r, c, isDoor }) => {
              const k = `${r},${c}`;
              const isReachable = canInteract && phase === "move" && boardState.last_roll !== null && reachCellSet.has(k);
              return (
                <g
                  key={k}
                  onClick={() => {
                    if (isReachable) onAction("move_to", { row: r, col: c });
                  }}
                  className={isReachable ? "cursor-pointer" : undefined}
                >
                  <rect
                    x={c * CELL + 1}
                    y={r * CELL + 1}
                    width={CELL - 2}
                    height={CELL - 2}
                    rx="3"
                    fill={isReachable ? "#0e7490" : isDoor ? "#2a2216" : "#162235"}
                    stroke={isReachable ? "#22d3ee" : isDoor ? "#d97706" : "#1e293b"}
                    strokeWidth={isReachable ? 1.8 : 0.8}
                  />
                  {isReachable && (
                    <circle cx={c * CELL + CELL / 2} cy={r * CELL + CELL / 2} r="4" fill="#67e8f9" opacity="0.9" />
                  )}
                </g>
              );
            })}

            {/* Center Case File Staircase */}
            <g>
              <rect
                x={CENTER_BOUNDS[1] * CELL + 2}
                y={CENTER_BOUNDS[0] * CELL + 2}
                width={(CENTER_BOUNDS[3] - CENTER_BOUNDS[1] + 1) * CELL - 4}
                height={(CENTER_BOUNDS[2] - CENTER_BOUNDS[0] + 1) * CELL - 4}
                rx="6"
                fill="#111827"
                stroke="#f59e0b"
                strokeWidth="2"
              />
              <text
                x={9.5 * CELL}
                y={9.2 * CELL}
                textAnchor="middle"
                fill="#fbbf24"
                fontSize="12"
                fontWeight="900"
                fontFamily="monospace"
              >
                CASE FILE
              </text>
              <text
                x={9.5 * CELL}
                y={10.1 * CELL}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="monospace"
              >
                CONFIDENTIAL
              </text>
            </g>

            {/* 9 Tudor Mansion Rooms */}
            {ROOMS.map((roomId) => {
              const rdef = ROOM_DEFS[roomId];
              const [r0, c0, r1, c1] = rdef.bounds;
              const x = c0 * CELL + 2;
              const y = r0 * CELL + 2;
              const w = (c1 - c0 + 1) * CELL - 4;
              const h = (r1 - r0 + 1) * CELL - 4;
              const isReach = canInteract && phase === "move" && boardState.last_roll !== null && reachRoomSet.has(roomId);
              const isCur = curRoom === roomId;
              const passage = SECRET_PASSAGES[roomId];
              const occupants = roomTokensMap[roomId] || [];

              return (
                <g
                  key={roomId}
                  onClick={() => {
                    if (isReach) onAction("move_to", { room: roomId });
                  }}
                  className={isReach ? "cursor-pointer" : undefined}
                >
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx="6"
                    fill={isReach ? "rgba(245, 158, 11, 0.28)" : isCur ? "rgba(56, 189, 248, 0.18)" : "#151f33"}
                    stroke={isReach ? "#facc15" : isCur ? "#38bdf8" : rdef.accent}
                    strokeWidth={isReach || isCur ? 2.8 : 1.8}
                  />

                  <text
                    x={x + w / 2}
                    y={y + 18}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="10.5"
                    fontWeight="900"
                    fontFamily="monospace"
                  >
                    {ROOM_NAMES[roomId].toUpperCase()}
                  </text>

                  {passage && (
                    <text
                      x={x + w / 2}
                      y={y + h - 7}
                      textAnchor="middle"
                      fill="#c084fc"
                      fontSize="7.5"
                      fontWeight="800"
                      fontFamily="monospace"
                    >
                      PASSAGE → {ROOM_NAMES[passage].toUpperCase()}
                    </text>
                  )}

                  {/* Render occupants gathered inside this room */}
                  {occupants.map((s, idx) => {
                    const meta = SUSPECT_META[s];
                    const colsPerRow = Math.min(3, occupants.length);
                    const rowOffset = Math.floor(idx / 3);
                    const colIdx = idx % 3;
                    const px = x + w / 2 + (colIdx - (colsPerRow - 1) / 2) * 24;
                    const py = y + h / 2 + 4 + rowOffset * 22;
                    return (
                      <g key={s}>
                        <title>{meta.name}</title>
                        <circle
                          cx={px}
                          cy={py}
                          r="9.5"
                          fill={meta.fill}
                          stroke={currentTurn === s ? "#ffffff" : meta.stroke}
                          strokeWidth={currentTurn === s ? 2.5 : 1.5}
                        />
                        <text
                          x={px}
                          y={py + 3}
                          textAnchor="middle"
                          fill={s === "WHITE" || s === "MUSTARD" ? "#0f172a" : "#ffffff"}
                          fontSize="7.5"
                          fontWeight="900"
                          fontFamily="monospace"
                        >
                          {s.slice(0, 2)}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* Render corridor pawns */}
            {SUSPECTS.map((s) => {
              const tok = boardState.tokens[s];
              if (!tok || tok.room !== null) return null;
              const meta = SUSPECT_META[s];
              const px = tok.col * CELL + CELL / 2;
              const py = tok.row * CELL + CELL / 2;
              const isTurn = currentTurn === s;
              return (
                <g key={`pawn-${s}`} pointerEvents="none">
                  {isTurn && (
                    <circle cx={px} cy={py} r="13.5" fill="none" stroke="#22d3ee" strokeWidth="2" strokeDasharray="3 2" />
                  )}
                  <circle cx={px} cy={py} r="10.5" fill={meta.fill} stroke={isTurn ? "#ffffff" : meta.stroke} strokeWidth="2" />
                  <text
                    x={px}
                    y={py + 3}
                    textAnchor="middle"
                    fill={s === "WHITE" || s === "MUSTARD" ? "#0f172a" : "#ffffff"}
                    fontSize="8"
                    fontWeight="900"
                    fontFamily="monospace"
                  >
                    {s.slice(0, 2)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Private Hand, Case Solution (when won) & Interactive Detective Notebook */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {/* Secret Disproof Banner */}
          {boardState.disproof_event && (
            <div className="bg-card/90 border border-cyan-500/30 rounded-[6px] p-3 text-xs">
              <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-600 dark:text-cyan-400 font-bold mb-1">
                Latest Investigation Clues
              </p>
              {boardState.disproof_event.disprover ? (
                boardState.disproof_event.suggester === viewColor && isPrivacyRevealed ? (
                  <p className="text-emerald-700 dark:text-emerald-300 font-semibold">
                    {SUSPECT_META[boardState.disproof_event.disprover].name} privately showed you:{" "}
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-white font-black">
                      {cardLabel(boardState.disproof_event.card || "")}
                    </span>
                  </p>
                ) : (
                  <p className="text-muted-foreground">
                    {SUSPECT_META[boardState.disproof_event.disprover].name} showed 1 secret card to{" "}
                    {SUSPECT_META[boardState.disproof_event.suggester].name}.
                  </p>
                )
              ) : (
                <p className="text-amber-600 dark:text-amber-300 font-semibold">
                  No player could disprove {SUSPECT_META[boardState.disproof_event.suggester].name}&apos;s suggestion!
                </p>
              )}
            </div>
          )}

          {/* Solution reveal when game ends */}
          {boardState.phase === "finished" && (
            <div className="bg-amber-500/15 border border-amber-400/50 rounded-[6px] p-3 text-xs">
              <p className="font-mono text-[10px] font-black uppercase text-amber-600 dark:text-amber-300 mb-1">
                Case File Solution Revealed
              </p>
              <p className="text-heading font-bold">
                {cardLabel(boardState.solution.suspect)} • {cardLabel(boardState.solution.weapon)} •{" "}
                {cardLabel(boardState.solution.room)}
              </p>
            </div>
          )}

          {/* Private Hand & Notebook Card */}
          <div className="bg-surface-subtle border border-cyan-500/25 rounded-[6px] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${SUSPECT_META[viewColor].dot}`} />
                <h3 className="font-mono text-xs font-black uppercase tracking-wider text-cyan-200">
                  {playerNames[viewColor] || SUSPECT_META[viewColor].name}&apos;s Evidence
                </h3>
              </div>
              {isLocalMode && (
                <button
                  type="button"
                  onClick={() => setPrivacyUnlockedFor(isPrivacyRevealed ? null : turnKey)}
                  className="px-2.5 py-1 rounded-[4px] bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-mono font-bold text-cyan-300 flex items-center gap-1 cursor-pointer"
                >
                  {isPrivacyRevealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  {isPrivacyRevealed ? "Hide Secrets" : "Reveal Hand"}
                </button>
              )}
            </div>

            {!isPrivacyRevealed ? (
              <div className="py-8 text-center border border-dashed border-border rounded-[4px] space-y-2">
                <p className="text-xs text-muted-foreground font-semibold">
                  Pass device to <strong>{playerNames[viewColor] || SUSPECT_META[viewColor].name}</strong>
                </p>
                <p className="text-[11px] text-muted-foreground">Tap &quot;Reveal Hand&quot; when ready so others can&apos;t peek.</p>
              </div>
            ) : (
              <>
                <div>
                  <p className="font-mono text-[10px] uppercase text-muted-foreground font-bold mb-1.5">
                    Your Dealt Cards ({myHand.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {myHand.map((card) => (
                      <span
                        key={card}
                        className="px-2 py-0.5 rounded-[3px] bg-cyan-500/15 border border-cyan-400/40 text-cyan-100 text-[11px] font-semibold"
                      >
                        {cardLabel(card)}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Detective Checklist */}
                <div className="space-y-2 pt-1 border-t border-border max-h-72 overflow-y-auto pr-1">
                  {[
                    { title: "Suspects", items: SUSPECTS as readonly string[] },
                    { title: "Weapons", items: WEAPONS as readonly string[] },
                    { title: "Rooms", items: ROOMS as readonly string[] },
                  ].map((group) => (
                    <div key={group.title}>
                      <p className="font-mono text-[10px] uppercase font-bold text-muted-foreground mb-1">
                        {group.title}
                      </p>
                      <div className="grid grid-cols-2 gap-1">
                        {group.items.map((item) => {
                          const knownCleared = mySeen.has(item);
                          const manual = notes[viewColor]?.[item];
                          const isCleared = knownCleared || manual === "cleared";
                          const isSus = !knownCleared && manual === "sus";
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => toggleNote(item)}
                              className={`px-2 py-1 rounded-[3px] border text-left text-[11px] flex items-center justify-between gap-1 transition-all ${
                                knownCleared
                                  ? "bg-emerald-500/10 border-emerald-500/30 text-slate-400 line-through"
                                  : isCleared
                                    ? "bg-slate-800/70 border-border text-slate-400 line-through"
                                    : isSus
                                      ? "bg-rose-500/20 border-rose-400/60 text-rose-200 font-bold"
                                      : "bg-card border-border text-foreground hover:border-slate-500"
                              }`}
                            >
                              <span className="truncate">{cardLabel(item)}</span>
                              {isCleared ? (
                                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              ) : isSus ? (
                                <HelpCircle className="w-3 h-3 text-rose-600 dark:text-rose-400 shrink-0" />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Final Accusation Modal */}
      {showAccuseModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-rose-500/50 rounded-[6px] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="text-base font-black uppercase tracking-wider">Final Accusation</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Warning: A wrong accusation eliminates you from active movement, though you still show cards to disprove others.
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-muted-foreground block mb-1">Suspect</label>
                <select
                  value={accSuspect}
                  onChange={(e) => setAccSuspect(e.target.value as ClueColor)}
                  className="w-full bg-card border border-border rounded-[4px] px-3 py-2 text-xs text-heading"
                >
                  {SUSPECTS.map((s) => (
                    <option key={s} value={s}>{SUSPECT_META[s].name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-muted-foreground block mb-1">Weapon</label>
                <select
                  value={accWeapon}
                  onChange={(e) => setAccWeapon(e.target.value)}
                  className="w-full bg-card border border-border rounded-[4px] px-3 py-2 text-xs text-heading"
                >
                  {WEAPONS.map((w) => (
                    <option key={w} value={w}>{WEAPON_NAMES[w]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-muted-foreground block mb-1">Room</label>
                <select
                  value={accRoom}
                  onChange={(e) => setAccRoom(e.target.value)}
                  className="w-full bg-card border border-border rounded-[4px] px-3 py-2 text-xs text-heading"
                >
                  {ROOMS.map((r) => (
                    <option key={r} value={r}>{ROOM_NAMES[r]}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAccuseModal(false)}
                className="px-3.5 py-2 rounded-[4px] bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAccuseModal(false);
                  onAction("make_accusation", { suspect: accSuspect, weapon: accWeapon, room: accRoom });
                }}
                className="px-4 py-2 rounded-[4px] bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white cursor-pointer"
              >
                Open Case File
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
