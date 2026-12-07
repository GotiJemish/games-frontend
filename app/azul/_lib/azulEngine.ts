export type AzulColor = "RED" | "BLUE" | "GREEN" | "YELLOW";
export type TileType = "BLUE" | "YELLOW" | "RED" | "BLACK" | "TEAL";

export const AZUL_COLORS: AzulColor[] = ["RED", "BLUE", "GREEN", "YELLOW"];
export const TILE_TYPES: TileType[] = ["BLUE", "YELLOW", "RED", "BLACK", "TEAL"];
export const FLOOR_PENALTIES = [-1, -1, -2, -2, -2, -3, -3];

export const PLAYER_STYLE: Record<AzulColor, { label: string; dot: string; pill: string }> = {
  RED: { label: "Red", dot: "bg-red-500", pill: "bg-red-500/20 border-red-400/50 text-red-200" },
  BLUE: { label: "Blue", dot: "bg-blue-500", pill: "bg-blue-500/20 border-blue-400/50 text-blue-200" },
  GREEN: { label: "Green", dot: "bg-emerald-500", pill: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200" },
  YELLOW: { label: "Yellow", dot: "bg-amber-400", pill: "bg-amber-500/20 border-amber-400/50 text-amber-200" },
};

export const TILE_STYLE: Record<string, { label: string; filled: string; ghost: string; pattern: string }> = {
  BLUE: {
    label: "Cobalt",
    filled: "bg-gradient-to-br from-blue-400 to-blue-700 border-blue-200 text-white shadow-inner",
    ghost: "bg-blue-500/15 border-blue-500/35 text-blue-400",
    pattern: "✦",
  },
  YELLOW: {
    label: "Amber",
    filled: "bg-gradient-to-br from-amber-300 to-amber-600 border-amber-100 text-slate-950 shadow-inner",
    ghost: "bg-amber-500/15 border-amber-500/35 text-amber-400",
    pattern: "☀",
  },
  RED: {
    label: "Crimson",
    filled: "bg-gradient-to-br from-rose-400 to-red-700 border-rose-200 text-white shadow-inner",
    ghost: "bg-rose-500/15 border-rose-500/35 text-rose-400",
    pattern: "❖",
  },
  BLACK: {
    label: "Obsidian",
    filled: "bg-gradient-to-br from-slate-600 to-slate-950 border-slate-300 text-white shadow-inner",
    ghost: "bg-slate-600/20 border-slate-500/40 text-slate-400",
    pattern: "◈",
  },
  TEAL: {
    label: "Turquoise",
    filled: "bg-gradient-to-br from-cyan-300 to-teal-700 border-cyan-100 text-slate-950 shadow-inner",
    ghost: "bg-cyan-500/15 border-cyan-500/35 text-cyan-400",
    pattern: "✿",
  },
  FIRST: {
    label: "1st",
    filled: "bg-gradient-to-br from-violet-500 to-indigo-800 border-violet-200 text-white shadow-inner",
    ghost: "bg-violet-500/15 border-violet-400/40 text-violet-300",
    pattern: "1",
  },
};

export const WALL_PATTERN: TileType[][] = [
  ["BLUE", "YELLOW", "RED", "BLACK", "TEAL"],
  ["TEAL", "BLUE", "YELLOW", "RED", "BLACK"],
  ["BLACK", "TEAL", "BLUE", "YELLOW", "RED"],
  ["RED", "BLACK", "TEAL", "BLUE", "YELLOW"],
  ["YELLOW", "RED", "BLACK", "TEAL", "BLUE"],
];

export interface AzulPlayerBoard {
  score: number;
  pattern_lines: Array<{ color: TileType | null; count: number }>;
  wall: boolean[][];
  floor: string[];
}

export interface AzulBoardState {
  bag: string[];
  discard: string[];
  factories: string[][];
  center: string[];
  players: Record<string, AzulPlayerBoard>;
  turn_order: AzulColor[];
  first_player_next: AzulColor;
  round_num: number;
  phase: "draft" | "finished";
  difficulty?: string;
  winner?: AzulColor | null;
}

export function wallColFor(row: number, tileColor: TileType): number {
  return WALL_PATTERN[row].indexOf(tileColor);
}

export function canPlaceOnRow(pb: AzulPlayerBoard, row: number, tileColor: TileType): boolean {
  if (row === -1) return true;
  if (row < 0 || row >= 5) return false;
  const col = wallColFor(row, tileColor);
  if (pb.wall[row][col]) return false;
  const line = pb.pattern_lines[row];
  if (line.count >= row + 1) return false;
  if (line.color !== null && line.color !== tileColor) return false;
  return true;
}

function drawFromBag(state: AzulBoardState, count: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    if (!state.bag.length && state.discard.length) {
      state.bag = [...state.discard];
      state.discard = [];
      for (let k = state.bag.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [state.bag[k], state.bag[j]] = [state.bag[j], state.bag[k]];
      }
    }
    if (!state.bag.length) break;
    out.push(state.bag.pop()!);
  }
  return out;
}

function refillFactories(state: AzulBoardState) {
  for (let i = 0; i < state.factories.length; i++) {
    state.factories[i] = drawFromBag(state, 4);
  }
  state.center = ["FIRST"];
}

export function createInitialAzulState(colors: AzulColor[]): AzulBoardState {
  const bag: string[] = [];
  for (const t of TILE_TYPES) for (let i = 0; i < 20; i++) bag.push(t);
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  const nFac = 2 * colors.length + 1;
  const players: Record<string, AzulPlayerBoard> = {};
  for (const c of colors) {
    players[c] = {
      score: 0,
      pattern_lines: Array.from({ length: 5 }, () => ({ color: null, count: 0 })),
      wall: Array.from({ length: 5 }, () => [false, false, false, false, false]),
      floor: [],
    };
  }
  const state: AzulBoardState = {
    bag,
    discard: [],
    factories: Array.from({ length: nFac }, () => []),
    center: ["FIRST"],
    players,
    turn_order: [...colors],
    first_player_next: colors[0],
    round_num: 1,
    phase: "draft",
    winner: null,
  };
  refillFactories(state);
  return state;
}

function scoreWallPlacement(wall: boolean[][], row: number, col: number): number {
  let h = 1;
  for (let c = col - 1; c >= 0 && wall[row][c]; c--) h++;
  for (let c = col + 1; c < 5 && wall[row][c]; c++) h++;
  let v = 1;
  for (let r = row - 1; r >= 0 && wall[r][col]; r--) v++;
  for (let r = row + 1; r < 5 && wall[r][col]; r++) v++;
  if (h > 1 && v > 1) return h + v;
  if (h > 1) return h;
  if (v > 1) return v;
  return 1;
}

export function executeLocalAzulAction(
  prev: AzulBoardState,
  color: AzulColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: AzulBoardState; message: string; nextTurn: AzulColor } | { error: string } {
  const state: AzulBoardState = JSON.parse(JSON.stringify(prev));
  if (state.phase === "finished") return { error: "Match finished." };
  if (actionType !== "draft_tiles") return { error: "Unknown action." };

  const source = String(payload.source ?? "");
  const tileColor = String(payload.tile_color ?? "").toUpperCase() as TileType;
  const targetRow = Number(payload.target_row ?? -99);
  if (!TILE_TYPES.includes(tileColor)) return { error: "Invalid tile color." };

  const pb = state.players[color];
  if (!canPlaceOnRow(pb, targetRow, tileColor)) return { error: "Cannot place that color on the selected row." };

  let takenCount = 0;
  let gotFirst = false;

  if (source === "factory") {
    const fIdx = Number(payload.factory_idx ?? -1);
    if (fIdx < 0 || fIdx >= state.factories.length) return { error: "Invalid factory." };
    const fac = state.factories[fIdx];
    const taken = fac.filter((t) => t === tileColor);
    if (!taken.length) return { error: "No matching tiles on that factory." };
    const leftover = fac.filter((t) => t !== tileColor);
    takenCount = taken.length;
    state.factories[fIdx] = [];
    state.center.push(...leftover);
  } else if (source === "center") {
    const taken = state.center.filter((t) => t === tileColor);
    if (!taken.length) return { error: "No matching tiles in Center Pool." };
    takenCount = taken.length;
    if (state.center.includes("FIRST")) {
      gotFirst = true;
      state.first_player_next = color;
      pb.floor.push("FIRST");
    }
    state.center = state.center.filter((t) => t !== tileColor && t !== "FIRST");
  } else {
    return { error: "Select Factory or Center." };
  }

  let overflow = 0;
  if (targetRow === -1) {
    overflow = takenCount;
  } else {
    const line = pb.pattern_lines[targetRow];
    const space = targetRow + 1 - line.count;
    const added = Math.min(space, takenCount);
    line.color = tileColor;
    line.count += added;
    overflow = takenCount - added;
  }
  for (let i = 0; i < overflow; i++) {
    if (pb.floor.length < FLOOR_PENALTIES.length) pb.floor.push(tileColor);
    else state.discard.push(tileColor);
  }

  const msg = `${color} drafted ${takenCount} ${tileColor} → ${targetRow === -1 ? "Floor" : `Row ${targetRow + 1}`}.${
    gotFirst ? " (1st next round!)" : ""
  }`;

  const anyFac = state.factories.some((f) => f.length > 0);
  const anyCenter = state.center.some((t) => t !== "FIRST");
  if (!anyFac && !anyCenter) {
    let gameOver = false;
    const notes: string[] = [];
    for (const c of state.turn_order) {
      const pboard = state.players[c];
      let delta = 0;
      for (let r = 0; r < 5; r++) {
        const ln = pboard.pattern_lines[r];
        if (ln.color && ln.count === r + 1) {
          const wcol = wallColFor(r, ln.color);
          pboard.wall[r][wcol] = true;
          delta += scoreWallPlacement(pboard.wall, r, wcol);
          for (let k = 0; k < r; k++) state.discard.push(ln.color);
          pboard.pattern_lines[r] = { color: null, count: 0 };
        }
      }
      let pen = 0;
      pboard.floor.slice(0, FLOOR_PENALTIES.length).forEach((_, i) => {
        pen += -FLOOR_PENALTIES[i];
      });
      pboard.floor.forEach((ft) => {
        if (ft !== "FIRST") state.discard.push(ft);
      });
      pboard.floor = [];
      pboard.score = Math.max(0, pboard.score + delta - pen);
      notes.push(`${c}: ${delta >= 0 ? `+${delta}` : delta}/-${pen}`);
      if (pboard.wall.some((row) => row.every(Boolean))) gameOver = true;
    }

    if (gameOver) {
      const rowCnts: Record<string, number> = {};
      for (const c of state.turn_order) {
        const w = state.players[c].wall;
        const hRows = w.filter((r) => r.every(Boolean)).length;
        const vCols = [0, 1, 2, 3, 4].filter((col) => w.every((r) => r[col])).length;
        const fullCols = TILE_TYPES.filter((t) => [0, 1, 2, 3, 4].every((r) => w[r][wallColFor(r, t)])).length;
        state.players[c].score += hRows * 2 + vCols * 7 + fullCols * 10;
        rowCnts[c] = hRows;
      }
      const maxSc = Math.max(...state.turn_order.map((c) => state.players[c].score));
      let tops = state.turn_order.filter((c) => state.players[c].score === maxSc);
      if (tops.length > 1) {
        const maxRows = Math.max(...tops.map((c) => rowCnts[c]));
        tops = tops.filter((c) => rowCnts[c] === maxRows);
      }
      state.winner = tops[0];
      state.phase = "finished";
      return { state, message: `${msg} Round scored & Final bonuses added — ${state.winner} wins (${maxSc} pts)!`, nextTurn: state.winner };
    }

    state.round_num += 1;
    refillFactories(state);
    return { state, message: `${msg} Round ${state.round_num - 1} scored (${notes.join(", ")}).`, nextTurn: state.first_player_next };
  }

  const nextTurn = state.turn_order[(state.turn_order.indexOf(color) + 1) % state.turn_order.length];
  return { state, message: msg, nextTurn };
}
