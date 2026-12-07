export type PachisiColor = "RED" | "BLUE" | "GREEN" | "YELLOW";

export interface CowrieThrow {
  shells: number[];
  mouths_up: number;
  steps: number;
  label: string;
  grace: boolean;
  bonus: boolean;
}

export interface PachisiBoardState {
  players: Record<string, number[]>;
  captures: Record<string, number>;
  turn_order: PachisiColor[];
  phase: "roll" | "move" | "finished";
  last_throw: CowrieThrow | null;
  pending_steps: number | null;
  pending_grace: boolean;
  pending_bonus: boolean;
  bonus_streak: number;
  log: string[];
  difficulty: string;
  winner: PachisiColor | null;
}

export const PACHISI_COLORS: PachisiColor[] = ["RED", "BLUE", "GREEN", "YELLOW"];

export const ARM_FOR_COLOR: Record<PachisiColor, number> = {
  RED: 0,
  GREEN: 1,
  BLUE: 2,
  YELLOW: 3,
};

export const COWRIE_TABLE: Record<number, { steps: number; label: string; grace: boolean; bonus: boolean }> = {
  0: { steps: 6, label: "Chhakka (6)", grace: true, bonus: true },
  1: { steps: 10, label: "Dus (10)", grace: true, bonus: true },
  2: { steps: 2, label: "Do (2)", grace: false, bonus: false },
  3: { steps: 3, label: "Teen (3)", grace: false, bonus: false },
  4: { steps: 4, label: "Char (4)", grace: false, bonus: false },
  5: { steps: 25, label: "Pachis (25)", grace: true, bonus: true },
  6: { steps: 12, label: "Bara (12)", grace: true, bonus: true },
};

export function rotCcw(x: number, y: number, arm: number): [number, number] {
  let cx = x;
  let cy = y;
  for (let i = 0; i < (arm % 4); i++) {
    const nx = cy;
    const ny = 18 - cx;
    cx = nx;
    cy = ny;
  }
  return [cx, cy];
}

function armOuter(arm: number): Array<[number, number]> {
  const base: Array<[number, number]> = [];
  for (let y = 11; y <= 18; y++) base.push([8, y]);
  base.push([9, 18]);
  for (let y = 18; y >= 11; y--) base.push([10, y]);
  return base.map(([x, y]) => rotCcw(x, y, arm));
}

function armMiddle(arm: number): Array<[number, number]> {
  const base: Array<[number, number]> = [];
  for (let y = 11; y <= 17; y++) base.push([9, y]);
  return base.map(([x, y]) => rotCcw(x, y, arm));
}

function buildPlayerPath(color: PachisiColor): Array<[number, number]> {
  const arm = ARM_FOR_COLOR[color];
  const mid = armMiddle(arm);
  const own = armOuter(arm);
  const path: Array<[number, number]> = [];
  path.push(...mid);
  path.push(...own.slice(8));
  for (let off = 1; off <= 3; off++) {
    path.push(...armOuter((arm + off) % 4));
  }
  path.push(...own.slice(0, 8));
  path.push(...[...mid].reverse());
  path.push([9, 9]);
  return path;
}

export const PLAYER_PATHS: Record<PachisiColor, Array<[number, number]>> = {
  RED: buildPlayerPath("RED"),
  BLUE: buildPlayerPath("BLUE"),
  GREEN: buildPlayerPath("GREEN"),
  YELLOW: buildPlayerPath("YELLOW"),
};

export const CASTLE_SET = new Set<string>(
  [0, 1, 2, 3].flatMap((a) => [
    rotCcw(9, 14, a).join(","),
    rotCcw(8, 13, a).join(","),
    rotCcw(10, 13, a).join(","),
  ])
);

export function coordForProgress(color: PachisiColor, progress: number): [number, number] {
  if (progress <= 0 || progress >= 83) return [9, 9];
  return PLAYER_PATHS[color][progress - 1];
}

export function legalPawnMoves(
  state: PachisiBoardState,
  color: PachisiColor,
  steps: number,
  grace: boolean
): number[] {
  const pawns = state.players[color] ?? [];
  const allStart = pawns.every((pr) => pr === 0);
  const out: number[] = [];
  pawns.forEach((pr, idx) => {
    if (pr === 83) return;
    if (pr === 0) {
      if (allStart || grace) out.push(idx);
    } else if (pr + steps <= 83) {
      out.push(idx);
    }
  });
  return out;
}

export function createInitialPachisiState(
  activeColors: PachisiColor[] = ["RED", "BLUE"],
  difficulty = "medium"
): PachisiBoardState {
  const colors: PachisiColor[] = activeColors.length >= 2 ? activeColors : ["RED", "BLUE"];
  const players: Record<string, number[]> = {};
  const captures: Record<string, number> = {};
  colors.forEach((c) => {
    players[c] = [0, 0, 0, 0];
    captures[c] = 0;
  });

  return {
    players,
    captures,
    turn_order: [...colors],
    phase: "roll",
    last_throw: null,
    pending_steps: null,
    pending_grace: false,
    pending_bonus: false,
    bonus_streak: 0,
    log: [`Pachisi match begun (${colors.join(", ")}). Cast the 6 Cowrie Shells!`],
    difficulty,
    winner: null,
  };
}

function nextTurnColor(order: PachisiColor[], cur: PachisiColor): PachisiColor {
  return order[(order.indexOf(cur) + 1) % order.length];
}

export function executeLocalPachisiAction(
  boardState: PachisiBoardState,
  color: PachisiColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: PachisiBoardState; success: boolean; message: string; nextColor: PachisiColor | null } {
  const state: PachisiBoardState = JSON.parse(JSON.stringify(boardState));
  const logs = [...state.log];
  if (state.phase === "finished") {
    return { state: boardState, success: false, message: "Game finished.", nextColor: null };
  }

  if (actionType === "roll") {
    if (state.phase !== "roll") {
      return { state: boardState, success: false, message: "Move a piece first.", nextColor: null };
    }
    const shells: number[] = Array.from({ length: 6 }, () => (Math.random() < 0.5 ? 0 : 1));
    const mouths = shells.reduce((a, b) => a + b, 0);
    const spec = COWRIE_TABLE[mouths];
    state.last_throw = { shells, mouths_up: mouths, ...spec };

    const legal = legalPawnMoves(state, color, spec.steps, spec.grace);
    if (legal.length === 0) {
      const msg = `${color} cast ${spec.label} — no legal moves.`;
      state.pending_steps = null;
      state.pending_grace = false;
      state.pending_bonus = false;
      state.bonus_streak = 0;
      state.phase = "roll";
      state.log = [...logs, msg].slice(-20);
      return { state, success: true, message: msg, nextColor: nextTurnColor(state.turn_order, color) };
    }

    state.pending_steps = spec.steps;
    state.pending_grace = spec.grace;
    state.pending_bonus = spec.bonus;
    state.phase = "move";
    const msg = `${color} cast ${spec.label}!`;
    state.log = [...logs, msg].slice(-20);
    return { state, success: true, message: msg, nextColor: color };
  }

  if (actionType === "move") {
    if (state.phase !== "move" || state.pending_steps === null) {
      return { state: boardState, success: false, message: "Cast Cowries first.", nextColor: null };
    }
    const idx = Number(payload.pawn_idx ?? -1);
    const steps = state.pending_steps;
    const grace = state.pending_grace;
    const legal = legalPawnMoves(state, color, steps, grace);
    if (!legal.includes(idx)) {
      return { state: boardState, success: false, message: "Piece cannot move.", nextColor: null };
    }

    const pawns = state.players[color];
    const oldPr = pawns[idx];
    const newPr = oldPr === 0 ? Math.min(83, steps) : oldPr + steps;
    pawns[idx] = newPr;

    let capNote = "";
    let capAny = false;
    if (newPr >= 1 && newPr < 83) {
      const destKey = coordForProgress(color, newPr).join(",");
      if (!CASTLE_SET.has(destKey)) {
        state.turn_order.forEach((opp) => {
          if (opp === color) return;
          state.players[opp].forEach((opr, oidx) => {
            if (opr >= 1 && opr < 83 && coordForProgress(opp, opr).join(",") === destKey) {
              state.players[opp][oidx] = 0;
              capAny = true;
              state.captures[color] = (state.captures[color] ?? 0) + 1;
              capNote = ` Captured ${opp}'s piece!`;
            }
          });
        });
      }
    }

    if (pawns.every((pr) => pr === 83)) {
      state.phase = "finished";
      state.winner = color;
      const msg = `${color} brought all 4 pieces home and WINS!`;
      state.log = [...logs, msg].slice(-20);
      return { state, success: true, message: msg, nextColor: null };
    }

    const msg =
      newPr === 83
        ? `${color} reached Charkoni Home (#${idx + 1})!${capNote}`
        : `${color} moved piece #${idx + 1} (${oldPr} → ${newPr}).${capNote}`;

    state.pending_steps = null;
    state.pending_grace = false;
    state.phase = "roll";

    const bonusTurn = (state.pending_bonus || capAny || newPr === 83) && state.bonus_streak < 2;
    if (bonusTurn) {
      state.bonus_streak += 1;
      state.log = [...logs, msg, `${color} earns a Bonus Cast!`].slice(-20);
      return { state, success: true, message: `${msg} (Bonus Cast!)`, nextColor: color };
    }

    state.bonus_streak = 0;
    state.pending_bonus = false;
    state.log = [...logs, msg].slice(-20);
    return { state, success: true, message: msg, nextColor: nextTurnColor(state.turn_order, color) };
  }

  return { state: boardState, success: false, message: "Unknown action.", nextColor: null };
}
