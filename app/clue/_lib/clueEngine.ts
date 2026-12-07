export type ClueColor = "SCARLET" | "MUSTARD" | "WHITE" | "GREEN" | "PEACOCK" | "PLUM";

export const CLUE_COLORS: ClueColor[] = ["SCARLET", "MUSTARD", "WHITE", "GREEN", "PEACOCK", "PLUM"];
export const SUSPECTS: ClueColor[] = ["SCARLET", "MUSTARD", "WHITE", "GREEN", "PEACOCK", "PLUM"];

export const SUSPECT_META: Record<
  ClueColor,
  { name: string; short: string; fill: string; stroke: string; pill: string; dot: string }
> = {
  SCARLET: {
    name: "Miss Scarlett",
    short: "Scarlett",
    fill: "#dc2626",
    stroke: "#7f1d1d",
    pill: "bg-red-500/20 border-red-400/50 text-red-200",
    dot: "bg-red-500",
  },
  MUSTARD: {
    name: "Col. Mustard",
    short: "Mustard",
    fill: "#eab308",
    stroke: "#713f12",
    pill: "bg-amber-500/20 border-amber-400/50 text-amber-200",
    dot: "bg-amber-400",
  },
  WHITE: {
    name: "Mrs. White",
    short: "White",
    fill: "#f1f5f9",
    stroke: "#64748b",
    pill: "bg-slate-200/20 border-slate-300/50 text-slate-100",
    dot: "bg-slate-100",
  },
  GREEN: {
    name: "Mr. Green",
    short: "Green",
    fill: "#16a34a",
    stroke: "#14532d",
    pill: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200",
    dot: "bg-emerald-500",
  },
  PEACOCK: {
    name: "Mrs. Peacock",
    short: "Peacock",
    fill: "#2563eb",
    stroke: "#1e3a8a",
    pill: "bg-blue-500/20 border-blue-400/50 text-blue-200",
    dot: "bg-blue-500",
  },
  PLUM: {
    name: "Prof. Plum",
    short: "Plum",
    fill: "#9333ea",
    stroke: "#581c87",
    pill: "bg-purple-500/20 border-purple-400/50 text-purple-200",
    dot: "bg-purple-500",
  },
};

export const WEAPONS = ["CANDLESTICK", "DAGGER", "LEAD_PIPE", "REVOLVER", "ROPE", "WRENCH"] as const;
export type ClueWeapon = (typeof WEAPONS)[number];

export const WEAPON_NAMES: Record<string, string> = {
  CANDLESTICK: "Candlestick",
  DAGGER: "Dagger",
  LEAD_PIPE: "Lead Pipe",
  REVOLVER: "Revolver",
  ROPE: "Rope",
  WRENCH: "Wrench",
};

export const ROOMS = [
  "STUDY",
  "HALL",
  "LOUNGE",
  "LIBRARY",
  "DINING_ROOM",
  "BILLIARD_ROOM",
  "CONSERVATORY",
  "BALLROOM",
  "KITCHEN",
] as const;
export type ClueRoom = (typeof ROOMS)[number];

export const ROOM_NAMES: Record<string, string> = {
  STUDY: "Study",
  HALL: "Hall",
  LOUNGE: "Lounge",
  LIBRARY: "Library",
  DINING_ROOM: "Dining Room",
  BILLIARD_ROOM: "Billiard Room",
  CONSERVATORY: "Conservatory",
  BALLROOM: "Ballroom",
  KITCHEN: "Kitchen",
};

export const SECRET_PASSAGES: Record<string, string> = {
  STUDY: "KITCHEN",
  KITCHEN: "STUDY",
  LOUNGE: "CONSERVATORY",
  CONSERVATORY: "LOUNGE",
};

export const GRID_SIZE = 19;

export interface RoomDef {
  bounds: [number, number, number, number];
  doors: [number, number][];
  center: [number, number];
  accent: string;
}

export const ROOM_DEFS: Record<string, RoomDef> = {
  STUDY: { bounds: [0, 0, 4, 5], doors: [[5, 5]], center: [2, 2], accent: "#f59e0b" },
  HALL: { bounds: [0, 7, 5, 11], doors: [[3, 6], [6, 9]], center: [2, 9], accent: "#ef4444" },
  LOUNGE: { bounds: [0, 13, 4, 18], doors: [[5, 13]], center: [2, 15], accent: "#ec4899" },
  LIBRARY: { bounds: [6, 0, 9, 5], doors: [[7, 6], [10, 3]], center: [7, 2], accent: "#8b5cf6" },
  DINING_ROOM: { bounds: [7, 13, 12, 18], doors: [[6, 15], [9, 12]], center: [9, 15], accent: "#f97316" },
  BILLIARD_ROOM: { bounds: [11, 0, 14, 4], doors: [[10, 2], [12, 5]], center: [12, 2], accent: "#10b981" },
  CONSERVATORY: { bounds: [15, 0, 18, 5], doors: [[15, 6]], center: [16, 2], accent: "#22c55e" },
  BALLROOM: { bounds: [14, 7, 18, 12], doors: [[13, 8], [13, 11], [15, 6], [15, 13]], center: [16, 9], accent: "#06b6d4" },
  KITCHEN: { bounds: [15, 14, 18, 18], doors: [[14, 15]], center: [16, 16], accent: "#eab308" },
};

export const CENTER_BOUNDS: [number, number, number, number] = [7, 7, 11, 11];

export const START_POSITIONS: Record<ClueColor, [number, number]> = {
  SCARLET: [0, 12],
  MUSTARD: [6, 18],
  WHITE: [18, 13],
  GREEN: [18, 6],
  PEACOCK: [10, 0],
  PLUM: [5, 0],
};

export interface TokenState {
  row: number;
  col: number;
  room: string | null;
  summoned?: boolean;
}

export interface ClueDisproveInfo {
  suggester: ClueColor;
  disprover: ClueColor;
  suspect: string;
  weapon: string;
  room: string;
  matching: string[];
}

export interface ClueSuggestionInfo {
  suggester: ClueColor;
  suspect: string;
  weapon: string;
  room: string;
}

export interface ClueDisproofEvent {
  suggester: ClueColor;
  disprover: ClueColor | null;
  card: string | null;
}

export interface ClueBoardState {
  solution: { suspect: string; weapon: string; room: string };
  hands: Record<string, string[]>;
  cards_seen: Record<string, string[]>;
  turn_order: ClueColor[];
  eliminated: ClueColor[];
  tokens: Record<string, TokenState>;
  phase: "move" | "suggest" | "disprove" | "post_suggest" | "finished";
  last_roll: [number, number] | null;
  steps_left: number;
  reachable_cells: [number, number][];
  reachable_rooms: string[];
  pending_disprove: ClueDisproveInfo | null;
  last_suggestion: ClueSuggestionInfo | null;
  disproof_event: ClueDisproofEvent | null;
  disproof_log: string[];
  difficulty?: string;
  winner?: ClueColor | null;
}

export function cardLabel(card: string): string {
  if (card in SUSPECT_META) return SUSPECT_META[card as ClueColor].name;
  if (card in WEAPON_NAMES) return WEAPON_NAMES[card];
  if (card in ROOM_NAMES) return ROOM_NAMES[card];
  return card;
}

function isCorridor(r: number, c: number): boolean {
  if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return false;
  if (r >= CENTER_BOUNDS[0] && r <= CENTER_BOUNDS[2] && c >= CENTER_BOUNDS[1] && c <= CENTER_BOUNDS[3]) {
    return false;
  }
  for (const rdef of Object.values(ROOM_DEFS)) {
    const [r0, c0, r1, c1] = rdef.bounds;
    if (r >= r0 && r <= r1 && c >= c0 && c <= c1) return false;
  }
  return true;
}

const DOOR_LOOKUP: Record<string, string[]> = {};
for (const [roomId, rdef] of Object.entries(ROOM_DEFS)) {
  for (const [dr, dc] of rdef.doors) {
    const k = `${dr},${dc}`;
    if (!DOOR_LOOKUP[k]) DOOR_LOOKUP[k] = [];
    DOOR_LOOKUP[k].push(roomId);
  }
}

export function getReachableTargets(
  tokens: Record<string, TokenState>,
  color: ClueColor,
  steps: number
): { cells: [number, number][]; rooms: string[] } {
  if (steps <= 0) return { cells: [], rooms: [] };
  const tok = tokens[color];
  const curRoom = tok.room;

  const blocked = new Set<string>();
  for (const [c, otok] of Object.entries(tokens)) {
    if (c !== color && otok.room === null) {
      blocked.add(`${otok.row},${otok.col}`);
    }
  }

  const visited = new Map<string, number>();
  const queue: Array<[number, number, number]> = [];

  if (curRoom) {
    for (const [dr, dc] of ROOM_DEFS[curRoom].doors) {
      const k = `${dr},${dc}`;
      if (!blocked.has(k)) {
        visited.set(k, 1);
        queue.push([dr, dc, 1]);
      }
    }
  } else {
    visited.set(`${tok.row},${tok.col}`, 0);
    queue.push([tok.row, tok.col, 0]);
  }

  const reachRooms = new Set<string>();
  while (queue.length > 0) {
    const [r, c, dist] = queue.shift()!;
    const doors = DOOR_LOOKUP[`${r},${c}`] || [];
    for (const rId of doors) {
      if (rId !== curRoom && dist <= steps) {
        reachRooms.add(rId);
      }
    }
    if (dist >= steps) continue;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      const k = `${nr},${nc}`;
      if (isCorridor(nr, nc) && !blocked.has(k)) {
        const nd = dist + 1;
        if (!visited.has(k) || nd < visited.get(k)!) {
          visited.set(k, nd);
          queue.push([nr, nc, nd]);
        }
      }
    }
  }

  const cells: [number, number][] = [];
  for (const [k, d] of visited.entries()) {
    if (d >= 1) {
      const [r, c] = k.split(",").map(Number);
      cells.push([r, c]);
    }
  }
  return { cells, rooms: Array.from(reachRooms).sort() };
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createInitialClueState(colors: ClueColor[]): ClueBoardState {
  const solSuspect = SUSPECTS[Math.floor(Math.random() * SUSPECTS.length)];
  const solWeapon = WEAPONS[Math.floor(Math.random() * WEAPONS.length)];
  const solRoom = ROOMS[Math.floor(Math.random() * ROOMS.length)];

  const deck = shuffle([
    ...SUSPECTS.filter((s) => s !== solSuspect),
    ...WEAPONS.filter((w) => w !== solWeapon),
    ...ROOMS.filter((r) => r !== solRoom),
  ]);

  const hands: Record<string, string[]> = {};
  const cardsSeen: Record<string, string[]> = {};
  for (const c of colors) {
    hands[c] = [];
    cardsSeen[c] = [];
  }
  deck.forEach((card, idx) => {
    const owner = colors[idx % colors.length];
    hands[owner].push(card);
    cardsSeen[owner].push(card);
  });

  const tokens: Record<string, TokenState> = {};
  for (const s of SUSPECTS) {
    const [sr, sc] = START_POSITIONS[s];
    tokens[s] = { row: sr, col: sc, room: null, summoned: false };
  }

  return {
    solution: { suspect: solSuspect, weapon: solWeapon, room: solRoom },
    hands,
    cards_seen: cardsSeen,
    turn_order: [...colors],
    eliminated: [],
    tokens,
    phase: "move",
    last_roll: null,
    steps_left: 0,
    reachable_cells: [],
    reachable_rooms: [],
    pending_disprove: null,
    last_suggestion: null,
    disproof_event: null,
    disproof_log: [],
    winner: null,
  };
}

function nextActiveColor(state: ClueBoardState, after: ClueColor): ClueColor {
  const order = state.turn_order;
  const elim = new Set(state.eliminated);
  const idx = order.indexOf(after);
  for (let i = 1; i <= order.length; i++) {
    const cand = order[(idx + i) % order.length];
    if (!elim.has(cand)) return cand;
  }
  return after;
}

export function executeLocalClueAction(
  prev: ClueBoardState,
  color: ClueColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: ClueBoardState; message: string; nextTurn: ClueColor } | { error: string } {
  const state: ClueBoardState = JSON.parse(JSON.stringify(prev));
  if (state.phase === "finished") return { error: "The investigation is already closed." };

  if (actionType === "disprove_suggestion") {
    const pending = state.pending_disprove;
    if (state.phase !== "disprove" || !pending || pending.disprover !== color) {
      return { error: "Not awaiting disproof from this detective." };
    }
    const card = String(payload.card ?? "").toUpperCase();
    if (!pending.matching.includes(card)) {
      return { error: "Choose one of your matching cards." };
    }
    if (!state.cards_seen[pending.suggester].includes(card)) {
      state.cards_seen[pending.suggester].push(card);
    }
    state.disproof_event = { suggester: pending.suggester, disprover: color, card };
    state.disproof_log = [...state.disproof_log.slice(-19), `${cardLabel(color)} showed a card to ${cardLabel(pending.suggester)}.`];
    state.pending_disprove = null;
    state.phase = "post_suggest";
    return {
      state,
      message: `${cardLabel(color)} discreetly showed a card to ${cardLabel(pending.suggester)}.`,
      nextTurn: pending.suggester,
    };
  }

  if (state.eliminated.includes(color)) {
    return { error: "Eliminated detectives can only disprove suggestions." };
  }

  if (actionType === "roll_dice") {
    if (state.phase !== "move" || state.last_roll !== null) return { error: "Cannot roll dice right now." };
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const steps = d1 + d2;
    const { cells, rooms } = getReachableTargets(state.tokens, color, steps);
    state.last_roll = [d1, d2];
    state.steps_left = steps;
    state.reachable_cells = cells;
    state.reachable_rooms = rooms;
    if (cells.length === 0 && rooms.length === 0) {
      state.phase = "post_suggest";
      return { state, message: `${cardLabel(color)} rolled ${d1}+${d2}=${steps}, but paths are blocked.`, nextTurn: color };
    }
    return { state, message: `${cardLabel(color)} rolled ${d1} + ${d2} = ${steps}.`, nextTurn: color };
  }

  if (actionType === "move_to") {
    if (state.phase !== "move" || state.last_roll === null) return { error: "Roll the dice first." };
    if (payload.room) {
      const roomId = String(payload.room).toUpperCase();
      if (!state.reachable_rooms.includes(roomId)) return { error: `${cardLabel(roomId)} is out of range.` };
      const [cr, cc] = ROOM_DEFS[roomId].center;
      state.tokens[color] = { row: cr, col: cc, room: roomId, summoned: false };
      state.last_roll = null;
      state.steps_left = 0;
      state.reachable_cells = [];
      state.reachable_rooms = [];
      state.phase = "suggest";
      return { state, message: `${cardLabel(color)} entered the ${cardLabel(roomId)}.`, nextTurn: color };
    }
    const row = Number(payload.row);
    const col = Number(payload.col);
    if (!state.reachable_cells.some(([r, c]) => r === row && c === col)) {
      return { error: "Corridor tile out of range." };
    }
    state.tokens[color] = { row, col, room: null, summoned: false };
    state.last_roll = null;
    state.steps_left = 0;
    state.reachable_cells = [];
    state.reachable_rooms = [];
    state.phase = "post_suggest";
    return { state, message: `${cardLabel(color)} moved in the corridor.`, nextTurn: color };
  }

  if (actionType === "secret_passage") {
    const curRoom = state.tokens[color].room;
    if (state.phase !== "move" || state.last_roll !== null || !curRoom || !(curRoom in SECRET_PASSAGES)) {
      return { error: "Cannot take secret passage right now." };
    }
    const dest = SECRET_PASSAGES[curRoom];
    const [cr, cc] = ROOM_DEFS[dest].center;
    state.tokens[color] = { row: cr, col: cc, room: dest, summoned: false };
    state.phase = "suggest";
    return { state, message: `${cardLabel(color)} slipped through the secret passage to the ${cardLabel(dest)}!`, nextTurn: color };
  }

  if (actionType === "make_suggestion") {
    const curRoom = state.tokens[color].room;
    const canSuggest =
      state.phase === "suggest" ||
      (state.phase === "move" && state.last_roll === null && Boolean(state.tokens[color].summoned) && curRoom !== null);
    if (!canSuggest || !curRoom) return { error: "Must be inside a room to suggest." };
    const suspect = String(payload.suspect ?? "").toUpperCase() as ClueColor;
    const weapon = String(payload.weapon ?? "").toUpperCase();
    if (!SUSPECTS.includes(suspect) || !(weapon in WEAPON_NAMES)) return { error: "Invalid suspect or weapon." };

    const [cr, cc] = ROOM_DEFS[curRoom].center;
    state.tokens[suspect] = { row: cr, col: cc, room: curRoom, summoned: true };
    state.tokens[color].summoned = false;
    state.last_suggestion = { suggester: color, suspect, weapon, room: curRoom };

    const order = state.turn_order;
    const idx = order.indexOf(color);
    let disprover: ClueColor | null = null;
    let matching: string[] = [];
    for (let i = 1; i < order.length; i++) {
      const cand = order[(idx + i) % order.length];
      const hand = state.hands[cand] || [];
      const matches = [suspect, weapon, curRoom].filter((c) => hand.includes(c));
      if (matches.length > 0) {
        disprover = cand;
        matching = matches;
        break;
      }
    }

    const baseMsg = `${cardLabel(color)} suggested ${cardLabel(suspect)} with the ${cardLabel(weapon)} in the ${cardLabel(curRoom)}.`;
    if (disprover) {
      state.phase = "disprove";
      state.pending_disprove = { suggester: color, disprover, suspect, weapon, room: curRoom, matching };
      return { state, message: `${baseMsg} ${cardLabel(disprover)} must respond.`, nextTurn: disprover };
    }
    state.pending_disprove = null;
    state.disproof_event = { suggester: color, disprover: null, card: null };
    state.disproof_log = [...state.disproof_log.slice(-19), `No detective could disprove ${cardLabel(color)}'s suggestion.`];
    state.phase = "post_suggest";
    return { state, message: `${baseMsg} Nobody could disprove it!`, nextTurn: color };
  }

  if (actionType === "make_accusation") {
    if (!["move", "suggest", "post_suggest"].includes(state.phase)) {
      return { error: "Wait for disproof before making an accusation." };
    }
    const suspect = String(payload.suspect ?? "").toUpperCase();
    const weapon = String(payload.weapon ?? "").toUpperCase();
    const room = String(payload.room ?? "").toUpperCase();
    if (!SUSPECTS.includes(suspect as ClueColor) || !(weapon in WEAPON_NAMES) || !(room in ROOM_NAMES)) {
      return { error: "Select suspect, weapon, and room." };
    }
    const sol = state.solution;
    const accMsg = `${cardLabel(color)} accused ${cardLabel(suspect)} with the ${cardLabel(weapon)} in the ${cardLabel(room)}.`;
    if (suspect === sol.suspect && weapon === sol.weapon && room === sol.room) {
      state.winner = color;
      state.phase = "finished";
      state.last_roll = null;
      state.reachable_cells = [];
      state.reachable_rooms = [];
      return { state, message: `${accMsg} CASE SOLVED!`, nextTurn: color };
    }

    state.eliminated.push(color);
    const alive = state.turn_order.filter((c) => !state.eliminated.includes(c));
    if (alive.length === 1) {
      state.winner = alive[0];
      state.phase = "finished";
      return { state, message: `${accMsg} Wrong! ${cardLabel(alive[0])} wins!`, nextTurn: alive[0] };
    }
    if (alive.length === 0) {
      state.phase = "finished";
      return { state, message: `${accMsg} Wrong! Case remains unsolved.`, nextTurn: color };
    }
    const nextCol = nextActiveColor(state, color);
    state.phase = "move";
    state.last_roll = null;
    state.steps_left = 0;
    state.reachable_cells = [];
    state.reachable_rooms = [];
    return { state, message: `${accMsg} Wrong! ${cardLabel(color)} is eliminated.`, nextTurn: nextCol };
  }

  if (actionType === "end_turn") {
    if (!["suggest", "post_suggest", "move"].includes(state.phase)) return { error: "Resolve disproof first." };
    state.tokens[color].summoned = false;
    const nextCol = nextActiveColor(state, color);
    state.phase = "move";
    state.last_roll = null;
    state.steps_left = 0;
    state.reachable_cells = [];
    state.reachable_rooms = [];
    return { state, message: `${cardLabel(color)} ended their turn.`, nextTurn: nextCol };
  }

  return { error: "Unknown action." };
}
