export type BgColor = "WHITE" | "BLACK";

export const BG_COLORS: BgColor[] = ["WHITE", "BLACK"];

export interface BgMove {
  from_pt: number; // -1 = bar, 0..23 = point
  to_pt: number;   // 0..23 = point, 24 = bear off
  die: number;
}

export interface BgBoardState {
  points: number[]; // +WHITE, -BLACK
  bar: { WHITE: number; BLACK: number };
  off: { WHITE: number; BLACK: number };
  phase: "roll" | "move" | "finished";
  dice: number[];
  dice_left: number[];
  difficulty?: string;
  winner?: BgColor | null;
  win_type?: string | null;
}

export function initialPoints(): number[] {
  const pts = new Array(24).fill(0);
  pts[23] = 2;
  pts[12] = 5;
  pts[7] = 3;
  pts[5] = 5;

  pts[0] = -2;
  pts[11] = -5;
  pts[16] = -3;
  pts[18] = -5;
  return pts;
}

export function createInitialBackgammonState(): BgBoardState {
  return {
    points: initialPoints(),
    bar: { WHITE: 0, BLACK: 0 },
    off: { WHITE: 0, BLACK: 0 },
    phase: "roll",
    dice: [],
    dice_left: [],
    winner: null,
    win_type: null,
  };
}

export function pipCount(state: BgBoardState, color: BgColor): number {
  let total = (state.bar[color] || 0) * 25;
  state.points.forEach((v, i) => {
    if (color === "WHITE" && v > 0) total += v * (i + 1);
    if (color === "BLACK" && v < 0) total += -v * (24 - i);
  });
  return total;
}

function allInHome(pts: number[], barCnt: number, color: BgColor): boolean {
  if (barCnt > 0) return false;
  if (color === "WHITE") {
    for (let i = 6; i < 24; i++) if (pts[i] > 0) return false;
    return true;
  }
  for (let i = 0; i < 18; i++) if (pts[i] < 0) return false;
  return true;
}

function canLand(pts: number[], pt: number, color: BgColor): boolean {
  return color === "WHITE" ? pts[pt] >= -1 : pts[pt] <= 1;
}

function rawMovesForDie(state: BgBoardState, color: BgColor, die: number): BgMove[] {
  const pts = state.points;
  const barCnt = state.bar[color];
  const moves: BgMove[] = [];

  if (barCnt > 0) {
    const entry = color === "WHITE" ? 24 - die : die - 1;
    if (canLand(pts, entry, color)) moves.push({ from_pt: -1, to_pt: entry, die });
    return moves;
  }

  const canBear = allInHome(pts, barCnt, color);
  if (color === "WHITE") {
    for (let src = 23; src >= 0; src--) {
      if (pts[src] <= 0) continue;
      const dst = src - die;
      if (dst >= 0) {
        if (canLand(pts, dst, color)) moves.push({ from_pt: src, to_pt: dst, die });
      } else if (canBear) {
        if (src + 1 === die) moves.push({ from_pt: src, to_pt: 24, die });
        else {
          let hasHigher = false;
          for (let h = src + 1; h < 6; h++) if (pts[h] > 0) { hasHigher = true; break; }
          if (!hasHigher) moves.push({ from_pt: src, to_pt: 24, die });
        }
      }
    }
  } else {
    for (let src = 0; src < 24; src++) {
      if (pts[src] >= 0) continue;
      const dst = src + die;
      if (dst <= 23) {
        if (canLand(pts, dst, color)) moves.push({ from_pt: src, to_pt: dst, die });
      } else if (canBear) {
        if (24 - src === die) moves.push({ from_pt: src, to_pt: 24, die });
        else {
          let hasHigher = false;
          for (let h = 18; h < src; h++) if (pts[h] < 0) { hasHigher = true; break; }
          if (!hasHigher) moves.push({ from_pt: src, to_pt: 24, die });
        }
      }
    }
  }
  return moves;
}

function applyRawMove(state: BgBoardState, color: BgColor, mv: BgMove): BgBoardState {
  const nxt: BgBoardState = {
    ...state,
    points: [...state.points],
    bar: { ...state.bar },
    off: { ...state.off },
    dice_left: [...state.dice_left],
  };
  const enemy: BgColor = color === "WHITE" ? "BLACK" : "WHITE";
  const sign = color === "WHITE" ? 1 : -1;

  if (mv.from_pt === -1) nxt.bar[color] -= 1;
  else nxt.points[mv.from_pt] -= sign;

  if (mv.to_pt === 24) {
    nxt.off[color] += 1;
  } else {
    if ((color === "WHITE" && nxt.points[mv.to_pt] === -1) || (color === "BLACK" && nxt.points[mv.to_pt] === 1)) {
      nxt.points[mv.to_pt] = 0;
      nxt.bar[enemy] += 1;
    }
    nxt.points[mv.to_pt] += sign;
  }

  const idx = nxt.dice_left.indexOf(mv.die);
  if (idx !== -1) nxt.dice_left.splice(idx, 1);
  return nxt;
}

function maxUsableAfter(state: BgBoardState, color: BgColor): [number, number] {
  if (!state.dice_left.length || state.off[color] >= 15) return [0, 0];
  const unique = Array.from(new Set(state.dice_left)).sort((a, b) => b - a);
  let best: [number, number] = [0, 0];
  for (const d of unique) {
    for (const mv of rawMovesForDie(state, color, d)) {
      const nxt = applyRawMove(state, color, mv);
      const [sc, ss] = maxUsableAfter(nxt, color);
      const cand: [number, number] = [1 + sc, d + ss];
      if (cand[0] > best[0] || (cand[0] === best[0] && cand[1] > best[1])) best = cand;
      if (best[0] === state.dice_left.length) return best;
    }
  }
  return best;
}

export function getLegalMoves(state: BgBoardState, color: BgColor): BgMove[] {
  if (state.phase !== "move" || !state.dice_left.length) return [];
  const unique = Array.from(new Set(state.dice_left)).sort((a, b) => b - a);
  if (unique.length === 1) {
    return rawMovesForDie(state, color, unique[0]);
  }

  let best: [number, number] = [0, 0];
  const scored: { score: [number, number]; mv: BgMove }[] = [];
  for (const d of unique) {
    for (const mv of rawMovesForDie(state, color, d)) {
      const nxt = applyRawMove(state, color, mv);
      const [sc, ss] = maxUsableAfter(nxt, color);
      const score: [number, number] = [1 + sc, d + ss];
      if (score[0] > best[0] || (score[0] === best[0] && score[1] > best[1])) best = score;
      scored.push({ score, mv });
    }
  }
  if (!scored.length) return [];
  if (best[0] === 1) {
    return scored.filter((s) => s.score[0] === 1 && s.score[1] === best[1]).map((s) => s.mv);
  }
  return scored.filter((s) => s.score[0] === best[0]).map((s) => s.mv);
}

export function executeLocalBackgammonAction(
  prev: BgBoardState,
  color: BgColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: BgBoardState; message: string; nextTurn: BgColor } | { error: string } {
  const enemy: BgColor = color === "WHITE" ? "BLACK" : "WHITE";
  if (prev.phase === "finished") return { error: "Match is finished." };

  if (actionType === "roll_dice") {
    if (prev.phase !== "roll") return { error: "Dice already rolled." };
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const diceLeft = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
    const nxt: BgBoardState = { ...prev, points: [...prev.points], bar: { ...prev.bar }, off: { ...prev.off }, phase: "move", dice: [d1, d2], dice_left: diceLeft };
    const legal = getLegalMoves(nxt, color);
    if (!legal.length) {
      nxt.phase = "roll";
      nxt.dice_left = [];
      return { state: nxt, message: `${color} rolled ${d1}-${d2}, no legal moves. Turn passes.`, nextTurn: enemy };
    }
    return { state: nxt, message: `${color} rolled ${d1} & ${d2}${d1 === d2 ? " (Doubles!)" : ""}.`, nextTurn: color };
  }

  if (actionType === "move_checker") {
    if (prev.phase !== "move") return { error: "Roll dice first." };
    const fromPt = Number(payload.from_pt ?? -99);
    const toPt = Number(payload.to_pt ?? -99);
    const prefDie = payload.die !== undefined ? Number(payload.die) : undefined;
    const legal = getLegalMoves(prev, color);
    let matches = legal.filter((m) => m.from_pt === fromPt && m.to_pt === toPt);
    if (prefDie !== undefined) {
      const exact = matches.filter((m) => m.die === prefDie);
      if (exact.length) matches = exact;
    }
    if (!matches.length) return { error: "Illegal Backgammon move." };
    const chosen = matches[0];
    const hitBlot =
      chosen.to_pt !== 24 &&
      ((color === "WHITE" && prev.points[chosen.to_pt] === -1) || (color === "BLACK" && prev.points[chosen.to_pt] === 1));
    const nxt = applyRawMove(prev, color, chosen);

    const srcLbl = chosen.from_pt === -1 ? "BAR" : `Pt ${chosen.from_pt + 1}`;
    const dstLbl = chosen.to_pt === 24 ? "OFF" : `Pt ${chosen.to_pt + 1}`;
    const msg = `${color} moved ${srcLbl} → ${dstLbl} [-${chosen.die}]${hitBlot ? " (Hit blot!)" : ""}.`;

    if (nxt.off[color] >= 15) {
      const enemyOff = nxt.off[enemy];
      const inWinHome =
        nxt.bar[enemy] > 0 ||
        (color === "WHITE" ? nxt.points.slice(0, 6).some((v) => v < 0) : nxt.points.slice(18, 24).some((v) => v > 0));
      const winType = enemyOff === 0 && inWinHome ? "Backgammon" : enemyOff === 0 ? "Gammon" : "Single";
      nxt.winner = color;
      nxt.win_type = winType;
      nxt.phase = "finished";
      nxt.dice_left = [];
      return { state: nxt, message: `${msg} ${color} wins (${winType})!`, nextTurn: color };
    }

    if (!nxt.dice_left.length) {
      nxt.phase = "roll";
      return { state: nxt, message: msg, nextTurn: enemy };
    }
    if (!getLegalMoves(nxt, color).length) {
      nxt.phase = "roll";
      nxt.dice_left = [];
      return { state: nxt, message: `${msg} No legal moves left — turn passes.`, nextTurn: enemy };
    }
    return { state: nxt, message: msg, nextTurn: color };
  }

  return { error: "Unknown Backgammon action." };
}
