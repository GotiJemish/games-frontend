export type ScrabbleColor = "RED" | "BLUE" | "GREEN" | "YELLOW";

export interface BoardCellTile {
  letter: string;
  points: number;
  is_blank?: boolean;
  owner?: ScrabbleColor;
}

export interface TilePlacementInput {
  r: number;
  c: number;
  rack_idx: number;
  tile: string;
  as_letter?: string;
}

export interface ScrabbleBoardState {
  grid: Array<Array<BoardCellTile | null>>;
  bag: string[];
  racks: Record<string, string[]>;
  scores: Record<string, number>;
  turn_order: ScrabbleColor[];
  consecutive_passes: number;
  strict_dict: boolean;
  last_words: string[];
  last_play_coords: number[][];
  phase: "playing" | "finished";
  log: string[];
  difficulty: string;
  winner: ScrabbleColor | null;
}

export const SCRABBLE_COLORS: ScrabbleColor[] = ["RED", "BLUE", "GREEN", "YELLOW"];

export const TILE_DISTRIBUTION: Record<string, [number, number]> = {
  A: [9, 1], B: [2, 3], C: [2, 3], D: [4, 2], E: [12, 1],
  F: [2, 4], G: [3, 2], H: [2, 4], I: [9, 1], J: [1, 8],
  K: [1, 5], L: [4, 1], M: [2, 3], N: [6, 1], O: [8, 1],
  P: [2, 3], Q: [1, 10], R: [6, 1], S: [4, 1], T: [6, 1],
  U: [4, 1], V: [2, 4], W: [2, 4], X: [1, 8], Y: [2, 4],
  Z: [1, 10], "?": [2, 0],
};

export const LETTER_POINTS: Record<string, number> = Object.fromEntries(
  Object.entries(TILE_DISTRIBUTION).map(([k, v]) => [k, v[1]])
);

export type PremiumCode = "" | "TW" | "DW" | "TL" | "DL" | "CENTER";

function buildPremiumMap(): PremiumCode[][] {
  const g: PremiumCode[][] = Array.from({ length: 15 }, () => Array<PremiumCode>(15).fill(""));
  const tw = [[0, 0], [0, 7], [0, 14], [7, 0], [7, 14], [14, 0], [14, 7], [14, 14]];
  const dw = [
    [1, 1], [2, 2], [3, 3], [4, 4], [1, 13], [2, 12], [3, 11], [4, 10],
    [13, 1], [12, 2], [11, 3], [10, 4], [10, 10], [11, 11], [12, 12], [13, 13],
  ];
  const tl = [
    [1, 5], [1, 9], [5, 1], [5, 5], [5, 9], [5, 13],
    [9, 1], [9, 5], [9, 9], [9, 13], [13, 5], [13, 9],
  ];
  const dl = [
    [0, 3], [0, 11], [2, 6], [2, 8], [3, 0], [3, 7], [3, 14],
    [6, 2], [6, 6], [6, 8], [6, 12], [7, 3], [7, 11],
    [8, 2], [8, 6], [8, 8], [8, 12], [11, 0], [11, 7], [11, 14],
    [12, 6], [12, 8], [14, 3], [14, 11],
  ];
  tw.forEach(([r, c]) => { g[r][c] = "TW"; });
  dw.forEach(([r, c]) => { g[r][c] = "DW"; });
  tl.forEach(([r, c]) => { g[r][c] = "TL"; });
  dl.forEach(([r, c]) => { g[r][c] = "DL"; });
  g[7][7] = "CENTER";
  return g;
}

export const PREMIUM_GRID: PremiumCode[][] = buildPremiumMap();

export function buildTileBag(): string[] {
  const bag: string[] = [];
  Object.entries(TILE_DISTRIBUTION).forEach(([ch, [cnt]]) => {
    for (let i = 0; i < cnt; i++) bag.push(ch);
  });
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export function evaluateScrabbleMove(
  grid: Array<Array<BoardCellTile | null>>,
  placements: TilePlacementInput[]
): { valid: boolean; message: string; points: number; words: string[] } {
  if (placements.length === 0) {
    return { valid: false, message: "Place tiles on the board.", points: 0, words: [] };
  }

  const newMap = new Map<string, BoardCellTile>();
  for (const p of placements) {
    if (p.r < 0 || p.r >= 15 || p.c < 0 || p.c >= 15 || grid[p.r][p.c]) {
      return { valid: false, message: "Square occupied or out of bounds.", points: 0, words: [] };
    }
    const key = `${p.r},${p.c}`;
    if (newMap.has(key)) {
      return { valid: false, message: "Duplicate square.", points: 0, words: [] };
    }
    const tile = p.tile.toUpperCase();
    const asL = (p.as_letter || tile).toUpperCase();
    newMap.set(key, {
      letter: tile === "?" ? asL : tile,
      points: tile === "?" ? 0 : LETTER_POINTS[tile] ?? 0,
      is_blank: tile === "?",
    });
  }

  const rows = new Set(placements.map((p) => p.r));
  const cols = new Set(placements.map((p) => p.c));
  if (rows.size > 1 && cols.size > 1) {
    return { valid: false, message: "Tiles must align in one row or column.", points: 0, words: [] };
  }

  const isFirst = grid.every((row) => row.every((cell) => cell === null));
  if (isFirst) {
    if (!newMap.has("7,7")) {
      return { valid: false, message: "First word must cover the Center ★ (H8).", points: 0, words: [] };
    }
    if (placements.length < 2) {
      return { valid: false, message: "First word must be 2+ letters.", points: 0, words: [] };
    }
  }

  const at = (r: number, c: number): BoardCellTile | null => {
    if (r < 0 || r >= 15 || c < 0 || c >= 15) return null;
    return newMap.get(`${r},${c}`) ?? grid[r][c];
  };

  if (placements.length > 1) {
    if (rows.size === 1) {
      const r0 = placements[0].r;
      const minC = Math.min(...placements.map((p) => p.c));
      const maxC = Math.max(...placements.map((p) => p.c));
      for (let cc = minC; cc <= maxC; cc++) {
        if (!at(r0, cc)) return { valid: false, message: "Word cannot have gaps.", points: 0, words: [] };
      }
    } else {
      const c0 = placements[0].c;
      const minR = Math.min(...placements.map((p) => p.r));
      const maxR = Math.max(...placements.map((p) => p.r));
      for (let rr = minR; rr <= maxR; rr++) {
        if (!at(rr, c0)) return { valid: false, message: "Word cannot have gaps.", points: 0, words: [] };
      }
    }
  }

  if (!isFirst) {
    const touches = placements.some((p) =>
      [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dr, dc]) => {
        const nr = p.r + dr;
        const nc = p.c + dc;
        return nr >= 0 && nr < 15 && nc >= 0 && nc < 15 && grid[nr][nc] !== null;
      })
    );
    if (!touches) {
      return { valid: false, message: "Word must connect to existing tiles.", points: 0, words: [] };
    }
  }

  const extractWord = (sr: number, sc: number, dr: number, dc: number) => {
    let r = sr;
    let c = sc;
    while (at(r - dr, c - dc)) { r -= dr; c -= dc; }
    const startKey = `${r},${c},${dc === 1 ? "H" : "V"}`;
    let word = "";
    let sum = 0;
    let mult = 1;
    while (true) {
      const cell = at(r, c);
      if (!cell) break;
      word += cell.letter;
      let pts = cell.points;
      if (newMap.has(`${r},${c}`)) {
        const prem = PREMIUM_GRID[r][c];
        if (prem === "DL") pts *= 2;
        else if (prem === "TL") pts *= 3;
        else if (prem === "DW" || prem === "CENTER") mult *= 2;
        else if (prem === "TW") mult *= 3;
      }
      sum += pts;
      r += dr;
      c += dc;
    }
    return { word, score: sum * mult, startKey };
  };

  const p0 = placements[0];
  const mainIsH = cols.size > 1 || at(p0.r, p0.c - 1) !== null || at(p0.r, p0.c + 1) !== null;
  const mainDr = mainIsH ? 0 : 1;
  const mainDc = mainIsH ? 1 : 0;

  const words: string[] = [];
  let totalPts = 0;
  const seen = new Set<string>();

  const mainRes = extractWord(p0.r, p0.c, mainDr, mainDc);
  if (mainRes.word.length >= 2) {
    seen.add(mainRes.startKey);
    words.push(mainRes.word);
    totalPts += mainRes.score;
  }

  for (const p of placements) {
    const cross = extractWord(p.r, p.c, 1 - mainDr, 1 - mainDc);
    if (cross.word.length >= 2 && !seen.has(cross.startKey)) {
      seen.add(cross.startKey);
      words.push(cross.word);
      totalPts += cross.score;
    }
  }

  if (words.length === 0) {
    return { valid: false, message: "Must form at least one 2+ letter word.", points: 0, words: [] };
  }
  if (placements.length === 7) totalPts += 50;
  return { valid: true, message: `${words.join(", ")} (+${totalPts} pts)`, points: totalPts, words };
}

export function createInitialScrabbleState(
  activeColors: ScrabbleColor[] = ["RED", "BLUE"],
  difficulty = "medium"
): ScrabbleBoardState {
  const colors: ScrabbleColor[] = activeColors.length >= 2 ? activeColors : ["RED", "BLUE"];
  const bag = buildTileBag();
  const racks: Record<string, string[]> = {};
  const scores: Record<string, number> = {};
  colors.forEach((c) => {
    racks[c] = bag.splice(0, 7);
    scores[c] = 0;
  });

  return {
    grid: Array.from({ length: 15 }, () => Array<BoardCellTile | null>(15).fill(null)),
    bag,
    racks,
    scores,
    turn_order: [...colors],
    consecutive_passes: 0,
    strict_dict: false,
    last_words: [],
    last_play_coords: [],
    phase: "playing",
    log: [`Scrabble match started (${colors.join(", ")}). Place first word on Center ★!`],
    difficulty,
    winner: null,
  };
}

function finishGame(state: ScrabbleBoardState, finisher: ScrabbleColor | null, logs: string[]) {
  let bonus = 0;
  state.turn_order.forEach((c) => {
    const rp = state.racks[c].reduce((acc, ch) => acc + (LETTER_POINTS[ch] ?? 0), 0);
    if (c !== finisher) {
      state.scores[c] -= rp;
      bonus += rp;
    }
  });
  if (finisher) state.scores[finisher] += bonus;
  const maxPts = Math.max(...state.turn_order.map((c) => state.scores[c]));
  state.winner = state.turn_order.find((c) => state.scores[c] === maxPts) ?? state.turn_order[0];
  state.phase = "finished";
  logs.push(`Match complete! ${state.winner} wins with ${maxPts} pts!`);
}

function nextTurn(order: ScrabbleColor[], cur: ScrabbleColor): ScrabbleColor {
  return order[(order.indexOf(cur) + 1) % order.length];
}

export function executeLocalScrabbleAction(
  boardState: ScrabbleBoardState,
  color: ScrabbleColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: ScrabbleBoardState; success: boolean; message: string; nextColor: ScrabbleColor | null } {
  const state: ScrabbleBoardState = JSON.parse(JSON.stringify(boardState));
  const logs = [...state.log];
  if (state.phase === "finished") return { state: boardState, success: false, message: "Game ended.", nextColor: null };
  const rack = state.racks[color];
  if (!rack) return { state: boardState, success: false, message: "Invalid player.", nextColor: null };

  if (actionType === "pass") {
    state.consecutive_passes += 1;
    const msg = `${color} passed turn.`;
    logs.push(msg);
    if (state.consecutive_passes >= 2 * state.turn_order.length) {
      finishGame(state, null, logs);
      state.log = logs.slice(-25);
      return { state, success: true, message: logs[logs.length - 1], nextColor: null };
    }
    state.log = logs.slice(-25);
    return { state, success: true, message: msg, nextColor: nextTurn(state.turn_order, color) };
  }

  if (actionType === "swap") {
    const raw = (payload.rack_indices as number[]) ?? [];
    const indices = Array.from(new Set(raw.map(Number))).sort((a, b) => b - a);
    if (indices.length === 0 || state.bag.length < indices.length) {
      return { state: boardState, success: false, message: "Cannot swap selected tiles.", nextColor: null };
    }
    const returned = indices.map((i) => rack.splice(i, 1)[0]);
    while (rack.length < 7 && state.bag.length > 0) rack.push(state.bag.pop()!);
    state.bag.push(...returned);
    for (let i = state.bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [state.bag[i], state.bag[j]] = [state.bag[j], state.bag[i]];
    }
    state.consecutive_passes += 1;
    const msg = `${color} swapped ${returned.length} tile(s).`;
    logs.push(msg);
    if (state.consecutive_passes >= 2 * state.turn_order.length) {
      finishGame(state, null, logs);
      state.log = logs.slice(-25);
      return { state, success: true, message: logs[logs.length - 1], nextColor: null };
    }
    state.log = logs.slice(-25);
    return { state, success: true, message: msg, nextColor: nextTurn(state.turn_order, color) };
  }

  if (actionType === "play") {
    const rawPl = (payload.placements as Array<{ r: number; c: number; rack_idx: number; as_letter?: string }>) ?? [];
    const resolved: TilePlacementInput[] = rawPl.map((p) => ({
      r: Number(p.r),
      c: Number(p.c),
      rack_idx: Number(p.rack_idx),
      tile: rack[Number(p.rack_idx)] ?? "",
      as_letter: p.as_letter,
    }));
    const res = evaluateScrabbleMove(state.grid, resolved);
    if (!res.valid) return { state: boardState, success: false, message: res.message, nextColor: null };

    const coords: number[][] = [];
    resolved.forEach((p) => {
      const asL = (p.as_letter || p.tile).toUpperCase();
      state.grid[p.r][p.c] = {
        letter: p.tile === "?" ? asL : p.tile,
        points: p.tile === "?" ? 0 : LETTER_POINTS[p.tile] ?? 0,
        is_blank: p.tile === "?",
        owner: color,
      };
      coords.push([p.r, p.c]);
    });

    resolved
      .map((x) => x.rack_idx)
      .sort((a, b) => b - a)
      .forEach((idx) => rack.splice(idx, 1));
    while (rack.length < 7 && state.bag.length > 0) rack.push(state.bag.pop()!);

    state.scores[color] += res.points;
    state.consecutive_passes = 0;
    state.last_words = res.words;
    state.last_play_coords = coords;
    const msg = `${color} played ${res.words.join(", ")} (+${res.points} pts)!`;
    logs.push(msg);

    if (rack.length === 0 && state.bag.length === 0) {
      finishGame(state, color, logs);
      state.log = logs.slice(-25);
      return { state, success: true, message: logs[logs.length - 1], nextColor: null };
    }
    state.log = logs.slice(-25);
    return { state, success: true, message: msg, nextColor: nextTurn(state.turn_order, color) };
  }

  return { state: boardState, success: false, message: "Unknown action.", nextColor: null };
}
