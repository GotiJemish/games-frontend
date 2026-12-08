export type CluedoColor = "SCARLET" | "MUSTARD" | "ORCHID" | "GREEN" | "PEACOCK" | "PLUM";

export interface SuspectTokenState {
  row: number;
  col: number;
  room: string | null;
  summoned?: boolean;
}

export interface CluedoBoardState {
  victim?: string;
  mansion?: string;
  solution?: { suspect: string; weapon: string; room: string };
  hands: Record<string, string[]>;
  cards_seen: Record<string, string[]>;
  turn_order: CluedoColor[];
  eliminated: string[];
  tokens: Record<string, SuspectTokenState>;
  phase: "move" | "rolled" | "suggest_or_end" | "disprove" | "finished";
  last_roll: number[] | null;
  steps_left: number;
  reachable_cells: number[][];
  reachable_rooms: string[];
  pending_disprove: { suggester: CluedoColor; disprover: CluedoColor; matches: string[] } | null;
  last_suggestion: { by: CluedoColor; suspect: string; weapon: string; room: string } | null;
  disproof_event: { by: CluedoColor | null; for_player: CluedoColor; card: string | null; summary: string } | null;
  disproof_log: string[];
  difficulty: string;
  winner: CluedoColor | null;
}

export const CLUEDO_COLORS: CluedoColor[] = ["SCARLET", "MUSTARD", "ORCHID", "GREEN", "PEACOCK", "PLUM"];
export const SUSPECTS: CluedoColor[] = [...CLUEDO_COLORS];

export const SUSPECT_NAMES: Record<string, string> = {
  SCARLET: "Miss Scarlett",
  MUSTARD: "Col. Mustard",
  ORCHID: "Dr. Orchid",
  GREEN: "Rev. Green",
  PEACOCK: "Mrs. Peacock",
  PLUM: "Prof. Plum",
};

export const WEAPONS: string[] = ["CANDLESTICK", "DAGGER", "LEAD_PIPING", "REVOLVER", "ROPE", "SPANNER"];
export const WEAPON_NAMES: Record<string, string> = {
  CANDLESTICK: "Candlestick",
  DAGGER: "Dagger",
  LEAD_PIPING: "Lead Piping",
  REVOLVER: "Revolver",
  ROPE: "Rope",
  SPANNER: "Spanner",
};

export const ROOMS: string[] = [
  "STUDY",
  "HALL",
  "LOUNGE",
  "LIBRARY",
  "DINING_ROOM",
  "BILLIARD_ROOM",
  "CONSERVATORY",
  "BALLROOM",
  "KITCHEN",
];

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

export const ROOM_DEFS: Record<string, { bounds: [number, number, number, number]; doors: Array<[number, number]>; center: [number, number] }> = {
  STUDY: { bounds: [0, 0, 4, 5], doors: [[5, 5]], center: [2, 2] },
  HALL: { bounds: [0, 7, 5, 11], doors: [[3, 6], [6, 9]], center: [2, 9] },
  LOUNGE: { bounds: [0, 13, 4, 18], doors: [[5, 13]], center: [2, 15] },
  LIBRARY: { bounds: [6, 0, 9, 5], doors: [[7, 6], [10, 3]], center: [7, 2] },
  DINING_ROOM: { bounds: [7, 13, 12, 18], doors: [[6, 15], [9, 12]], center: [9, 15] },
  BILLIARD_ROOM: { bounds: [11, 0, 14, 4], doors: [[10, 2], [12, 5]], center: [12, 2] },
  CONSERVATORY: { bounds: [15, 0, 18, 5], doors: [[15, 6]], center: [16, 2] },
  BALLROOM: { bounds: [14, 7, 18, 12], doors: [[13, 8], [13, 11], [15, 6], [15, 13]], center: [16, 9] },
  KITCHEN: { bounds: [15, 14, 18, 18], doors: [[14, 15]], center: [16, 16] },
};

export const START_POSITIONS: Record<CluedoColor, [number, number]> = {
  SCARLET: [0, 12],
  MUSTARD: [6, 18],
  ORCHID: [18, 13],
  GREEN: [18, 6],
  PEACOCK: [10, 0],
  PLUM: [5, 0],
};

export function cardLabel(id: string): string {
  return SUSPECT_NAMES[id] ?? WEAPON_NAMES[id] ?? ROOM_NAMES[id] ?? id;
}

const CORRIDOR_SET = new Set<string>();
const DOOR_ROOMS: Record<string, string[]> = {};
for (let r = 0; r < 19; r++) {
  for (let c = 0; c < 19; c++) {
    if (r >= 7 && r <= 11 && c >= 7 && c <= 11) continue;
    const inRoom = Object.values(ROOM_DEFS).some(({ bounds: [r0, c0, r1, c1] }) => r >= r0 && r <= r1 && c >= c0 && c <= c1);
    if (!inRoom) CORRIDOR_SET.add(`${r},${c}`);
  }
}
Object.entries(ROOM_DEFS).forEach(([rname, rdef]) => {
  rdef.doors.forEach(([dr, dc]) => {
    (DOOR_ROOMS[`${dr},${dc}`] ??= []).push(rname);
  });
});

function reachableTargets(
  startRow: number,
  startCol: number,
  curRoom: string | null,
  steps: number,
  occupied: Set<string>
): { cells: number[][]; rooms: string[] } {
  const visited: Record<string, number> = {};
  const queue: Array<[number, number, number]> = [];
  const rooms = new Set<string>();

  if (curRoom) {
    ROOM_DEFS[curRoom].doors.forEach(([dr, dc]) => {
      const k = `${dr},${dc}`;
      if (!occupied.has(k) && steps >= 1) {
        visited[k] = 1;
        queue.push([dr, dc, 1]);
      }
    });
  } else {
    visited[`${startRow},${startCol}`] = 0;
    queue.push([startRow, startCol, 0]);
  }

  while (queue.length > 0) {
    const [cr, cc, d] = queue.shift()!;
    const dk = `${cr},${cc}`;
    (DOOR_ROOMS[dk] ?? []).forEach((rm) => {
      if (rm !== curRoom) rooms.add(rm);
    });
    if (d >= steps) continue;
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
      const nr = cr + dr;
      const nc = cc + dc;
      const nk = `${nr},${nc}`;
      if (!CORRIDOR_SET.has(nk) || occupied.has(nk)) return;
      const nd = d + 1;
      if (visited[nk] === undefined || nd < visited[nk]) {
        visited[nk] = nd;
        queue.push([nr, nc, nd]);
      }
    });
  }

  const cells = Object.entries(visited)
    .filter(([, d]) => d > 0)
    .map(([k]) => k.split(",").map(Number));
  return { cells, rooms: Array.from(rooms).sort() };
}

function nextActiveColor(state: CluedoBoardState, after: CluedoColor): CluedoColor | null {
  const ord = state.turn_order;
  const elim = new Set(state.eliminated);
  const idx = ord.indexOf(after);
  for (let off = 1; off <= ord.length; off++) {
    const c = ord[(idx + off) % ord.length];
    if (!elim.has(c)) return c;
  }
  return null;
}

export function createInitialCluedoState(
  activeColors: CluedoColor[] = ["SCARLET", "MUSTARD"],
  difficulty = "medium"
): CluedoBoardState {
  const colors: CluedoColor[] = activeColors.length >= 2 ? activeColors : ["SCARLET", "MUSTARD"];
  const solSus = SUSPECTS[Math.floor(Math.random() * SUSPECTS.length)];
  const solWeap = WEAPONS[Math.floor(Math.random() * WEAPONS.length)];
  const solRoom = ROOMS[Math.floor(Math.random() * ROOMS.length)];

  const deck = [
    ...SUSPECTS.filter((s) => s !== solSus),
    ...WEAPONS.filter((w) => w !== solWeap),
    ...ROOMS.filter((r) => r !== solRoom),
  ];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  const hands: Record<string, string[]> = {};
  const cardsSeen: Record<string, string[]> = {};
  colors.forEach((c) => {
    hands[c] = [];
    cardsSeen[c] = [];
  });
  deck.forEach((card, i) => {
    const c = colors[i % colors.length];
    hands[c].push(card);
    cardsSeen[c].push(card);
  });

  const tokens: Record<string, SuspectTokenState> = {};
  SUSPECTS.forEach((s) => {
    const [sr, sc] = START_POSITIONS[s];
    tokens[s] = { row: sr, col: sc, room: null, summoned: false };
  });

  return {
    victim: "Dr. Black",
    mansion: "Tudor Close",
    solution: { suspect: solSus, weapon: solWeap, room: solRoom },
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
    disproof_log: ["Dr. Black found at Tudor Close! Investigate the 9 rooms to solve the crime."],
    difficulty,
    winner: null,
  };
}

export function executeLocalCluedoAction(
  boardState: CluedoBoardState,
  color: CluedoColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: CluedoBoardState; success: boolean; message: string; nextColor: CluedoColor | null } {
  const state: CluedoBoardState = JSON.parse(JSON.stringify(boardState));
  const logs = [...state.disproof_log];
  if (state.phase === "finished") return { state: boardState, success: false, message: "Case closed.", nextColor: null };
  const tok = state.tokens[color];
  if (!tok || state.eliminated.includes(color)) return { state: boardState, success: false, message: "Unavailable.", nextColor: null };

  const finishTurn = (msg: string) => {
    const nxt = nextActiveColor(state, color);
    state.phase = "move";
    state.last_roll = null;
    state.steps_left = 0;
    state.reachable_cells = [];
    state.reachable_rooms = [];
    state.disproof_log = [...logs, msg].slice(-25);
    return { state, success: true, message: msg, nextColor: nxt };
  };

  if (actionType === "roll") {
    if (state.phase !== "move") return { state: boardState, success: false, message: "Already rolled.", nextColor: null };
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const steps = d1 + d2;
    const occ = new Set<string>();
    Object.entries(state.tokens).forEach(([s, t]) => {
      if (s !== color && !t.room) occ.add(`${t.row},${t.col}`);
    });
    const res = reachableTargets(tok.row, tok.col, tok.room, steps, occ);
    state.last_roll = [d1, d2];
    state.steps_left = steps;
    state.reachable_cells = res.cells;
    state.reachable_rooms = res.rooms;
    state.phase = "rolled";
    const msg = `${cardLabel(color)} rolled ${d1} + ${d2} = ${steps}.`;
    state.disproof_log = [...logs, msg].slice(-25);
    return { state, success: true, message: msg, nextColor: color };
  }

  if (actionType === "passage") {
    if (state.phase !== "move" || !tok.room || !SECRET_PASSAGES[tok.room]) {
      return { state: boardState, success: false, message: "No Secret Passage here.", nextColor: null };
    }
    const dest = SECRET_PASSAGES[tok.room];
    const [cr, cc] = ROOM_DEFS[dest].center;
    tok.room = dest;
    tok.row = cr;
    tok.col = cc;
    tok.summoned = false;
    state.phase = "suggest_or_end";
    const msg = `${cardLabel(color)} used Secret Passage to the ${cardLabel(dest)}.`;
    state.disproof_log = [...logs, msg].slice(-25);
    return { state, success: true, message: msg, nextColor: color };
  }

  if (actionType === "move") {
    if (state.phase !== "rolled") return { state: boardState, success: false, message: "Roll dice first.", nextColor: null };
    const targetRoom = payload.room as string | undefined;
    if (targetRoom) {
      if (!state.reachable_rooms.includes(targetRoom)) return { state: boardState, success: false, message: "Room out of reach.", nextColor: null };
      const [cr, cc] = ROOM_DEFS[targetRoom].center;
      tok.room = targetRoom;
      tok.row = cr;
      tok.col = cc;
      tok.summoned = false;
      state.phase = "suggest_or_end";
      state.reachable_cells = [];
      state.reachable_rooms = [];
      const msg = `${cardLabel(color)} entered the ${cardLabel(targetRoom)}.`;
      state.disproof_log = [...logs, msg].slice(-25);
      return { state, success: true, message: msg, nextColor: color };
    }
    const tr = Number(payload.row);
    const tc = Number(payload.col);
    if (!state.reachable_cells.some(([r, c]) => r === tr && c === tc)) {
      return { state: boardState, success: false, message: "Hallway square unreachable.", nextColor: null };
    }
    tok.room = null;
    tok.row = tr;
    tok.col = tc;
    tok.summoned = false;
    return finishTurn(`${cardLabel(color)} moved into the corridor.`);
  }

  if (actionType === "suggest") {
    if (!tok.room || (state.phase === "move" && !tok.summoned)) {
      return { state: boardState, success: false, message: "Enter a room first.", nextColor: null };
    }
    const ss = String(payload.suspect ?? "");
    const sw = String(payload.weapon ?? "");
    if (!SUSPECTS.includes(ss as CluedoColor) || !WEAPONS.includes(sw)) {
      return { state: boardState, success: false, message: "Pick Suspect & Weapon.", nextColor: null };
    }
    const [cr, cc] = ROOM_DEFS[tok.room].center;
    state.tokens[ss] = { row: cr, col: cc, room: tok.room, summoned: true };
    tok.summoned = false;
    state.last_suggestion = { by: color, suspect: ss, weapon: sw, room: tok.room };
    const msg = `${cardLabel(color)} suggests ${cardLabel(ss)} with ${cardLabel(sw)} in ${cardLabel(tok.room)}.`;
    logs.push(msg);

    const ord = state.turn_order;
    const myIdx = ord.indexOf(color);
    const cards = [ss, sw, tok.room];
    for (let off = 1; off < ord.length; off++) {
      const cand = ord[(myIdx + off) % ord.length];
      const matches = cards.filter((x) => state.hands[cand].includes(x));
      if (matches.length > 0) {
        state.pending_disprove = { suggester: color, disprover: cand, matches };
        state.phase = "disprove";
        state.disproof_log = logs.slice(-25);
        return { state, success: true, message: msg, nextColor: cand };
      }
    }
    const noneMsg = `No one could disprove ${cardLabel(color)}!`;
    state.disproof_event = { by: null, for_player: color, card: null, summary: noneMsg };
    return finishTurn(noneMsg);
  }

  if (actionType === "disprove") {
    const pend = state.pending_disprove;
    if (state.phase !== "disprove" || !pend || pend.disprover !== color) {
      return { state: boardState, success: false, message: "Not disproving.", nextColor: null };
    }
    const card = String(payload.card ?? "");
    if (!pend.matches.includes(card)) return { state: boardState, success: false, message: "Pick a matching card.", nextColor: null };
    if (!state.cards_seen[pend.suggester].includes(card)) state.cards_seen[pend.suggester].push(card);
    const note = `${cardLabel(color)} secretly disproved ${cardLabel(pend.suggester)}'s theory.`;
    state.disproof_event = { by: color, for_player: pend.suggester, card, summary: note };
    state.pending_disprove = null;
    const nxt = nextActiveColor(state, pend.suggester);
    state.phase = "move";
    state.last_roll = null;
    state.steps_left = 0;
    state.disproof_log = [...logs, note].slice(-25);
    return { state, success: true, message: note, nextColor: nxt };
  }

  if (actionType === "accuse") {
    const as = String(payload.suspect ?? "");
    const aw = String(payload.weapon ?? "");
    const ar = String(payload.room ?? "");
    const sol = state.solution!;
    if (as === sol.suspect && aw === sol.weapon && ar === sol.room) {
      state.phase = "finished";
      state.winner = color;
      const wmsg = `CASE SOLVED! ${cardLabel(color)} accused ${cardLabel(as)} with ${cardLabel(aw)} in ${cardLabel(ar)}!`;
      state.disproof_log = [...logs, wmsg].slice(-25);
      return { state, success: true, message: wmsg, nextColor: null };
    }
    state.eliminated.push(color);
    const fmsg = `${cardLabel(color)}'s accusation was WRONG and is eliminated!`;
    const rem = state.turn_order.filter((c) => !state.eliminated.includes(c));
    if (rem.length === 1) {
      state.phase = "finished";
      state.winner = rem[0];
      state.disproof_log = [...logs, fmsg, `${cardLabel(rem[0])} wins by default!`].slice(-25);
      return { state, success: true, message: state.disproof_log[state.disproof_log.length - 1], nextColor: null };
    }
    return finishTurn(fmsg);
  }

  if (actionType === "end_turn") {
    return finishTurn(`${cardLabel(color)} ended turn.`);
  }

  return { state: boardState, success: false, message: "Unknown action.", nextColor: null };
}
