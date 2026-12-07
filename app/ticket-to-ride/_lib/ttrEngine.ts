export type TtrColor = "RED" | "BLUE" | "GREEN" | "YELLOW" | "BLACK";

export const TTR_COLORS: TtrColor[] = ["RED", "BLUE", "GREEN", "YELLOW", "BLACK"];

export const PLAYER_STYLES: Record<
  TtrColor,
  { label: string; fill: string; stroke: string; dot: string; pill: string }
> = {
  RED: { label: "Red", fill: "#ef4444", stroke: "#7f1d1d", dot: "bg-red-500", pill: "bg-red-500/20 border-red-400/50 text-red-200" },
  BLUE: { label: "Blue", fill: "#3b82f6", stroke: "#1e3a8a", dot: "bg-blue-500", pill: "bg-blue-500/20 border-blue-400/50 text-blue-200" },
  GREEN: { label: "Green", fill: "#22c55e", stroke: "#14532d", dot: "bg-emerald-500", pill: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200" },
  YELLOW: { label: "Yellow", fill: "#eab308", stroke: "#713f12", dot: "bg-amber-400", pill: "bg-amber-500/20 border-amber-400/50 text-amber-200" },
  BLACK: { label: "Black", fill: "#1e293b", stroke: "#e2e8f0", dot: "bg-slate-800", pill: "bg-slate-600/30 border-slate-400/50 text-slate-100" },
};

export const TRAIN_CARD_COLORS = [
  "RED", "BLUE", "GREEN", "YELLOW", "BLACK", "ORANGE", "PINK", "WHITE", "LOCO",
] as const;

export const CARD_VISUAL: Record<string, { label: string; hex: string; text: string; badge: string }> = {
  RED: { label: "Red", hex: "#dc2626", text: "#ffffff", badge: "bg-red-600 text-white border-red-400" },
  BLUE: { label: "Blue", hex: "#2563eb", text: "#ffffff", badge: "bg-blue-600 text-white border-blue-400" },
  GREEN: { label: "Green", hex: "#16a34a", text: "#ffffff", badge: "bg-emerald-600 text-white border-emerald-400" },
  YELLOW: { label: "Yellow", hex: "#eab308", text: "#0f172a", badge: "bg-amber-400 text-slate-950 border-amber-200" },
  BLACK: { label: "Black", hex: "#1e293b", text: "#ffffff", badge: "bg-slate-800 text-white border-slate-500" },
  ORANGE: { label: "Orange", hex: "#f97316", text: "#ffffff", badge: "bg-orange-500 text-white border-orange-300" },
  PINK: { label: "Pink", hex: "#ec4899", text: "#ffffff", badge: "bg-pink-500 text-white border-pink-300" },
  WHITE: { label: "White", hex: "#f1f5f9", text: "#0f172a", badge: "bg-slate-100 text-slate-950 border-slate-300" },
  LOCO: { label: "Wild", hex: "#a855f7", text: "#ffffff", badge: "bg-gradient-to-r from-rose-500 via-amber-400 to-cyan-500 text-slate-950 border-white" },
  GRAY: { label: "Gray", hex: "#94a3b8", text: "#0f172a", badge: "bg-slate-400 text-slate-950 border-slate-300" },
};

export const LENGTH_POINTS: Record<number, number> = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15 };

export const CITIES: Record<string, [number, number]> = {
  Vancouver: [82.0, 96.4],
  Seattle: [93.7, 127.2],
  Portland: [87.8, 169.5],
  "San Francisco": [92.2, 283.2],
  "Los Angeles": [153.6, 345.0],
  Calgary: [213.5, 68.8],
  Helena: [244.2, 140.2],
  "Salt Lake City": [245.7, 234.5],
  "Las Vegas": [198.9, 309.2],
  Phoenix: [242.8, 354.8],
  Winnipeg: [462.1, 86.6],
  Denver: [346.5, 252.4],
  "Santa Fe": [333.4, 317.4],
  "El Paso": [324.6, 380.8],
  Duluth: [535.2, 137.0],
  Omaha: [479.6, 226.4],
  "Kansas City": [498.6, 265.4],
  "Oklahoma City": [456.2, 320.6],
  Dallas: [466.5, 364.5],
  Houston: [486.9, 413.2],
  "Sault St. Marie": [649.2, 141.9],
  Chicago: [600.9, 216.6],
  "Saint Louis": [562.9, 270.2],
  "Little Rock": [532.2, 333.6],
  "New Orleans": [564.4, 410.0],
  Nashville: [612.6, 309.2],
  Atlanta: [647.7, 349.9],
  Miami: [709.1, 478.2],
  Toronto: [717.8, 179.2],
  Pittsburgh: [704.7, 239.4],
  Raleigh: [728.1, 320.6],
  Charleston: [713.5, 367.8],
  Montreal: [805.5, 146.8],
  Boston: [855.2, 205.2],
  "New York": [808.5, 234.5],
  Washington: [764.6, 276.8],
};

const RAW_ROUTES: Array<[string, string, number, string]> = [
  ["Vancouver", "Seattle", 1, "GRAY"],
  ["Vancouver", "Seattle", 1, "GRAY"],
  ["Vancouver", "Calgary", 3, "GRAY"],
  ["Seattle", "Calgary", 4, "GRAY"],
  ["Seattle", "Helena", 6, "YELLOW"],
  ["Seattle", "Portland", 1, "GRAY"],
  ["Seattle", "Portland", 1, "GRAY"],
  ["Portland", "Salt Lake City", 6, "BLUE"],
  ["Portland", "San Francisco", 5, "GREEN"],
  ["Portland", "San Francisco", 5, "PINK"],
  ["San Francisco", "Salt Lake City", 5, "ORANGE"],
  ["San Francisco", "Salt Lake City", 5, "WHITE"],
  ["San Francisco", "Los Angeles", 3, "PINK"],
  ["San Francisco", "Los Angeles", 3, "YELLOW"],
  ["Los Angeles", "Las Vegas", 2, "GRAY"],
  ["Los Angeles", "Phoenix", 3, "GRAY"],
  ["Los Angeles", "El Paso", 6, "BLACK"],
  ["Calgary", "Winnipeg", 6, "WHITE"],
  ["Calgary", "Helena", 4, "GRAY"],
  ["Helena", "Winnipeg", 4, "BLUE"],
  ["Helena", "Duluth", 6, "ORANGE"],
  ["Helena", "Omaha", 5, "RED"],
  ["Helena", "Denver", 4, "GREEN"],
  ["Helena", "Salt Lake City", 3, "PINK"],
  ["Salt Lake City", "Las Vegas", 3, "ORANGE"],
  ["Salt Lake City", "Denver", 3, "RED"],
  ["Salt Lake City", "Denver", 3, "YELLOW"],
  ["Phoenix", "Santa Fe", 3, "GRAY"],
  ["Phoenix", "El Paso", 3, "GRAY"],
  ["Phoenix", "Denver", 5, "WHITE"],
  ["Winnipeg", "Sault St. Marie", 6, "GRAY"],
  ["Winnipeg", "Duluth", 4, "BLACK"],
  ["Denver", "Omaha", 4, "PINK"],
  ["Denver", "Kansas City", 4, "BLACK"],
  ["Denver", "Kansas City", 4, "ORANGE"],
  ["Denver", "Oklahoma City", 4, "RED"],
  ["Denver", "Santa Fe", 2, "GRAY"],
  ["Santa Fe", "Oklahoma City", 3, "BLUE"],
  ["Santa Fe", "El Paso", 2, "GRAY"],
  ["El Paso", "Oklahoma City", 5, "YELLOW"],
  ["El Paso", "Dallas", 4, "RED"],
  ["El Paso", "Houston", 6, "GREEN"],
  ["Duluth", "Sault St. Marie", 3, "GRAY"],
  ["Duluth", "Toronto", 6, "PINK"],
  ["Duluth", "Chicago", 3, "RED"],
  ["Duluth", "Omaha", 2, "GRAY"],
  ["Duluth", "Omaha", 2, "GRAY"],
  ["Omaha", "Chicago", 4, "BLUE"],
  ["Omaha", "Kansas City", 1, "GRAY"],
  ["Omaha", "Kansas City", 1, "GRAY"],
  ["Kansas City", "Saint Louis", 2, "BLUE"],
  ["Kansas City", "Saint Louis", 2, "PINK"],
  ["Kansas City", "Oklahoma City", 2, "GRAY"],
  ["Kansas City", "Oklahoma City", 2, "GRAY"],
  ["Oklahoma City", "Little Rock", 2, "GRAY"],
  ["Oklahoma City", "Dallas", 2, "GRAY"],
  ["Oklahoma City", "Dallas", 2, "GRAY"],
  ["Dallas", "Little Rock", 2, "GRAY"],
  ["Dallas", "Houston", 1, "GRAY"],
  ["Dallas", "Houston", 1, "GRAY"],
  ["Houston", "New Orleans", 2, "GRAY"],
  ["Sault St. Marie", "Montreal", 5, "BLACK"],
  ["Sault St. Marie", "Toronto", 2, "GRAY"],
  ["Chicago", "Toronto", 4, "WHITE"],
  ["Chicago", "Pittsburgh", 3, "ORANGE"],
  ["Chicago", "Pittsburgh", 3, "BLACK"],
  ["Chicago", "Saint Louis", 2, "GREEN"],
  ["Chicago", "Saint Louis", 2, "WHITE"],
  ["Saint Louis", "Pittsburgh", 5, "GREEN"],
  ["Saint Louis", "Nashville", 2, "GRAY"],
  ["Saint Louis", "Little Rock", 2, "GRAY"],
  ["Little Rock", "Nashville", 3, "WHITE"],
  ["Little Rock", "New Orleans", 3, "GREEN"],
  ["New Orleans", "Atlanta", 4, "YELLOW"],
  ["New Orleans", "Atlanta", 4, "ORANGE"],
  ["New Orleans", "Miami", 6, "RED"],
  ["Nashville", "Pittsburgh", 4, "YELLOW"],
  ["Nashville", "Raleigh", 3, "BLACK"],
  ["Nashville", "Atlanta", 1, "GRAY"],
  ["Atlanta", "Raleigh", 2, "GRAY"],
  ["Atlanta", "Raleigh", 2, "GRAY"],
  ["Atlanta", "Charleston", 2, "GRAY"],
  ["Atlanta", "Miami", 5, "BLUE"],
  ["Miami", "Charleston", 4, "PINK"],
  ["Toronto", "Montreal", 3, "GRAY"],
  ["Toronto", "Pittsburgh", 2, "GRAY"],
  ["Pittsburgh", "New York", 2, "WHITE"],
  ["Pittsburgh", "New York", 2, "GREEN"],
  ["Pittsburgh", "Washington", 2, "GRAY"],
  ["Pittsburgh", "Raleigh", 2, "GRAY"],
  ["Raleigh", "Washington", 2, "GRAY"],
  ["Raleigh", "Washington", 2, "GRAY"],
  ["Raleigh", "Charleston", 2, "GRAY"],
  ["Montreal", "Boston", 2, "GRAY"],
  ["Montreal", "Boston", 2, "GRAY"],
  ["Montreal", "New York", 3, "BLUE"],
  ["Boston", "New York", 2, "YELLOW"],
  ["Boston", "New York", 2, "RED"],
  ["New York", "Washington", 2, "ORANGE"],
  ["New York", "Washington", 2, "BLACK"],
];

export interface RouteMeta {
  id: number;
  city1: string;
  city2: string;
  length: number;
  color: string;
  slot: number;
  is_double: boolean;
}

const pairCounts: Record<string, number> = {};
export const ROUTES: RouteMeta[] = RAW_ROUTES.map(([city1, city2, length, color], id) => {
  const pair = [city1, city2].sort().join("|");
  const slot = pairCounts[pair] || 0;
  pairCounts[pair] = slot + 1;
  return { id, city1, city2, length, color, slot, is_double: false };
});
for (const r of ROUTES) {
  const pair = [r.city1, r.city2].sort().join("|");
  if ((pairCounts[pair] || 0) > 1) r.is_double = true;
}

export interface TicketMeta {
  id: number;
  city1: string;
  city2: string;
  points: number;
}

export const TICKETS: TicketMeta[] = (
  [
    ["Los Angeles", "New York", 21],
    ["Duluth", "Houston", 8],
    ["Sault St. Marie", "Nashville", 8],
    ["New York", "Atlanta", 6],
    ["Portland", "Nashville", 17],
    ["Vancouver", "Montreal", 20],
    ["Duluth", "El Paso", 10],
    ["Toronto", "Miami", 10],
    ["Portland", "Phoenix", 11],
    ["Dallas", "New York", 11],
    ["Calgary", "Salt Lake City", 7],
    ["Calgary", "Phoenix", 13],
    ["Los Angeles", "Miami", 20],
    ["Winnipeg", "Little Rock", 11],
    ["San Francisco", "Atlanta", 17],
    ["Kansas City", "Houston", 5],
    ["Los Angeles", "Chicago", 16],
    ["Denver", "Pittsburgh", 11],
    ["Chicago", "Santa Fe", 9],
    ["Vancouver", "Santa Fe", 13],
    ["Boston", "Miami", 12],
    ["Chicago", "New Orleans", 7],
    ["Montreal", "Atlanta", 9],
    ["Seattle", "New York", 22],
    ["Denver", "El Paso", 4],
    ["Helena", "Los Angeles", 8],
    ["Winnipeg", "Houston", 12],
    ["Montreal", "New Orleans", 13],
    ["Sault St. Marie", "Oklahoma City", 9],
    ["Seattle", "Los Angeles", 9],
  ] as [string, string, number][]
).map(([city1, city2, points], id) => ({ id, city1, city2, points }));

export interface TtrBoardState {
  claimed_routes: Array<TtrColor | null>;
  train_deck: string[];
  train_discard: string[];
  market: string[];
  hands: Record<string, string[]>;
  ticket_deck: number[];
  setup_tickets: Record<string, number[]>;
  tickets: Record<string, number[]>;
  pending_tickets: number[];
  min_keep: number;
  trains_left: Record<string, number>;
  scores: Record<string, number>;
  turn_order: TtrColor[];
  phase: "keep_tickets" | "play" | "finished";
  draws_left: number;
  final_turns_left: number | null;
  ticket_results: Record<string, Array<{ id: number; completed: boolean; points: number }>> | null;
  longest_route_winners: TtrColor[];
  difficulty?: string;
  winner?: TtrColor | null;
}

export function areCitiesConnected(
  claimed: Array<TtrColor | null>,
  color: TtrColor,
  start: string,
  goal: string
): boolean {
  if (start === goal) return true;
  const adj: Record<string, string[]> = {};
  claimed.forEach((owner, idx) => {
    if (owner === color) {
      const r = ROUTES[idx];
      if (!adj[r.city1]) adj[r.city1] = [];
      if (!adj[r.city2]) adj[r.city2] = [];
      adj[r.city1].push(r.city2);
      adj[r.city2].push(r.city1);
    }
  });
  const visited = new Set([start]);
  const q = [start];
  while (q.length > 0) {
    const cur = q.shift()!;
    if (cur === goal) return true;
    for (const nb of adj[cur] || []) {
      if (!visited.has(nb)) {
        visited.add(nb);
        q.push(nb);
      }
    }
  }
  return false;
}

export function getPaymentOptions(hand: string[], routeLen: number, routeColor: string): Array<{ color: string; colorUsed: number; locoUsed: number }> {
  const counts: Record<string, number> = {};
  for (const c of hand) counts[c] = (counts[c] || 0) + 1;
  const locos = counts["LOCO"] || 0;
  const candidates = routeColor === "GRAY"
    ? TRAIN_CARD_COLORS.filter((c) => c !== "LOCO")
    : [routeColor];

  const options: Array<{ color: string; colorUsed: number; locoUsed: number }> = [];
  for (const col of candidates) {
    const cCnt = counts[col] || 0;
    if (cCnt + locos >= routeLen) {
      const colorUsed = Math.min(cCnt, routeLen);
      const locoUsed = routeLen - colorUsed;
      options.push({ color: col, colorUsed, locoUsed });
    }
  }
  return options.sort((a, b) => a.locoUsed - b.locoUsed);
}

function longestContinuousPath(claimed: Array<TtrColor | null>, color: TtrColor): number {
  const adj: Record<string, Array<{ eid: number; nxt: string; len: number }>> = {};
  const citiesUsed = new Set<string>();
  claimed.forEach((owner, idx) => {
    if (owner === color) {
      const r = ROUTES[idx];
      if (!adj[r.city1]) adj[r.city1] = [];
      if (!adj[r.city2]) adj[r.city2] = [];
      adj[r.city1].push({ eid: idx, nxt: r.city2, len: r.length });
      adj[r.city2].push({ eid: idx, nxt: r.city1, len: r.length });
      citiesUsed.add(r.city1);
      citiesUsed.add(r.city2);
    }
  });
  let best = 0;
  const used = new Set<number>();
  const dfs = (city: string, len: number) => {
    if (len > best) best = len;
    for (const edge of adj[city] || []) {
      if (!used.has(edge.eid)) {
        used.add(edge.eid);
        dfs(edge.nxt, len + edge.len);
        used.delete(edge.eid);
      }
    }
  };
  for (const c of citiesUsed) dfs(c, 0);
  return best;
}

function drawOneTrain(state: TtrBoardState): string | null {
  if (!state.train_deck.length && state.train_discard.length) {
    state.train_deck = [...state.train_discard];
    state.train_discard = [];
    for (let i = state.train_deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [state.train_deck[i], state.train_deck[j]] = [state.train_deck[j], state.train_deck[i]];
    }
  }
  return state.train_deck.length ? state.train_deck.pop()! : null;
}

function refreshMarket(state: TtrBoardState) {
  for (let tries = 0; tries < 6; tries++) {
    while (state.market.length < 5) {
      const card = drawOneTrain(state);
      if (!card) break;
      state.market.push(card);
    }
    const locos = state.market.filter((c) => c === "LOCO").length;
    if (locos < 3) return;
    const poolNonLoco = [...state.train_deck, ...state.train_discard].filter((c) => c !== "LOCO").length;
    if (poolNonLoco < 3) return;
    state.train_discard.push(...state.market);
    state.market = [];
  }
}

export function createInitialTtrState(colors: TtrColor[]): TtrBoardState {
  const train_deck: string[] = [];
  for (const c of TRAIN_CARD_COLORS) {
    const cnt = c === "LOCO" ? 14 : 12;
    for (let i = 0; i < cnt; i++) train_deck.push(c);
  }
  for (let i = train_deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [train_deck[i], train_deck[j]] = [train_deck[j], train_deck[i]];
  }
  const hands: Record<string, string[]> = {};
  const tickets: Record<string, number[]> = {};
  const trains_left: Record<string, number> = {};
  const scores: Record<string, number> = {};
  for (const c of colors) {
    hands[c] = [train_deck.pop()!, train_deck.pop()!, train_deck.pop()!, train_deck.pop()!];
    tickets[c] = [];
    trains_left[c] = 45;
    scores[c] = 0;
  }
  const ticket_deck = TICKETS.map((t) => t.id);
  for (let i = ticket_deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ticket_deck[i], ticket_deck[j]] = [ticket_deck[j], ticket_deck[i]];
  }
  const setup_tickets: Record<string, number[]> = {};
  for (const c of colors) setup_tickets[c] = [ticket_deck.pop()!, ticket_deck.pop()!, ticket_deck.pop()!];
  const pending_tickets = setup_tickets[colors[0]];
  delete setup_tickets[colors[0]];

  const state: TtrBoardState = {
    claimed_routes: new Array(ROUTES.length).fill(null),
    train_deck,
    train_discard: [],
    market: [],
    hands,
    ticket_deck,
    setup_tickets,
    tickets,
    pending_tickets,
    min_keep: 2,
    trains_left,
    scores,
    turn_order: [...colors],
    phase: "keep_tickets",
    draws_left: 2,
    final_turns_left: null,
    ticket_results: null,
    longest_route_winners: [],
    winner: null,
  };
  refreshMarket(state);
  return state;
}

export function executeLocalTtrAction(
  prev: TtrBoardState,
  color: TtrColor,
  actionType: string,
  payload: Record<string, unknown> = {}
): { state: TtrBoardState; message: string; nextTurn: TtrColor } | { error: string } {
  const state: TtrBoardState = JSON.parse(JSON.stringify(prev));
  if (state.phase === "finished") return { error: "Match finished." };

  const advanceTurn = (prefix: string): { state: TtrBoardState; message: string; nextTurn: TtrColor } => {
    let msg = prefix;
    if (state.final_turns_left !== null) {
      state.final_turns_left -= 1;
      if (state.final_turns_left <= 0) {
        const ticketResults: Record<string, Array<{ id: number; completed: boolean; points: number }>> = {};
        for (const col of state.turn_order) {
          ticketResults[col] = [];
          for (const tid of state.tickets[col] || []) {
            const tm = TICKETS[tid];
            const done = areCitiesConnected(state.claimed_routes, col, tm.city1, tm.city2);
            state.scores[col] += done ? tm.points : -tm.points;
            ticketResults[col].push({ id: tid, completed: done, points: tm.points });
          }
        }
        const lens: Record<string, number> = {};
        for (const col of state.turn_order) lens[col] = longestContinuousPath(state.claimed_routes, col);
        const maxLen = Math.max(...Object.values(lens));
        const lws = state.turn_order.filter((c) => lens[c] === maxLen && maxLen > 0);
        for (const lw of lws) state.scores[lw] += 10;
        state.ticket_results = ticketResults;
        state.longest_route_winners = lws;
        const maxSc = Math.max(...Object.values(state.scores));
        state.winner = state.turn_order.find((c) => state.scores[c] === maxSc) ?? color;
        state.phase = "finished";
        return { state, message: `${msg} Final scores tallied — ${state.winner} wins (${maxSc} pts)!`, nextTurn: state.winner };
      }
    } else if (state.trains_left[color] <= 2) {
      state.final_turns_left = state.turn_order.length;
      msg += ` FINAL ROUND (${color} has ${state.trains_left[color]} cars left)!`;
    }

    const nxtCol = state.turn_order[(state.turn_order.indexOf(color) + 1) % state.turn_order.length];
    state.draws_left = 2;
    if (nxtCol in state.setup_tickets) {
      state.pending_tickets = state.setup_tickets[nxtCol];
      delete state.setup_tickets[nxtCol];
      state.min_keep = 2;
      state.phase = "keep_tickets";
    } else {
      state.pending_tickets = [];
      state.phase = "play";
    }
    return { state, message: msg, nextTurn: nxtCol };
  };

  if (actionType === "keep_tickets") {
    if (state.phase !== "keep_tickets" || !state.pending_tickets.length) return { error: "No tickets to select." };
    const indices = ((payload.indices as number[]) || []).filter((i) => i >= 0 && i < state.pending_tickets.length);
    const uniq = Array.from(new Set(indices));
    if (uniq.length < state.min_keep) return { error: `Select at least ${state.min_keep} ticket(s).` };
    const kept = uniq.map((i) => state.pending_tickets[i]);
    const disc = state.pending_tickets.filter((_, i) => !uniq.includes(i));
    state.tickets[color].push(...kept);
    state.ticket_deck.unshift(...disc);
    state.pending_tickets = [];
    if (state.min_keep === 2) {
      state.phase = "play";
      state.draws_left = 2;
      return { state, message: `${color} kept ${kept.length} opening ticket(s).`, nextTurn: color };
    }
    return advanceTurn(`${color} kept ${kept.length} new Destination Ticket(s).`);
  }

  if (state.phase !== "play") return { error: "Keep tickets first." };

  if (actionType === "draw_market") {
    const idx = Number(payload.index ?? -1);
    if (idx < 0 || idx >= state.market.length) return { error: "Invalid market card." };
    const card = state.market[idx];
    if (card === "LOCO" && state.draws_left === 1) return { error: "Cannot take a face-up Locomotive on 2nd draw." };
    state.market.splice(idx, 1);
    state.hands[color].push(card);
    refreshMarket(state);
    if (card === "LOCO" || state.draws_left === 1) return advanceTurn(`${color} drew ${card} from Market.`);
    state.draws_left = 1;
    if (!state.train_deck.length && !state.train_discard.length && state.market.every((c) => c === "LOCO")) {
      return advanceTurn(`${color} drew ${card}. No valid 2nd draw.`);
    }
    return { state, message: `${color} drew ${card} (1 draw left).`, nextTurn: color };
  }

  if (actionType === "draw_deck") {
    const card = drawOneTrain(state);
    if (!card) {
      if (state.draws_left === 1) return advanceTurn(`${color} finished turn (deck empty).`);
      return { error: "Train deck empty." };
    }
    state.hands[color].push(card);
    if (state.draws_left === 1) return advanceTurn(`${color} drew 1 card from deck.`);
    state.draws_left = 1;
    return { state, message: `${color} drew 1 card from deck (1 draw left).`, nextTurn: color };
  }

  if (actionType === "draw_tickets") {
    if (state.draws_left !== 2) return { error: "Cannot draw tickets after drawing a train card." };
    if (!state.ticket_deck.length) return { error: "No Destination Tickets left." };
    const drawn: number[] = [];
    for (let i = 0; i < 3 && state.ticket_deck.length; i++) drawn.push(state.ticket_deck.pop()!);
    state.pending_tickets = drawn;
    state.min_keep = 1;
    state.phase = "keep_tickets";
    return { state, message: `${color} drew ${drawn.length} tickets.`, nextTurn: color };
  }

  if (actionType === "claim_route") {
    if (state.draws_left !== 2) return { error: "Finish drawing cards this turn." };
    const rid = Number(payload.route_id ?? -1);
    const route = ROUTES[rid];
    if (!route || state.claimed_routes[rid] !== null) return { error: "Route unavailable." };
    if (state.trains_left[color] < route.length) return { error: "Not enough train cars left." };

    if (route.is_double) {
      const pair = [route.city1, route.city2].sort().join("|");
      const sibOwners = ROUTES.filter(
        (r) => r.id !== rid && [r.city1, r.city2].sort().join("|") === pair && state.claimed_routes[r.id] !== null
      ).map((r) => state.claimed_routes[r.id]);
      if ((state.turn_order.length <= 3 && sibOwners.length > 0) || sibOwners.includes(color)) {
        return { error: "Parallel track blocked." };
      }
    }

    const opts = getPaymentOptions(state.hands[color], route.length, route.color);
    if (!opts.length) return { error: "Not enough matching Train Cards." };
    const pref = payload.pay_color ? opts.find((o) => o.color === payload.pay_color) : opts[0];
    const pay = pref || opts[0];
    for (let i = 0; i < pay.colorUsed; i++) {
      state.hands[color].splice(state.hands[color].indexOf(pay.color), 1);
      state.train_discard.push(pay.color);
    }
    for (let i = 0; i < pay.locoUsed; i++) {
      state.hands[color].splice(state.hands[color].indexOf("LOCO"), 1);
      state.train_discard.push("LOCO");
    }
    state.claimed_routes[rid] = color;
    state.trains_left[color] -= route.length;
    const pts = LENGTH_POINTS[route.length];
    state.scores[color] += pts;
    return advanceTurn(`${color} claimed ${route.city1} ↔ ${route.city2} (+${pts} pts).`);
  }

  return { error: "Unknown action." };
}
